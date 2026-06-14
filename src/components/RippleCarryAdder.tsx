import { useState } from 'react';
import {
  clampByte,
  clampNibble,
  clampWord32,
  simulateRippleCarryAdder4,
  simulateRippleCarryAdder8,
  simulateRippleCarryAdder32,
  type RippleCarryAdderResult,
  type RippleCarryAdderStage,
} from '../sim/rippleCarryAdder';
import { toggleBit, type BinarySignal, type Signal } from '../sim/signal';

interface RippleExample {
  a: number;
  b: number;
  carryIn: BinarySignal;
  label: string;
  expected: string;
}

interface RippleAdderConfig {
  width: 4 | 8 | 32;
  maxValue: number;
  presets: readonly number[];
  demoLabel: string;
  inputRangeLabel: string;
  stageCountLabel: string;
  builtFromLabel: string;
  becomesPartOfLabel: string;
  shortExplanation: string;
  carryExplanation: string;
  examples: readonly RippleExample[];
  clampValue: (value: number) => number;
  simulate: (input: { a: number; b: number; carryIn: BinarySignal }) => RippleCarryAdderResult;
}

const fourBitConfig: RippleAdderConfig = {
  width: 4,
  maxValue: 15,
  presets: [0, 1, 5, 10, 15],
  demoLabel: '4-bit ripple-carry adder',
  inputRangeLabel: '0 to 15',
  stageCountLabel: 'four',
  builtFromLabel: 'four 1-bit full adders connected by Carry Out to Carry In',
  becomesPartOfLabel: '8-bit ripple-carry adder, 32-bit ripple-carry adder, ALU ADD internals',
  shortExplanation:
    'A ripple-carry adder connects multiple 1-bit full adders. Each full adder produces a carry-out, and that carry becomes the carry-in for the next higher bit.',
  carryExplanation:
    'The carry can ripple from the least significant bit to the most significant bit. Here, FA0 adds bit 0 first, then FA1, FA2, and FA3 each receive the previous carry.',
  examples: [
    { a: 5, b: 10, carryIn: 0, label: '5 + 10', expected: '1111, Cout 0, result 15' },
    { a: 15, b: 1, carryIn: 0, label: '15 + 1', expected: '0000, Cout 1, full result 16' },
    { a: 7, b: 8, carryIn: 0, label: '7 + 8', expected: '1111, Cout 0, result 15' },
    { a: 15, b: 15, carryIn: 0, label: '15 + 15', expected: '1110, Cout 1, full result 30' },
  ],
  clampValue: clampNibble,
  simulate: simulateRippleCarryAdder4,
};

const eightBitConfig: RippleAdderConfig = {
  width: 8,
  maxValue: 255,
  presets: [0, 1, 15, 85, 170, 255],
  demoLabel: '8-bit ripple-carry adder',
  inputRangeLabel: '0 to 255',
  stageCountLabel: 'eight',
  builtFromLabel: 'eight 1-bit full adders connected by Carry Out to Carry In',
  becomesPartOfLabel: '32-bit ripple-carry adder, ALU ADD internals, simple CPU datapath later',
  shortExplanation:
    'An 8-bit ripple-carry adder connects eight 1-bit full adders. Each carry-out becomes the carry-in of the next higher bit.',
  carryExplanation:
    'The carry may ripple from bit 0 through bit 7. This is simple but can be slower than more advanced adders.',
  examples: [
    { a: 85, b: 170, carryIn: 0, label: '85 + 170', expected: '11111111, Cout 0, result 255' },
    { a: 255, b: 1, carryIn: 0, label: '255 + 1', expected: '00000000, Cout 1, full result 256' },
    { a: 15, b: 1, carryIn: 0, label: '15 + 1', expected: '00010000, Cout 0, result 16' },
    { a: 255, b: 255, carryIn: 0, label: '255 + 255', expected: '11111110, Cout 1, full result 510' },
  ],
  clampValue: clampByte,
  simulate: simulateRippleCarryAdder8,
};

const thirtyTwoBitConfig: RippleAdderConfig = {
  width: 32,
  maxValue: 4294967295,
  presets: [0, 1, 15, 255, 65535, 4294967295],
  demoLabel: '32-bit ripple-carry adder',
  inputRangeLabel: '0 to 4294967295',
  stageCountLabel: 'thirty-two',
  builtFromLabel: '32 one-bit full adders connected by Carry Out to Carry In',
  becomesPartOfLabel: 'ALU ADD internals, ALU SUB internals, simple CPU datapath later',
  shortExplanation:
    'A 32-bit ripple-carry adder connects 32 one-bit full adders. Each carry-out becomes the carry-in of the next higher bit.',
  carryExplanation:
    'This design is simple and easy to understand, but the carry may need to ripple through all 32 bits, which can be slower than advanced adder designs.',
  examples: [
    { a: 5, b: 10, carryIn: 0, label: '5 + 10', expected: 'sum 15, hex 0x0000000F, Cout 0' },
    { a: 4294967295, b: 1, carryIn: 0, label: '4294967295 + 1', expected: 'sum 0, Cout 1, full result 4294967296' },
    { a: 4294967295, b: 4294967295, carryIn: 0, label: 'max + max', expected: 'sum 4294967294, hex 0xFFFFFFFE, Cout 1' },
  ],
  clampValue: clampWord32,
  simulate: simulateRippleCarryAdder32,
};

export function RippleCarryAdder() {
  return <RippleCarryAdderLesson config={fourBitConfig} />;
}

export function EightBitRippleCarryAdder() {
  return <RippleCarryAdderLesson config={eightBitConfig} />;
}

export function ThirtyTwoBitRippleCarryAdder() {
  return <RippleCarryAdderLesson config={thirtyTwoBitConfig} />;
}

function RippleCarryAdderLesson({ config }: { config: RippleAdderConfig }) {
  const [inputA, setInputA] = useState(0);
  const [inputB, setInputB] = useState(0);
  const [carryIn, setCarryIn] = useState<BinarySignal>(0);

  const result = config.simulate({ a: inputA, b: inputB, carryIn });
  const fullResultLabel = `${config.width + 1}-bit result`;
  const inputABinary = config.width === 32 ? result.aBinaryGrouped : result.aBinary;
  const inputBBinary = config.width === 32 ? result.bBinaryGrouped : result.bBinary;
  const sumBinary = config.width === 32 ? result.sumBinaryGrouped : result.sumBinary;
  const fullResultBinary = config.width === 32 ? result.fullResultBinaryGrouped : result.fullResultBinary;
  const fullResultActive = result.fullResultValue !== '0' && result.fullResultValue !== 'X';

  const setA = (nextValue: number) => setInputA(config.clampValue(nextValue));
  const setB = (nextValue: number) => setInputB(config.clampValue(nextValue));
  const resetDemoState = () => {
    setInputA(0);
    setInputB(0);
    setCarryIn(0);
  };

  return (
    <section
      className={`ripple-adder-workbench width-${config.width}`}
      aria-label={`${config.demoLabel} demo`}
    >
      <div
        className="control-panel ripple-adder-controls"
        aria-label={`${config.demoLabel} controls`}
      >
        {config.presets.map((preset) => (
          <button
            key={`a-${preset}`}
            className={inputA === preset ? 'selected' : ''}
            type="button"
            onClick={() => setA(preset)}
          >
            Set A = {preset}
          </button>
        ))}
        {config.presets.map((preset) => (
          <button
            key={`b-${preset}`}
            className={inputB === preset ? 'selected' : ''}
            type="button"
            onClick={() => setB(preset)}
          >
            Set B = {preset}
          </button>
        ))}
        <button
          className={carryIn === 0 ? 'selected' : ''}
          type="button"
          onClick={() => setCarryIn(0)}
        >
          Carry In = 0
        </button>
        <button
          className={carryIn === 1 ? 'selected' : ''}
          type="button"
          onClick={() => setCarryIn(1)}
        >
          Carry In = 1
        </button>
        <button
          className="primary"
          type="button"
          onClick={() => setCarryIn(toggleBit(carryIn))}
        >
          Toggle Carry In
        </button>
        <button type="button" onClick={resetDemoState}>
          Reset demo state
        </button>

        <label className="ripple-number-input">
          <span>A numeric</span>
          <input
            aria-label={`Numeric A input from ${config.inputRangeLabel}`}
            max={config.maxValue}
            min={0}
            type="number"
            value={inputA}
            onChange={(event) => setA(Number(event.target.value))}
          />
        </label>
        <label className="ripple-number-input">
          <span>B numeric</span>
          <input
            aria-label={`Numeric B input from ${config.inputRangeLabel}`}
            max={config.maxValue}
            min={0}
            type="number"
            value={inputB}
            onChange={(event) => setB(Number(event.target.value))}
          />
        </label>
      </div>

      <div
        className={`ripple-adder-canvas width-${config.width}`}
        aria-label={`${config.demoLabel} A ${inputABinary}, B ${inputBBinary}, Carry In ${result.carryIn}, Sum ${sumBinary}, Carry Out ${result.finalCarryOut}`}
      >
        <div className="ripple-adder-build-note">{config.shortExplanation}</div>

        <section className="ripple-bus-panel input-a" aria-label="A input bus">
          <span>A[{config.width - 1}:0]</span>
          <strong>{inputABinary}</strong>
          <BitRow bits={result.aBits} prefix="A" />
          <em>decimal {result.aDecimal}</em>
        </section>

        <section className="ripple-bus-panel input-b" aria-label="B input bus">
          <span>B[{config.width - 1}:0]</span>
          <strong>{inputBBinary}</strong>
          <BitRow bits={result.bBits} prefix="B" />
          <em>decimal {result.bDecimal}</em>
        </section>

        <div
          className="ripple-carry-chain"
          aria-label={`Carry chain from bit 0 to bit ${config.width - 1}`}
        >
          {result.carryChain.map((carry, index) => (
            <CarrySegment
              key={`carry-${index}`}
              active={carry === 1}
              from={index === 0 ? 'Cin' : `C${index - 1}`}
              to={index < result.width ? `FA${index}` : 'Final Cout'}
              value={carry}
            />
          ))}
        </div>

        <div
          className="ripple-stage-grid"
          aria-label={`${config.stageCountLabel} full-adder stages`}
        >
          {result.stages.map((stage) => (
            <FullAdderStageCard key={stage.bitIndex} stage={stage} />
          ))}
        </div>

        <section className="ripple-output-panel" aria-label={`${config.width}-bit adder outputs`}>
          <span>Sum[{config.width - 1}:0]</span>
          <strong>{sumBinary}</strong>
          <BitRow bits={result.sumBits} prefix="S" />
          <div className="ripple-result-row">
            <StatusPill label="Carry Out" value={String(result.finalCarryOut)} active={result.finalCarryOut === 1} />
            <StatusPill label={`${config.width}-bit sum`} value={result.sumDecimal} active={result.sumValue > 0} />
            <StatusPill label="Hex sum" value={result.sumHexPrefixed} active={result.sumValue > 0} />
            <StatusPill label="Full result" value={result.fullResultValue} active={fullResultActive} />
            <StatusPill label={fullResultLabel} value={fullResultBinary} active={fullResultActive} />
          </div>
        </section>

        <div className="ripple-equation-panel" aria-label="Current ripple-carry adder result">
          <span>Current addition</span>
          <strong>
            {inputABinary} + {inputBBinary} + Cin {result.carryIn}
          </strong>
          <strong>
            Sum = {sumBinary}, hex = {result.sumHexPrefixed}, Cout = {result.finalCarryOut}, full result = {result.fullResultValue}
          </strong>
          <em>{config.carryExplanation}</em>
        </div>
      </div>

      <aside className="lesson-panel">
        <p>{config.shortExplanation}</p>
        <p>{config.carryExplanation}</p>

        <div className="not-equation" aria-label={`Current ${config.width}-bit adder output`}>
          <span>Current result</span>
          <strong>Sum[{config.width - 1}:0] = {sumBinary}</strong>
          <strong>Hex = {result.sumHexPrefixed}</strong>
          <strong>Carry Out = {result.finalCarryOut}</strong>
          <strong>Full result = {result.fullResultValue}</strong>
        </div>

        <div className="state-cards" aria-label="Ripple-carry adder signal state">
          <StatusCard label={`A[${config.width - 1}:0]`} value={inputABinary} active={result.a > 0} />
          <StatusCard label={`B[${config.width - 1}:0]`} value={inputBBinary} active={result.b > 0} />
          <StatusCard label="Carry In" value={String(result.carryIn)} active={carryIn === 1} />
          <StatusCard label="Carry chain" value={result.carryChain.join(' -> ')} active={result.carryChain.includes(1)} />
          <StatusCard label={`Sum[${config.width - 1}:0]`} value={sumBinary} active={result.sumValue > 0} />
          <StatusCard label="Hex sum" value={result.sumHexPrefixed} active={result.sumValue > 0} />
          <StatusCard label="Decimal result" value={result.fullResultValue} active={fullResultActive} />
          <StatusCard label={fullResultLabel} value={fullResultBinary} active={fullResultActive} />
        </div>

        <div className="ripple-example-table" aria-label="Ripple-carry adder examples">
          <span>Required examples</span>
          {config.examples.map((row) => {
            const rowResult = config.simulate(row);
            const active =
              rowResult.a === result.a &&
              rowResult.b === result.b &&
              rowResult.carryIn === result.carryIn;

            return (
              <div
                key={`${row.a}-${row.b}-${row.carryIn}`}
                className={`ripple-example-row ${active ? 'active' : ''}`}
              >
                <strong>{row.label}</strong>
                <span>
                  {config.width === 32 ? rowResult.aBinaryGrouped : rowResult.aBinary} +{' '}
                  {config.width === 32 ? rowResult.bBinaryGrouped : rowResult.bBinary}
                </span>
                <span>{row.expected}</span>
              </div>
            );
          })}
        </div>

        <div className="full-adder-hierarchy">
          <span>Built from</span>
          <strong>{config.builtFromLabel}</strong>
          <span>Becomes part of</span>
          <strong>{config.becomesPartOfLabel}</strong>
        </div>
      </aside>
    </section>
  );
}

function FullAdderStageCard({ stage }: { stage: RippleCarryAdderStage }) {
  const carryInLabel = stage.bitIndex === 0 ? 'Cin' : `C${stage.bitIndex - 1}`;
  const carryOutLabel = `C${stage.bitIndex}`;

  return (
    <section
      className={`ripple-stage-card ${stage.carryOut === 1 ? 'carry-active' : ''}`}
      aria-label={`Full adder bit ${stage.bitIndex}`}
    >
      <span>Full Adder bit {stage.bitIndex}</span>
      <strong>FA{stage.bitIndex}</strong>
      <div className="ripple-stage-signals">
        <SignalBadge label={`A${stage.bitIndex}`} value={stage.a} />
        <SignalBadge label={`B${stage.bitIndex}`} value={stage.b} />
        <SignalBadge label={carryInLabel} value={stage.carryIn} />
      </div>
      <div className="ripple-stage-math">
        <span>A XOR B = {stage.axorb}</span>
        <span>A AND B = {stage.aandb}</span>
        <span>Cin AND (A XOR B) = {stage.cinAndAxorb}</span>
      </div>
      <div className="ripple-stage-signals outputs">
        <SignalBadge label={`S${stage.bitIndex}`} value={stage.sum} output />
        <SignalBadge label={carryOutLabel} value={stage.carryOut} carry />
      </div>
    </section>
  );
}

function BitRow({ bits, prefix }: { bits: Signal[]; prefix: string }) {
  if (bits.length > 8) {
    const byteGroups = Array.from({ length: Math.ceil(bits.length / 8) }, (_, groupIndex) =>
      bits.slice(groupIndex * 8, groupIndex * 8 + 8),
    );

    return (
      <div className="ripple-byte-groups">
        {byteGroups.map((group, groupIndex) => {
          const highBit = bits.length - groupIndex * 8 - 1;
          const lowBit = Math.max(highBit - group.length + 1, 0);

          return (
            <section className="ripple-byte-group" key={`${prefix}-byte-${highBit}`}>
              <span>bits {highBit}-{lowBit}</span>
              <div className="ripple-bit-row">
                {group.map((bit, index) => (
                  <SignalBadge
                    key={`${prefix}-${groupIndex}-${index}`}
                    label={`${prefix}${highBit - index}`}
                    value={bit}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    );
  }

  return (
    <div className="ripple-bit-row">
      {bits.map((bit, index) => (
        <SignalBadge key={`${prefix}-${index}`} label={`${prefix}${bits.length - index - 1}`} value={bit} />
      ))}
    </div>
  );
}

function SignalBadge({
  label,
  value,
  output = false,
  carry = false,
}: {
  label: string;
  value: Signal;
  output?: boolean;
  carry?: boolean;
}) {
  return (
    <div
      className={`ripple-signal-badge ${value === 1 ? 'active' : ''} ${output ? 'output' : ''} ${carry ? 'carry' : ''}`}
    >
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function CarrySegment({
  active,
  from,
  to,
  value,
}: {
  active: boolean;
  from: string;
  to: string;
  value: Signal;
}) {
  return (
    <div className={`ripple-carry-segment ${active ? 'active' : ''}`}>
      <span>{from} -&gt; {to}</span>
      <strong>{value}</strong>
    </div>
  );
}

function StatusPill({ label, value, active }: { label: string; value: string; active: boolean }) {
  return (
    <div className={`ripple-status-pill ${active ? 'active' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function StatusCard({ label, value, active = false }: { label: string; value: string; active?: boolean }) {
  return (
    <div className={active ? 'active' : ''}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
