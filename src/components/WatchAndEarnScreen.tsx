import React from 'react';
import { ArrowLeft, CirclePlay, ShieldCheck } from 'lucide-react';

interface WatchAndEarnScreenProps {
  onBack: () => void;
}

export const WatchAndEarnScreen: React.FC<WatchAndEarnScreenProps> = ({ onBack }) => (
  <section className="mx-auto w-full max-w-xl px-4 py-6">
    <button
      type="button"
      onClick={onBack}
      className="mb-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-sm font-semibold text-[#47607E] hover:text-[#0B1F3A]"
    >
      <ArrowLeft className="h-4 w-4" />
      Home
    </button>

    <div className="rounded-3xl bg-gradient-to-br from-[#102D59] via-[#1556A5] to-[#6036B8] p-6 text-white shadow-xl">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
        <CirclePlay className="h-8 w-8 text-yellow-300" />
      </div>
      <h1 className="mt-5 text-2xl font-black">Watch & Earn</h1>
      <p className="mt-2 text-sm leading-6 text-blue-100">
        Watch eligible reward videos and collect non-cashable in-app tokens.
      </p>
    </div>

    <div className="mt-5 rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-6 w-6 text-emerald-600" />
        <h2 className="font-extrabold text-[#102D59]">Reward Ads Setup</h2>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        Rewarded ads are not connected yet. The Android AdMob integration and
        testing are required before ads or tokens can be enabled.
      </p>
      <button
        type="button"
        disabled
        className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl bg-slate-200 px-4 text-sm font-bold text-slate-500"
      >
        Ads coming soon
      </button>
      <p className="mt-3 text-center text-xs text-slate-400">
        No ad has played and no reward has been credited.
      </p>
    </div>
  </section>
);
