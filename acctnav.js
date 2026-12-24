// Update 45: the account menu for signed-in people on the website (never inside the iPhone app).
// Phone: two lines in the top left turn into an X and the menu slides down from the top, like Apple's mobile store.
//        Host › slides sideways into the host's sections.
// Computer: the same words in a thin bar across the top. Host opens the host page, with its sections down the left.
// Used by index.html (go = a function that opens a page in place) and host.html (links back to index.html).
(function () {
  const CSS = `
#anBar { position: fixed; left: 0; right: 0; top: 0; z-index: 60; height: calc(52px + env(safe-area-inset-top)); padding: env(safe-area-inset-top) 18px 0;
  display: flex; align-items: center; gap: 12px; color: #fff; background: rgba(16,11,24,.55); -webkit-backdrop-filter: blur(22px) saturate(1.5); backdrop-filter: blur(22px) saturate(1.5);
  border-bottom: 1px solid rgba(255,255,255,.08); font-family: inherit; }
.anright { margin-left: auto; display: flex; align-items: center; }
#anBar button, #anMenu button { font-family: inherit; min-height: 0; height: auto; }   /* update 46: the host page's button rule made the circle a pill */
#anBurg { width: 40px; height: 40px !important; margin-left: -9px; border: 0; background: none; position: relative; cursor: pointer; flex: none; padding: 0; color: #fff; }
#anBurg i { position: absolute; left: 10px; right: 10px; height: 2px; border-radius: 2px; background: currentColor; transition: transform .35s cubic-bezier(.4,0,.2,1), top .35s cubic-bezier(.4,0,.2,1); }
#anBurg i:first-child { top: 15px; } #anBurg i:last-child { top: 23px; }
body.anopen #anBurg i:first-child { top: 19px; transform: rotate(45deg); }
body.anopen #anBurg i:last-child { top: 19px; transform: rotate(-45deg); }
#anLogo { font-weight: 800; font-size: 16px; color: #fff; text-decoration: none; flex: none; }
#anItems { flex: 1; display: none; justify-content: center; gap: 30px; }
#anItems a { color: rgba(255,255,255,.75); text-decoration: none; font-size: 14px; font-weight: 600; padding: 6px 0; }
#anItems a:hover { color: #fff; } #anItems a[aria-current="page"] { color: #fff; font-weight: 800; }
#anAv { margin-left: auto; width: 30px; height: 30px !important; min-height: 0 !important; line-height: 30px; aspect-ratio: 1; border-radius: 99px; border: 0; background: #a78bf0; color: #fff; font-weight: 800; font-size: 13px; cursor: pointer; flex: none; padding: 0; }
#anMenu { position: fixed; inset: 0; z-index: 59; background: rgba(16,11,24,.9); -webkit-backdrop-filter: blur(30px) saturate(1.4); backdrop-filter: blur(30px) saturate(1.4);
  color: #fff; overflow: hidden; transform: translateY(-100%); visibility: hidden; transition: transform .5s cubic-bezier(.32,.72,0,1), visibility 0s linear .5s; }
body.anopen #anMenu { transform: none; visibility: visible; transition: transform .5s cubic-bezier(.32,.72,0,1), visibility 0s; }
#anMenu .anlv { position: absolute; inset: 0; padding: calc(78px + env(safe-area-inset-top)) 30px 30px; overflow-y: auto; transition: transform .4s cubic-bezier(.32,.72,0,1), opacity .3s; }
#anMenu .anlv2 { transform: translateX(100%); opacity: 0; }
#anMenu.lv2 .anlv1 { transform: translateX(-30%); opacity: 0; pointer-events: none; }
#anMenu.lv2 .anlv2 { transform: none; opacity: 1; }
#anMenu a, #anMenu .anbig { display: flex; justify-content: space-between; align-items: center; width: 100%; border: 0; background: none; color: #fff; text-decoration: none;
  font-family: inherit; font-weight: 700; font-size: 27px; line-height: 1.2; padding: 9px 0; text-align: left; cursor: pointer;
  opacity: 0; transform: translateY(-8px); transition: opacity .3s, transform .3s; }
body.anopen #anMenu a, body.anopen #anMenu .anbig { opacity: 1; transform: none; }
#anMenu .anlv2 a { font-size: 23px; }
#anMenu a.anend { color: #ffa6a6; font-size: 19px; margin-top: 8px; }
#anMenu .anback { font-size: 16px; font-weight: 600; color: rgba(255,255,255,.85); padding: 4px 0 10px; }
#anMenu .anhosttitle { font-size: 30px; font-weight: 800; margin: 4px 0 2px; }
#anMenu .anhostsub { font-size: 14px; color: rgba(255,255,255,.6); margin-bottom: 14px; }
#anMenu .ansep { height: 1px; background: rgba(255,255,255,.14); margin: 18px 0 12px; }
#anMenu .ansmall { font-size: 15px; color: rgba(255,255,255,.65); padding: 6px 0; }
#anMenu .ansmall b { color: #fff; font-weight: 600; }
#anMenu .anout { border: 0; background: none; color: rgba(255,255,255,.85); font-family: inherit; font-weight: 600; font-size: 16px; padding: 6px 0; cursor: pointer; }
#anMenu .anlang { display: flex; padding: 3px; border-radius: 99px; background: rgba(255,255,255,.12); width: 210px; margin-top: 12px; }
#anMenu .anlang button { flex: 1; border: 0; border-radius: 99px; background: none; color: #fff; font-family: inherit; font-weight: 700; font-size: 14px; padding: 8px 0; cursor: pointer; }
#anMenu .anlang button[aria-pressed="true"] { background: #fff; color: #1a1024; }
@media (min-width: 821px) {
  #anBurg { display: none; } #anItems { display: flex; } #anMenu { display: none; }
  #anBar { padding-left: 28px; padding-right: 28px; } #anLogo { width: 150px; } #anAv { margin-left: 0; } .anright { width: 150px; display: flex; justify-content: flex-end; }
}
@media (prefers-reduced-motion: reduce) { #anMenu, #anMenu .anlv, #anBurg i, #anMenu a { transition: none !important; } }
`;
  const T = (k, v) => (typeof t === "function" ? t(k, v) : k);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let opts = null, st = { hosting: false, main: false, inParty: false, party: "", current: "home" };

  function items() {
    const list = [["home", "an.home"]];
    if (st.inParty) list.push(["party", "an.party"]);
    list.push(["library", "an.library"], ["history", "an.history"], ["settings", "an.settings"]);
    if (st.hosting) list.push(["host", "an.host"]);
    return list;
  }
  const HOST = () => [["home", "an.music"], ["invite", "h.nav.invite"], ["guests", "h.guests"], ["speakers", "an.speakers"], ["tv", "h.tv"],
                      ["settings", "h.settings"], ...(st.main ? [["server", "h.nav.server"]] : [])];
  const hrefFor = (k) => (opts.page === "host" ? `index.html#${k}` : `#${k}`);
  const hostHref = (sec) => (opts.page === "host" ? `#${sec}` : `host.html#${sec}`);

  function paint() {
    if (!opts) return;
    const bar = document.getElementById("anBar"), menu = document.getElementById("anMenu");
    const name = (window.partyAuth && partyAuth.firstName()) || "";
    // update 47: your profile photo (the same one the app uses) in the circle
    const pic = window.partyAuth && partyAuth.photo ? partyAuth.photo() : "";
    const av = document.getElementById("anAv");
    av.textContent = pic ? "" : (name[0] || "?").toUpperCase();
    av.style.background = pic ? `#a78bf0 url("${pic.replace(/"/g, "%22")}") center / cover` : "";
    document.getElementById("anAv").setAttribute("aria-label", T("an.settings"));
    document.getElementById("anBurg").setAttribute("aria-label", T(document.body.classList.contains("anopen") ? "an.close" : "an.menu"));
    document.getElementById("anItems").innerHTML = items().map(([k, l]) =>
      `<a href="${k === "host" ? (opts.page === "host" ? "#home" : "host.html") : hrefFor(k)}" data-an="${k}"${st.current === k ? ' aria-current="page"' : ""}>${esc(T(l))}</a>`).join("");
    const lang = typeof LANG === "string" ? LANG : "en";
    menu.querySelector(".anlv1").innerHTML = items().map(([k, l]) => k === "host"
        ? `<button type="button" class="anbig" data-anhost="1">${esc(T(l))}<span style="opacity:.55;font-size:24px" aria-hidden="true">›</span></button>`
        : `<a href="${hrefFor(k)}" data-an="${k}">${esc(T(l))}</a>`).join("")
      + `<div class="ansep"></div><div class="ansmall">${esc(T("acct.as"))} <b>${esc(name)}</b></div>
         <button type="button" class="anout">${esc(T("acct.out"))}</button>
         <div class="anlang" role="group" aria-label="${esc(T("lang.label"))}"><button type="button" data-anlang="en" aria-pressed="${lang === "en"}">English</button><button type="button" data-anlang="es" aria-pressed="${lang === "es"}">Español</button></div>`;
    menu.querySelector(".anlv2").innerHTML = `<button type="button" class="anbig anback" data-anback="1">‹ ${esc(T("an.back"))}</button>
      <div class="anhosttitle">${esc(T("an.host"))}</div>${st.party ? `<div class="anhostsub">${esc(st.party)}</div>` : ""}`
      + HOST().map(([k, l]) => `<a href="${hostHref(k)}" data-anh="${k}">${esc(T(l))}</a>`).join("")
      + `<a href="${hostHref("end")}" class="anend" data-anh="end">${esc(T("h.nav.end"))}</a>`;
    // staggered fade-in, like Apple's menu
    menu.querySelectorAll(".anlv a, .anlv .anbig").forEach((el, i) => (el.style.transitionDelay = `${0.08 + i * 0.025}s`));
    bind();
  }
  function setOpen(on) {
    document.body.classList.toggle("anopen", on);
    if (!on) setTimeout(() => document.getElementById("anMenu").classList.remove("lv2"), 400);
    document.getElementById("anBurg").setAttribute("aria-expanded", String(on));
    document.getElementById("anBurg").setAttribute("aria-label", T(on ? "an.close" : "an.menu"));
    document.documentElement.style.overflow = on ? "hidden" : "";
  }
  function bind() {
    document.querySelectorAll("#anBar [data-an], #anMenu [data-an]").forEach((a) => (a.onclick = (e) => {
      const k = a.dataset.an;
      if (k === "host") return;                                   // a plain link to the host page
      if (opts.page === "index" && opts.go) { e.preventDefault(); setOpen(false); opts.go(k); }
    }));
    document.querySelectorAll("#anMenu [data-anh]").forEach((a) => (a.onclick = () => setOpen(false)));
    const h = document.querySelector("#anMenu [data-anhost]"); if (h) h.onclick = () => document.getElementById("anMenu").classList.add("lv2");
    const b = document.querySelector("#anMenu [data-anback]"); if (b) b.onclick = () => document.getElementById("anMenu").classList.remove("lv2");
    const o = document.querySelector("#anMenu .anout"); if (o) o.onclick = async () => { setOpen(false); await partyAuth.signOut(); if (opts.onSignOut) opts.onSignOut(); };
    document.querySelectorAll("#anMenu [data-anlang]").forEach((x) => (x.onclick = () => { if (typeof setLang === "function") setLang(x.dataset.anlang); }));
  }
  window.acctNav = {
    mount(o) {
      opts = o;
      if (document.getElementById("anBar")) return paint();
      const style = document.createElement("style"); style.textContent = CSS; document.head.appendChild(style);
      const bar = document.createElement("header"); bar.id = "anBar";
      bar.innerHTML = `<button type="button" id="anBurg" aria-expanded="false" aria-controls="anMenu"><i></i><i></i></button>
        <a id="anLogo" href="${hrefFor("home")}" data-an="home">Queue Up!</a><nav id="anItems"></nav><div class="anright"><button type="button" id="anAv"></button></div>`;
      const menu = document.createElement("div"); menu.id = "anMenu";
      menu.innerHTML = `<div class="anlv anlv1"></div><div class="anlv anlv2"></div>`;
      document.body.prepend(menu); document.body.prepend(bar);
      document.body.classList.add("hasan");
      document.getElementById("anBurg").onclick = () => setOpen(!document.body.classList.contains("anopen"));
      document.getElementById("anAv").onclick = () => { if (opts.page === "index" && opts.go) { setOpen(false); opts.go("settings"); } else location.href = "index.html#settings"; };
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.body.classList.contains("anopen")) setOpen(false); });
      document.addEventListener("langchange", paint);
      document.addEventListener("authchange", paint);
      paint();
    },
    set(s) { Object.assign(st, s); paint(); },
    unmount() {
      ["anBar", "anMenu"].forEach((id) => document.getElementById(id)?.remove());
      document.body.classList.remove("hasan", "anopen"); document.documentElement.style.overflow = "";
      opts = null;
    },
    close() { setOpen(false); },
  };
})();
