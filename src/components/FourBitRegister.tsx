import { useState } from 'react';
import {
  clockFourBitRegisterRisingEdge,
  getFourBitRegisterSignals,
  initialFourBitRegisterState,
  setFourBitRegisterInput,
  setFourBitRegisterWriteEnable,
  type FourBitRegisterState,
} from '../sim/fourBitRegister';
import { signalToBit, toggleBit, type Signal } from '../sim/signal';

const bitLabels = [3, 2, 1, 0] as const;
const presetInputs = [0, 1, 5, 10, 15] as const;

export function FourBitRegister() {
  const [registerState, setRegisterState] =
    useState<FourBitRegisterState>(initialFourBitRegisterState);

  const signals = getFourBitRegisterSignals(registerState);
  const outputDecimal = String(signals.outputDecimal);
  const inputDecimal = String(signals.inputDecimal);

  const setInput = (nextValue: number) => {
    setRegisterState((current) => setFourBitRegisterInput(current, nextValue));
  };

  const setWriteEnable = (nextWriteEnable: Signal) => {
    setRegisterState((current) => setFourBitRegisterWriteEnable(current, nextWriteEnable));
  };

  const tickRisingEdge = () => {
    setRegisterState((current) => clockFourBitRegisterRisingEdge(current));
  };

  const resetDemoState = () => {
    setRegisterState(initialFourBitRegisterState);
  };

  return (
    <section className="four-bit-register-workbench" aria-label="4-bit register demo">
      <div className="control-panel" aria-label="4-bit register controls">
        {presetInputs.map((value) => (
          <button
            key={value}
            className={signals.inputDecimal === value ? 'selected' : ''}
            type="button"
            onClick={() => setInput(value)}
          >
            Set input = {value}
          </button>
        ))}
        <button
          className="primary"
          type="button"
          onClick={() => setWriteEnable(toggleBit(signalToBit(registerState.writeEnable)))}
        >
          Toggle Write Enable
        </button>
        <button
          className={registerState.writeEnable === 0 ? 'selected' : ''}
          type="button"
          onClick={() => setWriteEnable(0)}
        >
          Write Enable = 0
        </button>
        <button
          className={registerState.writeEnable === 1 ? 'selected' : ''}
          type="button"
          onClick={() => setWriteEnable(1)}
        >
          Write Enable = 1
        </button>
        <button className="primary" type="button" onClick={tickRisingEdge}>
          Clock Tick / Rising Edge
        </button>
        <button type="button" onClick={resetDemoState}>
          Reset demo state
        </button>
      </div>

      <div
        className={`four-bit-register-canvas mode-${signals.writeMode ? 'write' : 'hold'} phase-${registerState.phase}`}
        aria-label={`4-bit register with D ${signals.inputBinary}, Write Enable ${registerState.writeEnable}, Q ${signals.outputBinary}`}
      >
        <div className="four-reg-build-note">
          A 4-bit register is four 1-bit register cells side by side. All cells share the same
          Write Enable and Clock, so they update together on one clock edge.
        </div>

        <div className="four-reg-summary-row" aria-label="Input and output register values">
          <ValuePanel
            label="Input bus D[3:0]"
            binary={signals.inputBinary}
            decimal={inputDecimal}
            hex={signals.inputHex}
            active={signals.writeMode}
          />
          <ValuePanel
            label="Stored output Q[3:0]"
            binary={signals.outputBinary}
            decimal={outputDecimal}
            hex={signals.outputHex}
            active
          />
        </div>

        <div className="four-reg-bus-label four-reg-input-label">Input bus D[3:0]</div>
        <div className="four-reg-bits four-reg-input-bits" aria-label="Input bits D3 through D0">
          {registerState.d.map((bit, index) => (
            <BitBadge
              key={`d-${bitLabels[index]}`}
              label={`D${bitLabels[index]}`}
              value={bit}
              active={bit === 1}
            />
          ))}
        </div>

        <div className={`four-reg-shared-line four-reg-we-line ${signals.writeMode ? 'active' : ''}`}>
          <span>Shared Write Enable = {registerState.writeEnable}</span>
        </div>
        <div className={`four-reg-shared-line four-reg-clock-line ${signals.edgeActive ? 'active' : ''}`}>
          <span>Shared Clock edge</span>
        </div>

        <div className="four-reg-cell-grid" aria-label="Four 1-bit register cells">
          {registerState.q.map((q, index) => (
            <RegisterBitCell
              key={`cell-${bitLabels[index]}`}
              bitNumber={bitLabels[index]}
              d={registerState.d[index]}
              q={q}
              muxOutput={signals.muxOutputs[index]}
              changed={signals.changedBits[index]}
              edgeActive={signals.edgeActive}
              writeMode={signals.writeMode}
            />
          ))}
        </div>

        <div className="four-reg-bus-label four-reg-output-label">Output bus Q[3:0]</div>
        <div className="four-reg-bits four-reg-output-bits" aria-label="Output bits Q3 through Q0">
          {registerState.q.map((bit, index) => (
            <BitBadge
              key={`q-${bitLabels[index]}`}
              label={`Q${bitLabels[index]}`}
              value={bit}
              active={bit === 1}
              changed={signals.changedBits[index]}
            />
          ))}
        </div>

        <div className={`four-reg-mode-badge ${signals.writeMode ? 'write' : 'hold'}`}>
          <span>Current register mode</span>
          <strong>{signals.writeMode ? 'WRITE MODE' : 'HOLD MODE'}</strong>
          <em>{registerState.message}</em>
        </div>

        <div className="four-reg-edge-result" aria-label="Last 4-bit register clock edge result">
          <span>Last edge result</span>
          {registerState.tickId === 0 ? (
            <strong>No clock edge yet</strong>
          ) : signals.changedOnLastTick ? (
            <strong>
              {signals.oldBinary} -&gt; {signals.newBinary}
            </strong>
          ) : (
            <strong>held same value</strong>
          )}
        </div>

        {signals.edgeActive && (
          <>
            <span key={`clock-${registerState.tickId}`} className="four-reg-clock-pulse" />
            <span key={`bus-${registerState.tickId}`} className="four-reg-bus-pulse" />
          </>
        )}
      </div>

      <aside className="lesson-panel">
        <p>
          A 4-bit register is made from four 1-bit register cells. Each bit cell stores one bit.
          All cells share the same Clock and Write Enable. When Write Enable is 1, the next clock
          edge stores D[3:0]. When Write Enable is 0, every cell feeds back its old Q bit and the
          register keeps its previous value.
        </p>

        <div className="not-equation" aria-label="4-bit register values">
          <span>Stored Q[3:0]</span>
          <strong>binary {signals.outputBinary}</strong>
          <strong>decimal {outputDecimal}</strong>
          <strong>hex 0x{signals.outputHex}</strong>
        </div>

        <div className="state-cards" aria-label="Current 4-bit register state">
          <StatusCard label="Input D[3:0]" value={signals.inputBinary} active={signals.writeMode} />
          <StatusCard label="Input decimal" value={inputDecimal} active={signals.writeMode} />
          <StatusCard label="Write Enable" value={String(registerState.writeEnable)} active={signals.writeMode} />
          <StatusCard label="Output Q[3:0]" value={signals.outputBinary} active />
          <StatusCard label="Output decimal" value={outputDecimal} active />
          <StatusCard label="Output hex" value={`0x${signals.outputHex}`} active />
        </div>

        <div className="four-reg-example-table" aria-label="4-bit input examples">
          <span>Required examples</span>
          <ExampleRow value="5" binary="0101" active={signals.inputDecimal === 5} />
          <ExampleRow value="10" binary="1010" active={signals.inputDecimal === 10} />
          <ExampleRow value="15" binary="1111" active={signals.inputDecimal === 15} />
        </div>

        <div className="reg-behavior-table" aria-label="4-bit register behavior table">
          <span>Clock edge behavior</span>
          <BehaviorRow
            condition="WE=1, tick"
            result="all four cells store D[3:0]"
            active={signals.writeMode && signals.edgeActive}
          />
          <BehaviorRow
            condition="WE=0, tick"
            result="all four cells store feedback Q"
            active={!signals.writeMode && signals.edgeActive}
          />
          <BehaviorRow
            condition="Change input only"
            result="Q waits for clock edge"
            active={registerState.phase === 'write-selected' || registerState.phase === 'hold-selected'}
          />
        </div>
      </aside>
    </section>
  );
}

interface ValuePanelProps {
  label: string;
  binary: string;
  decimal: string;
  hex: string;
  active?: boolean;
}

function ValuePanel({ label, binary, decimal, hex, active = false }: ValuePanelProps) {
  return (
    <div className={`four-reg-value-panel ${active ? 'active' : ''}`}>
      <span>{label}</span>
      <strong>{binary}</strong>
      <em>
        dec {decimal} / hex 0x{hex}
      </em>
    </div>
  );
}

interface BitBadgeProps {
  label: string;
  value: Signal;
  active?: boolean;
  changed?: boolean;
}

function BitBadge({ label, value, active = false, changed = false }: BitBadgeProps) {
  return (
    <div className={`four-reg-bit ${active ? 'active' : ''} ${changed ? 'changed' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

interface RegisterBitCellProps {
  bitNumber: number;
  d: Signal;
  q: Signal;
  muxOutput: Signal;
  changed: boolean;
  edgeActive: boolean;
  writeMode: boolean;
}

function RegisterBitCell({
  bitNumber,
  d,
  q,
  muxOutput,
  changed,
  edgeActive,
  writeMode,
}: RegisterBitCellProps) {
  return (
    <div
      className={`four-reg-cell ${writeMode ? 'write' : 'hold'} ${edgeActive ? 'edge' : ''} ${
        changed ? 'changed' : ''
      }`}
    >
      <span>bit {bitNumber}</span>
      <strong>Q{bitNumber} = {q}</strong>
      <em>cell stores {writeMode ? `D${bitNumber}=${d}` : `feedback Q${bitNumber}=${q}`}</em>
      <small>mux out {muxOutput}</small>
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
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

interface ExampleRowProps {
  value: string;
  binary: string;
  active: boolean;
}

function ExampleRow({ value, binary, active }: ExampleRowProps) {
  return (
    <div className={`four-reg-example-row ${active ? 'active' : ''}`}>
      <span>input {value}</span>
      <strong>{binary}</strong>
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
