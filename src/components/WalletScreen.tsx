import React, { useEffect, useState } from 'react';
import { ArrowLeft, ShieldAlert, Wallet as WalletIcon } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { UserProfile, WalletTransaction } from '../types';

interface WalletScreenProps {
  user: UserProfile | null;
  onRequireAuth: () => void;
  onBack: () => void;
}

export const WalletScreen: React.FC<WalletScreenProps> = ({ user, onRequireAuth, onBack }) => {
  const [balanceInr, setBalanceInr] = useState(user?.walletBalanceInr ?? 0);
  const [gamePoints, setGamePoints] = useState(user?.gamePointsBalance ?? 0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [amountInr, setAmountInr] = useState('100');
  const [servicePurpose, setServicePurpose] = useState('Agent Offer / Bot Task');
  const [utrReference, setUtrReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [walletTab, setWalletTab] = useState<'deposit' | 'withdraw'>('deposit');

  const loadWallet = () => {
    if (!user) return;
    apiRequest<{
      walletBalanceInr: number;
      gamePointsBalance: number;
      transactions: WalletTransaction[];
    }>('/api/wallet/summary', { auth: 'user' }).then((res) => {
      if (res.ok) {
        setBalanceInr(res.data.walletBalanceInr);
        setGamePoints(res.data.gamePointsBalance);
        setTransactions(res.data.transactions || []);
      }
    });
  };

  useEffect(() => {
    loadWallet();
  }, [user]);

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!Number.isInteger(Number(amountInr)) || Number(amountInr) < 100) {
      setFeedback({ type: 'err', text: 'Minimum deposit amount is ₹100.' });
      return;
    }
    setFeedback(null);
    setSubmitting(true);
    const res = await apiRequest('/api/wallet/deposit', {
      method: 'POST',
      auth: 'user',
      body: {
        amountInr: Number(amountInr),
        servicePurpose: servicePurpose.trim(),
        utrReference: utrReference.trim(),
      },
    });
    setSubmitting(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Deposit request failed.' });
      return;
    }
    setUtrReference('');
    setFeedback({
      type: 'ok',
      text: 'Deposit request submitted for manual admin verification.',
    });
    loadWallet();
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-sm font-medium text-[#47607E] hover:text-[#0B1F3A]"
      >
        <ArrowLeft className="h-4 w-4" />
        Home
      </button>

      <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">Wallet</h1>
      <p className="mt-1 text-sm text-[#47607E]">
        Non-gaming service balance kept strictly separate from virtual game points.
      </p>

      {!user ? (
        <div className="mt-6 rounded-3xl bg-white p-6 text-center shadow-[0_8px_28px_rgba(14,165,233,0.09)]">
          <WalletIcon className="mx-auto h-10 w-10 text-[#0EA5E9]" />
          <p className="mt-3 text-sm text-[#47607E]">Sign in to view your wallet and history.</p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="mt-5 min-h-[48px] rounded-2xl bg-[#0B1F3A] px-6 text-sm font-semibold text-white"
          >
            Sign In
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {/* Separate Balances */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-3xl bg-white p-6 shadow-[0_8px_28px_rgba(14,165,233,0.09)]">
              <div className="text-xs font-medium text-[#47607E]">Service Wallet (INR)</div>
              <div className="mt-1 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
                ₹{balanceInr}
              </div>
              <div className="mt-2 text-xs text-[#47607E]">
                For authorized non-gaming services only
              </div>
            </div>

            <div className="rounded-3xl bg-[#E0F2FE] p-6">
              <div className="text-xs font-medium text-[#0B1F3A]">Virtual Game Points</div>
              <div className="mt-1 font-display text-3xl font-bold text-[#0B1F3A] tabular-nums">
                {gamePoints} pts
              </div>
              <div className="mt-2 text-xs text-[#47607E]">
                Non-redeemable · No cash withdrawal
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl bg-white px-4 py-3 text-xs text-[#47607E] shadow-sm">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
            <span>
              Game points cannot be converted into money or withdrawn. Deposits are verified manually
              by admin strictly for legitimate non-gaming services.
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-full border border-[#0DB889] bg-white p-1">
            <button type="button" onClick={() => setWalletTab('deposit')}
              className={`rounded-full px-4 py-3 text-sm font-bold ${walletTab === 'deposit' ? 'bg-[#0DB889] text-white' : 'text-slate-700'}`}>
              Deposit
            </button>
            <button type="button" onClick={() => setWalletTab('withdraw')}
              className={`rounded-full px-4 py-3 text-sm font-bold ${walletTab === 'withdraw' ? 'bg-[#0DB889] text-white' : 'text-slate-700'}`}>
              Withdrawal
            </button>
          </div>
          {walletTab === 'deposit' ? (
          <form
            onSubmit={handleDeposit}
            className="rounded-3xl bg-white p-6 shadow-[0_8px_28px_rgba(14,165,233,0.09)] space-y-4"
          >
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">
              Add Money to Service Wallet
            </h2>
            <div className="rounded-2xl border border-blue-100 bg-[#F0F8FF] p-4">
              <p className="text-sm font-extrabold text-[#123B78]">Why add money?</p>
              <p className="mt-1 text-xs leading-5 text-slate-600">Your approved wallet balance can be used for Agent Packs and eligible Bot Task unlocks. It is a service balance, separate from non-redeemable game points.</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-semibold text-[#123B78]">
                <span>40 Agents — ₹99</span><span>50 Agents — ₹120</span>
                <span>80 Agents — ₹149</span><span>100 Agents — ₹199</span>
              </div>
              <p className="mt-2 text-[11px] leading-5 text-slate-500">Wallet top-up minimum is ₹100. The ₹99 Agent Pack can still be requested with its direct UPI payment option on the Agent page.</p>
            </div>
            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 space-y-2">
              <p className="text-sm font-bold text-[#0B1F3A]">Pay using UPI</p>
              <div className="flex flex-col items-center gap-2 rounded-xl bg-white p-3">
                <img
                  src="/laxmi-devi-upi-qr.jpg"
                  alt="Laxmi Devi UPI Payment QR Code"
                  className="h-auto max-h-64 w-full max-w-64 rounded-lg object-contain"
                />
                <p className="text-xs font-semibold text-slate-600">
                  Scan this QR using your UPI app
                </p>
              </div>
              <p className="text-xs text-slate-600">Receiver name: Laxmi Devi</p>
              <p className="select-all break-all text-sm font-bold text-[#0B1F3A]">8979466257@mbk</p>
              <a
                href={`upi://pay?pa=8979466257%40mbk&pn=Laxmi%20Devi&am=${encodeURIComponent(amountInr)}&cu=INR&tn=OM%20DEVELOPED%20Service%20Deposit`}
                className="flex min-h-11 items-center justify-center rounded-xl bg-[#0DB889] px-4 text-sm font-bold text-white"
              >
                Open UPI App to Pay ₹{amountInr || '0'}
              </a>
              <p className="text-xs leading-5 text-slate-600">
                Payment ke waqt UPI app mein receiver name zaroor check karein.
                Payment ke baad UTR yahan submit karein. Balance admin verification
                ke baad hi credit hoga.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                  Amount (₹) — Minimum ₹100
                </label>
                <input
                  type="number"
                  min={100}
                  max={50000}
                  value={amountInr}
                  onChange={(e) => setAmountInr(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3.5 text-sm tabular-nums outline-none focus:border-[#0EA5E9]"
                />
                <p className="mt-1 text-xs font-medium text-slate-500">Minimum deposit: ₹100</p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                  UTR / Payment Reference
                </label>
                <input
                  type="text"
                  value={utrReference}
                  onChange={(e) => setUtrReference(e.target.value)}
                  placeholder="Enter payment reference"
                  className="w-full min-h-[44px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3.5 text-sm outline-none focus:border-[#0EA5E9]"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                Service Purpose
              </label>
              <select
                value={servicePurpose}
                onChange={(e) => setServicePurpose(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3.5 text-sm outline-none focus:border-[#0EA5E9]"
              >
                <option value="Agent Pack purchase">Agent Pack purchase</option>
                <option value="Bot Task unlock">Bot Task unlock</option>
                <option value="Gmail Productivity Service">Gmail Productivity Service</option>
                <option value="General service wallet balance">General service wallet balance</option>
              </select>
            </div>
            {feedback && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                  feedback.type === 'ok' ? 'bg-[#E0F2FE] text-[#0B1F3A]' : 'bg-red-50 text-red-700'
                }`}
              >
                {feedback.text}
              </div>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-2xl bg-[#0B1F3A] text-sm font-semibold text-white hover:bg-[#132F55] disabled:opacity-60"
            >
              {submitting ? 'Submitting…' : 'Submit Deposit Request'}
            </button>
          </form>
          ) : (
            <div className="rounded-3xl bg-white p-6 text-center shadow-sm">
              <WalletIcon className="mx-auto mb-3 h-10 w-10 text-[#0DB889]" />
              <h2 className="text-lg font-bold text-slate-900">Withdrawal</h2>
              <p className="mt-2 text-sm text-slate-600">Withdrawal requests are coming soon.</p>
              <p className="mt-2 text-xs text-slate-400">Payout verification and admin approval backend must be completed before withdrawals are enabled.</p>
            </div>
          )}
          <div className="rounded-3xl bg-[#0DB889] p-4 text-white">
            <p className="text-xs font-semibold text-white/80">Total Service Balance</p>
            <p className="mt-1 text-3xl font-black">₹{balanceInr}</p>
          </div>

          {/* Transaction History */}
          <div>
            <h2 className="mb-3 font-display text-base font-bold text-[#0B1F3A]">
              Transaction History
            </h2>
            {transactions.length === 0 ? (
              <div className="rounded-3xl bg-white p-6 text-center text-sm text-[#47607E]">
                No transactions yet.
              </div>
            ) : (
              <div className="divide-y divide-[#E0F2FE] rounded-3xl bg-white shadow-[0_6px_22px_rgba(14,165,233,0.08)]">
                {transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between gap-3 px-5 py-4">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#0B1F3A]">
                        {tx.description}
                      </div>
                      <div className="text-xs text-[#47607E]">
                        {tx.status} · {new Date(tx.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div
                      className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                        tx.amount >= 0 ? 'text-emerald-700' : 'text-[#0B1F3A]'
                      }`}
                    >
                      {tx.amount >= 0 ? '+' : ''}
                      {tx.currency === 'INR' ? `₹${tx.amount}` : `${tx.amount} pts`}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
