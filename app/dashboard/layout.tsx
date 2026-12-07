'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return (
    <>
      <nav className="bar">
        <Link href="/dashboard" className="logo">VELO</Link>
        <Link href="/dashboard">Invoices</Link>
        <Link href="/dashboard/settings">Settings</Link>
        <button className="link" onClick={async () => { await api('/auth/logout', { method: 'POST' }).catch(() => undefined); router.push('/login'); }}>Log out</button>
      </nav>
      <main className="wrap">{children}</main>
    </>
  );
}
