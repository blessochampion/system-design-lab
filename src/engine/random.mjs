export const RANDOM_VERSION = 'mulberry32-v1';

export function validateSeed(seed) {
  if (!Number.isInteger(seed) || Object.is(seed, -0) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError('Expected an unsigned 32-bit seed');
  }
}

// A fixed 32-bit algorithm. State is explicit so a transition can stage draws.
export function drawRandom(state) {
  const nextState = (state + 0x6d2b79f5) >>> 0;
  let bits = Math.imul(nextState ^ (nextState >>> 15), nextState | 1);
  bits ^= bits + Math.imul(bits ^ (bits >>> 7), bits | 61);
  const value = ((bits ^ (bits >>> 14)) >>> 0) / 0x100000000;
  return { state: nextState, value };
}
