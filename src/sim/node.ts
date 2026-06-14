import type { Signal } from './signal';

export interface CircuitNode {
  id: string;
  signal?: Signal;
  connectedToVdd?: boolean;
  connectedToGnd?: boolean;
  resolvedSignal?: Signal;
}

export interface SwitchConnection {
  id?: string;
  source: string;
  drain: string;
  on: boolean;
}

export interface ResolvedNode extends CircuitNode {
  connectedToVdd: boolean;
  connectedToGnd: boolean;
  resolvedSignal: Signal;
}

export type ResolvedNodeMap = Record<string, ResolvedNode>;

export function resolveSwitchNetwork(
  nodes: CircuitNode[],
  switches: SwitchConnection[],
): ResolvedNodeMap {
  const nodeMap = new Map<string, CircuitNode>();

  for (const node of nodes) {
    nodeMap.set(node.id, node);
  }

  for (const connection of switches) {
    ensureNode(nodeMap, connection.source);
    ensureNode(nodeMap, connection.drain);
  }

  const adjacency = new Map<string, string[]>();

  for (const id of nodeMap.keys()) {
    adjacency.set(id, []);
  }

  for (const connection of switches) {
    if (!connection.on) continue;
    adjacency.get(connection.source)?.push(connection.drain);
    adjacency.get(connection.drain)?.push(connection.source);
  }

  const resolved: ResolvedNodeMap = {};
  const visited = new Set<string>();

  for (const id of nodeMap.keys()) {
    if (visited.has(id)) continue;

    const componentIds = collectComponent(id, adjacency, visited);
    const componentNodes = componentIds.map((componentId) => nodeMap.get(componentId)!);
    const hasVdd = componentNodes.some(
      (node) => node.connectedToVdd || node.signal === 1 || node.id === 'VDD',
    );
    const hasGnd = componentNodes.some(
      (node) => node.connectedToGnd || node.signal === 0 || node.id === 'GND',
    );
    const componentSignals = componentNodes
      .map((node) => node.signal)
      .filter((signal): signal is Signal => signal !== undefined);
    const resolvedSignal = resolveComponentSignal(hasVdd, hasGnd, componentSignals);

    for (const componentId of componentIds) {
      const node = nodeMap.get(componentId)!;
      resolved[componentId] = {
        ...node,
        connectedToVdd: hasVdd,
        connectedToGnd: hasGnd,
        resolvedSignal,
      };
    }
  }

  return resolved;
}

function ensureNode(nodeMap: Map<string, CircuitNode>, id: string) {
  if (!nodeMap.has(id)) {
    nodeMap.set(id, { id });
  }
}

function collectComponent(
  startId: string,
  adjacency: Map<string, string[]>,
  visited: Set<string>,
) {
  const stack = [startId];
  const componentIds: string[] = [];
  visited.add(startId);

  while (stack.length > 0) {
    const id = stack.pop()!;
    componentIds.push(id);

    for (const nextId of adjacency.get(id) ?? []) {
      if (visited.has(nextId)) continue;
      visited.add(nextId);
      stack.push(nextId);
    }
  }

  return componentIds;
}

function resolveComponentSignal(
  connectedToVdd: boolean,
  connectedToGnd: boolean,
  componentSignals: Signal[],
): Signal {
  if (connectedToVdd && connectedToGnd) return 'X';
  if (connectedToVdd) return 1;
  if (connectedToGnd) return 0;

  const knownSignals = new Set(componentSignals.filter((signal) => signal !== 'X'));
  if (knownSignals.size === 1) {
    return [...knownSignals][0] as Signal;
  }

  return 'X';
}
