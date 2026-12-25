<div align="center">

<img src="logo.svg" alt="BSS Digital Life Planner" width="84" height="84" />

<br />

<img src="https://pyranpu-page-counter.netlify.app/.netlify/functions/pageviews?repo=bss-digital-life-planner" alt="Page views" />

# BSS Digital Life Planner

**A calm, 100% local student schedule, habit workspace, and 30-pet ASCII Study Buddy companion.**

Standalone browser companion for **[Brightspace Study Sync](https://github.com/Pyranpu/brightspace-study-sync)** running on `http://127.0.0.1:9496` with zero npm dependencies, zero cloud tracking, and strict NotebookLM source isolation.

[![Version v0.7.5](https://img.shields.io/badge/VERSION-V0.7.5-16a34a?style=for-the-badge)](extension.json)
[![Runtime: Node.js 18+ | Zero Deps](https://img.shields.io/badge/RUNTIME-NODE.JS%2018%2B%20%7C%20ZERO%20DEPS-2563eb?style=for-the-badge)](#get-started-zero-dependencies-15-seconds)
[![Privacy: 100% Local](https://img.shields.io/badge/PRIVACY-100%25%20LOCAL-0f7490?style=for-the-badge)](#how-it-stays-local-and-isolated)
[![Cost: Free & Open Source](https://img.shields.io/badge/COST-FREE%20%26%20OPEN%20SOURCE-0f172a?style=for-the-badge)](extension.json)

**[Quick Start](#get-started-zero-dependencies-15-seconds)** | **[Planner Gallery](#planner-gallery)** | **[30 ASCII Study Buddies](#30-collectible-ascii-study-buddies)** | **[BSS Companion Extension](#brightspace-study-sync-companion-extension)** | **[Desktop Edition](https://github.com/Pyranpu/brightspace-study-sync)** | **[Android Edition](https://github.com/Pyranpu/brightspace-study-sync-android)**

<br />

<img src="assets/screenshots/01-planner-today-light.png" alt="BSS Digital Life Planner Warm Editorial Today Dashboard with Daily Agenda, Energy Match, and ASCII Study Buddy" width="900" />

</div>

---

## Why Use This?

Most student planners either lock your schedule behind a subscription, sync personal habits to third-party servers, or mix daily to-dos into the same workspace as your academic citations.

**BSS Digital Life Planner** runs completely locally in your browser from one zero-dependency Node.js file (`server.mjs`). Your schedule, tasks, notes, and Study Buddies stay on your own drive in a gitignored `planner-data.json` file, completely separate from your **Brightspace Study Sync** course folders and **NotebookLM** primary sources.

---

## Get Started (Zero Dependencies, ~15 Seconds)

Requires **Node.js 18+** only (`npm install` is not needed).

```bash
git clone https://github.com/Pyranpu/bss-digital-life-planner.git
cd bss-digital-life-planner
node server.mjs
```

Open **`http://127.0.0.1:9496`** in your browser.

### Optional CLI Flags

| Option | Example | What It Does |
| :--- | :--- | :--- |
| **Custom port** | `node server.mjs --port 9500` | Binds the local planner to a different `127.0.0.1` port. |
| **Link Brightspace Study Sync** | `node server.mjs --bss-root "path/to/brightspace-study-sync"` | Reads live workspace metadata from a local Brightspace Study Sync checkout (also supports `BSS_ROOT` env var). |
| **Standalone mode (default)** | `node server.mjs` | Runs completely standalone with built-in defaults and no Brightspace checkout required. |

---

## Top Features

| Feature | What It Includes |
| :--- | :--- |
| **30 Collectible ASCII Study Buddies** | 10 animal families (Cat, Fish, Dog, Amphibian, Reptile, Bug, Bird, Rodent, Marine, Woodland) across 3 sizes (`M` / `L` / `XL`) with egg hatching and animated study breaks. |
| **Warm Editorial UI & 10 Accent Themes** | Built-in Light and Dark modes (WCAG AA checked), dot-grid paper, responsive mobile drawer, and 10 accent palettes (`bss`, `blush`, `sage`, `cornflower`, `lilac`, `honey`, `terracotta`, `eucalyptus`, `oat`, `slate`). |
| **4 Seasonal Ambient Themes** | Optional `spring` (petals), `summer` (warm motes), `autumn` (falling leaves), and `winter` (snow drift) themes decoupled from your accent palette. |
| **Multi-View Local Schedule** | Keep daily plans, tasks, and notes organized locally on disk in `planner-data.json` (gitignored so personal data is never committed). |
| **Hardened Loopback Server** | Enforces strict `127.0.0.1` / `localhost` `Host`, `Origin`, and `Sec-Fetch-Site` mutation checks with a 10 MB JSON state cap. |
| **Embedded BSS Study Panel View** | Bundles a synchronized `bss-study-panel.html` view and optional `extension.json` launcher card without touching BSS core files. |

---

## Planner Gallery

| Warm Editorial Light (Today + Study Buddy) | Dark Mode + Autumn Seasonal Theme |
| :---: | :---: |
| ![Warm Editorial Light Dashboard](assets/screenshots/01-planner-today-light.png)<br />Daily Agenda & Energy Match, dot-grid paper, and Mochi Full-Art Study Desk habitat. | ![Autumn Dark Mode](assets/screenshots/02-planner-autumn-dark.png)<br />Dark WCAG AA palette with Terracotta accent, Autumn leaves, and Woodland Buddy. |
| **Spring Seasonal Theme + Sage Accent** | **All 30 ASCII Study Buddies (Contact Sheet)** |
| ![Spring Sage Mode](assets/screenshots/03-planner-spring-sage.png)<br />Spring ambient theme paired with Sage accent and Amphibian Buddy. | ![All 30 ASCII Study Buddies Contact Sheet](assets/screenshots/04-buddy-contact-sheet.png)<br />Full 10x3 contact sheet rendered directly by `scripts/buddy_qa.py`. |

---

## 30 Collectible ASCII Study Buddies

Every buddy in `buddies.js` is built to a strict pure-ASCII rendering contract:
- **10 animal families x 3 sizes (`M`, `L`, `XL`) = 30 buddies**, starting from an interactive egg (`idle`, `ready`, `hatch`).
- **11 animation states** with zero width or height jitter and non-destructive prop stamping.
- **Calm, zero-guilt Study XP:** Single cumulative `Study XP` pool earned from Focus Timer sessions (`+1 XP/min`) and completing tasks or Top 3 priorities (`+20 XP` once per item). Zero daily caps, zero daily logins, zero streaks, and zero pet decay.
- **Unique 3-frame animations** per buddy for `eat` (treat), `play`, `stretch`, and `hydrate`.

<details>
<summary>Browse the Full 30-Buddy ASCII Library (All 10 Families: M, L &amp; XL)</summary>

<table>
  <thead><tr><th>Family</th><th>Medium (M)</th><th>Large (L)</th><th>Extra Large (XL)</th></tr></thead>
  <tbody>
  <tr><td><b>Cat</b></td><td valign="top"><b>Kitten</b><pre>    /\_/\
   ( o.o )
    &gt; ^ &lt;   _
   (  _  )_/ )
    '-''-'--'</pre></td><td valign="top"><b>Tabby Cat</b><pre>     /\___/\
    (=o . o=)   ~
     \ =^= /   (
     /  ~  \   )
    (__/_\__)_/</pre></td><td valign="top"><b>Maine Coon</b><pre>      ^/\___/\^
      (=o . o=)   ~~
     ~(  =^=  )~ / )
     /(       )\( (
      (__/ \__)--'</pre></td></tr>
  <tr><td><b>Fish</b></td><td valign="top"><b>Tiny Fish</b><pre>    o   ___
      .'   '.
   &gt;&lt;((   o  &gt;
      '._  _'
         `'</pre></td><td valign="top"><b>Koi Fish</b><pre>      o   ~.__.
   |\  .-'  o  '-.
   &gt;X=&lt;   ~   •  o&gt;
   |/  '-.     .-'
         '~---'</pre></td><td valign="top"><b>Great Shark</b><pre>          /|
   |\   _/ |_____
   &gt; \-'  )))  o '-.
   &gt; /-.  )))  vvvv&gt;
   |/   '--|_____.-'</pre></td></tr>
  <tr><td><b>Dog</b></td><td valign="top"><b>Puppy</b><pre>     .--.____.--.
    (   o    o   )
     \    ()    /
     /  '----'  \_
    (__/      \__)</pre></td><td valign="top"><b>Husky</b><pre>     /\____/\
    (  o  o  )   _
     \  /\  /  _( )
     / (__) \ /__/
    (__/  \__)</pre></td><td valign="top"><b>Big Shepherd</b><pre>     /\ /\
    ( o.o )________  _
     \ o /         \/ )
      |  \________/  '
      |_| |      |_|</pre></td></tr>
  <tr><td><b>Amphibian</b></td><td valign="top"><b>Pond Frog</b><pre>      @..@
     (----)
    ( &gt;__&lt; )
    ^^ ~~ ^^
   .--------.</pre></td><td valign="top"><b>Salamander</b><pre>       .--.
      ( o.o )
    _/'  •  '-----.
   (___  •   •  ___)~
      'w'   'w'</pre></td><td valign="top"><b>Axolotl</b><pre>     \  .--.  /
    &gt;-=( o o )=-&lt;
     /  '---'  \   ___
    (   (   )   )_/  _)
     'w'     'w'--''</pre></td></tr>
  <tr><td><b>Reptile</b></td><td valign="top"><b>Desk Gecko</b><pre>      .--.
     ( o.o )
     /'  '----.
    (___------')~
     'w'   'w'</pre></td><td valign="top"><b>Box Turtle</b><pre>       .---.      *
     .' /_\ '.  ~
    /  |___|  \.-.
   (_/=======\_(o )
     (_)   (_) '--'</pre></td><td valign="top"><b>Elder Dragon</b><pre>    /\   /\__/\/\   /\
   /  \=(  o  o  )=/  \
   \  /\ \__vv__/ /\  /
    \/  \ (    ) /  \/~
        (__/  \__)--&gt;</pre></td></tr>
  <tr><td><b>Bug</b></td><td valign="top"><b>Cute Pill Bug</b><pre>      .---.
    .' ) ) '.
   ( o ) ) ) )
    '-._)_._)'
      / / \ \</pre></td><td valign="top"><b>Bumblebee</b><pre>     (  ) (  )
    __\/___\/__
   ( o  | | |  )&gt;
    '---'_'_'--'
      .  .  .</pre></td><td valign="top"><b>Luna Moth</b><pre>    .---.  \ /  .---.
   (  o  ).(o).(  o  )
    '.  (  ) (  )  .'
      )  \/   \/  (
     '~'         '~'</pre></td></tr>
  <tr><td><b>Bird</b></td><td valign="top"><b>Round Robin</b><pre>       .--.
      ( o  &gt;
     /(    )\
    ---"--"---</pre></td><td valign="top"><b>Barn Owl</b><pre>     /^\___/^\
    ( (o) (o) )
   /(   \v/   )\
    \  '---'  /
   ---"--"--"--</pre></td><td valign="top"><b>Great Raven</b><pre>       .--.
      ( o  )===
     /(    )\
    (_ \   | )
    ---"--"----</pre></td></tr>
  <tr><td><b>Rodent</b></td><td valign="top"><b>Hamster</b><pre>     (\___/)
    ( o . o )
    (  &gt;w&lt;  )
     '-----'
      "   "</pre></td><td valign="top"><b>Red Squirrel</b><pre>     (\_/)   .---.
    ( o.o ) (     )
    /&gt; w &lt;\  \   /
    (     )__/  /
     '---'-----'</pre></td><td valign="top"><b>Giant Bunny</b><pre>      (\   /)
      ( \ / )
     (  o.o  )  _
     /   w   \ (_)
    (___/ \___)</pre></td></tr>
  <tr><td><b>Marine</b></td><td valign="top"><b>Baby Jelly</b><pre>      .---.
     / o o \
    (_______)
     ~ ) ( ~
     ) ~ ~ (</pre></td><td valign="top"><b>Manta Ray</b><pre>          .-.
    _..--' o '--.._
   &lt;     (   )     &gt;
     '--..___..--' \
                    '~</pre></td><td valign="top"><b>Gentle Whale</b><pre>        .  :  .
      .-------.     /\
    .'  o      '---/ /
   (   ___        _ (
    '------------' '-\</pre></td></tr>
  <tr><td><b>Woodland</b></td><td valign="top"><b>Hedgehog</b><pre>      ^ ^ ^ ^
    .'^ ^ ^ ^'.
   ( o  ^ ^ ^  )
    '-._)___)_)'
      "     "</pre></td><td valign="top"><b>Red Fox</b><pre>     /\___/\
    (  o.o  )  __
     \  v  /  / _)
     /     \_/ /
    (__/_\____/</pre></td><td valign="top"><b>Crowned Stag</b><pre>    \_/   \_/
     \ \_/ /
      (o o)________
       \v/         \)
       |_| |      |_|</pre></td></tr>
  </tbody>
</table>

</details>

---

## How It Stays Local and Isolated

```mermaid
flowchart LR
    USR["Browser (http://127.0.0.1:9496)"] <--> SRV["server.mjs (Node 18+, Loopback Only)"]
    SRV <--> DATA["planner-data.json (Gitignored Local State)"]
    SRV --> BUD["buddies.js (30 ASCII Study Buddies)"]
    BSS["Brightspace Study Sync (Optional --bss-root)"] -.->|"Read-Only Metadata"| SRV
    DATA -.->|"Strictly Isolated"| NLM["NotebookLM Primary Sources (Untouched)"]
```

---

## Brightspace Study Sync Companion Extension

This repository ships a schema `1.0` companion manifest (`extension.json`) with:
- `tier: "community"`
- `default_enabled: false`
- `workspace_contract.notebooklm_isolated: true`
- `workspace_contract.local_only: true`

It adds an optional **Launch Local Planner** card to Brightspace Study Sync without modifying core sync scripts or polluting NotebookLM sources.

<details>
<summary>Developer QA: ASCII Buddy Verification & Extension Validation</summary>

### Study Buddy ASCII QA (`scripts/buddy_qa.py`)
Requires Python 3.10+ and Node.js (`Pillow` is optional for PNG contact sheet rendering):

```bash
python scripts/buddy_qa.py
python scripts/buddy_qa.py --render out/buddy_contact_sheet.png
```

### Validate Manifest Against Brightspace Study Sync

```bash
python path/to/brightspace-study-sync-desktop/scripts/extension_registry.py validate .
```

</details>

---

## Honest Limits

- **Local single-device storage:** Planner data lives in `planner-data.json` on the machine running `server.mjs`. There is no built-in cloud sync or mobile push server.
- **Loopback only by design:** `server.mjs` binds strictly to `127.0.0.1` and blocks non-loopback `Host`/`Origin` mutation requests to keep personal planner data private.
- **No NotebookLM or Brightspace auto-import:** Personal planner items are intentionally kept separate from Brightspace course sorting and NotebookLM sources.

---

## Brightspace Study Sync Ecosystem

- **[Brightspace Study Sync (Desktop)](https://github.com/Pyranpu/brightspace-study-sync):** Main Windows, macOS, and Linux plugin for Antigravity, Standalone Browser Mode, and Claude Code.
- **[Brightspace Study Sync (Android)](https://github.com/Pyranpu/brightspace-study-sync-android):** Official Google Antigravity Mobile edition (Remote Control, Remote Agents, AnkiDroid, and Termux standalone).
- **[Terminal Output Trimmer (`tokrim` Fork)](https://github.com/Pyranpu/tokrim):** Optional no-hook CLI trimmer for saving AI coding tokens.
