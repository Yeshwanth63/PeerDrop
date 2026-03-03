"""
QuickDrop — WebRTC Signaling Server
Pure Flask with long-polling + SSE for real-time signaling.
Only dependency: Flask (stdlib otherwise).
"""

from flask import Flask, request, jsonify, Response
import uuid, time, json, threading, queue, os

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "quickdrop-dev")

rooms = {}            # room_id  → Room
signal_queues = {}    # client_id → queue.Queue
lock = threading.Lock()


class Room:
    def __init__(self, room_id, creator_id):
        self.room_id = room_id
        self.creator_id = creator_id
        self.joiner_id = None
        self.created_at = time.time()

    def to_dict(self):
        return {
            "room_id": self.room_id,
            "has_creator": self.creator_id is not None,
            "has_joiner": self.joiner_id is not None,
            "peer_count": (1 if self.creator_id else 0) + (1 if self.joiner_id else 0),
            "created_at": self.created_at,
        }

    def peer_of(self, client_id):
        if client_id == self.creator_id:
            return self.joiner_id
        if client_id == self.joiner_id:
            return self.creator_id
        return None


def _push(client_id, event, data):
    q = signal_queues.get(client_id)
    if q:
        q.put({"event": event, "data": data, "ts": time.time()})
        return True
    return False


def _cleanup(max_age=1800):
    now = time.time()
    with lock:
        for rid in [r for r, rm in rooms.items() if now - rm.created_at > max_age]:
            rm = rooms.pop(rid)
            for cid in (rm.creator_id, rm.joiner_id):
                signal_queues.pop(cid, None)


# ── CORS ──
@app.after_request
def _cors(r):
    r.headers["Access-Control-Allow-Origin"] = "*"
    r.headers["Access-Control-Allow-Headers"] = "Content-Type"
    r.headers["Access-Control-Allow-Methods"] = "GET,POST,OPTIONS"
    return r


# ── Endpoints ──

@app.route("/api/health")
def health():
    return jsonify(status="ok", rooms_active=len(rooms), clients=len(signal_queues))


@app.route("/api/room/create", methods=["POST"])
def create_room():
    _cleanup()
    rid = uuid.uuid4().hex[:8].upper()
    cid = uuid.uuid4().hex
    with lock:
        rooms[rid] = Room(rid, cid)
        signal_queues[cid] = queue.Queue()
    return jsonify(room_id=rid, client_id=cid, role="creator")


@app.route("/api/room/<room_id>/join", methods=["POST"])
def join_room(room_id):
    with lock:
        rm = rooms.get(room_id)
        if not rm:
            return jsonify(error="Room not found"), 404
        if rm.joiner_id is not None:
            return jsonify(error="Room is full"), 409
        cid = uuid.uuid4().hex
        rm.joiner_id = cid
        signal_queues[cid] = queue.Queue()
    _push(rm.creator_id, "peer-joined", {"role": "joiner"})
    _push(cid, "peer-joined", {"role": "creator"})
    return jsonify(room_id=room_id, client_id=cid, role="joiner")


@app.route("/api/room/<room_id>/status")
def room_status(room_id):
    rm = rooms.get(room_id)
    if not rm:
        return jsonify(error="Room not found"), 404
    return jsonify(rm.to_dict())


@app.route("/api/room/<room_id>/leave", methods=["POST"])
def leave_room(room_id):
    body = request.get_json(silent=True) or {}
    cid = body.get("client_id")
    with lock:
        rm = rooms.get(room_id)
        if not rm:
            return jsonify(error="Room not found"), 404
        peer = rm.peer_of(cid)
        if cid == rm.creator_id:
            rm.creator_id = None
        elif cid == rm.joiner_id:
            rm.joiner_id = None
        signal_queues.pop(cid, None)
        if rm.creator_id is None and rm.joiner_id is None:
            rooms.pop(room_id, None)
    if peer:
        _push(peer, "peer-disconnected", {"reason": "left"})
    return jsonify(status="left")


@app.route("/api/signal", methods=["POST"])
def signal():
    d = request.get_json(silent=True) or {}
    rid, cid, typ, payload = d.get("room_id"), d.get("client_id"), d.get("type"), d.get("payload")
    if not all([rid, cid, typ, payload]):
        return jsonify(error="Missing fields"), 400
    rm = rooms.get(rid)
    if not rm:
        return jsonify(error="Room not found"), 404
    peer = rm.peer_of(cid)
    if not peer:
        return jsonify(error="No peer"), 404
    return jsonify(sent=_push(peer, typ, payload))


@app.route("/api/signal/poll/<client_id>")
def poll(client_id):
    q = signal_queues.get(client_id)
    if not q:
        return jsonify(events=[], error="Unknown client"), 404
    evts = []
    while not q.empty():
        try:
            evts.append(q.get_nowait())
        except queue.Empty:
            break
    if not evts:
        try:
            evts.append(q.get(timeout=15))
            while not q.empty():
                evts.append(q.get_nowait())
        except queue.Empty:
            pass
    return jsonify(events=evts)


@app.route("/api/signal/sse/<client_id>")
def sse(client_id):
    q = signal_queues.get(client_id)
    if not q:
        return jsonify(error="Unknown client"), 404

    def gen():
        yield f"data: {json.dumps({'event':'connected','data':{'client_id':client_id}})}\n\n"
        while client_id in signal_queues:
            try:
                evt = signal_queues[client_id].get(timeout=25)
                yield f"data: {json.dumps(evt)}\n\n"
            except queue.Empty:
                yield ": keepalive\n\n"
            except GeneratorExit:
                break

    return Response(gen(), mimetype="text/event-stream",
                    headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print(f"🚀 QuickDrop signaling on :{port}")
    app.run(host="0.0.0.0", port=port, debug=True, threaded=True)
