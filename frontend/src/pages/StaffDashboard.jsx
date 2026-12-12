import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  HelpCircle, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Upload, 
  ArrowUpRight, 
  TrendingUp, 
  Database,
  Layers,
  Sparkles,
  Search
} from 'lucide-react';
import { STAFF_DOCUMENTS as DEMO_DOCUMENTS, UNANSWERED_QUESTIONS as DEMO_UNANSWERED_QUESTIONS } from '../services/data';

export const StaffDashboard = () => {
  const navigate = useNavigate();

  const pendingDocsCount = DEMO_DOCUMENTS.filter(d => d.status === 'Pending Review' || d.status === 'Processing').length;
  const unansweredCount = DEMO_UNANSWERED_QUESTIONS.filter(q => q.status === 'Unresolved').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Banner */}
      <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold mb-2">
            <Layers className="w-3.5 h-3.5" />
            Internal Knowledge Portal
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Staff Control Dashboard</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Manage banking policy documentation, process PDF vector embeddings, and resolve customer knowledge gaps.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/staff/documents')}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            <span>Upload New PDF</span>
          </button>
        </div>
      </div>

      {/* Overview Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider">Total Documents</span>
            <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-slate-900 dark:text-white">{DEMO_DOCUMENTS.length}</div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">In official vector store index</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider">Pending Review</span>
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <div className="text-3xl font-black text-amber-600 dark:text-amber-400">{pendingDocsCount}</div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Awaiting compliance sign-off</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider">Unanswered Queries</span>
            <HelpCircle className="w-5 h-5 text-red-500" />
          </div>
          <div className="text-3xl font-black text-red-600 dark:text-red-400">{unansweredCount}</div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Requiring staff curation</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider">Citation Accuracy</span>
            <TrendingUp className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">96.8%</div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Source confidence rating</p>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Recent Documents Section (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" />
              <span>Document Processing Queue</span>
            </h2>
            <button
              onClick={() => navigate('/staff/documents')}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {DEMO_DOCUMENTS.map((doc) => (
              <div 
                key={doc.id}
                onClick={() => navigate('/staff/documents')}
                className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-all flex items-center justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900 dark:text-white">{doc.title}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                      v{doc.version}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-3">
                    <span>Category: {doc.category}</span>
                    <span>•</span>
                    <span>Uploaded by: {doc.uploadedBy}</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                    doc.status === 'Published'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300/40'
                      : doc.status === 'Pending Review'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300/40'
                      : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300/40'
                  }`}>
                    {doc.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Unanswered Customer Questions Preview (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-red-500" />
              <span>Knowledge Gaps & Questions</span>
            </h2>
            <button
              onClick={() => navigate('/staff/unanswered')}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              <span>Manage</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {DEMO_UNANSWERED_QUESTIONS.map((q) => (
              <div 
                key={q.id}
                onClick={() => navigate('/staff/unanswered')}
                className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-all space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">"{q.question}"</p>
                  <span className={`text-[10px] font-extrabold shrink-0 px-2 py-0.5 rounded-full ${
                    q.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                  }`}>
                    {q.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Topic: {q.topic}</span>
                  <span>Asked {q.askDate}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
