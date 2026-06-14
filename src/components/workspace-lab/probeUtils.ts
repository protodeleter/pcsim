import type {
  CircuitSnapshot,
  InspectableNode,
  Probe,
  ProbeSample,
  WaveformHistory,
} from './workspaceTypes';

export const maxWaveformSamples = 32;

export function createProbeFromNode(node: InspectableNode): Probe {
  return {
    id: node.id,
    nodeId: node.id,
    label: node.label,
    type: node.type,
  };
}

export function getProbeValue(snapshot: CircuitSnapshot, nodeId: string): string {
  const node = snapshot.nodes.find((candidate) => candidate.id === nodeId);

  if (!node) return 'X';
  if (node.signal !== undefined) return String(node.signal);
  if (node.state) return compactStateValue(node.state);

  return 'X';
}

export function initializeWaveformHistory(
  probes: Probe[],
  snapshot: CircuitSnapshot,
  tick = 0,
): ProbeSample[] {
  return probes.map((probe) => ({
    tick,
    probeId: probe.id,
    value: getProbeValue(snapshot, probe.nodeId),
  }));
}

export function appendProbeSamples(
  history: ProbeSample[],
  probes: Probe[],
  snapshot: CircuitSnapshot,
  tick: number,
  maxSamples = maxWaveformSamples,
): ProbeSample[] {
  const activeProbeIds = new Set(probes.map((probe) => probe.id));
  const nextSamples = [
    ...history.filter((sample) => activeProbeIds.has(sample.probeId)),
    ...probes.map((probe) => ({
      tick,
      probeId: probe.id,
      value: getProbeValue(snapshot, probe.nodeId),
    })),
  ];

  return probes.flatMap((probe) =>
    nextSamples.filter((sample) => sample.probeId === probe.id).slice(-maxSamples),
  );
}

export function removeProbeSamples(history: ProbeSample[], probeId: string): ProbeSample[] {
  return history.filter((sample) => sample.probeId !== probeId);
}

export function toWaveformHistory(samples: ProbeSample[], probes: Probe[]): WaveformHistory[] {
  return probes.map((probe) => ({
    probeId: probe.id,
    samples: samples.filter((sample) => sample.probeId === probe.id),
  }));
}

function compactStateValue(state: string) {
  const normalized = state.toLowerCase();

  if (normalized.includes('logic 1')) return '1';
  if (normalized.includes('logic 0')) return '0';
  if (normalized.includes('on')) return 'ON';
  if (normalized.includes('off')) return 'OFF';
  if (normalized.includes('pulled up')) return '1';
  if (normalized.includes('pulled down')) return '0';
  if (normalized.includes('active')) return 'ON';
  if (normalized.includes('blocked') || normalized.includes('isolated')) return 'OFF';

  return state;
}
