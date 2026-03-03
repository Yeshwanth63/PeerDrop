import { useState, useEffect, useRef, useCallback } from 'react';
import { sendSignal, pollSignals } from '../lib/signaling';

const ICE = { iceServers: [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
]};
const CHUNK = 64 * 1024;

export function useWebRTC(roomId, clientId, role) {
  const [state, setState] = useState('new');
  const [peerConnected, setPeer] = useState(false);
  const [progress, setProgress] = useState(null);
  const [incoming, setIncoming] = useState(null);
  const [complete, setComplete] = useState(null);
  const [error, setError] = useState(null);

  const pc = useRef(null);
  const dc = useRef(null);
  const chunks = useRef([]);
  const meta = useRef(null);
  const received = useRef(0);
  const abortRef = useRef(null);

  const handleData = useCallback((data) => {
    if (typeof data === 'string') {
      const msg = JSON.parse(data);
      if (msg.type === 'file-meta') {
        meta.current = msg; chunks.current = []; received.current = 0;
        setIncoming({ name: msg.name, size: msg.size });
        setProgress({ sent: 0, total: msg.size, pct: 0, dir: 'receive', name: msg.name });
      } else if (msg.type === 'file-complete') {
        const blob = new Blob(chunks.current, { type: meta.current?.fileType || 'application/octet-stream' });
        setComplete({ name: meta.current?.name, size: meta.current?.size, url: URL.createObjectURL(blob) });
        setProgress(null); setIncoming(null);
        chunks.current = []; meta.current = null; received.current = 0;
        dc.current?.readyState === 'open' && dc.current.send(JSON.stringify({ type: 'file-ack' }));
      } else if (msg.type === 'file-ack') {
        setProgress(null);
      }
    } else {
      chunks.current.push(data);
      received.current += data.byteLength;
      const t = meta.current?.size || 1;
      setProgress({ sent: received.current, total: t, pct: Math.round(received.current / t * 100), dir: 'receive', name: meta.current?.name });
    }
  }, []);

  const setupDC = useCallback((ch) => {
    ch.binaryType = 'arraybuffer';
    dc.current = ch;
    ch.onopen = () => { setState('connected'); setPeer(true); };
    ch.onclose = () => { setPeer(false); };
    ch.onmessage = (e) => handleData(e.data);
    ch.onerror = () => setError('Data channel error');
  }, [handleData]);

  const makePC = useCallback(() => {
    const p = new RTCPeerConnection(ICE);
    pc.current = p;
    p.onicecandidate = (e) => {
      if (e.candidate) sendSignal(roomId, clientId, 'ice-candidate', e.candidate);
    };
    p.oniceconnectionstatechange = () => {
      const s = p.iceConnectionState;
      setState(s); if (s === 'disconnected' || s === 'failed') setPeer(false);
    };
    return p;
  }, [roomId, clientId]);

  // start signaling listener
  useEffect(() => {
    if (!roomId || !clientId) return;
    const abort = new AbortController();
    abortRef.current = abort;

    const stop = pollSignals(clientId, async (evt) => {
      if (evt.event === 'peer-joined' && role === 'creator') {
        const p = makePC();
        setupDC(p.createDataChannel('files', { ordered: true }));
        const offer = await p.createOffer();
        await p.setLocalDescription(offer);
        sendSignal(roomId, clientId, 'offer', p.localDescription);
        setState('connecting');
      }
      if (evt.event === 'offer') {
        const p = makePC();
        p.ondatachannel = (e) => setupDC(e.channel);
        await p.setRemoteDescription(new RTCSessionDescription(evt.data));
        const ans = await p.createAnswer();
        await p.setLocalDescription(ans);
        sendSignal(roomId, clientId, 'answer', p.localDescription);
        setState('connecting');
      }
      if (evt.event === 'answer' && pc.current) {
        await pc.current.setRemoteDescription(new RTCSessionDescription(evt.data));
      }
      if (evt.event === 'ice-candidate' && pc.current) {
        try { await pc.current.addIceCandidate(new RTCIceCandidate(evt.data)); } catch {}
      }
      if (evt.event === 'peer-disconnected') {
        setPeer(false); setState('disconnected');
        dc.current?.close(); pc.current?.close();
        dc.current = null; pc.current = null;
      }
    }, abort.signal);

    return () => { abort.abort(); stop(); dc.current?.close(); pc.current?.close(); };
  }, [roomId, clientId, role, makePC, setupDC]);

  const sendFile = useCallback((file) => {
    if (!dc.current || dc.current.readyState !== 'open') return setError('Not connected');
    dc.current.send(JSON.stringify({ type: 'file-meta', name: file.name, size: file.size, fileType: file.type }));
    setProgress({ sent: 0, total: file.size, pct: 0, dir: 'send', name: file.name });

    let off = 0;
    const reader = new FileReader();
    const next = () => reader.readAsArrayBuffer(file.slice(off, off + CHUNK));
    reader.onload = (e) => {
      const buf = e.target.result;
      const send = () => {
        if (dc.current.bufferedAmount > CHUNK * 10) return setTimeout(send, 50);
        dc.current.send(buf);
        off += buf.byteLength;
        setProgress({ sent: off, total: file.size, pct: Math.round(off / file.size * 100), dir: 'send', name: file.name });
        if (off < file.size) next();
        else dc.current.send(JSON.stringify({ type: 'file-complete' }));
      };
      send();
    };
    next();
  }, []);

  const reset = useCallback(() => {
    setProgress(null); setComplete(null); setIncoming(null); setError(null);
    chunks.current = []; meta.current = null; received.current = 0;
  }, []);

  return { state, peerConnected, progress, incoming, complete, error, sendFile, reset };
}
