/* Fourway — the real kit: Web MIDI in, pad map, delay, and a report of what the module sends.
   DrumPath's saved pad map and kit delay are only READ. Anything learned here stays in this page's own storage. */
'use strict';
const LS={get(k,d){try{const x=localStorage.getItem('fourway.'+k);return x==null?d:JSON.parse(x)}catch(_){return d}},set(k,x){try{localStorage.setItem('fourway.'+k,JSON.stringify(x))}catch(_){}}};
/* same defaults as DrumPath's src/js/01-data.js, plus three notes the Nitro Mesh manual lists: 23 half-open hat, 21 pedal splash, 58 tom 3 rim */
const NOTES={36:'K',35:'K',38:'S',40:'S',37:'S',42:'HH',46:'HH',22:'HH',26:'HH',44:'HP',48:'T1',50:'T1',45:'T2',47:'T2',43:'T3',41:'T3',49:'C',57:'C',55:'C',51:'R',59:'R',53:'R',23:'HH',21:'HP',58:'T3'};
const ARTS={42:'closed',22:'closed',46:'open',26:'open',23:'half-open',38:'head',40:'rim',37:'rim',58:'rim',21:'splash'};
const KIT={map:{...NOTES},art:{...ARTS},from:'defaults',midi:null,names:[],err:'',seen:{},cc4:null,last:[],learn:null,lastT:{},dbl:{}};
let offK=LS.get('offK',null),offS=LS.get('offS',0);          // delay in ms: kit, and screen or keyboard
const kitOff=()=>offK==null?(KIT.lat||0):offK, offOf=src=>src==='kit'?kitOff():offS;

/* read DrumPath's record without ever creating or changing its database */
function readDrumPath(){return new Promise(res=>{if(!window.indexedDB)return res(null);let done=x=>{done=()=>{};res(x)};
  setTimeout(()=>done(null),2500);
  let r;try{r=indexedDB.open('drumpath')}catch(_){return done(null)}
  r.onupgradeneeded=()=>{r.transaction.abort()};              // no DrumPath here yet: leave nothing behind
  r.onerror=e=>{e.preventDefault&&e.preventDefault();done(null)};
  r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>db.close();
    if(!db.objectStoreNames.contains('state')){db.close();return done(null)}
    try{const q=db.transaction('state','readonly').objectStore('state').get('main');q.onsuccess=()=>{done(q.result||null);db.close()};q.onerror=()=>{done(null);db.close()}}catch(_){db.close();done(null)}}})}
async function loadKit(){const s=await readDrumPath();
  if(s&&s.map){KIT.map={23:'HH',21:'HP',58:'T3',...s.map};KIT.art={...ARTS,...(s.art||{})};KIT.lat=+s.lat||0;KIT.from='DrumPath'}
  const own=LS.get('map',{});Object.entries(own).forEach(([n,v])=>{KIT.map[n]=v})}

async function connectKit(){
  if(!navigator.requestMIDIAccess){KIT.err='This browser can’t read the kit. Open this page in Chrome on the tablet.';return kitChanged()}
  try{KIT.midi=await navigator.requestMIDIAccess({sysex:false});KIT.err='';KIT.midi.onstatechange=bindKit;bindKit()}
  catch(e){KIT.err='Chrome blocked the kit. Allow MIDI for this site in the address bar, then try again.';kitChanged()}}
function bindKit(){KIT.names=[];KIT.midi.inputs.forEach(i=>{if(i.state==='disconnected')return;i.onmidimessage=onMidi;KIT.names.push(i.name||'MIDI kit')});kitChanged()}
function onMidi(e){const[st,n,vel]=e.data,ty=st&0xf0,ts=e.timeStamp||T();
  if(ty===0xB0&&n===4){const c=KIT.cc4=KIT.cc4||{lo:127,hi:0};c.v=vel;c.lo=Math.min(c.lo,vel);c.hi=Math.max(c.hi,vel);return}
  if(ty!==0x90||!vel)return;
  if(KIT.learn){KIT.map[n]=KIT.learn;const own=LS.get('map',{});own[n]=KIT.learn;LS.set('map',own);toast(`${V[KIT.learn][0]} is now note ${n}, in this game only.`);KIT.learn=null}
  const v=KIT.map[n],pad=V[v]?v:null,q=KIT.seen[n]=KIT.seen[n]||{c:0,lo:127,hi:0};q.c++;q.lo=Math.min(q.lo,vel);q.hi=Math.max(q.hi,vel);
  KIT.last.unshift(`${pad?V[pad][0]:'Unknown pad'}${pad&&KIT.art[n]?' ('+KIT.art[n]+')':''}, note ${n}, strength ${vel}`);KIT.last.length=Math.min(5,KIT.last.length);kitLog();
  if(!pad){toast(`Note ${n} isn’t assigned to a pad. Open Kit to assign it.`);return}
  if(ts-(KIT.lastT[n]||-1e9)<25)return;KIT.lastT[n]=ts;                                   // one stick, two messages
  if(remote(pad,ts))return;
  hit(pad,ts,'kit',KIT.art[n])}
/* sticks stay in your hands: crash twice = play, high tom twice = the suggested next step. Never during a run. */
function remote(pad,ts){if(run||!opt.remote||(pad!=='C'&&pad!=='T1')||T()-ended<1500)return false;const d=ts-(KIT.dbl[pad]||-1e9);KIT.dbl[pad]=ts;
  if(d<90||d>600)return false;KIT.dbl[pad]=-1e9;light(pad);if(pad==='C')start(false);else if(nextStep)nextStep();return true}
function kitReport(){const s=Object.entries(KIT.seen).sort((a,b)=>a[0]-b[0]).map(([n,q])=>`note ${n}: ${V[KIT.map[n]]?V[KIT.map[n]][0]:'unknown'}${KIT.art[n]?' ('+KIT.art[n]+')':''}, ${q.c} hits, strength ${q.lo} to ${q.hi}`);
  return[`Fourway kit report, ${new Date().toLocaleString()}`,`Kit: ${KIT.names.join(', ')||'not connected'} · pad map: ${KIT.from} · kit delay ${kitOff()} ms`,`Screen: ${innerWidth}×${innerHeight}, ${fps||'?'} frames a second, sound delay ${SoundClock.delay()} ms, picture delay ${SoundClock.pic} ms`,KIT.cc4?`Hi-hat pedal (CC4): ${KIT.cc4.lo} to ${KIT.cc4.hi}`:'Hi-hat pedal (CC4): nothing received',...(s.length?s:['No pads hit yet']),'Runs:',...LS.get('log',[]).map(r=>'  '+r)].join('\n')}
