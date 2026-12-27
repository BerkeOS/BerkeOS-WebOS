(()=>{
const TX={tr:['Birlikte sefere çık (bot / P2P)','Fener Seferi','Başarım açıldı','BerkeCoin','10 BC → 50 pul'],
en:['Sail together (bots / P2P)','Lighthouse Voyage','Achievement unlocked','BerkeCoin','10 BC → 50 scales'],
de:['Gemeinsam segeln (Bots / P2P)','Leuchtturmfahrt','Erfolg freigeschaltet','BerkeCoin','10 BC → 50 Schuppen'],
fr:['Voguer ensemble (bots / P2P)','Voyage du phare','Succès débloqué','BerkeCoin','10 BC → 50 écailles']}[LANG];
const os=(t,d)=>{if(parent!==window)parent.postMessage({fener:t,...d},location.protocol==='file:'?'*':location.origin)};
let balance=0,crew=[],mine=0,lastGot=0,sendT=0,last=performance.now();

function fanfare(){if(!ac)return;const bus=ac.createGain(),echo=ac.createDelay(),fb=ac.createGain();bus.gain.value=.9;echo.delayTime.value=.27;fb.gain.value=.32;
bus.connect(ac.destination);bus.connect(echo);echo.connect(fb).connect(echo);echo.connect(ac.destination);
const n=(f,at,len,vol,type='triangle')=>{const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+at;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(vol,s+.03);g.gain.exponentialRampToValueAtTime(.0001,s+len);o.connect(g).connect(bus);o.start(s);o.stop(s+len+.05)};
[[392,0,.2],[523,.18,.2],[659,.36,.2],[784,.54,.6],[659,1.08,.2],[784,1.26,.2],[1047,1.44,1.6]].forEach(([f,t,l])=>{n(f,t,l,.14);n(f*1.005,t,l,.05,'sawtooth')});
[[131,196,262,330],[175,220,262,349],[196,247,294,392],[262,330,392,523]].forEach((c,i)=>c.forEach(f=>n(f,[0,1.08,1.44,2.6][i],i==3?3.2:1,.05,'sine')));
[1047,1319,1568,2093,2637,2093,3136].forEach((f,i)=>n(f,2.7+i*.13,1.2,.05,'sine'))}
function badge(){const d=document.createElement('div');d.style.cssText='position:fixed;left:50%;top:12%;z-index:9;transform:translateX(-50%);width:min(320px,86%);text-align:center;padding:14px;border-radius:18px;background:#0b1f38f2;border:2px solid var(--lamp);box-shadow:0 0 50px #ffb84d88;pointer-events:none';
d.innerHTML=`<div style="font-size:2.6rem">🗼</div><small>${TX[2]}</small><div style="font:800 1.6rem Fraunces,serif;color:var(--lamp)">${TX[1]}</div>`;document.body.append(d);
d.animate([{opacity:0,transform:'translate(-50%,-30px) scale(.7)'},{opacity:1,transform:'translate(-50%,0) scale(1.08)',offset:.08},{opacity:1,transform:'translate(-50%,0)',offset:.88},{opacity:0,transform:'translate(-50%,-20px)'}],6000).onfinish=()=>d.remove()}

const dawn1=dawn;dawn=function(){const n=S.night;dawn1();os('dawn',{night:n})};
const port1=port;port=function(){port1();const b=document.createElement('button');b.className='b';b.style.padding='8px';b.innerHTML=TX[4]+`<small>${TX[3]}: ${balance}</small>`;b.onclick=()=>os('buy');ov.append(b)};
const panel2=panel;panel=function(h,btns){panel2(h,btns);if(!h.includes('<h1>')||parent===window)return;const b=document.createElement('button');b.className='b';b.textContent=TX[0];b.style.cssText='min-width:160px;padding:8px';b.onclick=()=>{ac=ac||new(window.AudioContext||window.webkitAudioContext)();music();os('lobby')};$('panel').append(b)};

const list=document.createElement('div');list.style.cssText='position:fixed;left:14px;top:calc(env(safe-area-inset-top,0px) + 130px);font-size:.8rem;pointer-events:none;text-shadow:0 1px 4px #000;white-space:pre';document.body.append(list);
function boat(name,i){const g=new T.Group(),c=[0x7ff0ff,0xff9ad5,0xb6ff7a][i%3];add(g,ico,mat(c,{emissive:c,emissiveIntensity:.25}),0,.5,0,1.8,.9,2.2);add(g,cyl(.35,.45,2.4),mat(0xe8e2d0),0,2,0);const l=glow(c,6);l.position.y=3.6;g.add(l);
const cv=document.createElement('canvas');cv.width=256;cv.height=64;const x=cv.getContext('2d');x.font='bold 34px serif';x.textAlign='center';x.fillStyle='#fff';x.fillText(name,128,44);
const tag=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv),depthWrite:false,transparent:true}));tag.scale.set(10,2.5,1);tag.position.y=5.5;g.add(tag);sc.add(g);return g}
function snapshot(){const r=v=>Math.round(v*10)/10;return{play:S.state=='play',night:S.night||1,time:r(S.time||0),
foes:foes.map(f=>[f.nid,r(f.g.position.x),r(f.g.position.z),r(f.hp),f.g.scale.x,f.big?1:0,f.max||0]),cores:cores.map(c=>[c.nid,r(c.position.x),r(c.position.z)]),
lit:isles.map(o=>o.lit?1:0),bots:crew.filter(m=>m.bot).map(m=>[m.id,r(m.g.position.x),r(m.g.position.z),m.got])}}
function light(lit){(lit||[]).forEach((v,i)=>{const o=isles[i];if(v&&o&&!o.lit){o.lit=true;o.m.color.set(0xffe2a8)}})}
function apply(w){if(!w||NET.role!='guest')return;light(w.lit);
for(const[id,x,z,got]of w.bots){const m=crew.find(c=>c.id===id);if(m){m.x=x;m.z=z;m.got=got}}
if(!w.play)return;if(w.night>S.night){shut();start(w.night)}if(S.state!='play'||w.night!==S.night)return;S.time=w.time;
const seen=new Set();for(const[id,x,z,hp,sz,big,max]of w.foes){seen.add(id);let f=foes.find(f=>f.net&&f.nid===id);
if(!f){newFoe();f=foes[foes.length-1];Object.assign(f,{net:true,nid:id,syn:hp,hp,hit:0});f.g.position.set(x,1,z)}
const pend=f.syn-f.hp;f.tx=x;f.tz=z;f.syn=hp;f.hp=hp-pend;f.big=!!big;f.max=max;f.g.scale.setScalar(sz)}
for(let i=foes.length-1;i>=0;i--){const f=foes[i];if(f.net&&seen.has(f.nid))continue;if(f.net&&f.hit){pop(f.g.position,0xff4f9a,tr('Yandı!'));xp++;earn(1);S.ch=Math.min(100,S.ch+20)}sc.remove(f.g);foes.splice(i,1)}
const have=new Set();for(const[id,x,z]of w.cores){if(NET.gone.has(id))continue;have.add(id);if(!cores.some(c=>c.net&&c.nid===id)){newCore();const c=cores[cores.length-1];c.net=true;c.nid=id;c.position.set(x,1,z)}}
for(let i=cores.length-1;i>=0;i--){const c=cores[i];if(!c.net||!have.has(c.nid)){sc.remove(c);cores.splice(i,1)}}}
function fromGuest(d){if(NET.role!='host'||S.state!='play')return;light(d.lit);
for(const[id,dmg]of d.hits){const f=foes.find(f=>f.nid===id);if(f)f.hp-=dmg}
for(const id of d.took){const i=cores.findIndex(c=>c.nid===id);if(i>=0){sc.remove(cores[i]);cores.splice(i,1);newCore()}}}
function report(){const d={pos:{x:px,z:pz,got:S.got||0,night:S.night||1}};
if(NET.role=='host')d.world=snapshot();
if(NET.role=='guest'){d.hits=[];for(const f of foes){if(!f.net)continue;const n=f.syn-f.hp;if(n>.01){d.hits.push([f.nid,n]);f.syn=f.hp;f.hit=1}}d.took=NET.took.splice(0);d.lit=isles.map(o=>o.lit?1:0)}
os('pos',{d})}
function drop(){NET.role=null;NET.targets=[];NET.took=[];NET.gone.clear();crew.forEach(m=>sc.remove(m.g));crew=[];list.textContent=''}
function roster(players){const me=mine;players.forEach(p=>{if(p.id===me)return;let m=crew.find(c=>c.id===p.id);
if(m&&m.name!==p.name){sc.remove(m.g);crew.splice(crew.indexOf(m),1);m=null}
if(!m){m={id:p.id,name:p.name,g:boat(p.name,p.id),x:px,z:pz,got:0,night:1,cd:2+R()*3};m.g.position.set(px+p.id*7-10,0,pz+6);crew.push(m)}
m.bot=p.bot;if(!p.bot&&p.pos){if(p.pos.got>m.got&&S.state=='play')S.oil=Math.min(100,S.oil+5);Object.assign(m,p.pos)}});
for(let i=crew.length-1;i>=0;i--)if(!players.some(p=>p.id===crew[i].id)){sc.remove(crew[i].g);crew.splice(i,1)}}
function step(now){requestAnimationFrame(step);const dt=Math.min((now-last)/1000,.05);last=now;if(paused&&!NET.role)return;const play=S.state=='play',t=U.t.value;
if(S.got>lastGot&&play)os('core',{});lastGot=S.got||0;
if(!crew.length)return;
crew.forEach((m,i)=>{const g=m.g;let tx=m.x,tz=m.z;
if(m.bot&&NET.role!='guest'){const a=i*2.1+t*.25;tx=px+Math.cos(a)*14;tz=pz+Math.sin(a)*14;if(play&&(m.cd-=dt)<0){m.cd=4+R()*3;m.got++;S.oil=Math.min(100,S.oil+4)}m.night=S.night||1}
const dx=tx-g.position.x,dz=tz-g.position.z;if(Math.hypot(dx,dz)>.5)g.rotation.y=Math.atan2(-dx,-dz);
g.position.x+=dx*Math.min(1,dt*2.5);g.position.z+=dz*Math.min(1,dt*2.5);g.position.y=wave(g.position.x,g.position.z,t)*.7;
if(play&&m.bot&&NET.role!='guest')foes.forEach(f=>{if(f.g.position.distanceTo(g.position)<12)f.hp-=dt*.7})});
list.textContent=crew.map(m=>`${m.name}  ✦${m.got}  🌙${m.night}`).join('\n');
NET.n=crew.length+1;NET.targets=crew.map(m=>[m.g.position.x,m.g.position.z]);
if((sendT-=dt)<0){sendT=.1;report()}}
requestAnimationFrame(step);

addEventListener('message',e=>{if(e.source!==parent||(location.protocol!=='file:'&&e.origin!==location.origin))return;const d=e.data||{};
if(d.os==='balance')balance=d.balance;
if(d.os==='bought'){earn(50);balance=d.balance;port()}
if(d.os==='win'){fanfare();badge()}
if(d.os==='start'){drop();mine=d.me;NET.role=d.role;px=pz=yaw=0;shut();reset();lastGot=0;roster(d.players)}
if(d.os==='crew'){mine=d.me;roster(d.players);apply(d.world)}
if(d.os==='guest')fromGuest(d);
if(d.os==='solo')drop()});
if(S.state=='menu')menu();os('ready');
})();
