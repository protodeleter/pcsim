import { useState } from 'react';
import { simulateAluSubInternals } from '../sim/aluSubInternals';
import { clampWord32, type RippleCarryAdderStage } from '../sim/rippleCarryAdder';
import type { Signal } from '../sim/signal';

const quickValues = [0, 1, 5, 10, 15, 255, 4294967295] as const;

export function AluSubInternals() {
  const [inputA, setInputA] = useState(10);
  const [inputB, setInputB] = useState(5);

  const result = simulateAluSubInternals({ a: inputA, b: inputB });
  const adder = result.adderResult;

  const setA = (nextValue: number | string) => setInputA(clampWord32(nextValue));
  const setB = (nextValue: number | string) => setInputB(clampWord32(nextValue));
  const resetDemoState = () => {
    setInputA(0);
    setInputB(0);
  };

  return (
    <section className="alu-add-workbench alu-sub-workbench" aria-label="ALU SUB internals demo">
      <div className="control-panel alu-add-controls alu-sub-controls" aria-label="ALU SUB internals controls">
        {quickValues.map((value) => (
          <button
            key={`a-${value}`}
            className={adder.a === value ? 'selected' : ''}
            type="button"
            onClick={() => setA(value)}
          >
            A = {value}
          </button>
        ))}
        {quickValues.map((value) => (
          <button
            key={`b-${value}`}
            className={result.b === String(value) ? 'selected' : ''}
            type="button"
            onClick={() => setB(value)}
          >
            B = {value}
          </button>
        ))}
        <button type="button" onClick={resetDemoState}>
          Reset demo state
        </button>
        <label className="ripple-number-input alu-add-number-input">
          <span>A numeric</span>
          <input
            aria-label="Numeric ALU SUB input A from 0 to 4294967295"
            max={4294967295}
            min={0}
            type="number"
            value={inputA}
            onChange={(event) => setA(event.target.value)}
          />
        </label>
        <label className="ripple-number-input alu-add-number-input">
          <span>B numeric</span>
          <input
            aria-label="Numeric ALU SUB input B from 0 to 4294967295"
            max={4294967295}
            min={0}
            type="number"
            value={inputB}
            onChange={(event) => setB(event.target.value)}
          />
        </label>
      </div>

      <div
        className="alu-add-canvas alu-sub-canvas"
        aria-label={`ALU SUB internals A ${adder.aBinaryGrouped}, B ${result.bBinary}, inverted B ${result.invertedBBinary}, result ${result.binaryResult}, Carry Out ${result.finalCarryOut}, Zero ${result.zeroFlag}, Negative ${result.negativeFlag}`}
      >
        <div className="alu-add-build-note">
          The ALU SUB operation can reuse the ADD hardware. To compute A - B, the ALU inverts B
          and adds 1.
        </div>

        <section className="alu-add-bus-panel input-a" aria-label="ALU SUB input A bus">
          <span>ALU input A[31:0]</span>
          <strong>{adder.aBinaryGrouped}</strong>
          <BitGroups bits={adder.aBits} prefix="A" />
          <em>
            decimal {adder.aDecimal} / 0x{formatHex8(adder.aDecimal)}
          </em>
        </section>

        <section className="alu-add-bus-panel input-b" aria-label="ALU SUB input B and invert stage">
          <span>ALU input B[31:0]</span>
          <strong>{result.bBinary}</strong>
          <BitGroups bits={result.bBits} prefix="B" />
          <em>
            decimal {result.b} / 0x{result.bHex}
          </em>
          <div className="alu-sub-invert-panel" aria-label="Invert B stage">
            <span>NOT / invert-B stage</span>
            <strong>NOT(B) = {result.invertedBBinary}</strong>
            <em>
              inverted B decimal {result.invertedB} / 0x{result.invertedBHex}
            </em>
          </div>
        </section>

        <section className="alu-add-select-panel" aria-label="ALU SUB operation select">
          <span>Operation select</span>
          <strong>SUB</strong>
          <em>A - B = A + NOT(B) + 1</em>
          <div className="alu-sub-forced-carry">
            <span>Carry In</span>
            <strong>forced to 1</strong>
          </div>
        </section>

        <section className="alu-add-alu-block" aria-label="ALU block showing SUB path only">
          <header>
            <span>ALU block</span>
            <strong>SUB path active</strong>
            <em>Only the SUB path is expanded in this milestone.</em>
          </header>

          <div className="alu-add-adder-core" aria-label="32-bit ripple-carry adder used for subtraction">
            <div className="alu-add-adder-title">
              <span>Internal component</span>
              <strong>32-bit ripple-carry adder</strong>
              <em>Adder input B receives NOT(B), and Carry In is forced to 1</em>
            </div>
            <div className="alu-sub-formula-line">
              <strong>
                {adder.aDecimal} + NOT({result.b}) + 1 = {result.result32}
              </strong>
              <span>Adder B input = 0x{result.invertedBHex}</span>
            </div>
            <CarryRibbon carries={adder.carryChain} />
            <StageByteGroups stages={adder.stages} />
          </div>
        </section>

        <section className="alu-add-output-panel" aria-label="ALU SUB output values">
          <span>Result[31:0]</span>
          <strong>{result.binaryResult}</strong>
          <BitGroups bits={adder.sumBits} prefix="R" output />
          <div className="alu-add-result-grid">
            <StatusPill label="decimal unsigned" value={result.result32} active={result.result32 !== '0'} />
            <StatusPill label="hex result" value={result.hexResult} active={result.result32 !== '0'} />
            <StatusPill label="Carry Out" value={String(result.finalCarryOut)} active={result.finalCarryOut === 1} />
            <StatusPill label="Zero flag" value={String(result.zeroFlag)} active={result.zeroFlag} />
            <StatusPill label="Negative flag" value={String(result.negativeFlag)} active={result.negativeFlag} />
          </div>
        </section>

        <div className="alu-add-equation-panel" aria-label="Current ALU SUB internals equation">
          <span>Current SUB path</span>
          <strong>
            A - B = {adder.aDecimal} - {result.b} = A + NOT(B) + 1
          </strong>
          <strong>
            result32 {result.result32}, hex {result.hexResult}, Zero {String(result.zeroFlag)},
            Negative {String(result.negativeFlag)}
          </strong>
          <em>{result.explanation.twosComplementRule}</em>
        </div>
      </div>

      <aside className="lesson-panel">
        <p>
          The ALU SUB operation can reuse the ADD hardware. To compute A - B, the ALU inverts B
          and adds 1. This creates the two's complement of B, so A - B becomes A + NOT(B) + 1.
        </p>
        <p>
          The result is shown as an unsigned 32-bit value. If bit 31 is 1, the negative flag is
          set. Signed interpretation is not fully modeled yet.
        </p>

        <div className="not-equation" aria-label="ALU SUB current result">
          <span>ALU SUB result</span>
          <strong>decimal unsigned {result.result32}</strong>
          <strong>hex {result.hexResult}</strong>
          <strong>binary {result.binaryResult}</strong>
          <strong>Zero = {String(result.zeroFlag)}</strong>
          <strong>Negative = {String(result.negativeFlag)}</strong>
        </div>

        <div className="state-cards" aria-label="ALU SUB internals signal state">
          <StatusCard label="Operation" value={result.aluOperation} active />
          <StatusCard label="A" value={adder.aDecimal} active={adder.a > 0} />
          <StatusCard label="B" value={result.b} active={result.b !== '0'} />
          <StatusCard label="NOT(B)" value={`0x${result.invertedBHex}`} active={result.invertedB !== '0'} />
          <StatusCard label="Carry In" value="1 forced" active />
          <StatusCard label="Result32" value={result.result32} active={result.result32 !== '0'} />
          <StatusCard label="Zero flag" value={String(result.zeroFlag)} active={result.zeroFlag} />
          <StatusCard label="Negative flag" value={String(result.negativeFlag)} active={result.negativeFlag} />
        </div>

        <div className="alu-add-example-table" aria-label="ALU SUB internals examples">
          <span>Required examples</span>
          <ExampleRow
            active={adder.aDecimal === '10' && result.b === '5'}
            label="10 - 5"
            value="result 5, hex 0x00000005, Zero false, Negative false"
          />
          <ExampleRow
            active={adder.aDecimal === '5' && result.b === '10'}
            label="5 - 10"
            value="unsigned wraparound 4294967291, hex 0xFFFFFFFB, as signed two's complement this represents -5"
          />
          <ExampleRow
            active={adder.aDecimal === '15' && result.b === '15'}
            label="15 - 15"
            value="result 0, hex 0x00000000, Zero true, Negative false"
          />
        </div>

        <div className="full-adder-hierarchy">
          <span>Built from</span>
          <strong>invert-B stage, forced Carry In = 1, and the 32-bit ripple-carry adder</strong>
          <span>Becomes part of</span>
          <strong>ALU logic operation internals, complete ALU internals, simple CPU datapath later</strong>
        </div>
      </aside>
    </section>
  );
}

function BitGroups({
  bits,
  prefix,
  output = false,
}: {
  bits: Signal[];
  prefix: string;
  output?: boolean;
}) {
  const byteGroups = Array.from({ length: Math.ceil(bits.length / 8) }, (_, groupIndex) =>
    bits.slice(groupIndex * 8, groupIndex * 8 + 8),
  );

  return (
    <div className="alu-add-byte-groups">
      {byteGroups.map((group, groupIndex) => {
        const highBit = bits.length - groupIndex * 8 - 1;
        const lowBit = Math.max(highBit - group.length + 1, 0);

        return (
          <section className="alu-add-byte-group" key={`${prefix}-byte-${highBit}`}>
            <span>bits {highBit}-{lowBit}</span>
            <div className="alu-add-bit-row">
              {group.map((bit, index) => (
                <SignalChip
                  key={`${prefix}-${groupIndex}-${index}`}
                  label={`${prefix}${highBit - index}`}
                  value={bit}
                  output={output}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function StageByteGroups({ stages }: { stages: RippleCarryAdderStage[] }) {
  const byteGroups = Array.from({ length: Math.ceil(stages.length / 8) }, (_, byteIndex) =>
    stages.slice(byteIndex * 8, byteIndex * 8 + 8),
  );

  return (
    <div className="alu-add-stage-byte-groups">
      {byteGroups.map((group, byteIndex) => {
        const lowBit = byteIndex * 8;
        const highBit = Math.min(lowBit + group.length - 1, stages.length - 1);

        return (
          <section className="alu-add-stage-byte" key={`sub-stage-byte-${lowBit}`}>
            <span>carry ripple through bits {lowBit}-{highBit}</span>
            <div className="alu-add-mini-stage-grid">
              {group.map((stage) => (
                <MiniStage key={stage.bitIndex} stage={stage} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function MiniStage({ stage }: { stage: RippleCarryAdderStage }) {
  const active =
    stage.a === 1 ||
    stage.b === 1 ||
    stage.carryIn === 1 ||
    stage.sum === 1 ||
    stage.carryOut === 1;

  return (
    <section
      className={`alu-add-mini-stage ${active ? 'active' : ''} ${stage.carryOut === 1 ? 'carry-active' : ''}`}
      aria-label={`Full adder bit ${stage.bitIndex}`}
    >
      <span>FA{stage.bitIndex}</span>
      <strong>R{stage.bitIndex}={stage.sum}</strong>
      <em>C{stage.bitIndex}={stage.carryOut}</em>
      <small>
        A{stage.bitIndex}:{stage.a} Bnot{stage.bitIndex}:{stage.b} Cin:{stage.carryIn}
      </small>
    </section>
  );
}

function CarryRibbon({ carries }: { carries: Signal[] }) {
  return (
    <div className="alu-add-carry-ribbon" aria-label="Carry chain from bit 0 to bit 31">
      {carries.map((carry, index) => (
        <div key={`sub-carry-${index}`} className={`alu-add-carry-chip ${carry === 1 ? 'active' : ''}`}>
          <span>{index === 0 ? 'Cin forced' : `C${index - 1}`}</span>
          <strong>{carry}</strong>
        </div>
      ))}
    </div>
  );
}

function SignalChip({
  label,
  value,
  output = false,
}: {
  label: string;
  value: Signal;
  output?: boolean;
}) {
  return (
    <div className={`alu-add-signal-chip ${value === 1 ? 'active' : ''} ${output ? 'output' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function StatusPill({ label, value, active }: { label: string; value: string; active: boolean }) {
  return (
    <div className={`alu-add-status-pill ${active ? 'active' : ''}`}>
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

function ExampleRow({ label, value, active }: { label: string; value: string; active: boolean }) {
  return (
    <div className={`alu-add-example-row ${active ? 'active' : ''}`}>
      <strong>{label}</strong>
      <span>{value}</span>
    </div>
  );
}

function formatHex8(decimal: string) {
  if (!/^\d+$/.test(decimal)) return 'XXXXXXXX';
  return BigInt(decimal).toString(16).toUpperCase().padStart(8, '0');
}
