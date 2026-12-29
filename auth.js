// Optional sign-in for guests (Google, Apple, or an email and a password), using Supabase Auth directly.
// The session is kept on this phone; every call to the party database sends it along, so the
// database knows which account is asking (auth.uid()).
(function () {
  const CFGA = window.PARTY_CONFIG || {};
  const BASE = (CFGA.SUPABASE_URL || "").replace(/\/$/, "");
  const KEY = "party_auth";
  let sess = null;
  // update 22: inside the iPhone app, the app's own sign-in is used (the app hands it over and keeps it fresh)
  const APPAUTH = window.__appAuth || null;
  const toApp = (m) => { try { window.webkit.messageHandlers.app.postMessage(m); } catch {} };
  if (APPAUTH) { sess = APPAUTH; document.documentElement.classList.add("appauth"); }
  else { try { sess = JSON.parse(localStorage.getItem(KEY)); } catch {} }
  let tokenCame = [];                                        // update 65: who is waiting for the app's fresh sign-in
  window.__appSetToken = (s) => { if (APPAUTH && s && s.access_token) { sess = s; tokenCame.splice(0).forEach((f) => f()); document.dispatchEvent(new Event("authchange")); } };
  const save = (s) => { if (APPAUTH) return; sess = s; try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch {} document.dispatchEvent(new Event("authchange")); };
  const here = () => location.href.replace(/#.*$/, "");
  async function api(path, opts = {}) {
    const res = await fetch(BASE + "/auth/v1/" + path, { ...opts, headers: { apikey: CFGA.SUPABASE_KEY, "Content-Type": "application/json", ...(opts.headers || {}) } });
    const text = await res.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch {}
    if (!res.ok) { const e = new Error((data && (data.msg || data.error_description || data.message)) || `HTTP ${res.status}`); e.status = res.status; e.why = (data && (data.error_code || data.error)) || ""; throw e; }
    return data;
  }
  async function loadUser(token) { return api("user", { headers: { Authorization: "Bearer " + token } }); }
  async function refresh() {
    if (APPAUTH) {
      // The app sends a fresh one. Update 65: wait for it. The page used to go on with the old one, so after the phone
      // had been asleep for a while the server didn't recognize you, and the host pages asked you to become a host.
      const left = () => sess.expires_at - Date.now() / 1000;
      for (let i = 0; i < 3; i++) {
        const came = new Promise((r) => { tokenCame.push(r); setTimeout(r, 3000); });
        toApp({ type: "needToken" });
        await came;
        if (left() > 5) return sess.access_token;
      }
      if (/host(\.html)?$/.test(location.pathname)) throw new Error("no_connection");   // never ask as a stranger here
      return sess.access_token;
    }
    if (!sess || !sess.refresh_token) return null;
    try {
      const d = await api("token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: sess.refresh_token }) });
      save({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() / 1000 + (d.expires_in || 3600), user: d.user || sess.user });
      return sess.access_token;
    } catch (e) { if (e.status && e.status < 500) save(null); return null; }   // signed out elsewhere, or the session ended
  }
  let refreshing = null;
  // a fresh token for database calls, or null when not signed in
  window.partyAuthToken = async () => {
    if (!sess) return null;
    if (sess.expires_at - Date.now() / 1000 > 60) return sess.access_token;
    refreshing = refreshing || refresh().finally(() => (refreshing = null));
    return refreshing;
  };
  window.partyAuth = {
    user: () => (sess ? sess.user : null),
    signedIn: () => !!sess,
    // a short display name: first name from Google/Apple, or the part before @ of the email
    firstName: () => {
      const u = sess && sess.user; if (!u) return "";
      const m = u.user_metadata || {};
      // update 23c: the name they chose in the app ("What should we call you?") comes first
      const chosen = (m.display_name || "").trim();
      if (chosen) return chosen.slice(0, 24);
      const n = (m.full_name || m.name || m.given_name || "").trim();
      return (n ? n.split(/\s+/)[0] : (u.email || "").split("@")[0]).slice(0, 24);
    },
    label: () => { const u = sess && sess.user; return u ? (u.email || (u.user_metadata || {}).full_name || "") : ""; },
    signIn: (provider) => { if (APPAUTH) return; location.href = `${BASE}/auth/v1/authorize?provider=${encodeURIComponent(provider)}&redirect_to=${encodeURIComponent(here())}`; },
    // update 66: email and password. First a code proves the email is theirs; only then they make the password.
    // The sign-in is kept only once there is a password, so closing the page halfway leaves nothing behind.
    emailCode: (email) => api("otp", { method: "POST", body: JSON.stringify({ email, create_user: true }) }),
    emailVerify: (email, code) => api("verify", { method: "POST", body: JSON.stringify({ type: "email", email, token: code }) }),
    emailPassword: async (d, password) => {
      let user = d.user;
      try { user = await api("user", { method: "PUT", headers: { Authorization: "Bearer " + d.access_token }, body: JSON.stringify({ password, data: { has_password: true } }) }); }
      catch (e) { if (e.why !== "same_password") throw e; }         // the password they already had is fine
      return { ...d, user };
    },
    emailSignIn: (email, password) => api("token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) }),
    keep: (d) => { sess = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() / 1000 + (d.expires_in || 3600), user: d.user }; localStorage.setItem(KEY, JSON.stringify(sess)); },   // the page reloads right after
    // update 47: the profile photo (the app saves it as avatar_url; Google sign-in may give one too)
    photo: () => { const m = (sess && sess.user && sess.user.user_metadata) || {}; return m.avatar_url || m.picture || ""; },
    setPhoto: async (blob) => {
      const tok = await window.partyAuthToken(); const u = sess && sess.user;
      if (!tok || !u) throw new Error("sign_in_required");
      let url = "";
      if (blob) {
        const path = `${u.id.toLowerCase()}/avatar.jpg`;   // the same file the app uses
        const r = await fetch(`${BASE}/storage/v1/object/avatars/${path}`, { method: "POST", body: blob,
          headers: { apikey: CFGA.SUPABASE_KEY, Authorization: "Bearer " + tok, "Content-Type": "image/jpeg", "x-upsert": "true", "cache-control": "60" } });
        if (!r.ok) throw new Error((await r.text()) || r.status);
        url = `${BASE}/storage/v1/object/public/avatars/${path}?v=${Math.floor(Date.now() / 1000)}`;
      }
      const user = await api("user", { method: "PUT", headers: { Authorization: "Bearer " + tok }, body: JSON.stringify({ data: { avatar_url: url, picture: url ? undefined : "" } }) });
      if (user && sess) save({ ...sess, user });
      return user;
    },
    // update 45: the name guests see (the same one the app sets), from the website's Settings
    setName: async (name) => {
      const tok = await window.partyAuthToken(); if (!tok) throw new Error("sign_in_required");
      const user = await api("user", { method: "PUT", headers: { Authorization: "Bearer " + tok }, body: JSON.stringify({ data: { display_name: name } }) });
      if (user && sess) save({ ...sess, user });
      return user;
    },
    // update 58: frees the account for your other devices, and signs out only this browser (before, it signed out the app too)
    signOut: async () => { if (APPAUTH) return; if (window.oneDevice) await window.oneDevice.out(); const t = sess && sess.access_token; save(null); if (t) { try { await api("logout?scope=local", { method: "POST", headers: { Authorization: "Bearer " + t } }); } catch {} } },
  };
  // back from Google / Apple / the email link: the session is in the address after "#"
  const h = new URLSearchParams(location.hash.slice(1));
  // update 66: just signed in with an email (emailsign.js opened the page again)
  try { if (sess && sessionStorage.getItem("qu_just_in")) window.partyAuthJustSignedIn = true; sessionStorage.removeItem("qu_just_in"); } catch {}
  window.partyAuthReady = (async () => {
    if (h.get("access_token")) {
      const tok = h.get("access_token");
      history.replaceState(null, "", here());
      try {
        const user = await loadUser(tok);
        save({ access_token: tok, refresh_token: h.get("refresh_token"), expires_at: +(h.get("expires_at") || Date.now() / 1000 + +(h.get("expires_in") || 3600)), user });
        window.partyAuthJustSignedIn = true;
      } catch { save(null); }
    } else if (h.get("error_description") || h.get("error")) {
      window.partyAuthError = h.get("error_description") || h.get("error");
      history.replaceState(null, "", here());
    } else if (sess) {
      try { await window.partyAuthToken(); } catch {}          // no connection: the next call asks again
    }
  })();
})();
