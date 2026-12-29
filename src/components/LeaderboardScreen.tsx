import React from 'react';
import { ArrowLeft, Trophy, Users, Medal } from 'lucide-react';

export const LeaderboardScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <section className="mx-auto w-full max-w-xl space-y-5 px-4 py-6 pb-10">
    <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-600"><ArrowLeft className="h-4 w-4" /> Home</button>
    <div className="rounded-3xl bg-gradient-to-br from-[#123B78] to-[#287BC6] p-6 text-white shadow-lg">
      <div className="flex items-center gap-3"><Trophy className="h-9 w-9" /><div><p className="text-xs font-bold uppercase tracking-widest text-blue-100">OM EARNS</p><h1 className="text-2xl font-black">Leaderboard</h1></div></div>
      <p className="mt-3 text-sm text-blue-100">Verified member rankings will appear here.</p>
    </div>
    <div className="rounded-3xl border border-blue-100 bg-white p-6 text-center shadow-sm">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700"><Users className="h-7 w-7" /></span>
      <h2 className="mt-3 text-lg font-extrabold text-[#123B78]">Rankings are getting ready</h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">No verified leaderboard data is available yet. Rankings will appear when real account activity is connected. No sample users or made-up scores are shown.</p>
    </div>
    <div className="rounded-2xl border border-blue-100 bg-[#F0F8FF] p-4">
      <div className="flex items-center gap-2 font-bold text-[#123B78]"><Medal className="h-5 w-5" /> Ranking rules</div>
      <p className="mt-2 text-xs leading-5 text-slate-600">Only verified activity counts. Pending deposits and preview-only rewards do not affect rankings.</p>
    </div>
  </section>
);
