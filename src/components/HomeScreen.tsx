import React from 'react';
import { Bot, ChevronRight, Gift, Users } from 'lucide-react';
import type { RouteView } from '../types';

interface HomeScreenProps {
  onNavigate: (view: RouteView) => void;
}

const HOME_CARDS: Array<{
  id: RouteView;
  title: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'agents', title: 'Agent Buy / Sell', Icon: Users },
  { id: 'refer', title: 'Refer & Earn', Icon: Gift },
  { id: 'tasks', title: 'Bot Tasks', Icon: Bot },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate }) => {
  return (
    <section
      aria-label="Primary actions"
      className="mx-auto w-full max-w-xl px-4 py-8 sm:py-12 md:max-w-3xl"
    >
      {/* Strictly ONLY these three clickable titles and simple icons */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-1">
        {HOME_CARDS.map(({ id, title, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            className="group flex min-h-[96px] w-full items-center justify-between rounded-3xl bg-white px-6 py-6 text-left shadow-[0_8px_30px_rgba(14,165,233,0.10)] transition-transform duration-150 hover:bg-[#F7FCFF] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9]"
          >
            <span className="flex items-center gap-5">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E0F2FE] text-[#0B1F3A] transition-colors duration-150 group-hover:bg-[#BAE6FD]">
                <Icon className="h-7 w-7" />
              </span>
              <span className="font-display text-xl font-bold tracking-tight text-[#0B1F3A] sm:text-2xl">
                {title}
              </span>
            </span>
            <ChevronRight className="h-6 w-6 shrink-0 text-[#47607E] transition-transform duration-150 group-hover:translate-x-1 group-hover:text-[#0B1F3A]" />
          </button>
        ))}
      </div>
    </section>
  );
};
