# New Escape Room Game Prompt

Copy the prompt below, replace every `[BRACKETED]` placeholder, and paste it into your coding agent inside your PlayCanvas project (with `playcanvas/skills` and this repository's skills installed).

---

Build a new 3rd-person low-poly Escape Room PWA in PlayCanvas using the installed skills, MCP server, and bundled helper scripts.

## Game Brief
- **Mode**: `[MODE]` (`Solo` | `2-Player Offline Co-op`)
- **Theme**: `[THEME]` (e.g., Abandoned Observatory, Clockwork Study, Subterranean Vault)
- **Setting**: `[SETTING]` (e.g., `7.0 × 7.0 m` 4-walled chamber with brass instruments)
- **Visual Style**: `[VISUAL_STYLE]` (e.g., Stylized low-poly, warm lamp light vs. cool moonlight)
- **Story Hook**: `[STORY_HOOK]` (e.g., You are locked in by the curator; recover the star key before dawn)
- **Target Playtime**: `[PLAYTIME_MINUTES]` minutes (e.g., 8–12)

## Required Execution Pipeline (Do Not Skip Stages)

1. **Spatial & Theme Design (`escape-room-architect` — Always Runs)**:
   - Follow `escape-room-architect` (`SKILL.md`).
   - Research mechanics from *Escape Simulator*, *The Room*, *We Were Here*, and *Zero Escape* matching the theme, then save an original premise, chosen mode, planned audio cues, and 3–4 remixed mechanics to `design/mechanics_brief.md`.
   - Copy `references/assets_manifest.example.json` (from `escape-room-architect`) to `assets/assets_manifest.json` as your starter manifest.
   - Author `design/room.json` for a spacious `6.5–8.0 m` **4-walled room with 360° dynamic auto-cutaway**, low permanent cutaway wall stubs, `castShadows: false` on cutaway outer walls, semantic anchors (`wall`, `floor`, `onTopOf`), **flush wall-facing furniture** (zero dead alleys behind desks), tucked chairs clear of drawers, inward-facing decor seating, and unobstructed clue sightlines.

2. **Puzzle Dependency Graph & Hard Gate (Pick by Mode)**:
   - **If `Solo` (`escape-room-solo`):**
     - Author `design/puzzle_graph.json` (backward PDC from `exit_door`, `>= 2` parallel branches, 3 progressive hints per node, mapped to `KeyLock`, `KeypadLock`, `InspectableClue`, `SlidingDrawer`, `LeverSwitch`, or `WeightPlate`).
     - Run `node .agents/skills/escape-room-solo/scripts/validate-pdc.mjs design/puzzle_graph.json` and fix errors until it exits `0`.
   - **If `2-Player Offline Co-op` (`escape-room-coop-offline`):**
     - Follow `escape-room-coop-offline` (`FNV-1a` + `mulberry32` shared seed, strict `RoleAView` vs. `RoleBView` isolation, non-repetitive asymmetric channels, Two-Device offline seed mode + Single-Device Pass-and-Play Curtain toggle).
     - Author `design/coop_puzzle_graph.json`, run `node .agents/skills/escape-room-coop-offline/scripts/validate-coop-graph.mjs design/coop_puzzle_graph.json`, and fix errors until it exits `0`.
   - **Do not write PlayCanvas gameplay code until the mode's validator exits `0`.**

3. **Audio Sourcing & Cleaning (Freesound MCP + `clean-audio.mjs`)**:
   - Configure `.agents/mcp_config.json` from `playcanvas-pwa-polish`'s `references/mcp_config.windows.json` or `references/mcp_config.unix.json` using `${FREESOUND_API_KEY}`.
   - Use the `freesound` MCP server following `playcanvas-pwa-polish`: `license: CC0` (or `CC-BY` with `writeFiles: true`), `minRating: 4`, SFX `0.2s–2.5s` (`singleEvent: true`), ambience `10s–30s` (`loop: true`).
   - Download preview `.mp3` clips to `assets/audio/raw/` (gitignored).
   - Run `node .agents/skills/playcanvas-pwa-polish/scripts/clean-audio.mjs` to generate normalized mono `96k` `.mp3` files in `assets/audio/`, and expose final clips under `public/audio/` for relative runtime loading (`./audio/<name>.mp3`).

4. **Implementation (`playcanvas/skills` + `playcanvas-pwa-polish` + `playcanvas-adaptive-controls`)**:
   - Use official PlayCanvas skills (`inspect-glb`, `calibrate-model`, `assemble-scene`, `configure-animation`, `light-scene`, `load-assets`, `reduce-draw-calls`, `reuse-scripts`, `apply-conventions`).
   - Update `assets/assets_manifest.json` with calibrated character and prop metadata. Place all entities from `.glb` `aabb` bounds via semantic anchors — never guess raw Y heights.
   - Follow `playcanvas-pwa-polish` (1 `SHADOWUPDATE_REALTIME` directional key light `512–1024` + non-shadow NW bounce fill light + warm hemisphere/ambient, no mobile bloom/SSAO, static + per-wall batch groups, `<120` draw calls at every 360° orbit quadrant, DPR cap `1.5`, box colliders only, character-to-prop scale calibration, installable offline PWA manifest/icons/`sw.js`, Web Audio unlock on first tap, `localStorage` autosave, mobile landscape prompt, Inspect Mode camera tween).
   - Follow `playcanvas-adaptive-controls` (unified `Idle`/`Walk`/`Run`/`Interact` controller, articulated stride-synced gait or calibrated `.glb` animations, PC `WASD`/Arrows + `Shift` + Left-Click floor walk / prop auto-walk interact + Right-Drag/`Q`·`R` 360° orbit + `E` interact + `1–9` inventory hotkeys + `Esc`/`Space`/Right-Click exit, mobile smart-tap vs. floating left joystick + DPR-normalized right touch-drag look + two-finger pinch zoom + proximity action button + Inspect tilt/reset + padded hitboxes + floating diegetic world prompts).
   - Register `SoundComponentSystem` and `AudioHandler` in `src/main.ts` if using PlayCanvas audio components.

5. **Verification (`inspect-runtime` + `verify-pixels`)**:
   - Run typecheck, unit tests, and production build until all pass.
   - Run the app and verify live state, entity grounding, character proportions, 360° dynamic cutaway flips, real-time shadow mode, draw-call budget (`<120` at every angle), and offline PWA reload using `inspect-runtime` / headless Playwright.
   - Visually inspect screenshots across SE/SW/NW/NE orbit angles, Inspect Mode, and mobile viewport using `verify-pixels` / screenshot review.
   - Update `.context/HANDOFF.md` with verified status and remaining work.
