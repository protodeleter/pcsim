import { simulateAlu, type AluResult } from './alu';
import {
  simulateRippleCarryAdder32,
  type AdderNumericValue,
  type RippleCarryAdder32Result,
} from './rippleCarryAdder';
import type { BinarySignal } from './signal';

export interface AluAddInternalsInput {
  a: AdderNumericValue;
  b: AdderNumericValue;
  carryIn: BinarySignal;
}

export interface AluAddInternalsExplanation {
  summary: string;
  carryRule: string;
  comparison: string;
  caveat: string;
}

export interface AluAddInternalsResult {
  aluOperation: 'ADD';
  a: string;
  b: string;
  carryIn: BinarySignal;
  adderResult: RippleCarryAdder32Result;
  aluResult: AluResult;
  result32: string;
  finalCarryOut: RippleCarryAdder32Result['finalCarryOut'];
  fullResultValue: string | 'X';
  zeroFlag: boolean;
  hexResult: string;
  binaryResult: string;
  explanation: AluAddInternalsExplanation;
}

export function simulateAluAddInternals({
  a,
  b,
  carryIn,
}: AluAddInternalsInput): AluAddInternalsResult {
  const adderResult = simulateRippleCarryAdder32({ a, b, carryIn });
  const aluResult = simulateAlu({
    a: adderResult.aDecimal,
    b: adderResult.bDecimal,
    operation: 'ADD',
  });
  const zeroFlag = adderResult.sumDecimal === '0';

  return {
    aluOperation: 'ADD',
    a: adderResult.aDecimal,
    b: adderResult.bDecimal,
    carryIn,
    adderResult,
    aluResult,
    result32: adderResult.sumDecimal,
    finalCarryOut: adderResult.finalCarryOut,
    fullResultValue: adderResult.fullResultValue,
    zeroFlag,
    hexResult: adderResult.sumHexPrefixed,
    binaryResult: adderResult.sumBinaryGrouped,
    explanation: {
      summary:
        'The ALU ADD operation uses an internal 32-bit adder. In this simplified model, the ADD path is implemented as a 32-bit ripple-carry adder.',
      carryRule:
        'Each bit is handled by one full adder, and carry-out ripples into the next bit.',
      comparison:
        'The high-level ALU ADD result is shown beside the expanded adder path so the visual remains tied to the simulator core.',
      caveat:
        'Real modern CPUs often use faster adder designs, but ripple-carry is shown here because it is the clearest foundation.',
    },
  };
}
