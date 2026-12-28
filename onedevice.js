// Queue Up! update 58: each account is open on one device at a time (the app, or one browser).
// Used by index.html and host.html, right after common.js. Inside the iPhone app it does nothing: the app takes care of it.
// Not affected: guests without an account, the party screen, and the host page opened with a password.
(function () {
  if (window.__appAuth || !window.partyAuth || !window.partyAuthReady) return;
  const HOSTPAGE = /host(\.html)?$/.test(location.pathname);
  const get = (s, k) => { try { return s.getItem(k); } catch { return null; } };
  const put = (s, k, v) => { try { v == null ? s.removeItem(k) : s.setItem(k, v); } catch {} };
  let id = get(localStorage, "qu_browser");
  if (!id) { id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`; put(localStorage, "qu_browser", id); }
  let off = false, mine = false, box = null, view = null, busy = false, leaving = false;

  const pwPage = () => HOSTPAGE && (!!get(sessionStorage, "party_host_pw") || /[?&]pw=1/.test(location.search));
  const on = () => !off && !leaving && partyAuth.signedIn() && !pwPage();
  // is this page playing the party's music? null: this page can't know (only the host page plays)
  const sound = () => { if (!HOSTPAGE) return null; try { return !!SPK.p; } catch { return false; } };
  const ask = (mode) => rpc("device_here", { p_device: id, p_kind: "web", p_mode: mode, p_sound: sound() });
  const T = (k, kind) => t(kind === "web" && hasT(k + ".web") ? k + ".web" : k, { x: t("od.the." + (kind || "web")), y: kind === "ipad" ? "iPad" : "iPhone" });

  const CSS = `
#odBox { position: fixed; inset: 0; z-index: 9999; overflow-y: auto; display: flex; padding: 24px; box-sizing: border-box; color: #fff; text-align: center; font-family: Inter, system-ui, -apple-system, sans-serif; line-height: 1.45;
  background: radial-gradient(900px 600px at 80% 10%, #7a4f9a, transparent), radial-gradient(800px 600px at 10% 90%, #4a2f8a, transparent), #1b1236; }
#odBox .in { width: 100%; max-width: 420px; margin: auto; }
#odBox img { width: 84px; height: 84px; border-radius: 20px; }
#odBox h1 { font-size: 32px; font-weight: 800; letter-spacing: -.02em; line-height: 1.15; margin: 22px 0 10px; color: #fff; }
#odBox p { margin: 0; font-size: 17px; color: #ffffffcc; }
#odBox button { display: block; width: 100%; min-height: 54px; height: auto; border-radius: 999px; border: 0; font: 700 17px Inter, system-ui, -apple-system, sans-serif; margin-top: 12px; padding: 12px 18px; cursor: pointer; }
#odBox button.w { background: #fff; color: #1b1236; margin-top: 26px; } #odBox button.g { background: #ffffff24; color: #fff; }
#odBox button.s { background: none; color: #ffffffb3; font-size: 15px; font-weight: 600; min-height: 44px; margin-top: 8px; }
#odBox button:focus-visible { outline: 3px solid #fff; outline-offset: 3px; } #odBox button:disabled { opacity: .55; }
#odBox small { display: block; margin-top: 14px; color: #ffffff99; font-size: 14px; } #odBox .err { margin-top: 14px; color: #ffd0d0; font-size: 15px; font-weight: 600; min-height: 0; }`;

  // what: on (already open somewhere else) | moved (it was open here until now) | speaker (only plays the music) | sound (move the music too?)
  function window_(what, kind) {
    if (view && view.what === what && view.kind === kind) return;
    view = { what, kind }; paint();
  }
  function paint() {
    if (!view) return;
    const { what, kind } = view;
    if (!box) {
      const st = document.createElement("style"); st.textContent = CSS; document.head.append(st);
      box = document.createElement("div"); box.id = "odBox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "odT");
      document.body.append(box); document.documentElement.style.overflow = "hidden";
    }
    const b = (id_, cls, text) => `<button type="button" class="${cls}" data-od="${id_}">${esc(text)}</button>`;
    const app = kind !== "web";
    const h = {
      on: [T("od.on", kind), t("od.on.text"), b("take", "w", t("od.here")) + b("close", "g", T("od.keep", kind)) + `<small>${esc(T("od.note", kind))}</small>` + b("out", "s", t("od.out"))],
      moved: [t(app ? "od.moved.app" : "od.moved.web"), T("od.moved.text", kind), b("close", "w", t("od.close")) + b("take", "g", t("od.here")) + b("out", "s", t("od.out"))],
      speaker: [t("od.spk"), T("od.spk.text", kind), b("take", "w", t("od.here")) + b("stop", "g", t("od.spk.stop"))],
      sound: [t("od.sound"), T("od.sound.text", kind), b("move", "w", t("od.sound.move")) + b("keep", "g", t("od.sound.keep"))],
    }[what];
    box.innerHTML = `<div class="in"><img src="icon-192.png" alt=""><h1 id="odT">${esc(h[0])}</h1><p>${esc(h[1])}</p>${h[2]}<div class="err" role="alert"></div></div>`;
    box.querySelectorAll("[data-od]").forEach((x) => (x.onclick = () => DO[x.dataset.od]()));
    box.querySelector("button").focus({ preventScroll: true });
  }
  const say = (m) => { const e = box && box.querySelector(".err"); if (e) e.textContent = m; };
  const lock = (v) => { busy = v; if (box) box.querySelectorAll("button").forEach((x) => (x.disabled = v)); };

  // this browser lets go: forget the party here (without leaving it: the other device goes on with the same guest pass)
  function letGo() {
    put(localStorage, "party_guest", null); put(sessionStorage, "party_spk", null); put(sessionStorage, "party_host_acct", null);
  }
  function reload(url) { leaving = true; 
    if (url) location.replace(url);
    if (!url || new URL(url, location.href).href.split("#")[0] === location.href.split("#")[0]) location.reload(); }
  let after = null;                                         // what "Use here instead" brought, while the music question is open
  const DO = {
    async take() {
      if (busy) return; lock(true); say("");
      let r = null; try { r = await ask("take"); } catch { lock(false); return say(t("od.fail")); }
      if (r.guest) put(localStorage, "party_guest", JSON.stringify({ id: r.guest.id, name: r.guest.name, code: r.guest.code }));
      put(localStorage, "qu_spot_seen", String(Date.now() / 1000));
      mine = true; after = r.guest || null; lock(false);
      if (r.from) put(sessionStorage, "qu_od_hi", "1");
      if (r.sound) return window_("sound", view.kind);
      // it was playing the music all along: just take the window away, so the sound doesn't stop
      if (view.what === "speaker") { put(sessionStorage, "qu_od_hi", null); view = null; box.remove(); box = null; document.documentElement.style.overflow = ""; return toast(t("od.welcome")); }
      done();
    },
    async move() {
      if (busy) return; lock(true);
      try { await rpc("device_sound", { p_device: id }); } catch { lock(false); return say(t("od.fail")); }
      put(sessionStorage, "party_spk", "1");                 // the host page asks for the tap that starts the sound
      reload("host.html#home");
    },
    keep: () => done(),
    close() { window.close(); setTimeout(() => { if (box) { const p = box.querySelector("p"); if (p) p.textContent = t("od.closed"); const c = box.querySelector('[data-od="close"]'); if (c) c.remove(); } }, 300); },
    async out() { if (busy) return; lock(true); leaving = true; await partyAuth.signOut(); location.replace("index.html"); },
    async stop() { try { spkStop(); } catch {} await check("check"); },
  };
  function done() {
    if (HOSTPAGE) return reload();
    const want = (new URLSearchParams(location.search).get("code") || "").toUpperCase();
    // a link to another party still opens that one
    if (after && (!want || want === String(after.code).toUpperCase())) return reload(`${location.pathname}?code=${encodeURIComponent(after.code)}#party`);
    reload();
  }

  let asking = null;
  async function check(mode) {
    if (!on() || busy || asking) return asking;
    if (view && view.what === "sound") return;               // it's yours, only the question is open
    asking = (async () => {
      let r;
      try { r = await ask(mode); } catch (e) { if (/^Could not find the function/.test(e.code || "")) off = true; return; }   // the SQL of update 58 isn't there yet
      if (!r || busy || leaving || !partyAuth.signedIn()) return;
      if (r.mine) {
        mine = true; put(sessionStorage, "qu_moved", null);
        if (view) return reload();                           // free again (the other device signed out): open the page normally
        if (r.from && mode === "open" && r.guest && !get(localStorage, "party_guest")) { put(localStorage, "party_guest", JSON.stringify({ id: r.guest.id, name: r.guest.name, code: r.guest.code })); put(localStorage, "qu_spot_seen", String(Date.now() / 1000)); }
        return;
      }
      if (r.speaker && sound()) { mine = false; return window_("speaker", r.kind); }
      if (mine || (view && view.what === "speaker")) {       // it was open here a moment ago: close everything and say where it went
        letGo(); put(sessionStorage, "qu_moved", "1"); return reload();
      }
      letGo();
      window_(get(sessionStorage, "qu_moved") ? "moved" : "on", r.kind);
    })().finally(() => (asking = null));
    return asking;
  }

  // the page waits for the answer before it opens your party (at most 4 seconds, so a slow connection doesn't stop it)
  const ready = window.partyAuthReady;
  window.partyAuthReady = ready.then(async () => {
    if (!on()) return;
    let late = false;
    await Promise.race([check("open"), new Promise((r) => setTimeout(() => { late = true; r(); }, 4000))]);
    if (!late && view) await new Promise(() => {});           // the window is up: the page under it stays closed
    if (get(sessionStorage, "qu_od_hi")) { put(sessionStorage, "qu_od_hi", null); setTimeout(() => toast(t("od.welcome")), 400); }
  });
  ready.then(() => { setInterval(() => check("check"), 5000); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check("check"); });
  document.addEventListener("langchange", paint);
  // nothing under the window reacts to taps or keys (the host page starts the music on the first tap)
  for (const ev of ["pointerdown", "keydown"]) addEventListener(ev, (e) => {
    if (!view) return;
    if (ev === "keydown" && (e.key === "Tab" || box.contains(e.target))) { if (e.key === "Tab") trap(e); return; }
    e.stopImmediatePropagation();
  }, true);
  function trap(e) {
    const l = [...box.querySelectorAll("button:not(:disabled)")], i = l.indexOf(document.activeElement); if (!l.length) return;
    e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus();
  }
  window.oneDevice = {
    out: async () => { if (off || pwPage()) return; try { await Promise.race([rpc("device_out", { p_device: id }), new Promise((r) => setTimeout(r, 2000))]); } catch {} },
  };
})();
