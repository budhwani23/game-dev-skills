---
name: playcanvas-pwa-polish
description: Enforce PlayCanvas mobile PWA budgets, AABB-based semantic placement, character-to-prop scale calibration, installable offline PWA packaging (manifest, icons, service worker), Freesound MCP audio sourcing/cleaning, localStorage autosave, orientation prompts, and Inspect Mode camera tweening.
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

## 2. Character-to-Prop Scale & Proportion Calibration

Never size a procedural or `.glb` player character in isolation. Calibrate the character's measured AABB against the room's hero furniture before locking camera framing or collision radii:

- **Width vs. Seating (`charBodyWidth / chairWidth`)**: `<= 0.90` (target `0.75–0.88`). Shoulders, arms, coat/skirt flare, and headwear brim must fit within chair width so the character never looks wider than room seating.
- **Height vs. Doorway (`charHeight / doorHeight`)**: `0.50–0.65` for stylized low-poly dioramas (`0.75–0.85` for realistic scale), preserving generous doorway headroom (`doorHeight >= 1.55 × charHeight` in dioramas; `>= 1.18 ×` realistic).
- **Height vs. Desk / Counter (`deskTopY / charHeight`)**: `0.55–0.72` for stylized dioramas (`0.42–0.50` realistic), while keeping character head/hat clearly above chair backrests (`charHeight >= 1.15 × chairBackTopY`).
- **Collision Radius & Ground Footprint**: Keep horizontal `playerRadius <= 0.50 × charBodyWidth` and size contact shadow discs / floor walk markers proportionally (`shadowRadius <= 0.55 × charBodyWidth`) so movement hugs furniture without invisible gaps.
- **Camera Follow Target Y**: Aim 3rd-person follow cameras at `~0.60–0.70 × charHeight` (chest/shoulder level) and re-tune whenever character scale changes.
- **Non-Sinking Animation Grounding**: Ensure idle breathing and walk bob offsets stay `>= 0` (for example `(Math.sin(phase) * 0.5 + 0.5) * amp`) so boots/feet never sink below `floorY`.
- **Runtime Verification Gate**: In headless Playwright/`inspect-runtime` verification, measure character local AABB dimensions (`localWidthX`, `localDepthZ`, `height`, `minY`) and hero prop dimensions (`doorHeight`, `deskTopY`, `chairWidth`), assert ratio bounds programmatically, and visually inspect a screenshot of the character beside seating and desk furniture.

## 3. Mobile PWA Performance Budgets

- **Lighting**:
  - 1 directional light with shadow resolution capped at `512`–`1024`.
  - 1 warm hemisphere/ambient light (`app.scene.ambientLight` or hemisphere fill).
  - No bloom, no SSAO, and no expensive post-processing passes on mobile.
  - **Dynamic Moving-Character Shadows**: never leave `SHADOWUPDATE_THISFRAME` frozen on a directional light when a 3rd-person character moves through the room, or the character's cast shadow stays stranded at spawn. Use `SHADOWUPDATE_REALTIME` on the single directional key light and keep total real-time draw calls **under 120** by setting `castShadows: false` on small/flush/recessed details (knobs, plaques, wall tiles, books inside shelves, belts/scarves/hands/hair) and all 4 dynamic cutaway outer wall slabs, while keeping `castShadows: true` on hero furniture and the character's main body silhouette. Add a subtle non-shadow directional bounce fill light from the opposite azimuth (`castShadows: false`, e.g., NW fill against a SE key) so exterior furniture backs stay softly lit across 360° orbit with zero extra shadow cost. Keep any foot contact-shadow disc subtle (`opacity ~0.25–0.30`) so it grounds boots without clashing with the live directional shadow. Verify via `inspect-runtime` that `shadowUpdateMode === SHADOWUPDATE_REALTIME` (`2`), draw calls stay `< 120` while walking and orbiting, and inspect post-walk screenshots confirming the shadow stays anchored to the character's boots.
- **Batching and Draw Calls**:
  - Mark static room architecture and non-moving floor props for Static Batching (`room-static`) and place each dynamic cutaway wall's non-interactive geometry in its own **per-wall static batch group** (`wall-north`, `wall-south`, `wall-east`, `wall-west`, never shared with interactive/outlineable props), then call `app.batcher.generate()`.
  - Keep total draw calls **under 120** across every 360° orbit quadrant (verify with `inspect-runtime` or the PlayCanvas Inspector).
- **Resolution Scaling**:
  - Cap device pixel ratio with `Math.min(window.devicePixelRatio, 1.5)` (via `graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio, 1.5)`).
- **Colliders**:
  - Use **box colliders only** (`collision.type = 'box'`) for room walls, furniture, and props. Never use mesh colliders on mobile.
- **Component Systems**:
  - Remember `src/main.ts` uses `AppBase`; explicitly register `SoundComponentSystem` and `AudioHandler` before calling `addComponent('sound')` or loading `.mp3` assets.

## 4. Freesound MCP Audio Pipeline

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

## 5. PWA Survival and UX Polish

- **Autosave**: persist solved PDC node IDs, collected inventory items, and toggled prop states to `localStorage` under a versioned key (for example `escape_room_save_v1`). Provide a clean reset action for New Game / Replay.
- **Orientation Prompt**: on touch/mobile viewports where `window.innerHeight > window.innerWidth`, show a lightweight landscape orientation prompt overlay without crashing or resetting game state.
- **Inspect Mode Camera Tween**: when inspecting a lock, note, drawer, or keypad, smoothly tween the camera position and rotation (eased position lerp + quaternion slerp, ~0.35s–0.5s) to the prop's close-up inspect anchor. Tween cleanly back to the 3rd-person follow camera on exit.
- **Installable Offline PWA Packaging**:
  - Ship `public/manifest.webmanifest` with `display: "standalone"`, relative `start_url` / `scope: "./"`, `theme_color`, `background_color`, and separate `"any"` (`192×192`, `512×512`) and `"maskable"` (`512×512`, emblem inside central `~68%` safe circle) PNG icons. Include iOS Home Screen tags (`apple-touch-icon` `180×180`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-mobile-web-app-title`).
  - Generate an offline precaching `sw.js` at build time with content-hashed cache invalidation (deleting old caches on `activate` + calling `clients.claim()`) that handles `> 2 MB` WebGL engine bundles (note Workbox's default `2 MiB` cap if using `vite-plugin-pwa`). Register the service worker only in production (`import.meta.env.PROD`).
  - Surface a subtle Start-screen `beforeinstallprompt` **Install App** button where supported, plus an iOS *Share → Add to Home Screen* hint.
  - **Runtime Verification Gate**: verify `./manifest.webmanifest` and all declared icons return HTTP `200`, an active service worker controls the page (`navigator.serviceWorker.controller !== null`), and a full offline reload (`context.setOffline(true)`) boots the PlayCanvas app with `0` console, page, or failed-request errors.
