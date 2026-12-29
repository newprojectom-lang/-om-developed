import React from 'react';
import { ArrowLeft, Check, Gift } from 'lucide-react';

interface Props { onBack: () => void; }

const CURRENT_DAY = 1;
const days = Array.from({ length: 7 }, (_, index) => index + 1);

export const DailyCheckInScreen: React.FC<Props> = ({ onBack }) => {
  return (
    <section className="om-daily mx-auto w-full max-w-xl px-4 pb-8 pt-3 text-black">
      <button type="button" onClick={onBack} className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-xl px-1 text-sm font-bold text-black transition active:scale-95">
        <ArrowLeft className="h-4 w-4" /> Home
      </button>

      <div className="om-daily-card relative overflow-hidden rounded-3xl border border-blue-100 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700"><Gift className="h-6 w-6" /></span>
          <div>
            <h1 className="text-xl font-black text-black">Daily Check-in</h1>
            <p className="text-sm font-medium text-black">Roz aao aur reward pao</p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-blue-50 p-3 text-center">
          <p className="text-xs font-bold text-black">28 din poore karne par total reward</p>
          <p className="mt-1 text-3xl font-black text-black">₹15</p>
          <p className="mt-1 text-xs font-semibold text-black">₹0.50 har din + aakhri din ₹1 extra</p>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-black">Pehle 7 din</h2>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-black">Day 1 of 28</span>
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1.5">
          {days.map((day) => (
            <div key={day} className={`om-day-cell rounded-xl border p-2 text-center ${day === CURRENT_DAY ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-white'}`}>
              <p className="text-[10px] font-bold text-black">DAY</p>
              <p className="text-lg font-black text-black">{day}</p>
              <p className="mt-1 text-[10px] font-bold text-black">₹0.50</p>
              {day === CURRENT_DAY && <span className="mt-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white"><Check className="h-3 w-3" /></span>}
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2 rounded-2xl border border-slate-200 p-3">
          <p className="text-sm font-extrabold text-black">Kaise milega?</p>
          <p className="text-sm font-medium text-black">1. Har din app kholo.</p>
          <p className="text-sm font-medium text-black">2. Check-in button dabao.</p>
          <p className="text-sm font-medium text-black">3. 28 din lagatar poore karo.</p>
        </div>

        <button type="button" disabled className="mt-4 w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-extrabold text-white opacity-75">
          Check-in abhi shuru nahi hua
        </button>
        <p className="mt-2 text-center text-[11px] font-medium text-black">Abhi sirf preview hai. Button aur wallet reward activate nahi hain.</p>
      </div>
    </section>
  );
};
