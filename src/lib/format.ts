/** YYYY-MM-DD → ДД.ММ.РРРР */
export function formatDate(date: string): string {
  return date.split('-').reverse().join('.');
}

const weekdays = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

/** "вт, 08.12.2026, 14:00" */
export function formatDateTime(date: string, time: string): string {
  const weekday = weekdays[new Date(`${date}T00:00:00Z`).getUTCDay()];
  return `${weekday}, ${formatDate(date)}, ${time}`;
}
