import { simulateCmosInverter, simulateCmosNand } from './cmos';
import { invertSignal, nandSignal, type Signal } from './signal';

export function simulateNotGate(inputA: Signal) {
  return simulateCmosInverter(inputA);
}

export function simulateNandGate(inputA: Signal, inputB: Signal) {
  return simulateCmosNand(inputA, inputB);
}

export { invertSignal, nandSignal };
