import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, Mail, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { UserProfile } from '../types';

interface GmailProductivityScreenProps {
  user: UserProfile | null;
  onRequireAuth: () => void;
  onBack: () => void;
}

const FILTER_BLUEPRINTS = [
  { label: 'Invoices & Receipts', query: 'subject:(invoice OR receipt OR bill) has:attachment' },
  { label: 'Newsletters', query: 'list:(*) OR unsubscribe' },
  { label: 'Client Priority', query: 'is:important -category:promotions' },
];

export const GmailProductivityScreen: React.FC<GmailProductivityScreenProps> = ({
  user,
  onRequireAuth,
  onBack,
}) => {
  const [sigName, setSigName] = useState(user?.name || 'Your Name');
  const [sigRole, setSigRole] = useState('Business Lead');
  const [sigPhone, setSigPhone] = useState('+91 90000 00000');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [serviceType, setServiceType] = useState<
    'EMAIL_SETUP' | 'INBOX_ORGANIZATION' | 'SIGNATURE_TEMPLATE'
  >('INBOX_ORGANIZATION');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const signatureText = `${sigName}\n${sigRole}\n${sigPhone}`;

  const copyText = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setFeedback(null);
    setSubmitting(true);
    const res = await apiRequest('/api/gmail-requests', {
      method: 'POST',
      auth: 'user',
      body: { serviceType, contactEmail: contactEmail.trim(), notes: notes.trim() },
    });
    setSubmitting(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Could not submit request.' });
      return;
    }
    setNotes('');
    setFeedback({ type: 'ok', text: 'Productivity setup request submitted.' });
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

      <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">Gmail Productivity</h1>
      <p className="mt-1 flex items-center gap-2 text-xs text-[#47607E]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#0284C7]" />
        Email setup, inbox organization, and signatures only. Never passwords, OTPs, or account sales.
      </p>

      <div className="mt-6 space-y-5">
        {/* Inbox Organization Filter Templates */}
        <div className="rounded-3xl bg-white p-6 shadow-[0_8px_28px_rgba(14,165,233,0.09)]">
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">
            Inbox Filter Templates
          </h2>
          <div className="mt-3 divide-y divide-[#E0F2FE]">
            {FILTER_BLUEPRINTS.map((bp) => (
              <div key={bp.label} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#0B1F3A]">{bp.label}</div>
                  <div className="truncate font-mono text-xs text-[#47607E]">{bp.query}</div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(bp.label, bp.query)}
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-[#EDF7FF] px-3 text-xs font-semibold text-[#0B1F3A] hover:bg-[#BAE6FD]"
                >
                  {copiedId === bp.label ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === bp.label ? 'Copied' : 'Copy'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Signature Template Builder */}
        <div className="rounded-3xl bg-white p-6 shadow-[0_8px_28px_rgba(14,165,233,0.09)] space-y-4">
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">Signature Builder</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={sigName}
              onChange={(e) => setSigName(e.target.value)}
              placeholder="Name"
              className="min-h-[42px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3 text-sm outline-none focus:border-[#0EA5E9]"
            />
            <input
              type="text"
              value={sigRole}
              onChange={(e) => setSigRole(e.target.value)}
              placeholder="Role"
              className="min-h-[42px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3 text-sm outline-none focus:border-[#0EA5E9]"
            />
            <input
              type="text"
              value={sigPhone}
              onChange={(e) => setSigPhone(e.target.value)}
              placeholder="Phone"
              className="min-h-[42px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3 text-sm outline-none focus:border-[#0EA5E9]"
            />
          </div>
          <div className="flex items-start justify-between gap-3 rounded-2xl bg-[#EDF7FF] p-4">
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#0B1F3A]">
              {signatureText}
            </pre>
            <button
              type="button"
              onClick={() => copyText('sig', signatureText)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-white px-3 text-xs font-semibold text-[#0B1F3A] shadow-sm"
            >
              {copiedId === 'sig' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              Copy
            </button>
          </div>
        </div>

        {/* Guided Setup Request */}
        <form
          onSubmit={handleRequest}
          className="rounded-3xl bg-white p-6 shadow-[0_8px_28px_rgba(14,165,233,0.09)] space-y-4"
        >
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-[#0EA5E9]" />
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">
              Request Setup Guidance
            </h2>
          </div>
          <select
            value={serviceType}
            onChange={(e) =>
              setServiceType(
                e.target.value as 'EMAIL_SETUP' | 'INBOX_ORGANIZATION' | 'SIGNATURE_TEMPLATE'
              )
            }
            className="w-full min-h-[44px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3.5 text-sm outline-none focus:border-[#0EA5E9]"
          >
            <option value="EMAIL_SETUP">Email Setup Guidance</option>
            <option value="INBOX_ORGANIZATION">Inbox Organization</option>
            <option value="SIGNATURE_TEMPLATE">Signature Template Design</option>
          </select>
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="Your contact email (no password needed)"
            className="w-full min-h-[44px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3.5 text-sm outline-none focus:border-[#0EA5E9]"
          />
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Describe how you'd like your inbox organized"
            className="w-full rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3.5 py-2.5 text-sm outline-none focus:border-[#0EA5E9]"
          />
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
            {submitting ? 'Submitting…' : user ? 'Submit Request' : 'Sign In to Request'}
          </button>
        </form>
      </div>
    </div>
  );
};
