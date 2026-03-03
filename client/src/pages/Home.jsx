import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import { createRoom } from '../lib/signaling';

export default function Home() {
  const nav = useNavigate();
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState('');

  const handleCreate = async () => {
    setLoading(true);
    try {
      const { room_id, client_id } = await createRoom();
      nav(`/room/${room_id}`, { state: { clientId: client_id } });
    } catch { setLoading(false); }
  };

  const handleJoin = (e) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (c.length >= 4) nav(`/join/${c}`);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="px-6 py-5"><Logo/></header>
      <main className="flex-1 flex flex-col items-center justify-center px-6 pb-20">
        <div className="max-w-lg w-full text-center">
          <h1 className="font-bold text-5xl md:text-6xl leading-tight tracking-tight mb-4" style={{fontFamily:'Outfit'}}>
            Drop files,<br/>
            <span className="bg-gradient-to-r from-emerald-400 to-emerald-300 bg-clip-text text-transparent">not wires.</span>
          </h1>
          <p className="text-zinc-400 text-lg mb-12 max-w-md mx-auto leading-relaxed">
            Peer-to-peer file sharing between any devices. No uploads, no servers, no limits. Just scan and share.
          </p>

          <div className="grid gap-4 sm:grid-cols-2 max-w-md mx-auto">
            {/* Create */}
            <button onClick={handleCreate} disabled={loading}
              className="group relative rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 px-6 py-8 flex flex-col items-center gap-3 hover:shadow-lg hover:shadow-emerald-500/20 transition-all">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-white">
                  <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2"/>
                  <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2"/>
                  <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2"/>
                  <rect x="14" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2"/>
                </svg>
              </div>
              <span className="font-semibold text-white" style={{fontFamily:'Outfit'}}>{loading ? 'Creating...' : 'New Room'}</span>
              <p className="text-xs text-white/70">Get a QR code to share</p>
              <div className="absolute inset-0 bg-white/0 group-hover:bg-white/5 rounded-2xl transition-colors"/>
            </button>

            {/* Join */}
            <div className="rounded-2xl bg-zinc-900 border border-zinc-700/50 px-6 py-8 flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-zinc-400">
                  <path d="M15 3H19C20.1 3 21 3.9 21 5V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M9 21H5C3.9 21 3 20.1 3 19V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M21 15V19C21 20.1 20.1 21 19 21H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M3 9V5C3 3.9 3.9 3 5 3H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </div>
              <form onSubmit={handleJoin} className="w-full">
                <input type="text" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="ROOM CODE" maxLength={8}
                  className="w-full text-center font-mono text-sm bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 tracking-widest"/>
                <button type="submit" disabled={code.trim().length < 4}
                  className="w-full mt-2.5 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed text-sm font-medium text-zinc-200 transition-colors">
                  Join Room
                </button>
              </form>
            </div>
          </div>

          <div className="mt-16 flex flex-wrap justify-center gap-6 text-xs text-zinc-500">
            {['End-to-end encrypted', 'Peer-to-peer transfer', 'No file size limits'].map(t => (
              <div key={t} className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"/>{t}
              </div>
            ))}
          </div>
        </div>
      </main>
      <footer className="px-6 py-4 text-center">
        <p className="text-xs text-zinc-600">Files transfer directly between devices via WebRTC. Nothing stored on any server.</p>
      </footer>
    </div>
  );
}
