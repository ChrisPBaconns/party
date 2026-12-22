// Shared by the guest page and the host page.
const CFG = window.PARTY_CONFIG || {};

// Call one of the party functions in Supabase.
async function rpc(name, args) {
  // update 17: a signed-in guest's calls carry their account (auth.js); everyone else stays anonymous
  const tok = window.partyAuthToken ? await window.partyAuthToken() : null;
  const call = (bearer) => fetch(`${CFG.SUPABASE_URL.replace(/\/$/, "")}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: CFG.SUPABASE_KEY, "Content-Type": "application/json", ...(bearer ? { Authorization: "Bearer " + bearer } : {}) },
    body: JSON.stringify(args || {}),
  });
  let res = await call(tok);
  if (res.status === 401 && tok) res = await call(null);     // the sign-in ran out: carry on without it
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err = new Error((data && data.message) || `HTTP ${res.status}`);
    err.code = (data && data.message) || "";
    throw err;
  }
  return data;
}

const FRIENDLY = {
  party_closed_or_wrong_code: "This party is closed or the code changed. Scan the new QR code.",
  unknown_guest: "Please join again.",
  name_required: "Type your name first.",
  too_many_pending: "Wait a moment, your last adds are still being processed.",
  slow_down: "Searching too fast. Wait a second.",
  own_song: "You can't vote for your own song.",
  not_votable: "That song already played.",
  bad_input: "Type something first.",
  wrong_password: "Wrong host password.",
  volume_locked: "The host has turned off volume control.",
  nothing_playing: "Nothing is playing right now.",
  skip_off: "The host has turned off vote to skip.",
};
function friendly(err) {
  if (typeof t === "function") return hasT("err." + err.code) ? t("err." + err.code) : t("err.other");   // English / Español
  return FRIENDLY[err.code] || "Something went wrong. Check your connection and try again.";
}

// Escape text from other people (names, titles) before putting it in the page.
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function providerBadge(p) {
  if (p === "spotify") return '<span class="badge spotify">Spotify</span>';
  if (p === "apple_music") return '<span class="badge apple">Apple Music</span>';
  return "";
}

function cover(url) {
  return url ? `<img class="cover" src="${esc(url)}" alt="" loading="lazy" onerror="this.onerror=null;this.removeAttribute('src')">` : '<div class="cover blank">♪</div>';
}

let toastTimer;
function toast(msg, bad) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = "toast show" + (bad ? " bad" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = "toast"), 4000);
}

function progress(np) {
  if (!np || !np.duration || !np.started_at) return 0;
  return Math.max(0, Math.min(100, ((Date.now() / 1000 - np.started_at) / np.duration) * 100));
}
