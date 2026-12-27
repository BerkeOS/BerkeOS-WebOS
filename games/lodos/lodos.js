const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z);
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const R=new T.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,1.6));document.body.prepend(R.domElement);
const S=new T.Scene(),C=new T.PerspectiveCamera(68,1,.5,4000);
function size(){R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()}onresize=size;size();
const sun=V(-.5,.22,-.84).normalize(),fog='vec3(.72,.33,.47)';
const mat=(vs,fs,o={})=>new T.ShaderMaterial(Object.assign({vertexShader:vs,fragmentShader:fs,uniforms:{t:{value:0},s:{value:sun}}},o));
const sky=new T.Mesh(new T.SphereGeometry(3000,32,20),mat(
`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
`varying vec3 d;uniform vec3 s;uniform float t;void main(){vec3 n=normalize(d);float h=max(n.y,0.);
vec3 c=mix(${fog},vec3(.98,.6,.4),smoothstep(0.,.25,h));c=mix(c,vec3(.25,.17,.46),smoothstep(.2,.75,h));
float k=max(dot(n,s),0.);c+=vec3(1.,.75,.35)*(pow(k,1400.)*1.2+pow(k,14.)*.3);
float b=sin(n.x*9.+t*.02+sin(n.z*7.))*sin(n.y*42.+n.x*4.);c=mix(c,vec3(1.,.7,.55),smoothstep(.45,1.,b)*smoothstep(.02,.12,h)*(1.-h*2.)*.7);
gl_FragColor=vec4(c,1.);}`,{side:T.BackSide,depthWrite:false}));S.add(sky);
const sea=new T.Mesh(new T.PlaneGeometry(8000,8000),mat(
`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
`varying vec3 w;uniform float t;uniform vec3 s;void main(){vec3 v=normalize(w-cameraPosition);
float city=step(max(abs(w.x),abs(w.z)),500.);
float wv=sin(w.x*.09+t)*sin(w.z*.13-t*.7);
vec3 c=vec3(.36,.15,.32)+pow(max(dot(reflect(v,vec3(wv*.06,1.,wv*.06)),s),0.),40.)*vec3(1.,.7,.35);
vec2 g=abs(fract(w.xz/44.)-.5);float road=step(.41,max(g.x,g.y));
vec3 land=mix(vec3(.42,.3,.38),vec3(.27,.2,.32),road);
land+=road*step(.47,max(g.x,g.y))*step(.6,fract((w.x+w.z)/9.))*vec3(.8,.5,.2);
c=mix(c,land,city);gl_FragColor=vec4(mix(c,${fog},smoothstep(200.,1800.,length(w-cameraPosition))),1.);}`));
sea.rotation.x=-Math.PI/2;S.add(sea);
const B=[],grid={},parts={box:[],cyl:[],cone:[],dome:[]};
const pal=[[.6,.22,.24],[.76,.43,.34],[.2,.2,.45],[.38,.22,.5],[.7,.3,.38],[.7,.56,.58]],cream=[.95,.84,.66],dark=[.2,.17,.25];
function part(k,x,y,z,sx,sy,sz,c,win=0){parts[k].push({x,y,z,sx,sy,sz,c,win})}
for(let i=-11;i<11;i++)for(let j=-11;j<11;j++){
 const x=i*44+22,z=j*44+22,d=Math.hypot(x,z),c=pal[rnd()*6|0],key=i+','+j;
 for(let t=0;t<3;t++)part('dome',i*44+4.5,.1,j*44+10+t*12,1.1,1.6,1.1,[.3,.6,.4]);
 if(rnd()<.05)continue;
 if(d>130&&rnd()<.35){grid[key]=[];for(const a of[-8,8])for(const e of[-8,8]){const hh=10+rnd()*40;part('box',x+a,hh/2,z+e,14,hh,14,pal[rnd()*6|0],1);part('box',x+a,hh+.4,z+e,15,.8,15,cream);part('box',x+a+2,hh+2,z+e-2,4,2.4,3,dark);grid[key].push({x:x+a,z:z+e,w:7,l:7,h:hh})}continue}
 let w=22+rnd()*9,l=22+rnd()*9,h=20+rnd()*45+Math.max(0,1-d/420)*rnd()*150+(rnd()<.04?80:0);
 const round=rnd()<.16,glass=h>55&&rnd()<.6,n=h>75?3:h>40?2:1,q=glass?2:1;
 let y=0,tier;grid[key]=[];
 for(let t=0;t<n;t++){const th=h*(n==1?1:n==2?[.72,.28][t]:[.55,.3,.15][t]);
  part(round?'cyl':'box',x,y+th/2,z,round?w/2:w,th,round?l/2:l,c,q);y+=th;
  part(round?'cyl':'box',x,y+.5,z,round?w/2+.9:w+1.8,1,round?l/2+.9:l+1.8,cream);
  tier={x,z,w:w/2*(round?.85:1),l:l/2*(round?.85:1),h:y};grid[key].push(tier);
  if(t<n-1){w*=.72;l*=.72}}
 const b=Object.assign({},grid[key][0],{top:tier});B.push(b);
 const u=b.u=rnd();
 if(u<.18)part('dome',x,y+1,z,w*.34,w*.38,l*.34,[.12,.62,.58]);
 else if(u<.3)part('cone',x,y+7,z,w*.42,13,l*.42,[.74,.24,.18]);
 else if(u<.6){const a=x+w*.22,e=z-l*.22;for(const o of[-1.4,1.4])part('box',a+o,y+2,e,.4,3,.4,dark);part('cyl',a,y+5.5,e,2.6,4,2.6,[.5,.28,.18]);part('cone',a,y+8.5,e,3,2,3,dark)}
 if(n>1&&(b.ant=rnd()<.6)){part('cyl',x,y+11,z,.35,22,.35,cream);part('dome',x,y+22,z,.9,.9,.9,[1,.3,.25])}
 for(let t=0;t<3;t++)part('box',x-w*.3+t*3.2,y+1.6,z+l*.28,2.2,1.4,2.6,[.55,.56,.66]);
}
for(let i=0;i<300;i++){const a=rnd()*6.283,d=1000+rnd()*600,h=18+rnd()*110;part(rnd()<.3?'cyl':'box',Math.cos(a)*d,h/2,Math.sin(a)*d,24+rnd()*24,h,24+rnd()*24,pal[rnd()*6|0],1)}
const bm=mat(
`attribute vec3 tint;attribute float win;varying vec3 w,n,c;varying float q;
void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(instanceMatrix)*normal);c=tint;q=win;gl_Position=projectionMatrix*viewMatrix*p;}`,
`varying vec3 w,n,c;varying float q;uniform vec3 s;
float H(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
void main(){vec3 N=normalize(n),I=normalize(w-cameraPosition);float dist=length(w-cameraPosition);
vec3 lit=vec3(.37,.23,.58)+vec3(1.45,.68,.45)*max(dot(N,s),0.)+.18*max(N.x,0.);vec3 col=c*lit;
if(q>.5&&abs(N.y)<.5){float u=abs(N.x)>abs(N.z)?w.z:w.x;vec2 g=vec2(u/3.2,w.y/4.),f=fract(g),id=floor(g);float on=step(.68,H(id));
vec3 rf=reflect(I,N);vec3 sk=mix(vec3(1.,.5,.45),vec3(.2,.14,.55),smoothstep(-.05,.55,rf.y))+vec3(1.,.7,.3)*pow(max(dot(rf,s),0.),30.);
float far=smoothstep(250.,700.,dist);
if(q>1.5){col=mix(c*.35,sk,.72)+on*H(id+7.)*vec3(.35,.25,.1);col=mix(col,c*.5,max(step(f.x,.07),step(f.y,.09))*(1.-far));}
else{float m=step(.2,f.x)*step(f.x,.8)*step(.18,f.y)*step(f.y,.8);
vec3 wc=mix(sk*.55,vec3(1.,.78,.4)*(1.1+.2*f.y),on);wc=mix(wc,c*.3,step(.47,f.x)*step(f.x,.53));
col*=.93+.14*H(floor(vec2(u*1.6,w.y*3.)))*(1.-far);
col=mix(col,vec3(.8,.66,.55),step(.8,f.y)*step(f.y,.9)*step(.14,f.x)*step(f.x,.86)*(1.-far));
col=mix(col,wc,m);col*=1.-.3*step(f.y,.07)*(1.-far);}
if(w.y<5.)col=mix(vec3(.3,.18,.3),vec3(1.,.66,.3),step(.3,fract(u/7.))*step(1.,w.y)*step(w.y,3.8));
col*=.85+.15*smoothstep(0.,40.,w.y);col+=pow(1.-abs(dot(I,N)),4.)*vec3(.5,.25,.2);}
else if(N.y>.5){vec2 f=fract(w.xz/3.);col*=(.9+.16*H(floor(w.xz/3.)))*(1.-.22*max(step(f.x,.05),step(f.y,.05)));}
gl_FragColor=vec4(mix(col,${fog},smoothstep(220.,1700.,dist)),1.);}`);
const geo={cyl:new T.CylinderGeometry(1,1,1,20),box:new T.BoxGeometry(1,1,1),cone:new T.ConeGeometry(1,1,8),dome:new T.SphereGeometry(1,14,8,0,6.3,0,1.6)};
const M=new T.Object3D(),chunks=[],low=new T.SphereGeometry(1,7,4,0,6.3,0,1.6);
for(const k in parts){const cells={};for(const p of parts[k]){const z=Math.hypot(p.x,p.z)>900?900:220,tiny=p.sx<4.5&&p.sy<4.5?1:0,id=[z,Math.floor(p.x/z),Math.floor(p.z/z),tiny];(cells[id]=cells[id]||[]).push(p)}
 for(const id in cells){const a=cells[id],tiny=id.endsWith(',1'),g=(tiny&&k=='dome'?low:geo[k]).clone(),m=new T.InstancedMesh(g,bm,a.length),box=new T.Box3();
  a.forEach((p,i)=>{M.position.set(p.x,p.y,p.z);M.scale.set(p.sx,p.sy,p.sz);M.updateMatrix();m.setMatrixAt(i,M.matrix);box.expandByPoint(V(p.x-p.sx,p.y-p.sy,p.z-p.sz));box.expandByPoint(V(p.x+p.sx,p.y+p.sy,p.z+p.sz))});
  g.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(a.flatMap(p=>p.c)),3));
  g.setAttribute('win',new T.InstancedBufferAttribute(new Float32Array(a.map(p=>p.win)),1));
  g.boundingSphere=box.getBoundingSphere(new T.Sphere());S.add(m);chunks.push({m,c:g.boundingSphere.center,tiny})}}
S.add(new T.HemisphereLight(0x9fd8e8,0x8a4a40,.9));const dl=new T.DirectionalLight(0xffc27a,1);dl.position.copy(sun);S.add(dl);
const hero=new T.Group();S.add(hero);
const ink=new T.MeshBasicMaterial({color:0x1a0f22,side:T.BackSide});
function add(g,col,x,y,z,p=hero){const m=new T.Mesh(g,new T.MeshToonMaterial({color:col}));m.position.set(x,y,z);p.add(m);if(p!==S){const o=new T.Mesh(g,ink);o.scale.setScalar(1.08);m.add(o)}return m}
const bx=(a,b,c)=>new T.BoxGeometry(a,b,c),cy=(a,b,h)=>new T.CylinderGeometry(a,b,h,16),sp=r=>new T.SphereGeometry(r,20,14);
add(new T.LatheGeometry([[0,.9],[.3,.95],[.35,1.15],[.29,1.4],[.42,1.78],[.36,2],[.12,2.12]].map(a=>new T.Vector2(...a)),20),0xf2a922,0,0,0).scale.z=.75;
add(sp(.29),0xd99a72,0,2.4,0);
add(sp(.33),0x2a1830,0,2.47,.05).scale.y=.85;
add(new T.SphereGeometry(.345,20,10,0,6.3,0,1.3),0x12808a,0,2.5,.03);
add(new T.TorusGeometry(.3,.05,8,24),0xfff1d0,0,2.54,.02).rotation.x=1.57;
add(new T.TorusGeometry(.2,.1,10,20),0xe0433c,0,2.11,0).rotation.x=1.57;
add(sp(.3),0x7a3b2c,0,1.55,.34).scale.set(1,1.2,.6);
add(bx(.3,.2,.06),0xfff1d0,0,1.6,.53);
add(cy(.33,.33,.1),0x3a2030,0,1.12,0).scale.z=.78;
for(const x of[-.34,.34])add(sp(.11),0xff6b57,x,2.42,0);
const scarf=[0,1,2,3,4,5].map(i=>add(bx(.24-i*.025,.05,.26),0xe0433c,.12,2.08,.35+i*.24));
function limb(x,y,c1,c2,end,rad,len){const g=new T.Group();g.position.set(x,y,0);hero.add(g);
 const seg=(p,a,b,col)=>{add(cy(a,b,len),col,0,-len/2,0,p);add(sp(a),col,0,0,0,p)};
 seg(g,rad,rad*.82,c1);g.knee=new T.Group();g.knee.position.y=-len;g.add(g.knee);seg(g.knee,rad*.82,rad*.65,c2);return g}
const legs=[-.18,.18].map(x=>{const g=limb(x,1.04,0x24466a,0x24466a,0,.17,.48);add(sp(.16),0xfff1d0,0,-.5,-.09,g.knee).scale.set(1,.75,1.7);return g});
const arms=[-.47,.47].map(x=>{const g=limb(x,1.85,0xf2a922,0xf2a922,0,.15,.4);add(sp(.11),0xd99a72,0,-.46,0,g.knee);return g});
const glider=add(new T.ConeGeometry(2.4,1.6,3),0x2bb3a3,0,3.6,0);glider.scale.set(1,1,.08);glider.rotation.x=-1.35;
const line=new T.Line(new T.BufferGeometry().setFromPoints([V(0,0,0),V(0,1,0)]),new T.LineBasicMaterial({color:0xfff6e4}));line.frustumCulled=false;S.add(line);
const kite=add(new T.OctahedronGeometry(2),0xff6b57,0,0,0,S);
const goal=new T.Group();S.add(goal);
add(bx(2.4,1.6,.3),0xfff1d0,0,3,0,goal).material.emissive.set(0x886a30);
const beam=new T.Mesh(cy(1.6,1.6,300),new T.MeshBasicMaterial({color:0x7dffe0,transparent:true,opacity:.28,depthWrite:false}));beam.position.y=150;goal.add(beam);
let target,score=0,time=0,mode=0,due=0,combo=0,lt=0,pw=0,en=100,slow=0,miss=0,started=false,best=0,ac,mu;
const ring=add(new T.TorusGeometry(7,.6,10,40),0xffd27a,0,0,0,goal);
function next(){const near=B.filter(b=>{const d=Math.hypot(b.x-P.x,b.z-P.z);return d>110&&d<330});target=near[Math.random()*near.length|0].top;goal.position.set(target.x+target.w*.5,target.h+(mode==2?22:1.2),target.z+target.l*.5);ring.visible=mode==2;goal.children[0].visible=mode!=2;ring.rotation.y=Math.atan2(goal.position.x-P.x,goal.position.z-P.z);due=time+goal.position.distanceTo(P)/16+7}
const start=B.filter(b=>b.u>=.6&&!b.ant).reduce((a,b)=>b.top.h-Math.hypot(b.x,b.z)*.4>a.top.h-Math.hypot(a.x,a.z)*.4?b:a);
const y0=Math.atan2(start.x,start.z),P=V(start.x-Math.sin(y0)*(start.top.w-1),start.top.h+2.6,start.z-Math.cos(y0)*(start.top.l-1)),vel=V(0,0,0),K={};
let yaw=y0,pitch=-.42,ground=false,rope=null,run=false,face=y0,phase=0;
next();
const $=id=>document.getElementById(id);
{const cv=draw=>{const c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d'));return new T.MeshBasicMaterial({map:new T.CanvasTexture(c)})};
const top=cv(g=>{g.fillStyle='#4a3350';g.fillRect(0,0,256,256);g.translate(128,128);g.strokeStyle='#d98a5a';g.lineWidth=6;for(const q of[50,62,112]){g.beginPath();g.arc(0,0,q,0,7);g.stroke()}for(let i=0;i<8;i++){g.fillStyle=i%2?'#e8a857':'#58b8b0';g.beginPath();g.moveTo(0,i%2?-72:-106);g.lineTo(14,-14);g.lineTo(-14,-14);g.fill();g.rotate(Math.PI/4)}});
const side=cv(g=>{g.fillStyle='#1d2148';g.fillRect(0,0,256,256);g.fillStyle='#ff7a3c';for(let i=0;i<256;i+=16)g.fillRect(i,80,8,120)});
const m=new T.Mesh(new T.CylinderGeometry(5,4.2,5,8),[side,top,side]);m.position.set(P.x,P.y-2.6,P.z);S.add(m);
grid[Math.floor(P.x/44)+','+Math.floor(P.z/44)].push({x:P.x,z:P.z,w:3.5,l:3.5,h:P.y-1.2})}
const PW=TX.powers,MD=TX.modes;
try{best=+localStorage.lodos||0}catch(e){}
function tone(f,d,v,ty){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}
function music(){if(mu){clearInterval(mu);mu=0;return}ac=ac||new AudioContext();ac.resume();let i=0;mu=setInterval(()=>{const n=[0,3,7,10,12,10,7,3][i%8]+[0,0,-4,-2][(i>>3)%4];tone(220*2**(n/12),.35,.03,'triangle');if(i%4==0)tone(110*2**(n/12),.6,.07,'sine');i++},260)}
function act(c){if(!started)return;
 if(c=='KeyP'||c=='Escape'){run=!run;$('pz').textContent=run?TX.pause:TX.resume}
 if(c=='KeyB'){pw=(pw+1)%3;$('bp').textContent='B  '+TX.powerIs+PW[pw]}
 if(c=='KeyM'){mode=(mode+1)%3;$('bm').textContent='M  '+MD[mode];combo=0;next()}
 if(c=='KeyQ'&&run&&en>=35){en-=35;tone(520,.3,.08,'sawtooth');
  if(pw==0){vel.x=-Math.sin(yaw)*70;vel.z=-Math.cos(yaw)*70;vel.y=Math.max(vel.y,8)}else if(pw==1)vel.y=46;else slow=4}}
function check(){if(mode==1&&time>due){combo=0;tone(110,.4,.1,'square');next();return}
 if(goal.position.distanceTo(P)<8){combo=mode==1||time-lt<25?combo+1:1;lt=time;score+=100*combo;en=100;if(score>best){best=score;try{localStorage.lodos=best}catch(e){}}tone(660,.25,.1,'square');tone(990,.5,.1,'triangle');next()}}
for(const[id,c]of[['bm','KeyM'],['bp','KeyB'],['pz','KeyP'],['mz','']])$(id).onclick=e=>{e.currentTarget.blur();c?act(c):music()};
$('bq').onpointerdown=()=>act('KeyQ');
$('go').onclick=()=>{$('help').style.display='none';run=started=true;music()};
onkeydown=e=>{if(!e.repeat)act(e.code);K[e.code]=1;if(e.code=='Space')e.preventDefault()};onkeyup=e=>K[e.code]=0;
const pt={};
R.domElement.onpointerdown=e=>{if(e.button==2){K.KeyE=1;return}pt[e.pointerId]={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,move:e.pointerType=='touch'&&e.clientX<innerWidth*.45}};
let stick={x:0,y:0};
onpointermove=e=>{const p=pt[e.pointerId];if(!p)return;
 if(p.move){stick.x=Math.max(-1,Math.min(1,(e.clientX-p.sx)/50));stick.y=Math.max(-1,Math.min(1,(e.clientY-p.sy)/50))}
 else{yaw-=(e.clientX-p.x)*.005;pitch=Math.max(-1.2,Math.min(.7,pitch-(e.clientY-p.y)*.004))}p.x=e.clientX;p.y=e.clientY};
onpointerup=onpointercancel=e=>{if(e.button==2)K.KeyE=0;if(pt[e.pointerId]?.move)stick={x:0,y:0};delete pt[e.pointerId]};
oncontextmenu=e=>e.preventDefault();
for(const[id,k]of[['bj','Space'],['br','KeyE']]){const b=$(id);b.onpointerdown=()=>K[k]=1;b.onpointerup=b.onpointercancel=b.onpointerleave=()=>K[k]=0}
function step(dt){
 const fw=V(-Math.sin(yaw),0,-Math.cos(yaw)),rt=V(-fw.z,0,fw.x);
 const f=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)-stick.y,r=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+stick.x;
 const mv=fw.clone().multiplyScalar(f).addScaledVector(rt,r).clampLength(0,1);
 if(ground){const k=Math.min(1,dt*10),sp=K.ShiftLeft?26:15;vel.x+=(mv.x*sp-vel.x)*k;vel.z+=(mv.z*sp-vel.z)*k;if(K.Space&&!K.was){vel.y=17}}
 else vel.addScaledVector(mv,24*dt);
 if(K.KeyE&&!rope){
  let best=null,bd=1e9;for(const b of B){const y=b.top.h+(b.ant?22:0),x=b.x-P.x,z=b.z-P.z,h=Math.hypot(x,z),dot=(x*fw.x+z*fw.z)/h;
   if(y>P.y+6&&h>12&&h<100&&dot>.4&&Math.abs(h-45)<bd){bd=Math.abs(h-45);best=V(b.x,y,b.z)}}
  if(best){const from=P.clone().add(V(0,2.4,0));let a=best;
   for(let i=1;i<80;i++){const q=from.clone().lerp(best,i/80);if(cell(q.x,q.z).some(b=>over(b,q.x,q.z,0)&&q.y<b.h)){a=q;break}}
   rope={a,len:Math.min(P.distanceTo(a),Math.max(12,a.y-6))};vel.addScaledVector(fw,8);if(ground)vel.y=14}}
 miss=K.KeyE&&!rope;
 if(!K.KeyE)rope=null;
 vel.y-=30*dt;
 const gl=!ground&&!rope&&K.Space&&vel.y<-5;
 if(gl){vel.y+=(-5-vel.y)*Math.min(1,dt*6);vel.addScaledVector(fw,18*dt)}
 if(rope){vel.addScaledVector(fw,14*dt);rope.len=Math.max(10,rope.len-4*dt)}
 if(!ground){const d=Math.pow(.82,dt);vel.x*=d;vel.z*=d}
 vel.clampLength(0,75);
 const old=P.clone();P.addScaledVector(vel,dt);
 if(rope){const d=P.clone().sub(rope.a),l=d.length();if(l>rope.len){d.divideScalar(l);P.copy(rope.a).addScaledVector(d,rope.len);const o=vel.dot(d);if(o>0)vel.addScaledVector(d,-o)}}
 ground=false;
 for(const b of grid[Math.floor(P.x/44)+','+Math.floor(P.z/44)]||[]){const dx=P.x-b.x,dz=P.z-b.z,ox=b.w+1-Math.abs(dx),oz=b.l+1-Math.abs(dz),top=b.h+1.2;
  if(ox>0&&oz>0&&P.y<top){
   if(old.y>=top-1.3){P.y=top;vel.y=Math.max(0,vel.y);ground=true}
   else{if(ox<oz){P.x+=ox*Math.sign(dx);vel.x=0}else{P.z+=oz*Math.sign(dz);vel.z=0}if(K.Space)vel.y=16}}}
 if(P.y<=0){P.y=0;vel.y=Math.max(0,vel.y);ground=true}
 K.was=K.Space;
 const sp=Math.hypot(vel.x,vel.z);if(sp>1)face=Math.atan2(-vel.x,-vel.z);
 hero.position.copy(P);hero.rotation.set(!ground&&sp>18?-.5:0,face,0,'YXZ');
 phase+=dt*sp*.6;const sw=ground?Math.sin(phase)*Math.min(1,sp/8):.35;
 legs.forEach((g,i)=>{const a=i?-1:1;g.rotation.x=ground?sw*a:rope?.5*a+.3:.2*a;g.knee.rotation.x=ground?-Math.max(0,Math.cos(phase)*a)*Math.min(1.3,sp/9):-.7});
 arms.forEach(g=>g.knee.rotation.x=rope||gl?.2:.4+Math.min(.8,sp/20));
 scarf.forEach((m,i)=>{m.position.y=2.08+Math.sin(time*9-i)*.05*i-(sp<3?i*i*.03:0)});
 arms[0].rotation.set(gl?2.8:-sw,0,-.2);arms[1].rotation.set(rope||gl?2.8:sw,0,.2);
 glider.visible=gl;
 check();
 time+=dt;
}
const mc=$('map').getContext('2d');
function hud(){
 const d=Math.round(goal.position.distanceTo(P));
 $('info').innerHTML=`${TX.score}: ${score} (x${combo})<br>${TX.best}: ${best}<br>${TX.height}: ${Math.round(P.y)} m<br>${mode==1?TX.left+': '+Math.max(0,due-time|0)+' '+TX.sec+'<br>':''}${TX.energy}: ${en|0}%<br>FPS: ${fps|0}${miss?'<br>'+TX.miss:''}`;
 const p=goal.position.clone().add(V(0,6,0)).project(C),back=p.z>1;
 const x=back?(p.x>0?.3:.9):Math.max(.3,Math.min(.9,p.x/2+.5)),y=back?.5:Math.max(.3,Math.min(.62,.5-p.y/2));
 const a=$('arrow');a.style.left=x*100+'%';a.style.top=y*100+'%';a.innerHTML='▼<br>'+d+' m';
 mc.fillStyle='#14505c';mc.fillRect(0,0,130,130);mc.save();mc.translate(65,65);mc.rotate(yaw);mc.scale(.32,.32);mc.translate(-P.x,-P.z);
 mc.fillStyle='#e8b98a';for(const b of B)mc.fillRect(b.x-b.w,b.z-b.l,b.w*2,b.l*2);
 const gx=goal.position.x-P.x,gz=goal.position.z-P.z,k=Math.min(1,180/Math.hypot(gx,gz));
 mc.fillStyle='#7dffe0';mc.beginPath();mc.arc(P.x+gx*k,P.z+gz*k,14,0,7);mc.fill();mc.restore();
 mc.fillStyle='#d8433b';mc.beginPath();mc.moveTo(65,56);mc.lineTo(71,72);mc.lineTo(59,72);mc.fill();
}
const cars=new T.InstancedMesh(bx(1.7,1.3,1.7),new T.MeshBasicMaterial(),260);S.add(cars);cars.frustumCulled=false;
for(let i=0;i<260;i++)cars.setColorAt(i,new T.Color([0xffd23f,0xff5a4e,0x5ee0d0,0xfff1d0][i%4]));
function traffic(t){for(let i=0;i<260;i++){const d=i%4<2?1:-1,lane=((i*7)%21-10)*44+d*2.6,a=(((i*97+t*d*(14+i%5*3))%968)+968)%968-484;
 if(i%2){M.position.set(a,1,lane);M.scale.set(2.6,.9,1.3)}else{M.position.set(lane,1,a);M.scale.set(1.3,.9,2.6)}M.updateMatrix();cars.setMatrixAt(i,M.matrix)}cars.instanceMatrix.needsUpdate=true}
const rt=new T.WebGLMultisampleRenderTarget(1,1),px=new T.Vector2(),Q=new T.Scene(),QC=new T.OrthographicCamera(-1,1,1,-1,0,1);
const post=new T.ShaderMaterial({uniforms:{map:{value:rt.texture},px:{value:px}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`varying vec2 v;uniform sampler2D map;uniform vec2 px;float L(vec2 o){return dot(texture2D(map,v+o*px).rgb,vec3(.3,.6,.1));}
void main(){vec2 o=(v-.5)*dot(v-.5,v-.5)*.006;vec3 c=texture2D(map,v).rgb;c.r=texture2D(map,v+o).r;c.b=texture2D(map,v-o).b;
vec3 b=vec3(0.);for(int i=0;i<14;i++){float a=float(i)*2.4,r=3.+float(i)*2.3;b+=max(texture2D(map,v+vec2(cos(a),sin(a))*r*px).rgb-.68,0.);}c+=b*.14;
float e=abs(L(vec2(1,0))-L(vec2(-1,0)))+abs(L(vec2(0,1))-L(vec2(0,-1)));c*=1.-smoothstep(.2,.6,e)*.4;
float l=L(vec2(0.));c=mix(vec3(l),c,1.04);
c*=1.-.14*step(length(fract(mat2(.7,-.7,.7,.7)*gl_FragCoord.xy/5.)-.5),.42*(1.-smoothstep(0.,.55,l)));
c*=1.-dot(v-.5,v-.5)*.55;gl_FragColor=vec4(c,1.);}`});
Q.add(new T.Mesh(new T.PlaneGeometry(2,2),post));
function size2(){size();const v=R.getDrawingBufferSize(new T.Vector2());rt.setSize(v.x,v.y);px.set(1/v.x,1/v.y)}onresize=size2;size2();
let last=performance.now(),fps=60;
const blob=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.45,depthWrite:false}));blob.rotation.x=-Math.PI/2;S.add(blob);
const cell=(x,z)=>grid[Math.floor(x/44)+','+Math.floor(z/44)]||[];
const over=(b,x,z,m)=>Math.abs(x-b.x)<b.w+m&&Math.abs(z-b.z)<b.l+m;
function loop(now){
 fps+=(1000/Math.max(1,now-last)-fps)*.05;const dt=Math.min(.033,(now-last)/1000);last=now;if(run){slow-=dt;en=Math.min(100,en+dt*12);step(dt*(slow>0?.35:1))}else{hero.position.copy(P);hero.rotation.y=yaw;glider.visible=false}
 const look=P.clone().add(V(0,3,0)),dir=V(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
 let cd=11;for(let n=1;n<=11;n+=.5){const q=look.clone().addScaledVector(dir,-n);if(cell(q.x,q.z).some(b=>over(b,q.x,q.z,.6)&&q.y<b.h+.6)){cd=Math.max(1.5,n-.5);break}}C.position.copy(look).addScaledVector(dir,-cd);C.position.y=Math.max(1,C.position.y);C.lookAt(look);for(const c of chunks)if(c.tiny)c.m.visible=Math.hypot(c.c.x-C.position.x,c.c.z-C.position.z)<520;
 let gy=0;for(const b of cell(P.x,P.z))if(over(b,P.x,P.z,1)&&b.h+1.2<=P.y+.1)gy=Math.max(gy,b.h+1.2);blob.position.set(P.x,gy+.15,P.z);const sv=run?vel.length():0;C.fov+=(68+Math.min(24,sv*.35)-C.fov)*.08;C.updateProjectionMatrix();$('spd').style.opacity=Math.max(0,(sv-30)/45);
 sky.position.copy(C.position);sky.material.uniforms.t.value=sea.material.uniforms.t.value=now/1000;
 line.visible=kite.visible=!!rope;if(rope){line.geometry.setFromPoints([P.clone().add(V(0,2.4,0)),rope.a]);kite.position.copy(rope.a)}
 goal.children[0].rotation.y=now/600;
 traffic(now/1000);R.setRenderTarget(rt);R.render(S,C);R.setRenderTarget(null);R.render(Q,QC);hud();raf=requestAnimationFrame(loop)}
let raf=requestAnimationFrame(loop);
