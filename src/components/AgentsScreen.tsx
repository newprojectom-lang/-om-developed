import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, Unlock, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AgentOffer, AgentRequest, UserProfile } from '../types';

interface AgentsScreenProps {
  user: UserProfile | null;
  onRequireAuth: () => void;
  onUserUpdated: (user: UserProfile) => void;
  onBack: () => void;
}

const DEFAULT_AGENT_OFFERS: AgentOffer[] = [
  { id: 'offer_40_99_v2', title: '40 Agents', priceInr: 99, agentsCount: 40, description: 'Starter pack · 40 agent slots', deliveryNote: 'Processed after payment verification. Only lawful opt-in business contacts are provided.', active: true },
  { id: 'offer_50_149_v2', title: '50 Agents', priceInr: 149, agentsCount: 50, description: 'Growth pack · 50 agent slots', deliveryNote: 'Processed after payment verification. Only lawful opt-in business contacts are provided.', active: true },
  { id: 'offer_100_199_v2', title: '100 Agents', priceInr: 199, agentsCount: 100, description: 'Pro pack · 100 agent slots', deliveryNote: 'Processed after payment verification. Only lawful opt-in business contacts are provided.', active: true },
  { id: 'offer_140_249_v2', title: '140 Agents', priceInr: 249, agentsCount: 140, description: 'Ultimate pack · 140 agent slots', deliveryNote: 'Processed after payment verification. Only lawful opt-in business contacts are provided.', active: true },
];

export const AgentsScreen: React.FC<AgentsScreenProps> = ({
  user,
  onRequireAuth,
  onUserUpdated,
  onBack,
}) => {
  const [offers, setOffers] = useState<AgentOffer[]>(DEFAULT_AGENT_OFFERS);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [requests, setRequests] = useState<AgentRequest[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'UPI_REF' | 'WALLET'>('UPI_REF');
  const [paymentRef, setPaymentRef] = useState('');
  const [contactOptIn, setContactOptIn] = useState(user?.mobile || user?.email || '');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    apiRequest<{ offers: AgentOffer[] }>('/api/catalog/agents').then((res) => {
      if (res.ok && res.data.offers?.length) setOffers(res.data.offers);
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    setContactOptIn((prev) => prev || user.mobile || user.email || '');
    apiRequest<{ requests: AgentRequest[] }>('/api/agent-requests/mine', { auth: 'user' }).then(
      (res) => {
        if (res.ok) setRequests(res.data.requests || []);
      }
    );
  }, [user]);

  const handleSubmit = async (offer: AgentOffer) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setFeedback(null);
    setSubmitting(true);
    const res = await apiRequest<{ request: AgentRequest; user: UserProfile }>('/api/agent-requests', {
      method: 'POST',
      auth: 'user',
      body: {
        offerId: offer.id,
        paymentMethod,
        paymentRef: paymentMethod === 'WALLET' ? '' : paymentRef.trim(),
        contactOptIn: contactOptIn.trim(),
      },
    });
    setSubmitting(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Could not submit request.' });
      return;
    }
    onUserUpdated(res.data.user);
    setRequests((prev) => [res.data.request, ...prev]);
    setPaymentRef('');
    setFeedback({
      type: 'ok',
      text: 'Purchase request submitted. Admin will verify payment before crediting Agents.',
    });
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

      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">Agent Buy / Sell</h1>
          <p className="mt-1 text-sm font-medium text-[#47607E]">
            Choose an Agent package. The price and Agent quantity are shown clearly below.
          </p>
        </div>
        {user && (
          <div className="text-right shrink-0">
            <div className="text-xs text-[#47607E]">Your Agents</div>
            <div className="font-mono text-xl font-semibold text-[#0B1F3A] tabular-nums">
              {user.agentsBalance}
            </div>
          </div>
        )}
      </div>

      <div className="mb-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-[#E5F4FF] to-white px-4 py-3"><p className="text-sm font-extrabold text-[#1556A5]">Choose your package</p><p className="mt-1 text-xs font-medium text-[#47607E]">Pay once · Request verification · Agents are credited after admin approval</p></div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {offers.map((offer) => {
          const isUnlocked = selectedOfferId === offer.id;
          return (
            <div
              key={offer.id}
              className={`overflow-hidden rounded-3xl border bg-gradient-to-br from-white via-white to-blue-50 shadow-[0_8px_24px_rgba(14,80,150,0.10)] transition-all duration-300 animate-fade-up ${isUnlocked ? "border-[#1688D4] ring-2 ring-blue-100" : "border-blue-100"}`}
            >
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setSelectedOfferId(isUnlocked ? null : offer.id);
                }}
                className="flex min-h-[118px] w-full items-center justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-[#F7FCFF]"
              >
                <span className="flex items-center gap-4">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                      isUnlocked ? 'bg-[#0EA5E9] text-white' : 'bg-[#E0F2FE] text-[#0B1F3A]'
                    }`}
                  >
                    {isUnlocked ? <Unlock className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                  </span>
                  <span className="min-w-0"><span className="block font-display text-xl font-black text-[#102D59] tabular-nums">{offer.agentsCount} Agents</span><span className="mt-1 block text-xs font-semibold text-[#64809B]">Unlock package</span><span className="mt-2 inline-flex rounded-full bg-[#E5F4FF] px-3 py-1 text-sm font-black text-[#1556A5]">₹{offer.priceInr}</span></span>
                </span>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5F4FF] text-[#1556A5]"><span className="text-lg font-black">{isUnlocked ? "−" : "+"}</span></span>
              </button>

              {isUnlocked && (
                <div className="border-t border-[#E0F2FE] bg-[#F8FCFF] px-4 py-4 space-y-4 sm:col-span-2">
                  <p className="text-sm leading-relaxed text-[#0B1F3A]">{offer.description}</p>
                  <p className="flex items-start gap-2 text-xs text-[#47607E]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                    <span>{offer.deliveryNote}</span>
                  </p>

                  <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#E0F2FE]/60 p-1">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('UPI_REF')}
                      className={`min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
                        paymentMethod === 'UPI_REF'
                          ? 'bg-white text-[#0B1F3A] shadow-sm'
                          : 'text-[#47607E]'
                      }`}
                    >
                      UPI / Payment Ref
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('WALLET')}
                      className={`min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
                        paymentMethod === 'WALLET'
                          ? 'bg-white text-[#0B1F3A] shadow-sm'
                          : 'text-[#47607E]'
                      }`}
                    >
                      Wallet (₹{user?.walletBalanceInr ?? 0})
                    </button>
                  </div>

                  {paymentMethod === 'UPI_REF' && (
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#0B1F3A]">
                        UPI / Payment Reference ID
                      </label>
                      <input
                        type="text"
                        value={paymentRef}
                        onChange={(e) => setPaymentRef(e.target.value)}
                        placeholder="Enter 12-digit UTR or reference"
                        className="w-full min-h-[44px] rounded-xl border border-[#BAE6FD] bg-white px-3.5 text-sm text-[#0B1F3A] outline-none focus:border-[#0EA5E9]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#0B1F3A]">
                      Authorized Opt-In Contact (Phone or Email)
                    </label>
                    <input
                      type="text"
                      value={contactOptIn}
                      onChange={(e) => setContactOptIn(e.target.value)}
                      placeholder="Your opt-in contact for order updates"
                      className="w-full min-h-[44px] rounded-xl border border-[#BAE6FD] bg-white px-3.5 text-sm text-[#0B1F3A] outline-none focus:border-[#0EA5E9]"
                    />
                  </div>

                  {feedback && (
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                        feedback.type === 'ok'
                          ? 'bg-[#E0F2FE] text-[#0B1F3A]'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSubmit(offer)}
                    className="w-full min-h-[48px] rounded-2xl bg-[#0B1F3A] text-sm font-semibold text-white transition-colors hover:bg-[#132F55] disabled:opacity-60"
                  >
                    {submitting
                      ? 'Submitting…'
                      : user
                      ? `Request ${offer.agentsCount} Agents (₹${offer.priceInr})`
                      : 'Sign In to Request Offer'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {requests.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 font-display text-base font-bold text-[#0B1F3A]">Your Requests</h2>
          <div className="divide-y divide-[#E0F2FE] rounded-3xl bg-white shadow-[0_6px_22px_rgba(14,165,233,0.08)]">
            {requests.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[#0B1F3A]">{r.offerTitle}</div>
                  <div className="text-xs text-[#47607E]">
                    {r.paymentMethod === 'WALLET' ? 'Wallet' : `Ref ${r.paymentRef}`} ·{' '}
                    {new Date(r.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1F3A] shrink-0">
                  {r.status === 'APPROVED' && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
