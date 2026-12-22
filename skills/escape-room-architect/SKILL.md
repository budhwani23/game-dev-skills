---
name: escape-room-architect
description: Design original 3rd-person escape room themes, 4-wall cutaway diorama architecture (6.5–8 m, 360° auto-cutaway), semantic spatial room layouts (design/room.json), flush wall-facing furniture ergonomics, sightline rules, and starter asset manifests before selecting Solo or Co-op puzzle mode.
---

# Escape Room Architect

Use this skill at the start of **every** escape room project — **Solo or 2-Player Co-op** — before writing any puzzle graph or PlayCanvas scene code. It owns theme synthesis, room architecture, ergonomic furniture placement, and the starter asset manifest. Resolve bundled helper files (`references/assets_manifest.example.json`) relative to this skill directory.

## Phase 1: Research and Mechanics Synthesis

1. Search walkthroughs and puzzle breakdowns from top escape games matching the target theme:
   - **Escape Simulator** (compact tactile rooms, physical object inspection, clear signifiers)
   - **The Room** (layered lockboxes, mechanical reveals, hidden switches)
   - **We Were Here** (symbol translation, spatial cross-referencing, paired logic)
   - **Zero Escape** (thematic story-driven ciphers, multi-stage meta-locks)
2. Extract **3–4 distinct physical or logic mechanics** (for example: rotational dial alignment, weight/counterweight trigger, UV/hidden symbol lookup, multi-switch circuit order).
3. Remix those mechanics into an **original premise** with a clear escape goal and cohesive environmental storytelling. Never clone an existing room layout, puzzle sequence, or branded narrative.
4. Save the synthesis to `design/mechanics_brief.md` with:
   - Mode (`Solo` or `2-Player Offline Co-op`)
   - Premise and player goal
   - Extracted inspiration mechanics (with game references)
   - Original remixed puzzle beats
   - Planned ambient/SFX audio cues (for Freesound MCP sourcing)

## Phase 2: 4-Wall Room Architecture & 360° Dynamic Cutaway

1. **Spacious Interior Footprint:**
   - Target **`6.5–8.0 m`** square/rectangular interiors (e.g., `7.0 × 7.0 m`, ceiling `3.2–3.6 m`) for 3rd-person low-poly rooms so the player has comfortable `>= 0.8 m` walkways and breathing room around the hero furniture. Avoid cramped `5 × 5 m` boxes unless intentionally claustrophobic.
2. **All 4 Walls Present with Auto-Cutaway:**
   - Build all **4 walls** (`north`, `south`, `east`, `west`) so 360° orbit always feels like a real room rather than an open stage missing half its walls.
   - Keep **always-visible low cutaway wall stubs** (`~0.20–0.24 m` tall) + outer plinth rims + baseboards around all 4 edges so the room keeps a crisp miniature diorama silhouette even when upper walls hide.
   - Group each upper wall inside its own unmerged container (`WallCutaway_north`, `WallCutaway_south`, `WallCutaway_east`, `WallCutaway_west`). Toggle visibility per frame using the horizontal dot product between `(cameraPos - lookTarget)` and each wall's outward normal, with **hysteresis** (e.g., hide when `dot > 0.24`, show again when `dot < 0.12`, tighter when the camera sits outside the wall plane) to prevent flicker near diagonal angles.
3. **Cutaway Shadow Safety & Wall-Mounted Props:**
   - Set **`castShadows: false`** (keep `receiveShadows: true`) on all 4 outer cutaway wall slabs and wall-mounted decor so orbiting 360° never lets front walls block the directional key light and black out the interior.
   - Parent every wall-affixed object (doors, frames, lock panels, wall clues, windows, fireplace mantel/portrait) to its matching `WallCutaway_<side>` group so it hides cleanly with the wall and never floats in mid-air.
   - Note: Pair with `playcanvas-pwa-polish` to place each cutaway wall's non-interactive static geometry into its own per-wall batch group (`wall-<side>`) while keeping interactive pickable/outlineable props unbatched.

## Phase 3: Semantic Spatial Layout (`design/room.json`) & Ergonomic Rules

Copy `references/assets_manifest.example.json` to `assets/assets_manifest.json` as a starter schema for character and prop calibration metadata. Express every placement using semantic anchors (`floor`, `onTopOf`, `wall`) relative to room dimensions (`ROOM_HALF`) and measured AABBs — **never hardcode guessed Y heights or drift-prone world offsets**.

### Ergonomic Furniture & Sightline Rules

- **Flush Wall-Facing Rule (Zero Dead Alleys):** Wall-facing furniture whose functional front faces inward (writing desks with front drawers & wall-facing chairs, safes, bookcases, cabinets, side tables, fireplaces) **must sit flush against the wall baseboard** (`inset <= 0.05 m`). Never leave an unused `0.4–0.8 m` dead alley behind a wall-facing desk. Only executive/island desks intended to be sat behind facing outward float away from a wall.
- **Tucked Seating & Drawer Clearance:** Place desk chairs cleanly in front of the writing area (`0.10–0.18 m` gap) and offset from sliding drawers so auto-walk and opening animations never clip or pinch.
- **Inward-Facing Decor Seating:** Orient armchairs/benches inward toward the central rug, fireplace, or focal point. Always verify the mesh's local backrest axis vs. yaw visually in screenshots so chairs never face a wall backwards.
- **Unobstructed Clue Sightlines:** Keep tall bookcases/cabinets clear of wall-mounted clue frames and windows. Verify every puzzle station's Inspect Mode camera anchor sits cleanly clear of nearby chairs, walls, and cabinets.
- **Anti-Pinch Walkability:** Confirm every interactive station produces a clear walkable approach point (`computeApproachPoint` outside all furniture box colliders).

### `design/room.json` Schema (Semantic Anchors)

```json
{
  "room": {
    "width": 7.0,
    "depth": 7.0,
    "height": 3.4,
    "cutaway": "auto-4wall"
  },
  "placements": [
    {
      "id": "desk_01",
      "assetId": "desk_01",
      "anchor": { "type": "wall", "wall": "north", "offsetAlong": -1.3, "inset": 0.02 },
      "yawDeg": 0
    },
    {
      "id": "safe_01",
      "assetId": "safe_01",
      "anchor": { "type": "wall", "wall": "north", "offsetAlong": 0.35, "inset": 0.02 },
      "yawDeg": 0
    },
    {
      "id": "orrery_01",
      "assetId": "orrery_01",
      "anchor": { "type": "onTopOf", "targetId": "desk_01", "offsetX": -0.42, "offsetZ": 0.0 },
      "yawDeg": 0
    },
    {
      "id": "door_01",
      "assetId": "door_01",
      "anchor": { "type": "wall", "wall": "north", "offsetAlong": 1.75, "inset": 0.0 },
      "yawDeg": 0
    }
  ]
}
```

## Phase 4: Mode Handoff (Before Any Gameplay Code)

Once `design/mechanics_brief.md`, `design/room.json`, and `assets/assets_manifest.json` are authored, hand off to the puzzle-graph skill matching your mode and pass its DAG hard gate before writing gameplay code:

- **Solo Escape Room:** activate **`escape-room-solo`** → author `design/puzzle_graph.json` and pass `scripts/validate-pdc.mjs`.
- **2-Player Offline Co-op Escape Room:** activate **`escape-room-coop-offline`** → author `design/coop_puzzle_graph.json` and pass `scripts/validate-coop-graph.mjs`.
