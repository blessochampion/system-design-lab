import React, { useRef, useState } from 'react';
import ExperimentFrame from '../../components/ExperimentFrame.jsx';
import { ExecutionHistory, PlaybackControls, SimulationFeedback, SimulationMetrics, VirtualTime } from '../../components/SimulationPlayback.jsx';
import { createSimulation } from '../../engine/runtime.mjs';
import { useSimulationPlayback } from '../../playback/useSimulationPlayback.js';
import { money } from '../money.mjs';
import { PAYMENT_SCENARIO, parsePounds, paymentSystem } from './payment-model.mjs';
import { components, getPaymentPresentation } from './payment-presentation.mjs';

const declineReasons = {
  'invalid-amount': 'Enter an amount from £0.01 to £10,000.00 with up to two decimal places.',
  'insufficient-funds': 'Insufficient funds.',
  'authorisation-failed': 'Injected authorisation failure.',
};
const descriptions = {
  waiting: 'Waiting',
  queued: 'Queued next',
  committed: 'Committed',
  declined: 'Declined here',
  skipped: 'Did not run',
};
const perspectives = [
  ['black-box', 'Black-box view'],
  ['components', 'Component view'],
  ['detail', 'Detailed implementation view'],
];

function describeResult(result) {
  if (!result) return 'No result yet.';
  return result.status === 'paid' ? `Paid. Receipt ${result.receiptId}.` : `Declined. ${declineReasons[result.reason]}`;
}

function describeEvent(event) {
  return `Tick ${event.at} · ${components.find(({ type }) => type === event.payload.type)?.title ?? event.payload.type}`;
}

function describeImplementation({ event, state }) {
  if (event.payload.type === 'validate') {
    return `validate(${JSON.stringify(state.request.amountText)}) → ${state.amount === null ? 'invalid amount' : `${state.amount} pence`}`;
  }
  if (event.payload.type === 'authorise') {
    return `authorise(${state.amount} pence, ${state.funds} pence available, injected failure ${state.request.injectFailure ? 'on' : 'off'}) → ${state.result ? declineReasons[state.result.reason] : 'approved'}`;
  }
  return `record(${state.amount} pence) → ${state.result.receiptId}, balance ${state.funds + state.amount} → ${state.funds} pence`;
}

function PaymentDiagram({ perspective, presentation }) {
  const { entries, request, result, stages } = presentation;
  return (
    <figure className="payment-diagram" aria-label={perspectives.find(([id]) => id === perspective)[1]}>
      <div className="payment-flow">
        <div className="payment-node"><strong>External input</strong>
          <div>{request ? `Pay ${request.amountText ? JSON.stringify(request.amountText) : '(empty amount)'}` : 'No payment submitted.'}</div>
        </div>
        <span className="payment-arrow" aria-hidden="true" />
        <div className="payment-boundary" role="group" aria-label="Payment system boundary">
          <strong>Payment system boundary</strong>
          {perspective === 'black-box' ? <p>Accept a payment request and return a decision.</p> :
            <ol className="payment-components">
              {stages.map(({ type, title, responsibility, status }) =>
                <li key={type} className="payment-node" data-status={status} aria-current={status === 'queued' ? 'step' : undefined}>
                  <strong>{title}</strong><p>{responsibility}</p><small>{descriptions[status]}</small>
                </li>)}
            </ol>}
        </div>
        <span className="payment-arrow" aria-hidden="true" />
        <div className="payment-node"><strong>External output</strong><div>{describeResult(result)}</div></div>
      </div>
      {perspective === 'detail' && <div className="payment-detail">
        <h4>Committed calls for this request</h4>
        {entries.length === 0 ? <p>No component has committed yet.</p> :
          <ol>{entries.map((entry) => <li key={entry.step}><code>{describeImplementation(entry)}</code></li>)}</ol>}
      </div>}
    </figure>
  );
}

function PaymentRun({ funds }) {
  const { view, controls } = useSimulationPlayback(() => createSimulation({
    model: paymentSystem, scenarioId: PAYMENT_SCENARIO, config: { funds },
  }));
  const [perspective, setPerspective] = useState('black-box');
  const paymentForm = useRef(null);
  const presentation = getPaymentPresentation(view);
  const { funds: available, receipts } = view.snapshot.state;
  const busy = view.pending.length > 0;

  function submit(event) {
    event.preventDefault();
    const current = controls.getSnapshot();
    if (current.pending.length > 0) return;
    const input = new FormData(event.currentTarget);
    controls.scheduleInput(current.snapshot.virtualTime + 1, {
      type: 'validate', amountText: input.get('amount'), injectFailure: input.has('inject-failure'),
    });
  }

  function reset() {
    controls.reset();
    paymentForm.current.reset();
  }

  const history = perspective === 'black-box' ?
    view.trace.filter(({ state }) => state.result) : view.trace;
  const last = presentation.entries.at(-1);
  const status = presentation.result ? describeResult(presentation.result) :
    busy ? perspective === 'black-box' || !last ? 'Payment request queued or in progress.' :
      `${components.find(({ type }) => type === last.event.payload.type).title} committed. ${components.find(({ type }) => type === view.pending[0].payload.type).title} queued next.` :
      'Ready for a payment request.';

  return (
    <>
      <section className="panel">
        <h3>Submit a payment</h3>
        <form ref={paymentForm} onSubmit={submit}>
          <div className="simulation-controls">
            <label>Payment amount (£)<input name="amount" inputMode="decimal" maxLength="32" defaultValue="12.00" /></label>
            <button type="submit" disabled={busy || view.status === 'failed'}>Queue payment</button>
          </div>
          <label className="account-safeguard"><input type="checkbox" name="inject-failure" disabled={busy} /> Inject authorisation failure</label>
          <p className="note">Try £12.00, £0.00, or an amount above the available funds. Keep enough funds available when testing the injected failure.</p>
        </form>
      </section>
      <section className="panel payment-run">
        <h3>Follow the payment</h3>
        <fieldset className="payment-perspectives">
          <legend>System perspective</legend>
          {perspectives.map(([id, label]) => <label key={id}>
            <input type="radio" name="perspective" checked={perspective === id}
              onChange={() => setPerspective(id)} /> {label}
          </label>)}
        </fieldset>
        <PaymentDiagram perspective={perspective} presentation={presentation} />
        <p role="status" className="payment-status">{status}</p>
        <SimulationMetrics metrics={[
          { label: 'Available funds', value: money(available) },
          { label: 'Recorded payments', value: receipts.length },
        ]} />
        <VirtualTime value={view.snapshot.virtualTime} unit={view.snapshot.virtualTime === 1 ? 'tick' : 'ticks'} />
        <PlaybackControls view={view} controls={{ ...controls, reset }} />
        <SimulationFeedback status={view.status} completionMessage="Queue another payment or reset."
          failure={view.failure} describeEvent={describeEvent} />
      </section>
      <ExecutionHistory trace={history} title={perspective === 'black-box' ? 'Payment outcomes' : 'Execution history'}
        renderEvent={(event, entry) => perspective === 'black-box' ?
          `Tick ${event.at} · ${describeResult(entry.state.result)}` :
          `${describeEvent(event)} · ${entry.state.result ? describeResult(entry.state.result) : 'Committed.'}`} />
    </>
  );
}

export default function PaymentExperiment() {
  const [setup, setSetup] = useState({ funds: 2000, revision: 0 });
  const [setupError, setSetupError] = useState('');

  function applyFunds(event) {
    event.preventDefault();
    const funds = parsePounds(new FormData(event.currentTarget).get('funds'));
    if (funds === null) {
      setSetupError('Enter starting funds from £0.00 to £10,000.00, with up to two decimal places.');
      return;
    }
    setSetupError('');
    setSetup((previous) => ({ funds, revision: previous.revision + 1 }));
  }

  return (
    <ExperimentFrame title="Payment processing experiment"
      description="Queue a payment, then step through the run or let it play. Change perspective at any point.">
      <div className="simulation-demo payment-demo">
        <section className="panel">
          <h3>Set starting funds</h3>
          <form className="simulation-controls" onSubmit={applyFunds}>
            <label>Starting funds (£)<input name="funds" defaultValue="20.00" inputMode="decimal" maxLength="32" required /></label>
            <button type="submit">Apply funds and reset</button>
          </form>
          <p className="note">This run started with {money(setup.funds)}.</p>
          {setupError && <p role="alert">{setupError}</p>}
        </section>
        <PaymentRun key={setup.revision} funds={setup.funds} />
      </div>
    </ExperimentFrame>
  );
}
