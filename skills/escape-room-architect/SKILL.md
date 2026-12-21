---
name: escape-room-architect
description: Design original 3rd-person escape room puzzles via walkthrough research, backward Puzzle Dependency Charts (PDC), semantic room layout, and automated DAG validation.
---

# Escape Room Architect

Use this skill whenever designing a new escape room scenario before writing any PlayCanvas scene or gameplay code. Resolve bundled helper files (`scripts/validate-pdc.mjs` and `references/assets_manifest.example.json`) relative to this skill directory. Do not skip Phase 3.

## Phase 1: Research and Mechanics Synthesis

1. Search walkthroughs and puzzle breakdowns from top escape games matching the target theme:
   - **Escape Simulator** (compact tactile rooms, physical object inspection, clear signifiers)
   - **The Room** (layered lockboxes, mechanical reveals, hidden switches)
   - **We Were Here** (symbol translation, spatial cross-referencing, paired logic)
   - **Zero Escape** (thematic story-driven ciphers, multi-stage meta-locks)
2. Extract **3–4 distinct physical or logic mechanics** (for example: rotational dial alignment, weight/counterweight trigger, UV/hidden symbol lookup, multi-switch circuit order).
3. Remix those mechanics into an **original premise** with a clear escape goal and cohesive environmental storytelling. Never clone an existing room layout, puzzle sequence, or branded narrative.
4. Save the synthesis to `design/mechanics_brief.md` with:
   - Premise and player goal
   - Extracted inspiration mechanics (with game references)
   - Original remixed puzzle beats
   - Planned ambient/SFX audio cues (for Freesound MCP sourcing)

## Phase 2: Backward Puzzle Dependency Chart (PDC) and Room Layout

Build the puzzle graph **backward from `exit_door`** to independent starting clues/states. Copy `references/assets_manifest.example.json` to `assets/assets_manifest.json` in the target game project as a starter schema for character and prop calibration metadata.

### Requirements

- `goal` must be `"exit_door"`.
- Include **at least 2 parallel branches** that can be solved independently and converge before or at `exit_door`.
- Include **3 progressive hints** per puzzle node:
  1. Gentle nudge (points attention toward the relevant area or prop)
  2. Specific observation (clarifies the clue relationship or interaction)
  3. Explicit solution step (states exactly what action solves the puzzle)
- Map every puzzle node to one of the 6 core engine mechanics:
  - `KeyLock`
  - `KeypadLock`
  - `InspectableClue`
  - `SlidingDrawer`
  - `LeverSwitch`
  - `WeightPlate`

### `design/puzzle_graph.json` Schema

```json
{
  "title": "Original Room Title",
  "goal": "exit_door",
  "nodes": [
    {
      "id": "drawer_note",
      "title": "Desk Note",
      "mechanic": "InspectableClue",
      "requires": [],
      "reward": "safe_code_hint",
      "hints": [
        "Check the furniture near the center of the room.",
        "A clue is tucked inside the desk drawer.",
        "Interact with the desk drawer and read the note for the first two digits."
      ]
    },
    {
      "id": "exit_door",
      "title": "Main Exit Door",
      "mechanic": "KeyLock",
      "requires": ["branch_a_node", "branch_b_node"],
      "hints": [
        "The exit door needs both security locks cleared.",
        "Inspect the door frame indicators to see which lock remains.",
        "Use the recovered key after flipping the breaker lever to open the exit door."
      ]
    }
  ]
}
```

### `design/room.json` Schema (Semantic Anchors)

Reference prop IDs from `assets/assets_manifest.json`. Express placement with semantic anchors (`floor`, `onTopOf`, `wall`) — **never guess raw Y heights**.

```json
{
  "room": {
    "width": 6,
    "depth": 6,
    "height": 3.2
  },
  "placements": [
    {
      "id": "desk_01",
      "assetId": "desk_01",
      "anchor": { "type": "wall", "wall": "north", "offsetAlong": -1.2, "inset": 0.05 },
      "yawDeg": 0
    },
    {
      "id": "safe_01",
      "assetId": "safe_01",
      "anchor": { "type": "onTopOf", "targetId": "desk_01", "offsetX": 0.3, "offsetZ": 0.0 },
      "yawDeg": -15
    },
    {
      "id": "door_01",
      "assetId": "door_01",
      "anchor": { "type": "wall", "wall": "south", "offsetAlong": 0, "inset": 0 },
      "yawDeg": 180
    }
  ]
}
```

## Phase 3: Hard Gate — DAG Validation

Run the bundled validator relative to this skill directory immediately after generating `design/puzzle_graph.json`:

```bash
node <skill-directory>/scripts/validate-pdc.mjs design/puzzle_graph.json
```

- Fix every reported error (cycles, missing prerequisite IDs, unreachable nodes, softlocks, missing `exit_door`) and re-run until exit code is `0`.
- Address any warnings for missing 3-tier hints, unknown mechanic names, or fewer than 2 parallel branches.
- **Do not write PlayCanvas gameplay code until `validate-pdc.mjs` exits `0`.**
