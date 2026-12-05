import { AppShell, Box, Burger, Button, Group, Loader, NavLink, Title } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { signOut } from 'firebase/auth';
import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { extendAllSeries } from './data/lessons';
import { auth } from './lib/firebase';
import { ThemeSwitch } from './theme/ThemeSwitch';

// Sections are loaded separately to make the first load faster.
const SchedulePage = lazy(() =>
  import('./schedule/SchedulePage').then((m) => ({ default: m.SchedulePage })),
);
const StudentsPage = lazy(() =>
  import('./students/StudentsPage').then((m) => ({ default: m.StudentsPage })),
);
const StudentPage = lazy(() =>
  import('./students/StudentPage').then((m) => ({ default: m.StudentPage })),
);
const CalculatorPage = lazy(() =>
  import('./calculator/CalculatorPage').then((m) => ({ default: m.CalculatorPage })),
);

const sections = [
  { path: '/schedule', label: 'Schedule' },
  { path: '/students', label: 'Students' },
  { path: '/calculator', label: 'Calculator' },
];

export function App() {
  const [opened, { toggle, close }] = useDisclosure();
  const { pathname } = useLocation();

  // When the app opens, generate upcoming lessons for series.
  useEffect(() => {
    extendAllSeries().catch(console.error);
  }, []);

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 220, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group wrap="nowrap">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" aria-label="Menu" />
            <Title order={3} fz={{ base: 15, sm: 22 }} lh={1.2}>Lesson Schedule for best English tutor</Title>
          </Group>
          <Group wrap="nowrap">
            <Box visibleFrom="sm" w={150}>
              <ThemeSwitch />
            </Box>
            <Button variant="subtle" style={{ flexShrink: 0 }} onClick={() => signOut(auth)}>
              Sign out
            </Button>
          </Group>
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
        {/* The phone header has no room for it, so it stays in the menu there. */}
        <Box mt="auto" hiddenFrom="sm">
          <ThemeSwitch />
        </Box>
      </AppShell.Navbar>
      <AppShell.Main>
        <Suspense fallback={<Loader aria-label="Loading" />}>
          <Routes>
            <Route path="/schedule" element={<SchedulePage />} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/students/:id" element={<StudentPage />} />
            <Route path="/calculator" element={<CalculatorPage />} />
            <Route path="*" element={<Navigate to="/schedule" replace />} />
          </Routes>
        </Suspense>
      </AppShell.Main>
    </AppShell>
  );
}
