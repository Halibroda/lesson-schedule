import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  Timestamp,
  type Firestore,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const TEACHER = 'teacher@example.com';
const STRANGER = 'stranger@example.com';

const student = {
  name: 'Test student',
  contact: '',
  note: '',
  currency: 'UAH',
  pricing: { type: 'perLesson', amountMinor: 50000 },
  defaultDurationMin: 60,
  archived: false,
  createdAt: Timestamp.now(),
};
const series = {
  participants: [{ studentId: 's1', priceMinor: 50000 }],
  studentIds: ['s1'],
  weekday: 1,
  startTime: '15:00',
  durationMin: 60,
  currency: 'UAH',
  startDate: '2026-12-07',
  generatedUntil: '2027-03-07',
};
const lesson = {
  startAt: Timestamp.now(),
  durationMin: 60,
  status: 'planned',
  currency: 'UAH',
  participants: { s1: { priceMinor: 50000, billable: true } },
  studentIds: ['s1'],
  isException: false,
  note: '',
};
const payment = {
  studentId: 's1',
  amountMinor: 20000,
  currency: 'UAH',
  paidOn: '2026-12-05',
  note: '',
  createdAt: Timestamp.now(),
};
const valid = { students: student, series, lessons: lesson, payments: payment };

let env: RulesTestEnvironment;

function as(email: string, verified = true): Firestore {
  return env
    .authenticatedContext(email, { email, email_verified: verified })
    .firestore() as unknown as Firestore;
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-rules-test',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore() as unknown as Firestore;
    await setDoc(doc(db, 'allowedUsers', TEACHER), {});
  });
});

afterAll(async () => {
  await env?.cleanup();
});

describe.each(Object.entries(valid))('collection %s', (name, data) => {
  it('is allowed for a listed user', async () => {
    const ref = doc(as(TEACHER), name, 'x');
    await assertSucceeds(setDoc(ref, data));
    await assertSucceeds(getDoc(ref));
    await assertSucceeds(getDocs(collection(as(TEACHER), name)));
    await assertSucceeds(deleteDoc(ref));
  });

  it('is closed to others', async () => {
    const anonymous = env.unauthenticatedContext().firestore() as unknown as Firestore;
    for (const db of [anonymous, as(STRANGER), as(TEACHER, false)]) {
      await assertFails(getDoc(doc(db, name, 'x')));
      await assertFails(getDocs(collection(db, name)));
      await assertFails(setDoc(doc(db, name, 'x'), data));
      await assertFails(deleteDoc(doc(db, name, 'x')));
    }
  });

  it('rejects extra fields', async () => {
    await assertFails(setDoc(doc(as(TEACHER), name, 'x'), { ...data, extra: 1 }));
  });
});

describe('reminder settings', () => {
  const reminder = { template: 'Hello {emoji}', emojis: ['✌️'] };
  it('lets the teacher save and read it', async () => {
    await assertSucceeds(setDoc(doc(as(TEACHER), 'settings', 'reminder'), reminder));
    await assertSucceeds(getDoc(doc(as(TEACHER), 'settings', 'reminder')));
  });
  it('refuses a stranger and bad values', async () => {
    await assertFails(setDoc(doc(as(STRANGER), 'settings', 'reminder'), reminder));
    await assertFails(setDoc(doc(as(TEACHER), 'settings', 'reminder'), { ...reminder, emojis: 'x' }));
    await assertFails(setDoc(doc(as(TEACHER), 'settings', 'other'), reminder));
  });
});

describe('reminders sent', () => {
  const sent = { date: '2026-12-14', lessonId: 'l1', studentId: 's1', sentAt: Timestamp.now() };
  it('lets the teacher mark and unmark, and nobody else', async () => {
    const ref = doc(as(TEACHER), 'remindersSent', 'x');
    await assertSucceeds(setDoc(ref, sent));
    await assertSucceeds(deleteDoc(ref));
    await assertFails(setDoc(doc(as(STRANGER), 'remindersSent', 'x'), sent));
    await assertFails(setDoc(ref, { ...sent, extra: 1 }));
  });
});

describe('value checks', () => {
  it.each([
    ['students', { ...student, name: '' }],
    ['students', { ...student, link: 5 }],
    ['students', { ...student, chatLink: 5 }],
    ['students', { ...student, pricing: { type: 'perLesson', amountMinor: 1.5 } }],
    ['series', { ...series, weekday: 8 }],
    ['lessons', { ...lesson, status: 'paid' }],
    ['payments', { ...payment, amountMinor: -100 }],
    ['payments', { ...payment, currency: 'USD' }],
  ])('rejects an invalid record in %s', async (name, data) => {
    await assertFails(setDoc(doc(as(TEACHER), name, 'x'), data));
  });
});

describe('allowedUsers', () => {
  const entry = (by = TEACHER) => ({ addedBy: by, addedAt: Timestamp.now() });
  const NEW = 'new@example.com';

  it('lets a listed user read the list and a stranger only their own entry', async () => {
    await assertSucceeds(getDoc(doc(as(TEACHER), 'allowedUsers', TEACHER)));
    await assertSucceeds(getDocs(collection(as(TEACHER), 'allowedUsers')));
    await assertSucceeds(getDoc(doc(as(STRANGER), 'allowedUsers', STRANGER)));
    await assertFails(getDoc(doc(as(STRANGER), 'allowedUsers', TEACHER)));
    await assertFails(getDocs(collection(as(STRANGER), 'allowedUsers')));
  });

  it('lets a listed user add a lowercase email with the record of who added it', async () => {
    await assertSucceeds(setDoc(doc(as(TEACHER), 'allowedUsers', NEW), entry()));
    await assertFails(setDoc(doc(as(TEACHER), 'allowedUsers', 'New@Example.com'), entry()));
    await assertFails(setDoc(doc(as(TEACHER), 'allowedUsers', 'not-an-email'), entry()));
    await assertFails(setDoc(doc(as(TEACHER), 'allowedUsers', NEW), { addedBy: STRANGER, addedAt: Timestamp.now() }));
    await assertFails(setDoc(doc(as(TEACHER), 'allowedUsers', NEW), { ...entry(), admin: true }));
  });

  it('does not let a stranger or an unverified user change the list', async () => {
    await assertFails(setDoc(doc(as(STRANGER), 'allowedUsers', STRANGER), entry(STRANGER)));
    await assertFails(setDoc(doc(as(TEACHER, false), 'allowedUsers', NEW), entry()));
    await assertFails(deleteDoc(doc(as(STRANGER), 'allowedUsers', TEACHER)));
  });

  it('lets a listed user remove others but not themselves', async () => {
    await assertSucceeds(setDoc(doc(as(TEACHER), 'allowedUsers', NEW), entry()));
    await assertSucceeds(deleteDoc(doc(as(TEACHER), 'allowedUsers', NEW)));
    await assertFails(deleteDoc(doc(as(TEACHER), 'allowedUsers', TEACHER)));
  });

  it('does not allow editing an entry', async () => {
    await assertSucceeds(setDoc(doc(as(TEACHER), 'allowedUsers', NEW), entry()));
    await assertFails(setDoc(doc(as(TEACHER), 'allowedUsers', NEW), entry()));
  });

  it('keeps other collections closed even to a listed user', async () => {
    await assertFails(setDoc(doc(as(TEACHER), 'other', 'x'), {}));
  });
});
