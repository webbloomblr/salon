import { useCallback, useEffect, useState } from 'react';
import { LogOut, MessageCircle } from 'lucide-react';
import { site, slotLabel } from '../../shared/site.js';
import { todayInBangalore } from '../../shared/validation.js';
import { api } from './api.js';
import { Brand, Field, SectionHeading, WhatsApp } from './ui.jsx';

function Booking({ booking, onChange }) {
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(booking.date);
  const [slot, setSlot] = useState(booking.slot);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function update(action) {
    if (action === 'cancel' && !window.confirm('Cancel this booking and release its time slot?')) return;
    setError('');
    setBusy(true);
    try {
      await onChange(booking.id, { action, date, slot });
      setEditing(false);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <article className="admin-card">
    <div className="admin-card-top">
      <h3>#{booking.id} · {booking.name}</h3><span className="status-pill">{booking.status}</span>
    </div>
    <p>{site.services.find(({ id }) => id === booking.service)?.name || booking.service} · {booking.people} {booking.people === 1 ? 'person' : 'people'}</p>
    <p>{booking.date} · {slotLabel(booking.slot)} IST</p>
    <address>{site.locations.find(({ id }) => id === booking.location)?.name || booking.location} · {booking.address}</address>
    <p className="muted">{booking.phone}{booking.email && ' · ' + booking.email}</p>
    {booking.notes && <p className="muted">{booking.notes}</p>}
    <div className="admin-actions">
      {booking.status === 'pending' && <button className="button button-primary" type="button" disabled={busy} onClick={() => update('confirm')}>Confirm booking</button>}
      {booking.status !== 'cancelled' && <>
        <button className="button button-outline" type="button" disabled={busy} aria-expanded={editing} onClick={() => setEditing(!editing)}>Reschedule</button>
        <button className="button button-outline" type="button" disabled={busy} onClick={() => update('cancel')}>Cancel booking</button>
      </>}
      <a className="text-link" href={booking.whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} />Message customer</a>
    </div>
    {editing && <form className="admin-reschedule" onSubmit={(event) => { event.preventDefault(); void update('reschedule'); }}>
      <Field label="New date"><input type="date" min={todayInBangalore()} value={date} onChange={(event) => setDate(event.target.value)} required /></Field>
      <Field label="New time (IST)"><select value={slot} onChange={(event) => setSlot(event.target.value)} required>
        <option value="">Choose a time</option>{site.slots.map((time) => <option value={time} key={time}>{slotLabel(time)}</option>)}
      </select></Field>
      <button type="submit" className="button button-primary field-full" disabled={busy}>Save new time</button>
    </form>}
    {error && <p role="alert" className="notice error">{error}</p>}
  </article>;
}

function Login({ onLogin }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { token } = await api('/admin/login', { method: 'POST', body: { password } });
      onLogin(token);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return <div className="admin-login">
    <SectionHeading label="Hills Boy Cut" title="Owner" italic="sign-in." />
    <form onSubmit={submit} className="form-card">
      <Field label="Password"><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></Field>
      {error && <p role="alert" className="notice error">{error}</p>}
      <button className="button button-primary form-submit" disabled={busy} type="submit">{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  </div>;
}

function Dashboard({ token, onLogout }) {
  const [tab, setTab] = useState('bookings');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [status, setStatus] = useState(null);
  const [notice, setNotice] = useState('');
  const key = tab + ':' + page + ':' + revision;
  const response = status?.key === key ? status : null;
  const checkSession = useCallback((failure) => {
    if (failure.status === 401) onLogout();
  }, [onLogout]);

  useEffect(() => {
    const controller = new AbortController();
    api('/admin/' + tab + '?page=' + page, { token, signal: controller.signal })
      .then((data) => setStatus({ key, data }))
      .catch((failure) => {
        if (controller.signal.aborted) return;
        setStatus({ key, error: failure.message });
        checkSession(failure);
      });
    return () => controller.abort();
  }, [checkSession, key, page, tab, token]);

  async function update(id, body) {
    try {
      const result = await api('/admin/bookings/' + id, { token, method: 'PATCH', body });
      setNotice(result.message);
      setRevision((value) => value + 1);
    } catch (error) {
      checkSession(error);
      throw error;
    }
  }

  return <>
    <SectionHeading label="Hills Boy Cut" title="Owner" italic="dashboard." />
    <div className="admin-tabs" aria-label="Dashboard sections">
      {['bookings', 'messages'].map((label) => <button className={'button ' + (tab === label ? 'button-primary' : 'button-outline')}
        key={label} type="button" aria-pressed={tab === label} onClick={() => { setTab(label); setPage(1); setNotice(''); }}>
        {label === 'bookings' ? 'Bookings' : 'Messages'}
      </button>)}
      <button className="button button-outline" type="button" onClick={() => setRevision((value) => value + 1)}>Refresh</button>
    </div>
    {notice && <p role="status" className="notice success mb-4">{notice}</p>}
    {!response && <p role="status">Loading {tab}…</p>}
    {response?.error && <p role="alert" className="notice error">{response.error}</p>}
    {response?.data && <>
      <div className="admin-list">
        {!response.data.items.length && <p>No {tab} to show.</p>}
        {response.data.items.map((item) => tab === 'bookings'
          ? <Booking key={item.id} booking={item} onChange={update} />
          : <article className="admin-card" key={item.id}>
            <div className="admin-card-top"><h3>{item.name}</h3><time className="muted">{item.created_at} UTC</time></div>
            <a className="text-link" href={'tel:' + item.phone}>{item.phone}</a><p>{item.message}</p>
          </article>)}
      </div>
      {(page > 1 || response.data.more) && <div className="pagination">
        <button className="button button-outline" type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page}</span>
        <button className="button button-outline" type="button" disabled={!response.data.more} onClick={() => setPage(page + 1)}>Next</button>
      </div>}
    </>}
  </>;
}

export default function Admin() {
  const [token, setToken] = useState('');
  const onLogout = useCallback(() => setToken(''), []);
  async function logout() {
    try {
      await api('/admin/session', { token, method: 'DELETE' });
    } finally {
      onLogout();
    }
  }

  return <>
    <header className="admin-header"><div className="shell"><Brand href="/" />
      {token ? <button className="button button-outline" type="button" onClick={() => void logout().catch(() => {})}>Sign out <LogOut size={16} /></button>
        : <a className="text-link" href="/">Back to website</a>}
    </div></header>
    <main className="shell section admin-shell">
      {token ? <Dashboard token={token} onLogout={onLogout} /> : <Login onLogin={setToken} />}
    </main>
    <WhatsApp className="floating-chat"><span className="sr-only">WhatsApp Hills Boy Cut</span></WhatsApp>
  </>;
}
