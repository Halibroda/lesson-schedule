import type { Ledger, LedgerCharge } from './ledger';

export interface LedgerImpact {
  becameUnpaid: LedgerCharge[];
  /** Paid charges that disappear entirely. */
  removedPaid: LedgerCharge[];
  becamePaid: LedgerCharge[];
  balanceBefore: number;
  balanceAfter: number;
  freeCreditBefore: number;
  freeCreditAfter: number;
  /** Whether to ask for confirmation before saving. */
  needsConfirmation: boolean;
}

/** How one student's payment allocation changes if the change is saved. */
export function previewLedgerChange(before: Ledger, after: Ledger): LedgerImpact {
  const paidBefore = new Map(before.charges.map((c) => [c.lessonId, c.paid]));
  const afterIds = new Set(after.charges.map((c) => c.lessonId));

  // A paid lesson that stops being charged also changes the allocation.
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
