import React, { useState } from 'react';
import { AUDIT_LOGS, SECURITY_EVENTS } from '../services/data';
import { ShieldAlert, FileText, Search, AlertTriangle, CheckCircle2 } from 'lucide-react';

export const AdminSecurityAuditPage = ({ initialTab = 'audit' }) => {
  const [tab, setTab] = useState(initialTab);
  const [search, setSearch] = useState('');

  const filteredLogs = AUDIT_LOGS.filter(
    (l) =>
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.actor.toLowerCase().includes(search.toLowerCase()) ||
      l.target.toLowerCase().includes(search.toLowerCase())
  );

  const filteredEvents = SECURITY_EVENTS.filter(
    (e) =>
      e.event.toLowerCase().includes(search.toLowerCase()) ||
      e.detail.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-emerald-600" />
            <span>Audit Logs & Security Events</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Immutable compliance trail for policy updates, role changes, and authentication events.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button
            onClick={() => setTab('audit')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              tab === 'audit' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'
            }`}
          >
            Audit Logs ({AUDIT_LOGS.length})
          </button>
          <button
            onClick={() => setTab('security')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              tab === 'security' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'
            }`}
          >
            Security Events ({SECURITY_EVENTS.length})
          </button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
        <input
          type="text"
          placeholder="Filter logs or events..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
        />
      </div>

      {tab === 'audit' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-6">Action</th>
                <th className="py-3.5 px-6">Actor</th>
                <th className="py-3.5 px-6">Target</th>
                <th className="py-3.5 px-6">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-3.5 px-6 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-emerald-600" />
                    {log.action}
                  </td>
                  <td className="py-3.5 px-6 text-slate-600 dark:text-slate-300">{log.actor}</td>
                  <td className="py-3.5 px-6 text-slate-500">{log.target}</td>
                  <td className="py-3.5 px-6 text-slate-400">{log.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEvents.map((ev) => (
            <div key={ev.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-xs flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                {ev.severity === 'High' ? (
                  <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{ev.event}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{ev.detail} • {ev.timestamp}</div>
                </div>
              </div>
              <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
                ev.severity === 'High'
                  ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                  : ev.severity === 'Medium'
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}>
                {ev.severity}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
