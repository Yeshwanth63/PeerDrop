import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import StatusBadge from '../components/StatusBadge';
import FileDropZone from '../components/FileDropZone';
import TransferProgress from '../components/TransferProgress';
import TransferComplete from '../components/TransferComplete';
import { useWebRTC } from '../hooks/useWebRTC';
import { joinRoom } from '../lib/signaling';

export default function Join() {
  const { roomId } = useParams();
  const nav = useNavigate();
  const [clientId, setClientId] = useState(null);
  const [joinError, setJoinError] = useState(null);
  const [file, setFile] = useState(null);
  const [sending, setSending] = useState(false);

  const joinedRef = React.useRef(false);
  useEffect(() => {
    if (joinedRef.current) return;
    joinedRef.current = true;
    joinRoom(roomId)
      .then(d => setClientId(d.client_id))
      .catch(e => setJoinError(e.message));
  }, [roomId]);

  const { state, peerConnected, progress, incoming, complete, error, sendFile, reset } =
    useWebRTC(roomId, clientId, 'joiner');

  const handleSend = useCallback(() => {
    if (file && peerConnected) { setSending(true); sendFile(file); }
  }, [file, peerConnected, sendFile]);

  const handleReset = useCallback(() => { reset(); setFile(null); setSending(false); }, [reset]);

  if (joinError) return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6">
      <div className="text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-red-500/10 flex items-center justify-center mb-4">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-red-400">
            <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
          </svg>
        </div>
        <h2 className="font-semibold text-xl text-white mb-2" style={{fontFamily:'Outfit'}}>Can't Join</h2>
        <p className="text-sm text-zinc-400 mb-6">{joinError}</p>
        <button onClick={() => nav('/')} className="px-6 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sm font-medium text-zinc-200">
          Go Home
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <header className="px-6 py-5 flex items-center justify-between">
        <button onClick={() => nav('/')} className="hover:opacity-80"><Logo size="sm"/></button>
        <StatusBadge state={clientId ? state : 'new'}/>
      </header>
      <main className="flex-1 flex flex-col items-center px-6 py-8">
        <div className="max-w-lg w-full">
          <div className="text-center mb-8">
            <p className="text-xs text-zinc-500 uppercase tracking-widest mb-2">Joining Room</p>
            <span className="font-mono text-2xl font-bold tracking-[0.3em] text-white">{roomId}</span>
          </div>

          <div className="rounded-3xl bg-zinc-900/80 border border-zinc-700/30 overflow-hidden">
            {!peerConnected ? (
              <div className="p-8 flex flex-col items-center gap-6">
                <div className="w-20 h-20 rounded-full bg-zinc-800 flex items-center justify-center">
                  <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"/>
                </div>
                <div className="text-center">
                  <h2 className="font-semibold text-lg text-white" style={{fontFamily:'Outfit'}}>Connecting...</h2>
                  <p className="text-sm text-zinc-400 mt-2">Establishing secure peer-to-peer connection</p>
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
                    <span className="text-xs text-emerald-400 font-medium">Connected</span>
                  </div>
                  <h2 className="font-semibold text-xl text-white" style={{fontFamily:'Outfit'}}>Ready to Share</h2>
                  <p className="text-sm text-zinc-400 mt-1">Send a file or receive from the other device</p>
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
