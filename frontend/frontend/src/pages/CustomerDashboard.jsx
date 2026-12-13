import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  INITIAL_USER_ACCOUNTS, 
  INITIAL_TRANSACTIONS, 
  BANKING_PRODUCTS 
} from '../services/data';
import { 
  Bot, 
  CreditCard, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Plus, 
  FileText, 
  Calculator, 
  Sparkles, 
  ShieldCheck, 
  ExternalLink,
  DollarSign,
  TrendingUp,
  Clock
} from 'lucide-react';

export const CustomerDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const accountInfo = INITIAL_USER_ACCOUNTS.customer;
  const transactions = INITIAL_TRANSACTIONS;
  const featuredProducts = BANKING_PRODUCTS.slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 p-6 sm:p-8 text-white relative overflow-hidden shadow-xl border border-slate-800">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase font-bold tracking-wider bg-emerald-900/60 text-emerald-300 px-3 py-1 rounded-full border border-emerald-700">
                Verified Account
              </span>
              <span className="text-xs text-slate-400">Account #{accountInfo.accountNumber}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {user?.name || accountInfo.name}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
              Sewa Unity Bank BankWise AI is ready to answer questions about your loans, interest rates, account fees, and policies.
            </p>
          </div>

          {/* Quick AI Launch Button */}
          <button
            onClick={() => navigate('/chat')}
            className="flex items-center gap-3 px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm shadow-lg shadow-emerald-500/30 transition-all transform hover:-translate-y-0.5 shrink-0"
          >
            <Bot className="w-5 h-5" />
            <span>Ask BankWise AI</span>
            <Sparkles className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Account Balance Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Main Savings Balance */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start mb-4">
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Main Account Balance</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                SLE {accountInfo.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </h2>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            <TrendingUp className="w-4 h-4" />
            <span>+8.5% p.a. Annual Savings Yield Active</span>
          </div>
        </div>

        {/* Quick Action Shortcuts */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm col-span-1 md:col-span-2">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-4">
            Quick Actions & Tools
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link
              to="/chat"
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex flex-col items-center text-center transition-colors group"
            >
              <Bot className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mb-1.5 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-semibold">AI Assistant</span>
            </Link>

            <Link
              to="/calculators/personal-loan"
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex flex-col items-center text-center transition-colors group"
            >
              <Calculator className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mb-1.5 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-semibold">Loan EMI Calc</span>
            </Link>

            <Link
              to="/products"
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex flex-col items-center text-center transition-colors group"
            >
              <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400 mb-1.5 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-semibold">Products</span>
            </Link>

            <Link
              to="/fees"
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex flex-col items-center text-center transition-colors group"
            >
              <DollarSign className="w-5 h-5 text-rose-600 dark:text-rose-400 mb-1.5 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-semibold">Fee Schedule</span>
            </Link>
          </div>
        </div>

      </div>

      {/* Main Grid: Transactions & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Recent Transactions Table */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recent Account Activity</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Statement updates for {accountInfo.accountNumber}</p>
            </div>
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Live Audit Log
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {transactions.map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded-xl transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    tx.type === 'credit' 
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400' 
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}>
                    {tx.type === 'credit' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white">{tx.description}</h4>
                    <p className="text-[11px] text-slate-400">{tx.date} • {tx.category}</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`font-bold ${
                    tx.type === 'credit' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'
                  }`}>
                    {tx.type === 'credit' ? '+' : ''}SLE {Math.abs(tx.amount).toFixed(2)}
                  </span>
                  <span className="block text-[10px] text-slate-400">{tx.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Featured Banking Offers & Prompt Box */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Ask AI Box */}
          <div className="bg-gradient-to-br from-emerald-900 to-slate-900 text-white rounded-2xl p-6 border border-emerald-800/50 shadow-md">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-4 h-4" />
              <span>Smart Assistant</span>
            </div>
            <h3 className="text-base font-bold text-white mb-2">
              Have questions about loan interest or term deposit limits?
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              BankWise AI is currently in DEMO mode. Indexed banking documents are unavailable, so it cannot verify policy answers or citations.
            </p>
            <button
              onClick={() => navigate('/chat')}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors"
            >
              Open AI Chatbot
            </button>
          </div>

          {/* Recommended Products */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              Recommended Products for You
            </h3>

            <div className="space-y-3">
              {featuredProducts.map((prod) => (
                <div key={prod.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-emerald-500/50 transition-colors text-xs">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-bold text-slate-900 dark:text-white">{prod.name}</h4>
                    <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded">
                      {prod.interestRate}
                    </span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] line-clamp-2 mb-2">
                    {prod.description}
                  </p>
                  <Link to="/products" className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1">
                    <span>Learn More</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
