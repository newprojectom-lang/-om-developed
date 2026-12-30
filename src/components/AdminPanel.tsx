import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, LogOut, Plus, Shield, X } from 'lucide-react';
import { apiRequest, getAdminToken, setAdminToken } from '../lib/api';
import type { AdminDashboardData } from '../types';

interface AdminPanelProps {
  onExit: () => void;
}

type AdminTab = 'emergency' | 'agents' | 'deposits' | 'withdrawals' | 'referrals' | 'tasks' | 'gmail';

export const AdminPanel: React.FC<AdminPanelProps> = ({ onExit }) => {
  const [needsSetup, setNeedsSetup] = useState(false);
  const [authenticated, setAuthenticated] = useState(Boolean(getAdminToken()));
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<AdminTab>('agents');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [emergencyStop, setEmergencyStop] = useState<{ enabled: boolean; maintenanceMode: boolean; reason: string; updatedAt: number | null }>({ enabled: false, maintenanceMode: false, reason: '', updatedAt: null });
  const [emergencyBusy, setEmergencyBusy] = useState(false);
  const [emergencyMessage, setEmergencyMessage] = useState('');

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
          setAuthenticated(false);
          setAdminToken(null);
          return;
        }
        setData(res.data.data);
        if (res.data.data.emergencyStop) setEmergencyStop(res.data.data.emergencyStop);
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

  const updateEmergencyStop = async (enabled: boolean) => {
    setEmergencyBusy(true);
    setEmergencyMessage('');
    const res = await apiRequest<{ emergencyStop: typeof emergencyStop }>('/api/admin/emergency', {
      method: 'PATCH', auth: 'admin', body: { enabled, maintenanceMode: enabled, reason: enabled ? 'Emergency Stop enabled by administrator.' : '' },
    });
    setEmergencyBusy(false);
    if (!res.ok) { setEmergencyMessage(res.error || 'Could not update Emergency Stop.'); return; }
    setEmergencyStop(res.data.emergencyStop);
    setEmergencyMessage(enabled ? 'Emergency Stop is active on the server.' : 'Emergency Stop disabled. Server actions are available again.');
    loadDashboard();
  };

  const resolveItem = async (path: string, action: 'APPROVED' | 'REJECTED') => {
    await apiRequest(path, { method: 'POST', auth: 'admin', body: { action } });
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
            ['emergency', 'Emergency Stop'],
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
        {tab === 'emergency' && (
          <section className="rounded-3xl border border-red-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-xl">
                <h2 className="text-lg font-bold text-[#092B61]">Emergency Control</h2>
                <p className="mt-1 text-sm text-[#47607E]">This control is enforced by the API server, not just the app screen. It blocks user write actions and pauses admin approvals that can change balances or process payouts.</p>
                <p className={`mt-3 text-sm font-bold ${emergencyStop.enabled ? 'text-red-700' : 'text-emerald-700'}`}>{emergencyStop.enabled ? 'ACTIVE — server actions are paused' : 'OFF — server actions are enabled'}</p>
                {emergencyStop.reason && <p className="mt-1 text-xs text-[#47607E]">Reason: {emergencyStop.reason}</p>}
              </div>
              <button type="button" disabled={emergencyBusy} onClick={() => updateEmergencyStop(!emergencyStop.enabled)} className={`min-h-[46px] rounded-xl px-5 text-sm font-bold text-white disabled:opacity-60 ${emergencyStop.enabled ? 'bg-emerald-600' : 'bg-red-600'}`}>{emergencyBusy ? 'Updating…' : emergencyStop.enabled ? 'Deactivate Emergency Stop' : 'STOP ALL USER ACTIONS'}</button>
            </div>
            {emergencyMessage && <p className="mt-3 text-sm text-[#47607E]">{emergencyMessage}</p>}
            <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Admin login and Emergency Control remain available so you can reactivate the system after fixing an issue. This does not reverse transactions already completed.</p>
          </section>
        )}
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
          <div className="space-y-3">
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Manual payout: first send the amount to the user's UPI ID from your UPI app. Only then mark the request approved. Approval records the debit in the wallet ledger; it does not send money automatically.</p>
          <div className="divide-y divide-[#E0F2FE] rounded-3xl bg-white shadow-sm">
            {(data?.withdrawalRequests || []).length === 0 && <div className="p-6 text-center text-sm text-[#47607E]">No withdrawal requests yet.</div>}
            {(data?.withdrawalRequests || []).map((w) => (
              <div key={w.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <div className="text-sm font-semibold text-[#092B61]">{w.userName} · ₹{w.amountInr}</div>
                  <div className="text-xs text-[#47607E]">UPI: {w.upiId} · Name: {w.accountName} · {w.status}</div>
                </div>
                {w.status === 'PENDING' && <div className="flex gap-2">
                  <button type="button" onClick={() => resolveItem(`/api/admin/withdrawals/${w.id}/resolve`, 'APPROVED')} className="min-h-[38px] rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white">Mark Paid</button>
                  <button type="button" onClick={() => resolveItem(`/api/admin/withdrawals/${w.id}/resolve`, 'REJECTED')} className="min-h-[38px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white">Reject</button>
                </div>}
              </div>
            ))}
          </div>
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
      </div>
    </div>
  );
};
