"use strict";
/* Phase 12C (2026-12-17): built-in 1-on-1 WebRTC classroom (row124).
   Zoom/Meet join is unchanged. Built-in room opens ONLY for bookings with
   class_provider builtin/leresta AND the admin classroom flag ON (default
   OFF, server-enforced). Media is peer-to-peer (public STUN); TURN is
   setup_required until an admin configures a provider -- strict-NAT
   networks may not connect without it, and the UI says so.
   Recording: default OFF, both-party consent is recorded, but nothing is
   captured or stored (no storage provider) -- the record control stays
   disabled and labelled. Guardian observer is receive-only (no camera/mic
   sent), default ON for guardian bookings. Not wired in index.html yet --
   deploy step adds the script tag (this increment must not edit it). */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const api = () => window.TuvioFunctional?.api;
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const role = () => state().profile?.role;
  const isAdmin = () => ["admin", "super_admin"].includes(role());
  const when = (iso) => { try { return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }); } catch { return ""; } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const card = (inner) => `<article class="card">${inner}</article>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };
  const reasonText = (r) => ({
    classroom_disabled: tt("The Leresta classroom is not switched on yet (admin setting, default off). Use the Zoom/Google Meet link on your booking if one was added.", "Leresta کلاس روم ابھی آن نہیں ہے۔"),
    provider_not_leresta: tt("This booking uses Zoom/Google Meet — join from the lesson link on your booking.", "یہ بکنگ Zoom/Google Meet پر ہے۔"),
    booking_not_active: tt("This booking is not accepted/scheduled yet.", "یہ بکنگ ابھی منظور نہیں ہوئی۔"),
    guardian_observe_off: tt("Guardian observe is switched off for this lesson by the guardian.", "سرپرست کی نگرانی بند ہے۔"),
    too_early: tt("The classroom opens 15 minutes before the lesson.", "کلاس روم سبق سے 15 منٹ پہلے کھلتا ہے۔"),
    window_closed: tt("The join window (until 30 minutes after the lesson) has closed.", "شامل ہونے کا وقت ختم ہو گیا ہے۔"),
    open: tt("Open now.", "اب کھلا ہے۔")
  }[r] || r);

  /* ---------- classroom list / room ---------- */
  async function mountClassroom(el) {
    if (needLogin(el)) return;
    const bookingId = new URLSearchParams(location.search).get("booking");
    if (bookingId) return mountRoom(el, bookingId);
    const [status, bookings] = await Promise.all([
      rpc("tuvio_classroom_status", {}),
      api().myBookings(state().user.id).catch(() => [])]);
    const mine = (bookings || []).filter((b) => ["builtin", "leresta"].includes(b.class_provider));
    el.innerHTML = `
      ${card(`<h3>${esc(tt("Leresta built-in classroom", "Leresta کلاس روم"))}</h3>
        <p>${status.enabled
          ? esc(tt("Switched ON by admin. Rooms open 15 minutes before to 30 minutes after each lesson, for the learner, tutor and guardian observer only.", "آن ہے۔"))
          : esc(tt("Not switched on yet (admin setting, default off). Zoom/Google Meet lessons are unaffected — join those from the lesson link on your booking.", "ابھی آن نہیں ہے۔ Zoom/Google Meet متاثر نہیں۔"))}</p>
        <p class="note">${esc(tt("Connection note: video is peer-to-peer. A TURN relay provider is not configured yet (setup_required), so on some strict office/school networks the video may not connect — use the Zoom/Meet link as backup until TURN is set up.", "TURN ابھی ترتیب نہیں دیا گیا۔"))}</p>
        <p>${esc(tt("Recording is OFF by default and is never captured or stored at present, even if both sides consent (consent is only recorded).", "ریکارڈنگ بند ہے اور محفوظ نہیں ہوتی۔"))}</p>`)}
      ${mine.length ? mine.map((b) => card(`
        <h3>${esc(b.subject_text || tt("Lesson", "سبق"))}</h3>
        <p>${esc(when(b.starts_at))} – ${esc(when(b.ends_at))} · ${esc(b.status)} · Leresta</p>
        <p id="p12c-info-${esc(b.id)}">${esc(tt("Checking join window…", "جانچ ہو رہی ہے…"))}</p>
        <p><a class="btn btn-primary" href="/classroom?booking=${encodeURIComponent(b.id)}">${esc(tt("Open classroom", "کلاس روم کھولیں"))}</a></p>`)).join("")
        : card(`<p>${esc(tt("No Leresta-classroom bookings yet. Bookings set to Zoom or Google Meet keep using their lesson link.", "ابھی کوئی Leresta بکنگ نہیں۔"))}</p>`)}`;
    for (const b of mine) {
      try {
        const info = await rpc("tuvio_classroom_join_info", { p_booking_id: b.id });
        const slot = el.querySelector(`#p12c-info-${CSS.escape(b.id)}`);
        if (slot) slot.textContent = `${reasonText(info.reason)} (${tt("opens", "کھلتا ہے")} ${when(info.join_opens_at)})`;
      } catch (e) { /* list stays usable */ }
    }
  }

  async function mountRoom(el, bookingId) {
    let info;
    try { info = await rpc("tuvio_classroom_join_info", { p_booking_id: bookingId }); }
    catch (e) { el.innerHTML = errHtml(e); return; }
    const me = state().user.id;
    const isGuardian = info.role_in_class === "guardian_observer";
    el.innerHTML = `
      ${card(`<h3>${esc(tt("Leresta classroom", "Leresta کلاس روم"))} · ${esc(info.role_in_class.replace("_", " "))}</h3>
        <p>${esc(when(info.starts_at))} – ${esc(when(info.ends_at))} · ${esc(reasonText(info.reason))}</p>
        ${info.has_guardian ? `<p class="note">${esc(tt("Child safety: the guardian may observe this lesson receive-only (their camera/microphone are not sent).", "سرپرست سبق دیکھ سکتا ہے۔"))}</p>` : ""}
        <div id="p12c-stage" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px">
          <figure style="margin:0"><video id="p12c-local" autoplay muted playsinline style="width:100%;background:#111;border-radius:8px;aspect-ratio:4/3;object-fit:cover"></video>
          <figcaption>${esc(isGuardian ? tt("You (observer — nothing sent)", "آپ (مشاہد)") : tt("You", "آپ"))}</figcaption></figure>
          <div id="p12c-remotes" style="display:contents"></div>
        </div>
        <p id="p12c-status" aria-live="polite">${esc(info.can_join ? tt("Ready to join.", "تیار ہے۔") : reasonText(info.reason))}</p>
        <p>
          <button class="btn btn-primary" id="p12c-join" type="button" ${info.can_join ? "" : "disabled"}>${esc(tt("Join with camera & microphone", "کیمرہ اور مائیک کے ساتھ شامل ہوں"))}</button>
          <button class="btn" id="p12c-mute" type="button" disabled>${esc(tt("Mute", "خاموش"))}</button>
          <button class="btn" id="p12c-cam" type="button" disabled>${esc(tt("Camera off", "کیمرہ بند"))}</button>
          <button class="btn" id="p12c-share" type="button" disabled>${esc(tt("Share screen", "اسکرین شیئر"))}</button>
          <button class="btn" id="p12c-leave" type="button" disabled>${esc(tt("Leave", "چھوڑیں"))}</button>
        </p>
        <p><label><input type="checkbox" id="p12c-consent"> ${esc(tt("I consent to recording (recorded only — nothing is captured or stored yet)", "میں ریکارڈنگ کی اجازت دیتا ہوں"))}</label>
           <span id="p12c-consent-state"></span></p>
        <p><button class="btn" type="button" disabled title="setup_required">${esc(tt("Record — unavailable (no recording storage configured)", "ریکارڈ — دستیاب نہیں"))}</button></p>
        ${isGuardian ? `<p><label><input type="checkbox" id="p12c-observe" ${info.guardian_observe ? "checked" : ""}> ${esc(tt("Guardian observe allowed for this lesson", "سرپرست کی نگرانی کی اجازت"))}</label></p>` : ""}
      `)}
      ${card(`<h3>${esc(tt("In-class chat", "کلاس چیٹ"))}</h3>
        <div id="p12c-chat" style="max-height:220px;overflow:auto"></div>
        <form id="p12c-chat-form"><input name="text" maxlength="2000" required placeholder="${esc(tt("Message…", "پیغام…"))}" style="width:75%">
        <button class="btn" type="submit">${esc(tt("Send", "بھیجیں"))}</button></form>
        <p class="note">${esc(tt("Learner/tutor messages are also saved to your normal conversation; guardian observer messages stay in-class only.", "پیغامات گفتگو میں بھی محفوظ ہوتے ہیں۔"))}</p>`)}
      ${card(`<h3>${esc(tt("Session log (join/leave)", "سیشن لاگ"))}</h3><div id="p12c-log">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</div>`)}`;

    const $ = (s) => el.querySelector(s);
    const setStatus = (m) => { const n = $("#p12c-status"); if (n) n.textContent = m; };
    const consentState = (d) => {
      const n = $("#p12c-consent-state"); if (!n) return;
      n.textContent = ` · ${tt("learner side", "طالب علم")}: ${d.recording_consent_learner ? "✓" : "✗"} · ${tt("tutor", "استاد")}: ${d.recording_consent_tutor ? "✓" : "✗"} · ${tt("recording OFF (not stored)", "ریکارڈنگ بند")}`;
    };
    consentState(info);
    $("#p12c-consent").checked = isGuardian || info.role_in_class === "learner"
      ? !!info.recording_consent_learner : !!info.recording_consent_tutor;
    $("#p12c-consent").addEventListener("change", async (ev) => {
      try { consentState(await rpc("tuvio_classroom_set_recording_consent",
        { p_booking_id: bookingId, p_consent: ev.target.checked })); }
      catch (e) { setStatus(e.message); ev.target.checked = !ev.target.checked; }
    });
    $("#p12c-observe")?.addEventListener("change", async (ev) => {
      try { await rpc("tuvio_classroom_set_guardian_observe",
        { p_booking_id: bookingId, p_observe: ev.target.checked }); }
      catch (e) { setStatus(e.message); ev.target.checked = !ev.target.checked; }
    });
    const loadLog = async () => {
      try {
        const rows = await rpc("tuvio_classroom_session_log", { p_booking_id: bookingId });
        $("#p12c-log").innerHTML = rows.length ? `<table><thead><tr><th>${esc(tt("Role", "کردار"))}</th><th>${esc(tt("Joined", "شامل"))}</th><th>${esc(tt("Left", "چھوڑا"))}</th></tr></thead>
          <tbody>${rows.map((r) => `<tr><td>${esc(r.role_in_class)}</td><td>${esc(when(r.joined_at))}</td><td>${esc(r.left_at ? when(r.left_at) : tt("in class", "کلاس میں"))}</td></tr>`).join("")}</tbody></table>`
          : esc(tt("Nobody has joined yet.", "ابھی کوئی شامل نہیں ہوا۔"));
      } catch (e) { $("#p12c-log").textContent = e.message; }
    };
    loadLog();

    /* ---- WebRTC mesh (max 3: learner, tutor, guardian observer) ---- */
    let sessionId = null, localStream = null, screenStream = null, iceServers = [], lastSignal = 0;
    let pollTimer = null, beatTimer = null, joined = false;
    const peers = new Map(); // userId -> {pc, role}
    const signal = (recipient, kind, payload) =>
      rpc("tuvio_classroom_signal", { p_booking_id: bookingId, p_recipient_id: recipient, p_kind: kind, p_payload: payload });

    function remoteVideo(userId, label) {
      let v = el.querySelector(`#p12c-remote-${CSS.escape(userId)}`);
      if (v) return v;
      const fig = document.createElement("figure"); fig.style.margin = "0";
      fig.innerHTML = `<video id="p12c-remote-${esc(userId)}" autoplay playsinline style="width:100%;background:#111;border-radius:8px;aspect-ratio:4/3;object-fit:cover"></video><figcaption>${esc(label)}</figcaption>`;
      $("#p12c-remotes").appendChild(fig);
      return fig.querySelector("video");
    }
    function makePeer(userId, peerRole) {
      if (peers.has(userId)) return peers.get(userId);
      const pc = new RTCPeerConnection({ iceServers });
      const entry = { pc, role: peerRole || "peer" };
      peers.set(userId, entry);
      if (isGuardian) {
        pc.addTransceiver("audio", { direction: "recvonly" });
        pc.addTransceiver("video", { direction: "recvonly" });
      } else if (localStream) {
        localStream.getTracks().forEach((tr) => pc.addTrack(tr, localStream));
      }
      pc.onicecandidate = (ev) => { if (ev.candidate) signal(userId, "ice", { candidate: ev.candidate.toJSON() }).catch(() => {}); };
      pc.ontrack = (ev) => { const v = remoteVideo(userId, entry.role); if (v.srcObject !== ev.streams[0]) v.srcObject = ev.streams[0]; };
      pc.onconnectionstatechange = () => {
        setStatus(`${entry.role}: ${pc.connectionState}${pc.connectionState === "failed"
          ? " — " + tt("connection failed; a TURN relay may be needed on this network (setup_required), or use the Zoom/Meet link.", "کنکشن ناکام؛ TURN درکار ہو سکتا ہے۔") : ""}`);
        if (["failed", "closed", "disconnected"].includes(pc.connectionState)) loadLog();
      };
      return entry;
    }
    async function offerTo(userId, peerRole) {
      const { pc } = makePeer(userId, peerRole);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await signal(userId, "offer", { sdp: pc.localDescription.toJSON ? pc.localDescription.toJSON() : { type: offer.type, sdp: offer.sdp } });
    }
    async function handleSignal(s) {
      lastSignal = Math.max(lastSignal, Number(s.id) || 0);
      const from = s.sender_id, p = s.payload || {};
      try {
        if (s.kind === "offer") {
          const { pc } = makePeer(from, p.role);
          await pc.setRemoteDescription(new RTCSessionDescription(p.sdp));
          if (isGuardian) pc.getTransceivers().forEach((tr) => { tr.direction = "recvonly"; });
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await signal(from, "answer", { sdp: { type: answer.type, sdp: answer.sdp }, role: info.role_in_class });
        } else if (s.kind === "answer") {
          const e = peers.get(from); if (e) await e.pc.setRemoteDescription(new RTCSessionDescription(p.sdp));
        } else if (s.kind === "ice") {
          const e = peers.get(from); if (e && p.candidate) await e.pc.addIceCandidate(new RTCIceCandidate(p.candidate)).catch(() => {});
        } else if (s.kind === "chat") {
          addChat(p.role || "peer", p.text || "");
        } else if (s.kind === "bye") {
          const e = peers.get(from); if (e) { e.pc.close(); peers.delete(from); }
          loadLog();
        } else if (s.kind === "presence" && me < from && !peers.has(from)) {
          await offerTo(from, p.role);
        }
      } catch (e) { setStatus(e.message); }
    }
    function addChat(who, text) {
      const box = $("#p12c-chat"); if (!box || !text) return;
      const d = document.createElement("p");
      d.innerHTML = `<b>${esc(who)}:</b> ${esc(text)}`;
      box.appendChild(d); box.scrollTop = box.scrollHeight;
    }
    async function poll() {
      if (!joined) return;
      try {
        const res = await rpc("tuvio_classroom_poll", { p_booking_id: bookingId, p_after_id: lastSignal });
        for (const s of res.signals || []) await handleSignal(s);
        for (const peer of res.peers || []) {
          if (!peers.has(peer.user_id) && me < peer.user_id) {
            await offerTo(peer.user_id, peer.role_in_class).catch((e) => setStatus(e.message));
          }
        }
      } catch (e) { setStatus(e.message); }
    }
    async function join() {
      const res = await rpc("tuvio_classroom_join", { p_booking_id: bookingId });
      sessionId = res.session_id; iceServers = res.ice_servers || [];
      if (!isGuardian) {
        localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        $("#p12c-local").srcObject = localStream;
      }
      joined = true;
      ["#p12c-mute", "#p12c-cam", "#p12c-share", "#p12c-leave"].forEach((s) => { $(s).disabled = isGuardian && s !== "#p12c-leave"; });
      $("#p12c-join").disabled = true;
      setStatus(res.turn_status === "configured"
        ? tt("Joined. Waiting for the other party…", "شامل ہو گئے۔")
        : tt("Joined (no TURN relay configured yet — strict networks may fail). Waiting for the other party…", "شامل ہو گئے۔"));
      const others = [res.learner_id, res.tutor_id, res.guardian_id].filter((x) => x && x !== me);
      for (const other of others) await signal(other, "presence", { role: info.role_in_class }).catch(() => {});
      for (const peer of res.peers || []) {
        if (me < peer.user_id) await offerTo(peer.user_id, peer.role_in_class).catch((e) => setStatus(e.message));
      }
      pollTimer = setInterval(poll, 1500); poll();
      beatTimer = setInterval(() => rpc("tuvio_classroom_heartbeat", { p_session_id: sessionId }).catch(() => {}), 20000);
      loadLog();
    }
    async function leave() {
      if (!joined) return; joined = false;
      clearInterval(pollTimer); clearInterval(beatTimer);
      for (const [uid, e] of peers) { signal(uid, "bye", {}).catch(() => {}); e.pc.close(); }
      peers.clear();
      [localStream, screenStream].forEach((s) => s?.getTracks().forEach((tr) => tr.stop()));
      if (sessionId) await rpc("tuvio_classroom_leave", { p_session_id: sessionId }).catch(() => {});
      setStatus(tt("You left the classroom.", "آپ نے کلاس روم چھوڑ دیا۔"));
      $("#p12c-join").disabled = false;
      ["#p12c-mute", "#p12c-cam", "#p12c-share", "#p12c-leave"].forEach((s) => { $(s).disabled = true; });
      loadLog();
    }
    $("#p12c-join").addEventListener("click", () => join().catch((e) => setStatus(
      e.name === "NotAllowedError" ? tt("Camera/microphone permission was denied in the browser.", "کیمرہ/مائیک کی اجازت نہیں ملی۔") : e.message)));
    $("#p12c-leave").addEventListener("click", leave);
    window.addEventListener("beforeunload", () => { if (joined && sessionId) rpc("tuvio_classroom_leave", { p_session_id: sessionId }).catch(() => {}); });
    $("#p12c-mute").addEventListener("click", (ev) => {
      const tr = localStream?.getAudioTracks()[0]; if (!tr) return;
      tr.enabled = !tr.enabled; ev.target.textContent = tr.enabled ? tt("Mute", "خاموش") : tt("Unmute", "آواز آن");
    });
    $("#p12c-cam").addEventListener("click", (ev) => {
      const tr = localStream?.getVideoTracks()[0]; if (!tr) return;
      tr.enabled = !tr.enabled; ev.target.textContent = tr.enabled ? tt("Camera off", "کیمرہ بند") : tt("Camera on", "کیمرہ آن");
    });
    $("#p12c-share").addEventListener("click", async () => {
      try {
        if (screenStream) { stopShare(); return; }
        screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const track = screenStream.getVideoTracks()[0];
        track.onended = stopShare;
        for (const { pc } of peers.values()) {
          const sender = pc.getSenders().find((s) => s.track?.kind === "video");
          if (sender) await sender.replaceTrack(track);
        }
        $("#p12c-local").srcObject = screenStream;
      } catch (e) { setStatus(e.message); }
    });
    function stopShare() {
      screenStream?.getTracks().forEach((tr) => tr.stop()); screenStream = null;
      const cam = localStream?.getVideoTracks()[0];
      for (const { pc } of peers.values()) {
        const sender = pc.getSenders().find((s) => s.track?.kind === "video");
        if (sender && cam) sender.replaceTrack(cam).catch(() => {});
      }
      if (localStream) $("#p12c-local").srcObject = localStream;
    }
    $("#p12c-chat-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const text = new FormData(ev.target).get("text")?.toString().trim();
      if (!text) return; ev.target.reset();
      addChat(tt("You", "آپ"), text);
      const others = [info.learner_id, info.tutor_id, info.guardian_id].filter((x) => x && x !== me);
      for (const other of others) await signal(other, "chat", { text, role: info.role_in_class }).catch((e) => setStatus(e.message));
      if (!isGuardian) { // persist to the existing conversation, best-effort
        try {
          const booking = (await api().myBookings(me)).find((b) => b.id === bookingId);
          if (booking) { const conv = await api().conversationForBooking(booking); await api().sendMessage(conv.id, me, text); }
        } catch (e) { /* in-class copy already delivered */ }
      }
    });
  }

  /* ---------- admin ---------- */
  async function mountAdminClassroom(el) {
    if (needLogin(el)) return;
    if (!isAdmin()) { el.innerHTML = `<p class="note amber">${esc(tt("Admin only.", "صرف ایڈمن۔"))}</p>`; return; }
    const status = await rpc("tuvio_classroom_status", {});
    el.innerHTML = `
      ${card(`<h3>${esc(tt("Built-in classroom switch", "کلاس روم سوئچ"))}</h3>
        <p>${esc(tt("Currently", "اس وقت"))}: <b>${status.enabled ? "ON" : "OFF"}</b> ·
           TURN: <b>${esc(status.turn_status)}</b> · ${esc(tt("recording storage", "ریکارڈنگ"))}: <b>${esc(status.recording_storage)}</b></p>
        <p class="note">${esc(tt("Default is OFF. Turning it ON only affects bookings whose provider is the Leresta classroom; Zoom/Google Meet bookings are unchanged. Without a TURN provider, some strict networks cannot connect. Recording is never captured or stored.", "پہلے سے بند ہے۔"))}</p>
        <p><button class="btn btn-primary" id="p12c-toggle" type="button">${esc(status.enabled ? tt("Turn classroom OFF", "بند کریں") : tt("Turn classroom ON", "آن کریں"))}</button>
        <span id="p12c-admin-msg" aria-live="polite"></span></p>`)}
      ${card(`<h3>${esc(tt("TURN relay (setup_required)", "TURN"))}</h3>
        <p>${esc(tt("Paste TURN servers as JSON once a provider account exists, e.g. [{\"urls\":\"turn:turn.example.com:3478\",\"username\":\"…\",\"credential\":\"…\"}]. Empty array clears it back to setup_required. Prefer short-lived/ephemeral credentials: configured credentials are handed to authorised lesson parties inside the join window.", "TURN سرور JSON۔"))}</p>
        <form id="p12c-turn-form"><textarea name="turn" rows="4" style="width:100%" placeholder="[]"></textarea>
        <button class="btn" type="submit">${esc(tt("Save TURN config", "محفوظ کریں"))}</button>
        <span id="p12c-turn-msg" aria-live="polite"></span></form>`)}`;
    el.querySelector("#p12c-toggle").addEventListener("click", async () => {
      try {
        await rpc("tuvio_set_feature_flag", { p_flag: "classroom", p_enabled: !status.enabled });
        mountAdminClassroom(el);
      } catch (e) { el.querySelector("#p12c-admin-msg").textContent = e.message; }
    });
    el.querySelector("#p12c-turn-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      try {
        const parsed = JSON.parse(new FormData(ev.target).get("turn") || "[]");
        const res = await rpc("tuvio_admin_set_classroom_turn", { p_turn_servers: parsed });
        el.querySelector("#p12c-turn-msg").textContent = `TURN: ${res.turn_status}`;
      } catch (e) { el.querySelector("#p12c-turn-msg").textContent = e.message; }
    });
  }

  /* ---------- routes / nav ---------- */
  const P12C = {
    "classroom": [tt("Leresta classroom", "Leresta کلاس روم"),
      tt("Built-in 1-on-1 lesson room for Leresta-provider bookings. Zoom/Google Meet bookings keep their lesson link.", "بلٹ اِن کلاس روم۔"), mountClassroom],
    "admin/classroom": [tt("Classroom settings", "کلاس روم ترتیبات"),
      tt("Admin switch and TURN setup for the built-in classroom. Default off.", "ایڈمن سوئچ۔"), mountAdminClassroom]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P12C).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p12cWrapped) {
    window.TuvioFunctional.__p12cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P12C[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P12C[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  let statusChecked = false, classroomOn = false;
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    const add = (href, label) => {
      if (nav.querySelector(`a[href="/${href}"]`)) return;
      const a = document.createElement("a");
      a.href = "/" + href; a.textContent = label; nav.appendChild(a);
    };
    if (isAdmin()) add("admin/classroom", tt("Classroom settings", "کلاس روم ترتیبات"));
    if (classroomOn && !isAdmin()) add("classroom", tt("Leresta classroom", "Leresta کلاس روم"));
    if (!statusChecked) {
      statusChecked = true;
      rpc("tuvio_classroom_status", {}).then((s) => { classroomOn = !!s.enabled; navAdditions(); }).catch(() => {});
    }
  }
  function tick() { navAdditions(); }
  new MutationObserver(() => { clearTimeout(window.__p12cT); window.__p12cT = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P12C[startPage]) render(false);
  window.LerestaPhase12C = { routes: Object.keys(P12C) };
})();
