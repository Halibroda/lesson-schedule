export type Currency = 'UAH';

export type LessonStatus = 'planned' | 'done' | 'cancelled';

export interface Participant {
  priceMinor: number;
  /** Whether to charge when the lesson is completed or cancelled. */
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
  /** Calendar date YYYY-MM-DD in Kyiv. */
  paidOn: string;
  note: string;
  createdAt: Date;
}

export interface Series {
  id: string;
  participants: { studentId: string; priceMinor: number }[];
  studentIds: string[];
  /** 1 is Monday, 7 is Sunday. */
  weekday: number;
  /** HH:mm in Kyiv. */
  startTime: string;
  durationMin: number;
  currency: Currency;
  startDate: string;
  endDate?: string;
  /** The last date up to which lessons have been created. */
  generatedUntil: string;
}

export interface Student {
  id: string;
  name: string;
  contact: string;
  /** Where lessons are held, for example a video call address. Optional. */
  link?: string;
  /** A chat (social network) address where lesson reminders are sent. Optional. */
  chatLink?: string;
  note: string;
  currency: Currency;
  pricing: Pricing;
  defaultDurationMin: number;
  archived: boolean;
  createdAt: Date;
}

export type Pricing = { type: 'perLesson'; amountMinor: number };
