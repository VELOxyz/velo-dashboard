'use client';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, errMsg, txUrl } from '../../../lib/api';
import { Copy } from '../../../lib/Copy';

type Key = { id: string; prefix: string; name: string; last_used_at: string | null; created_at: string };
type Hook = { id: string; url: string; events: string[]; created_at: string };
type Delivery = { id: number; event_type: string; status: string; attempts: number; response_status: number | null; last_error: string | null; created_at: string };
type Settlement = { id: string; amount_usdc: string; status: string; tx_hash: string | null; error: string | null; created_at: string };

export default function Settings() {
  const router = useRouter();
  const [me, setMe] = useState<{ name: string; stellar_address: string | null } | null>(null);
  const [keys, setKeys] = useState<Key[]>([]);
  const [hooks, setHooks] = useState<Hook[]>([]);
  const [settle, setSettle] = useState<{ unsettled_usdc: string; data: Settlement[] } | null>(null);
  const [deliveries, setDeliveries] = useState<Record<string, Delivery[]>>({});
  const [secret, setSecret] = useState<{ label: string; value: string } | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const load = useCallback(async () => {
    try {
      const [m, k, h, s] = await Promise.all([api('/me'), api<Key[]>('/api-keys'), api<Hook[]>('/webhooks'), api('/settlements')]);
      setMe(m); setKeys(k); setHooks(h); setSettle(s);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return router.push('/login');
      setError(errMsg(e));
    }
  }, [router]);
  useEffect(() => { void load(); }, [load]);

  const run = (fn: () => Promise<void>) => async (e?: React.FormEvent) => {
    e?.preventDefault(); setError(''); setSaved('');
    try { await fn(); await load(); } catch (err) { setError(errMsg(err)); }
  };
  const field = (e: React.FormEvent | undefined, name: string) => String(new FormData(e?.currentTarget as HTMLFormElement).get(name) ?? '').trim();

  return (
    <>
      <h1>Settings</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {secret && (
        <div className="notice" role="status">
          <strong>{secret.label}</strong> — shown once. Store it now.<br />
          <span className="mono">{secret.value}</span> <Copy text={secret.value} /> · <button className="link" onClick={() => setSecret(null)}>I saved it</button>
        </div>
      )}

      <h2>Payout address</h2>
      <p className="muted">Settlements are sent here daily in USDC. The account needs a USDC trustline.</p>
      {me && (
        <form className="row" onSubmit={async (e) => {
            e.preventDefault();
            const v = field(e, 'stellar_address');
            setError(''); setSaved('');
            try { await api('/me', { method: 'PATCH', json: { stellar_address: v || null } }); setSaved('Payout address saved.'); await load(); } catch (err) { setError(errMsg(err)); }
          }}>
          <div><label htmlFor="addr">Stellar address (G…)</label><input id="addr" name="stellar_address" className="mono" defaultValue={me.stellar_address ?? ''} /></div>
          <button className="primary">Save</button>
        </form>
      )}
      {saved && <p role="status">{saved}</p>}

      <h2>Settlements</h2>
      {settle && <p>Unsettled balance: <span className="mono">{settle.unsettled_usdc} USDC</span></p>}
      {settle?.data.length ? (
        <table>
          <thead><tr><th>Date</th><th>Amount</th><th>Status</th><th>Transaction</th></tr></thead>
          <tbody>{settle.data.map((s) => (
            <tr key={s.id}>
              <td>{new Date(s.created_at).toLocaleString()}</td><td className="mono">{s.amount_usdc}</td>
              <td><span className="badge">{s.status}</span>{s.error && <div className="muted">{s.error}</div>}</td>
              <td>{s.tx_hash ? <a className="mono" href={txUrl(s.tx_hash)} target="_blank" rel="noreferrer">{s.tx_hash.slice(0, 12)}…</a> : '—'}</td>
            </tr>))}</tbody>
        </table>
      ) : <p className="muted">No settlements yet.</p>}

      <h2>API keys</h2>
      <form className="row" onSubmit={async (e) => {
        e.preventDefault(); const name = field(e, 'name'); setError('');
        try { const k = await api('/api-keys', { method: 'POST', json: { name } }); setSecret({ label: 'API key', value: k.key }); (e.target as HTMLFormElement).reset(); await load(); } catch (err) { setError(errMsg(err)); }
      }}>
        <div><label htmlFor="kname">Key name</label><input id="kname" name="name" required maxLength={80} placeholder="Production server" /></div>
        <button className="primary">Create key</button>
      </form>
      {keys.length ? (
        <table>
          <thead><tr><th>Name</th><th>Key</th><th>Last used</th><th></th></tr></thead>
          <tbody>{keys.map((k) => (
            <tr key={k.id}>
              <td>{k.name}</td><td className="mono">{k.prefix}…</td><td>{k.last_used_at ? new Date(k.last_used_at).toLocaleString() : 'Never'}</td>
              <td><button className="link" onClick={run(() => api(`/api-keys/${k.id}`, { method: 'DELETE' }))}>Revoke</button></td>
            </tr>))}</tbody>
        </table>
      ) : <p className="muted">No API keys.</p>}

      <h2>Webhooks</h2>
      <p className="muted">We POST <span className="mono">invoice.paid</span> events signed with <span className="mono">x-velo-signature</span>.</p>
      <form className="row" onSubmit={async (e) => {
        e.preventDefault(); const url = field(e, 'url'); setError('');
        try { const h = await api('/webhooks', { method: 'POST', json: { url } }); setSecret({ label: 'Webhook signing secret', value: h.secret }); (e.target as HTMLFormElement).reset(); await load(); } catch (err) { setError(errMsg(err)); }
      }}>
        <div><label htmlFor="hurl">Endpoint URL (https)</label><input id="hurl" name="url" type="url" required placeholder="https://example.com/velo" /></div>
        <button className="primary">Add endpoint</button>
      </form>
      {hooks.length ? hooks.map((h) => (
        <div className="card" key={h.id}>
          <div className="row">
            <span className="mono" style={{ wordBreak: 'break-all' }}>{h.url}</span>
            <button className="link" onClick={async () => { try { setDeliveries({ ...deliveries, [h.id]: await api(`/webhooks/${h.id}/deliveries`) }); } catch (e) { setError(errMsg(e)); } }}>Deliveries</button>
            <button className="link" onClick={run(() => api(`/webhooks/${h.id}`, { method: 'DELETE' }))}>Delete</button>
          </div>
          {deliveries[h.id] && (deliveries[h.id].length ? (
            <table>
              <thead><tr><th>#</th><th>Event</th><th>Status</th><th>Attempts</th><th>Response</th><th></th></tr></thead>
              <tbody>{deliveries[h.id].map((d) => (
                <tr key={d.id}>
                  <td>{d.id}</td><td className="mono">{d.event_type}</td><td>{d.status}</td><td>{d.attempts}</td>
                  <td>{d.response_status ?? d.last_error ?? '—'}</td>
                  <td>{d.status !== 'delivered' && <button className="link" onClick={run(() => api(`/webhooks/deliveries/${d.id}/retry`, { method: 'POST' }))}>Retry</button>}</td>
                </tr>))}</tbody>
            </table>
          ) : <p className="muted">No deliveries yet.</p>)}
        </div>
      )) : <p className="muted">No endpoints.</p>}
    </>
  );
}
