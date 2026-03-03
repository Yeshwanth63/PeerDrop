import React, { useState, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import Logo from '../components/Logo';
import StatusBadge from '../components/StatusBadge';
import QRDisplay from '../components/QRDisplay';
import FileDropZone from '../components/FileDropZone';
import TransferProgress from '../components/TransferProgress';
import TransferComplete from '../components/TransferComplete';
import { useWebRTC } from '../hooks/useWebRTC';
import { getJoinUrl } from '../lib/utils';

export default function Room() {
  const { roomId } = useParams();
  const nav = useNavigate();
  const loc = useLocation();
  const clientId = loc.state?.clientId;
  const [file, setFile] = useState(null);
  const [sending, setSending] = useState(false);

  const { state, peerConnected, progress, incoming, complete, error, sendFile, reset } =
    useWebRTC(roomId, clientId, 'creator');

  const joinUrl = getJoinUrl(roomId);
  const copy = (text) => navigator.clipboard?.writeText(text);

  const handleSend = useCallback(() => {
    if (file && peerConnected) { setSending(true); sendFile(file); }
  }, [file, peerConnected, sendFile]);

  const handleReset = useCallback(() => { reset(); setFile(null); setSending(false); }, [reset]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="px-6 py-5 flex items-center justify-between">
        <button onClick={() => nav('/')} className="hover:opacity-80 transition-opacity"><Logo size="sm"/></button>
        <StatusBadge state={state}/>
      </header>
      <main className="flex-1 flex flex-col items-center px-6 py-8">
        <div className="max-w-lg w-full">
          <div className="text-center mb-8">
            <p className="text-xs text-zinc-500 uppercase tracking-widest mb-2">Room Code</p>
            <button onClick={() => copy(roomId)} title="Copy"
              className="inline-flex items-center gap-3 px-5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700/50 hover:border-zinc-600 group">
              <span className="font-mono text-2xl font-bold tracking-[0.3em] text-white">{roomId}</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-zinc-500 group-hover:text-emerald-400">
                <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2"/>
                <path d="M5 15H4C2.9 15 2 14.1 2 13V4C2 2.9 2.9 2 4 2H13C14.1 2 15 2.9 15 4V5" stroke="currentColor" strokeWidth="2"/>
              </svg>
            </button>
          </div>

          <div className="rounded-3xl bg-zinc-900/80 border border-zinc-700/30 overflow-hidden">
            {!peerConnected ? (
              <div className="p-8 flex flex-col items-center gap-6">
                <QRDisplay value={joinUrl}/>
                <div className="w-full border-t border-zinc-800 pt-5 mt-2">
                  <p className="text-xs text-zinc-500 text-center mb-3">Or share the link</p>
                  <button onClick={() => copy(joinUrl)}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-700/50 hover:border-zinc-600 group">
                    <span className="flex-1 text-left text-xs font-mono text-zinc-500 truncate">{joinUrl}</span>
                    <span className="text-[10px] text-zinc-600 group-hover:text-emerald-400 uppercase tracking-wider whitespace-nowrap">Copy</span>
                  </button>
                </div>
                <div className="flex items-center gap-2 text-zinc-500 animate-pulse">
                  <div className="w-1.5 h-1.5 rounded-full bg-yellow-500"/>
                  <span className="text-xs">Waiting for someone to scan...</span>
                </div>
              </div>
            ) : progress ? (
              <div className="p-8"><TransferProgress progress={progress}/></div>
            ) : complete ? (
              <div className="p-8"><TransferComplete file={complete} onReset={handleReset}/></div>
            ) : (
              <div className="p-8 flex flex-col gap-6">
                <div className="text-center">
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-4">
                    <div className="w-2 h-2 rounded-full bg-emerald-500"/>
                    <span className="text-xs text-emerald-400 font-medium">Device Connected</span>
                  </div>
                  <h2 className="font-semibold text-xl text-white" style={{fontFamily:'Outfit'}}>Send or Receive Files</h2>
                  <p className="text-sm text-zinc-400 mt-1">Drop a file below to send, or wait to receive</p>
                </div>
                <FileDropZone onFileSelect={setFile} disabled={sending}/>
                {file && (
                  <button onClick={handleSend} disabled={!peerConnected || sending}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 disabled:opacity-40 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2"
                    style={{fontFamily:'Outfit'}}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 12L12 5L19 12M12 5V19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    Send File
                  </button>
                )}
                {incoming && (
                  <div className="text-center p-4 rounded-xl bg-zinc-950 border border-zinc-700/50">
                    <p className="text-sm text-zinc-300">Receiving: <span className="text-white font-medium">{incoming.name}</span></p>
                  </div>
                )}
              </div>
            )}
          </div>
          {error && (
            <div className="mt-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-center">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
