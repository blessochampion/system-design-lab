import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimulation, replaySimulation } from '../../engine/runtime.mjs';
import { createPlaybackController } from '../../playback/controller.mjs';
import { PAYMENT_SCENARIO, parsePounds, paymentSystem } from './payment-model.mjs';
import { getPaymentPresentation } from './payment-presentation.mjs';
import { createReceiptLookup } from './receipt-lookup.mjs';

const options = { model: paymentSystem, scenarioId: PAYMENT_SCENARIO, config: { funds: 2000 } };

function payment(amountText, injectFailure = false) {
  return { type: 'validate', amountText, injectFailure };
}

test('payment values use exact pence, with zero valid for starting funds only', () => {
  assert.equal(parsePounds('0.00'), 0);
  assert.equal(parsePounds(' 9.01 '), 901);
  assert.equal(parsePounds('10000'), 1_000_000);
  for (const input of ['', '-1.00', '1.125', '1e3', '10000.01', null]) {
    assert.equal(parsePounds(input), null);
  }
  assert.throws(() => createSimulation({ ...options, config: { funds: -1 } }), RangeError);
  assert.throws(() => createSimulation({ ...options, config: { funds: 1.5 } }), RangeError);
});

test('validation, authorisation and recording run in order, with funds debited only by recording', () => {
  const simulation = createSimulation(options);
  simulation.schedule(1, payment('20.00'));
  const { trace, snapshot } = simulation.runUntil(1, 3);
  assert.deepEqual(trace.map(({ event }) => [event.at, event.payload.type]),
    [[1, 'validate'], [1, 'authorise'], [1, 'record']]);
  assert.deepEqual(trace.map(({ state }) => state.funds), [2000, 2000, 0]);
  assert.deepEqual(snapshot.state.receipts, [{ id: 'P1', amount: 2000 }]);
  assert.deepEqual(snapshot.state.result, { status: 'paid', receiptId: 'P1' });

  simulation.schedule(2, payment('0.01'));
  assert.equal(simulation.runUntil(2, 3).snapshot.state.result.reason, 'insufficient-funds');
  assert.equal(simulation.snapshot().state.funds, 0);
  assert.equal(simulation.snapshot().state.receipts.length, 1);
});

test('invalid, insufficient and injected failures leave later components unscheduled', () => {
  for (const [input, reason, events, stages] of [
    [payment('0'), 'invalid-amount', ['validate'], ['declined', 'skipped', 'skipped']],
    [payment('20.01'), 'insufficient-funds', ['validate', 'authorise'], ['committed', 'declined', 'skipped']],
    [payment('12.00', true), 'authorisation-failed', ['validate', 'authorise'], ['committed', 'declined', 'skipped']],
  ]) {
    const simulation = createSimulation(options);
    simulation.schedule(1, input);
    const { status, trace, snapshot } = simulation.runUntil(1, 3);
    assert.equal(status, 'empty');
    assert.deepEqual(trace.map(({ event }) => event.payload.type), events);
    assert.deepEqual(snapshot.state.result, { status: 'declined', reason });
    assert.equal(snapshot.state.funds, 2000);
    assert.deepEqual(snapshot.state.receipts, []);
    assert.deepEqual(getPaymentPresentation({ trace, snapshot, pending: [] }).stages.map((stage) => stage.status), stages);
  }
});

test('directly scheduling recording without approval fails atomically', () => {
  const simulation = createSimulation(options);
  simulation.schedule(1, { type: 'record' });
  const before = simulation.snapshot();
  assert.throws(() => simulation.step(), /prerequisite/);
  assert.deepEqual(simulation.snapshot(), before);
});

test('playback exposes one shared queue and history across requests and resets to starting funds', () => {
  const simulation = createSimulation(options);
  const playback = createPlaybackController(simulation);
  const presentation = () => getPaymentPresentation(playback.getSnapshot());
  playback.scheduleInput(1, payment('12.00'));
  assert.deepEqual(presentation().stages.map(({ status }) => status), ['queued', 'waiting', 'waiting']);
  playback.step();
  assert.deepEqual(presentation().stages.map(({ status }) => status), ['committed', 'queued', 'waiting']);
  playback.step();
  assert.deepEqual(presentation().stages.map(({ status }) => status), ['committed', 'committed', 'queued']);
  playback.step();
  playback.scheduleInput(2, payment('', true));
  assert.equal(presentation().result, null);
  assert.equal(presentation().entries.length, 0);
  assert.equal(playback.getSnapshot().trace.length, 3);
  const recording = simulation.exportReplay();
  const replay = replaySimulation({ ...options, recording, eventBudget: 3 });
  assert.deepEqual(replay.trace, playback.getSnapshot().trace);
  assert.deepEqual(replay.simulation.getPendingEvents(), playback.getSnapshot().pending);
  playback.step();
  assert.deepEqual(replay.simulation.step(), playback.getSnapshot().trace.at(-1));
  playback.reset();
  const reset = playback.getSnapshot();
  assert.equal(reset.snapshot.state.funds, 2000);
  assert.deepEqual(reset.snapshot.state.receipts, []);
  assert.deepEqual(reset.trace, []);
  assert.deepEqual(reset.pending, []);
  assert.equal(reset.snapshot.virtualTime, 0);
  playback.scheduleInput(1, payment('12.00'));
  for (let index = 0; index < 3; index++) playback.step();
  assert.deepEqual(playback.getSnapshot().trace, replay.trace);
});

test('list scan and index satisfy the same contract for existing and missing receipt IDs', () => {
  const receipts = [{ id: 'P1', amount: 1200 }, { id: 'P2', amount: 450 }];
  for (const strategy of ['scan', 'index']) {
    const findReceipt = createReceiptLookup(receipts, strategy);
    assert.deepEqual(findReceipt('P1'), { id: 'P1', amount: 1200 });
    assert.deepEqual(findReceipt('P2'), { id: 'P2', amount: 450 });
    assert.equal(findReceipt('P9'), null);
  }
});
