// Copy the supported data tree at every boundary. Shared references become
// independent values, so model behaviour should depend on data, not identity.
export function copyData(value, ancestors = new Set()) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean' ||
      (typeof value === 'number' && Number.isFinite(value) && !Object.is(value, -0))) {
    return value;
  }
  if (typeof value !== 'object' || ancestors.has(value)) {
    throw new TypeError('Expected an acyclic JSON data tree');
  }

  const array = Array.isArray(value);
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== (array ? Array.prototype : Object.prototype)) {
    throw new TypeError('Expected a plain object or array');
  }

  ancestors.add(value);
  const entries = [];
  for (const key of Reflect.ownKeys(value)) {
    if (array && key === 'length') continue;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (typeof key !== 'string' || !descriptor.enumerable || !('value' in descriptor) ||
        (array && key !== String(entries.length))) {
      throw new TypeError('Expected enumerable data properties and dense arrays');
    }
    entries.push([key, copyData(descriptor.value, ancestors)]);
  }
  if (array && entries.length !== value.length) {
    throw new TypeError('Expected a dense array');
  }
  ancestors.delete(value);
  return array ? entries.map(([, item]) => item) : Object.fromEntries(entries);
}

export function requireTimestamp(at, minimum = 0) {
  if (!Number.isSafeInteger(at) || Object.is(at, -0) || at < minimum) {
    throw new RangeError(`Expected a safe-integer timestamp at or after ${minimum}`);
  }
}
