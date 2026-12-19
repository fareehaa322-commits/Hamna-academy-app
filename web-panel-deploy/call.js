/* ChooseMyTutor web voice call + presence + seen (2026-12-19).
   Owner rule: call is NOT allowed until the other side has replied
   (mutual messages). Enforced in backend RPC tuvio_call_signal;
   the button here mirrors it. WebRTC audio, signalling via
   tuvio_call_signals polling. STUN only (no TURN yet). */
(function () {
  "use strict";
  if (window.__cmtCallLoaded) return;
  window.__cmtCallLoaded = true;
  var db = function () {
    return (window.TuvioAPI && window.TuvioAPI.browserClient && window.TuvioAPI.browserClient()) || null;
  };
  var rpc = async function (n, a) {
    var c = db(); if (!c) throw new Error("not_configured");
    var r = await c.rpc(n, a || {});
    if (r && r.error) throw new Error(r.error.message);
    return r.data;
  };
  var me = null, pc = null, localStream = null, callId = null, convId = null,
      lastSignalId = 0, polling = false, inCall = false;

  function uuid() {
    return (crypto.randomUUID && crypto.randomUUID()) ||
      "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0, v = c === "x" ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });
  }
  async function session() {
    var c = db(); if (!c) return null;
    try { var r = await c.auth.getSession(); return r && r.data && r.data.session; }
    catch (e) { return null; }
  }

  /* ---- presence heartbeat (online / last seen) ---- */
  async function heartbeat() {
    var s = await session(); if (!s) return;
    me = s.user.id;
    try { await rpc("tuvio_presence_heartbeat"); } catch (e) {}
  }
  setInterval(heartbeat, 30000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) heartbeat();
  });

  function ago(ts) {
    var sec = Math.max(0, (Date.now() - new Date(ts).getTime()) / 1000);
    if (sec < 75) return { online: true, label: "Online" };
    if (sec < 3600) return { online: false, label: "Last seen " + Math.round(sec / 60) + " min ago" };
    if (sec < 86400) return { online: false, label: "Last seen " + Math.round(sec / 3600) + " hr ago" };
    return { online: false, label: "Last seen " + new Date(ts).toLocaleDateString() };
  }

  /* ---- call UI overlay ---- */
  function overlay(text, buttons) {
    var old = document.getElementById("cmt-call-ui"); if (old) old.remove();
    if (!text) return;
    var d = document.createElement("div");
    d.id = "cmt-call-ui";
    d.setAttribute("role", "dialog");
    d.style.cssText = "position:fixed;inset:auto 12px 84px 12px;z-index:9999;background:#0b1220;color:#fff;" +
      "border:1px solid #22d3ee;border-radius:16px;padding:16px;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.5)";
    d.innerHTML = '<div style="font-size:18px;margin-bottom:12px"></div><div></div>';
    d.firstChild.textContent = text;
    (buttons || []).forEach(function (b) {
      var btn = document.createElement("button");
      btn.type = "button"; btn.textContent = b.label;
      btn.style.cssText = "margin:4px;padding:12px 22px;border-radius:999px;border:0;font-size:16px;cursor:pointer;background:" + b.bg + ";color:#fff";
      btn.onclick = b.fn;
      d.lastChild.appendChild(btn);
    });
    document.body.appendChild(d);
  }

  async function signal(kind, payload) {
    return rpc("tuvio_call_signal", {
      p_conversation_id: convId, p_call_id: callId, p_kind: kind, p_payload: payload || {}
    });
  }
  function newPc() {
    pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    pc.onicecandidate = function (e) {
      if (e.candidate) signal("ice", { candidate: e.candidate.toJSON() }).catch(function () {});
    };
    pc.ontrack = function (e) {
      var a = document.getElementById("cmt-call-audio");
      if (!a) { a = document.createElement("audio"); a.id = "cmt-call-audio"; a.autoplay = true; document.body.appendChild(a); }
      a.srcObject = e.streams[0];
    };
    pc.onconnectionstatechange = function () {
      if (pc && (pc.connectionState === "connected")) {
        inCall = true;
        overlay("Call connected", [{ label: "End call", bg: "#b3261e", fn: endCall }]);
      }
      if (pc && ["failed", "disconnected", "closed"].indexOf(pc.connectionState) >= 0 && inCall) cleanup("Call ended");
    };
    return pc;
  }
  async function mic() {
    localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    localStream.getTracks().forEach(function (t) { pc.addTrack(t, localStream); });
  }
  function cleanup(text) {
    inCall = false;
    if (localStream) localStream.getTracks().forEach(function (t) { t.stop(); });
    localStream = null;
    if (pc) { try { pc.close(); } catch (e) {} pc = null; }
    overlay(text || null, text ? [{ label: "OK", bg: "#0891b2", fn: function () { overlay(null); } }] : []);
    if (text) setTimeout(function () { overlay(null); }, 4000);
  }
  async function endCall() {
    try { await signal("hangup", {}); } catch (e) {}
    cleanup("Call ended");
  }

  async function startCall(cid) {
    convId = cid; callId = uuid();
    try {
      var allowed = await rpc("tuvio_call_allowed", { p_conversation_id: cid });
      if (!allowed || !allowed.allowed) {
        overlay("Call is allowed only after the other person replies to your message.",
          [{ label: "OK", bg: "#0891b2", fn: function () { overlay(null); } }]);
        return;
      }
      overlay("Calling…", [{ label: "Cancel", bg: "#b3261e", fn: endCall }]);
      newPc(); await mic();
      var offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await signal("offer", { sdp: offer });
    } catch (e) {
      cleanup("Call could not start: " + (e.message || e));
    }
  }

  async function acceptCall(sig) {
    convId = sig.conversation_id; callId = sig.call_id;
    try {
      overlay("Connecting…", [{ label: "End call", bg: "#b3261e", fn: endCall }]);
      newPc(); await mic();
      await pc.setRemoteDescription(new RTCSessionDescription(sig.payload.sdp));
      var ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
      await signal("answer", { sdp: ans });
    } catch (e) { cleanup("Call could not connect: " + (e.message || e)); }
  }

  /* ---- incoming signal polling ---- */
  async function poll() {
    if (polling) return; polling = true;
    try {
      var s = await session(); if (!s) return;
      me = s.user.id;
      var c = db();
      var r = await c.from("tuvio_call_signals").select("*")
        .eq("recipient_id", me).gt("id", lastSignalId)
        .order("id", { ascending: true }).limit(50);
      var rows = (r && r.data) || [];
      for (var i = 0; i < rows.length; i++) {
        var sig = rows[i];
        lastSignalId = Math.max(lastSignalId, sig.id);
        if (Date.now() - new Date(sig.created_at).getTime() > 120000) continue;
        if (sig.kind === "offer" && !inCall) {
          (function (sg) {
            overlay("Incoming voice call", [
              { label: "Answer", bg: "#15803d", fn: function () { acceptCall(sg); } },
              { label: "Reject", bg: "#b3261e", fn: function () {
                  convId = sg.conversation_id; callId = sg.call_id;
                  signal("reject", {}).catch(function () {}); overlay(null);
                } }
            ]);
          })(sig);
        } else if (sig.kind === "answer" && pc && sig.call_id === callId) {
          await pc.setRemoteDescription(new RTCSessionDescription(sig.payload.sdp));
        } else if (sig.kind === "ice" && pc && sig.call_id === callId) {
          try { await pc.addIceCandidate(new RTCIceCandidate(sig.payload.candidate)); } catch (e) {}
        } else if ((sig.kind === "hangup" || sig.kind === "reject") && sig.call_id === callId) {
          cleanup(sig.kind === "reject" ? "Call rejected" : "Call ended");
        }
      }
    } catch (e) {} finally { polling = false; }
  }
  setInterval(poll, 2500);

  /* ---- chat page: presence, call button, seen ticks ---- */
  var enhancing = false;
  async function enhance() {
    if (enhancing) return;
    if (!/^\/messages\/?$/.test(location.pathname)) return;
    var cid = new URLSearchParams(location.search).get("conversation");
    var pane = document.querySelector(".chat-pane .list-card");
    if (!cid || !pane) return;
    var s = await session(); if (!s) return;
    me = s.user.id;
    if (pane.querySelector("#cmt-call-bar")) return;
    enhancing = true;
    try {
      var allowed = await rpc("tuvio_call_allowed", { p_conversation_id: cid });
      await rpc("tuvio_mark_conversation_read", { p_conversation_id: cid }).catch(function () {});
      var bar = document.createElement("div");
      bar.id = "cmt-call-bar";
      bar.style.cssText = "display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 4px;border-bottom:1px solid rgba(127,127,127,.35);margin-bottom:10px";
      var status = document.createElement("span");
      status.id = "cmt-presence";
      status.textContent = "…";
      var btn = document.createElement("button");
      btn.type = "button"; btn.id = "cmt-call-btn";
      btn.textContent = "📞 Voice call";
      btn.style.cssText = "padding:10px 18px;border-radius:999px;border:0;font-size:15px;color:#fff;background:" +
        (allowed && allowed.allowed ? "#15803d;cursor:pointer" : "#6b7280;cursor:not-allowed");
      btn.disabled = !(allowed && allowed.allowed);
      btn.title = btn.disabled
        ? "Call is allowed only after the other person replies to your message"
        : "Start voice call";
      btn.onclick = function () { startCall(cid); };
      bar.appendChild(status); bar.appendChild(btn);
      if (btn.disabled) {
        var note = document.createElement("small");
        note.textContent = allowed && allowed.reason === "send_message_first"
          ? "Send a message first — then you can call."
          : "Call unlocks after the other person replies.";
        bar.appendChild(note);
      }
      pane.insertBefore(bar, pane.firstChild);

      async function refreshPresence() {
        try {
          var c = db();
          var r = await c.from("tuvio_presence").select("last_seen_at")
            .eq("user_id", allowed.other_id).maybeSingle();
          if (r && r.data) {
            var a = ago(r.data.last_seen_at);
            status.textContent = (a.online ? "🟢 " : "⚪ ") + a.label;
          } else status.textContent = "⚪ Offline";
        } catch (e) {}
      }
      refreshPresence();
      setInterval(function () { if (document.body.contains(status)) refreshPresence(); }, 30000);

      /* seen ticks on my messages */
      try {
        var c2 = db();
        var mr = await c2.from("tuvio_messages").select("id,sender_id,read_at,created_at")
          .eq("conversation_id", cid).order("created_at");
        var mine = ((mr && mr.data) || []).filter(function (m) { return m.sender_id === me; });
        var els = pane.querySelectorAll(".fn-msg.mine");
        els.forEach(function (el, i) {
          if (el.querySelector(".cmt-seen")) return;
          var m = mine[i]; if (!m) return;
          var t = document.createElement("span");
          t.className = "cmt-seen";
          t.style.cssText = "margin-left:6px;font-size:12px;opacity:.85";
          t.textContent = m.read_at ? "✓✓ Seen" : "✓ Sent";
          var small = el.querySelector("small");
          (small || el).appendChild(t);
        });
      } catch (e) {}
    } catch (e) {} finally { enhancing = false; }
  }
  new MutationObserver(function () { enhance(); }).observe(document.documentElement, { childList: true, subtree: true });
  heartbeat(); poll(); enhance();
})();
