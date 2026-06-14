import { simulateAlu, type AluResult } from './alu';
import {
  formatBinaryGrouped,
  numberToWord32Bits,
  simulateRippleCarryAdder32,
  type AdderNumericValue,
  type RippleCarryAdder32Result,
} from './rippleCarryAdder';
import type { Signal } from './signal';

export interface AluSubInternalsInput {
  a: AdderNumericValue;
  b: AdderNumericValue;
}

export interface AluSubInternalsExplanation {
  summary: string;
  twosComplementRule: string;
  unsignedRule: string;
  caveat: string;
}

export interface AluSubInternalsResult {
  aluOperation: 'SUB';
  a: string;
  b: string;
  bBits: Signal[];
  bBinary: string;
  bHex: string;
  invertedB: string;
  invertedBBits: Signal[];
  invertedBBinary: string;
  invertedBHex: string;
  carryIn: 1;
  adderResult: RippleCarryAdder32Result;
  aluResult: AluResult;
  result32: string;
  finalCarryOut: RippleCarryAdder32Result['finalCarryOut'];
  fullResultValue: string | 'X';
  zeroFlag: boolean;
  negativeFlag: boolean;
  hexResult: string;
  binaryResult: string;
  explanation: AluSubInternalsExplanation;
}

export function simulateAluSubInternals({
  a,
  b,
}: AluSubInternalsInput): AluSubInternalsResult {
  const bBits = numberToWord32Bits(b);
  const bValue = bitsToBigInt(bBits);
  const invertedBBits = bBits.map((bit) => (bit === 1 ? 0 : 1)) as Signal[];
  const invertedBValue = bitsToBigInt(invertedBBits);
  const invertedB = invertedBValue.toString(10);
  const adderResult = simulateRippleCarryAdder32({
    a,
    b: invertedB,
    carryIn: 1,
  });
  const aluResult = simulateAlu({
    a: adderResult.aDecimal,
    b: bValue.toString(10),
    operation: 'SUB',
  });
  const zeroFlag = adderResult.sumDecimal === '0';
  const negativeFlag = adderResult.sumBits[0] === 1;

  return {
    aluOperation: 'SUB',
    a: adderResult.aDecimal,
    b: bValue.toString(10),
    bBits,
    bBinary: formatBinaryGrouped(bBits),
    bHex: formatHex(bBits),
    invertedB,
    invertedBBits,
    invertedBBinary: formatBinaryGrouped(invertedBBits),
    invertedBHex: formatHex(invertedBBits),
    carryIn: 1,
    adderResult,
    aluResult,
    result32: adderResult.sumDecimal,
    finalCarryOut: adderResult.finalCarryOut,
    fullResultValue: adderResult.fullResultValue,
    zeroFlag,
    negativeFlag,
    hexResult: adderResult.sumHexPrefixed,
    binaryResult: adderResult.sumBinaryGrouped,
    explanation: {
      summary:
        "The ALU SUB operation can reuse the ADD hardware. To compute A - B, the ALU inverts B and adds 1.",
      twosComplementRule:
        "This creates the two's complement of B, so A - B becomes A + NOT(B) + 1.",
      unsignedRule:
        'The result is shown as an unsigned 32-bit value. If bit 31 is 1, the negative flag is set.',
      caveat: 'Signed interpretation is not fully modeled yet.',
    },
  };
}

function bitsToBigInt(bits: Signal[]): bigint {
  return bits.reduce<bigint>((value, bit) => value * 2n + BigInt(bit === 1 ? 1 : 0), 0n);
}

function formatHex(bits: Signal[]) {
  return bitsToBigInt(bits).toString(16).toUpperCase().padStart(8, '0');
}
