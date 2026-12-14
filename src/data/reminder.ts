import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { DEFAULT_REMINDER, type ReminderSettings } from '../domain/reminder';
import { db } from '../lib/firebase';

const reminderDoc = doc(db, 'settings', 'reminder');

/** The saved reminder message, or the default one until it is loaded or if none is saved. */
export function useReminderSettings(): ReminderSettings {
  const [settings, setSettings] = useState(DEFAULT_REMINDER);
  useEffect(
    () =>
      onSnapshot(
        reminderDoc,
        (snapshot) => {
          const data = snapshot.data();
          setSettings(
            data && typeof data.template === 'string' && Array.isArray(data.emojis)
              ? { template: data.template, emojis: data.emojis as string[] }
              : DEFAULT_REMINDER,
          );
        },
        (error) => console.error(error),
      ),
    [],
  );
  return settings;
}

export async function saveReminderSettings(settings: ReminderSettings): Promise<void> {
  await setDoc(reminderDoc, settings);
}
