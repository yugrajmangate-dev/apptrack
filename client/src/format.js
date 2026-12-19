// Dates travel as ISO strings; the form uses yyyy-mm-dd and the list shows "20 Dec 2026".
export const toInputDate = (iso) => (iso ? iso.slice(0, 10) : '');
export const showDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export function daysLeft(iso, now = new Date()) {
  if (!iso) return null;
  const start = new Date(now.toDateString());
  return Math.round((new Date(iso) - start) / 86400000);
}
