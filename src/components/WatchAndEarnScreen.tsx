import React from 'react';
import { ArrowLeft, CalendarDays, CheckCircle2, CirclePlay, Clock3, IndianRupee, ShieldCheck, Wallet } from 'lucide-react';

interface WatchAndEarnScreenProps {
  onBack: () => void;
}

export const WatchAndEarnScreen: React.FC<WatchAndEarnScreenProps> = ({ onBack }) => {
  const dailyLimit = 20;
  const completedToday = 0;
  const progress = (completedToday / dailyLimit) * 100;

  return (
    <section className="mx-auto w-full max-w-xl space-y-5 px-4 py-6">
      <button type="button" onClick={onBack} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-sm font-semibold text-[#47607E] hover:text-[#092B61]">
        <ArrowLeft className="h-4 w-4" /> Home
      </button>

      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#102D59] via-[#0755B8] to-[#0878F9] p-6 text-white shadow-xl">
        <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10" />
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
            <CirclePlay className="h-8 w-8 text-yellow-300" />
          </div>
          <span className="rounded-full bg-emerald-300/20 px-3 py-1.5 text-xs font-bold text-emerald-100">DAILY REWARDS</span>
        </div>
        <h1 className="relative z-10 mt-5 text-2xl font-black">Watch Ads & Earn</h1>
        <p className="relative z-10 mt-2 max-w-sm text-sm leading-6 text-blue-100">
          Roz eligible video ads dekhein aur verified rewards paane ka mauka payein.
        </p>
        <div className="relative z-10 mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
            <p className="text-xs font-medium text-blue-100">Daily limit</p>
            <p className="mt-1 text-2xl font-black">20 <span className="text-sm font-semibold">Ads</span></p>
          </div>
          <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
            <p className="text-xs font-medium text-blue-100">Payment cycle</p>
            <p className="mt-1 text-xl font-black">Weekly</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-extrabold text-[#102D59]">Aaj ka Ad Progress</p>
            <p className="mt-1 text-xs text-slate-500">Your daily viewing limit</p>
          </div>
          <span className="rounded-xl bg-blue-50 px-3 py-2 text-sm font-black text-blue-700">{completedToday}/{dailyLimit}</span>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-violet-500" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-xs text-slate-500">Aap roz maximum 20 eligible ads dekh sakte hain.</p>
        <button type="button" disabled className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-200 px-4 text-sm font-bold text-slate-500">
          <CirclePlay className="h-5 w-5" /> Ads Coming Soon
        </button>
        <p className="mt-2 text-center text-xs text-amber-700">Ad partner approval aur integration ke baad Watch Ad button active hoga.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700"><Wallet className="h-5 w-5" /></div>
          <p className="mt-3 text-sm font-extrabold text-slate-800">Wallet Rewards</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">Verified eligible rewards Wallet mein dikhaye jayenge.</p>
        </div>
        <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700"><CalendarDays className="h-5 w-5" /></div>
          <p className="mt-3 text-sm font-extrabold text-slate-800">Weekly Payout</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">Eligible balance ka payment weekly schedule ke mutabik.</p>
        </div>
      </div>

      <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 font-extrabold text-[#102D59]"><IndianRupee className="h-5 w-5 text-emerald-600" /> Kaise kaam karega?</h2>
        <ol className="mt-4 space-y-3 text-sm text-slate-600">
          <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-black text-blue-700">1</span><span><b className="text-slate-800">Watch Ad:</b> Watch Ad button dabakar available video dekhein.</span></li>
          <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-black text-blue-700">2</span><span><b className="text-slate-800">Complete karein:</b> Ad ko poora dekhein; sirf eligible aur verified view count hoga.</span></li>
          <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-black text-blue-700">3</span><span><b className="text-slate-800">Reward check:</b> Verified reward aapke Wallet mein update hoga.</span></li>
          <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-black text-blue-700">4</span><span><b className="text-slate-800">Weekly payment:</b> Minimum payout limit poori hone aur verification ke baad payment process hogi.</span></li>
        </ol>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-amber-900"><ShieldCheck className="h-5 w-5" /> Zaroori Rules</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs leading-5 text-amber-900/85">
          <li>Daily limit maximum 20 ads hai; unused ads agle din carry forward nahi honge.</li>
          <li>Reward sirf ad partner se successful verification ke baad milega.</li>
          <li>Fake, repeated ya invalid views par reward nahi milega.</li>
          <li>Weekly payout minimum withdrawal limit aur ad partner ki approval/available earnings ke adheen hoga.</li>
        </ul>
      </div>

      <div className="flex items-start gap-3 rounded-2xl bg-slate-100 p-4 text-xs leading-5 text-slate-600">
        <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
        <p><b className="text-slate-700">Testing notice:</b> Abhi ad network connect nahi hai. Isliye yeh screen filhaal preview hai—koi real ad nahi chalega aur koi cash reward ya payment credit nahi hoga. Cash rewards aur payout feature partner ki written approval ke baad hi enable hoga.</p>
      </div>
    </section>
  );
};
