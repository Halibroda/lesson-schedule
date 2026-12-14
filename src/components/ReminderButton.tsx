import { Button, type ButtonProps } from '@mantine/core';
import { webLink } from '../domain/link';
import { useSendReminder } from './useSendReminder';

interface Props extends Omit<ButtonProps, 'onClick'> {
  /** The student's chat link. Renders nothing without a usable one. */
  chatLink: string | undefined;
  /** HH:mm of the lesson. */
  time: string;
  label?: string;
  /** Called after the message is copied and the chat is opened. */
  onSent?: () => void;
}

/** Copies the reminder message and opens the student's chat, where it is pasted and sent. */
export function ReminderButton({ chatLink, time, label = 'Remind', onSent, ...rest }: Props) {
  const send = useSendReminder();
  const url = webLink(chatLink);
  if (!url) return null;
  return (
    <Button
      variant="light"
      size="compact-sm"
      {...rest}
      onClick={() => {
        send(url, time);
        onSent?.();
      }}
    >
      {label}
    </Button>
  );
}
