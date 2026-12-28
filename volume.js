// Update 59: one place that looks after the party's volume (guest page and host page).
// Moving a slider shows the new number right away and sends it a few times a second at most. The last number always
// gets there, even if the server says "too fast" or the connection drops for a moment. While that happens, an older
// answer from the server can't move the slider back, and the slider never stays stuck.
window.PartyVolume = function ({ send, paint, fail }) {
  const GAP = 380, HOLD = 900;
  let want = null, busy = false, timer = null, sentAt = 0, movedAt = 0, ackAt = 0, tries = 0, now = null;
  const held = () => busy || want != null || Date.now() - movedAt < HOLD;
  async function pump() {
    clearTimeout(timer); timer = null;
    if (busy || want == null) return;
    const wait = sentAt + GAP - Date.now();
    if (wait > 0) { timer = setTimeout(pump, wait); return; }
    const v = want; want = null; busy = true; sentAt = Date.now();
    try {
      const got = await send(v);
      ackAt = Date.now(); tries = 0;
      if (want == null && typeof got === "number" && got !== now) { now = got; paint(got); }   // over the guests' maximum
    } catch (e) {
      const again = !e.code || e.code === "slow_down" || /^HTTP 5/.test(e.message || "");
      if (again && ++tries <= 8) { if (want == null) want = v; sentAt = Date.now() + 300; }
      else { tries = 0; want = null; movedAt = 0; ackAt = Date.now(); if (fail) fail(e); }
    }
    busy = false;
    pump();
  }
  return {
    move(v) { now = want = Math.max(0, Math.min(100, Math.round(+v))); movedAt = Date.now(); paint(now); pump(); },
    // A number from the server, asked for at `at`. Returns the one to show: yours while it's on its way.
    seen(v, at) { if (now != null && (held() || at <= ackAt)) return now; now = v; return v; },
    held, get value() { return now; },
  };
};
