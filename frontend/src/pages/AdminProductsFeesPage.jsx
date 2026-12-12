import React, { useState } from 'react';
import { BANKING_PRODUCTS, BANKING_FEES } from '../services/data';
import { Package, DollarSign, Plus, Edit3, Trash2, Check } from 'lucide-react';

export const AdminProductsFeesPage = ({ initialTab = 'products' }) => {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [products, setProducts] = useState(BANKING_PRODUCTS);
  const [fees, setFees] = useState(BANKING_FEES);
  const [newProductName, setNewProductName] = useState('');
  const [newProductCategory, setNewProductCategory] = useState('Savings');
  const [newProductRate, setNewProductRate] = useState('');

  const handleAddProduct = (e) => {
    e.preventDefault();
    if (!newProductName.trim()) return;
    setProducts((prev) => [
      {
        id: `prod_${Date.now()}`,
        name: newProductName,
        category: newProductCategory,
        interestRate: newProductRate || 'TBD',
        minDeposit: 'SLL 500',
        summary: 'Newly configured Sewa Unity Bank product.',
        features: ['Configured by Admin', 'Subject to KYC']
      },
      ...prev
    ]);
    setNewProductName('');
    setNewProductRate('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Package className="w-6 h-6 text-emerald-600" />
            <span>Banking Products & Tariff Administration</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage Sewa Unity Bank product catalog, interest rates, and official fee schedules.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('products')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'products' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'
            }`}
          >
            Products ({products.length})
          </button>
          <button
            onClick={() => setActiveTab('fees')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'fees' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'
            }`}
          >
            Fees & Tariffs ({fees.length})
          </button>
        </div>
      </div>

      {activeTab === 'products' ? (
        <div className="space-y-6">
          {/* Add Product Bar */}
          <form onSubmit={handleAddProduct} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
            <div className="flex-1">
              <label className="text-[11px] font-bold text-slate-500 block mb-1">Product Name</label>
              <input
                type="text"
                required
                value={newProductName}
                onChange={(e) => setNewProductName(e.target.value)}
                placeholder="e.g. Unity Youth Savings Account"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="w-full sm:w-44">
              <label className="text-[11px] font-bold text-slate-500 block mb-1">Category</label>
              <select
                value={newProductCategory}
                onChange={(e) => setNewProductCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
              >
                <option value="Savings">Savings</option>
                <option value="Personal Loans">Personal Loans</option>
                <option value="SME Loans">SME Loans</option>
                <option value="Investments">Investments</option>
              </select>
            </div>
            <div className="w-full sm:w-36">
              <label className="text-[11px] font-bold text-slate-500 block mb-1">Rate / APR</label>
              <input
                type="text"
                value={newProductRate}
                onChange={(e) => setNewProductRate(e.target.value)}
                placeholder="e.g. 9.5% p.a."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </form>

          {/* Products List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {products.map((p) => (
              <div key={p.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-start justify-between gap-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600">{p.category}</span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{p.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{p.summary}</p>
                  <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mt-2">
                    Rate: {p.interestRate}
                  </div>
                </div>
                <button
                  onClick={() => setProducts((prev) => prev.filter((item) => item.id !== p.id))}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                  title="Remove product"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-6">Service / Fee</th>
                <th className="py-3.5 px-6">Category</th>
                <th className="py-3.5 px-6">Amount / Rate</th>
                <th className="py-3.5 px-6">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {fees.map((f) => (
                <tr key={f.id}>
                  <td className="py-3.5 px-6 font-bold text-slate-900 dark:text-white">{f.service}</td>
                  <td className="py-3.5 px-6 text-slate-500">{f.category}</td>
                  <td className="py-3.5 px-6 font-bold text-emerald-700 dark:text-emerald-400">{f.fee}</td>
                  <td className="py-3.5 px-6 text-slate-500">{f.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
