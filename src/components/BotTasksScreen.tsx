import React, { useEffect, useState } from 'react';
import { ArrowLeft, Bot, CheckCircle2, Lock, Unlock } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { BotTask, BotTaskSubmission, UserProfile } from '../types';

interface BotTasksScreenProps {
  user: UserProfile | null;
  onRequireAuth: () => void;
  onBack: () => void;
}

export const BotTasksScreen: React.FC<BotTasksScreenProps> = ({ user, onRequireAuth, onBack }) => {
  const [tasks, setTasks] = useState<BotTask[]>([]);
  const [submissions, setSubmissions] = useState<BotTaskSubmission[]>([]);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [paymentRef, setPaymentRef] = useState('');
  const [telegramUsername, setTelegramUsername] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    apiRequest<{ tasks: BotTask[] }>('/api/catalog/tasks').then((res) => {
      if (res.ok) setTasks(res.data.tasks || []);
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ submissions: BotTaskSubmission[] }>('/api/tasks/submissions/mine', {
      auth: 'user',
    }).then((res) => {
      if (res.ok) setSubmissions(res.data.submissions || []);
    });
  }, [user]);

  const handleSubmit = async (task: BotTask) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setFeedback(null);
    setSubmitting(true);
    const res = await apiRequest<{ submission: BotTaskSubmission }>('/api/tasks/submit', {
      method: 'POST',
      auth: 'user',
      body: {
        taskId: task.id,
        paymentRef: paymentRef.trim(),
        telegramUsername: telegramUsername.trim(),
        proofNote: proofNote.trim(),
      },
    });
    setSubmitting(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Could not submit task.' });
      return;
    }
    setSubmissions((prev) => [res.data.submission, ...prev]);
    setPaymentRef('');
    setTelegramUsername('');
    setProofNote('');
    setFeedback({
      type: 'ok',
      text: 'Task submission received. Admin will verify and approve your reward.',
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

      <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">Bot Tasks</h1>
      <p className="mt-1 text-sm text-[#47607E]">
        Owner-authorized Telegram bot tasks only. No spam or fake engagement.
      </p>

      <div className="mt-6 space-y-4">
        {tasks.map((task) => {
          const open = activeTaskId === task.id;
          return (
            <div
              key={task.id}
              className="overflow-hidden rounded-3xl bg-white shadow-[0_8px_28px_rgba(14,165,233,0.09)]"
            >
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setActiveTaskId(open ? null : task.id);
                }}
                className="flex min-h-[80px] w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[#F7FCFF]"
              >
                <span className="flex items-center gap-4 min-w-0">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E0F2FE] text-[#0B1F3A]">
                    <Bot className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-display text-base font-bold text-[#0B1F3A]">
                      {task.title}
                    </span>
                    <span className="block text-xs text-[#47607E]">
                      Unlock ₹{task.unlockFeeInr} · {task.rewardLabel}
                    </span>
                  </span>
                </span>
                {open ? (
                  <Unlock className="h-4 w-4 shrink-0 text-[#0284C7]" />
                ) : (
                  <Lock className="h-4 w-4 shrink-0 text-[#47607E]" />
                )}
              </button>

              {open && (
                <div className="border-t border-[#E0F2FE] bg-[#F8FCFF] px-5 py-5 space-y-4">
                  <div className="text-xs font-mono text-[#0284C7]">{task.botHandle}</div>
                  <p className="text-sm leading-relaxed text-[#0B1F3A]">{task.description}</p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                        Unlock Payment Ref (₹{task.unlockFeeInr})
                      </label>
                      <input
                        type="text"
                        value={paymentRef}
                        onChange={(e) => setPaymentRef(e.target.value)}
                        placeholder="UPI / Reference ID"
                        className="w-full min-h-[44px] rounded-xl border border-[#BAE6FD] bg-white px-3.5 text-sm outline-none focus:border-[#0EA5E9]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                        Telegram Username
                      </label>
                      <input
                        type="text"
                        value={telegramUsername}
                        onChange={(e) => setTelegramUsername(e.target.value)}
                        placeholder="@yourusername"
                        className="w-full min-h-[44px] rounded-xl border border-[#BAE6FD] bg-white px-3.5 text-sm outline-none focus:border-[#0EA5E9]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#0B1F3A]">
                      Completion Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={proofNote}
                      onChange={(e) => setProofNote(e.target.value)}
                      placeholder="Short verification note"
                      className="w-full min-h-[44px] rounded-xl border border-[#BAE6FD] bg-white px-3.5 text-sm outline-none focus:border-[#0EA5E9]"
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
                    onClick={() => handleSubmit(task)}
                    className="w-full min-h-[48px] rounded-2xl bg-[#0B1F3A] text-sm font-semibold text-white hover:bg-[#132F55] disabled:opacity-60"
                  >
                    {submitting
                      ? 'Submitting…'
                      : user
                      ? 'Submit Task Completion'
                      : 'Sign In to Submit'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {submissions.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 font-display text-base font-bold text-[#0B1F3A]">
            Your Task Submissions
          </h2>
          <div className="divide-y divide-[#E0F2FE] rounded-3xl bg-white shadow-[0_6px_22px_rgba(14,165,233,0.08)]">
            {submissions.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[#0B1F3A]">{s.taskTitle}</div>
                  <div className="text-xs text-[#47607E]">
                    {s.telegramUsername} · Ref {s.paymentRef}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1F3A] shrink-0">
                  {s.status === 'APPROVED' && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
