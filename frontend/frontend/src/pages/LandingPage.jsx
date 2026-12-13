import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Sparkles, 
  Shield, 
  ArrowRight, 
  CheckCircle2, 
  Building2, 
  MessageSquare, 
  Calculator, 
  Lock, 
  Zap, 
  Award, 
  FileText, 
  Users, 
  ChevronRight,
  PieChart,
  Bot,
  Globe,
  Clock
} from 'lucide-react';
import { samplePrompts, BANKING_PRODUCTS as bankingProducts } from '../services/data';

export const LandingPage = () => {
  const navigate = useNavigate();

  const handlePromptClick = (promptText) => {
    navigate('/chat', { state: { initialQuery: promptText } });
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 min-h-screen">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-white pt-12 pb-24 border-b border-slate-800">
        {/* Subtle background mesh/glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-emerald-500/10 blur-3xl rounded-full pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Hero Column */}
            <div className="lg:col-span-7 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Next-Generation Banking AI for Sierra Leone</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-white">
                Banking information with <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">clear evidence status</span>
              </h1>

              <p className="text-slate-300 text-base sm:text-lg max-w-2xl leading-relaxed">
                <strong>Sewa Unity Bank BankWise AI</strong> is a development demo. Approved banking documents are not yet indexed, so the assistant cannot verify policy information or provide document citations.
              </p>

              {/* Action CTA Buttons */}
              <div className="flex flex-wrap gap-4 pt-2">
                <Link
                  to="/chat"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.02] active:scale-95"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Start AI Chat Assistant</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/auth"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-all"
                >
                  <span>Customer Login / Portal</span>
                </Link>
              </div>

              {/* Feature Highlights Badges */}
              <div className="pt-6 grid grid-cols-3 gap-4 border-t border-slate-800 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>No fabricated citations</span>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Demo data clearly labeled</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Banking answers unavailable</span>
                </div>
              </div>
            </div>

            {/* Right Hero Interactive Assistant Preview Card */}
            <div className="lg:col-span-5">
              <div className="bg-slate-800/90 rounded-2xl border border-slate-700 p-6 shadow-2xl backdrop-blur-md relative overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-slate-700">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold">
                      <Bot className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">BankWise AI Demo</h3>
                      <p className="text-[11px] text-amber-300 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        Document retrieval unavailable
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-slate-900 text-slate-400 px-2 py-1 rounded border border-slate-700 font-mono">
                    DEMO
                  </span>
                </div>

                <div className="space-y-4 py-4 text-xs">
                  <div className="rounded-xl border border-amber-700/60 bg-amber-950/40 p-4 text-amber-100">
                    <p className="font-bold">DEMO — knowledge unavailable</p>
                    <p className="mt-2 leading-relaxed">
                      No approved, indexed banking documents are available. The assistant will not guess policy details or create citations.
                    </p>
                  </div>
                </div>

                {/* Quick Prompts list */}
                <div className="pt-2">
                  <p className="text-[11px] font-semibold text-slate-400 mb-2">Try clicking a sample prompt:</p>
                  <div className="space-y-1.5">
                    {samplePrompts.slice(0, 3).map((prompt, idx) => (
                      <button
                        key={idx}
                        onClick={() => handlePromptClick(prompt.text)}
                        className="w-full text-left px-3 py-2 rounded-lg bg-slate-900/60 hover:bg-slate-700 text-[11px] text-slate-300 hover:text-white transition-colors flex items-center justify-between group border border-slate-700/60"
                      >
                        <span className="truncate pr-2">{prompt.text}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* QUICK CALCULATORS BANNER */}
      <section className="py-12 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Instant Financial Planning Calculators
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-2">
              Explore informational calculator demos. Results are not bank offers, approvals, or financial advice.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Link
              to="/calculators/personal-loan"
              className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 transition-all group"
            >
              <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Calculator className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                Personal Loan Calculator
                <ChevronRight className="w-4 h-4 text-emerald-500 group-hover:translate-x-1 transition-transform" />
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                Calculate personal loan repayments up to SLE 150,000 with flexible tenures from 6 to 48 months.
              </p>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Calculate Personal EMI &rarr;</span>
            </Link>

            <Link
              to="/calculators/sme-loan"
              className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-500 transition-all group"
            >
              <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                SME Loan Calculator
                <ChevronRight className="w-4 h-4 text-indigo-500 group-hover:translate-x-1 transition-transform" />
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                Designed for small & medium enterprise expansion, working capital, and asset procurement.
              </p>
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">Calculate SME Working Capital &rarr;</span>
            </Link>

            <Link
              to="/calculators/savings"
              className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-amber-500 dark:hover:border-amber-500 transition-all group"
            >
              <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <PieChart className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                Savings & Compound Calc
                <ChevronRight className="w-4 h-4 text-amber-500 group-hover:translate-x-1 transition-transform" />
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                Project compound interest growth for target savings accounts and fixed deposit certificates.
              </p>
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">Calculate Interest Growth &rarr;</span>
            </Link>
          </div>
        </div>
      </section>

      {/* PRODUCTS SHOWCASE */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              SEWA BANK PRODUCTS
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
              Tailored Financial Solutions
            </h2>
          </div>
          <Link
            to="/products"
            className="mt-4 md:mt-0 text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 flex items-center gap-1"
          >
            <span>View All Banking Products</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {bankingProducts.map((prod) => (
            <div
              key={prod.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {prod.category}
                  </span>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                    {prod.rate}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base mb-2">{prod.name}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                  {prod.description}
                </p>

                <div className="space-y-1.5 mb-6">
                  {prod.features.slice(0, 3).map((feat, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Min: {prod.minDeposit || prod.minIncome}</span>
                <Link
                  to="/products"
                  className="text-xs font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1"
                >
                  Learn More
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* THREE INTERFACES PREVIEW */}
      <section className="py-16 bg-slate-900 text-white border-t border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-400">
              Role-Based Unified Platform
            </span>
            <h2 className="text-3xl font-extrabold text-white mt-2">
              Tailored Hubs for Customers, Staff & Admins
            </h2>
            <p className="text-slate-400 text-sm mt-2">
              Seamless experience tailored to your specific role with dedicated operational tools.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white">1. Customer Interface</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Explore demo dashboard data and calculators. The AI assistant cannot currently verify banking policies or rates.
              </p>
              <Link
                to="/dashboard"
                className="inline-flex items-center text-xs font-semibold text-emerald-400 hover:text-emerald-300 gap-1 pt-2"
              >
                Go to Customer Dashboard &rarr;
              </Link>
            </div>

            <div className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white">2. Staff Interface</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Upload PDFs to private storage. Extraction, indexing, version review, and knowledge-gap workflows are not implemented.
              </p>
              <Link
                to="/staff/dashboard"
                className="inline-flex items-center text-xs font-semibold text-indigo-400 hover:text-indigo-300 gap-1 pt-2"
              >
                Go to Staff Portal &rarr;
              </Link>
            </div>

            <div className="bg-slate-800/80 p-6 rounded-2xl border border-slate-700 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white">3. Admin Interface</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Admin screens are demonstration UI; user management, document approvals, fee updates, and audit workflows are not connected to backend endpoints.
              </p>
              <Link
                to="/admin/dashboard"
                className="inline-flex items-center text-xs font-semibold text-amber-400 hover:text-amber-300 gap-1 pt-2"
              >
                Go to Admin Portal &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECURITY & CITATION TRUST */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-emerald-900 to-teal-950 rounded-3xl p-8 sm:p-12 text-white border border-emerald-800 shadow-2xl relative overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-8 space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-700 inline-block">
                Current retrieval status
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
                Banking answers and citations are not yet available
              </h2>
              <p className="text-emerald-100 text-xs sm:text-sm leading-relaxed max-w-2xl">
                Supabase has pgvector enabled, but there are no indexed document chunks, embeddings, or similarity-search implementation. The chat API therefore fails closed with no citations. Uploading a PDF stores the file only; it does not make it searchable.
              </p>
              <div className="pt-2 flex flex-wrap gap-4 text-xs font-medium">
                <div className="flex items-center gap-1.5 text-teal-200">
                  <Lock className="w-4 h-4 text-emerald-400" />
                  <span>Private storage bucket configured</span>
                </div>
                <div className="flex items-center gap-1.5 text-teal-200">
                  <Award className="w-4 h-4 text-emerald-400" />
                  <span>RAG indexing not implemented</span>
                </div>
              </div>
            </div>

            <div className="md:col-span-4 text-center md:text-right">
              <Link
                to="/chat"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-xl font-bold text-sm bg-white text-emerald-950 hover:bg-slate-100 shadow-xl transition-all hover:scale-105"
              >
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Test BankWise AI Chat</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
