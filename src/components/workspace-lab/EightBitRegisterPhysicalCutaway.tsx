import { getEightBitPhysicalCutawayModel } from './physicalCutawayUtils';
import type { CircuitSnapshot } from './workspaceTypes';

export function EightBitRegisterPhysicalCutaway({
  selectedNodeId,
  snapshot,
  onSelectNode,
}: {
  selectedNodeId: string | undefined;
  snapshot: CircuitSnapshot;
  onSelectNode: (nodeId: string) => void;
}) {
  const model = getEightBitPhysicalCutawayModel(snapshot, selectedNodeId);
  const selectedCell = model.selectedCell;

  return (
    <div className="lab-circuit-canvas physical-cutaway-view" aria-label="8-bit register physical cutaway">
      <section className="physical-package" aria-label="opened 8-bit register package">
        <div className="package-shadow" />
        <div className="package-rim">
          <span>opened package</span>
          <strong>8-bit register die</strong>
        </div>

        <div className="physical-die">
          <svg className="physical-trace-layer" viewBox="0 0 1000 430" aria-hidden="true">
            <path className={`trace trace-d-bus ${model.dBus.active ? 'active' : ''}`} d="M40 88 H960" />
            <path className={`trace trace-q-bus ${model.qBus.active ? 'active' : ''}`} d="M40 342 H960" />
            <path className={`trace trace-clock ${model.clock.active ? 'active' : ''}`} d="M110 146 H890" />
            <path className={`trace trace-enable ${model.writeEnable.active ? 'active' : ''}`} d="M110 284 H890" />
            {model.cells.map((cell, index) => {
              const x = 112 + index * 104;
              return (
                <g key={cell.bit}>
                  <path
                    className={`trace trace-cell-input ${cell.dActive ? 'active' : ''}`}
                    d={`M${x} 88 V168`}
                  />
                  <path
                    className={`trace trace-cell-output ${cell.qActive ? 'active' : ''}`}
                    d={`M${x + 46} 254 V342`}
                  />
                  <path
                    className={`trace trace-cell-write ${cell.writeTraceActive ? 'active capture' : model.writePath.armed ? 'armed' : ''}`}
                    d={`M${x + 15} 166 C${x + 25} 204 ${x + 25} 218 ${x + 46} 232`}
                  />
                  <path
                    className={`trace trace-cell-hold ${cell.holdTraceActive ? 'active hold' : ''}`}
                    d={`M${x + 70} 252 C${x + 90} 226 ${x + 88} 186 ${x + 54} 170`}
                  />
                </g>
              );
            })}
          </svg>

          <button
            className={`physical-die-probe ${selectedNodeId === model.dieNodeId ? 'selected' : ''}`}
            type="button"
            onClick={() => onSelectNode(model.dieNodeId)}
          >
            <span>silicon die</span>
          </button>

          <button
            className={`physical-bus-probe physical-d-bus ${model.dBus.active ? 'active' : ''} ${
              selectedNodeId === model.dBus.nodeId ? 'selected' : ''
            }`}
            type="button"
            onClick={() => onSelectNode(model.dBus.nodeId)}
          >
            <span>D bus</span>
            <strong>{model.dBus.state}</strong>
          </button>

          <button
            className={`physical-bus-probe physical-q-bus ${model.qBus.active ? 'active' : ''} ${
              selectedNodeId === model.qBus.nodeId ? 'selected' : ''
            }`}
            type="button"
            onClick={() => onSelectNode(model.qBus.nodeId)}
          >
            <span>Q bus</span>
            <strong>{model.qBus.state}</strong>
          </button>

          <button
            className={`physical-rail-probe physical-clock-rail ${model.clock.active ? 'active' : ''} ${
              selectedNodeId === model.clock.nodeId ? 'selected' : ''
            }`}
            type="button"
            onClick={() => onSelectNode(model.clock.nodeId)}
          >
            <span>CLK</span>
            <strong>{signalText(model.clock.signal)}</strong>
          </button>

          <button
            className={`physical-rail-probe physical-we-rail ${model.writeEnable.active ? 'active' : ''} ${
              selectedNodeId === model.writeEnable.nodeId ? 'selected' : ''
            }`}
            type="button"
            onClick={() => onSelectNode(model.writeEnable.nodeId)}
          >
            <span>WE</span>
            <strong>{signalText(model.writeEnable.signal)}</strong>
          </button>

          <div className="physical-cell-row" aria-label="etched 1-bit register cell regions">
            {model.cells.map((cell) => (
              <button
                key={cell.bit}
                className={`physical-bit-cell ${cell.selected ? 'selected' : ''} ${
                  cell.storageActive ? 'charged' : 'dimmed'
                } ${cell.changed ? 'changed' : ''}`}
                type="button"
                onClick={() => onSelectNode(cell.cellNodeId)}
              >
                <span className="physical-cell-index">{cell.bit}</span>
                <span className={`physical-contact physical-contact-d ${cell.dActive ? 'active' : ''}`} />
                <span className={`physical-storage-node ${cell.storageActive ? 'active' : ''}`} />
                <span className={`physical-contact physical-contact-q ${cell.qActive ? 'active' : ''}`} />
              </button>
            ))}
          </div>

          <div className="physical-path-status">
            <button
              className={`physical-path-chip ${model.writePath.active ? 'active' : model.writePath.armed ? 'armed' : 'blocked'} ${
                selectedNodeId === model.writePath.nodeId ? 'selected' : ''
              }`}
              type="button"
              onClick={() => onSelectNode(model.writePath.nodeId)}
            >
              <span>write trace</span>
              <strong>{model.writePath.active ? 'capture glow' : model.writePath.armed ? 'armed' : 'blocked'}</strong>
            </button>
            <button
              className={`physical-path-chip ${model.holdPath.active ? 'active' : 'blocked'} ${
                selectedNodeId === model.holdPath.nodeId ? 'selected' : ''
              }`}
              type="button"
              onClick={() => onSelectNode(model.holdPath.nodeId)}
            >
              <span>feedback trace</span>
              <strong>{model.holdPath.active ? 'holding' : 'idle'}</strong>
            </button>
          </div>
        </div>
      </section>

      <section className="physical-microscope-panel" aria-label="selected cell microscope panel">
        <div className="microscope-header">
          <span>microscope focus</span>
          <strong>Cell {model.selectedBit}</strong>
        </div>

        <div className="microscope-cell-cutaway">
          <button
            className={`micro-contact ${selectedCell.dActive ? 'active' : ''}`}
            type="button"
            onClick={() => onSelectNode(selectedCell.dContactNodeId)}
          >
            <span>D contact</span>
            <strong>D{selectedCell.bit} = {signalText(selectedCell.dSignal)}</strong>
          </button>
          <button
            className={`micro-gate ${model.writeEnable.active ? 'active' : ''}`}
            type="button"
            onClick={() => onSelectNode(model.writeEnable.nodeId)}
          >
            <span>WE contact</span>
            <strong>{model.writeEnable.active ? 'open' : 'closed'}</strong>
          </button>
          <button
            className={`micro-gate ${model.clock.active ? 'active' : ''}`}
            type="button"
            onClick={() => onSelectNode(model.clock.nodeId)}
          >
            <span>clock contact</span>
            <strong>{model.clock.active ? 'high' : 'low'}</strong>
          </button>
          <button
            className={`micro-storage ${selectedCell.storageActive ? 'active' : ''}`}
            type="button"
            onClick={() => onSelectNode(selectedCell.storageNodeId)}
          >
            <span>storage node</span>
            <strong>Q{selectedCell.bit} = {signalText(selectedCell.qSignal)}</strong>
          </button>
          <button
            className={`micro-loop ${selectedCell.holdTraceActive ? 'active' : ''}`}
            type="button"
            onClick={() => onSelectNode(model.holdPath.nodeId)}
          >
            <span>feedback loop</span>
            <strong>{selectedCell.holdTraceActive ? 'selected' : 'idle'}</strong>
          </button>
          <button
            className={`micro-contact ${selectedCell.qActive ? 'active' : ''}`}
            type="button"
            onClick={() => onSelectNode(selectedCell.qContactNodeId)}
          >
            <span>Q contact</span>
            <strong>Q{selectedCell.bit} = {signalText(selectedCell.qSignal)}</strong>
          </button>
        </div>

        <p>
          {model.writePath.active
            ? `The selected cell is seeing a rising-edge capture path. Its storage node is rendered from Q${selectedCell.bit}.`
            : model.writePath.armed
              ? 'Write Enable is armed, but no active capture edge is present.'
              : 'The feedback trace is selected, so the stored output is held.'}
        </p>
      </section>
    </div>
  );
}

function signalText(signal: unknown) {
  return signal === undefined ? 'X' : String(signal);
}
