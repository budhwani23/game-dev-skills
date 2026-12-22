---
name: playcanvas-adaptive-controls
description: Implement a zero-friction hybrid desktop and mobile PWA 3rd-person diorama controller with Idle/Walk/Run/Interact states, click/tap-to-walk, auto-walk interact, right-drag/Q·R orbit, smart-tap floating joystick, pinch zoom, inspect tilt/reset, padded hitboxes, and diegetic world prompts.
---

# PlayCanvas Adaptive Controls

Use this skill when building or modifying character movement, camera orbit, input handling, or puzzle interaction in 3rd-person rooms and cutaway diorama escape rooms. Check `reuse-scripts` and `configure-animation` before writing custom locomotion or animation code.

## 1. Unified Hybrid 3rd-Person Character Controller

Drive a single simulation controller from a device-agnostic input state:

- `moveX`, `moveY` (`-1..1`, camera-relative horizontal plane)
- `sprint` (`boolean`)
- `lookDeltaX`, `lookDeltaY` (degrees accumulated per frame, consumed each update)
- `zoomDelta` (wheel or pinch delta, consumed each update)
- `inspectDragX`, `inspectDragY` (close-up tilt/orbit deltas inside Inspect Mode)
- `orbitKeyDir` (`-1 | 0 | 1` for keyboard yaw orbit)
- `selectSlot` (`number | null`, edge-triggered inventory hotkey `1–9`)
- `interact` (edge-triggered boolean)
- `exitInspect` (edge-triggered boolean)

Support **both** direct movement and goal-driven navigation:

- **Direct movement**: `WASD`/Arrows or Floating Left Joystick moves relative to active camera horizontal forward/right vectors. Any manual movement immediately cancels active auto-walk.
- **Click/Tap-to-Walk**: clicking/tapping open floor places a subtle pulsing ground target marker and walks smoothly there, sliding along box colliders.
- **Click/Tap Prop → Auto-Walk & Interact**: clicking/tapping an interactive prop walks to a guaranteed walkable approach point outside furniture colliders (with a short stuck-progress fallback), faces the prop, triggers `Interact`, and activates/inspects it.
- **4 Animation States**: `Idle`, `Walk`, `Run` (PC `Shift` or mobile joystick outer ring), and `Interact` (brief reach/lean trigger). Smoothly slerp facing yaw toward movement; keep collision volumes box-shaped.
- **Natural Articulated Locomotion & Stride-Synced Animation**:
  - **Analytic 2-Bone Leg IK (`hip → knee → ankle`)**: Solve leg poses via law-of-cosines IK from a **linear ground-locked stance foot trajectory** (`y = 0`, sweeping linearly backward under the hip) and a smooth **parabolic swing lift** (`y = sin(πt) * lift`), paired with **geometric pelvis drop** at stride contact (lowest at heel-strike, upright at passing) and **ankle pitch compensation** (flat mid-stance, gentle heel-strike & toe-off roll) — never swing rigid sine-wave legs or let boots float/tilt into the floor.
  - **Distance-Locked Cycle & Zero Phase Lag**: Advance the 2-step gait cycle (`u ∈ [0, 1)`) strictly from **actual post-collision ground distance moved** (`u = (u + (actualMove / (2 * stepLength))) % 1`) to eliminate foot-sliding and wall-moonwalking. Trigger footstep cues at `u = 0` and `u = 0.5`. **Never low-pass filter oscillating gait angles directly** (causes phase lag & foot-sliding); damp only continuous `locoBlend`/`runBlend` weights feeding the IK targets, and apply idle breathing to `torso.y` (never `body.y`) so boots stay glued to `y = 0` at rest.
  - **Forward-Aligned Steering & Continuous Blending**: Scale horizontal speed by heading alignment (`cos(angleDiff)`) so sharp turns/reversals pivot cleanly instead of crab-sliding sideways or backward, with gentle acceleration/deceleration and click/tap-to-walk arrival ramp-down.
  - **Secondary Motion & Verification Gate**: Add opposite arm swing with forward elbow bend, pelvis/torso counter-rotation (`Y` twist), gentle lateral weight shift onto the planted foot, turn bank, and head stabilization. Verify via Playwright/`inspect-runtime` mid-walk (`minY ≈ 0`, zero levitation) and inspect at least two consecutive mid-walk screenshots alongside idle/post-walk frames.

## 2. PC Controls (Hybrid Diorama — Zero Click/Orbit Conflict)

- **Move**: `WASD` or Arrow keys (`Shift` to `Run`) **OR** **Left-Click on floor**.
- **Interact**: **Left-Click on prop** (auto-walks into range, then interacts) **OR** **`E`** key when near.
- **Orbit & Zoom**: **Right-Click + Drag** (or Middle-Click drag, or **`Q` / `R`** keys) to orbit; **Scroll Wheel** to zoom. **Never bind camera orbit to Left-Click drag in diorama room mode**, so small mouse jitter never steals clicks from props.
- **Inventory**: Number keys **`1–9`** or click slot → click target (avoid drag-and-drop).
- **Hover Feedback**: Outline highlight + contextual cursor/icon cue (`Look` eye, `Open/Take` hand, `Use/Puzzle` gear).

## 3. Mobile PWA Touch Controls (One-Handed + Dual-Thumb Hybrid)

Keep all touch UI inside `env(safe-area-inset-*)` and update floating overlays via CSS `transform` (outside full HUD re-renders):

- **Smart Tap vs. Floating Left Joystick**:
  - Track touch pointers in a map (`startX`, `startY`, `x`, `y`, `isLeft`, `dragging`).
  - Wait for a **`~10 px` deadzone** before activating the floating left-half joystick (outer ring enables `Run`). Releasing cleanly before the deadzone fires a **Smart Tap** (floor walk or prop walk-and-interact).
- **Right-Half DPR-Normalized Touch-Drag Look**:
  - Dragging on the right half past `~8 px` orbits using `delta / Math.min(window.devicePixelRatio || 1, 1.5)`; short release fires a **Smart Tap**.
- **Two-Finger Pinch to Zoom**:
  - When two touches are active, convert pinch distance delta into `zoomDelta` and cancel single-touch joystick/look until fingers lift.
- **Proximity Action Button**:
  - Show a thumb-friendly button (`>= 60px × 60px`) near the lower right only when within range of an interactable prop, labeled dynamically (`Open Drawer`, `Inspect Safe`, `Use Lamp`).

## 4. Inspect Mode UX

- Tween smoothly in and out (`~0.35–0.40 s` cubic ease-out `Vec3.lerp` + `Quat.slerp`).
- Hide the virtual joystick while inspecting.
- **PC**: **Left-Drag** subtle close-up tilt/orbit, **Scroll Wheel** zoom, **`Right-Click` / `Esc` / `Space`** exit, plus a **Reset View** snap button.
- **Mobile**: **1-finger drag** tilt/orbit, **Pinch** zoom, thumb-sized **`← Back`** and **`Reset View`** buttons, and direct tap picking on 3D dials/bells/tiles/buttons.

## 5. Cross-Platform Forgiveness & Diegetic Signifiers

- **Generous Padded Hitboxes**: Inflate interactive raycast bounding boxes **`1.35×–2.0×`** (stronger padding on touch, with minimum half-extents such as `0.14 m` PC / `0.22 m` touch) to eliminate pixel hunting on small props.
- **Floating Diegetic World-Space Prompt**: Project a clean badge above the nearest in-range prop via `camera.worldToScreen(...)` (`[E]` + contextual Eye/Hand/Gear icon on PC; glowing icon + label on mobile), positioned via CSS `transform: translate3d(...)` so it tracks smoothly at 60 FPS.
- **Cutaway Camera Discipline**: Pair full **360° camera orbit** with `escape-room-architect`'s 4-wall dynamic auto-cutaway (hiding only the wall(s) between the camera and interior with hysteresis) so walls never occlude the player or puzzle stations; only clamp yaw/pitch in fixed 2-wall rooms.
