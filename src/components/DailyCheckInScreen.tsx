import React from 'react';
import { ArrowLeft, CheckCircle2, Gift, ShieldCheck, Trophy } from 'lucide-react';

interface Props { onBack: () => void; }

export const DailyCheckInScreen: React.FC<Props> = ({ onBack }) => {
  return (
    <section className="mx-auto w-full max-w-xl space-y-5 px-4 py-6 pb-10">
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-600">
        <ArrowLeft className="h-4 w-4" /> Home
      </button>
      <div className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#123B78] via-[#1767B8] to-[#20A6D7] p-6 text-white shadow-xl">
        <div className="absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/10" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/15"><Gift className="h-6 w-6" /></span>
            <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-100">OM DEVELOPED Rewards</p><h1 className="text-2xl font-black">Daily Check-in</h1></div>
          </div>
          <div className="mt-7 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-xs font-semibold text-blue-100">TODAY'S CHECK-IN REWARD</p><p className="mt-1 text-4xl font-black">₹0.50</p></div>
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-blue-700"><CheckCircle2 className="h-8 w-8" /></span>
            </div>
            <button type="button" disabled className="mt-4 w-full rounded-xl bg-white/20 px-4 py-3 text-sm font-extrabold text-white opacity-80">Check-in coming soon</button>
            <p className="mt-2 text-center text-[11px] text-blue-100">Preview only · Reward claims are not active yet</p>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm"><p className="text-xs font-semibold text-slate-500">Complete 28 days</p><p className="mt-1 text-2xl font-black text-[#123B78]">₹15.00</p><p className="mt-1 text-[11px] text-slate-500">Total possible reward</p></div>
        <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm"><p className="text-xs font-semibold text-slate-500">Day 28 bonus</p><p className="mt-1 text-2xl font-black text-[#1676C5]">+₹1.00</p><p className="mt-1 text-[11px] text-slate-500">After full streak</p></div>
      </div>
      <div className="rounded-3xl border border-blue-100 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3"><div><h2 className="font-extrabold text-[#123B78]">Your 28-day streak</h2><p className="mt-1 text-xs text-slate-500">A simple progress view — no crowded calendar.</p></div><span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-black text-blue-700">0 / 28</span></div>
        <div className="mt-5 flex items-center justify-between text-sm font-bold text-[#123B78]"><span>Day 1</span><span>Day 28</span></div><div className="mt-2 h-3 overflow-hidden rounded-full bg-[#E5F1FC]"><div className="h-full w-0 rounded-full bg-gradient-to-r from-[#1767B8] to-[#48A9E8]" /></div><p className="mt-2 text-center text-xs text-slate-500">0 of 28 days completed</p>
      </div>
      <div className="rounded-2xl border border-sky-100 bg-[#F0F8FF] p-4">
        <div className="flex items-center gap-2 text-[#123B78]"><Trophy className="h-5 w-5" /><p className="text-sm font-extrabold">How the reward works</p></div>
        <div className="mt-3 space-y-2 text-xs leading-5 text-slate-600"><p>• Each completed day: ₹0.50 (28 days = ₹14).</p><p>• Complete all 28 consecutive days: extra ₹1 bonus.</p><p>• Total after the full streak: ₹15. A missed day resets the streak.</p></div>
      </div>
      <div className="flex items-start gap-2 rounded-2xl border border-blue-100 bg-white p-4 text-xs leading-5 text-slate-500"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" /><span>This screen is currently a design preview. Check-in tracking, streak locking and wallet credits still need backend activation.</span></div>
    </section>
  );
};
