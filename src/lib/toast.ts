import { notifications } from '@mantine/notifications';

export const toast = (message: string) =>
  notifications.show({ message, autoClose: 3500, withBorder: true });

export const toastError = (message: string) =>
  notifications.show({ message, color: 'red', autoClose: 6000, withBorder: true });
