import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  applyEightBitInputValue,
  applyLabInputTransition,
  applyFourBitInputValue,
  applyManualInputValue,
  applyThirtyTwoBitInputValue,
  createClockLowInputState,
  createCircuitSnapshot,
  createInitialTrace,
  createManualInputEvents,
  createPulseClockInputState,
  createResetTrace,
  createSimulationEvents,
  getDefaultSelectedNode,
  getInitialLabInputState,
  getInitialLabMemoryState,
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
import { EightBitRegisterPhysicalCutaway } from './EightBitRegisterPhysicalCutaway';
import { getSelectedEightBitCell } from './physicalCutawayUtils';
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
type EightBitRegisterViewMode = 'state' | 'mechanism' | 'physical';

export function SimulatorWorkspaceLab() {
  const [selectedCircuitId, setSelectedCircuitId] = useState<LabCircuitId>('transistor');
  const [inputState, setInputState] = useState(getInitialLabInputState);
  const [memoryState, setMemoryState] = useState(getInitialLabMemoryState);
  const [selectedNodeId, setSelectedNodeId] = useState(getDefaultSelectedNode('transistor'));
  const [tick, setTick] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [simulationMode, setSimulationMode] = useState<LabSimulationMode>('manual');
  const [eightBitRegisterView, setEightBitRegisterView] =
    useState<EightBitRegisterViewMode>('physical');
  const [speedMs, setSpeedMs] = useState(700);
  const [events, setEvents] = useState<SimulationEvent[]>(createInitialTrace('transistor'));
  const [probes, setProbes] = useState<Probe[]>(() => {
    const initialInputState = getInitialLabInputState();
    const initialMemoryState = getInitialLabMemoryState();
    const initialSnapshot = createCircuitSnapshot('transistor', initialInputState, initialMemoryState);
    return createDefaultProbes('transistor', initialSnapshot);
  });
  const [waveformHistory, setWaveformHistory] = useState<ProbeSample[]>(() => {
    const initialInputState = getInitialLabInputState();
    const initialMemoryState = getInitialLabMemoryState();
    const initialSnapshot = createCircuitSnapshot('transistor', initialInputState, initialMemoryState);
    const initialProbes = createDefaultProbes('transistor', initialSnapshot);
    return initializeWaveformHistory(initialProbes, initialSnapshot, 0);
  });

  const snapshot = useMemo(
    () => createCircuitSnapshot(selectedCircuitId, inputState, memoryState),
    [inputState, memoryState, selectedCircuitId],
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
    const nextMemoryState = getInitialLabMemoryState();
    const nextSnapshot = createCircuitSnapshot(circuitId, nextInputState, nextMemoryState);
    const nextProbes = createDefaultProbes(circuitId, nextSnapshot);

    setIsRunning(false);
    setSelectedCircuitId(circuitId);
    setInputState(nextInputState);
    setMemoryState(nextMemoryState);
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
      memoryState,
      mode: simulationMode,
      previous: snapshot,
      tick: nextTick,
    });

    setTick(nextTick);
    setInputState(result.inputState);
    setMemoryState(result.memoryState);
    setEvents((currentEvents) => [...result.events, ...currentEvents].slice(0, maxTraceEvents));
    setWaveformHistory((currentHistory) =>
      appendProbeSamples(currentHistory, probes, result.snapshot, nextTick),
    );
  }, [inputState, memoryState, probes, selectedCircuitId, simulationMode, snapshot, tick]);

  const setManualInput = (input: LabManualInputControl, value: 0 | 1) => {
    setSelectedNodeId(input.nodeId);

    if (input.value === value) {
      return;
    }

    const nextTick = tick + 1;
    const nextInputState = applyManualInputValue(inputState, input.id, value);
    const nextMemoryState = applyLabInputTransition({
      circuitId: selectedCircuitId,
      previousInputState: inputState,
      nextInputState,
      memoryState,
    });
    const nextSnapshot = createCircuitSnapshot(selectedCircuitId, nextInputState, nextMemoryState);
    const nextEvents = createManualInputEvents(
      nextTick,
      selectedCircuitId,
      input,
      snapshot,
      nextSnapshot,
    );

    setTick(nextTick);
    setInputState(nextInputState);
    setMemoryState(nextMemoryState);
    setEvents((currentEvents) => [...nextEvents, ...currentEvents].slice(0, maxTraceEvents));
    setWaveformHistory((currentHistory) =>
      appendProbeSamples(currentHistory, probes, nextSnapshot, nextTick),
    );
  };

  const setFourBitPreset = (value: number) => {
    if (selectedCircuitId !== 'four-bit-register') {
      return;
    }

    const nextTick = tick + 1;
    const nextInputState = applyFourBitInputValue(inputState, value);
    const nextMemoryState = applyLabInputTransition({
      circuitId: selectedCircuitId,
      previousInputState: inputState,
      nextInputState,
      memoryState,
    });
    const nextSnapshot = createCircuitSnapshot(selectedCircuitId, nextInputState, nextMemoryState);
    const previousDBus = snapshot.nodes.find((node) => node.id === 'four-bit-d-bus')?.state ?? 'XXXX';
    const nextDBus = nextSnapshot.nodes.find((node) => node.id === 'four-bit-d-bus')?.state ?? 'XXXX';
    const presetEvents: SimulationEvent[] = [
      {
        tick: nextTick,
        circuitId: selectedCircuitId,
        nodeId: 'four-bit-d-bus',
        message: `Tick ${nextTick}: Manual D[3:0] changed from ${previousDBus} to ${nextDBus}.`,
      },
      ...createSimulationEvents(nextTick, selectedCircuitId, snapshot, nextSnapshot),
    ];

    setTick(nextTick);
    setInputState(nextInputState);
    setMemoryState(nextMemoryState);
    setSelectedNodeId('four-bit-d-bus');
    setEvents((currentEvents) => [...presetEvents, ...currentEvents].slice(0, maxTraceEvents));
    setWaveformHistory((currentHistory) =>
      appendProbeSamples(currentHistory, probes, nextSnapshot, nextTick),
    );
  };

  const setEightBitPreset = (value: number) => {
    if (selectedCircuitId !== 'eight-bit-register') {
      return;
    }

    const nextTick = tick + 1;
    const nextInputState = applyEightBitInputValue(inputState, value);
    const nextMemoryState = applyLabInputTransition({
      circuitId: selectedCircuitId,
      previousInputState: inputState,
      nextInputState,
      memoryState,
    });
    const nextSnapshot = createCircuitSnapshot(selectedCircuitId, nextInputState, nextMemoryState);
    const previousDBus =
      snapshot.nodes.find((node) => node.id === 'eight-bit-d-bus')?.state ?? 'XXXXXXXX';
    const nextDBus =
      nextSnapshot.nodes.find((node) => node.id === 'eight-bit-d-bus')?.state ?? 'XXXXXXXX';
    const presetEvents: SimulationEvent[] = [
      {
        tick: nextTick,
        circuitId: selectedCircuitId,
        nodeId: 'eight-bit-d-bus',
        message: `Tick ${nextTick}: Manual D[7:0] changed from ${previousDBus} to ${nextDBus}.`,
      },
      ...createSimulationEvents(nextTick, selectedCircuitId, snapshot, nextSnapshot),
    ];

    setTick(nextTick);
    setInputState(nextInputState);
    setMemoryState(nextMemoryState);
    setSelectedNodeId('eight-bit-d-bus');
    setEvents((currentEvents) => [...presetEvents, ...currentEvents].slice(0, maxTraceEvents));
    setWaveformHistory((currentHistory) =>
      appendProbeSamples(currentHistory, probes, nextSnapshot, nextTick),
    );
  };

  const setThirtyTwoBitPreset = (value: bigint) => {
    if (selectedCircuitId !== 'thirty-two-bit-register') {
      return;
    }

    const nextTick = tick + 1;
    const nextInputState = applyThirtyTwoBitInputValue(inputState, value);
    const nextMemoryState = applyLabInputTransition({
      circuitId: selectedCircuitId,
      previousInputState: inputState,
      nextInputState,
      memoryState,
    });
    const nextSnapshot = createCircuitSnapshot(selectedCircuitId, nextInputState, nextMemoryState);
    const nextHex =
      nextSnapshot.inputs.find((item) => item.label === 'D hex')?.value ?? '0x00000000';
    const presetEvents: SimulationEvent[] = [
      {
        tick: nextTick,
        circuitId: selectedCircuitId,
        nodeId: 'thirty-two-bit-d-bus',
        message: `Tick ${nextTick}: Manual Input D[31:0] changed to ${nextHex}.`,
      },
      ...createSimulationEvents(nextTick, selectedCircuitId, snapshot, nextSnapshot),
    ];

    setTick(nextTick);
    setInputState(nextInputState);
    setMemoryState(nextMemoryState);
    setSelectedNodeId('thirty-two-bit-d-bus');
    setEvents((currentEvents) => [...presetEvents, ...currentEvents].slice(0, maxTraceEvents));
    setWaveformHistory((currentHistory) =>
      appendProbeSamples(currentHistory, probes, nextSnapshot, nextTick),
    );
  };

  const pulseClock = () => {
    if (
      selectedCircuitId !== 'd-flip-flop' &&
      selectedCircuitId !== 'register-cell' &&
      selectedCircuitId !== 'four-bit-register' &&
      selectedCircuitId !== 'eight-bit-register' &&
      selectedCircuitId !== 'thirty-two-bit-register'
    ) {
      return;
    }

    const lowInputState = createClockLowInputState(selectedCircuitId, inputState);
    const lowMemoryState = applyLabInputTransition({
      circuitId: selectedCircuitId,
      previousInputState: inputState,
      nextInputState: lowInputState,
      memoryState,
    });
    const pulseInputState = createPulseClockInputState(selectedCircuitId, lowInputState);
    const pulseMemoryState = applyLabInputTransition({
      circuitId: selectedCircuitId,
      previousInputState: lowInputState,
      nextInputState: pulseInputState,
      memoryState: lowMemoryState,
    });
    const nextTick = tick + 1;
    const pulseSnapshot = createCircuitSnapshot(
      selectedCircuitId,
      pulseInputState,
      pulseMemoryState,
    );
    const pulseEvents = createSimulationEventsForPulse(
      nextTick,
      selectedCircuitId,
      snapshot,
      pulseSnapshot,
    );

    setTick(nextTick);
    setInputState(pulseInputState);
    setMemoryState(pulseMemoryState);
    setSelectedNodeId(
      selectedCircuitId === 'd-flip-flop'
        ? 'dff-edge-detector'
        : selectedCircuitId === 'register-cell'
          ? 'register-cell-flip-flop'
          : selectedCircuitId === 'four-bit-register'
            ? 'four-bit-edge-detector'
            : selectedCircuitId === 'eight-bit-register'
              ? 'eight-bit-edge-detector'
              : 'thirty-two-bit-edge-detector',
    );
    setEvents((currentEvents) => [...pulseEvents, ...currentEvents].slice(0, maxTraceEvents));
    setWaveformHistory((currentHistory) =>
      appendProbeSamples(currentHistory, probes, pulseSnapshot, nextTick),
    );
  };

  const resetWorkspace = () => {
    const nextInputState = getInitialLabInputState();
    const nextMemoryState = getInitialLabMemoryState();
    const nextSnapshot = createCircuitSnapshot(selectedCircuitId, nextInputState, nextMemoryState);
    const reusableProbes = probes.filter((probe) =>
      nextSnapshot.nodes.some((node) => node.id === probe.nodeId),
    );
    const nextProbes =
      reusableProbes.length > 0 ? reusableProbes : createDefaultProbes(selectedCircuitId, nextSnapshot);

    setIsRunning(false);
    setTick(0);
    setInputState(nextInputState);
    setMemoryState(nextMemoryState);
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

          {selectedCircuitId === 'thirty-two-bit-register' ? (
            <ThirtyTwoBitInputControls
              controls={manualInputControls}
              onSetInput={setManualInput}
            />
          ) : (
            <ManualInputControls controls={manualInputControls} onSetInput={setManualInput} />
          )}
          {selectedCircuitId === 'four-bit-register' && (
            <FourBitPresetControls onSetPreset={setFourBitPreset} />
          )}
          {selectedCircuitId === 'eight-bit-register' && (
            <EightBitPresetControls onSetPreset={setEightBitPreset} />
          )}
          {selectedCircuitId === 'eight-bit-register' && (
            <EightBitRegisterViewSelector
              value={eightBitRegisterView}
              onChange={setEightBitRegisterView}
            />
          )}
          {selectedCircuitId === 'thirty-two-bit-register' && (
            <ThirtyTwoBitPresetControls onSetPreset={setThirtyTwoBitPreset} />
          )}
          {supportsPulseClock(selectedCircuitId) && (
            <div className="lab-pulse-row">
              <button className="primary" type="button" onClick={pulseClock}>
                Pulse Clock
              </button>
              <span>drives Clock low, then applies one rising edge</span>
            </div>
          )}

          <CircuitCanvas
            eightBitRegisterView={eightBitRegisterView}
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

function createSimulationEventsForPulse(
  tick: number,
  circuitId: LabCircuitId,
  previous: CircuitSnapshot,
  current: CircuitSnapshot,
): SimulationEvent[] {
  return [
    {
      tick,
      circuitId,
      message: `Tick ${tick}: Pulse Clock: rising edge detected.`,
    },
    ...createSimulationEvents(tick, circuitId, previous, current),
  ];
}

function supportsPulseClock(circuitId: LabCircuitId) {
  return (
    circuitId === 'd-flip-flop' ||
    circuitId === 'register-cell' ||
    circuitId === 'four-bit-register' ||
    circuitId === 'eight-bit-register' ||
    circuitId === 'thirty-two-bit-register'
  );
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

function FourBitPresetControls({ onSetPreset }: { onSetPreset: (value: number) => void }) {
  return (
    <div className="lab-preset-inputs" aria-label="4-bit input presets">
      <span>D bus presets</span>
      {[0, 1, 10, 15].map((value) => (
        <button key={value} type="button" onClick={() => onSetPreset(value)}>
          D = {value.toString(2).padStart(4, '0')}
        </button>
      ))}
    </div>
  );
}

function EightBitPresetControls({ onSetPreset }: { onSetPreset: (value: number) => void }) {
  return (
    <div className="lab-preset-inputs" aria-label="8-bit input presets">
      <span>D bus presets</span>
      {[0, 1, 15, 170, 240, 255].map((value) => (
        <button key={value} type="button" onClick={() => onSetPreset(value)}>
          D = {value.toString(2).padStart(8, '0')}
        </button>
      ))}
    </div>
  );
}

function EightBitRegisterViewSelector({
  value,
  onChange,
}: {
  value: EightBitRegisterViewMode;
  onChange: (value: EightBitRegisterViewMode) => void;
}) {
  const options: Array<{ id: EightBitRegisterViewMode; label: string }> = [
    { id: 'state', label: 'State View' },
    { id: 'mechanism', label: 'Mechanism View' },
    { id: 'physical', label: 'Physical Cutaway View' },
  ];

  return (
    <div className="lab-view-selector" aria-label="8-bit register view selector">
      <span>8-bit register view</span>
      <div>
        {options.map((option) => (
          <button
            key={option.id}
            className={value === option.id ? 'active' : ''}
            type="button"
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ThirtyTwoBitPresetControls({
  onSetPreset,
}: {
  onSetPreset: (value: bigint) => void;
}) {
  const presets = [
    { label: '0x00000000', value: 0x00000000n },
    { label: '0x00000001', value: 0x00000001n },
    { label: '0x0000000F', value: 0x0000000fn },
    { label: '0x000000FF', value: 0x000000ffn },
    { label: '0x0000FFFF', value: 0x0000ffffn },
    { label: '0xAAAAAAAA', value: 0xaaaaaaaan },
    { label: '0x55555555', value: 0x55555555n },
    { label: '0xFFFFFFFF', value: 0xffffffffn },
  ];

  return (
    <div className="lab-preset-inputs" aria-label="32-bit input presets">
      <span>D bus presets</span>
      {presets.map((preset) => (
        <button key={preset.label} type="button" onClick={() => onSetPreset(preset.value)}>
          D = {preset.label}
        </button>
      ))}
    </div>
  );
}

function ThirtyTwoBitInputControls({
  controls,
  onSetInput,
}: {
  controls: LabManualInputControl[];
  onSetInput: (input: LabManualInputControl, value: 0 | 1) => void;
}) {
  const writeEnable = controls.find((control) => control.id === 'thirtyTwoBitWriteEnable');
  const clock = controls.find((control) => control.id === 'thirtyTwoBitClock');

  return (
    <div className="lab-word32-editor" aria-label="32-bit manual input controls">
      <div className="lab-word32-control-row">
        {writeEnable && <CompactBitToggle input={writeEnable} onSetInput={onSetInput} />}
        {clock && <CompactBitToggle input={clock} onSetInput={onSetInput} />}
      </div>
      {[3, 2, 1, 0].map((byte) => {
        const highBit = byte * 8 + 7;
        const lowBit = byte * 8;
        const byteControls = controls.filter((control) => {
          const match = control.id.match(/^thirtyTwoBitD(\d+)$/);
          if (!match) return false;
          const bit = Number(match[1]);
          return bit >= lowBit && bit <= highBit;
        });

        return (
          <div key={byte} className="lab-word32-byte">
            <span>
              Byte {byte}: D{highBit}-D{lowBit}
            </span>
            <div>
              {byteControls.map((control) => (
                <CompactBitToggle
                  key={control.id}
                  input={control}
                  onSetInput={onSetInput}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CompactBitToggle({
  input,
  onSetInput,
}: {
  input: LabManualInputControl;
  onSetInput: (input: LabManualInputControl, value: 0 | 1) => void;
}) {
  return (
    <button
      className={`lab-compact-bit ${input.value === 1 ? 'active' : ''}`}
      type="button"
      onClick={() => onSetInput(input, input.value === 1 ? 0 : 1)}
      title={`${input.label} = ${input.value}`}
    >
      <span>{input.label}</span>
      <strong>{input.value}</strong>
    </button>
  );
}

function CircuitCanvas({
  eightBitRegisterView,
  selectedNodeId,
  snapshot,
  onSelectNode,
}: {
  eightBitRegisterView: EightBitRegisterViewMode;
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

  if (snapshot.circuitId === 'nand') {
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

  if (snapshot.circuitId === 'sr-latch') {
    return (
      <div className="lab-circuit-canvas lab-stateful-canvas">
        <div className="lab-stateful-row">
          <NodeButton node={getNode('sr-input-sbar')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton className="wide" node={getNode('sr-upper-nand')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton node={getNode('sr-output-q')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        </div>
        <div className="lab-feedback-row">
          <NodeButton node={getNode('sr-feedback-qbar')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton className="wide" node={getNode('sr-latch-core')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton node={getNode('sr-feedback-q')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        </div>
        <div className="lab-stateful-row">
          <NodeButton node={getNode('sr-input-rbar')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton className="wide" node={getNode('sr-lower-nand')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton node={getNode('sr-output-qbar')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        </div>
      </div>
    );
  }

  if (snapshot.circuitId === 'd-latch') {
    return (
      <div className="lab-circuit-canvas lab-stateful-canvas">
        <div className="lab-stateful-row">
          <NodeButton node={getNode('d-latch-input-d')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton node={getNode('d-latch-not-d')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton node={getNode('d-latch-rbar')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        </div>
        <div className="lab-stateful-row">
          <NodeButton node={getNode('d-latch-input-enable')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton node={getNode('d-latch-sbar')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton className="wide" node={getNode('d-latch-sr-core')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        </div>
        <div className="lab-stateful-row">
          <NodeButton node={getNode('d-latch-output-q')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton node={getNode('d-latch-output-qbar')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        </div>
      </div>
    );
  }

  if (snapshot.circuitId === 'd-flip-flop') {
    return (
      <div className="lab-circuit-canvas lab-stateful-canvas">
        <div className="lab-stateful-row">
          <NodeButton node={getNode('dff-input-d')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton className="wide" node={getNode('dff-master-latch')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton className="wide" node={getNode('dff-slave-latch')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton node={getNode('dff-output-q')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        </div>
        <div className="lab-stateful-row">
          <NodeButton node={getNode('dff-input-clock')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton className="wide" node={getNode('dff-edge-detector')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton node={getNode('dff-output-qbar')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        </div>
      </div>
    );
  }

  if (snapshot.circuitId === 'register-cell') {
    return (
      <div className="lab-circuit-canvas lab-stateful-canvas">
        <div className="lab-stateful-row">
          <NodeButton node={getNode('register-cell-input-d')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton node={getNode('register-cell-input-we')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton node={getNode('register-cell-input-clock')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        </div>
        <div className="lab-stateful-row">
          <NodeButton node={getNode('register-cell-feedback')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton className="wide" node={getNode('register-cell-mux')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton className="wide" node={getNode('register-cell-flip-flop')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        </div>
        <div className="lab-stateful-row">
          <NodeButton node={getNode('register-cell-output-q')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          <NodeButton node={getNode('register-cell-output-qbar')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        </div>
      </div>
    );
  }

  if (snapshot.circuitId === 'four-bit-register') {
    return (
    <div className="lab-circuit-canvas lab-stateful-canvas">
      <div className="lab-stateful-row">
        <NodeButton className="wide" node={getNode('four-bit-d-bus')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton node={getNode('four-bit-write-enable')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton node={getNode('four-bit-clock')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton className="wide" node={getNode('four-bit-edge-detector')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
      </div>
      <div className="lab-bit-grid">
        {[3, 2, 1, 0].map((bit) => (
          <div key={bit} className="lab-bit-column">
            <NodeButton node={getNode(`four-bit-d${bit}`)} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
            <NodeButton node={getNode(`four-bit-cell-${bit}`)} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
            <NodeButton node={getNode(`four-bit-q${bit}`)} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          </div>
        ))}
      </div>
      <div className="lab-feedback-row">
        <NodeButton className="wide" node={getNode('four-bit-write-path')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton className="wide" node={getNode('four-bit-hold-path')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton className="wide" node={getNode('four-bit-q-bus')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
      </div>
    </div>
    );
  }

  if (snapshot.circuitId === 'eight-bit-register') {
    if (eightBitRegisterView === 'state') {
      return (
        <EightBitRegisterStateView
          getNode={getNode}
          selectedNodeId={selectedNodeId}
          onSelectNode={onSelectNode}
        />
      );
    }

    if (eightBitRegisterView === 'physical') {
      return (
        <EightBitRegisterPhysicalCutaway
          selectedNodeId={selectedNodeId}
          snapshot={snapshot}
          onSelectNode={onSelectNode}
        />
      );
    }

    return (
      <EightBitRegisterCutaway
        selectedNodeId={selectedNodeId}
        snapshot={snapshot}
        onSelectNode={onSelectNode}
      />
    );
  }

  return (
    <div className="lab-circuit-canvas lab-stateful-canvas">
      <div className="lab-stateful-row">
        <NodeButton className="wide" node={getNode('thirty-two-bit-d-bus')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton node={getNode('thirty-two-bit-write-enable')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton node={getNode('thirty-two-bit-clock')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton className="wide" node={getNode('thirty-two-bit-edge-detector')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
      </div>
      <div className="lab-byte-grid">
        {[3, 2, 1, 0].map((byte) => (
          <div key={byte} className="lab-byte-column">
            <NodeButton node={getNode(`thirty-two-bit-d-byte-${byte}`)} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
            <NodeButton node={getNode(`thirty-two-bit-q-byte-${byte}`)} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          </div>
        ))}
      </div>
      <div className="lab-stateful-row">
        <NodeButton node={getNode('thirty-two-bit-d31')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton node={getNode('thirty-two-bit-d0')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton className="wide" node={getNode('thirty-two-bit-register-array')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton node={getNode('thirty-two-bit-q31')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton node={getNode('thirty-two-bit-q0')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
      </div>
      <div className="lab-feedback-row">
        <NodeButton className="wide" node={getNode('thirty-two-bit-write-path')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton className="wide" node={getNode('thirty-two-bit-hold-path')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton className="wide" node={getNode('thirty-two-bit-q-bus')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
      </div>
    </div>
  );
}

function EightBitRegisterStateView({
  getNode,
  selectedNodeId,
  onSelectNode,
}: {
  getNode: (id: string) => InspectableNode | undefined;
  selectedNodeId: string | undefined;
  onSelectNode: (nodeId: string) => void;
}) {
  return (
    <div className="lab-circuit-canvas lab-stateful-canvas">
      <div className="lab-stateful-row">
        <NodeButton className="wide" node={getNode('eight-bit-d-bus')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton node={getNode('eight-bit-write-enable')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton node={getNode('eight-bit-clock')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton className="wide" node={getNode('eight-bit-edge-detector')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
      </div>
      <div className="lab-bit-grid eight-bit">
        {[7, 6, 5, 4, 3, 2, 1, 0].map((bit) => (
          <div key={bit} className="lab-bit-column">
            <NodeButton node={getNode(`eight-bit-d${bit}`)} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
            <NodeButton node={getNode(`eight-bit-cell-${bit}`)} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
            <NodeButton node={getNode(`eight-bit-q${bit}`)} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
          </div>
        ))}
      </div>
      <div className="lab-feedback-row">
        <NodeButton className="wide" node={getNode('eight-bit-write-path')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton className="wide" node={getNode('eight-bit-hold-path')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
        <NodeButton className="wide" node={getNode('eight-bit-q-bus')} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
      </div>
    </div>
  );
}

function EightBitRegisterCutaway({
  selectedNodeId,
  snapshot,
  onSelectNode,
}: {
  selectedNodeId: string | undefined;
  snapshot: CircuitSnapshot;
  onSelectNode: (nodeId: string) => void;
}) {
  const getNode = (id: string) => snapshot.nodes.find((node) => node.id === id);
  const selectedBit = getSelectedEightBitCell(selectedNodeId);
  const writeEnable = getNode('eight-bit-write-enable');
  const clock = getNode('eight-bit-clock');
  const edge = getNode('eight-bit-edge-detector');
  const dBus = getNode('eight-bit-d-bus');
  const qBus = getNode('eight-bit-q-bus');
  const writePath = getNode('eight-bit-write-path');
  const holdPath = getNode('eight-bit-hold-path');
  const selectedD = getNode(`eight-bit-d${selectedBit}`);
  const selectedCell = getNode(`eight-bit-cell-${selectedBit}`);
  const selectedQ = getNode(`eight-bit-q${selectedBit}`);
  const writeActive = writeEnable?.signal === 1;
  const edgeActive = edge?.signal === 1;

  return (
    <div className="lab-circuit-canvas lab-register-cutaway" aria-label="8-bit register cutaway">
      <div className="cutaway-chip">
        <div className="chip-lid">
          <span>opened 8-bit register package</span>
          <strong>8 one-bit cells under shared control rails</strong>
        </div>

        <button
          className={`chip-rail clock-rail ${clock?.signal === 1 ? 'active' : ''}`}
          type="button"
          onClick={() => onSelectNode('eight-bit-clock')}
        >
          <span>Clock rail</span>
          <strong>{clock?.signal ?? 'X'}</strong>
        </button>

        <button
          className={`chip-rail enable-rail ${writeActive ? 'active' : 'dimmed'}`}
          type="button"
          onClick={() => onSelectNode('eight-bit-write-enable')}
        >
          <span>Write Enable rail</span>
          <strong>{writeEnable?.signal ?? 'X'}</strong>
        </button>

        <div className="chip-bus-row">
          <button
            className={`cutaway-bus input-bus ${writeActive ? 'active' : 'dimmed'}`}
            type="button"
            onClick={() => onSelectNode('eight-bit-d-bus')}
          >
            <span>D bus entering</span>
            <strong>{dBus?.state ?? 'XXXXXXXX'}</strong>
          </button>
          <button
            className={`cutaway-path-pill ${writeActive ? 'active' : 'blocked'}`}
            type="button"
            onClick={() => onSelectNode('eight-bit-write-path')}
          >
            <span>write path</span>
            <strong>{writeActive ? 'selected' : 'blocked'}</strong>
          </button>
          <button
            className={`cutaway-path-pill ${writeActive ? 'blocked' : 'active'}`}
            type="button"
            onClick={() => onSelectNode('eight-bit-hold-path')}
          >
            <span>hold path</span>
            <strong>{writeActive ? 'idle' : 'feedback'}</strong>
          </button>
          <button
            className="cutaway-bus output-bus"
            type="button"
            onClick={() => onSelectNode('eight-bit-q-bus')}
          >
            <span>Q bus leaving</span>
            <strong>{qBus?.state ?? 'XXXXXXXX'}</strong>
          </button>
        </div>

        <div className="cell-cutaway-array" aria-label="8 one-bit register cells">
          {[7, 6, 5, 4, 3, 2, 1, 0].map((bit) => {
            const dNode = getNode(`eight-bit-d${bit}`);
            const cellNode = getNode(`eight-bit-cell-${bit}`);
            const qNode = getNode(`eight-bit-q${bit}`);
            const isSelected = selectedBit === bit;
            const qActive = qNode?.signal === 1;

            return (
              <button
                key={bit}
                className={`cutaway-cell ${qActive ? 'charged' : 'idle'} ${
                  isSelected ? 'selected' : ''
                } ${writeActive ? 'write-mode' : 'hold-mode'}`}
                type="button"
                onClick={() => onSelectNode(`eight-bit-cell-${bit}`)}
              >
                <span className="cell-cap">bit {bit}</span>
                <span className="cell-metal input-pad">D{bit}: {dNode?.signal ?? 'X'}</span>
                <span className="cell-core">
                  <i />
                  <b>{cellNode?.signal ?? 'X'}</b>
                </span>
                <span className="cell-metal output-pad">Q{bit}: {qNode?.signal ?? 'X'}</span>
              </button>
            );
          })}
        </div>

        <button
          className={`edge-detector-chip ${edgeActive ? 'active' : ''}`}
          type="button"
          onClick={() => onSelectNode('eight-bit-edge-detector')}
        >
          <span>rising edge detector</span>
          <strong>{edgeActive ? 'edge seen' : 'no edge'}</strong>
        </button>
      </div>

      <div className="cell-mechanism-panel">
        <div className="mechanism-heading">
          <span>selected mechanism</span>
          <strong>1-bit cell {selectedBit}</strong>
        </div>
        <div className="mechanism-stage">
          <button
            className={`mechanism-node ${selectedD?.signal === 1 ? 'active' : 'dimmed'}`}
            type="button"
            onClick={() => onSelectNode(`eight-bit-d${selectedBit}`)}
          >
            <span>data contact</span>
            <strong>D{selectedBit} = {selectedD?.signal ?? 'X'}</strong>
          </button>
          <button
            className={`mechanism-node ${writeActive ? 'active' : 'dimmed'}`}
            type="button"
            onClick={() => onSelectNode('eight-bit-write-path')}
          >
            <span>write gate</span>
            <strong>{writeActive ? 'D path open' : 'path blocked'}</strong>
          </button>
          <button
            className={`mechanism-node ${writeActive ? 'dimmed' : 'active'}`}
            type="button"
            onClick={() => onSelectNode('eight-bit-hold-path')}
          >
            <span>feedback latch</span>
            <strong>{writeActive ? 'standing by' : 'Q recirculates'}</strong>
          </button>
          <button
            className={`mechanism-node ${edgeActive ? 'active' : 'dimmed'}`}
            type="button"
            onClick={() => onSelectNode('eight-bit-edge-detector')}
          >
            <span>clock tooth</span>
            <strong>{edgeActive ? 'capture edge' : 'waiting'}</strong>
          </button>
          <button
            className={`mechanism-node ${selectedQ?.signal === 1 ? 'active' : 'dimmed'}`}
            type="button"
            onClick={() => onSelectNode(`eight-bit-q${selectedBit}`)}
          >
            <span>stored output</span>
            <strong>Q{selectedBit} = {selectedQ?.signal ?? 'X'}</strong>
          </button>
        </div>
        <p>{selectedCell?.explanation}</p>
      </div>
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
