import { simulateFullAdder, type FullAdderResult } from './fullAdder';
import { signalToBit, type BinarySignal, type Signal } from './signal';

export type AdderNumericValue = bigint | number | string;

export interface RippleCarryAdderInput {
  width: number;
  a: AdderNumericValue;
  b: AdderNumericValue;
  carryIn: BinarySignal;
}

export interface RippleCarryAdder4Input {
  a: AdderNumericValue;
  b: AdderNumericValue;
  carryIn: BinarySignal;
}

export interface RippleCarryAdder8Input {
  a: AdderNumericValue;
  b: AdderNumericValue;
  carryIn: BinarySignal;
}

export interface RippleCarryAdder32Input {
  a: AdderNumericValue;
  b: AdderNumericValue;
  carryIn: BinarySignal;
}

export interface RippleCarryAdderStage {
  bitIndex: number;
  a: Signal;
  b: Signal;
  carryIn: Signal;
  sum: Signal;
  carryOut: Signal;
  axorb: Signal;
  aandb: Signal;
  cinAndAxorb: Signal;
}

export interface RippleCarryAdderExplanation {
  summary: string;
  carryRule: string;
  stageRule: string;
}

export interface RippleCarryAdderResult {
  width: number;
  maxInput: number;
  maxInputDecimal: string;
  a: number;
  b: number;
  aDecimal: string;
  bDecimal: string;
  aBits: Signal[];
  bBits: Signal[];
  carryIn: BinarySignal;
  stages: RippleCarryAdderStage[];
  sumBits: Signal[];
  sumValue: number;
  sumDecimal: string;
  finalCarryOut: Signal;
  fullResultValue: string | 'X';
  aBinary: string;
  bBinary: string;
  sumBinary: string;
  fullResultBinary: string;
  aBinaryGrouped: string;
  bBinaryGrouped: string;
  sumBinaryGrouped: string;
  fullResultBinaryGrouped: string;
  sumHex: string;
  sumHexPrefixed: string;
  carryChain: Signal[];
  explanation: RippleCarryAdderExplanation;
}

export type RippleCarryAdder4Result = RippleCarryAdderResult;
export type RippleCarryAdder8Result = RippleCarryAdderResult;
export type RippleCarryAdder32Result = RippleCarryAdderResult;

export function simulateRippleCarryAdder({
  width,
  a,
  b,
  carryIn,
}: RippleCarryAdderInput): RippleCarryAdderResult {
  const safeWidth = normalizeAdderWidth(width);
  const maxInputBigInt = getMaxInputForWidth(safeWidth);
  const safeABigInt = clampUnsignedToWidth(a, safeWidth);
  const safeBBigInt = clampUnsignedToWidth(b, safeWidth);
  const aBits = numberToAdderBits(safeABigInt, safeWidth);
  const bBits = numberToAdderBits(safeBBigInt, safeWidth);
  const stages: RippleCarryAdderStage[] = [];
  const sumBitsLsbFirst: Signal[] = [];
  const carryChain: Signal[] = [carryIn];
  let nextCarry: Signal = carryIn;

  for (let bitIndex = 0; bitIndex < safeWidth; bitIndex += 1) {
    const aBit = aBits[safeWidth - 1 - bitIndex];
    const bBit = bBits[safeWidth - 1 - bitIndex];
    const stage = toRippleStage(
      bitIndex,
      simulateFullAdder({
        a: aBit,
        b: bBit,
        carryIn: nextCarry,
      }),
    );

    stages.push(stage);
    sumBitsLsbFirst.push(stage.sum);
    nextCarry = stage.carryOut;
    carryChain.push(nextCarry);
  }

  const sumBits = [...sumBitsLsbFirst].reverse();
  const sumBigInt = bitsToBigInt(sumBits);
  const finalCarryOut = nextCarry;
  const fullResultBigInt =
    sumBigInt === 'X' || finalCarryOut === 'X'
      ? 'X'
      : sumBigInt + BigInt(signalToBit(finalCarryOut)) * (maxInputBigInt + 1n);
  const aBinary = formatBits(aBits);
  const bBinary = formatBits(bBits);
  const sumBinary = formatBits(sumBits);
  const fullResultBinary = finalCarryOut === 'X' ? `X${sumBinary}` : `${finalCarryOut}${sumBinary}`;
  const sumDecimal = sumBigInt === 'X' ? 'X' : sumBigInt.toString(10);
  const fullResultValue = fullResultBigInt === 'X' ? 'X' : fullResultBigInt.toString(10);

  return {
    width: safeWidth,
    maxInput: Number(maxInputBigInt),
    maxInputDecimal: maxInputBigInt.toString(10),
    a: Number(safeABigInt),
    b: Number(safeBBigInt),
    aDecimal: safeABigInt.toString(10),
    bDecimal: safeBBigInt.toString(10),
    aBits,
    bBits,
    carryIn,
    stages,
    sumBits,
    sumValue: sumBigInt === 'X' ? 0 : Number(sumBigInt),
    sumDecimal,
    finalCarryOut,
    fullResultValue,
    aBinary,
    bBinary,
    sumBinary,
    fullResultBinary,
    aBinaryGrouped: formatBinaryGrouped(aBits),
    bBinaryGrouped: formatBinaryGrouped(bBits),
    sumBinaryGrouped: formatBinaryGrouped(sumBits),
    fullResultBinaryGrouped: formatFullResultBinaryGrouped(finalCarryOut, sumBits),
    sumHex: formatHex(sumBits),
    sumHexPrefixed: `0x${formatHex(sumBits)}`,
    carryChain,
    explanation: {
      summary:
        `A=${aBinary} plus B=${bBinary} with Cin=${carryIn} produces Sum=${sumBinary} and Cout=${finalCarryOut}.`,
      carryRule:
        'Each full adder produces a carry-out, and that carry becomes the carry-in for the next higher bit.',
      stageRule:
        `FA0 handles bit 0 first; FA1 through FA${safeWidth - 1} receive the carry as it ripples upward.`,
    },
  };
}

export function simulateRippleCarryAdder4(input: RippleCarryAdder4Input): RippleCarryAdder4Result {
  return simulateRippleCarryAdder({ width: 4, ...input });
}

export function simulateRippleCarryAdder8(input: RippleCarryAdder8Input): RippleCarryAdder8Result {
  return simulateRippleCarryAdder({ width: 8, ...input });
}

export function simulateRippleCarryAdder32(input: RippleCarryAdder32Input): RippleCarryAdder32Result {
  return simulateRippleCarryAdder({ width: 32, ...input });
}

export function clampNibble(value: AdderNumericValue): number {
  return Number(clampUnsignedToWidth(value, 4));
}

export function clampByte(value: AdderNumericValue): number {
  return Number(clampUnsignedToWidth(value, 8));
}

export function clampWord32(value: AdderNumericValue): number {
  return Number(clampUnsignedToWidth(value, 32));
}

export function numberToNibbleBits(value: AdderNumericValue): Signal[] {
  return numberToAdderBits(value, 4);
}

export function numberToByteBits(value: AdderNumericValue): Signal[] {
  return numberToAdderBits(value, 8);
}

export function numberToWord32Bits(value: AdderNumericValue): Signal[] {
  return numberToAdderBits(value, 32);
}

export function formatNibble(value: AdderNumericValue): string {
  return formatBits(numberToNibbleBits(value));
}

export function formatByte(value: AdderNumericValue): string {
  return formatBits(numberToByteBits(value));
}

export function formatWord32(value: AdderNumericValue): string {
  return formatBits(numberToWord32Bits(value));
}

export function formatBinaryGrouped(bits: Signal[], groupSize = 8): string {
  const binary = formatBits(bits);
  const groups: string[] = [];

  for (let index = 0; index < binary.length; index += groupSize) {
    groups.push(binary.slice(index, index + groupSize));
  }

  return groups.join(' ');
}

function toRippleStage(bitIndex: number, fullAdder: FullAdderResult): RippleCarryAdderStage {
  return {
    bitIndex,
    a: fullAdder.a,
    b: fullAdder.b,
    carryIn: fullAdder.carryIn,
    sum: fullAdder.sum,
    carryOut: fullAdder.carryOut,
    axorb: fullAdder.axorb,
    aandb: fullAdder.aandb,
    cinAndAxorb: fullAdder.cinAndAxorb,
  };
}

function numberToAdderBits(value: AdderNumericValue, width: number): Signal[] {
  const safeWidth = normalizeAdderWidth(width);
  const safeValue = clampUnsignedToWidth(value, safeWidth);

  return Array.from({ length: safeWidth }, (_, index) => {
    const bitPosition = BigInt(safeWidth - index - 1);
    return ((safeValue >> bitPosition) & 1n) === 1n ? 1 : 0;
  });
}

function bitsToBigInt(bits: Signal[]): bigint | 'X' {
  if (bits.includes('X')) return 'X';
  return bits.reduce<bigint>((value, bit) => value * 2n + BigInt(signalToBit(bit)), 0n);
}

function formatBits(bits: Signal[]): string {
  return bits.join('');
}

function formatFullResultBinaryGrouped(finalCarryOut: Signal, sumBits: Signal[]): string {
  const groupedSum = formatBinaryGrouped(sumBits);
  return finalCarryOut === 'X' ? `X ${groupedSum}` : `${finalCarryOut} ${groupedSum}`;
}

function formatHex(bits: Signal[]): string {
  const value = bitsToBigInt(bits);
  if (value === 'X') return 'X';

  return value.toString(16).toUpperCase().padStart(Math.ceil(bits.length / 4), '0');
}

function normalizeAdderWidth(width: number): number {
  if (!Number.isFinite(width)) return 1;
  return Math.max(1, Math.min(32, Math.trunc(width)));
}

function clampUnsignedToWidth(value: AdderNumericValue, width: number): bigint {
  const maxInput = getMaxInputForWidth(width);
  const rawValue = parseAdderValue(value);

  if (rawValue < 0n) return 0n;
  if (rawValue > maxInput) return maxInput;
  return rawValue;
}

function getMaxInputForWidth(width: number): bigint {
  return (1n << BigInt(normalizeAdderWidth(width))) - 1n;
}

function parseAdderValue(value: AdderNumericValue): bigint {
  if (typeof value === 'bigint') return value;

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0n;
    return BigInt(Math.trunc(value));
  }

  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return 0n;
  return BigInt(trimmed);
}
