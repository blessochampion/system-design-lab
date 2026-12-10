export const PAYMENT_SCENARIO = 'lesson-00.02-payment-v1';
export const MAX_FUNDS = 1_000_000;

export function parsePounds(text) {
  if (typeof text !== 'string' || !/^\d{1,5}(\.\d{1,2})?$/.test(text.trim())) return null;
  const [pounds, fraction = ''] = text.trim().split('.');
  const pence = Number(pounds) * 100 + Number(fraction.padEnd(2, '0'));
  return pence <= MAX_FUNDS ? pence : null;
}

function validate(amountText) {
  const amount = parsePounds(amountText);
  return amount > 0 ? amount : null;
}

function authorise(amount, available, injectFailure) {
  if (amount > available) return 'insufficient-funds';
  return injectFailure ? 'authorisation-failed' : null;
}

function record(state) {
  const receipt = { id: `P${state.receipts.length + 1}`, amount: state.amount };
  return {
    ...state,
    funds: state.funds - state.amount,
    receipts: [...state.receipts, receipt],
    phase: 'finished',
    result: { status: 'paid', receiptId: receipt.id },
  };
}

function decline(state, reason) {
  return { state: { ...state, phase: 'finished', result: { status: 'declined', reason } } };
}

function proceed(state, phase, type, at) {
  return {
    state: { ...state, phase },
    followUps: [{ at, payload: { type } }],
  };
}

export const paymentSystem = {
  initialise({ funds }) {
    if (!Number.isSafeInteger(funds) || funds < 0 || funds > MAX_FUNDS) {
      throw new RangeError('Starting funds must be between £0.00 and £10,000.00.');
    }
    return { funds, receipts: [], phase: 'idle', request: null, amount: null, result: null };
  },

  transition(state, event, { virtualTime }) {
    if (event.type === 'validate' && (state.phase === 'idle' || state.phase === 'finished')) {
      const request = { amountText: event.amountText, injectFailure: event.injectFailure };
      const amount = validate(request.amountText);
      const next = { ...state, request, amount, result: null };
      return amount === null ? decline(next, 'invalid-amount') :
        proceed(next, 'validated', 'authorise', virtualTime);
    }
    if (event.type === 'authorise' && state.phase === 'validated') {
      const reason = authorise(state.amount, state.funds, state.request.injectFailure);
      return reason ? decline(state, reason) : proceed(state, 'authorised', 'record', virtualTime);
    }
    if (event.type === 'record' && state.phase === 'authorised') {
      return { state: record(state) };
    }
    throw new Error('A payment component ran without its prerequisite');
  },
};
