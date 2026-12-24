/* Shared sound clock (S1, D-047, RULES C11) — used by DrumPath and Fourway. Anything that moves, lights up or counts with a
   sound asks this clock when that sound is HEARD; nothing reads currentTime or outputLatency by itself.
   How: the audio clock moves in small jumps, so its leading edge over the last second is followed with the smooth system timer;
   the delay the device reports is read the whole time (tablets report it late), median of the last 0.6 s. Small errors are
   corrected slowly (no visible step), a pause or a new delay at once.
     use(ctx, extraMs)  follow this context (extraMs: delay inside the app's own sound chain)
     hold(ms)           keep the sound output awake and the clock fresh for this long (an inaudible signal)
     ready()            null when the delay is known, else a promise (only right after the first sound of a visit, about 1.2 s)
     heard(sec)         audio time → system time (ms) at which it is heard
     pos(ms?)           system time (default now) → the audio time (s) being heard then
     see()              system time for drawing = now − this device's picture delay (pic, set by the Sync check; never used for scoring) */
'use strict';
const SoundClock=(()=>{
  const WIN=1000,SHORT=250,SNAP=25,KEY='drumpath.picdelay',P=()=>performance.now();
  let c=null,extra=0,q=[],lq=[],E=null,L=0,H=null,hAt=0,born=null,la=-1,laAt=0,stalled=false,until=0,iv=0,ks=null;
  const span=a=>a.length>1?a[a.length-1][0]-a[0][0]:0,top=a=>{let m=-1e15;for(const x of a)if(x[1]>m)m=x[1];return m;};
  const report=()=>Math.max(0,Math.min(500,((c.outputLatency||0)+(c.baseLatency||0))*1000||0));
  function use(ctx,ms){if(ctx===c)return;release();c=ctx;extra=ms||0;q=[];lq=[];E=H=born=null;la=-1;stalled=false;
    ctx.addEventListener('statechange',()=>{if(ctx===c)q=[];});}   // after a pause only fresh readings count
  function tick(){
    if(!c)return;const p=P(),a=c.currentTime*1000;
    if(c.state!=='running'){if(H===null){L=report();E=a-p;H=E-L-extra;hAt=p;}return;}
    if(born===null)born=p;
    if(a===la){if(p-laAt>120)stalled=true;}else{if(stalled){q=[];stalled=false;}la=a;laAt=p;}
    if(!stalled)q.push([p,a-p]);
    lq.push([p,report()]);while(q.length&&q[0][0]<p-WIN)q.shift();while(lq[0][0]<p-600)lq.shift();
    if(q.length){const m=top(q);if(E===null||m>E||(q.length>=8&&span(q)>=100))E=m;
      const s=q.filter(x=>x[0]>p-SHORT);if(s.length>=6&&span(s)>=100){const n=top(s);if(n<E-30){q=s;E=n;}}}   // the sound stopped for a moment
    const r=lq.map(x=>x[1]).sort((x,y)=>x-y);L=r[r.length>>1];
    if(E===null)return;const T=E-L-extra;
    if(H===null||Math.abs(T-H)>SNAP)H=T;else H+=(T-H)*(1-Math.exp(-(p-hAt)/250));hAt=p;
  }
  function release(){clearInterval(iv);iv=0;if(ks){try{ks.stop();ks.disconnect();}catch(_){}ks=null;}}
  function hold(ms){if(!c)return;until=Math.max(until,P()+ms);
    if(!ks)try{const g=c.createGain();g.gain.value=1e-7;ks=c.createConstantSource();ks.connect(g).connect(c.destination);ks.start();}catch(_){ks=null;}   // −140 dB: the browser switches a silent output off after a while, and the delay it reports starts again
    if(!iv)iv=setInterval(()=>{tick();if(P()>until)release();},20);tick();}
  const settled=()=>!!c&&c.state==='running'&&born!==null&&H!==null&&P()-born>=1200;
  function ready(){tick();if(settled())return null;const end=P()+1500;return new Promise(ok=>{const t=()=>{tick();if(settled()||P()>end)ok();else setTimeout(t,20);};t();});}
  const api={pic:0,use,hold,ready,tick,
    heard:s=>{tick();return s*1000-H;},
    pos:ms=>{tick();return((ms==null?P():ms)+H)/1000;},
    see:()=>P()-api.pic,
    delay:()=>Math.round(L),
    slow:()=>L>120,   // most likely Bluetooth
    load(){try{const x=JSON.parse(localStorage.getItem(KEY));api.pic=x&&isFinite(x.ms)?+x.ms:0;}catch(_){api.pic=0;}},
    setPic(ms,keep=true){api.pic=Math.max(-200,Math.min(400,Math.round(ms)));if(keep)try{localStorage.setItem(KEY,JSON.stringify({ms:api.pic,at:Date.now()}));}catch(_){}return api.pic;}};
  api.load();addEventListener('pageshow',e=>{if(e.persisted)api.load();});   // set in the other app meanwhile
  return api;
})();

/* Sync check: finds this device's picture delay by eye. It asks what happened (never "move it"), starts with big steps that
   shrink, and waits for the change to be seen before the next answer. The result is the middle of the range that looks together. */
function syncStair(start){   // pic = the picture came first, same = together, snd = the sound came first
  const LO=-200,HI=400,cl=x=>Math.max(LO,Math.min(HI,Math.round(x)));let lo=null,hi=null,ok=[],x=cl(start||0),n=0;
  const s={get x(){return x;},get n(){return n;},done:false,value:null,answer(a){
    if(s.done)return s;n++;
    if(a==='pic'){lo=x;ok=ok.filter(v=>v>x);if(hi!==null&&hi<=x)hi=null;}
    else if(a==='snd'){hi=x;ok=ok.filter(v=>v<x);if(lo!==null&&lo>=x)lo=null;}
    else{ok.push(x);if(lo!==null&&lo>=x)lo=null;if(hi!==null&&hi<=x)hi=null;}
    const fin=v=>{s.done=true;s.value=cl(v);x=s.value;return s;};
    if(!ok.length){
      if(lo!==null&&hi!==null){if(hi-lo<=16)return fin((lo+hi)/2);x=cl((lo+hi)/2);}
      else{const at=x;x=cl(x+(lo!==null?80:-80));if(x===at)return fin(x);}
    }else{const a0=Math.min(...ok),a1=Math.max(...ok),gl=lo===null?(a0<=LO?0:1e9):a0-lo,gh=hi===null?(a1>=HI?0:1e9):hi-a1;
      if((gl<=24&&gh<=24)||n>=16)return fin(((lo===null?a0:(a0+lo)/2)+(hi===null?a1:(a1+hi)/2))/2);
      x=gl>=gh?(lo===null?cl(a0-60):cl((a0+lo)/2)):(hi===null?cl(a1+60):cl((a1+hi)/2));}
    if(n>=16)return fin(x);return s;}};
  return s;}
/* Draws the check into a host's own sheet or panel; stops by itself when that is closed. o: ctx, cls {b, pri}, save(ms), close() */
function syncCheck(el,o){
  const c=o.ctx,per=800,b=o.cls||{b:'',pri:'pri'},bt=(k,t,p)=>`<button class="${p?b.pri:b.b}" data-sy="${k}" style="min-height:48px;flex:1 1 130px">${t}</button>`;
  let st=syncStair(SoundClock.pic),t0=null,nx=0,bus=null,openAt=0,raf=0,iv=0,dead=false;
  const ask=()=>bt('pic','Flash came first')+bt('same','Same time')+bt('snd','Click came first');
  el.innerHTML=`<div class="synck"><p class="sy-t" style="margin:0 0 8px" role="status" aria-live="polite">Watch the dot land on the line. Which comes first, the flash or the click?</p>
    <div class="sy-s" aria-hidden="true" style="position:relative;height:clamp(96px,26vh,190px);border-radius:14px;background:#0c1116;overflow:hidden"><i class="sy-l" style="position:absolute;left:12%;right:12%;bottom:30px;height:4px;border-radius:2px;background:#fff"></i><i class="sy-f" style="position:absolute;inset:0;background:#8fe6ff;opacity:0"></i><i class="sy-d" style="position:absolute;left:50%;top:0;width:28px;height:28px;margin-left:-14px;border-radius:50%;background:#7cc7a2"></i></div>
    <div class="sy-b" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">${ask()}</div><p class="sy-n" style="margin:8px 0 0;font-size:14px;opacity:.8">Use the speaker you practise with. About 8 answers.</p></div>`;
  const $q=s=>el.querySelector(s),dot=$q('.sy-d'),fl=$q('.sy-f'),box=$q('.sy-s'),btns=on=>el.querySelectorAll('[data-sy="pic"],[data-sy="same"],[data-sy="snd"]').forEach(x=>{x.disabled=!on;x.style.opacity=on?1:.45;});
  function stop(){if(dead)return;dead=true;clearInterval(iv);cancelAnimationFrame(raf);if(bus)try{bus.disconnect();}catch(_){}}
  function book(){if(!el.isConnected||!$q('.synck'))return stop();while(t0!==null&&t0+nx*per/1000<c.currentTime+.7){const t=t0+nx++*per/1000;if(t<c.currentTime)continue;const os=c.createOscillator(),g=c.createGain();os.frequency.value=1500;g.gain.setValueAtTime(.6,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);os.connect(g).connect(bus);os.start(t);os.stop(t+.06);}SoundClock.hold(5000);}
  function frame(){if(dead)return;if(!$q('.synck')||!el.isConnected)return stop();const now=performance.now();
    if(t0!==null){const ph=(SoundClock.pos(now-st.x)-t0)*1000,k=((ph%per)+per)%per,h=box.clientHeight-30-28,u=k/per;   // lands exactly on the beat, bounces up in between
      dot.style.transform=`translateY(${h*(1-4*u*(1-u)*.92)}px)`;fl.style.opacity=ph>=0&&k<90?.55*(1-k/90):0;}
    if(openAt&&now>openAt){openAt=0;btns(true);}
    raf=requestAnimationFrame(frame);}
  el.onclick=e=>{const q=e.target.closest('[data-sy]');if(!q||q.disabled)return;const k=q.dataset.sy;
    if(k==='save'){stop();o.save(st.value);return;}if(k==='again'){st=syncStair(SoundClock.pic);$q('.sy-b').innerHTML=ask();$q('.sy-t').textContent='Which comes first?';btns(false);openAt=performance.now()+per*2;return;}
    if(k==='close'){stop();o.close&&o.close();return;}
    st.answer(k);
    if(st.done){const v=st.value;$q('.sy-t').innerHTML=`<b>Picture delay: ${v>0?'+':''}${v} ms.</b> Do the flash and the click meet now?`;$q('.sy-b').innerHTML=bt('save','Yes, save it',1)+bt('again','No, check again')+bt('close','Cancel');$q('.sy-n').textContent='Kept on this device only. It moves the picture, never your score.';}
    else{$q('.sy-t').textContent='Changed. Watch two more, then answer: which comes first?';$q('.sy-n').textContent=`Answer ${st.n+1} of about 8.`;btns(false);openAt=performance.now()+per*2+Math.max(0,st.x);}};
  btns(false);bus=c.createGain();bus.connect(c.destination);SoundClock.hold(5000);
  Promise.resolve(SoundClock.ready()).then(()=>{if(dead)return;t0=c.currentTime+.4;nx=0;book();iv=setInterval(book,100);openAt=performance.now()+2500;});
  raf=requestAnimationFrame(frame);
  return{stop,get stair(){return st;}};}
