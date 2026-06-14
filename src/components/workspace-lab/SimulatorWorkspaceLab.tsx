import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  applyManualInputValue,
  createCircuitSnapshot,
  createInitialTrace,
  createManualInputEvents,
  createResetTrace,
  getDefaultSelectedNode,
  getInitialLabInputState,
  getManualInputControls,
  labCircuitOptions,
  stepLabSimulation,
} from './circuitAdapters';
import {
  appendProbeSamples,
  createProbeFromNode,
  getProbeValue,
  initializeWaveformHistory,
  removeProbeSamples,
} from './probeUtils';
import { SignalInspector } from './SignalInspector';
import { SimulationTrace } from './SimulationTrace';
import { SimulatorControlBar } from './SimulatorControlBar';
import { WaveformMonitor } from './WaveformMonitor';
import type {
  CircuitSnapshot,
  InspectableNode,
  LabCircuitId,
  LabManualInputControl,
  LabSimulationMode,
  Probe,
  ProbeSample,
  SimulationEvent,
} from './workspaceTypes';

const maxTraceEvents = 24;

export function SimulatorWorkspaceLab() {
  const [selectedCircuitId, setSelectedCircuitId] = useState<LabCircuitId>('transistor');
  const [inputState, setInputState] = useState(getInitialLabInputState);
  const [selectedNodeId, setSelectedNodeId] = useState(getDefaultSelectedNode('transistor'));
  const [tick, setTick] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [simulationMode, setSimulationMode] = useState<LabSimulationMode>('manual');
  const [speedMs, setSpeedMs] = useState(700);
  const [events, setEvents] = useState<SimulationEvent[]>(createInitialTrace('transistor'));
  const [probes, setProbes] = useState<Probe[]>(() => {
    const initialInputState = getInitialLabInputState();
    const initialSnapshot = createCircuitSnapshot('transistor', initialInputState);
    return createDefaultProbes('transistor', initialSnapshot);
  });
  const [waveformHistory, setWaveformHistory] = useState<ProbeSample[]>(() => {
    const initialInputState = getInitialLabInputState();
    const initialSnapshot = createCircuitSnapshot('transistor', initialInputState);
    const initialProbes = createDefaultProbes('transistor', initialSnapshot);
    return initializeWaveformHistory(initialProbes, initialSnapshot, 0);
  });

  const snapshot = useMemo(
    () => createCircuitSnapshot(selectedCircuitId, inputState),
    [inputState, selectedCircuitId],
  );
  const manualInputControls = useMemo(
    () => getManualInputControls(selectedCircuitId, inputState),
    [inputState, selectedCircuitId],
  );
  const selectedNode =
    snapshot.nodes.find((node) => node.id === selectedNodeId) ?? snapshot.nodes[0];
  const selectedNodeIsProbed = probes.some((probe) => probe.nodeId === selectedNode?.id);

  const selectCircuit = (circuitId: LabCircuitId) => {
    const nextInputState = getInitialLabInputState();
    const nextSnapshot = createCircuitSnapshot(circuitId, nextInputState);
    const nextProbes = createDefaultProbes(circuitId, nextSnapshot);

    setIsRunning(false);
    setSelectedCircuitId(circuitId);
    setInputState(nextInputState);
    setSelectedNodeId(getDefaultSelectedNode(circuitId));
    setTick(0);
    setEvents(createInitialTrace(circuitId));
    setProbes(nextProbes);
    setWaveformHistory(initializeWaveformHistory(nextProbes, nextSnapshot, 0));
  };

  const stepSimulation = useCallback(() => {
    const nextTick = tick + 1;
    const result = stepLabSimulation({
      circuitId: selectedCircuitId,
      inputState,
      mode: simulationMode,
      previous: snapshot,
      tick: nextTick,
    });

    setTick(nextTick);
    setInputState(result.inputState);
    setEvents((currentEvents) => [...result.events, ...currentEvents].slice(0, maxTraceEvents));
    setWaveformHistory((currentHistory) =>
      appendProbeSamples(currentHistory, probes, result.snapshot, nextTick),
    );
  }, [inputState, probes, selectedCircuitId, simulationMode, snapshot, tick]);

  const setManualInput = (input: LabManualInputControl, value: 0 | 1) => {
    setSelectedNodeId(input.nodeId);

    if (input.value === value) {
      return;
    }

    const nextTick = tick + 1;
    const nextInputState = applyManualInputValue(inputState, input.id, value);
    const nextSnapshot = createCircuitSnapshot(selectedCircuitId, nextInputState);
    const nextEvents = createManualInputEvents(
      nextTick,
      selectedCircuitId,
      input,
      snapshot,
      nextSnapshot,
    );

    setTick(nextTick);
    setInputState(nextInputState);
    setEvents((currentEvents) => [...nextEvents, ...currentEvents].slice(0, maxTraceEvents));
    setWaveformHistory((currentHistory) =>
      appendProbeSamples(currentHistory, probes, nextSnapshot, nextTick),
    );
  };

  const resetWorkspace = () => {
    const nextInputState = getInitialLabInputState();
    const nextSnapshot = createCircuitSnapshot(selectedCircuitId, nextInputState);
    const reusableProbes = probes.filter((probe) =>
      nextSnapshot.nodes.some((node) => node.id === probe.nodeId),
    );
    const nextProbes =
      reusableProbes.length > 0 ? reusableProbes : createDefaultProbes(selectedCircuitId, nextSnapshot);

    setIsRunning(false);
    setTick(0);
    setInputState(nextInputState);
    setSelectedNodeId(getDefaultSelectedNode(selectedCircuitId));
    setEvents(createResetTrace(selectedCircuitId));
    setProbes(nextProbes);
    setWaveformHistory(initializeWaveformHistory(nextProbes, nextSnapshot, 0));
  };

  const addProbe = (probe: Probe) => {
    if (probes.some((currentProbe) => currentProbe.id === probe.id)) {
      return;
    }

    setProbes((currentProbes) => [...currentProbes, probe]);
    setWaveformHistory((currentHistory) => [
      ...currentHistory,
      {
        tick,
        probeId: probe.id,
        value: getProbeValue(snapshot, probe.nodeId),
      },
    ]);
  };

  const removeProbe = (probeId: string) => {
    setProbes((currentProbes) => currentProbes.filter((probe) => probe.id !== probeId));
    setWaveformHistory((currentHistory) => removeProbeSamples(currentHistory, probeId));
  };

  useEffect(() => {
    if (!isRunning) return undefined;

    const intervalId = window.setInterval(stepSimulation, speedMs);
    return () => window.clearInterval(intervalId);
  }, [isRunning, speedMs, stepSimulation]);

  return (
    <section className="workspace-lab" aria-label="Simulator Workspace Lab">
      <SimulatorControlBar
        isRunning={isRunning}
        mode={simulationMode}
        speedMs={speedMs}
        tick={tick}
        onModeChange={setSimulationMode}
        onPause={() => setIsRunning(false)}
        onReset={resetWorkspace}
        onRun={() => setIsRunning(true)}
        onSpeedChange={setSpeedMs}
        onStep={stepSimulation}
      />

      <div className="workspace-lab-grid">
        <section className="lab-workspace-panel" aria-label="Simulation Workspace">
          <div className="lab-circuit-selector" aria-label="Circuit selector">
            {labCircuitOptions.map((circuit) => (
              <button
                key={circuit.id}
                className={selectedCircuitId === circuit.id ? 'active' : ''}
                type="button"
                onClick={() => selectCircuit(circuit.id)}
              >
                <span>Circuit</span>
                <strong>{circuit.title}</strong>
              </button>
            ))}
          </div>

          <div className="lab-workspace-heading">
            <span>Simulation Workspace</span>
            <strong>{snapshot.title}</strong>
            <p>{snapshot.summary}</p>
            <p className="lab-mode-note">{getModeSummary(simulationMode)}</p>
          </div>

          <ManualInputControls controls={manualInputControls} onSetInput={setManualInput} />

          <CircuitCanvas
            selectedNodeId={selectedNode?.id}
            snapshot={snapshot}
            onSelectNode={setSelectedNodeId}
          />

          <div className="lab-state-strip" aria-label="Current simulation values">
            {[...snapshot.inputs, ...snapshot.outputs].map((item) => (
              <div key={`${item.label}-${item.value}`}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
            <div>
              <span>Status</span>
              <strong>{snapshot.status}</strong>
            </div>
          </div>
        </section>

        <div className="lab-side-panels">
          <SignalInspector
            isProbeActive={selectedNodeIsProbed}
            node={selectedNode}
            onAddProbe={(node) => addProbe(createProbeFromNode(node))}
          />
          <WaveformMonitor
            history={waveformHistory}
            probes={probes}
            selectedNodeId={selectedNode?.id}
            snapshot={snapshot}
            onAddProbe={addProbe}
            onRemoveProbe={removeProbe}
            onSelectNode={setSelectedNodeId}
          />
          <SimulationTrace events={events} onSelectNode={setSelectedNodeId} />
        </div>
      </div>
    </section>
  );
}

function createDefaultProbes(circuitId: LabCircuitId, snapshot: CircuitSnapshot) {
  const defaultNode =
    snapshot.nodes.find((node) => node.id === getDefaultSelectedNode(circuitId)) ??
    snapshot.nodes[0];

  return defaultNode ? [createProbeFromNode(defaultNode)] : [];
}

function getModeSummary(mode: LabSimulationMode) {
  if (mode === 'manual') {
    return 'Manual Mode: Step advances simulation time while holding inputs steady.';
  }

  return 'Auto Stimulus Mode: Step advances simulation time and applies automatic input stimulus.';
}

function ManualInputControls({
  controls,
  onSetInput,
}: {
  controls: LabManualInputControl[];
  onSetInput: (input: LabManualInputControl, value: 0 | 1) => void;
}) {
  return (
    <div className="lab-manual-inputs" aria-label="Manual input controls">
      {controls.map((input) => (
        <div key={input.id} className="lab-manual-input">
          <span>{input.label}</span>
          <div>
            <button
              className={input.value === 0 ? 'active' : ''}
              type="button"
              onClick={() => onSetInput(input, 0)}
            >
              0
            </button>
            <button
              className={input.value === 1 ? 'active' : ''}
              type="button"
              onClick={() => onSetInput(input, 1)}
            >
              1
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function CircuitCanvas({
  selectedNodeId,
  snapshot,
  onSelectNode,
}: {
  selectedNodeId: string | undefined;
  snapshot: CircuitSnapshot;
  onSelectNode: (nodeId: string) => void;
}) {
  const getNode = (id: string) => snapshot.nodes.find((node) => node.id === id);

  if (snapshot.circuitId === 'transistor') {
    return (
      <div className="lab-circuit-canvas lab-transistor-canvas">
        <NodeButton
          className="lab-node-gate"
          node={getNode('transistor-gate')}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
        <div className="lab-wire vertical" />
        <div className="lab-horizontal-chain">
          <NodeButton
            node={getNode('transistor-source')}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
          />
          <NodeButton
            className="wide"
            node={getNode('transistor-channel')}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
          />
          <NodeButton
            node={getNode('transistor-drain')}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
          />
        </div>
      </div>
    );
  }

  if (snapshot.circuitId === 'inverter') {
    return (
      <div className="lab-circuit-canvas lab-inverter-canvas">
        <NodeButton
          className="lab-input-node"
          node={getNode('inverter-input-a')}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
        <div className="lab-rail">VDD / 1</div>
        <NodeButton
          className="lab-pmos-node"
          node={getNode('inverter-pmos')}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
        <div className="lab-wire vertical active-hint" />
        <NodeButton
          className="lab-output-node"
          node={getNode('inverter-output-y')}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
        <div className="lab-wire vertical active-hint" />
        <NodeButton
          className="lab-nmos-node"
          node={getNode('inverter-nmos')}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
        <div className="lab-rail">GND / 0</div>
      </div>
    );
  }

  return (
    <div className="lab-circuit-canvas lab-nand-canvas">
      <div className="lab-input-column">
        <NodeButton
          node={getNode('nand-input-a')}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
        <NodeButton
          node={getNode('nand-input-b')}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
      </div>
      <div className="lab-rail">VDD / 1</div>
      <div className="lab-network-row">
        <NodeButton
          node={getNode('nand-pmos-a')}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
        <NodeButton
          node={getNode('nand-pmos-b')}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
      </div>
      <NodeButton
        className="wide"
        node={getNode('nand-pmos-network')}
        selectedNodeId={selectedNodeId}
        onSelectNode={onSelectNode}
      />
      <NodeButton
        className="lab-output-node"
        node={getNode('nand-output-y')}
        selectedNodeId={selectedNodeId}
        onSelectNode={onSelectNode}
      />
      <NodeButton
        className="wide"
        node={getNode('nand-nmos-network')}
        selectedNodeId={selectedNodeId}
        onSelectNode={onSelectNode}
      />
      <div className="lab-network-column">
        <NodeButton
          node={getNode('nand-nmos-a')}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
        <NodeButton
          node={getNode('nand-nmos-b')}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
      </div>
      <div className="lab-rail">GND / 0</div>
    </div>
  );
}

function NodeButton({
  className = '',
  node,
  selectedNodeId,
  onSelectNode,
}: {
  className?: string;
  node: InspectableNode | undefined;
  selectedNodeId: string | undefined;
  onSelectNode: (nodeId: string) => void;
}) {
  if (!node) return null;

  const stateClass = node.state?.toLowerCase().includes('on')
    ? 'is-on'
    : node.state?.toLowerCase().includes('active') || node.signal === 1
      ? 'is-active'
      : 'is-dim';

  return (
    <button
      className={`lab-node-button ${className} ${stateClass} ${
        selectedNodeId === node.id ? 'selected' : ''
      }`}
      type="button"
      onClick={() => onSelectNode(node.id)}
    >
      <span>{node.type}</span>
      <strong>{node.label}</strong>
      <em>{node.signal ?? node.state ?? 'X'}</em>
    </button>
  );
}
