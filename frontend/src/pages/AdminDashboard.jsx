import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  USERS_LIST as ADMIN_USERS, 
  STAFF_DOCUMENTS, 
  AUDIT_LOGS, 
  SECURITY_EVENTS, 
  BANKING_PRODUCTS, 
  BANKING_FEES 
} from '../services/data';
import { 
  Users, 
  ShieldAlert, 
  FileCheck, 
  BarChart3, 
  Activity, 
  Settings, 
  ArrowRight, 
  CheckCircle2,
  AlertTriangle,
  Lock
} from 'lucide-react';

export const AdminDashboard = () => {
  const navigate = useNavigate();

  const pendingApprovals = STAFF_DOCUMENTS.filter(d => d.status === 'Pending Review');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Admin Banner */}
      <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-bold mb-2">
            <Lock className="w-3.5 h-3.5" />
            Executive Governance & Compliance Console
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">BankWise AI — Admin Control Center</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Manage RBAC permissions, approve bank policy manuals for AI publication, audit security events, and configure Sewa Unity Bank tariffs.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => navigate('/admin/settings')}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 flex items-center gap-2"
          >
            <Settings className="w-4 h-4" />
            <span>System Settings</span>
          </button>
          <button
            onClick={() => navigate('/admin/analytics')}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md flex items-center gap-2"
          >
            <BarChart3 className="w-4 h-4" />
            <span>Analytics & Reports</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Platform Users', value: ADMIN_USERS.length, sub: 'Customers, Staff & Admins', icon: Users, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-950/30', path: '/admin/users' },
          { label: 'Pending Policy Approvals', value: pendingApprovals.length, sub: 'Awaiting final sign-off', icon: FileCheck, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/30', path: '/admin/approvals' },
          { label: 'Catalog Products & Fees', value: `${BANKING_PRODUCTS.length} / ${BANKING_FEES.length}`, sub: 'Published tariffs', icon: Activity, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950/30', path: '/admin/products' },
          { label: 'Security Alerts (24h)', value: SECURITY_EVENTS.filter(e => e.severity === 'High' || e.severity === 'Medium').length, sub: 'Review recommended', icon: ShieldAlert, color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-950/30', path: '/admin/security' },
        ].map((stat, idx) => (
          <div
            key={idx}
            onClick={() => navigate(stat.path)}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-xs hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 transition-colors" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">{stat.value}</div>
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-0.5">{stat.label}</div>
            <div className="text-[11px] text-slate-400 mt-1">{stat.sub}</div>
          </div>
        ))}
      </div>

      {/* Two-Column Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recent Audit Trail */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Recent Audit Logs</h2>
            <button onClick={() => navigate('/admin/audit')} className="text-xs font-bold text-emerald-600 hover:underline">
              View All →
            </button>
          </div>

          <div className="space-y-3">
            {AUDIT_LOGS.slice(0, 4).map((log) => (
              <div key={log.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{log.action}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {log.actor} • Target: <span className="font-semibold">{log.target}</span>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">{log.timestamp}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Security Events */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Security & Access Events</h2>
            <button onClick={() => navigate('/admin/security')} className="text-xs font-bold text-emerald-600 hover:underline">
              Inspect All →
            </button>
          </div>

          <div className="space-y-3">
            {SECURITY_EVENTS.slice(0, 4).map((ev) => (
              <div key={ev.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {ev.severity === 'High' ? (
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{ev.event}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{ev.detail}</div>
                  </div>
                </div>
                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                  ev.severity === 'High'
                    ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                    : ev.severity === 'Medium'
                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                }`}>
                  {ev.severity}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
