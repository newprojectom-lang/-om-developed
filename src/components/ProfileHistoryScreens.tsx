import React, { useEffect, useState } from 'react';
import { ArrowLeft, LogOut, User as UserIcon } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { UserHistoryItem, UserProfile } from '../types';

export const ProfileScreen: React.FC<{
  user: UserProfile | null;
  onRequireAuth: () => void;
  onUserUpdated: (user: UserProfile) => void;
  onLogout: () => void;
  onBack: () => void;
}> = ({ user, onRequireAuth, onUserUpdated, onLogout, onBack }) => {
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setName(user?.name || '');
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    const res = await apiRequest<{ user: UserProfile }>('/api/me', {
      method: 'PATCH',
      auth: 'user',
      body: { name: name.trim() },
    });
    setSaving(false);
    if (!res.ok) {
      setMessage(res.error || 'Could not update profile.');
      return;
    }
    onUserUpdated(res.data.user);
    setMessage('Profile updated.');
  };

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

      <h1 className="font-display text-2xl font-bold text-[#092B61]">Profile</h1>

      {!user ? (
        <div className="mt-6 rounded-3xl bg-white p-6 text-center shadow-[0_8px_28px_rgba(14,165,233,0.09)]">
          <UserIcon className="mx-auto h-10 w-10 text-[#0878F9]" />
          <p className="mt-3 text-sm text-[#47607E]">Sign in to manage your profile.</p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="mt-5 min-h-[48px] rounded-2xl bg-[#092B61] px-6 text-sm font-semibold text-white"
          >
            Sign In
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <div className="rounded-3xl bg-white p-6 shadow-[0_8px_28px_rgba(14,165,233,0.09)] space-y-4">
            <div className="grid grid-cols-3 gap-3 rounded-2xl bg-[#EDF7FF] p-4 text-center">
              <div>
                <div className="text-xs text-[#47607E]">Agents</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-[#092B61] tabular-nums">
                  {user.agentsBalance}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#47607E]">Wallet</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-[#092B61] tabular-nums">
                  ₹{user.walletBalanceInr}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#47607E]">Game Pts</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-[#092B61] tabular-nums">
                  {user.gamePointsBalance}
                </div>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#092B61]">
                  Display Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3.5 text-sm outline-none focus:border-[#0878F9]"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs text-[#47607E]">
                <div>Account: {user.mobile || user.email}</div>
                <div>Code: {user.referralCode}</div>
              </div>
              {message && <p className="text-xs font-medium text-[#0878F9]">{message}</p>}
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] rounded-xl bg-[#092B61] px-5 text-sm font-semibold text-white hover:bg-[#132F55]"
              >
                {saving ? 'Saving…' : 'Save Name'}
              </button>
            </form>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-white text-sm font-semibold text-red-600 shadow-sm hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
};

export const HistoryScreen: React.FC<{
  user: UserProfile | null;
  onRequireAuth: () => void;
  onBack: () => void;
}> = ({ user, onRequireAuth, onBack }) => {
  const [items, setItems] = useState<UserHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    apiRequest<{ history: UserHistoryItem[] }>('/api/me/history', { auth: 'user' }).then((res) => {
      setLoading(false);
      if (res.ok) setItems(res.data.history || []);
    });
  }, [user]);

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

      <h1 className="font-display text-2xl font-bold text-[#092B61]">History</h1>

      {!user ? (
        <div className="mt-6 rounded-3xl bg-white p-6 text-center shadow-[0_8px_28px_rgba(14,165,233,0.09)]">
          <p className="text-sm text-[#47607E]">Sign in to view your account activity.</p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="mt-5 min-h-[48px] rounded-2xl bg-[#092B61] px-6 text-sm font-semibold text-white"
          >
            Sign In
          </button>
        </div>
      ) : loading ? (
        <div className="mt-6 rounded-3xl bg-white p-6 text-center text-sm text-[#47607E]">
          Loading history…
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-white p-6 text-center text-sm text-[#47607E]">
          No activity yet.
        </div>
      ) : (
        <div className="mt-6 divide-y divide-[#E0F2FE] rounded-3xl bg-white shadow-[0_8px_28px_rgba(14,165,233,0.09)]">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-[#092B61]">{item.title}</div>
                <div className="text-xs text-[#47607E]">
                  {item.detail} · {new Date(item.timestamp).toLocaleString()}
                </div>
              </div>
              <span className="text-xs font-semibold text-[#092B61] shrink-0">{item.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
