import {
  bitsToRegisterNumber,
  clockMultiBitRegisterRisingEdge,
  createInitialMultiBitRegisterState,
  formatRegisterBinary,
  formatRegisterBinaryGrouped,
  formatRegisterHex,
  getMultiBitRegisterSignals,
  numberToRegisterBits,
  setMultiBitRegisterInput,
  setMultiBitRegisterWriteEnable,
  type MultiBitRegisterPhase,
  type MultiBitRegisterState,
  type RegisterNumericValue,
} from './multiBitRegister';
import type { Signal } from './signal';

export type Word32Bits = [
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
  Signal,
];

export type ThirtyTwoBitRegisterPhase = MultiBitRegisterPhase;

export type ThirtyTwoBitRegisterState = Omit<
  MultiBitRegisterState,
  'width' | 'd' | 'q' | 'oldQ' | 'newQ'
> & {
  width: 32;
  d: Word32Bits;
  q: Word32Bits;
  oldQ: Word32Bits;
  newQ: Word32Bits;
};

export const MAX_UINT32 = 4_294_967_295;

export const initialThirtyTwoBitRegisterState = toThirtyTwoBitRegisterState(
  createInitialMultiBitRegisterState(32),
);

export function numberToWord32(value: RegisterNumericValue): Word32Bits {
  return numberToRegisterBits(value, 32) as Word32Bits;
}

export function word32ToNumber(bits: Word32Bits): number | 'X' {
  return bitsToRegisterNumber(bits);
}

export function formatWord32Binary(bits: Word32Bits): string {
  return formatRegisterBinary(bits);
}

export function formatWord32BinaryGrouped(bits: Word32Bits): string {
  return formatRegisterBinaryGrouped(bits, 8);
}

export function formatWord32Hex(bits: Word32Bits): string {
  return formatRegisterHex(bits);
}

export function setThirtyTwoBitRegisterInput(
  current: ThirtyTwoBitRegisterState,
  nextValue: RegisterNumericValue,
): ThirtyTwoBitRegisterState {
  return toThirtyTwoBitRegisterState(setMultiBitRegisterInput(current, nextValue));
}

export function setThirtyTwoBitRegisterWriteEnable(
  current: ThirtyTwoBitRegisterState,
  nextWriteEnable: Signal,
): ThirtyTwoBitRegisterState {
  return toThirtyTwoBitRegisterState(setMultiBitRegisterWriteEnable(current, nextWriteEnable));
}

export function clockThirtyTwoBitRegisterRisingEdge(
  current: ThirtyTwoBitRegisterState,
): ThirtyTwoBitRegisterState {
  return toThirtyTwoBitRegisterState(clockMultiBitRegisterRisingEdge(current));
}

export function getThirtyTwoBitRegisterSignals(state: ThirtyTwoBitRegisterState) {
  return getMultiBitRegisterSignals(state);
}

function toThirtyTwoBitRegisterState(state: MultiBitRegisterState): ThirtyTwoBitRegisterState {
  return {
    ...state,
    width: 32,
    d: state.d as Word32Bits,
    q: state.q as Word32Bits,
    oldQ: state.oldQ as Word32Bits,
    newQ: state.newQ as Word32Bits,
  };
}
