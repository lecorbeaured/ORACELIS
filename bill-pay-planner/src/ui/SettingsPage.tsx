import { useRef, useState } from 'react';
import type { Plan } from '../engine/planner';
import { buildICS } from '../engine/reminders';
import { sampleData } from '../engine/sample';
import { emptyData, exportJSON, parseData } from '../engine/storage';
import type { AppData, ISODate, Settings } from '../engine/types';
import { downloadFile, notificationsSupported, utcStamp } from './browser';

export function SettingsPage({
  data,
  setData,
  plan,
  today,
}: {
  data: AppData;
  setData: (d: AppData) => void;
  plan: Plan;
  today: ISODate;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [perm, setPerm] = useState(notificationsSupported() ? Notification.permission : 'unsupported');

  const set = (patch: Partial<Settings>) => setData({ ...data, settings: { ...data.settings, ...patch } });

  const onImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const next = parseData(await file.text());
      if (!window.confirm(`Replace your current data with this backup (${next.bills.length} bills, ${next.paychecks.length} paychecks)?`)) return;
      setData(next);
      setMsg({ kind: 'ok', text: 'Backup restored.' });
    } catch (err) {
      setMsg({ kind: 'error', text: err instanceof Error ? err.message : 'Could not read that file.' });
    }
  };

  const enableNotifications = async () => {
    const result = await Notification.requestPermission();
    setPerm(result);
  };

  return (
    <>
      <section className="card form">
        <h2>Planning</h2>
        <label>
          Pay-ahead days
          <select value={data.settings.payAheadDays} onChange={(e) => set({ payAheadDays: Number(e.target.value) })}>
            {[0, 1, 2, 3, 4, 5, 7].map((n) => (
              <option key={n} value={n}>{n === 0 ? '0 (pay on the due date)' : `${n} day${n > 1 ? 's' : ''} before`}</option>
            ))}
          </select>
          <span className="hint">
            How many days before the due date you want to pay, so the payment has time to go through. A bill only
            waits for the next paycheck if that paycheck arrives at least this many days before it's due.
          </span>
        </label>
        <label>
          Plan ahead
          <select value={data.settings.planningDays} onChange={(e) => set({ planningDays: Number(e.target.value) })}>
            {[30, 45, 60, 90, 120].map((n) => (
              <option key={n} value={n}>{n} days</option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={data.settings.weekendToFriday} onChange={(e) => set({ weekendToFriday: e.target.checked })} />
          If payday falls on a weekend, I get paid the Friday before
        </label>
      </section>

      <section className="card">
        <h2>Reminders</h2>
        <p>
          <button className="btn" onClick={() => downloadFile('bills-due.ics', buildICS(plan, utcStamp()), 'text/calendar')}>
            Add due dates to my calendar (.ics)
          </button>
        </p>
        <p className="hint">
          Opens in Google Calendar, Apple Calendar, or Outlook, with an alert 2 days before each bill. Download it again
          after you change bills.
        </p>
        {perm === 'unsupported' ? (
          <p className="hint">This browser doesn't support notifications.</p>
        ) : perm === 'granted' ? (
          <p className="hint">Browser notifications are on. You'll get one for bills due within 3 days while this app is open.</p>
        ) : perm === 'denied' ? (
          <p className="hint">Notifications are blocked for this site. You can allow them in your browser's site settings.</p>
        ) : (
          <p>
            <button className="btn ghost" onClick={enableNotifications}>Turn on browser notifications</button>
          </p>
        )}
      </section>

      <section className="card">
        <h2>Your data</h2>
        <p className="hint">Everything is saved only in this browser on this device. Export a backup to keep it safe or move it.</p>
        <div className="row-actions">
          <button className="btn" onClick={() => downloadFile(`bill-pay-planner-${today}.json`, exportJSON(data), 'application/json')}>
            Export backup
          </button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>Import backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
          <button
            className="btn ghost"
            onClick={() => window.confirm('Replace your data with sample data?') && setData(sampleData(today))}
          >
            Load sample data
          </button>
          <button
            className="btn ghost danger"
            onClick={() => window.confirm('Delete all bills and paychecks? This cannot be undone.') && setData(emptyData())}
          >
            Delete everything
          </button>
        </div>
        {msg && <p className={msg.kind === 'error' ? 'error' : 'ok'} role="status">{msg.text}</p>}
      </section>
    </>
  );
}
