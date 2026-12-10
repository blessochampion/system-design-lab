export { money } from '../money.mjs';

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
