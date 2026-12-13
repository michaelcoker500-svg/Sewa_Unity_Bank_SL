import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Briefcase, 
  Calculator, 
  CheckCircle2, 
  Sparkles, 
  FileText, 
  ShieldAlert, 
  TrendingUp,
  Building 
} from 'lucide-react';

export const SmeLoanCalculatorPage = () => {
  const navigate = useNavigate();
  const [turnover, setTurnover] = useState(150000);
  const [loanAmount, setLoanAmount] = useState(50000);
  const [tenureMonths, setTenureMonths] = useState(36);
  const [interestRate, setInterestRate] = useState(12.5);

  const monthlyRate = interestRate / 12 / 100;
  const emi = (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) / 
              (Math.pow(1 + monthlyRate, tenureMonths) - 1);
  const totalPayment = emi * tenureMonths;
  const totalInterest = totalPayment - loanAmount;

  // Commercial debt service coverage check (DSCR proxy)
  const monthlyTurnover = turnover / 12;
  const emiToTurnoverRatio = (emi / monthlyTurnover) * 100;
  const dscrStatus = emiToTurnoverRatio < 25 ? 'Lower debt-to-turnover ratio' : emiToTurnoverRatio < 40 ? 'Moderate debt-to-turnover ratio' : 'Higher debt-to-turnover ratio';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Page Title */}
      <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold mb-2">
            <Briefcase className="w-3.5 h-3.5" />
            SME Commercial Financing
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">SME Business Loan Calculator</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Client-side demonstration only; no backend SME calculator or bank underwriting endpoint is available. This is not an approval estimate or financial advice.
          </p>
        </div>

        <button
          onClick={() => navigate('/chat', { state: { initialQuery: 'What SME loan products and requirements exist for small businesses in Sierra Leone?' } })}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shrink-0 flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          <span>Consult AI Business Assistant</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Inputs (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
            Business & Loan Parameters
          </h2>

          {/* Annual Business Turnover */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-300">Annual Business Turnover (NLe)</span>
              <span className="text-emerald-600 dark:text-emerald-400 text-base font-black">
                {turnover.toLocaleString()} NLe
              </span>
            </div>
            <input
              type="range"
              min={20000}
              max={1000000}
              step={10000}
              value={turnover}
              onChange={(e) => setTurnover(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
          </div>

          {/* Loan Amount Requested */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-300">Required SME Capital (NLe)</span>
              <span className="text-emerald-600 dark:text-emerald-400 text-base font-black">
                {loanAmount.toLocaleString()} NLe
              </span>
            </div>
            <input
              type="range"
              min={10000}
              max={500000}
              step={5000}
              value={loanAmount}
              onChange={(e) => setLoanAmount(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
          </div>

          {/* Tenure */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className="text-slate-700 dark:text-slate-300">Repayment Period (Months)</span>
              <span className="text-emerald-600 dark:text-emerald-400 text-base font-black">
                {tenureMonths} Months ({ (tenureMonths/12).toFixed(1) } Yrs)
              </span>
            </div>
            <input
              type="range"
              min={12}
              max={60}
              step={6}
              value={tenureMonths}
              onChange={(e) => setTenureMonths(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
          </div>

          {/* Document Checklist for SME */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <span className="text-xs font-bold text-slate-900 dark:text-white block">Required Document Checklist:</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-emerald-600" /> Business Registration Certificate</div>
              <div className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-emerald-600" /> 6 Months Corporate Bank Statements</div>
              <div className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-emerald-600" /> Tax Clearance Certificate (NRA)</div>
              <div className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-emerald-600" /> Directors ID & Proof of Address</div>
            </div>
          </div>
        </div>

        {/* Right Summary Pane (5 cols) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-md flex flex-col justify-between space-y-6">
          <div>
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest block mb-2">
              Commercial Loan Summary
            </span>

            <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/60 mb-6">
              <span className="text-xs text-slate-400 block mb-1">Estimated Monthly Payment</span>
              <span className="text-3xl font-black text-white">
                {Math.round(emi).toLocaleString()} NLe
              </span>
              <span className="text-[11px] text-slate-400 block mt-1">Interest Rate: {interestRate}% p.a.</span>
            </div>

            {/* Assessment Indicator */}
            <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700 text-xs space-y-1 mb-4">
              <span className="text-slate-400 block">Debt Service vs Monthly Turnover ({emiToTurnoverRatio.toFixed(1)}%):</span>
              <span className="font-extrabold text-emerald-400 block">{dscrStatus}</span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-2 border-b border-slate-700/60 text-slate-300">
                <span>Requested Capital:</span>
                <span className="font-bold text-white">{loanAmount.toLocaleString()} NLe</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-700/60 text-slate-300">
                <span>Total Interest:</span>
                <span className="font-bold text-emerald-400">{Math.round(totalInterest).toLocaleString()} NLe</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-700/60 text-slate-300">
                <span>Total Commercial Outlay:</span>
                <span className="font-black text-white text-sm">{Math.round(totalPayment).toLocaleString()} NLe</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => navigate('/chat', { state: { initialQuery: `I would like to apply for an SME loan of ${loanAmount} NLe for my business with ${turnover} NLe turnover.` } })}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/30 transition-all"
          >
            <Building className="w-4 h-4" />
            <span>Start SME Application Guidance</span>
          </button>
        </div>

      </div>

    </div>
  );
};
