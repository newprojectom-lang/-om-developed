import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, Gift } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { ReferralRecord, UserProfile } from '../types';

interface ReferScreenProps {
  user: UserProfile | null;
  onRequireAuth: () => void;
  onUserUpdated: (user: UserProfile) => void;
  onBack: () => void;
}

export const ReferScreen: React.FC<ReferScreenProps> = ({
  user,
  onRequireAuth,
  onUserUpdated,
  onBack,
}) => {
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [verifiedCount, setVerifiedCount] = useState(0);
  const [progressToNext, setProgressToNext] = useState(0);
  const [applyCode, setApplyCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadReferrals = () => {
    if (!user) return;
    apiRequest<{
      verifiedCount: number;
      progressToNext: number;
      referrals: ReferralRecord[];
    }>('/api/referrals/mine', { auth: 'user' }).then((res) => {
      if (res.ok) {
        setVerifiedCount(res.data.verifiedCount);
        setProgressToNext(res.data.progressToNext);
        setReferrals(res.data.referrals || []);
      }
    });
  };

  useEffect(() => {
    loadReferrals();
  }, [user]);

  const handleCopy = async () => {
    if (!user) return;
    try {
      await navigator.clipboard.writeText(user.referralCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setFeedback(null);
    setSubmitting(true);
    const res = await apiRequest<{ message: string; user: UserProfile }>('/api/referrals/apply', {
      method: 'POST',
      auth: 'user',
      body: { code: applyCode.trim().toUpperCase() },
    });
    setSubmitting(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Could not apply code.' });
      return;
    }
    onUserUpdated(res.data.user);
    setApplyCode('');
    setFeedback({ type: 'ok', text: res.data.message });
    loadReferrals();
  };

  const pct = Math.min(100, (progressToNext / 10) * 100);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-sm font-medium text-[#47607E] hover:text-[#092B61]"
      >
        <ArrowLeft className="h-4 w-4" />
        Home
      </button>

      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#102D59] via-[#1767B8] to-[#0878F9] p-6 text-white shadow-xl animate-fade-up"><div className="absolute -right-7 -top-8 h-32 w-32 rounded-full bg-white/10 animate-pulse" /><div className="relative flex items-center gap-3"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15"><Gift className="h-8 w-8 text-amber-300" /></div><div><h1 className="text-2xl font-black">Refer & Earn</h1><p className="mt-1 text-xs text-blue-100">Share your code · Grow together</p></div></div><p className="relative mt-4 text-sm text-blue-50">Invite friends and earn rewards after genuine referrals are verified.</p></div>
      <p className="mt-1 text-sm text-[#47607E]">
        10 genuine, admin-verified referrals earn 5 Agents.
      </p>

      {!user ? (
        <div className="mt-6 rounded-3xl bg-white p-6 text-center shadow-[0_8px_28px_rgba(14,165,233,0.09)]">
          <Gift className="mx-auto h-10 w-10 text-[#0878F9]" />
          <p className="mt-3 text-sm text-[#47607E]">
            Sign in to get your unique referral code and track verified progress.
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="mt-5 min-h-[48px] rounded-2xl bg-[#092B61] px-6 text-sm font-semibold text-white hover:bg-[#132F55]"
          >
            Sign In
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {/* Unique Referral Code Card */}
          <div className="rounded-3xl border border-blue-100 bg-gradient-to-br from-white to-blue-50 p-6 shadow-[0_8px_28px_rgba(14,165,233,0.12)] animate-fade-up">
            <div className="text-sm font-extrabold tracking-wide text-[#0755B8]">YOUR INVITE CODE</div>
            <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl bg-[#EDF7FF] px-4 py-3">
              <span className="font-display text-2xl font-extrabold tracking-wider text-[#092B61]">
                {user.referralCode}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0755B8] px-4 text-sm font-extrabold text-white shadow-md hover:bg-[#10457F]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="mt-6">
              <div className="flex items-baseline justify-between">
                <span className="text-base font-extrabold text-[#092B61]">Invite 10 friends · Unlock 5 Agents</span>
                <span className="font-mono text-base font-extrabold text-[#0878F9] tabular-nums">
                  {progressToNext} / 10
                </span>
              </div>
              <div className="mt-3 h-3.5 w-full overflow-hidden rounded-full bg-[#D8EEFF] ring-1 ring-inset ring-blue-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#1688D4] to-[#0755B8] transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-blue-100 bg-white px-3 py-3"><div className="text-[11px] font-bold uppercase tracking-wide text-[#64809B]">Verified invites</div><div className="mt-1 text-xl font-black tabular-nums text-[#102D59]">{verifiedCount}</div></div>
                <div className="rounded-2xl border border-blue-100 bg-white px-3 py-3"><div className="text-[11px] font-bold uppercase tracking-wide text-[#64809B]">Agents earned</div><div className="mt-1 text-xl font-black tabular-nums text-[#102D59]">{user.referralRewardBatchesClaimed * 5}</div></div>
              </div>
              <p className="mt-3 text-xs font-semibold text-[#47607E]">Every 10 genuine, admin-verified invites unlock 5 Agents.</p>
            </div>
          </div>

          {/* Apply Friend Code */}
          {!user.referredByCode && (
            <form
              onSubmit={handleApply}
              className="rounded-3xl border border-blue-100 bg-white p-6 shadow-[0_8px_28px_rgba(14,165,233,0.10)] space-y-3 animate-fade-up"
            >
              <label className="block text-sm font-semibold text-[#092B61]">
                Have a friend&apos;s code?
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={applyCode}
                  onChange={(e) => setApplyCode(e.target.value.toUpperCase())}
                  placeholder="OM-ABC123"
                  className="flex-1 min-h-[44px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3.5 font-mono text-sm text-[#092B61] outline-none focus:border-[#0878F9]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] shrink-0 rounded-xl bg-[#092B61] px-5 text-sm font-semibold text-white hover:bg-[#132F55] disabled:opacity-60"
                >
                  Apply
                </button>
              </div>
              {feedback && (
                <p
                  className={`text-xs font-medium ${
                    feedback.type === 'ok' ? 'text-[#0878F9]' : 'text-red-600'
                  }`}
                >
                  {feedback.text}
                </p>
              )}
            </form>
          )}

          {/* Referral List */}
          {referrals.length > 0 && (
            <div className="divide-y divide-[#E0F2FE] rounded-3xl bg-white shadow-[0_6px_22px_rgba(14,165,233,0.08)]">
              {referrals.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <div className="text-sm font-semibold text-[#092B61]">{r.referredName}</div>
                    <div className="text-xs text-[#47607E]">
                      {r.referredMobileMasked} · {new Date(r.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#092B61]">{r.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
