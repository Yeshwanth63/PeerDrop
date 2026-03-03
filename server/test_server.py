"""
QuickDrop Server — 55 tests (stdlib unittest, zero extra deps).
Run:  python test_server.py
"""
import unittest, sys, os, json, queue as _q
sys.path.insert(0, os.path.dirname(__file__))
from app import app, rooms, signal_queues, lock


class Base(unittest.TestCase):
    def setUp(self):
        app.config["TESTING"] = True
        self.c = app.test_client()
        with lock:
            rooms.clear(); signal_queues.clear()
    def tearDown(self):
        with lock:
            rooms.clear(); signal_queues.clear()
    # helpers
    def mk(self):
        d = self.c.post("/api/room/create").get_json()
        return d["room_id"], d["client_id"]
    def jn(self, rid):
        d = self.c.post(f"/api/room/{rid}/join").get_json()
        return d["room_id"], d["client_id"]
    def pair(self):
        rid, cr = self.mk()
        _, jo = self.jn(rid)
        self.c.get(f"/api/signal/poll/{cr}")
        self.c.get(f"/api/signal/poll/{jo}")
        return rid, cr, jo
    def sig(self, rid, cid, typ, payload):
        return self.c.post("/api/signal", json=dict(room_id=rid, client_id=cid, type=typ, payload=payload))
    def poll(self, cid):
        return self.c.get(f"/api/signal/poll/{cid}").get_json()["events"]


# ═══════════════  1. Health  ═══════════════
class TestHealth(Base):
    def test_returns_200(self):
        self.assertEqual(self.c.get("/api/health").status_code, 200)
    def test_status_ok(self):
        self.assertEqual(self.c.get("/api/health").get_json()["status"], "ok")
    def test_zero_rooms(self):
        self.assertEqual(self.c.get("/api/health").get_json()["rooms_active"], 0)
    def test_zero_clients(self):
        self.assertEqual(self.c.get("/api/health").get_json()["clients"], 0)
    def test_counts_rooms(self):
        self.mk(); self.mk()
        self.assertEqual(self.c.get("/api/health").get_json()["rooms_active"], 2)
    def test_counts_clients(self):
        self.mk(); self.mk()
        self.assertEqual(self.c.get("/api/health").get_json()["clients"], 2)


# ═══════════════  2. Room Creation  ═══════════════
class TestCreate(Base):
    def test_returns_200(self):
        self.assertEqual(self.c.post("/api/room/create").status_code, 200)
    def test_has_room_id(self):
        d = self.c.post("/api/room/create").get_json()
        self.assertIn("room_id", d); self.assertEqual(len(d["room_id"]), 8)
    def test_has_client_id(self):
        d = self.c.post("/api/room/create").get_json()
        self.assertTrue(len(d["client_id"]) > 0)
    def test_role_creator(self):
        self.assertEqual(self.c.post("/api/room/create").get_json()["role"], "creator")
    def test_uppercase(self):
        rid = self.c.post("/api/room/create").get_json()["room_id"]
        self.assertEqual(rid, rid.upper())
    def test_unique_rooms(self):
        ids = {self.c.post("/api/room/create").get_json()["room_id"] for _ in range(15)}
        self.assertEqual(len(ids), 15)
    def test_unique_clients(self):
        ids = {self.c.post("/api/room/create").get_json()["client_id"] for _ in range(10)}
        self.assertEqual(len(ids), 10)
    def test_stored(self):
        rid, _ = self.mk(); self.assertIn(rid, rooms)
    def test_queue_created(self):
        _, cid = self.mk(); self.assertIn(cid, signal_queues)


# ═══════════════  3. Room Status  ═══════════════
class TestStatus(Base):
    def test_exists(self):
        rid, _ = self.mk()
        self.assertEqual(self.c.get(f"/api/room/{rid}/status").status_code, 200)
    def test_404(self):
        self.assertEqual(self.c.get("/api/room/NOPE0000/status").status_code, 404)
    def test_creator_flag(self):
        rid, _ = self.mk()
        d = self.c.get(f"/api/room/{rid}/status").get_json()
        self.assertTrue(d["has_creator"]); self.assertFalse(d["has_joiner"])
    def test_both_flags(self):
        rid, _ = self.mk(); self.jn(rid)
        d = self.c.get(f"/api/room/{rid}/status").get_json()
        self.assertTrue(d["has_creator"]); self.assertTrue(d["has_joiner"])
    def test_peer_count(self):
        rid, _ = self.mk()
        self.assertEqual(self.c.get(f"/api/room/{rid}/status").get_json()["peer_count"], 1)
        self.jn(rid)
        self.assertEqual(self.c.get(f"/api/room/{rid}/status").get_json()["peer_count"], 2)
    def test_timestamp(self):
        rid, _ = self.mk()
        self.assertIsInstance(self.c.get(f"/api/room/{rid}/status").get_json()["created_at"], float)


# ═══════════════  4. Join Room  ═══════════════
class TestJoin(Base):
    def test_ok(self):
        rid, _ = self.mk()
        self.assertEqual(self.c.post(f"/api/room/{rid}/join").status_code, 200)
    def test_role_joiner(self):
        rid, _ = self.mk()
        self.assertEqual(self.c.post(f"/api/room/{rid}/join").get_json()["role"], "joiner")
    def test_client_id(self):
        rid, _ = self.mk()
        self.assertTrue(len(self.c.post(f"/api/room/{rid}/join").get_json()["client_id"]) > 0)
    def test_404(self):
        self.assertEqual(self.c.post("/api/room/NOPE0000/join").status_code, 404)
    def test_full_409(self):
        rid, _ = self.mk(); self.jn(rid)
        self.assertEqual(self.c.post(f"/api/room/{rid}/join").status_code, 409)
    def test_full_message(self):
        rid, _ = self.mk(); self.jn(rid)
        self.assertIn("full", self.c.post(f"/api/room/{rid}/join").get_json()["error"].lower())
    def test_different_ids(self):
        rid, cr = self.mk(); _, jo = self.jn(rid)
        self.assertNotEqual(cr, jo)
    def test_queue_created(self):
        rid, _ = self.mk(); _, jo = self.jn(rid)
        self.assertIn(jo, signal_queues)


# ═══════════════  5. Signaling  ═══════════════
class TestSignaling(Base):
    def test_offer_sent(self):
        rid, cr, jo = self.pair()
        r = self.sig(rid, cr, "offer", {"type":"offer","sdp":"test"})
        self.assertTrue(r.get_json()["sent"])
    def test_joiner_gets_offer(self):
        rid, cr, jo = self.pair()
        self.sig(rid, cr, "offer", {"type":"offer","sdp":"o1"})
        evts = [e for e in self.poll(jo) if e["event"]=="offer"]
        self.assertEqual(len(evts), 1); self.assertEqual(evts[0]["data"]["sdp"], "o1")
    def test_answer_sent(self):
        rid, cr, jo = self.pair()
        self.assertTrue(self.sig(rid, jo, "answer", {"type":"answer","sdp":"a1"}).get_json()["sent"])
    def test_creator_gets_answer(self):
        rid, cr, jo = self.pair()
        self.sig(rid, jo, "answer", {"type":"answer","sdp":"a1"})
        evts = [e for e in self.poll(cr) if e["event"]=="answer"]
        self.assertEqual(len(evts), 1); self.assertEqual(evts[0]["data"]["sdp"], "a1")
    def test_ice_sent(self):
        rid, cr, jo = self.pair()
        self.assertTrue(self.sig(rid, cr, "ice-candidate", {"candidate":"c1","sdpMid":"0"}).get_json()["sent"])
    def test_joiner_gets_ice(self):
        rid, cr, jo = self.pair()
        self.sig(rid, cr, "ice-candidate", {"candidate":"c1"})
        evts = [e for e in self.poll(jo) if e["event"]=="ice-candidate"]
        self.assertEqual(evts[0]["data"]["candidate"], "c1")
    def test_missing_fields_400(self):
        self.assertEqual(self.c.post("/api/signal", json={"room_id":"X"}).status_code, 400)
    def test_bad_room_404(self):
        r = self.sig("NOPE0000", "x", "offer", {"s":"d"})
        self.assertEqual(r.status_code, 404)
    def test_no_peer_404(self):
        rid, cr = self.mk()
        self.assertEqual(self.sig(rid, cr, "offer", {"s":"d"}).status_code, 404)
    def test_bidirectional(self):
        rid, cr, jo = self.pair()
        self.sig(rid, cr, "offer", {"from":"cr"})
        self.sig(rid, jo, "answer", {"from":"jo"})
        self.assertTrue(any(e["event"]=="offer" for e in self.poll(jo)))
        self.assertTrue(any(e["event"]=="answer" for e in self.poll(cr)))
    def test_multiple_ice(self):
        rid, cr, jo = self.pair()
        for i in range(5):
            self.sig(rid, cr, "ice-candidate", {"c": i})
        self.assertEqual(len([e for e in self.poll(jo) if e["event"]=="ice-candidate"]), 5)


# ═══════════════  6. Polling  ═══════════════
class TestPolling(Base):
    def test_unknown_404(self):
        self.assertEqual(self.c.get("/api/signal/poll/fake").status_code, 404)
    def test_empty(self):
        _, cid = self.mk(); self.poll(cid)
        evts = self.poll(cid)
        self.assertIsInstance(evts, list)
    def test_peer_joined_event(self):
        rid, cr = self.mk(); self.jn(rid)
        evts = self.poll(cr)
        self.assertTrue(any(e["event"]=="peer-joined" for e in evts))
    def test_events_have_ts(self):
        rid, cr = self.mk(); self.jn(rid)
        for e in self.poll(cr):
            self.assertIn("ts", e)


# ═══════════════  7. Leave / Disconnect  ═══════════════
class TestLeave(Base):
    def test_leave_ok(self):
        rid, cr = self.mk()
        self.assertEqual(self.c.post(f"/api/room/{rid}/leave", json={"client_id":cr}).status_code, 200)
    def test_removes_empty(self):
        rid, cr = self.mk()
        self.c.post(f"/api/room/{rid}/leave", json={"client_id":cr})
        self.assertNotIn(rid, rooms)
    def test_notifies_peer(self):
        rid, cr, jo = self.pair()
        self.c.post(f"/api/room/{rid}/leave", json={"client_id":cr})
        self.assertTrue(any(e["event"]=="peer-disconnected" for e in self.poll(jo)))
    def test_bad_room_404(self):
        self.assertEqual(self.c.post("/api/room/GONE0000/leave", json={"client_id":"x"}).status_code, 404)
    def test_cleans_queue(self):
        rid, cr = self.mk(); self.assertIn(cr, signal_queues)
        self.c.post(f"/api/room/{rid}/leave", json={"client_id":cr})
        self.assertNotIn(cr, signal_queues)
    def test_partial_leave(self):
        rid, cr = self.mk(); _, jo = self.jn(rid)
        self.c.post(f"/api/room/{rid}/leave", json={"client_id":jo})
        self.assertIn(rid, rooms); self.assertIsNone(rooms[rid].joiner_id)


# ═══════════════  8. CORS  ═══════════════
class TestCORS(Base):
    def test_origin(self):
        self.assertEqual(self.c.get("/api/health").headers["Access-Control-Allow-Origin"], "*")
    def test_methods(self):
        h = self.c.get("/api/health").headers["Access-Control-Allow-Methods"]
        self.assertIn("GET", h); self.assertIn("POST", h)


# ═══════════════  9. Integration  ═══════════════
class TestFullFlow(Base):
    def test_complete_signaling(self):
        """Full WebRTC signaling flow: create → join → offer → answer → ICE × 3"""
        # create
        d = self.c.post("/api/room/create").get_json()
        rid, cr = d["room_id"], d["client_id"]
        # join
        jo = self.c.post(f"/api/room/{rid}/join").get_json()["client_id"]
        # creator sees peer-joined
        self.assertTrue(any(e["event"]=="peer-joined" for e in self.poll(cr)))
        # offer
        self.sig(rid, cr, "offer", {"type":"offer","sdp":"cr-sdp"})
        jevts = self.poll(jo)
        self.assertTrue(any(e["event"]=="peer-joined" for e in jevts))
        self.assertTrue(any(e["event"]=="offer" for e in jevts))
        # answer
        self.sig(rid, jo, "answer", {"type":"answer","sdp":"jo-sdp"})
        self.assertTrue(any(e["event"]=="answer" for e in self.poll(cr)))
        # ICE ×3 each direction
        for i in range(3):
            self.sig(rid, cr, "ice-candidate", {"c":f"cr-{i}"})
            self.sig(rid, jo, "ice-candidate", {"c":f"jo-{i}"})
        self.assertEqual(len([e for e in self.poll(jo) if e["event"]=="ice-candidate"]), 3)
        self.assertEqual(len([e for e in self.poll(cr) if e["event"]=="ice-candidate"]), 3)
        # status
        self.assertEqual(self.c.get(f"/api/room/{rid}/status").get_json()["peer_count"], 2)

    def test_rejoin(self):
        rid, cr = self.mk(); _, jo = self.jn(rid)
        self.poll(cr); self.poll(jo)
        self.c.post(f"/api/room/{rid}/leave", json={"client_id":jo})
        self.assertTrue(any(e["event"]=="peer-disconnected" for e in self.poll(cr)))
        jo2 = self.c.post(f"/api/room/{rid}/join").get_json()["client_id"]
        self.assertNotEqual(jo, jo2)
        self.assertTrue(any(e["event"]=="peer-joined" for e in self.poll(cr)))


# ═══════════════  Runner  ═══════════════
if __name__ == "__main__":
    print("\n" + "="*60)
    print("  QuickDrop Server Tests")
    print("="*60 + "\n")
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(unittest.TestLoader().loadTestsFromModule(sys.modules[__name__]))
    p = result.testsRun - len(result.failures) - len(result.errors)
    print(f"\n{'='*60}")
    print(f"  ✅ {p}/{result.testsRun} passed" if result.wasSuccessful() else f"  ❌ {p}/{result.testsRun} passed")
    print("="*60 + "\n")
    sys.exit(0 if result.wasSuccessful() else 1)
