export const PLAYBACK_SPEEDS = Object.freeze([0.5, 1, 2, 4]);

function freezeData(value) {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) freezeData(child);
    Object.freeze(value);
  }
  return value;
}

function describeError(error) {
  try {
    return String(error instanceof Error ? error.message : error);
  } catch {
    return 'Unknown simulation error';
  }
}

// Timers are one-shot and asynchronous, like setTimeout. The controller owns
// the simulation for its lifetime and publishes immutable views.
export function createPlaybackController(simulation, {
  schedule = (callback, delay) => setTimeout(callback, delay),
  cancel = (handle) => clearTimeout(handle),
} = {}) {
  const listeners = new Set();
  let speed = 1;
  let trace = Object.freeze([]);
  let disposed = false;
  let timer = null;
  let view;

  function readView(status, snapshot, failure = null) {
    return {
      status, speed, snapshot: freezeData(snapshot), trace, failure,
      pending: freezeData(simulation.getPendingEvents()),
    };
  }

  function publish(next) {
    view = Object.freeze(next);
    queueTimer();
    for (const listener of listeners) {
      try {
        listener();
      } catch (error) {
        console.error('Playback subscriber failed', error);
      }
    }
  }

  function clearTimer() {
    if (timer === null) return;
    const { handle } = timer;
    timer = null;
    cancel(handle);
  }

  function queueTimer() {
    if (disposed || view.status !== 'playing' || timer !== null) return;
    const ticket = {};
    timer = ticket;
    ticket.handle = schedule(() => {
      if (timer !== ticket) return;
      timer = null;
      advance('playing');
    }, 1000 / speed);
  }

  function advance(nextStatus) {
    const result = simulation.runUntil(Number.MAX_SAFE_INTEGER, 1);
    if (result.trace.length) {
      trace = Object.freeze([...trace, ...result.trace.map(freezeData)]);
    }
    if (result.status === 'failed') {
      const failure = Object.freeze({
        event: freezeData(result.failedEvent), message: describeError(result.error),
      });
      publish(readView('failed', result.snapshot, failure));
    } else {
      publish(readView(result.status === 'empty' ? 'completed' : nextStatus, result.snapshot));
    }
  }

  function play() {
    if (disposed || (view.status !== 'ready' && view.status !== 'paused')) return;
    publish({ ...view, status: 'playing' });
  }

  function pause() {
    if (disposed || view.status !== 'playing') return;
    clearTimer();
    publish({ ...view, status: 'paused' });
  }

  function step() {
    if (disposed || (view.status !== 'ready' && view.status !== 'paused')) return;
    advance('paused');
  }

  function scheduleInput(at, payload) {
    if (disposed || view.status === 'failed') {
      throw new Error('Cannot schedule input on a failed or disposed controller');
    }
    const sequence = simulation.schedule(at, payload);
    const status = view.status === 'completed' ? 'paused' : view.status;
    publish(readView(status, simulation.snapshot()));
    return sequence;
  }

  function reset() {
    if (disposed) return;
    clearTimer();
    simulation.reset();
    trace = Object.freeze([]);
    publish(readView('ready', simulation.snapshot()));
  }

  function setSpeed(value) {
    if (disposed) return;
    if (!PLAYBACK_SPEEDS.includes(value)) throw new RangeError('Unsupported playback speed');
    if (value === speed) return;
    clearTimer();
    speed = value;
    publish({ ...view, speed });
  }

  function dispose() {
    if (disposed) return;
    clearTimer();
    disposed = true;
    if (view.status === 'playing') view = Object.freeze({ ...view, status: 'paused' });
    listeners.clear();
  }

  function subscribe(listener) {
    if (disposed) return () => {};
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }

  view = Object.freeze(readView('ready', simulation.snapshot()));
  return Object.freeze({
    getSnapshot: () => view, subscribe, play, pause, step, scheduleInput, reset, setSpeed, dispose,
  });
}
