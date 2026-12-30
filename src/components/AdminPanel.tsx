import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, LogOut, Plus, Shield, X } from 'lucide-react';
import { apiRequest, getAdminToken, setAdminToken } from '../lib/api';
import type { AdminDashboardData } from '../types';

interface AdminPanelProps {
  onExit: () => void;
}

type AdminTab = 'overview' | 'users' | 'offers' | 'wallet' | 'agents' | 'deposits' | 'withdrawals' | 'referrals' | 'tasks' | 'gmail' | 'home' | 'notifications' | 'admob' | 'settings';

export const AdminPanel: React.FC<AdminPanelProps> = ({ onExit }) => {
  const [needsSetup, setNeedsSetup] = useState(false);
  const [authenticated, setAuthenticated] = useState(Boolean(getAdminToken()));
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [users, setUsers] = useState<Array<{ id: string; name: string; mobile: string; email: string; walletBalanceInr: number; createdAt: number }>>([]);
  const [userSearch, setUserSearch] = useState('');
  const [panelMessage, setPanelMessage] = useState('');
  const [notificationTitle, setNotificationTitle] = useState('');
  const [notificationBody, setNotificationBody] = useState('');
  const [notificationTarget, setNotificationTarget] = useState('all');
  const [notificationUserId, setNotificationUserId] = useState('');
  const [notificationHistory, setNotificationHistory] = useState<Array<{ id: string; title: string; body: string; sent: number; failed: number; createdAt: number }>>([]);
  const [registeredDevices, setRegisteredDevices] = useState(0);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskHandle, setNewTaskHandle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskReward, setNewTaskReward] = useState('');
  const [newTaskFee, setNewTaskFee] = useState('30');

  const loadStatus = () => {
    apiRequest<{ needsSetup: boolean }>('/api/admin/status').then((res) => {
      if (res.ok) setNeedsSetup(Boolean(res.data.needsSetup));
    });
  };

  const loadDashboard = () => {
    apiRequest<{ data: AdminDashboardData }>('/api/admin/dashboard', { auth: 'admin' }).then(
      (res) => {
        if (!res.ok) {
          // Only clear the administrator session when the server rejects the token.
          // A temporary network/API failure must not silently sign the admin out.
          if (res.status === 401 || res.status === 403) {
            setAuthenticated(false);
            setAdminToken(null);
          } else {
            setPanelMessage(res.error || 'Admin data could not be loaded. Check the connection and retry.');
          }
          return;
        }
        setData(res.data.data);
        apiRequest<{ history: typeof notificationHistory; registeredDevices: number }>('/api/admin/notifications', { auth: 'admin' }).then((n) => {
          if (n.ok) { setNotificationHistory(n.data.history); setRegisteredDevices(n.data.registeredDevices); }
        });
        apiRequest<{ users: typeof users }>('/api/admin/users', { auth: 'admin' }).then((userRes) => {
          if (userRes.ok) setUsers(userRes.data.users);
        });
      }
    );
  };

  useEffect(() => {
    loadStatus();
    if (authenticated) loadDashboard();
  }, [authenticated]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoading(true);
    const endpoint = needsSetup ? '/api/admin/claim' : '/api/admin/login';
    const res = await apiRequest<{ token: string }>(endpoint, {
      method: 'POST',
      body: { password },
    });
    setLoading(false);
    if (!res.ok) {
      setAuthError(res.error || 'Authentication failed.');
      return;
    }
    setAdminToken(res.data.token);
    setPassword('');
    setAuthenticated(true);
    setNeedsSetup(false);
  };

  const resolveItem = async (path: string, action: 'APPROVED' | 'REJECTED') => {
    await apiRequest(path, { method: 'POST', auth: 'admin', body: { action } });
    loadDashboard();
  };

  const toggleOffer = async (id: string, active: boolean) => {
    const res = await apiRequest(`/api/admin/offers/${id}`, {
      method: 'PATCH',
      auth: 'admin',
      body: { active },
    });
    if (!res.ok) {
      setPanelMessage(res.error || 'Could not update offer.');
      return;
    }
    setPanelMessage('Offer status updated.');
    loadDashboard();
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    setPanelMessage('');
    setLoading(true);
    const res = await apiRequest<{ notification: { id: string; sent: number; failed: number } }>('/api/admin/notifications/send', {
      method: 'POST', auth: 'admin',
      body: { title: notificationTitle.trim(), body: notificationBody.trim(), target: notificationTarget, userId: notificationTarget === 'user' ? notificationUserId : undefined },
    });
    setLoading(false);
    if (!res.ok) { setPanelMessage(res.error || 'Notification could not be sent.'); return; }
    setPanelMessage(`Notification sent: ${res.data.notification.sent} delivered, ${res.data.notification.failed} failed.`);
    setNotificationTitle('');
    setNotificationBody('');
    loadDashboard();
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest('/api/admin/tasks', {
      method: 'POST',
      auth: 'admin',
      body: {
        title: newTaskTitle.trim(),
        botHandle: newTaskHandle.trim(),
        description: newTaskDesc.trim(),
        rewardLabel: newTaskReward.trim(),
        unlockFeeInr: Number(newTaskFee) || 0,
      },
    });
    if (res.ok) {
      setNewTaskTitle('');
      setNewTaskHandle('');
      setNewTaskDesc('');
      setNewTaskReward('');
      setNewTaskFee('30');
      loadDashboard();
    }
  };

  if (!authenticated) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-10">
        <button
          type="button"
          onClick={onExit}
          className="mb-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-sm font-medium text-[#47607E] hover:text-[#092B61]"
        >
          <ArrowLeft className="h-4 w-4" />
          Exit
        </button>

        <form
          onSubmit={handleAuthSubmit}
          className="rounded-3xl bg-white p-7 shadow-[0_12px_36px_rgba(14,165,233,0.14)] space-y-4"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#092B61] text-white">
              <Shield className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-xl font-bold text-[#092B61]">
                {needsSetup ? 'Set Admin Password' : 'Admin Sign In'}
              </h1>
              <p className="text-xs text-[#47607E]">
                {needsSetup
                  ? 'First-run setup: claim an admin password (8+ chars).'
                  : 'Server-verified administrator access only.'}
              </p>
            </div>
          </div>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={needsSetup ? 'Choose a strong password' : 'Admin password'}
            className="w-full min-h-[46px] rounded-xl border border-[#BAE6FD] bg-[#F8FCFF] px-3.5 text-sm outline-none focus:border-[#0878F9]"
          />

          {authError && <p className="text-xs font-medium text-red-600">{authError}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-2xl bg-[#092B61] text-sm font-semibold text-white hover:bg-[#132F55]"
          >
            {loading ? 'Checking…' : needsSetup ? 'Claim Admin Access' : 'Sign In'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 animate-fade-up">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#092B61]">Admin Console</h1>
          <p className="text-xs text-[#47607E] tabular-nums">
            Users: {data?.stats.usersCount ?? 0} · Pending Agents:{' '}
            {data?.stats.pendingAgentRequests ?? 0} · Pending Deposits:{' '}
            {data?.stats.pendingDeposits ?? 0}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAdminToken(null);
              setAuthenticated(false);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-semibold text-red-600 shadow-sm"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
          <button
            type="button"
            onClick={onExit}
            className="min-h-[40px] rounded-xl bg-[#092B61] px-4 text-xs font-semibold text-white"
          >
            App
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ['overview', 'Dashboard'],
            ['users', `Users (${users.length})`],
            ['offers', `Offers (${data?.agentOffers.length ?? 0})`],
            ['wallet', 'Wallet Ledger'],
            ['home', 'Home Screen'],
            ['notifications', 'Notifications'],
            ['admob', 'AdMob Weekly'],
            ['settings', 'Settings'],
            ['agents', `Agents (${data?.stats.pendingAgentRequests ?? 0})`],
            ['deposits', `Deposits (${data?.stats.pendingDeposits ?? 0})`],
            ['withdrawals', `Withdrawals (${data?.stats.pendingWithdrawals ?? 0})`],
            ['referrals', `Referrals (${data?.stats.pendingReferrals ?? 0})`],
            ['tasks', `Tasks (${data?.stats.pendingTasks ?? 0})`],
            ['gmail', `Gmail (${data?.stats.pendingGmail ?? 0})`],
          ] as Array<[AdminTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`min-h-[40px] shrink-0 rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === key ? 'bg-[#092B61] text-white' : 'bg-white text-[#47607E]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {panelMessage && <p role="status" className="rounded-xl bg-white px-4 py-3 text-xs font-medium text-[#092B61]">{panelMessage}</p>}
        {tab === 'agents' && (
          <div className="divide-y divide-[#E0F2FE] rounded-3xl bg-white shadow-sm">
            {(data?.agentRequests || []).length === 0 && (
              <div className="p-6 text-center text-sm text-[#47607E]">No agent requests yet.</div>
            )}
            {(data?.agentRequests || []).map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <div className="text-sm font-semibold text-[#092B61]">
                    {r.userName} · {r.offerTitle}
                  </div>
                  <div className="text-xs text-[#47607E]">
                    {r.paymentMethod === 'WALLET' ? 'Wallet' : `UPI Ref: ${r.paymentRef}`} · Contact:{' '}
                    {r.contactOptIn} · {r.status}
                  </div>
                </div>
                {r.status === 'PENDING' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => resolveItem(`/api/admin/agent-requests/${r.id}/resolve`, 'APPROVED')}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => resolveItem(`/api/admin/agent-requests/${r.id}/resolve`, 'REJECTED')}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-red-600 px-3 text-xs font-semibold text-white"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'deposits' && (
          <div className="divide-y divide-[#E0F2FE] rounded-3xl bg-white shadow-sm">
            {(data?.depositRequests || []).length === 0 && (
              <div className="p-6 text-center text-sm text-[#47607E]">No deposit requests yet.</div>
            )}
            {(data?.depositRequests || []).map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <div className="text-sm font-semibold text-[#092B61] tabular-nums">
                    {d.userName} · ₹{d.amountInr}
                  </div>
                  <div className="text-xs text-[#47607E]">
                    UTR: {d.utrReference} · {d.servicePurpose} · {d.status}
                  </div>
                </div>
                {d.status === 'PENDING' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => resolveItem(`/api/admin/deposits/${d.id}/resolve`, 'APPROVED')}
                      className="min-h-[38px] rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => resolveItem(`/api/admin/deposits/${d.id}/resolve`, 'REJECTED')}
                      className="min-h-[38px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'withdrawals' && (
          <div className="divide-y divide-[#E0F2FE] rounded-3xl bg-white shadow-sm">
            {(data?.withdrawalRequests || []).length === 0 && <div className="p-6 text-center text-sm text-[#47607E]">No withdrawal requests yet.</div>}
            {(data?.withdrawalRequests || []).map((w) => (
              <div key={w.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <div className="text-sm font-semibold text-[#092B61]">{w.userName} · ₹{w.amountInr}</div>
                  <div className="text-xs text-[#47607E]">UPI: {w.upiId} · Name: {w.accountName} · {w.status}</div>
                </div>
                {w.status === 'PENDING' && <div className="flex gap-2">
                  <button type="button" onClick={() => resolveItem(`/api/admin/withdrawals/${w.id}/resolve`, 'APPROVED')} className="min-h-[38px] rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white">Approve</button>
                  <button type="button" onClick={() => resolveItem(`/api/admin/withdrawals/${w.id}/resolve`, 'REJECTED')} className="min-h-[38px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white">Reject</button>
                </div>}
              </div>
            ))}
          </div>
        )}

        {tab === 'referrals' && (
          <div className="divide-y divide-[#E0F2FE] rounded-3xl bg-white shadow-sm">
            {(data?.referrals || []).length === 0 && (
              <div className="p-6 text-center text-sm text-[#47607E]">No referrals yet.</div>
            )}
            {(data?.referrals || []).map((ref) => (
              <div key={ref.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <div className="text-sm font-semibold text-[#092B61]">
                    Code {ref.referrerCode} ← {ref.referredName}
                  </div>
                  <div className="text-xs text-[#47607E]">
                    {ref.referredMobileMasked} · {ref.status}
                  </div>
                </div>
                {ref.status === 'PENDING' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => resolveItem(`/api/admin/referrals/${ref.id}/resolve`, 'APPROVED')}
                      className="min-h-[38px] rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => resolveItem(`/api/admin/referrals/${ref.id}/resolve`, 'REJECTED')}
                      className="min-h-[38px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'tasks' && (
          <div className="space-y-4">
            <form
              onSubmit={handleAddTask}
              className="grid grid-cols-1 gap-3 rounded-3xl bg-white p-5 shadow-sm sm:grid-cols-2"
            >
              <input
                type="text"
                required
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Task title"
                className="min-h-[42px] rounded-xl border border-[#BAE6FD] px-3 text-sm"
              />
              <input
                type="text"
                required
                value={newTaskHandle}
                onChange={(e) => setNewTaskHandle(e.target.value)}
                placeholder="Telegram bot URL (https://t.me/...)"
                className="min-h-[42px] rounded-xl border border-[#BAE6FD] px-3 text-sm"
              />
              <input
                type="text"
                required
                value={newTaskReward}
                onChange={(e) => setNewTaskReward(e.target.value)}
                placeholder="Reward label"
                className="min-h-[42px] rounded-xl border border-[#BAE6FD] px-3 text-sm"
              />
              <input
                type="number"
                required
                min={0}
                value={newTaskFee}
                onChange={(e) => setNewTaskFee(e.target.value)}
                placeholder="Unlock fee ₹"
                className="min-h-[42px] rounded-xl border border-[#BAE6FD] px-3 text-sm"
              />
              <input
                type="text"
                required
                value={newTaskDesc}
                onChange={(e) => setNewTaskDesc(e.target.value)}
                placeholder="Short authorized task description"
                className="sm:col-span-2 min-h-[42px] rounded-xl border border-[#BAE6FD] px-3 text-sm"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#092B61] text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" /> Add Authorized Bot Task
              </button>
            </form>

            <div className="divide-y divide-[#E0F2FE] rounded-3xl bg-white shadow-sm">
              {(data?.taskSubmissions || []).length === 0 && (
                <div className="p-6 text-center text-sm text-[#47607E]">No task submissions yet.</div>
              )}
              {(data?.taskSubmissions || []).map((s) => (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <div className="text-sm font-semibold text-[#092B61]">
                      {s.taskTitle} · {s.telegramUsername}
                    </div>
                    <div className="text-xs text-[#47607E]">
                      {s.userName} · Telegram: {s.telegramUsername} · Name: {s.proofNote || '—'} · {s.status}
                    </div>
                  </div>
                  {s.status === 'PENDING' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => resolveItem(`/api/admin/task-submissions/${s.id}/resolve`, 'APPROVED')}
                        className="min-h-[38px] rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveItem(`/api/admin/task-submissions/${s.id}/resolve`, 'REJECTED')}
                        className="min-h-[38px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'gmail' && (
          <div className="divide-y divide-[#E0F2FE] rounded-3xl bg-white shadow-sm">
            {(data?.gmailRequests || []).length === 0 && (
              <div className="p-6 text-center text-sm text-[#47607E]">No Gmail service requests yet.</div>
            )}
            {(data?.gmailRequests || []).map((g) => (
              <div key={g.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <div className="text-sm font-semibold text-[#092B61]">
                    {g.serviceType.replace(/_/g, ' ')} · {g.contactEmail}
                  </div>
                  <div className="text-xs text-[#47607E]">
                    {g.userName} · {g.notes || 'No notes'} · {g.status}
                  </div>
                </div>
                {g.status === 'PENDING' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => resolveItem(`/api/admin/gmail-requests/${g.id}/resolve`, 'APPROVED')}
                      className="min-h-[38px] rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white"
                    >
                      Complete
                    </button>
                    <button
                      type="button"
                      onClick={() => resolveItem(`/api/admin/gmail-requests/${g.id}/resolve`, 'REJECTED')}
                      className="min-h-[38px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'overview' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Total Users', data?.stats.usersCount ?? 0],
              ['Pending Deposits', data?.stats.pendingDeposits ?? 0],
              ['Pending Withdrawals', data?.stats.pendingWithdrawals ?? 0],
              ['Pending Agent Requests', data?.stats.pendingAgentRequests ?? 0],
              ['Pending Referrals', data?.stats.pendingReferrals ?? 0],
              ['Pending Tasks', data?.stats.pendingTasks ?? 0],
              ['Wallet Liability', '₹' + (data?.totalWalletBalanceInr ?? 0).toFixed(2)],
              ['Wallet Records', data?.walletTransactions?.length ?? 0],
              ['Active Offers', data?.agentOffers.filter((o) => o.active).length ?? 0],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-2xl border border-[#E0F2FE] bg-white p-5 shadow-sm">
                <p className="text-xs text-[#47607E]">{label}</p>
                <p className="mt-2 text-2xl font-bold text-[#092B61] tabular-nums">{value}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'users' && (
          <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
            <div className="border-b border-[#E0F2FE] p-4">
              <input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search name, mobile or email" className="min-h-[42px] w-full rounded-xl border border-[#BAE6FD] px-3 text-sm" />
              <p className="mt-2 text-xs text-[#47607E]">Read-only user directory. Account suspension and device controls are not enabled yet.</p>
            </div>
            {users.filter((u) => [u.name, u.mobile, u.email].some((v) => v?.toLowerCase().includes(userSearch.toLowerCase()))).map((u) => (
              <div key={u.id} className="border-b border-[#E0F2FE] px-4 py-3 last:border-0">
                <p className="text-sm font-semibold text-[#092B61]">{u.name || 'Unnamed user'}</p>
                <p className="text-xs text-[#47607E]">{u.mobile || 'No mobile'} · {u.email || 'No email'}</p>
                <p className="mt-1 text-xs text-[#47607E]">Wallet: ₹{Number(u.walletBalanceInr || 0).toFixed(2)} · Joined: {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</p>
              </div>
            ))}
            {users.length === 0 && <p className="p-6 text-center text-sm text-[#47607E]">No user records returned.</p>}
          </div>
        )}

        {tab === 'offers' && (
          <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
            {(data?.agentOffers || []).map((offer) => (
              <div key={offer.id} className="border-b border-[#E0F2FE] px-5 py-4 last:border-0">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[#092B61]">{offer.title}</p>
                  <div className="flex items-center gap-3">
                    <span className={offer.active ? 'text-xs font-semibold text-emerald-700' : 'text-xs font-semibold text-red-600'}>{offer.active ? 'ACTIVE' : 'INACTIVE'}</span>
                    <button type="button" onClick={() => toggleOffer(offer.id, !offer.active)} className="min-h-[34px] rounded-lg bg-[#092B61] px-3 text-xs font-semibold text-white">{offer.active ? 'Disable' : 'Enable'}</button>
                  </div>
                </div>
                <p className="mt-1 text-xs text-[#47607E]">₹{offer.priceInr} · {offer.agentsCount} agents · {offer.description}</p>
              </div>
            ))}
            <p className="p-4 text-xs text-[#47607E]">Offers can be enabled or disabled here. Editing price/details and campaign creation are not connected yet.</p>
          </div>
        )}

        {tab === 'wallet' && (
          <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
            <div className="border-b border-[#E0F2FE] p-4">
              <p className="text-sm font-semibold text-[#092B61]">Total wallet balance: ₹{(data?.totalWalletBalanceInr ?? 0).toFixed(2)}</p>
              <p className="mt-1 text-xs text-[#47607E]">Ledger is read-only. Manual credit/debit is disabled until audited endpoints are added.</p>
            </div>
            {(data?.walletTransactions || []).map((tx) => (
              <div key={tx.id} className="border-b border-[#E0F2FE] px-4 py-3 last:border-0">
                <p className="text-sm font-semibold text-[#092B61]">{tx.type} · {tx.currency} {tx.amount}</p>
                <p className="text-xs text-[#47607E]">{tx.description} · Ref: {tx.reference || '—'} · {tx.status}</p>
              </div>
            ))}
            {(data?.walletTransactions || []).length === 0 && <p className="p-6 text-center text-sm text-[#47607E]">No wallet transactions yet.</p>}
          </div>
        )}

        {tab === 'home' && (
          <div className="rounded-3xl bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-[#092B61]">Home Screen Management</h2>
            <p className="mt-2 text-sm text-[#47607E]">Banner, shortcut ordering and visibility controls require a server-backed configuration API. They are not live yet.</p>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-4">
            <form onSubmit={handleSendNotification} className="space-y-3 rounded-3xl bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#092B61]">Firebase Push Notifications</h2>
                <span className="text-xs text-[#47607E]">{registeredDevices} registered devices</span>
              </div>
              <input value={notificationTitle} onChange={(e) => setNotificationTitle(e.target.value)} maxLength={80} required placeholder="Notification title" className="min-h-[44px] w-full rounded-xl border border-[#BAE6FD] px-3 text-sm" />
              <textarea value={notificationBody} onChange={(e) => setNotificationBody(e.target.value)} maxLength={240} required rows={3} placeholder="Write notification message" className="w-full rounded-xl border border-[#BAE6FD] p-3 text-sm" />
              <select value={notificationTarget} onChange={(e) => setNotificationTarget(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-[#BAE6FD] px-3 text-sm">
                <option value="all">All registered users</option>
                <option value="user">One selected user</option>
              </select>
              {notificationTarget === 'user' && (
                <select value={notificationUserId} onChange={(e) => setNotificationUserId(e.target.value)} required className="min-h-[44px] w-full rounded-xl border border-[#BAE6FD] px-3 text-sm">
                  <option value="">Select user</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.name} · {u.email || u.mobile || u.id}</option>)}
                </select>
              )}
              <button type="submit" disabled={loading || (notificationTarget === 'user' && !notificationUserId)} className="min-h-[44px] w-full rounded-xl bg-[#092B61] px-4 text-sm font-semibold text-white disabled:opacity-50">{loading ? 'Sending…' : 'Send Push Notification'}</button>
              <p className="text-xs text-[#47607E]">Only devices that have signed in and granted notification permission are eligible.</p>
            </form>
            <div className="divide-y divide-[#E0F2FE] rounded-3xl bg-white shadow-sm">
              <div className="p-4 text-sm font-bold text-[#092B61]">Recent notification history</div>
              {notificationHistory.map((n) => (
                <div key={n.id} className="px-4 py-3">
                  <p className="text-sm font-semibold text-[#092B61]">{n.title}</p>
                  <p className="text-xs text-[#47607E]">{n.body}</p>
                  <p className="mt-1 text-xs text-[#47607E]">{n.sent} sent · {n.failed} failed · {new Date(n.createdAt).toLocaleString()}</p>
                </div>
              ))}
              {notificationHistory.length === 0 && <p className="p-5 text-center text-xs text-[#47607E]">No notifications sent yet.</p>}
            </div>
          </div>
        )}

        {tab === 'admob' && (
          <div className="rounded-3xl bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-[#092B61]">AdMob Weekly Settlement</h2>
            <p className="mt-2 text-sm text-[#47607E]">App ID: ca-app-pub-4148122687152684~7116024212</p>
            <p className="mt-1 text-sm text-[#47607E]">Rewarded Unit: ca-app-pub-4148122687152684/3196925111</p>
            <p className="mt-3 text-sm text-[#47607E]">Conversion: 100 Coins = ₹10. Weekly credits are not enabled; actual eligible revenue reporting, SSV verification and a settlement rule must be configured first.</p>
          </div>
        )}

        {tab === 'settings' && (
          <div className="rounded-3xl bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-[#092B61]">App Settings</h2>
            <div className="mt-3 space-y-2 text-sm text-[#47607E]">
              <p>Coin conversion: 100 Coins = ₹10</p>
              <p>Minimum deposit: ₹50</p>
              <p>Minimum withdrawal: ₹50</p>
              <p>Daily rewarded-ad limit: 20 (existing UI setting)</p>
            </div>
            <p className="mt-3 text-xs text-[#47607E]">These values are displayed for reference; editable settings are not yet connected to backend configuration.</p>
          </div>
        )}
      </div>
    </div>
  );
};
