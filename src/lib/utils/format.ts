import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";
import { id } from "date-fns/locale";

export const DATE_FORMAT = "dd/MM/yyyy";
export const DATETIME_FORMAT = "dd/MM/yyyy HH:mm";

export function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return isValid(value) ? value : null;
  if (typeof value === "string") {
    const d = parseISO(value);
    if (isValid(d)) return d;
    const d2 = new Date(value);
    return isValid(d2) ? d2 : null;
  }
  if (typeof value === "number") {
    const d = new Date(value);
    return isValid(d) ? d : null;
  }
  // Firebase Timestamp-like
  if (typeof value === "object" && value !== null && "toDate" in value && typeof (value as any).toDate === "function") {
    const d = (value as any).toDate();
    return d instanceof Date && isValid(d) ? d : null;
  }
  return null;
}

export function formatDate(value: unknown, fmt = DATE_FORMAT): string {
  const date = toDate(value);
  if (!date) return "-";
  return format(date, fmt, { locale: id });
}

export function formatDateTime(value: unknown): string {
  return formatDate(value, DATETIME_FORMAT);
}

export function formatRelative(value: unknown): string {
  const date = toDate(value);
  if (!date) return "-";
  return formatDistanceToNow(date, { addSuffix: true, locale: id });
}

export function pad(n: number, length: number): string {
  return String(n).padStart(length, "0");
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function uid(prefix = ""): string {
  const id = Math.random().toString(36).slice(2, 9);
  return prefix ? `${prefix}-${id}` : id;
}

export function formatCountdown(deadlineIso: string): { text: string; isOverdue: boolean; remainingMs: number } {
  const now = Date.now();
  const end = new Date(deadlineIso).getTime();
  const diff = end - now;
  const abs = Math.abs(diff);
  const days = Math.floor(abs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((abs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const mins = Math.floor((abs % (1000 * 60 * 60)) / (1000 * 60));

  if (diff >= 0) {
    if (days > 0) return { text: `${days} hari ${hours} jam lagi`, isOverdue: false, remainingMs: diff };
    if (hours > 0) return { text: `${hours} jam ${mins} menit lagi`, isOverdue: false, remainingMs: diff };
    return { text: `${mins} menit lagi`, isOverdue: false, remainingMs: diff };
  }
  if (days > 0) return { text: `Terlambat ${days} hari ${hours} jam`, isOverdue: true, remainingMs: diff };
  if (hours > 0) return { text: `Terlambat ${hours} jam ${mins} menit`, isOverdue: true, remainingMs: diff };
  return { text: `Terlambat ${mins} menit`, isOverdue: true, remainingMs: diff };
}
