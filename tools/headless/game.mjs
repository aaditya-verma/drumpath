// Fourway (game/, Q0): a fake Nitro plays through the real MIDI handler, then a layout sweep on the C8 sizes.
// Usage: python3 -m http.server 8135 (repo root), then node tools/headless/game.mjs http://localhost:8135 [shots-folder]
import { launch, report } from './lib.mjs';
const base = process.argv[2] || 'http://localhost:8135', shots = process.argv[3];
const rows = [], T = (n, ok, d) => rows.push([n, !!ok, d]);
const fake = () => { const inp = { name: 'Alesis DM7X', state: 'connected', onmidimessage: null }; window.__in = inp;
  navigator.requestMIDIAccess = async () => ({ inputs: new Map([['a', inp]]), onstatechange: null });
  window.__note = (n, vel = 90, ts = performance.now()) => inp.onmidimessage({ data: [0x99, n, vel], timeStamp: ts });
  // play every note of the current run; late(n) = the player's error in ms, lat = the kit's own delay
  window.__play = (late, lat, note) => new Promise(res => { const R = run, N = { K: 36, S: 38, HH: 42, HP: 44, T1: 48, T2: 45, T3: 43, C: 49, R: 51 };
    const q = R.mine.map(n => ({ n, d: late(n) })).filter(x => x.d != null).map(x => ({ n: x.n, t: x.n.t + (x.d + lat) / 1000 })).sort((a, b) => a.t - b.t); let i = 0;
    const id = setInterval(() => { if (run !== R) { clearInterval(id); return res(); }
      while (i < q.length && now() >= q[i].t) { const x = q[i++]; __note((note && note(x.n)) || N[x.n.v], 90, SoundClock.heard(R.t0 + x.t)); } }, 4); }); };
const b = await launch(); const errs = [];
async function page(init, ctx) { ctx = ctx || await b.newContext({ viewport: { width: 1280, height: 800 } }); const p = await ctx.newPage();
  await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort()); p.on('pageerror', e => errs.push(String(e))); await p.addInitScript(fake);
  if (init) await init(p); await p.goto(base + '/game/', { waitUntil: 'load' }); await p.waitForTimeout(500); await p.mouse.click(5, 300); await p.waitForTimeout(1400); return p; }   // the first touch wakes the sound; its delay is known about a second later (S1)
const seedDb = p => p.evaluate(() => new Promise((res, rej) => { const r = indexedDB.open('drumpath', 1); r.onupgradeneeded = () => ['state', 'runs', 'files'].forEach(s => r.result.createObjectStore(s));
  r.onsuccess = () => { const db = r.result, t = db.transaction('state', 'readwrite'); t.objectStore('state').put({ rev: 7, lat: 40, map: { 36: 'K', 38: 'S', 42: 'HH', 46: 'HH', 44: 'HP', 60: 'C', 48: 'T1', 45: 'T2', 43: 'T3', 51: 'R' }, art: { 46: 'open' } }, 'main'); t.oncomplete = () => { db.close(); res(); }; }; r.onerror = rej; }));
const readDb = p => p.evaluate(() => new Promise(res => { const r = indexedDB.open('drumpath'); r.onsuccess = () => { const db = r.result, q = db.transaction('state').objectStore('state').get('main'); q.onsuccess = () => { db.close(); res(JSON.stringify([db.version, q.result])); }; }; }));
const sel = (p, id, bp) => p.evaluate(([id, bp]) => { pick(ALL.find(x => x.id === id)); setBpm(bp); }, [id, bp]);
const last = p => p.evaluate(() => ({ log: LS.get('log', [])[0], text: document.querySelector('#panel').innerText }));

await Promise.all([
  (async () => { // storage
    const p = await page(); T('No DrumPath on this device: no database is created', !(await p.evaluate(async () => (await indexedDB.databases()).some(d => d.name === 'drumpath'))));
    T('Standard notes used, with 23, 21 and 58 added', await p.evaluate(() => KIT.from === 'defaults' && KIT.map[23] === 'HH' && KIT.map[21] === 'HP' && KIT.map[58] === 'T3'));
    await seedDb(p); const before = await readDb(p); await p.reload(); await p.waitForTimeout(700); await p.evaluate(() => connectKit()); await p.mouse.click(5, 300); await p.waitForTimeout(1400);
    T('Saved pad map and kit delay are read', await p.evaluate(() => KIT.from === 'DrumPath' && KIT.map[60] === 'C' && kitOff() === 40 && KIT.map[23] === 'HH'));
    // an honest player on a kit that is 40 ms late
    await sel(p, 'left', 160); await p.evaluate(() => { window.__d = 0; const k = drum; drum = (...a) => { __d++; k(...a); }; start(false); }); await p.waitForTimeout(60);
    await p.evaluate(() => __play(n => 0, 40)); const r = await last(p);
    T('Perfect playing on a 40 ms kit scores 100 %', /: 100% on time/.test(r.log), r.log);
    T('Your own kit hits make no second sound on the tablet', await p.evaluate(() => __d) === 0);
    T('DrumPath’s record is unchanged after a run', before === await readDb(p)); await p.context().close(); })(),
  (async () => { // pull + tempo + next step
    const p = await page(); await p.evaluate(() => connectKit()); await sel(p, 'kick', 150); await p.evaluate(() => { start(false); }); await p.waitForTimeout(60);
    await p.evaluate(() => { const k = new Set(run.mine.filter(n => n.v === 'K').map(n => n.t.toFixed(3))); return __play(n => n.v === 'HH' && k.has(n.t.toFixed(3)) ? 24 : 0, 0); }); const r = await last(p);
    T('A 24 ms pull of the kick on the hats is found', /pull RF on RH \+2[2-6]/.test(r.log), r.log); T('The fix offers those two limbs, slower', /Drill those two/.test(r.text));
    await p.waitForTimeout(1600); await p.evaluate(() => { __note(48); setTimeout(() => __note(48), 250); }); await p.waitForTimeout(600);
    T('High tom twice starts that fix', await p.evaluate(() => !!run && me.size === 2 && bpm === 140)); await p.context().close(); })(),
  (async () => { // delay measured
    const p = await page(); await p.evaluate(() => { connectKit(); pick(CAL); start(false); }); await p.waitForTimeout(120); await p.evaluate(() => __play(n => (n.bar % 2 ? 6 : -6), 87));
    const o = await p.evaluate(() => offK); T('Timing check measures an 87 ms delay', Math.abs(o - 87) <= 6, 'set ' + o + ' ms'); await p.context().close(); })(),
  (async () => { // open hats, half-open, unknown notes, double messages, remote
    const p = await page(); await p.evaluate(() => connectKit()); await p.evaluate(() => __note(99)); T('An unknown note is shown on screen', await p.evaluate(() => /Note 99/.test(document.querySelector('#toast').textContent)));
    await p.waitForTimeout(700); await p.evaluate(() => { __note(49); setTimeout(() => __note(49), 200); }); await p.waitForTimeout(500); T('Crash twice starts a run', await p.evaluate(() => !!run)); await p.evaluate(() => { halt(); });
    await sel(p, 'dis', 160); await p.evaluate(() => start(false)); await p.waitForTimeout(60); await p.evaluate(() => { let i = 0; return __play(n => 0, 0, n => n.v === 'HH' ? (i++ % 2 ? 46 : 23) : 0); }); const r = await last(p);
    T('Half-open (23) and open (46) hats both count', /open hats (\d+)\/\1/.test(r.log) && /100% on time/.test(r.log), r.log);
    const e = await p.evaluate(async () => { start(false); await new Promise(r => setTimeout(r, 2200)); const t = performance.now(); const x = run.ext + run.mine.filter(n => n.j > 0).length; __note(43, 90, t); __note(43, 60, t + 9); const y = run.ext + run.mine.filter(n => n.j > 0).length; halt(); return y - x; });
    T('One stroke sent twice counts once', e === 1, 'counted ' + e); await p.context().close(); })(),
  (async () => { // keys, limbs, learn, watch, hidden
    const p = await page(); await sel(p, 'swap', 160); await p.evaluate(() => { me.delete('LH'); start(false); }); await p.waitForTimeout(300); T('A limb you switch off is played by the app', await p.evaluate(() => run.mine.every(n => n.l === 'RF') && run.ns.some(n => n.l === 'LH')));
    await p.keyboard.press('Escape'); T('Escape stops the run', await p.evaluate(() => !run)); await p.evaluate(() => { connectKit(); KIT.learn = 'C'; }); await p.waitForTimeout(100); await p.evaluate(() => __note(77)); T('Assigning a pad works and stays in this game', await p.evaluate(() => KIT.map[77] === 'C' && JSON.parse(localStorage.getItem('fourway.map'))[77] === 'C'));
    await p.evaluate(() => start(true)); await p.waitForTimeout(400); T('Watch it first plays alone', await p.evaluate(() => run && run.auto)); await p.context().close(); })(),
]);
{ // the DrumPath tab: same drills as the game, there and back
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await ctx.newPage(); await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort()); p.on('pageerror', e => errs.push('app: ' + e));
  const boot = () => p.waitForFunction(() => typeof bootReady !== 'undefined' && bootReady); await p.goto(base + '/'); await boot(); await p.click('#tabs [data-nav="game"]'); T('DrumPath has a Game tab', await p.evaluate(() => cur === 'game' && /Start here/.test(view.textContent)));
  T('Lesson map covers every lesson once or more, with no unknown lesson', await p.evaluate(() => LESSONS.every(l => gmModes(l.id).length) && Object.keys(GM_OF).every(id => LBY[id]) && Object.values(GM_OF).flat().every(m => GM_MODES[m])));
  await p.click('#gmmapb'); const mp = await p.evaluate(() => document.querySelector('#gmmap').textContent); T('Lesson map: 51 of 123 today, 61 planned, 11 stay', /51 of 123 lessons/.test(mp) && /61 more/.test(mp) && /11 stay/.test(mp), mp.slice(0, 150));
  await p.click('[data-gmc="kick:2"]'); const want = await p.evaluate(() => LESSONS.filter(l => l.lv === 2 && gmModes(l.id).includes('kick')).length); T('A cell lists its lessons', want > 0 && await p.locator('.gmrow[data-open]').count() === want);
  await p.click('.gmrow[data-open="2.4.05"]'); T('The lesson page offers its drill', /Kick moves/.test(await p.innerText('.gmles'))); await p.evaluate(() => go('game', { tab: 'play' }));
  const app = await p.evaluate(() => [...GM_DRILLS, ...GM_SONGS].map(x => [x.id, x.n, x.bpm, x.l || '']).sort().join()); await p.click('#gmdrills [data-gm="foot"] button'); await p.waitForFunction(() => typeof DR !== 'undefined' && document.querySelector('#panel h2'));
  T('Play opens the game on that drill', /Pedal moves/.test(await p.innerText('#panel h2'))); T('Both list the same drills, lessons and goals', app === await p.evaluate(() => [...DR, ...SG].map(x => [x.id, x.n, x.bpm, (x.l || '').replace('from ', '')]).sort().join()));
  await p.evaluate(() => LS.set('best', { dark: { bpm: 80, on: 92 } })); await p.click('.tabs a'); await boot(); T('DrumPath link returns to the Game tab with the best run', await p.evaluate(() => cur === 'game' && location.hash === '' && /Best 92% at 80 BPM/.test(view.textContent) && /Left hand moves/.test(document.querySelector('#gmnext').textContent))); await ctx.close(); }
// layout: nothing off screen, overlapping or cut; targets 44 px
const SIZES = [[360, 740], [360, 780], [400, 860], [412, 915], [640, 937], [760, 1200], [780, 360], [800, 1280], [860, 400], [915, 412], [1024, 553], [1200, 760], [1280, 800]], TAB = new Set(['760x1200', '800x1280', '1024x553', '1200x760', '1280x800']); let checks = 0; const flags = [];
await Promise.all([0, 1].map(async part => { for (const [w, h] of SIZES.filter((_, i) => i % 2 === part)) for (const z of TAB.has(w + 'x' + h) ? [1, 1.25] : [1]) { const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }); const p = await page(null, ctx);
  if (z !== 1) await p.evaluate(z => { document.documentElement.style.zoom = z; dispatchEvent(new Event('resize')); }, z);
  await p.evaluate(() => connectKit());
  for (const view of ['play', 'setup', 'kit', 'sync', 'result', 'run']) {
    await p.evaluate(async v => { if (v === 'result') { pick(DR[3]); const c = chart(); run = { ...c, src: { kit: 9, screen: 0 }, open: [3, 9], t0: 0, best: 12, ext: 3 }; run.mine.forEach((n, i) => { n.j = i % 3 ? 2 : 1; n.dt = (i % 5) * 9 - 10 + (n.l === 'LF' ? 25 : 0); }); done(); } else if (v === 'run') { await start(false); await new Promise(r => setTimeout(r, 900)); } else { tab = v; show(); } }, view); checks++;
    const f = await p.evaluate(z => { const out = [], W = innerWidth, H = innerHeight, r = e => e.getBoundingClientRect(), vis = e => { const b = r(e); return b.width > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      if (document.documentElement.scrollWidth > W + 1) out.push('page wider than screen');
      const box = (e, n) => { const b = r(e); if (b.left < -1 || b.top < -1 || b.right > W + 1 || b.bottom > H + 1) out.push(n + ' off screen'); };
      box(document.querySelector('#kit'), 'kit'); if (!document.querySelector('#over').hidden) { box(document.querySelector('#panel'), 'panel'); const bd = document.querySelector('.body'); if (bd.clientHeight < 90) out.push('panel body only ' + bd.clientHeight); if (bd.scrollWidth > bd.clientWidth + 1) out.push('panel body scrolls sideways'); }
      const cards = [...document.querySelectorAll('.hud .card')].filter(vis), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1; cards.forEach((c, i) => cards.slice(i + 1).forEach(d => { if (hit(r(c), r(d))) out.push('top cards overlap'); }));
      if (!document.querySelector('#over').hidden && hit(r(document.querySelector('#panel')), r(document.querySelector('#menu')))) out.push('panel covers the menu button');
      document.querySelectorAll('button').forEach(e => { if (!vis(e)) return; const b = r(e); if (b.height < 43 * z || b.width < 43 * z) out.push('small target: ' + e.innerText); if (e.scrollWidth > e.clientWidth + 1) out.push('text spills: ' + e.innerText); });
      const line = prj(0, 0)[1], kt = parseFloat(document.querySelector('#kit').style.top), side = document.documentElement.classList.contains('side'); if (!side && line > kt - 8) out.push('hit line under the kit'); if (line > H / z || prj(-3, 0)[0] < -2) out.push('lanes off screen'); return out; }, z);
    f.forEach(x => flags.push(`${w}×${h}${z > 1 ? ' @125 %' : ''} ${view}: ${x}`)); if (shots) await p.screenshot({ path: `${shots}/${w}x${h}${z > 1 ? 'z' : ''}-${view}.png` }); }
  await ctx.close(); } }));
T(`Layout: ${checks} views, no problems`, !flags.length, [...new Set(flags)].slice(0, 14).join(' | ')); T('No page errors', !errs.length, [...new Set(errs)].slice(0, 3).join(' | '));
await b.close(); process.exit(report('Fourway', rows) ? 1 : 0);
