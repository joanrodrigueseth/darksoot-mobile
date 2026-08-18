import { getLang, localeTag } from '../i18n';

export function formatPhoneTime(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatPhoneDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat(localeTag(getLang()), {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
    }).format(date);
  } catch {
    return date.toDateString();
  }
}
