// The arena: scene, cards, particles, beams and camera.
import * as T from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
export {T};
export const V=(x,y,z)=>new T.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),R=(a,b)=>a+Math.random()*(b-a);
export const ease={out:t=>1-Math.pow(1-t,3),in:t=>t*t*t,io:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,back:t=>1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2),lin:t=>t};
export const MANA={W:'#ffe9a8',U:'#3fa9ff',B:'#a45cff',R:'#ff5a2a',G:'#4be06a',X:'#c9d4e6'};
export const colorOf=c=>new T.Color(MANA[(c||'')[0]]||MANA.X);
/** Evens out brightness so pale colors don't blind and dark ones still read. */
export const fxc=c=>{const l=c.r*.3+c.g*.59+c.b*.11;return c.clone().multiplyScalar(Math.min(1,.34/Math.max(.05,l)))};
const NOISE=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+17.;a*=.5;}return s;}`;

export const CW=1.9,CH=2.65;
function roundedGeo(w,h,r){const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const g=new T.ShapeGeometry(s,5),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+w/2)/w,(p.getY(i)+h/2)/h);return g}
const cardGeo=roundedGeo(CW,CH,.1),edgeGeo=roundedGeo(CW+.09,CH+.09,.13),planeGeo=new T.PlaneGeometry(1,1);
const cardVert=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const cardFrag=NOISE+`varying vec2 vUv;uniform sampler2D map;uniform float dim,dis,flash,sheen,gray;uniform vec3 tint;void main(){vec4 c=texture2D(map,vUv);float n=fbm(vUv*vec2(6.,8.));float e=dis*1.25-.12;if(n<e)discard;vec3 k=c.rgb;float l=dot(k,vec3(.3,.59,.11));k=mix(k,vec3(l),gray);k*=dim;float s=smoothstep(.12,0.,abs(vUv.x+vUv.y*.6-sheen));k+=s*.55*tint;k=mix(k,tint*1.15,flash);if(dis>.001)k+=tint*5.*smoothstep(.09,0.,n-e);gl_FragColor=vec4(k,1.);}`;

const cache=new Map();
export function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function wrap(x,t,X,Y,W,L){let l='';for(const w of t.split(' ')){if(x.measureText(l+w).width>W&&l){x.fillText(l.trim(),X,Y);l='';Y+=L}l+=w+' '}x.fillText(l.trim(),X,Y)}
/** A plain card face, used until real art loads or when none exists. */
function plainCard(c){if(!c.n)c={...c,n:'Face-down card',k:'C'};const key='P'+c.n+c.c+c.k;if(cache.has(key))return cache.get(key);const col='#'+colorOf(c.c).getHexString(),kind={C:'Creature',L:'Land',A:'Artifact',E:'Enchantment',P:'Planeswalker',I:'Instant',S:'Sorcery'}[c.k]||'';
  const t=canvasTex(366,510,(x,w,h)=>{x.fillStyle='#0c0f16';x.fillRect(0,0,w,h);const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,col);g.addColorStop(1,'#141926');x.fillStyle=g;x.fillRect(16,16,w-32,h-32);x.fillStyle='rgba(8,11,18,.62)';x.fillRect(28,86,w-56,236);
    x.save();x.beginPath();x.rect(28,86,w-56,236);x.clip();x.globalAlpha=.5;for(let i=0;i<26;i++){x.strokeStyle=col;x.lineWidth=1+i%4;x.beginPath();const a=(c.n.charCodeAt(i%c.n.length)*37+i*53)%360,r=30+i*9;x.arc(w/2,204,r,a/57,a/57+1.4+i%3);x.stroke()}x.restore();
    x.fillStyle='rgba(8,11,18,.78)';x.fillRect(28,30,w-56,48);x.fillRect(28,330,w-56,34);x.fillRect(28,372,w-56,h-400);x.fillStyle='#fff';x.font='600 24px Georgia';let f=24;while(x.measureText(c.n).width>w-76&&f>13)x.font=`600 ${--f}px Georgia`;x.fillText(c.n,38,62);x.font='18px Georgia';x.fillStyle='#dde4f0';x.fillText((c.tok?'Token ':'')+kind,38,354)});cache.set(key,t);return t}
const loader=new T.TextureLoader();loader.setCrossOrigin('anonymous');
export let artMap={};export const setArt=m=>artMap=m||{};
const imgs=new Map();
export function loadTex(url,ok){if(!url)return;let r=imgs.get(url);if(!r){r={t:null,q:[]};imgs.set(url,r);loader.load(url,t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;r.t=t;r.q.forEach(f=>f(t));r.q=[]},undefined,()=>{r.q=[]})}if(r.t)ok(r.t);else r.q.push(ok)}
export const artFor=c=>artMap[(c.tok?'t:':'')+c.n];

function badge(text,style){const k='B'+text+style;if(cache.has(k))return cache.get(k);const t=canvasTex(256,112,(x,w,h)=>{const bg={norm:'#101722',up:'#0d5a2b',down:'#8a1d14',n:'#d8a51d',l:'#4a3a8c'}[style]||'#101722';x.fillStyle=bg;x.strokeStyle='#fff';x.lineWidth=6;x.beginPath();x.roundRect(8,8,w-16,h-16,36);x.fill();x.stroke();x.fillStyle=style==='n'?'#161002':'#fff';x.font='700 68px "Segoe UI",Arial';x.textAlign='center';let f=68;while(x.measureText(text).width>w-44&&f>26)x.font=`700 ${--f}px "Segoe UI",Arial`;x.textBaseline='middle';x.fillText(text,w/2,h/2+4)});cache.set(k,t);return t}

export class Ent{
  constructor(st,c){this.st=st;this.c=c;this.g=new T.Group();this.pos=V(0,0,0);this.rot=new T.Euler();this.sc=1;this.q=new T.Quaternion();this.mode='rest';this.dead=false;this.stiff=9;this.base=c.p!=null?[c.p,c.h]:null;
    this.u={map:{value:plainCard(c)},dim:{value:1},dis:{value:0},flash:{value:0},sheen:{value:-1},gray:{value:0},tint:{value:colorOf(c.c)}};
    this.face=new T.Mesh(cardGeo,new T.ShaderMaterial({uniforms:this.u,vertexShader:cardVert,fragmentShader:cardFrag}));
    this.glow=new T.Mesh(edgeGeo,new T.MeshBasicMaterial({color:0x05070b}));this.glow.position.z=-.02;this.g.add(this.glow,this.face);this.glowV=0;this.glowC=colorOf(c.c);
    this.pt=new T.Mesh(planeGeo,new T.MeshBasicMaterial({transparent:true,depthWrite:false}));this.pt.scale.set(1.02,.45,1);this.pt.position.set(.5,-1.2,.05);this.pt.visible=false;this.pt.renderOrder=3;
    this.nb=new T.Mesh(planeGeo,new T.MeshBasicMaterial({transparent:true,depthWrite:false}));this.nb.scale.set(1.0,.44,1);this.nb.position.set(-.45,1.22,.05);this.nb.visible=false;this.nb.renderOrder=3;this.g.add(this.pt,this.nb);
    const a=artFor(c);if(a&&a.n)loadTex(a.n,t=>{if(!this.dead)this.u.map.value=t});st.scene.add(this.g);this.set(c)}
  set(c){this.c=c;let s=null,k='norm';if(c.k==='C'&&c.p!=null){const h=c.h-(c.d||0);s=c.p+'/'+h;if(this.base){const d=c.p+c.h-this.base[0]-this.base[1];k=(c.d||0)>0?'down':d>0?'up':d<0?'down':'norm'}else this.base=[c.p,c.h]}else if(c.l!=null){s=''+c.l;k='l'}else if(c.x&&c.k!=='L'){s=''+c.x;k='l'}
    this.pt.visible=!!s;if(s)this.pt.material.map=badge(s,k),this.pt.material.needsUpdate=true}
  count(n){this.nb.visible=n>1;if(n>1){this.nb.material.map=badge('×'+n,'n');this.nb.material.needsUpdate=true}}
  snap(p){this.g.position.copy(p);return this}
  update(dt){const g=this.g,k=1-Math.exp(-this.stiff*dt);
    if(this.mode==='hold'){const cam=this.st.cam,o=this.hold;if(!this.hl)this.hl=cam.worldToLocal(g.position.clone());this.hl.lerp(V(o.x,o.y,-o.z),k);g.position.copy(this.hl).applyMatrix4(cam.matrixWorld);this.q.setFromEuler(new T.Euler(Math.sin(this.st.time*1.1)*.05,Math.sin(this.st.time*.9)*.13,0));this.q.premultiply(cam.quaternion);g.quaternion.slerp(this.q,k);const s=lerp(g.scale.x,o.s,k);g.scale.setScalar(s)}
    else if(this.mode==='rest'){this.hl=null;g.position.lerp(this.pos,k);this.q.setFromEuler(this.rot);g.quaternion.slerp(this.q,k);g.scale.setScalar(lerp(g.scale.x,this.sc,k));}
    this.u.dim.value=lerp(this.u.dim.value,this.dim??1,k);this.u.flash.value*=Math.exp(-7*dt);if(this.u.sheen.value>-1){this.u.sheen.value+=dt*1.9;if(this.u.sheen.value>2.2)this.u.sheen.value=-1}
    const m=this.glow.material.color;m.copy(fxc(this.glowC)).multiplyScalar(this.glowV*1.5).add(new T.Color(.012,.016,.024))}
  kill(){this.dead=true;this.st.scene.remove(this.g);this.face.material.dispose();this.glow.material.dispose()}
}

class Particles{ // motion runs on the graphics card; spawning only writes start values
  constructor(scene,n=7000){this.n=n;this.i=0;const g=new T.BufferGeometry();this.a={};for(const[k,s]of[['position',3],['vel',3],['col',3],['t',4]]){this.a[k]=new T.BufferAttribute(new Float32Array(n*s),s).setUsage(T.DynamicDrawUsage);g.setAttribute(k,this.a[k])}
    for(let i=0;i<n;i++)this.a.t.setXYZW(i,-99,1,0,0);this.u={time:{value:0},px:{value:900}};this.m=new T.Points(g,new T.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`attribute vec3 vel,col;attribute vec4 t;uniform float time,px;varying vec3 c;varying float a;void main(){float d=time-t.x,k=d/t.y;if(k<0.||k>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}float drag=(1.-exp(-2.2*d))/2.2;vec3 p=position+vel*drag+vec3(0.,-t.w*d*d*.5,0.);p.x+=sin(d*3.+position.z*9.)*.09;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(90.,t.z*px*(1.-k*.6)/-mv.z);c=col;a=(1.-k)*min(1.,k*12.);}`,
      fragmentShader:`varying vec3 c;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;float f=smoothstep(1.,0.,r);gl_FragColor=vec4(c*(f*f*1.7)*a,1.);}`}));this.m.frustumCulled=false;scene.add(this.m)}
  put(p,v,c,life,size,grav,delay=0){const i=this.i=(this.i+1)%this.n,a=this.a;a.position.setXYZ(i,p.x,p.y,p.z);a.vel.setXYZ(i,v.x,v.y,v.z);a.col.setXYZ(i,c.r,c.g,c.b);a.t.setXYZW(i,this.u.time.value+delay,life,size,grav);this.dirty=true}
  tick(t){this.u.time.value=t;if(this.dirty){for(const k in this.a)this.a[k].needsUpdate=true;this.dirty=false}}}

export class Stage{
  constructor(host){const r=this.r=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});host.appendChild(r.domElement);r.toneMapping=T.NoToneMapping;this.pr=Math.min(devicePixelRatio||1,1.5);this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(42,1,.1,300);this.time=0;this.ts=1;this.tw=[];this.fx=[];this.ents=new Set();this.shakeV=0;this.shot={p:V(0,15,14),l:V(0,0,0),k:2.2,fov:42};this.cam.position.set(0,26,30);this.look=V(0,0,0);this.jobs=[];
    this.sky={time:{value:0},a:{value:new T.Color('#123')},b:{value:new T.Color('#312')},hot:{value:0}};
    this.scene.add(new T.Mesh(new T.SphereGeometry(140,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:this.sky,vertexShader:`varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:NOISE+`varying vec3 d;uniform float time,hot;uniform vec3 a,b;void main(){vec2 p=vec2(atan(d.x,-d.z)*1.6,d.y*3.);float n=fbm(p*1.5+vec2(time*.012,0.)),m=fbm(p*3.+n*2.-time*.02);vec3 c=mix(a,b,smoothstep(.3,.7,n+d.x*.35))*(.05+.5*pow(m,3.)*(1.+hot));float s=step(.9975,h2(floor(p*90.)));c+=s*.7*h2(floor(p*90.)+3.);c*=smoothstep(-.6,.2,d.y)+.25;gl_FragColor=vec4(c,1.);}`})));
    this.tab={time:{value:0},hot:{value:0},n:{value:2},cols:{value:[0,1,2,3].map(()=>new T.Color('#456'))},on:{value:[0,0,0,0]},act:{value:-1}};
    const tb=new T.Mesh(new T.CircleGeometry(21,96),new T.ShaderMaterial({uniforms:this.tab,vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:NOISE+`varying vec2 p;uniform float time,hot;uniform int n;uniform vec3 cols[4];uniform float on[4];uniform float act;
      float line(float d,float w){return smoothstep(w,0.,abs(d));}
      void main(){float r=length(p),an=atan(p.y,p.x);float st=fbm(p*1.3),cr=fbm(p*4.+7.);vec3 c=vec3(.012,.0145,.021)*(.75+st*.5)+vec3(.006)*cr;vec2 hx=p*vec2(1.,1.1547);hx.x+=mod(floor(hx.y),2.)*.5;vec2 hf=abs(fract(hx)-.5);c+=vec3(.010,.012,.017)*smoothstep(.44,.5,max(hf.x,hf.y))*smoothstep(15.,4.,r);
      int s=p.y<0.?0:1;if(n==3)s=p.y<0.?0:(p.x<0.?1:2);if(n==4)s=p.y<0.?(p.x<0.?0:1):(p.x<0.?2:3);vec3 z=s==0?cols[0]:s==1?cols[1]:s==2?cols[2]:cols[3];float o=s==0?on[0]:s==1?on[1]:s==2?on[2]:on[3];float ac=float(s)==act?1.:0.;
      c+=z*o*(.016+.012*st+ac*(.022+.012*sin(time*2.)))*smoothstep(21.,2.,r);
      float g=line(p.y,.035)*step(r,14.);if(n==3)g+=line(p.x,.035)*step(0.,p.y)*step(r,14.);if(n==4)g+=line(p.x,.035)*step(r,14.);
      float ring=line(r-14.,.05)+line(r-14.5,.02)+line(r-17.,.03);float tick=step(.93,fract(an*18./3.14159+time*.02))*step(14.05,r)*step(r,14.45);float ru=step(.62,ns(vec2(an*22.,floor(r*3.))))*step(15.,r)*step(r,16.5)*step(.35,fract(an*14.))*step(.3,fract(r*1.5));
      c+=z*(g*.55+ring*(.7+hot)+tick*.8+ru*(.10+.25*hot+.12*ac))*(.35+.65*o);c+=mix(cols[0],cols[1],.5+.5*sin(an+time*.3))*exp(-r*r*.35)*(.05+hot*.4);
      c*=smoothstep(21.,18.5,r);gl_FragColor=vec4(c,1.);}`}));tb.rotation.x=-Math.PI/2;this.scene.add(tb);
    this.parts=new Particles(this.scene);this.beams=[];
    this.comp=new EffectComposer(r,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}));this.comp.addPass(new RenderPass(this.scene,this.cam));this.bloom=new UnrealBloomPass(new T.Vector2(4,4),.5,.5,1.0);this.comp.addPass(this.bloom);
    this.grade=new ShaderPass({uniforms:{tDiffuse:{value:null},vig:{value:1},danger:{value:0},flash:{value:0},sat:{value:1},ab:{value:0},time:{value:0},fc:{value:new T.Color(1,1,1)}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse;uniform float vig,danger,flash,sat,ab,time;uniform vec3 fc;void main(){vec2 d=vUv-.5;vec3 c=vec3(texture2D(tDiffuse,vUv+d*ab).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-d*ab).b);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);float v=dot(d,d);c*=1.-vig*v*1.25;c+=vec3(.55,.02,.02)*danger*smoothstep(.12,.5,v)*(.6+.4*sin(time*5.));c=mix(c,fc,flash);gl_FragColor=vec4(c,1.);}`});this.comp.addPass(this.grade);this.comp.addPass(new OutputPass());
    this.resize();addEventListener('resize',()=>this.resize())}
  resize(){const w=innerWidth,h=innerHeight;this.r.setPixelRatio(this.pr);this.r.setSize(w,h);this.comp.setPixelRatio(this.pr);this.comp.setSize(w,h);this.cam.aspect=w/h;this.wide=clamp(1.75/(w/h),1,2.2);this.parts.u.px.value=h*this.pr*1.15}
  // ---- timing: everything waits on the film clock, so pause and slow motion affect it all
  wait(s){if(this.warp&&(this.wc=(this.wc||0)+1)%30)return Promise.resolve();return new Promise(ok=>this.jobs.push({at:this.time+s,ok}))}
  tween(d,f,e=ease.io){return new Promise(ok=>this.tw.push({t:0,d:Math.max(.001,d),f,e,ok}))}
  update(real){const dt=real*this.ts;this.time+=dt;this.dt=dt;
    for(let i=this.jobs.length;i--;)if(this.jobs[i].at<=this.time)this.jobs.splice(i,1)[0].ok();
    for(let i=this.tw.length;i--;){const w=this.tw[i];w.t+=dt;const k=clamp(w.t/w.d);w.f(w.e(k),k);if(k>=1){this.tw.splice(i,1);w.ok()}}
    const s=this.shot,k=1-Math.exp(-s.k*dt),t=this.time;const P=s.p.clone();if(!s.raw)P.sub(s.l).multiplyScalar(this.wide).add(s.l);P.x+=Math.sin(t*.21)*.55;P.y+=Math.sin(t*.17)*.3;this.cam.position.lerp(P,k);this.look.lerp(s.l,k);this.cam.fov=lerp(this.cam.fov,s.fov||42,k);this.cam.updateProjectionMatrix();
    this.shakeV*=Math.exp(-5*dt);const q=this.shakeV,c=this.cam;const keep=c.position.clone();c.position.add(V(Math.sin(t*71)*q,Math.sin(t*83+1)*q,Math.sin(t*67+2)*q));c.lookAt(this.look);c.updateMatrixWorld();this.keep=keep;for(const e of this.ents)e.update(dt);
    this.sky.time.value=this.tab.time.value=t;this.parts.tick(t);const g=this.grade.uniforms;g.time.value=t;g.flash.value*=Math.exp(-6*real);g.ab.value=lerp(g.ab.value,q*.012,.2);this.tab.hot.value=lerp(this.tab.hot.value,this.hot||0,.03);this.sky.hot.value=this.tab.hot.value;
    if(Math.random()<dt*14)this.parts.put(V(R(-15,15),R(-.5,1),R(-12,12)),V(R(-.2,.2),R(.4,1.3),R(-.2,.2)),this.tab.cols.value[Math.random()*this.tab.n.value|0].clone().multiplyScalar(.5),R(3,7),R(.03,.08),-.05)}
  render(){this.comp.render();if(this.keep)this.cam.position.copy(this.keep)}
  add(c,at){const e=new Ent(this,c);if(at)e.snap(at);this.ents.add(e);return e}
  drop(e){if(e.dead)return;this.ents.delete(e);e.kill()}
  shake(v){this.shakeV=Math.min(.9,this.shakeV+v)}
  flash(c,v){this.grade.uniforms.fc.value.set(c);this.grade.uniforms.flash.value=Math.max(this.grade.uniforms.flash.value,v)}
  // ---- effects
  burst(p,c0,n=60,sp=5,o={}){const c=fxc(c0);for(let i=0;i<n;i++){const a=R(0,6.283),u=R(-.25,1),s=Math.sqrt(1-Math.min(1,u*u))*sp*R(.25,1);this.parts.put(p.clone().add(V(R(-.3,.3),R(-.1,.2),R(-.3,.3))),V(Math.cos(a)*s,u*sp*R(.4,1)*(o.up||1),Math.sin(a)*s),c.clone().lerp(new T.Color(1,1,1),R(0,.35)),R(.5,1.4)*(o.life||1),R(.07,.2)*(o.size||1),o.g??5)}}
  ring(p,c0,r=4,d=.7){const c=fxc(c0);const m=new T.Mesh(new T.RingGeometry(.86,1,72),new T.MeshBasicMaterial({color:c.clone().multiplyScalar(2.4),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(p.x,.06,p.z);this.scene.add(m);this.tween(d,(k)=>{m.scale.setScalar(.2+r*k);m.material.opacity=1-k},ease.out).then(()=>{this.scene.remove(m);m.geometry.dispose();m.material.dispose()})}
  pillar(p,c0,d=1.1,w=1.3){const c=fxc(c0);const m=new T.Mesh(new T.CylinderGeometry(w,w*1.15,16,32,1,true),new T.ShaderMaterial({uniforms:{c:{value:c},a:{value:0},t:this.sky.time},transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:NOISE+`varying vec2 v;uniform vec3 c;uniform float a,t;void main(){float n=ns(vec2(v.x*22.,v.y*5.-t*7.));gl_FragColor=vec4(c*(.35+n)*a*pow(1.-v.y,2.)*.5,1.);}`}));m.position.set(p.x,8,p.z);this.scene.add(m);this.tween(d,(k,l)=>{m.material.uniforms.a.value=Math.sin(l*Math.PI);m.scale.x=m.scale.z=.5+l*.7},ease.lin).then(()=>{this.scene.remove(m);m.geometry.dispose();m.material.dispose()})}
  beam(a,b,c0,o={}){const c=fxc(c0);const len=a.distanceTo(b),m=new T.Mesh(new T.PlaneGeometry(1,1,24,1),new T.ShaderMaterial({uniforms:{c:{value:c},k:{value:0},a:{value:1},t:this.sky.time,z:{value:o.zig||0}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:NOISE+`varying vec2 v;uniform vec3 c;uniform float k,a,t,z;void main(){float o=(ns(vec2(v.x*(7.+z*14.)-t*9.,t*(3.+z*12.)))-.5)*(.35+z*.9)*sin(v.x*3.1416);float d=abs(v.y-.5-o*.5);float core=smoothstep(.07,0.,d)*2.6+smoothstep(.34,0.,d)*.55;float vis=step(v.x,k)*smoothstep(k-1.1,k,v.x+.35);gl_FragColor=vec4((c*core+vec3(1.)*smoothstep(.03,0.,d))*vis*a,1.);}`}));
    const mid=a.clone().add(b).multiplyScalar(.5),dir=b.clone().sub(a).normalize();m.position.copy(mid);const n=this.cam.position.clone().sub(mid).normalize(),y=n.clone().cross(dir).normalize();m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(dir,y,dir.clone().cross(y)));m.scale.set(len,o.w||1.5,1);this.scene.add(m);
    const d=o.d||.28;return this.tween(d,k=>m.material.uniforms.k.value=k*1.05,ease.out).then(()=>{this.tween(.35,k=>m.material.uniforms.a.value=1-k).then(()=>{this.scene.remove(m);m.geometry.dispose();m.material.dispose()})})}
  slash(p,c0,s=2){const c=fxc(c0);const m=new T.Mesh(planeGeo,new T.ShaderMaterial({uniforms:{c:{value:c},k:{value:0}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform vec3 c;uniform float k;void main(){float y=v.y-(v.x*v.x)*.35+.12;float w=.13*(1.-v.x*v.x);float d=smoothstep(w,0.,abs(y));float s=smoothstep(k*3.-1.4,k*3.-1.,v.x+0.)*-1.+1.;float e=smoothstep(k*2.6-2.6,k*2.6-1.6,v.x);gl_FragColor=vec4((c*2.+1.)*d*s*e*(1.-k),1.);}`}));m.position.copy(p);m.quaternion.copy(this.cam.quaternion);m.rotateZ(R(-1,1));m.scale.setScalar(s);m.renderOrder=5;this.scene.add(m);this.tween(.32,k=>m.material.uniforms.k.value=k,ease.out).then(()=>{this.scene.remove(m);m.material.dispose()})}
  /** Each color of magic gets its own look. */
  spell(p,cs,pow=1){const l=(cs||'X').split('');for(const ch of l.slice(0,3)){const c=colorOf(ch),n=Math.round(50*pow);if(ch==='R'){this.burst(p,c,n*2,7,{g:-1.5,up:1.4,size:1.5});this.burst(p,new T.Color('#ffc04a'),n,9,{g:7})}else if(ch==='U'){for(let i=0;i<n*2;i++){const a=i*.42,r=.4+i/n*1.1;this.parts.put(p.clone().add(V(Math.cos(a)*r,0,Math.sin(a)*r)),V(-Math.sin(a)*3,R(1,4),Math.cos(a)*3),c,R(.7,1.6),R(.08,.2),1,i*.004)}}else if(ch==='G'){this.burst(p,c,n*1.6,4,{g:2,up:1.8,life:1.5});for(let i=0;i<n;i++)this.parts.put(p.clone().add(V(R(-1.6,1.6),0,R(-1.6,1.6))),V(0,R(1.5,5),0),c,R(.8,1.8),R(.08,.18),1.5)}else if(ch==='B'){for(let i=0;i<n*2;i++){const a=R(0,6.28),r=R(1.5,3);this.parts.put(p.clone().add(V(Math.cos(a)*r,R(0,1.5),Math.sin(a)*r)),V(-Math.cos(a)*r*1.8,R(0,1),-Math.sin(a)*r*1.8),c,R(.7,1.5),R(.12,.34),-.6)}}else if(ch==='W'){this.pillar(p,c,1.1,1.2*pow);this.burst(p,c,n,3,{g:-2,up:2})}else this.burst(p,c,n,6)}this.ring(p,colorOf(l[0]),3+2*pow)}
}
