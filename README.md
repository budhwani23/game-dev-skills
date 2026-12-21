# game-dev-skills

Reusable AI Agent Skills for designing, building, and polishing **3rd-person low-poly Escape Room PWAs in PlayCanvas**. Compatible with `npx skills add` (`skills.sh`) and coding agents such as Antigravity, Claude Code, Cursor, Codex, and OpenCode.

> **Repository description (for GitHub About):**
> Modular AI Agent Skills for designing and building 3rd-person low-poly Escape Room PWAs in PlayCanvas, with bundled PDC DAG validation, Freesound audio cleaning, mobile PWA budgets, and adaptive desktop/touch controls.

## Included Skills

| Skill | Purpose | Bundled Files |
| --- | --- | --- |
| `escape-room-architect` | Researches escape-game mechanics, builds a backward Puzzle Dependency Chart (PDC) with parallel branches and 3-tier hints, defines semantic room anchors, and validates solvability as a hard gate before coding. | `scripts/validate-pdc.mjs`, `references/assets_manifest.example.json` |
| `playcanvas-pwa-polish` | Enforces AABB semantic placement, character-to-prop scale calibration, installable offline PWA packaging (manifest, icons, service worker), mobile PWA budgets (1 realtime directional key light + 1 warm hemisphere, `<120` draw calls, DPR cap `1.5`, box colliders), Freesound MCP audio sourcing/cleaning, `localStorage` autosave, landscape prompts, and Inspect Mode camera tweening. | `scripts/clean-audio.mjs`, `references/mcp_config.windows.json`, `references/mcp_config.unix.json` |
| `playcanvas-adaptive-controls` | Defines a hybrid desktop + mobile PWA 3rd-person diorama controller (`Idle`/`Walk`/`Run`/`Interact`, articulated knee/elbow distance-synced gait, click/tap-to-walk, auto-walk interact, Right-Drag/`Q`·`R` orbit, smart-tap floating left joystick, DPR-normalized touch look, pinch zoom, `1–9` hotkeys, Inspect tilt/reset, padded hitboxes, and diegetic world prompts). | — |
| `playcanvas-offline-coop` | Designs zero-internet 2-player asymmetric co-op escape rooms using deterministic shared seeds, isolated role views, non-repetitive communication channels, a single-device Pass-and-Play Curtain toggle, and automated co-op DAG validation. | `scripts/validate-coop-graph.mjs`, `references/coop_puzzle_graph.example.json` |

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
# Install all 4 skills into the current project
npx skills add budhwani23/game-dev-skills

# Install a single skill
npx skills add budhwani23/game-dev-skills --skill escape-room-architect

# Install globally for your user account
npx skills add budhwani23/game-dev-skills -g
```

**Manual fallback:** Copy the folders under `skills/` into your project's `.agents/skills/` (or `.claude/skills/`).

### 3. Configure Freesound MCP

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

Open [`prompts/new-game.md`](./prompts/new-game.md), fill in `[THEME]`, `[SETTING]`, `[VISUAL_STYLE]`, `[STORY_HOOK]`, and `[PLAYTIME_MINUTES]`, and paste it into your coding agent.

The prompt runs the full pipeline:

1. `escape-room-architect` -> `design/mechanics_brief.md`, `design/puzzle_graph.json`, `design/room.json`, hard gate via `validate-pdc.mjs`
2. Freesound MCP -> `assets/audio/raw/` -> `clean-audio.mjs` -> `assets/audio/`
3. Official `playcanvas/skills` + `playcanvas-pwa-polish` + `playcanvas-adaptive-controls`
4. Verification with `inspect-runtime` and `verify-pixels`

## Bundled Helper Scripts

Run from your game project root, replacing `<skill-dir>` with where your agent installed the skill (for example `.agents/skills/escape-room-architect`):

```bash
# Validate a Puzzle Dependency Chart for cycles, missing refs, softlocks, and orphans
node <skill-dir>/scripts/validate-pdc.mjs design/puzzle_graph.json

# Validate an offline 2-player co-op puzzle graph for bidirectional interdependence and channel variety
node <skill-dir>/scripts/validate-coop-graph.mjs design/coop_puzzle_graph.json

# Trim leading silence, normalize loudness, and export mono 96k .mp3 clips to assets/audio/
node <skill-dir>/scripts/clean-audio.mjs
```

## Repository Structure

```text
game-dev-skills/
├── prompts/
│   └── new-game.md
├── skills/
│   ├── escape-room-architect/
│   │   ├── SKILL.md
│   │   ├── references/
│   │   │   └── assets_manifest.example.json
│   │   └── scripts/
│   │       └── validate-pdc.mjs
│   ├── playcanvas-adaptive-controls/
│   │   └── SKILL.md
│   ├── playcanvas-offline-coop/
│   │   ├── SKILL.md
│   │   ├── references/
│   │   │   └── coop_puzzle_graph.example.json
│   │   └── scripts/
│   │       └── validate-coop-graph.mjs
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
