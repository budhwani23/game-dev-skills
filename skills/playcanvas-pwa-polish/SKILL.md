---
name: playcanvas-pwa-polish
description: Enforce PlayCanvas mobile PWA budgets, AABB-based semantic placement, Freesound MCP audio sourcing/cleaning, localStorage autosave, orientation prompts, and Inspect Mode camera tweening.
---

# PlayCanvas PWA Polish

Apply these rules whenever assembling, lighting, adding audio to, or optimizing a PlayCanvas escape room PWA. Resolve bundled helper files (`scripts/clean-audio.mjs`, `references/mcp_config.windows.json`, and `references/mcp_config.unix.json`) relative to this skill directory. Pair with official PlayCanvas skills (`inspect-glb`, `calibrate-model`, `reduce-draw-calls`, `inspect-runtime`, `light-scene`).

## 1. AABB Spatial Placement

- Always compute bounding boxes (`BoundingBox` / `aabb`) from loaded `.glb` mesh instances after applying calibration scale and yaw.
- Resolve semantic anchors mathematically — **never hardcode guessed Y heights**:
  - `floor`: `y += floorY - childAabb.getMin().y`
  - `onTopOf`: `y += parentAabb.getMax().y - childAabb.getMin().y` (plus requested `offsetX` / `offsetZ` in parent space)
  - `wall`: position along the wall plane, then offset inward along the wall normal by `childHalfExtent` along that axis plus `inset`
- Recompute colliders from the final calibrated `aabb` bounds.

## 2. Mobile PWA Performance Budgets

- **Lighting**:
  - 1 directional light with shadow resolution capped at `512`–`1024`.
  - 1 warm hemisphere/ambient light (`app.scene.ambientLight` or hemisphere fill).
  - No bloom, no SSAO, and no expensive post-processing passes on mobile.
- **Batching and Draw Calls**:
  - Mark static room architecture and non-moving props for Static Batching and call `app.batcher.generate()`.
  - Keep total draw calls **under 120** (verify with `inspect-runtime` or the PlayCanvas Inspector).
- **Resolution Scaling**:
  - Cap device pixel ratio with `Math.min(window.devicePixelRatio, 1.5)` (via `graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio, 1.5)`).
- **Colliders**:
  - Use **box colliders only** (`collision.type = 'box'`) for room walls, furniture, and props. Never use mesh colliders on mobile.
- **Component Systems**:
  - Remember `src/main.ts` uses `AppBase`; explicitly register `SoundComponentSystem` and `AudioHandler` before calling `addComponent('sound')` or loading `.mp3` assets.

## 3. Freesound MCP Audio Pipeline

Configure the target game project's `.agents/mcp_config.json` using the bundled template for your OS:

- Windows: `references/mcp_config.windows.json` (wraps `npx` via `cmd /c npx`)
- macOS / Linux: `references/mcp_config.unix.json`

Both reference `${FREESOUND_API_KEY}` from the environment — never hardcode secrets. Add `.env` and `assets/audio/raw/` to the game project's `.gitignore`.

When sourcing sound effects and room ambience through the `freesound` MCP server:

- Filter with `license: CC0` (or `CC-BY` with `writeFiles: true` so attribution is saved).
- Require `minRating: 4`.
- **SFX** (clicks, locks, drawers, levers, footsteps): duration `0.2s–2.5s`, `singleEvent: true`.
- **Ambience loops** (room tone, vent hum, clock tick): duration `10s–30s`, `loop: true`.
- Save downloaded preview `.mp3` files into `assets/audio/raw/` (gitignored).
- Process all raw clips into production audio (requires `ffmpeg` on `PATH`):

```bash
node <skill-directory>/scripts/clean-audio.mjs
```

- Output goes to `assets/audio/` as mono `96k` `.mp3` files with leading silence trimmed and loudness normalized.
- Copy or reference final `.mp3` files in `public/audio/` (or configure Vite) so relative runtime paths (`./audio/<name>.mp3`) resolve in production builds.
- **Autoplay compliance**: unlock/resume the Web Audio `AudioContext` on the first user gesture (`pointerdown`, `touchstart`, `click`, or `keydown`).

## 4. PWA Survival and UX Polish

- **Autosave**: persist solved PDC node IDs, collected inventory items, and toggled prop states to `localStorage` under a versioned key (for example `escape_room_save_v1`). Provide a clean reset action for New Game / Replay.
- **Orientation Prompt**: on touch/mobile viewports where `window.innerHeight > window.innerWidth`, show a lightweight landscape orientation prompt overlay without crashing or resetting game state.
- **Inspect Mode Camera Tween**: when inspecting a lock, note, drawer, or keypad, smoothly tween the camera position and rotation (eased position lerp + quaternion slerp, ~0.35s–0.5s) to the prop's close-up inspect anchor. Tween cleanly back to the 3rd-person follow camera on exit.
