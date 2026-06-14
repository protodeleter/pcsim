import { useState } from 'react';
import { createTransistor } from '../sim/transistor';
import type { SignalBit } from '../types';

type ViewMode = 'switch' | 'physical';

interface TransistorSwitchProps {
  gate: SignalBit;
  pulseId: number;
  onSetGate: (gate: SignalBit) => void;
  onToggleGate: () => void;
  onReset: () => void;
}

export function TransistorSwitch({
  gate,
  pulseId,
  onSetGate,
  onToggleGate,
  onReset,
}: TransistorSwitchProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('switch');
  const switchTransistor = createTransistor({
    id: 'single-switch-nmos',
    type: 'nmos',
    gate,
    source: 'source',
    drain: 'drain',
  });
  const isOn = switchTransistor.isOn();

  return (
    <section className="transistor-workbench" aria-label="Single transistor switch demo">
      <div className="control-panel" aria-label="Transistor controls">
        <button
          className={gate === 0 ? 'selected' : ''}
          type="button"
          onClick={() => onSetGate(0)}
        >
          Gate = 0
        </button>
        <button
          className={gate === 1 ? 'selected' : ''}
          type="button"
          onClick={() => onSetGate(1)}
        >
          Gate = 1
        </button>
        <button className="primary" type="button" onClick={onToggleGate}>
          Toggle Gate
        </button>
        <button type="button" onClick={onReset}>
          Reset
        </button>
      </div>

      <div className="view-panel" aria-label="Transistor view mode">
        <button
          className={viewMode === 'switch' ? 'active' : ''}
          type="button"
          onClick={() => setViewMode('switch')}
        >
          Switch Abstraction View
        </button>
        <button
          className={viewMode === 'physical' ? 'active' : ''}
          type="button"
          onClick={() => setViewMode('physical')}
        >
          Physical Cross-Section View
        </button>
      </div>

      {viewMode === 'switch' ? (
        <SwitchAbstractionView gate={gate} pulseId={pulseId} isOn={isOn} />
      ) : (
        <PhysicalCrossSectionView gate={gate} pulseId={pulseId} isOn={isOn} />
      )}

      <aside className="lesson-panel">
        <p>
          A transistor is an electrically controlled switch. Voltage on the gate controls whether
          current can flow from source to drain.
        </p>

        <div className="state-cards">
          <div>
            <span>Gate voltage</span>
            <strong>{gate}</strong>
          </div>
          <div>
            <span>Channel</span>
            <strong>{isOn ? 'open' : 'closed'}</strong>
          </div>
          <div>
            <span>Current</span>
            <strong>{isOn ? 'flowing' : 'stopped'}</strong>
          </div>
        </div>
      </aside>
    </section>
  );
}

interface TransistorViewProps {
  gate: SignalBit;
  pulseId: number;
  isOn: boolean;
}

function SwitchAbstractionView({ gate, pulseId, isOn }: TransistorViewProps) {
  return (
    <div className={`transistor-stage ${isOn ? 'on' : 'off'}`} aria-label="Switch Abstraction View">
      <div className="view-title">
        <span>Switch Abstraction View</span>
        <strong>{isOn ? 'ON: current flows' : 'OFF: current blocked'}</strong>
      </div>

      <div className="gate-assembly">
        <span className="terminal-label">Gate</span>
        <div className={`gate-terminal ${isOn ? 'active' : ''}`}>
          <strong>{gate}</strong>
          <span key={pulseId} className="gate-pulse" />
        </div>
        <div className={`electric-field ${isOn ? 'active' : ''}`}>
          <span />
          <span />
          <span />
        </div>
      </div>

      <div className="device-row">
        <Terminal label="Source" side="source" />

        <div className={`channel-module ${isOn ? 'open' : 'closed'}`} aria-label="Channel">
          <span className="terminal-label">Channel</span>
          <div className="channel-track">
            <span className="channel-bar" />
            {isOn && <CurrentParticles />}
          </div>
          <strong>{isOn ? 'open' : 'closed'}</strong>
        </div>

        <Terminal label="Drain" side="drain" />
      </div>

      <OutputPanel isOn={isOn} />
    </div>
  );
}

function PhysicalCrossSectionView({ gate, pulseId, isOn }: TransistorViewProps) {
  return (
    <div
      className={`transistor-stage physical-stage ${isOn ? 'on' : 'off'}`}
      aria-label="Physical Cross-Section View"
    >
      <div className="view-title">
        <span>Physical Cross-Section View</span>
        <strong>
          {isOn
            ? 'ON: gate electric field creates conductive channel'
            : 'OFF: no channel formed'}
        </strong>
      </div>

      <p className="scale-note">Simplified MOSFET cross-section, not exact physical scale.</p>

      <div className="physical-explanation" aria-label="Physical transistor explanation">
        <p>No mechanical part moves.</p>
        <p>Gate voltage creates an electric field.</p>
        <p>The electric field forms a conductive channel in the silicon.</p>
        <p>The moving dots represent current/charge flow, not physical parts opening.</p>
      </div>

      <div className="mosfet-cross-section">
        <div className={`gate-electrode ${isOn ? 'active' : ''}`}>
          <span>Gate electrode</span>
          <strong>{gate}</strong>
          <span key={pulseId} className="gate-pulse" />
        </div>

        <div className={`field-lines ${isOn ? 'active' : ''}`} aria-hidden="true">
          <em>electric field from gate</em>
          <span />
          <span />
          <span />
        </div>

        <div className="oxide-layer">
          <span>thin oxide / insulator</span>
        </div>

        <div className="silicon-body">
          <span className="body-label">silicon substrate / body</span>

          <div className="doped-region source-region">
            <span>Source region</span>
          </div>

          <div className={`physical-channel ${isOn ? 'conductive' : ''}`}>
            <span>{isOn ? 'conductive channel formed' : 'channel not conductive'}</span>
            {isOn && <CurrentParticles />}
          </div>

          <div className="doped-region drain-region">
            <span>Drain region</span>
          </div>
        </div>
      </div>

      <p className="physical-state-note">
        {isOn
          ? 'Gate = 1: electric field forms a conductive channel, so current can flow.'
          : 'Gate = 0: no electric field strong enough to form a channel.'}
      </p>

      <OutputPanel isOn={isOn} />
    </div>
  );
}

function OutputPanel({ isOn }: { isOn: boolean }) {
  return (
    <div className="output-panel" aria-label="Output indicator">
      <span>Output indicator</span>
      <strong>{isOn ? 'current flows' : 'blocked'}</strong>
      <em>{isOn ? 'Transistor ON' : 'Transistor OFF'}</em>
    </div>
  );
}

function CurrentParticles() {
  return (
    <div className="current-particles" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}

interface TerminalProps {
  label: string;
  side: 'source' | 'drain';
}

function Terminal({ label, side }: TerminalProps) {
  return (
    <div className={`terminal ${side}`}>
      <span className="terminal-label">{label}</span>
      <div className="terminal-pad" />
    </div>
  );
}
