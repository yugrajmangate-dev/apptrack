import { Fragment, useState } from 'react';
import { STATUSES } from '../api.js';
import { daysLeft, showDate } from '../format.js';

function Deadline({ iso, status }) {
  const left = daysLeft(iso);
  const open = status === 'Saved' || status === 'Applied';
  const cls = left !== null && open && left <= 3 ? (left < 0 ? 'late' : 'urgent') : '';
  return <span className={cls}>{showDate(iso)}{open && left !== null && left < 0 ? ' (passed)' : ''}</span>;
}

export default function ApplicationList({ items, onEdit, onDelete, onStatus }) {
  const [openId, setOpenId] = useState(null);
  const [confirmId, setConfirmId] = useState(null); // two-step delete instead of a browser popup
  if (!items.length) return <p className="empty">No applications here yet. Add one to get started.</p>;

  return (
    <table className="list">
      <thead>
        <tr>
          <th>Company</th>
          <th>Role</th>
          <th>Status</th>
          <th>Applied</th>
          <th>Deadline</th>
          <th aria-label="Actions" />
        </tr>
      </thead>
      <tbody>
        {items.map((a) => (
          <Fragment key={a._id}>
            <tr>
              <td>
                <button className="link" onClick={() => setOpenId(openId === a._id ? null : a._id)}>{a.company}</button>
              </td>
              <td>{a.link ? <a href={a.link} target="_blank" rel="noreferrer">{a.role}</a> : a.role}</td>
              <td>
                <select className={`status s-${a.status.toLowerCase()}`} value={a.status} onChange={(e) => onStatus(a, e.target.value)}>
                  {STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </td>
              <td>{showDate(a.appliedOn)}</td>
              <td><Deadline iso={a.deadline} status={a.status} /></td>
              <td>
                <div className="row-actions">
                <button className="secondary" onClick={() => onEdit(a)}>Edit</button>
                {confirmId === a._id ? (
                  <>
                    <button className="danger" onClick={() => onDelete(a)}>Confirm delete</button>
                    <button className="secondary" onClick={() => setConfirmId(null)}>Keep</button>
                  </>
                ) : (
                  <button className="danger" onClick={() => setConfirmId(a._id)}>Delete</button>
                )}
                </div>
              </td>
            </tr>
            {openId === a._id && (
              <tr className="detail">
                <td colSpan={6}>
                  {a.notes && <p>{a.notes}</p>}
                  <p className="history">
                    History: {a.history.map((h) => `${h.status} (${showDate(h.at)})`).join(' → ')}
                  </p>
                </td>
              </tr>
            )}
          </Fragment>
        ))}
      </tbody>
    </table>
  );
}
