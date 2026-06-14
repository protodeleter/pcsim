import { useState } from 'react';
import { simulateAluAddInternals } from '../sim/aluInternals';
import { clampWord32, type RippleCarryAdderStage } from '../sim/rippleCarryAdder';
import { toggleBit, type BinarySignal, type Signal } from '../sim/signal';

const quickValues = [0, 1, 5, 10, 15, 255, 4294967295] as const;

export function AluAddInternals() {
  const [inputA, setInputA] = useState(5);
  const [inputB, setInputB] = useState(10);
  const [carryIn, setCarryIn] = useState<BinarySignal>(0);

  const result = simulateAluAddInternals({ a: inputA, b: inputB, carryIn });
  const adder = result.adderResult;

  const setA = (nextValue: number | string) => setInputA(clampWord32(nextValue));
  const setB = (nextValue: number | string) => setInputB(clampWord32(nextValue));
  const resetDemoState = () => {
    setInputA(0);
    setInputB(0);
    setCarryIn(0);
  };

  return (
    <section className="alu-add-workbench" aria-label="ALU ADD internals demo">
      <div className="control-panel alu-add-controls" aria-label="ALU ADD internals controls">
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
            className={adder.b === value ? 'selected' : ''}
            type="button"
            onClick={() => setB(value)}
          >
            B = {value}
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
        <button className="primary" type="button" onClick={() => setCarryIn(toggleBit(carryIn))}>
          Toggle Carry In
        </button>
        <button type="button" onClick={resetDemoState}>
          Reset demo state
        </button>
        <label className="ripple-number-input alu-add-number-input">
          <span>A numeric</span>
          <input
            aria-label="Numeric ALU input A from 0 to 4294967295"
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
            aria-label="Numeric ALU input B from 0 to 4294967295"
            max={4294967295}
            min={0}
            type="number"
            value={inputB}
            onChange={(event) => setB(event.target.value)}
          />
        </label>
      </div>

      <div
        className="alu-add-canvas"
        aria-label={`ALU ADD internals A ${adder.aBinaryGrouped}, B ${adder.bBinaryGrouped}, result ${result.binaryResult}, Carry Out ${result.finalCarryOut}, Zero ${result.zeroFlag}`}
      >
        <div className="alu-add-build-note">
          The ALU ADD operation uses an internal 32-bit adder. In this simplified model, the ADD
          path is implemented as a 32-bit ripple-carry adder.
        </div>

        <section className="alu-add-bus-panel input-a" aria-label="ALU input A bus">
          <span>ALU input A[31:0]</span>
          <strong>{adder.aBinaryGrouped}</strong>
          <BitGroups bits={adder.aBits} prefix="A" />
          <em>
            decimal {adder.aDecimal} / 0x{formatHex8(adder.aDecimal)}
          </em>
        </section>

        <section className="alu-add-bus-panel input-b" aria-label="ALU input B bus">
          <span>ALU input B[31:0]</span>
          <strong>{adder.bBinaryGrouped}</strong>
          <BitGroups bits={adder.bBits} prefix="B" />
          <em>
            decimal {adder.bDecimal} / 0x{formatHex8(adder.bDecimal)}
          </em>
        </section>

        <section className="alu-add-select-panel" aria-label="ALU operation select">
          <span>Operation select</span>
          <strong>ADD</strong>
          <em>Only the ADD path is expanded in this milestone.</em>
        </section>

        <section className="alu-add-alu-block" aria-label="ALU block showing ADD path only">
          <header>
            <span>ALU block</span>
            <strong>ADD path active</strong>
            <em>Other ALU operations are not expanded here.</em>
          </header>

          <div className="alu-add-adder-core" aria-label="32-bit ripple-carry adder inside ALU">
            <div className="alu-add-adder-title">
              <span>Internal component</span>
              <strong>32-bit ripple-carry adder</strong>
              <em>32 full-adder slices, grouped into four bytes</em>
            </div>
            <CarryRibbon carries={adder.carryChain} />
            <StageByteGroups stages={adder.stages} />
          </div>
        </section>

        <section className="alu-add-output-panel" aria-label="ALU ADD output values">
          <span>Sum[31:0]</span>
          <strong>{result.binaryResult}</strong>
          <BitGroups bits={adder.sumBits} prefix="S" output />
          <div className="alu-add-result-grid">
            <StatusPill label="decimal result32" value={result.result32} active={result.result32 !== '0'} />
            <StatusPill label="hex result" value={result.hexResult} active={result.result32 !== '0'} />
            <StatusPill label="Carry Out" value={String(result.finalCarryOut)} active={result.finalCarryOut === 1} />
            <StatusPill label="Zero flag" value={String(result.zeroFlag)} active={result.zeroFlag} />
            <StatusPill label="full result" value={result.fullResultValue} active={result.fullResultValue !== '0'} />
          </div>
        </section>

        <div className="alu-add-equation-panel" aria-label="Current ALU ADD internals equation">
          <span>Current ADD path</span>
          <strong>
            {adder.aDecimal} + {adder.bDecimal} + Carry In {result.carryIn} = result32{' '}
            {result.result32}
          </strong>
          <strong>
            hex {result.hexResult}, Carry Out {result.finalCarryOut}, Zero {String(result.zeroFlag)}
          </strong>
          <em>{result.explanation.carryRule}</em>
        </div>
      </div>

      <aside className="lesson-panel">
        <p>
          The ALU ADD operation uses an internal 32-bit adder. In this simplified model, the ADD
          path is implemented as a 32-bit ripple-carry adder. Each bit is handled by one full
          adder, and carry-out ripples into the next bit.
        </p>
        <p>
          Real modern CPUs often use faster adder designs, but ripple-carry is shown here because
          it is the clearest foundation.
        </p>
        <p>
          This milestone expands only the ADD path. It does not imply that SUB, AND, or OR all use
          this exact adder path internally.
        </p>

        <div className="not-equation" aria-label="ALU ADD current result">
          <span>ALU ADD result</span>
          <strong>decimal {result.result32}</strong>
          <strong>hex {result.hexResult}</strong>
          <strong>binary {result.binaryResult}</strong>
          <strong>Carry Out = {result.finalCarryOut}</strong>
          <strong>Zero = {String(result.zeroFlag)}</strong>
        </div>

        <div className="state-cards" aria-label="ALU ADD internals signal state">
          <StatusCard label="Operation" value={result.aluOperation} active />
          <StatusCard label="A" value={adder.aDecimal} active={adder.a > 0} />
          <StatusCard label="B" value={adder.bDecimal} active={adder.b > 0} />
          <StatusCard label="Carry In" value={String(result.carryIn)} active={result.carryIn === 1} />
          <StatusCard label="Result32" value={result.result32} active={result.result32 !== '0'} />
          <StatusCard label="Carry Out" value={String(result.finalCarryOut)} active={result.finalCarryOut === 1} />
          <StatusCard label="Zero flag" value={String(result.zeroFlag)} active={result.zeroFlag} />
          <StatusCard label="Full 33-bit result" value={result.fullResultValue} active={result.fullResultValue !== '0'} />
        </div>

        <div className="alu-add-example-table" aria-label="ALU ADD internals examples">
          <span>Required examples</span>
          <ExampleRow
            active={adder.aDecimal === '5' && adder.bDecimal === '10' && result.carryIn === 0}
            label="5 + 10"
            value="result 15, hex 0x0000000F, CarryOut 0, Zero false"
          />
          <ExampleRow
            active={adder.aDecimal === '4294967295' && adder.bDecimal === '1' && result.carryIn === 0}
            label="4294967295 + 1"
            value="result32 0, CarryOut 1, fullResult 4294967296, Zero true"
          />
          <ExampleRow
            active={adder.aDecimal === '0' && adder.bDecimal === '0' && result.carryIn === 0}
            label="0 + 0"
            value="result 0, Zero true"
          />
        </div>

        <div className="full-adder-hierarchy">
          <span>Built from</span>
          <strong>the 32-bit ripple-carry adder from Milestone 16</strong>
          <span>Becomes part of</span>
          <strong>ALU SUB internals, ALU logic operation internals, complete ALU internals later</strong>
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
          <section className="alu-add-stage-byte" key={`stage-byte-${lowBit}`}>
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
      <strong>S{stage.bitIndex}={stage.sum}</strong>
      <em>C{stage.bitIndex}={stage.carryOut}</em>
      <small>
        A{stage.bitIndex}:{stage.a} B{stage.bitIndex}:{stage.b} Cin:{stage.carryIn}
      </small>
    </section>
  );
}

function CarryRibbon({ carries }: { carries: Signal[] }) {
  return (
    <div className="alu-add-carry-ribbon" aria-label="Carry chain from bit 0 to bit 31">
      {carries.map((carry, index) => (
        <div key={`carry-${index}`} className={`alu-add-carry-chip ${carry === 1 ? 'active' : ''}`}>
          <span>{index === 0 ? 'Cin' : `C${index - 1}`}</span>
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
