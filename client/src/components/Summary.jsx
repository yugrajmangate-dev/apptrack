import { STATUSES } from '../api.js';
import { daysLeft, showDate } from '../format.js';

export default function Summary({ summary, activeStatus, onPickStatus }) {
  if (!summary) return null;
  return (
    <section className="summary">
      <div className="counts">
        <button className={!activeStatus ? 'count active' : 'count'} onClick={() => onPickStatus('')}>
          <strong>{summary.total}</strong> All
        </button>
        {STATUSES.map((s) => (
          <button key={s} className={activeStatus === s ? 'count active' : 'count'} onClick={() => onPickStatus(s)}>
            <strong>{summary.counts[s]}</strong> {s}
          </button>
        ))}
      </div>
      {summary.dueSoon.length > 0 && (
        <div className="due-soon">
          <h3>Due in the next 7 days</h3>
          <ul>
            {summary.dueSoon.map((a) => (
              <li key={a._id}>
                {a.company}, {a.role}: {showDate(a.deadline)} ({daysLeft(a.deadline) === 0 ? 'today' : `${daysLeft(a.deadline)} days`})
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
