const number = new Intl.NumberFormat('en-GB');

export function money(amount) {
  const magnitude = BigInt(Math.abs(amount));
  return `${amount < 0 ? '−' : ''}£${number.format(magnitude / 100n)}.${String(magnitude % 100n).padStart(2, '0')}`;
}

export function getAccountDiagram({ snapshot, pending }) {
  const { input, output, balance } = snapshot.state;
  const queued = pending.find(({ payload }) => payload.type === 'transaction');
  return {
    stage: queued ? 'queued' : output ? 'committed' : input ? 'received' : 'idle',
    input: queued?.payload ?? input,
    output: queued ? null : output,
    balance,
    invariantHolds: balance >= 0,
  };
}
