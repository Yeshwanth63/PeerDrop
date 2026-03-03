import React from 'react';

const STATUS_MAP = {
  new: { label: 'Waiting', color: 'bg-zinc-500', pulse: false },
  connecting: { label: 'Connecting', color: 'bg-yellow-500', pulse: true },
  connected: { label: 'Connected', color: 'bg-emerald-500', pulse: false },
  disconnected: { label: 'Disconnected', color: 'bg-red-500', pulse: false },
  failed: { label: 'Failed', color: 'bg-red-500', pulse: false },
};

export default function StatusBadge({ state }) {
  const s = STATUS_MAP[state] || STATUS_MAP['new'];
  const cn = 'w-2 h-2 rounded-full ' + s.color + (s.pulse ? ' animate-pulse' : '');
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-700/50">
      <div className={cn} />
      <span className="text-xs text-zinc-400 font-medium">{s.label}</span>
    </div>
  );
}
