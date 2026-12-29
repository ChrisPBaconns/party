// Queue Up! update 66: sign up and sign in with an email and a password, for people who don't want to use Google or Apple.
// The email is confirmed first with a code, and only then they make the password. "Forgot your password?" uses a code too.
// Used by index.html and host.html: emailSign.open().
(function () {
  if (!window.partyAuth || window.__appAuth) { window.emailSign = { open() {} }; return; }
  const CSS = `
#esBox { position: fixed; inset: 0; z-index: 9990; overflow-y: auto; display: flex; padding: 20px; box-sizing: border-box; background: #0b0713cc; -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); font-family: Inter, system-ui, -apple-system, sans-serif; line-height: 1.45; }
#esBox form { position: relative; width: 100%; max-width: 400px; margin: auto; box-sizing: border-box; padding: 34px 24px 24px; border-radius: 28px; color: #fff; text-align: center;
  background: radial-gradient(420px 320px at 90% 0%, #7a4f9a, transparent), radial-gradient(420px 320px at 0% 100%, #4a2f8a, transparent), #1b1236; border: 1px solid #ffffff26; }
#esBox h2 { margin: 0 0 8px; font-size: 26px; font-weight: 800; letter-spacing: -.02em; line-height: 1.15; color: #fff; padding: 0 34px; text-transform: none; text-wrap: balance; }
#esBox p { margin: 0 0 16px; font-size: 16px; color: #ffffffcc; overflow-wrap: anywhere; } #esBox p b { color: #fff; }
#esBox input { display: block; width: 100%; height: 52px; box-sizing: border-box; margin: 0 0 10px; padding: 0 16px; border-radius: 16px; border: 1.5px solid #ffffff40; background: #ffffff1c; color: #fff; font: 500 17px Inter, system-ui, -apple-system, sans-serif; text-align: left; }
#esBox input::placeholder { color: #ffffff80; } #esBox input:focus { outline: 0; border-color: #fff; }
#esBox input.code { height: 64px; text-align: center; font-size: 32px; font-weight: 800; letter-spacing: .3em; padding: 0 0 0 .3em; font-variant-numeric: tabular-nums; }
#esBox button { font: 700 17px Inter, system-ui, -apple-system, sans-serif; cursor: pointer; }
#esBox .go { display: block; width: 100%; height: 54px; margin-top: 14px; border: 0; border-radius: 999px; background: #fff; color: #1b1236; }
#esBox .lk { display: block; width: 100%; height: auto; min-height: 44px; margin-top: 6px; padding: 8px; border: 0; background: none; color: #fff; font-size: 15px; }
#esBox .x { position: absolute; top: 12px; right: 12px; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 99px; background: #ffffff24; color: #fff; font-size: 16px; }
#esBox button:disabled { opacity: .5; cursor: default; } #esBox button:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
#esBox .er { min-height: 0; margin: 4px 0 0; font-size: 15px; font-weight: 600; color: #ffc9c9; } #esBox .er:empty { display: none; }`;
  let box = null, step = "email", email = "", got = null, forgot = false, again = 0, busy = false, tick = null, back = null;
  const h = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const el = (s) => box.querySelector(s);

  function why(e, at) {
    const w = String(e.why || "");
    if (/rate_limit/.test(w) || e.status === 429) return t("es.e.wait");
    if (at === "code") return e.status && e.status < 500 ? t("es.e.code") : t("es.e.net");
    if (at === "signin") return e.status === 400 ? t("es.e.wrong") : t("es.e.net");
    if (at === "pass") return /weak/.test(w) || e.status === 422 ? t("es.e.weak") : /session|jwt/.test(w) || e.status === 401 || e.status === 403 ? t("es.e.again") : t("es.e.net");
    if (/validation|email_address_invalid/.test(w)) return t("es.e.email");
    return e.status ? t("es.e.send") : t("es.e.net");
  }
  const EMAIL = () => `<input name="email" type="email" autocomplete="username email" inputmode="email" autocapitalize="none" spellcheck="false" required maxlength="120" placeholder="${h(t("es.ph.email"))}" aria-label="${h(t("es.ph.email"))}" value="${h(email)}">`;
  const PASS = (n, k, a) => `<input name="${n}" type="password" autocomplete="${a}" required ${a === "new-password" ? 'minlength="8"' : ""} maxlength="72" placeholder="${h(t(k))}" aria-label="${h(t(k))}">`;
  function paint(keep) {
    const S = {
      email: [t(forgot ? "es.forgot.t" : "es.email.t"), h(t(forgot ? "es.forgot.p" : "es.email.p")), EMAIL(), t("es.send"), forgot ? "" : `<button type="button" class="lk" data-to="signin">${h(t("es.have"))}</button>`],
      code: [t("es.code.t"), `${h(t("es.code.p"))}<br><b>${h(email)}</b>`, `<input name="code" class="code" inputmode="numeric" autocomplete="one-time-code" required maxlength="6" pattern="[0-9]{6}" aria-label="${h(t("es.code.t"))}">`, t("es.next"),
        `<button type="button" class="lk" data-again></button><button type="button" class="lk" data-to="email">${h(t("es.other"))}</button>`],
      pass: [t(forgot ? "es.pass.new" : "es.pass.t"), h(t("es.pass.p")), `<input type="hidden" name="username" autocomplete="username" value="${h(email)}">${PASS("p1", "es.ph.pass", "new-password")}${PASS("p2", "es.ph.pass2", "new-password")}`, t(forgot ? "es.save" : "es.make"), ""],
      signin: [t("es.in.t"), h(t("es.in.p")), EMAIL() + PASS("p1", "es.ph.pass", "current-password"), t("es.in"), `<button type="button" class="lk" data-to="forgot">${h(t("es.forgot"))}</button><button type="button" class="lk" data-to="email">${h(t("es.new"))}</button>`],
    }[step];
    const old = keep ? [...box.querySelectorAll("input")].map((i) => i.value) : [];
    el("form").innerHTML = `<button type="button" class="x" aria-label="${h(t("close"))}">✕</button><h2 id="esT">${h(S[0])}</h2><p>${S[1]}</p>${S[2]}<div class="er" role="alert"></div><button class="go">${h(S[3])}</button>${S[4]}`;
    if (keep) box.querySelectorAll("input").forEach((i, n) => { if (old[n] != null) i.value = old[n]; });
    el(".x").onclick = close;
    box.querySelectorAll("[data-to]").forEach((b) => (b.onclick = () => {
      const m = el('input[name="email"]'); if (m) email = m.value.trim();
      forgot = b.dataset.to === "forgot"; go(forgot ? "email" : b.dataset.to);
    }));
    const c = el(".code");
    if (c) c.oninput = () => { c.value = c.value.replace(/\D/g, "").slice(0, 6); if (c.value.length === 6) el("form").requestSubmit(); };
    const a = el("[data-again]"); if (a) { a.onclick = () => send(true); countdown(); }
    const f = [...box.querySelectorAll("input:not([type=hidden])")]; (f.find((i) => !i.value) || f[0]).focus();
  }
  function countdown() {
    clearInterval(tick);
    const show = () => {
      const a = box && el("[data-again]"); if (!a) return clearInterval(tick);
      const s = Math.ceil((again - Date.now()) / 1000);
      a.disabled = s > 0; a.textContent = s > 0 ? t("es.again.in", { t: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` }) : t("es.again");
    };
    show(); tick = setInterval(show, 500);
  }
  function go(s) { step = s; paint(); }
  const say = (m) => { if (box) el(".er").textContent = m; };
  async function work(at, fn) {
    if (busy) return; busy = true; say(""); const mine = box; el(".go").disabled = true;
    try { await fn(); } catch (e) { if (box === mine) { say(why(e, at)); if (at === "code") { el(".code").value = ""; el(".code").focus(); } } }
    busy = false; if (box && el(".go")) el(".go").disabled = false;
  }
  const send = (more) => work("email", async () => {
    const mine = box;
    await partyAuth.emailCode(email); again = Date.now() + 60000;
    if (box !== mine) return;
    if (more) { countdown(); el(".code").focus(); } else go("code");
  });
  // signed in: the page opens again, like after Google or Apple
  function done(d) { try { sessionStorage.setItem("qu_just_in", "1"); } catch {} partyAuth.keep(d); location.reload(); }
  function submit(e) {
    e.preventDefault();
    const v = (n) => el(`input[name="${n}"]`).value;
    if (step === "email") { email = v("email").trim().toLowerCase(); if (again > Date.now() && send.to === email) return go("code"); send.to = email; return send(); }
    if (step === "code") return work("code", async () => {
      const mine = box, d = await partyAuth.emailVerify(email, v("code"));
      if (box !== mine) return;
      got = d;
      if (!forgot && ((d.user || {}).user_metadata || {}).has_password) return done(d);      // they already had a password
      go("pass");
    });
    if (step === "pass") {
      if (v("p1").length < 8) return say(t("es.pass.p"));
      if (v("p1") !== v("p2")) return say(t("es.e.same"));
      return work("pass", async () => done(await partyAuth.emailPassword(got, v("p1"))));
    }
    email = v("email").trim().toLowerCase();
    return work("signin", async () => done(await partyAuth.emailSignIn(email, v("p1"))));
  }
  function close() { clearInterval(tick); if (box) box.remove(); box = null; got = null; busy = false; if (back && back.focus) back.focus(); }
  window.emailSign = { open() {
    if (box) return;
    if (!document.getElementById("esCss")) { const s = document.createElement("style"); s.id = "esCss"; s.textContent = CSS; document.head.append(s); }
    back = document.activeElement; step = "email"; forgot = false; got = null;
    box = document.createElement("div"); box.id = "esBox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "esT");
    box.innerHTML = "<form novalidate></form>"; document.body.append(box);
    el("form").onsubmit = (e) => { const bad = [...box.querySelectorAll("input")].find((i) => !i.checkValidity()); if (bad) { e.preventDefault(); say(t(bad.name === "email" ? "es.e.email" : bad.name === "code" ? "es.e.digits" : bad.value ? "es.pass.p" : "es.e.pass")); bad.focus(); return; } submit(e); };
    box.onkeydown = (e) => {
      if (e.key !== "Tab") return;
      const f = [...box.querySelectorAll("input:not([type=hidden]), button:not(:disabled)")], a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    paint();
  } };
  document.addEventListener("keydown", (e) => { if (box && e.key === "Escape") close(); });
  document.addEventListener("langchange", () => { if (box) paint(true); });
})();
