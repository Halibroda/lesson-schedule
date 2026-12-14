import { Button, type ButtonProps } from '@mantine/core';
import { useReminderSettings } from '../data/reminder';
import { webLink } from '../domain/link';
import { buildReminder } from '../domain/reminder';
import { toast, toastError } from '../lib/toast';

interface Props extends Omit<ButtonProps, 'onClick'> {
  /** The student's chat link. Renders nothing without a usable one. */
  chatLink: string | undefined;
  /** HH:mm of the lesson. */
  time: string;
  label?: string;
}

/** Copies the reminder message and opens the student's chat, where it is pasted and sent. */
export function ReminderButton({ chatLink, time, label = 'Remind', ...rest }: Props) {
  const settings = useReminderSettings();
  const url = webLink(chatLink);
  if (!url) return null;

  function send() {
    const text = buildReminder(settings, time);
    window.open(url!, '_blank', 'noopener,noreferrer');
    navigator.clipboard.writeText(text).then(
      () => toast('Message copied. Paste it into the chat.'),
      () => toastError('Could not copy the message.'),
    );
  }

  return (
    <Button variant="light" size="compact-sm" {...rest} onClick={send}>
      {label}
    </Button>
  );
}
