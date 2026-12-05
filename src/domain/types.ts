export type Currency = 'UAH';

export type LessonStatus = 'planned' | 'done' | 'cancelled';

export interface Participant {
  priceMinor: number;
  /** Чи стягувати оплату, коли урок проведений або скасований. */
  billable: boolean;
}

export interface Lesson {
  id: string;
  seriesId?: string;
  originalDate?: string;
  startAt: Date;
  durationMin: number;
  status: LessonStatus;
  currency: Currency;
  participants: Record<string, Participant>;
  studentIds: string[];
  isException: boolean;
  note: string;
}

export interface Payment {
  id: string;
  studentId: string;
  amountMinor: number;
  currency: Currency;
  /** Календарна дата YYYY-MM-DD за Києвом. */
  paidOn: string;
  note: string;
  createdAt: Date;
}

export interface Series {
  id: string;
  participants: { studentId: string; priceMinor: number }[];
  studentIds: string[];
  /** 1 — понеділок, 7 — неділя. */
  weekday: number;
  /** HH:mm за Києвом. */
  startTime: string;
  durationMin: number;
  currency: Currency;
  startDate: string;
  endDate?: string;
  /** Остання дата, до якої вже створені уроки. */
  generatedUntil: string;
}

export interface Student {
  id: string;
  name: string;
  contact: string;
  note: string;
  currency: Currency;
  pricing: Pricing;
  defaultDurationMin: number;
  archived: boolean;
  createdAt: Date;
}

export type Pricing = { type: 'perLesson'; amountMinor: number };
