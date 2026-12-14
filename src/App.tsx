import { AppShell, Group, Loader } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { signOut } from 'firebase/auth';
import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BirthdayGift } from './birthday/BirthdayGift';
import { showBirthday } from './birthday/birthday';
import { extendAllSeries } from './data/lessons';
import { useTodayReminders } from './data/useTodayReminders';
import { pendingReminders } from './domain/todayReminders';
import { BellIcon, CalculatorIcon, CalendarIcon, SettingsIcon, SignOutIcon, StudentsIcon } from './layout/icons';
import './layout/layout.css';
import { useSummary } from './layout/useNav';
import { auth } from './lib/firebase';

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

const RemindersPage = lazy(() =>
  import('./reminders/RemindersPage').then((m) => ({ default: m.RemindersPage })),
);

const SettingsPage = lazy(() =>
  import('./settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

const sections: { path: string; label: string; icon: ReactNode }[] = [
  { path: '/schedule', label: 'Schedule', icon: <CalendarIcon /> },
  { path: '/students', label: 'Students', icon: <StudentsIcon /> },
  { path: '/reminders', label: 'Reminders', icon: <BellIcon /> },
  { path: '/calculator', label: 'Calculator', icon: <CalculatorIcon /> },
];

export function App() {
  const { pathname } = useLocation();
  const phone = useMediaQuery('(max-width: 61.99em)', false, { getInitialValueInEffect: false });
  const summary = useSummary();
  const reminders = useTodayReminders();
  const birthday = showBirthday();
  // Red counters: lessons waiting to be marked and students who owe.
  const counts: Record<string, number> = {
    '/schedule': summary?.unmarked ?? 0,
    '/students': summary?.debtors ?? 0,
    '/reminders': reminders.rows ? pendingReminders(reminders.rows).length : 0,
  };
  const hints: Record<string, string> = {
    '/schedule': 'lessons to mark',
    '/students': 'students owe',
    '/reminders': 'reminders to send',
  };
  const link = (section: (typeof sections)[number], className: string, content: ReactNode) => (
    <Link
      key={section.path}
      to={section.path}
      className={className}
      data-active={pathname.startsWith(section.path) || undefined}
      aria-label={section.label}
      aria-current={pathname.startsWith(section.path) ? 'page' : undefined}
    >
      {content}
    </Link>
  );
  const counter = (path: string) =>
    counts[path] ? (
      <span className="app-count" title={`${counts[path]} ${hints[path]}`}>
        {counts[path]}
      </span>
    ) : null;

  // The birthday photos are drawn by CSS while this attribute is on <html>.
  useEffect(() => {
    if (!birthday) return;
    document.documentElement.setAttribute('data-birthday', '');
    return () => document.documentElement.removeAttribute('data-birthday');
  }, [birthday]);

  // When the app opens, generate upcoming lessons for series.
  useEffect(() => {
    extendAllSeries().catch(console.error);
  }, []);

  return (
    <AppShell header={{ height: 56 }} footer={phone ? { height: 60 } : undefined} padding="md">
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap" gap="md">
          <Group h="100%" wrap="nowrap" gap="xl" style={{ minWidth: 0 }}>
            <span className="app-title" style={{ fontSize: phone ? 15 : 20, whiteSpace: phone ? 'normal' : 'nowrap', lineHeight: 1.2 }}>
              Lesson Schedule for best English tutor
            </span>
            {!phone && (
              <nav className="app-nav" aria-label="Sections">
                {sections.map((section) =>
                  link(
                    section,
                    'app-nav-link',
                    <>
                      {section.label}
                      {counter(section.path)}
                    </>,
                  ),
                )}
              </nav>
            )}
          </Group>
          <Group h="100%" wrap="nowrap" gap={0} style={{ flexShrink: 0 }}>
            {birthday && <BirthdayGift />}
            <Link
              to="/settings"
              className="app-icon-btn"
              data-active={pathname.startsWith('/settings') || undefined}
              aria-label="Settings"
              title="Settings"
            >
              <SettingsIcon />
            </Link>
            <button
              type="button"
              className="app-icon-btn"
              aria-label="Sign out"
              title="Sign out"
              onClick={() => signOut(auth)}
            >
              <SignOutIcon />
            </button>
          </Group>
        </Group>
      </AppShell.Header>
      {phone && (
        <AppShell.Footer>
          <nav className="app-tabbar" aria-label="Sections" style={{ height: 60 }}>
            {sections.map((section) =>
              link(
                section,
                'app-tabbar-link',
                <span style={{ position: 'relative', display: 'flex' }}>
                  {section.icon}
                  {counts[section.path] ? (
                    <span className="app-count" style={{ position: 'absolute', top: -6, left: 14 }}>
                      {counts[section.path]}
                    </span>
                  ) : null}
                </span>,
              ),
            )}
          </nav>
        </AppShell.Footer>
      )}
      <AppShell.Main>
        <Suspense fallback={<Loader aria-label="Loading" />}>
          <div key={pathname.split('/')[1]} className="page-enter">
            <Routes>
              <Route path="/schedule" element={<SchedulePage />} />
              <Route path="/students" element={<StudentsPage />} />
              <Route path="/students/:id" element={<StudentPage />} />
              <Route path="/reminders" element={<RemindersPage />} />
              <Route path="/calculator" element={<CalculatorPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/schedule" replace />} />
            </Routes>
          </div>
        </Suspense>
      </AppShell.Main>
    </AppShell>
  );
}
