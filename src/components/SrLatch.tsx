import { useState } from 'react';
import { simulateSrLatch } from '../sim/latch';
import { signalToBit } from '../sim/signal';
import type { SignalBit } from '../types';

type LatchAction = 'hold' | 'set' | 'reset' | 'invalid';
type InspectedLatchGate = 'upper' | 'lower' | null;

interface LatchState {
  sBar: SignalBit;
  rBar: SignalBit;
  q: SignalBit;
  qBar: SignalBit;
  action: LatchAction;
}

interface LatchGateInfo {
  id: Exclude<InspectedLatchGate, null>;
  title: string;
  directInputLabel: string;
  directInputValue: SignalBit;
  feedbackLabel: string;
  feedbackValue: SignalBit;
  outputLabel: string;
  outputValue: SignalBit;
}

const initialLatchState: LatchState = {
  sBar: 1,
  rBar: 1,
  q: 0,
  qBar: 1,
  action: 'hold',
};

export function SrLatch() {
  const [latchState, setLatchState] = useState<LatchState>(initialLatchState);
  const [inspectedGate, setInspectedGate] = useState<InspectedLatchGate>(null);

  const setHold = () => {
    setLatchState((current) =>
      toLatchState(simulateSrLatch({ sBar: 1, rBar: 1, previousQ: current.q, previousQBar: current.qBar })),
    );
  };

  const setSet = () => {
    setLatchState((current) =>
      toLatchState(simulateSrLatch({ sBar: 0, rBar: 1, previousQ: current.q, previousQBar: current.qBar })),
    );
  };

  const setReset = () => {
    setLatchState((current) =>
      toLatchState(simulateSrLatch({ sBar: 1, rBar: 0, previousQ: current.q, previousQBar: current.qBar })),
    );
  };

  const setInvalid = () => {
    setLatchState((current) =>
      toLatchState(simulateSrLatch({ sBar: 0, rBar: 0, previousQ: current.q, previousQBar: current.qBar })),
    );
  };

  const resetDemoState = () => {
    setLatchState(initialLatchState);
    setInspectedGate(null);
  };

  const upperGate = getGateInfo('upper', latchState);
  const lowerGate = getGateInfo('lower', latchState);
  const inspectedGateInfo = inspectedGate ? getGateInfo(inspectedGate, latchState) : null;

  return (
    <section className="sr-workbench" aria-label="SR latch from NAND gates demo">
      <div className="control-panel" aria-label="SR latch controls">
        <button
          className={latchState.action === 'hold' ? 'selected' : ''}
          type="button"
          onClick={setHold}
        >
          Hold
        </button>
        <button
          className={latchState.action === 'set' ? 'selected' : ''}
          type="button"
          onClick={setSet}
        >
          Set
        </button>
        <button
          className={latchState.action === 'reset' ? 'selected' : ''}
          type="button"
          onClick={setReset}
        >
          Reset
        </button>
        <button
          className={latchState.action === 'invalid' ? 'selected warning' : 'warning'}
          type="button"
          onClick={setInvalid}
        >
          Invalid state demo
        </button>
        <button type="button" onClick={resetDemoState}>
          Reset demo state
        </button>
      </div>

      <div
        className={`sr-canvas mode-${latchState.action}`}
        aria-label={`SR latch with S-bar ${latchState.sBar}, R-bar ${latchState.rBar}, Q ${latchState.q}, Q-bar ${latchState.qBar}`}
      >
        <div className="sr-build-note">
          Two NAND gates are cross-coupled. The feedback from each output becomes one input to the
          other NAND gate.
        </div>

        <InputPort
          className="sr-s-input"
          label="S&#772; active-low Set"
          value={latchState.sBar}
          active={latchState.sBar === 0}
        />
        <InputPort
          className="sr-r-input"
          label="R&#772; active-low Reset"
          value={latchState.rBar}
          active={latchState.rBar === 0}
        />

        <SignalWire className="sr-s-wire" active={latchState.sBar === 0} />
        <SignalWire className="sr-r-wire" active={latchState.rBar === 0} />
        <SignalWire className="sr-q-wire" active={latchState.q === 1} />
        <SignalWire className="sr-qbar-wire" active={latchState.qBar === 1} />
        <SignalWire className="sr-q-feedback-horizontal" active={latchState.q === 1} feedback />
        <SignalWire className="sr-q-feedback-down" active={latchState.q === 1} feedback />
        <SignalWire className="sr-q-feedback-into-lower" active={latchState.q === 1} feedback />
        <SignalWire className="sr-qbar-feedback-horizontal" active={latchState.qBar === 1} feedback />
        <SignalWire className="sr-qbar-feedback-up" active={latchState.qBar === 1} feedback />
        <SignalWire className="sr-qbar-feedback-into-upper" active={latchState.qBar === 1} feedback />
        <span className="sr-feedback-label sr-q-feedback-label">feedback Q to lower NAND</span>
        <span className="sr-feedback-label sr-qbar-feedback-label">
          feedback Q&#772; to upper NAND
        </span>

        <LatchNandGate
          gate={upperGate}
          className="sr-upper-gate"
          isSelected={inspectedGate === 'upper'}
          onInspect={() => setInspectedGate('upper')}
        />
        <LatchNandGate
          gate={lowerGate}
          className="sr-lower-gate"
          isSelected={inspectedGate === 'lower'}
          onInspect={() => setInspectedGate('lower')}
        />

        <OutputPort className="sr-q-output" label="Q" value={latchState.q} />
        <OutputPort className="sr-qbar-output" label="Q&#772;" value={latchState.qBar} />

        <div className={`sr-state-badge ${latchState.action}`}>
          <span>Current latch mode</span>
          <strong>{getModeTitle(latchState.action)}</strong>
          <em dangerouslySetInnerHTML={{ __html: getModeMessage(latchState) }} />
        </div>

        {latchState.action === 'invalid' && (
          <div className="sr-invalid-warning" role="alert">
            Invalid: both outputs become 1, Q and Q&#772; are no longer opposites.
          </div>
        )}
      </div>

      <aside className="lesson-panel">
        <p>
          An SR latch stores one bit using feedback. When S&#772; and R&#772; are both 1, the latch
          holds its previous state. Set forces Q to 1. Reset forces Q to 0.
        </p>
        <p>
          This NAND latch uses active-low inputs. That means S&#772;=0 activates Set, and R&#772;=0
          activates Reset.
        </p>

        <div className="not-equation" aria-label="SR latch equation">
          <span>Stored bit</span>
          <strong>Stored bit = Q</strong>
        </div>

        <div className="state-cards" aria-label="Current SR latch state">
          <StatusCard label="S&#772;" value={String(latchState.sBar)} active={latchState.sBar === 0} />
          <StatusCard label="R&#772;" value={String(latchState.rBar)} active={latchState.rBar === 0} />
          <StatusCard label="Stored bit = Q" value={String(latchState.q)} active />
          <StatusCard label="Complement = Q&#772;" value={String(latchState.qBar)} active />
        </div>

        <div className="sr-truth-table" aria-label="NAND SR latch truth table">
          <span>Truth table</span>
          <TruthRow sBar="1" rBar="1" result="HOLD previous state" active={latchState.action === 'hold'} />
          <TruthRow sBar="0" rBar="1" result="SET: Q=1, Q&#772;=0" active={latchState.action === 'set'} />
          <TruthRow sBar="1" rBar="0" result="RESET: Q=0, Q&#772;=1" active={latchState.action === 'reset'} />
          <TruthRow sBar="0" rBar="0" result="INVALID: Q=1, Q&#772;=1" active={latchState.action === 'invalid'} />
        </div>

        {inspectedGateInfo ? (
          <InspectLatchGatePanel gate={inspectedGateInfo} />
        ) : (
          <div className="inspect-placeholder">
            <span>Inspect NAND Gate</span>
            <p>Click either NAND gate to see its inputs, output, NAND rule, and feedback input.</p>
          </div>
        )}
      </aside>
    </section>
  );
}

function toLatchState(simulation: ReturnType<typeof simulateSrLatch>): LatchState {
  return {
    sBar: signalToBit(simulation.sBar, 1),
    rBar: signalToBit(simulation.rBar, 1),
    q: signalToBit(simulation.q),
    qBar: signalToBit(simulation.qBar),
    action: simulation.action === 'unknown' ? 'hold' : simulation.action,
  };
}

function getGateInfo(id: Exclude<InspectedLatchGate, null>, state: LatchState): LatchGateInfo {
  if (id === 'upper') {
    return {
      id,
      title: 'NAND gate 1 / upper',
      directInputLabel: 'S&#772;',
      directInputValue: state.sBar,
      feedbackLabel: 'feedback from Q&#772;',
      feedbackValue: state.qBar,
      outputLabel: 'Q',
      outputValue: state.q,
    };
  }

  return {
    id,
    title: 'NAND gate 2 / lower',
    directInputLabel: 'R&#772;',
    directInputValue: state.rBar,
    feedbackLabel: 'feedback from Q',
    feedbackValue: state.q,
    outputLabel: 'Q&#772;',
    outputValue: state.qBar,
  };
}

function getModeTitle(action: LatchAction) {
  if (action === 'set') return 'SET';
  if (action === 'reset') return 'RESET';
  if (action === 'invalid') return 'INVALID';
  return 'HOLD';
}

function getModeMessage(state: LatchState) {
  if (state.action === 'set') return 'S&#772;=0 forcing Q=1.';
  if (state.action === 'reset') return 'R&#772;=0 forcing Q=0.';
  if (state.action === 'invalid') return 'Both outputs are 1, so Q and Q&#772; are not opposites.';
  return 'feedback holds previous Q.';
}

interface SignalWireProps {
  className: string;
  active: boolean;
  feedback?: boolean;
}

function SignalWire({ className, active, feedback = false }: SignalWireProps) {
  return (
    <div
      className={`sr-wire ${className} ${active ? 'active' : ''} ${
        feedback ? 'feedback' : ''
      }`}
      aria-hidden="true"
    />
  );
}

interface InputPortProps {
  className: string;
  label: string;
  value: SignalBit;
  active: boolean;
}

function InputPort({ className, label, value, active }: InputPortProps) {
  return (
    <div className={`sr-io-node ${className} ${active ? 'active' : 'inactive'}`}>
      <span dangerouslySetInnerHTML={{ __html: label }} />
      <strong>{value}</strong>
    </div>
  );
}

function OutputPort({ className, label, value }: Omit<InputPortProps, 'active'>) {
  return (
    <div className={`sr-io-node sr-output-node ${className} ${value === 1 ? 'active' : 'inactive'}`}>
      <span dangerouslySetInnerHTML={{ __html: label }} />
      <strong>{value}</strong>
    </div>
  );
}

interface LatchNandGateProps {
  gate: LatchGateInfo;
  className: string;
  isSelected: boolean;
  onInspect: () => void;
}

function LatchNandGate({ gate, className, isSelected, onInspect }: LatchNandGateProps) {
  return (
    <button
      className={`sr-nand-gate ${className} ${isSelected ? 'selected' : ''}`}
      type="button"
      onClick={onInspect}
    >
      <span>{gate.title}</span>
      <strong>NAND</strong>
      <em>
        {stripMarkup(gate.outputLabel)} = {gate.outputValue}
      </em>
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
      <span dangerouslySetInnerHTML={{ __html: label }} />
      <strong>{value}</strong>
    </div>
  );
}

interface TruthRowProps {
  sBar: string;
  rBar: string;
  result: string;
  active: boolean;
}

function TruthRow({ sBar, rBar, result, active }: TruthRowProps) {
  return (
    <div className={`sr-truth-row ${active ? 'active' : ''}`}>
      <span>S&#772;={sBar}</span>
      <span>R&#772;={rBar}</span>
      <strong dangerouslySetInnerHTML={{ __html: result }} />
    </div>
  );
}

function InspectLatchGatePanel({ gate }: { gate: LatchGateInfo }) {
  const outputExplanation =
    gate.directInputValue === 1 && gate.feedbackValue === 1
      ? 'Both inputs are 1, so this NAND output is 0.'
      : 'At least one input is 0, so this NAND output is 1.';

  return (
    <div className="inspect-panel" aria-label="SR latch NAND inspection panel">
      <span>Inspect NAND Gate</span>
      <h2>{gate.title}</h2>
      <div className="nand-inspect-grid">
        <DetailRow label="Input 1" value={`${stripMarkup(gate.directInputLabel)} = ${gate.directInputValue}`} />
        <DetailRow label="Input 2" value={`${stripMarkup(gate.feedbackLabel)} = ${gate.feedbackValue}`} />
        <DetailRow label="Output" value={`${stripMarkup(gate.outputLabel)} = ${gate.outputValue}`} />
        <DetailRow label="Feedback signal" value={stripMarkup(gate.feedbackLabel)} />
      </div>
      <strong className="inspect-state">NAND rule</strong>
      <p>NAND output is 0 only when both inputs are 1.</p>
      <p>{outputExplanation}</p>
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

function stripMarkup(value: string) {
  return value.replace('&#772;', '\u0305');
}
