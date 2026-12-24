# BSS Digital Life Planner

Standalone community companion extracted from Brightspace Study Sync (v0.7.3).
Provides the local desktop browser Digital Life Planner UI and the ASCII Study
Buddies catalog (`buddies.js`) with an isolated runtime state file.

## Quick Start

Requires Node.js 18+ (zero npm dependencies).

```bash
node server.mjs
```

Open `http://127.0.0.1:9496` in your browser. Pass `--port <number>` to bind a
different localhost port.

Planner state is stored locally on disk in `planner-data.json`, which is listed
in `.gitignore` so personal calendar entries, notes, and tasks are never
committed.

## Study Buddy ASCII QA

Requires Python 3.10+ and Node.js (Pillow is optional for PNG contact sheets):

```bash
python scripts/buddy_qa.py
python scripts/buddy_qa.py --render out/buddy_contact_sheet.png
```

## Brightspace Study Sync Companion Extension

This repository includes a schema v1.0 companion manifest (`extension.json`)
with `tier: "community"`, `default_enabled: false`, and
`workspace_contract.notebooklm_isolated: true`. It contributes a launcher card
pointing users to the local planner server without modifying BSS core or
polluting NotebookLM sources.

Validate against Brightspace Study Sync:

```bash
python path/to/brightspace-study-sync-desktop/scripts/extension_registry.py validate .
```

## Known Follow-ups

- `server.mjs` still resolves `BSS_ROOT` as `path.resolve(__dirname, '..')`,
  which assumes this folder sits inside the BSS repo rather than as a sibling
  checkout.
- `server.mjs` static path guard uses `resolved.startsWith(__dirname)` without
  a trailing path separator.
- `server.mjs` fallback version reads `'0.7.2'` when `plugin.json` is absent.
- `index.html` contains sample demo seed records (projects, calendar items,
  and a sample trip) that should be generalized before public distribution.
