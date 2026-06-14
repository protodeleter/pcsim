import { useState } from 'react';
import { simulateDLatch } from '../sim/latch';
import { signalToBit, toggleBit } from '../sim/signal';
import type { SignalBit } from '../types';

interface DLatchState {
  d: SignalBit;
  enable: SignalBit;
  q: SignalBit;
}

interface WireProps {
  className: string;
  active?: boolean;
}

const initialDLatchState: DLatchState = {
  d: 0,
  enable: 0,
  q: 0,
};

export function GatedDLatch() {
  const [latchState, setLatchState] = useState<DLatchState>(initialDLatchState);

  const latchSim = simulateDLatch({
    d: latchState.d,
    enable: latchState.enable,
    previousQ: latchState.q,
  });
  const notD = signalToBit(latchSim.notD);
  const sBar = signalToBit(latchSim.sBar, 1);
  const rBar = signalToBit(latchSim.rBar, 1);
  const qBar = signalToBit(latchSim.qBar, 1);
  const isTransparent = latchState.enable === 1;
  const setPathActive = isTransparent && latchState.d === 1;
  const resetPathActive = isTransparent && latchState.d === 0;
  const mode = isTransparent ? 'transparent' : 'hold';

  const setData = (nextD: SignalBit) => {
    setLatchState((current) => {
      const nextSim = simulateDLatch({ d: nextD, enable: current.enable, previousQ: current.q });

      return {
        ...current,
        d: nextD,
        q: signalToBit(nextSim.q),
      };
    });
  };

  const setEnable = (nextEnable: SignalBit) => {
    setLatchState((current) => {
      const nextSim = simulateDLatch({ d: current.d, enable: nextEnable, previousQ: current.q });

      return {
        ...current,
        enable: nextEnable,
        q: signalToBit(nextSim.q),
      };
    });
  };

  const resetDemoState = () => {
    setLatchState(initialDLatchState);
  };

  return (
    <section className="d-latch-workbench" aria-label="Gated D latch demo">
      <div className="control-panel" aria-label="Gated D latch controls">
        <button
          className={latchState.d === 0 ? 'selected' : ''}
          type="button"
          onClick={() => setData(0)}
        >
          Set D = 0
        </button>
        <button
          className={latchState.d === 1 ? 'selected' : ''}
          type="button"
          onClick={() => setData(1)}
        >
          Set D = 1
        </button>
        <button className="primary" type="button" onClick={() => setData(toggleBit(latchState.d))}>
          Toggle D
        </button>
        <button
          className={latchState.enable === 0 ? 'selected' : ''}
          type="button"
          onClick={() => setEnable(0)}
        >
          Enable = 0
        </button>
        <button
          className={latchState.enable === 1 ? 'selected' : ''}
          type="button"
          onClick={() => setEnable(1)}
        >
          Enable = 1
        </button>
        <button
          className="primary"
          type="button"
          onClick={() => setEnable(toggleBit(latchState.enable))}
        >
          Toggle Enable
        </button>
        <button type="button" onClick={resetDemoState}>
          Reset demo state
        </button>
      </div>

      <div
        className={`d-latch-canvas mode-${mode}`}
        aria-label={`D latch with D ${latchState.d}, Enable ${latchState.enable}, S\u0305 ${sBar}, R\u0305 ${rBar}, Q ${latchState.q}, Q\u0305 ${qBar}`}
      >
        <div className="d-latch-note">
          The D and Enable inputs generate safe active-low SR latch controls. No manual invalid SR
          command is exposed here.
        </div>

        <SignalNode
          className="d-input-node"
          label="D data input"
          value={latchState.d}
          active={isTransparent}
        />
        <SignalNode
          className="enable-input-node"
          label="Enable"
          value={latchState.enable}
          active={isTransparent}
        />
        <SignalNode
          className="d-q-output-node"
          label="Q output"
          value={latchState.q}
          active={latchState.q === 1}
        />
        <SignalNode
          className="d-qbar-output-node"
          label="Q&#772; output"
          value={qBar}
          active={qBar === 1}
        />

        <LogicBlock
          className="not-d-block"
          title="NOT"
          subtitle="produces NOT D"
          value={`NOT D = ${notD}`}
          active={isTransparent}
        />
        <LogicBlock
          className="set-nand-block"
          title="NAND"
          subtitle="SET-control NAND"
          value={`S\u0305 = ${sBar}`}
          active={setPathActive}
        />
        <LogicBlock
          className="reset-nand-block"
          title="NAND"
          subtitle="RESET-control NAND"
          value={`R\u0305 = ${rBar}`}
          active={resetPathActive}
        />
        <div className={`sr-latch-block ${isTransparent ? 'transparent' : 'hold'}`}>
          <span>SR latch block</span>
          <strong>Milestone 4 core</strong>
          <em>{isTransparent ? getUpdateMessage(latchState.d) : 'feedback holds previous Q'}</em>
        </div>

        <Wire className="d-to-not-wire" active={isTransparent} />
        <Wire className="d-branch-down-wire" active={setPathActive} />
        <Wire className="d-to-set-wire" active={setPathActive} />
        <Wire className="notd-down-wire" active={resetPathActive} />
        <Wire className="notd-to-reset-wire" active={resetPathActive} />
        <Wire className="enable-to-trunk-wire" active={isTransparent} />
        <Wire className="enable-trunk-wire" active={isTransparent} />
        <Wire className="enable-to-set-wire" active={setPathActive} />
        <Wire className="enable-to-reset-wire" active={resetPathActive} />
        <Wire className="sbar-to-latch-wire" active={setPathActive} />
        <Wire className="rbar-to-latch-wire" active={resetPathActive} />
        <Wire className="q-to-output-wire" active={latchState.q === 1} />
        <Wire className="qbar-to-output-wire" active={qBar === 1} />

        <SignalBadge
          className="notd-signal-badge"
          label="NOT D"
          value={notD}
          active={isTransparent && notD === 1}
        />
        <SignalBadge
          className="sbar-signal-badge"
          label="S&#772;"
          value={sBar}
          active={sBar === 0}
        />
        <SignalBadge
          className="rbar-signal-badge"
          label="R&#772;"
          value={rBar}
          active={rBar === 0}
        />

        <div className={`d-latch-mode-badge ${mode}`}>
          <span>Current mode</span>
          <strong>{isTransparent ? 'TRANSPARENT / UPDATE' : 'HOLD'}</strong>
          <em>
            {isTransparent
              ? `Enable=1, so Q follows D and becomes ${latchState.d}.`
              : 'Enable=0, so the SR latch feedback holds the previous Q.'}
          </em>
        </div>
      </div>

      <aside className="lesson-panel">
        <p>
          A D latch prevents the invalid SR latch input by generating S&#772; and R&#772;
          automatically from D and Enable. When Enable is 1, Q follows D. When Enable is 0,
          feedback in the SR latch holds the previous Q.
        </p>
        <p>
          This is a level-sensitive latch, not edge-triggered. While Enable stays 1, the latch is
          transparent. When Enable returns to 0, the current Q is held.
        </p>

        <div className="not-equation" aria-label="D latch equations">
          <span>Generated SR controls</span>
          <strong>S&#772; = NAND(D, Enable)</strong>
          <strong>R&#772; = NAND(NOT D, Enable)</strong>
        </div>

        <div className="state-cards" aria-label="Current D latch state">
          <StatusCard label="D" value={String(latchState.d)} active={isTransparent} />
          <StatusCard label="Enable" value={String(latchState.enable)} active={isTransparent} />
          <StatusCard label="NOT D" value={String(notD)} active={isTransparent && notD === 1} />
          <StatusCard label="S&#772;" value={String(sBar)} active={sBar === 0} />
          <StatusCard label="R&#772;" value={String(rBar)} active={rBar === 0} />
          <StatusCard label="Q" value={String(latchState.q)} active />
          <StatusCard label="Q&#772;" value={String(qBar)} active />
        </div>

        <div className="d-latch-truth-table" aria-label="Gated D latch truth table">
          <span>D Enable | S&#772; R&#772; | Mode</span>
          <DTruthRow
            d="0"
            enable="0"
            sBar="1"
            rBar="1"
            mode="Hold"
            active={latchState.d === 0 && latchState.enable === 0}
          />
          <DTruthRow
            d="1"
            enable="0"
            sBar="1"
            rBar="1"
            mode="Hold"
            active={latchState.d === 1 && latchState.enable === 0}
          />
          <DTruthRow
            d="0"
            enable="1"
            sBar="1"
            rBar="0"
            mode="Reset, Q=0"
            active={latchState.d === 0 && latchState.enable === 1}
          />
          <DTruthRow
            d="1"
            enable="1"
            sBar="0"
            rBar="1"
            mode="Set, Q=1"
            active={latchState.d === 1 && latchState.enable === 1}
          />
        </div>
      </aside>
    </section>
  );
}

function getUpdateMessage(d: SignalBit) {
  return d === 1 ? 'D=1 drives SET, so Q updates to 1' : 'D=0 drives RESET, so Q updates to 0';
}

function Wire({ className, active = false }: WireProps) {
  return <div className={`d-wire ${className} ${active ? 'active' : ''}`} aria-hidden="true" />;
}

interface SignalNodeProps {
  className: string;
  label: string;
  value: SignalBit;
  active: boolean;
}

function SignalNode({ className, label, value, active }: SignalNodeProps) {
  return (
    <div className={`d-signal-node ${className} ${active ? 'active' : 'inactive'}`}>
      <span dangerouslySetInnerHTML={{ __html: label }} />
      <strong>{value}</strong>
    </div>
  );
}

interface LogicBlockProps {
  className: string;
  title: string;
  subtitle: string;
  value: string;
  active: boolean;
}

function LogicBlock({ className, title, subtitle, value, active }: LogicBlockProps) {
  return (
    <div className={`d-logic-block ${className} ${active ? 'active' : ''}`}>
      <span>{subtitle}</span>
      <strong>{title}</strong>
      <em>{value}</em>
    </div>
  );
}

interface SignalBadgeProps {
  className: string;
  label: string;
  value: SignalBit;
  active: boolean;
}

function SignalBadge({ className, label, value, active }: SignalBadgeProps) {
  return (
    <div className={`d-signal-badge ${className} ${active ? 'active' : ''}`}>
      <span dangerouslySetInnerHTML={{ __html: label }} />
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

interface DTruthRowProps {
  d: string;
  enable: string;
  sBar: string;
  rBar: string;
  mode: string;
  active: boolean;
}

function DTruthRow({ d, enable, sBar, rBar, mode, active }: DTruthRowProps) {
  return (
    <div className={`d-truth-row ${active ? 'active' : ''}`}>
      <span>{d}</span>
      <span>{enable}</span>
      <span>{sBar}</span>
      <span>{rBar}</span>
      <strong>{mode}</strong>
    </div>
  );
}
