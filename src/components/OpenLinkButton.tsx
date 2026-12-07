import { Button, type ButtonProps } from '@mantine/core';
import { webLink } from '../domain/link';

interface Props extends Omit<ButtonProps, 'onClick'> {
  link: string | undefined;
  label?: string;
}

/** Opens a student's lesson link in a new window. Renders nothing without a usable link. */
export function OpenLinkButton({ link, label = 'Open lesson link', ...rest }: Props) {
  const url = webLink(link);
  if (!url) return null;
  return (
    <Button
      variant="light"
      size="compact-sm"
      {...rest}
      component="a"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label}
    </Button>
  );
}
