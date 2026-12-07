'use client';
import { getAddress, requestAccess, signTransaction } from '@stellar/freighter-api';
import { useParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { api, ApiError, errMsg, txUrl } from '../../../lib/api';
import { Copy } from '../../../lib/Copy';

type Invoice = {
  id: string; merchant_name: string; description: string; amount_usdc: string; fee_usdc: string; gross_usdc: string;
  status: string; tx_hash: string | null; network: 'testnet' | 'mainnet'; network_passphrase: string;
  pay: { destination: string; amount: string; asset_code: string; memo: string; sep7: string };
};

const HORIZON = { testnet: 'https://horizon-testnet.stellar.org', mainnet: 'https://horizon.stellar.org' };

export default function Checkout() {
  const { id } = useParams<{ id: string }>();
  const [inv, setInv] = useState<Invoice | null>(null);
  const [missing, setMissing] = useState(false);
  const [status, setStatus] = useState<{ status: string; tx_hash: string | null } | null>(null);
  const [connected, setConnected] = useState(true);
  const [embedded, setEmbedded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setEmbedded(new URLSearchParams(location.search).get('embedded') === 'true');
    api<Invoice>(`/public/invoices/${id}`)
      .then((i) => { setInv(i); setStatus({ status: i.status, tx_hash: i.tx_hash }); })
      .catch((e) => (e instanceof ApiError && (e.status === 404 || e.status === 400) ? setMissing(true) : setError(errMsg(e))));
  }, [id]);

  useEffect(() => {
    if (!inv) return;
    const es = new EventSource(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'}/public/invoices/${id}/events`);
    es.onmessage = (m) => { setConnected(true); setStatus(JSON.parse(m.data)); };
    es.onerror = () => setConnected(false); // EventSource reconnects on its own
    return () => es.close();
  }, [inv, id]);

  useEffect(() => {
    if (!embedded || status?.status !== 'paid' || !document.referrer) return;
    window.parent.postMessage({ type: 'VELO_PAID', invoiceId: id, txHash: status.tx_hash }, new URL(document.referrer).origin);
  }, [embedded, status, id]);

  async function payWithFreighter() {
    if (!inv) return;
    setBusy(true); setError('');
    try {
      const access = await requestAccess();
      if (access.error) throw new Error(access.error.message ?? 'Freighter access denied');
      const { address, error: addrErr } = await getAddress();
      if (addrErr || !address) throw new Error('Could not read your Freighter address. Is Freighter installed and unlocked?');
      const { xdr } = await api<{ xdr: string }>(`/public/invoices/${id}/prepare-tx?payer=${address}`);
      const signed = await signTransaction(xdr, { networkPassphrase: inv.network_passphrase, address });
      if (signed.error) throw new Error(signed.error.message ?? 'Signing cancelled');
      const res = await fetch(`${HORIZON[inv.network]}/transactions`, { method: 'POST', body: new URLSearchParams({ tx: signed.signedTxXdr }) });
      if (!res.ok) {
        const b = await res.json().catch(() => ({}));
        const codes = b?.extras?.result_codes;
        throw new Error(codes?.operations?.includes('op_underfunded') ? 'Not enough USDC in this account.' : codes?.operations?.includes('op_no_trust') ? 'This account has no USDC trustline.' : `Stellar rejected the transaction${codes ? `: ${JSON.stringify(codes)}` : ''}`);
      }
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }

  if (missing) return <main className="wrap narrow center"><h1>Invoice not found</h1><p className="muted">Check the link with the merchant.</p></main>;
  if (!inv || !status) return <main className="wrap narrow center"><p>{error || 'Loading…'}</p></main>;

  const s = status.status;
  return (
    <>
      {!embedded && <header className="bar"><span className="logo">VELO</span></header>}
      <main className="wrap narrow">
        <p className="muted">{inv.merchant_name}</p>
        {inv.description && <h1 style={{ marginTop: 0 }}>{inv.description}</h1>}
        <p className="mono" style={{ fontSize: 32, margin: '8px 0' }}>{inv.gross_usdc.replace(/\.?0+$/, '')} USDC</p>
        <p className="muted mono">{inv.amount_usdc} + {inv.fee_usdc} fee</p>

        <div aria-live="polite">
          {s === 'paid' && (
            <div className="card center">
              <div className="check" aria-hidden>✓</div>
              <h2 style={{ marginTop: 16 }}>Paid</h2>
              {status.tx_hash && <a className="mono" href={txUrl(status.tx_hash, inv.network)} target="_blank" rel="noreferrer">{status.tx_hash.slice(0, 16)}…</a>}
            </div>
          )}
          {(s === 'expired' || s === 'cancelled') && <div className="card center"><h2>Invoice {s}</h2><p className="muted">Ask {inv.merchant_name} for a new payment link.</p></div>}
          {s === 'pending' && <p>{connected ? 'Waiting for payment…' : 'Checking payment status…'}</p>}
        </div>

        {s === 'pending' && (
          <>
            <div className="center card">
              <QRCodeSVG value={inv.pay.sep7} size={220} fgColor="#0D0D0D" level="M" />
              <p className="muted">Scan with a Stellar wallet (LOBSTR, Solar, Freighter mobile)</p>
              <a href={inv.pay.sep7}>Open in wallet</a>
            </div>
            <details>
              <summary>Pay manually</summary>
              <p className="notice">Include the memo exactly. Without it we cannot match your payment.</p>
              <p>Send <span className="mono">{inv.pay.amount} {inv.pay.asset_code}</span> to</p>
              <p className="mono" style={{ wordBreak: 'break-all' }}>{inv.pay.destination} <Copy text={inv.pay.destination} /></p>
              <p>Memo (ID): <span className="mono">{inv.pay.memo}</span> <Copy text={inv.pay.memo} /></p>
            </details>
            <p className="center muted">or pay with Freighter</p>
            <p className="center"><button className="primary" onClick={payWithFreighter} disabled={busy}>{busy ? 'Waiting for Freighter…' : 'Pay with Freighter'}</button></p>
            {error && <p className="error" role="alert">{error}</p>}
            {inv.network === 'testnet' && <p className="muted center">Testnet. No real money moves.</p>}
          </>
        )}
      </main>
    </>
  );
}
