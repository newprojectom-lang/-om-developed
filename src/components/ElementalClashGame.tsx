import React, { useState } from 'react';
import { ArrowLeft, Droplets, Flame, Mountain, RotateCcw, Wind, Zap } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { gameSound } from '../lib/sound';
import type { UserProfile } from '../types';

type ElementKey = 'FIRE' | 'WATER' | 'AIR' | 'EARTH' | 'LIGHTNING';

interface ElementDef {
  key: ElementKey;
  finger: string;
  label: string;
  beats: ElementKey;
  color: string;
  bg: string;
  ring: string;
  Icon: React.FC<{ className?: string }>;
}

const ELEMENTS: ElementDef[] = [
  {
    key: 'FIRE',
    finger: 'Thumb',
    label: 'Fire',
    beats: 'AIR',
    color: 'text-orange-600',
    bg: 'bg-orange-50',
    ring: 'ring-orange-400',
    Icon: Flame,
  },
  {
    key: 'WATER',
    finger: 'Index',
    label: 'Water',
    beats: 'FIRE',
    color: 'text-sky-600',
    bg: 'bg-sky-50',
    ring: 'ring-sky-400',
    Icon: Droplets,
  },
  {
    key: 'AIR',
    finger: 'Middle',
    label: 'Air',
    beats: 'EARTH',
    color: 'text-teal-600',
    bg: 'bg-teal-50',
    ring: 'ring-teal-400',
    Icon: Wind,
  },
  {
    key: 'EARTH',
    finger: 'Ring',
    label: 'Earth',
    beats: 'LIGHTNING',
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    ring: 'ring-amber-500',
    Icon: Mountain,
  },
  {
    key: 'LIGHTNING',
    finger: 'Pinky',
    label: 'Bolt',
    beats: 'WATER',
    color: 'text-indigo-600',
    bg: 'bg-indigo-50',
    ring: 'ring-indigo-400',
    Icon: Zap,
  },
];

const EL_MAP: Record<ElementKey, ElementDef> = Object.fromEntries(
  ELEMENTS.map((e) => [e.key, e])
) as Record<ElementKey, ElementDef>;

interface ElementalClashGameProps {
  user: UserProfile | null;
  onPointsUpdated: (newPoints: number) => void;
  onBack: () => void;
}

export const ElementalClashGame: React.FC<ElementalClashGameProps> = ({
  user,
  onPointsUpdated,
  onBack,
}) => {
  const [phase, setPhase] = useState<'TITLE' | 'PLAYING' | 'GAME_OVER'>('TITLE');
  const [demoBalance, setDemoBalance] = useState(500);
  const [playerHp, setPlayerHp] = useState(100);
  const [rivalHp, setRivalHp] = useState(100);
  const [charge, setCharge] = useState(0);
  const [turn, setTurn] = useState(1);
  const [busy, setBusy] = useState(false);

  const [playerEl, setPlayerEl] = useState<ElementKey | null>(null);
  const [rivalEl, setRivalEl] = useState<ElementKey | null>(null);
  const [animKey, setAnimKey] = useState(0);
  const [playerHit, setPlayerHit] = useState(false);
  const [rivalHit, setRivalHit] = useState(false);
  const [playerDmg, setPlayerDmg] = useState<string | null>(null);
  const [rivalDmg, setRivalDmg] = useState<string | null>(null);
  const [clashText, setClashText] = useState('Choose an elemental finger to strike!');
  const [outcome, setOutcome] = useState<'WIN' | 'LOSS' | 'DRAW' | null>(null);
  const [awardedPts, setAwardedPts] = useState<number | null>(null);

  const startGame = () => {
    setPhase('PLAYING');
    setPlayerHp(100);
    setRivalHp(100);
    setCharge(0);
    setTurn(1);
    setBusy(false);
    setPlayerEl(null);
    setRivalEl(null);
    setPlayerDmg(null);
    setRivalDmg(null);
    setOutcome(null);
    setAwardedPts(null);
    setClashText('Choose an elemental finger to strike!');
  };

  const recordOutcome = async (
    result: 'WIN' | 'LOSS' | 'DRAW',
    finalTurns: number,
    pHp: number,
    rHp: number
  ) => {
    if (!user) {
      const demoAward = result === 'WIN' ? 50 : result === 'DRAW' ? 10 : 0;
      setDemoBalance((balance) => balance + demoAward);
      setAwardedPts(demoAward);
      return;
    }
    const res = await apiRequest<{
      record: { pointsAwarded: number };
      gamePointsBalance: number;
    }>('/api/game/elemental/record', {
      method: 'POST',
      auth: 'user',
      body: { outcome: result, turns: finalTurns, playerHpLeft: pHp, rivalHpLeft: rHp },
    });
    if (res.ok) {
      setAwardedPts(res.data.record.pointsAwarded);
      onPointsUpdated(res.data.gamePointsBalance);
    }
  };

  const playTurn = (choice: ElementKey) => {
    if (busy || phase !== 'PLAYING') return;
    setBusy(true);
    setPlayerHit(false);
    setRivalHit(false);
    setPlayerDmg(null);
    setRivalDmg(null);

    const rivalChoice = ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)].key;
    setPlayerEl(choice);
    setRivalEl(rivalChoice);
    setAnimKey((k) => k + 1);
    gameSound.element(choice);

    const useSurge = charge >= 100;
    const playerBeats = EL_MAP[choice].beats === rivalChoice;
    const rivalBeats = EL_MAP[rivalChoice].beats === choice;

    let dmgToRival = 12;
    let dmgToPlayer = 12;
    let msg = `${EL_MAP[choice].label} clashed with ${EL_MAP[rivalChoice].label}!`;

    if (playerBeats) {
      dmgToRival = useSurge ? 38 : 26;
      dmgToPlayer = 6;
      msg = useSurge
        ? `SURGE! ${EL_MAP[choice].label} overwhelms ${EL_MAP[rivalChoice].label}!`
        : `${EL_MAP[choice].label} beats ${EL_MAP[rivalChoice].label}!`;
    } else if (rivalBeats) {
      dmgToRival = useSurge ? 16 : 6;
      dmgToPlayer = 24;
      msg = `Countered! ${EL_MAP[rivalChoice].label} beats ${EL_MAP[choice].label}.`;
    } else if (useSurge) {
      dmgToRival = 28;
      dmgToPlayer = 10;
      msg = `SURGE tie-breaker! ${EL_MAP[choice].label} pierces through!`;
    }

    const nextRivalHp = Math.max(0, rivalHp - dmgToRival);
    const nextPlayerHp = Math.max(0, playerHp - dmgToPlayer);
    const nextCharge = useSurge ? 0 : Math.min(100, charge + (playerBeats ? 50 : 35));

    setTimeout(() => {
      setRivalHit(true);
      setPlayerHit(true);
      setRivalDmg(`-${dmgToRival}`);
      setPlayerDmg(`-${dmgToPlayer}`);
      setRivalHp(nextRivalHp);
      setPlayerHp(nextPlayerHp);
      setCharge(nextCharge);
      setClashText(msg);

      if (nextRivalHp <= 0 || nextPlayerHp <= 0) {
        let finalOutcome: 'WIN' | 'LOSS' | 'DRAW' = 'DRAW';
        if (nextRivalHp <= 0 && nextPlayerHp > 0) finalOutcome = 'WIN';
        else if (nextPlayerHp <= 0 && nextRivalHp > 0) finalOutcome = 'LOSS';
        setOutcome(finalOutcome);
        setPhase('GAME_OVER');
        if (finalOutcome === 'WIN') gameSound.win();
        else gameSound.lose();
        recordOutcome(finalOutcome, turn, nextPlayerHp, nextRivalHp);
      } else {
        setTurn((t) => t + 1);
      }
      setBusy(false);
    }, 480);
  };

  const ActivePlayerIcon = playerEl ? EL_MAP[playerEl].Icon : null;
  const ActiveRivalIcon = rivalEl ? EL_MAP[rivalEl].Icon : null;

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-sm font-medium text-[#47607E] hover:text-[#092B61]"
        >
          <ArrowLeft className="h-4 w-4" />
          Games
        </button>
        <div className="text-right text-xs font-semibold text-[#47607E] tabular-nums">
          {!user && <div className="font-black text-amber-600">GUEST DEMO · {demoBalance} PTS</div>}
          {phase === 'PLAYING' ? `Turn ${turn}` : 'Elemental Clash'}
        </div>
      </div>

      {/* Arena Frame */}
      <div className="overflow-hidden rounded-3xl bg-white shadow-[0_12px_36px_rgba(14,165,233,0.14)]">
        {/* Top Health HUD */}
        <div className="grid grid-cols-2 gap-4 bg-[#F8FCFF] px-4 py-3 border-b border-[#E0F2FE]">
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-[#092B61]">
              <span>You</span>
              <span className="font-mono tabular-nums">HP: {playerHp}/100</span>
            </div>
            <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-[#E0F2FE]">
              <div
                className="h-full rounded-full bg-[#0878F9] transition-all duration-300"
                style={{ width: `${playerHp}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#47607E]">
              <span>Surge</span>
              <span className="font-mono tabular-nums">{charge}%</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold text-[#092B61]">
              <span>Rival</span>
              <span className="font-mono tabular-nums">HP: {rivalHp}/100</span>
            </div>
            <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#092B61] transition-all duration-300"
                style={{ width: `${rivalHp}%` }}
              />
            </div>
            <div className="mt-1.5 text-right text-[11px] text-[#47607E]">
              Storm Champion
            </div>
          </div>
        </div>

        {/* Sky Temple Battle Stage */}
        <div className="relative h-64 w-full overflow-hidden bg-[#DDF1FF] sm:h-80">
          <img
            src="/src/assets/images/elemental_arena_bg_1798293583999.jpg"
            alt="Sky Temple Arena"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white/55 via-transparent to-transparent" />

          {/* Player Character */}
          <div
            className={`absolute bottom-3 left-3 flex flex-col items-center sm:left-8 ${
              playerHit ? 'animate-shake' : ''
            } ${busy ? 'animate-lunge-right' : ''}`}
          >
            {playerDmg && (
              <span
                key={`pd-${animKey}`}
                className="animate-float-damage absolute -top-7 rounded-lg bg-red-600 px-2 py-0.5 font-mono text-xs font-bold text-white shadow"
              >
                {playerDmg}
              </span>
            )}
            <img
              src="/src/assets/images/elemental_player_hero_1798293583717.jpg"
              alt="Elemental Hero"
              referrerPolicy="no-referrer"
              className="h-32 w-32 rounded-2xl border-2 border-white object-cover shadow-xl sm:h-44 sm:w-44"
            />
          </div>

          {/* Rival Character */}
          <div
            className={`absolute bottom-3 right-3 flex flex-col items-center sm:right-8 ${
              rivalHit ? 'animate-shake' : ''
            } ${busy ? 'animate-lunge-left' : ''}`}
          >
            {rivalDmg && (
              <span
                key={`rd-${animKey}`}
                className="animate-float-damage absolute -top-7 rounded-lg bg-[#092B61] px-2 py-0.5 font-mono text-xs font-bold text-white shadow"
              >
                {rivalDmg}
              </span>
            )}
            <img
              src="/src/assets/images/elemental_rival_titan_1798293582692.jpg"
              alt="Storm Rival"
              referrerPolicy="no-referrer"
              className="h-32 w-32 rounded-2xl border-2 border-white object-cover shadow-xl sm:h-44 sm:w-44"
            />
          </div>

          {/* Center Animated Elemental Projectiles */}
          {busy && ActivePlayerIcon && playerEl && (
            <div
              key={`pp-${animKey}`}
              className={`animate-projectile-right pointer-events-none absolute left-[24%] top-[44%] flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-lg ${EL_MAP[playerEl].color}`}
            >
              <ActivePlayerIcon className="h-7 w-7" />
            </div>
          )}
          {busy && ActiveRivalIcon && rivalEl && (
            <div
              key={`rp-${animKey}`}
              className={`animate-projectile-left pointer-events-none absolute right-[24%] top-[48%] flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-lg ${EL_MAP[rivalEl].color}`}
            >
              <ActiveRivalIcon className="h-7 w-7" />
            </div>
          )}

          {/* Title / Game Over Overlay */}
          {phase === 'TITLE' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/75 px-4 text-center backdrop-blur-[2px]">
              <h2 className="font-display text-3xl font-extrabold text-[#092B61]">
                Elemental Clash
              </h2>
              <p className="mt-2 max-w-xs text-xs text-[#47607E]">
                Fire beats Air · Air beats Earth · Earth beats Bolt · Bolt beats Water · Water beats Fire
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-5 min-h-[48px] rounded-2xl bg-[#092B61] px-8 text-sm font-bold text-white shadow-lg hover:bg-[#132F55]"
              >
                Start Battle
              </button>
            </div>
          )}

          {phase === 'GAME_OVER' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/85 px-4 text-center backdrop-blur-sm">
              <h2 className="font-display text-3xl font-extrabold text-[#092B61]">
                {outcome === 'WIN' ? 'Victory!' : outcome === 'LOSS' ? 'Defeated' : 'Draw'}
              </h2>
              <p className="mt-1 text-sm text-[#47607E]">
                {turn} turns · Final HP: {playerHp} vs {rivalHp}
              </p>
              {awardedPts !== null && (
                <p className="mt-1 text-xs font-semibold text-[#0878F9]">
                  +{awardedPts} virtual game points
                </p>
              )}
              <button
                type="button"
                onClick={startGame}
                className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#092B61] px-7 text-sm font-bold text-white shadow-lg hover:bg-[#132F55]"
              >
                <RotateCcw className="h-4 w-4" />
                Play Again
              </button>
            </div>
          )}
        </div>

        {/* Status Bar */}
        <div className="border-t border-[#E0F2FE] bg-[#F8FCFF] px-4 py-2.5 text-center text-xs font-semibold text-[#092B61]">
          {clashText}
        </div>

        {/* Interactive 5-Finger Elemental Controls */}
        <div className="p-4">
          <div className="mb-2 flex items-center justify-between text-[11px] text-[#47607E]">
            <span>Tap a finger to launch its elemental attack</span>
            {charge >= 100 && (
              <span className="font-bold text-[#0878F9]">SURGE READY</span>
            )}
          </div>
          <div className="grid grid-cols-5 gap-2">
            {ELEMENTS.map((el) => {
              const Icon = el.Icon;
              const isLast = playerEl === el.key;
              return (
                <button
                  key={el.key}
                  type="button"
                  disabled={phase !== 'PLAYING' || busy}
                  onClick={() => playTurn(el.key)}
                  className={`flex min-h-[82px] flex-col items-center justify-center rounded-2xl px-1 py-2.5 text-center transition-transform active:scale-95 disabled:opacity-50 ${el.bg} ${
                    isLast ? `ring-2 ${el.ring}` : ''
                  }`}
                >
                  <Icon className={`h-6 w-6 ${el.color}`} />
                  <span className="mt-1.5 text-xs font-bold text-[#092B61]">{el.label}</span>
                  <span className="text-[10px] text-[#47607E]">{el.finger}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
