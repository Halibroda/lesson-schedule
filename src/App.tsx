import { AppShell, Burger, Button, Group, NavLink, Title } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { signOut } from 'firebase/auth';
import { useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { extendAllSeries } from './data/lessons';
import { auth } from './lib/firebase';
import { Placeholder } from './pages/Placeholder';
import { SchedulePage } from './schedule/SchedulePage';
import { StudentPage } from './students/StudentPage';
import { StudentsPage } from './students/StudentsPage';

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
        <Routes>
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/students/:id" element={<StudentPage />} />
          <Route path="/calculator" element={<Placeholder title="Калькулятор" />} />
          <Route path="*" element={<Navigate to="/schedule" replace />} />
        </Routes>
      </AppShell.Main>
    </AppShell>
  );
}
