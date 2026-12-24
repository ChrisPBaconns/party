// Update 49: App colors. The main host picks one color scheme in the Server tab and everyone gets it
// (website, host page, TV, and the iPhone app). Only colors change. "original" = the colors from before.
// The party player and the TV keep the album cover's colors as their background.
(function () {
  const THEMES = {
    original: null,   // no overrides: every page keeps its own original colors
    velvet:   { g: ["#4f46e5", "#7c3aed", "#be5a8c", "#d4935a", "#5b5bd6"], ink: "#0d0b16", hype: "#e0679b", hype2: "#e8a15a", live: "#e0679b", liveOn: "#ffffff", on: "#c2569a" },
    nocturne: { g: ["#2563eb", "#6d5bd0", "#2a9d8f", "#3b4fd8", "#4c6ef5"], ink: "#070b16", hype: "#8b7cf6", hype2: "#b197fc", live: "#2a9d8f", liveOn: "#ffffff", on: "#6d5bd0" },
    ember:    { g: ["#1e40af", "#c2410c", "#9d5c8f", "#d9774a", "#3b5bdb"], ink: "#0a0c16", hype: "#e8743b", hype2: "#d9486a", live: "#e8743b", liveOn: "#ffffff", on: "#d9603f" },
    jewel:    { g: ["#1d4ed8", "#7e22ce", "#0f766e", "#9333ea", "#4338ca"], ink: "#080a14", hype: "#a855f7", hype2: "#e05a9a", live: "#0f766e", liveOn: "#ffffff", on: "#9333ea" },
  };
  const KEY = "qu_theme";
  const root = document.documentElement;
  function apply(name) {
    if (!(name in THEMES)) name = "velvet";
    const t = THEMES[name];
    root.dataset.theme = name;
    const vars = ["--g1", "--g2", "--g3", "--g4", "--g5", "--ink", "--hype", "--hype2", "--hypebg", "--live", "--live-on", "--accent2"];
    if (!t) { vars.forEach((v) => root.style.removeProperty(v)); }
    else {
      t.g.forEach((c, i) => root.style.setProperty(`--g${i + 1}`, c));
      root.style.setProperty("--ink", t.ink);
      root.style.setProperty("--hype", t.hype);
      root.style.setProperty("--hype2", t.hype2);
      root.style.setProperty("--hypebg", `linear-gradient(90deg, ${t.hype}, ${t.hype2})`);
      root.style.setProperty("--live", t.live);
      root.style.setProperty("--live-on", t.liveOn);
      root.style.setProperty("--accent2", t.on);
    }
    document.dispatchEvent(new CustomEvent("themechange", { detail: name }));
  }
  let now = "velvet";
  try { now = localStorage.getItem(KEY) || "velvet"; } catch {}
  apply(now);                                   // right away, from last time (no flash)
  async function load() {
    const C = window.PARTY_CONFIG || {};
    if (!C.SUPABASE_URL) return;
    try {
      const r = await fetch(C.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/rpc/app_theme",
        { method: "POST", headers: { apikey: C.SUPABASE_KEY, "Content-Type": "application/json" }, body: "{}" });
      if (!r.ok) return;
      const name = await r.json();
      if (typeof name === "string" && name !== now) { now = name; try { localStorage.setItem(KEY, name); } catch {} apply(name); }
    } catch {}
  }
  // Update 51: App logo. The server owner picks A (bars), B (Q with sound) or E (record Q) in the Server tab.
  // The page icon and every logo picture (img.qulogo) follow it. logo-a.png, logo-b.png and logo-e.png are next to this file.
  const LKEY = "qu_logo";
  let logo = "b";
  try { logo = localStorage.getItem(LKEY) || "b"; } catch {}
  function applyLogo() {
    const src = `logo-${logo}.png`;
    document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((l) => { if (l.getAttribute("href") !== src) l.setAttribute("href", src); });
    document.querySelectorAll("img.qulogo").forEach((i) => { if (i.getAttribute("src") !== src) i.setAttribute("src", src); });
  }
  function setLogo(k) {
    if (!["a", "b", "e"].includes(k)) return;
    logo = k; try { localStorage.setItem(LKEY, k); } catch {}
    applyLogo();
  }
  async function loadLogo() {
    const C = window.PARTY_CONFIG || {};
    if (!C.SUPABASE_URL) return;
    try {
      const r = await fetch(C.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/rpc/app_logo",
        { method: "POST", headers: { apikey: C.SUPABASE_KEY, "Content-Type": "application/json" }, body: "{}" });
      if (r.ok) setLogo(await r.json());
    } catch {}
  }
  window.partyLogo = { apply: setLogo, get: () => logo };
  const loadBoth = () => { load(); loadLogo(); };
  window.partyTheme = { THEMES, apply: (n) => { now = n; try { localStorage.setItem(KEY, n); } catch {} apply(n); }, load, get: () => now };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { applyLogo(); loadBoth(); }, { once: true });
  else { applyLogo(); loadBoth(); }
  setInterval(loadBoth, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) loadBoth(); });
})();
