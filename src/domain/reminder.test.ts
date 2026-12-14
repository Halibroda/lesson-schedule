import { describe, expect, it } from 'vitest';
import { buildReminder, DEFAULT_REMINDER, lessonTime, parseEmojis } from './reminder';

describe('buildReminder', () => {
  it('builds the default message', () => {
    const text = buildReminder({ ...DEFAULT_REMINDER, emojis: ['✌️'] }, '19:10');
    expect(text).toBe('Hello ✌️\nRemind you about the lesson today at 19:10');
  });
  it('picks an emoji for every spot separately', () => {
    const values = [0, 0.99];
    let i = 0;
    const text = buildReminder({ template: '{emoji} a {emoji}', emojis: ['A', 'B'] }, '', () => values[i++]!);
    expect(text).toBe('A a B');
  });
  it('leaves no gap when there are no emoji', () => {
    expect(buildReminder({ template: 'Hi {emoji}\nat {time}', emojis: [] }, '10:00')).toBe('Hi\nat 10:00');
  });
});

describe('parseEmojis', () => {
  it('keeps only emoji, once each', () => {
    expect(parseEmojis('✌️, 👋 abc 👋 😊')).toEqual(['✌️', '👋', '😊']);
  });
});

describe('lessonTime', () => {
  it('is the Kyiv time', () => {
    expect(lessonTime(new Date('2026-12-14T17:10:00Z'))).toBe('19:10');
  });
});
