import { invertSignal, type Signal } from './signal';

export type RegisterPhase = 'prepared' | 'write-selected' | 'hold-selected' | 'edge';

export interface RegisterCellState {
  d: Signal;
  writeEnable: Signal;
  q: Signal;
  tickId: number;
  oldQ: Signal;
  newQ: Signal;
  phase: RegisterPhase;
  message: string;
}

export const initialRegisterCellState: RegisterCellState = {
  d: 0,
  writeEnable: 0,
  q: 0,
  tickId: 0,
  oldQ: 0,
  newQ: 0,
  phase: 'prepared',
  message: 'Write Enable is 0, so the mux selects feedback Q and the cell holds its bit.',
};

export function selectRegisterMux(d: Signal, writeEnable: Signal, q: Signal): Signal {
  if (writeEnable === 1) return d;
  if (writeEnable === 0) return q;
  return 'X';
}

export function setRegisterCellData(
  current: RegisterCellState,
  nextD: Signal,
): RegisterCellState {
  return {
    ...current,
    d: nextD,
    phase: current.writeEnable === 1 ? 'write-selected' : 'hold-selected',
    message:
      current.writeEnable === 1
        ? `Write Enable is 1, so the mux is ready to store D=${nextD} on the next clock edge.`
        : `D changed to ${nextD}, but Write Enable is 0, so Q feedback remains selected.`,
  };
}

export function setRegisterCellWriteEnable(
  current: RegisterCellState,
  nextWriteEnable: Signal,
): RegisterCellState {
  return {
    ...current,
    writeEnable: nextWriteEnable,
    phase: nextWriteEnable === 1 ? 'write-selected' : 'hold-selected',
    message:
      nextWriteEnable === 1
        ? `Write Enable is 1: mux selects external D=${current.d}.`
        : `Write Enable is 0: mux selects old Q=${current.q} feedback.`,
  };
}

export function clockRegisterCellRisingEdge(current: RegisterCellState): RegisterCellState {
  const selectedInput = selectRegisterMux(current.d, current.writeEnable, current.q);
  const oldQ = current.q;

  return {
    ...current,
    q: selectedInput,
    oldQ,
    newQ: selectedInput,
    tickId: current.tickId + 1,
    phase: 'edge',
    message:
      current.writeEnable === 1
        ? `Clock edge stored external D=${selectedInput}.`
        : `Clock edge stored feedback Q=${selectedInput}, so the cell held its value.`,
  };
}

export function getRegisterCellSignals(state: RegisterCellState) {
  const edgeActive = state.phase === 'edge';
  const muxOutput = selectRegisterMux(state.d, state.writeEnable, state.q);

  return {
    qBar: invertSignal(state.q),
    muxOutput,
    writeMode: state.writeEnable === 1,
    edgeActive,
    clockPulse: (edgeActive ? 1 : 0) as Signal,
    changedOnLastTick: state.oldQ !== state.newQ,
  };
}
