import { useState } from 'react';
import type { AluOperation } from '../sim/alu';
import {
  clockRegisterAluRisingEdge,
  getRegisterAluDatapathSignals,
  initialRegisterAluDatapathState,
  setRegisterAluDestination,
  setRegisterAluOperation,
  setRegisterAluReadIndexA,
  setRegisterAluReadIndexB,
  setRegisterAluRegisterValue,
  setRegisterAluWriteEnable,
  type RegisterAluDatapathState,
} from '../sim/registerAluDatapath';
import type { RegisterFileIndex, RegisterFileSlotView } from '../sim/registerFile';
import { signalToBit, toggleBit, type Signal } from '../sim/signal';

const registerOptions = [0, 1, 2, 3] as const;
const operations: AluOperation[] = ['ADD', 'SUB', 'AND', 'OR'];
const setupButtons = [
  { label: 'Set R1 = 5', registerIndex: 1, value: 5 },
  { label: 'Set R2 = 10', registerIndex: 2, value: 10 },
  { label: 'Set R1 = 15', registerIndex: 1, value: 15 },
  { label: 'Set R2 = 255', registerIndex: 2, value: 255 },
] as const;

export function RegisterFileAlu() {
  const [datapathState, setDatapathState] =
    useState<RegisterAluDatapathState>(initialRegisterAluDatapathState);

  const signals = getRegisterAluDatapathSignals(datapathState);

  const setWriteEnable = (nextWriteEnable: Signal) => {
    setDatapathState((current) => setRegisterAluWriteEnable(current, nextWriteEnable));
  };

  const resetDemoState = () => {
    setDatapathState(initialRegisterAluDatapathState);
  };

  return (
    <section className="register-alu-workbench" aria-label="Register file plus simple ALU demo">
      <div className="control-panel register-alu-controls" aria-label="Register file plus ALU controls">
        <SelectorControl
          id="alu-read-a-select"
          label="Select Read A"
          value={datapathState.registerFile.readIndexA}
          onChange={(nextIndex) =>
            setDatapathState((current) => setRegisterAluReadIndexA(current, nextIndex))
          }
        />
        <SelectorControl
          id="alu-read-b-select"
          label="Select Read B"
          value={datapathState.registerFile.readIndexB}
          onChange={(nextIndex) =>
            setDatapathState((current) => setRegisterAluReadIndexB(current, nextIndex))
          }
        />
        <SelectorControl
          id="alu-destination-select"
          label="Select Destination Register"
          value={datapathState.registerFile.writeIndex}
          onChange={(nextIndex) =>
            setDatapathState((current) => setRegisterAluDestination(current, nextIndex))
          }
        />
        <label className="register-alu-select" htmlFor="alu-operation-select">
          <span>Select ALU operation</span>
          <select
            id="alu-operation-select"
            value={datapathState.operation}
            onChange={(event) =>
              setDatapathState((current) =>
                setRegisterAluOperation(current, event.target.value as AluOperation),
              )
            }
          >
            {operations.map((operation) => (
              <option key={operation} value={operation}>
                {operation}
              </option>
            ))}
          </select>
        </label>
        {setupButtons.map((setup) => (
          <button
            key={setup.label}
            type="button"
            onClick={() =>
              setDatapathState((current) =>
                setRegisterAluRegisterValue(
                  current,
                  setup.registerIndex,
                  setup.value,
                ),
              )
            }
          >
            {setup.label}
          </button>
        ))}
        <button
          className="primary"
          type="button"
          onClick={() =>
            setWriteEnable(toggleBit(signalToBit(datapathState.registerFile.writeEnable)))
          }
        >
          Toggle Write Enable
        </button>
        <button
          className={datapathState.registerFile.writeEnable === 0 ? 'selected' : ''}
          type="button"
          onClick={() => setWriteEnable(0)}
        >
          Write Enable = 0
        </button>
        <button
          className={datapathState.registerFile.writeEnable === 1 ? 'selected' : ''}
          type="button"
          onClick={() => setWriteEnable(1)}
        >
          Write Enable = 1
        </button>
        <button
          className="primary"
          type="button"
          onClick={() =>
            setDatapathState((current) => clockRegisterAluRisingEdge(current))
          }
        >
          Clock Tick / Rising Edge
        </button>
        <button type="button" onClick={resetDemoState}>
          Reset demo state
        </button>
      </div>

      <div
        className={`register-alu-canvas mode-${signals.writeMode ? 'write' : 'hold'} phase-${datapathState.phase}`}
        aria-label={`Register file plus ALU with operation ${signals.operation}, result ${signals.alu.resultDecimal}`}
      >
        <div className="alu-build-note">
          Register File Read Port A and Read Port B feed a simple ALU. The ALU result can write
          back into one selected register on a clock edge.
        </div>

        <div className="alu-register-bank" aria-label="Compact register file R0 through R3">
          {signals.registerFile.slots.map((slot) => (
            <AluRegisterSlot
              key={slot.name}
              slot={slot}
              edgeActive={signals.edgeActive}
            />
          ))}
        </div>

        <div className="alu-input-column" aria-label="ALU input paths">
          <SignalPanel
            className="read-a"
            label="ALU input A"
            route={`${signals.registerFile.readRegisterA} -> Read Data A`}
            decimal={signals.inputA.decimal}
            hex={signals.inputA.hex}
            binary={signals.inputA.binary}
            active
          />
          <SignalPanel
            className="read-b"
            label="ALU input B"
            route={`${signals.registerFile.readRegisterB} -> Read Data B`}
            decimal={signals.inputB.decimal}
            hex={signals.inputB.hex}
            binary={signals.inputB.binary}
            active
          />
        </div>

        <section className="alu-core-block" aria-label="Simple ALU block">
          <span>Simple ALU</span>
          <strong>{signals.operation}</strong>
          <em>{signals.alu.description}</em>
          <small>zero flag = {signals.alu.zeroFlag ? 'true' : 'false'}</small>
        </section>

        <SignalPanel
          className="alu-result-panel"
          label="ALU result"
          route={`Result -> Write Data -> ${signals.destinationRegister}`}
          decimal={signals.alu.resultDecimal}
          hex={signals.alu.resultHex}
          binary={signals.alu.resultBinary}
          active={signals.writeMode}
        />

        <div className="alu-path-row" aria-label="Register file and ALU active paths">
          <div className="alu-path active read-a">
            <span>Read A path</span>
          </div>
          <div className="alu-path active read-b">
            <span>Read B path</span>
          </div>
          <div className={`alu-path write-back ${signals.writeMode ? 'active' : ''}`}>
            <span>Write-back path</span>
          </div>
        </div>

        <div className={`alu-mode-badge ${signals.writeMode ? 'write' : 'hold'}`}>
          <span>Current datapath mode</span>
          <strong>{signals.writeMode ? 'WRITE-BACK ARMED' : 'WRITE-BACK BLOCKED'}</strong>
          <em>{datapathState.message}</em>
        </div>

        <div className="alu-edge-result" aria-label="Last ALU write-back result">
          <span>Last edge result</span>
          {datapathState.registerFile.tickId === 0 ? (
            <strong>No clock edge yet</strong>
          ) : signals.writeBackBlocked ? (
            <strong>Write blocked: Write Enable is 0</strong>
          ) : signals.changedOnLastTick ? (
            <strong>
              {signals.destinationRegister}: 0x{signals.oldValue.hex} -&gt; 0x{signals.newValue.hex}
            </strong>
          ) : (
            <strong>{signals.destinationRegister}: held same value</strong>
          )}
        </div>

        {signals.writeBackPulsed && (
          <span
            key={`alu-writeback-${datapathState.registerFile.tickId}`}
            className="alu-writeback-pulse"
          />
        )}
      </div>

      <aside className="lesson-panel">
        <p>
          An ALU performs arithmetic or logic on two values. In this simplified datapath, the
          values come from two register-file read ports. The result can be written back into a
          selected register on a clock edge.
        </p>
        <p>
          Read ports update immediately when a register is selected. Write-back happens only on
          the clock edge when Write Enable is 1.
        </p>

        <div className="not-equation" aria-label="ALU result values">
          <span>ALU result</span>
          <strong>decimal {signals.alu.resultDecimal}</strong>
          <strong>hex 0x{signals.alu.resultHex}</strong>
          <strong>zero flag {signals.alu.zeroFlag ? 'true' : 'false'}</strong>
        </div>

        <div className="state-cards" aria-label="Current ALU datapath state">
          <StatusCard label="Input A" value={`${signals.registerFile.readRegisterA} = ${signals.inputA.decimal}`} active />
          <StatusCard label="Input B" value={`${signals.registerFile.readRegisterB} = ${signals.inputB.decimal}`} active />
          <StatusCard label="Operation" value={signals.operation} active />
          <StatusCard label="Destination" value={signals.destinationRegister} active={signals.writeMode} />
          <StatusCard label="Result" value={signals.alu.resultDecimal} active={signals.writeMode} />
          <StatusCard label="Write Enable" value={String(datapathState.registerFile.writeEnable)} active={signals.writeMode} />
        </div>

        <div className="alu-behavior-table" aria-label="ALU datapath behavior table">
          <span>Required example</span>
          <BehaviorRow
            condition="R1=5, R2=10, ADD"
            result="ALU result is 15"
            active={
              signals.registerFile.slots[1].decimal === '5' &&
              signals.registerFile.slots[2].decimal === '10' &&
              signals.operation === 'ADD'
            }
          />
          <BehaviorRow
            condition="Destination R3, WE=1, tick"
            result="R3 stores the ALU result"
            active={signals.writeMode && signals.edgeActive}
          />
          <BehaviorRow
            condition="WE=0, tick"
            result="write-back path is blocked"
            active={signals.writeBackBlocked}
          />
        </div>
      </aside>
    </section>
  );
}

interface SelectorControlProps {
  id: string;
  label: string;
  value: RegisterFileIndex;
  onChange: (nextIndex: number) => void;
}

function SelectorControl({ id, label, value, onChange }: SelectorControlProps) {
  return (
    <label className="register-alu-select" htmlFor={id}>
      <span>{label}</span>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {registerOptions.map((registerIndex) => (
          <option key={registerIndex} value={registerIndex}>
            R{registerIndex}
          </option>
        ))}
      </select>
    </label>
  );
}

interface AluRegisterSlotProps {
  slot: RegisterFileSlotView;
  edgeActive: boolean;
}

function AluRegisterSlot({ slot, edgeActive }: AluRegisterSlotProps) {
  const className = [
    'alu-register-slot',
    slot.selectedReadA ? 'read-a' : '',
    slot.selectedReadB ? 'read-b' : '',
    slot.selectedWrite ? 'destination' : '',
    slot.changed ? 'changed' : '',
    slot.written && edgeActive ? 'written' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className={className} aria-label={`${slot.name} register for ALU datapath`}>
      <strong>{slot.name}</strong>
      <span>dec {slot.decimal}</span>
      <em>0x{slot.hex}</em>
      <small>{slot.binary}</small>
    </section>
  );
}

interface SignalPanelProps {
  className: string;
  label: string;
  route: string;
  decimal: string;
  hex: string;
  binary: string;
  active: boolean;
}

function SignalPanel({ className, label, route, decimal, hex, binary, active }: SignalPanelProps) {
  return (
    <section className={`alu-signal-panel ${className} ${active ? 'active' : ''}`}>
      <span>{label}</span>
      <strong>{route}</strong>
      <em>decimal {decimal}</em>
      <small>
        0x{hex} / {binary}
      </small>
    </section>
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

interface BehaviorRowProps {
  condition: string;
  result: string;
  active: boolean;
}

function BehaviorRow({ condition, result, active }: BehaviorRowProps) {
  return (
    <div className={`reg-behavior-row ${active ? 'active' : ''}`}>
      <span>{condition}</span>
      <strong>{result}</strong>
    </div>
  );
}
