"use strict";
/* Phase 17C (2026-12-17): referral promo-credit reward status +
   tutor/institute review responses (migration 0063, rows 115/65).
   Honesty rules, enforced server-side and repeated here:
   - referral reward is PROMO credits only (spendable on Leresta,
     never withdrawable as cash, no money moves, payments OFF);
   - while the admin program is disabled, no reward is promised --
     referrals are recorded only;
   - one public response per review; hidden/flagged review or
     response never renders (server tuvio_public_reviews masks it).
   Leresta is an independent marketplace; HAMNA separate/unlinked. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined" && window.TuvioFunctional?.state) || {};
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" }) : ""; } catch { return String(iso || ""); } };

  function eventLabel(ev) {
    return ev === "verified_signup"
      ? tt("after the new account's email is verified", "نئے اکاؤنٹ کی ای میل تصدیق کے بعد")
      : tt("after their first completed lesson (not a trial, and not with the referrer as tutor)",
           "ان کے پہلے مکمل سبق کے بعد (آزمائشی سبق نہیں، اور حوالہ دینے والا استاد نہ ہو)");
  }

  /* Pure renderers (node-testable). */
  function referralCardHtml(mine) {
    const p = mine?.program || {};
    const claims = mine?.claims || [];
    const credited = claims.filter((c) => c.status === "credited").length;
    const head = `<h3>${esc(tt("Referral rewards", "حوالہ انعامات"))}</h3>`;
    if (!p.enabled) {
      return `<article class="card" id="p17c-referral" style="margin-top:16px">${head}
        <p>${esc(tt("Referral rewards are not switched on yet. Referrals are recorded only and no reward is promised. When an admin switches the program on, rewards will be promo credits only — spendable on Leresta, never withdrawable as cash.",
          "حوالہ انعامات ابھی آن نہیں ہیں۔ حوالے صرف درج ہوتے ہیں اور کوئی انعام وعدہ نہیں۔ جب منتظم پروگرام آن کرے گا تو انعام صرف پرومو کریڈٹ ہوگا — Leresta پر خرچ ہو سکے گا، نقد نہیں نکلے گا۔"))}</p>
        <p class="fn-meta">${esc(tt("People who joined with your code", "آپ کے کوڈ سے شامل لوگ"))}: ${claims.length}</p>
      </article>`;
    }
    const my = mine?.my_claim;
    return `<article class="card" id="p17c-referral" style="margin-top:16px">${head}
      <p>${esc(tt(`You get ${p.referrer_credits} promo credits and the person who joins gets ${p.referee_credits} promo credits, ${eventLabel(p.qualifying_event)}. Promo credits can be spent on Leresta and can never be withdrawn as cash. Limits: ${p.monthly_cap_per_referrer} rewarded referrals per 30 days, ${p.lifetime_cap_per_referrer} in total. You cannot refer yourself, and one referral is recorded per account.`,
        `آپ کو ${p.referrer_credits} پرومو کریڈٹ اور شامل ہونے والے کو ${p.referee_credits} پرومو کریڈٹ ملیں گے۔ پرومو کریڈٹ Leresta پر خرچ ہو سکتا ہے، نقد کبھی نہیں نکل سکتا۔`))}</p>
      <p class="fn-meta">${esc(tt("Your promo credits", "آپ کے پرومو کریڈٹ"))}: <b>${esc(mine?.promo_credits ?? 0)}</b>
        · ${esc(tt("Rewarded referrals", "انعام یافتہ حوالے"))}: ${credited}/${claims.length}</p>
      ${my ? `<p class="fn-meta">${esc(tt("Your own referral", "آپ کا اپنا حوالہ"))}: ${esc(my.status)}${my.credited_at ? " · " + esc(when(my.credited_at)) : ""}</p>` : ""}
      ${claims.map((c) => `<p class="fn-meta">${esc(when(c.created_at))} · ${esc(c.status)}${c.status === "credited" ? ` · +${esc(c.referrer_credits ?? 0)}` : ""}</p>`).join("")}
      <p style="margin-top:12px"><button class="btn btn-ghost" type="button" data-p17c-check>${esc(tt("Check my referral reward", "میرا حوالہ انعام جانچیں"))}</button></p>
      <div data-p17c-status aria-live="polite"></div>
    </article>`;
  }

  function publicReviewsHtml(rows, signedIn) {
    if (!rows?.length) return `<p>${esc(tt("No reviews yet. A review is only possible after a completed booking.",
      "ابھی کوئی رائے نہیں۔ رائے صرف مکمل بکنگ کے بعد ممکن ہے۔"))}</p>`;
    return rows.map((r) => `<div style="margin-bottom:12px">
      <p><b>${esc(r.rating)} / 5</b> — ${esc(r.body || "")}
        <span class="fn-meta">${esc(when(r.created_at))}${r.edited_at ? " · " + esc(tt("edited", "ترمیم شدہ")) : ""}</span></p>
      ${r.response_text ? `<p class="note"><b>${esc(tt("Tutor / institute reply:", "استاد / ادارے کا جواب:"))}</b>
        ${esc(r.response_text)} <span class="fn-meta">${esc(when(r.response_at))}${r.response_edited_at ? " · " + esc(tt("edited", "ترمیم شدہ")) : ""}</span></p>
        ${signedIn ? `<button class="btn btn-ghost btn-sm" type="button" data-p17c-report="${esc(r.id)}">${esc(tt("Report this reply", "اس جواب کی شکایت کریں"))}</button>` : ""}` : ""}
    </div>`).join("");
  }

  async function mountReferralCard(main) {
    if (!state().user || main.querySelector("#p17c-referral")) return;
    const holder = document.createElement("div");
    holder.innerHTML = `<article class="card" id="p17c-referral" style="margin-top:16px"><p class="fn-meta">${esc(tt("Loading referral rewards…", "حوالہ انعامات لوڈ ہو رہے ہیں…"))}</p></article>`;
    main.appendChild(holder.firstElementChild);
    try {
      const mine = await rpc("tuvio_my_referrals");
      const tmp = document.createElement("div");
      tmp.innerHTML = referralCardHtml(mine);
      main.querySelector("#p17c-referral")?.replaceWith(tmp.firstElementChild);
      main.querySelector("[data-p17c-check]")?.addEventListener("click", async (ev) => {
        ev.target.disabled = true;
        const s = main.querySelector("[data-p17c-status]");
        try {
          const out = await rpc("tuvio_process_my_referral");
          const done = (out?.results || []).some((x) => x.status === "credited");
          if (s) s.innerHTML = `<p class="note">${esc(done
            ? tt("Reward credited as promo credits.", "انعام پرومو کریڈٹ کے طور پر مل گیا۔")
            : tt("Not qualifying yet — the reward follows the qualifying event above.", "ابھی اہل نہیں — انعام اوپر والے واقعے کے بعد ملے گا۔"))}</p>`;
          main.querySelector("#p17c-referral")?.remove();
          await mountReferralCard(main);
        } catch (e) {
          if (s) s.innerHTML = `<p class="note">${esc(e.message || e)}</p>`;
          ev.target.disabled = false;
        }
      });
    } catch { main.querySelector("#p17c-referral")?.remove(); }
  }

  let reviewsKey = "";
  async function mountPublicReviews() {
    const m = location.pathname.match(/\/tutors\/([^/]+)/)
      || location.hash.match(/tutor[s]?\/([^/?#]+)/);
    if (!m) return;
    const key = decodeURIComponent(m[1]);
    const card = [...document.querySelectorAll(".list-card")]
      .find((el) => /^(Reviews|رائے)$/.test(el.querySelector("h3")?.textContent.trim() || ""));
    if (!card || card.dataset.p17cKey === key) return;
    card.dataset.p17cKey = key;
    try {
      let tutorId = /^[0-9a-f-]{36}$/i.test(key) ? key : null;
      if (!tutorId) {
        const rows = unwrap(await db().from("tuvio_public_tutors")
          .select("user_id").or(`slug.eq.${key},public_id.eq.${key}`).limit(1)) || [];
        tutorId = rows[0]?.user_id || null;
      }
      if (!tutorId) return;
      const rows = await rpc("tuvio_public_reviews", { p_tutor_id: tutorId, p_limit: 20 });
      const h3 = card.querySelector("h3");
      card.innerHTML = "";
      if (h3) card.appendChild(h3);
      const div = document.createElement("div");
      div.innerHTML = publicReviewsHtml(rows, !!state().user);
      card.appendChild(div);
      card.querySelectorAll("[data-p17c-report]").forEach((b) =>
        b.addEventListener("click", async () => {
          const reason = prompt(tt("Why are you reporting this reply?", "اس جواب کی شکایت کیوں کر رہے ہیں؟"));
          if (!reason || reason.trim().length < 5) return;
          b.disabled = true;
          try {
            await rpc("tuvio_report_review_response",
              { p_review_id: b.dataset.p17cReport, p_reason: reason.trim() });
            b.textContent = tt("Reported — admin will check", "شکایت درج — منتظم جانچے گا");
          } catch (e) { b.disabled = false; b.textContent = e.message || "Failed"; }
        }));
    } catch { /* keep the existing reviews card untouched on failure */ }
  }

  function tick() {
    const main = document.querySelector("#fn-main");
    const onReferrals = /referrals/.test(location.pathname + location.hash);
    if (main && onReferrals && main.querySelector(".card")) mountReferralCard(main);
    mountPublicReviews();
  }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p17cT);
      window.__p17cT = setTimeout(tick, 180);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 400); setTimeout(tick, 1500);
  }
  const api = { referralCardHtml, publicReviewsHtml, eventLabel,
    rpcs: ["tuvio_my_referrals", "tuvio_process_my_referral",
           "tuvio_public_reviews", "tuvio_report_review_response"] };
  if (typeof window !== "undefined") window.LerestaPhase17C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
