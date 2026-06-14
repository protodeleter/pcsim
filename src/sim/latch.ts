import { invertSignal, nandSignal, type Signal } from './signal';

export type SrLatchAction = 'hold' | 'set' | 'reset' | 'invalid' | 'unknown';
export type DLatchMode = 'hold' | 'transparent' | 'unknown';

export interface SrLatchSimulation {
  sBar: Signal;
  rBar: Signal;
  q: Signal;
  qBar: Signal;
  action: SrLatchAction;
  invalid: boolean;
  reason: string;
}

export interface DLatchSimulation {
  d: Signal;
  enable: Signal;
  notD: Signal;
  sBar: Signal;
  rBar: Signal;
  q: Signal;
  qBar: Signal;
  mode: DLatchMode;
  reason: string;
}

export function simulateSrLatch({
  sBar,
  rBar,
  previousQ,
  previousQBar = invertSignal(previousQ),
}: {
  sBar: Signal;
  rBar: Signal;
  previousQ: Signal;
  previousQBar?: Signal;
}): SrLatchSimulation {
  if (sBar === 'X' || rBar === 'X') {
    return {
      sBar,
      rBar,
      q: 'X',
      qBar: 'X',
      action: 'unknown',
      invalid: false,
      reason: 'At least one active-low SR input is unknown.',
    };
  }

  if (sBar === 1 && rBar === 1) {
    return {
      sBar,
      rBar,
      q: previousQ,
      qBar: previousQBar,
      action: 'hold',
      invalid: false,
      reason: 'S\u0305=1 and R\u0305=1, so feedback holds the previous state.',
    };
  }

  if (sBar === 0 && rBar === 1) {
    return {
      sBar,
      rBar,
      q: 1,
      qBar: 0,
      action: 'set',
      invalid: false,
      reason: 'S\u0305=0 activates Set, forcing Q=1.',
    };
  }

  if (sBar === 1 && rBar === 0) {
    return {
      sBar,
      rBar,
      q: 0,
      qBar: 1,
      action: 'reset',
      invalid: false,
      reason: 'R\u0305=0 activates Reset, forcing Q=0.',
    };
  }

  return {
    sBar,
    rBar,
    q: 1,
    qBar: 1,
    action: 'invalid',
    invalid: true,
    reason: 'S\u0305=0 and R\u0305=0 drive both NAND outputs high, so Q and Q\u0305 are not complements.',
  };
}

export function simulateDLatch({
  d,
  enable,
  previousQ,
}: {
  d: Signal;
  enable: Signal;
  previousQ: Signal;
}): DLatchSimulation {
  const notD = invertSignal(d);
  const sBar = nandSignal(d, enable);
  const rBar = nandSignal(notD, enable);

  if (enable === 0) {
    return {
      d,
      enable,
      notD,
      sBar,
      rBar,
      q: previousQ,
      qBar: invertSignal(previousQ),
      mode: 'hold',
      reason: 'Enable=0, so S\u0305=1 and R\u0305=1 and the SR latch holds previous Q.',
    };
  }

  if (enable === 1) {
    return {
      d,
      enable,
      notD,
      sBar,
      rBar,
      q: d,
      qBar: invertSignal(d),
      mode: 'transparent',
      reason: `Enable=1, so the D latch is transparent and Q follows D=${d}.`,
    };
  }

  return {
    d,
    enable,
    notD,
    sBar,
    rBar,
    q: 'X',
    qBar: 'X',
    mode: 'unknown',
    reason: 'Enable is unknown, so the latch output cannot be resolved.',
  };
}
