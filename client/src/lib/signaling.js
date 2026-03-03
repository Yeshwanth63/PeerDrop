const API = import.meta.env.VITE_API_URL || '';

export async function createRoom() {
  const r = await fetch(`${API}/api/room/create`, { method: 'POST' });
  return r.json();
}

export async function joinRoom(roomId) {
  const r = await fetch(`${API}/api/room/${roomId}/join`, { method: 'POST' });
  if (!r.ok) throw new Error((await r.json()).error);
  return r.json();
}

export async function leaveRoom(roomId, clientId) {
  return fetch(`${API}/api/room/${roomId}/leave`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: clientId }),
  });
}

export async function sendSignal(roomId, clientId, type, payload) {
  return fetch(`${API}/api/signal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ room_id: roomId, client_id: clientId, type, payload }),
  });
}

export function pollSignals(clientId, onEvent, abortSignal) {
  let active = true;
  const poll = async () => {
    while (active && !abortSignal?.aborted) {
      try {
        const r = await fetch(`${API}/api/signal/poll/${clientId}`, { signal: abortSignal });
        if (!r.ok) { active = false; break; }
        const { events } = await r.json();
        events?.forEach(e => onEvent(e));
      } catch (e) {
        if (e.name === 'AbortError') break;
        await new Promise(res => setTimeout(res, 2000));
      }
    }
  };
  poll();
  return () => { active = false; };
}
