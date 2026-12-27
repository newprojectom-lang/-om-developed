import React from 'react';
import { Bot, ChevronRight, Gift, Users, Wallet, ArrowUpRight } from 'lucide-react';
import type { RouteView } from '../types';

interface HomeScreenProps {
  onNavigate: (view: RouteView) => void;
}

const HOME_CARDS = [
  { id: 'agents' as RouteView, title: 'Agent Buy / Sell', Icon: Users },
  { id: 'refer' as RouteView, title: 'Refer & Earn', Icon: Gift },
  { id: 'tasks' as RouteView, title: 'Bot Tasks', Icon: Bot },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate }) => (
  <section aria-label="Primary actions" className="mx-auto w-full max-w-xl px-4 py-6 sm:py-10 md:max-w-3xl">
    <div className="grid grid-cols-2 gap-3 mb-6">
      <button type="button" onClick={() => onNavigate('wallet')}
        className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#0B1F3A] px-3 py-4 font-bold text-white shadow-lg">
        <Wallet className="h-5 w-5" /> Deposit
      </button>
      <button type="button" disabled
        className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-[#BAE6FD] bg-white px-3 py-4 font-bold text-[#47607E] opacity-80">
        <ArrowUpRight className="h-5 w-5" /> Withdrawal
        <span className="text-[10px]">Coming Soon</span>
      </button>
    </div>
    <div className="grid grid-cols-1 gap-4">
      {HOME_CARDS.map(({ id, title, Icon }) => (
        <button key={id} type="button" onClick={() => onNavigate(id)}
          className="group flex min-h-24 w-full items-center justify-between rounded-3xl bg-white px-6 py-6 text-left shadow-[0_8px_30px_rgba(14,165,233,0.10)] transition-transform active:scale-[0.99]">
          <span className="flex items-center gap-5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E0F2FE] text-[#0B1F3A]">
              <Icon className="h-7 w-7" />
            </span>
            <span className="font-display text-xl font-bold text-[#0B1F3A]">{title}</span>
          </span>
          <ChevronRight className="h-6 w-6 text-[#47607E]" />
        </button>
      ))}
    </div>
    <div className="mt-8 overflow-hidden rounded-2xl bg-[#0B1F3A] py-3 text-white">
      <div className="om-marquee whitespace-nowrap text-sm font-semibold">
        Welcome Back • This is a very unique application • Earn on a daily basis • Thanks for being with us •
      </div>
    </div>
  </section>
);
