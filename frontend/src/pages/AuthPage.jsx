import React, {useState} from 'react';
import {Building2, ShieldCheck, Mail, KeyRound, ArrowRight} from 'lucide-react';
import {Link, useLocation, useNavigate} from 'react-router-dom';
import {useAuth} from '../context/useAuth';

export function AuthPage() {
  const auth=useAuth();const navigate=useNavigate();const location=useLocation();
  const [form,setForm]=useState({email:'',password:''});
  const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const edit=event=>setForm({...form,[event.target.name]:event.target.value});
  async function submit(event){event.preventDefault();if(busy)return;setBusy(true);setError('');try{
    const result=await auth.login(form.email,form.password);
    if(!result.success)throw new Error(result.error);
    if(result.user.role!=='admin'){await auth.logout();throw new Error('This application accepts administrator accounts only.');}
    navigate(location.state?.from?.pathname||'/admin',{replace:true});
  }catch(err){setError(err.message);}finally{setBusy(false);}}
  return <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
    <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 bg-white rounded-lg shadow-lg overflow-hidden border border-slate-200">
      <aside className="md:col-span-5 bg-emerald-950 p-8 text-white flex flex-col justify-between border-r border-emerald-900">
        <div className="space-y-6"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-emerald-700 flex items-center justify-center"><Building2 className="w-6 h-6"/></div><div><h2 className="font-extrabold text-lg tracking-tight">Sewa Unity Bank</h2><p className="text-xs text-emerald-200">BankWise educational portal</p></div></div>
        <div className="space-y-3 pt-4"><h3 className="text-xl font-bold leading-tight">Administrator workspace</h3><p className="text-sm text-emerald-100 leading-relaxed">Manage public information, document audiences and the knowledge library.</p></div>
        <div className="flex items-start gap-3 border-t border-emerald-800 pt-4"><ShieldCheck className="w-5 h-5 shrink-0"/><p className="text-xs text-emerald-100">Only administrators can sign in. Public pages and the public document assistant remain available without an account.</p></div></div>
        <p className="mt-8 pt-6 border-t border-emerald-800 text-xs text-emerald-100">Educational simulation only. No real banking services are provided.</p>
      </aside>
      <section className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-between">
        <div><header className="mb-6"><h1 className="text-2xl font-bold text-slate-900">Administrator sign in</h1><p className="text-sm text-slate-600 mt-2">Sign in to manage BankWise content and documents.</p></header>
        {error&&<p role="alert" className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <form className="space-y-4" onSubmit={submit}>
          <label className="block text-sm font-semibold" htmlFor="auth-email">Email address</label><div className="relative"><Mail aria-hidden="true" className="absolute left-3 top-3.5 w-4 h-4 text-slate-500"/><input id="auth-email" className="w-full pl-9 pr-3 py-3 rounded-lg border border-slate-300" name="email" type="email" autoComplete="username" required value={form.email} onChange={edit} maxLength={254}/></div>
          <label className="block text-sm font-semibold" htmlFor="auth-password">Password</label><div className="relative"><KeyRound aria-hidden="true" className="absolute left-3 top-3.5 w-4 h-4 text-slate-500"/><input id="auth-password" className="w-full pl-9 pr-3 py-3 rounded-lg border border-slate-300" name="password" type="password" autoComplete="current-password" required maxLength={128} value={form.password} onChange={edit}/></div>
          <Link to="/password-recovery" className="block text-sm text-emerald-800 underline">Need help signing in?</Link>
          <button className="auth-motion w-full py-3 rounded-lg font-bold bg-emerald-700 hover:bg-emerald-800 text-white flex items-center justify-center gap-2 disabled:opacity-50" disabled={busy}>{busy?'Please wait...':'Sign in as administrator'}<ArrowRight aria-hidden="true" className="w-4 h-4"/></button>
        </form></div><p className="text-xs text-slate-500 mt-6">Educational simulation only. <Link className="underline" to="/privacy">Privacy</Link> and <Link className="underline" to="/terms">terms</Link>.</p>
      </section>
    </div>
  </div>;
}
