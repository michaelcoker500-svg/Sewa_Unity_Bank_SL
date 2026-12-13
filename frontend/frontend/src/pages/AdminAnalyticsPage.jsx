import React from 'react';
import { BarChart3, TrendingUp, MessageSquare, CheckCircle2, Clock, Download } from 'lucide-react';

export const AdminAnalyticsPage = () => {
  const monthlyQueries = [
    { month: 'Jul', total: 1420, resolved: 1290 },
    { month: 'Aug', total: 1850, resolved: 1710 },
    { month: 'Sep', total: 2210, resolved: 2050 },
    { month: 'Oct', total: 2680, resolved: 2510 },
    { month: 'Nov', total: 3120, resolved: 2940 },
    { month: 'Dec', total: 3590, resolved: 3410 },
  ];

  const maxVal = 3600;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-emerald-600" />
            <span>Analytics & Performance Reports</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            AI assistant deflection rates, citation accuracy, and customer inquiry trends (Demonstration Metrics).
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold flex items-center gap-2 self-start"
        >
          <Download className="w-4 h-4" />
          <span>Export Report</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            Total AI Queries (6M)
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white mt-2">14,870</div>
          <div className="text-xs text-emerald-600 font-bold mt-1 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> +24.8% vs prior period
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
            Citation Grounding Rate
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white mt-2">94.9%</div>
          <div className="text-xs text-slate-500 mt-1">Verified against Sewa Unity Bank PDFs</div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
            <Clock className="w-4 h-4 text-amber-600" />
            Median Response Time
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white mt-2">1.18s</div>
          <div className="text-xs text-slate-500 mt-1">Including vector retrieval & citation</div>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Monthly Customer Inquiries vs. Verified Resolutions</h2>
          <div className="flex items-center gap-4 text-[11px] font-bold">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded bg-slate-300 dark:bg-slate-700" /> Total Queries
            </span>
            <span className="flex items-center gap-1.5 text-emerald-600">
              <span className="w-2.5 h-2.5 rounded bg-emerald-500" /> Cited Resolutions
            </span>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-4 items-end h-56 pt-6 border-b border-slate-100 dark:border-slate-800 pb-2">
          {monthlyQueries.map((m) => (
            <div key={m.month} className="flex flex-col items-center gap-2 h-full justify-end">
              <div className="w-full max-w-[48px] flex items-end gap-1 h-44">
                <div
                  className="flex-1 bg-slate-200 dark:bg-slate-700 rounded-t-md transition-all"
                  style={{ height: `${(m.total / maxVal) * 100}%` }}
                  title={`Total: ${m.total}`}
                />
                <div
                  className="flex-1 bg-emerald-500 rounded-t-md transition-all"
                  style={{ height: `${(m.resolved / maxVal) * 100}%` }}
                  title={`Resolved: ${m.resolved}`}
                />
              </div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400">{m.month}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
