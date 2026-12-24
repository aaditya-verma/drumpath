// RULES C11 — picture and sound must meet, in DrumPath and Fourway. Usage: node tools/headless/sync.mjs <base-url> [filter]
// How: an AudioWorklet on the speaker output gives the exact start of every sound; the picture side reads what is really drawn
// (beat lines on the canvas, highlighted words) frame by frame, never the app's own clock, so any version can be tested.
// Result = picture minus sound in ms; minus = picture early. The 180 ms cases fake the delay the browser reports.
// Not covered: the real speaker, screen and frame delay of a device (that is the Sync check in the app + the owner's device check).
import { launch, report } from './lib.mjs';
const base = process.argv[2] || 'http://localhost:8135', only = process.argv[3] ? new RegExp(process.argv[3], 'i') : null;
const TOL = 10;   // ms, D-047
const tap = () => {
  window.__on = []; window.__clk = [];
  const code = `class P extends AudioWorkletProcessor{constructor(){super();this.q=0;this.e=0}process(i){const c=i[0]&&i[0][0];if(c)for(let k=0;k<c.length;k++){const a=Math.abs(c[k]);this.e=Math.max(a,this.e*.9985);if(a>.004&&this.q<=0){this.port.postMessage((currentFrame+k)/sampleRate);this.q=1}if(this.e<.002)this.q=0}return true}}registerProcessor('tap',P)`;
  const C = window.AudioContext, oc = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (d, ...r) { if (d === this.context.destination) { const x = this.context; if (!x.__n) { (x.__q = x.__q || []).push(this);
      if (!x.__l) { x.__l = 1; x.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))).then(() => { x.__n = new AudioWorkletNode(x, 'tap', { numberOfOutputs: 0 }); x.__n.port.onmessage = e => __on.push(e.data); x.__q.forEach(n => oc.call(n, x.__n)); }); } } else oc.call(this, x.__n); } return oc.call(this, d, ...r); };
  window.AudioContext = function (o) { const x = new C(o); setInterval(() => { x.outputLatency; if (x.state === 'running') __clk.push([performance.now(), x.currentTime * 1000]); }, 2); return x; }; window.AudioContext.prototype = C.prototype;
  // beat lines really drawn: for every frame, when will the next line reach the hit line? The last answer before it does is the crossing.
  window.__fr = []; window.__probe = game => { const od = window.draw; let T0 = 0, near = null, lines = [], hx = 0, my = 0, mx = 0;
    if (game) { const m = g.moveTo, l = g.lineTo; g.moveTo = function (x, y) { mx = x; my = y; m.call(g, x, y); };
      g.lineTo = function (x, y) { if (Math.abs(y - my) < 1e-6 && Math.abs(mx + x - 2 * ox) < .01 && (g.lineWidth === 1 || g.lineWidth === 2)) { const u = (oy - y) / sc, z = -2.5, d = z * (CP + u * SP) / (u * CP - SP), Y = d - 4.4; if (Y > -1e-3 && (near == null || Y < near)) near = Y; } l.call(g, x, y); };
    } else { const m = cx.moveTo; cx.moveTo = function (x, y) { if (y === 34) lines.push(x); else if (y === 30) hx = x; m.call(cx, x, y); }; }
    window.draw = function () { T0 = performance.now(); near = null; lines = []; od(); if (!run) return;
      if (game) { if (near != null) __fr.push([T0, T0 + near / SPD * 1000]); }
      else if (lines.length > 1) { const nx = lines.filter(x => x >= hx).sort((a, b) => a - b)[0], gap = lines[1] - lines[0]; if (nx != null) __fr.push([T0, T0 + (nx - hx) / gap * run.beatMs]); } }; };
};
const fakes = { none: null,
  d180: () => Object.defineProperty(window.AudioContext.prototype, 'outputLatency', { get() { return .18; } }),
  late: () => { let t0 = 0; Object.defineProperty(window.AudioContext.prototype, 'outputLatency', { get() { t0 = t0 || performance.now(); return performance.now() - t0 < 1000 ? 0 : .18; } }); },
  relate: () => { window.__good = 0; Object.defineProperty(window.AudioContext.prototype, 'outputLatency', { get() { return performance.now() < __good ? .004 : .18; } }); } };   // reports a wrong figure again right after Start
const b = await launch(), rows = [], errs = [];
const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; }, f1 = x => (x > 0 ? '+' : '') + x.toFixed(1);
async function page(url, fake, pre) { const c = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await c.newPage(); await p.route(/^https?:\/\/(?!localhost)/, r => r.abort()); p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(tap); if (fakes[fake]) await p.addInitScript(fakes[fake]); if (pre) await p.addInitScript(pre); await p.goto(base + url, { waitUntil: 'load' });
  if (!url.startsWith('/game')) await p.waitForFunction(() => typeof bootReady !== 'undefined' && bootReady); await p.waitForTimeout(500); return p; }
// audio time → the moment it is heard: the leading edge of the context clock around then + the delay the browser reports in the end
const heardFn = r => { const L = r.L * 1000; return (s, near) => { let e = -1e15; for (const [p, c] of r.clk) if (p > near - 1100 && p < near + 1100 && c - p > e) e = c - p; return s * 1000 - e + L; }; };
function crossings(fr, beat) { const out = []; for (let i = 1; i < fr.length; i++) if (fr[i][1] - fr[i - 1][1] > beat / 2) out.push(fr[i - 1][1]); return out; }
function errors(r) { const H = heardFn(r), E = [], late = []; for (const c of crossings(r.fr, r.beat)) { let bs = null, bd = 1e9; for (const s of r.sched) { const d = Math.abs(H(s, c) - c); if (d < bd) { bd = d; bs = s; } }
    if (bs == null || bd > r.beat * .49) continue; const o = r.on.filter(x => x > bs - .02 && x < bs + .3).sort((x, y) => x - y)[0]; if (o != null) late.push((o - bs) * 1000); E.push([c, c - H(o != null && o - bs < .08 ? o : bs, c), bs]); } return { E, late }; }
const say = E => { const v = E.map(e => e[1]); return v.length ? `picture ${f1(med(v))} ms (${f1(Math.min(...v))} to ${f1(Math.max(...v))}, ${v.length} beats)` : 'nothing measured'; };
const within = (E, aim = 0, min = 4) => E.length >= min && E.every(e => Math.abs(e[1] - aim) <= TOL);
const want = n => !only || only.test(n), T = (n, ok, d) => { rows.push([n, ok, d]); console.log((ok ? 'ok   ' : 'FAIL ') + n + ' — ' + d); };

async function play(p, game, o = {}) { return p.evaluate(async ([game, o]) => {
  const wait = ms => new Promise(r => setTimeout(r, ms)); if (!window.__pr) { window.__pr = 1; __probe(game); } __fr.length = 0; __on.length = 0; let at = 0; if (o.relate) __good = performance.now() + 1000;
  if (game) { pick(ALL.find(x => x.id === (o.it || 'dark'))); setBpm(120); opt.music = 0; await start(true); } else { if (!o.keep) openPractice('2.5.01'); if (o.warm) await wait(o.warm); if (o.relate) __good = performance.now() + 1000; bpm = o.bpm || 100; state.set.bars = o.bars || 4; await startRun(); }
  const R = run; if (!R) return { err: 'no run' };
  await wait(o.mid || 0); at = performance.now();
  if (o.what === 'pause') { await ac.suspend(); await wait(150); await ac.resume(); } else if (o.what === 'freeze') { const e = performance.now() + 400; while (performance.now() < e); }
  await wait(o.ms || 6000); if (!run) return { err: 'run ended early' };
  const sched = game ? Array.from({ length: R.bs.length * 4 + 4 }, (_, i) => R.t0 + (i - 4) * R.spb) : R.clicks.map(c => R.t0 + c.t / 1000);
  const out = { fr: __fr.slice(), on: __on.slice(), clk: __clk.slice(-60000), sched, beat: game ? R.spb * 1000 : R.beatMs, L: ac.outputLatency + ac.baseLatency, at }; if (game) halt(); else stopRun(false); return out; }, [game, o]); }

for (const game of [false, true]) { const n = game ? 'Fourway' : 'Practice', url = game ? '/game/' : '/?test=1', touch = async p => { if (game) await p.mouse.click(5, 300); };
  if (want(n + ' normal')) { const p = await page(url); await touch(p); const meds = []; let all = [], ok = true; for (let i = 0; i < 4; i++) { const r = await play(p, game), { E } = errors(r); ok = ok && within(E); if (E.length) meds.push(med(E.map(e => e[1]))); all = all.concat(E); }
    T(`${n} normal run: every beat within ±${TOL} ms, 4 runs`, ok, say(all)); T(`${n} normal run: the same every run (within 5 ms)`, meds.length === 4 && Math.max(...meds) - Math.min(...meds) <= 5, 'medians ' + meds.map(f1).join(', ')); await p.context().close(); }
  for (const [k, t] of [['d180', '180 ms delay, reported at once'], ['late', '180 ms delay, reported 1 s late (first sound)']]) if (want(`${n} ${t}`)) { const p = await page(url, k); await touch(p); const r = await play(p, game), { E } = errors(r); T(`${n} ${t}`, within(E), say(E)); await p.context().close(); }
  if (want(n + ' wrong again')) { const p = await page(url, 'relate'); await touch(p); await p.waitForTimeout(1600); const r = await play(p, game, { relate: 1, warm: 1500, ms: 7000 }), { E } = errors(r), from = r.fr[0][0] + 2000; T(`${n} delay reported wrong again for 1 s after Start: right within 1 s of the true report`, within(E.filter(e => e[0] > from)), say(E.filter(e => e[0] > from)) + '; before that ' + say(E.filter(e => e[0] <= from))); await p.context().close(); }
  for (const w of ['pause', 'freeze']) if (want(`${n} ${w}`)) { const p = await page(url); await touch(p); const r = await play(p, game, { what: w, mid: 5000, ms: 7000, bars: 8 }), { E, late } = errors(r), A = E.filter(e => e[0] > r.at + (w === 'pause' ? 1150 : 400));
    T(`${n} ${w === 'pause' ? 'sound pauses for 150 ms: right again within 1 s' : 'screen freezes for 400 ms: right straight after'}`, within(A), say(A)); if (w === 'freeze') T(`${n} screen freezes for 400 ms: no sound is late`, late.length > 3 && Math.max(...late) <= TOL, 'latest ' + f1(Math.max(...late)) + ' ms'); await p.context().close(); }
  if (want(n + ' picture delay')) { const p = await page(url, 'none', () => { try { localStorage.setItem('drumpath.picdelay', '{"ms":40,"at":1}'); } catch (_) {} }); await touch(p); const r = await play(p, game), { E } = errors(r); T(`${n} picture delay +40 set on the device: the picture waits 40 ms`, within(E, 40), say(E)); await p.context().close(); }
}
if (want('Practice 90 s')) { const p = await page('/?test=1'); const r = await play(p, false, { ms: 90000, bars: 64 }), { E } = errors(r); T('Practice 90 s run: no drift', within(E, 0, 100), say(E)); await p.context().close(); }
if (want('Notation')) { const p = await page('/?test=1', 'late'); const r = await p.evaluate(async () => { const nap = ms => new Promise(r => setTimeout(r, ms)); state.set.nview = 'notation'; openPractice('2.5.01'); bpm = 100; makePreview(); await startRun(); const R = run, vis = []; let last = -1, pp = 0;
    const f = () => { if (run !== R) return; const n = performance.now(); if (NOTA.lastPi !== last) { if (last >= 0 || NOTA.lastPi === 0) vis.push([(n + (pp || n)) / 2, NOTA.lastPi]); last = NOTA.lastPi; } pp = n; requestAnimationFrame(f); }; requestAnimationFrame(f); await nap(9000);
    const o = { vis, t0: R.t0, cin: R.cinMs, step: R.stepMs, n: R.spb * R.ex.bars, clk: __clk, L: ac.outputLatency + ac.baseLatency }; stopRun(false); return o; });
  const H = heardFn(r); let rep = 0, prev = -1; const E = r.vis.map(([t, i]) => { if (i < prev) rep++; prev = i; return [t, t - H(r.t0 + (r.cin + (rep * r.n + i) * r.step) / 1000, t)]; }); T('Notation: the count lights up with the click (180 ms, reported late)', within(E), say(E)); await p.context().close(); }
for (const [tone, fake] of [[0, 'none'], [0, 'd180'], [0, 'late'], [1, 'none'], [1, 'd180']]) { const n = `Theory Hear it, ${tone ? 'notes' : 'drums'}, ${{ none: 'normal', d180: '180 ms delay', late: '180 ms reported late' }[fake]}`; if (!want(n)) continue; const p = await page('/?test=1', fake);
  const r = await p.evaluate(async tone => { const nap = ms => new Promise(r => setTimeout(r, ms)); const ok = s => tone ? s && s.seq && s.seq.length > 5 && s.seq.every((x, i) => x != null && String(x) !== String(s.seq[i - 1])) : s && s.ex && !s.seq && !s.chords && thHearPlan(s).total > 4 && thHearPlan(s).words.every((w, i, a) => w.w && w.w !== (a[i - 1] || {}).w);
    const k = Object.values(THC).find(k => ok(thHearSpecs(k)[0])), sp = thHearSpecs(k)[0], w = document.createElement('div'); w.id = 'thbig'; w.style.position = 'fixed'; document.body.append(w); let fr = 0, pf = 0; const vis = [];
    const tick = () => { pf = fr; fr = performance.now(); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    Object.defineProperty(w, 'textContent', { set(v) { if (v && v !== 'count-in') { const n = performance.now(); vis.push([(n + (n - fr < 3 ? pf : fr)) / 2, v]); } }, get() { return ''; } });
    audio(); await nap(50); await thHear(k.id, 0, sp); const pl = tone ? thTonePlan(sp) : thHearPlan(sp), ev = tone ? pl.ev.map(e => e.t) : pl.words.map(x => x.t); await nap(pl.total * 1000 + 700); const o = { id: k.id, vis, ev, on: __on, clk: __clk, first: tone ? pl.ev[0].t : Math.min(...pl.clicks.map(c => c.t), ...pl.evs.map(e => e.t)), L: ac.outputLatency + ac.baseLatency }; return o; }, tone);
  const H = heardFn(r), t0 = r.on[0] - r.first, E = r.vis.slice(0, r.ev.length).map(([t], i) => [t, t - H(t0 + r.ev[i], t)]); T(n + ` (${r.id})`, within(E), say(E)); await p.context().close(); }
for (const fake of ['none', 'd180']) { const n = `Recording (Analyse & tag), ${fake === 'none' ? 'normal' : '180 ms delay'}`; if (!want(n)) continue; const p = await page('/?test=1', fake);
  const r = await p.evaluate(async () => { const nap = ms => new Promise(r => setTimeout(r, ms)); state.lat = 0; const d = document.createElement('div'); await startRecording(120, '4/4', true, d); await nap(4500); const L = ac.outputLatency + ac.baseLatency, hits = [];   // a perfect player: hits exactly when each click is heard
      const e = Math.max(...__clk.slice(-600).map(([p, c]) => c - p)); __on.slice(4).forEach(s => { const t = s * 1000 - e + L * 1000; recordHit('S', 90, t, ''); hits.push(t); }); const o = REC.notes.map(n => (n.t - REC.t0) / 500), rr = REC; REC.on = false; clearTimeout(rr.timer); rr.nodes.forEach(n => { try { n.stop(); } catch (_) {} }); REC = null; return o; });
  const E = r.map(x => [0, (x - Math.round(x)) * 500]); T(n + ': hits played with the click land on the grid', within(E), 'hits ' + (E.length ? f1(med(E.map(e => e[1]))) : '?') + ' ms from the grid, ' + E.length + ' hits'); await p.context().close(); }
T('No page errors', !errs.length, [...new Set(errs)].slice(0, 3).join(' | ') || 'none');
await b.close(); console.log(''); process.exit(report('sync ' + base, rows) ? 1 : 0);
