// Queue Up! update 53: where the song really is. The website, the app and the Party Screen all use this one file,
// so their lyrics can't drift apart.
// Every answer from the server carries its time ("clock"). From how long the answer took we know how far this device's
// clock can be from the server's; the quickest answer of the last 10 minutes is the most exact one.
const CLK = { off: 0, rtt: Infinity, list: [], timer: null };
function clockFrom(clock, t0, t1) {
  if (!clock || !(t1 >= t0)) return;
  const x = { off: clock * 1000 - (t0 + t1) / 2, rtt: t1 - t0, at: performance.now() };
  // the real difference is always inside off ± rtt/2. If the new answer can't agree with an older one, this
  // device's clock was changed (or it slept): start over.
  if (CLK.list.some((y) => Math.abs(y.off - x.off) > (y.rtt + x.rtt) / 2 + 60)) CLK.list = [];
  CLK.list = CLK.list.filter((y) => x.at - y.at < 600000);
  CLK.list.push(x);
  if (CLK.list.length > 40) CLK.list.splice(CLK.list.indexOf(CLK.list.reduce((a, b) => (b.rtt > a.rtt ? b : a))), 1);
  const best = CLK.list.reduce((a, b) => (b.rtt <= a.rtt ? b : a));
  CLK.off = best.off; CLK.rtt = best.rtt;
}
const serverNow = () => (Date.now() + CLK.off) / 1000;
// A few quick questions, one after the other. The first one also opens the connection, so it's slow and doesn't count.
async function clockCheck(n) {
  if (clockCheck.busy) return;
  clockCheck.busy = true;
  try {
    for (let i = 0; i <= n; i++) {
      const t0 = Date.now(), c = await rpc("server_clock", {});
      if (i) clockFrom(c, t0, Date.now());
      await new Promise((r) => setTimeout(r, 120));
    }
  } catch {}                                   // no server_clock yet (SQL not run): the normal answers are enough
  clockCheck.busy = false;
}
function clockStart() {
  if (CLK.timer) return;
  clockCheck(6);
  CLK.timer = setInterval(() => { if (document.visibilityState !== "hidden") clockCheck(3); }, 60000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") clockCheck(4); });
}
// seconds into the song (null = unknown). Paused: it stays put. "hold": a new song whose sound hasn't started yet.
function songPos(np) {
  if (!np) return null;
  if (np.paused_pos != null) return +np.paused_pos;
  if (!np.started_at) return null;
  const el = serverNow() - np.started_at;
  if (np.hold && el < 20) return 0;
  return Math.max(0, el);
}
const blending = (np, pos) => !!(np && np.fade_at && pos != null && pos >= np.fade_at);   // the next song is coming in
// the lyrics line being sung (-1 = before the first one)
function lineAt(synced, np, pos) {
  let i = -1;
  if (np && (!np.hold || pos > 0)) for (let k = 0; k < synced.length && synced[k][0] <= pos; k++) i = k;
  return i;
}

// ---------------- update 58: word-by-word lyrics. Some songs have the time of every word: [start, "text", [[from, to, "word "], ...]].
// The line being sung lights up word by word; every other song keeps going line by line, like before.
{
  const st = document.createElement("style");
  st.textContent = `.now .wd { color: transparent; background: linear-gradient(90deg, #fff 44%, #ffffff66 56%) 100% 0 / 230% 100% no-repeat; -webkit-background-clip: text; background-clip: text; }
.now.run .wd { transition: background-position .12s linear; }
@media (prefers-reduced-motion: reduce) { .now.run .wd { transition: none; } }`;
  document.head.append(st);
}
const lineHtml = (line) => !line[1] ? "♪" : line[2] ? line[2].map((w) => `<span class="wd">${esc(w[2])}</span>`).join("") : esc(line[1]);
function paintWords(p, line, pos) {
  if (!p || !line || !line[2]) return;
  // update 60: a line starts dark at once. The soft slide begins with its second update: sliding from the start made the
  // whole line flash for a moment (it slid back from "all lit").
  p.classList.toggle("run", p._at != null && Math.abs(pos - p._at) < 0.6); p._at = pos;
  const at = pos + 0.06;                                 // the light takes a tenth of a second to get there
  line[2].forEach(([a, b], i) => {
    const el = p.children[i], f = Math.round(100 - Math.max(0, Math.min(1, (at - a) / Math.max(0.05, b - a))) * 100);
    if (el && el._f !== f) { el._f = f; el.style.backgroundPositionX = f + "%"; }
  });
}
// The time of every word can take a few seconds longer to be found than the lyrics: ask again twice.
let wordsT = [];
function wordsLater(data, get, got) {
  wordsT.forEach(clearTimeout); wordsT = [];
  if (!data || !data.synced || data.words) return;
  wordsT = [7000, 20000].map((ms) => setTimeout(async () => {
    let d = null; try { d = await get(); } catch {}
    if (d && d.words && d.key === data.key) { wordsT.forEach(clearTimeout); got(d); }
  }, ms));
}
