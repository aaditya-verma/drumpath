/* Fourway — all sounds are made in the browser: click, backing, and the limbs the app plays for you. */
'use strict';
let ac=null,mas,nb;
function audio(){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});mas=ac.createDynamicsCompressor();mas.connect(ac.destination);nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}ac.resume()}
function tone(t,f,d,g,ty='sine',f2){const o=ac.createOscillator(),v=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d*.6);v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(v).connect(mas);o.start(t);o.stop(t+d+.02)}
function noise(t,d,g,hp){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();s.buffer=nb;f.type='highpass';f.frequency.value=hp;v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f).connect(v).connect(mas);s.start(t,Math.random()*.5);s.stop(t+d+.02)}
function drum(v,c,t){t=Math.max(t,ac.currentTime);({K:()=>tone(t,140,.28,.9,'sine',45),S:()=>{noise(t,.17,.45,1400);tone(t,210,.11,.35,'triangle',150)},HH:()=>noise(t,c==='o'?.3:.05,.2,7000),R:()=>{noise(t,.25,.08,6500);tone(t,3100,.14,.04,'square')},HP:()=>noise(t,.07,.25,5000),T1:()=>tone(t,220,.3,.6,'sine',125),T2:()=>tone(t,170,.34,.6,'sine',95),T3:()=>tone(t,120,.4,.7,'sine',65),C:()=>noise(t,1.1,.28,4500)})[v]()}
const mf=m=>440*2**((m-69)/12);
function back(bar,k,t,spb){if(it.cal||!opt.music){if(k%2===0)tone(t,k?950:1300,.05,it.cal?.3:.2,'square');return}if(it.r){if(k%2===0)tone(t,k?950:1300,.05,.16,'square');if(k===0)[0,7,12].forEach(x=>tone(t,mf(45+x+(bar%4===3?-2:0)),spb*3.6,.045,'sawtooth'));return}
 const c=it.ch[bar%4],r=it.root+c;if('0346'.includes(k))tone(t,mf(r-(it.root>42?12:0)),spb*.45,.3,'triangle');if(k===0)(it.drone?[12,19,24].map(x=>it.root+x):[12,c===0||c===5?15:16,19].map(x=>r+x)).forEach(m=>tone(t,mf(m),spb*3.8,.045,'sawtooth'));
 const l=(it.lead[bar%4].match(/\d+|\./g)||[])[k];if(l&&l!=='.')tone(t,mf(it.root+24+ +l),spb*.6,.1,'square')}

/* One steady clock. The audio clock moves in small jumps, so follow its leading edge with the smooth system timer.
   outLat = the time sound needs to leave the device; song time is what you HEAR (the same rule as DrumPath's engine). */
let ck=null,ckT=0,outLat=0;
const T=()=>performance.now();
const snd=ts=>{const p=T()/1000,o=ac.currentTime-p;if(ck===null||o>ck||p-ckT>4){ck=ck===null||Math.abs(o-ck)>.05?o:Math.max(o,ck-.0004);ckT=p}return(ts?ts/1000:p)+ck};
const now=ts=>snd(ts)-run.t0-outLat;
