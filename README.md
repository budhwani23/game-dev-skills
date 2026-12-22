# game-dev-skills

Reusable AI Agent Skills for designing, building, and polishing **3rd-person low-poly Escape Room PWAs in PlayCanvas** — cleanly split into **mode-agnostic spatial design**, **Solo vs. 2-Player Offline Co-op puzzle modes**, and **PlayCanvas Engine controls & PWA polish**. Compatible with `npx skills add` (`skills.sh`) and coding agents such as Antigravity, Claude Code, Cursor, Codex, and OpenCode.

> **Repository description (for GitHub About):**
> Modular AI Agent Skills for designing and building Solo or 2-Player Offline Co-op 3rd-person low-poly Escape Room PWAs in PlayCanvas, with 4-wall cutaway architecture, PDC & co-op DAG validation, Freesound audio cleaning, mobile PWA budgets, and adaptive desktop/touch controls.

## Included Skills (5)

| Layer | Skill | Purpose | Bundled Files |
| :--- | :--- | :--- | :--- |
| **1. Design (All Modes)** | `escape-room-architect` | Researches escape-game mechanics (`design/mechanics_brief.md`), defines spacious `6.5–8 m` 4-wall + 360° dynamic cutaway architecture, semantic room anchors (`design/room.json`), flush wall-facing furniture & sightline rules, and starter `assets/assets_manifest.json`. | `references/assets_manifest.example.json` |
| **2a. Mode — Solo** | `escape-room-solo` | Builds a single-player backward Puzzle Dependency Chart (`design/puzzle_graph.json`) with `>= 2` parallel branches, 6 core mechanics, 3-tier progressive hints, and DAG validation as a hard gate before coding. | `scripts/validate-pdc.mjs`, `references/puzzle_graph.example.json` |
| **2b. Mode — 2P Co-op** | `escape-room-coop-offline` | Designs zero-internet 2-player asymmetric co-op escape rooms using deterministic shared seeds (`FNV-1a` + `mulberry32`), isolated role views, non-repetitive communication channels, a single-device Pass-and-Play Curtain toggle, and automated co-op DAG validation. | `scripts/validate-coop-graph.mjs`, `references/coop_puzzle_graph.example.json` |
| **3. Controls** | `playcanvas-adaptive-controls` | Defines a hybrid desktop + mobile PWA 3rd-person diorama controller (`Idle`/`Walk`/`Run`/`Interact`, analytic 2-bone IK stride-synced gait, click/tap-to-walk, auto-walk interact, Right-Drag/`Q`·`R` 360° orbit, smart-tap floating left joystick, DPR-normalized touch look, pinch zoom, `1–9` hotkeys, Inspect tilt/reset, padded hitboxes, and diegetic world prompts). | — |
| **4. Runtime & PWA** | `playcanvas-pwa-polish` | Enforces AABB semantic placement, character-to-prop scale calibration, installable offline PWA packaging (manifest, icons, service worker), mobile PWA budgets (1 realtime directional key light + non-shadow NW bounce fill + ambient, static + per-wall batch groups, `<120` draw calls, DPR cap `1.5`, box colliders), Freesound MCP audio sourcing/cleaning, `localStorage` autosave, landscape prompts, and Inspect Mode camera tweening. | `scripts/clean-audio.mjs`, `references/mcp_config.windows.json`, `references/mcp_config.unix.json` |

## Prerequisites

- **Node.js** `>= 20` (for `npx skills add` and bundled `.mjs` scripts)
- **ffmpeg** on `PATH` (for `playcanvas-pwa-polish/scripts/clean-audio.mjs`)
- **Freesound API key** (optional, required only if sourcing audio via the Freesound MCP server)

## Quick Setup (Inside Your Game Project)

### 1. Create a PlayCanvas Project

`create-playcanvas` scaffolds the TypeScript Engine project and installs the official `playcanvas/skills` automatically:

```bash
npm create playcanvas@latest my-escape-room -- -f engine -s third-person-game
cd my-escape-room
npm install
```

To install the official PlayCanvas skills manually into an existing project instead:

```bash
npx skills add playcanvas/skills
```

### 2. Install These Skills

Install into your PlayCanvas project:

```bash
# Install all 5 skills into the current project
npx skills add budhwani23/game-dev-skills

# Install only what you need for a 2-player offline co-op room
npx skills add budhwani23/game-dev-skills \
  --skill escape-room-architect \
  --skill escape-room-coop-offline \
  --skill playcanvas-adaptive-controls \
  --skill playcanvas-pwa-polish

# Install only what you need for a solo room
npx skills add budhwani23/game-dev-skills \
  --skill escape-room-architect \
  --skill escape-room-solo \
  --skill playcanvas-adaptive-controls \
  --skill playcanvas-pwa-polish

# Install globally for your user account
npx skills add budhwani23/game-dev-skills -g
```

**Manual fallback:** Copy the folders under `skills/` into your project's `.agents/skills/` (or `.claude/skills/`).

### 3. Configure Freesound MCP (Optional)

Copy the matching template from `skills/playcanvas-pwa-polish/references/` into your game project's `.agents/mcp_config.json`:

- **Windows** (`mcp_config.windows.json`):

```json
{
  "mcpServers": {
    "freesound": {
      "command": "cmd",
      "args": ["/c", "npx", "-y", "@mushan_bit/freesound-mcp"],
      "env": {
        "FREESOUND_API_KEY": "${FREESOUND_API_KEY}"
      }
    }
  }
}
```

- **macOS / Linux** (`mcp_config.unix.json`):

```json
{
  "mcpServers": {
    "freesound": {
      "command": "npx",
      "args": ["-y", "@mushan_bit/freesound-mcp"],
      "env": {
        "FREESOUND_API_KEY": "${FREESOUND_API_KEY}"
      }
    }
  }
}
```

Set `FREESOUND_API_KEY` in your environment (never commit real keys). Add `.env` and `assets/audio/raw/` to your game project's `.gitignore`.

### 4. Start a New Escape Room

Open [`prompts/new-game.md`](./prompts/new-game.md), fill in `[MODE]`, `[THEME]`, `[SETTING]`, `[VISUAL_STYLE]`, `[STORY_HOOK]`, and `[PLAYTIME_MINUTES]`, and paste it into your coding agent.

The prompt runs the full pipeline:

1. `escape-room-architect` → `design/mechanics_brief.md`, `design/room.json`, `assets/assets_manifest.json`
2. Mode gate: **`escape-room-solo`** (`validate-pdc.mjs`) **or** **`escape-room-coop-offline`** (`validate-coop-graph.mjs`)
3. Freesound MCP → `assets/audio/raw/` → `clean-audio.mjs` → `assets/audio/`
4. Official `playcanvas/skills` + `playcanvas-pwa-polish` + `playcanvas-adaptive-controls`
5. Verification with `inspect-runtime` and `verify-pixels`

## Bundled Helper Scripts

Run from your game project root, replacing `<skill-dir>` with where your agent installed the skill:

```bash
# Validate a Solo Puzzle Dependency Chart for cycles, missing refs, softlocks, and orphans
node .agents/skills/escape-room-solo/scripts/validate-pdc.mjs design/puzzle_graph.json

# Validate an offline 2-player co-op puzzle graph for bidirectional interdependence and channel variety
node .agents/skills/escape-room-coop-offline/scripts/validate-coop-graph.mjs design/coop_puzzle_graph.json

# Trim leading silence, normalize loudness, and export mono 96k .mp3 clips to assets/audio/
node .agents/skills/playcanvas-pwa-polish/scripts/clean-audio.mjs
```

## Repository Structure

```text
game-dev-skills/
├── prompts/
│   └── new-game.md
├── skills/
│   ├── escape-room-architect/
│   │   ├── SKILL.md
│   │   └── references/
│   │       └── assets_manifest.example.json
│   ├── escape-room-solo/
│   │   ├── SKILL.md
│   │   ├── references/
│   │   │   └── puzzle_graph.example.json
│   │   └── scripts/
│   │       └── validate-pdc.mjs
│   ├── escape-room-coop-offline/
│   │   ├── SKILL.md
│   │   ├── references/
│   │   │   └── coop_puzzle_graph.example.json
│   │   └── scripts/
│   │       └── validate-coop-graph.mjs
│   ├── playcanvas-adaptive-controls/
│   │   └── SKILL.md
│   └── playcanvas-pwa-polish/
│       ├── SKILL.md
│       ├── references/
│       │   ├── mcp_config.unix.json
│       │   └── mcp_config.windows.json
│       └── scripts/
│           └── clean-audio.mjs
├── .gitignore
├── AGENTS.md
├── CLAUDE.md
└── README.md
```

## Verify Locally

```bash
npx --yes skills add . --list
```
