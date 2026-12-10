import React from 'react';
import { KnowledgeCheck, LessonContent, LessonSection } from '../../components/LessonContent.jsx';
import { decompositionQuestions } from '../../content/lesson-00-02.mjs';
import PaymentExperiment from './PaymentExperiment.jsx';
import ReceiptComparison from './ReceiptComparison.jsx';

export default function AbstractionAndDecomposition({ lesson }) {
  return (
    <LessonContent lesson={lesson}>
      <LessonSection title="Understand">
        <h3>Start with what the caller needs</h3>
        <p>At a checkout, you supply an amount and expect a result. If the payment succeeds, you
          can use its receipt ID. You can do that without knowing how the receipt was stored.
          That useful view of the payment system is an <strong>abstraction</strong>.</p>
        <p>The <strong>interface</strong> describes how you ask for work and what you may rely on,
          including failures. The implementation decides how the work happens. For example, a lookup
          can promise to return the receipt for an ID or report that there is no match. Adding a new
          storage format should leave callers alone when that promise still holds.</p>
        <h3>Separate responsibilities</h3>
        <p><strong>Decomposition</strong> divides a system into parts with distinct jobs. Here,
          validation owns the rules for acceptable amounts. Authorisation owns the approval decision.
          Recording owns the balance update and receipt. Each component relies on a specific result
          from the previous one.</p>
        <p><strong>Information hiding</strong> keeps design choices that may change behind an
          interface. <strong>Encapsulation</strong> puts the data and the operations that manage it
          together, so other parts use those operations instead of reaching into the data. A recorder
          can hide whether its receipts live in a list or an index and still offer the same lookup.</p>
      </LessonSection>
      <LessonSection title="Predict">
        <ol>
          <li>Start with £20.00. If you submit £12.00, which component first changes the balance?
            What will the balance be after recording?</li>
          <li>Try £0.00 and then try an amount above the available funds. Which component rejects
            each request? Which later components should never run?</li>
          <li>With enough funds left, inject an authorisation failure. Predict whether the payment
            will appear in the receipt count.</li>
        </ol>
      </LessonSection>
      <PaymentExperiment />
      <LessonSection title="Explain">
        <h3>Three views of the same run</h3>
        <p>The black-box view shows the request and its outward result. The component view reveals
          which responsibilities executed. The implementation view shows the actual values passed
          through each committed step. Switch while a step is queued. The balance, pending work,
          and execution history all belong to one run.</p>
        <p>With £20.00 available, a £12.00 payment leaves £8.00. Validation and authorisation
          leave the balance alone. Recording commits the debit and the receipt together.
          An invalid amount stops at validation. Insufficient funds and an injected approval
          failure stop at authorisation. Neither path records a payment.</p>
        <h3>Assess the boundaries</h3>
        <p>A module has good <strong>cohesion</strong> when its responsibilities belong together.
          Parsing text and enforcing an amount range both support validation. <strong>Coupling</strong>
          describes what one module needs to know about another. Authorisation needs an amount in
          pence and available funds. It can work without knowing how the user typed the amount.
          Good boundaries often follow decisions likely to change, even when those decisions are
          used in several parts of a workflow.</p>
        <ReceiptComparison />
        <h3>Modules can share one deployment</h3>
        <p>A <strong>modular monolith</strong> runs and deploys as one application while keeping
          explicit module boundaries. In this model, validation, authorisation and recording can
          interact in one process. Microservices introduce independently deployable services and
          network calls. That can help when deployment or scaling needs differ. It also adds
          operational work, including timeouts and handling partial failure. Decide where responsibilities
          belong before deciding where they run.</p>
        <h3>Model limitations</h3>
        <p>The experiment has one currency, integer pence, one request in flight and an in-memory
          receipt list. The authorisation step checks a local balance, with an optional simulated
          failure after the funds check. It does not contact a payment provider or place a hold.
          Real processing must account for concurrent payments, durable storage, retries and duplicate
          requests. The lookup comparison uses a separate fixed set of sample receipts.</p>
      </LessonSection>
      <KnowledgeCheck questions={decompositionQuestions} />
      <LessonSection title="Apply">
        <h3>Decompose a ticket reservation system</h3>
        <p>Design a reservation for one seat at an event. Sketch a contract for checking the request,
          holding the seat and issuing a reservation. For each part, name one decision the caller
          should not need to know. Trace what happens when the seat is already held, and decide which
          parts can share a deployment.</p>
        <details>
          <summary>Compare with one possible design</summary>
          <p>Request validation checks that a seat identifier is present. The seat module owns the
            hold policy and returns either a hold ID or an unavailable result. Issuing a reservation
            requires a hold ID, so it never runs for an unavailable seat. The hold module can change
            how it stores or expires holds without changing how the issuer uses a valid hold ID.</p>
        </details>
        <h3>Summary</h3>
        <p>Use abstraction to choose what a caller sees and decomposition to decide which part
          owns each job. A strong interface preserves the behaviour a caller needs and hides
          implementation choices. Keep the module design and the deployment decision separate.</p>
      </LessonSection>
    </LessonContent>
  );
}
