---
name: playcanvas-adaptive-controls
description: Implement a unified desktop and mobile PWA 3rd-person character controller with Idle/Walk/Run/Interact states, virtual joystick, DPR-normalized touch look, and Inspect Mode interaction.
---

# PlayCanvas Adaptive Controls

Use this skill when building or modifying character movement, camera orbit, input handling, or puzzle interaction. Check `reuse-scripts` and `configure-animation` before writing custom locomotion or animation code.

## 1. Unified 3rd-Person Character Controller

- Use a single simulation controller driven by a device-agnostic input state:
  - `moveX`, `moveY` (`-1..1`, camera-relative)
  - `sprint` (`boolean`)
  - `lookDeltaX`, `lookDeltaY` (accumulated radians/degrees per frame, consumed each update)
  - `interact` (edge-triggered boolean)
  - `exitInspect` (edge-triggered boolean)
- Drive character animation through 4 states:
  - `Idle`: movement magnitude near `0`
  - `Walk`: movement magnitude below sprint threshold
  - `Run`: sprint active (desktop `Shift` or mobile joystick pushed to outer ring)
  - `Interact`: brief trigger animation when activating a lock, drawer, lever, or clue
- Move relative to the active camera's horizontal forward/right vectors, smoothly slerp character facing toward movement direction, and keep collision volumes box-shaped.

## 2. Desktop Controls

- **Movement**: `WASD` or Arrow keys (`Shift` to `Run`).
- **Camera Orbit**: Mouse drag or Pointer Lock to orbit yaw/pitch (clamp pitch to avoid flipping under the floor or overhead).
- **Interact**: `E` key or Left-Click on the focused/in-range puzzle prop.
- **Inspect Mode**: `Esc` exits Inspect Mode and returns camera control to 3rd-person follow.

## 3. Mobile PWA Touch Controls

Render touch controls when touch input is available (`pointer: coarse` or `ontouchstart in window`), keeping all controls inside `env(safe-area-inset-*)`:

- **Left-Half Floating Virtual Joystick**:
  - Track a dedicated `pointerId` started on the left half of the screen.
  - Anchor the joystick ring where the thumb touches; clamp knob travel to a fixed radius.
  - Pushing near the outer ring threshold enables `Run`.
  - Release resets `moveX = 0`, `moveY = 0`, `sprint = false` and hides the joystick.
- **Right-Half DPR-Normalized Touch-Drag Look**:
  - Track a separate `pointerId` started on the right half of the screen so movement and camera orbit work simultaneously.
  - Normalize drag deltas by device pixel ratio (`delta / Math.min(window.devicePixelRatio || 1, 1.5)`) so look sensitivity feels consistent across low- and high-DPR phones.
- **Proximity "Inspect / Use" Button**:
  - Show a thumb-friendly button (`>= 56px × 56px`) on the lower right only when the player is within interaction range of an interactable prop.
  - Label it dynamically with the active target action (for example `Inspect Safe`, `Pull Lever`, `Open Drawer`).
- **Inspect Mode Interaction**:
  - Hide movement joystick while in Inspect Mode.
  - Support direct tap/click raycasting on interactive puzzle parts (keypad digits, lock dials, drawer handles, clue flip).
  - Always display a clear `Back` / `Exit` button inside Inspect Mode to mirror desktop `Esc`.
