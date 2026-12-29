import React from 'react';
import { ArrowLeft, CheckCircle2, Coins, Gift, ShieldCheck, Trophy, LockKeyhole } from 'lucide-react';

interface Props { onBack: () => void; }

const DAYS_PER_STRIP = 7;
const PREVIEW_CURRENT_DAY = 1;

export const DailyCheckInScreen: React.FC<Props> = ({ onBack }) => {
  const stripStart = Math.floor((PREVIEW_CURRENT_DAY - 1) / DAYS_PER_STRIP) * DAYS_PER_STRIP + 1;
  const stripEnd = Math.min(stripStart + DAYS_PER_STRIP - 1, 28);
  const days = Array.from({ length: stripEnd - stripStart + 1 }, (_, index) => stripStart + index);

  return (
    <section className="mx-auto w-full max-w-2xl space-y-3 px-3 py-4 pb-8">
      <button type="button" onClick={onBack} className="inline-flex min-h-9 items-center gap-2 rounded-xl px-1 text-sm font-semibold text-slate-600">
        <ArrowLeft className="h-4 w-4" /> Home
      </button>

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#1257A5] to-[#278DDA] px-4 py-4 text-white shadow-md">
        <div className="absolute -right-7 -top-10 h-28 w-28 rounded-full bg-white/10" />
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25"><Gift className="h-5 w-5" /></span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-blue-100">OM EARNS REWARDS</p>
              <h1 className="text-xl font-black leading-tight">Daily Check-in</h1>
              <p className="mt-0.5 text-xs text-blue-100">Roz check-in karo, coins pao!</p>
            </div>
          </div>
          <div className="shrink-0 rounded-xl border border-white/20 bg-white/15 px-3 py-2 text-right">
            <p className="text-[10px] font-semibold text-blue-100">TOTAL REWARD</p>
            <p className="text-2xl font-black leading-none">₹15</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-blue-100 bg-white px-2 py-3 text-center shadow-sm">
          <Coins className="mx-auto h-5 w-5 text-blue-600" />
          <p className="mt-1 text-lg font-black leading-tight text-[#15599F]">₹0.50</p>
          <p className="text-[10px] font-semibold text-slate-500">Daily coins</p>
        </div>
        <div className="rounded-xl border border-blue-100 bg-white px-2 py-3 text-center shadow-sm">
          <Trophy className="mx-auto h-5 w-5 text-blue-600" />
          <p className="mt-1 text-lg font-black leading-tight text-[#15599F]">₹1.00</p>
          <p className="text-[10px] font-semibold text-slate-500">Day 28 bonus</p>
        </div>
        <div className="rounded-xl border border-blue-100 bg-white px-2 py-3 text-center shadow-sm">
          <CheckCircle2 className="mx-auto h-5 w-5 text-blue-600" />
          <p className="mt-1 text-lg font-black leading-tight text-[#15599F]">28</p>
          <p className="text-[10px] font-semibold text-slate-500">Days streak</p>
        </div>
      </div>

      <div className="rounded-2xl border border-blue-100 bg-white p-3 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-[#164F8C]">Your reward journey</h2>
            <p className="text-[11px] text-slate-500">One week at a time · 7 days per strip</p>
          </div>
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-extrabold text-blue-700">Days {stripStart}–{stripEnd}</span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {days.map((day) => (
            <div key={day} className={`min-w-0 rounded-xl border px-1 py-2 text-center ${day === PREVIEW_CURRENT_DAY ? 'border-blue-400 bg-blue-50 ring-1 ring-blue-200' : 'border-slate-100 bg-[#F8FBFF]'}`}>
              <p className="text-[9px] font-bold uppercase text-slate-500">Day</p>
              <p className="text-base font-black leading-tight text-[#174F89]">{day}</p>
              <Coins className="mx-auto mt-1 h-3.5 w-3.5 text-blue-500" />
              <p className="mt-0.5 text-[9px] font-extrabold leading-tight text-blue-700">₹0.50</p>
              {day === 28 && <span className="mt-1 block text-[8px] font-black text-amber-600">+₹1</span>}
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#F0F7FF] px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-blue-600"><LockKeyhole className="h-4 w-4" /></span>
            <div><p className="text-[11px] font-extrabold text-[#164F8C]">28-day streak bonus</p><p className="text-[10px] text-slate-500">All days complete = extra ₹1</p></div>
          </div>
          <p className="shrink-0 text-sm font-black text-blue-700">₹15.00</p>
        </div>
      </div>

      <div className="rounded-2xl bg-gradient-to-r from-[#155DA8] to-[#258BD4] p-3 text-white shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-[10px] font-bold text-blue-100">TODAY'S CHECK-IN</p><p className="mt-0.5 text-lg font-black">Earn ₹0.50 coins</p></div>
          <button type="button" disabled className="rounded-xl bg-white/20 px-4 py-2.5 text-xs font-extrabold text-white opacity-80">Coming Soon</button>
        </div>
        <p className="mt-2 text-[10px] text-blue-100">Check-in aur wallet reward abhi activate nahi hue hain.</p>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-white px-3 py-2.5 text-[10px] leading-4 text-slate-500">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <span>Preview design: abhi streak save, daily claim aur wallet credit backend se connected nahi hain. 28 din lagatar complete karne par ₹14 daily rewards + ₹1 bonus = ₹15.</span>
      </div>
    </section>
  );
};
