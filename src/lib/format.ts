/** YYYY-MM-DD → DD/MM/YYYY */
export function formatDate(date: string): string {
  return date.split('-').reverse().join('/');
}

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Tue 08/12, 14:00" */
export function formatShortDateTime(date: string, time: string): string {
  const weekday = weekdays[new Date(`${date}T00:00:00Z`).getUTCDay()];
  return `${weekday} ${formatDate(date).slice(0, 5)}, ${time}`;
}
