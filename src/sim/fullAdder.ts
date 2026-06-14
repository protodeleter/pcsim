import { andSignal, isBinarySignal, type Signal } from './signal';

export interface FullAdderInput {
  a: Signal;
  b: Signal;
  carryIn: Signal;
}

export interface FullAdderExplanation {
  sumEquation: string;
  carryEquation: string;
  summary: string;
  carryOutRole: string;
}

export interface FullAdderResult {
  a: Signal;
  b: Signal;
  carryIn: Signal;
  sum: Signal;
  carryOut: Signal;
  axorb: Signal;
  aandb: Signal;
  cinAndAxorb: Signal;
  explanation: FullAdderExplanation;
}

export function simulateFullAdder({ a, b, carryIn }: FullAdderInput): FullAdderResult {
  const axorb = xorSignal(a, b);
  const sum = xorSignal(axorb, carryIn);
  const aandb = andSignal(a, b);
  const cinAndAxorb = andSignal(carryIn, axorb);
  const carryOut = orSignal(aandb, cinAndAxorb);

  return {
    a,
    b,
    carryIn,
    sum,
    carryOut,
    axorb,
    aandb,
    cinAndAxorb,
    explanation: {
      sumEquation: 'Sum = A XOR B XOR Cin',
      carryEquation: 'Cout = (A AND B) OR (Cin AND (A XOR B))',
      summary:
        `Inputs A=${a}, B=${b}, Cin=${carryIn} produce Sum=${sum} and Cout=${carryOut}.`,
      carryOutRole:
        'Carry Out becomes Carry In for the next bit in a larger ripple-carry adder.',
    },
  };
}

function xorSignal(inputA: Signal, inputB: Signal): Signal {
  if (!isBinarySignal(inputA) || !isBinarySignal(inputB)) return 'X';
  return inputA === inputB ? 0 : 1;
}

function orSignal(inputA: Signal, inputB: Signal): Signal {
  if (inputA === 1 || inputB === 1) return 1;
  if (inputA === 0 && inputB === 0) return 0;
  return 'X';
}
