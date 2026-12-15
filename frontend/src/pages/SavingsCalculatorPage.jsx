import React, { useState, useEffect } from 'react';
import { SavedCalculation } from '../components/SavedCalculation';
import { api } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { PiggyBank, Sparkles, ArrowRight } from 'lucide-react';

export const SavingsCalculatorPage = () => {
  const navigate = useNavigate();
  const [initialDeposit, setInitialDeposit] = useState(5000);
  const [monthlyContribution, setMonthlyContribution] = useState(500);
  const [tenureYears, setTenureYears] = useState(3);
  const [interestRate, setInterestRate] = useState(8.5);

  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const reset=setTimeout(()=>{setResult(null);setError('');},0);
    const timer = setTimeout(() => {
      api.calculateSavings({ initial: initialDeposit, monthly: monthlyContribution, tenureYears, rate: interestRate })
        .then((value) => { if (active) setResult(value); })
        .catch((failure) => { if (active) setError(failure.message); });
    }, 300);
    return () => { active = false; clearTimeout(timer);clearTimeout(reset); };
  }, [initialDeposit, monthlyContribution, tenureYears, interestRate]);
  const formatMoney = (value) => value == null ? '—' : value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const yearlyProjections = result?.projections || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SavedCalculation kind="savings" inputs={{ initial_deposit: initialDeposit, monthly_contribution: monthlyContribution, annual_rate: interestRate, months: tenureYears * 12 }} />
      {/* Top Header */}
      <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold mb-2">
            <PiggyBank className="w-3.5 h-3.5" />
            Wealth Building & Interest Projections
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Savings & Fixed Deposit Growth Calculator</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Backend-calculated educational estimate. The entered rate is an assumption, not a verified bank offer. Contributions occur at the start of each month.
          </p>
        </div>

        <button
          onClick={() => navigate('/products')}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shrink-0 flex items-center gap-1.5"
        >
          <span>Explore Savings Products</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Inputs (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
            Investment Parameters
          </h2>

          {/* Initial Deposit */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-300">Initial Deposit Amount (NLe)</span>
              <span className="text-emerald-600 dark:text-emerald-400 text-base font-black">
                {initialDeposit.toLocaleString()} NLe
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100000}
              aria-label="Initial deposit in NLe"
              step={500}
              value={initialDeposit}
              onChange={(e) => setInitialDeposit(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
          </div>

          {/* Monthly Contribution */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-300">Monthly Contribution (NLe)</span>
              <span className="text-emerald-600 dark:text-emerald-400 text-base font-black">
                {monthlyContribution.toLocaleString()} NLe / month
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={10000}
              aria-label="Monthly contribution in NLe"
              step={100}
              value={monthlyContribution}
              onChange={(e) => setMonthlyContribution(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
          </div>

          {/* Tenure Years */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-300">Duration (Years)</span>
              <span className="text-emerald-600 dark:text-emerald-400 text-base font-black">
                {tenureYears} Years ({tenureYears * 12} Months)
              </span>
            </div>
            <input
              type="range"
              min={1}
              aria-label="Savings term in years"
              max={10}
              step={1}
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
          </div>

          {/* Annual Interest Rate */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-300">Annual Interest Rate (%)</span>
              <span className="text-emerald-600 dark:text-emerald-400 text-base font-black">
                {interestRate}% p.a.
              </span>
            </div>
            <input
              type="number"
              aria-label="Annual interest rate percentage"
              step="0.25"
              min="0"
              max="100"
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Right Summary (5 cols) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-md flex flex-col justify-between space-y-6">
          <div>
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest block mb-2">
              Future Savings Growth
            </span>

            <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/60 mb-6">
              <span className="text-xs text-slate-400 block mb-1">Projected Total Balance</span>
              <span className="text-3xl font-black text-white">
                {formatMoney(result?.finalBalance)} NLe
              </span>
              <span className="text-[11px] text-slate-400 block mt-1">after {tenureYears} years of compound savings</span>
              <p role={error ? 'alert' : 'status'} className="mt-2 text-xs">{error || (!result ? 'Calculating with the backend…' : `${result.assumptions} · ${result.calculationVersion}`)}</p>
            </div>

            <div className="space-y-3 text-xs mb-6">
              <div className="flex justify-between py-2 border-b border-slate-700/60 text-slate-300">
                <span>Total Amount Deposited:</span>
                <span className="font-bold text-white">{formatMoney(result?.totalInvested)} NLe</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-700/60 text-slate-300">
                <span>Compound Interest Earned:</span>
                <span className="font-bold text-emerald-400">{formatMoney(result?.totalInterest)} NLe</span>
              </div>
            </div>

            {/* Growth Table Preview */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-300 block">Year-by-Year Growth Table:</span>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1 text-[11px]">
                {yearlyProjections.map((p) => (
                  <div key={p.year} className="flex justify-between bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-700/40">
                    <span className="text-slate-400">Year {p.year}</span>
                    <span className="text-slate-300">Deposited: {p.invested.toLocaleString()} NLe</span>
                    <span className="font-bold text-emerald-400">{p.balance.toLocaleString()} NLe</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={() => navigate('/chat', { state: { initialQuery: `How do I open a fixed deposit or savings account with ${interestRate}% interest at Sewa Unity Bank?` } })}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/30 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>Ask AI About High-Yield Accounts</span>
          </button>

        </div>

      </div>

    </div>
  );
};
