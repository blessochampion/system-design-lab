import { copyData, requireTimestamp } from './data.mjs';
import { drawRandom, RANDOM_VERSION, validateSeed } from './random.mjs';

export { RANDOM_VERSION };

const REPLAY_VERSION = 1;

function scheduleEvent(at, payload, virtualTime, sequence) {
  requireTimestamp(at, virtualTime);
  if (!Number.isSafeInteger(sequence) || sequence >= Number.MAX_SAFE_INTEGER) {
    throw new RangeError('Event sequence exhausted');
  }
  return { at, sequence, payload: copyData(payload) };
}

function compareEvents(left, right) {
  return left.at - right.at || left.sequence - right.sequence;
}

function requireScenarioId(scenarioId) {
  if (typeof scenarioId !== 'string' || scenarioId.length === 0) {
    throw new TypeError('Expected a scenario ID including its revision');
  }
}

function requireEventBudget(eventBudget) {
  if (!Number.isSafeInteger(eventBudget) || eventBudget < 0) {
    throw new RangeError('Expected a non-negative safe-integer event budget');
  }
}

export function createSimulation({ model, scenarioId, config = null, seed = 0, initialEvents = [] }) {
  requireScenarioId(scenarioId);
  validateSeed(seed);
  const { initialise, transition } = model;
  if (typeof initialise !== 'function' || typeof transition !== 'function') {
    throw new TypeError('Expected initialise and transition functions');
  }

  const originalConfig = copyData(config);
  const originalEvents = copyData(initialEvents);
  if (!Array.isArray(originalEvents)) throw new TypeError('Expected an initial event array');
  const initialQueue = originalEvents.map(({ at, payload }, sequence) =>
    scheduleEvent(at, payload, 0, sequence)).sort(compareEvents);
  const initialState = copyData(initialise(copyData(originalConfig)));
  let queue;
  let state;
  let virtualTime;
  let stepCount;
  let sequence;
  let randomState;
  let inputs;
  let transitioning = false;

  function requireIdle() {
    if (transitioning) throw new Error('Simulation operations are unavailable during a transition');
  }

  function reset() {
    requireIdle();
    queue = initialQueue.slice();
    state = initialState;
    virtualTime = 0;
    stepCount = 0;
    sequence = initialQueue.length;
    randomState = seed;
    inputs = [];
  }

  function snapshot() {
    requireIdle();
    return { virtualTime, step: stepCount, state: copyData(state), pendingEvents: queue.length };
  }

  function getPendingEvents() {
    requireIdle();
    return copyData(queue);
  }

  function schedule(at, payload) {
    requireIdle();
    const event = scheduleEvent(at, payload, virtualTime, sequence);
    inputs.push({ afterStep: stepCount, at, payload: event.payload });
    queue.push(event);
    queue.sort(compareEvents);
    sequence += 1;
    return event.sequence;
  }

  function step() {
    requireIdle();
    if (queue.length === 0) return null;
    const event = queue[0];
    let nextRandomState = randomState;
    let active = true;
    transitioning = true;
    try {
      const result = copyData(transition(copyData(state), copyData(event.payload), {
        virtualTime: event.at,
        random() {
          if (!transitioning || !active) throw new Error('Random context has expired');
          const draw = drawRandom(nextRandomState);
          nextRandomState = draw.state;
          return draw.value;
        },
      }));
      if (result === null || typeof result !== 'object' || !Object.hasOwn(result, 'state')) {
        throw new TypeError('Expected a transition result containing state');
      }
      const followUps = Object.hasOwn(result, 'followUps') ? result.followUps : [];
      if (!Array.isArray(followUps)) throw new TypeError('Expected a follow-up event array');

      const additions = followUps.map(({ at, payload }, index) =>
        scheduleEvent(at, payload, event.at, sequence + index));
      const nextQueue = queue.slice(1).concat(additions).sort(compareEvents);
      const trace = { event: copyData(event), virtualTime: event.at, step: stepCount + 1,
        state: copyData(result.state) };

      queue = nextQueue;
      state = result.state;
      virtualTime = event.at;
      stepCount += 1;
      sequence += additions.length;
      randomState = nextRandomState;
      return trace;
    } finally {
      active = false;
      transitioning = false;
    }
  }

  function runUntil(until, eventBudget) {
    requireIdle();
    requireTimestamp(until, virtualTime);
    requireEventBudget(eventBudget);
    const trace = [];
    while (trace.length < eventBudget && queue.length > 0 && queue[0].at <= until) {
      let entry;
      try {
        entry = step();
      } catch (error) {
        return { status: 'failed', trace, snapshot: snapshot(), failedEvent: copyData(queue[0]), error };
      }
      trace.push(entry);
    }
    const status = queue.length === 0 ? 'empty' :
      queue[0].at <= until ? 'budget-exhausted' : 'boundary';
    return { status, trace, snapshot: snapshot() };
  }

  function exportReplay() {
    requireIdle();
    return copyData({
      version: REPLAY_VERSION, randomVersion: RANDOM_VERSION, scenarioId, config: originalConfig,
      seed, initialEvents: originalEvents, inputs, finalStep: stepCount,
    });
  }

  reset();
  return Object.freeze({ schedule, step, runUntil, snapshot, getPendingEvents, reset, exportReplay });
}

export function replaySimulation({ model, scenarioId, recording, eventBudget }) {
  requireEventBudget(eventBudget);
  const finalStep = recording && Object.getOwnPropertyDescriptor(recording, 'finalStep')?.value;
  if (!Number.isSafeInteger(finalStep) || Object.is(finalStep, -0) || finalStep < 0) {
    throw new RangeError('Expected a non-negative safe-integer replay final step');
  }
  if (finalStep > eventBudget) {
    throw new RangeError('Replay final step exceeds the event budget');
  }
  const data = copyData(recording);
  if (data.version !== REPLAY_VERSION || data.randomVersion !== RANDOM_VERSION ||
      data.scenarioId !== scenarioId) {
    throw new Error('Incompatible replay version or scenario revision');
  }
  if (!Array.isArray(data.inputs)) throw new TypeError('Expected a replay input array');

  const simulation = createSimulation({
    model, scenarioId, config: data.config, seed: data.seed, initialEvents: data.initialEvents,
  });
  const trace = [];

  function advanceTo(step) {
    requireTimestamp(step, trace.length);
    if (step > finalStep) throw new RangeError('Replay input follows the final step');
    while (trace.length < step) {
      const entry = simulation.step();
      if (entry === null) throw new Error('Replay ended before the recorded step');
      trace.push(entry);
    }
  }

  for (const { afterStep, at, payload } of data.inputs) {
    advanceTo(afterStep);
    simulation.schedule(at, payload);
  }
  advanceTo(finalStep);
  return { simulation, trace };
}
