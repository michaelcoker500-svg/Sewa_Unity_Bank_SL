import React, { useState } from 'react';
import { SimulationHistory } from '../components/SavedCalculation';
import { api } from '../services/api';
import {useResource} from '../hooks/useResource';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

import { MessageSquare, CreditCard, ArrowUpRight, ArrowDownLeft, FileText, Calculator, Sparkles, ExternalLink, DollarSign, TrendingUp, Clock } from 'lucide-react';

const loadDashboard=async()=>{const [accounts,rows,catalog]=await Promise.all([api.getAccounts(),api.getTransactions(),api.getProducts()]);return {accounts,transactions:rows.map(row=>({...row,date:new Date(row.date*1000).toLocaleString(),category:'Simulation',status:'Saved'})),products:catalog.items};};

export const CustomerDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const resource=useResource(loadDashboard);
  const accounts=resource.data?.accounts||[];
  const transactions=resource.data?.transactions||[];
  const featuredProducts=resource.data?.products||[];
  const [transactionError,setError]=useState('');
  const error=transactionError||resource.error;
  const loading=resource.loading;
  const [amount,setAmount]=useState('');const [kind,setKind]=useState('deposit');const [busy,setBusy]=useState(false);
  const accountInfo = accounts[0] || { accountNumber: 'No account', balance: 0, name: user?.name };
  const simulate = async event => { event.preventDefault(); if (!accounts[0] || busy) return; setBusy(true); setError(''); try { await api.simulateTransaction(accounts[0].id, { amount, kind, description: 'Educational ' + kind }); setAmount(''); resource.reload(); } catch (failure) { setError(failure.message); } finally { setBusy(false); } };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      {loading && <p role="status">Loading saved simulation records...</p>}
      {error && <p role="alert" className="rounded-md border border-red-200 p-4 text-sm text-red-700">{error}</p>}
      {accounts[0] && <form onSubmit={simulate} className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 p-4 "><label className="text-sm">Simulated activity<select className="ml-2 rounded border bg-transparent p-2" value={kind} onChange={event => setKind(event.target.value)}><option value="deposit">Deposit</option><option value="withdrawal">Withdrawal</option></select></label><label className="text-sm">Amount<input className="ml-2 rounded border bg-transparent p-2" type="number" step="0.01" min="0.01" max="1000000" required value={amount} onChange={event => setAmount(event.target.value)} /></label><button disabled={busy} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm text-white disabled:opacity-50">Save simulated transaction</button><p className="w-full text-xs text-slate-500">No real money is deposited or transferred.</p></form>}
      {/* Welcome Banner */}
      <div className="rounded-lg bg-slate-900    p-6 sm:p-8 text-white relative overflow-hidden shadow-sm border border-slate-800">

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase font-bold tracking-wider bg-emerald-900/60 text-emerald-300 px-3 py-1 rounded border border-emerald-700">
                Educational simulation
              </span>
              <span className="text-xs text-slate-400">Simulated account #{accountInfo.accountNumber}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {user?.name || accountInfo.name}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
              Balances and transactions are your saved educational simulation records. No real bank account or money is involved.
            </p>
          </div>

          {/* Quick AI Launch Button */}
          <button
            onClick={() => navigate('/chat')}
            className="flex items-center gap-3 px-6 py-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm shadow-sm shadow-emerald-500/30 transition-all transform hover:-translate-y-0.5 shrink-0"
          >
            <MessageSquare className="w-5 h-5" />
            <span>Ask BankWise</span>
            <Sparkles className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Account Balance Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Main Savings Balance */}
        <div className="bg-white  p-6 rounded-lg border border-slate-200  shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start mb-4">
            <div>
              <span className="text-xs text-slate-500  font-medium">Saved simulated account balance</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900  mt-1">
                SLE {accountInfo.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </h2>
            </div>
            <div className="w-10 h-10 rounded-md bg-emerald-50  text-emerald-600  flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-emerald-600  pt-2 border-t border-slate-100 ">
            <TrendingUp className="w-4 h-4" />
            <span>No actual bank yield or interest rate is implied.</span>
          </div>
        </div>

        {/* Quick Action Shortcuts */}
        <div className="bg-white  p-6 rounded-lg border border-slate-200  shadow-sm col-span-1 md:col-span-2">
          <span className="text-xs font-semibold text-slate-500  uppercase tracking-wider block mb-4">
            Quick Actions & Tools
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link
              to="/chat"
              className="p-3 rounded-md bg-slate-50  hover:bg-emerald-50  border border-slate-200  text-slate-700  flex flex-col items-center text-center transition-colors group"
            >
              <MessageSquare className="w-5 h-5 text-emerald-600  mb-1.5  transition-transform" />
              <span className="text-xs font-semibold">Document assistant</span>
            </Link>

            <Link
              to="/calculators/personal-loan"
              className="p-3 rounded-md bg-slate-50  hover:bg-emerald-50  border border-slate-200  text-slate-700  flex flex-col items-center text-center transition-colors group"
            >
              <Calculator className="w-5 h-5 text-indigo-600  mb-1.5  transition-transform" />
              <span className="text-xs font-semibold">Loan EMI Calc</span>
            </Link>

            <Link
              to="/products"
              className="p-3 rounded-md bg-slate-50  hover:bg-emerald-50  border border-slate-200  text-slate-700  flex flex-col items-center text-center transition-colors group"
            >
              <FileText className="w-5 h-5 text-amber-600  mb-1.5  transition-transform" />
              <span className="text-xs font-semibold">Products</span>
            </Link>

            <Link
              to="/fees"
              className="p-3 rounded-md bg-slate-50  hover:bg-emerald-50  border border-slate-200  text-slate-700  flex flex-col items-center text-center transition-colors group"
            >
              <DollarSign className="w-5 h-5 text-rose-600  mb-1.5  transition-transform" />
              <span className="text-xs font-semibold">Fee Schedule</span>
            </Link>
          </div>
        </div>

      </div>

      <SimulationHistory />

      {/* Main Grid: Transactions & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Recent Transactions Table */}
        <div className="lg:col-span-8 bg-white  rounded-lg border border-slate-200  p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 ">Recent Account Activity</h2>
              <p className="text-xs text-slate-500 ">Statement updates for {accountInfo.accountNumber}</p>
            </div>
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Saved activity
            </span>
          </div>

          <div className="divide-y divide-slate-100 ">
            {transactions.length === 0 && !loading && <p className="py-4 text-sm text-slate-500">No saved transactions yet.</p>}
            {transactions.map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between text-xs hover:bg-slate-50  px-2 rounded-md transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-md flex items-center justify-center ${
                    tx.type === 'credit'
                      ? 'bg-emerald-100  text-emerald-600'
                      : 'bg-slate-100  text-slate-600'
                  }`}>
                    {tx.type === 'credit' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 ">{tx.description}</h4>
                    <p className="text-xs text-slate-400">{tx.date} • {tx.category}</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`font-bold ${
                    tx.type === 'credit' ? 'text-emerald-600' : 'text-slate-900'
                  }`}>
                    {tx.type === 'credit' ? '+' : ''}SLE {Math.abs(tx.amount).toFixed(2)}
                  </span>
                  <span className="block text-xs text-slate-400">{tx.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Featured Banking Offers & Prompt Box */}
        <div className="lg:col-span-4 space-y-6">

          {/* Ask the assistant Box */}
          <div className="bg-slate-900   text-white rounded-lg p-6 border border-emerald-800/50 shadow-md">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-4 h-4" />
              <span>Document assistant</span>
            </div>
            <h3 className="text-base font-bold text-white mb-2">
              Have questions about loan interest or term deposit limits?
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              The assistant searches published documents permitted for your role. It reports when no approved source matches.
            </p>
            <button
              onClick={() => navigate('/chat')}
              className="w-full py-2.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors"
            >
              Open Document assistant
            </button>
          </div>

          {/* Recommended Products */}
          <div className="bg-white  rounded-lg border border-slate-200  p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900  mb-4">
              Recommended Products for You
            </h3>

            <div className="space-y-3">
              {featuredProducts.map((prod) => (
                <div key={prod.id} className="p-3 rounded-md border border-slate-100  hover:border-emerald-500/50 transition-colors text-xs">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-bold text-slate-900 ">{prod.name}</h4>
                    <span className="text-xs bg-emerald-100  text-emerald-600  font-bold px-2 py-0.5 rounded">
                      {prod.interestRate}
                    </span>
                  </div>
                  <p className="text-slate-500  text-xs line-clamp-2 mb-2">
                    {prod.description}
                  </p>
                  <Link to="/products" className="text-xs font-semibold text-emerald-600  hover:underline inline-flex items-center gap-1">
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
