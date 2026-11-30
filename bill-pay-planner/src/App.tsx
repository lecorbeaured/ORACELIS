import { useCallback, useEffect, useMemo, useState } from 'react';
import { todayISO } from './engine/dates';
import { buildPlan } from './engine/planner';
import { dueSoon } from './engine/reminders';
import { load, save } from './engine/storage';
import type { AppData } from './engine/types';
import { browserStore, notifyOnce } from './ui/browser';
import { BillsPage } from './ui/BillsPage';
import { Home } from './ui/Home';
import { PaychecksPage } from './ui/PaychecksPage';
import { SettingsPage } from './ui/SettingsPage';
import { Timeline } from './ui/Timeline';

type Tab = 'home' | 'timeline' | 'bills' | 'paychecks' | 'settings';
const TABS: Array<[Tab, string]> = [
  ['home', 'Home'],
  ['timeline', 'Timeline'],
  ['bills', 'Bills'],
  ['paychecks', 'Paychecks'],
  ['settings', 'Settings'],
];

const store = browserStore();

export default function App() {
  const [data, setDataState] = useState<AppData>(() => load(store));
  const [saveOk, setSaveOk] = useState(true);
  const [tab, setTab] = useState<Tab>('home');
  const [today, setToday] = useState(todayISO);

  const setData = useCallback((next: AppData) => {
    setDataState(next);
    setSaveOk(save(store, next));
  }, []);

  // Roll over to a new day if the tab is left open overnight.
  useEffect(() => {
    const refresh = () => setToday(todayISO());
    document.addEventListener('visibilitychange', refresh);
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.clearInterval(timer);
    };
  }, []);

  const plan = useMemo(() => buildPlan(data, today), [data, today]);
  const reminders = useMemo(() => dueSoon(plan, today, 7), [plan, today]);

  useEffect(() => {
    notifyOnce(
      store,
      today,
      reminders.filter((r) => r.daysLeft <= 3).map((r) => ({ key: r.item.due.key, text: r.text })),
    );
  }, [reminders, today]);

  const togglePaid = useCallback(
    (billId: string, dueDate: string) => {
      setData({
        ...data,
        bills: data.bills.map((b) =>
          b.id !== billId
            ? b
            : {
                ...b,
                paidDates: b.paidDates.includes(dueDate)
                  ? b.paidDates.filter((d) => d !== dueDate)
                  : [...b.paidDates, dueDate].sort(),
              },
        ),
      });
    },
    [data, setData],
  );

  return (
    <div className="app">
      <header className="topbar">
        <h1>Bill Pay Planner</h1>
        <nav className="tabs" aria-label="Sections">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              className={tab === id ? 'tab active' : 'tab'}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {!saveOk && (
        <div className="banner warn" role="alert">
          Your browser isn't letting this app save. Changes will be lost when you close the tab. Use
          Settings → Export backup to keep a copy.
        </div>
      )}

      <main>
        {tab === 'home' && (
          <Home plan={plan} reminders={reminders} today={today} data={data} onTogglePaid={togglePaid} goTo={setTab} setData={setData} />
        )}
        {tab === 'timeline' && <Timeline plan={plan} today={today} onTogglePaid={togglePaid} />}
        {tab === 'bills' && <BillsPage data={data} setData={setData} today={today} />}
        {tab === 'paychecks' && <PaychecksPage data={data} setData={setData} today={today} plan={plan} />}
        {tab === 'settings' && <SettingsPage data={data} setData={setData} plan={plan} today={today} />}
      </main>

      <footer className="disclaimer">
        Reminder and planning tool only. It never connects to a bank or makes payments. Your data stays
        in this browser. Check each creditor's actual due date and payment rules.
      </footer>
    </div>
  );
}
