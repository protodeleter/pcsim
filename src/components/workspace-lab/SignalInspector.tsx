import type { InspectableNode } from './workspaceTypes';

interface SignalInspectorProps {
  isProbeActive?: boolean;
  node: InspectableNode | undefined;
  onAddProbe?: (node: InspectableNode) => void;
}

export function SignalInspector({ isProbeActive = false, node, onAddProbe }: SignalInspectorProps) {
  if (!node) {
    return (
      <aside className="lab-panel signal-inspector" aria-label="Signal Inspector">
        <span className="lab-panel-kicker">Signal Inspector</span>
        <p>Select a node, wire, network, or component in the workspace.</p>
      </aside>
    );
  }

  return (
    <aside className="lab-panel signal-inspector" aria-label="Signal Inspector">
      <span className="lab-panel-kicker">Signal Inspector</span>
      <div className="lab-inspector-heading">
        <strong>{node.label}</strong>
        <code>{node.id}</code>
      </div>

      {onAddProbe && (
        <button
          className="lab-add-probe-button"
          type="button"
          disabled={isProbeActive}
          onClick={() => onAddProbe(node)}
        >
          {isProbeActive ? 'Probe Active' : 'Add Probe'}
        </button>
      )}

      <dl className="lab-inspector-grid">
        <div>
          <dt>Type</dt>
          <dd>{node.type}</dd>
        </div>
        <div>
          <dt>Signal</dt>
          <dd>{node.signal ?? 'X'}</dd>
        </div>
        <div>
          <dt>State</dt>
          <dd>{node.state ?? 'observed'}</dd>
        </div>
      </dl>

      <p>{node.explanation}</p>

      <DependencyList label="Upstream" values={node.upstream} />
      <DependencyList label="Downstream" values={node.downstream} />
    </aside>
  );
}

function DependencyList({ label, values }: { label: string; values: string[] | undefined }) {
  return (
    <div className="lab-dependency-list">
      <span>{label}</span>
      {values && values.length > 0 ? (
        <ul>
          {values.map((value) => (
            <li key={value}>{value}</li>
          ))}
        </ul>
      ) : (
        <p>none</p>
      )}
    </div>
  );
}
