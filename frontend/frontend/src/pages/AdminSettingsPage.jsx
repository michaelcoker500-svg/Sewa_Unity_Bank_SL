import React, { useState } from 'react';
import { SYSTEM_SETTINGS } from '../services/data';
import { Settings, Save, CheckCircle2, Shield } from 'lucide-react';

export const AdminSettingsPage = () => {
  const [settings, setSettings] = useState(SYSTEM_SETTINGS);
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-600" />
          <span>System & AI Governance Settings</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Configure Sewa Unity Bank AI assistant thresholds, citation requirements, and compliance flags.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Institution Name</label>
            <input
              type="text"
              value={settings.bankName}
              onChange={(e) => setSettings({ ...settings, bankName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Default Currency</label>
            <input
              type="text"
              value={settings.currency}
              onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Mandatory Source Citations</div>
              <div className="text-[11px] text-slate-500">Require document name, section, and page on every AI answer</div>
            </div>
            <input
              type="checkbox"
              checked={settings.requireCitations}
              onChange={(e) => setSettings({ ...settings, requireCitations: e.target.checked })}
              className="w-4 h-4 accent-emerald-600"
            />
          </label>

          <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Strict Loan-Decision Guardrail</div>
              <div className="text-[11px] text-slate-500">Block AI from making real lending approvals or credit commitments</div>
            </div>
            <input
              type="checkbox"
              checked={settings.strictComplianceMode}
              onChange={(e) => setSettings({ ...settings, strictComplianceMode: e.target.checked })}
              className="w-4 h-4 accent-emerald-600"
            />
          </label>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          {saved ? (
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Settings saved
            </span>
          ) : (
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Shield className="w-3.5 h-3.5" /> Changes apply to all customer sessions
            </span>
          )}
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Save Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
};
