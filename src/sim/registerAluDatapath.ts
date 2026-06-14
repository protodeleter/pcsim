import { simulateAlu, type AluOperation } from './alu';
import {
  getRegisterFileSignals,
  initialRegisterFileState,
  setRegisterFileReadIndexA,
  setRegisterFileReadIndexB,
  setRegisterFileWriteData,
  setRegisterFileWriteEnable,
  setRegisterFileWriteIndex,
  clockRegisterFileRisingEdge,
  type RegisterFileIndex,
  type RegisterFileState,
} from './registerFile';
import { type Signal } from './signal';
import { numberToWord32 } from './thirtyTwoBitRegister';
import type { RegisterNumericValue } from './multiBitRegister';

export type RegisterAluDatapathPhase =
  | 'prepared'
  | 'read-selected'
  | 'operation-selected'
  | 'destination-selected'
  | 'quick-setup'
  | 'edge';

export interface RegisterAluDatapathState {
  registerFile: RegisterFileState;
  operation: AluOperation;
  phase: RegisterAluDatapathPhase;
  message: string;
}

export const initialRegisterAluDatapathState: RegisterAluDatapathState = {
  registerFile: {
    ...initialRegisterFileState,
    readIndexA: 1,
    readIndexB: 2,
    writeIndex: 3,
    message:
      'Read A selects R1, Read B selects R2, and the ALU result can write back to R3 on a clock edge.',
  },
  operation: 'ADD',
  phase: 'prepared',
  message:
    'The register file read ports feed the ALU. The ALU result waits on the write-back path until a clock edge with Write Enable = 1.',
};

export function setRegisterAluReadIndexA(
  current: RegisterAluDatapathState,
  nextIndex: number,
): RegisterAluDatapathState {
  const registerFile = setRegisterFileReadIndexA(current.registerFile, nextIndex);

  return {
    ...current,
    registerFile,
    phase: 'read-selected',
    message: `Read Port A now feeds ${getRegisterName(registerFile.readIndexA)} into ALU input A.`,
  };
}

export function setRegisterAluReadIndexB(
  current: RegisterAluDatapathState,
  nextIndex: number,
): RegisterAluDatapathState {
  const registerFile = setRegisterFileReadIndexB(current.registerFile, nextIndex);

  return {
    ...current,
    registerFile,
    phase: 'read-selected',
    message: `Read Port B now feeds ${getRegisterName(registerFile.readIndexB)} into ALU input B.`,
  };
}

export function setRegisterAluOperation(
  current: RegisterAluDatapathState,
  operation: AluOperation,
): RegisterAluDatapathState {
  return {
    ...current,
    operation,
    phase: 'operation-selected',
    message: `The ALU operation is ${operation}; the result updates immediately from the selected read ports.`,
  };
}

export function setRegisterAluDestination(
  current: RegisterAluDatapathState,
  nextIndex: number,
): RegisterAluDatapathState {
  const registerFile = setRegisterFileWriteIndex(current.registerFile, nextIndex);

  return {
    ...current,
    registerFile,
    phase: 'destination-selected',
    message: `The ALU result write-back destination is ${getRegisterName(registerFile.writeIndex)}.`,
  };
}

export function setRegisterAluWriteEnable(
  current: RegisterAluDatapathState,
  nextWriteEnable: Signal,
): RegisterAluDatapathState {
  return {
    ...current,
    registerFile: setRegisterFileWriteEnable(current.registerFile, nextWriteEnable),
    phase: 'destination-selected',
    message:
      nextWriteEnable === 1
        ? 'Write Enable is 1: the next clock edge writes the ALU result into the destination register.'
        : 'Write Enable is 0: the ALU result is visible, but write-back is blocked on the next clock edge.',
  };
}

export function setRegisterAluRegisterValue(
  current: RegisterAluDatapathState,
  registerIndex: RegisterFileIndex,
  value: RegisterNumericValue,
): RegisterAluDatapathState {
  const nextRegisters = [...current.registerFile.registers] as RegisterFileState['registers'];
  const nextValue = numberToWord32(value);
  nextRegisters[registerIndex] = nextValue;

  return {
    ...current,
    registerFile: {
      ...current.registerFile,
      registers: nextRegisters,
      changedRegister: registerIndex,
      writtenRegister: registerIndex,
      oldValue: current.registerFile.registers[registerIndex],
      newValue: nextValue,
      phase: 'write-selected',
      message: `Demo setup loaded ${value} directly into ${getRegisterName(registerIndex)}.`,
    },
    phase: 'quick-setup',
    message: `Demo setup loaded ${value} into ${getRegisterName(registerIndex)} so it can feed the ALU.`,
  };
}

export function clockRegisterAluRisingEdge(
  current: RegisterAluDatapathState,
): RegisterAluDatapathState {
  const signals = getRegisterAluDatapathSignals(current);
  const withAluResult = setRegisterFileWriteData(
    current.registerFile,
    signals.alu.resultDecimal,
  );
  const clockedRegisterFile = clockRegisterFileRisingEdge({
    ...withAluResult,
    writeIndex: current.registerFile.writeIndex,
    writeEnable: current.registerFile.writeEnable,
  });

  return {
    ...current,
    registerFile: clockedRegisterFile,
    phase: 'edge',
    message:
      current.registerFile.writeEnable === 1
        ? `Clock edge wrote ALU ${current.operation} result ${signals.alu.resultDecimal} into ${signals.destinationRegister}.`
        : 'Write blocked: Write Enable is 0, so the ALU result did not update any register.',
  };
}

export function getRegisterAluDatapathSignals(state: RegisterAluDatapathState) {
  const registerFile = getRegisterFileSignals(state.registerFile);
  const alu = simulateAlu({
    a: registerFile.readDataA.decimal,
    b: registerFile.readDataB.decimal,
    operation: state.operation,
  });

  return {
    registerFile,
    alu,
    inputA: registerFile.readDataA,
    inputB: registerFile.readDataB,
    operation: state.operation,
    destinationRegister: registerFile.writeRegister,
    writeMode: state.registerFile.writeEnable === 1,
    edgeActive: state.phase === 'edge',
    writeBackBlocked: state.phase === 'edge' && state.registerFile.writeEnable === 0,
    writeBackPulsed: state.phase === 'edge' && state.registerFile.writeEnable === 1,
    changedOnLastTick: registerFile.changedOnLastTick,
    oldValue: registerFile.oldValue,
    newValue: registerFile.newValue,
  };
}

function getRegisterName(registerIndex: RegisterFileIndex) {
  return `R${registerIndex}`;
}
