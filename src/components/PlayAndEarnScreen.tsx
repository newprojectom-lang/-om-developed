import React, { useState } from 'react';
import { ArrowLeft, Flame, CircleDot } from 'lucide-react';
import { RedGreenGame } from './RedGreenGame';
import { ElementalClashGame } from './ElementalClashGame';
import type { UserProfile } from '../types';

interface PlayAndEarnScreenProps {
  user: UserProfile | null;
  onRequireAuth: () => void;
  onPointsUpdated: (newPoints: number) => void;
  onBack: () => void;
}

export const PlayAndEarnScreen: React.FC<PlayAndEarnScreenProps> = ({
  user,
  onRequireAuth,
  onPointsUpdated,
  onBack,
}) => {
  const [selectedGame, setSelectedGame] = useState<'menu' | 'red_green' | 'elemental'>('menu');

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6">
      {selectedGame === 'red_green' && (
        <RedGreenGame
          user={user}
          onRequireAuth={onRequireAuth}
          onPointsUpdated={onPointsUpdated}
          onBack={() => setSelectedGame('menu')}
        />
      )}

      {selectedGame === 'elemental' && (
        <ElementalClashGame
          user={user}
          onPointsUpdated={onPointsUpdated}
          onBack={() => setSelectedGame('menu')}
        />
      )}

      {selectedGame === 'menu' && (
        <div className="animate-fade-up">
          <button
            type="button"
            onClick={onBack}
            className="mb-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-sm font-medium text-[#47607E] hover:text-[#0B1F3A]"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </button>

          <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">Play and Earn</h1>
          <p className="mt-1 text-sm text-[#47607E]">
            Virtual non-redeemable points only. No cash winnings or withdrawals.
          </p>

          {/* Strictly ONLY these two games */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setSelectedGame('red_green')}
              className="flex flex-col items-start rounded-3xl bg-white p-6 text-left shadow-[0_8px_28px_rgba(14,165,233,0.10)] transition-transform active:scale-[0.99] hover:bg-[#F7FCFF]"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0F2FE] text-[#0B1F3A]">
                <CircleDot className="h-6 w-6" />
              </span>
              <span className="mt-4 font-display text-xl font-bold text-[#0B1F3A]">
                Red Ball / Green Ball
              </span>
              <span className="mt-1 text-xs text-[#47607E]">
                Python server-generated prediction · 1.7x virtual points
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedGame('elemental')}
              className="flex flex-col items-start rounded-3xl bg-white p-6 text-left shadow-[0_8px_28px_rgba(14,165,233,0.10)] transition-transform active:scale-[0.99] hover:bg-[#F7FCFF]"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0F2FE] text-[#0B1F3A]">
                <Flame className="h-6 w-6" />
              </span>
              <span className="mt-4 font-display text-xl font-bold text-[#0B1F3A]">
                Elemental Clash
              </span>
              <span className="mt-1 text-xs text-[#47607E]">
                5-finger elemental fighting arena
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
