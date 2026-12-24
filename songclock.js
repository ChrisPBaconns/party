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
