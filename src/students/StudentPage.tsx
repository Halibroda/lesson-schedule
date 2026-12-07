import { Alert, Anchor, Badge, Button, Group, Skeleton, Stack, Text, Title } from '@mantine/core';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Section } from '../components/Section';
import { toast } from '../lib/toast';
import { ImpactDialog, type Confirmation } from '../components/ImpactDialog';
import { deletePayment } from '../data/payments';
import { deleteStudent, restoreStudent, saveLesson } from '../data/lessons';
import { updateStudent, useStudentLessons, useStudentPayments, useStudents } from '../data/students';
import { changeImpacts } from '../domain/change';
import { chargesForStudent } from '../domain/charges';
import { kyivDate } from '../domain/dates';
import { buildLedger } from '../domain/ledger';
import { formatMoney } from '../domain/money';
import { priceFor } from '../domain/pricing';
import { withoutCharge, type LessonRow } from '../domain/studentRows';
import type { Lesson } from '../domain/types';
import { formatDate } from '../lib/format';
import { PaymentModal } from '../payments/PaymentModal';
import { OpenLinkButton } from '../components/OpenLinkButton';
import { LessonsSection } from './LessonsSection';
import { PaymentsSection } from './PaymentsSection';
import { ToPayCard } from './ToPayCard';
import { PriceChangeModal } from './PriceChangeModal';
import { billingLessons } from '../domain/visible';
import { StudentForm } from './StudentForm';
import { DeleteStudentDialog } from './DeleteStudentDialog';
import { RestoreDialog } from './RestoreDialog';
import { staleLessons } from '../domain/restore';

export function StudentPage() {
  const { id = '' } = useParams();
  const students = useStudents();
  const lessons = useStudentLessons(id);
  const payments = useStudentPayments(id);
  const [editing, setEditing] = useState(false);
  const [dialog, setDialog] = useState<'payment' | 'price' | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [restoring, setRestoring] = useState<Lesson[] | null>(null);
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();

  const ledger = useMemo(
    () =>
      lessons.data && payments.data
        ? buildLedger(chargesForStudent(lessons.data, id), payments.data)
        : null,
    [lessons.data, payments.data, id],
  );

  if (students.failed || lessons.failed || payments.failed) {
    return <Alert color="red">Could not load student data.</Alert>;
  }
  if (!students.data) {
    return (
      <Stack maw={640} mx="auto" aria-label="Loading">
        <Skeleton h={36} w="50%" />
        <Skeleton h={90} />
        <Skeleton h={200} />
      </Stack>
    );
  }

  const student = students.data.find((item) => item.id === id);
  if (!student) return <Text>Student not found.</Text>;

  const money = (amount: number) => formatMoney(amount, student.currency);
  const lessonDate = new Map(
    ledger?.charges.map((c) => [c.lessonId, formatDate(kyivDate(c.startAt))]),
  );

  async function run(action: () => Promise<void>, message: string, done?: string) {
    setFailure(null);
    try {
      await action();
      if (done) toast(done);
    } catch (error) {
      console.error(error);
      setFailure(message);
    }
  }

  const toggleArchive = () => {
    if (student.archived) {
      const stale = staleLessons(lessons.data ?? [], id, students.data ?? [], new Date());
      if (stale.length > 0) {
        setRestoring(stale);
        return;
      }
    }
    return run(
      () => updateStudent(id, { archived: !student.archived }),
      'Could not update the archive.',
      student.archived
        ? `${student.name} is back from the archive`
        : `${student.name} moved to the archive`,
    );
  };

  function askDeletePayment(paymentId: string, label: string) {
    setConfirmation({
      title: 'Delete payment?',
      message: label,
      impacts: changeImpacts(
        [{ studentId: id, lessons: lessons.data!, payments: payments.data! }],
        { deletePaymentId: paymentId },
      ),
      action: () =>
        void run(() => deletePayment(paymentId), 'Could not delete the payment.', 'Payment deleted'),
    });
  }

  function askCancel(row: LessonRow) {
    const planned = row.status === 'planned';
    const next = withoutCharge(row.lesson, id);
    setConfirmation({
      title: planned ? 'Cancel lesson?' : 'Cancel charge?',
      message: `${formatDate(row.date)}, ${money(row.amountMinor)}`,
      impacts: changeImpacts([{ studentId: id, lessons: lessons.data!, payments: payments.data! }], {
        saveLessons: [next],
      }),
      action: () =>
        void run(
          () => saveLesson(next),
          'Could not cancel. Try again.',
          planned ? 'Lesson cancelled' : 'Charge cancelled',
        ),
    });
  }

  return (
    <Stack maw={640} mx="auto">
      <Anchor component={Link} to="/students" size="sm">
        ← All students
      </Anchor>
      <Group justify="space-between">
        <Group>
          <Title order={2}>{student.name}</Title>
          {student.archived && <Badge color="gray">Archived</Badge>}
        </Group>
        <Group>
          <Button variant="default" onClick={() => setEditing(true)}>
            Edit
          </Button>
          <Button variant="subtle" onClick={toggleArchive}>
            {student.archived ? 'Restore from archive' : 'Archive'}
          </Button>
          <Button variant="subtle" color="red" onClick={() => setDeleting(true)}>
            Delete
          </Button>
        </Group>
      </Group>
      {failure && <Alert color="red">{failure}</Alert>}
      <Group>
        <Button onClick={() => setDialog('payment')}>Add payment</Button>
        <Button variant="default" onClick={() => setDialog('price')}>
          New price from date
        </Button>
      </Group>

      <Section title="Profile">
        {student.contact && <Text>{student.contact}</Text>}
        <OpenLinkButton link={student.link} style={{ alignSelf: 'flex-start' }} />
        <Text size="sm" c="dimmed">
          {money(priceFor(student.pricing))} per lesson, {student.defaultDurationMin} min
        </Text>
        {student.note && <Text style={{ whiteSpace: 'pre-wrap' }}>{student.note}</Text>}
      </Section>

      {!ledger ? (
        <Skeleton h={200} aria-label="Loading" />
      ) : (
        <>
          <ToPayCard
            ledger={ledger}
            student={student}
            dateOf={(lessonId) => lessonDate.get(lessonId)}
            money={money}
          />

          <LessonsSection
            studentId={id}
            lessons={billingLessons(lessons.data!, student)}
            ledger={ledger}
            money={money}
            link={student.link}
            onCancel={askCancel}
          />

          <PaymentsSection
            ledger={ledger}
            dateOf={(lessonId) => lessonDate.get(lessonId)}
            money={money}
            onDelete={askDeletePayment}
          />
        </>
      )}

      {editing && <StudentForm student={student} onClose={() => setEditing(false)} />}
      {dialog === 'payment' && (
        <PaymentModal studentId={id} studentName={student.name} onClose={() => setDialog(null)} />
      )}
      {dialog === 'price' && (
        <PriceChangeModal student={student} onClose={() => setDialog(null)} />
      )}
      {restoring && (
        <RestoreDialog
          studentName={student.name}
          students={students.data}
          lessons={restoring}
          onClose={() => setRestoring(null)}
          onRestore={(dropped, moved) => {
            setRestoring(null);
            void run(
              () => restoreStudent(id, dropped, moved),
              'Could not restore. Try again.',
              `${student.name} is back from the archive`,
            );
          }}
        />
      )}
      {deleting && (
        <DeleteStudentDialog
          name={student.name}
          lessonCount={lessons.data?.length ?? 0}
          paymentCount={payments.data?.length ?? 0}
          onClose={() => setDeleting(false)}
          onDelete={async () => {
            await deleteStudent(id);
            toast(`${student.name} deleted`);
            void navigate('/students');
          }}
        />
      )}
      {confirmation && (
        <ImpactDialog
          confirmation={confirmation}
          nameOf={() => student.name}
          onClose={() => setConfirmation(null)}
        />
      )}
    </Stack>
  );
}

