import { useReminderSettings } from '../data/reminder';
import { buildReminder } from '../domain/reminder';
import { toast, toastError } from '../lib/toast';

/** Returns a function that copies the reminder for a lesson time and opens the chat. */
export function useSendReminder() {
  const settings = useReminderSettings();
  return (url: string, time: string) => {
    const text = buildReminder(settings, time);
    window.open(url, '_blank', 'noopener,noreferrer');
    navigator.clipboard.writeText(text).then(
      () => toast('Message copied. Paste it into the chat.'),
      () => toastError('Could not copy the message.'),
    );
  };
}

/** Returns a function that only copies the reminder for a lesson time, for students without a chat. */
export function useCopyReminder() {
  const settings = useReminderSettings();
  return (time: string) => {
    navigator.clipboard.writeText(buildReminder(settings, time)).then(
      () => toast('Message copied.'),
      () => toastError('Could not copy the message.'),
    );
  };
}
