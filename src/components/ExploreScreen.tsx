import React, { useState } from 'react';
import { ArrowLeft, ChevronRight, Gift, PlayCircle, ExternalLink } from 'lucide-react';
import type { RouteView, UserProfile } from '../types';

interface ExploreScreenProps {
  onNavigate: (view: RouteView) => void;
  onBack: () => void;
  user: UserProfile | null;
  quickOnly?: boolean;
}
const OFFERWALL_URL = 'https://offerwall.gg/wall/24ce3f35b2cba29e5e6fdb6a9068e1ef';
const exploreItems = [
  { title: 'Daily Check-in', description: 'Complete your daily streak and view the 28-day reward plan.', detail: '₹0.50 daily · ₹15 total', Icon: Gift, route: 'dailyBonus' as RouteView, tone: 'from-[#1556A5] to-[#43A5E8]' },
  { title: 'Watch Ads & Earn', description: 'Open the ad rewards area and see the available earning experience.', detail: 'Ad availability depends on integration', Icon: PlayCircle, route: 'watchEarn' as RouteView, tone: 'from-[#287BC6] to-[#123B78]' },
];
type ExploreTab = 'offerwalls' | 'campaigns';
export const ExploreScreen: React.FC<ExploreScreenProps> = ({ onNavigate, onBack, user, quickOnly = false }) => {
  const [activeTab, setActiveTab] = useState<ExploreTab>('offerwalls');
  const openOfferwall = () => {
    if (!user) { onNavigate('auth'); return; }
    window.open(`${OFFERWALL_URL}?userId=${encodeURIComponent(user.id)}`, '_blank', 'noopener,noreferrer');
  };
  if (quickOnly) return (
    <section className="mx-auto w-full max-w-xl space-y-4 px-4 py-6 pb-10">
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-600"><ArrowLeft className="h-4 w-4" /> Home</button>
      <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">OM EARNS</p><h1 className="mt-1 text-2xl font-black text-[#102D59]">Quick Actions</h1><p className="mt-1 text-sm text-slate-500">Choose what you want to do.</p></div>
      {exploreItems.map(({title,description,detail,Icon,route,tone}) => <button key={title} type="button" onClick={() => onNavigate(route)} className="flex min-h-24 w-full items-center gap-4 rounded-2xl border border-blue-100 bg-white p-4 text-left shadow-[0_8px_24px_rgba(14,70,130,0.07)] active:scale-[0.98]"><span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white`}><Icon className="h-6 w-6"/></span><span className="min-w-0 flex-1"><span className="block text-sm font-black text-[#102D59]">{title}</span><span className="mt-1 block text-xs text-slate-500">{description}</span><span className="mt-1 block text-xs font-bold text-blue-700">{detail}</span></span><ChevronRight className="h-5 w-5 text-blue-500"/></button>)}
    </section>
  );
  return (
    <section className="mx-auto w-full max-w-xl space-y-5 px-4 py-6 pb-10">
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-600"><ArrowLeft className="h-4 w-4" /> Home</button>
      <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">OM EARNS</p><h1 className="mt-1 text-3xl font-black text-[#102D59]">High Payout Task</h1><p className="mt-2 text-sm text-slate-500">Choose an offerwall or open a new account campaign.</p></div>
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
        <button type="button" onClick={() => setActiveTab('offerwalls')} className={`rounded-xl px-3 py-3 text-sm font-extrabold ${activeTab === 'offerwalls' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500'}`}>Offerwalls</button>
        <button type="button" onClick={() => setActiveTab('campaigns')} className={`rounded-xl px-3 py-3 text-sm font-extrabold ${activeTab === 'campaigns' ? 'bg-white text-red-600 shadow-sm' : 'text-slate-500'}`}>Campaigns</button>
      </div>
      {activeTab === 'offerwalls' ? (
        <div className="space-y-3"><div><h2 className="text-lg font-black text-[#102D59]">Available Offerwalls</h2><p className="mt-1 text-xs text-slate-500">Complete partner offers and earn rewards.</p></div>
          <button type="button" onClick={openOfferwall} className="flex min-h-[100px] w-full items-center gap-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-[#102D59] via-[#1556A5] to-[#287BC6] p-4 text-left text-white shadow-lg active:scale-[0.99]">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15"><Gift className="h-8 w-8 text-yellow-300" /></span>
            <span className="min-w-0 flex-1"><span className="block text-base font-black">GG Offerwall</span><span className="mt-1 block text-xs text-blue-100">Open available partner offers</span></span><ExternalLink className="h-5 w-5 shrink-0 text-white" />
          </button>
        </div>
      ) : (
        <div className="space-y-3"><div><h2 className="text-lg font-black text-[#102D59]">Account Opening Campaigns</h2><p className="mt-1 text-xs text-slate-500">Eligible new-customer account offers.</p></div>
          <button type="button" onClick={() => onNavigate('campaign')} className="flex w-full items-center gap-3 rounded-2xl border border-red-100 bg-white p-3 text-left shadow-[0_8px_24px_rgba(20,70,120,0.09)] active:scale-[0.99]">
            <span className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl bg-white p-1"><img src="https://images.seeklogo.com/logo-png/48/1/airtel-payments-logo-png_seeklogo-483061.png" alt="Airtel Payments Bank logo" className="max-h-full max-w-full object-contain" /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-black text-[#102D59]">Airtel Payments Bank</span><span className="mt-1 block text-xs text-slate-500">New customers only</span><span className="mt-1 block text-xs font-extrabold text-red-600">Normal ₹100 · Self lead up to ₹130</span></span>
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-red-50 px-3 py-2 text-xs font-extrabold text-red-600">View <ChevronRight className="h-3.5 w-3.5" /></span>
          </button>
        </div>
      )}

    </section>
  );
};
