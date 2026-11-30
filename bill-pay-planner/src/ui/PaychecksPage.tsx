import { useState } from 'react';
import { isValidISO, prettyDate } from '../engine/dates';
import { formatMoney, parseMoney } from '../engine/money';
import type { Plan } from '../engine/planner';
import type { AppData, ISODate, PayFrequency, Paycheck } from '../engine/types';
import { ordinal } from './BillsPage';
import { newId } from './browser';

function describeFreq(f: PayFrequency): string {
  const dayName = (d: number) => (d >= 31 ? 'last day' : ordinal(d));
  switch (f.kind) {
    case 'weekly':
      return 'Every week';
    case 'biweekly':
      return 'Every 2 weeks';
    case 'semimonthly':
      return `Twice a month (${dayName(f.day1)} and ${dayName(f.day2)})`;
    case 'monthly':
      return `Monthly on the ${dayName(f.day)}`;
  }
}

export function PaychecksPage({
  data,
  setData,
  today,
  plan,
}: {
  data: AppData;
  setData: (d: AppData) => void;
  today: ISODate;
  plan: Plan;
}) {
  const [editing, setEditing] = useState<Paycheck | 'new' | null>(data.paychecks.length === 0 ? 'new' : null);

  const savePaycheck = (p: Paycheck) => {
    const exists = data.paychecks.some((x) => x.id === p.id);
    setData({ ...data, paychecks: exists ? data.paychecks.map((x) => (x.id === p.id ? p : x)) : [...data.paychecks, p] });
    setEditing(null);
  };
  const remove = (p: Paycheck) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    setData({ ...data, paychecks: data.paychecks.filter((x) => x.id !== p.id) });
  };
  const nextFor = (id: string) => plan.periods.find((x) => x.payday.paycheckId === id && x.payday.date > today)?.payday.date;

  return (
    <>
      {editing ? (
        <PaycheckForm initial={editing === 'new' ? undefined : editing} today={today} onSave={savePaycheck} onCancel={() => setEditing(null)} />
      ) : (
        <p>
          <button className="btn" onClick={() => setEditing('new')}>+ Add a paycheck</button>
        </p>
      )}
      <section className="card">
        <h2>Your paychecks</h2>
        {data.paychecks.length === 0 ? (
          <p className="muted">No paychecks yet.</p>
        ) : (
          <ul className="list">
            {data.paychecks.map((p) => {
              const next = nextFor(p.id);
              return (
                <li key={p.id} className="list-row">
                  <div>
                    <div className="item-name">{p.name}</div>
                    <div className="muted">
                      {formatMoney(p.amount)} · {describeFreq(p.frequency)}
                      {next && <> · next {prettyDate(next)}</>}
                    </div>
                  </div>
                  <div className="row-actions">
                    <button className="btn small ghost" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}>Edit</button>
                    <button className="btn small ghost danger" onClick={() => remove(p)} aria-label={`Delete ${p.name}`}>Delete</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

type Kind = PayFrequency['kind'];

function PaycheckForm({
  initial,
  today,
  onSave,
  onCancel,
}: {
  initial?: Paycheck;
  today: ISODate;
  onSave: (p: Paycheck) => void;
  onCancel: () => void;
}) {
  const f = initial?.frequency;
  const [name, setName] = useState(initial?.name ?? 'Paycheck');
  const [amount, setAmount] = useState(initial ? (initial.amount / 100).toFixed(2) : '');
  const [kind, setKind] = useState<Kind>(f?.kind ?? 'biweekly');
  const [anchor, setAnchor] = useState(f && (f.kind === 'weekly' || f.kind === 'biweekly') ? f.anchor : today);
  const [day1, setDay1] = useState(String(f?.kind === 'semimonthly' ? f.day1 : 15));
  const [day2, setDay2] = useState(String(f?.kind === 'semimonthly' ? f.day2 : 31));
  const [day, setDay] = useState(String(f?.kind === 'monthly' ? f.day : 1));
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cents = parseMoney(amount);
    if (!name.trim()) return setError('Give the paycheck a name.');
    if (cents === null || cents === 0) return setError('Enter your take-home amount, like 1850 or 1850.25.');
    let frequency: PayFrequency;
    if (kind === 'weekly' || kind === 'biweekly') {
      if (!isValidISO(anchor)) return setError('Pick the date of a recent or upcoming payday.');
      frequency = { kind, anchor };
    } else if (kind === 'semimonthly') {
      const a = Number(day1);
      const b = Number(day2);
      if (a === b) return setError('Pick two different days.');
      frequency = { kind, day1: Math.min(a, b), day2: Math.max(a, b) };
    } else {
      frequency = { kind, day: Number(day) };
    }
    onSave({ id: initial?.id ?? newId(), name: name.trim().slice(0, 100), amount: cents, frequency });
  };

  const daySelect = (value: string, set: (v: string) => void, label: string) => (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
          <option key={d} value={d}>{d === 31 ? 'Last day of month' : ordinal(d)}</option>
        ))}
      </select>
    </label>
  );

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <h2>{initial ? `Edit ${initial.name}` : 'Add a paycheck'}</h2>
      <label>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
      </label>
      <label>
        Take-home amount
        <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0.00" autoFocus />
      </label>
      <label>
        How often are you paid?
        <select value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
          <option value="weekly">Every week</option>
          <option value="biweekly">Every 2 weeks</option>
          <option value="semimonthly">Twice a month</option>
          <option value="monthly">Once a month</option>
        </select>
      </label>
      {(kind === 'weekly' || kind === 'biweekly') && (
        <label>
          Date of any payday (your last one is fine)
          <input type="date" value={anchor} onChange={(e) => setAnchor(e.target.value)} />
        </label>
      )}
      {kind === 'semimonthly' && (
        <div className="two-col">
          {daySelect(day1, setDay1, 'First payday')}
          {daySelect(day2, setDay2, 'Second payday')}
        </div>
      )}
      {kind === 'monthly' && daySelect(day, setDay, 'Payday')}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row-actions">
        <button type="submit" className="btn">Save paycheck</button>
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
