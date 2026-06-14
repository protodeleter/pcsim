import {
  bitsToRegisterNumber,
  clockMultiBitRegisterRisingEdge,
  createInitialMultiBitRegisterState,
  formatRegisterBinary,
  formatRegisterHex,
  getMultiBitRegisterSignals,
  numberToRegisterBits,
  setMultiBitRegisterInput,
  setMultiBitRegisterWriteEnable,
  type MultiBitRegisterPhase,
  type MultiBitRegisterState,
} from './multiBitRegister';
import type { Signal } from './signal';

export type ByteBits = [Signal, Signal, Signal, Signal, Signal, Signal, Signal, Signal];

export type EightBitRegisterPhase = MultiBitRegisterPhase;

export type EightBitRegisterState = Omit<
  MultiBitRegisterState,
  'width' | 'd' | 'q' | 'oldQ' | 'newQ'
> & {
  width: 8;
  d: ByteBits;
  q: ByteBits;
  oldQ: ByteBits;
  newQ: ByteBits;
};

export const initialEightBitRegisterState = toEightBitRegisterState(
  createInitialMultiBitRegisterState(8),
);

export function numberToByte(value: number): ByteBits {
  return numberToRegisterBits(value, 8) as ByteBits;
}

export function byteToNumber(bits: ByteBits): number | 'X' {
  return bitsToRegisterNumber(bits);
}

export function formatByteBinary(bits: ByteBits): string {
  return formatRegisterBinary(bits);
}

export function formatByteHex(bits: ByteBits): string {
  return formatRegisterHex(bits);
}

export function setEightBitRegisterInput(
  current: EightBitRegisterState,
  nextValue: number,
): EightBitRegisterState {
  return toEightBitRegisterState(setMultiBitRegisterInput(current, nextValue));
}

export function setEightBitRegisterWriteEnable(
  current: EightBitRegisterState,
  nextWriteEnable: Signal,
): EightBitRegisterState {
  return toEightBitRegisterState(setMultiBitRegisterWriteEnable(current, nextWriteEnable));
}

export function clockEightBitRegisterRisingEdge(
  current: EightBitRegisterState,
): EightBitRegisterState {
  return toEightBitRegisterState(clockMultiBitRegisterRisingEdge(current));
}

export function getEightBitRegisterSignals(state: EightBitRegisterState) {
  return getMultiBitRegisterSignals(state);
}

function toEightBitRegisterState(state: MultiBitRegisterState): EightBitRegisterState {
  return {
    ...state,
    width: 8,
    d: state.d as ByteBits,
    q: state.q as ByteBits,
    oldQ: state.oldQ as ByteBits,
    newQ: state.newQ as ByteBits,
  };
}
