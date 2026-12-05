/** Database data as readable JSON: dates are written as ISO strings. */
export function toExportJson(
  collections: Record<string, { id: string; data: Record<string, unknown> }[]>,
  exportedAt: Date,
): string {
  const content = Object.fromEntries(
    Object.entries(collections).map(([name, docs]) => [
      name,
      docs.map(({ id, data }) => ({ id, ...(plain(data) as object) })),
    ]),
  );
  return JSON.stringify(
    { version: 1, exportedAt: exportedAt.toISOString(), ...content },
    null,
    2,
  );
}

function plain(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === 'object') {
    // Firestore Timestamp
    if ('toDate' in value && typeof value.toDate === 'function') {
      return (value.toDate() as Date).toISOString();
    }
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plain(v)]));
  }
  return value;
}
