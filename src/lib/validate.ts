import type { Attendance, Intern } from '../types';
import { localDate } from './format';

export type FieldErrors = Record<string, string>;

export function validateRequired(value: string, label: string): string | null {
  return value.trim() ? null : `Enter ${label}.`;
}

export function validateEmail(value: string): string | null {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? null : 'Enter a valid email address.';
}

export function validateUrl(value: string): string | null {
  if (!value.trim()) return 'Enter a link.';
  if (/\s/.test(value) || !/^https?:\/\//i.test(value)) return 'Enter a full link that starts with http:// or https://, without spaces.';
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.') || !url.hostname.split('.').every(Boolean)) {
      return 'Enter a link with a valid website address.';
    }
    return null;
  } catch {
    return 'Enter a full link that starts with http:// or https://.';
  }
}

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && localDate(date) === value;
}

export function validateDate(value: string, mode: 'past-or-today' | 'today-or-future' | 'any' = 'any'): string | null {
  if (!isValidDate(value)) return 'Choose a valid date.';
  if (mode === 'past-or-today' && value > localDate()) return 'Choose today or an earlier date.';
  if (mode === 'today-or-future' && value < localDate()) return 'Choose today or a later date.';
  return null;
}

export function timeSeconds(time: string): number {
  if (!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time)) return NaN;
  const [h, m, s = 0] = time.split(':').map(Number);
  return h * 3600 + m * 60 + s;
}

export function calculateHours(timeIn: string, timeOut: string): number {
  const duration = timeSeconds(timeOut) - timeSeconds(timeIn);
  return Number.isFinite(duration) && duration > 0 ? duration / 3600 : 0;
}

export function validateAttendanceInterval(
  date: string, timeIn: string, timeOut: string | null,
  attendance: Attendance[], internId: string, excludeId?: string,
): string | null {
  const dateError = validateDate(date, 'past-or-today');
  if (dateError) return dateError;
  const start = timeSeconds(timeIn);
  const end = timeOut === null ? Infinity : timeSeconds(timeOut);
  if (!Number.isFinite(start) || (timeOut !== null && !Number.isFinite(end))) return 'Enter valid attendance times.';
  if (end <= start) return 'Time Out must be after Time In.';
  const now = Date.now();
  if (new Date(`${date}T${timeIn}`).getTime() > now || (timeOut !== null && new Date(`${date}T${timeOut}`).getTime() > now)) return 'Attendance cannot be recorded in the future.';
  const overlap = attendance.some(entry => {
    if (entry.id === excludeId || entry.internId !== internId || entry.date !== date || entry.status === 'rejected') return false;
    const otherStart = timeSeconds(entry.timeIn);
    const otherEnd = entry.timeOut === null ? Infinity : timeSeconds(entry.timeOut);
    return start < otherEnd && end > otherStart;
  });
  return overlap ? 'These times overlap with another attendance entry.' : null;
}

export function validateSubmission(data: { url: string; title: string; note: string }): FieldErrors {
  const errors: FieldErrors = {};
  const title = validateRequired(data.title, 'a submission title');
  const url = validateUrl(data.url);
  if (title) errors.title = title;
  if (url) errors.url = url;
  if (data.note.length > 300) errors.note = 'Keep your note to 300 characters or fewer.';
  return errors;
}

export function validateIntern(data: Omit<Intern, 'id'>, interns: Intern[], excludeId?: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!data.name.trim()) errors.name = 'Enter the intern’s full name.';
  if (!data.company.trim()) errors.company = 'Enter the company name.';
  const email = validateEmail(data.email);
  if (email) errors.email = email;
  else if (interns.some(i => i.id !== excludeId && i.email.toLowerCase() === data.email.trim().toLowerCase())) errors.email = 'This email is already registered.';
  if (!Number.isInteger(data.requiredHours) || data.requiredHours < 1 || data.requiredHours > 1000) errors.requiredHours = 'Enter a whole number from 1 to 1000.';
  const date = validateDate(data.startDate);
  if (date) errors.startDate = date;
  return errors;
}

export function firstError(errors: FieldErrors): string | null {
  return Object.values(errors)[0] ?? null;
}
