import test from 'node:test';
import assert from 'node:assert/strict';
import { bankAccount, BANK_ACCOUNT_SCENARIO } from '../engine/bank-account.mjs';
import { createSimulation } from '../engine/runtime.mjs';
import { createPlaybackController, PLAYBACK_SPEEDS } from './controller.mjs';

function setup({ openingBalance = 50, initialEvents = [
  { at: 4, payload: { type: 'withdraw', amount: 70 } },
  { at: 4, payload: { type: 'deposit', amount: 30 } },
] } = {}) {
  const tasks = new Map();
  let nextId = 0;
  const simulation = createSimulation({
    model: bankAccount, scenarioId: BANK_ACCOUNT_SCENARIO, config: { openingBalance }, initialEvents,
  });
  const controller = createPlaybackController(simulation, {
    schedule(callback, delay) {
      const id = nextId++;
      tasks.set(id, { callback, delay });
      return id;
    },
    cancel: (id) => tasks.delete(id),
  });
  function tick() {
    assert.equal(tasks.size, 1);
    const [[id, { callback }]] = tasks;
    tasks.delete(id);
    callback();
  }
  return { controller, tasks, tick };
}

test('publishes stable snapshots and plays one event per tick without duplicate loops', () => {
  const { controller, tasks, tick } = setup();
  const initial = controller.getSnapshot();
  const seen = [];
  const unsubscribe = controller.subscribe(() => seen.push(controller.getSnapshot().status));
  assert.equal(initial.status, 'ready');
  assert.equal(controller.getSnapshot(), initial);
  controller.play();
  controller.play();
  controller.step();
  assert.equal(tasks.size, 1);
  assert.equal(controller.getSnapshot().snapshot.step, 0);
  tick();
  assert.equal(controller.getSnapshot().snapshot.step, 1);
  assert.equal(controller.getSnapshot().snapshot.virtualTime, 4);
  assert.deepEqual(controller.getSnapshot().pending.map(({ payload }) => payload.type),
    ['deposit', 'record-outcome']);
  assert.deepEqual(seen, ['playing', 'playing']);
  assert.equal(initial.trace.length, 0);
  unsubscribe();
  tick();
  assert.deepEqual(seen, ['playing', 'playing']);
});

test('pause cancels the scheduled callback and resume rejects stale callbacks', () => {
  const { controller, tasks, tick } = setup();
  controller.play();
  const [{ callback: stale }] = tasks.values();
  controller.pause();
  assert.equal(tasks.size, 0);
  assert.equal(controller.getSnapshot().status, 'paused');
  controller.play();
  stale();
  assert.equal(controller.getSnapshot().snapshot.step, 0);
  tick();
  assert.equal(controller.getSnapshot().snapshot.step, 1);
  assert.equal(tasks.size, 1);
});

test('manual steps pause after one event and finish on the last event or an empty queue', () => {
  const { controller, tasks } = setup();
  controller.step();
  assert.equal(controller.getSnapshot().status, 'paused');
  assert.equal(controller.getSnapshot().snapshot.step, 1);
  assert.equal(controller.getSnapshot().snapshot.state.balance, 50);
  controller.step();
  controller.step();
  controller.step();
  assert.equal(controller.getSnapshot().status, 'completed');
  assert.equal(controller.getSnapshot().trace.length, 4);
  assert.equal(controller.getSnapshot().pending.length, 0);
  controller.step();
  controller.play();
  assert.equal(tasks.size, 0);

  const empty = setup({ initialEvents: [] });
  empty.controller.play();
  empty.tick();
  assert.equal(empty.controller.getSnapshot().status, 'completed');
  assert.equal(empty.controller.getSnapshot().snapshot.virtualTime, 0);
  assert.equal(empty.tasks.size, 0);
});

test('speed changes replace the pending timer and preserve completed work', () => {
  const { controller, tasks, tick } = setup();
  controller.setSpeed(0.5);
  assert.equal(tasks.size, 0);
  controller.play();
  const [first] = tasks.values();
  assert.equal(first.delay, 2000);
  tick();
  const [stale] = tasks.values();
  controller.setSpeed(4);
  const [latest] = tasks.values();
  assert.equal(latest.delay, 250);
  stale.callback();
  assert.equal(tasks.size, 1);
  assert.equal(controller.getSnapshot().snapshot.step, 1);
  assert.throws(() => controller.setSpeed(3), RangeError);
  tick();
  assert.equal(controller.getSnapshot().snapshot.step, 2);
});

test('reset during playback restores the initial queue and clears the trace and timer', () => {
  const { controller, tasks, tick } = setup();
  controller.setSpeed(2);
  controller.play();
  tick();
  const [stale] = tasks.values();
  controller.reset();
  stale.callback();
  const view = controller.getSnapshot();
  assert.equal(view.status, 'ready');
  assert.equal(view.speed, 2);
  assert.deepEqual(view.trace, []);
  assert.equal(view.pending.length, 2);
  assert.equal(view.snapshot.virtualTime, 0);
  assert.equal(view.snapshot.state.balance, 50);
  assert.equal(tasks.size, 0);
});

test('reports failure and retains the prior commit, trace, and failed pending event', () => {
  const { controller, tasks, tick } = setup({
    openingBalance: Number.MAX_SAFE_INTEGER,
    initialEvents: [
      { at: 1, payload: { type: 'withdraw', amount: 1 } },
      { at: 2, payload: { type: 'deposit', amount: 2 } },
    ],
  });
  controller.play();
  tick();
  tick();
  tick();
  const view = controller.getSnapshot();
  assert.equal(view.status, 'failed');
  assert.equal(view.trace.length, 2);
  assert.equal(view.snapshot.virtualTime, 1);
  assert.equal(view.snapshot.state.balance, Number.MAX_SAFE_INTEGER - 1);
  assert.equal(view.pending[0].sequence, view.failure.event.sequence);
  assert.match(view.failure.message, /Expected integer minor units/);
  assert.throws(() => { view.failure.message = 'changed'; }, TypeError);
  assert.throws(() => { view.failure.event.payload.amount = 0; }, TypeError);
  assert.equal(tasks.size, 0);
  controller.reset();
  assert.equal(controller.getSnapshot().failure, null);
});

test('every speed produces the same complete trace and snapshot', () => {
  let expected;
  for (const speed of PLAYBACK_SPEEDS) {
    const { controller, tasks, tick } = setup();
    controller.setSpeed(speed);
    controller.play();
    while (tasks.size) tick();
    const { snapshot, trace, status } = controller.getSnapshot();
    assert.equal(status, 'completed');
    const result = { snapshot, trace };
    expected ??= result;
    assert.deepEqual(result, expected);
  }
});

test('disposal cancels the timer, detaches listeners and makes controls inert', () => {
  const { controller, tasks } = setup();
  let notifications = 0;
  controller.subscribe(() => notifications++);
  controller.play();
  const [stale] = tasks.values();
  controller.dispose();
  controller.dispose();
  stale.callback();
  controller.play();
  controller.pause();
  controller.reset();
  controller.step();
  controller.setSpeed(2);
  assert.equal(controller.getSnapshot().snapshot.step, 0);
  assert.equal(controller.getSnapshot().status, 'paused');
  assert.equal(tasks.size, 0);
  assert.equal(notifications, 1);
});

test('pending queue inspection returns isolated values in engine order', () => {
  const simulation = createSimulation({
    model: bankAccount, scenarioId: BANK_ACCOUNT_SCENARIO, config: { openingBalance: 50 },
    initialEvents: [
      { at: 5, payload: { type: 'withdraw', amount: 70 } },
      { at: 4, payload: { type: 'deposit', amount: 30 } },
    ],
  });
  const pending = simulation.getPendingEvents();
  assert.deepEqual(pending.map(({ sequence }) => sequence), [1, 0]);
  pending[0].payload.amount = 1;
  pending.pop();
  assert.equal(simulation.getPendingEvents().length, 2);
  assert.equal(simulation.step().state.balance, 80);
});

test('cached views are deeply immutable and keep stable references between updates', () => {
  const { controller } = setup();
  const initial = controller.getSnapshot();
  assert.equal(controller.getSnapshot(), initial);
  assert.throws(() => { initial.status = 'playing'; }, TypeError);
  assert.throws(() => { initial.snapshot.state.balance = 0; }, TypeError);
  assert.throws(() => { initial.pending.pop(); }, TypeError);
  assert.throws(() => { initial.pending[0].payload.amount = 0; }, TypeError);

  controller.step();
  const first = controller.getSnapshot();
  assert.equal(controller.getSnapshot(), first);
  assert.notEqual(first, initial);
  assert.equal(initial.trace.length, 0);
  assert.equal(initial.pending[0].payload.type, 'withdraw');
  assert.throws(() => { first.trace.pop(); }, TypeError);
  assert.throws(() => { first.trace[0].event.payload.amount = 0; }, TypeError);
  assert.throws(() => { first.trace[0].state.balance = 0; }, TypeError);
  controller.step();
  assert.equal(first.trace.length, 1);
  assert.equal(controller.getSnapshot().trace[0], first.trace[0]);
  assert.equal(controller.getSnapshot().snapshot.state.balance, 80);
});

test('a throwing subscriber is reported without interrupting playback or other subscribers', (t) => {
  const { controller, tasks, tick } = setup();
  const fault = new Error('observer failed');
  const report = t.mock.method(console, 'error', () => {});
  const seen = [];
  controller.subscribe(() => { throw fault; });
  controller.subscribe(() => {
    const { status, snapshot } = controller.getSnapshot();
    seen.push([status, snapshot.step, tasks.size]);
  });

  controller.play();
  controller.setSpeed(2);
  while (tasks.size) tick();
  assert.deepEqual(seen, [
    ['playing', 0, 1], ['playing', 0, 1], ['playing', 1, 1],
    ['playing', 2, 1], ['playing', 3, 1], ['completed', 4, 0],
  ]);
  assert.equal(report.mock.callCount(), seen.length);
  assert.deepEqual(report.mock.calls[0].arguments, ['Playback subscriber failed', fault]);
});
