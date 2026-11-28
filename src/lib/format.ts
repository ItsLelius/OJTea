const dateFormatter = new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
const timeFormatter = new Intl.DateTimeFormat('en-PH', { hour: 'numeric', minute: '2-digit', hour12: true });
const hoursFormatter = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 2 });

export function localDate(value: Date = new Date()): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function localTime(value: Date = new Date()): string {
  return [value.getHours(), value.getMinutes(), value.getSeconds()]
    .map(part => String(part).padStart(2, '0')).join(':');
}

export function daysAgo(days: number, base = new Date()): string {
  const date = new Date(base);
  date.setDate(date.getDate() - days);
  return localDate(date);
}

export function formatDate(value: string): string {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
}

export function formatTime(value: string | null): string {
  if (!value) return '—';
  const date = new Date(/^\d{2}:\d{2}(:\d{2})?$/.test(value) ? `2000-01-01T${value}` : value);
  return Number.isNaN(date.getTime()) ? '—' : timeFormatter.format(date);
}

export function formatHours(hours: number): string {
  return hoursFormatter.format(hours);
}

export function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() ?? '').join('');
}

/** Display-only pluralization, with an override for irregular nouns. */
export function plural(n: number, singular: string, pluralForm = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}
