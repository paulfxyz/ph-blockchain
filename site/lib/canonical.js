// Canonical JSON (RFC 8785 JCS subset): sorted keys, no whitespace, UTF-8.
// Enough for our records (strings, integers, booleans, arrays, objects; no floats in signed data).
export function canonical(value) {
  if (value === null || typeof value === 'boolean') return JSON.stringify(value);
  if (typeof value === 'number') {
    if (!Number.isInteger(value)) throw new Error('floats are forbidden in ledger records; use integers (e.g. basis points)');
    return String(value);
  }
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (typeof value === 'object') {
    return '{' + Object.keys(value).sort().filter(k => value[k] !== undefined)
      .map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  }
  throw new Error('unsupported type ' + typeof value);
}
