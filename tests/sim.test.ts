import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyEightBitInputValue,
  applyLabInputTransition,
  applyFourBitInputValue,
  applyManualInputValue,
  applyThirtyTwoBitInputValue,
  createClockLowInputState,
  createCircuitSnapshot,
  createManualInputEvents,
  createPulseClockInputState,
  createSimulationEvents,
  getInitialLabMemoryState,
  getInitialLabInputState,
  getManualInputControls,
  stepLabSimulation,
} from '../src/components/workspace-lab/circuitAdapters';
import {
  appendProbeSamples,
  createProbeFromNode,
  getProbeValue,
  initializeWaveformHistory,
  removeProbeSamples,
} from '../src/components/workspace-lab/probeUtils';
import {
  getEightBitPhysicalCutawayModel,
  getEightBitPhysicalInspectableNodeIds,
} from '../src/components/workspace-lab/physicalCutawayUtils';
import { simulateAlu } from '../src/sim/alu';
import { simulateAluAddInternals } from '../src/sim/aluInternals';
import { simulateAluSubInternals } from '../src/sim/aluSubInternals';
import { simulateCmosInverter, simulateCmosNand } from '../src/sim/cmos';
import {
  clockDFlipFlopRisingEdge,
  initialDFlipFlopState,
  setDFlipFlopClockHigh,
  setDFlipFlopClockLow,
  setDFlipFlopData,
} from '../src/sim/flipFlop';
import { simulateFullAdder } from '../src/sim/fullAdder';
import {
  simulateRippleCarryAdder4,
  simulateRippleCarryAdder8,
  simulateRippleCarryAdder32,
} from '../src/sim/rippleCarryAdder';
import {
  clockEightBitRegisterRisingEdge,
  getEightBitRegisterSignals,
  initialEightBitRegisterState,
  setEightBitRegisterInput,
  setEightBitRegisterWriteEnable,
} from '../src/sim/eightBitRegister';
import {
  clockFourBitRegisterRisingEdge,
  getFourBitRegisterSignals,
  initialFourBitRegisterState,
  setFourBitRegisterInput,
  setFourBitRegisterWriteEnable,
} from '../src/sim/fourBitRegister';
import { simulateDLatch, simulateSrLatch } from '../src/sim/latch';
import { formatRegisterBinaryGrouped, simulateRegister } from '../src/sim/multiBitRegister';
import {
  clockRegisterFileRisingEdge,
  getRegisterFileSignals,
  initialRegisterFileState,
  setRegisterFileReadIndexA,
  setRegisterFileReadIndexB,
  setRegisterFileWriteData,
  setRegisterFileWriteEnable,
  setRegisterFileWriteIndex,
} from '../src/sim/registerFile';
import {
  clockRegisterAluRisingEdge,
  getRegisterAluDatapathSignals,
  initialRegisterAluDatapathState,
  setRegisterAluDestination,
  setRegisterAluOperation,
  setRegisterAluReadIndexA,
  setRegisterAluReadIndexB,
  setRegisterAluRegisterValue,
  setRegisterAluWriteEnable,
} from '../src/sim/registerAluDatapath';
import {
  clockRegisterCellRisingEdge,
  initialRegisterCellState,
  setRegisterCellData,
  setRegisterCellWriteEnable,
} from '../src/sim/registerCell';
import {
  clockThirtyTwoBitRegisterRisingEdge,
  formatWord32BinaryGrouped,
  getThirtyTwoBitRegisterSignals,
  initialThirtyTwoBitRegisterState,
  numberToWord32,
  setThirtyTwoBitRegisterInput,
  setThirtyTwoBitRegisterWriteEnable,
} from '../src/sim/thirtyTwoBitRegister';
import { isTransistorOn } from '../src/sim/transistor';

test('transistor ON/OFF rules are switch-level digital rules', () => {
  assert.equal(isTransistorOn('nmos', 1), true);
  assert.equal(isTransistorOn('nmos', 0), false);
  assert.equal(isTransistorOn('nmos', 'X'), false);
  assert.equal(isTransistorOn('pmos', 0), true);
  assert.equal(isTransistorOn('pmos', 1), false);
  assert.equal(isTransistorOn('pmos', 'X'), false);
});

test('CMOS inverter resolves Y through the transistor network', () => {
  const lowInput = simulateCmosInverter(0);
  assert.equal(lowInput.outputY, 1);
  assert.equal(lowInput.pmosOn, true);
  assert.equal(lowInput.nmosOn, false);
  assert.equal(lowInput.nodes.Y.connectedToVdd, true);

  const highInput = simulateCmosInverter(1);
  assert.equal(highInput.outputY, 0);
  assert.equal(highInput.pmosOn, false);
  assert.equal(highInput.nmosOn, true);
  assert.equal(highInput.nodes.Y.connectedToGnd, true);
});

test('CMOS NAND resolves every truth-table row through pull-up and pull-down networks', () => {
  const rows = [
    { a: 0, b: 0, y: 1 },
    { a: 0, b: 1, y: 1 },
    { a: 1, b: 0, y: 1 },
    { a: 1, b: 1, y: 0 },
  ] as const;

  for (const row of rows) {
    const result = simulateCmosNand(row.a, row.b);
    assert.equal(result.outputY, row.y, `A=${row.a}, B=${row.b}`);
  }

  const pulledDown = simulateCmosNand(1, 1);
  assert.equal(pulledDown.pullDownActive, true);
  assert.equal(pulledDown.nodes.Y.connectedToGnd, true);
});

test('workspace lab manual mode step holds input state', () => {
  const inputState = {
    ...getInitialLabInputState(),
    inverterInput: 1,
  };
  const memoryState = getInitialLabMemoryState();
  const previous = createCircuitSnapshot('inverter', inputState, memoryState);
  const result = stepLabSimulation({
    circuitId: 'inverter',
    inputState,
    memoryState,
    mode: 'manual',
    previous,
    tick: 3,
  });

  assert.deepEqual(result.inputState, inputState);
  assert.equal(result.snapshot.outputs[0].value, '0');
  assert.equal(result.events[0].message, 'Tick 3: simulation stepped; input state held.');
});

test('workspace lab auto stimulus step changes input state', () => {
  const inputState = getInitialLabInputState();
  const memoryState = getInitialLabMemoryState();
  const previous = createCircuitSnapshot('inverter', inputState, memoryState);
  const result = stepLabSimulation({
    circuitId: 'inverter',
    inputState,
    memoryState,
    mode: 'auto-stimulus',
    previous,
    tick: 5,
  });

  assert.equal(result.inputState.inverterInput, 1);
  assert.equal(result.snapshot.outputs[0].value, '0');
  assert.ok(
    result.events.some((event) =>
      event.message.includes('Tick 5: Auto stimulus advanced Input A from 0 to 1.'),
    ),
  );
});

test('workspace lab manual input update changes only the selected input', () => {
  const inputState = {
    ...getInitialLabInputState(),
    nandInputA: 1,
  };
  const result = applyManualInputValue(inputState, 'nandInputB', 1);

  assert.equal(result.transistorGate, 0);
  assert.equal(result.inverterInput, 0);
  assert.equal(result.nandInputA, 1);
  assert.equal(result.nandInputB, 1);
});

test('workspace lab NAND manual A/B changes produce correct output snapshot', () => {
  let inputState = getInitialLabInputState();
  inputState = applyManualInputValue(inputState, 'nandInputA', 1);
  inputState = applyManualInputValue(inputState, 'nandInputB', 1);

  const snapshot = createCircuitSnapshot('nand', inputState);
  const output = snapshot.nodes.find((node) => node.id === 'nand-output-y');

  assert.equal(output?.signal, 0);
  assert.equal(snapshot.outputs[0].value, '0');
  assert.equal(snapshot.status, 'Output Y is 0 (pulled down to GND)');
});

test('workspace lab inverter manual A change produces correct output snapshot', () => {
  const inputState = applyManualInputValue(getInitialLabInputState(), 'inverterInput', 1);
  const snapshot = createCircuitSnapshot('inverter', inputState);
  const output = snapshot.nodes.find((node) => node.id === 'inverter-output-y');

  assert.equal(output?.signal, 0);
  assert.equal(snapshot.outputs[0].value, '0');
  assert.equal(snapshot.status, 'Output Y is 0 (pulled down to GND)');
});

test('workspace lab manual input event is generated', () => {
  const previousState = getInitialLabInputState();
  const nextState = applyManualInputValue(previousState, 'inverterInput', 1);
  const previous = createCircuitSnapshot('inverter', previousState);
  const current = createCircuitSnapshot('inverter', nextState);
  const input = getManualInputControls('inverter', previousState)[0];

  const events = createManualInputEvents(4, 'inverter', input, previous, current);

  assert.equal(events[0].message, 'Tick 4: Manual Input A changed from 0 to 1.');
  assert.equal(events[0].nodeId, 'inverter-input-a');
  assert.ok(events.some((event) => event.message.includes('Output Y changed from 1 to 0.')));
});

test('workspace lab probes extract values from transistor snapshots', () => {
  const snapshot = createCircuitSnapshot('transistor', {
    ...getInitialLabInputState(),
    transistorGate: 1,
  });

  assert.equal(getProbeValue(snapshot, 'transistor-gate'), '1');
  assert.equal(getProbeValue(snapshot, 'transistor-channel'), 'ON');
  assert.equal(getProbeValue(snapshot, 'transistor-source'), 'X');
});

test('workspace lab probes extract values from inverter snapshots', () => {
  const snapshot = createCircuitSnapshot('inverter', {
    ...getInitialLabInputState(),
    inverterInput: 1,
  });

  assert.equal(getProbeValue(snapshot, 'inverter-input-a'), '1');
  assert.equal(getProbeValue(snapshot, 'inverter-output-y'), '0');
  assert.equal(getProbeValue(snapshot, 'inverter-nmos'), '1');
});

test('workspace lab probes extract values from NAND snapshots', () => {
  const snapshot = createCircuitSnapshot('nand', {
    ...getInitialLabInputState(),
    nandInputA: 1,
    nandInputB: 1,
  });

  assert.equal(getProbeValue(snapshot, 'nand-input-a'), '1');
  assert.equal(getProbeValue(snapshot, 'nand-output-y'), '0');
  assert.equal(getProbeValue(snapshot, 'nand-nmos-network'), 'ON');
});

test('workspace lab waveform history appends probe samples', () => {
  const initial = createCircuitSnapshot('inverter', getInitialLabInputState());
  const probe = createProbeFromNode(initial.nodes.find((node) => node.id === 'inverter-output-y')!);
  const initialHistory = initializeWaveformHistory([probe], initial, 0);
  const next = createCircuitSnapshot('inverter', {
    ...getInitialLabInputState(),
    inverterInput: 1,
  });

  const history = appendProbeSamples(initialHistory, [probe], next, 1);

  assert.deepEqual(
    history.map((sample) => ({ tick: sample.tick, value: sample.value })),
    [
      { tick: 0, value: '1' },
      { tick: 1, value: '0' },
    ],
  );
});

test('workspace lab waveform history is capped to max length', () => {
  const snapshot = createCircuitSnapshot('transistor', getInitialLabInputState());
  const probe = createProbeFromNode(snapshot.nodes.find((node) => node.id === 'transistor-gate')!);
  let history = initializeWaveformHistory([probe], snapshot, 0);

  for (let tick = 1; tick <= 5; tick += 1) {
    history = appendProbeSamples(history, [probe], snapshot, tick, 3);
  }

  assert.deepEqual(
    history.map((sample) => sample.tick),
    [3, 4, 5],
  );
});

test('workspace lab waveform reset reinitializes history', () => {
  const snapshot = createCircuitSnapshot('nand', {
    ...getInitialLabInputState(),
    nandInputA: 1,
    nandInputB: 1,
  });
  const probe = createProbeFromNode(snapshot.nodes.find((node) => node.id === 'nand-output-y')!);
  const activeHistory = appendProbeSamples(
    initializeWaveformHistory([probe], snapshot, 0),
    [probe],
    snapshot,
    1,
  );
  const resetSnapshot = createCircuitSnapshot('nand', getInitialLabInputState());
  const resetHistory = initializeWaveformHistory([probe], resetSnapshot, 0);

  assert.equal(activeHistory.length, 2);
  assert.deepEqual(resetHistory, [{ tick: 0, probeId: 'nand-output-y', value: '1' }]);
});

test('workspace lab waveform history removes probe samples', () => {
  const snapshot = createCircuitSnapshot('inverter', getInitialLabInputState());
  const outputProbe = createProbeFromNode(
    snapshot.nodes.find((node) => node.id === 'inverter-output-y')!,
  );
  const inputProbe = createProbeFromNode(snapshot.nodes.find((node) => node.id === 'inverter-input-a')!);
  const history = initializeWaveformHistory([outputProbe, inputProbe], snapshot, 0);

  assert.deepEqual(
    removeProbeSamples(history, outputProbe.id).map((sample) => sample.probeId),
    ['inverter-input-a'],
  );
});

test('workspace lab manual mode step records same probed input value', () => {
  const inputState = {
    ...getInitialLabInputState(),
    inverterInput: 1 as const,
  };
  const memoryState = getInitialLabMemoryState();
  const previous = createCircuitSnapshot('inverter', inputState, memoryState);
  const probe = createProbeFromNode(previous.nodes.find((node) => node.id === 'inverter-input-a')!);
  const result = stepLabSimulation({
    circuitId: 'inverter',
    inputState,
    memoryState,
    mode: 'manual',
    previous,
    tick: 1,
  });
  const history = appendProbeSamples(initializeWaveformHistory([probe], previous, 0), [probe], result.snapshot, 1);

  assert.deepEqual(
    history.map((sample) => sample.value),
    ['1', '1'],
  );
});

test('workspace lab auto stimulus step records changed probed values', () => {
  const inputState = getInitialLabInputState();
  const memoryState = getInitialLabMemoryState();
  const previous = createCircuitSnapshot('transistor', inputState, memoryState);
  const probe = createProbeFromNode(previous.nodes.find((node) => node.id === 'transistor-gate')!);
  const result = stepLabSimulation({
    circuitId: 'transistor',
    inputState,
    memoryState,
    mode: 'auto-stimulus',
    previous,
    tick: 1,
  });
  const history = appendProbeSamples(initializeWaveformHistory([probe], previous, 0), [probe], result.snapshot, 1);

  assert.deepEqual(
    history.map((sample) => sample.value),
    ['0', '1'],
  );
});

test('workspace lab SR latch preserves set, reset, hold, and invalid state', () => {
  let inputState = getInitialLabInputState();
  let memoryState = getInitialLabMemoryState();

  let nextInputState = { ...inputState, srSBar: 0 as const, srRBar: 1 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'sr-latch',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  assert.equal(memoryState.srQ, 1);
  assert.equal(memoryState.srQBar, 0);

  inputState = nextInputState;
  nextInputState = { ...inputState, srSBar: 1 as const, srRBar: 1 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'sr-latch',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  assert.equal(memoryState.srQ, 1);
  assert.equal(createCircuitSnapshot('sr-latch', nextInputState, memoryState).status, 'HOLD: Q=1, Q̅=0');

  inputState = nextInputState;
  nextInputState = { ...inputState, srSBar: 1 as const, srRBar: 0 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'sr-latch',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  assert.equal(memoryState.srQ, 0);
  assert.equal(memoryState.srQBar, 1);

  inputState = nextInputState;
  nextInputState = { ...inputState, srSBar: 0 as const, srRBar: 0 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'sr-latch',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  const invalidSnapshot = createCircuitSnapshot('sr-latch', nextInputState, memoryState);
  assert.equal(memoryState.srQ, 1);
  assert.equal(memoryState.srQBar, 1);
  assert.ok(invalidSnapshot.status.includes('INVALID / forbidden state'));
});

test('workspace lab D latch follows D when enabled and holds when disabled', () => {
  let inputState = getInitialLabInputState();
  let memoryState = getInitialLabMemoryState();

  let nextInputState = { ...inputState, dLatchD: 1 as const, dLatchEnable: 1 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'd-latch',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  assert.equal(memoryState.dLatchQ, 1);
  assert.equal(getProbeValue(createCircuitSnapshot('d-latch', nextInputState, memoryState), 'd-latch-output-q'), '1');

  inputState = nextInputState;
  nextInputState = { ...inputState, dLatchD: 0 as const, dLatchEnable: 0 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'd-latch',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  assert.equal(memoryState.dLatchQ, 1);
  assert.equal(createCircuitSnapshot('d-latch', nextInputState, memoryState).status, 'HOLD: Q=1, Q̅=0');
});

test('workspace lab D flip-flop captures D only on rising clock edge', () => {
  let inputState = getInitialLabInputState();
  let memoryState = getInitialLabMemoryState();

  let nextInputState = { ...inputState, dFlipFlopD: 1 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'd-flip-flop',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  assert.equal(memoryState.dFlipFlop.master, 1);
  assert.equal(memoryState.dFlipFlop.q, 0);

  inputState = nextInputState;
  nextInputState = { ...inputState, dFlipFlopClock: 1 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'd-flip-flop',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  assert.equal(memoryState.dFlipFlop.q, 1);

  inputState = nextInputState;
  nextInputState = { ...inputState, dFlipFlopD: 0 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'd-flip-flop',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  assert.equal(memoryState.dFlipFlop.q, 1);

  const previous = createCircuitSnapshot('d-flip-flop', nextInputState, memoryState);
  const result = stepLabSimulation({
    circuitId: 'd-flip-flop',
    inputState: nextInputState,
    memoryState,
    mode: 'manual',
    previous,
    tick: 7,
  });
  assert.equal(result.memoryState.dFlipFlop.q, 1);
  assert.equal(getProbeValue(result.snapshot, 'dff-edge-detector'), '0');
});

test('workspace lab rising edge detection works after clock returns low', () => {
  let inputState = getInitialLabInputState();
  let memoryState = getInitialLabMemoryState();

  let nextInputState = { ...inputState, dFlipFlopD: 1 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'd-flip-flop',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  inputState = nextInputState;
  nextInputState = { ...inputState, dFlipFlopClock: 1 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'd-flip-flop',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  assert.equal(getProbeValue(createCircuitSnapshot('d-flip-flop', nextInputState, memoryState), 'dff-edge-detector'), '1');

  inputState = nextInputState;
  nextInputState = { ...inputState, dFlipFlopClock: 0 as const, dFlipFlopD: 0 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'd-flip-flop',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  inputState = nextInputState;
  nextInputState = { ...inputState, dFlipFlopClock: 1 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'd-flip-flop',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });

  assert.equal(memoryState.dFlipFlop.q, 0);
  assert.equal(getProbeValue(createCircuitSnapshot('d-flip-flop', nextInputState, memoryState), 'dff-input-clock'), '1');
});

test('workspace lab 1-bit register writes only when Write Enable is 1 on rising edge', () => {
  let inputState = getInitialLabInputState();
  let memoryState = getInitialLabMemoryState();

  let nextInputState = {
    ...inputState,
    registerCellD: 1 as const,
    registerCellWriteEnable: 0 as const,
    registerCellClock: 1 as const,
  };
  memoryState = applyLabInputTransition({
    circuitId: 'register-cell',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  assert.equal(memoryState.registerCell.q, 0);

  inputState = { ...nextInputState, registerCellClock: 0 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'register-cell',
    previousInputState: nextInputState,
    nextInputState: inputState,
    memoryState,
  });
  nextInputState = {
    ...inputState,
    registerCellWriteEnable: 1 as const,
    registerCellClock: 1 as const,
  };
  memoryState = applyLabInputTransition({
    circuitId: 'register-cell',
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  assert.equal(memoryState.registerCell.q, 1);
  assert.equal(getProbeValue(createCircuitSnapshot('register-cell', nextInputState, memoryState), 'register-cell-output-q'), '1');
});

test('workspace lab 4-bit register captures D on rising edge when Write Enable is 1', () => {
  let inputState = applyFourBitInputValue(getInitialLabInputState(), 10);
  inputState = { ...inputState, fourBitWriteEnable: 1 as const };
  let memoryState = getInitialLabMemoryState();

  memoryState = applyLabInputTransition({
    circuitId: 'four-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: inputState,
    memoryState,
  });
  const edgeInputState = { ...inputState, fourBitClock: 1 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'four-bit-register',
    previousInputState: inputState,
    nextInputState: edgeInputState,
    memoryState,
  });
  const snapshot = createCircuitSnapshot('four-bit-register', edgeInputState, memoryState);

  assert.equal(getProbeValue(snapshot, 'four-bit-d-bus'), '1010');
  assert.equal(getProbeValue(snapshot, 'four-bit-q-bus'), '1010');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Decimal')?.value, '10');
});

test('workspace lab 4-bit register holds on rising edge when Write Enable is 0', () => {
  let inputState = applyFourBitInputValue(getInitialLabInputState(), 5);
  let memoryState = getInitialLabMemoryState();
  let edgeInputState = { ...inputState, fourBitWriteEnable: 1 as const, fourBitClock: 1 as const };

  memoryState = applyLabInputTransition({
    circuitId: 'four-bit-register',
    previousInputState: inputState,
    nextInputState: edgeInputState,
    memoryState,
  });
  assert.equal(getProbeValue(createCircuitSnapshot('four-bit-register', edgeInputState, memoryState), 'four-bit-q-bus'), '0101');

  inputState = applyFourBitInputValue({ ...edgeInputState, fourBitClock: 0 as const }, 10);
  memoryState = applyLabInputTransition({
    circuitId: 'four-bit-register',
    previousInputState: edgeInputState,
    nextInputState: inputState,
    memoryState,
  });
  edgeInputState = { ...inputState, fourBitWriteEnable: 0 as const, fourBitClock: 1 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'four-bit-register',
    previousInputState: inputState,
    nextInputState: edgeInputState,
    memoryState,
  });

  const snapshot = createCircuitSnapshot('four-bit-register', edgeInputState, memoryState);
  assert.equal(getProbeValue(snapshot, 'four-bit-d-bus'), '1010');
  assert.equal(getProbeValue(snapshot, 'four-bit-q-bus'), '0101');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Decimal')?.value, '5');
});

test('workspace lab 4-bit register holds when there is no rising edge', () => {
  const inputState = {
    ...applyFourBitInputValue(getInitialLabInputState(), 15),
    fourBitWriteEnable: 1 as const,
  };
  const memoryState = applyLabInputTransition({
    circuitId: 'four-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: inputState,
    memoryState: getInitialLabMemoryState(),
  });
  const previous = createCircuitSnapshot('four-bit-register', inputState, memoryState);
  const result = stepLabSimulation({
    circuitId: 'four-bit-register',
    inputState,
    memoryState,
    mode: 'manual',
    previous,
    tick: 4,
  });

  assert.equal(getProbeValue(result.snapshot, 'four-bit-q-bus'), '0000');
  assert.equal(result.events[0].message, 'Tick 4: simulation stepped; input state held.');
});

test('workspace lab 4-bit register pulse clock causes one rising-edge capture', () => {
  const lowInputState = {
    ...applyFourBitInputValue(getInitialLabInputState(), 15),
    fourBitWriteEnable: 1 as const,
    fourBitClock: 0 as const,
  };
  const lowMemoryState = applyLabInputTransition({
    circuitId: 'four-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: lowInputState,
    memoryState: getInitialLabMemoryState(),
  });
  const pulseInputState = { ...lowInputState, fourBitClock: 1 as const };
  const pulseMemoryState = applyLabInputTransition({
    circuitId: 'four-bit-register',
    previousInputState: lowInputState,
    nextInputState: pulseInputState,
    memoryState: lowMemoryState,
  });
  const snapshot = createCircuitSnapshot('four-bit-register', pulseInputState, pulseMemoryState);

  assert.equal(getProbeValue(snapshot, 'four-bit-edge-detector'), '1');
  assert.equal(getProbeValue(snapshot, 'four-bit-q-bus'), '1111');
});

test('workspace lab manual 4-bit D update changes only that bit', () => {
  const inputState = {
    ...applyFourBitInputValue(getInitialLabInputState(), 10),
    fourBitWriteEnable: 1 as const,
    fourBitClock: 1 as const,
  };
  const nextState = applyManualInputValue(inputState, 'fourBitD2', 1);

  assert.equal(nextState.fourBitD3, 1);
  assert.equal(nextState.fourBitD2, 1);
  assert.equal(nextState.fourBitD1, 1);
  assert.equal(nextState.fourBitD0, 0);
  assert.equal(nextState.fourBitWriteEnable, 1);
  assert.equal(nextState.fourBitClock, 1);
});

test('workspace lab 4-bit register reset initializes Q to 0000', () => {
  const memoryState = getInitialLabMemoryState();
  const snapshot = createCircuitSnapshot('four-bit-register', getInitialLabInputState(), memoryState);

  assert.equal(getProbeValue(snapshot, 'four-bit-q-bus'), '0000');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Decimal')?.value, '0');
});

test('workspace lab 4-bit waveform probe extraction works for buses and controls', () => {
  const inputState = {
    ...applyFourBitInputValue(getInitialLabInputState(), 10),
    fourBitWriteEnable: 1 as const,
    fourBitClock: 1 as const,
  };
  const memoryState = applyLabInputTransition({
    circuitId: 'four-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: inputState,
    memoryState: getInitialLabMemoryState(),
  });
  const snapshot = createCircuitSnapshot('four-bit-register', inputState, memoryState);

  assert.equal(getProbeValue(snapshot, 'four-bit-d-bus'), '1010');
  assert.equal(getProbeValue(snapshot, 'four-bit-write-enable'), '1');
  assert.equal(getProbeValue(snapshot, 'four-bit-clock'), '1');
  assert.equal(getProbeValue(snapshot, 'four-bit-q-bus'), '1010');
});

test('workspace lab 4-bit event generation reports capture and hold', () => {
  const captureInput = {
    ...applyFourBitInputValue(getInitialLabInputState(), 10),
    fourBitWriteEnable: 1 as const,
    fourBitClock: 1 as const,
  };
  const captureMemory = applyLabInputTransition({
    circuitId: 'four-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: captureInput,
    memoryState: getInitialLabMemoryState(),
  });
  const previous = createCircuitSnapshot('four-bit-register', getInitialLabInputState(), getInitialLabMemoryState());
  const captureSnapshot = createCircuitSnapshot('four-bit-register', captureInput, captureMemory);
  const captureEvents = createSimulationEvents(9, 'four-bit-register', previous, captureSnapshot);

  assert.ok(captureEvents.some((event) => event.message === 'Tick 9: 4-bit register captured D=1010.'));

  const holdInput = { ...captureInput, fourBitWriteEnable: 0 as const };
  const holdMemory = applyLabInputTransition({
    circuitId: 'four-bit-register',
    previousInputState: { ...captureInput, fourBitClock: 0 as const },
    nextInputState: holdInput,
    memoryState: captureMemory,
  });
  const holdSnapshot = createCircuitSnapshot('four-bit-register', holdInput, holdMemory);
  const holdEvents = createSimulationEvents(10, 'four-bit-register', captureSnapshot, holdSnapshot);

  assert.ok(holdEvents.some((event) => event.message === 'Tick 10: Write Enable is 0, register held Q=1010.'));
});

test('workspace lab 8-bit register captures D on rising edge when Write Enable is 1', () => {
  let inputState = applyEightBitInputValue(getInitialLabInputState(), 170);
  inputState = { ...inputState, eightBitWriteEnable: 1 as const };
  let memoryState = getInitialLabMemoryState();

  memoryState = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: inputState,
    memoryState,
  });
  const edgeInputState = { ...inputState, eightBitClock: 1 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: inputState,
    nextInputState: edgeInputState,
    memoryState,
  });
  const snapshot = createCircuitSnapshot('eight-bit-register', edgeInputState, memoryState);

  assert.equal(getProbeValue(snapshot, 'eight-bit-d-bus'), '10101010');
  assert.equal(getProbeValue(snapshot, 'eight-bit-q-bus'), '10101010');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Decimal')?.value, '170');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Hex')?.value, '0xAA');
});

test('workspace lab 8-bit register holds on rising edge when Write Enable is 0', () => {
  let inputState = applyEightBitInputValue(getInitialLabInputState(), 15);
  let memoryState = getInitialLabMemoryState();
  let edgeInputState = { ...inputState, eightBitWriteEnable: 1 as const, eightBitClock: 1 as const };

  memoryState = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: inputState,
    nextInputState: edgeInputState,
    memoryState,
  });
  assert.equal(
    getProbeValue(createCircuitSnapshot('eight-bit-register', edgeInputState, memoryState), 'eight-bit-q-bus'),
    '00001111',
  );

  inputState = applyEightBitInputValue({ ...edgeInputState, eightBitClock: 0 as const }, 240);
  memoryState = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: edgeInputState,
    nextInputState: inputState,
    memoryState,
  });
  edgeInputState = { ...inputState, eightBitWriteEnable: 0 as const, eightBitClock: 1 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: inputState,
    nextInputState: edgeInputState,
    memoryState,
  });

  const snapshot = createCircuitSnapshot('eight-bit-register', edgeInputState, memoryState);
  assert.equal(getProbeValue(snapshot, 'eight-bit-d-bus'), '11110000');
  assert.equal(getProbeValue(snapshot, 'eight-bit-q-bus'), '00001111');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Decimal')?.value, '15');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Hex')?.value, '0x0F');
});

test('workspace lab 8-bit register holds when there is no rising edge', () => {
  const inputState = {
    ...applyEightBitInputValue(getInitialLabInputState(), 255),
    eightBitWriteEnable: 1 as const,
  };
  const memoryState = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: inputState,
    memoryState: getInitialLabMemoryState(),
  });
  const previous = createCircuitSnapshot('eight-bit-register', inputState, memoryState);
  const result = stepLabSimulation({
    circuitId: 'eight-bit-register',
    inputState,
    memoryState,
    mode: 'manual',
    previous,
    tick: 12,
  });

  assert.equal(getProbeValue(result.snapshot, 'eight-bit-q-bus'), '00000000');
  assert.equal(result.events[0].message, 'Tick 12: simulation stepped; input state held.');
});

test('workspace lab 8-bit register pulse clock causes one rising-edge capture', () => {
  const highInputState = {
    ...applyEightBitInputValue(getInitialLabInputState(), 255),
    eightBitWriteEnable: 1 as const,
    eightBitClock: 1 as const,
  };
  const lowInputState = createClockLowInputState('eight-bit-register', highInputState);
  const lowMemoryState = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: highInputState,
    nextInputState: lowInputState,
    memoryState: getInitialLabMemoryState(),
  });
  const pulseInputState = createPulseClockInputState('eight-bit-register', lowInputState);
  const pulseMemoryState = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: lowInputState,
    nextInputState: pulseInputState,
    memoryState: lowMemoryState,
  });
  const snapshot = createCircuitSnapshot('eight-bit-register', pulseInputState, pulseMemoryState);

  assert.equal(getProbeValue(snapshot, 'eight-bit-edge-detector'), '1');
  assert.equal(getProbeValue(snapshot, 'eight-bit-q-bus'), '11111111');
});

test('workspace lab manual 8-bit D update changes only that bit', () => {
  const inputState = {
    ...applyEightBitInputValue(getInitialLabInputState(), 170),
    eightBitWriteEnable: 1 as const,
    eightBitClock: 1 as const,
  };
  const nextState = applyManualInputValue(inputState, 'eightBitD6', 1);

  assert.equal(nextState.eightBitD7, 1);
  assert.equal(nextState.eightBitD6, 1);
  assert.equal(nextState.eightBitD5, 1);
  assert.equal(nextState.eightBitD4, 0);
  assert.equal(nextState.eightBitD3, 1);
  assert.equal(nextState.eightBitD2, 0);
  assert.equal(nextState.eightBitD1, 1);
  assert.equal(nextState.eightBitD0, 0);
  assert.equal(nextState.eightBitWriteEnable, 1);
  assert.equal(nextState.eightBitClock, 1);
});

test('workspace lab 8-bit register reset initializes Q to 00000000', () => {
  const memoryState = getInitialLabMemoryState();
  const snapshot = createCircuitSnapshot('eight-bit-register', getInitialLabInputState(), memoryState);

  assert.equal(getProbeValue(snapshot, 'eight-bit-q-bus'), '00000000');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Decimal')?.value, '0');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Hex')?.value, '0x00');
});

test('workspace lab 8-bit waveform probe extraction works for buses and controls', () => {
  const inputState = {
    ...applyEightBitInputValue(getInitialLabInputState(), 170),
    eightBitWriteEnable: 1 as const,
    eightBitClock: 1 as const,
  };
  const memoryState = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: inputState,
    memoryState: getInitialLabMemoryState(),
  });
  const snapshot = createCircuitSnapshot('eight-bit-register', inputState, memoryState);

  assert.equal(getProbeValue(snapshot, 'eight-bit-d-bus'), '10101010');
  assert.equal(getProbeValue(snapshot, 'eight-bit-write-enable'), '1');
  assert.equal(getProbeValue(snapshot, 'eight-bit-clock'), '1');
  assert.equal(getProbeValue(snapshot, 'eight-bit-q-bus'), '10101010');
});

test('workspace lab 8-bit physical cutaway maps D and Q bits to visual active states', () => {
  const inputState = {
    ...applyEightBitInputValue(getInitialLabInputState(), 170),
    eightBitWriteEnable: 1 as const,
    eightBitClock: 1 as const,
  };
  const memoryState = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: inputState,
    memoryState: getInitialLabMemoryState(),
  });
  const snapshot = createCircuitSnapshot('eight-bit-register', inputState, memoryState);
  const model = getEightBitPhysicalCutawayModel(snapshot, 'eight-bit-cell-7');

  assert.deepEqual(
    model.cells.map((cell) => cell.dActive),
    [true, false, true, false, true, false, true, false],
  );
  assert.deepEqual(
    model.cells.map((cell) => cell.storageActive),
    [true, false, true, false, true, false, true, false],
  );
  assert.equal(model.qBus.state, '10101010');
});

test('workspace lab 8-bit physical cutaway selected cell details match runtime state', () => {
  const inputState = {
    ...applyEightBitInputValue(getInitialLabInputState(), 240),
    eightBitWriteEnable: 1 as const,
    eightBitClock: 1 as const,
  };
  const memoryState = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: inputState,
    memoryState: getInitialLabMemoryState(),
  });
  const snapshot = createCircuitSnapshot('eight-bit-register', inputState, memoryState);
  const model = getEightBitPhysicalCutawayModel(snapshot, 'eight-bit-cell-4-storage');

  assert.equal(model.selectedBit, 4);
  assert.equal(model.selectedCell.storageNodeId, 'eight-bit-cell-4-storage');
  assert.equal(model.selectedCell.dContactNodeId, 'eight-bit-cell-4-d-contact');
  assert.equal(model.selectedCell.qContactNodeId, 'eight-bit-cell-4-q-contact');
  assert.equal(model.selectedCell.dSignal, 1);
  assert.equal(model.selectedCell.qSignal, 1);
});

test('workspace lab 8-bit physical cutaway separates write capture from armed and hold paths', () => {
  const armedInput = {
    ...applyEightBitInputValue(getInitialLabInputState(), 85),
    eightBitWriteEnable: 1 as const,
  };
  const armedMemory = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: armedInput,
    memoryState: getInitialLabMemoryState(),
  });
  const armedModel = getEightBitPhysicalCutawayModel(
    createCircuitSnapshot('eight-bit-register', armedInput, armedMemory),
    'eight-bit-cell-0',
  );

  assert.equal(armedModel.writePath.armed, true);
  assert.equal(armedModel.writePath.active, false);
  assert.equal(armedModel.holdPath.active, false);

  const captureInput = { ...armedInput, eightBitClock: 1 as const };
  const captureMemory = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: armedInput,
    nextInputState: captureInput,
    memoryState: armedMemory,
  });
  const captureModel = getEightBitPhysicalCutawayModel(
    createCircuitSnapshot('eight-bit-register', captureInput, captureMemory),
    'eight-bit-cell-0',
  );

  assert.equal(captureModel.writePath.active, true);

  const holdInput = {
    ...applyEightBitInputValue(getInitialLabInputState(), 255),
    eightBitWriteEnable: 0 as const,
  };
  const holdModel = getEightBitPhysicalCutawayModel(
    createCircuitSnapshot('eight-bit-register', holdInput, getInitialLabMemoryState()),
    'eight-bit-cell-0',
  );

  assert.equal(holdModel.writePath.armed, false);
  assert.equal(holdModel.writePath.active, false);
  assert.equal(holdModel.holdPath.active, true);
});

test('workspace lab 8-bit physical cutaway inspector node ids exist', () => {
  const snapshot = createCircuitSnapshot(
    'eight-bit-register',
    getInitialLabInputState(),
    getInitialLabMemoryState(),
  );
  const nodeIds = new Set(snapshot.nodes.map((node) => node.id));

  for (const nodeId of getEightBitPhysicalInspectableNodeIds(3)) {
    assert.equal(nodeIds.has(nodeId), true, `${nodeId} should exist`);
  }

  assert.equal(getProbeValue(snapshot, 'eight-bit-cell-3-storage'), '0');
  assert.equal(getProbeValue(snapshot, 'eight-bit-cell-3-d-contact'), '0');
  assert.equal(getProbeValue(snapshot, 'eight-bit-cell-3-q-contact'), '0');
});

test('workspace lab 8-bit event generation reports capture and hold', () => {
  const captureInput = {
    ...applyEightBitInputValue(getInitialLabInputState(), 170),
    eightBitWriteEnable: 1 as const,
    eightBitClock: 1 as const,
  };
  const captureMemory = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: captureInput,
    memoryState: getInitialLabMemoryState(),
  });
  const previous = createCircuitSnapshot('eight-bit-register', getInitialLabInputState(), getInitialLabMemoryState());
  const captureSnapshot = createCircuitSnapshot('eight-bit-register', captureInput, captureMemory);
  const captureEvents = createSimulationEvents(13, 'eight-bit-register', previous, captureSnapshot);

  assert.ok(captureEvents.some((event) => event.message === 'Tick 13: 8-bit register captured D=10101010.'));

  const holdInput = { ...captureInput, eightBitWriteEnable: 0 as const };
  const holdMemory = applyLabInputTransition({
    circuitId: 'eight-bit-register',
    previousInputState: { ...captureInput, eightBitClock: 0 as const },
    nextInputState: holdInput,
    memoryState: captureMemory,
  });
  const holdSnapshot = createCircuitSnapshot('eight-bit-register', holdInput, holdMemory);
  const holdEvents = createSimulationEvents(14, 'eight-bit-register', captureSnapshot, holdSnapshot);

  assert.ok(holdEvents.some((event) => event.message === 'Tick 14: Write Enable is 0, register held Q=10101010.'));
});

test('workspace lab 32-bit register captures D on rising edge when Write Enable is 1', () => {
  let inputState = applyThirtyTwoBitInputValue(getInitialLabInputState(), 0xaaaaaaaan);
  inputState = { ...inputState, thirtyTwoBitWriteEnable: 1 as const };
  let memoryState = getInitialLabMemoryState();

  memoryState = applyLabInputTransition({
    circuitId: 'thirty-two-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: inputState,
    memoryState,
  });
  const edgeInputState = { ...inputState, thirtyTwoBitClock: 1 as const };
  memoryState = applyLabInputTransition({
    circuitId: 'thirty-two-bit-register',
    previousInputState: inputState,
    nextInputState: edgeInputState,
    memoryState,
  });
  const snapshot = createCircuitSnapshot('thirty-two-bit-register', edgeInputState, memoryState);

  assert.equal(getProbeValue(snapshot, 'thirty-two-bit-d-bus'), '10101010 10101010 10101010 10101010');
  assert.equal(getProbeValue(snapshot, 'thirty-two-bit-q-bus'), '10101010 10101010 10101010 10101010');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Q unsigned')?.value, '2863311530');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Q hex')?.value, '0xAAAAAAAA');
});

test('workspace lab 32-bit register holds on rising edge when Write Enable is 0', () => {
  let inputState = applyThirtyTwoBitInputValue(getInitialLabInputState(), 0x0000000fn);
  let memoryState = getInitialLabMemoryState();
  let edgeInputState = {
    ...inputState,
    thirtyTwoBitWriteEnable: 1 as const,
    thirtyTwoBitClock: 1 as const,
  };

  memoryState = applyLabInputTransition({
    circuitId: 'thirty-two-bit-register',
    previousInputState: inputState,
    nextInputState: edgeInputState,
    memoryState,
  });
  assert.equal(
    getProbeValue(
      createCircuitSnapshot('thirty-two-bit-register', edgeInputState, memoryState),
      'thirty-two-bit-q-bus',
    ),
    '00000000 00000000 00000000 00001111',
  );

  inputState = applyThirtyTwoBitInputValue(
    { ...edgeInputState, thirtyTwoBitClock: 0 as const },
    0x000000ffn,
  );
  memoryState = applyLabInputTransition({
    circuitId: 'thirty-two-bit-register',
    previousInputState: edgeInputState,
    nextInputState: inputState,
    memoryState,
  });
  edgeInputState = {
    ...inputState,
    thirtyTwoBitWriteEnable: 0 as const,
    thirtyTwoBitClock: 1 as const,
  };
  memoryState = applyLabInputTransition({
    circuitId: 'thirty-two-bit-register',
    previousInputState: inputState,
    nextInputState: edgeInputState,
    memoryState,
  });

  const snapshot = createCircuitSnapshot('thirty-two-bit-register', edgeInputState, memoryState);
  assert.equal(getProbeValue(snapshot, 'thirty-two-bit-d-bus'), '00000000 00000000 00000000 11111111');
  assert.equal(getProbeValue(snapshot, 'thirty-two-bit-q-bus'), '00000000 00000000 00000000 00001111');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Q unsigned')?.value, '15');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Q hex')?.value, '0x0000000F');
});

test('workspace lab 32-bit register holds when there is no rising edge', () => {
  const inputState = {
    ...applyThirtyTwoBitInputValue(getInitialLabInputState(), 0xffffffffn),
    thirtyTwoBitWriteEnable: 1 as const,
  };
  const memoryState = applyLabInputTransition({
    circuitId: 'thirty-two-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: inputState,
    memoryState: getInitialLabMemoryState(),
  });
  const previous = createCircuitSnapshot('thirty-two-bit-register', inputState, memoryState);
  const result = stepLabSimulation({
    circuitId: 'thirty-two-bit-register',
    inputState,
    memoryState,
    mode: 'manual',
    previous,
    tick: 15,
  });

  assert.equal(getProbeValue(result.snapshot, 'thirty-two-bit-q-bus'), '00000000 00000000 00000000 00000000');
  assert.equal(result.events[0].message, 'Tick 15: simulation stepped; input state held.');
});

test('workspace lab 32-bit register pulse clock causes one rising-edge capture', () => {
  const highInputState = {
    ...applyThirtyTwoBitInputValue(getInitialLabInputState(), 0xffffffffn),
    thirtyTwoBitWriteEnable: 1 as const,
    thirtyTwoBitClock: 1 as const,
  };
  const lowInputState = createClockLowInputState('thirty-two-bit-register', highInputState);
  const lowMemoryState = applyLabInputTransition({
    circuitId: 'thirty-two-bit-register',
    previousInputState: highInputState,
    nextInputState: lowInputState,
    memoryState: getInitialLabMemoryState(),
  });
  const pulseInputState = createPulseClockInputState('thirty-two-bit-register', lowInputState);
  const pulseMemoryState = applyLabInputTransition({
    circuitId: 'thirty-two-bit-register',
    previousInputState: lowInputState,
    nextInputState: pulseInputState,
    memoryState: lowMemoryState,
  });
  const snapshot = createCircuitSnapshot('thirty-two-bit-register', pulseInputState, pulseMemoryState);

  assert.equal(getProbeValue(snapshot, 'thirty-two-bit-edge-detector'), '1');
  assert.equal(getProbeValue(snapshot, 'thirty-two-bit-q-bus'), '11111111 11111111 11111111 11111111');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Q hex')?.value, '0xFFFFFFFF');
});

test('workspace lab manual 32-bit D update changes only that bit', () => {
  const inputState = {
    ...applyThirtyTwoBitInputValue(getInitialLabInputState(), 0xaaaaaaaan),
    thirtyTwoBitWriteEnable: 1 as const,
    thirtyTwoBitClock: 1 as const,
  };
  const nextState = applyManualInputValue(inputState, 'thirtyTwoBitD6', 1);

  assert.equal(nextState.thirtyTwoBitD7, 1);
  assert.equal(nextState.thirtyTwoBitD6, 1);
  assert.equal(nextState.thirtyTwoBitD5, 1);
  assert.equal(nextState.thirtyTwoBitD4, 0);
  assert.equal(nextState.thirtyTwoBitD3, 1);
  assert.equal(nextState.thirtyTwoBitD2, 0);
  assert.equal(nextState.thirtyTwoBitD1, 1);
  assert.equal(nextState.thirtyTwoBitD0, 0);
  assert.equal(nextState.thirtyTwoBitWriteEnable, 1);
  assert.equal(nextState.thirtyTwoBitClock, 1);
});

test('workspace lab 32-bit quick inputs represent AAAAAAAA and FFFFFFFF correctly', () => {
  const aaInput = applyThirtyTwoBitInputValue(getInitialLabInputState(), 0xaaaaaaaan);
  const aaMemory = applyLabInputTransition({
    circuitId: 'thirty-two-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: aaInput,
    memoryState: getInitialLabMemoryState(),
  });
  const ffInput = applyThirtyTwoBitInputValue(getInitialLabInputState(), 0xffffffffn);
  const ffMemory = applyLabInputTransition({
    circuitId: 'thirty-two-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: ffInput,
    memoryState: getInitialLabMemoryState(),
  });
  const aaSnapshot = createCircuitSnapshot(
    'thirty-two-bit-register',
    aaInput,
    aaMemory,
  );
  const ffSnapshot = createCircuitSnapshot(
    'thirty-two-bit-register',
    ffInput,
    ffMemory,
  );

  assert.equal(aaSnapshot.inputs.find((input) => input.label === 'D hex')?.value, '0xAAAAAAAA');
  assert.equal(
    aaSnapshot.inputs.find((input) => input.label === 'D[31:0] binary')?.value,
    '10101010 10101010 10101010 10101010',
  );
  assert.equal(ffSnapshot.inputs.find((input) => input.label === 'D hex')?.value, '0xFFFFFFFF');
  assert.equal(ffSnapshot.inputs.find((input) => input.label === 'D unsigned')?.value, '4294967295');
});

test('workspace lab 32-bit register reset initializes Q to 0x00000000', () => {
  const snapshot = createCircuitSnapshot(
    'thirty-two-bit-register',
    getInitialLabInputState(),
    getInitialLabMemoryState(),
  );

  assert.equal(getProbeValue(snapshot, 'thirty-two-bit-q-bus'), '00000000 00000000 00000000 00000000');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Q unsigned')?.value, '0');
  assert.equal(snapshot.outputs.find((output) => output.label === 'Q hex')?.value, '0x00000000');
});

test('workspace lab 32-bit waveform probe extraction works for buses and controls', () => {
  const inputState = {
    ...applyThirtyTwoBitInputValue(getInitialLabInputState(), 0x0000ffffn),
    thirtyTwoBitWriteEnable: 1 as const,
    thirtyTwoBitClock: 1 as const,
  };
  const memoryState = applyLabInputTransition({
    circuitId: 'thirty-two-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: inputState,
    memoryState: getInitialLabMemoryState(),
  });
  const snapshot = createCircuitSnapshot('thirty-two-bit-register', inputState, memoryState);

  assert.equal(getProbeValue(snapshot, 'thirty-two-bit-d-bus'), '00000000 00000000 11111111 11111111');
  assert.equal(getProbeValue(snapshot, 'thirty-two-bit-d-byte-1'), '11111111');
  assert.equal(getProbeValue(snapshot, 'thirty-two-bit-write-enable'), '1');
  assert.equal(getProbeValue(snapshot, 'thirty-two-bit-clock'), '1');
  assert.equal(getProbeValue(snapshot, 'thirty-two-bit-q-bus'), '00000000 00000000 11111111 11111111');
  assert.equal(getProbeValue(snapshot, 'thirty-two-bit-q-byte-0'), '11111111');
});

test('workspace lab 32-bit event generation reports capture and hold', () => {
  const captureInput = {
    ...applyThirtyTwoBitInputValue(getInitialLabInputState(), 0x000000ffn),
    thirtyTwoBitWriteEnable: 1 as const,
    thirtyTwoBitClock: 1 as const,
  };
  const captureMemory = applyLabInputTransition({
    circuitId: 'thirty-two-bit-register',
    previousInputState: getInitialLabInputState(),
    nextInputState: captureInput,
    memoryState: getInitialLabMemoryState(),
  });
  const previous = createCircuitSnapshot(
    'thirty-two-bit-register',
    getInitialLabInputState(),
    getInitialLabMemoryState(),
  );
  const captureSnapshot = createCircuitSnapshot(
    'thirty-two-bit-register',
    captureInput,
    captureMemory,
  );
  const captureEvents = createSimulationEvents(16, 'thirty-two-bit-register', previous, captureSnapshot);

  assert.ok(captureEvents.some((event) => event.message === 'Tick 16: 32-bit register captured D=0x000000FF.'));

  const holdInput = { ...captureInput, thirtyTwoBitWriteEnable: 0 as const };
  const holdMemory = applyLabInputTransition({
    circuitId: 'thirty-two-bit-register',
    previousInputState: { ...captureInput, thirtyTwoBitClock: 0 as const },
    nextInputState: holdInput,
    memoryState: captureMemory,
  });
  const holdSnapshot = createCircuitSnapshot('thirty-two-bit-register', holdInput, holdMemory);
  const holdEvents = createSimulationEvents(17, 'thirty-two-bit-register', captureSnapshot, holdSnapshot);

  assert.ok(holdEvents.some((event) => event.message === 'Tick 17: Write Enable is 0, register held Q=0x000000FF.'));
});

test('workspace lab stateful probe values expose Q, Clock, and Enable nodes', () => {
  const dLatchInput = { ...getInitialLabInputState(), dLatchD: 1 as const, dLatchEnable: 1 as const };
  const dLatchMemory = applyLabInputTransition({
    circuitId: 'd-latch',
    previousInputState: getInitialLabInputState(),
    nextInputState: dLatchInput,
    memoryState: getInitialLabMemoryState(),
  });
  const dLatchSnapshot = createCircuitSnapshot('d-latch', dLatchInput, dLatchMemory);

  assert.equal(getProbeValue(dLatchSnapshot, 'd-latch-input-enable'), '1');
  assert.equal(getProbeValue(dLatchSnapshot, 'd-latch-output-q'), '1');

  const registerInput = {
    ...getInitialLabInputState(),
    registerCellD: 1 as const,
    registerCellWriteEnable: 1 as const,
    registerCellClock: 1 as const,
  };
  const registerMemory = applyLabInputTransition({
    circuitId: 'register-cell',
    previousInputState: getInitialLabInputState(),
    nextInputState: registerInput,
    memoryState: getInitialLabMemoryState(),
  });
  const registerSnapshot = createCircuitSnapshot('register-cell', registerInput, registerMemory);

  assert.equal(getProbeValue(registerSnapshot, 'register-cell-input-clock'), '1');
  assert.equal(getProbeValue(registerSnapshot, 'register-cell-output-q'), '1');
});

test('workspace lab reset initializes stateful memory safely', () => {
  const memoryState = getInitialLabMemoryState();

  assert.equal(memoryState.srQ, 0);
  assert.equal(memoryState.srQBar, 1);
  assert.equal(memoryState.dLatchQ, 0);
  assert.equal(memoryState.dFlipFlop.q, 0);
  assert.equal(memoryState.dFlipFlop.clk, 0);
  assert.equal(memoryState.registerCell.q, 0);
  assert.equal(memoryState.registerCell.writeEnable, 0);
});

test('NAND SR latch holds, sets, resets, and reports invalid state', () => {
  const held = simulateSrLatch({ sBar: 1, rBar: 1, previousQ: 0, previousQBar: 1 });
  assert.equal(held.action, 'hold');
  assert.equal(held.q, 0);
  assert.equal(held.qBar, 1);

  const set = simulateSrLatch({ sBar: 0, rBar: 1, previousQ: held.q, previousQBar: held.qBar });
  assert.equal(set.action, 'set');
  assert.equal(set.q, 1);
  assert.equal(set.qBar, 0);

  const reset = simulateSrLatch({ sBar: 1, rBar: 0, previousQ: set.q, previousQBar: set.qBar });
  assert.equal(reset.action, 'reset');
  assert.equal(reset.q, 0);
  assert.equal(reset.qBar, 1);

  const invalid = simulateSrLatch({ sBar: 0, rBar: 0, previousQ: reset.q, previousQBar: reset.qBar });
  assert.equal(invalid.action, 'invalid');
  assert.equal(invalid.invalid, true);
  assert.equal(invalid.q, 1);
  assert.equal(invalid.qBar, 1);
});

test('D latch derives S-bar/R-bar and holds or updates from Enable', () => {
  const hold = simulateDLatch({ d: 0, enable: 0, previousQ: 1 });
  assert.equal(hold.mode, 'hold');
  assert.equal(hold.sBar, 1);
  assert.equal(hold.rBar, 1);
  assert.equal(hold.q, 1);

  const reset = simulateDLatch({ d: 0, enable: 1, previousQ: 1 });
  assert.equal(reset.mode, 'transparent');
  assert.equal(reset.sBar, 1);
  assert.equal(reset.rBar, 0);
  assert.equal(reset.q, 0);

  const set = simulateDLatch({ d: 1, enable: 1, previousQ: 0 });
  assert.equal(set.sBar, 0);
  assert.equal(set.rBar, 1);
  assert.equal(set.q, 1);
});

test('D flip-flop keeps Q stable when D changes while clock is low', () => {
  let state = initialDFlipFlopState;

  state = setDFlipFlopData(state, 1);
  assert.equal(state.master, 1);
  assert.equal(state.q, 0);
  assert.equal(state.clk, 0);
  assert.equal(state.previousClk, 0);
});

test('D flip-flop updates Q on a valid rising edge only', () => {
  let state = initialDFlipFlopState;

  state = setDFlipFlopData(state, 1);

  state = clockDFlipFlopRisingEdge(state);
  assert.equal(state.q, 1);
  assert.equal(state.master, 1);
  assert.equal(state.previousClk, 0);
  assert.equal(state.clk, 1);
  assert.equal(state.oldQ, 0);
  assert.equal(state.newQ, 1);
  assert.equal(state.tickId, 1);
});

test('D flip-flop ignores D changes while clock is high until a new rising edge exists', () => {
  let state = initialDFlipFlopState;

  state = setDFlipFlopData(state, 1);
  state = clockDFlipFlopRisingEdge(state);
  state = setDFlipFlopData(state, 0);

  assert.equal(state.d, 0);
  assert.equal(state.master, 1);
  assert.equal(state.q, 1);

  state = clockDFlipFlopRisingEdge(state);
  assert.equal(state.q, 1);
  assert.equal(state.tickId, 1);
  assert.equal(state.newQ, 1);
});

test('D flip-flop repeated high state does not act like multiple rising edges', () => {
  let state = initialDFlipFlopState;

  state = setDFlipFlopData(state, 1);
  state = clockDFlipFlopRisingEdge(state);
  state = setDFlipFlopData(state, 0);
  state = setDFlipFlopClockHigh(state);
  state = setDFlipFlopClockHigh(state);
  state = clockDFlipFlopRisingEdge(state);

  assert.equal(state.q, 1);
  assert.equal(state.tickId, 1);
  assert.equal(state.previousClk, 1);
  assert.equal(state.clk, 1);
});

test('D flip-flop captures the intended master value after returning low', () => {
  let state = initialDFlipFlopState;

  state = setDFlipFlopData(state, 1);
  state = clockDFlipFlopRisingEdge(state);
  state = setDFlipFlopData(state, 0);
  state = clockDFlipFlopRisingEdge(state);
  assert.equal(state.q, 1);

  state = setDFlipFlopClockLow(state);
  assert.equal(state.master, 0);

  state = clockDFlipFlopRisingEdge(state);
  assert.equal(state.q, 0);
  assert.equal(state.oldQ, 1);
  assert.equal(state.newQ, 0);
  assert.equal(state.tickId, 2);
});

test('1-bit register cell uses Write Enable to select D or feedback Q on clock edge', () => {
  let state = initialRegisterCellState;

  state = setRegisterCellData(state, 1);
  state = clockRegisterCellRisingEdge(state);
  assert.equal(state.q, 0);
  assert.equal(state.newQ, 0);

  state = setRegisterCellWriteEnable(state, 1);
  state = clockRegisterCellRisingEdge(state);
  assert.equal(state.q, 1);

  state = setRegisterCellData(state, 0);
  assert.equal(state.q, 1);

  state = clockRegisterCellRisingEdge(state);
  assert.equal(state.q, 0);

  state = setRegisterCellWriteEnable(state, 0);
  state = setRegisterCellData(state, 1);
  state = clockRegisterCellRisingEdge(state);
  assert.equal(state.q, 0);
});

test('4-bit register stores all four input bits together when Write Enable is 1', () => {
  let state = initialFourBitRegisterState;

  state = setFourBitRegisterInput(state, 5);
  let signals = getFourBitRegisterSignals(state);
  assert.equal(signals.inputBinary, '0101');
  assert.equal(signals.outputBinary, '0000');

  state = setFourBitRegisterWriteEnable(state, 1);
  state = clockFourBitRegisterRisingEdge(state);
  signals = getFourBitRegisterSignals(state);
  assert.equal(signals.outputBinary, '0101');
  assert.equal(signals.outputDecimal, 5);
  assert.equal(signals.outputHex, '5');

  state = setFourBitRegisterInput(state, 10);
  signals = getFourBitRegisterSignals(state);
  assert.equal(signals.inputBinary, '1010');
  assert.equal(signals.outputBinary, '0101');

  state = clockFourBitRegisterRisingEdge(state);
  signals = getFourBitRegisterSignals(state);
  assert.equal(signals.outputBinary, '1010');
  assert.equal(signals.outputDecimal, 10);
  assert.equal(signals.outputHex, 'A');
});

test('4-bit register holds old Q on clock edge when Write Enable is 0', () => {
  let state = initialFourBitRegisterState;

  state = setFourBitRegisterInput(state, 15);
  state = setFourBitRegisterWriteEnable(state, 1);
  state = clockFourBitRegisterRisingEdge(state);
  assert.equal(getFourBitRegisterSignals(state).outputBinary, '1111');

  state = setFourBitRegisterWriteEnable(state, 0);
  state = setFourBitRegisterInput(state, 1);
  assert.equal(getFourBitRegisterSignals(state).inputBinary, '0001');
  assert.equal(getFourBitRegisterSignals(state).outputBinary, '1111');

  state = clockFourBitRegisterRisingEdge(state);
  const signals = getFourBitRegisterSignals(state);
  assert.equal(signals.outputBinary, '1111');
  assert.equal(signals.changedOnLastTick, false);
});

test('generic multi-bit register simulator supports width 4 and width 8', () => {
  const fourBit = simulateRegister({
    width: 4,
    inputValue: 10,
    previousValue: 5,
    writeEnable: 1,
    clockEdge: true,
  });
  assert.equal(fourBit.inputBinary, '1010');
  assert.equal(fourBit.outputBinary, '1010');
  assert.equal(fourBit.outputDecimal, 10);
  assert.equal(fourBit.outputHex, 'A');

  const eightBitHold = simulateRegister({
    width: 8,
    inputValue: 170,
    previousValue: 85,
    writeEnable: 0,
    clockEdge: true,
  });
  assert.equal(eightBitHold.inputBinary, '10101010');
  assert.equal(eightBitHold.outputBinary, '01010101');
  assert.equal(eightBitHold.outputDecimal, 85);
  assert.equal(eightBitHold.outputHex, '55');
});

test('8-bit register stores all eight input bits together when Write Enable is 1', () => {
  let state = initialEightBitRegisterState;

  state = setEightBitRegisterInput(state, 85);
  let signals = getEightBitRegisterSignals(state);
  assert.equal(signals.inputBinary, '01010101');
  assert.equal(signals.outputBinary, '00000000');

  state = setEightBitRegisterWriteEnable(state, 1);
  state = clockEightBitRegisterRisingEdge(state);
  signals = getEightBitRegisterSignals(state);
  assert.equal(signals.outputBinary, '01010101');
  assert.equal(signals.outputDecimal, 85);
  assert.equal(signals.outputHex, '55');

  state = setEightBitRegisterInput(state, 170);
  signals = getEightBitRegisterSignals(state);
  assert.equal(signals.inputBinary, '10101010');
  assert.equal(signals.outputBinary, '01010101');

  state = clockEightBitRegisterRisingEdge(state);
  signals = getEightBitRegisterSignals(state);
  assert.equal(signals.outputBinary, '10101010');
  assert.equal(signals.outputDecimal, 170);
  assert.equal(signals.outputHex, 'AA');
});

test('8-bit register holds old Q on clock edge when Write Enable is 0', () => {
  let state = initialEightBitRegisterState;

  state = setEightBitRegisterInput(state, 255);
  state = setEightBitRegisterWriteEnable(state, 1);
  state = clockEightBitRegisterRisingEdge(state);
  assert.equal(getEightBitRegisterSignals(state).outputBinary, '11111111');
  assert.equal(getEightBitRegisterSignals(state).outputHex, 'FF');

  state = setEightBitRegisterWriteEnable(state, 0);
  state = setEightBitRegisterInput(state, 15);
  assert.equal(getEightBitRegisterSignals(state).inputBinary, '00001111');
  assert.equal(getEightBitRegisterSignals(state).outputBinary, '11111111');

  state = clockEightBitRegisterRisingEdge(state);
  const signals = getEightBitRegisterSignals(state);
  assert.equal(signals.outputBinary, '11111111');
  assert.equal(signals.outputDecimal, 255);
  assert.equal(signals.outputHex, 'FF');
  assert.equal(signals.changedOnLastTick, false);
});

test('generic multi-bit register simulator safely supports width 32 values', () => {
  const rows = [
    {
      value: 0,
      binary: '00000000 00000000 00000000 00000000',
      hex: '00000000',
    },
    {
      value: 1,
      binary: '00000000 00000000 00000000 00000001',
      hex: '00000001',
    },
    {
      value: 15,
      binary: '00000000 00000000 00000000 00001111',
      hex: '0000000F',
    },
    {
      value: 255,
      binary: '00000000 00000000 00000000 11111111',
      hex: '000000FF',
    },
    {
      value: 65535,
      binary: '00000000 00000000 11111111 11111111',
      hex: '0000FFFF',
    },
    {
      value: 4294967295,
      binary: '11111111 11111111 11111111 11111111',
      hex: 'FFFFFFFF',
    },
  ] as const;

  for (const row of rows) {
    const bits = numberToWord32(row.value);
    assert.equal(formatWord32BinaryGrouped(bits), row.binary);
    assert.equal(formatRegisterBinaryGrouped(bits), row.binary);

    const result = simulateRegister({
      width: 32,
      inputValue: row.value,
      previousValue: 0,
      writeEnable: 1,
      clockEdge: true,
    });

    assert.equal(formatRegisterBinaryGrouped(result.outputBits), row.binary);
    assert.equal(result.outputDecimal, row.value);
    assert.equal(result.outputHex, row.hex);
  }
});

test('32-bit register stores values on clock edge when Write Enable is 1', () => {
  let state = initialThirtyTwoBitRegisterState;

  state = setThirtyTwoBitRegisterInput(state, 15);
  let signals = getThirtyTwoBitRegisterSignals(state);
  assert.equal(signals.inputBinaryGrouped, '00000000 00000000 00000000 00001111');
  assert.equal(signals.outputBinaryGrouped, '00000000 00000000 00000000 00000000');

  state = setThirtyTwoBitRegisterWriteEnable(state, 1);
  state = clockThirtyTwoBitRegisterRisingEdge(state);
  signals = getThirtyTwoBitRegisterSignals(state);
  assert.equal(signals.outputBinaryGrouped, '00000000 00000000 00000000 00001111');
  assert.equal(signals.outputDecimal, 15);
  assert.equal(signals.outputHex, '0000000F');

  state = setThirtyTwoBitRegisterInput(state, 255);
  signals = getThirtyTwoBitRegisterSignals(state);
  assert.equal(signals.inputBinaryGrouped, '00000000 00000000 00000000 11111111');
  assert.equal(signals.outputBinaryGrouped, '00000000 00000000 00000000 00001111');

  state = clockThirtyTwoBitRegisterRisingEdge(state);
  signals = getThirtyTwoBitRegisterSignals(state);
  assert.equal(signals.outputBinaryGrouped, '00000000 00000000 00000000 11111111');
  assert.equal(signals.outputDecimal, 255);
  assert.equal(signals.outputHex, '000000FF');
});

test('32-bit register handles 65535 and max unsigned 32-bit value', () => {
  let state = initialThirtyTwoBitRegisterState;

  state = setThirtyTwoBitRegisterWriteEnable(state, 1);
  state = setThirtyTwoBitRegisterInput(state, 65535);
  state = clockThirtyTwoBitRegisterRisingEdge(state);
  let signals = getThirtyTwoBitRegisterSignals(state);
  assert.equal(signals.outputBinaryGrouped, '00000000 00000000 11111111 11111111');
  assert.equal(signals.outputDecimal, 65535);
  assert.equal(signals.outputHex, '0000FFFF');

  state = setThirtyTwoBitRegisterInput(state, 4294967295);
  state = clockThirtyTwoBitRegisterRisingEdge(state);
  signals = getThirtyTwoBitRegisterSignals(state);
  assert.equal(signals.outputBinaryGrouped, '11111111 11111111 11111111 11111111');
  assert.equal(signals.outputDecimal, 4294967295);
  assert.equal(signals.outputDecimalString, '4294967295');
  assert.equal(signals.outputHex, 'FFFFFFFF');
});

test('32-bit register holds old Q on clock edge when Write Enable is 0', () => {
  let state = initialThirtyTwoBitRegisterState;

  state = setThirtyTwoBitRegisterWriteEnable(state, 1);
  state = setThirtyTwoBitRegisterInput(state, 255);
  state = clockThirtyTwoBitRegisterRisingEdge(state);
  assert.equal(getThirtyTwoBitRegisterSignals(state).outputHex, '000000FF');

  state = setThirtyTwoBitRegisterWriteEnable(state, 0);
  state = setThirtyTwoBitRegisterInput(state, 4294967295);
  assert.equal(
    getThirtyTwoBitRegisterSignals(state).inputBinaryGrouped,
    '11111111 11111111 11111111 11111111',
  );
  assert.equal(getThirtyTwoBitRegisterSignals(state).outputHex, '000000FF');

  state = clockThirtyTwoBitRegisterRisingEdge(state);
  const signals = getThirtyTwoBitRegisterSignals(state);
  assert.equal(signals.outputHex, '000000FF');
  assert.equal(signals.outputDecimal, 255);
  assert.equal(signals.changedOnLastTick, false);
});

test('register file reset creates four 32-bit registers initialized to 0', () => {
  const signals = getRegisterFileSignals(initialRegisterFileState);

  assert.equal(signals.slots.length, 4);
  for (const slot of signals.slots) {
    assert.equal(slot.decimal, '0');
    assert.equal(slot.hex, '00000000');
    assert.equal(slot.binary, '00000000 00000000 00000000 00000000');
  }
});

test('register file writes selected register when Write Enable is 1', () => {
  let state = initialRegisterFileState;

  state = setRegisterFileWriteIndex(state, 1);
  state = setRegisterFileWriteData(state, 15);
  state = setRegisterFileWriteEnable(state, 1);
  state = clockRegisterFileRisingEdge(state);

  const signals = getRegisterFileSignals(state);
  assert.equal(signals.slots[1].decimal, '15');
  assert.equal(signals.slots[1].hex, '0000000F');
  assert.equal(signals.slots[1].binary, '00000000 00000000 00000000 00001111');
  assert.equal(signals.changedOnLastTick, true);
  assert.equal(state.changedRegister, 1);
});

test('register file read ports return selected register values immediately', () => {
  let state = initialRegisterFileState;

  state = setRegisterFileWriteIndex(state, 1);
  state = setRegisterFileWriteData(state, 15);
  state = setRegisterFileWriteEnable(state, 1);
  state = clockRegisterFileRisingEdge(state);

  state = setRegisterFileWriteIndex(state, 2);
  state = setRegisterFileWriteData(state, 255);
  state = clockRegisterFileRisingEdge(state);

  state = setRegisterFileReadIndexA(state, 1);
  state = setRegisterFileReadIndexB(state, 2);

  const signals = getRegisterFileSignals(state);
  assert.equal(signals.readDataA.decimal, '15');
  assert.equal(signals.readDataA.hex, '0000000F');
  assert.equal(signals.readDataB.decimal, '255');
  assert.equal(signals.readDataB.hex, '000000FF');
});

test('register file Write Enable 0 holds old values on clock edge', () => {
  let state = initialRegisterFileState;

  state = setRegisterFileWriteIndex(state, 2);
  state = setRegisterFileWriteData(state, 255);
  state = setRegisterFileWriteEnable(state, 1);
  state = clockRegisterFileRisingEdge(state);

  state = setRegisterFileWriteEnable(state, 0);
  state = setRegisterFileWriteData(state, 65535);
  state = clockRegisterFileRisingEdge(state);

  const signals = getRegisterFileSignals(state);
  assert.equal(signals.slots[2].decimal, '255');
  assert.equal(signals.slots[2].hex, '000000FF');
  assert.equal(signals.writeBlocked, true);
  assert.equal(signals.changedOnLastTick, false);
});

test('register file writing R1 does not change R0, R2, or R3', () => {
  let state = initialRegisterFileState;

  state = setRegisterFileWriteIndex(state, 1);
  state = setRegisterFileWriteData(state, 15);
  state = setRegisterFileWriteEnable(state, 1);
  state = clockRegisterFileRisingEdge(state);

  const signals = getRegisterFileSignals(state);
  assert.equal(signals.slots[0].decimal, '0');
  assert.equal(signals.slots[1].decimal, '15');
  assert.equal(signals.slots[2].decimal, '0');
  assert.equal(signals.slots[3].decimal, '0');
});

test('register file stores and formats max unsigned 32-bit value', () => {
  let state = initialRegisterFileState;

  state = setRegisterFileWriteIndex(state, 3);
  state = setRegisterFileWriteData(state, 4294967295);
  state = setRegisterFileWriteEnable(state, 1);
  state = clockRegisterFileRisingEdge(state);
  state = setRegisterFileReadIndexA(state, 3);

  const signals = getRegisterFileSignals(state);
  assert.equal(signals.readDataA.decimal, '4294967295');
  assert.equal(signals.readDataA.hex, 'FFFFFFFF');
  assert.equal(signals.readDataA.binary, '11111111 11111111 11111111 11111111');
});

test('ALU ADD computes unsigned 32-bit result and formatting', () => {
  const result = simulateAlu({ a: 5, b: 10, operation: 'ADD' });

  assert.equal(result.resultDecimal, '15');
  assert.equal(result.resultHex, '0000000F');
  assert.equal(result.resultBinary, '00000000 00000000 00000000 00001111');
  assert.equal(result.zeroFlag, false);
});

test('ALU SUB computes unsigned 32-bit result and underflow wraparound', () => {
  const ordinary = simulateAlu({ a: 10, b: 5, operation: 'SUB' });
  assert.equal(ordinary.resultDecimal, '5');
  assert.equal(ordinary.resultHex, '00000005');

  const underflow = simulateAlu({ a: 5, b: 10, operation: 'SUB' });
  assert.equal(underflow.resultDecimal, '4294967291');
  assert.equal(underflow.resultHex, 'FFFFFFFB');
  assert.equal(underflow.resultBinary, '11111111 11111111 11111111 11111011');
});

test('ALU AND and OR operate on unsigned 32-bit bit arrays', () => {
  const andResult = simulateAlu({ a: 0b1010, b: 0b1100, operation: 'AND' });
  assert.equal(andResult.resultDecimal, '8');
  assert.equal(andResult.resultHex, '00000008');
  assert.equal(andResult.resultBinary, '00000000 00000000 00000000 00001000');

  const orResult = simulateAlu({ a: 0b1010, b: 0b1100, operation: 'OR' });
  assert.equal(orResult.resultDecimal, '14');
  assert.equal(orResult.resultHex, '0000000E');
  assert.equal(orResult.resultBinary, '00000000 00000000 00000000 00001110');
});

test('ALU zero flag is true when result is 0', () => {
  const result = simulateAlu({ a: 10, b: 10, operation: 'SUB' });

  assert.equal(result.resultDecimal, '0');
  assert.equal(result.zeroFlag, true);
});

test('register file plus ALU writes ADD result back when Write Enable is 1', () => {
  let state = initialRegisterAluDatapathState;

  state = setRegisterAluRegisterValue(state, 1, 5);
  state = setRegisterAluRegisterValue(state, 2, 10);
  state = setRegisterAluReadIndexA(state, 1);
  state = setRegisterAluReadIndexB(state, 2);
  state = setRegisterAluOperation(state, 'ADD');
  state = setRegisterAluDestination(state, 3);
  state = setRegisterAluWriteEnable(state, 1);

  let signals = getRegisterAluDatapathSignals(state);
  assert.equal(signals.inputA.decimal, '5');
  assert.equal(signals.inputB.decimal, '10');
  assert.equal(signals.alu.resultDecimal, '15');
  assert.equal(signals.registerFile.slots[3].decimal, '0');

  state = clockRegisterAluRisingEdge(state);
  signals = getRegisterAluDatapathSignals(state);
  assert.equal(signals.registerFile.slots[3].decimal, '15');
  assert.equal(signals.registerFile.slots[3].hex, '0000000F');
  assert.equal(signals.changedOnLastTick, true);
});

test('register file plus ALU does not write back when Write Enable is 0', () => {
  let state = initialRegisterAluDatapathState;

  state = setRegisterAluRegisterValue(state, 1, 5);
  state = setRegisterAluRegisterValue(state, 2, 10);
  state = setRegisterAluOperation(state, 'ADD');
  state = setRegisterAluDestination(state, 3);
  state = setRegisterAluWriteEnable(state, 0);
  state = clockRegisterAluRisingEdge(state);

  const signals = getRegisterAluDatapathSignals(state);
  assert.equal(signals.alu.resultDecimal, '15');
  assert.equal(signals.registerFile.slots[3].decimal, '0');
  assert.equal(signals.writeBackBlocked, true);
});

test('register file plus ALU writing R3 does not modify R0, R1, or R2', () => {
  let state = initialRegisterAluDatapathState;

  state = setRegisterAluRegisterValue(state, 1, 5);
  state = setRegisterAluRegisterValue(state, 2, 10);
  state = setRegisterAluDestination(state, 3);
  state = setRegisterAluWriteEnable(state, 1);
  state = clockRegisterAluRisingEdge(state);

  const signals = getRegisterAluDatapathSignals(state);
  assert.equal(signals.registerFile.slots[0].decimal, '0');
  assert.equal(signals.registerFile.slots[1].decimal, '5');
  assert.equal(signals.registerFile.slots[2].decimal, '10');
  assert.equal(signals.registerFile.slots[3].decimal, '15');
});

test('1-bit full adder matches all 8 truth-table combinations', () => {
  const rows = [
    { a: 0, b: 0, carryIn: 0, sum: 0, carryOut: 0 },
    { a: 0, b: 0, carryIn: 1, sum: 1, carryOut: 0 },
    { a: 0, b: 1, carryIn: 0, sum: 1, carryOut: 0 },
    { a: 0, b: 1, carryIn: 1, sum: 0, carryOut: 1 },
    { a: 1, b: 0, carryIn: 0, sum: 1, carryOut: 0 },
    { a: 1, b: 0, carryIn: 1, sum: 0, carryOut: 1 },
    { a: 1, b: 1, carryIn: 0, sum: 0, carryOut: 1 },
    { a: 1, b: 1, carryIn: 1, sum: 1, carryOut: 1 },
  ] as const;

  for (const row of rows) {
    const result = simulateFullAdder(row);
    assert.equal(result.sum, row.sum, `Sum for A=${row.a}, B=${row.b}, Cin=${row.carryIn}`);
    assert.equal(
      result.carryOut,
      row.carryOut,
      `Cout for A=${row.a}, B=${row.b}, Cin=${row.carryIn}`,
    );
  }
});

test('1-bit full adder exposes required intermediate signals', () => {
  const result = simulateFullAdder({ a: 1, b: 0, carryIn: 1 });

  assert.equal(result.axorb, 1);
  assert.equal(result.aandb, 0);
  assert.equal(result.cinAndAxorb, 1);
  assert.equal(result.sum, 0);
  assert.equal(result.carryOut, 1);
});

test('1-bit full adder carryOut comes from OR of both carry terms', () => {
  const fromAB = simulateFullAdder({ a: 1, b: 1, carryIn: 0 });
  assert.equal(fromAB.aandb, 1);
  assert.equal(fromAB.cinAndAxorb, 0);
  assert.equal(fromAB.carryOut, 1);

  const fromCarryIn = simulateFullAdder({ a: 0, b: 1, carryIn: 1 });
  assert.equal(fromCarryIn.aandb, 0);
  assert.equal(fromCarryIn.cinAndAxorb, 1);
  assert.equal(fromCarryIn.carryOut, 1);

  const noCarry = simulateFullAdder({ a: 1, b: 0, carryIn: 0 });
  assert.equal(noCarry.aandb, 0);
  assert.equal(noCarry.cinAndAxorb, 0);
  assert.equal(noCarry.carryOut, 0);
});

test('4-bit ripple-carry adder computes 5 + 10 = 15', () => {
  const result = simulateRippleCarryAdder4({ a: 5, b: 10, carryIn: 0 });

  assert.equal(result.aBinary, '0101');
  assert.equal(result.bBinary, '1010');
  assert.equal(result.sumBinary, '1111');
  assert.equal(result.finalCarryOut, 0);
  assert.equal(result.fullResultBinary, '01111');
  assert.equal(result.fullResultValue, '15');
});

test('4-bit ripple-carry adder computes 15 + 1 = 16 with final carry', () => {
  const result = simulateRippleCarryAdder4({ a: 15, b: 1, carryIn: 0 });

  assert.equal(result.aBinary, '1111');
  assert.equal(result.bBinary, '0001');
  assert.equal(result.sumBinary, '0000');
  assert.equal(result.finalCarryOut, 1);
  assert.equal(result.fullResultBinary, '10000');
  assert.equal(result.fullResultValue, '16');
});

test('4-bit ripple-carry adder computes 15 + 15 = 30 with final carry', () => {
  const result = simulateRippleCarryAdder4({ a: 15, b: 15, carryIn: 0 });

  assert.equal(result.sumBinary, '1110');
  assert.equal(result.finalCarryOut, 1);
  assert.equal(result.fullResultBinary, '11110');
  assert.equal(result.fullResultValue, '30');
});

test('4-bit ripple-carry adder propagates carry through multiple bits', () => {
  const result = simulateRippleCarryAdder4({ a: 7, b: 1, carryIn: 0 });

  assert.equal(result.aBinary, '0111');
  assert.equal(result.bBinary, '0001');
  assert.deepEqual(result.carryChain, [0, 1, 1, 1, 0]);
  assert.equal(result.sumBinary, '1000');
  assert.equal(result.fullResultValue, '8');
});

test('4-bit ripple-carry adder stages pass previous carryOut into next carryIn', () => {
  const result = simulateRippleCarryAdder4({ a: 15, b: 1, carryIn: 0 });

  assert.equal(result.stages[0].carryIn, result.carryIn);

  for (let index = 1; index < result.stages.length; index += 1) {
    assert.equal(
      result.stages[index].carryIn,
      result.stages[index - 1].carryOut,
      `stage ${index} should receive carryOut from stage ${index - 1}`,
    );
  }
});

test('4-bit ripple-carry adder limits input values to 0-15', () => {
  const result = simulateRippleCarryAdder4({ a: 999, b: -4, carryIn: 1 });

  assert.equal(result.a, 15);
  assert.equal(result.b, 0);
  assert.equal(result.aBinary, '1111');
  assert.equal(result.bBinary, '0000');
  assert.equal(result.sumBinary, '0000');
  assert.equal(result.finalCarryOut, 1);
  assert.equal(result.fullResultValue, '16');
});

test('8-bit ripple-carry adder computes 85 + 170 = 255', () => {
  const result = simulateRippleCarryAdder8({ a: 85, b: 170, carryIn: 0 });

  assert.equal(result.width, 8);
  assert.equal(result.aBinary, '01010101');
  assert.equal(result.bBinary, '10101010');
  assert.equal(result.sumBinary, '11111111');
  assert.equal(result.finalCarryOut, 0);
  assert.equal(result.fullResultBinary, '011111111');
  assert.equal(result.fullResultValue, '255');
});

test('8-bit ripple-carry adder computes 255 + 1 = 256 with final carry', () => {
  const result = simulateRippleCarryAdder8({ a: 255, b: 1, carryIn: 0 });

  assert.equal(result.aBinary, '11111111');
  assert.equal(result.bBinary, '00000001');
  assert.equal(result.sumBinary, '00000000');
  assert.equal(result.finalCarryOut, 1);
  assert.equal(result.fullResultBinary, '100000000');
  assert.equal(result.fullResultValue, '256');
});

test('8-bit ripple-carry adder computes 255 + 255 = 510 with final carry', () => {
  const result = simulateRippleCarryAdder8({ a: 255, b: 255, carryIn: 0 });

  assert.equal(result.sumBinary, '11111110');
  assert.equal(result.finalCarryOut, 1);
  assert.equal(result.fullResultBinary, '111111110');
  assert.equal(result.fullResultValue, '510');
});

test('8-bit ripple-carry adder propagates carry through multiple bits', () => {
  const result = simulateRippleCarryAdder8({ a: 127, b: 1, carryIn: 0 });

  assert.equal(result.aBinary, '01111111');
  assert.equal(result.bBinary, '00000001');
  assert.deepEqual(result.carryChain, [0, 1, 1, 1, 1, 1, 1, 1, 0]);
  assert.equal(result.sumBinary, '10000000');
  assert.equal(result.fullResultValue, '128');
});

test('8-bit ripple-carry adder stages pass previous carryOut into next carryIn', () => {
  const result = simulateRippleCarryAdder8({ a: 255, b: 1, carryIn: 0 });

  assert.equal(result.stages.length, 8);
  assert.equal(result.stages[0].carryIn, result.carryIn);

  for (let index = 1; index < result.stages.length; index += 1) {
    assert.equal(
      result.stages[index].carryIn,
      result.stages[index - 1].carryOut,
      `stage ${index} should receive carryOut from stage ${index - 1}`,
    );
  }
});

test('8-bit ripple-carry adder limits input values to 0-255', () => {
  const result = simulateRippleCarryAdder8({ a: 999, b: -5, carryIn: 1 });

  assert.equal(result.a, 255);
  assert.equal(result.b, 0);
  assert.equal(result.aBinary, '11111111');
  assert.equal(result.bBinary, '00000000');
  assert.equal(result.sumBinary, '00000000');
  assert.equal(result.finalCarryOut, 1);
  assert.equal(result.fullResultValue, '256');
});

test('32-bit ripple-carry adder computes 5 + 10 = 15', () => {
  const result = simulateRippleCarryAdder32({ a: 5, b: 10, carryIn: 0 });

  assert.equal(result.width, 32);
  assert.equal(result.aBinaryGrouped, '00000000 00000000 00000000 00000101');
  assert.equal(result.bBinaryGrouped, '00000000 00000000 00000000 00001010');
  assert.equal(result.sumDecimal, '15');
  assert.equal(result.sumHexPrefixed, '0x0000000F');
  assert.equal(result.finalCarryOut, 0);
  assert.equal(result.fullResultValue, '15');
});

test('32-bit ripple-carry adder computes max + 1 with full carry out', () => {
  const result = simulateRippleCarryAdder32({ a: 4294967295, b: 1, carryIn: 0 });

  assert.equal(result.aBinaryGrouped, '11111111 11111111 11111111 11111111');
  assert.equal(result.bBinaryGrouped, '00000000 00000000 00000000 00000001');
  assert.equal(result.sumDecimal, '0');
  assert.equal(result.sumHex, '00000000');
  assert.equal(result.sumBinaryGrouped, '00000000 00000000 00000000 00000000');
  assert.equal(result.finalCarryOut, 1);
  assert.equal(result.fullResultValue, '4294967296');
  assert.equal(result.fullResultBinaryGrouped, '1 00000000 00000000 00000000 00000000');
});

test('32-bit ripple-carry adder computes max + max with full carry out', () => {
  const result = simulateRippleCarryAdder32({
    a: 4294967295,
    b: 4294967295,
    carryIn: 0,
  });

  assert.equal(result.sumDecimal, '4294967294');
  assert.equal(result.sumHexPrefixed, '0xFFFFFFFE');
  assert.equal(result.sumBinaryGrouped, '11111111 11111111 11111111 11111110');
  assert.equal(result.finalCarryOut, 1);
  assert.equal(result.fullResultValue, '8589934590');
});

test('32-bit ripple-carry adder propagates carry through all 32 bits', () => {
  const result = simulateRippleCarryAdder32({ a: 4294967295, b: 1, carryIn: 0 });

  assert.equal(result.stages.length, 32);
  assert.equal(result.carryChain.length, 33);
  assert.deepEqual(result.carryChain, [
    0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  ]);
});

test('32-bit ripple-carry adder stages pass previous carryOut into next carryIn', () => {
  const result = simulateRippleCarryAdder32({ a: 4294967295, b: 1, carryIn: 0 });

  assert.equal(result.stages[0].carryIn, result.carryIn);

  for (let index = 1; index < result.stages.length; index += 1) {
    assert.equal(
      result.stages[index].carryIn,
      result.stages[index - 1].carryOut,
      `stage ${index} should receive carryOut from stage ${index - 1}`,
    );
  }
});

test('32-bit ripple-carry adder limits input values to unsigned 32-bit range', () => {
  const result = simulateRippleCarryAdder32({ a: 999999999999, b: -8, carryIn: 1 });

  assert.equal(result.a, 4294967295);
  assert.equal(result.b, 0);
  assert.equal(result.aDecimal, '4294967295');
  assert.equal(result.bDecimal, '0');
  assert.equal(result.sumDecimal, '0');
  assert.equal(result.sumHex, '00000000');
  assert.equal(result.finalCarryOut, 1);
  assert.equal(result.fullResultValue, '4294967296');
});

test('ALU ADD internals computes 5 + 10 through the 32-bit ripple-carry adder', () => {
  const result = simulateAluAddInternals({ a: 5, b: 10, carryIn: 0 });

  assert.equal(result.aluOperation, 'ADD');
  assert.equal(result.result32, '15');
  assert.equal(result.hexResult, '0x0000000F');
  assert.equal(result.binaryResult, '00000000 00000000 00000000 00001111');
  assert.equal(result.finalCarryOut, 0);
  assert.equal(result.fullResultValue, '15');
  assert.equal(result.zeroFlag, false);
});

test('ALU ADD internals reports zero flag for 0 + 0', () => {
  const result = simulateAluAddInternals({ a: 0, b: 0, carryIn: 0 });

  assert.equal(result.result32, '0');
  assert.equal(result.hexResult, '0x00000000');
  assert.equal(result.binaryResult, '00000000 00000000 00000000 00000000');
  assert.equal(result.finalCarryOut, 0);
  assert.equal(result.fullResultValue, '0');
  assert.equal(result.zeroFlag, true);
});

test('ALU ADD internals wraps max unsigned 32-bit plus 1 with carry out', () => {
  const result = simulateAluAddInternals({ a: 4294967295, b: 1, carryIn: 0 });

  assert.equal(result.result32, '0');
  assert.equal(result.hexResult, '0x00000000');
  assert.equal(result.binaryResult, '00000000 00000000 00000000 00000000');
  assert.equal(result.finalCarryOut, 1);
  assert.equal(result.fullResultValue, '4294967296');
  assert.equal(result.zeroFlag, true);
});

test('ALU ADD internals result matches the 32-bit ripple-carry adder source of truth', () => {
  const internals = simulateAluAddInternals({ a: 255, b: 1, carryIn: 1 });
  const adder = simulateRippleCarryAdder32({ a: 255, b: 1, carryIn: 1 });

  assert.equal(internals.result32, adder.sumDecimal);
  assert.equal(internals.finalCarryOut, adder.finalCarryOut);
  assert.equal(internals.fullResultValue, adder.fullResultValue);
  assert.equal(internals.hexResult, adder.sumHexPrefixed);
  assert.equal(internals.binaryResult, adder.sumBinaryGrouped);
});

test('ALU ADD internals also exposes the high-level ALU ADD result for carry-in zero', () => {
  const internals = simulateAluAddInternals({ a: 65535, b: 1, carryIn: 0 });
  const alu = simulateAlu({ a: 65535, b: 1, operation: 'ADD' });

  assert.equal(internals.aluResult.resultDecimal, alu.resultDecimal);
  assert.equal(internals.aluResult.resultHex, alu.resultHex);
  assert.equal(internals.aluResult.resultBinary, alu.resultBinary);
  assert.equal(internals.result32, alu.resultDecimal);
  assert.equal(internals.hexResult, `0x${alu.resultHex}`);
});

test('ALU SUB internals computes 10 - 5 by adding A plus NOT(B) plus 1', () => {
  const result = simulateAluSubInternals({ a: 10, b: 5 });

  assert.equal(result.aluOperation, 'SUB');
  assert.equal(result.b, '5');
  assert.equal(result.invertedB, '4294967290');
  assert.equal(result.invertedBHex, 'FFFFFFFA');
  assert.equal(result.carryIn, 1);
  assert.equal(result.result32, '5');
  assert.equal(result.hexResult, '0x00000005');
  assert.equal(result.binaryResult, '00000000 00000000 00000000 00000101');
  assert.equal(result.zeroFlag, false);
  assert.equal(result.negativeFlag, false);
});

test('ALU SUB internals computes 5 - 10 as unsigned wraparound', () => {
  const result = simulateAluSubInternals({ a: 5, b: 10 });

  assert.equal(result.result32, '4294967291');
  assert.equal(result.hexResult, '0xFFFFFFFB');
  assert.equal(result.binaryResult, '11111111 11111111 11111111 11111011');
  assert.equal(result.zeroFlag, false);
  assert.equal(result.negativeFlag, true);
});

test('ALU SUB internals computes 15 - 15 as zero with zero flag true', () => {
  const result = simulateAluSubInternals({ a: 15, b: 15 });

  assert.equal(result.result32, '0');
  assert.equal(result.hexResult, '0x00000000');
  assert.equal(result.binaryResult, '00000000 00000000 00000000 00000000');
  assert.equal(result.zeroFlag, true);
  assert.equal(result.negativeFlag, false);
});

test('ALU SUB internals inverts B over exactly 32 bits', () => {
  const zeroB = simulateAluSubInternals({ a: 0, b: 0 });
  assert.equal(zeroB.invertedB, '4294967295');
  assert.equal(zeroB.invertedBHex, 'FFFFFFFF');
  assert.equal(zeroB.invertedBBinary, '11111111 11111111 11111111 11111111');

  const maxB = simulateAluSubInternals({ a: 0, b: 4294967295 });
  assert.equal(maxB.invertedB, '0');
  assert.equal(maxB.invertedBHex, '00000000');
  assert.equal(maxB.invertedBBinary, '00000000 00000000 00000000 00000000');
});

test('ALU SUB internals always forces carryIn to 1', () => {
  const rows = [
    simulateAluSubInternals({ a: 0, b: 0 }),
    simulateAluSubInternals({ a: 10, b: 5 }),
    simulateAluSubInternals({ a: 5, b: 10 }),
  ];

  for (const row of rows) {
    assert.equal(row.carryIn, 1);
    assert.equal(row.adderResult.carryIn, 1);
  }
});

test('ALU SUB internals result matches the 32-bit ripple-carry adder source of truth', () => {
  const internals = simulateAluSubInternals({ a: 255, b: 15 });
  const adder = simulateRippleCarryAdder32({
    a: 255,
    b: internals.invertedB,
    carryIn: 1,
  });

  assert.equal(internals.result32, adder.sumDecimal);
  assert.equal(internals.finalCarryOut, adder.finalCarryOut);
  assert.equal(internals.fullResultValue, adder.fullResultValue);
  assert.equal(internals.hexResult, adder.sumHexPrefixed);
  assert.equal(internals.binaryResult, adder.sumBinaryGrouped);
});

test('ALU SUB internals agrees with the high-level ALU SUB result', () => {
  const internals = simulateAluSubInternals({ a: 5, b: 10 });
  const alu = simulateAlu({ a: 5, b: 10, operation: 'SUB' });

  assert.equal(internals.aluResult.resultDecimal, alu.resultDecimal);
  assert.equal(internals.aluResult.resultHex, alu.resultHex);
  assert.equal(internals.aluResult.resultBinary, alu.resultBinary);
  assert.equal(internals.result32, alu.resultDecimal);
  assert.equal(internals.hexResult, `0x${alu.resultHex}`);
});

test('ALU SUB internals exposes 8-digit hex and grouped binary formatting', () => {
  const ordinary = simulateAluSubInternals({ a: 10, b: 5 });
  const negative = simulateAluSubInternals({ a: 5, b: 10 });

  assert.equal(ordinary.hexResult, '0x00000005');
  assert.equal(ordinary.hexResult.slice(2).length, 8);
  assert.equal(ordinary.binaryResult.split(' ').length, 4);
  assert.equal(negative.hexResult, '0xFFFFFFFB');
  assert.equal(negative.hexResult.slice(2).length, 8);
  assert.equal(negative.binaryResult.split(' ').length, 4);
});
