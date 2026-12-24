/* Fourway — the picture: scenery (WebGL2 shader, plain image as fallback), four lanes, notes, hit feedback, kit drawing. No library. */
'use strict';
/* The road is drawn with the exact camera that rendered each scene: 2.5 m up, 4.4 m behind the hit line, 12 degrees down. */
const bgc=$('#bg'),cv=$('#cv'),g=cv.getContext('2d'),CP=Math.cos(Math.PI/15),SP=Math.sin(Math.PI/15),SPD=8.6,AHEAD=2.35,HUDH=74;
let lowQ=0;   // set when the device can't keep up: fewer pixels, same timing
let hitY=0,W=0,HH=0,VH=0,sc=1,ox=0,oy=0,land=false,parts=[],pops=[],foc=0;
const prj=(X,Y,Z=0)=>{const d=Y+4.4,z=Z-2.5,f=d*CP-z*SP;return[ox+X/f*sc,oy-(d*SP+z*CP)/f*sc,sc/f]};
/* One full-bleed picture; the kit floats over the road just under the hit line, so lane, line and pad share one gaze column.
   Short, wide screens (phone on its side) have no room below the line for finger-sized pads, so there the kit floats at the right. */
function layout(){const st=$('#stage'),w=st.clientWidth,vh=st.clientHeight;if(!w)return;land=w>vh*1.02;const side=land&&vh<560;let kw,kh,hy,reg=w,kt,kl;
 HH=VH=st.clientHeight;
 if(side){kw=Math.min(w*.40,HH*1.18);kh=kw*410/600;reg=w-kw-8;kl=w-kw-6;kt=HH-kh-6;hy=.83*HH;sc=Math.min(Math.max(reg*.752,.743*HH),reg*.752)}
 else{kw=Math.min(w-8,HH*(land?.34:.37)*600/410);kh=kw*410/600;kl=(w-kw)/2;kt=HH-kh-6;const cap=w*.5/.665;hy=kt-60;for(let i=0;i<6;i++){sc=Math.min(cap,(hy-(land?.13:.17)*HH)/.53);hy=kt-12-.115*sc}sc=Math.max(sc,ox/1.25*.86)}
 hitY=hy;
 $('#kit').style.cssText=`--f:${Math.max(15,Math.min(19,11.5*600/kw))}px;left:${kl}px;top:${kt}px;width:${kw}px;height:${kh}px;opacity:${[0,1,.5][opt.kit]};visibility:${opt.kit?'visible':'hidden'}`;
 W=w;ox=reg/2;oy=hy-.3173*sc;
 const o=$('#over').style,top=HH<460?0:HUDH;o.left='0';o.width=(side?Math.max(reg,Math.min(w-60,560)):w)+'px';o.top=top+'px';o.height=(HH-top)+'px';document.documentElement.classList.toggle('side',side);
 const d=lowQ?1:Math.min(2,devicePixelRatio||1);cv.width=w*d;cv.height=VH*d;cv.style.width=w+'px';cv.style.height=VH+'px';g.setTransform(d,0,0,d,0,0);const q=lowQ?.75:Math.min(1.5,d);bgc.width=w*q;bgc.height=VH*q;bgc.style.width=w+'px';bgc.style.height=VH+'px';glow();if(!run)draw()}
/* Scenery. The glide is a slow zoom about the vanishing point: every line that runs along the road stays exactly where it was, so lanes and road never slip apart. */
let gl=null,U={},tex={},rdy='',P0;
try{gl=bgc.getContext('webgl2',{antialias:false,alpha:false})}catch(e){}
if(gl){const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x};P0=gl.createProgram();gl.attachShader(P0,sh(gl.VERTEX_SHADER,`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`));gl.attachShader(P0,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;uniform sampler2D C;uniform vec2 O;uniform float S,H,m,F,L,R;out vec4 o;
const float cp=.9781476,sp=.2079117,vp=.2125566;
void main(){vec2 p=vec2(gl_FragCoord.x/R,H-gl_FragCoord.y/R);vec2 t=vec2(p.x-O.x,O.y-p.y)/S;vec2 q=vec2(t.x/m,vp+(t.y-vp)/m);
float den=-(t.y*cp-sp);float e;if(den>.002){float f=2.5/den;e=smoothstep(3.1,5.4,abs(t.x*f));e=mix(e,smoothstep(.06,.5,abs(t.x)),smoothstep(24.,60.,f));}else e=max(smoothstep(.06,.55,abs(t.x)),smoothstep(0.,.35,t.y-vp)*.8);
float k=e*F;vec3 c=textureLod(C,vec2(.5+q.x/2.5,.5+max(q.y,-.79)/1.6),k*1.8).rgb;float y=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(y),k*.18);c*=mix(1.,.64,k);
float lane=den>.002?1.-smoothstep(2.95,3.25,abs(t.x*2.5/den)):0.;c*=mix(1.,L,lane*(.45+.55*F));
c=mix(c,vec3(.035,.042,.052),.9*smoothstep(-.42,-.78,t.y));o=vec4(c,1.);}`));gl.linkProgram(P0);
 if(gl.getProgramParameter(P0,gl.LINK_STATUS)){gl.useProgram(P0);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(P0,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);for(const k of'COSHmFLR')U[k]=gl.getUniformLocation(P0,k);gl.uniform1i(U.C,0);0}else gl=null}
const g2=gl?null:bgc.getContext('2d');
function scene(){const k=vn;if(tex[k]){rdy=k;if(!run)draw();return}const a=new Image;a.onload=()=>{if(gl){const mk=(im,u,mip)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(mip)gl.generateMipmap(gl.TEXTURE_2D);return t};tex[k]=[mk(a,0,1)]}else tex[k]=[a];if(vn===k){rdy=k;if(!run)draw()}};a.src='img/'+k+'.jpg'}
const eas=x=>1-(1-Math.min(1,Math.max(0,x)))**3;
function back3(t){if(!rdy)return;const still=matchMedia('(prefers-reduced-motion:reduce)').matches,tg=run?1:.35;foc+=(tg-foc)*(run?.05:.2);if(!run)foc=tg;
 /* the camera only travels during the count-in; while you play it is almost still */
 let m=1.02;if(run&&opt.fx&&!still){const c=(T()-run.sw)/1000/(run.spb*4+.15);m=c<1?1.02+.16*eas(c):1.18+.07*Math.min(1,Math.max(0,t)/run.end)}
 if(gl){gl.viewport(0,0,bgc.width,bgc.height);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[rdy][0]);gl.uniform2f(U.O,ox,oy);gl.uniform1f(U.S,sc);gl.uniform1f(U.H,VH);gl.uniform1f(U.R,bgc.width/W);gl.uniform1f(U.m,m);gl.uniform1f(U.F,foc);gl.uniform1f(U.L,VN[rdy][2]);gl.drawArrays(gl.TRIANGLES,0,3)}
 else{const q=bgc.width/W;g2.setTransform(q,0,0,q,0,0);g2.drawImage(tex[rdy][0],ox-1.25*sc,oy-.8*sc,2.5*sc,1.6*sc);g2.fillStyle=`rgba(8,10,14,${.15+.3*foc})`;g2.fillRect(0,0,W,VH)}}
/* light sprites, drawn once per colour */
const SPR={};function glow(){for(const v in V){const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d'),r=x.createRadialGradient(80,80,0,80,80,80),h=V[v][1];r.addColorStop(0,h+'ff');r.addColorStop(.34,h+'b0');r.addColorStop(.55,h+'38');r.addColorStop(1,h+'00');x.fillStyle=r;x.fillRect(0,0,160,160);SPR[v]=c}}
const LX=l=>LK.indexOf(l)*1.5-2.25;
function idle(){const c=chart(),b=it.r&&it.id==='add'?13:5;prev={...c,at:c.spb*4*b-c.spb*.35};say={t:'',at:0};parts=[];pops=[];draw();$('#hs').textContent=it.n;$('#hb').textContent='Ready';$('#hp').style.width='0'}
function burst(n){const q=n.j===2,N=run&&!it.r&&opt.fx?20:opt.fx?13:6;pops.push({l:n.l,dt:n.dt,q,at:T()});if(run&&run.auto)n.dt=0;const[x,y,k]=prj(LX(n.l),0);for(let i=0;i<(q?N:4);i++){const a=-Math.PI*(.08+.84*Math.random()),s=k*(1.1+1.9*Math.random());parts.push({x:x+Math.cos(a)*k*.3,y,vx:Math.cos(a)*s*.62,vy:Math.sin(a)*s,b:T(),d:230+190*Math.random(),c:q?(i%3?V[n.v][1]:'#fff3cf'):'#9aa4ae'})}if(parts.length>150)parts.splice(0,parts.length-150)}
const quad=(x0,x1,y0,y1)=>{const a=prj(x0,y0),b=prj(x1,y0),c=prj(x1,y1),d=prj(x0,y1);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.closePath()};
const shp=(x,y,k,foot,r=1)=>{g.beginPath();if(foot)g.roundRect(x-k*.60*r,y-k*.15*r,k*1.2*r,k*.30*r,k*.12);else g.ellipse(x,y,k*.44*r,k*.235*r,0,0,7)};
function draw(){const R=run||prev;if(!R||!W)return;const t=run?now():R.at;back3(t);g.clearRect(0,0,W,VH);const far=SPD*AHEAD;
 /* lanes: thin glass, brightest at the line */
 LK.forEach(l=>{const x=LX(l),on=me.has(l),a=prj(x,-.4),b=prj(x,far);const q=g.createLinearGradient(0,a[1],0,b[1]);q.addColorStop(0,on?'#dff1ff2e':'#dff1ff10');q.addColorStop(1,'#dff1ff00');g.fillStyle=q;quad(x-.7,x+.7,-1.2,far);g.fill()});
 /* lane edges: a soft cyan light, as in the reference, strongest near the line */
 for(const x of[-3,-1.5,0,1.5,3]){const a=prj(x,-1.2),b=prj(x,far),q=g.createLinearGradient(0,a[1],0,b[1]);q.addColorStop(0,'#8fe6ff00');q.addColorStop(.3,'#8fe6ffc0');q.addColorStop(1,'#8fe6ff00');g.strokeStyle=q;for(const[w,al]of[[7,.16],[1.6,.8]]){g.globalAlpha=al;g.lineWidth=w;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}}g.globalAlpha=1;
 for(let k=Math.ceil(t/R.spb);k<(t+AHEAD)/R.spb;k++){const Y=(k*R.spb-t)*SPD,a=prj(-3,Y),b=prj(3,Y);g.globalAlpha=(k%4?.16:.5)*Math.min(1,(1-Y/far)*3);g.strokeStyle='#fff';g.lineWidth=k%4?1:2;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}g.globalAlpha=1;
 /* the bright band is the real scoring window: 30 ms either side of the beat */
 g.fillStyle='#ffffff30';quad(-3,3,-.03*SPD,.03*SPD);g.fill();{const a=prj(-3,0),b=prj(3,0);g.strokeStyle='#fff';g.lineWidth=2.5;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
 g.textAlign='center';LK.forEach(l=>{const f=l[1]==='F',[x,y,k]=prj(LX(l),0);g.strokeStyle=me.has(l)?'#fff':'#ffffff50';g.lineWidth=2.5;shp(x,y,k,f);g.stroke();const q=prj(LX(l),-.78);g.font='700 '+Math.max(12,Math.min(17,q[2]*.17))+'px Figtree,sans-serif';g.lineWidth=4;g.strokeStyle='#0009';g.fillStyle=me.has(l)?'#fff':'#ffffffa0';const s=me.has(l)?L[l]:'App plays',tw=g.measureText(s).width/2+6,rw=2*ox;q[0]=Math.max(tw,Math.min(rw-tw,q[0]));g.strokeText(s,q[0],Math.min(q[1],VH-8));g.fillText(s,q[0],Math.min(q[1],VH-8))});
 for(let i=R.ns.length-1;i>=0;i--){const n=R.ns[i],Y=(n.t-t)*SPD;if(Y>far)continue;if(Y<-1.6)break;if(n.at||(!n.mine&&Y<0)||(n.dark&&n.mine&&run))continue;const f=n.l[1]==='F',c=V[n.v][1],[x,y,k]=prj(LX(n.l),Y),al=(n.j===-1?.18:n.mine?1:.30)*Math.min(1,(1-Y/far)*4);
  if(n.mine&&n.j!==-1){const e=prj(LX(n.l),Math.min(far,Y+(opt.fx?2.6:1.2))),q=g.createLinearGradient(x,y,e[0],e[1]);q.addColorStop(0,c+'a0');q.addColorStop(1,c+'00');g.globalAlpha=al*.8;g.fillStyle=q;g.beginPath();g.moveTo(x-k*.20,y);g.lineTo(x+k*.20,y);g.lineTo(e[0]+e[2]*.04,e[1]);g.lineTo(e[0]-e[2]*.04,e[1]);g.fill();g.globalCompositeOperation='lighter';g.globalAlpha=al*.85;const w=k*(f?1.15:.98);g.drawImage(SPR[n.v],x-w,y-w*.56,w*2,w*1.12);g.globalCompositeOperation='source-over'}
  g.globalAlpha=al;g.fillStyle='#07090bcc';shp(x,y+k*.035,k,f,1.07);g.fill();g.fillStyle=c;shp(x,y,k,f);g.fill();
  if(n.ch==='o'){g.fillStyle='#10151a';shp(x,y,k,f,.62);g.fill()}else{g.fillStyle='#ffffff';g.globalAlpha=al*('HH R C'.includes(n.v)?.95:.55);shp(x,y-k*.012,k,f,'HH R C'.includes(n.v)?.34:.62);g.fill();g.globalAlpha=al}
  g.strokeStyle='#fff';g.lineWidth=Math.max(1,k*.022);shp(x,y,k,f);g.stroke();
  if(k>52&&(n.v[0]==='T'||n.v==='C')){g.fillStyle='#10151a';g.font=`800 ${k*.2}px Figtree,sans-serif`;g.fillText(n.v==='C'?'Crash':n.v,x,y+k*.07)}g.globalAlpha=1}
 /* hit feedback stays inside the lane it belongs to */
 const p=T();pops=pops.filter(o=>p-o.at<420);pops.forEach(o=>{const a=(p-o.at)/420,[x,y,k]=prj(LX(o.l),0);g.globalAlpha=(1-a)**1.4;g.strokeStyle=o.q?'#fff':'#aab4be';g.lineWidth=5*(1-a)+1;shp(x,y,k,o.l[1]==='F',1+a*.28);g.stroke();if(run&&!run.auto){const s=o.q?'On time':(o.dt<0?'Early ':'Late ')+Math.abs(Math.round(o.dt));g.font='800 '+Math.max(13,k*.17)+'px Figtree,sans-serif';g.lineWidth=4;g.strokeStyle='#000a';g.fillStyle=o.q?'#9ff5c8':'#ffd59a';g.strokeText(s,x,y-k*.42-a*8);g.fillText(s,x,y-k*.42-a*8)}});
 g.globalCompositeOperation='lighter';g.lineCap='round';parts=parts.filter(o=>p-o.b<o.d);parts.forEach(o=>{const a=(p-o.b)/1000,u=1-(p-o.b)/o.d,x=o.x+o.vx*a,y=o.y+o.vy*a+sc*.55*a*a;g.globalAlpha=u;g.strokeStyle=o.c;g.lineWidth=2.2*u+.5;g.beginPath();g.moveTo(x,y);g.lineTo(x-o.vx*.035,y-(o.vy+sc*1.1*a)*.035);g.stroke()});g.globalCompositeOperation='source-over';g.globalAlpha=1;
 if(run){const cx=ox,cy=Math.max(78,prj(0,60)[1]-VH*.10);if(t<0){const r=Math.min(VH*.15,90),u=(-t/R.spb)%1;g.fillStyle='#0c1116c8';g.beginPath();g.arc(cx,cy+r*.5,r,0,7);g.fill();g.strokeStyle='#ffffff50';g.lineWidth=5;g.stroke();g.strokeStyle='#8fe6ff';g.shadowColor='#5fd4ff';g.shadowBlur=18;g.beginPath();g.arc(cx,cy+r*.5,r,-1.571,-1.571+6.283*u);g.stroke();g.shadowBlur=0;g.fillStyle='#fff';g.font=`800 ${r*1.15}px Figtree,sans-serif`;g.fillText(Math.min(4,5+Math.floor(t/R.spb)),cx,cy+r*.9)}
  else{const a=p-say.at;if(say.t&&a<1900){g.globalAlpha=Math.min(1,(1900-a)/500);g.font='800 '+Math.max(17,Math.min(26,VH*.05))+'px Figtree,sans-serif';const w=g.measureText(say.t).width+36;g.fillStyle='#0c1116c8';g.beginPath();g.roundRect(cx-w/2,cy-10,w,46,23);g.fill();g.strokeStyle='#ffffff55';g.lineWidth=1;g.stroke();g.fillStyle='#fff';g.fillText(say.t,cx,cy+21);g.globalAlpha=1}}
  hud(t)}}
let hc='',fc=0,ft=0,fps=0,slow=0;function hud(t){const b=Math.max(1,Math.min(run.bs.length,Math.floor(t/run.spb/4)+1)),k=run.str+'|'+b;if(k!==hc){hc=k;$('#hs').textContent='Streak '+run.str;$('#hb').textContent='Bar '+b+' of '+run.bs.length;$('#hp').style.width=b/run.bs.length*100+'%'}fc++;const p=T();if(p-ft>1500){if(ft&&p-ft<3000){fps=Math.round(fc*1000/(p-ft));if(fps<45&&!lowQ&&++slow>1){lowQ=1;layout()}}fc=0;ft=p}}

/* kit: positions from DrumPath's own drawing of this kit */
const KP={K:[345,352,58],HP:[112,356,26],T3:[470,282,56],S:[215,255,46],T1:[262,150,40],T2:[382,150,42],HH:[105,222,50],C:[150,82,60],R:[540,150,70]};
function kit(){const u=new Set(bars(it).flatMap(b=>Object.keys(b.P).filter(v=>/[^.]/.test(b.P[v]))));$('#kit').innerHTML=Object.entries(KP).map(([v,[x,y,r]])=>{const c=V[v][1],a=`class="f" fill="${c}" fill-opacity=".28" stroke="${c}" stroke-width="4"`,s=v==='K'?`<rect ${a} x="${x-r*1.25}" y="${y-r*.55}" width="${r*2.5}" height="${r*1.1}" rx="18"/>`:v==='HP'?`<rect ${a} x="${x-26}" y="${y-36}" width="52" height="72" rx="10"/>`:`<circle ${a} cx="${x}" cy="${y}" r="${r}"/>${'C R HH'.includes(v)?`<circle cx="${x}" cy="${y}" r="${r*.24}" fill="none" stroke="${c}" stroke-width="2"/>`:''}`;return`<g data-v="${v}" class="${u.has(v)?'':'off'}">${s}<text x="${x}" y="${y+(v==='HP'?0:2)}" text-anchor="middle">${V[v][0]}</text><text class="k" x="${x}" y="${y+19}" text-anchor="middle">${V[v][3]}</text></g>`}).join('')}
