import type { Charge } from './charges';
import { assertSameCurrency, sum } from './money';
import type { Payment } from './types';

export interface LedgerCharge extends Charge {
  paid: boolean;
  coveredBy: { paymentId: string; amountMinor: number }[];
}

export interface LedgerPayment extends Payment {
  covers: { lessonId: string; amountMinor: number }[];
}

export interface Ledger {
  /** Oldest first. */
  charges: LedgerCharge[];
  payments: LedgerPayment[];
  /** Payments not yet spent on paid lessons. */
  freeCredit: number;
  /** Total of unpaid lessons. */
  debt: number;
  /** All payments minus all charges. */
  balance: number;
}

/**
 * Allocates one student's payments in one currency to lessons, oldest first.
 * A lesson is paid only in full; while an older one is not covered, newer ones wait.
 */
export function buildLedger(charges: Charge[], payments: Payment[]): Ledger {
  assertSameCurrency([...charges, ...payments]);
  if (new Set([...charges, ...payments].map((item) => item.studentId)).size > 1) {
    throw new Error('Balance is calculated per student');
  }

  const sortedCharges = [...charges].sort(
    (a, b) => a.startAt.getTime() - b.startAt.getTime() || a.lessonId.localeCompare(b.lessonId),
  );
  const ledgerPayments: LedgerPayment[] = [...payments]
    .sort(
      (a, b) =>
        a.paidOn.localeCompare(b.paidOn) ||
        a.createdAt.getTime() - b.createdAt.getTime() ||
        a.id.localeCompare(b.id),
    )
    .map((payment) => ({ ...payment, covers: [] }));

  let freeCredit = sum(ledgerPayments);
  let blocked = false;
  let paymentIndex = 0;
  let usedFromPayment = 0;

  const ledgerCharges = sortedCharges.map((charge): LedgerCharge => {
    const result: LedgerCharge = { ...charge, paid: false, coveredBy: [] };
    // A free lesson waits for nothing and blocks nothing.
    if (charge.amountMinor === 0) return { ...result, paid: true };
    if (blocked || freeCredit < charge.amountMinor) {
      blocked = true;
      return result;
    }

    freeCredit -= charge.amountMinor;
    let remaining = charge.amountMinor;
    while (remaining > 0) {
      const payment = ledgerPayments[paymentIndex]!;
      const part = Math.min(remaining, payment.amountMinor - usedFromPayment);
      result.coveredBy.push({ paymentId: payment.id, amountMinor: part });
      payment.covers.push({ lessonId: charge.lessonId, amountMinor: part });
      remaining -= part;
      usedFromPayment += part;
      if (usedFromPayment === payment.amountMinor) {
        paymentIndex += 1;
        usedFromPayment = 0;
      }
    }
    return { ...result, paid: true };
  });

  return {
    charges: ledgerCharges,
    payments: ledgerPayments,
    freeCredit,
    debt: sum(ledgerCharges.filter((charge) => !charge.paid)),
    balance: sum(ledgerPayments) - sum(ledgerCharges),
  };
}
