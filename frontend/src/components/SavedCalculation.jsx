import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/useAuth';
import { useResource } from '../hooks/useResource';
export function SavedCalculation({ kind, inputs }) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  async function save() {
    if (busy) return;
    setBusy(true); setNotice('');
    try { await api.saveSimulation(kind, inputs); setNotice('Saved. The backend recalculated this estimate from your inputs.'); }
    catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  }
  return <div className="space-y-2 rounded-md border border-slate-300 p-4 text-sm">{user ? <button disabled={busy} onClick={save} className="rounded-lg bg-emerald-700 px-4 py-2 text-white disabled:opacity-50">Save educational estimate</button> : <Link to="/login" className="underline">Sign in to save an estimate</Link>}{notice && <p role="status">{notice}</p>}</div>;
}

export function SimulationHistory() {
  const resource = useResource(api.getSimulations);
  return <section className="space-y-3 rounded-lg border border-slate-200 p-5 ">
    <div className="flex items-center justify-between"><h2 className="font-bold">Saved educational estimates</h2><button disabled={resource.loading} onClick={resource.reload} className="text-sm underline">Refresh</button></div>
    {resource.error && <p role="alert">{resource.error}</p>}{resource.loading && <p role="status">Loading estimates...</p>}
    {resource.data?.length === 0 && <p className="text-sm text-slate-500">No estimates saved. Use a calculator and select Save educational estimate.</p>}
    {resource.data?.map(row => <article className="border-t border-slate-200 py-3 text-sm " key={row.id}><h3 className="font-semibold capitalize">{row.kind} illustration</h3><p>{row.kind === 'loan' ? `Monthly payment: ${row.result.monthly_payment}` : `Final balance: ${row.result.final_balance}`} SLE</p><p className="text-xs text-slate-500">{row.result.assumptions}</p></article>)}
  </section>;
}
