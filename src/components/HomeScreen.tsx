import React from 'react';
import {
  Bot, ChevronRight, Gift, Users, Wallet,
  CircleHelp, Star, CirclePlay
} from 'lucide-react';
import type { RouteView, UserProfile } from '../types';

interface HomeScreenProps {
  onNavigate: (view: RouteView) => void;
  user: UserProfile | null;
}

const OFFERWALL_URL = 'https://offerwall.gg/wall/24ce3f35b2cba29e5e6fdb6a9068e1ef';

const quickActions = [
  { title: 'Daily Check-in', subtitle: 'Build your 28-day reward streak', Icon: Gift, color: 'from-[#1556A5] to-[#43A5E8]', route: 'dailyBonus' as RouteView },
  { title: 'Watch Ads & Earn', subtitle: 'Watch up to 20 ads daily', Icon: CirclePlay, color: 'from-[#287BC6] to-[#123B78]', route: 'watchEarn' as RouteView },
];

const mainActions = [
  { title: 'Agent Buy / Sell', subtitle: 'Explore agent services', Icon: Users, color: 'bg-blue-50 text-blue-700', route: 'agents' as RouteView },
  { title: 'Bot Tasks', subtitle: 'Explore available tasks', Icon: Bot, color: 'bg-blue-50 text-blue-700', route: 'tasks' as RouteView },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate, user }) => {
  const openOfferwall = () => {
    if (!user) {
      onNavigate('auth');
      return;
    }
    const url = `${OFFERWALL_URL}?userId=${encodeURIComponent(user.id)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
  <section aria-label="Home" className="mx-auto w-full max-w-xl space-y-5 px-4 pb-8 pt-2 sm:max-w-3xl">
    <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#102D59] via-[#1556A5] to-[#6036B8] p-6 text-white shadow-xl">
      <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" />
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="max-w-[65%]">
          <h1 className="mt-0 text-3xl font-black leading-tight">Offerwall</h1>
          <p className="mt-2 text-sm leading-6 text-blue-100">Complete partner offers and earn Offerwall Coins in your account.</p>
          <button onClick={openOfferwall} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#164B91] shadow-lg active:scale-95">
            Explore Offers <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-[28px] bg-white/15">
          <Gift className="h-16 w-16 text-yellow-300" />
        </div>
      </div>
      <div className="relative z-10 mt-5 flex items-center gap-2 text-xs font-semibold text-blue-100">
        <Star className="h-4 w-4 fill-yellow-300 text-yellow-300" />
        Earn rewards by completing eligible partner offers
      </div>
    </div>

    <button type="button" onClick={() => onNavigate('campaign')} className="flex w-full items-center gap-3 rounded-2xl border border-red-100 bg-white p-3 text-left shadow-[0_5px_22px_rgba(20,70,120,0.08)] active:scale-[0.99]">
      <span className="flex h-14 w-20 shrink-0 items-center justify-center rounded-xl bg-white p-1"><img src="https://images.seeklogo.com/logo-png/48/1/airtel-payments-logo-png_seeklogo-483061.png" alt="Airtel Payments Bank" className="h-full w-full object-contain" /></span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-black text-[#102D59]">Campaigns</span><span className="mt-1 block text-xs text-slate-500">Airtel Payments Bank · Earn up to ₹230</span></span>
      <span className="rounded-full bg-red-50 px-3 py-2 text-xs font-extrabold text-red-600">View <ChevronRight className="inline h-3 w-3" /></span>
    </button>

    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-[#102D59]">Quick Actions</h2>
        <button type="button" onClick={() => onNavigate('explore')} className="rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-black text-[#1556A5] shadow-sm active:scale-95">Explore</button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {quickActions.map(({title,subtitle,Icon,color,route}) => (
          <button key={title} onClick={() => onNavigate(route)} className="flex min-h-32 flex-col items-start rounded-2xl bg-white p-3 text-left shadow-[0_5px_22px_rgba(20,70,120,0.08)] active:scale-95">
            <span className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white`}>
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-sm font-extrabold text-[#102D59]">{title}</span>
            <span className="mt-1 text-[10px] leading-4 text-slate-500">{subtitle}</span>
          </button>
        ))}
      </div>
    </div>

    <div id="explore-more">
      <h2 className="mb-3 text-lg font-extrabold text-[#102D59]">Explore More</h2>
      <div className="space-y-3">
        {mainActions.map(({title,subtitle,Icon,color,route}) => (
          <button key={title} onClick={() => onNavigate(route)} className="flex min-h-[82px] w-full items-center justify-between rounded-2xl bg-white p-4 text-left shadow-[0_5px_22px_rgba(20,70,120,0.07)]">
            <span className="flex items-center gap-4">
              <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${color}`}><Icon className="h-6 w-6" /></span>
              <span><span className="block font-extrabold text-[#102D59]">{title}</span><span className="mt-1 block text-xs text-slate-500">{subtitle}</span></span>
            </span>
            <ChevronRight className="h-5 w-5 text-slate-400" />
          </button>
        ))}
        <div className="flex min-h-[82px] items-center justify-between rounded-2xl border border-dashed border-blue-200 bg-[#F0F8FF] p-4">
          <span className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-700"><CircleHelp className="h-6 w-6" /></span>
            <span><span className="block font-extrabold text-[#102D59]">Play Quiz & Earn</span><span className="mt-1 block text-xs text-slate-500">Coming Soon</span></span>
          </span>
          <span className="rounded-full bg-violet-100 px-2 py-1 text-[10px] font-bold text-violet-700">SOON</span>
        </div>
      </div>
    </div>

    <button onClick={() => onNavigate('wallet')} className="flex w-full items-center justify-between rounded-3xl bg-gradient-to-r from-[#123B78] to-[#287BC6] p-5 text-left text-white shadow-lg">
      <span>
        <span className="block text-lg font-black">Withdrawal</span>
        <span className="mt-1 block text-xs text-white/80">Request withdrawal to your UPI ID</span>
        <span className="mt-3 inline-block rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold">OPEN WITHDRAWAL</span>
      </span>
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15"><Wallet className="h-9 w-9 text-yellow-200" /></span>
    </button>

    <div className="rounded-2xl bg-white px-4 py-4 text-center shadow-sm">
      <p className="text-sm font-bold text-[#102D59]">OM EARNS</p>
      <p className="mt-1 text-xs text-slate-400">India’s First Multitasking App · Made in India</p>
    </div>
  </section>
  );
};
