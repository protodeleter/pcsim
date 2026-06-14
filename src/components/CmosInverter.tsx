import { useState } from 'react';
import { simulateCmosInverter } from '../sim/cmos';
import { signalToBit } from '../sim/signal';
import type { SignalBit } from '../types';

type InspectedTransistor = 'pmos' | 'nmos' | null;

interface CmosInverterProps {
  inputA: SignalBit;
  pulseId: number;
  onSetInput: (value: SignalBit) => void;
  onToggleInput: () => void;
  onReset: () => void;
}

export function CmosInverter({
  inputA,
  pulseId,
  onSetInput,
  onToggleInput,
  onReset,
}: CmosInverterProps) {
  const [inspectedTransistor, setInspectedTransistor] = useState<InspectedTransistor>(null);
  const inverterSim = simulateCmosInverter(inputA);
  const outputY = signalToBit(inverterSim.outputY);
  const pmosOn = inverterSim.pmosOn;
  const nmosOn = inverterSim.nmosOn;
  const pmosStateText = pmosOn
    ? 'pMOS ON: output pulled up to VDD'
    : 'pMOS OFF: path to VDD blocked';
  const nmosStateText = nmosOn
    ? 'nMOS ON: output pulled down to GND'
    : 'nMOS OFF: path to GND blocked';

  return (
    <section className="inverter-workbench" aria-label="CMOS inverter demo">
      <div className="control-panel" aria-label="CMOS inverter controls">
        <button
          className={inputA === 0 ? 'selected' : ''}
          type="button"
          onClick={() => onSetInput(0)}
        >
          Set A = 0
        </button>
        <button
          className={inputA === 1 ? 'selected' : ''}
          type="button"
          onClick={() => onSetInput(1)}
        >
          Set A = 1
        </button>
        <button className="primary" type="button" onClick={onToggleInput}>
          Toggle A
        </button>
        <button type="button" onClick={onReset}>
          Reset
        </button>
      </div>

      <div
        className={`inverter-canvas input-${inputA}`}
        aria-label={`CMOS inverter circuit with input A ${inputA} and output Y ${outputY}`}
      >
        <div className="inverter-build-note">
          This NOT gate is built from two transistors: one pMOS pull-up and one nMOS pull-down.
        </div>

        <div className={`input-node ${inputA === 1 ? 'high' : 'low'}`}>
          <span>Input A</span>
          <strong>{inputA}</strong>
        </div>

        <div className={`input-spine ${inputA === 1 ? 'high' : 'low'}`} aria-hidden="true">
          <span key={pulseId} className="input-pulse" />
        </div>
        <div className={`gate-wire pmos-wire ${inputA === 1 ? 'high' : 'low'}`}>
          <span>A to pMOS gate</span>
        </div>
        <div className={`gate-wire nmos-wire ${inputA === 1 ? 'high' : 'low'}`}>
          <span>A to nMOS gate</span>
        </div>

        <div className="supply-node vdd-node">
          <span>VDD / power</span>
          <strong>1</strong>
        </div>

        <CircuitWire className="vdd-to-pmos" active={pmosOn} />

        <TransistorBlock
          className="pmos-device"
          kind="pMOS"
          gateLabel={`gate A=${inputA}`}
          isOn={pmosOn}
          isSelected={inspectedTransistor === 'pmos'}
          stateText={pmosStateText}
          onInspect={() => setInspectedTransistor('pmos')}
        />

        <CircuitWire className="pmos-to-y" active={pmosOn} />

        <div className={`output-node y-${outputY}`}>
          <span>Output Y</span>
          <strong>{outputY}</strong>
          <em>{outputY === 1 ? 'connected to VDD' : 'connected to GND'}</em>
        </div>

        <CircuitWire className="y-to-nmos" active={nmosOn} />

        <TransistorBlock
          className="nmos-device"
          kind="nMOS"
          gateLabel={`gate A=${inputA}`}
          isOn={nmosOn}
          isSelected={inspectedTransistor === 'nmos'}
          stateText={nmosStateText}
          onInspect={() => setInspectedTransistor('nmos')}
        />

        <CircuitWire className="nmos-to-gnd" active={nmosOn} />

        <div className="supply-node gnd-node">
          <span>GND / ground</span>
          <strong>0</strong>
        </div>

        {pmosOn && <SwitchingChargePulse key={`pmos-${pulseId}`} className="pull-up-flow" />}
        {nmosOn && <SwitchingChargePulse key={`nmos-${pulseId}`} className="pull-down-flow" />}
      </div>

      <aside className="lesson-panel">
        <p>
          A CMOS inverter turns input 0 into output 1, and input 1 into output 0. In a
          stable CMOS inverter, one transistor is ON and the other is OFF. The output
          node is connected either to VDD or to GND. Current mainly flows while the
          output node is changing state.
        </p>

        <div className="not-equation" aria-label="NOT gate equation">
          <span>NOT relationship</span>
          <strong>Y = NOT A</strong>
        </div>

        <div className="state-cards" aria-label="Current inverter state">
          <StatusCard label="Input A" value={String(inputA)} />
          <StatusCard label="pMOS" value={pmosStateText} active={pmosOn} />
          <StatusCard label="nMOS" value={nmosStateText} active={nmosOn} />
          <StatusCard label="Output Y" value={`Y = ${outputY}`} active />
        </div>

        {inspectedTransistor ? (
          <InspectTransistorPanel
            kind={inspectedTransistor}
            inputA={inputA}
            isOn={inspectedTransistor === 'pmos' ? pmosOn : nmosOn}
            pulseId={pulseId}
          />
        ) : (
          <div className="inspect-placeholder">
            <span>Inspect Transistor</span>
            <p>Click the pMOS or nMOS block to inspect the transistor switch inside the inverter.</p>
          </div>
        )}
      </aside>
    </section>
  );
}

interface CircuitWireProps {
  className: string;
  active: boolean;
}

function CircuitWire({ className, active }: CircuitWireProps) {
  return <div className={`circuit-wire ${className} ${active ? 'active' : ''}`} aria-hidden="true" />;
}

interface TransistorBlockProps {
  className: string;
  kind: 'pMOS' | 'nMOS';
  gateLabel: string;
  isOn: boolean;
  isSelected: boolean;
  stateText: string;
  onInspect: () => void;
}

function TransistorBlock({
  className,
  kind,
  gateLabel,
  isOn,
  isSelected,
  stateText,
  onInspect,
}: TransistorBlockProps) {
  return (
    <button
      className={`transistor-block ${className} ${isOn ? 'on' : 'off'} ${
        isSelected ? 'selected' : ''
      }`}
      type="button"
      onClick={onInspect}
    >
      <div className="gate-plate">
        {kind === 'pMOS' && <i className="inversion-bubble" aria-hidden="true" />}
        <span>{gateLabel}</span>
        <em>{kind === 'pMOS' ? 'ON when A=0' : 'ON when A=1'}</em>
      </div>
      <div className="device-body">
        <span>{kind}</span>
        <strong>{isOn ? 'ON' : 'OFF'}</strong>
        <em>{stateText}</em>
      </div>
    </button>
  );
}

interface InspectTransistorPanelProps {
  kind: Exclude<InspectedTransistor, null>;
  inputA: SignalBit;
  isOn: boolean;
  pulseId: number;
}

function InspectTransistorPanel({ kind, inputA, isOn, pulseId }: InspectTransistorPanelProps) {
  const label = kind === 'pmos' ? 'pMOS pull-up transistor' : 'nMOS pull-down transistor';
  const sourceLabel = kind === 'pmos' ? 'Source: VDD' : 'Source: GND';
  const drainLabel = 'Drain: Output Y';
  const behavior =
    kind === 'pmos'
      ? 'The pMOS turns ON when A=0, connecting VDD to Y.'
      : 'The nMOS turns ON when A=1, connecting Y to GND.';

  return (
    <div className="inspect-panel" aria-label="Inspect Transistor panel">
      <span>Inspect Transistor</span>
      <h2>{label}</h2>
      <p>
        This inverter is built from two transistor switches. The selected transistor uses input A
        on its gate to connect the output node or block that path.
      </p>

      <div className={`mini-transistor ${kind} ${isOn ? 'on' : 'off'}`}>
        <div className="mini-gate">
          {kind === 'pmos' && <i className="inversion-bubble" aria-hidden="true" />}
          <span>Gate A</span>
          <strong>{inputA}</strong>
          <em>{kind === 'pmos' ? 'ON when A=0' : 'ON when A=1'}</em>
        </div>
        <div className={`mini-field ${isOn ? 'active' : ''}`}>
          <span />
          <span />
        </div>
        <div className="mini-device-row">
          <div className="mini-terminal">
            <span>{sourceLabel}</span>
          </div>
          <div className={`mini-channel ${isOn ? 'open' : 'closed'}`}>
            <span>Channel</span>
            {isOn && <SwitchingChargePulse key={`${kind}-${pulseId}`} className="mini-flow" />}
          </div>
          <div className="mini-terminal">
            <span>{drainLabel}</span>
          </div>
        </div>
      </div>

      <strong className="inspect-state">
        {isOn ? 'ON: output node connected' : 'OFF: path blocked'}
      </strong>
      <p>{behavior}</p>
    </div>
  );
}

function SwitchingChargePulse({ className }: { className: string }) {
  return (
    <div className={`switching-charge-pulse ${className}`} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </div>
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
