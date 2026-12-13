import React from 'react';
const secondary='button-secondary';
export function Page({ title, subtitle, children, resource, action }) {
  return <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-800 bg-slate-900 p-6 text-white sm:p-8">
      <div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-300">BankWise · educational simulation</p>
        <h1 className="text-2xl font-extrabold">{title}</h1><p className="mt-2 max-w-3xl text-sm text-slate-300">{subtitle}</p></div>
      {resource && <button className={secondary} onClick={resource.reload} disabled={resource.loading}>Refresh</button>}
    </header>
    {resource?.loading && <p role="status">Loading saved records…</p>}
    {resource?.error && <p role="alert" className="rounded-md border border-red-200 p-4 text-sm text-red-700">{resource.error}</p>}
    {action?.notice && <p role="status" className="rounded-md border border-slate-300 p-4 text-sm">{action.notice}</p>}
    {children}
  </div>;
}

