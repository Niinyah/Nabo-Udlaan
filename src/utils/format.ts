const MONTHS = ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.', 'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.'];
const WEEKDAYS = ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'];

/** yyyy-mm-dd in local time */
export function toISODate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromISODate(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number) {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}

export function shortDate(s: string) {
  const d = fromISODate(s);
  return `${d.getDate()}. ${MONTHS[d.getMonth()]}`;
}

export function dateRange(start: string, end: string) {
  if (start === end) return shortDate(start);
  return `${shortDate(start)} – ${shortDate(end)}`;
}

export function weekday(d: Date) {
  return WEEKDAYS[d.getDay()];
}

export function daysBetween(start: string, end: string) {
  const ms = fromISODate(end).getTime() - fromISODate(start).getTime();
  return Math.round(ms / 86400000) + 1;
}

export function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return 'lige nu';
  if (min < 60) return `${min} min. siden`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} t. siden`;
  const days = Math.round(h / 24);
  if (days === 1) return 'i går';
  return `${days} dage siden`;
}

export function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}
