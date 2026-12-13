import React from 'react';
import { Building2, Shield, Lock, FileText } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 text-xs py-10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-slate-800">
          
          {/* Brand & Regulatory */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white">
                <Building2 className="w-4 h-4" />
              </div>
              <span className="font-bold text-base text-white tracking-tight">Sewa Unity Bank</span>
            </div>
            <p className="text-slate-400 leading-relaxed text-xs">
              BankWise AI is a development demo. Product, regulatory, and contact details shown here have not been independently verified.
            </p>
            <div className="flex items-center gap-2 text-emerald-400 text-xs pt-1">
              <Shield className="w-4 h-4" />
              <span>Security review incomplete</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold text-white uppercase tracking-wider text-[11px] mb-3">
              Banking Services
            </h4>
            <ul className="space-y-2 text-slate-300">
              <li><a href="/products" className="hover:text-emerald-400 transition-colors">Personal Savings Accounts</a></li>
              <li><a href="/products" className="hover:text-emerald-400 transition-colors">SME Business Loans</a></li>
              <li><a href="/calculators/personal-loan" className="hover:text-emerald-400 transition-colors">Loan Calculators</a></li>
              <li><a href="/fees" className="hover:text-emerald-400 transition-colors">Fee Schedules & Charges</a></li>
              <li><a href="/chat" className="hover:text-emerald-400 transition-colors">BankWise AI Chatbot</a></li>
            </ul>
          </div>

          {/* Governance & Security */}
          <div>
            <h4 className="font-semibold text-white uppercase tracking-wider text-[11px] mb-3">
              Security & AI Ethics
            </h4>
            <ul className="space-y-2 text-slate-300">
              <li className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                <span>Frontend authentication not configured</span>
              </li>
              <li className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                <span>Document citations unavailable</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-slate-500" />
                <span>Document retrieval not implemented</span>
              </li>
              <li><a href="/support" className="hover:text-emerald-400 transition-colors">Data Privacy Notice</a></li>
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h4 className="font-semibold text-white uppercase tracking-wider text-[11px] mb-3">
              Contact & Support
            </h4>
            <ul className="space-y-2 text-slate-300">
              <li>Please verify bank contact details through official channels.</li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright notice */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-500 text-[11px]">
          <p>© {new Date().getFullYear()} Sewa Unity Bank SL. All rights reserved. Powered by BankWise AI System.</p>
          <div className="flex gap-4">
            <a href="/support" className="hover:text-slate-300">Privacy Policy</a>
            <a href="/support" className="hover:text-slate-300">Terms of Service</a>
            <a href="/fees" className="hover:text-slate-300">Rates & Disclosures</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
