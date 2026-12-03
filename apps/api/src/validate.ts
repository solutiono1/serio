const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Postgres rejects a malformed uuid with a 22P02 error; guard before querying. */
export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}
