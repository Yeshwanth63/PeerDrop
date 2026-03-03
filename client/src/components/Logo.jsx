import React from 'react';

export default function Logo({ size = 'default' }) {
  const cls = size === 'sm' ? 'text-lg' : 'text-2xl';
  return (
    <div className={`font-bold ${cls} tracking-tight flex items-center gap-2`} style={{fontFamily:'Outfit'}}>
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white">
          <path d="M12 16V4M12 4L8 8M12 4L16 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M4 14V18C4 19.1 4.9 20 6 20H18C19.1 20 20 19.1 20 18V14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
        </svg>
      </div>
      <span className="text-white">Peer<span className="text-emerald-400">Drop</span></span>
    </div>
  );
}
