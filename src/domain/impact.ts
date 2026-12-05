import type { Ledger, LedgerCharge } from './ledger';

export interface LedgerImpact {
  becameUnpaid: LedgerCharge[];
  /** Оплачені нарахування, які зникають зовсім. */
  removedPaid: LedgerCharge[];
  becamePaid: LedgerCharge[];
  balanceBefore: number;
  balanceAfter: number;
  freeCreditBefore: number;
  freeCreditAfter: number;
  /** Чи треба просити підтвердження перед збереженням. */
  needsConfirmation: boolean;
}

/** Як зміниться розподіл оплат одного учня, якщо зберегти зміну. */
export function previewLedgerChange(before: Ledger, after: Ledger): LedgerImpact {
  const paidBefore = new Map(before.charges.map((c) => [c.lessonId, c.paid]));
  const afterIds = new Set(after.charges.map((c) => c.lessonId));

  // Оплачений урок, що перестає нараховуватись, теж змінює розподіл.
  const removedPaid = before.charges.filter((c) => c.paid && !afterIds.has(c.lessonId));
  const becameUnpaid = after.charges.filter((c) => !c.paid && paidBefore.get(c.lessonId) === true);
  const becamePaid = after.charges.filter((c) => c.paid && paidBefore.get(c.lessonId) === false);

  return {
    becameUnpaid,
    removedPaid,
    becamePaid,
    balanceBefore: before.balance,
    balanceAfter: after.balance,
    freeCreditBefore: before.freeCredit,
    freeCreditAfter: after.freeCredit,
    needsConfirmation: becameUnpaid.length > 0 || removedPaid.length > 0,
  };
}
