'use client';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, errMsg } from '../../lib/api';
import { Copy } from '../../lib/Copy';

type Invoice = { id: string; description: string; amount_usdc: string; gross_usdc: string; status: string; expires_at: string; created_at: string };

export default function Dashboard() {
  const router = useRouter();
  const [rows, setRows] = useState<Invoice[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (after: string | null, reset: boolean) => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ limit: '20', ...(status && { status }), ...(after && { cursor: after }) });
      const r = await api<{ data: Invoice[]; next_cursor: string | null }>(`/invoices?${q}`);
      setRows((prev) => (reset ? r.data : [...prev, ...r.data]));
      setCursor(r.next_cursor);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return router.push('/login');
      setError(errMsg(e));
    } finally { setLoading(false); }
  }, [status, router]);

  useEffect(() => { void load(null, true); }, [load]);

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    try {
      const inv = await api('/invoices', { method: 'POST', json: { amount_usdc: f.get('amount_usdc'), description: f.get('description'), expires_in_minutes: Number(f.get('expires_in_minutes')) } });
      setCreated(inv.payment_url);
      e.currentTarget.reset();
      await load(null, true);
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  }

  return (
    <>
      <h1>Invoices</h1>
      <form className="card" onSubmit={create}>
        <div className="row">
          <div><label htmlFor="amount">Amount (USDC)</label><input id="amount" name="amount_usdc" required inputMode="decimal" pattern="\d{1,7}(\.\d{1,7})?" placeholder="25.00" /></div>
          <div><label htmlFor="desc">Description</label><input id="desc" name="description" maxLength={500} /></div>
          <div><label htmlFor="exp">Expires in (min)</label><input id="exp" name="expires_in_minutes" type="number" min={5} max={10080} defaultValue={60} /></div>
          <button className="primary" disabled={busy}>Create invoice</button>
        </div>
        {created && <p className="notice">Payment link: <a href={created} className="mono">{created}</a> <Copy text={created} /></p>}
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      <label htmlFor="status">Status</label>
      <select id="status" value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 200 }}>
        <option value="">All</option>
        {['pending', 'paid', 'expired', 'cancelled'].map((s) => <option key={s}>{s}</option>)}
      </select>
      {!loading && rows.length === 0 ? (
        <p className="muted">No invoices yet. Create one above and share the link.</p>
      ) : (
        <table>
          <thead><tr><th>Description</th><th>Amount</th><th>Payer pays</th><th>Status</th><th>Created</th><th></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.description || <span className="muted">—</span>}</td>
                <td className="mono">{r.amount_usdc}</td>
                <td className="mono">{r.gross_usdc}</td>
                <td><span className={`badge ${r.status}`}>{r.status}</span></td>
                <td>{new Date(r.created_at).toLocaleString()}</td>
                <td><a href={`/pay/${r.id}`}>Link</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {cursor && <p><button disabled={loading} onClick={() => load(cursor, false)}>Load more</button></p>}
    </>
  );
}
