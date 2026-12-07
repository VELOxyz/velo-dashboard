'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, errMsg } from './api';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api(`/auth/${mode}`, { method: 'POST', json: Object.fromEntries(new FormData(e.currentTarget)) });
      router.push('/dashboard');
    } catch (err) { setError(errMsg(err)); setBusy(false); }
  }

  return (
    <main className="wrap narrow">
      <h1>{mode === 'login' ? 'Log in to Velo' : 'Create a Velo account'}</h1>
      <form onSubmit={submit}>
        {mode === 'register' && (<><label htmlFor="name">Business name</label><input id="name" name="name" required maxLength={120} /></>)}
        <label htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" />
        <label htmlFor="password">Password{mode === 'register' && ' (12+ characters)'}</label>
        <input id="password" name="password" type="password" required minLength={12} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        {error && <p className="error" role="alert">{error}</p>}
        <p><button className="primary" disabled={busy}>{mode === 'login' ? 'Log in' : 'Create account'}</button></p>
      </form>
      <p className="muted">{mode === 'login' ? <>No account? <Link href="/register">Register</Link></> : <>Have an account? <Link href="/login">Log in</Link></>}</p>
    </main>
  );
}
