import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Calculator, 
  DollarSign, 
  Calendar, 
  Percent, 
  Info, 
  CheckCircle2, 
  Sparkles,
  ArrowRight
} from 'lucide-react';

export const PersonalLoanCalculatorPage = () => {
  const navigate = useNavigate();
  const [loanAmount, setLoanAmount] = useState(25000);
  const [tenureMonths, setTenureMonths] = useState(24);
  const [interestRate, setInterestRate] = useState(14.0);

  // EMI Calculation: P * r * (1+r)^n / ((1+r)^n - 1)
  const monthlyRate = interestRate / 12 / 100;
  const emi = monthlyRate === 0 
    ? loanAmount / tenureMonths 
    : (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) / 
      (Math.pow(1 + monthlyRate, tenureMonths) - 1);
  
  const totalPayment = emi * tenureMonths;
  const totalInterest = totalPayment - loanAmount;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Page Title */}
      <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold mb-2">
            <Calculator className="w-3.5 h-3.5" />
            Financial Calculator Suite
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Personal Loan Estimator</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Calculate your estimated monthly repayment (EMI), total interest, and loan tenure for Sewa Personal Loans.
          </p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/60 text-xs text-slate-300 max-w-xs">
          <div className="flex items-center gap-1.5 text-emerald-400 font-bold mb-1">
            <Info className="w-4 h-4" />
            <span>Important Notice</span>
          </div>
          Demonstration calculator only. Final loan approvals and rates are determined by credit assessment.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Inputs Pane (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
            Loan Parameters
          </h2>

          {/* Loan Amount Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-300">Loan Amount (NLe / USD)</span>
              <span className="text-emerald-600 dark:text-emerald-400 text-base font-black">
                {loanAmount.toLocaleString()} NLe
              </span>
            </div>
            <input
              type="range"
              min={2000}
              max={150000}
              step={1000}
              value={loanAmount}
              onChange={(e) => setLoanAmount(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>2,000 NLe</span>
              <span>150,000 NLe</span>
            </div>
          </div>

          {/* Tenure Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-300">Loan Tenure (Months)</span>
              <span className="text-emerald-600 dark:text-emerald-400 text-base font-black">
                {tenureMonths} Months ({ (tenureMonths/12).toFixed(1) } Years)
              </span>
            </div>
            <input
              type="range"
              min={6}
              max={60}
              step={6}
              value={tenureMonths}
              onChange={(e) => setTenureMonths(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>6 Months</span>
              <span>60 Months (5 Yrs)</span>
            </div>
          </div>

          {/* Interest Rate Input */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-300">Annual Interest Rate (%)</span>
              <span className="text-emerald-600 dark:text-emerald-400 text-base font-black">
                {interestRate}% p.a.
              </span>
            </div>
            <input
              type="number"
              step="0.5"
              min="5"
              max="30"
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          {/* Eligibility checklist preview */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-900 dark:text-white block mb-2">Standard Eligibility Requirements:</span>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
              <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Minimum 21 years old</li>
              <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Regular salary / proof of income</li>
              <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Valid National ID / Passport</li>
              <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> 3 months bank statements</li>
            </ul>
          </div>
        </div>

        {/* Right Summary Pane (5 cols) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-md flex flex-col justify-between space-y-6">
          <div>
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest block mb-2">
              Calculation Breakdown
            </span>

            <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/60 mb-6">
              <span className="text-xs text-slate-400 block mb-1">Estimated Monthly Payment (EMI)</span>
              <span className="text-3xl font-black text-white">
                {Math.round(emi).toLocaleString()} NLe
              </span>
              <span className="text-[11px] text-slate-400 block mt-1">per month for {tenureMonths} months</span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-2 border-b border-slate-700/60 text-slate-300">
                <span>Principal Loan Amount:</span>
                <span className="font-bold text-white">{loanAmount.toLocaleString()} NLe</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-700/60 text-slate-300">
                <span>Total Interest Payable:</span>
                <span className="font-bold text-emerald-400">{Math.round(totalInterest).toLocaleString()} NLe</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-700/60 text-slate-300">
                <span>Total Amount Repaid:</span>
                <span className="font-black text-white text-sm">{Math.round(totalPayment).toLocaleString()} NLe</span>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-4">
            <button
              onClick={() => navigate('/chat', { state: { initialQuery: `How can I apply for a personal loan of ${loanAmount} NLe at Sewa Unity Bank?` } })}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/30 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>Ask AI Application Guidance</span>
            </button>

            <button
              onClick={() => navigate('/products')}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-slate-700 flex items-center justify-center gap-1"
            >
              <span>View All Loan Products</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};
