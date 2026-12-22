# AGENTS.md

A standalone Agent Skills repository (`skills.sh` / `npx skills add` compatible) for designing and building **Solo or 2-Player Offline Co-op** 3rd-person low-poly Escape Room PWAs in PlayCanvas. This repo contains **skills, bundled helper scripts, reference configs, and a starter prompt** — not a PlayCanvas app project.

## Session Handoff

Read `.context/HANDOFF.md` first before planning or editing. Keep it concise and updated after milestones, architectural decisions, or blockers.

## Layout

- `skills/escape-room-architect/`: Mode-agnostic theme/mechanics synthesis (`design/mechanics_brief.md`), `6.5–8 m` 4-wall + 360° dynamic cutaway architecture, semantic room anchors (`design/room.json`), flush wall-facing furniture & sightline rules, and `references/assets_manifest.example.json`.
- `skills/escape-room-solo/`: Single-player backward PDC workflow (`design/puzzle_graph.json`), `scripts/validate-pdc.mjs`, and `references/puzzle_graph.example.json`.
- `skills/escape-room-coop-offline/`: Zero-internet 2-player asymmetric co-op architecture (deterministic seeds, role-view isolation, non-repetitive channels, Pass-and-Play Curtain toggle), `scripts/validate-coop-graph.mjs`, and `references/coop_puzzle_graph.example.json`.
- `skills/playcanvas-adaptive-controls/`: Hybrid desktop + mobile PWA 3rd-person diorama controller (analytic 2-bone IK distance-synced gait, click/tap-to-walk, auto-walk interact, Right-Drag/`Q`·`R` 360° orbit, smart-tap floating joystick, pinch zoom, Inspect tilt/reset, padded hitboxes, diegetic prompts).
- `skills/playcanvas-pwa-polish/`: Mobile PWA budgets, realtime moving-character shadows + NW bounce fill, static + per-wall batch groups, AABB placement, character-to-prop scale calibration, installable offline PWA packaging (manifest, icons, service worker), Freesound audio pipeline, `scripts/clean-audio.mjs`, and OS-specific MCP config references.
- `prompts/new-game.md`: Reusable fill-in-the-blank prompt chaining `escape-room-architect` → (`escape-room-solo` | `escape-room-coop-offline`) → audio → PlayCanvas implementation → verification.
- `README.md`: Repo description, prerequisites, and installation/setup instructions.

## Conventions

- Every skill under `skills/<name>/SKILL.md` must have valid YAML frontmatter with `name` matching the directory name and a concise `description`.
- Keep each skill self-contained: scripts and references live inside that skill's `scripts/` and `references/` folders and are documented relative to `<skill-directory>`.
- Never hardcode secrets in MCP reference configs; always use `${FREESOUND_API_KEY}`.
- Do not commit PlayCanvas app scaffolding (`src/`, `package.json`, `node_modules/`, etc.), `.context/`, or official `playcanvas/skills` copies into this repository.

## Verification Commands

- Discover skills: `npx --yes skills add . --list`
- Test solo PDC validator: `node skills/escape-room-solo/scripts/validate-pdc.mjs skills/escape-room-solo/references/puzzle_graph.example.json`
- Test co-op graph validator: `node skills/escape-room-coop-offline/scripts/validate-coop-graph.mjs skills/escape-room-coop-offline/references/coop_puzzle_graph.example.json`
- Test audio cleaner: `node skills/playcanvas-pwa-polish/scripts/clean-audio.mjs`
