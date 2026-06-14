import { type FormEvent, useState } from 'react';
import {
  clockThirtyTwoBitRegisterRisingEdge,
  getThirtyTwoBitRegisterSignals,
  initialThirtyTwoBitRegisterState,
  MAX_UINT32,
  setThirtyTwoBitRegisterInput,
  setThirtyTwoBitRegisterWriteEnable,
  type ThirtyTwoBitRegisterState,
} from '../sim/thirtyTwoBitRegister';
import { signalToBit, toggleBit, type Signal } from '../sim/signal';

const presetInputs = [0, 1, 15, 255, 65535, MAX_UINT32] as const;
const byteRanges = ['bits 31-24', 'bits 23-16', 'bits 15-8', 'bits 7-0'] as const;

export function ThirtyTwoBitRegister() {
  const [registerState, setRegisterState] = useState<ThirtyTwoBitRegisterState>(
    initialThirtyTwoBitRegisterState,
  );
  const [numericDraft, setNumericDraft] = useState('0');
  const [inputMessage, setInputMessage] = useState('');

  const signals = getThirtyTwoBitRegisterSignals(registerState);
  const inputDecimal = signals.inputDecimalString;
  const outputDecimal = signals.outputDecimalString;

  const setInput = (nextValue: number | string, message = '') => {
    setRegisterState((current) => setThirtyTwoBitRegisterInput(current, nextValue));
    setNumericDraft(String(nextValue));
    setInputMessage(message);
  };

  const setWriteEnable = (nextWriteEnable: Signal) => {
    setRegisterState((current) =>
      setThirtyTwoBitRegisterWriteEnable(current, nextWriteEnable),
    );
  };

  const tickRisingEdge = () => {
    setRegisterState((current) => clockThirtyTwoBitRegisterRisingEdge(current));
  };

  const resetDemoState = () => {
    setRegisterState(initialThirtyTwoBitRegisterState);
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

    const parsed = BigInt(trimmed);
    if (parsed > BigInt(MAX_UINT32)) {
      setInput(String(MAX_UINT32), 'Value was above the 32-bit unsigned max, so it was clamped.');
      return;
    }

    setInput(trimmed);
  };

  return (
    <section className="word-register-workbench" aria-label="32-bit register demo">
      <div className="control-panel word-register-controls" aria-label="32-bit register controls">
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
        <form className="word-register-input-form" onSubmit={applyNumericInput}>
          <label htmlFor="word-register-input">Numeric input</label>
          <input
            id="word-register-input"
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
      </div>

      <div
        className={`word-register-canvas mode-${signals.writeMode ? 'write' : 'hold'} phase-${registerState.phase}`}
        aria-label={`32-bit register with D ${signals.inputBinaryGrouped}, Write Enable ${registerState.writeEnable}, Q ${signals.outputBinaryGrouped}`}
      >
        <div className="word-reg-build-note">
          A 32-bit CPU register is 32 one-bit register cells. The cells are grouped here as four
          bytes, and every cell shares the same Write Enable and Clock.
        </div>

        <div className="word-reg-summary-row" aria-label="Input and output 32-bit values">
          <ValuePanel
            label="Input bus D[31:0]"
            binary={signals.inputBinaryGrouped}
            decimal={inputDecimal}
            hex={signals.inputHex}
            active={signals.writeMode}
          />
          <ValuePanel
            label="Stored output Q[31:0]"
            binary={signals.outputBinaryGrouped}
            decimal={outputDecimal}
            hex={signals.outputHex}
            active
          />
        </div>

        <div className="word-reg-shared-lines" aria-label="Shared control lines">
          <div className={`word-reg-line ${signals.writeMode ? 'active' : ''}`}>
            <span>Shared Write Enable = {registerState.writeEnable}</span>
          </div>
          <div className={`word-reg-line clock ${signals.edgeActive ? 'active' : ''}`}>
            <span>Shared Clock edge</span>
          </div>
        </div>

        <div className="word-reg-bus-section input" aria-label="Input bus D31 through D0">
          <span>Input bus D[31:0]</span>
          <ByteGrid bits={registerState.d} changedBits={[]} prefix="D" />
        </div>

        <div className="word-reg-cell-section" aria-label="Thirty-two 1-bit register cells">
          <span>32 one-bit register cells grouped as 4 bytes</span>
          <div className="word-reg-byte-row">
            {byteRanges.map((range, byteIndex) => (
              <div key={range} className="word-reg-byte-group">
                <strong>{range}</strong>
                <div className="word-reg-cell-grid">
                  {registerState.q
                    .slice(byteIndex * 8, byteIndex * 8 + 8)
                    .map((q, bitIndex) => {
                      const globalIndex = byteIndex * 8 + bitIndex;
                      const bitNumber = 31 - globalIndex;

                      return (
                        <RegisterBitCell
                          key={`cell-${bitNumber}`}
                          bitNumber={bitNumber}
                          d={registerState.d[globalIndex]}
                          q={q}
                          muxOutput={signals.muxOutputs[globalIndex]}
                          changed={signals.changedBits[globalIndex]}
                          edgeActive={signals.edgeActive}
                          writeMode={signals.writeMode}
                        />
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="word-reg-bus-section output" aria-label="Output bus Q31 through Q0">
          <span>Output bus Q[31:0]</span>
          <ByteGrid bits={registerState.q} changedBits={signals.changedBits} prefix="Q" />
        </div>

        <div className={`word-reg-mode-badge ${signals.writeMode ? 'write' : 'hold'}`}>
          <span>Current register mode</span>
          <strong>{signals.writeMode ? 'WRITE MODE' : 'HOLD MODE'}</strong>
          <em>{registerState.message}</em>
          {inputMessage && <small>{inputMessage}</small>}
        </div>

        <div className="word-reg-edge-result" aria-label="Last 32-bit register clock edge result">
          <span>Last edge result</span>
          {registerState.tickId === 0 ? (
            <strong>No clock edge yet</strong>
          ) : signals.changedOnLastTick ? (
            <strong>
              0x{signals.oldHex} -&gt; 0x{signals.newHex}
            </strong>
          ) : (
            <strong>held same value</strong>
          )}
        </div>

        {signals.edgeActive && (
          <>
            <span key={`clock-${registerState.tickId}`} className="word-reg-clock-pulse" />
            <span key={`bus-${registerState.tickId}`} className="word-reg-bus-pulse" />
          </>
        )}
      </div>

      <aside className="lesson-panel">
        <p>
          A 32-bit register is made from 32 one-bit register cells. Each bit cell stores one bit.
          All cells share the same Clock and Write Enable. When Write Enable is 1, the next clock
          edge stores D[31:0]. When Write Enable is 0, every cell feeds back its old Q bit and the
          register keeps its previous 32-bit value.
        </p>

        <div className="not-equation" aria-label="32-bit register values">
          <span>Stored Q[31:0]</span>
          <strong>binary {signals.outputBinaryGrouped}</strong>
          <strong>decimal {outputDecimal}</strong>
          <strong>hex 0x{signals.outputHex}</strong>
        </div>

        <div className="state-cards" aria-label="Current 32-bit register state">
          <StatusCard label="Input D[31:0]" value={signals.inputBinaryGrouped} active={signals.writeMode} />
          <StatusCard label="Input decimal" value={inputDecimal} active={signals.writeMode} />
          <StatusCard label="Write Enable" value={String(registerState.writeEnable)} active={signals.writeMode} />
          <StatusCard label="Output Q[31:0]" value={signals.outputBinaryGrouped} active />
          <StatusCard label="Output decimal" value={outputDecimal} active />
          <StatusCard label="Output hex" value={`0x${signals.outputHex}`} active />
        </div>

        <div className="word-reg-example-table" aria-label="32-bit input examples">
          <span>Required examples</span>
          <ExampleRow value="15" binary="00000000 00000000 00000000 00001111" active={signals.inputDecimal === 15} />
          <ExampleRow value="255" binary="00000000 00000000 00000000 11111111" active={signals.inputDecimal === 255} />
          <ExampleRow value="65535" binary="00000000 00000000 11111111 11111111" active={signals.inputDecimal === 65535} />
          <ExampleRow value="4294967295" binary="11111111 11111111 11111111 11111111" active={signals.inputDecimal === MAX_UINT32} />
        </div>

        <div className="reg-behavior-table" aria-label="32-bit register behavior table">
          <span>Clock edge behavior</span>
          <BehaviorRow
            condition="WE=1, tick"
            result="all 32 cells store D[31:0]"
            active={signals.writeMode && signals.edgeActive}
          />
          <BehaviorRow
            condition="WE=0, tick"
            result="all 32 cells store feedback Q"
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
    <div className={`word-reg-value-panel ${active ? 'active' : ''}`}>
      <span>{label}</span>
      <strong>{binary}</strong>
      <em>
        dec {decimal} / hex 0x{hex}
      </em>
    </div>
  );
}

interface ByteGridProps {
  bits: Signal[];
  changedBits: boolean[];
  prefix: 'D' | 'Q';
}

function ByteGrid({ bits, changedBits, prefix }: ByteGridProps) {
  return (
    <div className="word-reg-byte-row">
      {byteRanges.map((range, byteIndex) => (
        <div key={`${prefix}-${range}`} className="word-reg-byte-group">
          <strong>{range}</strong>
          <div className="word-reg-bit-grid">
            {bits.slice(byteIndex * 8, byteIndex * 8 + 8).map((bit, bitIndex) => {
              const globalIndex = byteIndex * 8 + bitIndex;
              const bitNumber = 31 - globalIndex;

              return (
                <BitBadge
                  key={`${prefix}-${bitNumber}`}
                  label={`${prefix}${bitNumber}`}
                  value={bit}
                  active={bit === 1}
                  changed={changedBits[globalIndex] ?? false}
                />
              );
            })}
          </div>
        </div>
      ))}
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
    <div className={`word-reg-bit ${active ? 'active' : ''} ${changed ? 'changed' : ''}`}>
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
      className={`word-reg-cell ${writeMode ? 'write' : 'hold'} ${edgeActive ? 'edge' : ''} ${
        changed ? 'changed' : ''
      }`}
    >
      <span>bit {bitNumber}</span>
      <strong>Q{bitNumber}={q}</strong>
      <em>{writeMode ? `D${bitNumber}=${d}` : `fb Q${bitNumber}=${q}`}</em>
      <small>mux {muxOutput}</small>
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
    <div className={`word-reg-example-row ${active ? 'active' : ''}`}>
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
