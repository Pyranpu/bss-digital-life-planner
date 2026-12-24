#!/usr/bin/env python3
"""
Study Buddy ASCII QA Linter & Monospace Contact-Sheet Renderer.

Enforces the `ascii-buddy-artist` contract on `buddies.js`:
  1. Pure 7-bit ASCII (0x20-0x7E) + verified accent whitelist (°, •, ♪, ♫, ♥\uFE0E).
  2. Zero bare ♥ (U+2665) missing VS15 (\uFE0E).
  3. Zero ragged line widths within any frame.
  4. Zero width or height jumps across all 11 states for every buddy (Chibi & Full).
  5. Zero heavy `#` fill noise (> 6 `#` chars in a single frame).
  6. Tier height bounds (Chibi 3-5L, M 6-8L, L 9-11L, XL 12-14L).
  7. Stationary animation diff budget (<= 25% cells changed in idle/focus/pet/eat/hydrate).
  8. Optional Pillow monospace PNG contact-sheet render (CascadiaMono.ttf / DejaVuSansMono.ttf)
     showing all 30 buddies with a faint groundRow baseline for visual self-review.

Usage:
  python3 scripts/buddy_qa.py [--render out/buddy_contact_sheet.png]
"""

import argparse
import json
import os
import re
import subprocess
import sys
from collections import deque
from pathlib import Path

ALLOWED_NON_ASCII = {"°", "•", "♪", "♫", "♥"}
VS15 = "\uFE0E"
TIER_HEIGHT_BOUNDS = {
    "chibi": (3, 5),
    "M": (6, 8),
    "L": (9, 11),
    "XL": (12, 14),
}
STATIONARY_STATES = ("idle", "focus", "pet", "eat", "hydrate", "sync")


def to_cells(line: str) -> list[str]:
    """Split a line into visual 1-cell grapheme clusters (attaching VS15 to base char)."""
    cells: list[str] = []
    for ch in line:
        if ch == VS15 and cells:
            cells[-1] += ch
        else:
            cells.append(ch)
    return cells


def load_catalog_via_node(buddies_js: Path) -> dict:
    """Evaluate buddies.js in a sandboxed Node VM and return JSON data."""
    node_code = (
        "const fs=require('fs'),vm=require('vm');"
        f"const code=fs.readFileSync({json.dumps(str(buddies_js))},'utf8');"
        "const sb={window:{}};"
        "vm.runInNewContext(code,sb);"
        "const {BUDDY_CATALOG,BUDDY_SCENES,BUDDY_SCENE_FRAMES}=sb.window;"
        "const out=BUDDY_CATALOG.map(b=>({"
        "id:b.id,type:b.type,size:b.size,name:b.name,"
        "chibi:b.chibi,fullArt:b.fullArt,"
        "composedIdle:sb.window.composeShowcaseFrame(b,b.fullArt.idle[0],0,'auto')"
        "}));"
        "process.stdout.write(JSON.stringify({catalog:out}));"
    )
    proc = subprocess.run(
        ["node", "-e", node_code],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    return json.loads(proc.stdout)


def diff_ratio(frame_a: str, frame_b: str) -> float:
    la = [to_cells(r) for r in frame_a.split("\n")]
    lb = [to_cells(r) for r in frame_b.split("\n")]
    h = max(len(la), len(lb), 1)
    w = max(max((len(r) for r in la), default=0), max((len(r) for r in lb), default=0), 1)
    changed = 0
    for r in range(h):
        ra = la[r] if r < len(la) else []
        rb = lb[r] if r < len(lb) else []
        for c in range(w):
            ca = ra[c] if c < len(ra) else " "
            cb = rb[c] if c < len(rb) else " "
            if ca != cb:
                changed += 1
    return (changed / (h * w)) * 100.0


def build_opaque_and_halo_masks(frame: str) -> tuple[list[list[bool]], list[list[bool]]]:
    """1-cell padded 4-connected BFS opaqueMask + 8-neighborhood 1-cell haloMask."""
    rows = [to_cells(r) for r in frame.split("\n")]
    h = len(rows)
    w = max((len(r) for r in rows), default=0)
    grid = [r + [" "] * (w - len(r)) for r in rows]

    ph, pw = h + 2, w + 2
    padded = [[" "] * pw for _ in range(ph)]
    for r in range(h):
        for c in range(w):
            padded[r + 1][c + 1] = grid[r][c]

    # Virtually close open bottom arch between leftmost and rightmost foot glyph
    if h > 0:
        non_empty = [c for c in range(w) if grid[h - 1][c] != " "]
        if len(non_empty) >= 2:
            for c in range(non_empty[0], non_empty[-1] + 1):
                if padded[h][c + 1] == " ":
                    padded[h][c + 1] = "_"

    ext = [[False] * pw for _ in range(ph)]
    q = deque([(0, 0)])
    ext[0][0] = True
    while q:
        r, c = q.popleft()
        for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < ph and 0 <= nc < pw and not ext[nr][nc] and padded[nr][nc] == " ":
                ext[nr][nc] = True
                q.append((nr, nc))

    opaque = [[not ext[r + 1][c + 1] for c in range(w)] for r in range(h)]
    halo = [[False] * w for _ in range(h)]
    for r in range(h):
        for c in range(w):
            if opaque[r][c]:
                for dr in (-1, 0, 1):
                    for dc in (-1, 0, 1):
                        nr, nc = r + dr, c + dc
                        if 0 <= nr < h and 0 <= nc < w:
                            halo[nr][nc] = True
    return opaque, halo


def lint_catalog(catalog: list[dict]) -> tuple[list[str], dict]:
    errors: list[str] = []
    stats = {
        "total_buddies": len(catalog),
        "total_frames": 0,
        "ragged_frames": 0,
        "width_jumps": 0,
        "height_jumps": 0,
        "bare_hearts": 0,
        "illegal_chars": 0,
        "heavy_hash_frames": 0,
        "tier_height_violations": 0,
        "diff_budget_warnings": 0,
    }

    for buddy in catalog:
        bid = buddy["id"]
        size = buddy["size"]

        for mode_name, state_map, height_key in (
            ("chibi", buddy["chibi"], "chibi"),
            ("fullArt", buddy["fullArt"], size),
        ):
            heights = set()
            widths = set()
            lo_h, hi_h = TIER_HEIGHT_BOUNDS[height_key]

            for st, frames in state_map.items():
                for idx, frame in enumerate(frames):
                    stats["total_frames"] += 1
                    lines = frame.split("\n")
                    h = len(lines)
                    cell_widths = [len(to_cells(l)) for l in lines]
                    min_w, max_w = min(cell_widths), max(cell_widths)
                    heights.add(h)
                    widths.add(max_w)

                    if min_w != max_w:
                        stats["ragged_frames"] += 1
                        errors.append(f"{bid}.{mode_name}.{st}[{idx}]: ragged line widths {min_w}..{max_w}")

                    if not (lo_h <= h <= hi_h):
                        stats["tier_height_violations"] += 1
                        errors.append(f"{bid}.{mode_name}.{st}[{idx}]: height {h} outside {height_key} bounds [{lo_h},{hi_h}]")

                    if "\t" in frame:
                        stats["illegal_chars"] += 1
                        errors.append(f"{bid}.{mode_name}.{st}[{idx}]: contains tab character")

                    if frame.count("#") > 6:
                        stats["heavy_hash_frames"] += 1
                        errors.append(f"{bid}.{mode_name}.{st}[{idx}]: heavy '#' fill ({frame.count('#')} chars)")

                    for cell in [c for l in lines for c in to_cells(l)]:
                        base = cell[0]
                        cp = ord(base)
                        if base == "♥" and VS15 not in cell:
                            stats["bare_hearts"] += 1
                            errors.append(f"{bid}.{mode_name}.{st}[{idx}]: bare ♥ missing VS15 (\\uFE0E)")
                        elif cp < 0x20 or cp > 0x7E:
                            if base not in ALLOWED_NON_ASCII:
                                stats["illegal_chars"] += 1
                                errors.append(f"{bid}.{mode_name}.{st}[{idx}]: disallowed char {base!r} (U+{cp:04X})")

                if mode_name == "fullArt" and st in STATIONARY_STATES and len(frames) >= 2:
                    d = diff_ratio(frames[0], frames[1])
                    if d > 25.0:
                        stats["diff_budget_warnings"] += 1
                        errors.append(f"{bid}.fullArt.{st}: intra-loop diff {d:.1f}% exceeds 25% budget")

            if len(widths) > 1:
                stats["width_jumps"] += 1
                errors.append(f"{bid}.{mode_name}: width jumps across states {sorted(widths)}")
            if len(heights) > 1:
                stats["height_jumps"] += 1
                errors.append(f"{bid}.{mode_name}: height jumps across states {sorted(heights)}")

    return errors, stats


def render_contact_sheet(catalog: list[dict], out_path: Path) -> bool:
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        print("[WARN] Pillow not installed; skipping PNG contact-sheet render.", file=sys.stderr)
        return False

    font_candidates = [
        r"C:\Windows\Fonts\CascadiaMono.ttf",
        r"C:\Windows\Fonts\consola.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
        "/System/Library/Fonts/Menlo.ttc",
    ]
    font = None
    for fp in font_candidates:
        if os.path.exists(fp):
            font = ImageFont.truetype(fp, 13)
            break
    if font is None:
        font = ImageFont.load_default()

    cols = 3
    rows = (len(catalog) + cols - 1) // cols
    cell_w, cell_h = 460, 250
    pad = 16
    img = Image.new("RGB", (cols * cell_w + pad * 2, rows * cell_h + pad * 2), (24, 26, 32))
    draw = ImageDraw.Draw(img)

    for idx, b in enumerate(catalog):
        r = idx // cols
        c = idx % cols
        x0 = pad + c * cell_w
        y0 = pad + r * cell_h
        draw.rectangle([x0 + 4, y0 + 4, x0 + cell_w - 8, y0 + cell_h - 8], outline=(58, 63, 75), fill=(32, 35, 43))
        header = f"{b['id']} | {b['name']} ({b['size']})"
        draw.text((x0 + 14, y0 + 10), header, fill=(245, 194, 107), font=font)

        # Chibi preview top-right
        chibi = b["chibi"]["idle"][0].replace(VS15, "")
        draw.multiline_text((x0 + cell_w - 135, y0 + 10), chibi, fill=(134, 239, 172), font=font, spacing=2)

        # Full idle preview with ground baseline
        full = b["fullArt"]["idle"][0].replace(VS15, "")
        line_count = len(full.split("\n"))
        fy = y0 + 42
        draw.multiline_text((x0 + 14, fy), full, fill=(226, 232, 240), font=font, spacing=2)
        base_y = fy + line_count * 15
        draw.line([(x0 + 12, base_y), (x0 + cell_w - 16, base_y)], fill=(96, 165, 250), width=1)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path)
    print(f"Rendered contact sheet: {out_path}")
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit Study Buddy ASCII sprites and render QA contact sheet.")
    default_buddies = str(Path(__file__).resolve().parent.parent / "buddies.js")
    parser.add_argument("--buddies", default=default_buddies, help="Path to buddies.js")
    parser.add_argument("--render", default="", help="Optional output PNG path for contact sheet")
    args = parser.parse_args()

    buddies_path = Path(args.buddies)
    data = load_catalog_via_node(buddies_path)
    errors, stats = lint_catalog(data["catalog"])

    print("=== STUDY BUDDY ASCII QA REPORT ===")
    for k, v in stats.items():
        print(f"  {k}: {v}")

    if args.render:
        render_contact_sheet(data["catalog"], Path(args.render))

    if errors:
        print(f"\nFAILED ({len(errors)} issues):")
        for err in errors[:30]:
            print(f"  - {err}")
        if len(errors) > 30:
            print(f"  ... and {len(errors) - 30} more")
        return 1

    print("\nPASSED: 0 structural, charset, width/height jitter, or fill-noise issues across all 30 buddies!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
