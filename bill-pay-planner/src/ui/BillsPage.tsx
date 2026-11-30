import { useState } from 'react';
import { isValidISO, prettyDate } from '../engine/dates';
import { formatMoney, parseMoney } from '../engine/money';
import type { AppData, Bill, DueRule, ISODate } from '../engine/types';
import { newId } from './browser';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function describeRule(r: DueRule): string {
  switch (r.kind) {
    case 'monthly':
      return r.day >= 31 ? 'Monthly, last day of the month' : `Monthly on the ${ordinal(r.day)}`;
    case 'everyNWeeks':
      return r.weeks === 1 ? `Weekly from ${prettyDate(r.anchor)}` : `Every ${r.weeks} weeks from ${prettyDate(r.anchor)}`;
    case 'yearly':
      return `Yearly on ${MONTHS[r.month - 1]} ${r.day}`;
    case 'once':
      return `One time, ${prettyDate(r.date)}`;
  }
}

export function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
  return `${n}${s}`;
}

export function BillsPage({ data, setData, today }: { data: AppData; setData: (d: AppData) => void; today: ISODate }) {
  const [editing, setEditing] = useState<Bill | 'new' | null>(data.bills.length === 0 ? 'new' : null);

  const saveBill = (b: Bill) => {
    const exists = data.bills.some((x) => x.id === b.id);
    setData({ ...data, bills: exists ? data.bills.map((x) => (x.id === b.id ? b : x)) : [...data.bills, b] });
    setEditing(null);
  };
  const remove = (b: Bill) => {
    if (!window.confirm(`Delete "${b.name}"?`)) return;
    setData({ ...data, bills: data.bills.filter((x) => x.id !== b.id) });
  };

  return (
    <>
      {editing ? (
        <BillForm
          initial={editing === 'new' ? undefined : editing}
          today={today}
          onSave={saveBill}
          onCancel={() => setEditing(null)}
        />
      ) : (
        <p>
          <button className="btn" onClick={() => setEditing('new')}>+ Add a bill</button>
        </p>
      )}
      <section className="card">
        <h2>Your bills</h2>
        {data.bills.length === 0 ? (
          <p className="muted">No bills yet.</p>
        ) : (
          <ul className="list">
            {[...data.bills]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((b) => (
                <li key={b.id} className="list-row">
                  <div>
                    <div className="item-name">
                      {b.name}{' '}
                      {b.payRightAway && <span className="badge badge-pay-now">Pay right away</span>}
                    </div>
                    <div className="muted">
                      {formatMoney(b.amount)}
                      {b.estimated && ' (estimated)'} · {describeRule(b.dueRule)}
                    </div>
                  </div>
                  <div className="row-actions">
                    <button className="btn small ghost" onClick={() => setEditing(b)} aria-label={`Edit ${b.name}`}>Edit</button>
                    <button className="btn small ghost danger" onClick={() => remove(b)} aria-label={`Delete ${b.name}`}>Delete</button>
                  </div>
                </li>
              ))}
          </ul>
        )}
      </section>
    </>
  );
}

type RuleKind = DueRule['kind'];

function BillForm({
  initial,
  today,
  onSave,
  onCancel,
}: {
  initial?: Bill;
  today: ISODate;
  onSave: (b: Bill) => void;
  onCancel: () => void;
}) {
  const r = initial?.dueRule;
  const [name, setName] = useState(initial?.name ?? '');
  const [amount, setAmount] = useState(initial ? (initial.amount / 100).toFixed(2) : '');
  const [estimated, setEstimated] = useState(initial?.estimated ?? false);
  const [payRightAway, setPayRightAway] = useState(initial?.payRightAway ?? false);
  const [kind, setKind] = useState<RuleKind>(r?.kind ?? 'monthly');
  const [day, setDay] = useState(String(r?.kind === 'monthly' ? r.day : 1));
  const [weeks, setWeeks] = useState(String(r?.kind === 'everyNWeeks' ? r.weeks : 4));
  const [date, setDate] = useState(
    r?.kind === 'everyNWeeks' ? r.anchor : r?.kind === 'once' ? r.date : r?.kind === 'yearly' ? yearlyToDate(r.month, r.day, today) : today,
  );
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cents = parseMoney(amount);
    if (!name.trim()) return setError('Give the bill a name.');
    if (cents === null) return setError('Enter the amount like 125 or 125.50.');
    let rule: DueRule;
    if (kind === 'monthly') {
      const d = Number(day);
      if (!Number.isInteger(d) || d < 1 || d > 31) return setError('Pick a day of the month from 1 to 31.');
      rule = { kind, day: d };
    } else {
      if (!isValidISO(date)) return setError('Pick a valid date.');
      if (kind === 'everyNWeeks') {
        const w = Number(weeks);
        if (!Number.isInteger(w) || w < 1 || w > 52) return setError('Weeks must be between 1 and 52.');
        rule = { kind, weeks: w, anchor: date };
      } else if (kind === 'yearly') {
        const [, m, d] = date.split('-').map(Number);
        rule = { kind, month: m, day: d };
      } else {
        rule = { kind: 'once', date };
      }
    }
    onSave({
      id: initial?.id ?? newId(),
      name: name.trim().slice(0, 100),
      amount: cents,
      estimated,
      payRightAway,
      dueRule: rule,
      paidDates: initial?.paidDates ?? [],
    });
  };

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <h2>{initial ? `Edit ${initial.name}` : 'Add a bill'}</h2>
      <label>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Capital One" autoFocus maxLength={100} />
      </label>
      <label>
        Amount
        <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0.00" />
      </label>
      <label className="check">
        <input type="checkbox" checked={estimated} onChange={(e) => setEstimated(e.target.checked)} />
        Amount changes each time (estimate)
      </label>
      <label>
        How often is it due?
        <select value={kind} onChange={(e) => setKind(e.target.value as RuleKind)}>
          <option value="monthly">Every month</option>
          <option value="everyNWeeks">Every few weeks</option>
          <option value="yearly">Once a year</option>
          <option value="once">Just once</option>
        </select>
      </label>
      {kind === 'monthly' && (
        <label>
          Day of the month it's due
          <select value={day} onChange={(e) => setDay(e.target.value)}>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>{d === 31 ? '31st / last day' : ordinal(d)}</option>
            ))}
          </select>
        </label>
      )}
      {kind === 'everyNWeeks' && (
        <label>
          Every how many weeks?
          <input value={weeks} onChange={(e) => setWeeks(e.target.value)} inputMode="numeric" />
        </label>
      )}
      {kind !== 'monthly' && (
        <label>
          {kind === 'everyNWeeks' ? 'One of its due dates' : kind === 'yearly' ? 'Due date (the year is ignored)' : 'Due date'}
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      )}
      <label className="check">
        <input type="checkbox" checked={payRightAway} onChange={(e) => setPayRightAway(e.target.checked)} />
        Always pay this right away (never suggest waiting)
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row-actions">
        <button type="submit" className="btn">Save bill</button>
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function yearlyToDate(month: number, day: number, today: ISODate): ISODate {
  return `${today.slice(0, 4)}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
