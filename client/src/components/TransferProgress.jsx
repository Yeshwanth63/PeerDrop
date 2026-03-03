import React from 'react';
import { formatFileSize } from '../lib/utils';

export default function TransferProgress({ progress }) {
  if (!progress) return null;
  const { sent, total, pct, dir, name } = progress;
  const r = 45, c = 2 * Math.PI * r, d = c - (pct / 100) * c;
  return (
    <div className="flex flex-col items-center gap-5 py-4">
      <div className="relative w-32 h-32">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={r} fill="none" stroke="#27272a" strokeWidth="6"/>
          <circle cx="50" cy="50" r={r} fill="none" stroke="url(#pg)" strokeWidth="6"
            strokeLinecap="round" strokeDasharray={c} strokeDashoffset={d}
            className="transition-all duration-300"/>
          <defs><linearGradient id="pg" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981"/><stop offset="100%" stopColor="#34d399"/>
          </linearGradient></defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-white" style={{fontFamily:'Outfit'}}>{pct}%</span>
          <span className="text-[10px] text-zinc-400 uppercase tracking-wider mt-0.5">
            {dir === 'send' ? 'Sending' : 'Receiving'}
          </span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-zinc-200 truncate max-w-[250px]">{name}</p>
        <p className="text-xs text-zinc-400 mt-1">{formatFileSize(sent)} / {formatFileSize(total)}</p>
      </div>
      <div className="w-full max-w-xs h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-300"
          style={{ width: `${pct}%` }}/>
      </div>
    </div>
  );
}
