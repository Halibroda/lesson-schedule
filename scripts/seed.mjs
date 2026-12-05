// Made-up data for the LOCAL emulator. Running again overwrites the same records.
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp } from 'firebase/firestore';

// The emulator address is explicit, so the script cannot reach a real database.
const env = await initializeTestEnvironment({
  projectId: 'demo-lesson-schedule',
  firestore: { host: '127.0.0.1', port: 8080 },
});

const at = (iso) => Timestamp.fromDate(new Date(iso));
const student = (name, contact, amountMinor) => ({
  name,
  contact,
  note: '',
  currency: 'UAH',
  pricing: { type: 'perLesson', amountMinor },
  defaultDurationMin: 60,
  archived: false,
  createdAt: at('2026-11-01T10:00:00Z'),
});
const lesson = (date, prices) => ({
  startAt: at(`${date}T13:00:00Z`),
  durationMin: 60,
  status: 'done',
  currency: 'UAH',
  participants: Object.fromEntries(
    Object.entries(prices).map(([id, priceMinor]) => [id, { priceMinor, billable: true }]),
  ),
  studentIds: Object.keys(prices),
  isException: false,
  note: '',
});
const payment = (studentId, paidOn, amountMinor) => ({
  studentId,
  amountMinor,
  currency: 'UAH',
  paidOn,
  note: '',
  createdAt: at(`${paidOn}T15:00:00Z`),
});

const data = {
  'students/demo-olena': student('Olena Test', '@olena_demo', 40000),
  'students/demo-taras': student('Taras Demo', '+380000000000', 35000),
  'lessons/demo-1': lesson('2026-11-23', { 'demo-olena': 40000 }),
  'lessons/demo-2': lesson('2026-11-30', { 'demo-olena': 40000, 'demo-taras': 35000 }),
  'lessons/demo-3': lesson('2026-12-02', { 'demo-olena': 40000 }),
  'payments/demo-p1': payment('demo-olena', '2026-11-23', 50000),
  'payments/demo-p2': payment('demo-olena', '2026-12-01', 40000),
  'payments/demo-p3': payment('demo-taras', '2026-11-30', 50000),
};

await env.withSecurityRulesDisabled(async (context) => {
  const db = context.firestore();
  for (const [path, value] of Object.entries(data)) await setDoc(doc(db, path), value);
});
await env.cleanup();
console.log('Test data added.');
