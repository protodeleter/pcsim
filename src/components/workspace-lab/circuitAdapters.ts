import { simulateCmosInverter, simulateCmosNand } from '../../sim/cmos';
import { createTransistor } from '../../sim/transistor';
import type {
  CircuitSnapshot,
  InspectableNode,
  LabCircuitId,
  LabCircuitOption,
  LabInputState,
  LabManualInputControl,
  LabManualInputId,
  LabSimulationMode,
  LabStepResult,
  SimulationEvent,
} from './workspaceTypes';

export const labCircuitOptions: LabCircuitOption[] = [
  {
    id: 'transistor',
    title: 'Single Transistor Switch',
    summary: 'One nMOS switch controlled by a gate signal.',
  },
  {
    id: 'inverter',
    title: 'CMOS Inverter / NOT Gate',
    summary: 'A pMOS pull-up and nMOS pull-down resolve output Y.',
  },
  {
    id: 'nand',
    title: 'CMOS NAND Gate',
    summary: 'Parallel pMOS pull-up and series nMOS pull-down networks resolve Y.',
  },
];

export function getInitialLabInputState(): LabInputState {
  return {
    transistorGate: 0,
    inverterInput: 0,
    nandInputA: 0,
    nandInputB: 0,
  };
}

export function getDefaultSelectedNode(circuitId: LabCircuitId) {
  if (circuitId === 'transistor') return 'transistor-gate';
  if (circuitId === 'inverter') return 'inverter-output-y';
  return 'nand-output-y';
}

export function advanceLabInputState(circuitId: LabCircuitId, state: LabInputState): LabInputState {
  if (circuitId === 'transistor') {
    return { ...state, transistorGate: state.transistorGate === 1 ? 0 : 1 };
  }

  if (circuitId === 'inverter') {
    return { ...state, inverterInput: state.inverterInput === 1 ? 0 : 1 };
  }

  const currentNandIndex = state.nandInputA * 2 + state.nandInputB;
  const nextNandIndex = (currentNandIndex + 1) % 4;

  return {
    ...state,
    nandInputA: nextNandIndex >= 2 ? 1 : 0,
    nandInputB: nextNandIndex % 2 === 1 ? 1 : 0,
  };
}

export function getManualInputControls(
  circuitId: LabCircuitId,
  state: LabInputState,
): LabManualInputControl[] {
  if (circuitId === 'transistor') {
    return [
      {
        id: 'transistorGate',
        label: 'Gate',
        nodeId: 'transistor-gate',
        value: state.transistorGate,
      },
    ];
  }

  if (circuitId === 'inverter') {
    return [
      {
        id: 'inverterInput',
        label: 'Input A',
        nodeId: 'inverter-input-a',
        value: state.inverterInput,
      },
    ];
  }

  return [
    {
      id: 'nandInputA',
      label: 'Input A',
      nodeId: 'nand-input-a',
      value: state.nandInputA,
    },
    {
      id: 'nandInputB',
      label: 'Input B',
      nodeId: 'nand-input-b',
      value: state.nandInputB,
    },
  ];
}

export function applyManualInputValue(
  state: LabInputState,
  inputId: LabManualInputId,
  value: 0 | 1,
): LabInputState {
  return {
    ...state,
    [inputId]: value,
  };
}

export function createManualInputEvents(
  tick: number,
  circuitId: LabCircuitId,
  input: LabManualInputControl,
  previous: CircuitSnapshot,
  current: CircuitSnapshot,
): SimulationEvent[] {
  const previousNode = previous.nodes.find((node) => node.id === input.nodeId);
  const currentNode = current.nodes.find((node) => node.id === input.nodeId);
  const simulatorEvents = createSimulationEvents(tick, circuitId, previous, current).filter(
    (event) => event.nodeId !== input.nodeId,
  );

  return [
    {
      tick,
      circuitId,
      nodeId: input.nodeId,
      message: `Tick ${tick}: Manual ${input.label} changed from ${formatSignal(
        previousNode?.signal,
      )} to ${formatSignal(currentNode?.signal)}.`,
    },
    ...simulatorEvents,
  ];
}

export function stepLabSimulation({
  circuitId,
  inputState,
  mode,
  previous,
  tick,
}: {
  circuitId: LabCircuitId;
  inputState: LabInputState;
  mode: LabSimulationMode;
  previous: CircuitSnapshot;
  tick: number;
}): LabStepResult {
  if (mode === 'manual') {
    const snapshot = createCircuitSnapshot(circuitId, inputState);

    return {
      inputState,
      snapshot,
      events: [
        {
          tick,
          circuitId,
          message: `Tick ${tick}: simulation stepped; input state held.`,
        },
      ],
    };
  }

  const nextInputState = advanceLabInputState(circuitId, inputState);
  const snapshot = createCircuitSnapshot(circuitId, nextInputState);
  const stimulusEvents = createAutoStimulusEvents(tick, circuitId, inputState, nextInputState);
  const simulatorEvents = createSimulationEvents(tick, circuitId, previous, snapshot).filter(
    (event) => !stimulusEvents.some((stimulusEvent) => stimulusEvent.nodeId === event.nodeId),
  );

  return {
    inputState: nextInputState,
    snapshot,
    events: [...stimulusEvents, ...simulatorEvents],
  };
}

export function createCircuitSnapshot(
  circuitId: LabCircuitId,
  state: LabInputState,
): CircuitSnapshot {
  if (circuitId === 'transistor') return createTransistorSnapshot(state);
  if (circuitId === 'inverter') return createInverterSnapshot(state);
  return createNandSnapshot(state);
}

function createAutoStimulusEvents(
  tick: number,
  circuitId: LabCircuitId,
  previousState: LabInputState,
  nextState: LabInputState,
): SimulationEvent[] {
  return getManualInputControls(circuitId, nextState)
    .filter((input) => {
      if (input.id === 'transistorGate') return previousState.transistorGate !== nextState.transistorGate;
      if (input.id === 'inverterInput') return previousState.inverterInput !== nextState.inverterInput;
      if (input.id === 'nandInputA') return previousState.nandInputA !== nextState.nandInputA;
      return previousState.nandInputB !== nextState.nandInputB;
    })
    .map((input) => ({
      tick,
      circuitId,
      nodeId: input.nodeId,
      message: `Tick ${tick}: Auto stimulus advanced ${input.label} from ${formatSignal(
        getInputValue(previousState, input.id),
      )} to ${formatSignal(getInputValue(nextState, input.id))}.`,
    }));
}

function getInputValue(state: LabInputState, inputId: LabManualInputId) {
  if (inputId === 'transistorGate') return state.transistorGate;
  if (inputId === 'inverterInput') return state.inverterInput;
  if (inputId === 'nandInputA') return state.nandInputA;
  return state.nandInputB;
}

export function createInitialTrace(circuitId: LabCircuitId): SimulationEvent[] {
  const circuit = getCircuitOption(circuitId);
  return [
    {
      tick: 0,
      circuitId,
      message: `Tick 0: ${circuit.title} loaded into the simulation workspace.`,
    },
  ];
}

export function createResetTrace(circuitId: LabCircuitId): SimulationEvent[] {
  return [
    {
      tick: 0,
      circuitId,
      message: `Tick 0: simulation state reset for ${getCircuitOption(circuitId).title}.`,
    },
  ];
}

export function createSimulationEvents(
  tick: number,
  circuitId: LabCircuitId,
  previous: CircuitSnapshot,
  current: CircuitSnapshot,
): SimulationEvent[] {
  const events: SimulationEvent[] = [];

  for (const currentNode of current.nodes) {
    const previousNode = previous.nodes.find((node) => node.id === currentNode.id);
    if (!previousNode) continue;

    if (previousNode.signal !== currentNode.signal) {
      events.push({
        tick,
        circuitId,
        nodeId: currentNode.id,
        message: `Tick ${tick}: ${currentNode.label} changed from ${formatSignal(
          previousNode.signal,
        )} to ${formatSignal(currentNode.signal)}.`,
      });
    }

    if (previousNode.state !== currentNode.state) {
      events.push({
        tick,
        circuitId,
        nodeId: currentNode.id,
        message: `Tick ${tick}: ${currentNode.label} state is now ${currentNode.state}.`,
      });
    }
  }

  if (events.length === 0) {
    return [
      {
        tick,
        circuitId,
        message: `Tick ${tick}: simulation stepped; no inspected signal changed.`,
      },
    ];
  }

  return events;
}

function createTransistorSnapshot(state: LabInputState): CircuitSnapshot {
  const transistor = createTransistor({
    id: 'single-switch-nmos',
    type: 'nmos',
    gate: state.transistorGate,
    source: 'source',
    drain: 'drain',
  });
  const isOn = transistor.isOn();
  const channelState = isOn ? 'ON' : 'OFF';

  const nodes: InspectableNode[] = [
    {
      id: 'transistor-gate',
      label: 'Gate',
      type: 'gate',
      signal: state.transistorGate,
      state: state.transistorGate === 1 ? 'logic 1' : 'logic 0',
      explanation:
        state.transistorGate === 1
          ? 'Gate is 1, so the nMOS channel is enabled by the switch-level rule.'
          : 'Gate is 0, so the nMOS channel is disabled by the switch-level rule.',
      downstream: ['transistor-channel'],
    },
    {
      id: 'transistor-source',
      label: 'Source terminal',
      type: 'node',
      signal: 'X',
      state: 'not driven in this simple switch view',
      explanation:
        'The source terminal is an inspectable node. This switch view focuses on conduction, so the terminal is not tied to VDD or GND.',
      downstream: ['transistor-channel'],
    },
    {
      id: 'transistor-channel',
      label: 'nMOS channel',
      type: 'transistor',
      state: channelState,
      explanation: isOn
        ? 'nMOS is ON because nMOS conducts when gate input is 1.'
        : 'nMOS is OFF because nMOS conducts only when gate input is 1.',
      upstream: ['transistor-gate', 'transistor-source'],
      downstream: ['transistor-drain'],
    },
    {
      id: 'transistor-drain',
      label: 'Drain terminal',
      type: 'node',
      signal: 'X',
      state: isOn ? 'connected through ON channel' : 'isolated by OFF channel',
      explanation: isOn
        ? 'The drain is connected through the ON channel in this switch abstraction.'
        : 'The drain is isolated because the channel is OFF.',
      upstream: ['transistor-channel'],
    },
  ];

  return {
    circuitId: 'transistor',
    title: 'Single Transistor Switch',
    summary: 'A gate-controlled nMOS switch with a simulator-controlled gate input.',
    status: isOn ? 'Channel ON: switch path enabled' : 'Channel OFF: switch path blocked',
    inputs: [{ label: 'Gate', value: String(state.transistorGate) }],
    outputs: [{ label: 'Channel', value: channelState }],
    nodes,
  };
}

function createInverterSnapshot(state: LabInputState): CircuitSnapshot {
  const simulation = simulateCmosInverter(state.inverterInput);
  const outputState = simulation.pullUpActive
    ? 'pulled up to VDD'
    : simulation.pullDownActive
      ? 'pulled down to GND'
      : 'unresolved';

  const nodes: InspectableNode[] = [
    {
      id: 'inverter-input-a',
      label: 'Input A',
      type: 'input',
      signal: simulation.inputA,
      state: simulation.inputA === 1 ? 'logic 1' : 'logic 0',
      explanation: 'Input A controls both transistor gates in the CMOS inverter.',
      downstream: ['inverter-pmos', 'inverter-nmos'],
    },
    {
      id: 'inverter-pmos',
      label: 'pMOS pull-up',
      type: 'transistor',
      signal: simulation.inputA,
      state: simulation.pmosOn ? 'ON' : 'OFF',
      explanation: simulation.pmosOn
        ? 'pMOS is ON because pMOS conducts when gate input is 0.'
        : 'pMOS is OFF because pMOS turns OFF when gate input is 1.',
      upstream: ['inverter-input-a', 'VDD'],
      downstream: ['inverter-output-y'],
    },
    {
      id: 'inverter-output-y',
      label: 'Output Y',
      type: 'output',
      signal: simulation.outputY,
      state: outputState,
      explanation: `The simulator resolved Y as ${formatSignal(
        simulation.outputY,
      )}; the output is ${outputState}.`,
      upstream: ['inverter-pmos', 'inverter-nmos'],
    },
    {
      id: 'inverter-nmos',
      label: 'nMOS pull-down',
      type: 'transistor',
      signal: simulation.inputA,
      state: simulation.nmosOn ? 'ON' : 'OFF',
      explanation: simulation.nmosOn
        ? 'nMOS is ON because nMOS conducts when gate input is 1.'
        : 'nMOS is OFF because nMOS conducts only when gate input is 1.',
      upstream: ['inverter-input-a', 'GND'],
      downstream: ['inverter-output-y'],
    },
  ];

  return {
    circuitId: 'inverter',
    title: 'CMOS Inverter / NOT Gate',
    summary: 'The simulator resolves Y through one pMOS pull-up and one nMOS pull-down.',
    status: `Output Y is ${formatSignal(simulation.outputY)} (${outputState})`,
    inputs: [{ label: 'A', value: String(state.inverterInput) }],
    outputs: [{ label: 'Y', value: formatSignal(simulation.outputY) }],
    nodes,
  };
}

function createNandSnapshot(state: LabInputState): CircuitSnapshot {
  const simulation = simulateCmosNand(state.nandInputA, state.nandInputB);
  const outputState = simulation.pullUpActive
    ? 'pulled up to VDD'
    : simulation.pullDownActive
      ? 'pulled down to GND'
      : 'unresolved';

  const nodes: InspectableNode[] = [
    {
      id: 'nand-input-a',
      label: 'Input A',
      type: 'input',
      signal: simulation.inputA,
      state: simulation.inputA === 1 ? 'logic 1' : 'logic 0',
      explanation: 'Input A controls pMOS A and nMOS A.',
      downstream: ['nand-pmos-a', 'nand-nmos-a'],
    },
    {
      id: 'nand-input-b',
      label: 'Input B',
      type: 'input',
      signal: simulation.inputB,
      state: simulation.inputB === 1 ? 'logic 1' : 'logic 0',
      explanation: 'Input B controls pMOS B and nMOS B.',
      downstream: ['nand-pmos-b', 'nand-nmos-b'],
    },
    {
      id: 'nand-pmos-network',
      label: 'pMOS parallel network',
      type: 'network',
      state: simulation.pullUpActive ? 'active pull-up path' : 'pull-up path blocked',
      explanation: simulation.pullUpActive
        ? 'At least one pMOS branch is ON, so output Y is pulled up to VDD.'
        : 'Both pMOS branches are OFF, so the pull-up path is blocked.',
      upstream: ['nand-input-a', 'nand-input-b', 'VDD'],
      downstream: ['nand-output-y'],
    },
    {
      id: 'nand-pmos-a',
      label: 'pMOS A',
      type: 'transistor',
      signal: simulation.inputA,
      state: simulation.pmosAOn ? 'ON' : 'OFF',
      explanation: simulation.pmosAOn
        ? 'pMOS A is ON because pMOS conducts when gate input A is 0.'
        : 'pMOS A is OFF because pMOS turns OFF when gate input A is 1.',
      upstream: ['nand-input-a'],
      downstream: ['nand-pmos-network'],
    },
    {
      id: 'nand-pmos-b',
      label: 'pMOS B',
      type: 'transistor',
      signal: simulation.inputB,
      state: simulation.pmosBOn ? 'ON' : 'OFF',
      explanation: simulation.pmosBOn
        ? 'pMOS B is ON because pMOS conducts when gate input B is 0.'
        : 'pMOS B is OFF because pMOS turns OFF when gate input B is 1.',
      upstream: ['nand-input-b'],
      downstream: ['nand-pmos-network'],
    },
    {
      id: 'nand-output-y',
      label: 'Output Y',
      type: 'output',
      signal: simulation.outputY,
      state: outputState,
      explanation: `The switch network resolved NAND output Y as ${formatSignal(
        simulation.outputY,
      )}; the output is ${outputState}.`,
      upstream: ['nand-pmos-network', 'nand-nmos-network'],
    },
    {
      id: 'nand-nmos-network',
      label: 'nMOS series network',
      type: 'network',
      state: simulation.pullDownActive ? 'active pull-down path' : 'series path blocked',
      explanation: simulation.pullDownActive
        ? 'Both nMOS transistors are ON in series, so output Y is pulled down to GND.'
        : 'At least one nMOS transistor is OFF, so the series path is blocked.',
      upstream: ['nand-input-a', 'nand-input-b', 'GND'],
      downstream: ['nand-output-y'],
    },
    {
      id: 'nand-nmos-a',
      label: 'nMOS A',
      type: 'transistor',
      signal: simulation.inputA,
      state: simulation.nmosAOn ? 'ON' : 'OFF',
      explanation: simulation.nmosAOn
        ? 'nMOS A is ON because nMOS conducts when gate input A is 1.'
        : 'nMOS A is OFF because nMOS conducts only when gate input A is 1.',
      upstream: ['nand-input-a'],
      downstream: ['nand-nmos-network'],
    },
    {
      id: 'nand-nmos-b',
      label: 'nMOS B',
      type: 'transistor',
      signal: simulation.inputB,
      state: simulation.nmosBOn ? 'ON' : 'OFF',
      explanation: simulation.nmosBOn
        ? 'nMOS B is ON because nMOS conducts when gate input B is 1.'
        : 'nMOS B is OFF because nMOS conducts only when gate input B is 1.',
      upstream: ['nand-input-b'],
      downstream: ['nand-nmos-network'],
    },
  ];

  return {
    circuitId: 'nand',
    title: 'CMOS NAND Gate',
    summary: 'The simulator resolves Y using the transistor pull-up and pull-down networks.',
    status: `Output Y is ${formatSignal(simulation.outputY)} (${outputState})`,
    inputs: [
      { label: 'A', value: String(state.nandInputA) },
      { label: 'B', value: String(state.nandInputB) },
    ],
    outputs: [{ label: 'Y', value: formatSignal(simulation.outputY) }],
    nodes,
  };
}

function getCircuitOption(circuitId: LabCircuitId) {
  return labCircuitOptions.find((circuit) => circuit.id === circuitId) ?? labCircuitOptions[0];
}

function formatSignal(signal: InspectableNode['signal']) {
  return signal === undefined ? 'X' : String(signal);
}
