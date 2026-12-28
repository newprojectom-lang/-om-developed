import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { gameSound } from '../lib/sound';
import type { RedGreenRound, UserProfile } from '../types';

interface RedGreenGameProps {
  user: UserProfile | null;
  onRequireAuth: () => void;
  onPointsUpdated: (newPoints: number) => void;
  onBack: () => void;
}

const STAKE_PRESETS = [20, 50, 100, 250];

export const RedGreenGame: React.FC<RedGreenGameProps> = ({
  user,
  onRequireAuth,
  onPointsUpdated,
  onBack,
}) => {
  const [stake, setStake] = useState(50);
  const [guestBalance, setGuestBalance] = useState(500);
  const [spinning, setSpinning] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState<number | null>(null);
  const [lastRound, setLastRound] = useState<RedGreenRound | null>(null);
  const [history, setHistory] = useState<RedGreenRound[]>([]);
  const [recentGlobal, setRecentGlobal] = useState<
    Array<{ id: string; result: 'RED' | 'GREEN'; blockIndex: number; timestamp: number }>
  >([]);
  const [error, setError] = useState<string | null>(null);
  const sweepRef = useRef<number | null>(null);

  useEffect(() => {
    if (user) {
      apiRequest<{
        history: RedGreenRound[];
        recentGlobal: Array<{ id: string; result: 'RED' | 'GREEN'; blockIndex: number; timestamp: number }>;
      }>('/api/game/red-green/history', { auth: 'user' }).then((res) => {
        if (res.ok) {
          setHistory(res.data.history || []);
          setRecentGlobal(res.data.recentGlobal || []);
        }
      });
    } else {
      apiRequest<{
        recent: Array<{ id: string; result: 'RED' | 'GREEN'; blockIndex: number; timestamp: number }>;
      }>('/api/game/red-green/recent').then((res) => {
        if (res.ok) setRecentGlobal(res.data.recent || []);
      });
    }
    return () => {
      if (sweepRef.current) window.clearInterval(sweepRef.current);
    };
  }, [user]);

  const handlePredict = async (prediction: 'RED' | 'GREEN') => {
    if (spinning) return;
    if (!user && guestBalance < stake) {
      setError('DEMO points are not enough. Choose a smaller stake.');
      return;
    }
    setError(null);
    setSpinning(true);

    // Start fast graphical block sweep while Python backend computes result
    let step = 0;
    sweepRef.current = window.setInterval(() => {
      setHighlightIdx(step % 16);
      gameSound.tick();
      step += 1;
    }, 85);

    if (!user) {
      await new Promise((resolve) => setTimeout(resolve, 950));
      if (sweepRef.current) {
        window.clearInterval(sweepRef.current);
        sweepRef.current = null;
      }
      const result: 'RED' | 'GREEN' = Math.random() < 0.5 ? 'RED' : 'GREEN';
      const won = result === prediction;
      const netDelta = won ? Math.round(stake * 0.7) : -stake;
      const round: RedGreenRound = {
        id: `demo-${Date.now()}`,
        userId: 'guest-demo',
        userName: 'Guest',
        prediction,
        result,
        blockIndex: Math.floor(Math.random() * 16),
        stake,
        won,
        multiplier: 1.7,
        payout: won ? Math.round(stake * 1.7) : 0,
        netDelta,
        nonce: 'DEMO',
        verificationHash: 'DEMO-ONLY',
        engine: 'LOCAL-DEMO',
        timestamp: Date.now(),
      };
      setGuestBalance((balance) => Math.max(0, balance + netDelta));
      setHighlightIdx(round.blockIndex);
      setLastRound(round);
      setRecentGlobal((prev) => [
        { id: round.id, result: round.result, blockIndex: round.blockIndex, timestamp: round.timestamp },
        ...prev,
      ].slice(0, 18));
      if (won) gameSound.win();
      else gameSound.lose();
      setSpinning(false);
      return;
    }

    const [res] = await Promise.all([
      apiRequest<{ round: RedGreenRound; gamePointsBalance: number }>('/api/game/red-green/play', {
        method: 'POST',
        auth: 'user',
        body: { prediction, stake },
      }),
      new Promise((resolve) => setTimeout(resolve, 950)),
    ]);

    if (sweepRef.current) {
      window.clearInterval(sweepRef.current);
      sweepRef.current = null;
    }

    if (!res.ok) {
      setSpinning(false);
      setHighlightIdx(null);
      setError(res.error || 'Could not play round.');
      return;
    }

    const round = res.data.round;
    setHighlightIdx(round.blockIndex);
    setLastRound(round);
    setHistory((prev) => [round, ...prev].slice(0, 25));
    setRecentGlobal((prev) => [
      { id: round.id, result: round.result, blockIndex: round.blockIndex, timestamp: round.timestamp },
      ...prev,
    ].slice(0, 18));
    onPointsUpdated(res.data.gamePointsBalance);
    if (round.won) {
      gameSound.win();
    } else {
      gameSound.lose();
    }
    setSpinning(false);
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-sm font-medium text-[#47607E] hover:text-[#0B1F3A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Games
        </button>
        <div className="text-right">
          <div className="text-[11px] font-bold text-[#D97706]">{user ? "Virtual Points" : "GUEST DEMO POINTS"}</div>
          <div className="font-mono text-lg font-bold text-[#0B1F3A] tabular-nums">
            {user ? user.gamePointsBalance : guestBalance} pts
          </div>
        </div>
      </div>

      {/* Arena Board */}
      <div className="rounded-3xl bg-white p-5 shadow-[0_10px_34px_rgba(14,165,233,0.12)] sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0B1F3A]">Red Ball / Green Ball</h2>
            <p className="text-xs text-[#47607E]">1.7x virtual points · Server-generated Python result</p>
          </div>
          {lastRound && !spinning && (
            <div
              key={lastRound.id}
              className="animate-ball-pop flex items-center gap-2 rounded-2xl bg-[#EDF7FF] px-3 py-2"
            >
              <span
                className={`h-7 w-7 rounded-full shadow-inner ${
                  lastRound.result === 'RED'
                    ? 'bg-[radial-gradient(circle_at_30%_30%,#FCA5A5,#DC2626_65%,#7F1D1D)]'
                    : 'bg-[radial-gradient(circle_at_30%_30%,#86EFAC,#16A34A_65%,#14532D)]'
                }`}
              />
              <span className="text-xs font-bold text-[#0B1F3A]">{lastRound.result}</span>
            </div>
          )}
        </div>

        {/* 16 Graphical Prediction Blocks */}
        <div className="grid grid-cols-4 gap-2.5 rounded-2xl bg-[#EDF7FF] p-3">
          {Array.from({ length: 16 }).map((_, idx) => {
            const isActive = highlightIdx === idx;
            const isSettled = !spinning && lastRound && lastRound.blockIndex === idx;
            const blockIsRed = isSettled ? lastRound.result === 'RED' : idx % 2 === 0;
            return (
              <div
                key={idx}
                className={`relative flex aspect-square items-center justify-center rounded-2xl transition-transform duration-150 ${
                  isSettled
                    ? 'scale-105 bg-white shadow-[0_6px_18px_rgba(11,31,58,0.18)] ring-2 ring-[#0B1F3A]'
                    : isActive
                    ? 'scale-105 bg-white shadow-md ring-2 ring-[#0EA5E9]'
                    : 'bg-white/80'
                }`}
              >
                <div
                  className={`h-8 w-8 rounded-full sm:h-10 sm:w-10 transition-opacity duration-150 ${
                    isSettled
                      ? blockIsRed
                        ? 'animate-ball-pop bg-[radial-gradient(circle_at_32%_30%,#FCA5A5,#DC2626_65%,#7F1D1D)] shadow-md'
                        : 'animate-ball-pop bg-[radial-gradient(circle_at_32%_30%,#86EFAC,#16A34A_65%,#14532D)] shadow-md'
                      : isActive
                      ? blockIsRed
                        ? 'bg-red-500/80'
                        : 'bg-emerald-500/80'
                      : blockIsRed
                      ? 'bg-red-200/70'
                      : 'bg-emerald-200/70'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Result Banner */}
        {lastRound && !spinning && (
          <div
            className={`mt-4 rounded-2xl px-4 py-3 text-center text-sm font-semibold ${
              lastRound.won
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-red-50 text-red-800'
            }`}
          >
            {lastRound.won
              ? `Correct! ${lastRound.result} Ball — Won +${lastRound.netDelta} virtual pts (1.7x)`
              : `Result: ${lastRound.result} Ball — Lost ${lastRound.stake} virtual pts`}
          </div>
        )}

        {/* Stake Picker */}
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#0B1F3A]">Stake Virtual Points</span>
            <span className="font-mono text-[#47607E] tabular-nums">
              Win payout: {Math.round(stake * 1.7)} pts
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {STAKE_PRESETS.map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={spinning}
                onClick={() => setStake(amt)}
                className={`min-h-[42px] rounded-xl font-mono text-sm font-semibold tabular-nums transition-colors ${
                  stake === amt
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-[#EDF7FF] text-[#0B1F3A] hover:bg-[#BAE6FD]'
                }`}
              >
                {amt}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="mt-3 text-xs font-medium text-red-600">{error}</p>}

        {/* Prediction Buttons */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={spinning || (!user && guestBalance < stake)}
            onClick={() => handlePredict('RED')}
            className="flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-[#DC2626] text-base font-bold text-white shadow-[0_6px_18px_rgba(220,38,38,0.28)] transition-transform active:scale-[0.98] hover:bg-[#B91C1C] disabled:opacity-60"
          >
            <span className="h-4 w-4 rounded-full bg-red-200" />
            {spinning ? 'Drawing…' : 'RED'}
          </button>
          <button
            type="button"
            disabled={spinning || (!user && guestBalance < stake)}
            onClick={() => handlePredict('GREEN')}
            className="flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-[#16A34A] text-base font-bold text-white shadow-[0_6px_18px_rgba(22,163,74,0.28)] transition-transform active:scale-[0.98] hover:bg-[#15803D] disabled:opacity-60"
          >
            <span className="h-4 w-4 rounded-full bg-emerald-200" />
            {spinning ? 'Drawing…' : 'GREEN'}
          </button>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#47607E]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#0284C7]" />
          Virtual non-redeemable points only. No real-money betting or cash withdrawals.
        </p>
      </div>

      {/* Previous Results Ribbon */}
      {recentGlobal.length > 0 && (
        <div className="rounded-3xl bg-white p-5 shadow-[0_6px_22px_rgba(14,165,233,0.08)]">
          <div className="mb-3 text-xs font-semibold text-[#0B1F3A]">Previous Results</div>
          <div className="flex flex-wrap gap-2">
            {recentGlobal.map((item) => (
              <span
                key={item.id}
                title={item.result}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-white ${
                  item.result === 'RED' ? 'bg-[#DC2626]' : 'bg-[#16A34A]'
                }`}
              >
                {item.result[0]}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Player History */}
      {history.length > 0 && (
        <div className="rounded-3xl bg-white p-5 shadow-[0_6px_22px_rgba(14,165,233,0.08)]">
          <div className="mb-3 text-xs font-semibold text-[#0B1F3A]">Your Round History</div>
          <div className="divide-y divide-[#E0F2FE]">
            {history.slice(0, 10).map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-[#0B1F3A]">
                    Pick {r.prediction} → {r.result}
                  </div>
                  <div className="truncate font-mono text-[10px] text-[#47607E]">
                    {r.engine} · #{r.verificationHash.slice(0, 12)}
                  </div>
                </div>
                <span
                  className={`font-mono font-bold tabular-nums shrink-0 ${
                    r.won ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {r.won ? `+${r.netDelta}` : r.netDelta}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
