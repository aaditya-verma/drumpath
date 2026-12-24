/* DrumPath — Game tab (v37): the way into Fourway (game/, a separate page). Shows what to play next and your best runs.
   Reads the game's own storage (localStorage fourway.*), never writes it, and saves nothing to DrumPath's state.
   Names, lessons and goal tempos mirror game/js/data.js; gameTests() in tools/headless/game.mjs compares the two. */
'use strict';
const GM_DRILLS=[   // easiest first (build/game-brief.md §3)
  {id:'dark',n:'Lights out',l:'1.5.03',bpm:80,d:'Lanes go dark one by one. Keep the beat from memory.'},
  {id:'left',n:'Left hand moves',l:'2.4.04',bpm:80,d:'Hats and kick stay, the snare moves.'},
  {id:'kick',n:'Kick moves',l:'2.4.05',bpm:80,d:'Hats and snare stay, your right foot moves.'},
  {id:'add',n:'Add a limb',l:'2.4.06',bpm:80,d:'One limb joins every four bars.'},
  {id:'foot',n:'Pedal moves',l:'3.4.04',bpm:75,d:'Your left foot goes from beats to off-beats.'},
  {id:'swap',n:'Swap roles',l:'4.4.01',bpm:75,d:'Hand and foot trade the beat and the off-beat.'}];
const GM_SONGS=[{id:'bus',n:'Night Bus',bpm:92,d:'Rock 8ths. Goes with Kick moves.'},{id:'keh',n:'Keherwa Highway',bpm:96,d:'An eight-beat folk cycle. Goes with Left hand moves.'},{id:'dis',n:'Monsoon Disco',bpm:112,d:'Open hats and a busy pedal. Goes with Pedal moves.'}];
const gmGet=(k,d)=>{try{const x=JSON.parse(localStorage.getItem('fourway.'+k));return x==null?d:x;}catch(_){return d;}};
const gmHost=()=>typeof isClaudeHost==='function'&&isClaudeHost();
const gmDone=(x,b)=>!!(b[x.id]&&b[x.id].on>=85&&b[x.id].bpm>=x.bpm);
const gmNext=b=>GM_DRILLS.find(x=>!gmDone(x,b))||GM_SONGS.find(x=>!gmDone(x,b))||GM_SONGS[0];
function gmOpen(id){const q=id?'?play='+encodeURIComponent(id):'';if(gmHost()){window.open(TABLET_URL.replace(/\/?$/,'/')+'game/'+q,'_blank','noopener');return;}location.href='game/'+q;}
function gmRow(x,b){const r=b[x.id];return `<div class="lrow gmrow" data-gm="${x.id}"><button class="sm" data-gm="${x.id}" aria-label="Play ${esc(x.n)}">Play</button><span class="gmt"><b>${esc(x.n)}</b><span class="mut">${esc(x.d)}</span><span class="mut">${r?`Best ${r.on}% at ${r.bpm} BPM · goal`:'Goal'} ${x.bpm} BPM</span></span>${gmDone(x,b)?'<span class="chip ms">Done</span>':''}</div>`;}
VP.game={tab:'play',m:null,lv:null};
function renderGame(){const b=gmGet('best',{}),nx=gmNext(b),any=Object.keys(b).length;
  view.innerHTML=`<h1>Game</h1><p class="sub">Fourway: four lanes, one for each hand and foot. It trains your limbs to move independently, then uses that in a song.</p>
  <div class="seg" role="group" aria-label="Game" style="margin-bottom:12px"><button class="${VP.game.tab==='map'?'':'on'}" data-gmc="tab:play">Play</button><button id="gmmapb" class="${VP.game.tab==='map'?'on':''}" data-gmc="tab:map">Lesson map</button></div>
  ${VP.game.tab==='map'?gmMapHtml():`  <section class="card" id="gmnext"><div class="note-k">${any?'Up next':'Start here'}</div><div class="h2" style="margin:0 0 4px">${esc(nx.n)}</div><p style="margin:0 0 12px">${esc(nx.d)}</p>
   <div class="row"><button class="pri" data-gm="${nx.id}">Play</button>${nx.l?`<button data-open="${nx.l}">Lesson ${nx.l}</button>`:''}</div>
   ${gmHost()?'<p class="mut" style="margin:10px 0 0">The game opens in the tablet app, because the kit can’t connect inside claude.ai.</p>':''}</section>
  <h2>Drills</h2><div class="list" id="gmdrills">${GM_DRILLS.map(x=>gmRow(x,b)).join('')}</div>
  <h2>Songs</h2><div class="list" id="gmsongs">${GM_SONGS.map(x=>gmRow(x,b)).join('')}</div>
  <p class="mut" style="margin-top:14px">Done means 85% on time with all limbs at the goal tempo. Best runs are kept on this device. Game runs don’t change your lessons, streak or readiness yet.</p>`}`;}
/* ---------- lesson map: which game mode trains which lesson (sorted by Claude, 24 Dec 2026; the owner corrects it HERE, the only copy) ---------- */
const GM_MODES={dark:['Lights out',1],left:['Left hand moves',1],kick:['Kick moves',1],add:['Add a limb',1],foot:['Pedal moves',1],swap:['Swap roles',1],song:['Songs',1],
  hands:['Hands first',0],fill:['Fill and return',0],feel:['Feel shift',0],loud:['Loud and soft',0],right:['Right hand moves',0],feet:['Feet alone',0],stay:['Stays in lessons',-1]};
const GM_MAP={
  dark:'1.7.01 1.5.03 2.1.06 2.7.01 3.7.01 3.7.02 4.7.01',
  left:'2.3.06 2.4.02 2.4.04 3.2.04 3.2.07 3.3.06 3.4.02 4.2.05 4.7.03',
  kick:'2.4.01 2.4.03 2.4.05 2.5.01 3.4.03 3.5.02 3.6.02 4.2.06 4.4.02 4.5.01 4.5.03',
  add:'1.5.01 1.5.02 1.5.03 2.4.06 3.4.06',
  foot:'2.4.06 3.2.05 3.2.06 3.4.04 3.5.06 4.4.02 4.5.07',
  swap:'3.5.04 4.4.01',
  song:'1.6.04 1.8.01 2.5.01 2.5.02 2.8.01 3.5.02 3.5.03 3.5.04 3.5.05 3.5.06 3.7.03 3.8.01 4.5.01 4.5.04 4.5.06 4.5.07 4.5.08 4.7.02 4.8.01',
  hands:'1.2.02 2.1.02 2.1.03 2.1.04 2.1.07 2.2.02 2.3.01 2.3.02 2.3.03 2.3.04 2.3.05 2.3.06 3.1.01 3.1.02 3.1.03 3.2.01 3.2.03 3.3.01 3.3.02 3.3.03 3.3.05 3.3.07 3.3.09 4.1.02 4.2.04 4.3.01 4.3.02 4.3.03 4.3.04 4.3.05 4.3.06',
  fill:'1.6.01 1.6.02 1.6.03 1.6.04 2.3.02 2.3.04 2.6.01 2.6.02 3.3.02 3.3.04 3.3.08 3.3.10 3.6.01 4.3.07 4.5.02 4.5.04 4.5.05 4.5.09',
  feel:'3.1.02 3.1.03 3.5.05 4.1.01 4.1.02 4.1.03 4.1.04 4.1.05 4.5.05 4.5.06 4.5.07 4.5.08 4.5.09 4.7.03',
  loud:'3.2.01 3.2.02 3.2.07 3.4.02 3.4.05 3.5.03 4.2.01 4.2.02 4.2.03 4.2.05 4.4.03',
  right:'1.2.06 2.5.02 3.4.01 3.5.01 4.2.03',
  feet:'1.2.03 1.2.04 1.2.05 2.2.01 4.2.07',
  stay:'0.2.01 0.2.02 0.2.03 0.1.01 0.2.04 0.7.01 1.2.01 2.1.01 2.1.05 3.1.04 3.1.05'};
const GM_OF={};Object.entries(GM_MAP).forEach(([m,ids])=>ids.split(' ').forEach(id=>(GM_OF[id]=GM_OF[id]||[]).push(m)));
const gmModes=id=>GM_OF[id]||[],gmLive=id=>gmModes(id).some(m=>GM_MODES[m][1]===1);
const gmCards=ls=>new Set(ls.flatMap(l=>thLessonCards(l.id)));
/* on a lesson page: play its drill in the game */
function gmLessonLine(id){const ms=gmModes(id).filter(m=>GM_MODES[m][1]===1&&m!=='song');return ms.length?`<div class="row gmles"><span class="mut">In the game:</span>${ms.map(m=>`<button class="sm" data-gm="${m}">${GM_MODES[m][0]}</button>`).join('')}</div>`:'';}
function gmMapHtml(){const p=VP.game,lv=[...new Set(LESSONS.map(l=>l.lv))].sort((a,b)=>a-b),inM=(m,v)=>LESSONS.filter(l=>gmModes(l.id).includes(m)&&(v==null||l.lv===v)),ks=Object.keys(GM_MODES);
  const live=LESSONS.filter(l=>gmLive(l.id)),stay=inM('stay'),plan=LESSONS.length-live.length-stay.length,linked=gmCards(LESSONS).size;
  if(!GM_MODES[p.m]){p.m=gmNext(gmGet('best',{})).l?gmNext(gmGet('best',{})).id:'song';p.lv=null;}
  const sel=inM(p.m,p.lv),cards=gmCards(sel),kind=GM_MODES[p.m][1];
  const row=m=>{const t=inM(m);return `<tr class="${GM_MODES[m][1]===1?'':'gmoff'}"><th class="gmh"><button data-gmc="${m}:" class="${p.m===m&&p.lv==null?'on':''}">${GM_MODES[m][0]}</button></th>${lv.map(v=>{const n=inM(m,v).length;return `<td>${n?`<button data-gmc="${m}:${v}" class="${p.m===m&&p.lv===v?'on':''}" aria-label="${GM_MODES[m][0]}, Level ${v}: ${n} lessons">${n}</button>`:''}</td>`;}).join('')}<td class="gmn">${t.length}</td><td class="gmn">${gmCards(t).size}</td></tr>`;};
  const grp=(t,f)=>`<tr class="gmg"><td colspan="${lv.length+3}">${t}</td></tr>${ks.filter(k=>GM_MODES[k][1]===f).map(row).join('')}`;
  return `<section class="card" id="gmmap"><p style="margin:0 0 10px"><b>${live.length} of ${LESSONS.length} lessons</b> can be practised in the game today. ${plan} more wait for new drill types, and ${stay.length} stay in lessons. A lesson can train more than one thing, so it can count in several rows.</p>
   <table class="gmx"><thead><tr><th class="gmh">Trains</th>${lv.map(v=>`<th>L${v}</th>`).join('')}<th class="gmn">All</th><th class="gmn">Theory</th></tr></thead><tbody>${grp('Playable now',1)}${grp('Planned drills',0)}${grp('Not for the game',-1)}</tbody></table>
   <p class="mut" style="margin:10px 0 0">L0 to L${lv[lv.length-1]} are lesson levels; Theory counts linked cards. ${linked} of ${Object.keys(THC).length} theory cards link to a lesson. The rest have no kit lesson yet.</p></section>
  <h2 id="gmsel">${GM_MODES[p.m][0]}${p.lv==null?'':' · Level '+p.lv}</h2><p class="mut" style="margin:0 0 10px">${sel.length} lesson${sel.length===1?'':'s'}, ${cards.size} theory card${cards.size===1?'':'s'}.${kind===0?' This drill isn’t built yet.':''}</p>
  ${kind===1&&p.m!=='song'?`<div class="row" style="margin-bottom:10px"><button class="pri" data-gm="${p.m}">Play ${GM_MODES[p.m][0]}</button></div>`:''}
  <div class="list">${sel.map(l=>{const c=thLessonCards(l.id),un=c.find(x=>!thSt(x))||c[0];return `<div class="lrow gmrow" data-open="${l.id}"><span class="idx">${l.id}</span><span class="gmt"><b>${esc(l.t)}</b><span class="mut">${c.length?`Theory: ${esc(THC[un].t)}${c.length>1?` and ${c.length-1} more`:''}`:'No theory card'}</span></span>${chip(statusOf(l))}</div>`;}).join('')||'<p class="mut" style="padding:0 16px">No lessons here.</p>'}</div>`;}
document.addEventListener('click',e=>{const q=e.target.closest('[data-gmc]');if(!q)return;const[m,v]=q.dataset.gmc.split(':');if(m==='tab')VP.game.tab=v;else{VP.game.m=m;VP.game.lv=v===''?null:+v;}render();if(m!=='tab'){const h=$('#gmsel');if(h&&h.getBoundingClientRect().top>innerHeight-120)h.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'center'});}});
document.addEventListener('click',e=>{const q=e.target.closest('[data-gm]');if(q)gmOpen(q.dataset.gm);});
if(location.hash==='#game'){cur='game';try{history.replaceState(null,'',location.pathname+location.search);}catch(_){}}   // coming back from the game
addEventListener('pageshow',e=>{if(e.persisted&&cur==='game')render();});
