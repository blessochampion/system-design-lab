import React from 'react';
import { KnowledgeCheck, LessonContent, LessonSection } from '../../components/LessonContent.jsx';
import { systemQuestions } from '../../content/lesson-00-01.mjs';
import AccountExperiment from './AccountExperiment.jsx';
import RepeatedInputComparison from './RepeatedInputComparison.jsx';

export default function WhatIsASystem({ lesson }) {
  return (
    <LessonContent lesson={lesson}>
      <LessonSection title="Understand">
        <h3>Parts working together</h3>
        <p>A bike can take you somewhere because the pedals, chain and wheel are connected. Turning
          the pedals pulls the chain, which turns the wheel. To understand what the bike does, you need
          to know how the parts affect one another. An engineered system organises those interactions
          around a purpose.</p>
        <p>Our account has a smaller purpose. It keeps track of a balance and decides whether to
          accept a deposit or withdrawal. A request brings in an <strong>input</strong>. The transaction
          rules <strong>process</strong> it using the stored balance. The <strong>output</strong> is a
          decision the customer can see.</p>
        <h3>What the account remembers</h3>
        <p>The balance is <strong>state</strong>. It carries the effect of earlier transactions forward.
          A successful £3 deposit takes a £10 balance to £13. This change is a <strong>state transition</strong>.
          A rejection leaves the balance unchanged, although the experiment still records the decision.</p>
        <h3>Draw a boundary</h3>
        <p>For this experiment, the transaction rules and stored balance are inside the account.
          The customer is outside. Requests and decisions cross that boundary. A real account might
          interact with a payment network or a fraud service in its environment. An engineer studying
          whether a transfer arrives on time would draw a wider boundary than we do here.</p>
      </LessonSection>
      <LessonSection title="Predict">
        <p>You start with <strong>£10.00</strong>. If you ask to withdraw <strong>£12.00</strong>, will
          the account accept the request? What balance do you expect to see? Choose your prediction
          in the experiment before you queue the transaction.</p>
      </LessonSection>
      <AccountExperiment />
      <LessonSection title="Explain">
        <h3>Change one rule and compare</h3>
        <ol>
          <li>With the safeguard enabled, withdraw £12 from £10. Step once to receive the input,
            then step again to see the decision and balance.</li>
          <li>Deposit £5 and try withdrawing £12 again. Explain what changed between the two requests.</li>
          <li>Reset to £10. Turn off the safeguard and repeat the £12 withdrawal. Compare the output
            and balance with your first run. Reset to restore the rule.</li>
        </ol>
        <p>An <strong>invariant</strong> is a condition that should hold in every valid state.
          Here the balance should stay at or above zero. Disabling the guard lets a withdrawal commit
          and break that condition. Re-enabling the guard affects future withdrawals. Reset to restore
          the initial balance. A successful commit only tells you the transition ran under its
          current rules.</p>
        <h3>Stateful and stateless behaviour</h3>
        <p>The account is <strong>stateful</strong>. Its answer depends on the balance carried over
          from earlier requests. A pounds-to-pence converter can work <strong>statelessly</strong>.
          It can convert £12.00 to 1,200 pence using just that input. An engineer can give different
          components different responsibilities. For example, a request handler can keep no local
          session history while a separate store holds the account’s durable state.</p>
        <RepeatedInputComparison />
        <h3>Model assumptions</h3>
        <p>This is a single in-memory account with one request processed at a time. The standard
          rules prohibit overdrafts. A negative balance in the failure experiment represents a broken
          rule. It has no overdraft limit, fees, or repayment terms. The balance is stored in whole
          pence. A production banking ledger would also need durable records, auditability,
          reconciliation, security and rules for concurrent requests.</p>
      </LessonSection>
      <KnowledgeCheck questions={systemQuestions} />
      <LessonSection title="Apply">
        <h3>Model a library book loan</h3>
        <p>Take a library with one copy of a book. Sketch the boundary around its lending service.
          List two interacting parts, the inputs and outputs for a borrow request, and the state you
          need to remember. Trace what happens when two readers request the book before it is
          returned. Write one invariant that should still hold.</p>
        <details>
          <summary>Compare with one possible model</summary>
          <p>A catalogue identifies the copy and a loan register remembers who has borrowed it.
            The first valid request creates a loan and receives confirmation. The second receives an
            unavailable response. Readers and their requests come from outside the service. An
            invariant is that the same copy has at most one active loan.</p>
        </details>
        <h3>Summary</h3>
        <p>Describe a system by naming its purpose, interacting parts and boundary. Follow an input
          through the rules to its output. If later responses depend on what happened earlier, name
          the state being carried forward and the rules its transitions must preserve.</p>
      </LessonSection>
    </LessonContent>
  );
}
