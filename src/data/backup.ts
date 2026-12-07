import { collection, doc, getDocsFromServer, Timestamp, writeBatch, type WriteBatch } from 'firebase/firestore';
import {
  BACKUP_COLLECTIONS,
  TIMESTAMP_FIELDS,
  toExportJson,
  type BackupContent,
} from '../domain/backup';
import { kyivDate } from '../domain/dates';
import { db } from '../lib/firebase';

const names = BACKUP_COLLECTIONS;

export async function downloadBackup(): Promise<void> {
  const entries = await Promise.all(
    names.map(async (name) => {
      // Server only: an incomplete copy from cache is worse than an error.
      const snapshot = await getDocsFromServer(collection(db, name));
      return [name, snapshot.docs.map((d) => ({ id: d.id, data: d.data() }))] as const;
    }),
  );
  const now = new Date();
  const blob = new Blob([toExportJson(Object.fromEntries(entries), now)], {
    type: 'application/json',
  });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `lesson-schedule-export-${kyivDate(now)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

/**
 * Makes the database match the backup: its entries are written and anything else is deleted.
 * Written in several batches (Firestore allows 500 operations in one), saved entries first,
 * so a failure halfway leaves extra data rather than missing data. Running it again finishes it.
 */
export async function restoreBackup(backup: BackupContent): Promise<void> {
  type Step = (batch: WriteBatch) => void;
  const writes: Step[] = [];
  const deletes: Step[] = [];

  for (const name of BACKUP_COLLECTIONS) {
    for (const { id, data } of backup.collections[name]) {
      const stored = { ...data };
      for (const field of TIMESTAMP_FIELDS[name]) {
        stored[field] = Timestamp.fromDate(new Date(stored[field] as string));
      }
      writes.push((batch) => batch.set(doc(db, name, id), stored));
    }
    const keep = new Set(backup.collections[name].map((entry) => entry.id));
    const snapshot = await getDocsFromServer(collection(db, name));
    for (const existing of snapshot.docs) {
      if (!keep.has(existing.id)) deletes.push((batch) => batch.delete(existing.ref));
    }
  }

  const steps = [...writes, ...deletes];
  for (let start = 0; start < steps.length; start += 450) {
    const batch = writeBatch(db);
    for (const step of steps.slice(start, start + 450)) step(batch);
    await batch.commit();
  }
}
