import { Box, Group, Paper, Title } from '@mantine/core';
import type { ReactNode } from 'react';

/** A framed part of a page: title bar and content. */
export function Section({
  title,
  right,
  children,
}: {
  title: string;
  /** Shown at the right end of the title bar. */
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Paper withBorder style={{ overflow: 'hidden' }}>
      <Box className="section-head" px="sm" py={8}>
        <Group justify="space-between" wrap="nowrap" gap="xs">
          <Title order={4}>{title}</Title>
          {right}
        </Group>
      </Box>
      <Box p="sm">{children}</Box>
    </Paper>
  );
}
