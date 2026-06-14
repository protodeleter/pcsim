import type { LabSimulationMode } from './workspaceTypes';

interface SimulatorControlBarProps {
  isRunning: boolean;
  mode: LabSimulationMode;
  speedMs: number;
  tick: number;
  onModeChange: (mode: LabSimulationMode) => void;
  onPause: () => void;
  onReset: () => void;
  onRun: () => void;
  onSpeedChange: (speedMs: number) => void;
  onStep: () => void;
}

export function SimulatorControlBar({
  isRunning,
  mode,
  speedMs,
  tick,
  onModeChange,
  onPause,
  onReset,
  onRun,
  onSpeedChange,
  onStep,
}: SimulatorControlBarProps) {
  return (
    <div className="lab-control-bar" aria-label="Simulator control bar">
      <button className={isRunning ? 'active' : 'primary'} type="button" onClick={onRun}>
        Run
      </button>
      <button type="button" onClick={onPause}>
        Pause
      </button>
      <button className="primary" type="button" onClick={onStep}>
        Step
      </button>
      <button type="button" onClick={onReset}>
        Reset
      </button>

      <div className="lab-mode-selector" aria-label="Simulation Mode">
        <span>Simulation Mode</span>
        <div>
          <button
            className={mode === 'manual' ? 'active' : ''}
            type="button"
            onClick={() => onModeChange('manual')}
          >
            Manual
          </button>
          <button
            className={mode === 'auto-stimulus' ? 'active' : ''}
            type="button"
            onClick={() => onModeChange('auto-stimulus')}
          >
            Auto Stimulus
          </button>
        </div>
      </div>

      <label className="lab-speed-control">
        <span>Speed</span>
        <input
          max="1400"
          min="200"
          step="100"
          type="range"
          value={speedMs}
          onChange={(event) => onSpeedChange(Number(event.target.value))}
        />
        <strong>{speedMs} ms</strong>
      </label>

      <div className="lab-tick-counter" aria-label="Current tick counter">
        <span>Current tick</span>
        <strong>{tick}</strong>
      </div>
    </div>
  );
}
