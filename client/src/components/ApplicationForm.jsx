import { useState } from 'react';
import { ApiError, STATUSES } from '../api.js';
import { toInputDate } from '../format.js';

const EMPTY = { company: '', role: '', link: '', status: 'Saved', appliedOn: '', deadline: '', followUpOn: '', notes: '' };

/** Used for both adding and editing. `initial` is an existing application when editing. */
export default function ApplicationForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(() =>
    initial
      ? {
          ...EMPTY,
          ...initial,
          appliedOn: toInputDate(initial.appliedOn),
          deadline: toInputDate(initial.deadline),
          followUpOn: toInputDate(initial.followUpOn),
        }
      : EMPTY,
  );
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    // Quick checks here save a round trip; the server checks everything again.
    const local = {};
    if (!form.company.trim()) local.company = 'Company is required';
    if (!form.role.trim()) local.role = 'Role is required';
    setErrors(local);
    if (Object.keys(local).length) return;

    setSaving(true);
    setMessage('');
    try {
      const body = {
        ...form,
        appliedOn: form.appliedOn || null,
        deadline: form.deadline || null,
        followUpOn: form.followUpOn || null,
      };
      for (const key of ['_id', 'history', 'createdAt', 'updatedAt', '__v']) delete body[key];
      await onSave(body);
    } catch (err) {
      setErrors(err instanceof ApiError ? err.fields : {});
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  const field = (name, label, input) => (
    <label className={errors[name] ? 'field invalid' : 'field'}>
      <span>{label}</span>
      {input}
      {errors[name] && <small>{errors[name]}</small>}
    </label>
  );

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <h2>{initial ? 'Edit application' : 'Add application'}</h2>
      {message && <p className="error">{message}</p>}
      <div className="grid">
        {field('company', 'Company *', <input value={form.company} onChange={set('company')} autoFocus />)}
        {field('role', 'Role *', <input value={form.role} onChange={set('role')} />)}
        {field('link', 'Job link', <input value={form.link} onChange={set('link')} placeholder="https://" />)}
        {field(
          'status',
          'Status',
          <select value={form.status} onChange={set('status')}>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>,
        )}
        {field('appliedOn', 'Applied on', <input type="date" value={form.appliedOn} onChange={set('appliedOn')} />)}
        {field('deadline', 'Deadline', <input type="date" value={form.deadline} onChange={set('deadline')} />)}
        {field('followUpOn', 'Follow up on', <input type="date" value={form.followUpOn} onChange={set('followUpOn')} />)}
      </div>
      {field('notes', 'Notes', <textarea rows={3} value={form.notes} onChange={set('notes')} />)}
      <div className="actions">
        <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
