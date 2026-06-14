import type { SimulationEvent } from './workspaceTypes';

interface SimulationTraceProps {
  events: SimulationEvent[];
  onSelectNode: (nodeId: string) => void;
}

export function SimulationTrace({ events, onSelectNode }: SimulationTraceProps) {
  return (
    <aside className="lab-panel simulation-trace" aria-label="Simulation Trace Event Log">
      <span className="lab-panel-kicker">Simulation Trace / Event Log</span>
      <div className="lab-trace-list">
        {events.map((event, index) => (
          <button
            key={`${event.tick}-${event.nodeId ?? 'event'}-${index}`}
            className={event.nodeId ? 'has-node' : ''}
            type="button"
            disabled={!event.nodeId}
            onClick={() => event.nodeId && onSelectNode(event.nodeId)}
          >
            <span>{event.message}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}
