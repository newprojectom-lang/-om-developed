import React from 'react';
import {
  Bot, ChevronRight, Gift, Users, Wallet,
  Gamepad2, Sparkles, CircleHelp, Star, Zap
} from 'lucide-react';
import type { RouteView } from '../types';

interface HomeScreenProps {
  onNavigate: (view: RouteView) => void;
}

const quickActions = [
  { title: 'Play Games', subtitle: 'Play and earn points', Icon: Gamepad2, color: 'from-violet-500 to-indigo-600', route: 'play' as RouteView },
  { title: 'Daily Bonus', subtitle: '28-day check-in calendar', Icon: Gift, color: 'from-orange-400 to-pink-500', route: 'dailyBonus' as RouteView },
  { title: 'Bonus Missions', subtitle: 'Complete tasks', Icon: Zap, color: 'from-cyan-500 to-blue-600', route: 'tasks' as RouteView },
];

const mainActions = [
  { title: 'Agent Buy / Sell', subtitle: 'Explore agent services', Icon: Users, color: 'bg-blue-50 text-blue-700', route: 'agents' as RouteView },
  { title: 'Refer & Earn', subtitle: 'Invite friends', Icon: Gift, color: 'bg-pink-50 text-pink-600', route: 'refer' as RouteView },
  { title: 'Bot Tasks', subtitle: 'Explore available tasks', Icon: Bot, color: 'bg-violet-50 text-violet-700', route: 'tasks' as RouteView },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate }) => (
  <section aria-label="Home" className="mx-auto w-full max-w-xl space-y-6 px-4 pb-8 pt-5 sm:max-w-3xl">
    <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#102D59] via-[#1556A5] to-[#6036B8] p-6 text-white shadow-xl">
      <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" />
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="max-w-[65%]">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
            <Sparkles className="h-3.5 w-3.5" /> WELCOME TO OM DEVELOPED
          </span>
          <h1 className="mt-4 text-3xl font-black leading-tight">Play. Earn. Win.</h1>
          <p className="mt-2 text-sm leading-6 text-blue-100">Explore activities, complete tasks and enjoy your app experience.</p>
          <button onClick={() => onNavigate('play')} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#164B91] shadow-lg active:scale-95">
            Start Now <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-[28px] bg-white/15">
          <Gift className="h-16 w-16 text-yellow-300" />
        </div>
      </div>
      <div className="relative z-10 mt-5 flex items-center gap-2 text-xs font-semibold text-blue-100">
        <Star className="h-4 w-4 fill-yellow-300 text-yellow-300" />
        Discover features and rewards in one place
      </div>
    </div>

    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-[#102D59]">Quick Actions</h2>
        <span className="text-xs font-semibold text-slate-400">Explore now</span>
      </div>
      <div className="grid grid-cols-3 gap-3">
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

    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-[#102D59]">Top Offers for You</h2>
        <Sparkles className="h-5 w-5 text-orange-400" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => onNavigate('refer')} className="rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 p-4 text-left text-white shadow-lg">
          <Users className="mb-3 h-8 w-8" />
          <div className="font-extrabold">Refer & Earn</div>
          <div className="mt-1 text-xs text-white/80">Invite your friends</div>
        </button>
        <button onClick={() => onNavigate('tasks')} className="rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-700 p-4 text-left text-white shadow-lg">
          <Zap className="mb-3 h-8 w-8" />
          <div className="font-extrabold">Bot Tasks</div>
          <div className="mt-1 text-xs text-white/80">Explore tasks</div>
        </button>
      </div>
    </div>

    <div>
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
        <div className="flex min-h-[82px] items-center justify-between rounded-2xl border border-dashed border-violet-200 bg-violet-50 p-4">
          <span className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700"><CircleHelp className="h-6 w-6" /></span>
            <span><span className="block font-extrabold text-[#102D59]">Play Quiz</span><span className="mt-1 block text-xs text-slate-500">Coming Soon</span></span>
          </span>
          <span className="rounded-full bg-violet-100 px-2 py-1 text-[10px] font-bold text-violet-700">SOON</span>
        </div>
      </div>
    </div>

    <button onClick={() => onNavigate('wallet')} className="flex w-full items-center justify-between rounded-3xl bg-gradient-to-r from-[#5B35B5] to-[#8749D6] p-5 text-left text-white shadow-lg">
      <span>
        <span className="block text-lg font-black">Withdrawal</span>
        <span className="mt-1 block text-xs text-white/80">Wallet features are being prepared</span>
        <span className="mt-3 inline-block rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold">COMING SOON</span>
      </span>
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15"><Wallet className="h-9 w-9 text-yellow-200" /></span>
    </button>

    <div className="rounded-2xl bg-white px-4 py-4 text-center shadow-sm">
      <p className="text-sm font-bold text-[#102D59]">OM DEVELOPED</p>
      <p className="mt-1 text-xs text-slate-400">Thanks for being with us!</p>
    </div>
  </section>
);
