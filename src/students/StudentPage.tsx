import { Alert, Anchor, Badge, Button, Group, Loader, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ImpactDialog, type Confirmation } from '../components/ImpactDialog';
import { deletePayment } from '../data/payments';
import { updateStudent, useStudentLessons, useStudentPayments, useStudents } from '../data/students';
import { changeImpacts } from '../domain/change';
import { chargesForStudent } from '../domain/charges';
import { kyivDate } from '../domain/dates';
import { buildLedger } from '../domain/ledger';
import { formatMoney } from '../domain/money';
import { priceFor } from '../domain/pricing';
import { formatDate } from '../lib/format';
import { PaymentModal } from '../payments/PaymentModal';
import { PeriodCost } from './PeriodCost';
import { PriceChangeModal } from './PriceChangeModal';
import { billingLessons } from '../domain/visible';
import { StudentForm } from './StudentForm';

export function StudentPage() {
  const { id = '' } = useParams();
  const students = useStudents();
  const lessons = useStudentLessons(id);
  const payments = useStudentPayments(id);
  const [editing, setEditing] = useState(false);
  const [dialog, setDialog] = useState<'payment' | 'price' | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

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
  if (!students.data) return <Loader aria-label="Loading" />;

  const student = students.data.find((item) => item.id === id);
  if (!student) return <Text>Student not found.</Text>;

  const money = (amount: number) => formatMoney(amount, student.currency);
  const lessonDate = new Map(
    ledger?.charges.map((c) => [c.lessonId, formatDate(kyivDate(c.startAt))]),
  );

  async function run(action: () => Promise<void>, message: string) {
    setFailure(null);
    try {
      await action();
    } catch (error) {
      console.error(error);
      setFailure(message);
    }
  }

  const toggleArchive = () =>
    run(() => updateStudent(id, { archived: !student.archived }), 'Could not update the archive.');

  function askDeletePayment(paymentId: string, label: string) {
    setConfirmation({
      title: 'Delete payment?',
      message: label,
      impacts: changeImpacts(
        [{ studentId: id, lessons: lessons.data!, payments: payments.data! }],
        { deletePaymentId: paymentId },
      ),
      action: () => void run(() => deletePayment(paymentId), 'Could not delete the payment.'),
    });
  }

  return (
    <Stack maw={640}>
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
        </Group>
      </Group>
      {failure && <Alert color="red">{failure}</Alert>}
      <Group>
        <Button onClick={() => setDialog('payment')}>Add payment</Button>
        <Button variant="default" onClick={() => setDialog('price')}>
          New price from date
        </Button>
      </Group>

      <div>
        {student.contact && <Text>{student.contact}</Text>}
        <Text size="sm" c="dimmed">
          {money(priceFor(student.pricing))} per lesson, {student.defaultDurationMin} min
        </Text>
        {student.note && <Text style={{ whiteSpace: 'pre-wrap' }}>{student.note}</Text>}
      </div>

      {!ledger ? (
        <Loader aria-label="Loading" />
      ) : (
        <>
          <SimpleGrid cols={3} spacing="xs">
            <Stat label="Balance" value={money(ledger.balance)} color={ledger.balance < 0 ? 'red' : undefined} />
            <Stat label="Free credit" value={money(ledger.freeCredit)} />
            <Stat label="Lesson debt" value={money(ledger.debt)} color={ledger.debt > 0 ? 'red' : undefined} />
          </SimpleGrid>

          <PeriodCost studentId={id} lessons={billingLessons(lessons.data!, student)} ledger={ledger} money={money} />

          <Title order={3}>Lesson charges</Title>
          {ledger.charges.length === 0 && <Text c="dimmed">No charges yet.</Text>}
          {[...ledger.charges].reverse().map((charge) => (
            <Paper key={charge.lessonId} withBorder p="sm">
              <Group justify="space-between">
                <Text>{lessonDate.get(charge.lessonId)}</Text>
                <Group gap="xs">
                  <Text>{money(charge.amountMinor)}</Text>
                  <Badge color={charge.paid ? 'green' : 'red'} variant="light">
                    {charge.paid ? 'Paid' : 'Unpaid'}
                  </Badge>
                </Group>
              </Group>
            </Paper>
          ))}

          <Title order={3}>Payments</Title>
          {ledger.payments.length === 0 && <Text c="dimmed">No payments yet.</Text>}
          {[...ledger.payments].reverse().map((payment) => (
            <Paper key={payment.id} withBorder p="sm">
              <Group justify="space-between">
                <Text>{formatDate(payment.paidOn)}</Text>
                <Text fw={500}>{money(payment.amountMinor)}</Text>
              </Group>
              <Text size="sm" c="dimmed">
                {payment.covers.length === 0
                  ? 'Still on balance'
                  : `Lessons: ${payment.covers
                      .map((c) => `${lessonDate.get(c.lessonId)} (${money(c.amountMinor)})`)
                      .join(', ')}`}
              </Text>
              {payment.note && <Text size="sm">{payment.note}</Text>}
              <Button
                variant="subtle"
                color="red"
                size="compact-sm"
                mt={4}
                onClick={() =>
                  askDeletePayment(
                    payment.id,
                    `${formatDate(payment.paidOn)}, ${money(payment.amountMinor)}`,
                  )
                }
              >
                Delete
              </Button>
            </Paper>
          ))}
        </>
      )}

      {editing && <StudentForm student={student} onClose={() => setEditing(false)} />}
      {dialog === 'payment' && (
        <PaymentModal studentId={id} studentName={student.name} onClose={() => setDialog(null)} />
      )}
      {dialog === 'price' && (
        <PriceChangeModal student={student} onClose={() => setDialog(null)} />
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

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <Paper withBorder p="xs">
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text fw={600} c={color}>
        {value}
      </Text>
    </Paper>
  );
}
