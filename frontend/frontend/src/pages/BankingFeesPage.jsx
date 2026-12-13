import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BANKING_FEES } from '../services/data';
import { 
  Receipt, 
  Search, 
  Download, 
  HelpCircle, 
  Sparkles, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';

export const BankingFeesPage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', 'Account Maintenance', 'Transfers & Payments', 'Cards & ATM', 'Loans & Credit'];

  const filteredFees = BANKING_FEES.filter((item) => {
    const matchesSearch = item.service.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.standardFee.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.waiverCondition.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const handleAskAiAboutFee = (serviceName) => {
    navigate('/chat', { state: { initialQuery: `Can you explain the exact fee structure and waiver conditions for ${serviceName} at Sewa Unity Bank?` } });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Banner */}
      <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold mb-2">
            <Receipt className="w-3.5 h-3.5" />
            DEMO TARIFF — NOT VERIFIED
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">Banking Fees & Service Charges</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Fees shown on this page are demonstration data, not confirmed bank charges. Verify current fees through official bank channels.
          </p>
        </div>

        <button
          onClick={() => navigate('/chat', { state: { initialQuery: 'What banking services have zero fees or zero minimum balance requirements?' } })}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shrink-0 flex items-center gap-1.5"
        >
          <Sparkles className="w-4 h-4 text-emerald-300" />
          <span>Ask AI Fee Questions</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        
        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search fees, wire charges, cards..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Fees Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-6">Category</th>
                <th className="py-3.5 px-6">Banking Service</th>
                <th className="py-3.5 px-6">Standard Charge</th>
                <th className="py-3.5 px-6">Fee Waiver / Exemption Criteria</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300">
              {filteredFees.map((fee) => (
                <tr key={fee.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-4 px-6">
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      {fee.category}
                    </span>
                  </td>
                  <td className="py-4 px-6 font-bold text-slate-900 dark:text-white">
                    {fee.service}
                  </td>
                  <td className="py-4 px-6 font-extrabold text-emerald-600 dark:text-emerald-400">
                    {fee.standardFee}
                  </td>
                  <td className="py-4 px-6 text-slate-500 dark:text-slate-400">
                    {fee.waiverCondition}
                  </td>
                  <td className="py-4 px-6 text-right">
                    <button
                      onClick={() => handleAskAiAboutFee(fee.service)}
                      className="inline-flex items-center gap-1 py-1.5 px-3 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-[11px] transition-all"
                    >
                      <Sparkles className="w-3 h-3 text-emerald-500" />
                      <span>Ask AI</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Regulatory Note */}
      <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-400">
        <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-slate-900 dark:text-white block mb-0.5">Official Tariff Regulation Notice</span>
          Fees are subject to standard Bank of Sierra Leone monetary regulatory guidelines. For complete corporate tariff schedules or specialized institutional waivers, please consult a Sewa Unity Bank relationship manager.
        </div>
      </div>

    </div>
  );
};
