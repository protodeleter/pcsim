import { useState } from 'react';
import {
  clockRegisterCellRisingEdge,
  getRegisterCellSignals,
  initialRegisterCellState,
  setRegisterCellData,
  setRegisterCellWriteEnable,
  type RegisterCellState,
} from '../sim/registerCell';
import { signalToBit, toggleBit, type Signal } from '../sim/signal';

interface WireProps {
  className: string;
  active?: boolean;
}

export function OneBitRegisterCell() {
  const [cellState, setCellState] = useState<RegisterCellState>(initialRegisterCellState);

  const { qBar, muxOutput, writeMode, edgeActive, clockPulse, changedOnLastTick } =
    getRegisterCellSignals(cellState);

  const setData = (nextD: Signal) => {
    setCellState((current) => setRegisterCellData(current, nextD));
  };

  const setWriteEnable = (nextWriteEnable: Signal) => {
    setCellState((current) => setRegisterCellWriteEnable(current, nextWriteEnable));
  };

  const tickRisingEdge = () => {
    setCellState((current) => clockRegisterCellRisingEdge(current));
  };

  const resetDemoState = () => {
    setCellState(initialRegisterCellState);
  };

  return (
    <section className="register-cell-workbench" aria-label="1-bit register cell demo">
      <div className="control-panel" aria-label="1-bit register cell controls">
        <button className={cellState.d === 0 ? 'selected' : ''} type="button" onClick={() => setData(0)}>
          Set D = 0
        </button>
        <button className={cellState.d === 1 ? 'selected' : ''} type="button" onClick={() => setData(1)}>
          Set D = 1
        </button>
        <button
          className="primary"
          type="button"
          onClick={() => setData(toggleBit(signalToBit(cellState.d)))}
        >
          Toggle D
        </button>
        <button
          className={cellState.writeEnable === 0 ? 'selected' : ''}
          type="button"
          onClick={() => setWriteEnable(0)}
        >
          Write Enable = 0
        </button>
        <button
          className={cellState.writeEnable === 1 ? 'selected' : ''}
          type="button"
          onClick={() => setWriteEnable(1)}
        >
          Write Enable = 1
        </button>
        <button
          className="primary"
          type="button"
          onClick={() => setWriteEnable(toggleBit(signalToBit(cellState.writeEnable)))}
        >
          Toggle Write Enable
        </button>
        <button className="primary" type="button" onClick={tickRisingEdge}>
          Clock Tick / Rising Edge
        </button>
        <button type="button" onClick={resetDemoState}>
          Reset demo state
        </button>
      </div>

      <div
        className={`register-cell-canvas mode-${writeMode ? 'write' : 'hold'} phase-${cellState.phase}`}
        aria-label={`1-bit register cell with D ${cellState.d}, Write Enable ${cellState.writeEnable}, mux output ${muxOutput}, Q ${cellState.q}, Q-bar ${qBar}`}
      >
        <div className="reg-build-note">
          The mux chooses external D when Write Enable is 1. Otherwise it feeds old Q back into the
          flip-flop so the stored bit is rewritten unchanged.
        </div>

        <SignalNode
          className="reg-d-input"
          label="External D input"
          value={cellState.d}
          active={writeMode}
        />
        <SignalNode
          className="reg-we-input"
          label="Write Enable"
          value={cellState.writeEnable}
          active={writeMode}
        />
        <SignalNode className="reg-clk-input" label="Clock edge" value={clockPulse} active={edgeActive} />
        <SignalNode className="reg-q-output" label="Q output" value={cellState.q} active={cellState.q === 1} />
        <SignalNode
          className="reg-qbar-output"
          label="Q&#772; / Q-bar output"
          value={qBar}
          active={qBar === 1}
        />

        <div className={`reg-mux-block ${writeMode ? 'write' : 'hold'}`}>
          <span>2-to-1 mux / input selector</span>
          <strong>MUX out = {muxOutput}</strong>
          <em>{writeMode ? 'selects external D' : 'selects feedback Q'}</em>
        </div>

        <div className={`reg-ff-core ${edgeActive ? 'edge' : ''}`}>
          <span>D flip-flop core</span>
          <strong>stored Q = {cellState.q}</strong>
          <em>updates only on clock edge</em>
        </div>

        <SignalBadge
          className="reg-selected-badge"
          label={writeMode ? 'selected: external D' : 'selected: feedback Q'}
          value={muxOutput}
          active
        />

        <Wire className="reg-d-to-mux-wire" active={writeMode} />
        <Wire className="reg-we-to-mux-wire" active={writeMode} />
        <Wire className="reg-mux-to-ff-wire" active={writeMode || edgeActive} />
        <Wire className="reg-clock-to-ff-wire" active={edgeActive} />
        <Wire className="reg-ff-to-q-wire" active={cellState.q === 1 || edgeActive} />
        <Wire className="reg-ff-to-qbar-wire" active={qBar === 1} />
        <Wire className="reg-feedback-drop-wire" active={!writeMode} />
        <Wire className="reg-feedback-return-wire" active={!writeMode} />
        <Wire className="reg-feedback-into-mux-wire" active={!writeMode} />

        {edgeActive && (
          <>
            <span
              key={`selected-${cellState.tickId}`}
              className={`reg-pulse ${writeMode ? 'reg-d-pulse' : 'reg-feedback-pulse'}`}
            />
            <span key={`clock-${cellState.tickId}`} className="reg-pulse reg-clock-pulse" />
            <span key={`core-${cellState.tickId}`} className="reg-core-flash" />
          </>
        )}

        <div className={`reg-mode-badge ${writeMode ? 'write' : 'hold'}`}>
          <span>Current cell mode</span>
          <strong>{writeMode ? 'WRITE MODE' : 'HOLD MODE'}</strong>
          <em>{cellState.message}</em>
        </div>

        <div className="reg-edge-result" aria-label="Last register-cell clock edge result">
          <span>Last edge result</span>
          {cellState.tickId === 0 ? (
            <strong>No clock edge yet</strong>
          ) : changedOnLastTick ? (
            <strong>
              {cellState.oldQ} -&gt; {cellState.newQ}
            </strong>
          ) : (
            <strong>held same value</strong>
          )}
        </div>
      </div>

      <aside className="lesson-panel">
        <p>
          A 1-bit register cell is a D flip-flop with a Write Enable control. When Write Enable is
          1, the cell stores the input D on the clock edge. When Write Enable is 0, the old Q value
          is fed back into the flip-flop, so the cell keeps its previous value.
        </p>

        <div className="not-equation" aria-label="1-bit register cell mux rule">
          <span>Mux rule</span>
          <strong>WE=1 selects external D</strong>
          <strong>WE=0 selects feedback Q</strong>
        </div>

        <div className="state-cards" aria-label="Current 1-bit register cell state">
          <StatusCard label="External D" value={String(cellState.d)} active={writeMode} />
          <StatusCard label="Write Enable" value={String(cellState.writeEnable)} active={writeMode} />
          <StatusCard label="Mux output" value={String(muxOutput)} active />
          <StatusCard label="Stored Q" value={String(cellState.q)} active />
          <StatusCard label="Q&#772;" value={String(qBar)} active />
        </div>

        <div className="reg-behavior-table" aria-label="1-bit register cell behavior table">
          <span>Write Enable behavior</span>
          <BehaviorRow
            condition="WE=1, tick"
            result="store external D"
            active={writeMode && edgeActive}
          />
          <BehaviorRow
            condition="WE=0, tick"
            result="store feedback Q again"
            active={!writeMode && edgeActive}
          />
          <BehaviorRow
            condition="Change D only"
            result="Q waits for clock edge"
            active={cellState.phase === 'write-selected' || cellState.phase === 'hold-selected'}
          />
        </div>
      </aside>
    </section>
  );
}

function Wire({ className, active = false }: WireProps) {
  return <div className={`reg-wire ${className} ${active ? 'active' : ''}`} aria-hidden="true" />;
}

interface SignalNodeProps {
  className: string;
  label: string;
  value: Signal;
  active: boolean;
}

function SignalNode({ className, label, value, active }: SignalNodeProps) {
  return (
    <div className={`reg-signal-node ${className} ${active ? 'active' : 'inactive'}`}>
      <span dangerouslySetInnerHTML={{ __html: label }} />
      <strong>{value}</strong>
    </div>
  );
}

interface SignalBadgeProps {
  className: string;
  label: string;
  value: Signal;
  active: boolean;
}

function SignalBadge({ className, label, value, active }: SignalBadgeProps) {
  return (
    <div className={`reg-signal-badge ${className} ${active ? 'active' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

interface StatusCardProps {
  label: string;
  value: string;
  active?: boolean;
}

function StatusCard({ label, value, active = false }: StatusCardProps) {
  return (
    <div className={active ? 'active' : ''}>
      <span dangerouslySetInnerHTML={{ __html: label }} />
      <strong>{value}</strong>
    </div>
  );
}

interface BehaviorRowProps {
  condition: string;
  result: string;
  active: boolean;
}

function BehaviorRow({ condition, result, active }: BehaviorRowProps) {
  return (
    <div className={`reg-behavior-row ${active ? 'active' : ''}`}>
      <span>{condition}</span>
      <strong>{result}</strong>
    </div>
  );
}
