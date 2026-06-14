import { resolveSwitchNetwork, type ResolvedNodeMap } from './node';
import type { Signal } from './signal';
import { createTransistor, transistorToSwitch, type Transistor } from './transistor';

export interface CmosInverterSimulation {
  inputA: Signal;
  outputY: Signal;
  nodes: ResolvedNodeMap;
  transistors: {
    pmos: Transistor;
    nmos: Transistor;
  };
  pmosOn: boolean;
  nmosOn: boolean;
  pullUpActive: boolean;
  pullDownActive: boolean;
}

export interface CmosNandSimulation {
  inputA: Signal;
  inputB: Signal;
  outputY: Signal;
  nodes: ResolvedNodeMap;
  transistors: {
    pmosA: Transistor;
    pmosB: Transistor;
    nmosA: Transistor;
    nmosB: Transistor;
  };
  pmosAOn: boolean;
  pmosBOn: boolean;
  nmosAOn: boolean;
  nmosBOn: boolean;
  pullUpActive: boolean;
  pullDownActive: boolean;
}

const powerNodes = [
  { id: 'VDD', signal: 1, connectedToVdd: true },
  { id: 'GND', signal: 0, connectedToGnd: true },
] as const;

export function simulateCmosInverter(inputA: Signal): CmosInverterSimulation {
  const pmos = createTransistor({
    id: 'pmos',
    type: 'pmos',
    gate: inputA,
    source: 'VDD',
    drain: 'Y',
  });
  const nmos = createTransistor({
    id: 'nmos',
    type: 'nmos',
    gate: inputA,
    source: 'Y',
    drain: 'GND',
  });
  const nodes = resolveSwitchNetwork(
    [...powerNodes, { id: 'Y' }],
    [pmos, nmos].map(transistorToSwitch),
  );
  const outputY = nodes.Y.resolvedSignal;

  return {
    inputA,
    outputY,
    nodes,
    transistors: { pmos, nmos },
    pmosOn: pmos.isOn(),
    nmosOn: nmos.isOn(),
    pullUpActive: nodes.Y.connectedToVdd && outputY === 1,
    pullDownActive: nodes.Y.connectedToGnd && outputY === 0,
  };
}

export function simulateCmosNand(inputA: Signal, inputB: Signal): CmosNandSimulation {
  const pmosA = createTransistor({
    id: 'pmosA',
    type: 'pmos',
    gate: inputA,
    source: 'VDD',
    drain: 'Y',
  });
  const pmosB = createTransistor({
    id: 'pmosB',
    type: 'pmos',
    gate: inputB,
    source: 'VDD',
    drain: 'Y',
  });
  const nmosA = createTransistor({
    id: 'nmosA',
    type: 'nmos',
    gate: inputA,
    source: 'Y',
    drain: 'N_SERIES',
  });
  const nmosB = createTransistor({
    id: 'nmosB',
    type: 'nmos',
    gate: inputB,
    source: 'N_SERIES',
    drain: 'GND',
  });
  const nodes = resolveSwitchNetwork(
    [...powerNodes, { id: 'Y' }, { id: 'N_SERIES' }],
    [pmosA, pmosB, nmosA, nmosB].map(transistorToSwitch),
  );
  const outputY = nodes.Y.resolvedSignal;

  return {
    inputA,
    inputB,
    outputY,
    nodes,
    transistors: { pmosA, pmosB, nmosA, nmosB },
    pmosAOn: pmosA.isOn(),
    pmosBOn: pmosB.isOn(),
    nmosAOn: nmosA.isOn(),
    nmosBOn: nmosB.isOn(),
    pullUpActive: nodes.Y.connectedToVdd && outputY === 1,
    pullDownActive: nodes.Y.connectedToGnd && outputY === 0,
  };
}
