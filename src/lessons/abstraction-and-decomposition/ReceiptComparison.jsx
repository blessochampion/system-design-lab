import React, { useState } from 'react';
import { money } from '../money.mjs';
import { createReceiptLookup } from './receipt-lookup.mjs';

const receipts = [
  { id: 'P1', amount: 1200 },
  { id: 'P2', amount: 450 },
  { id: 'P3', amount: 250 },
];

export default function ReceiptComparison() {
  const [id, setId] = useState('P2');
  const [implementation, setImplementation] = useState('scan');
  const findReceipt = createReceiptLookup(receipts, implementation);
  const receipt = findReceipt(id);

  return (
    <div className="account-comparison receipt-comparison">
      <h3>Swap the receipt lookup</h3>
      <p>The caller supplies a receipt ID. The lookup returns its receipt or reports that none exists.
        Keep the ID fixed and swap the implementation.</p>
      <div className="simulation-controls">
        <label>Receipt ID<select name="receipt-id" value={id} onChange={(event) => setId(event.target.value)}>
          <option value="P1">P1</option><option value="P2">P2</option><option value="P3">P3</option>
          <option value="P9">P9 (missing)</option>
        </select></label>
        <label>Lookup implementation<select name="lookup" value={implementation}
          onChange={(event) => setImplementation(event.target.value)}>
          <option value="scan">Scan a list</option><option value="index">Look up an index</option>
        </select></label>
      </div>
      <p role="status" className="receipt-result">
        Caller receives <strong>{receipt ? `receipt ${receipt.id} for ${money(receipt.amount)}` : 'no receipt'}</strong>.
      </p>
      <p>{implementation === 'scan' ?
        'The lookup checks list entries in order until it finds the ID or reaches the end.' :
        'The lookup builds a map of IDs to receipts and reads the requested key.'}</p>
      <p>Code that calls the lookup can use the same result either way. Returning list positions or
        exposing the map would give callers a reason to depend on the storage choice.</p>
    </div>
  );
}
