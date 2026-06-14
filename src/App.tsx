import { type ReactNode, useEffect, useState } from 'react';
import { AluAddInternals } from './components/AluAddInternals';
import { AluSubInternals } from './components/AluSubInternals';
import { CmosInverter } from './components/CmosInverter';
import { CmosNandGate } from './components/CmosNandGate';
import { DFlipFlop } from './components/DFlipFlop';
import { EightBitRegister } from './components/EightBitRegister';
import { FourBitRegister } from './components/FourBitRegister';
import { FullAdder } from './components/FullAdder';
import { GatedDLatch } from './components/GatedDLatch';
import { OneBitRegisterCell } from './components/OneBitRegisterCell';
import { RegisterFileAlu } from './components/RegisterFileAlu';
import {
  EightBitRippleCarryAdder,
  RippleCarryAdder,
  ThirtyTwoBitRippleCarryAdder,
} from './components/RippleCarryAdder';
import { SmallRegisterFile } from './components/SmallRegisterFile';
import { SrLatch } from './components/SrLatch';
import { ThirtyTwoBitRegister } from './components/ThirtyTwoBitRegister';
import { TransistorSwitch } from './components/TransistorSwitch';
import { SimulatorWorkspaceLab } from './components/workspace-lab/SimulatorWorkspaceLab';
import type { SignalBit } from './types';

type MilestoneId =
  | 'transistor'
  | 'inverter'
  | 'nand'
  | 'sr-latch'
  | 'd-latch'
  | 'd-flip-flop'
  | 'register-cell'
  | 'four-bit-register'
  | 'eight-bit-register'
  | 'thirty-two-bit-register'
  | 'register-file'
  | 'register-alu'
  | 'full-adder'
  | 'ripple-adder'
  | 'eight-bit-ripple-adder'
  | 'thirty-two-bit-ripple-adder'
  | 'alu-add-internals'
  | 'alu-sub-internals';

interface MilestoneInfo {
  id: MilestoneId;
  number: number;
  title: string;
  crumb: string;
  zoomLabel: string;
  builtFrom: string[];
  becomesPartOf: string[];
  highlightText: string;
  zoomedOutText: string;
}

type ModuleId =
  | 'transistors-gates'
  | 'memory-cells'
  | 'registers'
  | 'alu'
  | 'cpu-datapath';

interface LearningModule {
  id: ModuleId;
  title: string;
  description: string;
  milestoneIds: MilestoneId[];
  locked?: boolean;
  lockedText?: string;
}

type ZoomDirection = 'idle' | 'in' | 'out' | 'jump';
type AppSurface = 'milestones' | 'workspace-lab';

interface ZoomTransition {
  fromLevel: MilestoneId;
  toLevel: MilestoneId;
  previousComponentName: string;
  highlightedTargetInNextLevel: string;
  transitionText: string;
}

const milestones: MilestoneInfo[] = [
  {
    id: 'transistor',
    number: 1,
    title: 'Single Transistor Switch',
    crumb: 'Transistor',
    zoomLabel: 'Single Transistor',
    builtFrom: ['MOS structure'],
    becomesPartOf: ['CMOS inverter'],
    highlightText: 'Start here: one gate-controlled channel acts like an electrical switch.',
    zoomedOutText: 'Start here: one gate-controlled channel acts like an electrical switch.',
  },
  {
    id: 'inverter',
    number: 2,
    title: 'CMOS Inverter / NOT Gate',
    crumb: 'Inverter',
    zoomLabel: 'CMOS Inverter',
    builtFrom: ['pMOS + nMOS'],
    becomesPartOf: ['NAND and other logic gates'],
    highlightText: 'This inverter is built from two transistors.',
    zoomedOutText: 'You zoomed out. The transistor is now part of a CMOS inverter.',
  },
  {
    id: 'nand',
    number: 3,
    title: 'CMOS NAND Gate',
    crumb: 'NAND',
    zoomLabel: 'NAND Gate',
    builtFrom: ['four transistors'],
    becomesPartOf: ['SR latch'],
    highlightText: 'This NAND gate is built from two pMOS and two nMOS transistors.',
    zoomedOutText: 'You zoomed out. Multiple transistors form a NAND gate.',
  },
  {
    id: 'sr-latch',
    number: 4,
    title: 'SR Latch from NAND Gates',
    crumb: 'SR Latch',
    zoomLabel: 'SR Latch',
    builtFrom: ['two NAND gates + feedback'],
    becomesPartOf: ['D latch'],
    highlightText: 'This latch is built from two NAND gates connected in feedback.',
    zoomedOutText: 'You zoomed out. Two NAND gates connected with feedback remember one bit.',
  },
  {
    id: 'd-latch',
    number: 5,
    title: 'Gated D Latch',
    crumb: 'D Latch',
    zoomLabel: 'D Latch',
    builtFrom: ['NOT gate + NAND gates + SR latch'],
    becomesPartOf: ['D flip-flop'],
    highlightText: 'This D latch uses the SR latch as its memory core.',
    zoomedOutText: 'You zoomed out. D and Enable logic control the SR latch safely.',
  },
  {
    id: 'd-flip-flop',
    number: 6,
    title: 'D Flip-Flop',
    crumb: 'D Flip-Flop',
    zoomLabel: 'D Flip-Flop',
    builtFrom: ['master latch + slave latch'],
    becomesPartOf: ['1-bit register cell'],
    highlightText: 'This flip-flop is built from two latches.',
    zoomedOutText: 'You zoomed out. Two latches create edge-triggered storage.',
  },
  {
    id: 'register-cell',
    number: 7,
    title: '1-Bit Register Cell',
    crumb: '1-Bit Register Cell',
    zoomLabel: '1-Bit Register Cell',
    builtFrom: ['mux + D flip-flop + write enable'],
    becomesPartOf: ['4-bit register'],
    highlightText: 'This register cell uses a D flip-flop plus write enable.',
    zoomedOutText:
      'You zoomed out. A flip-flop plus write enable becomes a practical register bit.',
  },
  {
    id: 'four-bit-register',
    number: 8,
    title: '4-Bit Register',
    crumb: '4-Bit Register',
    zoomLabel: '4-Bit Register',
    builtFrom: ['four 1-bit register cells'],
    becomesPartOf: ['8-bit register'],
    highlightText: 'This 4-bit register is built from four 1-bit register cells.',
    zoomedOutText:
      'You zoomed out. Four write-enabled bit cells become a small multi-bit register.',
  },
  {
    id: 'eight-bit-register',
    number: 9,
    title: '8-Bit Register',
    crumb: '8-Bit Register',
    zoomLabel: '8-Bit Register',
    builtFrom: ['eight 1-bit register cells'],
    becomesPartOf: ['32-bit register'],
    highlightText: 'This 8-bit register is built from eight 1-bit register cells.',
    zoomedOutText:
      'You zoomed out. Eight write-enabled bit cells store a full byte together.',
  },
  {
    id: 'thirty-two-bit-register',
    number: 10,
    title: '32-Bit Register',
    crumb: '32-Bit Register',
    zoomLabel: '32-Bit Register',
    builtFrom: ['32 one-bit register cells'],
    becomesPartOf: ['small register file'],
    highlightText: 'This 32-bit CPU register is built from 32 one-bit register cells.',
    zoomedOutText:
      'You zoomed out. Thirty-two write-enabled bit cells store one CPU register value.',
  },
  {
    id: 'register-file',
    number: 11,
    title: 'Small Register File',
    crumb: 'Register File',
    zoomLabel: 'Small Register File',
    builtFrom: ['four 32-bit registers'],
    becomesPartOf: ['simple ALU datapath'],
    highlightText: 'This small register file is built from four 32-bit registers.',
    zoomedOutText:
      'You zoomed out. Four 32-bit registers become a small register file with read and write ports.',
  },
  {
    id: 'register-alu',
    number: 12,
    title: 'Register File + Simple ALU',
    crumb: 'Register + ALU',
    zoomLabel: 'Register File + ALU',
    builtFrom: ['small register file + simple ALU'],
    becomesPartOf: ['simple CPU datapath later'],
    highlightText: 'The register file now feeds two values into a simple ALU.',
    zoomedOutText:
      'You zoomed out. Register-file read ports feed a simple ALU, and the result can write back.',
  },
  {
    id: 'full-adder',
    number: 13,
    title: '1-Bit Full Adder',
    crumb: 'Full Adder',
    zoomLabel: '1-Bit Full Adder',
    builtFrom: ['XOR gates + AND gates + OR gate'],
    becomesPartOf: ['4-bit ripple-carry adder'],
    highlightText: 'This 1-bit full adder is the building block of binary addition.',
    zoomedOutText:
      'You zoomed out into the ADD operation internals: one full-adder slice adds A, B, and Carry In.',
  },
  {
    id: 'ripple-adder',
    number: 14,
    title: '4-Bit Ripple-Carry Adder',
    crumb: '4-Bit Adder',
    zoomLabel: '4-Bit Ripple-Carry Adder',
    builtFrom: ['four 1-bit full adders'],
    becomesPartOf: ['8-bit ripple-carry adder'],
    highlightText:
      'This 4-bit ripple-carry adder is four full-adder slices connected by carry wires.',
    zoomedOutText:
      'You zoomed out. Four 1-bit full adders add a 4-bit value by rippling the carry upward.',
  },
  {
    id: 'eight-bit-ripple-adder',
    number: 15,
    title: '8-Bit Ripple-Carry Adder',
    crumb: '8-Bit Adder',
    zoomLabel: '8-Bit Ripple-Carry Adder',
    builtFrom: ['eight 1-bit full adders'],
    becomesPartOf: ['32-bit ripple-carry adder'],
    highlightText:
      'This 8-bit ripple-carry adder extends the same carry chain across a full byte.',
    zoomedOutText:
      'You zoomed out. Eight 1-bit full adders add byte-sized values by rippling the carry from bit 0 to bit 7.',
  },
  {
    id: 'thirty-two-bit-ripple-adder',
    number: 16,
    title: '32-Bit Ripple-Carry Adder',
    crumb: '32-Bit Adder',
    zoomLabel: '32-Bit Ripple-Carry Adder',
    builtFrom: ['32 one-bit full adders'],
    becomesPartOf: ['ALU ADD internals'],
    highlightText:
      'This 32-bit ripple-carry adder links 32 full-adder slices into one unsigned word adder.',
    zoomedOutText:
      'You zoomed out. Thirty-two 1-bit full adders add CPU-sized unsigned values by rippling carry from bit 0 to bit 31.',
  },
  {
    id: 'alu-add-internals',
    number: 17,
    title: 'ALU ADD Internals',
    crumb: 'ALU ADD',
    zoomLabel: 'ALU ADD Internals',
    builtFrom: ['ALU input path + 32-bit ripple-carry adder'],
    becomesPartOf: ['ALU SUB internals'],
    highlightText: 'The ALU ADD path is built around the 32-bit ripple-carry adder.',
    zoomedOutText:
      'You zoomed out. The 32-bit ripple-carry adder is now the internal ADD path of the ALU.',
  },
  {
    id: 'alu-sub-internals',
    number: 18,
    title: 'ALU SUB Internals',
    crumb: 'ALU SUB',
    zoomLabel: 'ALU SUB Internals',
    builtFrom: ['invert-B stage + Carry In 1 + 32-bit ripple-carry adder'],
    becomesPartOf: ['ALU logic operation internals later', 'complete ALU internals later'],
    highlightText:
      'The ALU SUB path reuses the adder by inverting B and forcing Carry In to 1.',
    zoomedOutText:
      'You zoomed out. The ALU now reuses ADD hardware to subtract with two\'s complement.',
  },
];

const learningModules: LearningModule[] = [
  {
    id: 'transistors-gates',
    title: 'Transistors & Gates',
    description: 'Switches and CMOS logic gates',
    milestoneIds: ['transistor', 'inverter', 'nand'],
  },
  {
    id: 'memory-cells',
    title: 'Memory Cells',
    description: 'Feedback, latches, flip-flops, and one writable bit',
    milestoneIds: ['sr-latch', 'd-latch', 'd-flip-flop', 'register-cell'],
  },
  {
    id: 'registers',
    title: 'Registers',
    description: 'Multi-bit storage and small register-file organization',
    milestoneIds: [
      'four-bit-register',
      'eight-bit-register',
      'thirty-two-bit-register',
      'register-file',
    ],
  },
  {
    id: 'alu',
    title: 'ALU',
    description: 'Adder slices, ripple-carry adders, and current ALU internals',
    milestoneIds: [
      'register-alu',
      'full-adder',
      'ripple-adder',
      'eight-bit-ripple-adder',
      'thirty-two-bit-ripple-adder',
      'alu-add-internals',
      'alu-sub-internals',
    ],
  },
  {
    id: 'cpu-datapath',
    title: 'CPU Datapath',
    description: 'Coming later',
    milestoneIds: [],
    locked: true,
    lockedText: 'Coming later',
  },
];

const zoomTransitions: ZoomTransition[] = [
  {
    fromLevel: 'transistor',
    toLevel: 'inverter',
    previousComponentName: 'Transistor',
    highlightedTargetInNextLevel: 'pMOS/nMOS pair',
    transitionText:
      'The transistor becomes one part of a pMOS/nMOS pair inside the CMOS inverter.',
  },
  {
    fromLevel: 'inverter',
    toLevel: 'nand',
    previousComponentName: 'CMOS inverter idea',
    highlightedTargetInNextLevel: 'CMOS transistor networks',
    transitionText: 'Multiple CMOS transistor networks form a two-input NAND gate.',
  },
  {
    fromLevel: 'nand',
    toLevel: 'sr-latch',
    previousComponentName: 'NAND gate',
    highlightedTargetInNextLevel: 'two cross-coupled NAND gates',
    transitionText: 'Two NAND gates connected with feedback create one-bit memory.',
  },
  {
    fromLevel: 'sr-latch',
    toLevel: 'd-latch',
    previousComponentName: 'SR latch',
    highlightedTargetInNextLevel: 'SR latch memory core',
    transitionText: 'The SR latch becomes the memory core controlled by D and Enable logic.',
  },
  {
    fromLevel: 'd-latch',
    toLevel: 'd-flip-flop',
    previousComponentName: 'D latch',
    highlightedTargetInNextLevel: 'master and slave latches',
    transitionText: 'Two D latches form an edge-triggered D flip-flop.',
  },
  {
    fromLevel: 'd-flip-flop',
    toLevel: 'register-cell',
    previousComponentName: 'D flip-flop',
    highlightedTargetInNextLevel: 'D flip-flop core and write-enable mux',
    transitionText:
      'The D flip-flop becomes the storage core inside a write-enabled register cell.',
  },
  {
    fromLevel: 'register-cell',
    toLevel: 'four-bit-register',
    previousComponentName: '1-bit register cell',
    highlightedTargetInNextLevel: 'four shared-control bit cells',
    transitionText:
      'Four 1-bit register cells share the same clock and write enable to form a 4-bit register.',
  },
  {
    fromLevel: 'four-bit-register',
    toLevel: 'eight-bit-register',
    previousComponentName: '4-bit register',
    highlightedTargetInNextLevel: 'eight shared-control bit cells',
    transitionText:
      'Eight 1-bit register cells share one clock and write enable to store an 8-bit byte.',
  },
  {
    fromLevel: 'eight-bit-register',
    toLevel: 'thirty-two-bit-register',
    previousComponentName: '8-bit register',
    highlightedTargetInNextLevel: '32 cells grouped into four bytes',
    transitionText:
      'Thirty-two 1-bit register cells share one clock and write enable to store a CPU-sized register value.',
  },
  {
    fromLevel: 'thirty-two-bit-register',
    toLevel: 'register-file',
    previousComponentName: '32-bit register',
    highlightedTargetInNextLevel: 'four 32-bit register blocks',
    transitionText:
      'Four 32-bit registers combine into a small register file with two read ports and one write port.',
  },
  {
    fromLevel: 'register-file',
    toLevel: 'register-alu',
    previousComponentName: 'small register file',
    highlightedTargetInNextLevel: 'register file feeding the ALU',
    transitionText:
      'The register file now supplies two read values to a simple ALU, whose result can write back.',
  },
  {
    fromLevel: 'register-alu',
    toLevel: 'full-adder',
    previousComponentName: 'ALU ADD operation',
    highlightedTargetInNextLevel: 'one 1-bit full-adder slice',
    transitionText:
      'The ADD operation opens into one full-adder slice that produces Sum and Carry Out.',
  },
  {
    fromLevel: 'full-adder',
    toLevel: 'ripple-adder',
    previousComponentName: '1-bit full adder',
    highlightedTargetInNextLevel: 'four carry-linked full-adder stages',
    transitionText:
      'Four 1-bit full adders connect Carry Out to Carry In to form a 4-bit ripple-carry adder.',
  },
  {
    fromLevel: 'ripple-adder',
    toLevel: 'eight-bit-ripple-adder',
    previousComponentName: '4-bit ripple-carry adder',
    highlightedTargetInNextLevel: 'eight carry-linked full-adder stages',
    transitionText:
      'The same ripple-carry pattern extends to eight full-adder stages to add one byte.',
  },
  {
    fromLevel: 'eight-bit-ripple-adder',
    toLevel: 'thirty-two-bit-ripple-adder',
    previousComponentName: '8-bit ripple-carry adder',
    highlightedTargetInNextLevel: '32 carry-linked full-adder stages grouped into bytes',
    transitionText:
      'The byte-wide ripple-carry pattern extends to 32 full-adder stages for unsigned word addition.',
  },
  {
    fromLevel: 'thirty-two-bit-ripple-adder',
    toLevel: 'alu-add-internals',
    previousComponentName: '32-bit ripple-carry adder',
    highlightedTargetInNextLevel: 'ALU ADD path',
    transitionText:
      'The 32-bit ripple-carry adder becomes the internal ADD path inside the ALU.',
  },
  {
    fromLevel: 'alu-add-internals',
    toLevel: 'alu-sub-internals',
    previousComponentName: 'ALU ADD path',
    highlightedTargetInNextLevel: 'invert-B plus 32-bit adder SUB path',
    transitionText:
      'The ALU reuses the ADD adder for subtraction by inverting B and forcing Carry In to 1.',
  },
];

export default function App() {
  const [activeSurface, setActiveSurface] = useState<AppSurface>('milestones');
  const [activeModuleId, setActiveModuleId] = useState<ModuleId>('transistors-gates');
  const [currentZoomIndex, setCurrentZoomIndex] = useState(0);
  const [zoomDirection, setZoomDirection] = useState<ZoomDirection>('idle');
  const [animationStep, setAnimationStep] = useState(0);
  const [activeTransition, setActiveTransition] = useState<ZoomTransition | null>(null);
  const [transitionMessage, setTransitionMessage] = useState('');
  const [gate, setGate] = useState<SignalBit>(0);
  const [gatePulseId, setGatePulseId] = useState(0);
  const [inputA, setInputA] = useState<SignalBit>(0);
  const [inputPulseId, setInputPulseId] = useState(0);
  const [nandInputA, setNandInputA] = useState<SignalBit>(0);
  const [nandInputB, setNandInputB] = useState<SignalBit>(0);

  const activeModule =
    learningModules.find((module) => module.id === activeModuleId) ?? learningModules[0];
  const moduleMilestones = getModuleMilestones(activeModule);
  const activeMilestoneInfo =
    moduleMilestones.find((milestone) => milestones[currentZoomIndex]?.id === milestone.id) ??
    moduleMilestones[0] ??
    milestones[currentZoomIndex] ??
    milestones[0];
  const activeMilestone = activeMilestoneInfo.id;
  const currentModulePosition = Math.max(
    0,
    moduleMilestones.findIndex((milestone) => milestone.id === activeMilestone),
  );
  const moduleIsLocked = Boolean(activeModule.locked);

  const moveToModulePosition = (nextPosition: number, direction: ZoomDirection) => {
    if (moduleIsLocked || moduleMilestones.length === 0) {
      return;
    }

    const boundedPosition = Math.min(Math.max(nextPosition, 0), moduleMilestones.length - 1);
    const nextLevel = moduleMilestones[boundedPosition];
    const boundedIndex = getMilestoneIndex(nextLevel.id);
    const isSameLevel = boundedIndex === currentZoomIndex;
    const transition = getZoomTransition(currentZoomIndex, boundedIndex);

    if (isSameLevel) {
      return;
    }

    setCurrentZoomIndex(boundedIndex);
    setZoomDirection(direction);
    setAnimationStep((step) => step + 1);
    setActiveTransition(transition);
    setTransitionMessage(
      transition && direction === 'out'
        ? transition.transitionText
        : transition && direction === 'in'
          ? `Camera zooms back into ${transition.previousComponentName}; ${nextLevel.zoomLabel} is the main view again.`
          : direction === 'out'
            ? nextLevel.zoomedOutText
            : direction === 'in'
              ? `You zoomed in. ${nextLevel.zoomLabel} is the main object again.`
              : `Jumped the camera to ${nextLevel.zoomLabel}.`,
    );
  };

  const zoomOut = () => {
    moveToModulePosition(currentModulePosition + 1, 'out');
  };

  const zoomIn = () => {
    moveToModulePosition(currentModulePosition - 1, 'in');
  };

  const jumpToLevel = (levelIndex: number) => {
    if (moduleIsLocked || moduleMilestones.length === 0) {
      return;
    }

    const direction: ZoomDirection =
      levelIndex > currentModulePosition
        ? 'out'
        : levelIndex < currentModulePosition
          ? 'in'
          : 'jump';
    moveToModulePosition(levelIndex, direction === 'jump' ? 'jump' : direction);
  };

  const selectModule = (nextModuleId: ModuleId) => {
    const nextModule = learningModules.find((module) => module.id === nextModuleId);
    if (!nextModule) return;

    setActiveModuleId(nextModule.id);
    setZoomDirection('jump');
    setAnimationStep((step) => step + 1);
    setActiveTransition(null);

    if (nextModule.locked || nextModule.milestoneIds.length === 0) {
      setTransitionMessage(nextModule.lockedText ?? 'Coming later');
      return;
    }

    const firstMilestoneId = nextModule.milestoneIds[0];
    const firstMilestoneIndex = getMilestoneIndex(firstMilestoneId);
    const firstMilestone = milestones[firstMilestoneIndex];
    setCurrentZoomIndex(firstMilestoneIndex);
    setTransitionMessage(`${nextModule.title}: ${firstMilestone.zoomLabel}`);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const targetTag = target?.tagName.toLowerCase();

      if (targetTag === 'input' || targetTag === 'textarea' || target?.isContentEditable) {
        return;
      }

      if (activeSurface === 'workspace-lab') {
        return;
      }

      if (event.key === 'ArrowRight' || event.key === '+') {
        event.preventDefault();
        zoomOut();
      }

      if (event.key === 'ArrowLeft' || event.key === '-') {
        event.preventDefault();
        zoomIn();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSurface, currentModulePosition, activeModuleId]);

  const setGateValue = (nextGate: SignalBit) => {
    setGate(nextGate);
    setGatePulseId((id) => id + 1);
  };

  const setInputValue = (nextInput: SignalBit) => {
    setInputA(nextInput);
    setInputPulseId((id) => id + 1);
  };

  const resetTransistor = () => {
    setGate(0);
    setGatePulseId((id) => id + 1);
  };

  const resetInverter = () => {
    setInputA(0);
    setInputPulseId((id) => id + 1);
  };

  const resetNand = () => {
    setNandInputA(0);
    setNandInputB(0);
  };

  return (
    <main className="app">
      <header className="top-bar app-shell-bar">
        <div>
          <p className="eyebrow">
            {activeSurface === 'workspace-lab'
              ? 'Simulator-first workspace'
              : moduleIsLocked
                ? `${activeModule.title} module`
                : `${activeModule.title} lesson ${currentModulePosition + 1} of ${moduleMilestones.length}`}
          </p>
          <h1>
            {activeSurface === 'workspace-lab'
              ? 'Simulator Workspace Lab'
              : moduleIsLocked
                ? activeModule.title
                : activeMilestoneInfo.title}
          </h1>
        </div>

        <div className="app-view-toggle" aria-label="App view">
          <button
            className={activeSurface === 'milestones' ? 'active' : ''}
            type="button"
            onClick={() => setActiveSurface('milestones')}
          >
            Milestone Simulator
          </button>
          <button
            className={activeSurface === 'workspace-lab' ? 'active' : ''}
            type="button"
            onClick={() => setActiveSurface('workspace-lab')}
          >
            Simulator Workspace Lab
          </button>
        </div>
      </header>

      {activeSurface === 'workspace-lab' ? (
        <SimulatorWorkspaceLab />
      ) : (
        <>
          <nav className="module-nav" aria-label="Learning modules">
            {learningModules.map((module) => (
              <button
                key={module.id}
                className={`${activeModule.id === module.id ? 'active' : ''} ${module.locked ? 'locked' : ''}`}
                type="button"
                aria-current={activeModule.id === module.id ? 'page' : undefined}
                onClick={() => selectModule(module.id)}
              >
                <span>
                  {module.locked ? 'Locked module' : `${module.milestoneIds.length} lessons`}
                </span>
                <strong>{module.title}</strong>
                <em>{module.locked ? module.lockedText : module.description}</em>
              </button>
            ))}
          </nav>

          {moduleIsLocked ? (
            <LockedModulePanel module={activeModule} />
          ) : (
            <ZoomJourney
          activeTransition={activeTransition}
          animationStep={animationStep}
          currentIndex={currentModulePosition}
          direction={zoomDirection}
          level={activeMilestoneInfo}
          levels={moduleMilestones}
          moduleTitle={activeModule.title}
          transitionMessage={transitionMessage}
          onJump={jumpToLevel}
          onZoomIn={zoomIn}
          onZoomOut={zoomOut}
        >
          {activeMilestone === 'transistor' && (
            <TransistorSwitch
              gate={gate}
              pulseId={gatePulseId}
              onSetGate={setGateValue}
              onToggleGate={() => setGateValue(gate === 1 ? 0 : 1)}
              onReset={resetTransistor}
            />
          )}

          {activeMilestone === 'inverter' && (
            <CmosInverter
              inputA={inputA}
              pulseId={inputPulseId}
              onSetInput={setInputValue}
              onToggleInput={() => setInputValue(inputA === 1 ? 0 : 1)}
              onReset={resetInverter}
            />
          )}

          {activeMilestone === 'nand' && (
            <CmosNandGate
              inputA={nandInputA}
              inputB={nandInputB}
              onSetInputA={setNandInputA}
              onSetInputB={setNandInputB}
              onToggleInputA={() => setNandInputA(nandInputA === 1 ? 0 : 1)}
              onToggleInputB={() => setNandInputB(nandInputB === 1 ? 0 : 1)}
              onReset={resetNand}
            />
          )}

          {activeMilestone === 'sr-latch' && <SrLatch />}

          {activeMilestone === 'd-latch' && <GatedDLatch />}

          {activeMilestone === 'd-flip-flop' && <DFlipFlop />}

          {activeMilestone === 'register-cell' && <OneBitRegisterCell />}

          {activeMilestone === 'four-bit-register' && <FourBitRegister />}

          {activeMilestone === 'eight-bit-register' && <EightBitRegister />}

          {activeMilestone === 'thirty-two-bit-register' && <ThirtyTwoBitRegister />}

          {activeMilestone === 'register-file' && <SmallRegisterFile />}

          {activeMilestone === 'register-alu' && <RegisterFileAlu />}

          {activeMilestone === 'full-adder' && <FullAdder />}

          {activeMilestone === 'ripple-adder' && <RippleCarryAdder />}

          {activeMilestone === 'eight-bit-ripple-adder' && <EightBitRippleCarryAdder />}

          {activeMilestone === 'thirty-two-bit-ripple-adder' && <ThirtyTwoBitRippleCarryAdder />}

          {activeMilestone === 'alu-add-internals' && <AluAddInternals />}

          {activeMilestone === 'alu-sub-internals' && <AluSubInternals />}
            </ZoomJourney>
          )}
        </>
      )}
    </main>
  );
}

function getZoomTransition(fromIndex: number, toIndex: number) {
  const fromLevel = milestones[fromIndex]?.id;
  const toLevel = milestones[toIndex]?.id;

  if (!fromLevel || !toLevel || Math.abs(fromIndex - toIndex) !== 1) {
    return null;
  }

  return (
    zoomTransitions.find(
      (transition) => transition.fromLevel === fromLevel && transition.toLevel === toLevel,
    ) ??
    zoomTransitions.find(
      (transition) => transition.fromLevel === toLevel && transition.toLevel === fromLevel,
    ) ??
    null
  );
}

function getModuleMilestones(module: LearningModule) {
  return module.milestoneIds
    .map((milestoneId) => milestones.find((milestone) => milestone.id === milestoneId))
    .filter((milestone): milestone is MilestoneInfo => Boolean(milestone));
}

function getMilestoneIndex(milestoneId: MilestoneId) {
  const index = milestones.findIndex((milestone) => milestone.id === milestoneId);
  return index >= 0 ? index : 0;
}

interface ZoomJourneyProps {
  activeTransition: ZoomTransition | null;
  animationStep: number;
  children: ReactNode;
  currentIndex: number;
  direction: ZoomDirection;
  level: MilestoneInfo;
  levels: MilestoneInfo[];
  moduleTitle: string;
  transitionMessage: string;
  onJump: (levelIndex: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

function ZoomJourney({
  activeTransition,
  animationStep,
  children,
  currentIndex,
  direction,
  level,
  levels,
  moduleTitle,
  transitionMessage,
  onJump,
  onZoomIn,
  onZoomOut,
}: ZoomJourneyProps) {
  const canZoomIn = currentIndex > 0;
  const canZoomOut = currentIndex < levels.length - 1;

  return (
    <section
      className={`zoom-journey milestone-zoom-frame focus-${level.id} direction-${direction}`}
      aria-label={`${level.title} zoom-out journey`}
    >
      <div className="zoom-camera-panel" aria-label="Camera-style zoom controls">
        <div>
          <span>Zoom-Out Journey</span>
          <strong>{moduleTitle}: {level.zoomLabel}</strong>
          <em>Use ArrowRight or + to zoom out inside this module. Use ArrowLeft or - to zoom in.</em>
        </div>

        <div className="zoom-camera-buttons">
          <button
            type="button"
            disabled={!canZoomIn}
            onClick={onZoomIn}
            aria-label="Zoom In"
          >
            Zoom In
          </button>
          <button
            className="primary"
            type="button"
            disabled={!canZoomOut}
            onClick={onZoomOut}
            aria-label="Zoom Out"
          >
            Zoom Out
          </button>
        </div>
      </div>

      <div className="zoom-hierarchy-panel">
        <nav className="learning-roadmap zoom-hierarchy-bar" aria-label="Zoom hierarchy">
          {levels.map((milestone, index) => (
            <button
              key={milestone.id}
              className={milestone.id === level.id ? 'active' : ''}
              type="button"
              aria-current={milestone.id === level.id ? 'step' : undefined}
              onClick={() => onJump(index)}
            >
              {milestone.crumb}
            </button>
          ))}
        </nav>

        <div className="zoom-context-overlay" aria-label="Current zoom context">
          <ContextSummary title="Built from" item={level.builtFrom.join(', ')} />
          <ContextSummary title="Becomes part of" item={level.becomesPartOf.join(', ')} />
          <div className="learning-highlight" aria-label="Current zoom highlight">
            <span>{transitionMessage ? 'Transition' : 'Highlight'}</span>
            <strong>{transitionMessage || level.highlightText}</strong>
          </div>
        </div>
      </div>

      <div
        key={`${level.id}-${animationStep}`}
        className={`zoom-stage-shell direction-${direction}`}
        aria-live="polite"
      >
        <div className="zoom-depth-rings" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        {children}
        {activeTransition && (direction === 'out' || direction === 'in') && (
          <ZoomTransitionOverlay
            key={`${activeTransition.fromLevel}-${activeTransition.toLevel}-${direction}-${animationStep}`}
            direction={direction}
            transition={activeTransition}
          />
        )}
      </div>
    </section>
  );
}

function LockedModulePanel({ module }: { module: LearningModule }) {
  return (
    <section className="module-locked-panel" aria-label={`${module.title} module locked`}>
      <div>
        <span>{module.title}</span>
        <strong>{module.lockedText ?? 'Coming later'}</strong>
        <p>
          This module is reserved for a future CPU datapath lesson. The current simulator stops at
          the implemented modules above, and no new electronics milestone has been added here.
        </p>
      </div>
    </section>
  );
}

function ZoomTransitionOverlay({
  direction,
  transition,
}: {
  direction: Extract<ZoomDirection, 'in' | 'out'>;
  transition: ZoomTransition;
}) {
  const sourceLabel =
    direction === 'out'
      ? transition.previousComponentName
      : transition.highlightedTargetInNextLevel;
  const targetLabel =
    direction === 'out'
      ? transition.highlightedTargetInNextLevel
      : transition.previousComponentName;
  const description =
    direction === 'out'
      ? transition.transitionText
      : `The camera moves back into ${transition.previousComponentName} as the larger structure fades away.`;

  return (
    <div
      className={`zoom-transform-overlay direction-${direction} target-${transition.toLevel}`}
      aria-hidden="true"
    >
      <div className="zoom-flight-glow" />
      <div className="zoom-component-ghost">
        <span>From</span>
        <strong>{sourceLabel}</strong>
      </div>
      <div className="zoom-target-callout">
        <span>{direction === 'out' ? 'Inside next level' : 'Zoom focus'}</span>
        <strong>{targetLabel}</strong>
      </div>
      <div className="zoom-transition-label">
        <span>{direction === 'out' ? 'Zoom Out' : 'Zoom In'}</span>
        <strong>{description}</strong>
      </div>
    </div>
  );
}

function ContextSummary({ title, item }: { title: string; item: string }) {
  return (
    <section className="context-list">
      <span>{title}</span>
      <strong>{item}</strong>
    </section>
  );
}
