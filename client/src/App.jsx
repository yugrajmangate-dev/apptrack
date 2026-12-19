import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import Summary from './components/Summary.jsx';
import ApplicationForm from './components/ApplicationForm.jsx';
import ApplicationList from './components/ApplicationList.jsx';

export default function App() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filters, setFilters] = useState({ status: '', q: '', sort: 'deadline' });
  const [editing, setEditing] = useState(null); // null = closed, {} = new, object = existing
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const [list, sum] = await Promise.all([api.list(params), api.summary()]);
      setItems(list);
      setSummary(sum);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Wait a moment after typing in search before asking the server.
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  async function save(body) {
    if (editing?._id) await api.update(editing._id, body);
    else await api.create(body);
    setEditing(null);
    await load();
  }

  async function run(action) {
    try {
      await action();
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main>
      <header>
        <h1>AppTrack</h1>
        <p>Every internship application, its status and its deadline, in one place.</p>
      </header>

      {error && <p className="error banner">{error}</p>}
      <Summary summary={summary} activeStatus={filters.status} onPickStatus={(status) => setFilters({ ...filters, status })} />

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search company or role"
          value={filters.q}
          onChange={(e) => setFilters({ ...filters, q: e.target.value })}
        />
        <select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })} aria-label="Sort">
          <option value="deadline">Deadline first</option>
          <option value="newest">Newest first</option>
          <option value="company">Company A–Z</option>
        </select>
        <button onClick={() => setEditing({})}>+ Add application</button>
      </div>

      {editing && <ApplicationForm key={editing._id ?? 'new'} initial={editing._id ? editing : null} onSave={save} onCancel={() => setEditing(null)} />}

      {loading ? (
        <p className="empty">Loading…</p>
      ) : (
        <ApplicationList
          items={items}
          onEdit={setEditing}
          onDelete={(a) => run(() => api.remove(a._id))}
          onStatus={(a, status) => run(() => api.update(a._id, { status }))}
        />
      )}
    </main>
  );
}
