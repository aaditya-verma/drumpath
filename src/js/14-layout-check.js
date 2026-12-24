/* DrumPath — layout check (?test=1 › Settings › Check layout, and the headless build check).
   Finds, on the current screen: text that overlaps other text, text cut off or spilling out of its box,
   and anything that makes the page wider than the screen (outside areas meant to scroll sideways). */
'use strict';
/* v35 (fix-queue item 5): test suites and the layout sweep put back what their simulated runs earned in memory
   (badges via rfAfterRun, theory cards, plan, minutes) — testing mode saves nothing, but the in-memory view stayed off until reload */
const TEST_SNAP_KEYS=['reflect','theory','plan','journal','days','time','prog','done','guide'];
function testSnap(){const o={};TEST_SNAP_KEYS.forEach(k=>{o[k]=state[k]===undefined?undefined:JSON.stringify(state[k]);});o._n=state.sessions.length;return o;}
function testRestore(o){if(!o)return;TEST_SNAP_KEYS.forEach(k=>{if(o[k]===undefined)delete state[k];else state[k]=JSON.parse(o[k]);});if(state.sessions.length>o._n)state.sessions=state.sessions.slice(0,o._n);
  thFill(state);p1Fill(state);if(typeof tfFill==='function')tfFill(state);if(typeof rfFill==='function')rfFill(state);}
function layoutAudit(root,opt){
  opt=opt||{};root=root||document.body;const issues=[],W=document.documentElement.clientWidth;
  const vis=el=>{const s=getComputedStyle(el);if(s.display==='none'||s.visibility==='hidden'||+s.opacity===0)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0;};
  const scrollsX=el=>{for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){const o=getComputedStyle(p).overflowX;if(o==='auto'||o==='scroll')return p;}return null;};
  const name=el=>{let s=el.tagName.toLowerCase();if(el.id)s+='#'+el.id;const c=[...el.classList].slice(0,2).join('.');if(c)s+='.'+c;const t=(el.textContent||'').trim().replace(/\s+/g,' ').slice(0,28);return s+(t?' “'+t+'”':'');};
  // text boxes: one rect per text node line
  const boxes=[];const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.textContent.trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
  // clip each text box to every scrolling/clipping ancestor, so text scrolled out of sight doesn't count
  const clipTo=(el,r)=>{let L=r.left,T=r.top,R=r.right,B=r.bottom;for(let p=el;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p);
      if(s.overflowX!=='visible'||s.overflowY!=='visible'){const q=p.getBoundingClientRect();L=Math.max(L,q.left);T=Math.max(T,q.top);R=Math.min(R,q.right);B=Math.min(B,q.bottom);}}
    return R-L>1&&B-T>1?{left:L,top:T,right:R,bottom:B}:null;};
  let n;while((n=tw.nextNode())){const el=n.parentElement;if(!el||!vis(el)||el.closest('svg,textarea,select,.pat,[data-layout-skip]'))continue;
    const rg=document.createRange();rg.selectNodeContents(n);for(const r0 of rg.getClientRects()){if(r0.width<2||r0.height<2)continue;const r=clipTo(el,r0);if(r)boxes.push({el,r,clip:scrollsX(el)});}}
  // 1. text overlapping other text (different elements, not nested)
  const seen=new Set();
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];if(a.el===b.el||a.el.contains(b.el)||b.el.contains(a.el))continue;
    const x=Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left),y=Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top);
    if(x>2&&y>3){const pa=getComputedStyle(a.el).position,pb=getComputedStyle(b.el).position;if(pa==='fixed'||pb==='fixed'||pa==='sticky'||pb==='sticky')continue;
      const k=name(a.el)+'|'+name(b.el);if(!seen.has(k)){seen.add(k);issues.push({kind:'overlap',what:name(a.el)+'  ⟷  '+name(b.el)});}}}
  // 2. text spilling out of its own box (no wrapping, not ellipsised, not inside a sideways-scroll area)
  root.querySelectorAll('*').forEach(el=>{if(!vis(el)||el.closest('svg,textarea,select,input,.pat,[data-layout-skip]'))return;const s=getComputedStyle(el);
    if(![...el.childNodes].some(c=>c.nodeType===3&&c.textContent.trim()))return;
    if(el.scrollWidth>el.clientWidth+2&&s.overflowX==='visible'&&s.textOverflow!=='ellipsis'&&el.clientWidth>0&&s.display!=='inline')issues.push({kind:'spill',what:name(el)+' needs '+el.scrollWidth+'px, has '+el.clientWidth+'px'});});
  // 3. page wider than the screen
  if(document.documentElement.scrollWidth>W+1){const wide=[...root.querySelectorAll('*')].filter(el=>vis(el)&&!scrollsX(el)&&el.getBoundingClientRect().right>W+1&&getComputedStyle(el).position!=='fixed');
    const top=wide.filter(el=>!wide.some(o=>o!==el&&o.contains(el))).slice(0,4);issues.push({kind:'page-wider',what:'page is '+document.documentElement.scrollWidth+'px on a '+W+'px screen: '+top.map(name).join(', ')});}
  // 4. content cut off at the screen edge inside a card that doesn't scroll
  root.querySelectorAll('.card').forEach(c=>{if(!vis(c))return;const r=c.getBoundingClientRect();if(r.right>W+1&&!scrollsX(c))issues.push({kind:'cut',what:name(c)+' runs past the screen edge'});});
  // 5. (practice screen) anything that ends below the visible screen, outside areas meant to scroll
  if(opt.fit){const H=document.documentElement.clientHeight||innerHeight,low=[];
    const inScroller=el=>{for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){if(p===root.parentElement)break;const s=getComputedStyle(p);if(['auto','scroll','hidden'].includes(s.overflowY)||['auto','scroll','hidden'].includes(s.overflowX))return true;}return false;};
    root.querySelectorAll('*').forEach(el=>{if(!vis(el)||el.closest('svg')||inScroller(el))return;const r=el.getBoundingClientRect();if(r.bottom>H+1&&!low.some(o=>o.contains(el)))low.push(el);});
    low.slice(0,4).forEach(el=>issues.push({kind:'below-screen',what:name(el)+' ends at '+Math.round(el.getBoundingClientRect().bottom)+'px on a '+H+'px-high screen'}));}
  return issues;
}
function layoutReport(){const is=layoutAudit(view);const box=openSheet('Layout check',is.length?`<p class="mut">${is.length} problem${is.length===1?'':'s'} on this screen at ${innerWidth}×${innerHeight}:</p>${is.map(i=>`<div style="font-size:13px;margin:4px 0"><b>${i.kind}</b> ${esc(i.what)}</div>`).join('')}`:`<p>No overlaps or cut-off text on this screen at ${innerWidth}×${innerHeight}. ✓</p>`);return is;}

// every screen on this device, at its current size and orientation
async function layoutSweep(){
  const keep={cur,vp:JSON.stringify({lessons:VP.lessons,songs:VP.songs,progress:VP.progress,theory:VP.theory})};const keepX=testSnap();const out=[];const wait=()=>new Promise(r=>setTimeout(r,120));const keepPM=typeof P1_MEM!=='undefined'?P1_MEM.planMode:undefined;
  const firstSong=allSongs()[0],lesson=LESSONS.find(l=>l.type==='play');
  const screens=[['Home',()=>go('home')],['Practise',()=>go('practise')],['Skill map',()=>go('lessons',{lv:null,sd:null,id:null})],['Level 3',()=>go('lessons',{lv:3,sd:null,id:null},{keep:true})],['Level 4',()=>go('lessons',{lv:4,sd:null,id:null},{keep:true})],
    ['A lesson',()=>openLesson(lesson.id)],['Progress',()=>go('progress')],['Songs',()=>go('songs',{view:'all',id:null})],['Song matrix',()=>go('songs',{view:'matrix',id:null})],
    ['A song',()=>go('songs',{id:firstSong.id})],['Game',()=>go('game',{tab:'play'})],['Game · lesson map',()=>go('game',{tab:'map',m:'fill',lv:null})],['Compare',()=>go('compare')],['Studio',()=>go('studio')],['Library',()=>go('library')],['Theory',()=>thGo({mode:'home'})],['Theory part',()=>thGo({mode:'part',part:'A2'})],['Theory card · notation',()=>thGo({mode:'card',card:'A2.06.3'})],['Theory card · count',()=>thGo({mode:'card',card:'A1.08.4'})],['Theory card · key',()=>thGo({mode:'card',card:'A3.01.1'})],['Theory card · energy',()=>thGo({mode:'card',card:'A4.07.1'})],['Remember deck',()=>{TH_RV.list=[];thGo({mode:'review'});}],['Theory card · keyboard',()=>thGo({mode:'card',card:'A6.01.2'})],['Theory card · chord chart',()=>thGo({mode:'card',card:'A7.05.3'})],['Theory card · guitar neck',()=>thGo({mode:'card',card:'A5.06.3'})],['Theory card · listening',()=>thGo({mode:'card',card:'A9.03.1'})],['Progress · Theory',()=>go('progress',{mode:'theory'})],['Progress · Journal',()=>go('progress',{mode:'journal'})],
    ['Today · On the go',()=>{p1Dev('planMode','go');go('home');}],['Today · At the kit',()=>{p1Dev('planMode','kit');go('home');}],['Practise · At the kit',()=>go('practise')],['Ear game',()=>{EAR.qs=[];go('today',{mode:'ear'});}],['Ear game · answered',()=>{EAR.qs.forEach((q,i)=>{EAR.ans[i]=i%2?q.c:(q.c+1)%q.a.length;});render();}],['Free play',()=>go('today',{mode:'free'})],['Journal',()=>go('today',{mode:'journal'})],
    ['Session strip on a page',()=>{p1Dev('planMode','go');p1Start(1);p1ClosePrac();go('theory',null,{keep:true});}],['Kit',()=>go('kit')],['Settings',()=>go('settings')]];
  for(const [n,f] of screens){try{f();await wait();out.push([n,layoutAudit(view)]);}catch(e){out.push([n,[{kind:'error',what:e.message}]]);}}
  // header: everything in the brand row must stay on one line
  {const row=document.querySelector('.brand-row');const kids=row?[...row.children].filter(e=>e.offsetParent&&e.getBoundingClientRect().width>0):[];
   const tops=kids.map(e=>{const r=e.getBoundingClientRect();return r.top+r.height/2;});const bad=tops.length&&Math.max(...tops)-Math.min(...tops)>8;
   out.push(['Header',bad?[{kind:'wrap',what:'header buttons wrap onto a second line'}]:[]]);}
  // practice screen in each view (Grid · Notation · Both), incl. a 12-bar chart and a tap-a-note explanation
  const keepNv=state.set.nview;
  for(const id of [lesson.id,'3.2.07','4.7.02'])for(const m of ['grid','notation','both']){if(!LBY[id])continue;
    try{openPractice(id);state.set.nview=m;notaRender(true);if(m!=='grid')notaSelect(3);draw();await wait();out.push(['Practice '+id+' · '+m,layoutAudit($('#prac'),{fit:1})]);notaSelect(null);}catch(e){out.push(['Practice '+id+' · '+m,[{kind:'error',what:e.message}]]);}}
  state.set.nview=keepNv;
  // theory panel on the practice screen: the list as a sheet (phones) and as the right-hand rail (tablet landscape)
  try{openPractice(lesson.id);if(typeof thPanelSheet==='function'){closeSheets();thPanelSheet();await wait();const m=document.querySelector('.modal');out.push(['Practice · theory sheet',m?layoutAudit(m):[]]);closeSheets();TH_P.open=true;thPanelSync();await wait();out.push(['Practice · theory '+(thWide()?'rail':'chip'),layoutAudit($('#prac'),{fit:1})]);TH_P.open=false;thPanelSync();}}catch(e){out.push(['Practice · theory panel',[{kind:'error',what:e.message}]]);}
  // P1: a tap drill on the screen pads, the session strip and a session result on the practice screen
  try{const pl=p1Plan('go',p1Mins()),ti=pl.items.findIndex(x=>x.k==='tap');if(ti>=0){SES={slot:'go',day:p1Day(),i:ti,runs:0,mixI:0};p1OpenTap(pl.items[ti]);await wait();out.push(['Practice · tap drill + session strip',layoutAudit($('#prac'),{fit:1})]);
     showResult('<div class="row"><div class="score">87%</div></div>'+p1NextBox());await wait();out.push(['Practice · session result',layoutAudit($('#prac'),{fit:1})]);}}catch(e){out.push(['Practice · tap drill',[{kind:'error',what:e.message}]]);}
  // P1b: the Quick-look sheet over every Today item kind, the primer, the ear game with a peek, Revise, the glossary
  if(typeof qlOpen==='function'){const wait2=()=>new Promise(r=>setTimeout(r,90));SES=null;$('#prac').classList.add('hidden');L=null;go('home');
    const ms=LESSONS.filter(l=>l.type==='play'),chk=LESSONS.find(l=>l.type!=='play'&&!l.later&&qlLessonRefs(l.id).length),tapS=p1TapSpec(),song=allSongs()[0],cid=(TH_ORDER.find(k=>k.rem)||TH_ORDER[0]).id;
    const kinds=[['card',{k:'card',card:TH_ORDER[0].id}],['tap',tapS?{k:'tap',src:tapS.src}:null],['ear',{k:'ear'}],['warm',{k:'warm',id:'2.3.01'}],['lesson',chk?{k:'lesson',id:chk.id}:null],['focus',{k:'focus',id:ms[0].id}],
      ['review',{k:'review',id:'2.3.02'}],['mix',{k:'mix',ids:['2.3.01','2.3.02','2.3.03']}],['song',song?{k:'song',song:song.id}:null]];
    for(const [n,it] of kinds){if(!it)continue;try{closeSheets();const m=qlOpen(qlItemRefs(it).join(','));await wait2();out.push(['Quick look · '+n,m?layoutAudit(m):[{kind:'error',what:'no sheet for '+n}]]);}catch(e){out.push(['Quick look · '+n,[{kind:'error',what:e.message}]]);}}
    for(const n of ['deck','revise']){try{closeSheets();const m=qlOpenList(n,[cid,TH_ORDER[1].id]);await wait2();out.push(['Quick look · '+n+' list',m?layoutAudit(m):[]]);}catch(e){out.push(['Quick look · '+n,[{kind:'error',what:e.message}]]);}}
    try{closeSheets();const m=qlOpen('swing');m.querySelector('[data-qlused]').click();await wait2();out.push(['Quick look · used in',layoutAudit(m)]);}catch(e){out.push(['Quick look · used in',[{kind:'error',what:e.message}]]);}
    try{closeSheets();const m=qlPrimer('A1.06.1');await wait2();out.push(['Primer sheet',layoutAudit(m)]);}catch(e){out.push(['Primer sheet',[{kind:'error',what:e.message}]]);}
    try{closeSheets();openPractice(lesson.id);closeSheets();const m=qlOpen(qlPracRefs().join(','));await wait2();out.push(['Quick look over the practice screen',m?layoutAudit(m):[]]);closeSheets();$('#prac').classList.add('hidden');L=null;}catch(e){out.push(['Quick look · practice',[{kind:'error',what:e.message}]]);}
    const keepRv=JSON.stringify(P1D().revise);
    try{closeSheets();EAR.qs=[];p1EarNew(7);if(!EAR.qs.some(q=>q.peek)){const st=qlEarState();if(st.peek)EAR.qs.push(Object.assign(p1EarQ(st.peek.k,p1Rnd(3)),{peek:true,card:st.peek.c,lab:st.peek.n}));}go('today',{mode:'ear'});await wait();out.push(['Ear game · with a peek',layoutAudit(view)]);
      EAR.qs.forEach((q,i)=>{EAR.ans[i]=i%2?q.c:(q.c+1)%q.a.length;});render();await wait();out.push(['Ear game · peek answered',layoutAudit(view)]);}catch(e){out.push(['Ear game · peek',[{kind:'error',what:e.message}]]);}
    try{P1D().revise[p1Day()]=[cid,'B2.04.1'];go('today',{mode:'revise'});await wait();out.push(['Revise',layoutAudit(view)]);}catch(e){out.push(['Revise',[{kind:'error',what:e.message}]]);}
    P1D().revise=JSON.parse(keepRv);
    try{thGo({mode:'glossary'});await wait();out.push(['A–Z glossary',layoutAudit(view)]);}catch(e){out.push(['A–Z glossary',[{kind:'error',what:e.message}]]);}
    closeSheets();EAR.qs=[];}
  // P2: the kit remote (legend, waiting for a first hit, hints on Today / the session strip / sheets, the Kit card while learning)
  if(typeof kpKitCard==='function'){const kr=JSON.stringify(state.remote),kf=KP.fakeKit,wait3=()=>new Promise(r=>setTimeout(r,90));KP.fakeKit=true;SES=null;closeSheets();
    state.remote.on=true;[['start',[49]],['again',[37]],['next',[48]],['slower',[43]],['back',[36,44]]].forEach(([k,n])=>{state.remote.map[k]={n,at:1};});
    const pr=async(n,f,o)=>{try{f();await wait3();out.push([n,layoutAudit(o?o():$('#prac'),o?undefined:{fit:1})]);}catch(e){out.push([n,[{kind:'error',what:e.message}]]);}};
    await pr('Practice · kit legend',()=>{openPractice(lesson.id);kpLegend();});
    await pr('Practice · kit legend on a result',()=>{showResult('<div class="row"><div class="score">91%</div></div><p class="mut">Run detail</p>');kpLegend();});
    await pr('Practice · tap-in waiting',()=>{$('#result').classList.add('hidden');KP.arm={mode:'tapin',at:performance.now(),taps:[],bpmNow:96};kpArmUi();});
    await pr('Practice · first-hit waiting',()=>{KP.arm={mode:'hit',at:performance.now(),taps:[]};kpArmUi();});
    kpDisarm();$('#prac').classList.add('hidden');L=null;
    await pr('Today · At the kit · kit hint',()=>{p1Dev('planMode','kit');go('home');},()=>view);
    await pr('Session strip · kit hint',()=>{p1Dev('planMode','go');p1Start(1);p1ClosePrac();closeSheets();go('theory',null,{keep:true});},()=>view);
    SES=null;await pr('Sheet · kit hint',()=>{closeSheets();openSheet('Quick look','<p>A short sheet.</p>');},()=>document.querySelector('.modal'));closeSheets();
    await pr('Sync check',()=>{closeSheets();go('kit');openSync();},()=>document.querySelector('.modal'));
    await pr('Sync check · result',()=>{const e=$('#synck');for(const a of ['same','pic','pic','pic','snd','snd','snd','pic','snd','pic','snd','pic','snd','pic','snd','pic','snd']){const b=e.querySelector(`[data-sy="${a}"]`);if(!b)break;b.disabled=false;b.click();}},()=>document.querySelector('.modal'));closeSheets();
    await pr('Kit · remote card learning',()=>{KP.learn={k:'back',notes:[],t0:0,miss:true};go('kit');},()=>view);KP.learn=null;
    state.remote=JSON.parse(kr);KP.fakeKit=kf;kpViewBtn();}
  // P3 time feel: the page (kit and screen-pads ladders, with a drift test and pocket data), a gap drill on the kit and on the
  // screen pads, a gap result with the pocket line, a drift result with its chart, the pocket sheet
  if(typeof renderTime==='function'){const wait4=()=>new Promise(r=>setTimeout(r,90)),keepT=JSON.stringify(state.time),nS=state.sessions.length,now=Date.now();SES=null;closeSheets();
    const pr=async(n,f,o)=>{try{f();await wait4();out.push([n,layoutAudit(o?o():$('#prac'),o?undefined:{fit:1})]);}catch(e){out.push([n,[{kind:'error',what:e.message}]]);}};
    await pr('Time feel · fresh',()=>{VP.time.src='kit';go('time');},()=>view);
    state.time.gap.kit={s:4,ok:1,bad:0,top:5,at:now};state.sessions.push({ts:now-DAY,id:'time:drift',kind:'time',src:'kit',bpm:70,score:72,tf:{pat:'groove',bars:[70,70.4,71,71.8,72,72.6,73,73.1,74,74.2,74.8,75,75.6,76,76.2,77],start:70.2,end:76.6,dev:9.7,st:52}},
      {ts:now-DAY,id:'time:gap',kind:'time',src:'kit',bpm:60,score:94,tf:{step:4,ok:1,dr:[-12,24]}},{ts:now-DAY,id:lesson.id,bpm:60,score:92,hits:Array(40).fill(0).map((_,i)=>[i%3?2:7,(i%5)*6-14,80])});
    await pr('Time feel · seeded',()=>{VP.time.src='kit';go('time');},()=>view);
    await pr('Time feel · screen pads',()=>{VP.time.src='touch';go('time');},()=>view);VP.time.src=null;
    await pr('Practice · gap drill (kit)',()=>tfOpen('gap',{src:'kit',step:2}));
    await pr('Practice · gap drill (screen pads)',()=>tfOpen('gap',{src:'touch',step:0}));
    await pr('Practice · gap result + pocket',()=>{tfOpen('gap',{src:'kit',step:2});const R=buildRun(L,L.ex[0],60,0,{cin:0});R.evs.forEach((e,i)=>{e.hitT=e.t+(i%4)*7-9;e.dt=e.hitT-e.t;});
      showResult(`<div class="row"><div class="score">94%</div><div style="margin-left:18px"><div style="font-weight:700;font-size:20px">Clean ✓</div><div class="mut">Clean 1 of 2 at this step</div></div></div><p>When the click came back: <b>−12 ms · +24 ms · +3 ms</b> <span class="mut">(− = ahead, + = behind; clean = within ±40 ms)</span> · 100% of the gap notes played</p>${tfPocketHtml(R)}`);});
    await pr('Practice · drift result',()=>{tfOpen('drift',{src:'kit'});const b=state.sessions[nS].tf.bars;showResult(`<div class="row"><div class="score">52</div><div style="margin-left:18px"><div style="font-weight:700;font-size:20px">Drifts a little</div><div class="mut">Steadiness · ${esc(tfDriftWords({start:70.2,end:76.6,ch:6.4,dev:9.7,set:70}).line)}</div></div></div><div class="tfchart">${tfDriftSvg(b,70)}</div>`);});
    await pr('Pocket sheet',()=>{closeSheets();tfPocketSheet();},()=>document.querySelector('.modal'));closeSheets();
    state.sessions=state.sessions.slice(0,nS);state.time=JSON.parse(keepT);tfFill(state);$('#prac').classList.add('hidden');L=null;}
  // P4 reflection: the page fresh and seeded (a week with runs, pain notes, a journal, badges), Home with the Sunday card and
  // new badges, the stronger D5 line on Today, a result with a new badge, the share sheet
  if(typeof renderReflect==='function'){const wait5=()=>new Promise(r=>setTimeout(r,90)),keepR=JSON.stringify({reflect:state.reflect,journal:state.journal,days:state.days}),nS=state.sessions.length,keepC=p1Clock;SES=null;closeSheets();
    const pr=async(n,f,o)=>{try{await f();await wait5();out.push([n,layoutAudit(o?o():view)]);}catch(e){out.push([n,[{kind:'error',what:e.message}]]);}};
    await pr('Reflection · fresh',()=>{VP.reflect.wk=null;go('reflect');});
    const cw=rfWkOf(Date.now()),lw=rfShift(cw,-1),ld=rfDays(lw),[f0]=rfRange(lw);p1Clock=pdate(cw).getTime()+10*3600000;
    ld.slice(1,6).forEach(k=>{state.days[k]=(state.days[k]||0)+14*60000;});state.journal[ld[2]]={t:'Left wrist a bit sore after the 16ths; felt better after a longer warm-up and a looser grip',pain:true,at:f0+2*DAY};state.journal[ld[4]]={t:'Steady at 80 on the rock beat',pain:true,at:f0+4*DAY};
    state.sessions.push({ts:f0+DAY,id:lesson.id,ex:0,bpm:60,score:95,on:19,n:20,ext:0,miss:1,avg:4,dur:60,pads:{K:[40,26,2,0,21,null],S:[40,39,0,0,3,null]}},{ts:f0+2*DAY,id:lesson.id,ex:0,bpm:70,score:96,on:19,n:20,ext:0,miss:0,avg:2,dur:60});
    ['day1','wk3','pass1','lv0','g68','gap4','cards25'].forEach((id,i)=>{state.reflect.badges[id]={at:f0+i*3600000,got:Date.now()};});state.reflect.seenAt=0;
    await pr('Home · Sunday card + new badges',()=>{delete state.reflect.weeks[lw];p1Dev('planMode','kit');go('home');});
    await pr('Today · stronger D5 line',()=>{state.journal[dkey(new Date(p1Now()))]={t:'sore',pain:true,at:p1Now()};go('home');});
    await pr('Reflection · seeded week',()=>{VP.reflect.wk=lw;go('reflect');});
    await pr('Reflection · this week so far',()=>{VP.reflect.wk=cw;go('reflect');});
    await pr('Progress · journal with the review link',()=>go('progress',{mode:'journal'}));
    await pr('Practice · result with a new badge',()=>{openPractice(lesson.id);showResult('<div class="row"><div class="score">96%</div></div><p class="mut">Run detail</p>');$('#result .in').insertAdjacentHTML('beforeend',`<div class="rfnewb" data-rf="badges">${icon('badge',20)}<span><b>New badges:</b> First session · A three-day week</span></div>`);},()=>$('#prac'));
    $('#prac').classList.add('hidden');L=null;
    await pr('Share sheet',async()=>{closeSheets();await rfShare(lw);},()=>document.querySelector('.modal'));closeSheets();
    p1Clock=keepC;state.sessions=state.sessions.slice(0,nS);Object.assign(state,JSON.parse(keepR));rfFill(state);VP.reflect.wk=null;}
  // v35: Settings with the save log open (20 entries incl. warnings) and the version line; each storage warning banner
  if(typeof slogHtml==='function'){const wait6=()=>new Promise(r=>setTimeout(r,150)),keepL=SLOG_MEM.slice(),t0=Date.now();closeSheets();
    SLOG_MEM=Array.from({length:20},(_,i)=>({t:t0-i*61000,tab:'a3f2',app:35,ev:['save','merge','refuse','retry','fail','refresh','boot','stash'][i%8],from:60+i,to:i%3?61+i:undefined,cur:i%3?undefined:99,runs:9,cards:18,und:9,why:i%4?'':'changed',msg:i%5?'':'The database connection is closing.'}));
    try{go('settings');await wait6();const d=view.querySelector('.slogbtn');if(d)slogToggle(d);await wait6();out.push(['Settings · save log open + version',layoutAudit(view)]);}catch(e){out.push(['Settings · save log',[{kind:'error',what:e.message}]]);}
    for(const k of ['fail','app','ls']){try{storeBarSync(k);go('home');await wait6();const bar=$('#stbar');out.push(['Storage warning · '+k,bar?[...layoutAudit(bar),...layoutAudit(view)]:[{kind:'error',what:'no banner'}]]);}catch(e){out.push(['Storage warning · '+k,[{kind:'error',what:e.message}]]);}const b=$('#stbar');if(b)b.remove();}
    try{openSearch();await wait6();const m=document.querySelector('.modal');out.push(['Search · version line',m?layoutAudit(m):[]]);closeSheets();}catch(e){out.push(['Search',[{kind:'error',what:e.message}]]);}
    SLOG_MEM=keepL;}
  if(typeof gdSweep==='function')await gdSweep(out,()=>new Promise(r=>setTimeout(r,120)));   // G1: Guide hub, How pages, "?" sheets, hints pill, tour bubbles
  SES=null;if(typeof p1PracSync==='function')p1PracSync();L=null;if(keepPM===undefined)delete P1_MEM.planMode;else P1_MEM.planMode=keepPM;
  $('#prac').classList.add('hidden');
  testRestore(keepX);
  const v=JSON.parse(keep.vp);Object.assign(VP.lessons,v.lessons);Object.assign(VP.songs,v.songs);Object.assign(VP.progress,v.progress);if(v.theory)VP.theory=v.theory;go(keep.cur==='practise'?'settings':'settings');
  return out;
}
