const number = new Intl.NumberFormat('en-GB');

export function money(amount) {
  const magnitude = BigInt(Math.abs(amount));
  return `${amount < 0 ? '−' : ''}£${number.format(magnitude / 100n)}.${String(magnitude % 100n).padStart(2, '0')}`;
}
