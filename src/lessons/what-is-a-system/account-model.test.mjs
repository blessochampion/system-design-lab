import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimulation, replaySimulation } from '../../engine/runtime.mjs';
import { createPlaybackController } from '../../playback/controller.mjs';
import { getAccountDiagram } from './account-presentation.mjs';
import { ACCOUNT_SCENARIO, lessonAccount, parseAmount } from './account-model.mjs';

const options = { scenarioId: ACCOUNT_SCENARIO, model: lessonAccount };

function transaction(overrides = {}) {
  return {
    type: 'transaction', operation: 'withdraw', amount: 1200, enforceNonNegative: true,
    prediction: 'rejected', ...overrides,
  };
}

test('amounts parse into exact pence and reject malformed or out-of-range input', () => {
  for (const [text, amount] of [['0.01', 1], [' 12.5 ', 1250], ['12.05', 1205], ['10000', 1_000_000]]) {
    assert.equal(parseAmount(text), amount);
  }
  for (const text of ['', '0', '0.00', '-1', '1.001', '1e2', '£12', '12,50', '10000.01']) {
    assert.throws(() => parseAmount(text), RangeError);
  }
});

test('the model validates external inputs and leaves an invalid input uncommitted', () => {
  for (const overrides of [{ amount: 1.5 }, { amount: 0 }, { operation: 'transfer' }, { enforceNonNegative: 0 }]) {
    const simulation = createSimulation(options);
    simulation.schedule(1, transaction(overrides));
    const before = simulation.snapshot();
    assert.throws(() => simulation.step());
    assert.deepEqual(simulation.snapshot(), before);
  }
});

test('processing reads committed state, blocks insufficient funds and demonstrates a disabled invariant', () => {
  const simulation = createSimulation(options);
  simulation.schedule(1, transaction());
  const receipt = simulation.step();
  assert.equal(receipt.state.balance, 1000);
  assert.equal(receipt.state.output, null);
  assert.equal(simulation.getPendingEvents()[0].at, 1);
  const rejection = simulation.step().state;
  assert.equal(rejection.balance, 1000);
  assert.equal(rejection.rejected, 1);
  assert.equal(rejection.output.reason, 'insufficient-funds');

  simulation.schedule(2, transaction({ operation: 'deposit', amount: 500 }));
  simulation.runUntil(2, 2);
  simulation.schedule(3, transaction());
  assert.equal(simulation.runUntil(3, 2).snapshot.state.balance, 300);

  simulation.reset();
  simulation.schedule(1, transaction({ enforceNonNegative: false }));
  const failureExperiment = simulation.runUntil(1, 2).snapshot.state;
  assert.equal(failureExperiment.balance, -200);
  assert.equal(failureExperiment.output.outcome, 'accepted');
  assert.equal(failureExperiment.output.reason, 'invariant-violated');
  simulation.schedule(2, transaction({ amount: 1 }));
  assert.equal(simulation.runUntil(2, 2).snapshot.state.balance, -200);
  assert.equal(simulation.snapshot().state.output.outcome, 'rejected');
});

test('controller schedules owned inputs, reopens completed runs, and preserves replay through repeated experiments', () => {
  const simulation = createSimulation(options);
  const controls = createPlaybackController(simulation);
  const input = transaction();
  controls.scheduleInput(1, input);
  input.amount = 1;
  const queued = controls.getSnapshot();
  assert.equal(queued.pending[0].payload.amount, 1200);
  assert.throws(() => { queued.pending[0].payload.amount = 1; }, TypeError);
  assert.throws(() => controls.scheduleInput(-1, transaction()), RangeError);
  assert.equal(controls.getSnapshot(), queued);
  controls.step();
  controls.step();
  assert.equal(controls.getSnapshot().status, 'completed');

  controls.scheduleInput(2, transaction({ operation: 'deposit', amount: 500 }));
  assert.equal(controls.getSnapshot().status, 'paused');
  controls.step();
  controls.step();
  const first = controls.getSnapshot();
  const replay = replaySimulation({ ...options, recording: simulation.exportReplay(), eventBudget: 4 });
  assert.deepEqual(replay.trace, first.trace);
  assert.deepEqual(replay.simulation.snapshot(), first.snapshot);

  controls.reset();
  assert.equal(controls.getSnapshot().snapshot.state.balance, 1000);
  assert.deepEqual(controls.getSnapshot().trace, []);
  assert.deepEqual(simulation.exportReplay().inputs, []);
  controls.scheduleInput(1, transaction());
  controls.step();
  controls.step();
  assert.deepEqual(controls.getSnapshot().trace, first.trace.slice(0, 2));
  controls.dispose();
  assert.throws(() => controls.scheduleInput(2, transaction()), /disposed/);
});


test('the diagram separates queued, received and committed events, and tracks the committed balance', () => {
  const controls = createPlaybackController(createSimulation(options));
  const diagram = () => getAccountDiagram(controls.getSnapshot());
  assert.equal(diagram().stage, 'idle');
  assert.equal(diagram().invariantHolds, true);

  controls.scheduleInput(1, transaction({ enforceNonNegative: false }));
  assert.equal(diagram().stage, 'queued');
  assert.equal(diagram().invariantHolds, true);
  controls.step();
  assert.equal(diagram().stage, 'received');
  assert.equal(diagram().balance, 1000);
  assert.equal(diagram().output, null);
  controls.step();
  assert.equal(diagram().stage, 'committed');
  assert.equal(diagram().output.outcome, 'accepted');
  assert.equal(diagram().invariantHolds, false);

  controls.scheduleInput(2, transaction({ amount: 1, enforceNonNegative: true }));
  assert.equal(diagram().stage, 'queued');
  assert.equal(diagram().output, null);
  assert.equal(diagram().invariantHolds, false);
  controls.step();
  assert.equal(diagram().stage, 'received');
  assert.equal(diagram().invariantHolds, false);
  controls.step();
  assert.equal(diagram().stage, 'committed');
  assert.equal(diagram().output.outcome, 'rejected');
  assert.equal(diagram().balance, -200);
  assert.equal(diagram().invariantHolds, false);

  controls.reset();
  assert.equal(diagram().stage, 'idle');
  assert.equal(diagram().balance, 1000);
  assert.equal(diagram().invariantHolds, true);
});

test('the same amount converts identically while repeated withdrawals use the changed balance', () => {
  const simulation = createSimulation(options);
  const input = '6.00';
  const rows = [1, 2].map((tick) => {
    const pence = parseAmount(input);
    simulation.schedule(tick, transaction({ amount: pence }));
    const { snapshot } = simulation.runUntil(tick, 2);
    return [pence, snapshot.state.output.outcome, snapshot.state.balance];
  });
  assert.deepEqual(rows, [[600, 'accepted', 400], [600, 'rejected', 400]]);
});
