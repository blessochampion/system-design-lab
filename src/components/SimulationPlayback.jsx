import React from 'react';
import { PLAYBACK_SPEEDS } from '../playback/controller.mjs';

const statusLabels = {
  ready: 'Ready',
  playing: 'Playing',
  paused: 'Paused',
  completed: 'Completed',
  failed: 'Failed',
};

export function PlaybackControls({ view, controls }) {
  const playing = view.status === 'playing';
  const stopped = view.status === 'completed' || view.status === 'failed';
  return (
    <div className="simulation-controls" role="group" aria-label="Simulation playback">
      <button type="button" className="primary" onClick={playing ? controls.pause : controls.play}
        disabled={stopped}>
        {playing ? 'Pause' : 'Play'}
      </button>
      <button type="button" onClick={controls.step} disabled={playing || stopped}>Step</button>
      <button type="button" onClick={controls.reset}>Reset</button>
      <label>
        Speed{' '}
        <select value={view.speed} onChange={(event) => controls.setSpeed(Number(event.target.value))}>
          {PLAYBACK_SPEEDS.map((speed) => <option key={speed} value={speed}>{speed}×</option>)}
        </select>
      </label>
    </div>
  );
}

export function VirtualTime({ value, unit }) {
  return <p className="simulation-time">Virtual time <strong>{value} {unit}</strong></p>;
}

export function SimulationMetrics({ metrics }) {
  return (
    <dl className="simulation-metrics">
      {metrics.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}

export function ExecutionHistory({ trace, renderEvent }) {
  return (
    <section className="panel">
      <h3>Execution history</h3>
      {trace.length === 0 ? <p>No events processed yet.</p> :
        <ol className="simulation-events simulation-events--history">
          {trace.map(({ step, event }) => <li key={step}>{renderEvent(event)}</li>)}
        </ol>}
    </section>
  );
}

export function SimulationFeedback({ status, failure, describeEvent }) {
  return (
    <>
      <p role="status" className="simulation-status">
        {statusLabels[status]}{status === 'completed' && ' · All events processed.'}
      </p>
      {failure && (
        <p role="alert" className="simulation-error">
          {describeEvent(failure.event)} failed.{' '}
          {failure.error instanceof Error ? failure.error.message : String(failure.error)}.{' '}
          The event is still pending. Reset the simulation or change the setup.
        </p>
      )}
    </>
  );
}
