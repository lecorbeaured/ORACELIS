import type { KV } from '../engine/storage';

/** localStorage, or null if the browser blocks it (private mode, disabled site data...). */
export function browserStore(): KV | null {
  try {
    const s = window.localStorage;
    const probe = '__bpp_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export function newId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function downloadFile(filename: string, contents: string, type: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function utcStamp(d = new Date()): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

// ---------- Browser notifications (only while the app is open) ----------

const NOTIFIED_KEY = 'bill-pay-planner:notified';

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/** Show each reminder at most once per day. */
export function notifyOnce(store: KV | null, today: string, reminders: Array<{ key: string; text: string }>): void {
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  let shown: Record<string, string> = {};
  try {
    shown = JSON.parse(store?.getItem(NOTIFIED_KEY) ?? '{}');
  } catch {
    shown = {};
  }
  for (const r of reminders) {
    if (shown[r.key] === today) continue;
    try {
      new Notification('Bill reminder', { body: r.text, tag: r.key });
    } catch {
      return; // some mobile browsers only allow notifications from a service worker
    }
    shown[r.key] = today;
  }
  try {
    store?.setItem(NOTIFIED_KEY, JSON.stringify(shown));
  } catch {
    /* ignore */
  }
}
