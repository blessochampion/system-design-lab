import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimulation, replaySimulation, RANDOM_VERSION } from './runtime.mjs';
import { bankAccount, BANK_ACCOUNT_SCENARIO } from './bank-account.mjs';

const model = {
  initialise: () => [],
  transition(state, event, { virtualTime }) {
    const result = { state: [...state, event.label] };
    if (event.followUp) {
      result.followUps = [{ at: virtualTime, payload: { label: event.followUp } }];
    }
    return result;
  },
};

function create(options = {}) {
  return createSimulation({ scenarioId: 'test-v1', model, ...options });
}

test('orders events chronologically and appends immediate follow-ups after equal-time work', () => {
  const simulation = create();
  simulation.schedule(9, { label: 'last' });
  simulation.schedule(2, { label: 'first', followUp: 'follow-up' });
  simulation.schedule(2, { label: 'second' });
  const { trace, snapshot } = simulation.runUntil(100, 4);
  assert.deepEqual(snapshot, {
    virtualTime: 9, step: 4, pendingEvents: 0,
    state: ['first', 'second', 'follow-up', 'last'],
  });
  assert.deepEqual(trace.map(({ event }) => event.sequence), [1, 2, 3, 0]);
});

test('rejects invalid timestamps, past timestamps, and invalid budgets', () => {
  const simulation = create();
  for (const at of [-1, -0, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '2']) {
    assert.throws(() => simulation.schedule(at, null), RangeError);
    assert.throws(() => simulation.runUntil(at, 1), RangeError);
  }
  assert.throws(() => simulation.runUntil(0, -1), RangeError);
  simulation.schedule(3, { label: 'start' });
  simulation.step();
  assert.throws(() => simulation.schedule(2, null), RangeError);
  assert.throws(() => simulation.runUntil(2, 1), RangeError);
  assert.equal(simulation.schedule(Number.MAX_SAFE_INTEGER, { label: 'end' }), 1);
  assert.equal(simulation.step().virtualTime, Number.MAX_SAFE_INTEGER);
});

test('keeps time at the last processed event across empty and inclusive boundaries', () => {
  const simulation = create();
  assert.equal(simulation.step(), null);
  assert.equal(simulation.runUntil(30, 1).status, 'empty');
  assert.equal(simulation.snapshot().virtualTime, 0);
  simulation.schedule(5, { label: 'a' });
  simulation.schedule(10, { label: 'b' });
  assert.equal(simulation.runUntil(4, 0).status, 'boundary');
  assert.equal(simulation.runUntil(5, 1).snapshot.virtualTime, 5);
  const gap = simulation.runUntil(8, 1);
  assert.equal(gap.status, 'boundary');
  assert.equal(gap.snapshot.virtualTime, 5);
  assert.equal(simulation.runUntil(10, 1).status, 'empty');
  assert.equal(simulation.snapshot().virtualTime, 10);
});

test('reports budget exhaustion and can resume a same-time chain', () => {
  const simulation = create({
    model: {
      initialise: () => 0,
      transition: (state, event, { virtualTime }) => ({
        state: state + 1,
        followUps: [{ at: virtualTime, payload: event }],
      }),
    },
    initialEvents: [{ at: 3, payload: null }],
  });
  assert.equal(simulation.runUntil(3, 0).status, 'budget-exhausted');
  const first = simulation.runUntil(3, 2);
  assert.equal(first.status, 'budget-exhausted');
  assert.deepEqual(first.snapshot, { virtualTime: 3, step: 2, state: 2, pendingEvents: 1 });
  assert.equal(simulation.runUntil(3, 1).trace[0].event.sequence, 2);
});

test('produces the fixed mulberry32-v1 vector and resets the random stream', () => {
  const simulation = create({
    model: {
      initialise: () => [],
      transition: (state, _, { random }) => ({
        state: [...state, ...Array.from({ length: 4 }, () => random() * 2 ** 32)],
      }),
    },
    seed: 0,
    initialEvents: [{ at: 1, payload: null }],
  });
  assert.equal(RANDOM_VERSION, 'mulberry32-v1');
  const first = simulation.step();
  assert.deepEqual(first.state, [1144304738, 1416247, 958946056, 627933444]);
  simulation.schedule(2, null);
  simulation.reset();
  assert.deepEqual(simulation.step(), first);
  assert.deepEqual(simulation.exportReplay().inputs, []);
  assert.throws(() => create({ seed: 2 ** 32 }), RangeError);
});

test('a thrown transition and an invalid follow-up both roll back state, queue and random draws', () => {
  let attempt = 0;
  const simulation = create({
    model: {
      initialise: () => ({ draw: null }),
      transition(state, event, context) {
        if (event === 'follow-up') return { state };
        state.draw = context.random() * 2 ** 32;
        attempt += 1;
        if (attempt === 1) throw new Error('model failed');
        return {
          state,
          followUps: [
            { at: context.virtualTime, payload: 'follow-up' },
            ...(attempt === 2 ? [{ at: context.virtualTime - 1, payload: null }] : []),
          ],
        };
      },
    },
    initialEvents: [{ at: 5, payload: 'start' }],
  });
  const initial = simulation.snapshot();
  assert.throws(() => simulation.step(), /model failed/);
  assert.deepEqual(simulation.snapshot(), initial);
  assert.throws(() => simulation.step(), /timestamp/);
  assert.deepEqual(simulation.snapshot(), initial);
  assert.equal(simulation.step().state.draw, 1144304738);
  assert.equal(simulation.step().event.sequence, 1);
  assert.equal(simulation.step(), null);
});

test('a failed batch returns its committed trace, original error and isolated failed event', () => {
  const failure = new Error('failed');
  const simulation = create({
    model: {
      initialise: () => 0,
      transition(state, event) {
        if (event.fail) throw failure;
        return { state: state + 1 };
      },
    },
    initialEvents: [{ at: 1, payload: { fail: false } }, { at: 2, payload: { fail: true } }],
  });
  const batch = simulation.runUntil(2, 2);
  assert.equal(batch.status, 'failed');
  assert.equal(batch.error, failure);
  assert.deepEqual(batch.trace, [{
    event: { at: 1, sequence: 0, payload: { fail: false } }, virtualTime: 1, step: 1, state: 1,
  }]);
  assert.deepEqual(batch.failedEvent, { at: 2, sequence: 1, payload: { fail: true } });
  assert.deepEqual(batch.snapshot, { virtualTime: 1, step: 1, state: 1, pendingEvents: 1 });
  batch.failedEvent.payload.fail = false;
  assert.throws(() => simulation.step(), (error) => error === failure);
  assert.deepEqual(simulation.snapshot(), batch.snapshot);

  const retry = simulation.runUntil(2, 1);
  assert.equal(retry.status, 'failed');
  assert.deepEqual(retry.trace, []);
  assert.deepEqual(retry.failedEvent, { at: 2, sequence: 1, payload: { fail: true } });
});

test('isolates config, queued payloads, model results, traces, snapshots and replay data', () => {
  const config = { value: { nested: 1 } };
  const payload = { nested: 2 };
  let retainedState;
  const simulation = create({
    config,
    model: {
      initialise: (input) => input.value,
      transition(state, event) {
        retainedState = state;
        state.nested += event.nested;
        event.nested = 42;
        return { state };
      },
    },
  });
  config.value.nested = 9;
  simulation.schedule(1, payload);
  payload.nested = 10;
  simulation.snapshot().state.nested = 20;
  simulation.exportReplay().inputs[0].payload.nested = 30;
  const trace = simulation.step();
  assert.equal(trace.event.payload.nested, 2);
  assert.equal(trace.state.nested, 3);
  retainedState.nested = 99;
  trace.state.nested = 100;
  assert.equal(simulation.snapshot().state.nested, 3);
});

test('validates data trees and prevents model re-entry or use of expired random contexts', () => {
  let random;
  const simulation = create({
    model: {
      initialise: () => null,
      transition(state, _, context) {
        assert.throws(() => simulation.schedule(0, null), /during a transition/);
        if (random) assert.throws(() => random(), /expired/);
        random = context.random;
        return { state };
      },
    },
    initialEvents: [{ at: 0, payload: null }, { at: 0, payload: null }],
  });
  const cycle = {};
  cycle.self = cycle;
  for (const value of [cycle, undefined, new Date(), Array(1), { get x() { throw new Error('getter'); } }]) {
    assert.throws(() => simulation.schedule(0, value), TypeError);
  }
  simulation.step();
  assert.throws(() => random(), /expired/);
  simulation.step();
});

test('bank scenario replay preserves external input positions around generated events', () => {
  const options = {
    scenarioId: BANK_ACCOUNT_SCENARIO,
    model: bankAccount,
    config: { openingBalance: 50 },
    initialEvents: [{ at: 4, payload: { type: 'withdraw', amount: 70 } }],
  };
  const input = { type: 'deposit', amount: 30 };
  const stepped = createSimulation(options);
  const trace = [stepped.step()];
  stepped.schedule(4, input);
  while (stepped.snapshot().pendingEvents) trace.push(stepped.step());
  assert.deepEqual(trace.map(({ event }) => event.payload.type),
    ['withdraw', 'record-outcome', 'deposit', 'record-outcome']);
  assert.deepEqual(stepped.snapshot().state, { balance: 80, accepted: 1, rejected: 1 });

  const batch = createSimulation(options);
  const prefix = batch.runUntil(4, 1).trace;
  batch.schedule(4, input);
  assert.deepEqual([...prefix, ...batch.runUntil(4, 10).trace], trace);

  stepped.schedule(6, { type: 'withdraw', amount: 80 });
  const recording = JSON.parse(JSON.stringify(stepped.exportReplay()));
  const replayed = replaySimulation({ ...options, recording, eventBudget: trace.length });
  assert.deepEqual(replayed.trace, trace);
  assert.deepEqual(replayed.simulation.snapshot(), stepped.snapshot());
  assert.deepEqual(replayed.simulation.exportReplay(), recording);
  assert.deepEqual(replayed.simulation.step(), stepped.step());
  assert.throws(() => replaySimulation({ ...options, eventBudget: trace.length, recording: { ...recording, randomVersion: 'other' } }),
    /Incompatible replay/);
  stepped.reset();
  assert.deepEqual(stepped.step(), trace[0]);

  const depositFirst = createSimulation({
    ...options,
    initialEvents: [{ at: 4, payload: input }, ...options.initialEvents],
  });
  assert.deepEqual(depositFirst.runUntil(4, 4).snapshot.state,
    { balance: 10, accepted: 2, rejected: 0 });
});

test('replay requires a valid budget and final step, and rejects oversized recordings before model work', () => {
  const recording = create().exportReplay();
  let initialisations = 0;
  const options = {
    scenarioId: 'test-v1',
    model: {
      ...model,
      initialise(config) {
        initialisations += 1;
        return model.initialise(config);
      },
    },
    recording,
  };
  for (const eventBudget of [undefined, -1, 1.5, Infinity, Number.MAX_SAFE_INTEGER + 1, '1']) {
    assert.throws(() => replaySimulation({ ...options, eventBudget }), /event budget/);
  }
  for (const finalStep of [undefined, -1, 0.5, Number.MAX_SAFE_INTEGER + 1, '1']) {
    assert.throws(() => replaySimulation({
      ...options, eventBudget: 1, recording: { ...recording, finalStep },
    }), /replay final step/);
  }
  for (const finalStep of [2, Number.MAX_SAFE_INTEGER]) {
    assert.throws(() => replaySimulation({
      ...options, eventBudget: 1, recording: { ...recording, finalStep },
    }), /exceeds the event budget/);
  }
  assert.equal(initialisations, 0);
});

test('replay accepts exact and zero budgets, preserving pending input at the boundary', () => {
  const simulation = create();
  simulation.schedule(1, { label: 'first' });
  const options = { model, scenarioId: 'test-v1' };
  const empty = replaySimulation({ ...options, recording: simulation.exportReplay(), eventBudget: 0 });
  assert.deepEqual(empty.trace, []);
  assert.deepEqual(empty.simulation.snapshot(), simulation.snapshot());

  const first = simulation.step();
  const recording = simulation.exportReplay();
  assert.throws(() => replaySimulation({ ...options, recording, eventBudget: 0 }), RangeError);
  assert.deepEqual(replaySimulation({ ...options, recording, eventBudget: 1 }).trace, [first]);
});
