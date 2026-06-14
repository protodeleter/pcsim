import { type FormEvent, useState } from 'react';
import {
  clampRegisterFileWriteValue,
  clockRegisterFileRisingEdge,
  getRegisterFileSignals,
  initialRegisterFileState,
  setRegisterFileReadIndexA,
  setRegisterFileReadIndexB,
  setRegisterFileWriteData,
  setRegisterFileWriteEnable,
  setRegisterFileWriteIndex,
  type RegisterFileIndex,
  type RegisterFileSlotView,
  type RegisterFileState,
  type RegisterFileValueView,
} from '../sim/registerFile';
import { signalToBit, toggleBit, type Signal } from '../sim/signal';
import { MAX_UINT32 } from '../sim/thirtyTwoBitRegister';

const registerOptions = [0, 1, 2, 3] as const;
const quickWriteValues = [0, 1, 15, 255, 65535, MAX_UINT32] as const;

export function SmallRegisterFile() {
  const [registerFileState, setRegisterFileState] =
    useState<RegisterFileState>(initialRegisterFileState);
  const [numericDraft, setNumericDraft] = useState('0');
  const [inputMessage, setInputMessage] = useState('');

  const signals = getRegisterFileSignals(registerFileState);

  const setWriteData = (nextValue: number | string, message = '') => {
    const clampedValue = clampRegisterFileWriteValue(nextValue);
    setRegisterFileState((current) => setRegisterFileWriteData(current, clampedValue));
    setNumericDraft(clampedValue);
    setInputMessage(message);
  };

  const setWriteEnable = (nextWriteEnable: Signal) => {
    setRegisterFileState((current) =>
      setRegisterFileWriteEnable(current, nextWriteEnable),
    );
  };

  const tickRisingEdge = () => {
    setRegisterFileState((current) => clockRegisterFileRisingEdge(current));
  };

  const resetDemoState = () => {
    setRegisterFileState(initialRegisterFileState);
    setNumericDraft('0');
    setInputMessage('');
  };

  const applyNumericInput = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = numericDraft.trim();

    if (!/^\d+$/.test(trimmed)) {
      setInputMessage('Enter a whole number from 0 to 4294967295.');
      return;
    }

    const clampedValue = clampRegisterFileWriteValue(trimmed);
    const message =
      clampedValue !== trimmed
        ? 'Value was above the 32-bit unsigned max, so it was clamped.'
        : '';
    setWriteData(clampedValue, message);
  };

  return (
    <section className="register-file-workbench" aria-label="Small register file demo">
      <div className="control-panel register-file-controls" aria-label="Small register file controls">
        <SelectorControl
          id="read-a-select"
          label="Select Read A"
          value={registerFileState.readIndexA}
          onChange={(nextIndex) =>
            setRegisterFileState((current) => setRegisterFileReadIndexA(current, nextIndex))
          }
        />
        <SelectorControl
          id="read-b-select"
          label="Select Read B"
          value={registerFileState.readIndexB}
          onChange={(nextIndex) =>
            setRegisterFileState((current) => setRegisterFileReadIndexB(current, nextIndex))
          }
        />
        <SelectorControl
          id="write-select"
          label="Select Write Register"
          value={registerFileState.writeIndex}
          onChange={(nextIndex) =>
            setRegisterFileState((current) => setRegisterFileWriteIndex(current, nextIndex))
          }
        />
        <form className="register-file-input-form" onSubmit={applyNumericInput}>
          <label htmlFor="register-file-write-data">Write Data</label>
          <input
            id="register-file-write-data"
            inputMode="numeric"
            max={MAX_UINT32}
            min={0}
            pattern="[0-9]*"
            type="number"
            value={numericDraft}
            onChange={(event) => {
              setNumericDraft(event.target.value);
              setInputMessage('');
            }}
          />
          <button type="submit">Apply</button>
        </form>
        {quickWriteValues.map((value) => (
          <button
            key={value}
            className={signals.writeData.decimal === String(value) ? 'selected' : ''}
            type="button"
            onClick={() => setWriteData(value)}
          >
            Write data = {value}
          </button>
        ))}
        <button
          className="primary"
          type="button"
          onClick={() =>
            setWriteEnable(toggleBit(signalToBit(registerFileState.writeEnable)))
          }
        >
          Toggle Write Enable
        </button>
        <button
          className={registerFileState.writeEnable === 0 ? 'selected' : ''}
          type="button"
          onClick={() => setWriteEnable(0)}
        >
          Write Enable = 0
        </button>
        <button
          className={registerFileState.writeEnable === 1 ? 'selected' : ''}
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
        className={`register-file-canvas mode-${signals.writeMode ? 'write' : 'hold'} phase-${registerFileState.phase}`}
        aria-label={`Register file with Read A ${signals.readRegisterA}, Read B ${signals.readRegisterB}, Write ${signals.writeRegister}`}
      >
        <div className="reg-file-build-note">
          A small register file is multiple 32-bit registers with shared write control and
          separate read selectors. This demo has four 32-bit registers: R0, R1, R2, and R3.
        </div>

        <div className="reg-file-registers" aria-label="Four 32-bit registers">
          {signals.slots.map((slot) => (
            <RegisterSlot
              key={slot.name}
              slot={slot}
              edgeActive={signals.edgeActive}
              writeMode={signals.writeMode}
            />
          ))}
        </div>

        <div className="reg-file-port-column" aria-label="Register file read and write ports">
          <PortPanel
            className="read-a"
            label="Read Port A"
            path={`${signals.readRegisterA} -> Read Data A`}
            value={signals.readDataA}
            active
          />
          <PortPanel
            className="read-b"
            label="Read Port B"
            path={`${signals.readRegisterB} -> Read Data B`}
            value={signals.readDataB}
            active
          />
          <PortPanel
            className="write"
            label="Write Port"
            path={`Write Data -> ${signals.writeRegister}`}
            value={signals.writeData}
            active={signals.writeMode}
          />
        </div>

        <div className="reg-file-shared-controls" aria-label="Shared register file controls">
          <div className={`reg-file-control-line ${signals.writeMode ? 'active' : ''}`}>
            <span>Write Enable = {registerFileState.writeEnable}</span>
          </div>
          <div className={`reg-file-control-line clock ${signals.edgeActive ? 'active' : ''}`}>
            <span>Clock edge to selected write register</span>
          </div>
        </div>

        <div className={`reg-file-mode-badge ${signals.writeMode ? 'write' : 'hold'}`}>
          <span>Current register-file mode</span>
          <strong>{signals.writeMode ? 'WRITE ARMED' : 'WRITE BLOCKED'}</strong>
          <em>{registerFileState.message}</em>
          {inputMessage && <small>{inputMessage}</small>}
        </div>

        <div className="reg-file-edge-result" aria-label="Last register file clock edge result">
          <span>Last edge result</span>
          {registerFileState.tickId === 0 ? (
            <strong>No clock edge yet</strong>
          ) : signals.writeBlocked ? (
            <strong>Write blocked: Write Enable is 0</strong>
          ) : signals.changedOnLastTick ? (
            <strong>
              {signals.writeRegister}: 0x{signals.oldValue.hex} -&gt; 0x{signals.newValue.hex}
            </strong>
          ) : (
            <strong>{signals.writeRegister}: held same value</strong>
          )}
        </div>

        {signals.writePulsed && (
          <span key={`write-${registerFileState.tickId}`} className="reg-file-write-pulse" />
        )}
      </div>

      <aside className="lesson-panel">
        <p>
          A register file is a collection of registers. The CPU can read values from selected
          registers and write a new value into one selected register on a clock edge.
        </p>
        <p>
          Read ports are combinational in this simplified model: changing the read index updates
          the read output immediately. Writes happen only on the clock edge when Write Enable is 1.
        </p>

        <div className="not-equation" aria-label="Selected register file values">
          <span>Read outputs</span>
          <strong>
            A {signals.readRegisterA}: 0x{signals.readDataA.hex}
          </strong>
          <strong>
            B {signals.readRegisterB}: 0x{signals.readDataB.hex}
          </strong>
        </div>

        <div className="state-cards" aria-label="Current register file state">
          <StatusCard label="Read A" value={`${signals.readRegisterA} = ${signals.readDataA.decimal}`} active />
          <StatusCard label="Read B" value={`${signals.readRegisterB} = ${signals.readDataB.decimal}`} active />
          <StatusCard label="Write Register" value={signals.writeRegister} active={signals.writeMode} />
          <StatusCard label="Write Data" value={`0x${signals.writeData.hex}`} active={signals.writeMode} />
          <StatusCard label="Write Enable" value={String(registerFileState.writeEnable)} active={signals.writeMode} />
          <StatusCard label="Clocked write" value={signals.writeMode ? 'enabled on tick' : 'blocked on tick'} active={signals.edgeActive} />
        </div>

        <div className="reg-file-behavior-table" aria-label="Register file behavior table">
          <span>Behavior checks</span>
          <BehaviorRow
            condition="Select Read A/B"
            result="read data updates immediately"
            active={registerFileState.phase === 'read-selected'}
          />
          <BehaviorRow
            condition="WE=1, tick"
            result="selected register stores Write Data"
            active={signals.writeMode && signals.edgeActive}
          />
          <BehaviorRow
            condition="WE=0, tick"
            result="all registers keep old values"
            active={signals.writeBlocked}
          />
        </div>
      </aside>
    </section>
  );
}

interface SelectorControlProps {
  id: string;
  label: string;
  value: RegisterFileIndex;
  onChange: (nextIndex: number) => void;
}

function SelectorControl({ id, label, value, onChange }: SelectorControlProps) {
  return (
    <label className="register-file-select" htmlFor={id}>
      <span>{label}</span>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {registerOptions.map((registerIndex) => (
          <option key={registerIndex} value={registerIndex}>
            R{registerIndex}
          </option>
        ))}
      </select>
    </label>
  );
}

interface RegisterSlotProps {
  slot: RegisterFileSlotView;
  edgeActive: boolean;
  writeMode: boolean;
}

function RegisterSlot({ slot, edgeActive, writeMode }: RegisterSlotProps) {
  const className = [
    'reg-file-register',
    slot.selectedReadA ? 'read-a' : '',
    slot.selectedReadB ? 'read-b' : '',
    slot.selectedWrite ? 'write-target' : '',
    slot.changed ? 'changed' : '',
    slot.written && edgeActive ? 'written' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className={className} aria-label={`${slot.name} 32-bit register`}>
      <div className="reg-file-register-header">
        <strong>{slot.name}</strong>
        <span>32-bit register</span>
      </div>
      <div className="reg-file-register-value">
        <span>decimal</span>
        <strong>{slot.decimal}</strong>
      </div>
      <div className="reg-file-register-meta">
        <span>hex 0x{slot.hex}</span>
        <em>{slot.binary}</em>
      </div>
      <div className="reg-file-register-tags">
        {slot.selectedReadA && <span>Read A</span>}
        {slot.selectedReadB && <span>Read B</span>}
        {slot.selectedWrite && <span>{writeMode ? 'Write target' : 'Write target blocked'}</span>}
      </div>
    </section>
  );
}

interface PortPanelProps {
  className: string;
  label: string;
  path: string;
  value: RegisterFileValueView;
  active: boolean;
}

function PortPanel({ className, label, path, value, active }: PortPanelProps) {
  return (
    <section className={`reg-file-port ${className} ${active ? 'active' : ''}`}>
      <span>{label}</span>
      <strong>{path}</strong>
      <em>decimal {value.decimal}</em>
      <small>
        0x{value.hex} / {value.binary}
      </small>
    </section>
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
