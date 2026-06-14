import {
  clockRegisterCellRisingEdge,
  selectRegisterMux,
  type RegisterCellState,
} from './registerCell';
import { invertSignal, signalToBit, type Signal } from './signal';

export type MultiBitRegisterPhase = 'prepared' | 'write-selected' | 'hold-selected' | 'edge';

export interface MultiBitRegisterState {
  width: number;
  d: Signal[];
  writeEnable: Signal;
  q: Signal[];
  tickId: number;
  oldQ: Signal[];
  newQ: Signal[];
  phase: MultiBitRegisterPhase;
  message: string;
}

export interface SimulateRegisterArgs {
  width: number;
  inputValue: RegisterNumericValue;
  previousValue: RegisterNumericValue;
  writeEnable: Signal;
  clockEdge: boolean;
}

export type RegisterNumericValue = bigint | number | string;

export function createInitialMultiBitRegisterState(width: number): MultiBitRegisterState {
  const safeWidth = normalizeWidth(width);
  const zeros = Array<Signal>(safeWidth).fill(0);

  return {
    width: safeWidth,
    d: [...zeros],
    writeEnable: 0,
    q: [...zeros],
    tickId: 0,
    oldQ: [...zeros],
    newQ: [...zeros],
    phase: 'prepared',
    message:
      `Write Enable is 0, so every 1-bit cell selects its own Q feedback and the ${safeWidth}-bit value holds.`,
  };
}

export function numberToRegisterBits(value: RegisterNumericValue, width: number): Signal[] {
  const safeWidth = normalizeWidth(width);
  const boundedValue = clampRegisterValue(value, safeWidth);

  return Array.from({ length: safeWidth }, (_, index) => {
    const bitPosition = BigInt(safeWidth - index - 1);
    return ((boundedValue >> bitPosition) & 1n) === 1n ? 1 : 0;
  });
}

export function bitsToRegisterNumber(bits: Signal[]): number | 'X' {
  const value = bitsToRegisterBigInt(bits);
  return value === 'X' ? 'X' : Number(value);
}

export function bitsToRegisterBigInt(bits: Signal[]): bigint | 'X' {
  if (bits.includes('X')) {
    return 'X';
  }

  return bits.reduce<bigint>((value, bit) => value * 2n + BigInt(signalToBit(bit)), 0n);
}

export function bitsToRegisterDecimalString(bits: Signal[]): string {
  const value = bitsToRegisterBigInt(bits);
  return value === 'X' ? 'X' : value.toString(10);
}

export function formatRegisterBinary(bits: Signal[]): string {
  return bits.join('');
}

export function formatRegisterBinaryGrouped(bits: Signal[], groupSize = 8): string {
  const binary = formatRegisterBinary(bits);
  const groups: string[] = [];

  for (let index = 0; index < binary.length; index += groupSize) {
    groups.push(binary.slice(index, index + groupSize));
  }

  return groups.join(' ');
}

export function formatRegisterHex(bits: Signal[]): string {
  const value = bitsToRegisterBigInt(bits);
  if (value === 'X') return 'X';

  return value.toString(16).toUpperCase().padStart(Math.ceil(bits.length / 4), '0');
}

export function setMultiBitRegisterInput(
  current: MultiBitRegisterState,
  nextValue: RegisterNumericValue,
): MultiBitRegisterState {
  const nextD = numberToRegisterBits(nextValue, current.width);
  const binary = formatRegisterBinary(nextD);
  const rangeLabel = getRangeLabel(current.width);

  return {
    ...current,
    d: nextD,
    phase: current.writeEnable === 1 ? 'write-selected' : 'hold-selected',
    message:
      current.writeEnable === 1
        ? `D${rangeLabel} is ${binary}; all ${current.width} cells will capture it on the next clock edge.`
        : `D${rangeLabel} is ${binary}, but Write Enable is 0, so Q${rangeLabel} stays on feedback.`,
  };
}

export function setMultiBitRegisterWriteEnable(
  current: MultiBitRegisterState,
  nextWriteEnable: Signal,
): MultiBitRegisterState {
  const rangeLabel = getRangeLabel(current.width);

  return {
    ...current,
    writeEnable: nextWriteEnable,
    phase: nextWriteEnable === 1 ? 'write-selected' : 'hold-selected',
    message:
      nextWriteEnable === 1
        ? `Write Enable is 1: every cell selects external D${rangeLabel}=${formatRegisterBinary(current.d)}.`
        : `Write Enable is 0: every cell selects its old Q feedback=${formatRegisterBinary(current.q)}.`,
  };
}

export function clockMultiBitRegisterRisingEdge(
  current: MultiBitRegisterState,
): MultiBitRegisterState {
  const oldQ = [...current.q];
  const cellResults = current.d.map((bitD, index) =>
    clockRegisterCellRisingEdge(toRegisterCellState(current, bitD, current.q[index])),
  );
  const nextQ = cellResults.map((cell) => cell.q);
  const rangeLabel = getRangeLabel(current.width);

  return {
    ...current,
    q: nextQ,
    oldQ,
    newQ: nextQ,
    tickId: current.tickId + 1,
    phase: 'edge',
    message:
      current.writeEnable === 1
        ? `Clock edge stored D${rangeLabel}=${formatRegisterBinary(current.d)} into all ${current.width} cells.`
        : `Clock edge stored feedback Q${rangeLabel}=${formatRegisterBinary(nextQ)}, so the register held.`,
  };
}

export function getMultiBitRegisterSignals(state: MultiBitRegisterState) {
  const muxOutputs = state.d.map((bitD, index) =>
    selectRegisterMux(bitD, state.writeEnable, state.q[index]),
  );
  const qBar = state.q.map((bit) => invertSignal(bit));
  const changedBits = state.q.map((bit, index) => state.tickId > 0 && bit !== state.oldQ[index]);
  const edgeActive = state.phase === 'edge';
  const inputDecimal = bitsToRegisterNumber(state.d);
  const outputDecimal = bitsToRegisterNumber(state.q);
  const oldDecimal = bitsToRegisterNumber(state.oldQ);
  const newDecimal = bitsToRegisterNumber(state.newQ);

  return {
    muxOutputs,
    qBar,
    changedBits,
    writeMode: state.writeEnable === 1,
    edgeActive,
    clockPulse: (edgeActive ? 1 : 0) as Signal,
    inputBinary: formatRegisterBinary(state.d),
    outputBinary: formatRegisterBinary(state.q),
    oldBinary: formatRegisterBinary(state.oldQ),
    newBinary: formatRegisterBinary(state.newQ),
    inputBinaryGrouped: formatRegisterBinaryGrouped(state.d),
    outputBinaryGrouped: formatRegisterBinaryGrouped(state.q),
    oldBinaryGrouped: formatRegisterBinaryGrouped(state.oldQ),
    newBinaryGrouped: formatRegisterBinaryGrouped(state.newQ),
    inputDecimal,
    outputDecimal,
    oldDecimal,
    newDecimal,
    inputDecimalString: bitsToRegisterDecimalString(state.d),
    outputDecimalString: bitsToRegisterDecimalString(state.q),
    oldDecimalString: bitsToRegisterDecimalString(state.oldQ),
    newDecimalString: bitsToRegisterDecimalString(state.newQ),
    inputHex: formatRegisterHex(state.d),
    outputHex: formatRegisterHex(state.q),
    oldHex: formatRegisterHex(state.oldQ),
    newHex: formatRegisterHex(state.newQ),
    changedOnLastTick:
      state.tickId > 0 && formatRegisterBinary(state.oldQ) !== formatRegisterBinary(state.newQ),
  };
}

export function simulateRegister({
  width,
  inputValue,
  previousValue,
  writeEnable,
  clockEdge,
}: SimulateRegisterArgs) {
  const d = numberToRegisterBits(inputValue, width);
  const previousQ = numberToRegisterBits(previousValue, width);
  const selectedQ = clockEdge
    ? d.map((bitD, index) =>
        clockRegisterCellRisingEdge(
          toRegisterCellState(
            {
              ...createInitialMultiBitRegisterState(width),
              d,
              q: previousQ,
              writeEnable,
            },
            bitD,
            previousQ[index],
          ),
        ).q,
      )
    : previousQ;

  return {
    width: normalizeWidth(width),
    inputBits: d,
    previousBits: previousQ,
    outputBits: selectedQ,
    changedBits: selectedQ.map((bit, index) => bit !== previousQ[index]),
    inputBinary: formatRegisterBinary(d),
    outputBinary: formatRegisterBinary(selectedQ),
    outputDecimal: bitsToRegisterNumber(selectedQ),
    outputHex: formatRegisterHex(selectedQ),
    writeMode: writeEnable === 1,
  };
}

function toRegisterCellState(
  registerState: MultiBitRegisterState,
  d: Signal,
  q: Signal,
): RegisterCellState {
  return {
    d,
    writeEnable: registerState.writeEnable,
    q,
    tickId: registerState.tickId,
    oldQ: q,
    newQ: q,
    phase: registerState.writeEnable === 1 ? 'write-selected' : 'hold-selected',
    message: registerState.message,
  };
}

function getRangeLabel(width: number) {
  return `[${width - 1}:0]`;
}

function normalizeWidth(width: number) {
  return Math.max(1, Math.min(32, Math.trunc(width)));
}

function clampRegisterValue(value: RegisterNumericValue, width: number): bigint {
  const maxValue = (1n << BigInt(width)) - 1n;
  const rawValue = parseRegisterValue(value);

  if (rawValue < 0n) return 0n;
  if (rawValue > maxValue) return maxValue;
  return rawValue;
}

function parseRegisterValue(value: RegisterNumericValue): bigint {
  if (typeof value === 'bigint') {
    return value;
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0n;
    return BigInt(Math.trunc(value));
  }

  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    return 0n;
  }

  return BigInt(trimmed);
}
