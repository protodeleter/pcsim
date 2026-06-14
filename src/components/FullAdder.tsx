import { useState } from 'react';
import { simulateFullAdder } from '../sim/fullAdder';
import { toggleBit, type BinarySignal, type Signal } from '../sim/signal';

const truthTableRows = [
  { a: 0, b: 0, carryIn: 0 },
  { a: 0, b: 0, carryIn: 1 },
  { a: 0, b: 1, carryIn: 0 },
  { a: 0, b: 1, carryIn: 1 },
  { a: 1, b: 0, carryIn: 0 },
  { a: 1, b: 0, carryIn: 1 },
  { a: 1, b: 1, carryIn: 0 },
  { a: 1, b: 1, carryIn: 1 },
] as const;

export function FullAdder() {
  const [inputA, setInputA] = useState<BinarySignal>(0);
  const [inputB, setInputB] = useState<BinarySignal>(0);
  const [carryIn, setCarryIn] = useState<BinarySignal>(0);

  const result = simulateFullAdder({ a: inputA, b: inputB, carryIn });

  const resetDemoState = () => {
    setInputA(0);
    setInputB(0);
    setCarryIn(0);
  };

  return (
    <section className="full-adder-workbench" aria-label="1-bit full adder demo">
      <div className="control-panel full-adder-controls" aria-label="1-bit full adder controls">
        <button
          className={inputA === 0 ? 'selected' : ''}
          type="button"
          onClick={() => setInputA(0)}
        >
          Set A = 0
        </button>
        <button
          className={inputA === 1 ? 'selected' : ''}
          type="button"
          onClick={() => setInputA(1)}
        >
          Set A = 1
        </button>
        <button className="primary" type="button" onClick={() => setInputA(toggleBit(inputA))}>
          Toggle A
        </button>
        <button
          className={inputB === 0 ? 'selected' : ''}
          type="button"
          onClick={() => setInputB(0)}
        >
          Set B = 0
        </button>
        <button
          className={inputB === 1 ? 'selected' : ''}
          type="button"
          onClick={() => setInputB(1)}
        >
          Set B = 1
        </button>
        <button className="primary" type="button" onClick={() => setInputB(toggleBit(inputB))}>
          Toggle B
        </button>
        <button
          className={carryIn === 0 ? 'selected' : ''}
          type="button"
          onClick={() => setCarryIn(0)}
        >
          Set Carry In = 0
        </button>
        <button
          className={carryIn === 1 ? 'selected' : ''}
          type="button"
          onClick={() => setCarryIn(1)}
        >
          Set Carry In = 1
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
      </div>

      <div
        className="full-adder-canvas"
        aria-label={`Full adder with A ${inputA}, B ${inputB}, Carry In ${carryIn}, Sum ${result.sum}, Carry Out ${result.carryOut}`}
      >
        <div className="full-adder-build-note">
          A 1-bit full adder adds A, B, and Carry In. The Sum bit is the low bit of that
          addition, and Carry Out is passed to the next bit in a larger adder.
        </div>

        <div className="adder-input-column" aria-label="Full adder input bits">
          <BitNode label="A bit" value={result.a} />
          <BitNode label="B bit" value={result.b} />
          <BitNode label="Carry In" value={result.carryIn} />
        </div>

        <div className="adder-logic-grid" aria-label="Full adder internal logic blocks">
          <LogicBlock
            className="xor-ab"
            label="XOR"
            detail="A XOR B"
            value={result.axorb}
            activeInputs={[result.a, result.b]}
          />
          <LogicBlock
            className="xor-sum"
            label="XOR"
            detail="(A XOR B) XOR Cin"
            value={result.sum}
            activeInputs={[result.axorb, result.carryIn]}
          />
          <LogicBlock
            className="and-ab"
            label="AND"
            detail="A AND B"
            value={result.aandb}
            activeInputs={[result.a, result.b]}
          />
          <LogicBlock
            className="and-cin"
            label="AND"
            detail="Cin AND (A XOR B)"
            value={result.cinAndAxorb}
            activeInputs={[result.carryIn, result.axorb]}
          />
          <LogicBlock
            className="or-carry"
            label="OR"
            detail="Carry Out"
            value={result.carryOut}
            activeInputs={[result.aandb, result.cinAndAxorb]}
          />
        </div>

        <div className="adder-output-column" aria-label="Full adder output bits">
          <BitNode label="Sum" value={result.sum} output />
          <BitNode label="Carry Out" value={result.carryOut} output />
        </div>

        <div className="adder-wire-row" aria-label="Active signal paths">
          <SignalPath label="A/B into first XOR" active={result.a === 1 || result.b === 1} />
          <SignalPath label="A XOR B into Sum XOR" active={result.axorb === 1} />
          <SignalPath label="carry terms into OR" active={result.aandb === 1 || result.cinAndAxorb === 1} />
        </div>

        <div className="adder-equation-panel" aria-label="Current full adder equations">
          <span>Current equations</span>
          <strong>{result.explanation.sumEquation}</strong>
          <strong>{result.explanation.carryEquation}</strong>
          <em>{result.explanation.summary}</em>
        </div>
      </div>

      <aside className="lesson-panel">
        <p>
          A full adder is the building block of binary addition. It adds two input bits plus a
          carry-in bit. It outputs one sum bit and one carry-out bit. Larger adders connect the
          Carry Out of one bit to the Carry In of the next bit.
        </p>

        <div className="not-equation" aria-label="Full adder result">
          <span>Full adder output</span>
          <strong>Sum = {result.sum}</strong>
          <strong>Carry Out = {result.carryOut}</strong>
        </div>

        <div className="state-cards" aria-label="Current full adder signals">
          <StatusCard label="A" value={String(result.a)} active={result.a === 1} />
          <StatusCard label="B" value={String(result.b)} active={result.b === 1} />
          <StatusCard label="Carry In" value={String(result.carryIn)} active={result.carryIn === 1} />
          <StatusCard label="A XOR B" value={String(result.axorb)} active={result.axorb === 1} />
          <StatusCard label="A AND B" value={String(result.aandb)} active={result.aandb === 1} />
          <StatusCard label="Cin AND (A XOR B)" value={String(result.cinAndAxorb)} active={result.cinAndAxorb === 1} />
          <StatusCard label="Sum" value={String(result.sum)} active={result.sum === 1} />
          <StatusCard label="Carry Out" value={String(result.carryOut)} active={result.carryOut === 1} />
        </div>

        <div className="full-adder-truth-table" aria-label="Full adder truth table">
          <span>Truth table</span>
          <div className="full-adder-truth-header">
            <strong>A</strong>
            <strong>B</strong>
            <strong>Cin</strong>
            <strong>Sum</strong>
            <strong>Cout</strong>
          </div>
          {truthTableRows.map((row) => {
            const rowResult = simulateFullAdder(row);
            const active =
              row.a === result.a && row.b === result.b && row.carryIn === result.carryIn;

            return (
              <div
                key={`${row.a}-${row.b}-${row.carryIn}`}
                className={`full-adder-truth-row ${active ? 'active' : ''}`}
              >
                <span>{row.a}</span>
                <span>{row.b}</span>
                <span>{row.carryIn}</span>
                <strong>{rowResult.sum}</strong>
                <strong>{rowResult.carryOut}</strong>
              </div>
            );
          })}
        </div>

        <div className="full-adder-hierarchy">
          <span>Built from</span>
          <strong>XOR gates, AND gates, and an OR gate</strong>
          <span>Becomes part of</span>
          <strong>4-bit ripple-carry adder, 8-bit ripple-carry adder, ALU ADD internals</strong>
        </div>
      </aside>
    </section>
  );
}

function BitNode({ label, value, output = false }: { label: string; value: Signal; output?: boolean }) {
  return (
    <section className={`adder-bit-node ${value === 1 ? 'active' : ''} ${output ? 'output' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </section>
  );
}

function LogicBlock({
  className,
  label,
  detail,
  value,
  activeInputs,
}: {
  className: string;
  label: string;
  detail: string;
  value: Signal;
  activeInputs: Signal[];
}) {
  const activeInputCount = activeInputs.filter((signal) => signal === 1).length;

  return (
    <section className={`adder-logic-block ${className} ${value === 1 ? 'active' : ''}`}>
      <span>{label}</span>
      <strong>{detail}</strong>
      <em>output = {value}</em>
      <small>{activeInputCount} active input{activeInputCount === 1 ? '' : 's'}</small>
    </section>
  );
}

function SignalPath({ label, active }: { label: string; active: boolean }) {
  return (
    <div className={`adder-signal-path ${active ? 'active' : ''}`}>
      <span>{label}</span>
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
