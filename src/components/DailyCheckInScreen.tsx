import React from 'react';
import { ArrowLeft, Gift, CalendarDays, Star } from 'lucide-react';

interface Props {
  onBack: () => void;
}

export const DailyCheckInScreen: React.FC<Props> = ({ onBack }) => {
  const days = Array.from({ length: 28 }, (_, i) => i + 1);

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-6 pb-10">
      <button onClick={onBack} className="mb-5 flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-slate-600">
        <ArrowLeft className="h-4 w-4" /> Home
      </button>

      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-orange-500 via-pink-500 to-rose-600 p-6 text-white shadow-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20">
            <Gift className="h-8 w-8" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white/80">OM DEVELOPED</p>
            <h1 className="text-2xl font-black">Daily Check-in</h1>
          </div>
        </div>
        <p className="mt-5 text-sm text-white/90">28 days of daily rewards</p>
        <div className="mt-2 text-4xl font-black">₹15</div>
        <p className="mt-1 text-xs text-white/80">Total planned reward after completing all 28 days</p>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Daily reward</p>
          <p className="mt-1 text-2xl font-black text-[#102D59]">₹0.50</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Day 28 bonus</p>
          <p className="mt-1 text-2xl font-black text-orange-600">₹1.00</p>
        </div>
      </div>

      <div className="mt-6 rounded-3xl bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-orange-500" />
          <h2 className="font-extrabold text-[#102D59]">28-Day Calendar</h2>
        </div>
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-7">
          {days.map(day => (
            <div key={day} className={`flex min-h-[76px] flex-col items-center justify-center rounded-2xl border ${day === 28 ? 'border-orange-300 bg-orange-50' : 'border-slate-100 bg-slate-50'}`}>
              <span className="text-[10px] font-bold text-slate-400">DAY</span>
              <span className="text-xl font-black text-[#102D59]">{day}</span>
              {day === 28 ? (
                <Star className="mt-1 h-3.5 w-3.5 text-orange-500" />
              ) : (
                <span className="mt-1 text-[10px] font-semibold text-slate-400">₹0.50</span>
              )}
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-slate-500">Day 28 includes the extra ₹1 completion bonus.</p>
      </div>

      <div className="mt-5 rounded-2xl border border-dashed border-orange-300 bg-orange-50 p-4 text-center">
        <p className="font-bold text-orange-800">Check-in feature preview</p>
        <p className="mt-1 text-xs leading-5 text-orange-700">This is only the screen structure. Daily check-in, reward claims and wallet credits are not active yet.</p>
      </div>
    </section>
  );
};
