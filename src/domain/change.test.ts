import { describe, expect, it } from 'vitest';
import { changeImpacts } from './change';
import { lesson, payment } from './testing';

const lessons = [lesson('2026-12-08')];
const payments = [payment('2026-12-08', 20000)];
const data = [{ studentId: 'a', lessons, payments }];

describe('impact of an unsaved change', () => {
  it('a backdated lesson takes over the payment', () => {
    const [result] = changeImpacts(data, { saveLessons: [lesson('2026-12-01')] });
    expect(result!.impact.needsConfirmation).toBe(true);
    expect(result!.impact.becameUnpaid.map((c) => c.lessonId)).toEqual(['2026-12-08']);
  });

  it('shows a paid lesson being deleted', () => {
    const [result] = changeImpacts(data, { deleteLessonId: '2026-12-08' });
    expect(result!.impact.removedPaid).toHaveLength(1);
    expect(result!.impact.balanceAfter).toBe(20000);
  });

  it('payment deletion', () => {
    const [result] = changeImpacts(data, { deletePaymentId: payments[0]!.id });
    expect(result!.impact.balanceAfter).toBe(-20000);
  });

  it('returns nothing when money is not affected', () => {
    expect(changeImpacts(data, { saveLessons: [{ ...lessons[0]!, note: 'x' }] })).toEqual([]);
  });
});
