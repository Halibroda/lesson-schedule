/** YYYY-MM-DD → ДД.ММ.РРРР */
export function formatDate(date: string): string {
  return date.split('-').reverse().join('.');
}
