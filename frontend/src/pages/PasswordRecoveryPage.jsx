import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/useAuth';

export function PasswordRecoveryPage() {
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    setError('');
    if (user && password !== confirmation) return setError('Passwords do not match.');
    setBusy(true);
    try {
      if (user) {
        await api.changePassword(current, password);
        setCurrent('');
        setPassword('');
        setConfirmation('');
        setMessage('Your password has been updated.');
      } else {
        const result = await api.recover(email.trim());
        setMessage(result.message);
      }
    } catch {
      setError('The request could not be completed. Please try again or contact support.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-[60vh] bg-slate-50  px-4 py-12">
      <div className="mx-auto max-w-md rounded-lg border border-slate-200 bg-white p-8 shadow-sm  ">
        <h1 className="text-2xl font-bold">{user ? 'Update password' : 'Recover your password'}</h1>
        <p className="mt-2 text-sm text-slate-600 ">{user ? 'Choose a new password for your account.' : 'Contact your local administrator for recovery. No email service is configured.'}</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {user ? <>
            <label className="block text-sm font-medium">Current password<input className="mt-1 w-full rounded-lg border bg-transparent px-3 py-2" type="password" autoComplete="current-password" required value={current} onChange={event => setCurrent(event.target.value)} /></label>
            <label className="block text-sm font-medium">New password<input className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2" type="password" autoComplete="new-password" minLength={10} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
            <label className="block text-sm font-medium">Confirm password<input className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2" type="password" autoComplete="new-password" minLength={10} maxLength={128} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></label>
          </> : <label className="block text-sm font-medium">Email address<input className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}
          <button disabled={busy} className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Please wait…' : user ? 'Update password' : 'Recovery instructions'}</button>
        </form>
        <Link to="/login" className="mt-5 inline-block text-sm text-emerald-700 hover:underline">Back to sign in</Link>
      </div>
    </div>
  );
}
