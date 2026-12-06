import { Box, Paper, Title } from '@mantine/core';
import type { ReactNode } from 'react';

/** A framed part of a page: title bar and content. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Paper withBorder style={{ overflow: 'hidden' }}>
      <Box className="section-head" px="sm" py={8}>
        <Title order={4}>{title}</Title>
      </Box>
      <Box p="sm">{children}</Box>
    </Paper>
  );
}
