export const PLAYBACK_SPEEDS = Object.freeze([0.5, 1, 2, 4]);

// Timers are one-shot and asynchronous, like setTimeout. The controller owns
// the simulation for its lifetime. Subscribers read the cached view as read-only.
export function createPlaybackController(simulation, {
  schedule = (callback, delay) => setTimeout(callback, delay),
  cancel = (handle) => clearTimeout(handle),
} = {}) {
  const listeners = new Set();
  let speed = 1;
  let trace = [];
  let disposed = false;
  let timer = null;
  let view;

  function readView(status, snapshot, failure = null) {
    return {
      status, speed, snapshot, trace, failure,
      pending: simulation.getPendingEvents(),
    };
  }

  function publish(next) {
    view = next;
    for (const listener of listeners) listener();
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
      queueTimer();
    }, 1000 / speed);
  }

  function advance(nextStatus) {
    const result = simulation.runUntil(Number.MAX_SAFE_INTEGER, 1);
    if (result.trace.length) trace = [...trace, ...result.trace];
    if (result.status === 'failed') {
      publish(readView('failed', result.snapshot, { event: result.failedEvent, error: result.error }));
    } else {
      publish(readView(result.status === 'empty' ? 'completed' : nextStatus, result.snapshot));
    }
  }

  function play() {
    if (disposed || (view.status !== 'ready' && view.status !== 'paused')) return;
    publish({ ...view, status: 'playing' });
    queueTimer();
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

  function reset() {
    if (disposed) return;
    clearTimer();
    simulation.reset();
    trace = [];
    publish(readView('ready', simulation.snapshot()));
  }

  function setSpeed(value) {
    if (disposed) return;
    if (!PLAYBACK_SPEEDS.includes(value)) throw new RangeError('Unsupported playback speed');
    if (value === speed) return;
    clearTimer();
    speed = value;
    publish({ ...view, speed });
    queueTimer();
  }

  function dispose() {
    if (disposed) return;
    clearTimer();
    disposed = true;
    if (view.status === 'playing') view = { ...view, status: 'paused' };
    listeners.clear();
  }

  function subscribe(listener) {
    if (disposed) return () => {};
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }

  view = readView('ready', simulation.snapshot());
  return Object.freeze({
    getSnapshot: () => view, subscribe, play, pause, step, reset, setSpeed, dispose,
  });
}
