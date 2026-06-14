export type Signal = 0 | 1 | 'X';
export type BinarySignal = 0 | 1;

export function isBinarySignal(signal: Signal): signal is BinarySignal {
  return signal === 0 || signal === 1;
}

export function invertSignal(signal: Signal): Signal {
  if (signal === 'X') return 'X';
  return signal === 1 ? 0 : 1;
}

export function andSignal(inputA: Signal, inputB: Signal): Signal {
  if (inputA === 0 || inputB === 0) return 0;
  if (inputA === 1 && inputB === 1) return 1;
  return 'X';
}

export function nandSignal(inputA: Signal, inputB: Signal): Signal {
  return invertSignal(andSignal(inputA, inputB));
}

export function signalToBit(signal: Signal, fallback: BinarySignal = 0): BinarySignal {
  return signal === 'X' ? fallback : signal;
}

export function toggleBit(signal: BinarySignal): BinarySignal {
  return signal === 1 ? 0 : 1;
}
