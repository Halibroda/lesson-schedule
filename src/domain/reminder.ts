import { DateTime } from 'luxon';
import { ZONE } from './dates';

/** Where the message has an emoji that is picked at random each time it is sent. */
export const EMOJI_SPOT = '{emoji}';
/** Where the lesson start time (HH:mm, Kyiv) goes. */
export const TIME_SPOT = '{time}';

export interface ReminderSettings {
  template: string;
  /** The base the random emoji are taken from. */
  emojis: string[];
}

export const DEFAULT_REMINDER: ReminderSettings = {
  template: `Hello ${EMOJI_SPOT}\nRemind you about the lesson today at ${TIME_SPOT}`,
  emojis: ['✌️', '👋', '😊', '🙂', '🌟'],
};

export const MAX_TEMPLATE_LENGTH = 1000;
export const MAX_EMOJIS = 50;

/** Single emoji (grapheme clusters) found in free text; letters, spaces and commas are dropped. */
export function parseEmojis(text: string): string[] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  const found = new Set<string>();
  for (const { segment } of segmenter.segment(text)) {
    if (/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(segment)) found.add(segment);
  }
  return [...found].slice(0, MAX_EMOJIS);
}

/** The text of a lesson start in Kyiv, HH:mm. */
export function lessonTime(startAt: Date): string {
  return DateTime.fromJSDate(startAt, { zone: ZONE }).toFormat('HH:mm');
}

/** Fills the spots of the template. Every emoji spot picks its own emoji. */
export function buildReminder(
  settings: ReminderSettings,
  time: string,
  random: () => number = Math.random,
): string {
  const { emojis } = settings;
  return settings.template
    .split(EMOJI_SPOT)
    .reduce((text, part, index) => {
      if (index === 0) return part;
      const emoji = emojis.length ? emojis[Math.floor(random() * emojis.length)]! : '';
      return text + emoji + part;
    }, '')
    .split(TIME_SPOT)
    .join(time)
    .replace(/[ \t]+$/gm, '');
}
