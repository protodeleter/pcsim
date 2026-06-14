import { useState } from 'react';
import {
  clockDFlipFlopRisingEdge,
  getDFlipFlopSignals,
  initialDFlipFlopState,
  setDFlipFlopClockHigh,
  setDFlipFlopClockLow,
  setDFlipFlopData,
  type DFlipFlopState,
} from '../sim/flipFlop';
import { signalToBit, toggleBit, type Signal } from '../sim/signal';

interface WireProps {
  className: string;
  active?: boolean;
}

export function DFlipFlop() {
  const [flipFlopState, setFlipFlopState] = useState<DFlipFlopState>(initialDFlipFlopState);

  const { clkBar, qBar, masterSampling, edgeActive, changedOnLastTick } =
    getDFlipFlopSignals(flipFlopState);

  const setData = (nextD: Signal) => {
    setFlipFlopState((current) => setDFlipFlopData(current, nextD));
  };

  const setClockLow = () => {
    setFlipFlopState((current) => setDFlipFlopClockLow(current));
  };

  const setClockHigh = () => {
    setFlipFlopState((current) => setDFlipFlopClockHigh(current));
  };

  const tickRisingEdge = () => {
    setFlipFlopState((current) => clockDFlipFlopRisingEdge(current));
  };

  const resetDemoState = () => {
    setFlipFlopState(initialDFlipFlopState);
  };

  return (
    <section className="flip-flop-workbench" aria-label="D flip-flop demo">
      <div className="control-panel" aria-label="D flip-flop controls">
        <button
          className={flipFlopState.d === 0 ? 'selected' : ''}
          type="button"
          onClick={() => setData(0)}
        >
          Set D = 0
        </button>
        <button
          className={flipFlopState.d === 1 ? 'selected' : ''}
          type="button"
          onClick={() => setData(1)}
        >
          Set D = 1
        </button>
        <button
          className="primary"
          type="button"
          onClick={() => setData(toggleBit(signalToBit(flipFlopState.d)))}
        >
          Toggle D
        </button>
        <button
          className={flipFlopState.clk === 0 ? 'selected' : ''}
          type="button"
          onClick={setClockLow}
        >
          Clock Low
        </button>
        <button
          className={flipFlopState.clk === 1 ? 'selected' : ''}
          type="button"
          onClick={setClockHigh}
        >
          Clock High
        </button>
        <button className="primary" type="button" onClick={tickRisingEdge}>
          Clock Tick / Rising Edge
        </button>
        <button type="button" onClick={resetDemoState}>
          Reset demo state
        </button>
      </div>

      <div
        className={`flip-flop-canvas clk-${flipFlopState.clk} phase-${flipFlopState.phase}`}
        aria-label={`D flip-flop with D ${flipFlopState.d}, clock ${flipFlopState.clk}, master ${flipFlopState.master}, Q ${flipFlopState.q}, Q-bar ${qBar}`}
      >
        <div className="ff-build-note">
          A master latch samples D on the low clock phase. A rising edge transfers that captured
          value into the slave latch output.
        </div>

        <SignalNode
          className="ff-d-input"
          label="D data input"
          value={flipFlopState.d}
          active={masterSampling || edgeActive}
        />
        <SignalNode
          className="ff-clk-input"
          label="CLK"
          value={flipFlopState.clk}
          active={flipFlopState.clk === 1 || edgeActive}
        />
        <SignalNode
          className="ff-q-output"
          label="Q output"
          value={flipFlopState.q}
          active={flipFlopState.q === 1}
        />
        <SignalNode className="ff-qbar-output" label="Q&#772; / Q-bar output" value={qBar} active={qBar === 1} />

        <div className={`ff-latch-block ff-master ${masterSampling || edgeActive ? 'active' : ''}`}>
          <span>Master D latch</span>
          <strong>Master = {flipFlopState.master}</strong>
          <em>{masterSampling ? 'CLK low: samples D' : 'holds captured value'}</em>
        </div>

        <div className="ff-clock-inverter">
          <span>Clock inverter</span>
          <strong>NOT</strong>
          <em>CLK&#772; = {clkBar}</em>
        </div>

        <div className={`ff-latch-block ff-slave ${edgeActive ? 'edge' : flipFlopState.clk === 1 ? 'active' : ''}`}>
          <span>Slave D latch</span>
          <strong>Q = {flipFlopState.q}</strong>
          <em>{edgeActive ? 'rising edge updates Q' : 'waits for edge pulse'}</em>
        </div>

        <SignalBadge
          className="ff-master-value"
          label="internal master value"
          value={flipFlopState.master}
          active={masterSampling || edgeActive}
        />
        <SignalBadge
          className="ff-clkbar-badge"
          label="CLK&#772;"
          value={clkBar}
          active={clkBar === 1}
        />

        <Wire className="ff-d-to-master-wire" active={masterSampling || edgeActive} />
        <Wire className="ff-master-to-slave-wire" active={edgeActive} />
        <Wire className="ff-slave-to-q-wire" active={flipFlopState.q === 1 || edgeActive} />
        <Wire className="ff-slave-to-qbar-wire" active={qBar === 1} />
        <Wire className="ff-clk-to-inverter-wire" active={flipFlopState.clk === 1 || edgeActive} />
        <Wire className="ff-clk-line-wire" active={flipFlopState.clk === 1 || edgeActive} />
        <Wire className="ff-clk-to-slave-wire" active={flipFlopState.clk === 1 || edgeActive} />
        <Wire className="ff-clkbar-line-wire" active={clkBar === 1} />
        <Wire className="ff-clkbar-to-master-wire" active={clkBar === 1} />

        {edgeActive && (
          <>
            <span key={`data-${flipFlopState.tickId}`} className="ff-pulse ff-data-pulse" />
            <span key={`clock-${flipFlopState.tickId}`} className="ff-pulse ff-clock-pulse" />
            <span key={`edge-${flipFlopState.tickId}`} className="ff-edge-flash" />
          </>
        )}

        <div className={`ff-mode-badge ${edgeActive ? 'edge' : masterSampling ? 'master' : 'hold'}`}>
          <span>Current flip-flop state</span>
          <strong>{getModeTitle(flipFlopState)}</strong>
          <em>{flipFlopState.message}</em>
        </div>

        <div className="ff-edge-result" aria-label="Last clock edge result">
          <span>Last edge result</span>
          {flipFlopState.tickId === 0 ? (
            <strong>No clock edge yet</strong>
          ) : changedOnLastTick ? (
            <strong>
              {flipFlopState.oldQ} -&gt; {flipFlopState.newQ}
            </strong>
          ) : (
            <strong>captured same value</strong>
          )}
        </div>

        <div className="ff-sequence-panel" aria-label="D flip-flop visual states">
          <span>Visual states</span>
          <SequenceStep active={flipFlopState.phase === 'prepared' || flipFlopState.phase === 'hold'}>
            D prepared
          </SequenceStep>
          <SequenceStep active={flipFlopState.phase === 'master'}>master captures D</SequenceStep>
          <SequenceStep active={edgeActive}>rising clock edge arrives</SequenceStep>
          <SequenceStep active={edgeActive}>slave updates Q</SequenceStep>
          <SequenceStep active={flipFlopState.phase === 'hold' || flipFlopState.tickId > 0}>
            Q holds value after edge
          </SequenceStep>
        </div>
      </div>

      <aside className="lesson-panel">
        <p>
          The D flip-flop is built from two latches. The master latch samples D during one clock
          phase. The slave latch updates Q on the clock edge. This makes Q change only on the clock
          edge, not continuously.
        </p>
        <p>
          A latch is level-sensitive: while enabled, its output can follow its input. A flip-flop is
          edge-triggered: Q changes only when the active clock edge arrives.
        </p>

        <div className="not-equation" aria-label="D flip-flop model">
          <span>Educational model</span>
          <strong>Master samples D when CLK=0</strong>
          <strong>Slave updates Q on rising edge</strong>
        </div>

        <div className="state-cards" aria-label="Current D flip-flop state">
          <StatusCard label="D" value={String(flipFlopState.d)} active={masterSampling || edgeActive} />
          <StatusCard label="CLK" value={String(flipFlopState.clk)} active={flipFlopState.clk === 1} />
          <StatusCard label="CLK&#772;" value={String(clkBar)} active={clkBar === 1} />
          <StatusCard label="Master value" value={String(flipFlopState.master)} active={masterSampling || edgeActive} />
          <StatusCard label="Stored Q" value={String(flipFlopState.q)} active />
          <StatusCard label="Q&#772;" value={String(qBar)} active />
        </div>

        <div className="ff-behavior-table" aria-label="D flip-flop behavior table">
          <span>Edge behavior</span>
          <BehaviorRow
            condition="Change D only"
            result="Q holds until Clock Tick"
            active={flipFlopState.phase === 'hold' || flipFlopState.phase === 'master'}
          />
          <BehaviorRow
            condition="Clock Tick, D=0"
            result="Q becomes 0"
            active={edgeActive && flipFlopState.d === 0}
          />
          <BehaviorRow
            condition="Clock Tick, D=1"
            result="Q becomes 1"
            active={edgeActive && flipFlopState.d === 1}
          />
        </div>
      </aside>
    </section>
  );
}

function getModeTitle(state: DFlipFlopState) {
  if (state.phase === 'edge') return 'RISING EDGE';
  if (state.clk === 0) return 'MASTER SAMPLING';
  return 'Q HOLDING';
}

function Wire({ className, active = false }: WireProps) {
  return <div className={`ff-wire ${className} ${active ? 'active' : ''}`} aria-hidden="true" />;
}

interface SignalNodeProps {
  className: string;
  label: string;
  value: Signal;
  active: boolean;
}

function SignalNode({ className, label, value, active }: SignalNodeProps) {
  return (
    <div className={`ff-signal-node ${className} ${active ? 'active' : 'inactive'}`}>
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
    <div className={`ff-signal-badge ${className} ${active ? 'active' : ''}`}>
      <span dangerouslySetInnerHTML={{ __html: label }} />
      <strong>{value}</strong>
    </div>
  );
}

function SequenceStep({ active, children }: { active: boolean; children: string }) {
  return <strong className={active ? 'active' : ''}>{children}</strong>;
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
    <div className={`ff-behavior-row ${active ? 'active' : ''}`}>
      <span>{condition}</span>
      <strong>{result}</strong>
    </div>
  );
}
