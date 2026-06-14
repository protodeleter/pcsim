import { useState } from 'react';
import { simulateCmosNand } from '../sim/cmos';
import { signalToBit } from '../sim/signal';
import type { SignalBit } from '../types';

type NandViewMode = 'schematic' | 'structural';
type NandTransistorId = 'pmosA' | 'pmosB' | 'nmosA' | 'nmosB';
type NandTransistorKind = 'pMOS' | 'nMOS';
type NandInputName = 'A' | 'B';

interface CmosNandGateProps {
  inputA: SignalBit;
  inputB: SignalBit;
  onSetInputA: (value: SignalBit) => void;
  onSetInputB: (value: SignalBit) => void;
  onToggleInputA: () => void;
  onToggleInputB: () => void;
  onReset: () => void;
}

interface NandTransistorConfig {
  id: NandTransistorId;
  kind: NandTransistorKind;
  inputName: NandInputName;
  className: string;
  role: string;
}

interface NandState {
  outputY: SignalBit;
  pmosAOn: boolean;
  pmosBOn: boolean;
  nmosAOn: boolean;
  nmosBOn: boolean;
  pullUpActive: boolean;
  pullDownActive: boolean;
}

const viewModes: Array<{ id: NandViewMode; title: string; summary: string }> = [
  {
    id: 'schematic',
    title: 'Schematic View',
    summary: 'Logic first: parallel pMOS pull-up, series nMOS pull-down, and output Y.',
  },
  {
    id: 'structural',
    title: 'Structural CMOS View',
    summary: 'Device arrangement: two upper pMOS branches and two stacked lower nMOS devices.',
  },
];

const transistorConfigs: Record<NandTransistorId, NandTransistorConfig> = {
  pmosA: {
    id: 'pmosA',
    kind: 'pMOS',
    inputName: 'A',
    className: 'nand-pmos-a',
    role: 'parallel pull-up branch',
  },
  pmosB: {
    id: 'pmosB',
    kind: 'pMOS',
    inputName: 'B',
    className: 'nand-pmos-b',
    role: 'parallel pull-up branch',
  },
  nmosA: {
    id: 'nmosA',
    kind: 'nMOS',
    inputName: 'A',
    className: 'nand-nmos-a',
    role: 'upper series pull-down',
  },
  nmosB: {
    id: 'nmosB',
    kind: 'nMOS',
    inputName: 'B',
    className: 'nand-nmos-b',
    role: 'lower series pull-down',
  },
};

const truthRows: Array<{ inputA: SignalBit; inputB: SignalBit; outputY: SignalBit }> = [
  { inputA: 0, inputB: 0, outputY: 1 },
  { inputA: 0, inputB: 1, outputY: 1 },
  { inputA: 1, inputB: 0, outputY: 1 },
  { inputA: 1, inputB: 1, outputY: 0 },
];

function getNandState(inputA: SignalBit, inputB: SignalBit): NandState {
  const nandSim = simulateCmosNand(inputA, inputB);

  return {
    outputY: signalToBit(nandSim.outputY),
    pmosAOn: nandSim.pmosAOn,
    pmosBOn: nandSim.pmosBOn,
    nmosAOn: nandSim.nmosAOn,
    nmosBOn: nandSim.nmosBOn,
    pullUpActive: nandSim.pullUpActive,
    pullDownActive: nandSim.pullDownActive,
  };
}

export function CmosNandGate({
  inputA,
  inputB,
  onSetInputA,
  onSetInputB,
  onToggleInputA,
  onToggleInputB,
  onReset,
}: CmosNandGateProps) {
  const [viewMode, setViewMode] = useState<NandViewMode>('schematic');
  const [inspectedTransistor, setInspectedTransistor] = useState<NandTransistorId | null>(null);
  const nandState = getNandState(inputA, inputB);
  const selectedConfig = inspectedTransistor ? transistorConfigs[inspectedTransistor] : null;
  const activeView = viewModes.find((mode) => mode.id === viewMode) ?? viewModes[0];

  const getGateValue = (inputName: NandInputName) => (inputName === 'A' ? inputA : inputB);
  const getTransistorOn = (id: NandTransistorId) => {
    if (id === 'pmosA') return nandState.pmosAOn;
    if (id === 'pmosB') return nandState.pmosBOn;
    if (id === 'nmosA') return nandState.nmosAOn;
    return nandState.nmosBOn;
  };

  return (
    <section className="nand-workbench" aria-label="CMOS NAND gate demo">
      <div className="control-panel" aria-label="CMOS NAND controls">
        <button
          className={inputA === 0 ? 'selected' : ''}
          type="button"
          onClick={() => onSetInputA(0)}
        >
          Set A = 0
        </button>
        <button
          className={inputA === 1 ? 'selected' : ''}
          type="button"
          onClick={() => onSetInputA(1)}
        >
          Set A = 1
        </button>
        <button className="primary" type="button" onClick={onToggleInputA}>
          Toggle A
        </button>
        <button
          className={inputB === 0 ? 'selected' : ''}
          type="button"
          onClick={() => onSetInputB(0)}
        >
          Set B = 0
        </button>
        <button
          className={inputB === 1 ? 'selected' : ''}
          type="button"
          onClick={() => onSetInputB(1)}
        >
          Set B = 1
        </button>
        <button className="primary" type="button" onClick={onToggleInputB}>
          Toggle B
        </button>
        <button type="button" onClick={onReset}>
          Reset
        </button>
      </div>

      <div className="nand-view-panel" aria-label="CMOS NAND view mode">
        {viewModes.map((mode) => (
          <button
            key={mode.id}
            className={viewMode === mode.id ? 'active' : ''}
            type="button"
            onClick={() => setViewMode(mode.id)}
          >
            <span>{mode.title}</span>
            <strong>{mode.summary}</strong>
          </button>
        ))}
      </div>

      {viewMode === 'schematic' && (
        <SchematicNandView
          inputA={inputA}
          inputB={inputB}
          nandState={nandState}
          inspectedTransistor={inspectedTransistor}
          onInspect={setInspectedTransistor}
        />
      )}

      {viewMode === 'structural' && (
        <StructuralCmosView
          inputA={inputA}
          inputB={inputB}
          nandState={nandState}
          inspectedTransistor={inspectedTransistor}
          onInspect={setInspectedTransistor}
        />
      )}

      <aside className="lesson-panel">
        <p>
          Unlike the inverter, the NAND gate has two inputs. The pMOS transistors form a parallel
          pull-up network. The nMOS transistors form a series pull-down network. The output becomes
          0 only when both A and B are 1.
        </p>

        <div className="not-equation" aria-label="NAND gate equation">
          <span>NAND relationship</span>
          <strong>Y = NOT (A AND B)</strong>
        </div>

        <div className="nand-view-explanation" aria-label={`${activeView.title} explanation`}>
          <span>{activeView.title}</span>
          <p>{getViewExplanation(viewMode)}</p>
        </div>

        <div className="state-cards" aria-label="Current NAND state">
          <StatusCard label="Input A" value={String(inputA)} />
          <StatusCard label="Input B" value={String(inputB)} />
          <StatusCard
            label="Pull-up"
            value={nandState.pullUpActive ? 'Y pulled up to VDD' : 'pull-up blocked'}
            active={nandState.pullUpActive}
          />
          <StatusCard
            label="Pull-down"
            value={nandState.pullDownActive ? 'Y pulled down to GND' : 'series path blocked'}
            active={nandState.pullDownActive}
          />
          <StatusCard label="Output Y" value={`Y = ${nandState.outputY}`} active />
        </div>

        <TruthTable inputA={inputA} inputB={inputB} />

        {selectedConfig ? (
          <InspectNandTransistorPanel
            config={selectedConfig}
            gateValue={getGateValue(selectedConfig.inputName)}
            isOn={getTransistorOn(selectedConfig.id)}
            pullDownActive={nandState.pullDownActive}
          />
        ) : (
          <div className="inspect-placeholder">
            <span>Inspect Transistor</span>
            <p>Click any pMOS or nMOS block to inspect its gate input and current state.</p>
          </div>
        )}
      </aside>
    </section>
  );
}

function getViewExplanation(viewMode: NandViewMode) {
  if (viewMode === 'schematic') {
    return 'Schematic View explains the logic: if either pMOS branch is ON, Y is pulled up; only two ON nMOS devices in series can pull Y down.';
  }

  if (viewMode === 'structural') {
    return 'Structural CMOS View explains the transistor arrangement: the pMOS devices are separate upper branches, while the nMOS devices are stacked below the output.';
  }
}

interface NandViewProps {
  inputA: SignalBit;
  inputB: SignalBit;
  nandState: NandState;
  inspectedTransistor: NandTransistorId | null;
  onInspect: (id: NandTransistorId) => void;
}

function SchematicNandView({
  inputA,
  inputB,
  nandState,
  inspectedTransistor,
  onInspect,
}: NandViewProps) {
  return (
    <div
      className={`nand-canvas y-${nandState.outputY}`}
      aria-label={`CMOS NAND schematic with input A ${inputA}, input B ${inputB}, and output Y ${nandState.outputY}`}
    >
      <div className="nand-build-note">
        CMOS NAND: pMOS transistors in parallel above the output, nMOS transistors in series below
        it.
      </div>

      <InputNode className="nand-input-a" label="Input A" value={inputA} />
      <InputNode className="nand-input-b" label="Input B" value={inputB} />

      <GateWire className="nand-a-bus" active={inputA === 1} />
      <GateWire className="nand-b-bus" active={inputB === 1} />
      <GateWire className="nand-a-to-pmos" active={inputA === 1} label="A to pMOS gate" />
      <GateWire className="nand-b-to-pmos" active={inputB === 1} label="B to pMOS gate" />
      <GateWire className="nand-a-to-nmos" active={inputA === 1} label="A to nMOS gate" />
      <GateWire className="nand-b-to-nmos" active={inputB === 1} label="B to nMOS gate" />

      <div className="nand-supply-node nand-vdd-node">
        <span>VDD / power</span>
        <strong>1</strong>
      </div>

      <NetworkLabel
        className="nand-pull-up-label"
        title="pMOS parallel pull-up"
        state={nandState.pullUpActive ? 'at least one branch ON' : 'both branches OFF'}
        active={nandState.pullUpActive}
      />

      <PathWire className="nand-vdd-drop" active={nandState.pullUpActive} />
      <PathWire className="nand-vdd-spine" active={nandState.pullUpActive} />
      <PathWire className="nand-pmos-a-branch" active={nandState.pmosAOn} />
      <PathWire className="nand-pmos-b-branch" active={nandState.pmosBOn} />
      <PathWire className="nand-pmos-output-spine" active={nandState.pullUpActive} />
      <PathWire className="nand-output-link" active />

      <NandTransistorBlock
        config={transistorConfigs.pmosA}
        gateValue={inputA}
        isOn={nandState.pmosAOn}
        isSelected={inspectedTransistor === 'pmosA'}
        onInspect={() => onInspect('pmosA')}
      />
      <NandTransistorBlock
        config={transistorConfigs.pmosB}
        gateValue={inputB}
        isOn={nandState.pmosBOn}
        isSelected={inspectedTransistor === 'pmosB'}
        onInspect={() => onInspect('pmosB')}
      />

      <OutputNode outputY={nandState.outputY} />

      <NetworkLabel
        className="nand-pull-down-label"
        title="nMOS series pull-down"
        state={nandState.pullDownActive ? 'both series transistors ON' : 'series path blocked'}
        active={nandState.pullDownActive}
      />

      <PathWire className="nand-output-to-nmos" active={nandState.pullDownActive} />
      <PathWire className="nand-nmos-series-top" active={nandState.pullDownActive} />
      <PathWire className="nand-nmos-series-middle" active={nandState.pullDownActive} />
      <PathWire className="nand-nmos-series-bottom" active={nandState.pullDownActive} />

      <NandTransistorBlock
        config={transistorConfigs.nmosA}
        gateValue={inputA}
        isOn={nandState.nmosAOn}
        isSelected={inspectedTransistor === 'nmosA'}
        onInspect={() => onInspect('nmosA')}
      />
      <NandTransistorBlock
        config={transistorConfigs.nmosB}
        gateValue={inputB}
        isOn={nandState.nmosBOn}
        isSelected={inspectedTransistor === 'nmosB'}
        onInspect={() => onInspect('nmosB')}
      />

      <div className="nand-supply-node nand-gnd-node">
        <span>GND / ground</span>
        <strong>0</strong>
      </div>
    </div>
  );
}

function StructuralCmosView({
  inputA,
  inputB,
  nandState,
  inspectedTransistor,
  onInspect,
}: NandViewProps) {
  return (
    <div
      className={`nand-canvas nand-structural-canvas y-${nandState.outputY}`}
      aria-label={`Structural CMOS NAND view with input A ${inputA}, input B ${inputB}, and output Y ${nandState.outputY}`}
    >
      <div className="nand-build-note">
        Structural CMOS view: pMOS A and pMOS B are parallel pull-up branches above Y. nMOS A and
        nMOS B are stacked in series below Y.
      </div>

      <div className="struct-input-stack">
        <InlineInput label="A" value={inputA} />
        <InlineInput label="B" value={inputB} />
      </div>

      <div className={`struct-rail struct-vdd ${nandState.pullUpActive ? 'active' : ''}`}>
        <span>VDD / logic 1</span>
        <strong>1</strong>
      </div>
      <div className={`struct-rail struct-gnd ${nandState.pullDownActive ? 'active' : ''}`}>
        <span>GND / logic 0</span>
        <strong>0</strong>
      </div>

      <div className="struct-output-column" aria-hidden="true" />
      <span className="struct-output-label">Output Y</span>
      <span className="struct-equation-label">Y = NOT(A AND B)</span>

      <StructuralPath className="struct-vdd-to-branches" active={nandState.pullUpActive} />
      <StructuralPath className="struct-pmos-a-input" active={nandState.pmosAOn} />
      <StructuralPath className="struct-pmos-b-input" active={nandState.pmosBOn} />
      <StructuralPath className="struct-pmos-a-to-y" active={nandState.pmosAOn} />
      <StructuralPath className="struct-pmos-b-to-y" active={nandState.pmosBOn} />
      <StructuralPath className="struct-y-to-nmos" active={nandState.pullDownActive} />
      <StructuralPath className="struct-nmos-to-gnd" active={nandState.pullDownActive} />

      <div className="struct-output-node">
        <OutputNode outputY={nandState.outputY} />
      </div>

      <div className="struct-pmos-network" aria-label="Parallel pMOS pull-up network">
        <span className="struct-network-title">pMOS parallel pull-up network</span>
        <StructuralBranch
          config={transistorConfigs.pmosA}
          gateValue={inputA}
          isOn={nandState.pmosAOn}
          isSelected={inspectedTransistor === 'pmosA'}
          onInspect={() => onInspect('pmosA')}
        />
        <StructuralBranch
          config={transistorConfigs.pmosB}
          gateValue={inputB}
          isOn={nandState.pmosBOn}
          isSelected={inspectedTransistor === 'pmosB'}
          onInspect={() => onInspect('pmosB')}
        />
      </div>

      <div className="struct-nmos-network" aria-label="Series nMOS pull-down network">
        <span className="struct-network-title">nMOS series pull-down network</span>
        <StructuralStackDevice
          config={transistorConfigs.nmosA}
          gateValue={inputA}
          isOn={nandState.nmosAOn}
          pathActive={nandState.pullDownActive}
          isSelected={inspectedTransistor === 'nmosA'}
          onInspect={() => onInspect('nmosA')}
        />
        <div className={`struct-series-node ${nandState.pullDownActive ? 'active' : ''}`}>
          shared diffusion node
        </div>
        <StructuralStackDevice
          config={transistorConfigs.nmosB}
          gateValue={inputB}
          isOn={nandState.nmosBOn}
          pathActive={nandState.pullDownActive}
          isSelected={inspectedTransistor === 'nmosB'}
          onInspect={() => onInspect('nmosB')}
        />
      </div>

      <div
        className={`struct-path-note ${nandState.outputY === 1 ? 'pulled-up' : 'pulled-down'}`}
      >
        <span>Active conducting path during switching</span>
        <strong>
          {nandState.outputY === 1
            ? 'output pulled up to VDD'
            : 'output pulled down to GND'}
        </strong>
      </div>
    </div>
  );
}

interface InputNodeProps {
  className: string;
  label: string;
  value: SignalBit;
}

function InputNode({ className, label, value }: InputNodeProps) {
  return (
    <div className={`nand-input-node ${className} ${value === 1 ? 'high' : 'low'}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function InlineInput({ label, value }: { label: NandInputName; value: SignalBit }) {
  return (
    <div className={`struct-input ${value === 1 ? 'high' : 'low'}`}>
      <span>Input {label}</span>
      <strong>{value}</strong>
    </div>
  );
}

interface WireProps {
  className: string;
  active: boolean;
  label?: string;
}

function GateWire({ className, active, label }: WireProps) {
  return (
    <div className={`nand-gate-wire ${className} ${active ? 'high' : 'low'}`}>
      {label && <span>{label}</span>}
    </div>
  );
}

function PathWire({ className, active }: WireProps) {
  return (
    <div className={`nand-path-wire ${className} ${active ? 'active' : ''}`} aria-hidden="true" />
  );
}

function StructuralPath({ className, active }: WireProps) {
  return (
    <div
      className={`struct-path ${className} ${active ? 'active' : ''}`}
      aria-hidden="true"
    />
  );
}

interface NetworkLabelProps {
  className: string;
  title: string;
  state: string;
  active: boolean;
}

function NetworkLabel({ className, title, state, active }: NetworkLabelProps) {
  return (
    <div className={`nand-network-label ${className} ${active ? 'active' : ''}`}>
      <span>{title}</span>
      <strong>{state}</strong>
    </div>
  );
}

function OutputNode({ outputY }: { outputY: SignalBit }) {
  return (
    <div className={`nand-output-node y-${outputY}`}>
      <span>Output Y</span>
      <strong>{outputY}</strong>
      <em>{outputY === 1 ? 'output pulled up to VDD' : 'output pulled down to GND'}</em>
    </div>
  );
}

interface NandTransistorBlockProps {
  config: NandTransistorConfig;
  gateValue: SignalBit;
  isOn: boolean;
  isSelected: boolean;
  onInspect: () => void;
}

function NandTransistorBlock({
  config,
  gateValue,
  isOn,
  isSelected,
  onInspect,
}: NandTransistorBlockProps) {
  return (
    <button
      className={`nand-transistor ${config.className} ${isOn ? 'on' : 'off'} ${
        isSelected ? 'selected' : ''
      }`}
      type="button"
      onClick={onInspect}
      aria-label={`${config.kind} controlled by input ${config.inputName} is ${
        isOn ? 'ON' : 'OFF'
      }`}
    >
      <div className="nand-gate-plate">
        {config.kind === 'pMOS' && <i className="inversion-bubble" aria-hidden="true" />}
        <span>Gate {config.inputName}={gateValue}</span>
        <em>{config.kind === 'pMOS' ? 'ON when gate=0' : 'ON when gate=1'}</em>
      </div>
      <div className="nand-device-body">
        <span>{config.kind} {config.inputName}</span>
        <strong>{isOn ? 'ON' : 'OFF'}</strong>
        <em>{config.role}</em>
      </div>
    </button>
  );
}

function StructuralBranch({
  config,
  gateValue,
  isOn,
  isSelected,
  onInspect,
}: NandTransistorBlockProps) {
  return (
    <div className={`struct-branch ${isOn ? 'active' : ''}`}>
      <span className="struct-wire" aria-hidden="true" />
      <button
        className={`struct-device struct-${config.id} ${config.kind === 'pMOS' ? 'pmos' : 'nmos'} ${
          isOn ? 'on' : 'off'
        } ${isSelected ? 'selected' : ''}`}
        type="button"
        onClick={onInspect}
        aria-label={`${config.kind} ${config.inputName} is ${isOn ? 'ON' : 'OFF'}`}
      >
        <span className="struct-source">source</span>
        <span className="struct-channel">
          {config.kind} {config.inputName}
        </span>
        <span className="struct-drain">drain</span>
        <span className="struct-gate">Gate {config.inputName}={gateValue}</span>
        <strong>{isOn ? 'ON' : 'OFF'}</strong>
      </button>
      <span className="struct-wire" aria-hidden="true" />
    </div>
  );
}

interface StructuralStackDeviceProps extends NandTransistorBlockProps {
  pathActive: boolean;
}

function StructuralStackDevice({
  config,
  gateValue,
  isOn,
  isSelected,
  pathActive,
  onInspect,
}: StructuralStackDeviceProps) {
  return (
    <button
      className={`struct-stack-device struct-${config.id} ${isOn ? 'on' : 'off'} ${
        pathActive ? 'path-active' : ''
      } ${
        isSelected ? 'selected' : ''
      }`}
      type="button"
      onClick={onInspect}
      aria-label={`${config.kind} ${config.inputName} is ${isOn ? 'ON' : 'OFF'}`}
    >
      <span className="struct-stack-gate">Gate {config.inputName}={gateValue}</span>
      <span className="struct-stack-channel">
        {config.kind} {config.inputName}
      </span>
      <strong>{isOn ? 'ON' : 'OFF'}</strong>
    </button>
  );
}

interface StatusCardProps {
  label: string;
  value: string;
  active?: boolean;
}

function StatusCard({ label, value, active = false }: StatusCardProps) {
  return (
    <div className={active ? 'active' : ''}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function TruthTable({ inputA, inputB }: { inputA: SignalBit; inputB: SignalBit }) {
  return (
    <div className="nand-truth-table" aria-label="NAND truth table">
      <span>Truth table</span>
      <div className="nand-truth-row header">
        <strong>A</strong>
        <strong>B</strong>
        <strong>Y</strong>
      </div>
      {truthRows.map((row) => (
        <div
          key={`${row.inputA}${row.inputB}`}
          className={`nand-truth-row ${
            row.inputA === inputA && row.inputB === inputB ? 'active' : ''
          }`}
        >
          <span>{row.inputA}</span>
          <span>{row.inputB}</span>
          <span>{row.outputY}</span>
        </div>
      ))}
    </div>
  );
}

interface InspectNandTransistorPanelProps {
  config: NandTransistorConfig;
  gateValue: SignalBit;
  isOn: boolean;
  pullDownActive: boolean;
}

function InspectNandTransistorPanel({
  config,
  gateValue,
  isOn,
  pullDownActive,
}: InspectNandTransistorPanelProps) {
  const transistorName = `${config.kind} ${config.inputName}`;
  const onRule =
    config.kind === 'pMOS'
      ? `pMOS turns ${isOn ? 'ON' : 'OFF'} when gate input is ${isOn ? '0' : '1'}.`
      : `nMOS turns ${isOn ? 'ON' : 'OFF'} when gate input is ${isOn ? '1' : '0'}.`;
  const behavior = `${transistorName} is ${isOn ? 'ON' : 'OFF'} because ${onRule}`;
  const pathMeaning =
    config.kind === 'pMOS'
      ? isOn
        ? 'This pMOS branch can pull the output up to VDD.'
        : 'This pMOS branch is a path blocked segment.'
      : isOn
        ? pullDownActive
          ? 'Both nMOS transistors are ON, so the output is pulled down to GND.'
          : 'This nMOS is ON, but the series pull-down path is blocked by the other nMOS.'
        : 'This nMOS is a path blocked segment.';

  return (
    <div className="inspect-panel" aria-label="NAND transistor inspection panel">
      <span>Inspect Transistor</span>
      <h2>{transistorName}</h2>
      <div className="nand-inspect-grid">
        <DetailRow label="Name" value={transistorName} />
        <DetailRow label="Type" value={config.kind} />
        <DetailRow label="Controlled by input" value={config.inputName} />
        <DetailRow label="Gate value" value={String(gateValue)} />
        <DetailRow label="State" value={isOn ? 'ON' : 'OFF'} />
      </div>
      <strong className="inspect-state">
        {isOn ? 'ON: path segment enabled' : 'OFF: path blocked'}
      </strong>
      <p>{behavior}</p>
      <p>{pathMeaning}</p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
