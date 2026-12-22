---
name: escape-room-coop-offline
description: Design and build zero-internet 2-player asymmetric co-op PlayCanvas escape rooms using deterministic shared seeds, isolated role views, non-repetitive communication channels, a single-device Pass-and-Play Curtain toggle, and automated co-op graph validation.
---

# Escape Room Co-op Offline

Use this skill after **`escape-room-architect`** (`design/mechanics_brief.md`, `design/room.json`, `assets/assets_manifest.json`) when designing or building a 2-player asymmetric co-op escape room that must run completely offline (no backend, WebSockets, or WebRTC required). Resolve bundled helper files (`scripts/validate-coop-graph.mjs` and `references/coop_puzzle_graph.example.json`) relative to this skill directory. Do not skip Phase 4.

## Phase 1: Deterministic Seed & Zero-Network Sync Contract

1. **Unambiguous session seed**
   - Generate 4–6 character seeds from an unambiguous alphabet that omits `0`, `O`, `1`, `I`, and `L`:
     ```ts
     export const SEED_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
     export const normalizeSeed = (raw: string): string => raw.trim().toUpperCase();
     ```
   - Validate normalized seeds against length and alphabet before starting a session.
2. **Pure deterministic PRNG**
   - Hash the normalized seed string with **FNV-1a (32-bit)** and feed it into **`mulberry32`** to derive every puzzle answer, symbol order, melody contour, switchboard layout, and lock code.
   - **Ban `Math.random()`** from all puzzle generation, shuffling, and clue placement so two offline devices produce bit-identical linked puzzle worlds with zero network packets.
3. **Strict role-view isolation**
   - Separate world generation from role projection:
     - `generateWorldSolution(seed): WorldSolution`
     - `projectRoleView(solution, role: 'A' | 'B'): RoleAView | RoleBView`
   - Room A's scene, procedural textures, audio cues, hints, and DOM receive **only** `RoleAView`; Room B's receive **only** `RoleBView`.
   - Never expose the partner's solution data in DOM attributes, React/UI state, local debug globals, or console logs.

## Phase 2: Non-Repetitive Asymmetric Puzzle Taxonomy

Never repeat *"Player A reads a code -> Player B types it into a keypad"*. Vary the cognitive and communication channel across puzzles so every beat creates a different conversation:

| Channel | Pattern | Design Requirement |
| --- | --- | --- |
| `Setup` | Initial unlocked discovery | Introduces each room's perspective and starting affordance without requiring partner input yet. |
| `SpatialPerspective` | Orthogonal 3D shadows, dual viewpoints, silhouette matching | Require describing shape/orientation from 3D geometry rather than reading digits. |
| `AuditoryContour` | Melody, pitch, or rhythm contour via Web Audio | Always pair audio with a visual pitch/wave contour for muted or accessible play. |
| `ConditionalLogic` | Rulebook vs. randomized switchboard deduction | Rules must be conditional (branching/exclusions), never a 1-to-1 lookup table. |
| `OrthogonalSynthesis` | Split-spectrum visual overlays (e.g., horizontal vs. vertical 7-segment strokes) | Each symbol must be mathematically ambiguous to either player viewing their half alone. |
| `MechanicalEcho` | Cross-room conduit codes, key-cut notch transfer, reverse-seal feedback | An action in one room produces a physical artifact or code that unlocks a mechanism in the other. |
| `SynchronizedClimax` | Final dual-part lock convergence | Both players must supply their role-specific artifact plus the jointly reconstructed solution to escape. |

- Every clue must be **verbally describable without screenshots**, remain **re-inspectable** after discovery, and avoid consumable-item soft-locks.
- Author `design/coop_puzzle_graph.json` following `references/coop_puzzle_graph.example.json`: define `goal` and `nodes[]` with `id`, `title`, `owner` (`"A" | "B" | "both"`), `channel`, `mechanic`, `requires`, and 3 progressive `hints`.

## Phase 3: Dual Play Modes — Two-Device Offline & Pass-and-Play Curtain

Support both play modes from the **same** two room builders and deterministic seed module:

1. **Two-Device Offline Seed Mode (Primary)**
   - Start screen offers **Host (Player A)** (generates and prominently displays the seed code) and **Join (Player B)** (seed input with live normalization and validation).
   - Both rooms run fully offline (including Airplane Mode); no server or peer connection is created.
2. **Single-Device Pass-and-Play Curtain Toggle (Built-In)**
   - Provide a start-screen mode toggle (`Two Devices (Offline Seed)` vs. `Pass-and-Play (1 Device)`).
   - When Pass-and-Play is active, render an in-game HUD button (`Switch to Player B` / `Switch to Player A`).
   - Clicking **Switch** must **immediately** mount a full-viewport opaque atmospheric **Handoff Curtain** (*"Pass device to Player B — Tap to reveal Room B"*) **before** swapping the active room scene, so neither player can glimpse the other's view.
   - Exit any Inspect Mode camera view and pause simulation (`app.timeScale = 0`) while the curtain is visible; resume (`app.timeScale = 1`) only after explicit tap/click confirmation.
   - Persist `RoleAState` and `RoleBState` independently (e.g., `localStorage` keys scoped by `seed` + `role`) while keeping role views strictly isolated. This mode also serves as a solo QA and browser-automation test harness.

## Phase 4: Hard Gate — Co-op Graph Validation & Parity Checks

Run the bundled validator relative to this skill directory immediately after authoring `design/coop_puzzle_graph.json`:

```bash
node <skill-directory>/scripts/validate-coop-graph.mjs design/coop_puzzle_graph.json
```

- Fix every reported error (cycles, missing prerequisite IDs, unreachable or orphan nodes, missing `A -> B` or `B -> A` dependencies, or `goal` not requiring both owners) and re-run until exit code is `0`.
- Address warnings for missing 3-tier hints, non-standard channel names, fewer than 3 distinct asymmetric channels, or consecutive nodes reusing the same asymmetric channel.
- **Do not write PlayCanvas gameplay code until `validate-coop-graph.mjs` exits `0`.**

### Pre-Ship Automated Verification

Before shipping, verify with automated tests:

1. **Deterministic parity:** `generateWorldSolution(seed)` returns deep-equal output across two fresh instances (and varies across distinct seeds).
2. **Zero cross-role leakage:** Serialized `RoleAView` does not contain Room B-only answers and `RoleBView` does not contain Room A-only answers.
3. **Alternating zero-network solve path:** Full A ↔ B progression reaches `exit_door` with zero HTTP/WebSocket/WebRTC requests.
4. **Pass-and-Play curtain:** Triggering Switch mounts the opaque curtain before swapping rooms, sets `app.timeScale = 0`, exits Inspect Mode, and restores each room's independent state on reveal.
