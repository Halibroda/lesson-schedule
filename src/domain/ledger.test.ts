import { describe, expect, it } from 'vitest';
import { cancelLesson, chargesForStudent, markDone } from './charges';
import { previewLedgerChange } from './impact';
import { ledgerFor, lesson, payment } from './testing';

const paidFlags = (ledger: ReturnType<typeof ledgerFor>) => ledger.charges.map((c) => c.paid);

describe('баланс і розподіл оплат', () => {
  it('часткова сума лишається на балансі, доки не вистачить на урок', () => {
    const lessons = [lesson('2026-12-01')];
    const before = ledgerFor(lessons, [payment('2026-12-01', 10000)]);
    expect(before).toMatchObject({ freeCredit: 10000, debt: 20000, balance: -10000 });
    expect(paidFlags(before)).toEqual([false]);

    const after = ledgerFor(lessons, [payment('2026-12-01', 10000), payment('2026-12-02', 10000)]);
    expect(after).toMatchObject({ freeCredit: 0, debt: 0, balance: 0 });
    expect(after.charges[0]!.coveredBy.map((c) => c.amountMinor)).toEqual([10000, 10000]);
  });

  it('оплачує від найстарішого незалежно від порядку в списку', () => {
    const ledger = ledgerFor(
      [lesson('2026-12-08'), lesson('2026-12-01')],
      [payment('2026-12-09', 20000)],
    );
    expect(ledger.charges.map((c) => [c.lessonId, c.paid])).toEqual([
      ['2026-12-01', true],
      ['2026-12-08', false],
    ]);
  });

  it('не перескакує через дорожчий неоплачений урок', () => {
    const ledger = ledgerFor(
      [lesson('2026-12-01', { a: 30000 }), lesson('2026-12-02', { a: 10000 })],
      [payment('2026-12-03', 20000)],
    );
    expect(paidFlags(ledger)).toEqual([false, false]);
    expect(ledger.freeCredit).toBe(20000);
  });

  it('показує, які уроки покрив платіж, і лишає передоплату', () => {
    const ledger = ledgerFor(
      [lesson('2026-12-01'), lesson('2026-12-02')],
      [payment('2026-12-01', 50000)],
    );
    expect(ledger.payments[0]!.covers.map((c) => c.lessonId)).toEqual(['2026-12-01', '2026-12-02']);
    expect(ledger).toMatchObject({ freeCredit: 10000, balance: 10000 });
  });

  it('заплановані уроки не нараховуються', () => {
    const ledger = ledgerFor([lesson('2026-12-01', { a: 20000 }, { status: 'planned' })], []);
    expect(ledger.balance).toBe(0);
  });

  it('безкоштовний урок вважається оплаченим і не блокує', () => {
    const ledger = ledgerFor([lesson('2026-12-01'), lesson('2026-12-02', { a: 0 })], []);
    expect(paidFlags(ledger)).toEqual([false, true]);
  });

  it('не змішує учнів', () => {
    expect(() => ledgerFor([lesson('2026-12-01')], [payment('2026-12-01', 1, 'b')])).toThrow();
  });
});

describe('групи та скасування', () => {
  const group = lesson('2026-12-01', { a: 20000, b: 15000 }, { status: 'planned' });

  it('кожному учаснику нараховується своя ціна', () => {
    const done = markDone(group);
    expect(chargesForStudent([done], 'a')[0]!.amountMinor).toBe(20000);
    expect(chargesForStudent([done], 'b')[0]!.amountMinor).toBe(15000);
  });

  it('відсутньому не нараховується', () => {
    expect(chargesForStudent([markDone(group, ['b'])], 'b')).toEqual([]);
  });

  it('скасування без оплати та з оплатою для окремих учнів', () => {
    expect(chargesForStudent([cancelLesson(group)], 'a')).toEqual([]);
    const partly = cancelLesson(group, ['a']);
    expect(chargesForStudent([partly], 'a')).toHaveLength(1);
    expect(chargesForStudent([partly], 'b')).toEqual([]);
  });

  it('після скасування гроші переходять на наступний урок', () => {
    const lessons = [lesson('2026-12-01'), lesson('2026-12-02')];
    const payments = [payment('2026-12-01', 20000)];
    const before = ledgerFor(lessons, payments);
    const after = ledgerFor([cancelLesson(lessons[0]!), lessons[1]!], payments);
    expect(after.charges).toMatchObject([{ lessonId: '2026-12-02', paid: true }]);

    const impact = previewLedgerChange(before, after);
    expect(impact.becamePaid.map((c) => c.lessonId)).toEqual(['2026-12-02']);
    expect(impact.needsConfirmation).toBe(true);
  });
});

describe('попередження про зміну розподілу', () => {
  const lessons = [lesson('2026-12-08')];
  const payments = [payment('2026-12-08', 20000)];

  it('старіший минулий урок забирає оплату в новішого', () => {
    const impact = previewLedgerChange(
      ledgerFor(lessons, payments),
      ledgerFor([lesson('2026-12-01'), ...lessons], payments),
    );
    expect(impact.becameUnpaid.map((c) => c.lessonId)).toEqual(['2026-12-08']);
    expect(impact).toMatchObject({ balanceBefore: 0, balanceAfter: -20000 });
    expect(impact.needsConfirmation).toBe(true);
  });

  it('видалення платежу потребує підтвердження', () => {
    const impact = previewLedgerChange(ledgerFor(lessons, payments), ledgerFor(lessons, []));
    expect(impact.needsConfirmation).toBe(true);
  });

  it('новий платіж не потребує підтвердження', () => {
    const impact = previewLedgerChange(ledgerFor(lessons, []), ledgerFor(lessons, payments));
    expect(impact.needsConfirmation).toBe(false);
  });
});
