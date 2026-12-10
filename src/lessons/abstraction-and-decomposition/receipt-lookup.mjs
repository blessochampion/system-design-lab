/** Both implementations accept a receipt ID and return its receipt or null.
 * The supplied records have unique IDs and stay fixed for this experiment. */
export function createReceiptLookup(receipts, implementation) {
  if (implementation === 'scan') {
    return (id) => receipts.find((receipt) => receipt.id === id) ?? null;
  }
  if (implementation === 'index') {
    const byId = new Map(receipts.map((receipt) => [receipt.id, receipt]));
    return (id) => byId.get(id) ?? null;
  }
  throw new TypeError('Unknown receipt lookup implementation');
}
