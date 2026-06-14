import {
  createProbeFromNode,
  getProbeValue,
  toWaveformHistory,
} from './probeUtils';
import type { CircuitSnapshot, Probe, ProbeSample } from './workspaceTypes';

interface WaveformMonitorProps {
  history: ProbeSample[];
  probes: Probe[];
  selectedNodeId: string | undefined;
  snapshot: CircuitSnapshot;
  onAddProbe: (probe: Probe) => void;
  onRemoveProbe: (probeId: string) => void;
  onSelectNode: (nodeId: string) => void;
}

export function WaveformMonitor({
  history,
  probes,
  selectedNodeId,
  snapshot,
  onAddProbe,
  onRemoveProbe,
  onSelectNode,
}: WaveformMonitorProps) {
  const probedNodeIds = new Set(probes.map((probe) => probe.nodeId));
  const waveformRows = toWaveformHistory(history, probes);

  return (
    <aside className="lab-panel waveform-monitor" aria-label="Waveform Monitor">
      <div className="waveform-header">
        <span className="lab-panel-kicker">Signal Probes / Waveform Monitor</span>
        <strong>{probes.length} active</strong>
      </div>

      <div className="probe-add-list" aria-label="Available probe nodes">
        {snapshot.nodes.map((node) => (
          <button
            key={node.id}
            className={`${selectedNodeId === node.id ? 'selected' : ''} ${
              probedNodeIds.has(node.id) ? 'active' : ''
            }`}
            type="button"
            onClick={() => {
              onSelectNode(node.id);
              if (!probedNodeIds.has(node.id)) {
                onAddProbe(createProbeFromNode(node));
              }
            }}
          >
            <span>{node.label}</span>
            <strong>{probedNodeIds.has(node.id) ? 'Probed' : 'Add Probe'}</strong>
          </button>
        ))}
      </div>

      {probes.length === 0 ? (
        <p className="waveform-empty">Add a node to start recording signal values over ticks.</p>
      ) : (
        <div className="waveform-rows" aria-label="Probe timeline">
          {probes.map((probe) => {
            const row = waveformRows.find((waveform) => waveform.probeId === probe.id);
            const samples = row?.samples ?? [];
            const currentValue = getProbeValue(snapshot, probe.nodeId);

            return (
              <div key={probe.id} className="waveform-row">
                <div className="waveform-probe-label">
                  <button type="button" onClick={() => onSelectNode(probe.nodeId)}>
                    <span>{probe.type}</span>
                    <strong>{probe.label}</strong>
                  </button>
                  <em>{currentValue}</em>
                  <button type="button" onClick={() => onRemoveProbe(probe.id)}>
                    Remove
                  </button>
                </div>

                <div className="waveform-samples">
                  {samples.map((sample, index) => (
                    <span
                      key={`${sample.probeId}-${sample.tick}-${index}`}
                      className={getSampleClassName(sample.value)}
                      title={`tick ${sample.tick}: ${sample.value}`}
                    >
                      <small>{sample.tick}</small>
                      <strong>{sample.value}</strong>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}

function getSampleClassName(value: string) {
  if (value === '1' || value === 'ON') return 'sample-high';
  if (value === '0' || value === 'OFF') return 'sample-low';
  return 'sample-x';
}
