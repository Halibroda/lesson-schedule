import { AppShell, Burger, Group, NavLink, Title } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Placeholder } from './pages/Placeholder';

const sections = [
  { path: '/schedule', label: 'Розклад' },
  { path: '/students', label: 'Учні' },
  { path: '/calculator', label: 'Калькулятор' },
];

export function App() {
  const [opened, { toggle, close }] = useDisclosure();
  const { pathname } = useLocation();

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 220, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md">
          <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" aria-label="Меню" />
          <Title order={3}>Розклад уроків</Title>
        </Group>
      </AppShell.Header>
      <AppShell.Navbar p="xs">
        {sections.map((section) => (
          <NavLink
            key={section.path}
            component={Link}
            to={section.path}
            label={section.label}
            active={pathname.startsWith(section.path)}
            onClick={close}
          />
        ))}
      </AppShell.Navbar>
      <AppShell.Main>
        <Routes>
          {sections.map((section) => (
            <Route
              key={section.path}
              path={section.path}
              element={<Placeholder title={section.label} />}
            />
          ))}
          <Route path="*" element={<Navigate to="/schedule" replace />} />
        </Routes>
      </AppShell.Main>
    </AppShell>
  );
}
