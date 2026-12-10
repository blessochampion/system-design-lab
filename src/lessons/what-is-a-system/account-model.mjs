export const ACCOUNT_SCENARIO = 'lesson-00.01-account-v1';
export const OPENING_BALANCE = 1000;
export const MAX_AMOUNT = 1_000_000;

export function parseAmount(value) {
  const text = value.trim();
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(text)) {
    throw new RangeError('Enter a pound amount with up to two decimal places, such as 12.50.');
  }
  const [pounds, fraction = ''] = text.split('.');
  const amount = Number(pounds) * 100 + Number(fraction.padEnd(2, '0'));
  requireAmount(amount);
  return amount;
}

function requireAmount(amount) {
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > MAX_AMOUNT) {
    throw new RangeError('Enter an amount from £0.01 to £10,000.00.');
  }
}

export const lessonAccount = {
  initialise() {
    return { balance: OPENING_BALANCE, accepted: 0, rejected: 0, input: null, output: null };
  },

  transition(state, event, { virtualTime }) {
    if (event.type === 'transaction') {
      const { operation, amount, enforceNonNegative, prediction } = event;
      requireAmount(amount);
      if (!['deposit', 'withdraw'].includes(operation) || typeof enforceNonNegative !== 'boolean' ||
          !['accepted', 'rejected'].includes(prediction)) {
        throw new TypeError('Invalid transaction input');
      }
      if (state.input && !state.output) throw new Error('A transaction is already processing');
      const input = { operation, amount, enforceNonNegative, prediction };
      return {
        state: { ...state, input, output: null },
        followUps: [{ at: virtualTime, payload: { type: 'apply-transaction' } }],
      };
    }

    if (event.type !== 'apply-transaction' || !state.input || state.output) {
      throw new TypeError('Expected a received transaction to process');
    }
    const { operation, amount, enforceNonNegative } = state.input;
    const before = state.balance;
    const candidate = operation === 'deposit' ? before + amount : before - amount;
    let outcome = 'accepted';
    let reason = 'applied';
    if (!Number.isSafeInteger(candidate)) {
      outcome = 'rejected';
      reason = 'balance-limit';
    } else if (operation === 'withdraw' && enforceNonNegative && candidate < 0) {
      outcome = 'rejected';
      reason = 'insufficient-funds';
    } else if (operation === 'withdraw' && candidate < 0) {
      reason = 'invariant-violated';
    }
    return {
      state: {
        ...state,
        balance: outcome === 'accepted' ? candidate : before,
        [outcome]: state[outcome] + 1,
        output: { outcome, reason, before },
      },
    };
  },
};
