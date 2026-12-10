import React, { useState } from 'react';
import ExperimentFrame from '../components/ExperimentFrame.jsx';
import {
  ExecutionHistory, PlaybackControls, SimulationFeedback, SimulationMetrics, VirtualTime,
} from '../components/SimulationPlayback.jsx';
import { bankAccount, BANK_ACCOUNT_SCENARIO } from '../engine/bank-account.mjs';
import { createSimulation } from '../engine/runtime.mjs';
import { useSimulationPlayback } from '../playback/useSimulationPlayback.js';

const number = new Intl.NumberFormat('en-GB');
const deposit = { at: 4, payload: { type: 'deposit', amount: 30 } };
const withdraw = { at: 4, payload: { type: 'withdraw', amount: 70 } };

function describeEvent({ at, payload }) {
  if (payload.type === 'record-outcome') {
    return `Tick ${at} · Record ${payload.accepted ? 'accepted' : 'rejected'} operation`;
  }
  const action = payload.type === 'deposit' ? 'Deposit' : 'Withdraw';
  return `Tick ${at} · ${action} ${number.format(payload.amount)} minor units`;
}

function BankRun({ openingBalance, depositFirst }) {
  const { view, controls } = useSimulationPlayback(() => createSimulation({
    model: bankAccount,
    scenarioId: BANK_ACCOUNT_SCENARIO,
    config: { openingBalance },
    initialEvents: depositFirst ? [deposit, withdraw] : [withdraw, deposit],
  }));
  const { balance, accepted, rejected } = view.snapshot.state;

  return (
    <>
      <section className="panel">
        <h3>Account state</h3>
        <VirtualTime value={view.snapshot.virtualTime} unit="ticks" />
        <SimulationMetrics metrics={[
          { label: 'Balance (minor units)', value: number.format(balance) },
          { label: 'Accepted', value: accepted },
          { label: 'Rejected', value: rejected },
        ]} />
        <PlaybackControls view={view} controls={controls} />
        <SimulationFeedback status={view.status} failure={view.failure} describeEvent={describeEvent} />
      </section>
      <div className="simulation-event-grid">
        <section className="panel">
          <h3>Pending events <span className="note">({view.pending.length})</span></h3>
          {view.pending.length === 0 ? <p>No pending events.</p> :
            <ol className="simulation-events">
              {view.pending.map((event) => <li key={event.sequence}>{describeEvent(event)}</li>)}
            </ol>}
        </section>
        <ExecutionHistory trace={view.trace} renderEvent={describeEvent} />
      </div>
    </>
  );
}

export default function BankAccountPlayground() {
  const [setup, setSetup] = useState({ openingBalance: 50, depositFirst: false, revision: 0 });
  const [balanceInput, setBalanceInput] = useState('50');

  function applySetup(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const openingBalance = Number(balanceInput);
    if (!Number.isSafeInteger(openingBalance) || openingBalance < 0) return;
    setSetup((previous) => ({
      openingBalance,
      depositFirst: data.get('eventOrder') === 'deposit',
      revision: previous.revision + 1,
    }));
  }

  return (
    <ExperimentFrame title="Bank account engine demo"
      description="Compare a deposit and a withdrawal scheduled for the same virtual tick.">
      <div className="simulation-demo">
        <section className="panel">
          <h3>Simulation setup</h3>
          <form className="simulation-controls" onSubmit={applySetup}>
            <label>
              Opening balance (minor units)
              <input type="number" min="0" max={Number.MAX_SAFE_INTEGER} step="1" required
                value={balanceInput} onChange={(event) => setBalanceInput(event.target.value)} />
            </label>
            <label>
              First event at tick 4
              <select name="eventOrder" defaultValue="withdraw">
                <option value="withdraw">Withdrawal first</option>
                <option value="deposit">Deposit first</option>
              </select>
            </label>
            <button type="submit">Apply setup</button>
          </form>
          <p className="note">
            Each step commits one event. Virtual time jumps to the next event's tick.
            Events at the same tick appear in execution order. The accepted and rejected counts
            update when the engine processes each operation's outcome event.
          </p>
        </section>
        <BankRun key={setup.revision} {...setup} />
      </div>
    </ExperimentFrame>
  );
}
