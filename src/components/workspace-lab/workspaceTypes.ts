import type { Signal } from '../../sim/signal';

export type LabCircuitId = 'transistor' | 'inverter' | 'nand';
export type LabManualInputId = 'transistorGate' | 'inverterInput' | 'nandInputA' | 'nandInputB';
export type LabSimulationMode = 'manual' | 'auto-stimulus';

export interface LabInputState {
  transistorGate: 0 | 1;
  inverterInput: 0 | 1;
  nandInputA: 0 | 1;
  nandInputB: 0 | 1;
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
