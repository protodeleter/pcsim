import {
  bitsToRegisterBigInt,
  bitsToRegisterDecimalString,
  formatRegisterBinaryGrouped,
  type RegisterNumericValue,
} from './multiBitRegister';
import {
  formatWord32Hex,
  numberToWord32,
  type Word32Bits,
} from './thirtyTwoBitRegister';

export type AluOperation = 'ADD' | 'SUB' | 'AND' | 'OR';

export interface AluResult {
  operation: AluOperation;
  a: Word32Bits;
  b: Word32Bits;
  result: Word32Bits;
  aDecimal: string;
  bDecimal: string;
  resultDecimal: string;
  resultBinary: string;
  resultHex: string;
  zeroFlag: boolean;
  carryOverflow: 'not modeled yet';
  description: string;
}

const UINT32_MODULUS = 1n << 32n;

export function simulateAlu({
  a,
  b,
  operation,
}: {
  a: RegisterNumericValue;
  b: RegisterNumericValue;
  operation: AluOperation;
}): AluResult {
  const aBits = numberToWord32(a);
  const bBits = numberToWord32(b);
  const aValue = wordToBigInt(aBits);
  const bValue = wordToBigInt(bBits);
  const result =
    operation === 'AND' || operation === 'OR'
      ? simulateLogicOperation(aBits, bBits, operation)
      : numberToWord32(modUint32(operation === 'ADD' ? aValue + bValue : aValue - bValue));
  const resultDecimal = bitsToRegisterDecimalString(result);

  return {
    operation,
    a: aBits,
    b: bBits,
    result,
    aDecimal: bitsToRegisterDecimalString(aBits),
    bDecimal: bitsToRegisterDecimalString(bBits),
    resultDecimal,
    resultBinary: formatRegisterBinaryGrouped(result, 8),
    resultHex: formatWord32Hex(result),
    zeroFlag: resultDecimal === '0',
    carryOverflow: 'not modeled yet',
    description: getOperationDescription(operation),
  };
}

function simulateLogicOperation(
  aBits: Word32Bits,
  bBits: Word32Bits,
  operation: Extract<AluOperation, 'AND' | 'OR'>,
): Word32Bits {
  return aBits.map((bit, index) => {
    const otherBit = bBits[index];

    if (operation === 'AND') {
      return bit === 1 && otherBit === 1 ? 1 : 0;
    }

    return bit === 1 || otherBit === 1 ? 1 : 0;
  }) as Word32Bits;
}

function wordToBigInt(bits: Word32Bits): bigint {
  const value = bitsToRegisterBigInt(bits);
  return value === 'X' ? 0n : value;
}

function modUint32(value: bigint) {
  return ((value % UINT32_MODULUS) + UINT32_MODULUS) % UINT32_MODULUS;
}

function getOperationDescription(operation: AluOperation) {
  if (operation === 'ADD') return 'A + B, wrapped to unsigned 32 bits';
  if (operation === 'SUB') return 'A - B, wrapped to unsigned 32 bits';
  if (operation === 'AND') return 'bitwise A AND B';
  return 'bitwise A OR B';
}
