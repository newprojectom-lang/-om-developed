import React from 'react';
import { ArrowLeft, ChevronRight, Gift, PlayCircle } from 'lucide-react';
import type { RouteView } from '../types';

interface ExploreScreenProps {
  onNavigate: (view: RouteView) => void;
  onBack: () => void;
}

const exploreItems = [
  { title: 'Daily Check-in', description: 'Complete your daily streak and view the 28-day reward plan.', detail: '₹0.50 daily · ₹15 total', Icon: Gift, route: 'dailyBonus' as RouteView, tone: 'from-[#1556A5] to-[#43A5E8]' },
  { title: 'Watch Ads & Earn', description: 'Open the ad rewards area and see the available earning experience.', detail: 'Ad availability depends on integration', Icon: PlayCircle, route: 'watchEarn' as RouteView, tone: 'from-[#287BC6] to-[#123B78]' },
];

export const ExploreScreen: React.FC<ExploreScreenProps> = ({ onNavigate, onBack }) => (
  <section className="mx-auto w-full max-w-xl space-y-5 px-4 py-6 pb-10">
    <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-600"><ArrowLeft className="h-4 w-4" /> Home</button>
    <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">OM DEVELOPED</p><h1 className="mt-1 text-3xl font-black text-[#102D59]">Explore</h1><p className="mt-2 text-sm text-slate-500">Choose a section to continue.</p></div>
    <div className="space-y-4">
      {exploreItems.map(({ title, description, detail, Icon, route, tone }) => (
        <button key={title} type="button" onClick={() => onNavigate(route)} className="flex min-h-36 w-full items-center gap-4 rounded-3xl border border-blue-100 bg-white p-5 text-left shadow-[0_8px_28px_rgba(14,70,130,0.09)] transition active:scale-[0.98]">
          <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-lg`}><Icon className="h-8 w-8" /></span>
          <span className="min-w-0 flex-1"><span className="block text-lg font-black text-[#102D59]">{title}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span><span className="mt-2 block text-xs font-bold text-blue-700">{detail}</span></span>
          <ChevronRight className="h-5 w-5 shrink-0 text-blue-500" />
        </button>
      ))}
    </div>
  </section>
);
