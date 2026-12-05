import { AppShell, Burger, Button, Group, Loader, NavLink, Title } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { signOut } from 'firebase/auth';
import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { extendAllSeries } from './data/lessons';
import { auth } from './lib/firebase';

// Розділи завантажуються окремо, щоб перший запуск був швидшим.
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
  { path: '/schedule', label: 'Розклад' },
  { path: '/students', label: 'Учні' },
  { path: '/calculator', label: 'Калькулятор' },
];

export function App() {
  const [opened, { toggle, close }] = useDisclosure();
  const { pathname } = useLocation();

  // Під час відкриття застосунку догенеровуємо уроки серій.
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
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" aria-label="Меню" />
            <Title order={3}>Розклад уроків</Title>
          </Group>
          <Button variant="subtle" onClick={() => signOut(auth)}>
            Вийти
          </Button>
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
        <Suspense fallback={<Loader aria-label="Завантаження" />}>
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
