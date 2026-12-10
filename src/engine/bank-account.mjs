export const BANK_ACCOUNT_SCENARIO = 'bank-account-v1';

function requireAmount(amount, minimum) {
  if (!Number.isSafeInteger(amount) || amount < minimum || Object.is(amount, -0)) {
    throw new RangeError(`Expected integer minor units of at least ${minimum}`);
  }
}

export const bankAccount = {
  initialise({ openingBalance }) {
    requireAmount(openingBalance, 0);
    return { balance: openingBalance, accepted: 0, rejected: 0 };
  },

  transition(state, event, { virtualTime }) {
    if (event.type === 'record-outcome') {
      const counter = event.accepted ? 'accepted' : 'rejected';
      return { state: { ...state, [counter]: state[counter] + 1 } };
    }
    if (event.type !== 'deposit' && event.type !== 'withdraw') {
      throw new TypeError(`Unknown account event: ${event.type}`);
    }
    requireAmount(event.amount, 1);
    const accepted = event.type === 'deposit' || event.amount <= state.balance;
    let balance = state.balance;
    if (accepted) {
      balance += event.type === 'deposit' ? event.amount : -event.amount;
      requireAmount(balance, 0);
    }
    return {
      state: { ...state, balance },
      followUps: [{ at: virtualTime, payload: { type: 'record-outcome', accepted } }],
    };
  },
};
