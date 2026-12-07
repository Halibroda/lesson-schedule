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

export const BACKUP_COLLECTIONS = ['students', 'series', 'lessons', 'payments'] as const;
export type BackupCollection = (typeof BACKUP_COLLECTIONS)[number];

/** Fields that were Timestamps and are written as ISO strings in the file. */
export const TIMESTAMP_FIELDS: Record<BackupCollection, string[]> = {
  students: ['createdAt'],
  series: [],
  lessons: ['startAt'],
  payments: ['createdAt'],
};

export interface BackupContent {
  exportedAt: string;
  collections: Record<BackupCollection, { id: string; data: Record<string, unknown> }[]>;
}

/** Reads a file made by toExportJson. Throws an Error with a short reason if it is not one. */
export function parseBackup(text: string): BackupContent {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error('This is not a backup file.');
  }
  const root = file as Record<string, unknown> | null;
  if (!root || typeof root !== 'object' || root.version !== 1) {
    throw new Error('This is not a backup file, or it is from a newer version of the app.');
  }

  const collections = {} as BackupContent['collections'];
  for (const name of BACKUP_COLLECTIONS) {
    const docs = root[name];
    if (!Array.isArray(docs)) throw new Error(`The backup has no "${name}".`);
    const ids = new Set<string>();
    collections[name] = docs.map((doc: unknown) => {
      const { id, ...data } = (doc ?? {}) as Record<string, unknown>;
      if (typeof id !== 'string' || !id || id.includes('/') || ids.has(id)) {
        throw new Error(`The backup has a broken entry in "${name}".`);
      }
      ids.add(id);
      for (const field of TIMESTAMP_FIELDS[name]) {
        const value = data[field];
        if (typeof value !== 'string' || Number.isNaN(new Date(value).getTime())) {
          throw new Error(`The backup has a broken date in "${name}".`);
        }
      }
      return { id, data };
    });
  }
  return { exportedAt: typeof root.exportedAt === 'string' ? root.exportedAt : '', collections };
}
