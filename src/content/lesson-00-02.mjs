export const abstractionAndDecomposition = {
  status: 'ready',
  objectives: [
    'Describe what an interface promises and which implementation decisions it can hide.',
    'Divide a system by responsibility and explain what belongs inside each module.',
    'Use cohesion and coupling to evaluate a decomposition.',
    'Distinguish a module boundary from a deployment boundary.',
    'Check whether two implementations offer the same behaviour to their callers.',
  ],
  sources: [
    {
      title: 'David L. Parnas · On the Criteria To Be Used in Decomposing Systems into Modules (1972)',
      url: 'https://www.cs.lafayette.edu/~gexia/cs301/resources/parnas.html',
    },
    {
      title: 'University of Washington CSE 403 · Design, cohesion and coupling',
      url: 'https://courses.cs.washington.edu/courses/cse403/04sp/lectures/cse403-07-design-4up.pdf',
    },
    { title: 'Martin Fowler · Monolith First', url: 'https://martinfowler.com/bliki/MonolithFirst.html' },
  ],
};

export const decompositionQuestions = [
  {
    prompt: 'What belongs in the external receipt lookup contract?',
    options: [
      { label: 'The position of each receipt in a list', feedback: 'A position exposes how this version stores receipts. An indexed implementation may have no useful position.' },
      { label: 'A receipt ID in, its receipt or no match out', correct: true, feedback: 'This gives the caller enough information to use either implementation, including the case where the ID is missing.' },
    ],
  },
  {
    prompt: 'What should the simplified payment system do after validation rejects an amount?',
    options: [
      { label: 'Return a decline without running authorisation or recording', correct: true, feedback: 'Authorisation expects a validated amount. Recording also requires approval, so neither component has what it needs.' },
      { label: 'Run all components and ignore later results', feedback: 'Running a component without its prerequisite risks side effects such as recording a payment that was never approved.' },
    ],
  },
  {
    prompt: 'Which choice reduces coupling to the receipt storage format?',
    options: [
      { label: 'Let the caller inspect the recorder’s internal map', feedback: 'The caller would need to know about the map and could break when the representation changes.' },
      { label: 'Ask the recorder for a receipt through its lookup operation', correct: true, feedback: 'The storage decision stays inside the recorder. Callers still depend on the lookup’s promised behaviour.' },
    ],
  },
  {
    prompt: 'Can three payment modules run inside one application deployment?',
    options: [
      { label: 'Yes, if they keep their responsibilities and interfaces clear', correct: true, feedback: 'A modular monolith has in-process module boundaries and deploys as a unit. Deployment can change independently of how responsibilities are divided.' },
      { label: 'No, each module needs its own network endpoint', feedback: 'A boundary between modules can be an ordinary function call. A network endpoint adds a deployment boundary and new failure modes.' },
    ],
  },
  {
    prompt: 'Which responsibility is most cohesive for the validation module?',
    options: [
      { label: 'Parse and check supplied payment amounts', correct: true, feedback: 'Both operations support the same job: producing a valid amount for authorisation.' },
      { label: 'Check amounts, issue receipts, and send reminder emails', feedback: 'Those jobs have different reasons to change. Putting them together makes small changes harder to isolate.' },
    ],
  },
];
