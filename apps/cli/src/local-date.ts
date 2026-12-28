/**
 * The calendar date (`YYYY-MM-DD`) that `now` falls on in the computer's own
 * timezone. Use this for "today"; core's `toISODate` reads the UTC date, which
 * in Seoul is still yesterday until 09:00.
 */
export function localISODate(now: Date): string {
  const year = String(now.getFullYear()).padStart(4, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
