const $=id=>document.getElementById(id),T=THREE,V=T.Vector3,R=Math.random;
const ren=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
ren.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.prepend(ren.domElement);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.5,1500);
sc.fog=new T.FogExp2(0x06152a,.009);
const comp=(()=>{const mk=()=>new T.WebGLRenderTarget(1,1),a=mk(),b=mk(),c=mk(),s=new T.Scene(),o=new T.OrthographicCamera(-1,1,1,-1,0,1),q=new T.Mesh(new T.PlaneGeometry(2,2));s.add(q);
const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const blur=new T.ShaderMaterial({uniforms:{m:{value:null},d:{value:new T.Vector2()},th:{value:0}},vertexShader:vs,fragmentShader:'uniform sampler2D m;uniform vec2 d;uniform float th;varying vec2 u;void main(){vec3 r=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/18.);vec3 x=texture2D(m,u+d*float(i)).rgb;x*=smoothstep(th,th+.3,max(x.r,max(x.g,x.b)));r+=x*k;w+=k;}gl_FragColor=vec4(r/w,1.);}'});
const mix=new T.ShaderMaterial({uniforms:{a:{value:a.texture},b:{value:c.texture},k:{value:1}},vertexShader:vs,fragmentShader:'uniform sampler2D a,b;uniform float k;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(a,u).rgb+texture2D(b,u).rgb*k,1.);}'});
let w=1,h=1,p=1;const bloom={enabled:true,strength:1.1};
const size=()=>{const x=Math.max(1,Math.floor(w*p)),y=Math.max(1,Math.floor(h*p));a.setSize(x,y);b.setSize(x>>2||1,y>>2||1);c.setSize(x>>2||1,y>>2||1)};
const pass=(m,t)=>{q.material=m;ren.setRenderTarget(t);ren.render(s,o)};
return{passes:[null,bloom],setSize(x,y){w=x;h=y;size()},setPixelRatio(v){p=v;size()},render(){if(!bloom.enabled){ren.setRenderTarget(null);ren.render(sc,cam);return}ren.setRenderTarget(a);ren.render(sc,cam);
blur.uniforms.m.value=a.texture;blur.uniforms.th.value=.55;blur.uniforms.d.value.set(1.5/b.width,0);pass(blur,b);blur.uniforms.m.value=b.texture;blur.uniforms.th.value=0;blur.uniforms.d.value.set(0,1.5/b.height);pass(blur,c);mix.uniforms.k.value=bloom.strength;pass(mix,null)}}})();
function size(){const w=innerWidth,h=innerHeight;ren.setSize(w,h);comp&&comp.setSize(w,h);cam.aspect=w/h;cam.fov=w<h?74:60;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();

const U={t:{value:0},lp:{value:new V()},dir:{value:new V(0,0,-1)},ang:{value:.55},rng:{value:32},power:{value:1},flash:{value:0},dawn:{value:0}};
const skyF=`vec3 sky(vec3 d){float h=max(d.y,0.);vec3 c=mix(vec3(.025,.085,.16),vec3(.004,.008,.028),pow(h,.45));
c=mix(c,mix(vec3(1.,.48,.25),vec3(.12,.2,.45),pow(h,.35)),dawn);float m=max(dot(d,normalize(vec3(-.4,.35,-.85))),0.);
c+=vec3(.75,.85,1.)*(smoothstep(.9975,.998,m)+pow(m,40.)*.28);
float a=atan(d.x,-d.z);float b=.2+.08*sin(a*3.+t*.2)+.04*sin(a*7.-t*.35);float e=(d.y-b)*9.,g=(d.y-b-.15)*12.;float au=(exp(-e*e)+.6*exp(-g*g))*(.6+.4*sin(a*38.+sin(a*9.+t)*3.));c+=mix(vec3(.05,.95,.6),vec3(.65,.2,.95),smoothstep(b,b+.2,d.y))*au*.7*(1.-dawn);return c+flash*vec3(.35,.42,.6);}`;
const sky=new T.Mesh(new T.SphereGeometry(900,32,16),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,fog:false,
vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform float flash,dawn,t;varying vec3 d;${skyF}void main(){vec3 n=normalize(d);vec3 c=sky(n);
float s=fract(sin(dot(floor(n*260.),vec3(12.9,78.2,37.7)))*43758.5);c+=step(.997,s)*step(.03,n.y)*(1.-dawn)*.8;gl_FragColor=vec4(c,1.);}`}));
sc.add(sky);
const wave=(x,z,t)=>Math.sin(x*.12+t*1.1)*.55+Math.sin(z*.17+t*1.4)*.4+Math.sin((x+z)*.31+t*2)*.18;
const sea=new T.Mesh(new T.PlaneGeometry(700,700,280,280).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:U,
vertexShader:`uniform float t;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);
p.y+=sin(p.x*.12+t*1.1)*.55+sin(p.z*.17+t*1.4)*.4+sin((p.x+p.z)*.31+t*2.)*.18;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
fragmentShader:`uniform float t,flash,dawn,ang,rng,power;uniform vec3 lp,dir;varying vec3 w;${skyF}
void main(){vec2 p=w.xz;float dx=.066*cos(p.x*.12+t*1.1)+.056*cos((p.x+p.y)*.31+t*2.);float dz=.068*cos(p.y*.17+t*1.4)+.056*cos((p.x+p.y)*.31+t*2.);
vec2 r=vec2(0);vec2 q=p;for(int i=0;i<4;i++){float f=.6*exp2(float(i)*.8);float a=float(i)*2.3;vec2 k=vec2(cos(a),sin(a));r+=k*cos(dot(q,k)*f+t*(2.+float(i)))*.07;}
vec3 n=normalize(vec3(-dx-r.x,1.,-dz-r.y));vec3 v=normalize(cameraPosition-w);vec3 rf=reflect(-v,n);rf.y=abs(rf.y);
float fr=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 c=mix(vec3(.004,.03,.05),sky(rf),fr);
vec2 to=p-lp.xz;float d=length(to);float cone=smoothstep(cos(ang*1.25),cos(ang*.7),dot(to/max(d,.01),dir.xz));
float li=cone*smoothstep(rng,rng*.35,d)*smoothstep(1.,6.,d)*power;
float sp=pow(max(dot(reflect(-v,n),normalize(lp-w)),0.),40.);
c+=vec3(1.,.72,.36)*(li*(.16+.25*max(dot(n,normalize(lp-w)),0.))+sp*(li*3.+.25));
c+=vec3(1.,.6,.25)*exp(-d*.12)*.12;
float g=sin(p.x*.7+sin(p.y*.4+t))*sin(p.y*.6+sin(p.x*.3-t*.7));c+=vec3(0.,.55,.6)*pow(max(g,0.),12.)*.22;
c+=vec3(.14,.3,.42)*smoothstep(.55,1.1,w.y+r.x*2.);float fg=1.-exp(-pow(length(cameraPosition-w)*.006,2.));c=mix(c,sky(normalize(vec3(-v.x,.01,-v.z))),fg);gl_FragColor=vec4(c,1.);}`}));
sc.add(sea);

sc.add(new T.HemisphereLight(0x5577bb,0x02101a,.7));
const moon=new T.DirectionalLight(0x9fc0ff,.8);moon.position.set(-4,4,-8);sc.add(moon);
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.25,'#fff8');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
function glow(col,s){const m=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:col,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));m.scale.set(s,s,1);return m}
const mat=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.7,flatShading:true},o));
function add(p,g,m,x=0,y=0,z=0,sx=1,sy=1,sz=1){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o}
const ico=new T.IcosahedronGeometry(1,1),box=new T.BoxGeometry(1,1,1),cyl=(a,b,h,n=10)=>new T.CylinderGeometry(a,b,h,n);

const turtle=new T.Group(),body=new T.Group();turtle.add(body);sc.add(turtle);
const shell=mat(0x1f5a4a,{roughness:.45,metalness:.25}),skin=mat(0x5f9c7a);
add(body,ico,shell,0,.3,0,3,1.5,3.6);add(body,new T.TorusGeometry(1,.12,6,24).rotateX(Math.PI/2),mat(0xb99a55),0,.3,0,3,3,3.6);
add(body,ico,skin,0,.6,-4.4,1,.85,1.25);for(const s of[-1,1])add(body,ico,mat(0x000000,{emissive:0x7fffe0}),s*.7,.95,-5.1,.16,.16,.16);
const fins=[[-1,-2.2],[1,-2.2],[-1,2.3],[1,2.3]].map(([s,z])=>{const g=new T.Group();g.position.set(s*2.4,0,z);add(g,ico,skin,s*1.5,0,z>0?.5:0,z>0?1.3:2,.22,z>0?.7:.9);body.add(g);return g});
for(let i=0;i<4;i++)add(body,cyl(.8-i*.07,.87-i*.07,.9),mat(i%2?0xc23b4a:0xe8e2d0),0,2+i*.9,.3);
add(body,cyl(.8,.8,.15,12),mat(0x222222),0,5.25,.3);
const lamp=add(body,cyl(.45,.45,.8),new T.MeshBasicMaterial({color:0xffe2a8}),0,5.75,.3);
add(body,new T.ConeGeometry(.85,.7,10),mat(0x8a2430),0,6.5,.3);
const halo=glow(0xffc46b,5);halo.position.copy(lamp.position);body.add(halo);
const pl=new T.PointLight(0xffb45a,1.6,22);pl.position.set(0,6,.3);body.add(pl);
const spot=new T.SpotLight(0xffdca0,3,60,.55,.6);spot.position.set(0,6,0);spot.target.position.set(0,0,-20);body.add(spot,spot.target);
const beamMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:U.t,a:{value:.12}},
vertexShader:'varying vec3 p,n,v;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-m.xyz;gl_Position=projectionMatrix*m;}',
fragmentShader:'uniform float t,a;varying vec3 p,n,v;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.);float f=pow(clamp(1.+p.z,0.,1.),1.5);gl_FragColor=vec4(1.,.8,.48,a*e*f*(.85+.15*sin(p.z*30.+t*5.)));}'});
const beam=add(body,new T.ConeGeometry(1,1,32,1,true).translate(0,-.5,0).rotateX(Math.PI/2),beamMat,0,5.75,.3);
let houses=[];function house(i){const g=new T.Group(),a=i*2.4+.8;g.position.set(Math.cos(a)*1.9,1.4,Math.sin(a)*2.2+.2);
add(g,box,mat(0xcbb89a),0,0,0,.7,.6,.7);add(g,new T.ConeGeometry(.6,.5,4),mat(0x9b4a35),0,.55,0).rotation.y=.78;
add(g,box,new T.MeshBasicMaterial({color:0xffc266}),0,0,.36,.22,.25,.02);body.add(g);houses.push(g)}

const N=500,pp=new Float32Array(N*3);for(let i=0;i<N;i++)pp.set([R()*160-80,R()*9+.5,R()*160-80],i*3);
const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(pp,3)),new T.PointsMaterial({map:glowTex,color:0x55ffd8,size:.45,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));sc.add(dust);
const far=new T.Group();add(far,cyl(3,5,32),mat(0x0a1220,{fog:false}),0,16,0);const fg=glow(0x8fd8ff,26);fg.material.fog=false;fg.position.y=35;far.add(fg);sc.add(far);
const lev=new T.Group(),dark=new T.MeshBasicMaterial({color:0x01030a,fog:false});
for(let i=0;i<9;i++)add(lev,ico,dark,i*22-90,Math.sin(i*.8)*22+4,0,17,13-i,6);lev.position.set(80,0,-480);sc.add(lev);lev.visible=false;

const NET={role:null,id:0,n:1,targets:[],took:[],gone:new Set()};
let cores=[],foes=[],S={state:'menu'},px=0,pz=0,yaw=0,spd=0,keys={},joy=null,hold=false,msgT=0,ac;
const up={sail:0,lens:0,tank:0,harp:0,shell:0};
function say(s,d=3){$('msg').textContent=s;$('msg').style.opacity=1;msgT=d}
function beep(f,d=.2,type='sine',v=.08){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
function newCore(near){const m=new T.Group();add(m,new T.OctahedronGeometry(.8),new T.MeshBasicMaterial({color:0x8ffff0}));m.add(glow(0x2fe8d0,6));add(m,cyl(.08,.25,14,6),new T.MeshBasicMaterial({color:0x2fe8d0,transparent:true,opacity:.25}),0,7);
const a=near?yaw+(R()-.5):R()*6.28,d=near?22+R()*20:25+R()*70;m.position.set(px-Math.sin(a)*d,1,pz-Math.cos(a)*d);sc.add(m);m.nid=++NET.id;cores.push(m)}
function newFoe(){const g=new T.Group(),big=S.night>2&&R()<.18,m=mat(0x0d0a1c,{emissive:0x2a0a3a});
const parts=[];for(let i=0;i<7;i++)parts.push(add(g,ico,m,0,0,i*.9,1-i*.11,.8-i*.09,.8));
for(const s of[-1,1]){add(g,ico,new T.MeshBasicMaterial({color:0xff2f55}),s*.45,.3,-.8,.17,.17,.17)}
const gl=glow(0xff2f66,3);gl.position.z=-.8;g.add(gl);if(big)g.scale.setScalar(2);
const a=R()*6.28;g.position.set(px+Math.sin(a)*55,1,pz+Math.cos(a)*55);sc.add(g);foes.push({nid:++NET.id,g,parts,hp:big?4:1.2+S.night*.15,big,cd:0,ph:R()*9})}
function clear(){cores.forEach(c=>sc.remove(c));foes.forEach(f=>sc.remove(f.g));cores=[];foes=[]}
function start(n){clear();S={state:'play',night:n,time:0,len:65,ch:50,boss:0,oil:100,hp:100,got:0,spawn:4,bolt:8,harp:0};
for(let i=0;i<9;i++)newCore(i<3);$('panel').style.display='none';$('hud').style.display='block';$('focus').style.display='block';
say(n==1?tr('Turkuaz çekirdekleri topla. Kırmızı gözlüleri odaklanmış ışınla yak.'):n==5?tr('Son gece. Uzaktaki fener artık çok yakın.'):tr('{n}. gece').replace('{n}',n),5)}
function panel(html,btns){$('panel').innerHTML=html;btns.forEach(([t,d,fn])=>{const b=document.createElement('button');b.className='b';b.innerHTML=t+(d?'<small>'+d+'</small>':'');b.onclick=()=>{ac=ac||new(window.AudioContext||window.webkitAudioContext)();music();fn()};$('panel').append(b)});$('panel').style.display='flex';$('hud').style.display=$('focus').style.display='none'}
let best=0;try{best=+localStorage.getItem('fener')||0}catch(e){}
function reset(){Object.keys(up).forEach(k=>up[k]=0);houses.forEach(h=>body.remove(h));houses=[];start(1)}
function menu(){panel(`<h1>FENER</h1><p>${tr('Güneş söndü. Denizde kalan son ışık sırtında. Beş gece hayatta kal ve ufuktaki diğer fenere ulaş.')}</p><p><small>${tr('Telefonda parmağını sürükle. Klavyede WASD ve boşluk.')}${best?' '+tr('En iyi: {n}. gece.').replace('{n}',best):''}</small></p>`,[[tr('Hikâyeyi başlat'),'',()=>film(0)]])}
function lose(){S.state='end';beep(70,1.5,'sawtooth');panel(`<h1>${tr('Karanlık')}</h1><p>${tr('{n}. gecede fener söndü.').replace('{n}',S.night)}</p>`,[[tr('Bu geceyi tekrar dene'),tr('Köyün ve yeteneklerin duruyor'),()=>start(S.night)],[tr('Baştan başla'),'',reset]])}
function dawn(){S.state='dawn';if(S.night>best){best=S.night;try{localStorage.setItem('fener',best)}catch(e){}}house(houses.length);house(houses.length);
foes.forEach(f=>sc.remove(f.g));foes=[];[523,659,784,1046].forEach((f,i)=>setTimeout(()=>beep(f,.8),i*160));
const n=S.night;if(n==5){panel('<h1>'+tr('Şafak')+'</h1><p>'+tr('Annene ulaştın. Işığı neredeyse bitmişti ama seni beklemişti. İki fener birleşince Gölge Anası güneşi geri bıraktı.')+'</p>',[[tr('Sonsuz gecelere devam et'),'',()=>start(6)],[tr('Baştan oyna'),'',reset]]);return}
const all=[['sail',tr('Yelkenci Elif'),tr('Daha hızlı yüzersin')],['lens',tr('Camcı Deniz'),tr('Işın daha uzağa ulaşır ve sert yakar')],['tank',tr('Yağcı Aras'),tr('Işık yağı yavaş tükenir')],['harp',tr('Zıpkıncı Mira'),tr('Yakındaki yaratığa zıpkın atar')],['shell',tr('Marangoz Ege'),tr('Kabuk daha az hasar alır')]].sort(()=>R()-.5).slice(0,3);
panel(`<p>${[tr('Sabah suda bir pul buldun: annenin kabuğundan. Doğru yoldasın.'),tr('Kurtulanlar anlatıyor: Gölge Anası ışıktan korkuyor, ama onu yaralayan olmamış. Yarın karşına çıkacak.'),tr('Mavi ışık yine yandı, bu kez daha zayıf. Acele etmelisin.'),tr('Ufukta annenin fenerini görüyorsun. Etrafında dev bir gölge dönüyor.')][n-1]||tr('Denizde hâlâ kurtarılacak insanlar var.')}</p><p>${tr('Kimi sırtına alacaksın?')}</p>`,all.map(([k,t,d])=>[t,d,()=>{up[k]++;start(n+1)}]))}

addEventListener('keydown',e=>{keys[e.code]=1;if(e.code=='Space')e.preventDefault()});addEventListener('keyup',e=>keys[e.code]=0);
const cv=ren.domElement;
cv.onpointerdown=e=>{joy={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0}};
addEventListener('pointermove',e=>{if(joy&&e.pointerId==joy.id){joy.dx=Math.max(-1,Math.min(1,(e.clientX-joy.x)/60));joy.dy=Math.max(-1,Math.min(1,(joy.y-e.clientY)/60))}});
const end=e=>{if(joy&&e.pointerId==joy.id)joy=null;if(e.target==$('focus'))hold=false};addEventListener('pointerup',end);addEventListener('pointercancel',end);
$('focus').onpointerdown=()=>hold=true;

let last=performance.now(),fx=0;
function loop(now){requestAnimationFrame(loop);if(paused&&!NET.role){last=now;comp?comp.render():ren.render(sc,cam);return}if(cfg.fps&&now-last<1000/cfg.fps-2)return;const dt=Math.min((now-last)/1000,.05);last=now;const t=U.t.value+=dt,play=S.state=='play';
const focus=play&&(hold||keys.Space)&&S.oil>0;$('focus').classList.toggle('on',!!focus);
let turn=0,th=0;if(play){turn=(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0)-(joy?joy.dx:0);th=(keys.KeyW||keys.ArrowUp?1:0)+(joy?Math.max(0,joy.dy):0)}
yaw+=turn*1.8*dt;spd+=((play?4+Math.min(th,1)*(8+up.sail*3):2)-spd)*dt*2;const fX=-Math.sin(yaw),fZ=-Math.cos(yaw);px+=fX*spd*dt;pz+=fZ*spd*dt;
const y=wave(px,pz,t);turtle.position.set(px,y*.7,pz);turtle.rotation.y=yaw;body.rotation.set(Math.sin(t*1.3)*.035,0,turn*.08+Math.sin(t)*.03);
fins.forEach((f,i)=>f.rotation.z=Math.sin(t*(2+spd*.2)+(i>1?1.5:0))*.45*(i%2?1:-1));
const oilK=play?(S.oil>0?1:.3):1,ang=focus?.2:.55,rng=(focus?52:32)+up.lens*8;
U.ang.value+=(ang-U.ang.value)*dt*8;U.rng.value+=(rng-U.rng.value)*dt*8;U.power.value=(focus?1.8:1)*oilK;U.dir.value.set(fX,0,fZ);U.lp.value.set(px+fX,y+6,pz+fZ);
const a=U.ang.value,L=U.rng.value;beam.scale.set(Math.tan(a)*L*.8,Math.tan(a)*L*.4,L);beam.rotation.x=-Math.atan(5/L);beamMat.uniforms.a.value=(focus?.42:.17)*oilK;
spot.angle=a;spot.distance=L*1.3;spot.intensity=(focus?5:2.5)*oilK;halo.scale.setScalar((5+Math.sin(t*9)*.3+(focus?3:0))*oilK);
if(play){S.time+=dt;S.oil=Math.max(0,S.oil-dt*(focus?6.5:1.1)/(1+up.tank*.35));
if(NET.role!='guest'&&(S.spawn-=dt)<0){S.spawn=Math.max(.45,2.1-S.night*.3)/(1+(NET.role?NET.n-1:0)*.25);
const ox=px,oz=pz,q=NET.role&&NET.targets[Math.floor(R()*(NET.targets.length+1))];if(q){px=q[0];pz=q[1]}newFoe();px=ox;pz=oz}
for(let i=cores.length-1;i>=0;i--){const c=cores[i];c.rotation.y+=dt*2;c.position.y=wave(c.position.x,c.position.z,t)+1.4;const d=Math.hypot(c.position.x-px,c.position.z-pz);
if(d<5){if(NET.role=='guest'){NET.took.push(c.nid);NET.gone.add(c.nid)}sc.remove(c);cores.splice(i,1);S.got++;S.ch=Math.min(100,S.ch+15);S.oil=Math.min(100,S.oil+18);S.hp=Math.min(100,S.hp+3);pop(c.position,0x6ffff0,tr('+yağ'));if(NET.role!='guest')newCore();if(S.got%5==0){house(houses.length);say(tr('Köye yeni bir ev eklendi'),2)}}
else if(d>130&&NET.role!='guest'&&!(NET.role&&NET.targets.some(q=>Math.hypot(c.position.x-q[0],c.position.z-q[1])<130))){sc.remove(c);cores.splice(i,1);newCore(true)}}
S.harp-=dt;
for(let i=foes.length-1;i>=0;i--){const f=foes[i],p=f.g.position,ox=px-p.x,oz=pz-p.z,self=Math.hypot(ox,oz)||1;let dx=ox,dz=oz,d=self;
if(NET.role=='host')for(const q of NET.targets){const a_=q[0]-p.x,b_=q[1]-p.z,e_=Math.hypot(a_,b_)||1;if(e_<d){d=e_;dx=a_;dz=b_}}
const lit=self<L&&(-ox*fX-oz*fZ)/self>Math.cos(a*1.1)&&S.oil>0;f.cd-=dt;
const v=(f.cd>0?-6:(f.big?4:f.fast?9:5.5)+S.night*.6)*(lit?.35:1);if(NET.role=='guest'){const k_=Math.min(1,dt*8);dx=f.tx-p.x;dz=f.tz-p.z;p.x+=dx*k_;p.z+=dz*k_}else{p.x+=dx/d*v*dt;p.z+=dz/d*v*dt}p.y=wave(p.x,p.z,t)+.7;if(Math.hypot(dx,dz)>.05)f.g.rotation.y=Math.atan2(-dx,-dz);
f.parts.forEach((o,j)=>o.position.x=Math.sin(t*7-j*.8+f.ph)*j*.12);
if(lit){f.hp-=dt*(focus?2.4*(1+up.lens*.4):.2);p.y+=(R()-.5)*.3}
if(up.harp&&S.harp<0&&self<20){S.harp=4/up.harp;f.hp-=1;beep(180,.15,'square')}
if(NET.role=='host'&&d<4.5&&self>=4.5&&f.cd<=0)f.cd=2;
if(self<4.5&&f.cd<=0){f.cd=2;S.hp-=(f.big?22:12)/(1+up.shell*.4);fx=1.4;hurt()}
if(f.hp<=0&&NET.role!='guest'){sc.remove(f.g);foes.splice(i,1);S.ch=Math.min(100,S.ch+20);S.oil=Math.min(100,S.oil+4);(pop(p,0xff4f9a,tr('Yandı!')),xp++,earn(1))}}
if((S.bolt-=dt)<0){S.bolt=9+R()*12;U.flash.value=1;lev.position.set(px+R()*400-200,-5,pz-430);setTimeout(()=>beep(45,1.8,'sawtooth',.12),500)}
U.dawn.value=Math.max(0,(S.time-S.len+15)/15);
$('oil').style.width=S.oil+'%';$('hp').style.width=Math.max(0,S.hp)+'%';$('info').innerHTML=`${tr('{n}. gece').replace('{n}',S.night)}<br>${tr('Şafağa {s} sn, {c} çekirdek').replace('{s}',Math.ceil(S.len-S.time)).replace('{c}',S.got)}<br><br>`;
if(S.hp<=0&&NET.role){S.hp=60;S.oil=Math.max(S.oil,40);say(tr('Mürettebat seni kurtardı!'),3)}
if(S.hp<=0)lose();else if(S.time>=S.len)dawn()}
else U.dawn.value+=((S.state=='dawn'?1:0)-U.dawn.value)*dt;
U.flash.value*=Math.exp(-dt*5);lev.visible=U.flash.value>.05;
if((msgT-=dt)<0)$('msg').style.opacity=0;
const dp=dust.geometry.attributes.position;for(let i=0;i<N;i++){let x=dp.getX(i),z=dp.getZ(i);if(x-px>80)x-=160;if(px-x>80)x+=160;if(z-pz>80)z-=160;if(pz-z>80)z+=160;dp.setXYZ(i,x,dp.getY(i)+Math.sin(t+i)*.004,z)}dp.needsUpdate=true;
const fd=Math.max(70,460-((S.night||1)-1)*95);far.position.set(px-fd*.35,0,pz-fd);fg.scale.setScalar(22+Math.sin(t*2)*6);
sea.position.set(Math.round(px/2.5)*2.5,0,Math.round(pz/2.5)*2.5);sky.position.set(px,0,pz);
fx*=Math.exp(-dt*5);const cy=S.state=='menu'?yaw+Math.sin(t*.15)*.8+.6:yaw,cd=S.state=='menu'?22:19;
cam.position.lerp(new V(px+Math.sin(cy)*cd,11.5,pz+Math.cos(cy)*cd),1-Math.exp(-dt*4));cam.position.x+=(R()-.5)*fx;cam.position.y+=(R()-.5)*fx;
cam.lookAt(px+fX*9,S.state=='menu'?1:3,pz+fZ*9);
extra(dt,t);juice(dt,t);world(dt,t);cineUpdate(dt,t);arsenal(dt,t);view();bossBar();comp?comp.render():ren.render(sc,cam)}
const plate=mat(0x2b7a60,{emissive:0x0b4a3c,metalness:.3,roughness:.35});
for(const[r,n]of[[.45,6],[.78,12]])for(let i=0;i<n;i++){const a=i/n*6.283,x=Math.cos(a)*r,z=Math.sin(a)*r,o=add(body,cyl(.45,.65,.25,6),plate,x*3,.3+1.5*Math.sqrt(1-r*r),z*3.6);o.lookAt(new V(x*4.6,o.position.y+2,z*5.4));o.rotateX(Math.PI/2)}
const wrap=(o,r)=>{const p=o.position;if(p.x-px>r)p.x-=2*r;if(px-p.x>r)p.x+=2*r;if(p.z-pz>r)p.z-=2*r;if(pz-p.z>r)p.z+=2*r};
const jel=[],dome=new T.SphereGeometry(1,16,8,0,6.283,0,1.6);
for(let i=0;i<26;i++){const g=new T.Group(),c=[0xff5fc8,0x55c8ff,0xa070ff][i%3],m=new T.MeshBasicMaterial({color:c,transparent:true,opacity:.4,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});add(g,dome,m);for(let j=0;j<5;j++)add(g,cyl(.04,.01,2.4,4),m,Math.cos(j*1.26)*.6,-1.2,Math.sin(j*1.26)*.6);g.add(glow(c,4));g.position.set(R()*180-90,5+R()*16,R()*180-90);g.userData.y=g.position.y;g.scale.setScalar(.6+R());sc.add(g);jel.push(g)}
const ruins=[],stone=mat(0x26384c),win=new T.MeshBasicMaterial({color:0xffb050});
for(let i=0;i<16;i++){const g=new T.Group(),h=6+R()*14;add(g,cyl(1.6,2.4,h,7),stone,0,h/2-2,0);add(g,new T.ConeGeometry(2.3,3,7),mat(0x1b2436),0,h-.5,0);for(let j=0;j<3;j++)add(g,box,win,0,R()*(h-4)+1,2,.35,.6,.3);g.rotation.set(R()*.3-.15,R()*6,R()*.3-.15);const a=i*.9,d=35+R()*90;g.position.set(Math.cos(a)*d,0,Math.sin(a)*d);sc.add(g);ruins.push(g)}
const arrow=add(turtle,new T.ConeGeometry(.6,1.8,4).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x6ffff0}),0,9,0);
const ring=add(sc,new T.TorusGeometry(1,.04,6,64).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0x9ffff5,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));let rr=99;
function burst(){if(S.state!='play'||S.ch<100)return;S.ch=0;rr=1;U.flash.value=.8;fx=1.2;beep(120,1.2,'sawtooth',.2);foes.forEach(f=>{if(Math.hypot(f.g.position.x-px,f.g.position.z-pz)<40){f.hp-=6;f.cd=1.5}})}
$('burst').onpointerdown=burst;addEventListener('keydown',e=>{if(e.code=='KeyE')burst()});
const fxl=[],scale=[220,261.6,293.7,329.6,392,440,523.3,587.3,659.3,784];
const vig=document.createElement('div'),cb=document.createElement('div'),mb=document.createElement('button');
vig.style.cssText='position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 110px 40px #ff1f45;opacity:0';
cb.style.cssText='position:fixed;right:16px;top:calc(env(safe-area-inset-top,0px) + 104px);font-size:1.8rem;font-weight:800;color:#ffd48a;text-shadow:0 0 20px #ffb84d;pointer-events:none';
mb.style.cssText='position:fixed;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:3;background:#0228;color:#fff;border:1px solid #fff5;border-radius:8px;padding:8px 12px;font:inherit';
document.body.append(vig,cb,mb);
let combo=0,ct=0,beat=0,step=0,hurtA=0,wk=0,mus=false;
function spark(pos,col,s,v){const m=glow(col,s);m.position.copy(pos);sc.add(m);fxl.push({m,v,l:1})}
function pop(pos,col,label){combo++;ct=4;for(let i=0;i<20;i++)spark(pos,col,1.5,new V(R()-.5,R()*.8,R()-.5).multiplyScalar(20));
const q=pos.clone().project(cam),d=document.createElement('div');d.textContent=combo>1?label+' x'+combo:label;d.style.cssText=`position:fixed;pointer-events:none;font-weight:800;font-size:1.4rem;text-shadow:0 0 12px #000;left:${(q.x+1)*50}%;top:${(1-q.y)*50}%`;document.body.append(d);
d.animate([{transform:'translate(-50%,0) scale(1.5)',opacity:1},{transform:'translate(-50%,-80px) scale(1)',opacity:0}],900).onfinish=()=>d.remove();
beep(scale[Math.min(combo,9)]*2,.4,'triangle',.1);if(combo>2)S.ch=Math.min(100,S.ch+combo);navigator.vibrate&&navigator.vibrate(25)}
function hurt(){hurtA=1;combo=0;beep(70,.5,'sawtooth',.2);navigator.vibrate&&navigator.vibrate(140)}
function music(){if(mus)return;mus=true;const b=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(R()*2-1))/1.02;d[i]=l*3}
const src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),lfo=ac.createOscillator(),amp=ac.createGain();src.buffer=b;src.loop=true;f.frequency.value=600;g.gain.value=.12;lfo.frequency.value=.13;amp.gain.value=.08;lfo.connect(amp).connect(g.gain);src.connect(f).connect(g).connect(ac.destination);src.start();lfo.start();
for(const hz of[55,82.4,110.6]){const o=ac.createOscillator(),v=ac.createGain();o.frequency.value=hz;v.gain.value=.035;o.connect(v).connect(ac.destination);o.start()}}
function juice(dt,t){const play=S.state=='play';if((ct-=dt)<0||!play)combo=0;cb.textContent=combo>1?tr('Seri x')+combo:'';
hurtA*=Math.exp(-dt*3);vig.style.opacity=Math.max(hurtA,play&&S.hp<30?.35+.25*Math.sin(t*6):0);
if(ac&&ac.state=='running'&&(beat-=dt)<0){beat=.34;step++;const danger=play&&foes.some(f=>Math.hypot(f.g.position.x-px,f.g.position.z-pz)<30);
if(danger&&step%2==0){beep(62,.25,'sine',.3);beat=.28}
if(step%2==0||(play&&R()<.3))beep(scale[[0,2,4,7,5,4,2,3,0,4,6,8,7,5,4,1][step%16]],1.3,'sine',.04)}
if(play&&(wk-=dt)<0){wk=.07;for(const s of[-1,1]){const x=px+Math.sin(yaw)*3+Math.cos(yaw)*s*2,z=pz+Math.cos(yaw)*3-Math.sin(yaw)*s*2;spark(new V(x,wave(x,z,t)+.4,z),0x4fb8e0,1.8,null)}}
for(let i=fxl.length-1;i>=0;i--){const p=fxl[i];p.l-=dt*1.1;if(p.v){p.m.position.addScaledVector(p.v,dt);p.v.y-=18*dt}p.m.material.opacity=Math.max(0,p.l)*(p.v?1:.5);if(p.l<=0){sc.remove(p.m);p.m.material.dispose();fxl.splice(i,1)}}}
const tale2=[[tr('Sabahlar varken'),tr('Bir zamanlar bu denizde güneş doğardı. Her adada bir köy, her köyde bir fener vardı.')],[tr('Yutuluş'),tr('Sonra derinden Gölge Anası yükseldi ve güneşi tek lokmada yuttu.')],[tr('Veda'),tr('“Ben dönene kadar ışığın sönmesin yavrum.” Annen tek başına karanlığa yüzdü.')],[tr('İşaret'),tr('Üç yüz gece sonra ufukta mavi bir ışık: üç kısa, bir uzun. Annen yaşıyor.')]];
let cine=-1,ctm=0,mom=null,typer;
const bars=[0,1].map(i=>{const d=document.createElement('div');d.style.cssText='position:fixed;left:0;right:0;height:8vh;background:#000;z-index:2;display:none;pointer-events:none;'+(i?'bottom:0':'top:0');document.body.append(d);return d});
function film(i){clearInterval(typer);const go=i<4;bars.forEach(b=>b.style.display=go?'block':'none');$('panel').style.paddingBottom=go?'calc(8vh + 16px)':'';if(!go){cine=-1;return reset()}
cine=i;ctm=0;if(!mom){mom=body.clone();mom.children.filter(o=>o.isLight).forEach(o=>mom.remove(o));sc.add(mom)}
panel(`<h2 style="color:var(--lamp);margin:0;font-size:2rem">${tale2[i][0]}</h2><p style="font-size:1.25rem;min-height:4.5em"></p>`,[[i<3?tr('Devam et'):tr('Denize açıl'),'',()=>film(i+1)],[tr('Hikâyeyi atla'),'',()=>film(4)]]);
const el=$('panel').querySelector('p'),s=tale2[i][1];let n=0;typer=setInterval(()=>{el.textContent=s.slice(0,++n);if(n%3==0)beep(700,.04,'sine',.015);if(n>=s.length)clearInterval(typer)},35);if(i==1)beep(38,4,'sawtooth',.2)}
const sun=glow(0xffc060,90);sun.material.fog=false;sc.add(sun);
for(const s of[-1,1]){const e=glow(0xff2040,26);e.material.fog=false;e.position.set(s*16,18,14);lev.add(e)}
function cineUpdate(dt,t){sun.visible=false;if(mom)mom.visible=false;fg.material.opacity=1;if(cine<0||S.state!='menu')return;ctm+=dt;const k=Math.min(ctm/6,1),fx_=-Math.sin(yaw),fz_=-Math.cos(yaw),at=(d,s,h)=>new V(px+fx_*d-fz_*s,h,pz+fz_*d+fx_*s);let eye,look;
if(cine==0){U.dawn.value=1;sun.visible=true;sun.position.copy(at(300,0,50));sun.scale.set(100,100,1);eye=at(-32+k*10,14-k*5,8);look=at(30,0,7)}
if(cine==1){U.dawn.value=Math.max(0,1-ctm/3);sun.visible=k<.8;sun.position.copy(at(300,0,50-k*30));sun.scale.setScalar(100*(1-k));lev.visible=true;lev.position.copy(at(360,0,-40+k*40));if(R()<dt*1.2)U.flash.value=.8;eye=at(-24,0,8);look=at(100,0,20)}
if(cine==2){mom.visible=true;const p=at(10+ctm*4,-7,0);p.y=wave(p.x,p.z,t)*.7;mom.position.copy(p);mom.rotation.y=yaw;eye=at(-18,9,11);look=at(12+ctm*2,-4,3)}
if(cine==3){far.position.copy(at(180,0,0));fg.material.opacity=[1,0,1,0,1,0,1,1,1,0,0,0][Math.floor(ctm*4)%12];fg.scale.setScalar(55);eye=at(-8-k*6,0,13);look=at(180,0,28)}
cam.position.copy(eye);cam.lookAt(look)}
const isles=[],orbs=[],mem=[tr('Bu fenerleri seninle birlikte yakmayı hayal etmiştim.'),tr('Gölge tek ışıktan değil, birlikte parlayan ışıklardan korkar.'),tr('Korktuğunu biliyorum. Ben de korkmuştum.'),tr('Hepsini yaktıysan artık yalnız değilsin yavrum.')];
for(let i=0;i<4;i++){const g=new T.Group(),m=new T.MeshBasicMaterial({color:0x222831}),gl=glow(0xffc050,18);add(g,cyl(7,11,4,8),mat(0x2a3440),0,0,0);add(g,cyl(1,1.7,11),mat(0xbfc6cc),0,7,0);add(g,cyl(1.2,1.2,1.6),m,0,13.3,0);add(g,new T.ConeGeometry(1.8,1.6,10),mat(0x7a2835),0,14.9,0);for(let j=0;j<5;j++)add(g,new T.ConeGeometry(.9,3,5),mat(0x1d4a35),Math.cos(j*1.3)*5,3,Math.sin(j*1.3)*5);gl.position.y=13.3;g.add(gl);sc.add(g);const o={g,m,gl,c:0,lit:false};isles.push(o);const orb=glow(0xffe08a,3.5);sc.add(orb);orbs.push(orb)}
function placeIsles(){isles.forEach((o,i)=>{const a=yaw+.6+i*1.57,d=80+i*25;o.g.position.set(px-Math.sin(a)*d,0,pz-Math.cos(a)*d);o.lit=false;o.c=0;o.m.color.set(0x222831)})}
const reset0=reset;reset=function(){placeIsles();reset0()};
const gold=add(turtle,new T.ConeGeometry(.5,1.5,4).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffc050}),0,11,0);
function world(dt,t){const play=S.state=='play';let n=0,near=null,nd=1e9;gold.visible=false;
isles.forEach(o=>{o.g.visible=S.state!='menu';o.gl.visible=o.lit;const d=Math.hypot(o.g.position.x-px,o.g.position.z-pz);if(o.lit){n++;return}if(d<nd){nd=d;near=o}
if(play&&d<18){o.c+=dt;say(tr('Fener yanıyor… %')+Math.min(100,Math.floor(o.c*50)),.2);if(o.c>=2){o.lit=true;o.m.color.set(0xffe2a8);S.oil=100;U.flash.value=.6;pop(o.g.position.clone().setY(13),0xffc050,tr('Fener yandı'));say(tr('Annenin sesi: “')+mem[isles.filter(x=>x.lit).length-1]+tr('” Yeni ateş böceği kazandın.'),7)}}});
if(play&&near&&nd>25){gold.visible=true;gold.rotation.y=Math.atan2(px-near.g.position.x,pz-near.g.position.z)-yaw}
orbs.forEach((b,i)=>{b.visible=play&&i<n;if(!b.visible)return;const a=t*2.6+i*6.283/n;b.position.set(px+Math.cos(a)*9,2,pz+Math.sin(a)*9);foes.forEach(f=>{if(f.g.position.distanceTo(b.position)<3.5)f.hp-=dt*5})});
if(play&&NET.role!='guest'&&S.night>1&&(S.sw=(S.sw===undefined?12:S.sw)-dt)<0){S.sw=15;const a=R()*6.28;for(let i=0;i<4;i++){newFoe();const f=foes[foes.length-1];f.fast=true;f.big=false;f.hp=.5;f.g.scale.setScalar(.55);f.g.position.set(px+Math.sin(a)*55+i*3,1,pz+Math.cos(a)*55)}say(tr('Sürü geliyor!'),2)}}
const cfg={q:2,cam:0,fov:1,fps:0,show:0};try{Object.assign(cfg,JSON.parse(localStorage.getItem('fenercfg')))}catch(e){}
const int=(v,m,d)=>Number.isInteger(v)&&v>=0&&v<=m?v:d;cfg.q=int(cfg.q,4,2);cfg.cam=int(cfg.cam,2,0);cfg.fov=int(cfg.fov,2,1);cfg.show=int(cfg.show,1,0);cfg.fps=[0,30,60].includes(cfg.fps)?cfg.fps:0;
let paused=false,xp=0,lv=1,W={bolt:1,zap:0,wave:0},bt=0,zt=4,wt=3,wr=99,shots=[],zaps=[],frames=0,ft=performance.now(),seg=280;
const ov=document.createElement('div'),gear=document.createElement('button'),fpsEl=document.createElement('div'),xpb=document.createElement('div');
ov.style.cssText='position:fixed;inset:0;z-index:5;display:none;flex-direction:column;justify-content:safe center;align-items:center;background:#020611d9;overflow:auto;padding:16px';
gear.style.cssText=mb.style.cssText;gear.style.top='calc(env(safe-area-inset-top,0px) + 56px)';
fpsEl.style.cssText='position:fixed;left:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);color:#7f9;pointer-events:none';
xpb.style.cssText='position:fixed;left:0;top:env(safe-area-inset-top,0px);height:6px;background:#7ff;box-shadow:0 0 12px #7ff;pointer-events:none';
document.body.append(xpb,fpsEl,gear,ov);
function sheet(title,rows){paused=true;joy=null;hold=false;keys={};ov.innerHTML=`<h2 style="color:var(--lamp)">${title}</h2>`;rows.forEach(([a,d,fn])=>{const b=document.createElement('button');b.className='b';b.innerHTML=a+(d?'<small>'+d+'</small>':'');b.onclick=fn;ov.append(b)});ov.style.display='flex'}
function shut(){ov.style.display='none';paused=false}
const Q=[[tr('Çok düşük'),.6,0,0,0,80,4],[tr('Düşük'),.85,0,8,150,140,8],[tr('Orta'),1.5,1.1,26,500,280,16],[tr('Yüksek'),2,1.35,26,500,360,16],[tr('Ultra'),2.5,1.6,26,500,512,16]];
const dust2=new T.Points(dust.geometry,dust.material);dust2.position.y=8;sc.add(dust2);
function apply(){const[,pr,bl,j,d,s,r]=Q[cfg.q],p=Math.min(devicePixelRatio,pr);ren.setPixelRatio(p);if(comp){comp.setPixelRatio(p);comp.passes[1].enabled=bl>0;comp.passes[1].strength=bl}size();jel.forEach((g,i)=>g.visible=i<j);ruins.forEach((g,i)=>g.visible=i<r);dust.geometry.setDrawRange(0,d);dust2.visible=cfg.q>2;if(s!=seg){seg=s;sea.geometry.dispose();sea.geometry=new T.PlaneGeometry(700,700,s,s).rotateX(-Math.PI/2)}try{localStorage.setItem('fenercfg',JSON.stringify(cfg))}catch(e){}}
var levelUp,settings;
gear.onclick=()=>{if(!paused)settings()};
const reset1=reset;reset=function(){xp=0;lv=1;W={bolt:1,zap:0,wave:0};reset1()};
const ring2=add(sc,ring.geometry,ring.material.clone());

function arsenal(dt,t){const play=S.state=='play';xpb.style.width=play?Math.min(100,xp/(lv*4)*100)+'%':'0';wr+=dt*45;const max=10+W.wave*5;ring2.visible=play&&wr<max;ring2.position.set(px,1,pz);ring2.scale.set(wr,wr*4,wr);
for(let i=shots.length-1;i>=0;i--){const s=shots[i],v=s.f.g.position.clone().sub(s.m.position),d=v.length();s.m.position.addScaledVector(v.normalize(),Math.min(d,70*dt));if(d<2||!play||!foes.includes(s.f)){if(d<2)s.f.hp-=.8;sc.remove(s.m);shots.splice(i,1)}}
for(let i=zaps.length-1;i>=0;i--){const z=zaps[i];if((z.l-=dt)<0){sc.remove(z.o);z.o.geometry.dispose();zaps.splice(i,1)}}
if(!play)return;const dist=f=>Math.hypot(f.g.position.x-px,f.g.position.z-pz),close=foes.filter(f=>dist(f)<45).sort((a,b)=>dist(a)-dist(b));
if((bt-=dt)<0&&close.length){bt=Math.max(.25,1.1-W.bolt*.13);close.slice(0,Math.ceil(W.bolt/2)).forEach(f=>{const m=glow(0xfff0a0,2.6);m.position.set(px,6,pz);sc.add(m);shots.push({m,f})});beep(1300,.07,'triangle',.025)}
if(W.zap&&(zt-=dt)<0&&close.length){zt=3.5;close.sort(()=>R()-.5).slice(0,W.zap*2).forEach(f=>{const p=f.g.position,pts=[];for(let i=0;i<9;i++)pts.push(new V(p.x+(i?R()*3-1.5:0),p.y+i*5,p.z+(i?R()*3-1.5:0)));const o=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xcfe8ff}));sc.add(o);zaps.push({o,l:.25});spark(p,0x9fd0ff,8,null);f.hp-=3});U.flash.value=.3;beep(60,.6,'sawtooth',.12)}
if(W.wave&&(wt-=dt)<0){wt=Math.max(2.5,6-W.wave*.7);wr=1;foes.forEach(f=>{if(dist(f)<10+W.wave*5){f.hp-=1.5;f.cd=1}});beep(110,.7,'sine',.2)}
if(xp>=lv*4){xp=0;lv++;levelUp()}}
function view(){const fov=(innerWidth<innerHeight?74:60)+[-12,0,14][cfg.fov];if(cam.fov!=fov){cam.fov=fov;cam.updateProjectionMatrix()}const first=cfg.cam==1;arrow.position.set(0,first?3.5:9,first?-18:0);gold.position.set(0,first?5.5:11,first?-18:0);
if(S.state=='play'&&cfg.cam){const x=-Math.sin(yaw),z=-Math.cos(yaw),y=turtle.position.y;if(first){cam.position.set(px+x*6.8,y+3.4,pz+z*6.8);cam.lookAt(px+x*30,y+1.8,pz+z*30)}else{cam.position.set(px-x*10,58,pz-z*10);cam.lookAt(px+x*6,0,pz+z*6)}}
frames++;const now=performance.now();if(now-ft>500){fpsEl.textContent=cfg.show?Math.round(frames*1000/(now-ft))+tr(' FPS, Seviye ')+lv:'';frames=0;ft=now}}
apply();
const svg=d=>`<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;const IC={[tr('Yıldırım')]:'M13 2 4 14h7l-1 8 10-13h-7z',[tr('Gelgit dalgası')]:'M2 9q3-4 6 0t6 0 8 0M2 16q3-4 6 0t6 0 8 0',[tr('Işık okları')]:'M4 20 20 4M9 4h11v11M4 12l4-4',[tr('Onarım')]:'M12 4v16M4 12h16',[tr('Yelkenci Elif')]:'M12 3v14M12 4l7 11h-7M3 18h18l-3 3H6z',[tr('Camcı Deniz')]:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM15 15l6 6',[tr('Yağcı Aras')]:'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',[tr('Zıpkıncı Mira')]:'M4 20 19 5M12 4h8v8M4 16v4h4',[tr('Marangoz Ege')]:'M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z',[tr('Kabuk')]:'M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z',[tr('Kandil')]:'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',[tr('Yüzgeç')]:'M12 3v14M12 4l7 11h-7M3 18h18l-3 3H6z',[tr('Ok')]:'M4 20 20 4M9 4h11v11M4 12l4-4'};
function cards(el){const bs=[...el.querySelectorAll(':scope>.b')];if(!bs.length)return;const r=document.createElement('div');r.className='row';bs.forEach(b=>{const k=Object.keys(IC).find(k=>b.textContent.startsWith(k));if(k)b.insertAdjacentHTML('afterbegin','<i>'+svg(IC[k])+'</i>');r.append(b)});el.append(r)}
const panel0=panel;panel=function(h,b){panel0(h,b);cards($('panel'))};
levelUp=function(){const o=[['bolt',tr('Işık okları'),tr('Daha sık otomatik ok')],['zap',tr('Yıldırım'),tr('Tepelerine şimşek düşer')],['wave',tr('Gelgit dalgası'),tr('İter ve yaralar')],['heal',tr('Onarım'),tr('Kabuk ve yağ dolar')]].sort(()=>R()-.5).slice(0,3);beep(880,.8,'triangle',.12);sheet(tr('Seviye ')+lv,o.map(([k,a,d])=>[a,d+(W[k]?tr(' (seviye ')+(W[k]+1)+')':''),()=>{if(k=='heal')S.hp=S.oil=100;else W[k]++;shut()}]));cards(ov)};
settings=function(){sheet(tr('Ayarlar'),[]);const box=document.createElement('div');box.className='box';[[tr('Grafik'),'q',[0,1,2,3,4],Q.map(q=>q[0])],[tr('Kamera'),'cam',[0,1,2],[tr('3. şahıs'),'FPS',tr('Tepeden')]],[tr('Görüş'),'fov',[0,1,2],[tr('Dar'),tr('Normal'),tr('Geniş')]],[tr('FPS sınırı'),'fps',[30,60,0],['30','60',tr('Yok')]],[tr('FPS yazısı'),'show',[0,1],[tr('Kapalı'),tr('Açık')]]].forEach(([n,k,vals,names])=>{const row=document.createElement('div'),seg=document.createElement('div');row.className='set';seg.className='seg';row.innerHTML='<span>'+n+'</span>';vals.forEach((v,i)=>{const b=document.createElement('button');b.textContent=names[i];if(cfg[k]==v)b.className='on';b.onclick=()=>{cfg[k]=v;apply();settings()};seg.append(b)});row.append(seg);box.append(row)});ov.append(box);const done=document.createElement('button');done.className='b';done.textContent=tr('Oyuna dön');done.style.padding='8px';done.onclick=shut;ov.append(done)};
const SPK='M4 9h4l5-4v14l-5-4H4z';
gear.removeAttribute('style');gear.className='ico g1';gear.innerHTML=svg('M4 7h16M4 17h16M9 4v6M15 14v6');gear.setAttribute('aria-label',tr('Ayarlar'));
mb.removeAttribute('style');mb.className='ico g2';mb.innerHTML=svg(SPK+'M16 9q3 3 0 6');mb.setAttribute('aria-label',tr('Ses'));
mb.onclick=()=>{if(!ac)return;const off=ac.state=='running';off?ac.suspend():ac.resume();mb.innerHTML=svg(SPK+(off?'M16 9l6 6M22 9l-6 6':'M16 9q3 3 0 6'))};
cb.style.cssText='position:fixed;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 14px);text-align:center;font-size:1.4rem;font-weight:800;color:#ffd48a;text-shadow:0 0 20px #ffb84d;pointer-events:none';
const meta={pul:0,shell:0,tank:0,sail:0,bolt:0,skin:0,own:[0]};try{Object.assign(meta,JSON.parse(localStorage.getItem('fenermeta')))}catch(e){}
meta.pul=int(meta.pul,1e9,0);for(const k of['shell','tank','sail','bolt'])meta[k]=int(meta[k],3,0);meta.skin=int(meta.skin,3,0);meta.own=Array.isArray(meta.own)?meta.own.filter(v=>int(v,3,-1)>=0):[0];
const keep=()=>{try{localStorage.setItem('fenermeta',JSON.stringify(meta))}catch(e){}};
function earn(n){meta.pul+=n;keep()}
const SKIN=[[tr('Zümrüt'),0x1f5a4a,0x2b7a60,0],[tr('Altın'),0x8a6a1f,0xd6a93a,150],[tr('Kor'),0x6a1f24,0xc0453a,300],[tr('Buz'),0x2a5a86,0x7cc8f0,500]];
function wear(){const s=SKIN[meta.skin];shell.color.set(s[1]);plate.color.set(s[2]);plate.emissive.set(s[2]).multiplyScalar(.35)}wear();
function port(){sheet(tr('Liman, ')+meta.pul+tr(' pul'),[['shell',tr('Kabuk'),tr('Daha az hasar')],['tank',tr('Kandil'),tr('Yağ yavaş biter')],['sail',tr('Yüzgeç'),tr('Daha hızlı')],['bolt',tr('Ok'),tr('Güçlü başlangıç')]].map(([k,n,d])=>{const l=meta[k],c=40*(l+1);return[n+' '+l+'/3',d+', '+(l<3?c+tr(' pul'):tr('tamam')),()=>{if(l<3&&meta.pul>=c){meta.pul-=c;meta[k]++;keep();beep(660,.5,'triangle',.12)}port()}]}));cards(ov);
const box=document.createElement('div'),seg=document.createElement('div');box.className='box';seg.className='seg';SKIN.forEach(([n,,,c],i)=>{const b=document.createElement('button'),has=meta.own.includes(i);b.textContent=has?n:n+' '+c;if(meta.skin==i)b.className='on';b.onclick=()=>{if(!has){if(meta.pul<c)return;meta.pul-=c;meta.own.push(i)}meta.skin=i;keep();wear();port()};seg.append(b)});box.style.marginTop='8px';box.append(seg);ov.append(box);
const x=document.createElement('button');x.className='b';x.textContent=tr('Geri dön');x.style.padding='8px';x.onclick=shut;ov.append(x)}
const panel1=panel;panel=function(h,b){panel1(h,b);if(!h.includes('<h1>'))return;const p=document.createElement('button');p.className='b';p.textContent=tr('Liman');p.style.cssText='min-width:160px;padding:8px';p.onclick=()=>{ac=ac||new(window.AudioContext||window.webkitAudioContext)();music();port()};$('panel').append(p)};
const reset2=reset;reset=function(){reset2();up.shell+=meta.shell*.6;up.tank+=meta.tank*.6;up.sail+=meta.sail*.5;W.bolt+=meta.bolt};
const dawn0=dawn;dawn=function(){earn(15*S.night);dawn0()};
const bb=document.createElement('div');bb.style.cssText='position:fixed;left:50%;transform:translateX(-50%);width:min(320px,50%);top:calc(env(safe-area-inset-top,0px) + 48px);text-align:center;font-size:.85rem;color:#ff9ab0;text-shadow:0 0 8px #000;pointer-events:none;display:none';bb.innerHTML=tr('Gölge Anası')+'<div style="height:10px;border:1px solid #ff5d73;border-radius:6px;overflow:hidden"><i style="display:block;height:100%;background:linear-gradient(90deg,#8a1040,#ff5d73)"></i></div>';document.body.append(bb);
function bossBar(){const f=S.state=='play'&&foes.find(f=>f.max);bb.style.display=f?'block':'none';if(f)bb.querySelector('i').style.width=Math.max(0,f.hp/f.max*100)+'%'}
function extra(dt,t){jel.forEach((g,i)=>{wrap(g,90);g.position.y=g.userData.y+Math.sin(t+i)*1.5;const k=1+Math.sin(t*2.5+i)*.15;g.children[0].scale.set(k,2-k,k)});ruins.forEach(g=>wrap(g,130));
rr+=dt*55;ring.visible=rr<45;ring.position.set(px,1.5,pz);ring.scale.set(rr,rr*3,rr);ring.material.opacity=Math.max(0,1-rr/45);
const on=S.state=='play';$('burst').style.display=on?'block':'none';arrow.visible=false;if(!on)return;
$('burst').textContent=S.ch>=100?tr('Patlama!'):'%'+Math.floor(S.ch);$('burst').style.background=S.ch>=100?'radial-gradient(#3dd,#066)':`radial-gradient(#07162a 58%,#0000 60%),conic-gradient(#7ff ${S.ch*3.6}deg,#ffffff22 0)`;$('burst').style.boxShadow=S.ch>=100?'0 0 35px #7ff':'none';
let best_=null,bd=1e9;cores.forEach(c=>{const d=Math.hypot(c.position.x-px,c.position.z-pz);if(d<bd){bd=d;best_=c}});if(best_&&bd>12){arrow.visible=true;arrow.rotation.y=Math.atan2(px-best_.position.x,pz-best_.position.z)-yaw}
if(NET.role!='guest'&&!S.boss&&S.time>20&&(S.night==3||S.night==5)){S.boss=1;newFoe();const f=foes[foes.length-1];f.g.scale.setScalar(4);f.big=true;f.hp=S.night*14;f.max=f.hp;say(tr('Gölge Anası uyandı! Işını odakla, Patlama’yı kullan.'),4);beep(40,2.5,'sawtooth',.2)}}
menu();requestAnimationFrame(loop);

document.documentElement.lang=LANG;
$('oil').parentNode.previousSibling.textContent=tr('Işık yağı');$('hp').parentNode.previousSibling.textContent=tr('Kabuk');
$('focus').textContent=tr('Işını odakla');$('burst').textContent=tr('Patlama!');
addEventListener('contextmenu',e=>e.preventDefault());
setInterval(()=>{if(!ac)return;const hide=document.hidden||!innerWidth||!innerHeight;if(hide&&ac.state=='running'){ac.suspend();ac.auto=true}else if(!hide&&ac.auto){ac.auto=false;ac.resume()}},500);
