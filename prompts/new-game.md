# New Escape Room Game Prompt

Copy the prompt below, replace every `[BRACKETED]` placeholder, and paste it into your coding agent inside your PlayCanvas project (with `playcanvas/skills` and this repository's skills installed).

---

Build a new 3rd-person low-poly Escape Room PWA in PlayCanvas using the installed skills, MCP server, and bundled helper scripts.

## Game Brief
- **Theme**: `[THEME]` (e.g., Abandoned Observatory, Clockwork Study, Subterranean Vault)
- **Setting**: `[SETTING]` (e.g., Single circular stone chamber with brass instruments)
- **Visual Style**: `[VISUAL_STYLE]` (e.g., Stylized low-poly, warm lamp light vs. cool moonlight)
- **Story Hook**: `[STORY_HOOK]` (e.g., You are locked in by the curator; recover the star key before dawn)
- **Target Playtime**: `[PLAYTIME_MINUTES]` minutes (e.g., 8–12)

## Required Execution Pipeline (Do Not Skip Stages)

1. **Design & Hard Gate (`escape-room-architect`)**:
   - Follow `escape-room-architect` (`SKILL.md`).
   - Research mechanics from *Escape Simulator*, *The Room*, *We Were Here*, and *Zero Escape* matching the theme, then save an original premise and 3–4 remixed mechanics to `design/mechanics_brief.md`.
   - Copy `references/assets_manifest.example.json` (from `escape-room-architect`) to `assets/assets_manifest.json` as your starter manifest.
   - Author `design/puzzle_graph.json` (backward PDC from `exit_door`, at least 2 parallel branches, 3 progressive hints per node, mapped to `KeyLock`, `KeypadLock`, `InspectableClue`, `SlidingDrawer`, `LeverSwitch`, or `WeightPlate`) and `design/room.json` (semantic anchors only).
   - Run `node <escape-room-architect-dir>/scripts/validate-pdc.mjs design/puzzle_graph.json` (for example `.agents/skills/escape-room-architect/scripts/validate-pdc.mjs`) and fix errors until it exits `0`.

2. **Audio Sourcing & Cleaning (Freesound MCP + `clean-audio.mjs`)**:
   - Configure `.agents/mcp_config.json` from `playcanvas-pwa-polish`'s `references/mcp_config.windows.json` or `references/mcp_config.unix.json` using `${FREESOUND_API_KEY}`.
   - Use the `freesound` MCP server following `playcanvas-pwa-polish`: `license: CC0` (or `CC-BY` with `writeFiles: true`), `minRating: 4`, SFX `0.2s–2.5s` (`singleEvent: true`), ambience `10s–30s` (`loop: true`).
   - Download preview `.mp3` clips to `assets/audio/raw/` (gitignored).
   - Run `node <playcanvas-pwa-polish-dir>/scripts/clean-audio.mjs` (for example `.agents/skills/playcanvas-pwa-polish/scripts/clean-audio.mjs`) to generate normalized mono `96k` `.mp3` files in `assets/audio/`, and expose final clips under `public/audio/` for relative runtime loading (`./audio/<name>.mp3`).

3. **Implementation (`playcanvas/skills` + `playcanvas-pwa-polish` + `playcanvas-adaptive-controls`)**:
   - Use official PlayCanvas skills (`inspect-glb`, `calibrate-model`, `assemble-scene`, `configure-animation`, `light-scene`, `load-assets`, `reduce-draw-calls`, `reuse-scripts`, `apply-conventions`).
   - Update `assets/assets_manifest.json` with calibrated character and prop metadata. Place all entities from `.glb` `aabb` bounds via semantic anchors — never guess raw Y heights.
   - Follow `playcanvas-pwa-polish` (1 directional light 512–1024 shadows + 1 warm hemisphere light, no mobile bloom/SSAO, Static Batching, `<120` draw calls, DPR cap `1.5`, box colliders only, Web Audio unlock on first tap, `localStorage` autosave, mobile landscape prompt, Inspect Mode camera tween).
   - Follow `playcanvas-adaptive-controls` (unified `Idle`/`Walk`/`Run`/`Interact` controller, desktop `WASD`/Arrows + mouse drag/Pointer Lock + `E`/Left-Click + `Esc`, mobile floating left virtual joystick + DPR-normalized right touch-drag look + proximity Inspect/Use button + direct Inspect Mode tap).
   - Register `SoundComponentSystem` and `AudioHandler` in `src/main.ts` if using PlayCanvas audio components.

4. **Verification (`inspect-runtime` + `verify-pixels`)**:
   - Run `npm run typecheck`, `npm run lint`, and `npm run build` until all pass.
   - Run the app and verify live state, entity placement, and draw-call budget (`<120`) using `inspect-runtime`.
   - Capture deterministic screenshots and verify rendering integrity using `verify-pixels`.
   - Update `.context/HANDOFF.md` with verified status and remaining work.
