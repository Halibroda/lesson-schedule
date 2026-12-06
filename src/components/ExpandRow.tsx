import { Box, Collapse, Group, Text, UnstyledButton } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import type { ReactNode } from 'react';

/** A list row that opens to show details and actions. */
export function ExpandRow({
  head,
  children,
  defaultOpen = false,
}: {
  head: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, { toggle }] = useDisclosure(defaultOpen);
  return (
    <Box>
      <UnstyledButton onClick={toggle} aria-expanded={open} w="100%" py={8}>
        <Group wrap="nowrap" gap="xs">
          <Group justify="space-between" wrap="nowrap" gap="xs" style={{ flex: 1 }}>
            {head}
          </Group>
          <Text
            c="dimmed"
            aria-hidden="true"
            style={{ transition: 'transform 0.15s', transform: open ? 'rotate(180deg)' : undefined }}
          >
            ▾
          </Text>
        </Group>
      </UnstyledButton>
      <Collapse expanded={open}>
        <Box pb={10}>{children}</Box>
      </Collapse>
    </Box>
  );
}
