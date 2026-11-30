import { daysBetween, prettyDate, shortDate } from '../engine/dates';
import { formatMoney } from '../engine/money';
import type { PlanItem } from '../engine/planner';
import { whenText } from '../engine/reminders';
import type { ISODate } from '../engine/types';

const BADGE: Record<PlanItem['status'], string> = {
  'pay-now': 'Pay now',
  'can-wait': 'Can wait',
  overdue: 'Overdue',
  paid: 'Paid',
};

export function ItemRow({
  item,
  today,
  onTogglePaid,
  waitDate,
}: {
  item: PlanItem;
  today: ISODate;
  onTogglePaid: (billId: string, dueDate: string) => void;
  /** Payday date to show on a "can wait" badge. */
  waitDate?: ISODate;
}) {
  const { due } = item;
  const daysLeft = daysBetween(today, due.dueDate);
  const badge = item.status === 'can-wait' && waitDate ? `Pay ${shortDate(waitDate)}` : BADGE[item.status];
  return (
    <li className={`item status-${item.status}`}>
      <div className="item-main">
        <div className="item-top">
          <span className="item-name">{due.name}</span>
          <span className="item-amount">
            {formatMoney(due.amount)}
            {due.estimated && <span className="est" title="Estimated amount"> est.</span>}
          </span>
        </div>
        <div className="item-meta">
          <span>
            Due {prettyDate(due.dueDate)}
            {item.status !== 'paid' && <> · {whenText(daysLeft).replace(/^is /, '')}</>}
          </span>
          <span className={`badge badge-${item.status}`}>{badge}</span>
        </div>
        {item.status !== 'paid' && <div className="item-reason">{item.reason}</div>}
      </div>
      <button
        className={item.status === 'paid' ? 'btn small ghost' : 'btn small'}
        onClick={() => onTogglePaid(due.billId, due.dueDate)}
        aria-label={item.status === 'paid' ? `Mark ${due.name} unpaid` : `Mark ${due.name} paid`}
      >
        {item.status === 'paid' ? 'Undo' : 'Mark paid'}
      </button>
    </li>
  );
}

export function Money({ cents, signed }: { cents: number; signed?: boolean }) {
  return <span className={signed && cents < 0 ? 'neg' : undefined}>{formatMoney(cents)}</span>;
}
