import { simulateCmosInverter, simulateCmosNand } from '../../sim/cmos';
import {
  clockEightBitRegisterRisingEdge,
  getEightBitRegisterSignals,
  initialEightBitRegisterState,
  setEightBitRegisterInput,
  setEightBitRegisterWriteEnable,
} from '../../sim/eightBitRegister';
import {
  clockDFlipFlopRisingEdge,
  getDFlipFlopSignals,
  initialDFlipFlopState,
  setDFlipFlopClockHigh,
  setDFlipFlopClockLow,
  setDFlipFlopData,
} from '../../sim/flipFlop';
import {
  clockFourBitRegisterRisingEdge,
  getFourBitRegisterSignals,
  initialFourBitRegisterState,
  setFourBitRegisterInput,
  setFourBitRegisterWriteEnable,
} from '../../sim/fourBitRegister';
import { simulateDLatch, simulateSrLatch } from '../../sim/latch';
import {
  clockRegisterCellRisingEdge,
  getRegisterCellSignals,
  initialRegisterCellState,
  selectRegisterMux,
  setRegisterCellData,
  setRegisterCellWriteEnable,
} from '../../sim/registerCell';
import type { Signal } from '../../sim/signal';
import {
  clockThirtyTwoBitRegisterRisingEdge,
  getThirtyTwoBitRegisterSignals,
  initialThirtyTwoBitRegisterState,
  setThirtyTwoBitRegisterInput,
  setThirtyTwoBitRegisterWriteEnable,
} from '../../sim/thirtyTwoBitRegister';
import { createTransistor } from '../../sim/transistor';
import type {
  CircuitSnapshot,
  InspectableNode,
  LabCircuitId,
  LabCircuitOption,
  LabInputState,
  LabManualInputControl,
  LabManualInputId,
  LabMemoryState,
  LabSimulationMode,
  LabStepResult,
  SimulationEvent,
  ThirtyTwoBitManualInputId,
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
  {
    id: 'sr-latch',
    title: 'SR Latch from NAND Gates',
    summary: 'Two cross-coupled NAND gates preserve one bit of state.',
  },
  {
    id: 'd-latch',
    title: 'Gated D Latch',
    summary: 'D and Enable generate safe SR controls for a level-sensitive latch.',
  },
  {
    id: 'd-flip-flop',
    title: 'D Flip-Flop',
    summary: 'A rising clock edge transfers the captured D value to Q.',
  },
  {
    id: 'register-cell',
    title: '1-Bit Register Cell',
    summary: 'Write Enable selects external D or feedback Q before the clock edge.',
  },
  {
    id: 'four-bit-register',
    title: '4-Bit Register',
    summary: 'Four 1-bit register cells share Write Enable and Clock to store Q[3:0].',
  },
  {
    id: 'eight-bit-register',
    title: '8-Bit Register',
    summary: 'Eight 1-bit register cells share Write Enable and Clock to store Q[7:0].',
  },
  {
    id: 'thirty-two-bit-register',
    title: '32-Bit Register',
    summary: 'Thirty-two 1-bit register cells share Write Enable and Clock to store Q[31:0].',
  },
];

export function getInitialLabInputState(): LabInputState {
  return {
    transistorGate: 0,
    inverterInput: 0,
    nandInputA: 0,
    nandInputB: 0,
    srSBar: 1,
    srRBar: 1,
    dLatchD: 0,
    dLatchEnable: 0,
    dFlipFlopD: 0,
    dFlipFlopClock: 0,
    registerCellD: 0,
    registerCellWriteEnable: 0,
    registerCellClock: 0,
    fourBitD3: 0,
    fourBitD2: 0,
    fourBitD1: 0,
    fourBitD0: 0,
    fourBitWriteEnable: 0,
    fourBitClock: 0,
    eightBitD7: 0,
    eightBitD6: 0,
    eightBitD5: 0,
    eightBitD4: 0,
    eightBitD3: 0,
    eightBitD2: 0,
    eightBitD1: 0,
    eightBitD0: 0,
    eightBitWriteEnable: 0,
    eightBitClock: 0,
    ...getThirtyTwoBitInputBits(0n),
    thirtyTwoBitWriteEnable: 0,
    thirtyTwoBitClock: 0,
  };
}

export function getInitialLabMemoryState(): LabMemoryState {
  return {
    srQ: 0,
    srQBar: 1,
    dLatchQ: 0,
    dFlipFlop: initialDFlipFlopState,
    registerCell: initialRegisterCellState,
    registerCellClock: 0,
    fourBitRegister: initialFourBitRegisterState,
    fourBitClock: 0,
    eightBitRegister: initialEightBitRegisterState,
    eightBitClock: 0,
    thirtyTwoBitRegister: initialThirtyTwoBitRegisterState,
    thirtyTwoBitClock: 0,
  };
}

export function getDefaultSelectedNode(circuitId: LabCircuitId) {
  if (circuitId === 'transistor') return 'transistor-gate';
  if (circuitId === 'inverter') return 'inverter-output-y';
  if (circuitId === 'nand') return 'nand-output-y';
  if (circuitId === 'sr-latch') return 'sr-output-q';
  if (circuitId === 'd-latch') return 'd-latch-output-q';
  if (circuitId === 'd-flip-flop') return 'dff-output-q';
  if (circuitId === 'register-cell') return 'register-cell-output-q';
  if (circuitId === 'four-bit-register') return 'four-bit-q-bus';
  if (circuitId === 'eight-bit-register') return 'eight-bit-q-bus';
  return 'thirty-two-bit-q-bus';
}

export function advanceLabInputState(circuitId: LabCircuitId, state: LabInputState): LabInputState {
  if (circuitId === 'transistor') {
    return { ...state, transistorGate: state.transistorGate === 1 ? 0 : 1 };
  }

  if (circuitId === 'inverter') {
    return { ...state, inverterInput: state.inverterInput === 1 ? 0 : 1 };
  }

  if (circuitId === 'nand') {
    const currentNandIndex = state.nandInputA * 2 + state.nandInputB;
    const nextNandIndex = (currentNandIndex + 1) % 4;

    return {
      ...state,
      nandInputA: nextNandIndex >= 2 ? 1 : 0,
      nandInputB: nextNandIndex % 2 === 1 ? 1 : 0,
    };
  }

  if (circuitId === 'sr-latch') {
    const sequence = [
      { srSBar: 1, srRBar: 1 },
      { srSBar: 0, srRBar: 1 },
      { srSBar: 1, srRBar: 1 },
      { srSBar: 1, srRBar: 0 },
      { srSBar: 0, srRBar: 0 },
    ] as const;
    const currentIndex = sequence.findIndex(
      (step) => step.srSBar === state.srSBar && step.srRBar === state.srRBar,
    );
    const next = sequence[(currentIndex + 1) % sequence.length];
    return { ...state, ...next };
  }

  if (circuitId === 'd-latch') {
    if (state.dLatchEnable === 0) return { ...state, dLatchEnable: 1 };
    return { ...state, dLatchD: state.dLatchD === 1 ? 0 : 1, dLatchEnable: 0 };
  }

  if (circuitId === 'd-flip-flop') {
    if (state.dFlipFlopClock === 0) return { ...state, dFlipFlopClock: 1 };
    return {
      ...state,
      dFlipFlopClock: 0,
      dFlipFlopD: state.dFlipFlopD === 1 ? 0 : 1,
    };
  }

  if (circuitId === 'register-cell') {
    if (state.registerCellClock === 0) {
      return {
        ...state,
        registerCellClock: 1,
        registerCellWriteEnable: 1,
      };
    }

    return {
      ...state,
      registerCellClock: 0,
      registerCellD: state.registerCellD === 1 ? 0 : 1,
    };
  }

  if (circuitId === 'four-bit-register') {
    if (state.fourBitClock === 0) {
      return {
        ...state,
        fourBitClock: 1,
        fourBitWriteEnable: 1,
      };
    }

    const nextValue = (getFourBitInputValue(state) + 1) % 16;

    return {
      ...state,
      fourBitClock: 0,
      ...getFourBitInputBits(nextValue),
    };
  }

  if (circuitId === 'eight-bit-register') {
    if (state.eightBitClock === 0) {
      return {
        ...state,
        eightBitClock: 1,
        eightBitWriteEnable: 1,
      };
    }

    const nextValue = (getEightBitInputValue(state) + 1) % 256;

    return {
      ...state,
      eightBitClock: 0,
      ...getEightBitInputBits(nextValue),
    };
  }

  if (state.thirtyTwoBitClock === 0) {
    return {
      ...state,
      thirtyTwoBitClock: 1,
      thirtyTwoBitWriteEnable: 1,
    };
  }

  const nextValue = (getThirtyTwoBitInputValue(state) + 1n) % (1n << 32n);

  return {
    ...state,
    thirtyTwoBitClock: 0,
    ...getThirtyTwoBitInputBits(nextValue),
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

  if (circuitId === 'nand') {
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

  if (circuitId === 'sr-latch') {
    return [
      {
        id: 'srSBar',
        label: 'S\u0305',
        nodeId: 'sr-input-sbar',
        value: state.srSBar,
      },
      {
        id: 'srRBar',
        label: 'R\u0305',
        nodeId: 'sr-input-rbar',
        value: state.srRBar,
      },
    ];
  }

  if (circuitId === 'd-latch') {
    return [
      {
        id: 'dLatchD',
        label: 'D',
        nodeId: 'd-latch-input-d',
        value: state.dLatchD,
      },
      {
        id: 'dLatchEnable',
        label: 'Enable',
        nodeId: 'd-latch-input-enable',
        value: state.dLatchEnable,
      },
    ];
  }

  if (circuitId === 'd-flip-flop') {
    return [
      {
        id: 'dFlipFlopD',
        label: 'D',
        nodeId: 'dff-input-d',
        value: state.dFlipFlopD,
      },
      {
        id: 'dFlipFlopClock',
        label: 'Clock',
        nodeId: 'dff-input-clock',
        value: state.dFlipFlopClock,
      },
    ];
  }

  if (circuitId === 'four-bit-register') {
    return [
      {
        id: 'fourBitD3',
        label: 'D3',
        nodeId: 'four-bit-d3',
        value: state.fourBitD3,
      },
      {
        id: 'fourBitD2',
        label: 'D2',
        nodeId: 'four-bit-d2',
        value: state.fourBitD2,
      },
      {
        id: 'fourBitD1',
        label: 'D1',
        nodeId: 'four-bit-d1',
        value: state.fourBitD1,
      },
      {
        id: 'fourBitD0',
        label: 'D0',
        nodeId: 'four-bit-d0',
        value: state.fourBitD0,
      },
      {
        id: 'fourBitWriteEnable',
        label: 'Write Enable',
        nodeId: 'four-bit-write-enable',
        value: state.fourBitWriteEnable,
      },
      {
        id: 'fourBitClock',
        label: 'Clock',
        nodeId: 'four-bit-clock',
        value: state.fourBitClock,
      },
    ];
  }

  if (circuitId === 'eight-bit-register') {
    return [
      {
        id: 'eightBitD7',
        label: 'D7',
        nodeId: 'eight-bit-d7',
        value: state.eightBitD7,
      },
      {
        id: 'eightBitD6',
        label: 'D6',
        nodeId: 'eight-bit-d6',
        value: state.eightBitD6,
      },
      {
        id: 'eightBitD5',
        label: 'D5',
        nodeId: 'eight-bit-d5',
        value: state.eightBitD5,
      },
      {
        id: 'eightBitD4',
        label: 'D4',
        nodeId: 'eight-bit-d4',
        value: state.eightBitD4,
      },
      {
        id: 'eightBitD3',
        label: 'D3',
        nodeId: 'eight-bit-d3',
        value: state.eightBitD3,
      },
      {
        id: 'eightBitD2',
        label: 'D2',
        nodeId: 'eight-bit-d2',
        value: state.eightBitD2,
      },
      {
        id: 'eightBitD1',
        label: 'D1',
        nodeId: 'eight-bit-d1',
        value: state.eightBitD1,
      },
      {
        id: 'eightBitD0',
        label: 'D0',
        nodeId: 'eight-bit-d0',
        value: state.eightBitD0,
      },
      {
        id: 'eightBitWriteEnable',
        label: 'Write Enable',
        nodeId: 'eight-bit-write-enable',
        value: state.eightBitWriteEnable,
      },
      {
        id: 'eightBitClock',
        label: 'Clock',
        nodeId: 'eight-bit-clock',
        value: state.eightBitClock,
      },
    ];
  }

  if (circuitId === 'thirty-two-bit-register') {
    return [
      ...getThirtyTwoBitManualInputControls(state),
      {
        id: 'thirtyTwoBitWriteEnable',
        label: 'Write Enable',
        nodeId: 'thirty-two-bit-write-enable',
        value: state.thirtyTwoBitWriteEnable,
      },
      {
        id: 'thirtyTwoBitClock',
        label: 'Clock',
        nodeId: 'thirty-two-bit-clock',
        value: state.thirtyTwoBitClock,
      },
    ];
  }

  return [
    {
      id: 'registerCellD',
      label: 'D',
      nodeId: 'register-cell-input-d',
      value: state.registerCellD,
    },
    {
      id: 'registerCellWriteEnable',
      label: 'Write Enable',
      nodeId: 'register-cell-input-we',
      value: state.registerCellWriteEnable,
    },
    {
      id: 'registerCellClock',
      label: 'Clock',
      nodeId: 'register-cell-input-clock',
      value: state.registerCellClock,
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

export function applyFourBitInputValue(state: LabInputState, value: number): LabInputState {
  return {
    ...state,
    ...getFourBitInputBits(value),
  };
}

export function applyEightBitInputValue(state: LabInputState, value: number): LabInputState {
  return {
    ...state,
    ...getEightBitInputBits(value),
  };
}

export function applyThirtyTwoBitInputValue(
  state: LabInputState,
  value: bigint | number | string,
): LabInputState {
  return {
    ...state,
    ...getThirtyTwoBitInputBits(value),
  };
}

export function applyLabInputTransition({
  circuitId,
  previousInputState,
  nextInputState,
  memoryState,
}: {
  circuitId: LabCircuitId;
  previousInputState: LabInputState;
  nextInputState: LabInputState;
  memoryState: LabMemoryState;
}): LabMemoryState {
  if (circuitId === 'sr-latch') {
    const simulation = simulateSrLatch({
      sBar: nextInputState.srSBar,
      rBar: nextInputState.srRBar,
      previousQ: memoryState.srQ,
      previousQBar: memoryState.srQBar,
    });

    return {
      ...memoryState,
      srQ: simulation.q,
      srQBar: simulation.qBar,
    };
  }

  if (circuitId === 'd-latch') {
    const simulation = simulateDLatch({
      d: nextInputState.dLatchD,
      enable: nextInputState.dLatchEnable,
      previousQ: memoryState.dLatchQ,
    });

    return {
      ...memoryState,
      dLatchQ: simulation.q,
    };
  }

  if (circuitId === 'd-flip-flop') {
    let nextFlipFlop = memoryState.dFlipFlop;

    if (nextFlipFlop.d !== nextInputState.dFlipFlopD) {
      nextFlipFlop = setDFlipFlopData(nextFlipFlop, nextInputState.dFlipFlopD);
    }

    if (previousInputState.dFlipFlopClock !== nextInputState.dFlipFlopClock) {
      nextFlipFlop =
        nextInputState.dFlipFlopClock === 1
          ? clockDFlipFlopRisingEdge(nextFlipFlop)
          : setDFlipFlopClockLow(nextFlipFlop);
    } else if (nextInputState.dFlipFlopClock === 1) {
      nextFlipFlop = setDFlipFlopClockHigh(nextFlipFlop);
    } else {
      nextFlipFlop = setDFlipFlopClockLow(nextFlipFlop);
    }

    return {
      ...memoryState,
      dFlipFlop: nextFlipFlop,
    };
  }

  if (circuitId === 'register-cell') {
    let nextRegisterCell = memoryState.registerCell;

    if (nextRegisterCell.d !== nextInputState.registerCellD) {
      nextRegisterCell = setRegisterCellData(nextRegisterCell, nextInputState.registerCellD);
    }

    if (nextRegisterCell.writeEnable !== nextInputState.registerCellWriteEnable) {
      nextRegisterCell = setRegisterCellWriteEnable(
        nextRegisterCell,
        nextInputState.registerCellWriteEnable,
      );
    }

    if (
      previousInputState.registerCellClock === 0 &&
      nextInputState.registerCellClock === 1
    ) {
      nextRegisterCell = clockRegisterCellRisingEdge(nextRegisterCell);
    } else if (nextRegisterCell.phase === 'edge') {
      nextRegisterCell = {
        ...nextRegisterCell,
        phase: nextRegisterCell.writeEnable === 1 ? 'write-selected' : 'hold-selected',
        message:
          nextInputState.registerCellClock === 1
            ? `Clock is high with no new rising edge, so Q holds ${nextRegisterCell.q}.`
            : `Clock is low; the mux is selected but Q holds ${nextRegisterCell.q}.`,
      };
    }

    return {
      ...memoryState,
      registerCell: nextRegisterCell,
      registerCellClock: nextInputState.registerCellClock,
    };
  }

  if (circuitId === 'four-bit-register') {
    let nextFourBitRegister = memoryState.fourBitRegister;
    const nextInputValue = getFourBitInputValue(nextInputState);

    if (getFourBitRegisterSignals(nextFourBitRegister).inputDecimal !== nextInputValue) {
      nextFourBitRegister = setFourBitRegisterInput(nextFourBitRegister, nextInputValue);
    }

    if (nextFourBitRegister.writeEnable !== nextInputState.fourBitWriteEnable) {
      nextFourBitRegister = setFourBitRegisterWriteEnable(
        nextFourBitRegister,
        nextInputState.fourBitWriteEnable,
      );
    }

    if (previousInputState.fourBitClock === 0 && nextInputState.fourBitClock === 1) {
      nextFourBitRegister = clockFourBitRegisterRisingEdge(nextFourBitRegister);
    } else if (nextFourBitRegister.phase === 'edge') {
      const signals = getFourBitRegisterSignals(nextFourBitRegister);
      nextFourBitRegister = {
        ...nextFourBitRegister,
        phase: nextFourBitRegister.writeEnable === 1 ? 'write-selected' : 'hold-selected',
        message:
          nextInputState.fourBitClock === 1
            ? `Clock is high with no new rising edge, so Q[3:0] holds ${signals.outputBinary}.`
            : `Clock is low; Q[3:0] holds ${signals.outputBinary}.`,
      };
    }

    return {
      ...memoryState,
      fourBitRegister: nextFourBitRegister,
      fourBitClock: nextInputState.fourBitClock,
    };
  }

  if (circuitId === 'eight-bit-register') {
    let nextEightBitRegister = memoryState.eightBitRegister;
    const nextInputValue = getEightBitInputValue(nextInputState);

    if (getEightBitRegisterSignals(nextEightBitRegister).inputDecimal !== nextInputValue) {
      nextEightBitRegister = setEightBitRegisterInput(nextEightBitRegister, nextInputValue);
    }

    if (nextEightBitRegister.writeEnable !== nextInputState.eightBitWriteEnable) {
      nextEightBitRegister = setEightBitRegisterWriteEnable(
        nextEightBitRegister,
        nextInputState.eightBitWriteEnable,
      );
    }

    if (previousInputState.eightBitClock === 0 && nextInputState.eightBitClock === 1) {
      nextEightBitRegister = clockEightBitRegisterRisingEdge(nextEightBitRegister);
    } else if (nextEightBitRegister.phase === 'edge') {
      const signals = getEightBitRegisterSignals(nextEightBitRegister);
      nextEightBitRegister = {
        ...nextEightBitRegister,
        phase: nextEightBitRegister.writeEnable === 1 ? 'write-selected' : 'hold-selected',
        message:
          nextInputState.eightBitClock === 1
            ? `Clock is high with no new rising edge, so Q[7:0] holds ${signals.outputBinary}.`
            : `Clock is low; Q[7:0] holds ${signals.outputBinary}.`,
      };
    }

    return {
      ...memoryState,
      eightBitRegister: nextEightBitRegister,
      eightBitClock: nextInputState.eightBitClock,
    };
  }

  if (circuitId === 'thirty-two-bit-register') {
    let nextThirtyTwoBitRegister = memoryState.thirtyTwoBitRegister;
    const nextInputValue = getThirtyTwoBitInputValue(nextInputState);

    if (
      getThirtyTwoBitRegisterSignals(nextThirtyTwoBitRegister).inputDecimalString !==
      nextInputValue.toString()
    ) {
      nextThirtyTwoBitRegister = setThirtyTwoBitRegisterInput(
        nextThirtyTwoBitRegister,
        nextInputValue,
      );
    }

    if (nextThirtyTwoBitRegister.writeEnable !== nextInputState.thirtyTwoBitWriteEnable) {
      nextThirtyTwoBitRegister = setThirtyTwoBitRegisterWriteEnable(
        nextThirtyTwoBitRegister,
        nextInputState.thirtyTwoBitWriteEnable,
      );
    }

    if (
      previousInputState.thirtyTwoBitClock === 0 &&
      nextInputState.thirtyTwoBitClock === 1
    ) {
      nextThirtyTwoBitRegister =
        clockThirtyTwoBitRegisterRisingEdge(nextThirtyTwoBitRegister);
    } else if (nextThirtyTwoBitRegister.phase === 'edge') {
      const signals = getThirtyTwoBitRegisterSignals(nextThirtyTwoBitRegister);
      nextThirtyTwoBitRegister = {
        ...nextThirtyTwoBitRegister,
        phase:
          nextThirtyTwoBitRegister.writeEnable === 1 ? 'write-selected' : 'hold-selected',
        message:
          nextInputState.thirtyTwoBitClock === 1
            ? `Clock is high with no new rising edge, so Q[31:0] holds 0x${signals.outputHex}.`
            : `Clock is low; Q[31:0] holds 0x${signals.outputHex}.`,
      };
    }

    return {
      ...memoryState,
      thirtyTwoBitRegister: nextThirtyTwoBitRegister,
      thirtyTwoBitClock: nextInputState.thirtyTwoBitClock,
    };
  }

  return memoryState;
}

export function createPulseClockInputState(
  circuitId: LabCircuitId,
  state: LabInputState,
): LabInputState {
  if (circuitId === 'd-flip-flop') {
    return {
      ...state,
      dFlipFlopClock: 1,
    };
  }

  if (circuitId === 'register-cell') {
    return {
      ...state,
      registerCellClock: 1,
    };
  }

  if (circuitId === 'four-bit-register') {
    return {
      ...state,
      fourBitClock: 1,
    };
  }

  if (circuitId === 'eight-bit-register') {
    return {
      ...state,
      eightBitClock: 1,
    };
  }

  if (circuitId === 'thirty-two-bit-register') {
    return {
      ...state,
      thirtyTwoBitClock: 1,
    };
  }

  return state;
}

export function createClockLowInputState(
  circuitId: LabCircuitId,
  state: LabInputState,
): LabInputState {
  if (circuitId === 'd-flip-flop') {
    return {
      ...state,
      dFlipFlopClock: 0,
    };
  }

  if (circuitId === 'register-cell') {
    return {
      ...state,
      registerCellClock: 0,
    };
  }

  if (circuitId === 'four-bit-register') {
    return {
      ...state,
      fourBitClock: 0,
    };
  }

  if (circuitId === 'eight-bit-register') {
    return {
      ...state,
      eightBitClock: 0,
    };
  }

  if (circuitId === 'thirty-two-bit-register') {
    return {
      ...state,
      thirtyTwoBitClock: 0,
    };
  }

  return state;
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
  memoryState,
  mode,
  previous,
  tick,
}: {
  circuitId: LabCircuitId;
  inputState: LabInputState;
  memoryState: LabMemoryState;
  mode: LabSimulationMode;
  previous: CircuitSnapshot;
  tick: number;
}): LabStepResult {
  if (mode === 'manual') {
    const nextMemoryState = applyLabInputTransition({
      circuitId,
      previousInputState: inputState,
      nextInputState: inputState,
      memoryState,
    });
    const snapshot = createCircuitSnapshot(circuitId, inputState, nextMemoryState);

    return {
      inputState,
      memoryState: nextMemoryState,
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
  const nextMemoryState = applyLabInputTransition({
    circuitId,
    previousInputState: inputState,
    nextInputState,
    memoryState,
  });
  const snapshot = createCircuitSnapshot(circuitId, nextInputState, nextMemoryState);
  const stimulusEvents = createAutoStimulusEvents(tick, circuitId, inputState, nextInputState);
  const simulatorEvents = createSimulationEvents(tick, circuitId, previous, snapshot).filter(
    (event) => !stimulusEvents.some((stimulusEvent) => stimulusEvent.nodeId === event.nodeId),
  );

  return {
    inputState: nextInputState,
    memoryState: nextMemoryState,
    snapshot,
    events: [...stimulusEvents, ...simulatorEvents],
  };
}

export function createCircuitSnapshot(
  circuitId: LabCircuitId,
  state: LabInputState,
  memoryState: LabMemoryState = getInitialLabMemoryState(),
): CircuitSnapshot {
  if (circuitId === 'transistor') return createTransistorSnapshot(state);
  if (circuitId === 'inverter') return createInverterSnapshot(state);
  if (circuitId === 'nand') return createNandSnapshot(state);
  if (circuitId === 'sr-latch') return createSrLatchSnapshot(state, memoryState);
  if (circuitId === 'd-latch') return createDLatchSnapshot(state, memoryState);
  if (circuitId === 'd-flip-flop') return createDFlipFlopSnapshot(state, memoryState);
  if (circuitId === 'register-cell') return createRegisterCellSnapshot(state, memoryState);
  if (circuitId === 'four-bit-register') return createFourBitRegisterSnapshot(state, memoryState);
  if (circuitId === 'eight-bit-register') return createEightBitRegisterSnapshot(state, memoryState);
  return createThirtyTwoBitRegisterSnapshot(state, memoryState);
}

function createAutoStimulusEvents(
  tick: number,
  circuitId: LabCircuitId,
  previousState: LabInputState,
  nextState: LabInputState,
): SimulationEvent[] {
  return getManualInputControls(circuitId, nextState)
    .filter((input) => getInputValue(previousState, input.id) !== getInputValue(nextState, input.id))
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
  if (inputId === 'nandInputB') return state.nandInputB;
  if (inputId === 'srSBar') return state.srSBar;
  if (inputId === 'srRBar') return state.srRBar;
  if (inputId === 'dLatchD') return state.dLatchD;
  if (inputId === 'dLatchEnable') return state.dLatchEnable;
  if (inputId === 'dFlipFlopD') return state.dFlipFlopD;
  if (inputId === 'dFlipFlopClock') return state.dFlipFlopClock;
  if (inputId === 'registerCellD') return state.registerCellD;
  if (inputId === 'registerCellWriteEnable') return state.registerCellWriteEnable;
  if (inputId === 'registerCellClock') return state.registerCellClock;
  if (inputId === 'fourBitD3') return state.fourBitD3;
  if (inputId === 'fourBitD2') return state.fourBitD2;
  if (inputId === 'fourBitD1') return state.fourBitD1;
  if (inputId === 'fourBitD0') return state.fourBitD0;
  if (inputId === 'fourBitWriteEnable') return state.fourBitWriteEnable;
  if (inputId === 'fourBitClock') return state.fourBitClock;
  if (inputId === 'eightBitD7') return state.eightBitD7;
  if (inputId === 'eightBitD6') return state.eightBitD6;
  if (inputId === 'eightBitD5') return state.eightBitD5;
  if (inputId === 'eightBitD4') return state.eightBitD4;
  if (inputId === 'eightBitD3') return state.eightBitD3;
  if (inputId === 'eightBitD2') return state.eightBitD2;
  if (inputId === 'eightBitD1') return state.eightBitD1;
  if (inputId === 'eightBitD0') return state.eightBitD0;
  if (inputId === 'eightBitWriteEnable') return state.eightBitWriteEnable;
  if (inputId === 'eightBitClock') return state.eightBitClock;
  if (isThirtyTwoBitManualInputId(inputId)) return state[inputId];
  if (inputId === 'thirtyTwoBitWriteEnable') return state.thirtyTwoBitWriteEnable;
  return state.thirtyTwoBitClock;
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
  const circuitEvents = isLabRegisterCircuit(circuitId)
    ? createRegisterTraceEvents(tick, circuitId, current)
    : [];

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

  if (circuitEvents.length > 0) {
    return [...circuitEvents, ...events];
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

function createRegisterTraceEvents(
  tick: number,
  circuitId: LabCircuitId,
  current: CircuitSnapshot,
): SimulationEvent[] {
  const { prefix, label, fallback, formatTraceValue } = getRegisterTraceConfig(circuitId);
  const edge = current.nodes.find((node) => node.id === `${prefix}-edge-detector`);
  const writeEnable = current.nodes.find((node) => node.id === `${prefix}-write-enable`);
  const dBus = current.nodes.find((node) => node.id === `${prefix}-d-bus`);
  const qBus = current.nodes.find((node) => node.id === `${prefix}-q-bus`);
  const dValue = formatTraceValue(dBus, fallback);
  const qValue = formatTraceValue(qBus, fallback);

  if (edge?.signal === 1 && writeEnable?.signal === 1) {
    return [
      {
        tick,
        circuitId,
        nodeId: `${prefix}-q-bus`,
        message: `Tick ${tick}: ${label} captured D=${dValue}.`,
      },
    ];
  }

  if (edge?.signal === 1 && writeEnable?.signal === 0) {
    return [
      {
        tick,
        circuitId,
        nodeId: `${prefix}-q-bus`,
        message: `Tick ${tick}: Write Enable is 0, register held Q=${qValue}.`,
      },
    ];
  }

  return [
    {
      tick,
      circuitId,
      nodeId: `${prefix}-q-bus`,
      message: `Tick ${tick}: No rising edge, register held previous value.`,
    },
  ];
}

function isLabRegisterCircuit(circuitId: LabCircuitId) {
  return (
    circuitId === 'four-bit-register' ||
    circuitId === 'eight-bit-register' ||
    circuitId === 'thirty-two-bit-register'
  );
}

function getRegisterTraceConfig(circuitId: LabCircuitId) {
  if (circuitId === 'four-bit-register') {
    return {
      prefix: 'four-bit',
      label: '4-bit register',
      fallback: 'XXXX',
      formatTraceValue: (node: InspectableNode | undefined, fallback: string) =>
        node?.state ?? fallback,
    };
  }

  if (circuitId === 'eight-bit-register') {
    return {
      prefix: 'eight-bit',
      label: '8-bit register',
      fallback: 'XXXXXXXX',
      formatTraceValue: (node: InspectableNode | undefined, fallback: string) =>
        node?.state ?? fallback,
    };
  }

  return {
    prefix: 'thirty-two-bit',
    label: '32-bit register',
    fallback: '0x00000000',
    formatTraceValue: (node: InspectableNode | undefined, fallback: string) =>
      getNodeHexState(node) ?? fallback,
  };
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

function createSrLatchSnapshot(
  state: LabInputState,
  memoryState: LabMemoryState,
): CircuitSnapshot {
  const simulation = simulateSrLatch({
    sBar: state.srSBar,
    rBar: state.srRBar,
    previousQ: memoryState.srQ,
    previousQBar: memoryState.srQBar,
  });
  const modeLabel = simulation.invalid
    ? 'INVALID / forbidden state'
    : simulation.action.toUpperCase();

  const nodes: InspectableNode[] = [
    {
      id: 'sr-input-sbar',
      label: 'S\u0305 input',
      type: 'input',
      signal: simulation.sBar,
      state: simulation.sBar === 0 ? 'active-low Set asserted' : 'Set input inactive',
      explanation:
        simulation.sBar === 0
          ? 'S\u0305 is 0, so the active-low Set input is asserted.'
          : 'S\u0305 is 1, so Set is inactive unless feedback changes the latch.',
      downstream: ['sr-upper-nand'],
    },
    {
      id: 'sr-input-rbar',
      label: 'R\u0305 input',
      type: 'input',
      signal: simulation.rBar,
      state: simulation.rBar === 0 ? 'active-low Reset asserted' : 'Reset input inactive',
      explanation:
        simulation.rBar === 0
          ? 'R\u0305 is 0, so the active-low Reset input is asserted.'
          : 'R\u0305 is 1, so Reset is inactive unless feedback changes the latch.',
      downstream: ['sr-lower-nand'],
    },
    {
      id: 'sr-upper-nand',
      label: 'Upper NAND gate',
      type: 'gate',
      signal: simulation.q,
      state: `drives Q=${formatSignal(simulation.q)}`,
      explanation:
        'Upper NAND receives S\u0305 plus feedback from Q\u0305. Its output is Q.',
      upstream: ['sr-input-sbar', 'sr-feedback-qbar'],
      downstream: ['sr-output-q', 'sr-feedback-q'],
    },
    {
      id: 'sr-lower-nand',
      label: 'Lower NAND gate',
      type: 'gate',
      signal: simulation.qBar,
      state: `drives Q\u0305=${formatSignal(simulation.qBar)}`,
      explanation:
        'Lower NAND receives R\u0305 plus feedback from Q. Its output is Q\u0305.',
      upstream: ['sr-input-rbar', 'sr-feedback-q'],
      downstream: ['sr-output-qbar', 'sr-feedback-qbar'],
    },
    {
      id: 'sr-feedback-q',
      label: 'Q feedback wire',
      type: 'wire',
      signal: simulation.q,
      state: 'feedback from Q to lower NAND',
      explanation: 'This feedback path lets the latch preserve Q when S\u0305 and R\u0305 are both 1.',
      upstream: ['sr-output-q'],
      downstream: ['sr-lower-nand'],
    },
    {
      id: 'sr-feedback-qbar',
      label: 'Q\u0305 feedback wire',
      type: 'wire',
      signal: simulation.qBar,
      state: 'feedback from Q\u0305 to upper NAND',
      explanation: 'This feedback path lets the latch preserve Q\u0305 when inputs are inactive.',
      upstream: ['sr-output-qbar'],
      downstream: ['sr-upper-nand'],
    },
    {
      id: 'sr-output-q',
      label: 'Q output',
      type: 'output',
      signal: simulation.q,
      state: simulation.invalid ? 'invalid high' : `stored bit ${formatSignal(simulation.q)}`,
      explanation: simulation.invalid
        ? 'Q is high because both active-low inputs are asserted; Q and Q\u0305 are no longer complements.'
        : `Q is ${formatSignal(simulation.q)}. ${simulation.reason}`,
      upstream: ['sr-upper-nand'],
      downstream: ['sr-feedback-q'],
    },
    {
      id: 'sr-output-qbar',
      label: 'Q\u0305 output',
      type: 'output',
      signal: simulation.qBar,
      state: simulation.invalid ? 'invalid high' : `complement ${formatSignal(simulation.qBar)}`,
      explanation: simulation.invalid
        ? 'Q\u0305 is also high in the invalid NAND latch state.'
        : `Q\u0305 is ${formatSignal(simulation.qBar)}.`,
      upstream: ['sr-lower-nand'],
      downstream: ['sr-feedback-qbar'],
    },
    {
      id: 'sr-latch-core',
      label: 'Latch state core',
      type: 'node',
      state: modeLabel,
      explanation: simulation.reason,
      upstream: ['sr-input-sbar', 'sr-input-rbar', 'sr-feedback-q', 'sr-feedback-qbar'],
      downstream: ['sr-output-q', 'sr-output-qbar'],
    },
  ];

  return {
    circuitId: 'sr-latch',
    title: 'SR Latch from NAND Gates',
    summary: 'The simulator preserves Q through cross-coupled NAND feedback.',
    status: `${modeLabel}: Q=${formatSignal(simulation.q)}, Q\u0305=${formatSignal(simulation.qBar)}`,
    inputs: [
      { label: 'S\u0305', value: String(state.srSBar) },
      { label: 'R\u0305', value: String(state.srRBar) },
    ],
    outputs: [
      { label: 'Q', value: formatSignal(simulation.q) },
      { label: 'Q\u0305', value: formatSignal(simulation.qBar) },
    ],
    nodes,
  };
}

function createDLatchSnapshot(
  state: LabInputState,
  memoryState: LabMemoryState,
): CircuitSnapshot {
  const simulation = simulateDLatch({
    d: state.dLatchD,
    enable: state.dLatchEnable,
    previousQ: memoryState.dLatchQ,
  });
  const modeLabel = simulation.mode === 'transparent' ? 'TRANSPARENT / FOLLOW' : 'HOLD';

  const nodes: InspectableNode[] = [
    {
      id: 'd-latch-input-d',
      label: 'D input',
      type: 'input',
      signal: simulation.d,
      state: simulation.d === 1 ? 'logic 1' : 'logic 0',
      explanation: 'D is the data signal allowed into the latch when Enable is 1.',
      downstream: ['d-latch-not-d', 'd-latch-sbar'],
    },
    {
      id: 'd-latch-input-enable',
      label: 'Enable input',
      type: 'input',
      signal: simulation.enable,
      state: simulation.enable === 1 ? 'transparent' : 'holding',
      explanation:
        simulation.enable === 1
          ? 'Enable=1, so the latch is level-sensitive and Q follows D.'
          : 'Enable=0, so generated S\u0305/R\u0305 stay inactive and feedback holds Q.',
      downstream: ['d-latch-sbar', 'd-latch-rbar'],
    },
    {
      id: 'd-latch-not-d',
      label: 'NOT D',
      type: 'gate',
      signal: simulation.notD,
      state: `NOT D=${formatSignal(simulation.notD)}`,
      explanation: 'The D latch uses NOT D to generate the reset-side active-low control.',
      upstream: ['d-latch-input-d'],
      downstream: ['d-latch-rbar'],
    },
    {
      id: 'd-latch-sbar',
      label: 'Generated S\u0305',
      type: 'gate',
      signal: simulation.sBar,
      state: `NAND(D, Enable)=${formatSignal(simulation.sBar)}`,
      explanation: 'S\u0305 goes low only when D=1 and Enable=1, which sets the SR core.',
      upstream: ['d-latch-input-d', 'd-latch-input-enable'],
      downstream: ['d-latch-sr-core'],
    },
    {
      id: 'd-latch-rbar',
      label: 'Generated R\u0305',
      type: 'gate',
      signal: simulation.rBar,
      state: `NAND(NOT D, Enable)=${formatSignal(simulation.rBar)}`,
      explanation: 'R\u0305 goes low only when D=0 and Enable=1, which resets the SR core.',
      upstream: ['d-latch-not-d', 'd-latch-input-enable'],
      downstream: ['d-latch-sr-core'],
    },
    {
      id: 'd-latch-sr-core',
      label: 'SR latch core',
      type: 'node',
      signal: simulation.q,
      state: modeLabel,
      explanation: simulation.reason,
      upstream: ['d-latch-sbar', 'd-latch-rbar'],
      downstream: ['d-latch-output-q', 'd-latch-output-qbar'],
    },
    {
      id: 'd-latch-output-q',
      label: 'Q output',
      type: 'output',
      signal: simulation.q,
      state: `stored Q=${formatSignal(simulation.q)}`,
      explanation: `Q is ${formatSignal(simulation.q)}. ${simulation.reason}`,
      upstream: ['d-latch-sr-core'],
    },
    {
      id: 'd-latch-output-qbar',
      label: 'Q\u0305 output',
      type: 'output',
      signal: simulation.qBar,
      state: `Q\u0305=${formatSignal(simulation.qBar)}`,
      explanation: 'Q\u0305 is the complement generated by the SR latch core.',
      upstream: ['d-latch-sr-core'],
    },
  ];

  return {
    circuitId: 'd-latch',
    title: 'Gated D Latch',
    summary: 'The simulator converts D and Enable into safe active-low SR controls.',
    status: `${modeLabel}: Q=${formatSignal(simulation.q)}, Q\u0305=${formatSignal(simulation.qBar)}`,
    inputs: [
      { label: 'D', value: String(state.dLatchD) },
      { label: 'Enable', value: String(state.dLatchEnable) },
    ],
    outputs: [
      { label: 'Q', value: formatSignal(simulation.q) },
      { label: 'Q\u0305', value: formatSignal(simulation.qBar) },
      { label: 'S\u0305/R\u0305', value: `${formatSignal(simulation.sBar)}/${formatSignal(simulation.rBar)}` },
    ],
    nodes,
  };
}

function createDFlipFlopSnapshot(
  state: LabInputState,
  memoryState: LabMemoryState,
): CircuitSnapshot {
  const flipFlop = memoryState.dFlipFlop;
  const signals = getDFlipFlopSignals(flipFlop);
  const edgeState = signals.edgeActive ? 'rising edge detected' : 'no rising edge';

  const nodes: InspectableNode[] = [
    {
      id: 'dff-input-d',
      label: 'D input',
      type: 'input',
      signal: flipFlop.d,
      state: flipFlop.d === 1 ? 'logic 1' : 'logic 0',
      explanation: 'D is sampled by the master latch while the clock is low.',
      downstream: ['dff-master-latch'],
    },
    {
      id: 'dff-input-clock',
      label: 'Clock input',
      type: 'input',
      signal: state.dFlipFlopClock,
      state: state.dFlipFlopClock === 1 ? 'clock high' : 'clock low',
      explanation:
        state.dFlipFlopClock === 1
          ? 'Clock is high. Q changes only if this high level arrived from a low clock state.'
          : 'Clock is low, so the master latch can sample D while Q holds.',
      downstream: ['dff-edge-detector', 'dff-master-latch', 'dff-slave-latch'],
    },
    {
      id: 'dff-edge-detector',
      label: 'Rising edge detector',
      type: 'node',
      signal: signals.edgeActive ? 1 : 0,
      state: edgeState,
      explanation: signals.edgeActive
        ? 'Previous Clock was 0 and current Clock is 1, so the slave latch captures the master value.'
        : 'No 0-to-1 clock transition is active on this tick, so Q holds.',
      upstream: ['dff-input-clock'],
      downstream: ['dff-slave-latch'],
    },
    {
      id: 'dff-master-latch',
      label: 'Master latch',
      type: 'node',
      signal: flipFlop.master,
      state: signals.masterSampling ? 'sampling D' : 'holding captured value',
      explanation:
        state.dFlipFlopClock === 0
          ? `Clock low: master captures D=${formatSignal(flipFlop.master)}.`
          : `Clock high: master holds captured value ${formatSignal(flipFlop.master)}.`,
      upstream: ['dff-input-d', 'dff-input-clock'],
      downstream: ['dff-slave-latch'],
    },
    {
      id: 'dff-slave-latch',
      label: 'Slave latch',
      type: 'node',
      signal: flipFlop.q,
      state: signals.edgeActive ? 'updated on edge' : 'holding Q',
      explanation: flipFlop.message,
      upstream: ['dff-master-latch', 'dff-edge-detector'],
      downstream: ['dff-output-q', 'dff-output-qbar'],
    },
    {
      id: 'dff-output-q',
      label: 'Q output',
      type: 'output',
      signal: flipFlop.q,
      state: `stored Q=${formatSignal(flipFlop.q)}`,
      explanation: `Q is ${formatSignal(flipFlop.q)}. ${flipFlop.message}`,
      upstream: ['dff-slave-latch'],
    },
    {
      id: 'dff-output-qbar',
      label: 'Q\u0305 output',
      type: 'output',
      signal: signals.qBar,
      state: `Q\u0305=${formatSignal(signals.qBar)}`,
      explanation: 'Q\u0305 is the complement of Q in this digital model.',
      upstream: ['dff-slave-latch'],
    },
  ];

  return {
    circuitId: 'd-flip-flop',
    title: 'D Flip-Flop',
    summary: 'The simulator updates Q only when Clock makes a low-to-high transition.',
    status: `${edgeState}: Q=${formatSignal(flipFlop.q)}, master=${formatSignal(flipFlop.master)}`,
    inputs: [
      { label: 'D', value: String(state.dFlipFlopD) },
      { label: 'Clock', value: String(state.dFlipFlopClock) },
    ],
    outputs: [
      { label: 'Q', value: formatSignal(flipFlop.q) },
      { label: 'Q\u0305', value: formatSignal(signals.qBar) },
    ],
    nodes,
  };
}

function createRegisterCellSnapshot(
  state: LabInputState,
  memoryState: LabMemoryState,
): CircuitSnapshot {
  const registerCell = memoryState.registerCell;
  const signals = getRegisterCellSignals(registerCell);
  const muxOutput = selectRegisterMux(
    registerCell.d,
    registerCell.writeEnable,
    registerCell.q,
  );
  const risingEdge = registerCell.phase === 'edge';
  const modeLabel = registerCell.writeEnable === 1 ? 'WRITE SELECTED' : 'HOLD SELECTED';

  const nodes: InspectableNode[] = [
    {
      id: 'register-cell-input-d',
      label: 'D input',
      type: 'input',
      signal: registerCell.d,
      state: registerCell.d === 1 ? 'logic 1' : 'logic 0',
      explanation: 'External D is selected by the mux only when Write Enable is 1.',
      downstream: ['register-cell-mux'],
    },
    {
      id: 'register-cell-input-we',
      label: 'Write Enable',
      type: 'input',
      signal: registerCell.writeEnable,
      state: registerCell.writeEnable === 1 ? 'write path selected' : 'feedback path selected',
      explanation:
        registerCell.writeEnable === 1
          ? 'Write Enable=1 selects external D for the next rising clock edge.'
          : 'Write Enable=0 selects Q feedback so the stored bit is rewritten to itself.',
      downstream: ['register-cell-mux'],
    },
    {
      id: 'register-cell-input-clock',
      label: 'Clock input',
      type: 'input',
      signal: state.registerCellClock,
      state: state.registerCellClock === 1 ? 'clock high' : 'clock low',
      explanation: 'The register cell writes or holds only on a low-to-high clock transition.',
      downstream: ['register-cell-flip-flop'],
    },
    {
      id: 'register-cell-feedback',
      label: 'Q feedback path',
      type: 'wire',
      signal: registerCell.q,
      state:
        registerCell.writeEnable === 0 ? 'selected feedback path' : 'feedback path blocked',
      explanation:
        registerCell.writeEnable === 0
          ? 'The old Q value is fed back through the mux, so a clock edge preserves the bit.'
          : 'Feedback is available but not selected while Write Enable is 1.',
      upstream: ['register-cell-output-q'],
      downstream: ['register-cell-mux'],
    },
    {
      id: 'register-cell-mux',
      label: '2-to-1 mux / selector',
      type: 'gate',
      signal: muxOutput,
      state:
        registerCell.writeEnable === 1
          ? `selects D=${formatSignal(registerCell.d)}`
          : `selects feedback Q=${formatSignal(registerCell.q)}`,
      explanation:
        registerCell.writeEnable === 1
          ? 'The mux sends external D into the D flip-flop input.'
          : 'The mux sends old Q back into the D flip-flop input.',
      upstream: ['register-cell-input-d', 'register-cell-input-we', 'register-cell-feedback'],
      downstream: ['register-cell-flip-flop'],
    },
    {
      id: 'register-cell-flip-flop',
      label: 'D flip-flop core',
      type: 'node',
      signal: registerCell.q,
      state: risingEdge ? 'rising edge applied' : modeLabel,
      explanation: registerCell.message,
      upstream: ['register-cell-mux', 'register-cell-input-clock'],
      downstream: ['register-cell-output-q'],
    },
    {
      id: 'register-cell-output-q',
      label: 'Q output',
      type: 'output',
      signal: registerCell.q,
      state: `stored Q=${formatSignal(registerCell.q)}`,
      explanation: `Q is ${formatSignal(registerCell.q)}. ${registerCell.message}`,
      upstream: ['register-cell-flip-flop'],
      downstream: ['register-cell-feedback'],
    },
    {
      id: 'register-cell-output-qbar',
      label: 'Q\u0305 output',
      type: 'output',
      signal: signals.qBar,
      state: `Q\u0305=${formatSignal(signals.qBar)}`,
      explanation: 'Q\u0305 is the complement of Q for inspection and probing.',
      upstream: ['register-cell-flip-flop'],
    },
  ];

  return {
    circuitId: 'register-cell',
    title: '1-Bit Register Cell',
    summary: 'The simulator writes D or rewrites feedback Q on a rising clock edge.',
    status: `${modeLabel}: Q=${formatSignal(registerCell.q)}, mux=${formatSignal(muxOutput)}`,
    inputs: [
      { label: 'D', value: String(state.registerCellD) },
      { label: 'Write Enable', value: String(state.registerCellWriteEnable) },
      { label: 'Clock', value: String(state.registerCellClock) },
    ],
    outputs: [
      { label: 'Q', value: formatSignal(registerCell.q) },
      { label: 'Mux', value: formatSignal(muxOutput) },
    ],
    nodes,
  };
}

function createFourBitRegisterSnapshot(
  state: LabInputState,
  memoryState: LabMemoryState,
): CircuitSnapshot {
  const register = memoryState.fourBitRegister;
  const signals = getFourBitRegisterSignals(register);
  const inputBinary = signals.inputBinary;
  const outputBinary = signals.outputBinary;
  const risingEdge = register.phase === 'edge';
  const modeLabel = register.writeEnable === 1 ? 'WRITE SELECTED' : 'HOLD SELECTED';
  const bitLabels = ['D3', 'D2', 'D1', 'D0'] as const;
  const qLabels = ['Q3', 'Q2', 'Q1', 'Q0'] as const;

  const inputNodes: InspectableNode[] = register.d.map((bit, index) => ({
    id: `four-bit-d${3 - index}`,
    label: bitLabels[index],
    type: 'input',
    signal: bit,
    state: bit === 1 ? 'logic 1' : 'logic 0',
    explanation: `${bitLabels[index]} is bit ${3 - index} of the D[3:0] input bus.`,
    upstream: ['four-bit-d-bus'],
    downstream: [`four-bit-cell-${3 - index}`],
  }));

  const cellNodes: InspectableNode[] = register.q.map((bit, index) => ({
    id: `four-bit-cell-${3 - index}`,
    label: `1-bit cell ${3 - index}`,
    type: 'node',
    signal: bit,
    state: risingEdge
      ? signals.changedBits[index]
        ? 'changed on rising edge'
        : 'captured same value'
      : register.writeEnable === 1
        ? 'waiting to write'
        : 'feedback selected',
    explanation:
      register.writeEnable === 1
        ? `Cell ${3 - index} will capture ${bitLabels[index]}=${formatSignal(register.d[index])} on a rising clock edge.`
        : `Cell ${3 - index} feeds back old ${qLabels[index]}=${formatSignal(bit)} while Write Enable is 0.`,
    upstream: [`four-bit-d${3 - index}`, 'four-bit-write-enable', 'four-bit-clock'],
    downstream: [`four-bit-q${3 - index}`],
  }));

  const outputNodes: InspectableNode[] = register.q.map((bit, index) => ({
    id: `four-bit-q${3 - index}`,
    label: qLabels[index],
    type: 'output',
    signal: bit,
    state: `stored bit ${formatSignal(bit)}`,
    explanation: `${qLabels[index]} is bit ${3 - index} of stored output Q[3:0].`,
    upstream: [`four-bit-cell-${3 - index}`],
    downstream: ['four-bit-q-bus'],
  }));

  const nodes: InspectableNode[] = [
    {
      id: 'four-bit-d-bus',
      label: 'D[3:0] input bus',
      type: 'wire',
      state: inputBinary,
      explanation: `D[3:0] is ${inputBinary} (${signals.inputDecimalString} decimal). These four bits feed the four register cells.`,
      downstream: ['four-bit-d3', 'four-bit-d2', 'four-bit-d1', 'four-bit-d0'],
    },
    ...inputNodes,
    {
      id: 'four-bit-write-enable',
      label: 'Write Enable',
      type: 'input',
      signal: register.writeEnable,
      state: register.writeEnable === 1 ? 'write path selected' : 'hold feedback selected',
      explanation:
        register.writeEnable === 1
          ? 'Write Enable=1 lets all four cells capture D[3:0] on the next rising clock edge.'
          : 'Write Enable=0 selects feedback, so a clock edge rewrites the old Q[3:0].',
      downstream: ['four-bit-write-path', 'four-bit-hold-path'],
    },
    {
      id: 'four-bit-clock',
      label: 'Clock',
      type: 'input',
      signal: state.fourBitClock,
      state: state.fourBitClock === 1 ? 'clock high' : 'clock low',
      explanation: 'The 4-bit register updates only when Clock transitions from 0 to 1.',
      downstream: ['four-bit-edge-detector'],
    },
    {
      id: 'four-bit-edge-detector',
      label: 'Rising edge detector',
      type: 'node',
      signal: risingEdge ? 1 : 0,
      state: risingEdge ? 'rising edge detected' : 'no rising edge',
      explanation: risingEdge
        ? 'Previous Clock was 0 and current Clock is 1, so all four cells evaluate together.'
        : 'No low-to-high clock transition is active, so Q[3:0] holds.',
      upstream: ['four-bit-clock'],
      downstream: ['four-bit-cell-3', 'four-bit-cell-2', 'four-bit-cell-1', 'four-bit-cell-0'],
    },
    {
      id: 'four-bit-write-path',
      label: 'Write path',
      type: 'wire',
      state: register.writeEnable === 1 ? `selected D=${inputBinary}` : 'blocked',
      explanation:
        register.writeEnable === 1
          ? `The write path is selected, so the next rising edge stores D=${inputBinary}.`
          : 'The write path is blocked because Write Enable is 0.',
      upstream: ['four-bit-d-bus', 'four-bit-write-enable'],
      downstream: ['four-bit-cell-3', 'four-bit-cell-2', 'four-bit-cell-1', 'four-bit-cell-0'],
    },
    {
      id: 'four-bit-hold-path',
      label: 'Hold / feedback path',
      type: 'wire',
      state: register.writeEnable === 0 ? `selected Q=${outputBinary}` : 'available but not selected',
      explanation:
        register.writeEnable === 0
          ? `The hold path feeds Q=${outputBinary} back into the cells, preserving the register.`
          : 'The feedback path is available but not selected while Write Enable is 1.',
      upstream: ['four-bit-q-bus', 'four-bit-write-enable'],
      downstream: ['four-bit-cell-3', 'four-bit-cell-2', 'four-bit-cell-1', 'four-bit-cell-0'],
    },
    ...cellNodes,
    ...outputNodes,
    {
      id: 'four-bit-q-bus',
      label: 'Q[3:0] output bus',
      type: 'output',
      state: outputBinary,
      explanation: `Q[3:0] is ${outputBinary} (${signals.outputDecimalString} decimal). ${register.message}`,
      upstream: ['four-bit-q3', 'four-bit-q2', 'four-bit-q1', 'four-bit-q0'],
      downstream: ['four-bit-hold-path'],
    },
  ];

  return {
    circuitId: 'four-bit-register',
    title: '4-Bit Register',
    summary: 'The simulator stores four bits using four 1-bit register cells with shared Write Enable and Clock.',
    status: `${modeLabel}: D=${inputBinary}, Q=${outputBinary} (${signals.outputDecimalString})`,
    inputs: [
      { label: 'D[3:0]', value: inputBinary },
      { label: 'Write Enable', value: String(state.fourBitWriteEnable) },
      { label: 'Clock', value: String(state.fourBitClock) },
    ],
    outputs: [
      { label: 'Q[3:0]', value: outputBinary },
      { label: 'Decimal', value: signals.outputDecimalString },
    ],
    nodes,
  };
}

function createEightBitRegisterSnapshot(
  state: LabInputState,
  memoryState: LabMemoryState,
): CircuitSnapshot {
  const register = memoryState.eightBitRegister;
  const signals = getEightBitRegisterSignals(register);
  const inputBinary = signals.inputBinary;
  const outputBinary = signals.outputBinary;
  const risingEdge = register.phase === 'edge';
  const modeLabel = register.writeEnable === 1 ? 'WRITE SELECTED' : 'HOLD SELECTED';
  const inputNodeIds = Array.from({ length: 8 }, (_, index) => `eight-bit-d${7 - index}`);
  const cellNodeIds = Array.from({ length: 8 }, (_, index) => `eight-bit-cell-${7 - index}`);
  const outputNodeIds = Array.from({ length: 8 }, (_, index) => `eight-bit-q${7 - index}`);
  const physicalContactNodeIds = Array.from({ length: 8 }, (_, index) => {
    const bitNumber = 7 - index;
    return [
      `eight-bit-cell-${bitNumber}-d-contact`,
      `eight-bit-cell-${bitNumber}-storage`,
      `eight-bit-cell-${bitNumber}-q-contact`,
    ];
  }).flat();

  const inputNodes: InspectableNode[] = register.d.map((bit, index) => {
    const bitNumber = 7 - index;
    const label = `D${bitNumber}`;

    return {
      id: `eight-bit-d${bitNumber}`,
      label,
      type: 'input',
      signal: bit,
      state: bit === 1 ? 'logic 1' : 'logic 0',
      explanation: `${label} is bit ${bitNumber} of the D[7:0] input bus.`,
      upstream: ['eight-bit-d-bus'],
      downstream: [`eight-bit-cell-${bitNumber}`, `eight-bit-cell-${bitNumber}-d-contact`],
    };
  });

  const cellNodes: InspectableNode[] = register.q.map((bit, index) => {
    const bitNumber = 7 - index;

    return {
      id: `eight-bit-cell-${bitNumber}`,
      label: `1-bit cell ${bitNumber}`,
      type: 'node',
      signal: bit,
      state: risingEdge
        ? signals.changedBits[index]
          ? 'changed on rising edge'
          : 'captured same value'
        : register.writeEnable === 1
          ? 'waiting to write'
          : 'feedback selected',
      explanation:
        register.writeEnable === 1
          ? `Cell ${bitNumber} will capture D${bitNumber}=${formatSignal(register.d[index])} on a rising clock edge.`
          : `Cell ${bitNumber} feeds back old Q${bitNumber}=${formatSignal(bit)} while Write Enable is 0.`,
      upstream: [`eight-bit-d${bitNumber}`, 'eight-bit-write-enable', 'eight-bit-clock'],
      downstream: [`eight-bit-cell-${bitNumber}-storage`, `eight-bit-q${bitNumber}`],
    };
  });

  const outputNodes: InspectableNode[] = register.q.map((bit, index) => {
    const bitNumber = 7 - index;
    const label = `Q${bitNumber}`;

    return {
      id: `eight-bit-q${bitNumber}`,
      label,
      type: 'output',
      signal: bit,
      state: `stored bit ${formatSignal(bit)}`,
      explanation: `${label} is bit ${bitNumber} of stored output Q[7:0].`,
      upstream: [`eight-bit-cell-${bitNumber}`, `eight-bit-cell-${bitNumber}-q-contact`],
      downstream: ['eight-bit-q-bus'],
    };
  });

  const physicalCellNodes: InspectableNode[] = register.q.flatMap((bit, index) => {
    const bitNumber = 7 - index;
    const inputBit = register.d[index];
    const changed = risingEdge && signals.changedBits[index];

    return [
      {
        id: `eight-bit-cell-${bitNumber}-d-contact`,
        label: `Cell ${bitNumber} D contact`,
        type: 'wire' as const,
        signal: inputBit,
        state: inputBit === 1 ? 'input trace charged' : 'input trace dim',
        explanation: `Physical Cutaway View maps this contact to D${bitNumber}=${formatSignal(inputBit)} from the simulator snapshot.`,
        upstream: [`eight-bit-d${bitNumber}`, 'eight-bit-d-bus'],
        downstream: [`eight-bit-cell-${bitNumber}`],
      },
      {
        id: `eight-bit-cell-${bitNumber}-storage`,
        label: `Cell ${bitNumber} storage node`,
        type: 'node' as const,
        signal: bit,
        state: changed
          ? `captured ${formatSignal(bit)} on rising edge`
          : bit === 1
            ? 'stored charge rendered active'
            : 'stored 0 rendered dim',
        explanation: `This microscope storage node renders the simulated Q${bitNumber}=${formatSignal(bit)} value.`,
        upstream: [
          `eight-bit-cell-${bitNumber}`,
          'eight-bit-write-path',
          'eight-bit-hold-path',
          'eight-bit-edge-detector',
        ],
        downstream: [`eight-bit-cell-${bitNumber}-q-contact`, `eight-bit-q${bitNumber}`],
      },
      {
        id: `eight-bit-cell-${bitNumber}-q-contact`,
        label: `Cell ${bitNumber} Q contact`,
        type: 'wire' as const,
        signal: bit,
        state: bit === 1 ? 'output trace charged' : 'output trace dim',
        explanation: `Physical Cutaway View maps this contact to Q${bitNumber}=${formatSignal(bit)} on the output bus.`,
        upstream: [`eight-bit-cell-${bitNumber}-storage`, `eight-bit-cell-${bitNumber}`],
        downstream: [`eight-bit-q${bitNumber}`, 'eight-bit-q-bus'],
      },
    ];
  });

  const nodes: InspectableNode[] = [
    {
      id: 'eight-bit-die',
      label: 'Exposed 8-bit register die',
      type: 'node',
      state: risingEdge
        ? register.writeEnable === 1
          ? 'write capture visible'
          : 'hold feedback visible'
        : register.writeEnable === 1
          ? 'write path armed'
          : 'hold feedback selected',
      explanation: `The Physical Cutaway View renders this die from simulator state: D=${inputBinary}, Q=${outputBinary}, Write Enable=${register.writeEnable}, Clock=${state.eightBitClock}.`,
      upstream: ['eight-bit-d-bus', 'eight-bit-write-enable', 'eight-bit-clock'],
      downstream: [...cellNodeIds, 'eight-bit-q-bus'],
    },
    {
      id: 'eight-bit-d-bus',
      label: 'D[7:0] input bus',
      type: 'wire',
      state: inputBinary,
      explanation: `D[7:0] is ${inputBinary} (${signals.inputDecimalString} decimal, 0x${signals.inputHex}). These eight bits feed the eight register cells.`,
      downstream: ['eight-bit-die', ...inputNodeIds, ...physicalContactNodeIds.filter((id) => id.endsWith('-d-contact'))],
    },
    ...inputNodes,
    {
      id: 'eight-bit-write-enable',
      label: 'Write Enable',
      type: 'input',
      signal: register.writeEnable,
      state: register.writeEnable === 1 ? 'write path selected' : 'hold feedback selected',
      explanation:
        register.writeEnable === 1
          ? 'Write Enable=1 lets all eight cells capture D[7:0] on the next rising clock edge.'
          : 'Write Enable=0 selects feedback, so a clock edge rewrites the old Q[7:0].',
      downstream: ['eight-bit-die', 'eight-bit-write-path', 'eight-bit-hold-path'],
    },
    {
      id: 'eight-bit-clock',
      label: 'Clock',
      type: 'input',
      signal: state.eightBitClock,
      state: state.eightBitClock === 1 ? 'clock high' : 'clock low',
      explanation: 'The 8-bit register updates only when Clock transitions from 0 to 1.',
      downstream: ['eight-bit-die', 'eight-bit-edge-detector'],
    },
    {
      id: 'eight-bit-edge-detector',
      label: 'Rising edge detector',
      type: 'node',
      signal: risingEdge ? 1 : 0,
      state: risingEdge ? 'rising edge detected' : 'no rising edge',
      explanation: risingEdge
        ? 'Previous Clock was 0 and current Clock is 1, so all eight cells evaluate together.'
        : 'No low-to-high clock transition is active, so Q[7:0] holds.',
      upstream: ['eight-bit-clock'],
      downstream: [...cellNodeIds, ...physicalContactNodeIds.filter((id) => id.endsWith('-storage'))],
    },
    {
      id: 'eight-bit-write-path',
      label: 'Write path',
      type: 'wire',
      state: register.writeEnable === 1 ? `selected D=${inputBinary}` : 'blocked',
      explanation:
        register.writeEnable === 1
          ? `The write path is selected, so the next rising edge stores D=${inputBinary}.`
          : 'The write path is blocked because Write Enable is 0.',
      upstream: ['eight-bit-d-bus', 'eight-bit-write-enable'],
      downstream: [...cellNodeIds, ...physicalContactNodeIds.filter((id) => id.endsWith('-storage'))],
    },
    {
      id: 'eight-bit-hold-path',
      label: 'Hold / feedback path',
      type: 'wire',
      state: register.writeEnable === 0 ? `selected Q=${outputBinary}` : 'available but not selected',
      explanation:
        register.writeEnable === 0
          ? `The hold path feeds Q=${outputBinary} back into the cells, preserving the register.`
          : 'The feedback path is available but not selected while Write Enable is 1.',
      upstream: ['eight-bit-q-bus', 'eight-bit-write-enable'],
      downstream: [...cellNodeIds, ...physicalContactNodeIds.filter((id) => id.endsWith('-storage'))],
    },
    ...cellNodes,
    ...physicalCellNodes,
    ...outputNodes,
    {
      id: 'eight-bit-q-bus',
      label: 'Q[7:0] output bus',
      type: 'output',
      state: outputBinary,
      explanation: `Q[7:0] is ${outputBinary} (${signals.outputDecimalString} decimal, 0x${signals.outputHex}). ${register.message}`,
      upstream: [...outputNodeIds, ...physicalContactNodeIds.filter((id) => id.endsWith('-q-contact'))],
      downstream: ['eight-bit-hold-path'],
    },
  ];

  return {
    circuitId: 'eight-bit-register',
    title: '8-Bit Register',
    summary: 'The simulator stores eight bits using eight 1-bit register cells with shared Write Enable and Clock.',
    status: `${modeLabel}: D=${inputBinary}, Q=${outputBinary} (${signals.outputDecimalString}, 0x${signals.outputHex})`,
    inputs: [
      { label: 'D[7:0]', value: inputBinary },
      { label: 'Write Enable', value: String(state.eightBitWriteEnable) },
      { label: 'Clock', value: String(state.eightBitClock) },
    ],
    outputs: [
      { label: 'Q[7:0]', value: outputBinary },
      { label: 'Decimal', value: signals.outputDecimalString },
      { label: 'Hex', value: `0x${signals.outputHex}` },
    ],
    nodes,
  };
}

function createThirtyTwoBitRegisterSnapshot(
  state: LabInputState,
  memoryState: LabMemoryState,
): CircuitSnapshot {
  const register = memoryState.thirtyTwoBitRegister;
  const signals = getThirtyTwoBitRegisterSignals(register);
  const inputBinary = signals.inputBinaryGrouped;
  const outputBinary = signals.outputBinaryGrouped;
  const risingEdge = register.phase === 'edge';
  const modeLabel = register.writeEnable === 1 ? 'WRITE SELECTED' : 'HOLD SELECTED';
  const inputNodeIds = thirtyTwoBitIndexes.map((bit) => `thirty-two-bit-d${bit}`);
  const outputNodeIds = thirtyTwoBitIndexes.map((bit) => `thirty-two-bit-q${bit}`);
  const byteGroupNodes = getThirtyTwoBitByteGroups(signals.inputBinary, signals.outputBinary);

  const inputNodes: InspectableNode[] = register.d.map((bit, index) => {
    const bitNumber = 31 - index;
    const label = `D${bitNumber}`;

    return {
      id: `thirty-two-bit-d${bitNumber}`,
      label,
      type: 'input',
      signal: bit,
      state: bit === 1 ? 'logic 1' : 'logic 0',
      explanation: `${label} is bit ${bitNumber} of the D[31:0] input bus.`,
      upstream: ['thirty-two-bit-d-bus'],
      downstream: ['thirty-two-bit-write-path'],
    };
  });

  const outputNodes: InspectableNode[] = register.q.map((bit, index) => {
    const bitNumber = 31 - index;
    const label = `Q${bitNumber}`;

    return {
      id: `thirty-two-bit-q${bitNumber}`,
      label,
      type: 'output',
      signal: bit,
      state: `stored bit ${formatSignal(bit)}`,
      explanation: `${label} is bit ${bitNumber} of stored output Q[31:0].`,
      upstream: ['thirty-two-bit-register-array'],
      downstream: ['thirty-two-bit-q-bus'],
    };
  });

  const cellSummary = {
    id: 'thirty-two-bit-register-array',
    label: '32 one-bit cells',
    type: 'node' as const,
    state: risingEdge
      ? signals.changedOnLastTick
        ? 'changed bits on rising edge'
        : 'captured same 32-bit value'
      : register.writeEnable === 1
        ? 'waiting to write'
        : 'feedback selected',
    explanation:
      register.writeEnable === 1
        ? `All 32 cells will capture D=0x${signals.inputHex} on a rising clock edge.`
        : `All 32 cells feed back old Q=0x${signals.outputHex} while Write Enable is 0.`,
    upstream: ['thirty-two-bit-write-path', 'thirty-two-bit-hold-path', 'thirty-two-bit-edge-detector'],
    downstream: ['thirty-two-bit-q-bus'],
  };

  const nodes: InspectableNode[] = [
    {
      id: 'thirty-two-bit-d-bus',
      label: 'D[31:0] input bus',
      type: 'wire',
      state: inputBinary,
      explanation: `D[31:0] is ${inputBinary} (${signals.inputDecimalString} unsigned decimal, 0x${signals.inputHex}). These 32 bits feed the register cells.`,
      downstream: [
        'thirty-two-bit-d-byte-3',
        'thirty-two-bit-d-byte-2',
        'thirty-two-bit-d-byte-1',
        'thirty-two-bit-d-byte-0',
        ...inputNodeIds,
      ],
    },
    ...byteGroupNodes.d,
    ...inputNodes,
    {
      id: 'thirty-two-bit-write-enable',
      label: 'Write Enable',
      type: 'input',
      signal: register.writeEnable,
      state: register.writeEnable === 1 ? 'write path selected' : 'hold feedback selected',
      explanation:
        register.writeEnable === 1
          ? 'Write Enable=1 lets all 32 cells capture D[31:0] on the next rising clock edge.'
          : 'Write Enable=0 selects feedback, so a clock edge rewrites the old Q[31:0].',
      downstream: ['thirty-two-bit-write-path', 'thirty-two-bit-hold-path'],
    },
    {
      id: 'thirty-two-bit-clock',
      label: 'Clock',
      type: 'input',
      signal: state.thirtyTwoBitClock,
      state: state.thirtyTwoBitClock === 1 ? 'clock high' : 'clock low',
      explanation: 'The 32-bit register updates only when Clock transitions from 0 to 1.',
      downstream: ['thirty-two-bit-edge-detector'],
    },
    {
      id: 'thirty-two-bit-edge-detector',
      label: 'Rising edge detector',
      type: 'node',
      signal: risingEdge ? 1 : 0,
      state: risingEdge ? 'rising edge detected' : 'no rising edge',
      explanation: risingEdge
        ? `Previous Clock was 0 and current Clock is 1. Write Enable ${
            register.writeEnable === 1 ? 'allowed capture' : 'selected hold feedback'
          }.`
        : 'No low-to-high clock transition is active, so Q[31:0] holds.',
      upstream: ['thirty-two-bit-clock'],
      downstream: ['thirty-two-bit-register-array'],
    },
    {
      id: 'thirty-two-bit-write-path',
      label: 'Write path',
      type: 'wire',
      state: register.writeEnable === 1 ? `selected D=0x${signals.inputHex}` : 'blocked',
      explanation:
        register.writeEnable === 1
          ? `The write path is selected, so the next rising edge stores D=0x${signals.inputHex}.`
          : 'The write path is blocked because Write Enable is 0.',
      upstream: ['thirty-two-bit-d-bus', 'thirty-two-bit-write-enable'],
      downstream: ['thirty-two-bit-register-array'],
    },
    {
      id: 'thirty-two-bit-hold-path',
      label: 'Hold / feedback path',
      type: 'wire',
      state: register.writeEnable === 0 ? `selected Q=0x${signals.outputHex}` : 'available but not selected',
      explanation:
        register.writeEnable === 0
          ? `The hold path feeds Q=0x${signals.outputHex} back into the cells, preserving the register.`
          : 'The feedback path is available but not selected while Write Enable is 1.',
      upstream: ['thirty-two-bit-q-bus', 'thirty-two-bit-write-enable'],
      downstream: ['thirty-two-bit-register-array'],
    },
    cellSummary,
    ...outputNodes,
    ...byteGroupNodes.q,
    {
      id: 'thirty-two-bit-q-bus',
      label: 'Q[31:0] output bus',
      type: 'output',
      state: outputBinary,
      explanation: `Q[31:0] is ${outputBinary} (${signals.outputDecimalString} unsigned decimal, 0x${signals.outputHex}). ${register.message}`,
      upstream: ['thirty-two-bit-register-array', ...outputNodeIds],
      downstream: ['thirty-two-bit-hold-path'],
    },
  ];

  return {
    circuitId: 'thirty-two-bit-register',
    title: '32-Bit Register',
    summary: 'The simulator stores 32 bits using 32 one-bit register cells with shared Write Enable and Clock.',
    status: `${modeLabel}: D=0x${signals.inputHex}, Q=0x${signals.outputHex} (${signals.outputDecimalString})`,
    inputs: [
      { label: 'D[31:0] binary', value: inputBinary },
      { label: 'D unsigned', value: signals.inputDecimalString },
      { label: 'D hex', value: `0x${signals.inputHex}` },
      { label: 'Write Enable', value: String(state.thirtyTwoBitWriteEnable) },
      { label: 'Clock', value: String(state.thirtyTwoBitClock) },
    ],
    outputs: [
      { label: 'Q[31:0] binary', value: outputBinary },
      { label: 'Q unsigned', value: signals.outputDecimalString },
      { label: 'Q hex', value: `0x${signals.outputHex}` },
    ],
    nodes,
  };
}

function getCircuitOption(circuitId: LabCircuitId) {
  return labCircuitOptions.find((circuit) => circuit.id === circuitId) ?? labCircuitOptions[0];
}

function formatSignal(signal: InspectableNode['signal']) {
  return signal === undefined ? 'X' : String(signal);
}

const thirtyTwoBitIndexes = [
  31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14,
  13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0,
] as const;

function getThirtyTwoBitManualInputControls(state: LabInputState): LabManualInputControl[] {
  return thirtyTwoBitIndexes.map((bit) => {
    const id = `thirtyTwoBitD${bit}` as ThirtyTwoBitManualInputId;

    return {
      id,
      label: `D${bit}`,
      nodeId: `thirty-two-bit-d${bit}`,
      value: state[id],
    };
  });
}

function isThirtyTwoBitManualInputId(inputId: LabManualInputId): inputId is ThirtyTwoBitManualInputId {
  return /^thirtyTwoBitD(?:[0-9]|[12][0-9]|3[01])$/.test(inputId);
}

function getNodeHexState(node: InspectableNode | undefined) {
  const match = node?.explanation.match(/0x[0-9A-F]+/);
  return match?.[0];
}

function getThirtyTwoBitByteGroups(inputBinary: string, outputBinary: string) {
  const dGroups = splitBytes(inputBinary);
  const qGroups = splitBytes(outputBinary);

  return {
    d: dGroups.map((bits, index) => {
      const byte = 3 - index;
      const highBit = byte * 8 + 7;
      const lowBit = byte * 8;

      return {
        id: `thirty-two-bit-d-byte-${byte}`,
        label: `Byte ${byte}: D${highBit}-D${lowBit}`,
        type: 'wire' as const,
        state: bits,
        explanation: `Byte ${byte} of D[31:0] is ${bits} (0x${byteToHex(bits)}).`,
        upstream: ['thirty-two-bit-d-bus'],
        downstream: Array.from(
          { length: 8 },
          (_, bitIndex) => `thirty-two-bit-d${highBit - bitIndex}`,
        ),
      };
    }),
    q: qGroups.map((bits, index) => {
      const byte = 3 - index;
      const highBit = byte * 8 + 7;
      const lowBit = byte * 8;

      return {
        id: `thirty-two-bit-q-byte-${byte}`,
        label: `Byte ${byte}: Q${highBit}-Q${lowBit}`,
        type: 'output' as const,
        state: bits,
        explanation: `Byte ${byte} of Q[31:0] is ${bits} (0x${byteToHex(bits)}).`,
        upstream: Array.from(
          { length: 8 },
          (_, bitIndex) => `thirty-two-bit-q${highBit - bitIndex}`,
        ),
        downstream: ['thirty-two-bit-q-bus'],
      };
    }),
  };
}

function splitBytes(binary: string) {
  return Array.from({ length: 4 }, (_, index) => binary.slice(index * 8, index * 8 + 8));
}

function byteToHex(bits: string) {
  return Number.parseInt(bits, 2).toString(16).toUpperCase().padStart(2, '0');
}

function getFourBitInputValue(state: LabInputState) {
  return state.fourBitD3 * 8 + state.fourBitD2 * 4 + state.fourBitD1 * 2 + state.fourBitD0;
}

function getFourBitInputBits(value: number): Pick<
  LabInputState,
  'fourBitD3' | 'fourBitD2' | 'fourBitD1' | 'fourBitD0'
> {
  const normalized = Math.max(0, Math.min(15, Math.trunc(value)));

  return {
    fourBitD3: normalized >= 8 ? 1 : 0,
    fourBitD2: normalized % 8 >= 4 ? 1 : 0,
    fourBitD1: normalized % 4 >= 2 ? 1 : 0,
    fourBitD0: normalized % 2 === 1 ? 1 : 0,
  };
}

function getEightBitInputValue(state: LabInputState) {
  return (
    state.eightBitD7 * 128 +
    state.eightBitD6 * 64 +
    state.eightBitD5 * 32 +
    state.eightBitD4 * 16 +
    state.eightBitD3 * 8 +
    state.eightBitD2 * 4 +
    state.eightBitD1 * 2 +
    state.eightBitD0
  );
}

function getEightBitInputBits(value: number): Pick<
  LabInputState,
  | 'eightBitD7'
  | 'eightBitD6'
  | 'eightBitD5'
  | 'eightBitD4'
  | 'eightBitD3'
  | 'eightBitD2'
  | 'eightBitD1'
  | 'eightBitD0'
> {
  const normalized = Math.max(0, Math.min(255, Math.trunc(value)));

  return {
    eightBitD7: normalized >= 128 ? 1 : 0,
    eightBitD6: normalized % 128 >= 64 ? 1 : 0,
    eightBitD5: normalized % 64 >= 32 ? 1 : 0,
    eightBitD4: normalized % 32 >= 16 ? 1 : 0,
    eightBitD3: normalized % 16 >= 8 ? 1 : 0,
    eightBitD2: normalized % 8 >= 4 ? 1 : 0,
    eightBitD1: normalized % 4 >= 2 ? 1 : 0,
    eightBitD0: normalized % 2 === 1 ? 1 : 0,
  };
}

function getThirtyTwoBitInputValue(state: LabInputState) {
  return thirtyTwoBitIndexes.reduce((value, bit) => {
    const id = `thirtyTwoBitD${bit}` as ThirtyTwoBitManualInputId;
    return (value << 1n) + BigInt(state[id]);
  }, 0n);
}

function getThirtyTwoBitInputBits(
  value: bigint | number | string,
): Record<ThirtyTwoBitManualInputId, 0 | 1> {
  const normalized = clampUnsigned32(value);
  const entries = thirtyTwoBitIndexes.map((bit) => {
    const mask = 1n << BigInt(bit);
    const id = `thirtyTwoBitD${bit}` as ThirtyTwoBitManualInputId;
    const bitValue = (normalized & mask) === 0n ? 0 : 1;
    return [id, bitValue] as const;
  });

  return Object.fromEntries(entries) as Record<ThirtyTwoBitManualInputId, 0 | 1>;
}

function clampUnsigned32(value: bigint | number | string) {
  const parsed = parseRegisterBigInt(value);
  const max = (1n << 32n) - 1n;
  if (parsed < 0n) return 0n;
  if (parsed > max) return max;
  return parsed;
}

function parseRegisterBigInt(value: bigint | number | string) {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? BigInt(Math.trunc(value)) : 0n;

  const trimmed = value.trim();
  if (/^0x[0-9a-f]+$/i.test(trimmed)) return BigInt(trimmed);
  if (/^\d+$/.test(trimmed)) return BigInt(trimmed);
  return 0n;
}
