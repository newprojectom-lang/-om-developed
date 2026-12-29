import React, { useEffect, useState } from 'react';
import { ArrowLeft, Wallet as WalletIcon } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { UserProfile, WalletTransaction } from '../types';

interface WalletRequest {
  id: string;
  amountInr: number;
  utrReference?: string;
  upiId?: string;
  accountName?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: number;
}
interface WalletScreenProps {
  user: UserProfile | null;
  onRequireAuth: () => void;
  onBack: () => void;
}
const statusLabel = (status: string) => status === 'APPROVED' ? 'Success' : status === 'REJECTED' ? 'Failed' : 'Pending';
const statusStyle = (status: string) => status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : status === 'REJECTED' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700';

export const WalletScreen: React.FC<WalletScreenProps> = ({ user, onRequireAuth, onBack }) => {
  const [balance, setBalance] = useState(user?.walletBalanceInr ?? 0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [deposits, setDeposits] = useState<WalletRequest[]>([]);
  const [withdrawals, setWithdrawals] = useState<WalletRequest[]>([]);
  const [tab, setTab] = useState<'deposit' | 'withdraw'>('deposit');
  const [amount, setAmount] = useState('50');
  const [depositUpiId, setDepositUpiId] = useState('8979466257@mbk');
  const [paymentStarted, setPaymentStarted] = useState(false);
  const [utr, setUtr] = useState('');
  const [upiId, setUpiId] = useState('');
  const [accountName, setAccountName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const load = async () => {
    if (!user) return;
    const res = await apiRequest<{
      walletBalanceInr: number;
      transactions: WalletTransaction[];
      depositRequests: WalletRequest[];
      withdrawalRequests: WalletRequest[];
    }>('/api/wallet/summary', { auth: 'user' });
    if (res.ok) {
      setBalance(res.data.walletBalanceInr);
      setTransactions(res.data.transactions || []);
      setDeposits(res.data.depositRequests || []);
      setWithdrawals(res.data.withdrawalRequests || []);
    }
  };
  useEffect(() => { load(); }, [user]);
  useEffect(() => {
    fetch('/api/wallet/config').then(r => r.json()).then(data => { if (data.depositUpiId) setDepositUpiId(data.depositUpiId); }).catch(() => {});
  }, []);
  const openDepositPayment = () => {
    const value = Number(amount);
    if (!Number.isInteger(value) || value < 50) { setMessage({ ok: false, text: 'Minimum deposit ₹50 hai.' }); return; }
    if (!depositUpiId) { setMessage({ ok: false, text: 'Deposit UPI ID abhi configure nahi hai.' }); return; }
    const params = new URLSearchParams({ pa: depositUpiId, pn: 'OM EARNS', am: value.toFixed(2), cu: 'INR', tn: 'OM EARNS Wallet Deposit' });
    window.location.href = 'upi://pay?' + params.toString();
    setPaymentStarted(true);
    setMessage({ ok: true, text: 'Payment complete karke wapas aao aur UTR enter karo.' });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { onRequireAuth(); return; }
    const value = Number(amount);
    if (!Number.isInteger(value) || value < 50) {
      setMessage({ ok: false, text: 'Minimum amount ₹50 hai.' }); return;
    }
    if (tab === 'deposit' && utr.trim().length < 6) {
      setMessage({ ok: false, text: 'Valid UTR / payment reference enter karein.' }); return;
    }
    if (tab === 'withdraw' && (!upiId.trim() || accountName.trim().length < 2)) {
      setMessage({ ok: false, text: 'UPI ID aur account holder name enter karein.' }); return;
    }
    setBusy(true); setMessage(null);
    const res = tab === 'deposit'
      ? await apiRequest('/api/wallet/deposit', { method: 'POST', auth: 'user', body: { amountInr: value, utrReference: utr.trim() } })
      : await apiRequest('/api/wallet/withdraw', { method: 'POST', auth: 'user', body: { amountInr: value, upiId: upiId.trim(), accountName: accountName.trim() } });
    setBusy(false);
    if (!res.ok) { setMessage({ ok: false, text: res.error || 'Request submit nahi hui.' }); return; }
    setMessage({ ok: true, text: tab === 'deposit' ? 'Deposit request submit ho gayi. Verification ke baad balance update hoga.' : 'Withdrawal request submit ho gayi. Admin review ke baad status update hoga.' });
    setUtr(''); setUpiId(''); setAccountName(''); setPaymentStarted(false);
    await load();
  };

  const history = tab === 'deposit' ? deposits : withdrawals;
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-5 animate-fade-up">
      <button type="button" onClick={onBack} className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-medium text-[#47607E]"><ArrowLeft className="h-4 w-4" />Home</button>
      <h1 className="text-2xl font-black text-[#092B61]">Wallet</h1>
      {!user ? (
        <div className="mt-5 rounded-3xl bg-white p-6 text-center shadow-sm">
          <WalletIcon className="mx-auto h-10 w-10 text-blue-600" />
          <p className="mt-3 text-sm text-slate-600">Sign in to view wallet and requests.</p>
          <button onClick={onRequireAuth} className="mt-4 rounded-xl bg-[#092B61] px-6 py-3 text-sm font-bold text-white">Sign In</button>
        </div>
      ) : (
        <>
          <div className="mt-4 rounded-2xl bg-gradient-to-r from-[#123B78] to-[#287BC6] p-4 text-white">
            <p className="text-xs font-semibold text-white/80">Wallet Balance</p>
            <p className="mt-1 text-3xl font-black tabular-nums">₹{balance}</p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 rounded-full border border-blue-200 bg-white p-1">
            <button type="button" onClick={() => { setTab('deposit'); setMessage(null); }} className={`rounded-full py-3 text-sm font-bold ${tab === 'deposit' ? 'bg-[#1767B8] text-white' : 'text-slate-700'}`}>Deposit</button>
            <button type="button" onClick={() => { setTab('withdraw'); setMessage(null); }} className={`rounded-full py-3 text-sm font-bold ${tab === 'withdraw' ? 'bg-[#1767B8] text-white' : 'text-slate-700'}`}>Withdrawal</button>
          </div>
          <form onSubmit={submit} className="mt-4 space-y-3 rounded-3xl bg-white p-5 shadow-sm">
            <h2 className="font-bold text-[#092B61]">{tab === 'deposit' ? 'Deposit Amount' : 'Withdrawal Amount'}</h2>
            <input type="number" min="50" step="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Amount in ₹" className="min-h-12 w-full rounded-xl border border-sky-200 bg-[#F8FCFF] px-4 text-sm outline-none focus:border-blue-500" required />
            {tab === 'deposit' ? (
              <>
              {!paymentStarted && <button type="button" onClick={openDepositPayment} className="min-h-12 w-full rounded-xl bg-gradient-to-r from-[#1767B8] to-[#0878F9] text-sm font-extrabold text-white">Pay ₹{Number(amount || 0)} with UPI</button>}
              <input value={utr} onChange={e => setUtr(e.target.value)} placeholder="UTR / Payment Reference" className="min-h-12 w-full rounded-xl border border-sky-200 bg-[#F8FCFF] px-4 text-sm outline-none focus:border-blue-500" required />
              </>
            ) : (
              <>
                <input value={accountName} onChange={e => setAccountName(e.target.value)} placeholder="UPI account holder name" className="min-h-12 w-full rounded-xl border border-sky-200 bg-[#F8FCFF] px-4 text-sm outline-none focus:border-blue-500" required />
                <input value={upiId} onChange={e => setUpiId(e.target.value)} placeholder="UPI ID (example@upi)" className="min-h-12 w-full rounded-xl border border-sky-200 bg-[#F8FCFF] px-4 text-sm outline-none focus:border-blue-500" required />
              </>
            )}
            {message && <p className={`rounded-xl px-3 py-2 text-xs font-semibold ${message.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{message.text}</p>}
            <button type="submit" disabled={busy} className="min-h-12 w-full rounded-xl bg-[#092B61] text-sm font-bold text-white disabled:opacity-60">{busy ? 'Submitting…' : tab === 'deposit' ? 'Submit Deposit Request' : 'Submit Withdrawal Request'}</button>
          </form>
          <section className="mt-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-[#092B61]">{tab === 'deposit' ? 'Deposit History' : 'Withdrawal History'}</h2>
              <span className="text-xs text-slate-500">{history.length} requests</span>
            </div>
            {history.length === 0 ? <div className="rounded-2xl bg-white p-5 text-center text-sm text-slate-500">No {tab} history yet.</div> : (
              <div className="divide-y divide-sky-100 rounded-2xl bg-white shadow-sm">
                {history.map(item => <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0"><p className="font-bold text-[#092B61]">₹{item.amountInr}</p><p className="truncate text-xs text-slate-500">{item.utrReference || item.upiId || 'Request'} · {new Date(item.createdAt).toLocaleString()}</p></div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${statusStyle(item.status)}`}>{statusLabel(item.status)}</span>
                </div>)}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
