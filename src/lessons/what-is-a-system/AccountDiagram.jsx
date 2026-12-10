import React from 'react';
import { getAccountDiagram, money } from './account-presentation.mjs';

export function describeInput({ operation, amount }) {
  return `${operation === 'deposit' ? 'Deposit' : 'Withdraw'} ${money(amount)}`;
}

const reasons = {
  applied: 'The account updated the balance.',
  'insufficient-funds': 'The withdrawal would make the balance negative, so the balance was unchanged.',
  'balance-limit': 'The resulting balance exceeds the model’s safe integer range.',
  'invariant-violated': 'The safeguard was off and the transaction left a negative balance.',
};

const stageLabels = {
  idle: 'Waiting for a transaction.',
  queued: 'Request queued outside the account.',
  received: 'Input received. Waiting for the processing event.',
  committed: 'Transaction committed. Output available.',
};

export default function AccountDiagram({ view }) {
  const { stage, input, output, balance, invariantHolds } = getAccountDiagram(view);
  return (
    <figure className="account-diagram" data-stage={stage}>
      <figcaption role="status">{stageLabels[stage]}</figcaption>
      <div className="account-flow">
        <div className="account-node account-input" aria-current={stage === 'queued' ? 'step' : undefined}>
          <strong>External input</strong>
          <div>{input ? describeInput(input) : 'No transaction yet.'}</div>
        </div>
        <span className="account-arrow" aria-hidden="true" />
        <div className="account-boundary" role="group" aria-label="Account system boundary">
          <strong className="account-boundary-label">Account system boundary</strong>
          <div className="account-internal">
            <div className="account-node account-processing" aria-current={stage === 'received' ? 'step' : undefined}>
              <strong>Processing</strong>
              <div>{stage === 'received' ? 'Request received' : stage === 'committed' ? 'Rules applied' : 'Waiting for input'}</div>
            </div>
            <span className="account-internal-arrow" aria-hidden="true">→</span>
            <div className="account-node account-state">
              <strong>Internal state</strong>
              <div>Balance <strong>{money(balance)}</strong></div>
            </div>
          </div>
        </div>
        <span className="account-arrow" aria-hidden="true" />
        <div className="account-node account-output" aria-current={stage === 'committed' ? 'step' : undefined}>
          <strong>External output</strong>
          <div>{output ? `${output.outcome === 'accepted' ? 'Accepted' : 'Rejected'}. ${reasons[output.reason]}` : 'No result yet.'}</div>
        </div>
      </div>
      <p className="account-invariant" data-holds={invariantHolds} aria-live="polite">
        <strong>Non-negative balance invariant {invariantHolds ? 'holds' : 'violated'}.</strong>{' '}
        {invariantHolds ? 'The committed balance is at least zero.' :
          'The committed balance is below zero. Re-enabling the safeguard only affects future withdrawals. Deposit enough to reach zero, or reset.'}
      </p>
    </figure>
  );
}
