import {
  bitsToRegisterDecimalString,
  formatRegisterBinaryGrouped,
  simulateRegister,
  type RegisterNumericValue,
} from './multiBitRegister';
import { type Signal } from './signal';
import {
  formatWord32Hex,
  MAX_UINT32,
  numberToWord32,
  type Word32Bits,
} from './thirtyTwoBitRegister';

export type RegisterFileIndex = 0 | 1 | 2 | 3;
export type RegisterFilePhase = 'prepared' | 'read-selected' | 'write-selected' | 'edge';

export interface RegisterFileState {
  registers: [Word32Bits, Word32Bits, Word32Bits, Word32Bits];
  readIndexA: RegisterFileIndex;
  readIndexB: RegisterFileIndex;
  writeIndex: RegisterFileIndex;
  writeData: Word32Bits;
  writeEnable: Signal;
  tickId: number;
  changedRegister: RegisterFileIndex | null;
  writtenRegister: RegisterFileIndex | null;
  oldValue: Word32Bits;
  newValue: Word32Bits;
  phase: RegisterFilePhase;
  message: string;
}

export interface RegisterFileValueView {
  bits: Word32Bits;
  binary: string;
  decimal: string;
  hex: string;
}

export interface RegisterFileSlotView extends RegisterFileValueView {
  index: RegisterFileIndex;
  name: string;
  selectedReadA: boolean;
  selectedReadB: boolean;
  selectedWrite: boolean;
  changed: boolean;
  written: boolean;
}

const zeroWord = () => numberToWord32(0);

export const initialRegisterFileState: RegisterFileState = {
  registers: [zeroWord(), zeroWord(), zeroWord(), zeroWord()],
  readIndexA: 0,
  readIndexB: 1,
  writeIndex: 0,
  writeData: zeroWord(),
  writeEnable: 0,
  tickId: 0,
  changedRegister: null,
  writtenRegister: null,
  oldValue: zeroWord(),
  newValue: zeroWord(),
  phase: 'prepared',
  message:
    'All four 32-bit registers start at 0. Read ports show selected registers immediately; writes wait for a clock edge.',
};

export function setRegisterFileReadIndexA(
  current: RegisterFileState,
  nextIndex: number,
): RegisterFileState {
  const readIndexA = toRegisterFileIndex(nextIndex);

  return {
    ...current,
    readIndexA,
    phase: 'read-selected',
    message: `Read Port A now selects R${readIndexA}, so Read Data A updates immediately.`,
  };
}

export function setRegisterFileReadIndexB(
  current: RegisterFileState,
  nextIndex: number,
): RegisterFileState {
  const readIndexB = toRegisterFileIndex(nextIndex);

  return {
    ...current,
    readIndexB,
    phase: 'read-selected',
    message: `Read Port B now selects R${readIndexB}, so Read Data B updates immediately.`,
  };
}

export function setRegisterFileWriteIndex(
  current: RegisterFileState,
  nextIndex: number,
): RegisterFileState {
  const writeIndex = toRegisterFileIndex(nextIndex);

  return {
    ...current,
    writeIndex,
    phase: 'write-selected',
    message:
      current.writeEnable === 1
        ? `Write Port targets R${writeIndex}. The next clock edge can store Write Data there.`
        : `Write Port targets R${writeIndex}, but Write Enable is 0 so the next clock edge is blocked.`,
  };
}

export function setRegisterFileWriteData(
  current: RegisterFileState,
  nextValue: RegisterNumericValue,
): RegisterFileState {
  const writeData = numberToWord32(nextValue);

  return {
    ...current,
    writeData,
    phase: 'write-selected',
    message:
      current.writeEnable === 1
        ? `Write Data is ${bitsToRegisterDecimalString(writeData)} and will be stored in R${current.writeIndex} on the next clock edge.`
        : `Write Data is ${bitsToRegisterDecimalString(writeData)}, but Write Enable is 0 so no register will change on the next clock edge.`,
  };
}

export function setRegisterFileWriteEnable(
  current: RegisterFileState,
  nextWriteEnable: Signal,
): RegisterFileState {
  return {
    ...current,
    writeEnable: nextWriteEnable,
    phase: 'write-selected',
    message:
      nextWriteEnable === 1
        ? `Write Enable is 1: the next clock edge writes Write Data into R${current.writeIndex}.`
        : 'Write Enable is 0: the next clock edge is blocked and all registers hold their values.',
  };
}

export function clockRegisterFileRisingEdge(current: RegisterFileState): RegisterFileState {
  const oldValue = current.registers[current.writeIndex];
  const writeResult = simulateRegister({
    width: 32,
    inputValue: bitsToRegisterDecimalString(current.writeData),
    previousValue: bitsToRegisterDecimalString(oldValue),
    writeEnable: current.writeEnable,
    clockEdge: true,
  });
  const newValue = writeResult.outputBits as Word32Bits;
  const nextRegisters = [...current.registers] as RegisterFileState['registers'];
  const changed = wordToBinary(oldValue) !== wordToBinary(newValue);

  if (current.writeEnable === 1) {
    nextRegisters[current.writeIndex] = newValue;
  }

  return {
    ...current,
    registers: nextRegisters,
    tickId: current.tickId + 1,
    changedRegister: current.writeEnable === 1 && changed ? current.writeIndex : null,
    writtenRegister: current.writeEnable === 1 ? current.writeIndex : null,
    oldValue,
    newValue: current.writeEnable === 1 ? newValue : oldValue,
    phase: 'edge',
    message:
      current.writeEnable === 1
        ? `Clock edge wrote R${current.writeIndex}: ${formatWord32Hex(oldValue)} -> ${formatWord32Hex(newValue)}.`
        : 'Write blocked: Write Enable is 0, so the clock edge did not change any register.',
  };
}

export function getRegisterFileSignals(state: RegisterFileState) {
  const slots = state.registers.map((bits, index) => {
    const registerIndex = toRegisterFileIndex(index);

    return {
      ...formatRegisterFileValue(bits),
      index: registerIndex,
      name: `R${registerIndex}`,
      selectedReadA: state.readIndexA === registerIndex,
      selectedReadB: state.readIndexB === registerIndex,
      selectedWrite: state.writeIndex === registerIndex,
      changed: state.changedRegister === registerIndex,
      written: state.writtenRegister === registerIndex,
    };
  }) as [
    RegisterFileSlotView,
    RegisterFileSlotView,
    RegisterFileSlotView,
    RegisterFileSlotView,
  ];
  const readDataA = formatRegisterFileValue(state.registers[state.readIndexA]);
  const readDataB = formatRegisterFileValue(state.registers[state.readIndexB]);
  const writeData = formatRegisterFileValue(state.writeData);
  const oldValue = formatRegisterFileValue(state.oldValue);
  const newValue = formatRegisterFileValue(state.newValue);

  return {
    slots,
    readDataA,
    readDataB,
    writeData,
    oldValue,
    newValue,
    readRegisterA: `R${state.readIndexA}`,
    readRegisterB: `R${state.readIndexB}`,
    writeRegister: `R${state.writeIndex}`,
    writeMode: state.writeEnable === 1,
    edgeActive: state.phase === 'edge',
    writeBlocked: state.phase === 'edge' && state.writeEnable === 0,
    writePulsed: state.phase === 'edge' && state.writeEnable === 1,
    changedOnLastTick: state.changedRegister !== null,
  };
}

export function formatRegisterFileValue(bits: Word32Bits): RegisterFileValueView {
  return {
    bits,
    binary: formatRegisterBinaryGrouped(bits, 8),
    decimal: bitsToRegisterDecimalString(bits),
    hex: formatWord32Hex(bits),
  };
}

export function clampRegisterFileWriteValue(value: RegisterNumericValue): string {
  const rawValue = parseUnsignedDecimal(value);
  if (rawValue > BigInt(MAX_UINT32)) return String(MAX_UINT32);
  return rawValue.toString(10);
}

function toRegisterFileIndex(index: number): RegisterFileIndex {
  const rounded = Math.trunc(index);
  if (rounded <= 0) return 0;
  if (rounded === 1) return 1;
  if (rounded === 2) return 2;
  return 3;
}

function wordToBinary(bits: Word32Bits) {
  return bits.join('');
}

function parseUnsignedDecimal(value: RegisterNumericValue): bigint {
  if (typeof value === 'bigint') return value < 0n ? 0n : value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0n;
    return BigInt(Math.max(0, Math.trunc(value)));
  }

  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return 0n;
  return BigInt(trimmed);
}
