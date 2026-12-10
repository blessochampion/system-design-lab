export const whatIsASystem = {
  status: 'ready',
  objectives: [
    'Identify a system’s purpose, interacting components, boundary and environment.',
    'Trace an input through processing to an output and describe any change in state.',
    'Explain why a stateful system can respond differently to the same input.',
    'Test a rule that should always hold and explain what happens when it is removed.',
  ],
  sources: [
    { title: 'SEBoK · System glossary', url: 'https://sebokwiki.org/wiki/System_(glossary)' },
    { title: 'SEBoK · Systems Thinking Concepts', url: 'https://sebokwiki.org/wiki/Systems_Thinking_Concepts' },
    { title: 'IBM Streams · Glossary (stateful and stateless)', url: 'https://www.ibm.com/docs/en/streams/5.5.0?topic=glossary' },
  ],
};

export const systemQuestions = [
  {
    prompt: 'In our experiment, which item crosses the boundary into the account?',
    options: [
      { label: 'The withdrawal request', correct: true, feedback: 'The customer sends the request from outside the account. The account returns a decision across the same boundary.' },
      { label: 'The account’s stored balance', feedback: 'The balance stays inside the modeled account. A displayed balance is a value read from that state.' },
    ],
  },
  {
    prompt: 'Why can two identical £6 withdrawals produce different results?',
    options: [
      { label: 'The requested amount changes during processing', feedback: 'Both requests still ask for £6. Look at what the account remembers between them.' },
      { label: 'The first withdrawal can change the balance', correct: true, feedback: 'From £10, the first £6 withdrawal leaves £4. The next request sees £4 and is rejected with the rule enabled.' },
    ],
  },
  {
    prompt: 'Which operation can work without remembering earlier requests?',
    options: [
      { label: 'Deciding whether the account can pay £6', feedback: 'The decision depends on the current balance, which earlier transactions may have changed.' },
      { label: 'Converting the supplied £6.00 to 600 pence', correct: true, feedback: 'The conversion can use the current input alone. It does not need the balance or any previous request.' },
    ],
  },
  {
    prompt: 'With the safeguard disabled, what does an accepted £12 withdrawal from £10 demonstrate?',
    options: [
      { label: 'The model allowed the balance invariant to be broken', correct: true, feedback: 'The ending balance is −£2. A committed transaction can still violate a rule the model was meant to enforce.' },
      { label: 'The account has a supported overdraft', feedback: 'An overdraft would need its own policy. Here, the negative balance results from deliberately removing the safeguard.' },
    ],
  },
];
