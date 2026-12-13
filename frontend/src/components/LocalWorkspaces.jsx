import { useResource } from '../hooks/useResource';
import { Page } from './Page';
import React, { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/useAuth';

const input = 'w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm';
const button = 'rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50';
const secondary = 'rounded-lg border border-slate-300 px-3 py-2 text-sm';
const card = 'rounded-lg border border-slate-200 bg-white p-5';
const date = value => value ? new Date(value * 1000).toLocaleString() : '—';

function useAction() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const pending = useRef(false);
  const run = async (operation, message = 'Changes saved.') => {
    if (pending.current) return;
    pending.current = true; setBusy(true); setNotice('');
    try { await operation(); setNotice(message); }
    catch (error) { setNotice(error.message); }
    finally { pending.current = false; setBusy(false); }
  };
  return { busy, notice, run };
}

export function Overview({ admin = false, analytics = false }) {
  const resource = useResource(admin ? api.getAdminDashboard : api.getStaffDashboard);
  return <Page title={analytics ? 'Application activity' : admin ? 'Administrator overview' : 'Staff workspace'} subtitle="Counts come from the local database. No real bank activity is represented." resource={resource}>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{resource.data?.metrics.map(metric => <div className={card} key={metric.label}><p className="text-sm text-slate-500">{metric.label}</p><p className="mt-2 text-3xl font-bold">{metric.value}</p></div>)}</div>
    <nav className={`${card} flex flex-wrap gap-4`}><Link to="/support">Support enquiries</Link><Link to="/staff/documents">Documents</Link>{admin && <><Link to="/admin/users">User management</Link><Link to="/admin/audit">Audit history</Link></>}</nav>
  </Page>;
}

export function Profile() {
  const { user, role, reloadUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const action = useAction();
  return <Page title="My profile" subtitle="Only personal name and phone are editable. Roles are managed by an authorized administrator." action={action}>
    <form className={`${card} max-w-xl space-y-4`} onSubmit={event => { event.preventDefault(); action.run(async () => { await api.updateProfile({ name, phone }); await reloadUser(); }); }}>
      <p className="text-sm">{user?.email} · {role}</p>
      <label className="block text-sm">Full name<input className={input} value={name} required maxLength={200} onChange={event => setName(event.target.value)} /></label>
      <label className="block text-sm">Phone<input className={input} value={phone} maxLength={40} onChange={event => setPhone(event.target.value)} /></label>
      <button className={button} disabled={action.busy}>Save profile</button>
      <Link className="ml-4 text-sm text-emerald-700" to="/password-recovery">Change password</Link>
    </form>
  </Page>;
}

export function Support() {
  const { user } = useAuth();
  return user ? <SupportWorkspace /> : <Page title="BankWise support" subtitle="Sign in to create an enquiry and read replies privately."><Link className={button} to="/login">Sign in</Link></Page>;
}
function SupportWorkspace() {
  const { role } = useAuth();
  const resource = useResource(api.getSupport);
  const action = useAction();
  const [form, setForm] = useState({ subject: '', category: 'General', body: '' });
  const [selected, setSelected] = useState('');
  const [reply, setReply] = useState('');
  const loadReplies = useCallback(() => selected ? api.getReplies(selected) : Promise.resolve([]), [selected]);
  const replies = useResource(loadReplies);
  return <Page title="Support enquiries" subtitle={role === 'customer' ? 'Your enquiries and replies are saved privately.' : 'Staff can handle unassigned cases and cases assigned to them. Customer conversations remain private.'} resource={resource} action={action}>
    <form className={`${card} grid gap-3 sm:grid-cols-2`} onSubmit={event => { event.preventDefault(); action.run(async () => { await api.createSupport(form); setForm({ subject: '', category: 'General', body: '' }); resource.reload(); }, 'Enquiry saved.'); }}>
      <label className="text-sm">Subject<input className={input} required maxLength={200} value={form.subject} onChange={event => setForm({ ...form, subject: event.target.value })} /></label>
      <label className="text-sm">Category<select className={input} value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}><option>General</option><option>Simulation</option><option>Documents</option><option>Technical</option></select></label>
      <label className="text-sm sm:col-span-2">Message<textarea className={input} required maxLength={10000} value={form.body} onChange={event => setForm({ ...form, body: event.target.value })} /></label>
      <button className={button} disabled={action.busy}>Send enquiry</button>
    </form>
    <div className="grid gap-5 lg:grid-cols-2"><section className={`${card} space-y-3`}><h2 className="font-bold">Saved enquiries</h2>
      {resource.data?.length === 0 && <p>No enquiries yet.</p>}
      {resource.data?.map(row => <article key={row.id} className="rounded-md border border-slate-200 p-3 "><button className="text-left font-bold text-emerald-700" onClick={() => setSelected(row.id)}>{row.subject}</button><p className="mt-1 whitespace-pre-wrap text-sm">{row.body}</p><p className="mt-2 text-xs text-slate-500">{row.status} · {date(row.created_at)}</p>
        {role !== 'customer' && <select aria-label="Enquiry status" className={`${input} mt-2`} value={row.status} disabled={action.busy} onChange={event => action.run(async () => { await api.updateSupport(row.id, event.target.value); resource.reload(); })}>{['open', 'in_progress', 'closed'].map(value => <option key={value}>{value}</option>)}</select>}</article>)}
    </section><section className={`${card} space-y-3`}><h2 className="font-bold">Replies</h2>{!selected && <p>Select an enquiry.</p>}{replies.error && <p role="alert">{replies.error}</p>}{replies.data?.map(row => <p className="rounded-lg bg-slate-50 p-3 text-sm " key={row.id}>{row.body}<span className="mt-1 block text-xs text-slate-500">{date(row.created_at)}</span></p>)}
      {selected && <form className="space-y-3" onSubmit={event => { event.preventDefault(); action.run(async () => { await api.reply(selected, reply); setReply(''); replies.reload(); resource.reload(); }); }}><label className="text-sm">Reply<textarea className={input} required maxLength={10000} value={reply} onChange={event => setReply(event.target.value)} /></label><button disabled={action.busy} className={button}>Save reply</button></form>}
    </section></div>
  </Page>;
}

export function Notifications() {
  const resource = useResource(api.getNotifications);
  const action = useAction();
  return <Page title="Notifications" subtitle="Notifications belong to your signed-in account." resource={resource} action={action}><section className={`${card} space-y-3`}>
    {resource.data?.length === 0 && <p>No notifications.</p>}{resource.data?.map(row => <article className="flex items-center justify-between gap-4 border-b border-slate-200 py-3 " key={row.id}><div><p>{row.message}</p><p className="text-xs text-slate-500">{date(row.created_at)}</p></div>{!row.read_at && <button className={secondary} disabled={action.busy} onClick={() => action.run(async () => { await api.readNotification(row.id); resource.reload(); })}>Mark read</button>}</article>)}
  </section></Page>;
}

export function Users() {
  const resource = useResource(api.getUsers);
  const action = useAction();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'staff' });
  const update = (row, changes) => action.run(async () => { await api.updateUser(row.id, { expected_role: row.role, role: row.role, active: row.active, ...changes }); resource.reload(); }, 'Access changed. Affected sessions were revoked.');
  return <Page title="Users and roles" subtitle="Public registration creates customers only. Administrator changes are audited and cannot remove the last active administrator." resource={resource} action={action}>
    <form className={`${card} grid gap-3 sm:grid-cols-2`} onSubmit={event => { event.preventDefault(); action.run(async () => { await api.createUser(form); setForm({ name: '', email: '', password: '', role: 'staff' }); resource.reload(); }, 'Account created.'); }}>
      {['name', 'email', 'password'].map(key => <label className="text-sm capitalize" key={key}>{key}<input className={input} type={key === 'name' ? 'text' : key} autoComplete={key === 'password' ? 'new-password' : 'off'} required minLength={key === 'password' ? 10 : 1} maxLength={key === 'password' ? 128 : 200} value={form[key]} onChange={event => setForm({ ...form, [key]: event.target.value })} /></label>)}
      <label className="text-sm">Role<select className={input} value={form.role} onChange={event => setForm({ ...form, role: event.target.value })}>{['customer', 'staff', 'admin'].map(value => <option key={value}>{value}</option>)}</select></label>
      <button className={button} disabled={action.busy}>Create account</button>
    </form>
    <div className={`${card} overflow-x-auto`}><table className="w-full text-left text-sm"><thead><tr><th className="p-3">User</th><th className="p-3">Role</th><th className="p-3">Access</th></tr></thead><tbody>{resource.data?.map(row => <tr className="border-t border-slate-200 " key={row.id}><td className="p-3">{row.name}<span className="block text-xs text-slate-500">{row.email}</span></td><td className="p-3"><select aria-label={`Role for ${row.name}`} className={input} value={row.role} disabled={action.busy} onChange={event => update(row, { role: event.target.value })}>{['customer', 'staff', 'admin'].map(value => <option key={value}>{value}</option>)}</select></td><td className="p-3"><button className={secondary} disabled={action.busy} onClick={() => update(row, { active: !row.active })}>{row.active ? 'Disable' : 'Enable'}</button></td></tr>)}</tbody></table></div>
  </Page>;
}

export { KnowledgeLibrary as Documents } from './KnowledgeLibrary';

export function Audit({ security = false }) {
  const resource = useResource(security ? api.getSecurityEvents : api.getAuditLogs);
  return <Page title={security ? 'Security events' : 'Audit history'} subtitle="Server-generated records from the local SQLite database." resource={resource}><div className={`${card} overflow-x-auto`}><table className="w-full text-left text-sm"><thead><tr><th className="p-3">Action</th><th className="p-3">Actor</th><th className="p-3">Target</th><th className="p-3">Time</th></tr></thead><tbody>{resource.data?.map(row => <tr className="border-t border-slate-200 " key={row.id}><td className="p-3">{row.action}</td><td className="p-3">{row.actor}</td><td className="p-3">{row.target}</td><td className="p-3">{date(row.created_at)}</td></tr>)}</tbody></table>{resource.data?.length === 0 && <p>No events.</p>}</div></Page>;
}

export function KnowledgeGaps() {
  const resource = useResource(api.getKnowledgeGaps);
  return <Page title="Knowledge gaps" subtitle="Counts are based on unavailable-source responses. Private customer question text is not exposed to staff." resource={resource}><section className={`${card} space-y-3`}>{resource.data?.length === 0 && <p>No recorded unavailable-source responses.</p>}{resource.data?.map(row => <p className="border-b border-slate-200 py-3 text-sm " key={row.id}>{row.question}<span className="block text-xs text-slate-500">{date(row.created_at)}</span></p>)}</section></Page>;
}

export function Settings() {
  const resource = useResource(api.getSystemSettings);
  return <Page title="Application settings" subtitle="Application metadata is saved locally. Account calculations remain in SLE; the existing banking branding is preserved." resource={resource}>{resource.data && <SettingsForm initial={resource.data} />}</Page>;
}
function SettingsForm({ initial }) {
  const [form, setForm] = useState(initial);
  const action = useAction();
  return <form className={`${card} max-w-xl space-y-4`} onSubmit={event => { event.preventDefault(); action.run(() => api.saveSettings(form)); }}><label className="block text-sm">Organization label (metadata)<input className={input} required maxLength={150} value={form.bankName} onChange={event => setForm({ ...form, bankName: event.target.value })} /></label><label className="block text-sm">Display currency<select className={input} value={form.currency} onChange={event => setForm({ ...form, currency: event.target.value })}><option>SLE</option></select></label><p className="text-sm">Grounded answers require citations. All financial activity remains simulated.</p>{action.notice && <p role="status">{action.notice}</p>}<button className={button} disabled={action.busy}>Save settings</button></form>;
}

export function Catalog({ initialTab = 'products' }) {
  const [tab, setTab] = useState(initialTab);
  const [form, setForm] = useState(null);
  const resource = useResource(tab === 'products' ? api.getAdminProducts : api.getAdminFees);
  const action = useAction();
  const fields = tab === 'products' ? ['name', 'category', 'description', 'interestRate', 'minDeposit'] : ['service', 'category', 'fee', 'notes'];
  const edit = row => setForm({ id: row?.id, published: row?.published ?? true, ...Object.fromEntries(fields.map(key => [key, row?.[key] || ''])) });
  return <Page title="Products and fees" subtitle="Manage persisted educational catalog records. These are not real bank offers." resource={resource} action={action}>
    <nav className="flex gap-3">{['products', 'fees'].map(value => <button className={tab === value ? button : secondary} key={value} onClick={() => { setTab(value); setForm(null); }}>{value}</button>)}<button className={secondary} onClick={() => edit(null)}>Add record</button></nav>
    {form && <form className={`${card} grid gap-3 sm:grid-cols-2`} onSubmit={event => { event.preventDefault(); action.run(async () => { const { id, ...values } = form; await (tab === 'products' ? api.saveProduct(values, id) : api.saveFee(values, id)); setForm(null); resource.reload(); }); }}>{fields.map(key => <label className="text-sm" key={key}>{key}<input className={input} required={!['interestRate', 'minDeposit', 'notes'].includes(key)} maxLength={key === 'description' || key === 'notes' ? 3000 : key === 'interestRate' || key === 'minDeposit' ? 100 : 200} value={form[key]} onChange={event => setForm({ ...form, [key]: event.target.value })} /></label>)}<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={event => setForm({ ...form, published: event.target.checked })} />Published in the public educational catalog</label><button className={button} disabled={action.busy}>Save catalog record</button></form>}
    <section className={`${card} space-y-3`}>{resource.data?.length === 0 && <p>No catalog records.</p>}{resource.data?.map(row => <article className="flex items-center justify-between gap-4 border-b border-slate-200 py-3 " key={row.id}><div><h2 className="font-bold">{row.name || row.service}</h2><p className="text-xs text-slate-500">{row.category} · {row.published ? 'Published' : 'Unpublished'}</p></div><button className={secondary} onClick={() => edit(row)}>Edit</button></article>)}</section>
  </Page>;
}
