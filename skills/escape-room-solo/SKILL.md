---
name: escape-room-solo
description: Design and validate single-player backward Puzzle Dependency Charts (design/puzzle_graph.json) with parallel branches, 6 core escape mechanics, 3-tier progressive hints, and automated DAG validation via validate-pdc.mjs.
---

# Escape Room Solo (Backward PDC)

Use this skill for **single-player** escape rooms after completing theme synthesis and spatial room layout in **`escape-room-architect`** (`design/mechanics_brief.md`, `design/room.json`, `assets/assets_manifest.json`). Resolve bundled helper files (`scripts/validate-pdc.mjs` and `references/puzzle_graph.example.json`) relative to this skill directory. Do not skip Phase 2.

## Phase 1: Backward Puzzle Dependency Chart (`design/puzzle_graph.json`)

Build the puzzle graph **backward from `exit_door`** to independent starting clues/states, modeled on `references/puzzle_graph.example.json`.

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
        "Check the writing desk along the north wall.",
        "A clue is tucked inside the unlocked left drawer.",
        "Open the desk drawer and read the note for the safe code."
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

## Phase 2: Hard Gate — DAG Validation

Run the bundled validator relative to this skill directory immediately after generating `design/puzzle_graph.json`:

```bash
node <skill-directory>/scripts/validate-pdc.mjs design/puzzle_graph.json
```

- Fix every reported error (cycles, missing prerequisite IDs, unreachable nodes, softlocks, missing `exit_door`) and re-run until exit code is `0`.
- Address any warnings for missing 3-tier hints, unknown mechanic names, or fewer than 2 parallel branches.
- **Do not write PlayCanvas gameplay code until `validate-pdc.mjs` exits `0`.**
