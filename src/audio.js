// All sound is generated live, so there are no music or effect files.
let A=null,out,musicG,fxG,noise,on={music:true,fx:true,voice:true};export const level={v:0};let next=0,beat=0,heart=0;
export function start(){if(A){A.resume();return}try{A=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}const c=A.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=5;out=A.createGain();out.gain.value=.8;out.connect(c);c.connect(A.destination);musicG=A.createGain();musicG.gain.value=.5;musicG.connect(out);fxG=A.createGain();fxG.connect(out);
  noise=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;next=A.currentTime+.1}
export function toggle(k,v){on[k]=v;if(A&&k==='music')musicG.gain.setTargetAtTime(v?.5:0,A.currentTime,.1);if(k==='voice'&&!v)hush()}
export const state=on;export function pause(p){if(!A)return;p?A.suspend():A.resume();if(window.speechSynthesis)p?speechSynthesis.pause():speechSynthesis.resume()}
function env(g,t,a,d,v){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function tone(f0,f1,d,v,type='sine',dest=fxG,t=A.currentTime,a=.005){const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);env(g,t,a,d,v);o.connect(g);g.connect(dest);o.start(t);o.stop(t+a+d+.05)}
function hiss(f0,f1,d,v,q=1,type='bandpass',dest=fxG,t=A.currentTime,a=.01){const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=noise;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);env(g,t,a,d,v);s.connect(f);f.connect(g);g.connect(dest);s.start(t,Math.random());s.stop(t+a+d+.05)}
const F={whoosh:()=>hiss(300,2600,.35,.3,1.2),slam:p=>{tone(150,38,.5,.9*p);hiss(900,120,.35,.5*p,.7,'lowpass')},hit:p=>{tone(210,50,.22,.55*p,'triangle');hiss(2600,500,.14,.4*p)},boom:()=>{tone(90,24,1.8,1.1);hiss(700,60,1.6,.8,.5,'lowpass');hiss(4000,900,.4,.3)},
  spell:(p,c)=>{const b={W:660,U:440,B:146,R:196,G:330}[c]||392;[1,1.5,2,3].forEach((m,i)=>tone(b*m,b*m*1.02,.9,.1*p,i%2?'triangle':'sine',fxG,A.currentTime+i*.05,.03));hiss(c==='R'?500:1500,c==='R'?3000:5000,.6,.2*p)},
  heal:()=>[523,659,784,1046].forEach((f,i)=>tone(f,f,.5,.09,'sine',fxG,A.currentTime+i*.07)),shatter:()=>{hiss(6000,1800,.5,.45,2);[1900,2600,3400].forEach((f,i)=>tone(f,f*.7,.3,.08,'triangle',fxG,A.currentTime+i*.03))},die:()=>hiss(1400,160,.7,.28,.8),
  tick:()=>tone(900,700,.05,.06,'square'),bell:()=>{for(let k=0;k<2;k++)[880,1318,2217].forEach(f=>tone(f,f*.995,1.4,.16,'sine',fxG,A.currentTime+k*.34))},crowd:p=>{const t=A.currentTime;hiss(500,1100,2.4,.22*p,.6,'bandpass',fxG,t,.5);hiss(1500,2200,1.8,.1*p,.8,'bandpass',fxG,t+.1,.6)},horn:()=>[98,147,196,294].forEach(f=>{tone(f,f*1.005,1.6,.16,'sawtooth',fxG,A.currentTime,.09)}),rise:d=>{hiss(200,5000,d,.35,1.5,'bandpass',fxG,A.currentTime,d*.85);tone(60,240,d,.25,'sawtooth',fxG,A.currentTime,d*.8)}};
export function fx(n,p=1,c){if(A&&on.fx&&A.state==='running')try{F[n](p,c)}catch(e){}}
const BASS=[55,55,65.4,49],SC=[220,261.6,293.7,329.6,392,440];
export function tick(danger){if(!A||A.state!=='running')return;while(next<A.currentTime+.25){const L=level.v,b=beat%16,bar=(beat>>4)%4,root=BASS[bar],sp=60/(84+L*16)/2;if(b===0){[1,1.5,2].forEach(m=>tone(root*m*2,root*m*2.005,sp*15,.035+.012*L,'sawtooth',musicG,next,.6));}
    if([0,6,8,14].includes(b)||(L>1.4&&[3,11].includes(b)))tone(root*2,root*1.2,.35,.26+.09*L,'sine',musicG,next);if(L>.5&&b%4===0)hiss(180,60,.16,.3,.8,'lowpass',musicG,next);if(L>1&&b%2===1)hiss(6500,7500,.04,.05*L,3,'bandpass',musicG,next);if(L>1.6&&(b===4||b===12)){hiss(1800,600,.16,.2,.7,'bandpass',musicG,next)}
    if(L>.8&&(beat*7)%5<2){const f=SC[(beat*3+bar*2)%6]*(L>2?2:1);tone(f,f,.18,.045,'triangle',musicG,next)}next+=sp;beat++}
  if(danger&&A.currentTime>heart){heart=A.currentTime+.95;tone(62,38,.16,.7);tone(56,34,.16,.5,'sine',fxG,A.currentTime+.2)}}
let vs=[],busy=0;export function voices(){if(!window.speechSynthesis)return;const all=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));const nat=all.filter(v=>/natural|online/i.test(v.name));const l=nat.length>1?nat:all;vs=[l.find(v=>/guy|david|male|mark|george/i.test(v.name)&&!/female/i.test(v.name))||l[0],l.find(v=>/aria|zira|jenny|female|hazel|susan/i.test(v.name))||l[1]||l[0]]}
if(window.speechSynthesis){voices();speechSynthesis.onvoiceschanged=voices}
// Recorded commentary: one file holds every line of a film, back to back, and "lines" says where each one is.
let ana=null;const wav=new Uint8Array(512);/** How open the speaker's mouth is, from the sound itself. */
export function mouth(){if(!ana)return 0;ana.getByteTimeDomainData(wav);let m=0;for(const v of wav)m=Math.max(m,Math.abs(v-128));return Math.min(1,m/62)}
export const live=()=>!!(bank&&A&&A.state==='running'&&on.voice);
let bank=null,cur=null,until=0,turnNo=0;
export async function record(v){bank=null;if(!v)return;bank={b:new ArrayBuffer(0),lines:{},done:new Map()};const r=await fetch(v.data||(v.dir||'films/')+v.file);if(!r.ok)throw new Error('voices');bank={b:await r.arrayBuffer(),lines:v.lines,done:new Map()}}
export const recorded=()=>!!bank;
const clip=k=>{const l=bank.lines[k];if(!l||!A)return null;if(!bank.done.has(k))bank.done.set(k,A.decodeAudioData(bank.b.slice(l[0],l[0]+l[1])).catch(()=>null));return bank.done.get(k)};
function cut(){turnNo++;if(cur){try{cur.stop()}catch(e){}cur=null}until=0;if(A)musicG.gain.setTargetAtTime(on.music?.5:0,A.currentTime,.25)}
function sayClip(who,text,force){if(!A||!on.voice)return;if(speaking()&&!force)return;cut();const c=clip(who+'|'+text);if(!c)return;const me=turnNo;until=A.currentTime+.6;c.then(b=>{if(me!==turnNo)return;if(!b){until=0;return}const s=A.createBufferSource(),g=A.createGain();g.gain.value=1.5;s.buffer=b;s.connect(g);g.connect(out);if(!ana){ana=A.createAnalyser();ana.fftSize=512}g.connect(ana);s.start();cur=s;until=A.currentTime+b.duration;if(on.music)musicG.gain.setTargetAtTime(.24,A.currentTime,.08);s.onended=()=>{if(cur===s)cut()}})}
export function say(who,text,force){if(bank)return sayClip(who,text,force);if(!on.voice||!window.speechSynthesis||!vs[0])return;if(speechSynthesis.speaking){if(!force)return;speechSynthesis.cancel()}const u=new SpeechSynthesisUtterance(text);u.voice=vs[who];u.rate=who?1.12:1.2;u.pitch=who?1.05:.95;u.volume=1;speechSynthesis.speak(u)}
export const speaking=()=>bank?!!(on.voice&&A&&A.currentTime<until):!!(on.voice&&window.speechSynthesis&&vs[0]&&speechSynthesis.speaking);
export function hush(){cut();if(window.speechSynthesis)speechSynthesis.cancel()}
