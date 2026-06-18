# AGENTS.md

This is a clean educational + simulation project for visualizing how a computer is built from small electronic structures upward.

The project is becoming a real interactive switch-level digital circuit simulator, not only an educational animation.

Do not use any previous CPU simulator design.
Do not build a full CPU yet.
Do not build full CPU datapath, RAM, cache, pipeline, branch predictor, motherboard, instruction decoder, or full ISA unless the user explicitly requests that milestone.

## Core Direction

The product has three connected goals:

1. A real switch-level digital simulator core.
2. A progressive zoom-out hierarchy from transistor to ALU SUB internals.
3. Visuals that render simulation state instead of duplicating or hardcoding circuit behavior.

The user should feel that each smaller circuit becomes part of the next larger circuit.

## Zoom-Out Hierarchy

The simulator teaches this hierarchy:

```text
Transistor
-> CMOS inverter / NOT gate
-> CMOS NAND gate
-> SR latch
-> Gated D latch
-> D flip-flop
-> 1-bit register cell
-> 4-bit register
-> 8-bit register
-> 32-bit register
-> small register file
-> register file + simple ALU
-> 1-bit full adder
-> 4-bit ripple-carry adder
-> 8-bit ripple-carry adder
-> 32-bit ripple-carry adder
-> ALU ADD internals
-> ALU SUB internals
-> later: ALU logic operation internals
-> later: complete ALU internals
-> later: simple CPU datapath
-> later: instruction decoder
-> later: RAM
-> later: cache
-> later: pipeline
```

The main experience should feel like a progressive zoom-out journey, not a set of disconnected lesson screens.

At every level, the user should understand:

1. What the component does.
2. What it is built from.
3. What larger component it becomes part of.
4. How signals move through it.
5. How the previous level appears inside the current level.
6. What the simulator calculated internally.

## Current Implemented Milestones

The current simulator has these milestones:

1. Single Transistor Switch
2. CMOS Inverter / NOT Gate
3. CMOS NAND Gate
4. SR Latch from NAND Gates
5. Gated D Latch
6. D Flip-Flop
7. 1-Bit Register Cell
8. 4-Bit Register
9. 8-Bit Register
10. 32-Bit Register
11. Small Register File
12. Register File + Simple ALU
13. 1-Bit Full Adder
14. 4-Bit Ripple-Carry Adder
15. 8-Bit Ripple-Carry Adder
16. 32-Bit Ripple-Carry Adder
17. ALU ADD Internals
18. ALU SUB Internals

All existing milestones must remain available and working.

Do not delete previous milestones.
Do not replace previous milestones.
Do not break previous milestones when adding or changing a feature.

## Future Milestone Rule

Do not add milestones beyond Milestone 18 unless the user explicitly requests them.

The next future milestone is ALU logic operation internals, but it is not authorized until explicitly requested.

## Current Near-Term Priority

The current priority is:

1. Keep the simulator core correct.
2. Keep the zoom-out hierarchy clear.
3. Make the UI feel like a progressive zoom-out simulator, not only a tabbed lesson selector.
4. Preserve all existing milestones and controls.
5. Do not add milestones beyond Milestone 18 until explicitly requested.

## Simulator Accuracy Goal

This project must use a real internal simulation model.

The simulator core is the source of truth.

The visual layer must not be the source of truth.

Correct architecture:

```text
simulation core
-> calculated circuit state
-> visual renderer
```

The renderer displays the result of the simulation.
The renderer must not independently decide circuit outputs.

## Preferred Simulation Level

Use switch-level digital simulation.

Signals are:

- `0`
- `1`
- `X` for unknown, invalid, unresolved, or not-yet-resolved states when needed

Do not implement analog SPICE simulation unless explicitly requested later.
Do not simulate full semiconductor physics unless explicitly requested later.
This project should simulate digital circuit behavior, not analog voltage curves.

## Required Simulation Principles

Transistors:

- nMOS conducts when gate = `1`
- pMOS conducts when gate = `0`
- otherwise the transistor is OFF

CMOS gates:

- Outputs should be resolved from transistor/network behavior when appropriate.
- Inverter and NAND behavior should come from simulation modules, not hardcoded display logic.

Latches and flip-flops:

- Must have explicit state.
- Hold behavior must be modeled.
- Invalid states must be represented when needed.
- Clock edge behavior must be modeled, not faked visually.

1-bit register cell:

- Must use D flip-flop behavior plus write-enable selection.
- Write Enable = `1` means store external D on the clock edge.
- Write Enable = `0` means feed old Q back and keep the previous value.

4-bit register:

- Must compose four 1-bit register cells.
- All four cells share the same Clock and Write Enable.
- Write Enable = `1` means store external D[3:0] on the clock edge.
- Write Enable = `0` means each cell feeds old Q back and keeps the previous value.

8-bit register:

- Must compose eight 1-bit register cells.
- All eight cells share the same Clock and Write Enable.
- Write Enable = `1` means store external D[7:0] on the clock edge.
- Write Enable = `0` means each cell feeds old Q back and keeps the previous value.

32-bit register:

- Must compose 32 one-bit register cells.
- All 32 cells share the same Clock and Write Enable.
- Write Enable = `1` means store external D[31:0] on the clock edge.
- Write Enable = `0` means each cell feeds old Q back and keeps the previous value.
- 32-bit unsigned values must be handled safely from 0 to 4294967295.
- Do not use JavaScript signed 32-bit bitwise operators for 32-bit conversion or display.

Small register file:

- Must compose multiple 32-bit registers.
- Current implemented register file has four registers: R0, R1, R2, and R3.
- Read Port A and Read Port B are combinational in this simplified model.
- Changing a read index updates its read output immediately.
- The write port writes one selected register only on a clock edge when Write Enable is `1`.
- Write Enable = `0` means clock edges do not change any register.
- 32-bit unsigned values must still be handled safely from 0 to 4294967295.

Register file + simple ALU:

- Must connect Read Port A and Read Port B from the register file to ALU inputs A and B.
- Current implemented ALU operations are ADD, SUB, AND, and OR.
- ALU results are unsigned 32-bit values.
- SUB underflow wraps in unsigned 32-bit space.
- AND and OR must avoid unsafe signed JavaScript bitwise behavior.
- Zero flag is modeled as result equals 0.
- Carry and overflow are not modeled yet unless explicitly requested later.
- ALU result can write back to one selected destination register only on a clock edge when Write Enable is `1`.
- Write Enable = `0` means the ALU result is visible but write-back is blocked.

1-bit full adder:

- Must add A, B, and Carry In as single bits.
- Must output Sum and Carry Out.
- Sum = A XOR B XOR Cin.
- Carry Out = (A AND B) OR (Cin AND (A XOR B)).
- Intermediate signals must include A XOR B, A AND B, and Cin AND (A XOR B).
- Carry Out becomes Carry In for the next bit in a larger ripple-carry adder.
- Do not implement ALU logic operation internals, complete ALU internals, or CPU datapath unless explicitly requested.

4-bit ripple-carry adder:

- Must compose four 1-bit full adders.
- Must add A[3:0], B[3:0], and Carry In.
- FA0 adds bit 0 with external Carry In.
- FA1 receives FA0 Carry Out.
- FA2 receives FA1 Carry Out.
- FA3 receives FA2 Carry Out.
- Final Carry Out is FA3 Carry Out.
- Simulator results must expose each stage's inputs, Sum, Carry Out, and full-adder intermediate signals.
- Inputs must be limited to unsigned nibble values from 0 to 15.
- Do not implement ALU logic operation internals, complete ALU internals, or CPU datapath unless explicitly requested.

8-bit ripple-carry adder:

- Must compose eight 1-bit full adders.
- Must add A[7:0], B[7:0], and Carry In.
- FA0 adds bit 0 with external Carry In.
- FA1 receives FA0 Carry Out.
- FA2 receives FA1 Carry Out.
- Continue the carry chain through FA7.
- Final Carry Out is FA7 Carry Out.
- Simulator results must expose each stage's inputs, Sum, Carry Out, and full-adder intermediate signals.
- Inputs must be limited to unsigned byte values from 0 to 255.
- Do not implement ALU logic operation internals, complete ALU internals, or CPU datapath unless explicitly requested.

32-bit ripple-carry adder:

- Must compose 32 one-bit full adders.
- Must add A[31:0], B[31:0], and Carry In as unsigned 32-bit values.
- FA0 adds bit 0 with external Carry In.
- Each higher FA receives the previous stage Carry Out through FA31.
- Final Carry Out is FA31 Carry Out.
- Simulator results must expose each stage's inputs, Sum, Carry Out, and full-adder intermediate signals.
- Inputs must be limited to unsigned 32-bit values from 0 to 4294967295.
- 32-bit values and 33-bit full results must use BigInt or string/array conversion, not signed JavaScript bitwise operators.
- Sum hex must use 8 digits, and binary formatting should group the 32-bit value into four bytes.
- Do not implement ALU logic operation internals, complete ALU internals, or CPU datapath unless explicitly requested.

ALU ADD internals:

- Must show that the ALU ADD operation uses an internal 32-bit adder.
- Must reuse the existing `simulateAlu(...)` and `simulateRippleCarryAdder32(...)` simulator modules where appropriate.
- Must show only the ADD path for this milestone.
- Must expose ALU input A, ALU input B, operation select ADD, 32-bit result, carry out, full result, and zero flag.
- Zero flag is modeled as result32 equals 0.
- Carry out comes from the final carry of the 32-bit ripple-carry adder.
- Do not implement ALU logic operation internals, complete ALU internals, CPU datapath, instruction decoder, RAM, cache, or pipeline unless explicitly requested.

ALU SUB internals:

- Must show that the ALU SUB operation reuses ADD hardware through two's complement.
- Must compute A - B as A + NOT(B) + 1.
- Must invert B over exactly 32 bits.
- Must force Carry In to `1`.
- Must reuse `simulateAlu(...)` and `simulateRippleCarryAdder32(...)` simulator modules where appropriate.
- Must show only the SUB path for this milestone.
- Must expose ALU input A, ALU input B, inverted B, forced Carry In, 32-bit result, carry out, zero flag, and negative flag.
- Zero flag is modeled as result32 equals 0.
- Negative flag is modeled as bit 31 of result32 equals 1.
- Results are shown as unsigned 32-bit values; signed interpretation is not fully modeled yet.
- Do not implement ALU logic operation internals, complete ALU internals, CPU datapath, instruction decoder, RAM, cache, or pipeline unless explicitly requested.

Multi-bit registers:

- Prefer the generic multi-bit register simulator for widths such as 4 and 8.
- The generic simulator must safely support width 32.
- Width-specific modules may wrap the generic simulator for typed UI convenience.

## Source Of Truth Rule

Bad:

```ts
// Inside a visual component.
const y = a === 0 ? 1 : 0;
```

Good:

```ts
// Inside a visual component.
const result = simulateCmosInverter({ input: a });
const y = result.output;
```

React components may derive labels, CSS classes, highlights, and explanatory text from simulation results.
React components should not reimplement circuit logic that belongs in `src/sim/`.

## Simulator Core Folder

Keep simulation logic centralized under:

```text
src/sim/
```

Expected simulator areas include:

- `signal.ts`
- `node.ts`
- `transistor.ts`
- `cmos.ts`
- `gates.ts`
- `latch.ts`
- `flipFlop.ts`
- `registerCell.ts`
- `multiBitRegister.ts`
- `fourBitRegister.ts`
- `eightBitRegister.ts`
- `thirtyTwoBitRegister.ts`
- `registerFile.ts`
- `alu.ts`
- `registerAluDatapath.ts`
- `fullAdder.ts`
- `rippleCarryAdder.ts`
- `aluInternals.ts`
- `aluSubInternals.ts`

Add to or refine these modules when simulator behavior changes.
Do not scatter circuit truth tables across UI components.

## Visual Design Direction

Use a clean dark technical theme.

The UI should be:

- readable
- compact enough to fit common screens
- visually calm
- one concept at a time
- free of messy crossing wires
- free of decorative particles
- free of unrelated CPU block diagrams

Circuit visuals should make signal state obvious:

- active signals glow
- inactive signals are dim
- selected paths are highlighted
- labels stay readable
- previous-level components remain identifiable inside larger structures

Do not imply constant current flow in stable CMOS circuits.
Use wording such as:

- output pulled up
- output pulled down
- path blocked
- active conducting path during switching

## Zoom Transition Direction

Zoom In / Zoom Out should feel like real visual zooming.

When zooming out:

- the current component should visually shrink into the next larger structure
- the next-level diagram should appear around it
- the previous component should remain highlighted inside the new structure
- the transition text should explain what changed

When zooming in:

- the larger structure should fade away
- the view should focus back into the highlighted subcomponent
- the smaller component should become the main view again

Keep milestone navigation available, but the main experience should be the zoom journey.

## Implementation Rules

Before coding:

1. Read the current `AGENTS.md`.
2. Inspect the project files relevant to the request.
3. Explain the plan briefly.
4. Implement only the requested feature or fix.
5. Run the relevant validation commands.
6. Summarize changed files.

When editing:

- Keep changes scoped.
- Preserve previous milestones.
- Preserve simulator behavior unless the request is specifically about simulator correctness.
- Do not add future electronics or CPU concepts unless explicitly requested.
- Do not add milestones beyond Milestone 18 unless explicitly requested.
- Do not change app code when the user asks only for documentation or project guidance.
- Experimental simulator-first UX changes should first be implemented in an isolated lab/workspace page. Do not replace the main milestone system until the lab is reviewed and approved.
- For future simulator-first work, do not describe the workspace UI as a lesson, tutorial, or slideshow. Prefer simulator terms such as simulation level, circuit level, component view, workspace, signal, state, probe, trace, and waveform. Existing milestone UI wording can remain unchanged until the user explicitly asks to revise it.


## Planning Rule

For large or architectural changes, do not edit files immediately.

First return a short plan that includes:

1. Files to inspect
2. Files to modify
3. Files to create, if any
4. Simulator-core changes, if any
5. UI/visual changes, if any
6. Tests to add or update
7. Validation commands to run

Wait for approval before implementation when the task is broad or ambiguous.

Small fixes may be implemented directly if the request is precise.

## Handoff / Zip Rule

Do not include `node_modules` in shared project zip files.

Keep:

- `src/`
- `public/`
- `tests/`
- `package.json`
- `package-lock.json`
- `AGENTS.md`
- config files

Exclude:

- `node_modules/`
- `dist/` unless specifically requested
- temporary files
- logs

## Validation Commands

Run these when relevant after changes:

```bash
npm run build
npm test
npm run typecheck --if-present
```

If a lint script exists, also run:

```bash
npm run lint --if-present
```

Report which commands passed and which commands could not be run.

## Testing Expectations

Simulator tests should cover:

- transistor ON/OFF rules
- CMOS inverter truth table
- CMOS NAND truth table
- SR latch hold/set/reset/invalid behavior
- D latch hold/update behavior
- D flip-flop rising-edge behavior
- repeated clock-high behavior that must not create extra captures
- 1-bit register cell write-enable behavior
- 4-bit register input/output formatting and write-enable behavior
- generic multi-bit register behavior
- 8-bit register input/output formatting and write-enable behavior
- 32-bit register unsigned value handling, grouped binary formatting, hex formatting, and write-enable behavior
- small register file read ports, selected writes, write-enable hold behavior, register isolation, and max unsigned 32-bit formatting
- ALU ADD/SUB/AND/OR behavior, SUB underflow wraparound, zero flag, and register-file write-back enabled/blocked behavior
- 1-bit full adder truth table, intermediate signals, Sum logic, and Carry Out logic
- 4-bit ripple-carry adder examples, carry propagation, stage carry chaining, input limits, and binary/result formatting
- 8-bit ripple-carry adder examples, carry propagation, stage carry chaining, input limits, and binary/result formatting
- 32-bit ripple-carry adder examples, all-bit carry propagation, stage carry chaining, unsigned input limits, 8-digit hex, grouped binary, and 33-bit full-result formatting
- ALU ADD internals examples, carry out, zero flag, full result, 8-digit hex, grouped binary, and matching the 32-bit ripple-carry adder result
- ALU SUB internals examples, 32-bit NOT(B), forced Carry In 1, zero flag, negative flag, 8-digit hex, grouped binary, and matching the 32-bit ripple-carry adder result

UI checks should confirm:

- all current milestones remain reachable
- controls still affect simulation state
- zoom-in and zoom-out navigation still works
- text and diagrams remain visible at common viewport sizes

## Known Future Direction

Future milestones may expand beyond ALU SUB internals, but only when explicitly requested by the user.

Likely future path:

```text
ALU logic operation internals
-> complete ALU internals
-> simple CPU datapath
-> instruction decoder
-> RAM
-> cache
-> pipeline
```

Do not implement these early.
