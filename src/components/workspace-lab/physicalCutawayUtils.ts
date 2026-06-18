import type { CircuitSnapshot, InspectableNode } from './workspaceTypes';

export type EightBitPhysicalElementId =
  | 'eight-bit-die'
  | 'eight-bit-d-bus'
  | 'eight-bit-q-bus'
  | 'eight-bit-clock'
  | 'eight-bit-write-enable'
  | 'eight-bit-write-path'
  | 'eight-bit-hold-path'
  | `eight-bit-cell-${number}`
  | `eight-bit-cell-${number}-d-contact`
  | `eight-bit-cell-${number}-storage`
  | `eight-bit-cell-${number}-q-contact`;

export interface EightBitPhysicalCell {
  bit: number;
  selected: boolean;
  changed: boolean;
  dNodeId: string;
  qNodeId: string;
  cellNodeId: string;
  dContactNodeId: string;
  storageNodeId: string;
  qContactNodeId: string;
  dSignal: InspectableNode['signal'];
  qSignal: InspectableNode['signal'];
  dActive: boolean;
  storageActive: boolean;
  qActive: boolean;
  writeTraceActive: boolean;
  holdTraceActive: boolean;
}

export interface EightBitPhysicalCutawayModel {
  selectedBit: number;
  dieNodeId: string;
  dBus: {
    nodeId: string;
    state: string;
    active: boolean;
  };
  qBus: {
    nodeId: string;
    state: string;
    active: boolean;
  };
  clock: {
    nodeId: string;
    active: boolean;
    signal: InspectableNode['signal'];
  };
  writeEnable: {
    nodeId: string;
    active: boolean;
    signal: InspectableNode['signal'];
  };
  writePath: {
    nodeId: string;
    armed: boolean;
    active: boolean;
  };
  holdPath: {
    nodeId: string;
    active: boolean;
  };
  cells: EightBitPhysicalCell[];
  selectedCell: EightBitPhysicalCell;
}

export function getEightBitPhysicalCutawayModel(
  snapshot: CircuitSnapshot,
  selectedNodeId: string | undefined,
): EightBitPhysicalCutawayModel {
  const selectedBit = getSelectedEightBitCell(selectedNodeId);
  const dBus = getNode(snapshot, 'eight-bit-d-bus');
  const qBus = getNode(snapshot, 'eight-bit-q-bus');
  const clock = getNode(snapshot, 'eight-bit-clock');
  const writeEnable = getNode(snapshot, 'eight-bit-write-enable');
  const edge = getNode(snapshot, 'eight-bit-edge-detector');
  const writePathArmed = writeEnable?.signal === 1;
  const edgeActive = edge?.signal === 1;
  const writePathActive = writePathArmed && edgeActive;
  const holdPathActive = !writePathArmed;

  const cells = [7, 6, 5, 4, 3, 2, 1, 0].map((bit) => {
    const dNode = getNode(snapshot, `eight-bit-d${bit}`);
    const qNode = getNode(snapshot, `eight-bit-q${bit}`);
    const cellNode = getNode(snapshot, `eight-bit-cell-${bit}`);
    const qActive = qNode?.signal === 1;

    return {
      bit,
      selected: bit === selectedBit,
      changed: cellNode?.state?.includes('changed') ?? false,
      dNodeId: `eight-bit-d${bit}`,
      qNodeId: `eight-bit-q${bit}`,
      cellNodeId: `eight-bit-cell-${bit}`,
      dContactNodeId: `eight-bit-cell-${bit}-d-contact`,
      storageNodeId: `eight-bit-cell-${bit}-storage`,
      qContactNodeId: `eight-bit-cell-${bit}-q-contact`,
      dSignal: dNode?.signal,
      qSignal: qNode?.signal,
      dActive: dNode?.signal === 1,
      storageActive: qActive,
      qActive,
      writeTraceActive: writePathActive,
      holdTraceActive: holdPathActive,
    };
  });

  return {
    selectedBit,
    dieNodeId: 'eight-bit-die',
    dBus: {
      nodeId: 'eight-bit-d-bus',
      state: dBus?.state ?? 'XXXXXXXX',
      active: cells.some((cell) => cell.dActive),
    },
    qBus: {
      nodeId: 'eight-bit-q-bus',
      state: qBus?.state ?? 'XXXXXXXX',
      active: cells.some((cell) => cell.qActive),
    },
    clock: {
      nodeId: 'eight-bit-clock',
      active: clock?.signal === 1,
      signal: clock?.signal,
    },
    writeEnable: {
      nodeId: 'eight-bit-write-enable',
      active: writePathArmed,
      signal: writeEnable?.signal,
    },
    writePath: {
      nodeId: 'eight-bit-write-path',
      armed: writePathArmed,
      active: writePathActive,
    },
    holdPath: {
      nodeId: 'eight-bit-hold-path',
      active: holdPathActive,
    },
    cells,
    selectedCell: cells.find((cell) => cell.bit === selectedBit) ?? cells[0],
  };
}

export function getSelectedEightBitCell(selectedNodeId: string | undefined) {
  const match = selectedNodeId?.match(
    /^eight-bit-(?:d|q)([0-7])$|^eight-bit-cell-([0-7])(?:-(?:d-contact|storage|q-contact))?$/,
  );
  return match ? Number(match[1] ?? match[2]) : 7;
}

export function getEightBitPhysicalInspectableNodeIds(selectedBit = 7): EightBitPhysicalElementId[] {
  return [
    'eight-bit-die',
    'eight-bit-d-bus',
    'eight-bit-q-bus',
    'eight-bit-clock',
    'eight-bit-write-enable',
    'eight-bit-write-path',
    'eight-bit-hold-path',
    `eight-bit-cell-${selectedBit}`,
    `eight-bit-cell-${selectedBit}-d-contact`,
    `eight-bit-cell-${selectedBit}-storage`,
    `eight-bit-cell-${selectedBit}-q-contact`,
  ];
}

function getNode(snapshot: CircuitSnapshot, id: string) {
  return snapshot.nodes.find((node) => node.id === id);
}
