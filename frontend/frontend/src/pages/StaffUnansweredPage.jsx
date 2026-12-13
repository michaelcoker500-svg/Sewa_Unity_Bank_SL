import React, { useState } from 'react';
import { UNANSWERED_QUESTIONS, KNOWLEDGE_GAPS } from '../services/data';
import { 
  HelpCircle, 
  AlertTriangle, 
  CheckCircle2, 
  MessageSquare, 
  Send, 
  Search, 
  TrendingUp,
  BookOpen
} from 'lucide-react';

export const StaffUnansweredPage = () => {
  const [questions, setQuestions] = useState(UNANSWERED_QUESTIONS);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [resolutionNote, setResolutionNote] = useState('');

  const filteredQuestions = questions.filter((q) => {
    const matchesSearch = q.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          q.topic.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || q.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleResolveSubmit = (e) => {
    e.preventDefault();
    if (!activeQuestion || !resolutionNote.trim()) return;
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === activeQuestion.id
          ? { ...q, status: 'Resolved', resolution: resolutionNote }
          : q
      )
    );
    setActiveQuestion(null);
    setResolutionNote('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Banner */}
      <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold mb-2">
            <AlertTriangle className="w-3.5 h-3.5" />
            AI Knowledge-Gap Monitoring
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Unanswered Questions & Knowledge Gaps</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Review customer questions where the AI assistant had low confidence or missing policy citations, and log official answers.
          </p>
        </div>
      </div>

      {/* Knowledge Gap Clusters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {KNOWLEDGE_GAPS.map((gap) => (
          <div key={gap.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-emerald-600" />
                {gap.topic}
              </span>
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                gap.severity === 'High'
                  ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                  : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
              }`}>
                {gap.severity} Priority
              </span>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">{gap.occurrences} queries</div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{gap.recommendedDoc}</p>
          </div>
        ))}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-1.5">
          {['All', 'Unresolved', 'Resolved'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === st
                  ? 'bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search customer questions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Questions List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          {filteredQuestions.map((q) => (
            <div
              key={q.id}
              onClick={() => {
                setActiveQuestion(q);
                setResolutionNote(q.resolution || '');
              }}
              className={`p-5 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                activeQuestion?.id === q.id
                  ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-500'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-bold text-slate-900 dark:text-white">"{q.question}"</p>
                <span className={`text-[10px] font-extrabold shrink-0 px-2.5 py-1 rounded-full ${
                  q.status === 'Resolved'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                }`}>
                  {q.status}
                </span>
              </div>
              <div className="flex items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Topic: <strong className="text-slate-700 dark:text-slate-300">{q.topic}</strong></span>
                <span>•</span>
                <span>Confidence: {(q.confidence * 100).toFixed(0)}%</span>
                <span>•</span>
                <span>{q.askDate}</span>
              </div>
              {q.resolution && (
                <div className="mt-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-800/50 text-xs text-emerald-900 dark:text-emerald-200">
                  <strong>Staff Resolution:</strong> {q.resolution}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Resolution Editor */}
        <div className="lg:col-span-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs sticky top-24">
            {activeQuestion ? (
              <form onSubmit={handleResolveSubmit} className="space-y-4">
                <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600">Curate Policy Answer</span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">"{activeQuestion.question}"</h3>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                    Official Bank Policy Response / Citation Note
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    placeholder="Enter the verified banking policy answer and reference document section..."
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Mark Resolved & Queue for Knowledge Base</span>
                </button>
              </form>
            ) : (
              <div className="text-center py-12 space-y-2">
                <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">Select a question on the left to resolve a knowledge gap.</p>
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  );
};
