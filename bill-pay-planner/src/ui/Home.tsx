import { prettyDate, shortDate } from '../engine/dates';
import { formatMoney } from '../engine/money';
import type { PeriodPlan, Plan, PlanItem } from '../engine/planner';
import type { Reminder } from '../engine/reminders';
import { sampleData } from '../engine/sample';
import type { AppData, ISODate } from '../engine/types';
import { ItemRow, Money } from './ItemRow';

const order: Record<PlanItem['status'], number> = { overdue: 0, 'pay-now': 1, 'can-wait': 2, paid: 3 };
const sortItems = (xs: PlanItem[]) =>
  [...xs].sort((a, b) => order[a.status] - order[b.status] || a.due.dueDate.localeCompare(b.due.dueDate));

export function Home({
  plan,
  reminders,
  today,
  data,
  setData,
  onTogglePaid,
  goTo,
}: {
  plan: Plan;
  reminders: Reminder[];
  today: ISODate;
  data: AppData;
  setData: (d: AppData) => void;
  onTogglePaid: (billId: string, dueDate: string) => void;
  goTo: (tab: 'timeline' | 'bills' | 'paychecks') => void;
}) {
  if (data.bills.length === 0 && data.paychecks.length === 0) {
    return (
      <section className="card welcome">
        <h2>Welcome</h2>
        <p>
          Add your paychecks and bills, and this app will tell you what's due, when, how much, and which
          bills can wait until your next paycheck.
        </p>
        <div className="row-actions">
          <button className="btn" onClick={() => goTo('paychecks')}>Add a paycheck</button>
          <button className="btn" onClick={() => goTo('bills')}>Add a bill</button>
          <button className="btn ghost" onClick={() => setData(sampleData(today))}>Load sample data</button>
        </div>
      </section>
    );
  }

  const [currentPeriod, nextPeriod] = plan.periods;
  const noPaycheck = plan.current.key === 'none';

  return (
    <>
      <section className="card summary">
        {noPaycheck ? (
          <p className="lead">
            No paycheck yet.{' '}
            <button className="link" onClick={() => goTo('paychecks')}>Add your paycheck</button> so bills can
            be planned around it.
          </p>
        ) : (
          <p className="lead">
            You were paid <strong>{prettyDate(plan.current.date)}</strong> ({formatMoney(plan.current.amount)}).
            {plan.next ? (
              <>
                {' '}Next paycheck <strong>{prettyDate(plan.next.date)}</strong> ({formatMoney(plan.next.amount)}).
              </>
            ) : (
              ' No more paychecks in your planning window.'
            )}
          </p>
        )}
        <div className="stats">
          <Stat label="Pay from this paycheck" value={unpaidTotal(currentPeriod, ['overdue', 'pay-now'])} />
          {nextPeriod && <Stat label={`Can wait until ${shortDate(nextPeriod.payday.date)}`} value={unpaidTotal(nextPeriod, ['can-wait'])} />}
          <Stat label="Left after this paycheck's bills" value={currentPeriod.endBalance} signed />
        </div>
      </section>

      {plan.warnings.map((w) => (
        <div key={w} className="banner warn" role="alert">{w}</div>
      ))}

      {reminders.length > 0 && (
        <section className="card">
          <h2>Coming up in the next 7 days</h2>
          <ul className="reminders">
            {reminders.map((r) => (
              <li key={r.item.due.key} className={r.daysLeft < 0 ? 'neg' : r.daysLeft <= 2 ? 'soon' : undefined}>
                {r.text}
              </li>
            ))}
          </ul>
        </section>
      )}

      <PeriodCard
        title={noPaycheck ? 'Due before your first paycheck' : 'Pay from this paycheck'}
        subtitle={noPaycheck ? undefined : `${shortDate(currentPeriod.payday.date)} paycheck`}
        period={currentPeriod}
        today={today}
        onTogglePaid={onTogglePaid}
        empty="Nothing needs to come out of this paycheck."
      />

      {nextPeriod && (
        <PeriodCard
          title={`Can wait until ${prettyDate(nextPeriod.payday.date)}`}
          subtitle="These are due after your next paycheck arrives"
          period={nextPeriod}
          today={today}
          onTogglePaid={onTogglePaid}
          empty="Nothing is assigned to your next paycheck yet."
        />
      )}

      <p className="center">
        <button className="link" onClick={() => goTo('timeline')}>See all upcoming paychecks →</button>
      </p>
    </>
  );
}

function unpaidTotal(p: PeriodPlan | undefined, statuses: PlanItem['status'][]): number {
  if (!p) return 0;
  return p.items.filter((i) => statuses.includes(i.status)).reduce((s, i) => s + i.due.amount, 0);
}

function Stat({ label, value, signed }: { label: string; value: number; signed?: boolean }) {
  return (
    <div className="stat">
      <div className="stat-value"><Money cents={value} signed={signed} /></div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export function PeriodCard({
  title,
  subtitle,
  period,
  today,
  onTogglePaid,
  empty,
}: {
  title: string;
  subtitle?: string;
  period: PeriodPlan;
  today: ISODate;
  onTogglePaid: (billId: string, dueDate: string) => void;
  empty: string;
}) {
  return (
    <section className="card period">
      <div className="period-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="muted">{subtitle}</p>}
        </div>
      </div>
      {period.items.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul className="items">
          {sortItems(period.items).map((it) => (
            <ItemRow key={it.due.key} item={it} today={today} onTogglePaid={onTogglePaid} waitDate={period.payday.date} />
          ))}
        </ul>
      )}
      <PeriodTotals period={period} />
    </section>
  );
}

export function PeriodTotals({ period }: { period: PeriodPlan }) {
  return (
    <dl className="totals">
      <div><dt>Paycheck</dt><dd>{formatMoney(period.payday.amount)}</dd></div>
      {period.carryIn !== 0 && (
        <div><dt>Left from earlier</dt><dd><Money cents={period.carryIn} signed /></dd></div>
      )}
      <div><dt>Bills</dt><dd>−{formatMoney(period.billsTotal)}</dd></div>
      <div className="total-end"><dt>Left over</dt><dd><Money cents={period.endBalance} signed /></dd></div>
    </dl>
  );
}
