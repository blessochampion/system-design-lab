export const components = [
  { type: 'validate', title: 'Validation', responsibility: 'Check the amount and convert it to pence.' },
  { type: 'authorise', title: 'Authorisation', responsibility: 'Decide whether the payment can proceed.' },
  { type: 'record', title: 'Recording', responsibility: 'Debit funds and create a receipt together.' },
];

export function getPaymentPresentation({ pending, trace, snapshot }) {
  const next = pending[0]?.payload;
  const freshRequest = next?.type === 'validate';
  const first = trace.findLastIndex(({ event }) => event.payload.type === 'validate');
  const entries = freshRequest || first === -1 ? [] : trace.slice(first);
  const { phase, request, result } = snapshot.state;
  return {
    entries,
    request: freshRequest ? next : request,
    result: freshRequest ? null : result,
    stages: components.map((component) => {
      const entry = entries.find(({ event }) => event.payload.type === component.type);
      const status = entry ? entry.state.result?.status === 'declined' ? 'declined' : 'committed' :
        next?.type === component.type ? 'queued' :
        !freshRequest && phase === 'finished' ? 'skipped' : 'waiting';
      return { ...component, status };
    }),
  };
}
