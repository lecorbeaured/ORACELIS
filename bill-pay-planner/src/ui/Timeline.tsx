import { prettyDate } from '../engine/dates';
import type { Plan } from '../engine/planner';
import type { ISODate } from '../engine/types';
import { PeriodCard } from './Home';

export function Timeline({
  plan,
  today,
  onTogglePaid,
}: {
  plan: Plan;
  today: ISODate;
  onTogglePaid: (billId: string, dueDate: string) => void;
}) {
  return (
    <>
      <p className="muted intro">
        Every paycheck in your planning window, with the bills each one should cover. Money left over carries
        forward to the next paycheck.
      </p>
      {plan.warnings.map((w) => (
        <div key={w} className="banner warn" role="alert">{w}</div>
      ))}
      {plan.periods.map((p) => (
        <PeriodCard
          key={p.payday.key}
          title={p.payday.key === 'none' ? 'Before your first paycheck' : `${p.payday.name}: ${prettyDate(p.payday.date)}`}
          subtitle={p.isCurrent && p.payday.key !== 'none' ? 'Current paycheck' : undefined}
          period={p}
          today={today}
          onTogglePaid={onTogglePaid}
          empty="No bills assigned to this paycheck."
        />
      ))}
    </>
  );
}
