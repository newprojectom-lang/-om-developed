import React, { useState } from 'react';
import { Clock3, CheckCircle2, XCircle } from 'lucide-react';

type Filter = 'All' | 'Pending' | 'Completed' | 'Failed';

export const OngoingScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [filter, setFilter] = useState<Filter>('All');
  const filters: Filter[] = ['All', 'Pending', 'Completed', 'Failed'];

  return (
    <section className="mx-auto min-h-screen w-full max-w-2xl bg-[#F7F8FA] px-4 pb-8 pt-5">
      <div className="-mx-4 -mt-5 mb-5 flex items-center gap-4 bg-[#0DB889] px-5 py-5 text-white">
        <button onClick={onBack} aria-label="Back" className="text-2xl">‹</button>
        <h1 className="text-xl font-bold">Ongoing</h1>
      </div>
      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {filters.map((item) => (
          <button key={item} onClick={() => setFilter(item)}
            className={`shrink-0 rounded-full border px-5 py-2 text-sm font-semibold ${filter === item ? 'border-[#0DB889] bg-[#0DB889] text-white' : 'border-slate-400 bg-white text-slate-800'}`}>
            {item}
          </button>
        ))}
      </div>
      {(filter === 'All' || filter === 'Pending') && (
        <div className="mb-7">
          <h2 className="rounded-lg bg-[#E99562] px-4 py-3 font-bold text-white">Pending Offers</h2>
          <div className="py-8 text-center text-sm font-semibold text-slate-600">
            <Clock3 className="mx-auto mb-2 h-7 w-7 text-orange-500" />
            No pending offer!
          </div>
        </div>
      )}
      {(filter === 'All' || filter === 'Completed') && (
        <div className="mb-7">
          <h2 className="rounded-lg bg-[#0DB889] px-4 py-3 font-bold text-white">Completed Offers</h2>
          <div className="mt-4 rounded-2xl bg-white p-6 text-center shadow-sm">
            <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-500" />
            <p className="font-semibold text-slate-800">No completed offers yet</p>
            <p className="mt-1 text-xs text-slate-500">Verified completed offers will appear here.</p>
          </div>
        </div>
      )}
      {(filter === 'All' || filter === 'Failed') && (
        <div className="mb-7">
          <h2 className="rounded-lg bg-slate-600 px-4 py-3 font-bold text-white">Failed Offers</h2>
          <div className="mt-4 rounded-2xl bg-white p-6 text-center shadow-sm">
            <XCircle className="mx-auto mb-2 h-8 w-8 text-slate-400" />
            <p className="font-semibold text-slate-800">No failed offers</p>
          </div>
        </div>
      )}
      <p className="text-center text-[11px] text-slate-400">Offer records will appear here after backend verification is connected.</p>
    </section>
  );
};
