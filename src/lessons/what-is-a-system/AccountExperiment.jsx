import React, { useRef, useState } from 'react';
import ExperimentFrame from '../../components/ExperimentFrame.jsx';
import { ExecutionHistory, PlaybackControls, SimulationFeedback, SimulationMetrics, VirtualTime } from '../../components/SimulationPlayback.jsx';
import { createSimulation } from '../../engine/runtime.mjs';
import { useSimulationPlayback } from '../../playback/useSimulationPlayback.js';
import { ACCOUNT_SCENARIO, lessonAccount, parseAmount } from './account-model.mjs';

const number = new Intl.NumberFormat('en-GB');

function money(amount) {
  const magnitude = BigInt(Math.abs(amount));
  return `${amount < 0 ? '−' : ''}£${number.format(magnitude / 100n)}.${String(magnitude % 100n).padStart(2, '0')}`;
}

function describeInput({ operation, amount }) {
  return `${operation === 'deposit' ? 'Deposit' : 'Withdraw'} ${money(amount)}`;
}

function describeEvent({ at, payload }) {
  const action = payload.type === 'transaction' ? `Receive input · ${describeInput(payload)}` : 'Process transaction';
  return `Tick ${at} · ${action}`;
}

const reasons = {
  applied: 'The account updated the balance.',
  'insufficient-funds': 'The withdrawal would make the balance negative, so the balance was unchanged.',
  'balance-limit': 'The resulting balance exceeds the model’s safe integer range.',
  'invariant-violated': 'The safeguard was off and the transaction left a negative balance.',
};

export default function AccountExperiment() {
  const { view, controls } = useSimulationPlayback(() => createSimulation({
    model: lessonAccount, scenarioId: ACCOUNT_SCENARIO,
  }));
  const [guard, setGuard] = useState(true);
  const [error, setError] = useState('');
  const formRef = useRef(null);
  const { input, output, balance, accepted, rejected } = view.snapshot.state;
  const queuedInput = view.pending.find(({ payload }) => payload.type === 'transaction')?.payload;
  const busy = view.pending.length !== 0;
  const latestInput = queuedInput ?? input;
  const latestOutput = queuedInput ? null : output;
  const phase = queuedInput ? 'Waiting for the input event.' :
    input && !output ? 'Input received. Waiting for the processing event.' :
    output ? 'Processing committed.' : 'Waiting for a transaction.';

  function submit(event) {
    event.preventDefault();
    if (controls.getSnapshot().pending.length !== 0) return;
    const data = new FormData(event.currentTarget);
    try {
      const amount = parseAmount(data.get('amount'));
      controls.scheduleInput(view.snapshot.virtualTime + 1, {
        type: 'transaction', operation: data.get('operation'), amount,
        prediction: data.get('prediction'), enforceNonNegative: guard,
      });
      setError('');
    } catch (failure) {
      setError(failure.message);
    }
  }

  function reset() {
    controls.reset();
    formRef.current.reset();
    setGuard(true);
    setError('');
  }

  return (
    <ExperimentFrame title="Bank account experiment"
      description="Queue one transaction, then use Step or Play to see what happens inside the account.">
      <div className="simulation-demo account-lesson">
        <section className="panel">
          <h3>Send an input</h3>
          <form ref={formRef} onSubmit={submit}>
            <div className="simulation-controls">
              <label>Operation<select name="operation" defaultValue="withdraw">
                <option value="withdraw">Withdrawal</option><option value="deposit">Deposit</option>
              </select></label>
              <label>Amount (£)<input name="amount" inputMode="decimal" defaultValue="12.00" required /></label>
              <label>Prediction<select name="prediction" defaultValue="" required>
                <option value="" disabled>Choose an outcome</option>
                <option value="accepted">Accepted</option><option value="rejected">Rejected</option>
              </select></label>
              <button type="submit" disabled={busy || view.status === 'failed'}>Queue transaction</button>
            </div>
            <label className="account-safeguard">
              <input type="checkbox" checked={guard} disabled={busy}
                onChange={(event) => setGuard(event.target.checked)} /> Prevent withdrawals that make the balance negative
            </label>
            {!guard && <p className="note">Failure experiment enabled. A withdrawal can leave the balance below zero.</p>}
            {error && <p role="alert">{error}</p>}
          </form>
        </section>
        <section className="panel">
          <h3>Follow the transaction</h3>
          <ol className="account-flow">
            <li><strong>Input</strong><div>{latestInput ? describeInput(latestInput) : 'No transaction yet.'}</div></li>
            <li><strong>Processing</strong><div aria-live="polite">{phase}</div></li>
            <li><strong>State</strong><div>Balance <strong>{money(balance)}</strong></div></li>
            <li><strong>Output</strong><div>{latestOutput ? `${latestOutput.outcome === 'accepted' ? 'Accepted' : 'Rejected'}. ${reasons[latestOutput.reason]}` : 'No result yet.'}</div></li>
          </ol>
          {latestOutput && (
            <p key={view.snapshot.step} role="status" className="account-result">
              Balance {money(latestOutput.before)} → {money(balance)}.{' '}
              {input.prediction === latestOutput.outcome ? 'Your prediction matched.' : `You predicted ${input.prediction}. Compare that with the output above.`}
            </p>
          )}
          <VirtualTime value={view.snapshot.virtualTime} unit={view.snapshot.virtualTime === 1 ? 'tick' : 'ticks'} />
          <SimulationMetrics metrics={[{ label: 'Accepted', value: accepted }, { label: 'Rejected', value: rejected }]} />
          <PlaybackControls view={view} controls={{ ...controls, reset }} />
          <SimulationFeedback status={view.status} completionMessage="Queue another transaction or reset."
            failure={view.failure} describeEvent={describeEvent} />
        </section>
        <ExecutionHistory trace={view.trace} renderEvent={(event, { state }) => {
          if (!state.output) return describeEvent(event);
          return `${describeEvent(event)} · ${describeInput(state.input)} · ${state.output.outcome} · ${money(state.output.before)} → ${money(state.balance)}`;
        }} />
      </div>
    </ExperimentFrame>
  );
}
