import React from 'react';
import { createSimulation } from '../../engine/runtime.mjs';
import { useSimulationPlayback } from '../../playback/useSimulationPlayback.js';
import { ACCOUNT_SCENARIO, lessonAccount, parseAmount } from './account-model.mjs';
import { money } from './account-presentation.mjs';

const pounds = '6.00';
const amount = parseAmount(pounds);

export default function RepeatedInputComparison() {
  const { view, controls } = useSimulationPlayback(() => createSimulation({
    model: lessonAccount, scenarioId: ACCOUNT_SCENARIO,
  }));
  const processed = view.trace.filter(({ event }) => event.payload.type === 'apply-transaction');

  function repeatInput() {
    controls.scheduleInput(view.snapshot.virtualTime + 1, {
      type: 'transaction', operation: 'withdraw', amount, prediction: 'accepted', enforceNonNegative: true,
    });
    controls.step();
    controls.step();
  }

  return (
    <div className="account-comparison">
      <h3>Try the same input twice</h3>
      <p>Send £6.00 to both components twice. The stateless converter reads the supplied amount.
        The stateful account tries to withdraw it from a starting balance of £10.00.</p>
      <div className="simulation-controls">
        <button type="button" onClick={repeatInput} disabled={processed.length >= 2}>Send £6.00 to both</button>
        <button type="button" onClick={controls.reset}>Reset comparison</button>
      </div>
      <ol aria-label="Comparison results" aria-live="polite">
        {processed.map(({ step, state }) => (
          <li key={step}>
            Converter: <strong>{parseAmount(pounds)} pence</strong>.{' '}
            Account: <strong>{state.output.outcome}</strong>, balance {money(state.output.before)} → {money(state.balance)}.
          </li>
        ))}
      </ol>
    </div>
  );
}
