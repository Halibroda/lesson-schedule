import { collection, getDocsFromServer } from 'firebase/firestore';
import { toExportJson } from '../domain/backup';
import { kyivDate } from '../domain/dates';
import { db } from '../lib/firebase';

const names = ['students', 'series', 'lessons', 'payments'];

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
