# Bill Pay Planner

A personal bill **reminder** app. It shows what's due, when, and how much, and tells you which bills
can wait for your **next** paycheck instead of being paid out of the current one.

It never connects to a bank and never makes payments. You type in your bills and paychecks, and
everything is saved only in your browser (use **Settings → Export backup** to keep a copy).

## Run it

```bash
cd bill-pay-planner
npm install
npm run dev        # http://localhost:5173
npm test           # engine unit tests
npm run build      # production build in dist/ (static files, host anywhere)
```

## How bills are assigned to paychecks

Example: you were paid **Nov 29**, Capital One is due **Dec 17**, and your next check is **Dec 13**.
Dec 13 comes before Dec 17, so the app says: *Capital One can wait. Pay it from your Dec 13 paycheck.*

The rules:

1. **Pay-by date** = due date minus *pay-ahead days* (Settings, default 2), which gives an online
   payment time to go through.
2. Each bill is paid from the **latest paycheck that arrives on or before its pay-by date**.
   If that's a future paycheck, the bill is marked **Can wait**. If no future paycheck arrives in
   time, it's **Pay now**.
3. **Always pay right away** bills are never pushed back. They're paid from the first paycheck after
   their previous due date (for example, January rent comes out of the first December paycheck).
4. **Money check.** If a later paycheck can't cover everything assigned to it, bills move back to the
   nearest earlier paycheck that has room, soonest-due first. Paying earlier is always on time.
5. **Leftovers carry forward.** Money left from one paycheck stays in your account for the next.
   You only get a "short by $X" warning when the running total really goes negative.
6. Tracking starts at your **current paycheck**. Bills due before it count as handled by the previous
   check, so a new user doesn't see months of "overdue" bills. Unpaid bills due since your last
   paycheck show as **Overdue**.
7. **Weekend paydays** count as the Friday before (can be turned off). A bill due on the 31st is due
   on the last day of shorter months.

## Reminders

- **Home** lists bills that are overdue or due in the next 7 days.
- **Settings → Add due dates to my calendar** downloads an `.ics` file with an alert 2 days before
  each unpaid bill (Google Calendar, Apple Calendar and Outlook). Download it again after changes.
- Optional browser notifications for bills due within 3 days, shown while the app is open.

## Code layout

```
src/engine/   pure TypeScript, no UI. All logic is here and unit-tested
  dates.ts      calendar-date helpers (no timezones), month-end clamping, weekend rule
  money.ts      integer-cents parsing/formatting
  schedule.ts   turns bill/paycheck rules into actual dates
  planner.ts    assigns bills to paychecks, money check, carry-forward, warnings
  storage.ts    localStorage load/save, validated backup import/export
  reminders.ts  "due soon" list and .ics calendar export
  sample.ts     demo data
src/ui/       React screens (Home, Timeline, Bills, Paychecks, Settings)
```

Money is always stored as whole cents, and dates as `YYYY-MM-DD` calendar dates.

*Planning guidance only, not financial advice. Check each creditor's actual due date and payment rules.*
