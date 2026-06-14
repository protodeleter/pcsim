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

export type NibbleBits = [Signal, Signal, Signal, Signal];

export type FourBitRegisterPhase = MultiBitRegisterPhase;

export type FourBitRegisterState = Omit<
  MultiBitRegisterState,
  'width' | 'd' | 'q' | 'oldQ' | 'newQ'
> & {
  width: 4;
  d: NibbleBits;
  q: NibbleBits;
  oldQ: NibbleBits;
  newQ: NibbleBits;
};

export const initialFourBitRegisterState = toFourBitRegisterState(
  createInitialMultiBitRegisterState(4),
);

export function numberToNibble(value: number): NibbleBits {
  return numberToRegisterBits(value, 4) as NibbleBits;
}

export function bitsToNumber(bits: NibbleBits): number | 'X' {
  return bitsToRegisterNumber(bits);
}

export function formatNibbleBinary(bits: NibbleBits): string {
  return formatRegisterBinary(bits);
}

export function formatNibbleHex(bits: NibbleBits): string {
  return formatRegisterHex(bits);
}

export function setFourBitRegisterInput(
  current: FourBitRegisterState,
  nextValue: number,
): FourBitRegisterState {
  return toFourBitRegisterState(setMultiBitRegisterInput(current, nextValue));
}

export function setFourBitRegisterWriteEnable(
  current: FourBitRegisterState,
  nextWriteEnable: Signal,
): FourBitRegisterState {
  return toFourBitRegisterState(setMultiBitRegisterWriteEnable(current, nextWriteEnable));
}

export function clockFourBitRegisterRisingEdge(
  current: FourBitRegisterState,
): FourBitRegisterState {
  return toFourBitRegisterState(clockMultiBitRegisterRisingEdge(current));
}

export function getFourBitRegisterSignals(state: FourBitRegisterState) {
  return getMultiBitRegisterSignals(state);
}

function toFourBitRegisterState(state: MultiBitRegisterState): FourBitRegisterState {
  return {
    ...state,
    width: 4,
    d: state.d as NibbleBits,
    q: state.q as NibbleBits,
    oldQ: state.oldQ as NibbleBits,
    newQ: state.newQ as NibbleBits,
  };
}
