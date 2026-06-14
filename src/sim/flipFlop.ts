import { invertSignal, type Signal } from './signal';

export type FlipFlopPhase = 'prepared' | 'master' | 'edge' | 'hold';

export interface DFlipFlopState {
  d: Signal;
  clk: Signal;
  previousClk: Signal;
  master: Signal;
  q: Signal;
  phase: FlipFlopPhase;
  tickId: number;
  oldQ: Signal;
  newQ: Signal;
  message: string;
}

export const initialDFlipFlopState: DFlipFlopState = {
  d: 0,
  clk: 0,
  previousClk: 0,
  master: 0,
  q: 0,
  phase: 'prepared',
  tickId: 0,
  oldQ: 0,
  newQ: 0,
  message: 'D is prepared. Use Clock Tick / Rising Edge to update Q.',
};

export function setDFlipFlopData(
  current: DFlipFlopState,
  nextD: Signal,
): DFlipFlopState {
  const master = current.clk === 0 ? nextD : current.master;

  return {
    ...current,
    d: nextD,
    master,
    phase: current.clk === 0 ? 'master' : 'hold',
    message:
      current.clk === 0
        ? `CLK is low, so the master latch samples D=${nextD}. Q still holds ${current.q}.`
        : `D is now ${nextD}, but CLK is high after the edge, so Q still holds ${current.q}.`,
  };
}

export function setDFlipFlopClockLow(current: DFlipFlopState): DFlipFlopState {
  return {
    ...current,
    previousClk: current.clk,
    clk: 0,
    master: current.d,
    phase: 'master',
    message: `Clock low: master latch captures D=${current.d}; slave latch holds Q=${current.q}.`,
  };
}

export function setDFlipFlopClockHigh(current: DFlipFlopState): DFlipFlopState {
  return {
    ...current,
    previousClk: current.clk,
    clk: 1,
    phase: 'hold',
    message: `Clock high level shown. Q still holds ${current.q}; use Clock Tick / Rising Edge to commit.`,
  };
}

export function clockDFlipFlopRisingEdge(current: DFlipFlopState): DFlipFlopState {
  const isValidRisingEdge = current.clk === 0;
  const captured = current.master;
  const oldQ = current.q;

  if (!isValidRisingEdge) {
    return {
      ...current,
      previousClk: current.clk,
      clk: 1,
      phase: 'hold',
      oldQ,
      newQ: current.q,
      message: `No new rising edge: CLK was already ${current.clk}, so Q holds ${current.q}.`,
    };
  }

  return {
    ...current,
    previousClk: current.clk,
    clk: 1,
    master: captured,
    q: captured,
    phase: 'edge',
    tickId: current.tickId + 1,
    oldQ,
    newQ: captured,
    message:
      oldQ === captured
        ? `Clock edge captured D=${captured}; Q was already ${oldQ}.`
        : `Clock edge captured D=${captured}; Q changed from ${oldQ} to ${captured}.`,
  };
}

export function getDFlipFlopSignals(state: DFlipFlopState) {
  return {
    clkBar: invertSignal(state.clk),
    qBar: invertSignal(state.q),
    masterSampling: state.clk === 0,
    edgeActive: state.phase === 'edge',
    changedOnLastTick: state.oldQ !== state.newQ,
  };
}
