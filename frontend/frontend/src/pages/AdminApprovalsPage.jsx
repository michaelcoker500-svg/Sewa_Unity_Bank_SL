import React, { useState } from 'react';
import { STAFF_DOCUMENTS } from '../services/data';
import { FileCheck, CheckCircle2, XCircle, Eye, Clock, ShieldCheck } from 'lucide-react';

export const AdminApprovalsPage = () => {
  const [docs, setDocs] = useState(STAFF_DOCUMENTS);
  const [selectedDoc, setSelectedDoc] = useState(null);

  const handleDecision = (id, status) => {
    setDocs((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)));
    if (selectedDoc?.id === id) {
      setSelectedDoc((prev) => ({ ...prev, status }));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <FileCheck className="w-6 h-6 text-emerald-600" />
          <span>Document Approval & Publishing</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Final executive sign-off before policy manuals are published to the customer-facing AI assistant.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          {docs.map((doc) => (
            <div
              key={doc.id}
              onClick={() => setSelectedDoc(doc)}
              className={`p-5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                selectedDoc?.id === doc.id
                  ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-500'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{doc.name}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    v{doc.version}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {doc.category} • Uploaded by {doc.uploadedBy} ({doc.updatedAt})
                </div>
              </div>
              <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
                doc.status === 'Published'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  : doc.status === 'Pending Review'
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
              }`}>
                {doc.status}
              </span>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs sticky top-24">
            {selectedDoc ? (
              <div className="space-y-5">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600">Reviewing Document</span>
                  <h2 className="text-lg font-black text-slate-900 dark:text-white mt-1">{selectedDoc.name}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Version {selectedDoc.version} • {selectedDoc.pages} pages • {selectedDoc.chunks} AI vector chunks
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
                  <div><strong>Category:</strong> {selectedDoc.category}</div>
                  <div><strong>Author:</strong> {selectedDoc.uploadedBy}</div>
                  <div><strong>Current Status:</strong> {selectedDoc.status}</div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={() => handleDecision(selectedDoc.id, 'Published')}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve & Publish</span>
                  </button>
                  <button
                    onClick={() => handleDecision(selectedDoc.id, 'Rejected')}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 space-y-2">
                <ShieldCheck className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-400">Select a document to review and approve.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
