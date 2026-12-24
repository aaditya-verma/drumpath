/* Fourway — pads, limbs, drills and demo songs. Patterns are 8th-note strings: x hit, o open hi-hat, . rest. */
'use strict';
const $=s=>document.querySelector(s);
const E='........',H='xxxxxxxx',B='x...x...',Y='..x...x.';
/* pad: name, colour (DrumPath's), limb, keyboard key */
const V={C:['Crash','#f5c542','RH','H'],R:['Ride','#e8a33d','RH','J'],HH:['Hi-hat','#4fd1c5','RH','J'],T1:['Tom 1','#b48cff','RH','T'],T2:['Tom 2','#9a7bff','LH','Y'],S:['Snare','#ff6b8b','LH','F'],T3:['Tom 3','#7f6bff','RH','G'],K:['Kick','#6aa8ff','RF','Space'],HP:['Pedal','#3fb6a8','LF','D']};
const L={LF:'Left foot',LH:'Left hand',RH:'Right hand',RF:'Right foot'},LK=Object.keys(L);
/* drills: each round lasts 4 bars; optional third entry = pads whose lanes go dark */
const DR=[
{id:'add',n:'Add a limb',l:'2.4.06',bpm:80,d:'Start with one hand. Every four bars another limb joins, and nothing already moving may wobble.',r:[['Right hand',{R:H}],['Add the kick',{R:H,K:B}],['Add the snare',{R:H,K:B,S:Y}],['Add the pedal',{R:H,K:B,S:Y,HP:Y}]],g:[2,3]},
{id:'kick',n:'Kick moves',l:'2.4.05',bpm:80,d:'Hats and snare stay fixed while your right foot changes every four bars.',r:[['Kick 1',{HH:H,S:Y,K:'x..xx...'}],['Kick 2',{HH:H,S:Y,K:'x...x..x'}],['Kick 3',{HH:H,S:Y,K:'xx..x...'}],['Kick 4',{HH:H,S:Y,K:'x..x.x..'}]],g:[0,1]},
{id:'left',n:'Left hand moves',l:'2.4.04',bpm:80,d:'Hats and kick stay fixed while the snare lands in new places.',r:[['Backbeat',{HH:H,K:B,S:Y}],['Snare 2',{HH:H,K:B,S:'..x..x.x'}],['Snare 3',{HH:H,K:B,S:'..xx..x.'}],['Snare 4',{HH:H,K:B,S:'..x...xx'}]],g:[0,2]},
{id:'foot',n:'Pedal moves',l:'3.4.04',bpm:75,d:'A full beat on top while the left foot goes from beats to off-beats. The limb that hand drumming never trains.',r:[['Pedal on 2 and 4',{R:H,K:B,S:Y,HP:Y}],['Pedal on beats',{R:H,K:B,S:Y,HP:'x.x.x.x.'}],['Pedal on the "&"',{R:H,K:B,S:Y,HP:'.x.x.x.x'}],['Back to 2 and 4',{R:H,K:B,S:Y,HP:Y}]],g:[1,2]},
{id:'swap',n:'Swap roles',l:'from 4.4.01',bpm:75,d:'Hand on the beat, foot between. Then they trade without a gap.',r:[['Hand on beats',{S:'x.x.x.x.',K:'.x.x.x.x'}],['Swap: foot on beats',{S:'.x.x.x.x',K:'x.x.x.x.'}],['Hand on beats',{S:'x.x.x.x.',K:'.x.x.x.x'}],['Swap again',{S:'.x.x.x.x',K:'x.x.x.x.'}]],g:[0,1]},
{id:'dark',n:'Lights out',l:'1.5.03',bpm:80,d:'The beat stays the same, but lanes go dark one at a time. Keep playing them from memory.',r:[['All lanes lit',{HH:H,K:B,S:Y}],['Hats go dark',{HH:H,K:B,S:Y},['HH']],['Kick goes dark',{HH:H,K:B,S:Y},['HH','K']],['All dark',{HH:H,K:B,S:Y},['HH','K','S']]],g:[0,1]}];
const SG=[
{id:'bus',n:'Night Bus',sk:'kick',bpm:92,root:45,ch:[0,8,3,10],lead:['7.5.3...','8.7.3...','7.5.3.5.','10.7.5..'],d:'Rock 8ths. The kick shifts in the second half, as in Kick moves.',f:'AAAFAAAFBBBFBBBF',P:{A:{HH:H,K:B,S:Y,HP:Y},B:{HH:H,K:'x..xx...',S:Y,HP:Y},F:{HH:'xxxx....',K:B,S:'..x.x...',T1:'.....x..',T2:'......x.',T3:'.......x',HP:Y}}},
{id:'keh',n:'Keherwa Highway',sk:'left',bpm:96,root:38,drone:1,ch:[0,0,5,0],lead:['0.1.4.5.','7.5.4.1.','5.7.8.7.','5.4.1.0.'],d:'An eight-beat folk cycle on the kit. The snare lands off the usual backbeat.',f:'AAAAAAAFBBBBBBBF',P:{A:{HH:'x.xxx.xx',K:'x....x..',S:'...x..x.',HP:B},B:{HH:H,K:'x..x.x..',S:Y,HP:B},F:{HH:'x.x.....',K:'x....x..',S:'...x.x..',T1:'....x...',T2:'......x.',T3:'.......x',HP:B}}},
{id:'dis',n:'Monsoon Disco',sk:'foot',bpm:112,root:41,ch:[0,3,8,10],lead:['0.3.7.3.','3.7.10.7.','8.7.3.0.','10.7.5.3.'],d:'Kick on every beat, open hats between, pedal closing them. Your left foot carries this one.',f:'AAAFAAAFBBBFBBBF',P:{A:{HH:'.o.o.o.o',K:'x.x.x.x.',S:Y,HP:'x.x.x.x.'},B:{HH:'.o.o.o.o',K:'x.x.x.xx',S:Y,HP:'x.x.x.x.'},F:{HH:'.o......',K:'x.x.x.x.',S:'..xx....',T1:'....x...',T2:'.....x..',T3:'......xx',HP:'x.x.x.x.'}}}];
/* snare on every beat; the result sets the delay for the input you used */
const CAL={id:'cal',cal:1,n:'Timing check',bpm:90,d:'Hit the snare on every click. The game measures the delay and removes it.',r:[['Snare on every click',{S:'x.x.x.x.'}],['Keep going',{S:'x.x.x.x.'}]]};
/* places: name, accent, how far the lanes are darkened */
const VN={highway:['Night highway','#9fd8ff',.95],park:['Park morning','#fff6d8',.60],palace:['Lamplit palace','#ffd9a0',.55],himalaya:['Himalayan drive','#fff',.42],forest:['Dangerous forest','#a9ffe0',1.15]};
