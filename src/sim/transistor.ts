import type { Signal } from './signal';
import type { SwitchConnection } from './node';

export type TransistorType = 'nmos' | 'pmos';

export interface Transistor {
  id: string;
  type: TransistorType;
  gate: Signal;
  source: string;
  drain: string;
  isOn: () => boolean;
}

export interface TransistorConfig {
  id: string;
  type: TransistorType;
  gate: Signal;
  source: string;
  drain: string;
}

export function createTransistor(config: TransistorConfig): Transistor {
  return {
    ...config,
    isOn: () => isTransistorOn(config.type, config.gate),
  };
}

export function isTransistorOn(type: TransistorType, gate: Signal): boolean {
  if (type === 'nmos') return gate === 1;
  return gate === 0;
}

export function transistorToSwitch(transistor: Transistor): SwitchConnection {
  return {
    id: transistor.id,
    source: transistor.source,
    drain: transistor.drain,
    on: transistor.isOn(),
  };
}
