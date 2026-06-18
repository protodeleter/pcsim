import type { Signal } from '../../sim/signal';
import type { DFlipFlopState } from '../../sim/flipFlop';
import type { EightBitRegisterState } from '../../sim/eightBitRegister';
import type { FourBitRegisterState } from '../../sim/fourBitRegister';
import type { RegisterCellState } from '../../sim/registerCell';
import type { ThirtyTwoBitRegisterState } from '../../sim/thirtyTwoBitRegister';

export type ThirtyTwoBitIndex =
  | 0
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20
  | 21
  | 22
  | 23
  | 24
  | 25
  | 26
  | 27
  | 28
  | 29
  | 30
  | 31;

export type ThirtyTwoBitManualInputId = `thirtyTwoBitD${ThirtyTwoBitIndex}`;

export type LabCircuitId =
  | 'transistor'
  | 'inverter'
  | 'nand'
  | 'sr-latch'
  | 'd-latch'
  | 'd-flip-flop'
  | 'register-cell'
  | 'four-bit-register'
  | 'eight-bit-register'
  | 'thirty-two-bit-register';
export type LabManualInputId =
  | 'transistorGate'
  | 'inverterInput'
  | 'nandInputA'
  | 'nandInputB'
  | 'srSBar'
  | 'srRBar'
  | 'dLatchD'
  | 'dLatchEnable'
  | 'dFlipFlopD'
  | 'dFlipFlopClock'
  | 'registerCellD'
  | 'registerCellWriteEnable'
  | 'registerCellClock'
  | 'fourBitD3'
  | 'fourBitD2'
  | 'fourBitD1'
  | 'fourBitD0'
  | 'fourBitWriteEnable'
  | 'fourBitClock'
  | 'eightBitD7'
  | 'eightBitD6'
  | 'eightBitD5'
  | 'eightBitD4'
  | 'eightBitD3'
  | 'eightBitD2'
  | 'eightBitD1'
  | 'eightBitD0'
  | 'eightBitWriteEnable'
  | 'eightBitClock'
  | ThirtyTwoBitManualInputId
  | 'thirtyTwoBitWriteEnable'
  | 'thirtyTwoBitClock';
export type LabSimulationMode = 'manual' | 'auto-stimulus';

export interface LabInputState extends Record<ThirtyTwoBitManualInputId, 0 | 1> {
  transistorGate: 0 | 1;
  inverterInput: 0 | 1;
  nandInputA: 0 | 1;
  nandInputB: 0 | 1;
  srSBar: 0 | 1;
  srRBar: 0 | 1;
  dLatchD: 0 | 1;
  dLatchEnable: 0 | 1;
  dFlipFlopD: 0 | 1;
  dFlipFlopClock: 0 | 1;
  registerCellD: 0 | 1;
  registerCellWriteEnable: 0 | 1;
  registerCellClock: 0 | 1;
  fourBitD3: 0 | 1;
  fourBitD2: 0 | 1;
  fourBitD1: 0 | 1;
  fourBitD0: 0 | 1;
  fourBitWriteEnable: 0 | 1;
  fourBitClock: 0 | 1;
  eightBitD7: 0 | 1;
  eightBitD6: 0 | 1;
  eightBitD5: 0 | 1;
  eightBitD4: 0 | 1;
  eightBitD3: 0 | 1;
  eightBitD2: 0 | 1;
  eightBitD1: 0 | 1;
  eightBitD0: 0 | 1;
  eightBitWriteEnable: 0 | 1;
  eightBitClock: 0 | 1;
  thirtyTwoBitWriteEnable: 0 | 1;
  thirtyTwoBitClock: 0 | 1;
}

export interface LabMemoryState {
  srQ: Signal;
  srQBar: Signal;
  dLatchQ: Signal;
  dFlipFlop: DFlipFlopState;
  registerCell: RegisterCellState;
  registerCellClock: Signal;
  fourBitRegister: FourBitRegisterState;
  fourBitClock: Signal;
  eightBitRegister: EightBitRegisterState;
  eightBitClock: Signal;
  thirtyTwoBitRegister: ThirtyTwoBitRegisterState;
  thirtyTwoBitClock: Signal;
}

export interface LabCircuitOption {
  id: LabCircuitId;
  title: string;
  summary: string;
}

export interface LabManualInputControl {
  id: LabManualInputId;
  label: string;
  nodeId: string;
  value: 0 | 1;
}

export interface InspectableNode {
  id: string;
  label: string;
  type: 'input' | 'output' | 'node' | 'wire' | 'transistor' | 'gate' | 'network';
  signal?: Signal;
  state?: string;
  explanation: string;
  upstream?: string[];
  downstream?: string[];
}

export interface CircuitSnapshot {
  circuitId: LabCircuitId;
  title: string;
  summary: string;
  status: string;
  inputs: Array<{ label: string; value: string }>;
  outputs: Array<{ label: string; value: string }>;
  nodes: InspectableNode[];
}

export interface SimulationEvent {
  tick: number;
  circuitId: LabCircuitId;
  message: string;
  nodeId?: string;
}

export interface LabStepResult {
  inputState: LabInputState;
  memoryState: LabMemoryState;
  snapshot: CircuitSnapshot;
  events: SimulationEvent[];
}

export interface Probe {
  id: string;
  nodeId: string;
  label: string;
  type: InspectableNode['type'];
}

export interface ProbeSample {
  tick: number;
  probeId: string;
  value: string;
}

export interface WaveformHistory {
  probeId: string;
  samples: ProbeSample[];
}
