/* Fourway — a run from count-in to limb report, and the three panels (Play, Setup, Kit). */
'use strict';
const opt=Object.assign({place:'palace',fx:1,kit:1,music:1,echo:0,remote:1},LS.get('opt',{}));if(!VN[opt.place])opt.place='palace';
const asked=new URLSearchParams(location.search).get('play');if(DR.concat(SG).some(d=>d.id===asked))LS.set('it',asked);
let vn=opt.place,it=DR.find(d=>d.id===LS.get('it',''))||SG.find(d=>d.id===LS.get('it',''))||DR[0],bpm=80,me=new Set(LK),run=null,prev=null,flash={},say={t:'',at:0},raf=0,ended=-1e9,nextStep=null,tab='play',starting=false;
const setBpm=x=>{bpm=Math.max(40,Math.min(160,Math.round(x)))},firstBpm=x=>LS.get('bpm',{})[x.id]||Math.round(x.bpm*.75/5)*5;setBpm(firstBpm(it));
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length,ms=x=>(Math.round(x)>0?'+':'')+Math.round(x),med=a=>{const s=[...a].sort((x,y)=>x-y);return s.length%2?s[s.length>>1]:(s[s.length/2-1]+s[s.length/2])/2};
let toT=0;function toast(m){const e=$('#toast');e.textContent=m;e.hidden=false;clearTimeout(toT);toT=setTimeout(()=>{e.hidden=true},3500)}

/* ---- the notes of an exercise or song */
const bars=x=>x.r?x.r.flatMap(([n,P,h],i)=>[0,1,2,3].map(k=>({P,n:k?'':n,nx:k===3&&x.r[i+1]?x.r[i+1][0]:'',h:h||[],i})))
  :[...x.f].map((c,i)=>{const P={...x.P[c]};if(i===0||x.f[i-1]==='F'){P.C='x.......';P.HH='.'+(P.HH||E).slice(1)}return{P,n:c!==x.f[i-1]&&c==='F'?'Fill':'',nx:x.f[i+1]==='F'?'Fill next':'',h:[],i:c}});
const used=()=>new Set(bars(it).flatMap(b=>Object.entries(b.P).filter(([,s])=>/[^.]/.test(s)).map(([v])=>V[v][2])));
const mineL=l=>me.has(l)||!!it.cal;
function chart(){const spb=60/bpm,st=spb/2,ns=[],bs=bars(it);
  bs.forEach((b,i)=>Object.entries(b.P).forEach(([v,s])=>[...s].forEach((c,k)=>{if(c!=='.'){const l=V[v][2];ns.push({t:(i*8+k)*st,v,l,ch:c,bar:i,r:b.i,mine:mineL(l),dark:b.h.includes(v),hold:i>0&&bs[i-1].P[v]===s})}})));
  const end=bs.length*8*st;if(!it.cal)ns.push({t:end,v:'K',l:'RF',ch:'x',bar:bs.length,r:-1,mine:me.has('RF')&&used().has('RF')});
  ns.sort((a,b)=>a.t-b.t);return{ns,bs,spb,st,end,mine:ns.filter(n=>n.mine)}}

/* ---- run */
let slowSaid=false,syn=null;
async function start(auto){if(starting)return;starting=true;try{
  halt();if(syn)syn.stop();const c=chart();if(!c.mine.length&&!auto){tab='play';show('Switch on at least one limb that this exercise uses.');return}
  audio();if(ac.state!=='running'){await Promise.race([ac.resume(),new Promise(r=>setTimeout(r,400))]);if(ac.state!=='running'){toast('Tap the screen once to switch the sound on, then start again.');return}}
  const w=SoundClock.ready();if(w){toast('Getting the sound ready…');await w}
  if(SoundClock.slow()&&!slowSaid){slowSaid=true;toast(`Your sound arrives ${SoundClock.delay()} ms late (Bluetooth?). Use the speaker or a wire.`)}
  newBus();SoundClock.hold(c.end*1000+20000);
  run={...c,auto,t0:ac.currentTime+.15+c.spb*4,sw:T(),step:-8,ai:0,mi:0,str:0,best:0,ext:0,src:{kit:0,screen:0},open:[0,0]};
  $('#over').hidden=true;$('#menu').textContent='Stop';say={t:auto?'Watch':c.bs[0].n||'Ready',at:T()};run.iv=setInterval(sched,40);awake();sched();loop()
 }finally{starting=false}}
function halt(){if(run){clearInterval(run.iv);endBus();run=null;ended=T();$('#menu').textContent='Setup'}cancelAnimationFrame(raf)}
function sched(){if(!run)return;const h=ac.currentTime+.7;   // booked well ahead, so a frozen screen never makes a sound late
  while(run.step<run.bs.length*8&&run.t0+run.step*run.st<h){const t=Math.max(run.t0+run.step*run.st,ac.currentTime),s=run.step;if(s<0){if(s%2===0)tone(t,s===-8?1300:950,.06,.3,'square')}else back(s>>3,s&7,t,run.spb);run.step++}
  while(run.ai<run.ns.length&&run.t0+run.ns[run.ai].t<h){const n=run.ns[run.ai++];if(!n.mine||run.auto){drum(n.v,n.ch,run.t0+n.t);n.app=1}}}
function light(v){flash[v]=T();const g=$('#kit [data-v="'+v+'"]');if(g){g.classList.add('lit');clearTimeout(g._t);g._t=setTimeout(()=>g.classList.remove('lit'),110)}}
/* src: 'kit' (the module makes its own sound) or 'screen' (touch and keyboard) */
function hit(v,ts,src='screen',art){light(v);const heard=src!=='kit'||opt.echo;
  if(!run){if(heard){audio();drum(v,'x',ac.currentTime)}return}if(run.auto)return;
  const lag=ts&&T()-ts<1000?ts:0,t=now(lag)-(it.cal?0:offOf(src)/1000),win=it.cal?.28:.12;let q=null,bd=win;
  for(const n of run.mine){if(n.t>t+win+.01)break;if(n.v!==v||n.j>0)continue;const e=Math.abs(n.t-t);if(e<bd){bd=e;q=n}}
  if(heard)drum(v,q?q.ch:'x',ac.currentTime);
  if(q){run.src[src]++;if(src==='kit'&&v==='HH'&&q.ch==='o'){run.open[1]++;if(/open/.test(art||''))run.open[0]++}judge(q,t-q.t)}else if(t>-.15)run.ext++}
function judge(n,dt){const a=Math.abs(dt);n.j=a<=.03?2:a<=.07?1:.4;n.dt=dt*1000;n.at=T();burst(n);run.str++;run.best=Math.max(run.best,run.str)}
function upd(){const t=see(),h=now(),b=Math.floor(t/run.spb/4);
  if(b!==run.cb&&b>=0&&run.bs[b]){run.cb=b;if(run.bs[b].n)say={t:run.bs[b].n,at:T()};else if(run.bs[b].nx)say={t:'Next: '+run.bs[b].nx.replace(/ next$/,''),at:T()}}
  for(const n of run.ns){if(n.t>t)break;if(n.app&&!n.lit){n.lit=1;light(n.v)}}
  const late=it.cal?.28:.12+Math.max(0,kitOff(),offS)/1000;
  for(;run.mi<run.mine.length;run.mi++){const n=run.mine[run.mi];if(run.auto&&t>=n.t&&!n.j)judge(n,0);if(n.t>(run.auto?t:h-late))break;if(!n.j){n.j=-1;run.str=0}}
  if(t>run.end+.9)done()}
function loop(){if(!run)return;upd();if(!run)return;draw();raf=requestAnimationFrame(loop)}
let wl=null;async function awake(){try{if(!wl&&navigator.wakeLock){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>{wl=null})}}catch(_){}}

/* ---- the limb report */
function report(r){
  const rows=LK.filter(l=>r.mine.some(n=>n.l===l)).map(l=>{const a=r.mine.filter(n=>n.l===l),d=a.filter(n=>n.dt!=null).map(n=>n.dt),m=d.length?avg(d):0;return{l,p:a.filter(n=>n.j===2).length/a.length,m,s:d.length?Math.sqrt(avg(d.map(x=>(x-m)**2))):0}});
  let pull=null;                                                     // pull: how far a limb shifts on notes it shares with another limb
  rows.forEach(({l})=>rows.forEach(({l:o})=>{if(l===o)return;const at=new Set(r.mine.filter(n=>n.l===o).map(n=>n.t.toFixed(3))),a=r.mine.filter(n=>n.l===l&&n.dt!=null),w=a.filter(n=>at.has(n.t.toFixed(3))),z=a.filter(n=>!at.has(n.t.toFixed(3)));
    if(w.length>3&&z.length>3){const d=avg(w.map(n=>n.dt))-avg(z.map(n=>n.dt));if(!pull||Math.abs(d)>Math.abs(pull.d))pull={l,o,d}}}));
  let hold=null;if(it.r){const f=r.mine.filter(n=>n.bar%4===0&&n.bar>0&&n.hold&&n.bar<r.bs.length);if(f.length>3)hold=Math.round(f.filter(n=>n.j>=1).length/f.length*100)}
  const got=r.mine.filter(n=>n.dt!=null);return{rows,pull,hold,on:Math.round(r.mine.filter(n=>n.j===2).length/r.mine.length*100),got:got.length,all:got.length?avg(got.map(n=>n.dt)):0,src:r.src.kit>=r.src.screen?'kit':'screen'}}
const setOff=(src,x)=>{x=Math.max(-150,Math.min(300,Math.round(x)));if(src==='kit'){offK=x;LS.set('offK',x)}else{offS=x;LS.set('offS',x)}return x};
function done(){const r=run;halt();if(r.auto){tab='play';show('That was the app. Now you.');return}
  const R=report(r),low=n=>L[n].toLowerCase(),inp=R.src==='kit'?'kit':'screen';
  if(it.cal){const d=r.mine.filter(n=>n.dt!=null).map(n=>n.dt);if(d.length<12){result(`<h2>Not enough hits</h2><p>Only ${d.length} of ${r.mine.length} clicks had a snare hit near them. Nothing was changed.</p>`,[['Try again',()=>start(false)],['Back',()=>pick(DR[0])]]);return}
    const m=med(d),sp=Math.sqrt(avg(d.map(x=>(x-m)**2))),x=setOff(R.src,m);logRun(`Timing check (${inp}): delay ${x} ms, spread ±${Math.round(sp)} ms`);
    result(`<h2>${R.src==='kit'?'Kit':'Screen'} delay set to ${x} ms</h2><p>Measured from ${d.length} hits, with a spread of ±${Math.round(sp)} ms.${sp>30?' That spread is wide, so repeat it once at an easy volume.':''}</p><p class="mut">Used in this game only. DrumPath keeps its own setting.</p>`,[['Play a drill',()=>pick(DR[0])],['Measure again',()=>start(false)]]);return}
  const wk=[...R.rows].sort((a,b)=>a.p-b.p)[0],pair=it.r?SG.find(s=>s.sk===it.id):DR.find(d=>d.id===it.sk);let tip,act=null;
  if(R.got<r.mine.length*.45){tip=me.size>1?'Too much at once. Let the app play one limb, or slow down.':'Slow down and let the notes come to you.';act=['10 BPM slower',()=>{setBpm(bpm-10);start(false)}]}
  else if(Math.abs(R.all)>28&&R.rows.every(x=>Math.sign(x.m)===Math.sign(R.all)&&x.s<30)){const to=offOf(R.src)+R.all;tip=`Every limb is ${R.all>0?'late':'early'} by about ${Math.abs(Math.round(R.all))} ms. That is probably the ${inp}’s delay, not you.`;act=['Correct the delay',()=>{toast(`${inp==='kit'?'Kit':'Screen'} delay is now ${setOff(R.src,to)} ms.`);start(false)}]}
  else if(R.pull&&Math.abs(R.pull.d)>=12){const{l,o,d}=R.pull;tip=`Your ${low(l)} plays ${Math.abs(Math.round(d))} ms ${d>0?'later':'earlier'} when the ${low(o)} joins it. Practise just those two, slower.`;act=['Drill those two',()=>{me=new Set([l,o]);setBpm(bpm-10);start(false)}]}
  else if(wk.p<.75){tip=`${L[wk.l]} is the loosest, at ${Math.round(wk.p*100)}% on time. Play it alone once, then all together.`;act=[L[wk.l]+' alone',()=>{me=new Set([wk.l]);start(false)}]}
  else{tip='Steady. Go up 5 BPM.';act=['5 BPM faster',()=>{setBpm(bpm+5);start(false)}]}
  const all=[...used()].every(l=>me.has(l));if(all){const b=LS.get('best',{}),o=b[it.id];if(!o||bpm>o.bpm||(bpm===o.bpm&&R.on>o.on)){if(R.on>=60||!o){b[it.id]={bpm,on:R.on};LS.set('best',b)}}}
  logRun(`${it.n} @ ${bpm} (${inp}${all?'':', '+LK.filter(l=>me.has(l)).join('+')+' only'}): ${R.on}% on time; ${R.rows.map(x=>`${x.l} ${Math.round(x.p*100)}% ${ms(x.m)}±${Math.round(x.s)}`).join(', ')}${R.pull?`; pull ${R.pull.o} on ${R.pull.l} ${ms(R.pull.d)}`:''}; ${r.ext} extra${r.open[1]?`; open hats ${r.open[0]}/${r.open[1]}`:''}; ${fps} fps`);
  result(`<h2>${it.n}: ${R.on}% on time</h2><p><b>${tip}</b></p><table><tr><th>Limb</th><th>On time</th><th>Average</th><th>Spread</th></tr>${R.rows.map(x=>`<tr><td>${L[x.l]}</td><td>${Math.round(x.p*100)}%</td><td>${ms(x.m)} ms</td><td>±${Math.round(x.s)} ms</td></tr>`).join('')}</table><p>${R.hold!=null?`Held through changes: <b>${R.hold}%</b>. `:''}${R.pull?`Biggest pull: <b>${low(R.pull.o)} on ${low(R.pull.l)}, ${ms(R.pull.d)} ms</b>. `:''}${r.ext} extra hits, best streak ${r.best}, ${bpm} BPM.</p>${r.open[1]?`<p>Open hats heard as open: <b>${r.open[0]} of ${r.open[1]}</b>.</p>`:''}`,[['Again',()=>start(false)],act,pair&&[(it.r?'Song: ':'Drill: ')+pair.n,()=>pick(pair)]].filter(Boolean),1)}
function logRun(x){const a=LS.get('log',[]);a.unshift(new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+' '+x);LS.set('log',a.slice(0,30))}

/* ---- panels */
const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const chip=(a,on,t)=>`<button class="chip" data-a="${a}" aria-pressed="${!!on}">${t}</button>`;
const hint=()=>KIT.names.length&&opt.remote?`<p class="mut hint">At the kit: crash twice to play${nextStep?', high tom twice for the next step':''}.</p>`:'';
function result(html,btns,next=1){tab='res';nextStep=btns[next]?btns[next][1]:null;$('#panel').innerHTML=`<div class="body">${html}</div><div class="foot">${btns.map((b,i)=>`<button class="${i?'sec':'big'}" data-b="${i}">${b[0]}</button>`).join('')}<button class="sec" data-a="tab:play">All drills</button>${hint()}</div>`;$('#panel')._b=btns;$('#over').hidden=false;idle();kit()}
function show(msg){if(run)return;if(syn){syn.stop();syn=null}nextStep=null;$('#panel')._b=null;const tabs=`<div class="tabs" role="tablist">${[['play','Play'],['setup','Setup'],['kit','Kit']].map(([k,n])=>`<button role="tab" data-a="tab:${k}" aria-selected="${tab===k}">${n}${k==='kit'&&KIT.names.length?' ✓':''}</button>`).join('')}<a href="../#game">DrumPath</a></div>`;let h,f='';
  if(tab==='setup')h=`<h3 style="margin-top:0">Place</h3><div class="row">${Object.keys(VN).map(k=>chip('place:'+k,k===vn,VN[k][0])).join('')}</div>
    <h3>Effects</h3><div class="row">${['Calm','Full'].map((x,i)=>chip('fx:'+i,i===opt.fx,x)).join('')}</div>
    <h3>Kit drawing</h3><div class="row">${[[1,'Clear'],[2,'Faint'],[0,'Hidden']].map(([i,x])=>chip('kit:'+i,i===opt.kit,x)).join('')}</div>
    <h3>Backing</h3><div class="row">${chip('music:1',opt.music,'Music')}${chip('music:0',!opt.music,'Click only')}</div>
    <h3>Screen and keyboard delay</h3><div class="row"><button class="chip" data-a="offS:-5" aria-label="5 milliseconds less">−5</button><span class="val">${offS} ms</span><button class="chip" data-a="offS:5" aria-label="5 milliseconds more">+5</button></div>
    <h3>Screen</h3><div class="row"><button class="chip" data-a="full">Full screen</button><a class="chip" style="display:inline-flex;align-items:center;color:inherit;text-decoration:none" href="../#game">Open DrumPath</a></div>
    <p class="mut" style="margin-top:10px">${fps?`Last run: ${fps} frames a second${lowQ?', with the picture simplified to keep up':''}. `:''}Keys: D pedal, F snare, J hi-hat or ride, Space kick, T Y G toms, H crash.</p>`;
  else if(tab==='sync')h='<h2>Sync check</h2><div id="synck"></div>';
  else if(tab==='kit')h=`<p>${KIT.names.length?`<span class="ok">Connected:</span> ${esc(KIT.names.join(', '))}`:KIT.err?`<span class="bad">${esc(KIT.err)}</span>`:'Plug the module into the tablet with USB, then connect.'}</p>
    <div class="row" style="margin-top:8px"><button class="chip" data-a="connect">${KIT.names.length?'Reconnect':'Connect the kit'}</button><button class="chip" data-a="cal">Timing check</button><button class="chip" data-a="tab:sync">Sync check</button><button class="chip" data-a="copy">Copy kit report</button></div>
    <h3>Last hits</h3><div class="log" id="klog"></div>
    <h3>Kit delay</h3><div class="row"><button class="chip" data-a="offK:-5" aria-label="5 milliseconds less">−5</button><span class="val">${kitOff()} ms</span><button class="chip" data-a="offK:5" aria-label="5 milliseconds more">+5</button><span class="mut">${offK==null?(KIT.from==='DrumPath'?'from DrumPath':'not measured yet'):'set in this game'}</span></div>
    <h3>Picture delay on this device</h3><div class="row"><button class="chip" data-a="pic:-5" aria-label="Picture 5 milliseconds earlier">−5</button><span class="val">${SoundClock.pic} ms</span><button class="chip" data-a="pic:5" aria-label="Picture 5 milliseconds later">+5</button><span class="mut">shared with DrumPath; moves the picture, not your score</span></div>
    <h3>Sound of your own hits</h3><div class="row">${chip('echo:0',!opt.echo,'Module only')}${chip('echo:1',opt.echo,'Module and tablet')}</div>
    <h3>Start from the kit</h3><div class="row">${chip('remote:1',opt.remote,'On')}${chip('remote:0',!opt.remote,'Off')}</div>
    <h3>Assign a pad</h3><p class="mut">Pads come from ${KIT.from==='DrumPath'?'your DrumPath setup':'the Nitro’s standard notes'}. Pick one, then hit it.</p><div class="row" style="margin-top:6px">${Object.keys(V).map(v=>chip('learn:'+v,KIT.learn===v,V[v][0])).join('')}</div>`;
  else{tab='play';const u=used(),b=LS.get('best',{})[it.id];h=`<h2>${it.n}${it.l?` <span class="mut" style="font-weight:400;font-size:17px">lesson ${it.l}</span>`:''}</h2><p>${msg?`<b>${msg}</b>`:it.d}${b&&!msg?` <span class="mut">Best: ${b.on}% at ${b.bpm} BPM.</span>`:''}</p>
    <div class="row" style="margin-top:10px"><button class="chip" data-a="bpm:-5" aria-label="5 BPM slower">−5</button><span class="val">${bpm} BPM</span><button class="chip" data-a="bpm:5" aria-label="5 BPM faster">+5</button><span class="mut">goal ${it.bpm}</span></div>
    ${it.cal?'':`<h3>I play (the app plays the rest)</h3><div class="row">${LK.map(l=>u.has(l)?chip('limb:'+l,me.has(l),L[l]):'').join('')}</div>`}
    <h3>Drills</h3><div class="row">${DR.map(x=>chip('pick:'+x.id,x===it,x.n)).join('')}</div><h3>Songs</h3><div class="row">${SG.map(x=>chip('pick:'+x.id,x===it,x.n)).join('')}</div>`;
    f=`<div class="foot"><button class="big" data-a="go">Play</button><button class="sec" data-a="watch">Watch it first</button>${hint()}</div>`}
  const o=$('#panel .body'),sc=o&&$('#panel')._t===tab?o.scrollTop:0;$('#panel').innerHTML=tabs+`<div class="body">${h}</div>`+f;$('#panel')._t=tab;$('#panel .body').scrollTop=sc;$('#over').hidden=false;if(tab==='sync'){audio();syn=syncCheck($('#synck'),{ctx:ac,cls:{b:'sec',pri:'big'},save:v=>{SoundClock.setPic(v);tab='kit';show();toast(`Picture delay saved: ${SoundClock.pic} ms.`)},close:()=>{tab='kit';show()}})}$('#menu').textContent=tab==='setup'?'Play':'Setup';kitLog();idle();kit()}
function kitLog(){const e=$('#klog');if(e)e.textContent=KIT.last.join('\n')||'Nothing yet. Hit a pad.'}
function kitChanged(){if(!run&&tab!=='res'&&tab!=='sync')show();else if(!run&&KIT.names.length)toast('Kit connected.')}
function pick(x){halt();it=x;setBpm(it.cal?it.bpm:firstBpm(it));me=new Set(LK);if(!it.cal)LS.set('it',it.id);tab='play';show()}
const ALL=[...DR,...SG,CAL];
$('#panel').addEventListener('click',async e=>{const q=e.target.closest('button');if(!q)return;const P=$('#panel');if(q.dataset.b){const b=P._b[+q.dataset.b];return b[1]()}
  const[a,x]=(q.dataset.a||'').split(':');if(!a)return;
  if(a==='go')return start(false);if(a==='watch')return start(true);if(a==='tab'){tab=x;if(it.cal&&x==='play')return pick(DR[0]);return show()}
  if(a==='pick')return pick(ALL.find(d=>d.id===x));if(a==='cal'){pick(CAL);return start(false)}
  if(a==='bpm'){setBpm(bpm+ +x);const m=LS.get('bpm',{});m[it.id]=bpm;LS.set('bpm',m)}
  else if(a==='limb')me.has(x)?me.delete(x):me.add(x);
  else if(a==='place'){vn=opt.place=x;scene()}
  else if(a==='pic')SoundClock.setPic(SoundClock.pic+ +x);else if(a==='offS')setOff('screen',offS+ +x);else if(a==='offK')setOff('kit',kitOff()+ +x);
  else if(a==='learn'){KIT.learn=KIT.learn===x?null:x;if(KIT.learn&&!KIT.names.length)toast('Connect the kit first.')}
  else if(a==='connect')return connectKit();
  else if(a==='copy'){const t=kitReport();try{await navigator.clipboard.writeText(t);toast('Kit report copied. Paste it into the chat.')}catch(_){$('#klog').textContent=t;toast('Select and copy the text under Last hits.')}return}
  else if(a==='full'){try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch(_){toast('Full screen isn’t available here.')}return}
  else if(a in opt){opt[a]=+x;if(a==='kit')layout()}
  LS.set('opt',opt);show()});
$('#menu').onclick=()=>{if(run){halt();tab='play'}else tab=tab==='setup'?'play':'setup';if(it.cal&&tab==='play')return pick(DR[0]);show()};
$('#kit').addEventListener('pointerdown',e=>{const q=e.target.closest('[data-v]');if(q){e.preventDefault();hit(q.dataset.v,e.timeStamp)}});
const KM={d:'HP',f:'S',' ':'K',t:'T1',y:'T2',g:'T3',h:'C'};
addEventListener('keydown',e=>{if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||!run)return;if(e.key==='Escape'){halt();tab='play';return show()}
  const k=e.key.toLowerCase();let v=KM[k];if(k==='j'){const b=run.bs[Math.max(0,Math.min(run.bs.length-1,Math.floor((now()+.1)/run.spb/4)))];v=b.P.R?'R':'HH'}if(v){e.preventDefault();hit(v,e.timeStamp)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&run){halt();tab='play';show('Stopped, because you left the page.')}});
/* the first touch unlocks sound, so later starts can come from the kit alone */
addEventListener('pointerdown',()=>audio(),{once:true,capture:true});

addEventListener('resize',layout);layout();scene();show();
loadKit().then(()=>{if(!run&&tab!=='res'&&tab!=='sync')show();if(navigator.permissions&&navigator.requestMIDIAccess)navigator.permissions.query({name:'midi'}).then(p=>{if(p.state==='granted')connectKit()}).catch(()=>{})});
document.fonts&&document.fonts.ready.then(()=>{if(!run)draw()});
