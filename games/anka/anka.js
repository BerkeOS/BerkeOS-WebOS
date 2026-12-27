const T=THREE,V=T.Vector3,M=Math,rnd=(a,b)=>a+M.random()*(b-a),cl=(v,a,b)=>M.max(a,M.min(b,v));
const C=h=>new T.Color(h).convertSRGBToLinear();
const R=new T.WebGLRenderer({antialias:true});R.setPixelRatio(M.min(devicePixelRatio,1.5));R.setSize(innerWidth,innerHeight);
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;document.body.appendChild(R.domElement);
const S=new T.Scene(),cam=new T.PerspectiveCamera(62,innerWidth/innerHeight,1,30000);
S.fog=new T.FogExp2(C(0x8c6a8a),.00016);
const sunDir=new V(-.7,.22,.6).normalize();
const su={time:{value:0},glow:{value:0},sd:{value:new V(-.7,.09,.6).normalize()}};
const sky=new T.Mesh(new T.SphereGeometry(20000,32,24),new T.ShaderMaterial({uniforms:su,side:T.BackSide,depthWrite:false,
vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform float time,glow;uniform vec3 sd;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){vec3 r=normalize(d);float y=max(r.y,0.),s=max(dot(r,sd),0.);
vec3 c=mix(mix(vec3(.6,.25,.4),vec3(1.,.42,.08),s*s),vec3(.15,.25,.58),smoothstep(0.,.24,y));c=mix(c,vec3(.015,.035,.17),smoothstep(.2,.8,y));
vec2 p=r.xz/(y+.12);float k=fbm(p*vec2(1.1,2.2)+vec2(time*.015,0.));float m=smoothstep(.47,.78,k)*smoothstep(0.,.08,y)*(1.-smoothstep(.45,.85,y));
vec3 cc=mix(vec3(.2,.09,.28),vec3(1.,.4,.28),clamp(s*s*.6+smoothstep(.72,.5,k)*.75,0.,1.));c=mix(c,cc,m*.92);
c+=vec3(1.,.5,.15)*(pow(s,10.)*.45+pow(s,200.)*.8)+vec3(1.,.9,.7)*smoothstep(.9992,.9996,s)*2.;
vec2 q=p*160.;c+=step(.996,h(floor(q)))*smoothstep(.4,.1,length(fract(q)-.5))*smoothstep(.2,.55,y)*(1.-m)*(.7+.3*sin(time*3.+h(floor(q))*40.));
gl_FragColor=vec4(c*(1.+glow*.3),1.);
#include <encodings_fragment>
}`}));S.add(sky);
S.add(new T.HemisphereLight(C(0x8fb4ff),C(0x5a4030),1));
const sun=new T.DirectionalLight(C(0xffd2a0),2.8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-450,right:450,top:450,bottom:-450,far:2500});sun.shadow.bias=-.0006;S.add(sun,sun.target);
function tex(n,draw){const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);return new T.CanvasTexture(c)}
const wn=tex(256,(g,n)=>{const d=g.createImageData(n,n),w=[...Array(42)].map((_,k)=>{const r=2+k*.45,a=k*2.4;return[M.round(M.cos(a)*r),M.round(M.sin(a)*r),k*1.7]});
for(let y=0;y<n;y++)for(let x=0;x<n;x++){let a=0,b=0;for(const[i,j,f]of w){const l=M.hypot(i,j),c=M.cos((i*x+j*y)/n*6.283+f)/M.sqrt(l);a+=c*i/l;b+=c*j/l}
d.data.set([128+a*26,128+b*26,255,255],(y*n+x)*4)}g.putImageData(d,0,0)});wn.wrapS=wn.wrapT=T.RepeatWrapping;
const water=new T.Water(new T.PlaneGeometry(16000,16000),{textureWidth:512,textureHeight:512,waterNormals:wn,sunDirection:sunDir,sunColor:C(0xffc890),waterColor:C(0x24628f),distortionScale:1.6,fog:true});
water.rotation.x=-M.PI/2;water.material.uniforms.size.value=1.2;S.add(water);
const bx=z=>200-z*.2+150*M.sin(z/500);
function dist(x,z){const vx=-1626,vz=-800,t=cl(((x-226)*vx+(z-500)*vz)/(vx*vx+vz*vz),0,1);
return M.min(M.abs(x-bx(z))-220,1100+80*M.sin(x/300)-z,M.hypot(x-226-vx*t,z-500-vz*t)-(90-50*t))}
function H(x,z){const d=dist(x,z);if(d<0)return M.max(-25,d*.5);return M.min(d*.15,5)+M.min(d/450,1)*M.max(0,45+40*M.sin(x/330)*M.cos(z/410)+22*M.sin((x+z)/170))}
const std=(c,o={})=>new T.MeshStandardMaterial({color:C(c),roughness:.8,...o});
function mesh(g,m,x=0,y=0,z=0,p=S){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
{const tm=std(0xffffff,{vertexColors:true});for(let a=0;a<8;a++)for(let b=0;b<8;b++){const g=new T.PlaneGeometry(800,800,40,40).rotateX(-M.PI/2).translate(a*800-2800,0,b*800-2800),p=g.attributes.position,n=g.attributes.normal,col=[],nv=new V();
for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=H(x,z);p.setY(i,h);nv.set(H(x-20,z)-H(x+20,z),40,H(x,z-20)-H(x,z+20)).normalize();n.setXYZ(i,nv.x,nv.y,nv.z);
const c=C(h<2.5?0x5e574f:M.sin(x/240)*M.sin(z/200)>.3?0x3d5a2c:0x77715f).multiplyScalar(.85+.25*(M.abs(M.sin(x*12.9+z*78.2)*437.5)%1));col.push(c.r,c.g,c.b)}
g.setAttribute('color',new T.Float32BufferAttribute(col,3));mesh(g,tm).castShadow=false}}
const Q=[['Galata Kulesi',-300,0],['Ayasofya',-230,740],['Süleymaniye',-650,520],['Kız Kulesi',360,650],['Boğaz Köprüsü',192,-700],['Çamlıca Kulesi',1100,-100]].map(([n,x,z],i)=>({n,x,z,label:TX.places[i],t:TX.tasks[i],done:false}));
const stone=std(0xd8c3a5),pink=std(0xc9846a),lead=std(0x6d7f8c,{metalness:.5,roughness:.45}),gold=std(0xffc247,{metalness:.9,roughness:.25});
const cyl=(a,b,h,m,x,y,z,n=32)=>mesh(new T.CylinderGeometry(a,b,h,n),m,x,y+h/2,z);
const dome=(r,x,y,z,m=lead)=>{mesh(new T.SphereGeometry(r,32,16,0,M.PI*2,0,M.PI/2),m,x,y,z);cyl(.3,r*.07,r*.35,gold,x,y+r,z,8)};
function mosque(q,w,mins){const{x,z}=q,y=H(x,z)-2;cyl(52,56,28,w,x,y,z,8);cyl(31,33,18,w,x,y+28,z,16);dome(31,x,y+46,z);
for(let i=0;i<4;i++){const a=i*M.PI/2;dome(20,x+M.cos(a)*34,y+28,z+M.sin(a)*34);dome(11,x+M.cos(a+.79)*45,y+28,z+M.sin(a+.79)*45)}
for(let i=0;i<mins;i++){const a=i/mins*M.PI*2+.5,mx=x+M.cos(a)*76,mz=z+M.sin(a)*76;cyl(2.6,3.6,105,stone,mx,y,mz,12);for(const h of[62,86])cyl(5,3,4,stone,mx,y+h,mz,12);cyl(0,3,24,lead,mx,y+105,mz,12)}}
mosque(Q[1],pink,4);mosque(Q[2],stone,4);mosque({x:-420,z:910},stone,6);
{const{x,z}=Q[0],y=H(x,z)-2;cyl(19,23,85,stone,x,y,z);cyl(24,24,4,stone,x,y+85,z);cyl(17,17,15,stone,x,y+89,z);cyl(0,21,34,lead,x,y+104,z)}
{const{x,z}=Q[3];cyl(34,42,10,std(0x8c8272),x,-4,z,11);cyl(16,17,14,stone,x,6,z,8);cyl(8,9,30,std(0xf1eadc),x,20,z,8);cyl(0,11,18,std(0xb4492f),x,50,z,8)}
{const{x,z}=Q[5];const p=[[18,0],[11,60],[7,170],[9,215],[22,245],[20,270],[6,290],[2,370],[0,372]].map(a=>new T.Vector2(...a));mesh(new T.LatheGeometry(p,32),std(0xdfe6ea,{metalness:.4,roughness:.35}),x,H(x,z),z)}
const glow=tex(64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.3,'rgba(255,255,255,.6)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
function lights(p,c,size){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));const o=new T.Points(g,new T.PointsMaterial({size,map:glow,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));o.frustumCulled=false;S.add(o);return o}
const facade=k=>{const lit=[...Array(30)].map(()=>M.random()<.4);return[0,1].map(em=>{const t=tex(128,g=>{g.fillStyle=em?'#000':['#efe2cc','#dfe0de','#f4efe4','#51697f'][k];g.fillRect(0,0,128,128);
if(!em&&k==2){g.fillStyle='#c4b8a4';for(let x=0;x<128;x+=8)g.fillRect(x,0,1,128)}
const nx=[4,4,6,8][k],ny=[4,5,4,10][k],cw=128/nx,ch=128/ny;
for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=i*cw+cw*.2,y=j*ch+ch*.2,w=cw*[.5,.75,.5,.8][k],h=ch*.6;
if(em){if(lit[(i+j*nx)%30]){g.fillStyle=(i+j)%5?'#ffb24a':'#d5e8ff';g.fillRect(x,y,w,h)}continue}
if(k<3){g.fillStyle='#fffaf0';g.fillRect(x-2,y-2,w+4,h+4)}g.fillStyle='#24303d';g.fillRect(x,y,w,h);
if(!k){g.beginPath();g.arc(x+w/2,y,w/2+1,M.PI,0);g.fill();g.fillStyle='#4f6b57';g.fillRect(x-7,y,5,h);g.fillRect(x+w+2,y,5,h)}}
if(!em&&k<3){g.fillStyle=k==1?'#62666d':'#a89880';for(let j=1;j<=ny;j++){g.fillRect(0,j*ch-(k==1?7:3),128,2);if(k==1)for(let x=0;x<128;x+=6)g.fillRect(x,j*ch-7,1,7)}}});
t.encoding=T.sRGBEncoding;t.anisotropy=8;if(k==3){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,5)}return t})};
const FA=[0,1,2,3].map(facade),glowMats=[],wm=(k,c=0xffffff,o={})=>{const m=std(c,{map:FA[k][0],emissiveMap:FA[k][1],emissive:C(0xffffff),...o});glowMats.push(m);return m};
function inst(geo,m,list,at){const map=new Map(),out=[];for(const it of list){const[x,z]=at(it),k=M.floor(x/1300)+','+M.floor(z/1300);if(!map.has(k))map.set(k,[]);map.get(k).push(it)}
for(const l of map.values()){const o=new T.InstancedMesh(geo.clone(),m,l.length),c=new V();l.forEach(it=>{const[x,z]=at(it);c.x+=x/l.length;c.z+=z/l.length});c.y=50;
o.geometry.boundingSphere=new T.Sphere(c,M.max(...l.map(it=>{const[x,z]=at(it);return M.hypot(x-c.x,z-c.z)}))+110);o.castShadow=o.receiveShadow=true;S.add(o);out.push([o,l])}return out}
const roofs=new Map(),key=(x,z)=>M.floor(x/40)+','+M.floor(z/40),B=[],TR=[],clear=[],D=new T.Object3D(),beacon=[],bc=[];
const gm=[0xffffff,0xc4e0e8,0xe8d6c0].map(c=>wm(3,c,{metalness:.55,roughness:.25}));
for(let i=0;i<40;i++){const x=rnd(-1350,-480),z=rnd(-1850,-950),h=rnd(85,180)+(i<6?90:0),r=rnd(15,25),n=[4,6,8,24][i%4],y=H(x,z)-2;
mesh(new T.CylinderGeometry(r*rnd(.6,1),r,h,n),gm[i%3],x,y+h/2,z).rotation.y=rnd(0,3);cyl(r*.3,r*.45,9,lead,x,y+h,z,n);cyl(.4,.8,28,lead,x,y+h+9,z,6);
beacon.push(x,y+h+38,z);bc.push(1,.05,.05);clear.push([x,z]);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)roofs.set(key(x+a*18,z+b*18),y+h+8)}
lights(beacon,bc,14);
for(let i=0,n=0;n<18&&i<400;i++){const x=rnd(-1900,1900),z=rnd(-1900,1000);if(dist(x,z)<70||Q.some(q=>M.hypot(x-q.x,z-q.z)<190))continue;n++;clear.push([x,z]);const y=H(x,z)-2;
cyl(14,15,18,stone,x,y,z,8);dome(13,x,y+18,z);cyl(1.6,2.2,66,stone,x+21,y,z,8);cyl(3.2,2,3,stone,x+21,y+46,z,8);cyl(0,2,15,lead,x+21,y+66,z,8)}
for(let gx=-2500;gx<2500;gx+=33)for(let gz=-2500;gz<1200;gz+=33){const x=gx+rnd(-6,6),z=gz+rnd(-6,6),dd=dist(x,z);
if(dd<18||clear.some(([a,c])=>M.abs(x-a)<38&&M.abs(z-c)<38)||Q.some(q=>M.hypot(x-q.x,z-q.z)<(q.n[0]=='A'||q.n[0]=='S'?125:65)))continue;
if(M.sin(x/240)*M.sin(z/200)>.3){for(let i=0;i<3;i++)TR.push([x+rnd(-15,15),z+rnd(-15,15)])}
else if(M.random()<.85){const k=dd<55?2:M.random()<.65?0:1,pick=a=>a[M.random()*a.length|0];
const b={x,z,k,y:H(x,z),w:rnd(15,26),d:rnd(15,24),h:k==1?rnd(24,44):k?rnd(10,15):rnd(13,27),a:rnd(-.35,.35),
c:pick([[0xf2d7b0,0xe8b48a,0xf4ead8,0xbcd6de,0xe6c46f,0xd98d74,0xb9cf9f,0xe3a0a0],[0xf1f1ee,0xd5d9de,0xe8dccb,0xc9b7a6],[0xffffff,0xb4553f,0xf0d9a0]][k]),r:pick([0xb4492f,0x9c3f2a,0xc2603a,0x6e3a34,0x5a5f68])};
b.q=Q.reduce((a,q)=>M.hypot(x-q.x,z-q.z)<M.hypot(x-a.x,z-a.z)?q:a);B.push(b);roofs.set(key(x,z),b.y+b.h+6)}else TR.push([x,z])}
const parts=[];
function part(list,geo,mat,f,col,det){for(const[o,l]of inst(geo,mat,list,b=>[b.x,b.z])){o.userData.detail=det;if(det)o.layers.set(1);l.forEach((b,i)=>{const[x,y,z,w,h,d]=f(b),c=M.cos(b.a),s=M.sin(b.a);D.position.set(b.x+x*c+z*s,b.y+y,b.z-x*s+z*c);D.rotation.y=b.a;D.scale.set(w,h,d);D.updateMatrix();o.setMatrixAt(i,D.matrix)});parts.push([o,l,col])}}
const bg=new T.BoxGeometry(1,1,1).translate(0,.5,0),flat=std(0xffffff,{flatShading:true}),wall=[0,1,2].map(k=>wm(k)),of=k=>B.filter(b=>b.k==k),H0=of(0),H1=of(1),H2=of(2),low=H0.concat(H2),C_=b=>b.c,R_=b=>b.r;
[H0,H1,H2].forEach((l,k)=>part(l,bg,wall[k],b=>[0,-1,0,b.w,b.h,b.d],C_));
part(H0,new T.ConeGeometry(.76,1,4).rotateY(M.PI/4).translate(0,.5,0),flat,b=>[0,b.h-1,0,b.w,b.h*.22+3,b.d],R_);
part(H2,new T.ExtrudeGeometry(new T.Shape([[-.57,0],[.57,0],[0,1]].map(p=>new T.Vector2(...p))),{depth:1.1,bevelEnabled:false}).translate(0,0,-.55),flat,b=>[0,b.h-1,0,b.w,7,b.d],R_);
part(H0,bg,wall[0],b=>[0,b.h*.4,b.d/2,b.w*.45,b.h*.46,4.5],C_,1);
part(H0,bg,flat,b=>[0,b.h*.86,b.d/2,b.w*.55,1.2,6.5],R_,1);
part(H1,bg,flat,b=>[0,b.h-1,0,b.w*1.08,1.6,b.d*1.08],()=>0xa7a39c);
part(H1,bg,wall[1],b=>[b.w*.14,b.h,-b.d*.1,b.w*.45,6,b.d*.45],C_,1);
part(H1,new T.CylinderGeometry(.5,.5,1,10).translate(0,.5,0),flat,b=>[-b.w*.25,b.h,b.d*.22,4,4,4],()=>0x8fa6b8,1);
part(low,bg,flat,b=>[b.w*.22,b.h,b.d*.12,2.2,b.h*.15+6,2.2],()=>0x8a4a3a,1);
const lp=[],lc=[];B.forEach(b=>{lp.push(b.x+rnd(-16,16),b.y+rnd(2,7),b.z+rnd(-16,16));lc.push(0,0,0)});const city=lights(lp,lc,9);
function paint(q){parts.forEach(([o,l,col])=>{l.forEach((b,i)=>{if(!q||b.q===q)o.setColorAt(i,b.q.done||b.q.lit?C(col(b)):C(col(b)).lerp(C(0x6e6a78),.45))});o.instanceColor.needsUpdate=true});
const a=city.geometry.attributes.color;B.forEach((b,i)=>{const s=b.q.done||b.q.lit?1:.35;a.setXYZ(i,s,s*(i%7?.55:.85),s*(i%7?.14:.75))});a.needsUpdate=true}paint();
TR.forEach((q,i)=>q[2]=i%3==0);
for(const[o,l]of inst(new T.SphereGeometry(1,7,5),std(0xffffff),TR,q=>q))o.layers.set(1),l.forEach(([x,z,cy],i)=>{const s=rnd(4,8);o.setColorAt(i,C([0x2c4a26,0x3b5c2c,0x24402a,0x55682f][i%4]));D.position.set(x,H(x,z)+(cy?s*1.5:s*.8),z);D.rotation.y=0;D.scale.set(cy?s*.4:s,cy?s*2:s,cy?s*.4:s);D.updateMatrix();o.setMatrixAt(i,D.matrix)});
let traffic;{const{x,z}=Q[4],red=std(0xd0101a,{emissive:C(0xff0814),emissiveIntensity:1.5,metalness:.4,roughness:.4}),steel=std(0x9aa3b0,{metalness:.7,roughness:.35}),amber=new T.MeshBasicMaterial({color:C(0xffcf80)});
const box=(w,h,d,m,a,b,c)=>mesh(new T.BoxGeometry(w,h,d),m,a,b,c),p=[],c=[],lamp=(a,b,d,r,g,u)=>{p.push(a,b,d);c.push(r,g,u)};
for(const s of[-1,1]){const u=x+s*250;for(const t of[-20,20]){cyl(4.5,7.5,202,red,u,-8,z+t,4).rotation.y=M.PI/4;cyl(11,14,14,stone,u,-6,z+t,8);lamp(u,197,z+t,1,.1,.1);lamp(u,8,z+t+(t>0?9:-9),1,.15,.1)}
for(const[h,th]of[[189,9],[140,8],[67,7]])box(8,th,46,red,u,h,z);
for(let k=310;k<=550;k+=48){const a=x+s*k,g=H(a,z);if(g<70)cyl(3,4,76-g,steel,a,g-3,z,8)}}
box(1120,3,40,steel,x,78,z);box(1120,4,24,steel,x,74.6,z);
const cy=d=>{const a=M.abs(d);if(a<=250)return 86+106*(a/250)**2;const u=(a-250)/310;return 192-112*u-12*M.sin(u*M.PI)},seg=[];
for(const t of[-20,20]){box(1120,1.3,1,amber,x,80,z+t);const pts=[];for(let d=-560;d<=560;d+=10)pts.push(new V(x+d,cy(d),z+t));mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),280,1.3,6),steel);
for(let d=-546;d<560;d+=13){seg.push(x+d,cy(d),z+t,x+d,80,z+t);lamp(x+d,cy(d)+2,z+t,.9,.92,1);lamp(x+d,86,z+t,1,.65,.2)}}
const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(seg,3));S.add(new T.LineSegments(sg,new T.LineBasicMaterial({color:C(0xc8ccd8)})));lights(p,c,8);
const cp=[],cc=[];for(let i=0;i<90;i++){const s=i%2?1:-1;cp.push(x,81.5,z+s*(5+(i%4<2?0:7)));cc.push(1,s>0?.95:.12,s>0?.8:.08)}
const cars=lights(cp,cc,7);traffic=t=>{const a=cars.geometry.attributes.position;for(let i=0;i<90;i++){const s=i%2?1:-1;a.setX(i,x+s*((i*53+t*40)%1120-560))}a.needsUpdate=true}}
const ball=(c,r)=>new T.Mesh(new T.SphereGeometry(r,12,8),new T.MeshBasicMaterial({color:C(c)}));
const bird=new T.Group();S.add(bird);
const mix3=(t,a,b,c)=>t<.5?C(a).lerp(C(b),t*2):C(b).lerp(C(c),t*2-1);
function fgeo(a,b,c){const g=new T.PlaneGeometry(1,1,2,16),p=g.attributes.position,col=[];
for(let i=0;i<p.count;i++){const t=.5-p.getY(i),n=p.getX(i)*2,w=.13*M.pow(M.max(0,M.sin(M.PI*M.pow(t*.96+.02,.65))),.8);
p.setXYZ(i,n*w,(n?0:.035)-t*t*.07,t);const k=mix3(t,a,b,c).multiplyScalar(n?.75:1.3);col.push(k.r,k.g,k.b)}
g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g}
const fmat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
const prim=fgeo(0xff8c12,0xe0220a,0x6a0428),mid=fgeo(0xffd23a,0xff7a00,0xd8200a),cov=fgeo(0xfff6b0,0xffc21a,0xff6200);
function feather(par,g,x,y,z,len,w,a){const o=new T.Mesh(g,fmat);o.position.set(x,y,z);o.scale.set(w,1,len);o.rotation.y=a;par.add(o);return o}
const bone=(par,s)=>{const o=mesh(new T.CylinderGeometry(s>0?.12:.3,s>0?.3:.12,5,10).rotateZ(-M.PI/2),gold,s*2.5,.12,-.35,par);o.receiveShadow=false};
const wings=[-1,1].map(s=>{const a=new T.Group(),b=new T.Group();a.position.x=s*.8;b.position.x=s*5;a.add(b);bird.add(a);bone(a,s);bone(b,s);
for(let i=0;i<18;i++){const t=i/17,x=s*t*5;feather(a,prim,x,-.01*i,0,4.6+t*1.4,2.7,s*t*.18);feather(a,mid,x,.1,-.3,3,2.6,s*t*.15);feather(a,cov,x,.22,-.55,1.6,2.2,s*t*.1);
feather(b,prim,x*.95,-.012*i,t*.3,6+M.sin(t*2.4)*3-t*1.5,2.3,s*(.18+t*t*1.2));feather(b,mid,x*.92,.1,t*.3-.25,3.8-t*1.2,2.2,s*(.1+t*t));feather(b,cov,x*.85,.22,-.5,2-t,1.8,s*t*.8)}return[a,b,s]});
const skin=std(0xffffff,{vertexColors:true,roughness:.4,metalness:.25,emissive:C(0x6a1800)});
function tint(g){g.computeBoundingBox();const{min,max}=g.boundingBox,p=g.attributes.position,col=[];for(let i=0;i<p.count;i++){const k=C(0xffc83a).lerp(C(0xc81806),cl((p.getY(i)-min.y)/(max.y-min.y)*1.4-.15,0,1));col.push(k.r,k.g,k.b)}g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g}
mesh(tint(new T.LatheGeometry([[0,-3.4],[.4,-2.7],[1,-1.2],[1.18,.3],[.95,1.6],[.5,2.6],[0,3]].map(q=>new T.Vector2(...q)),24).rotateX(-M.PI/2)),skin,0,0,0,bird);
mesh(tint(new T.TubeGeometry(new T.CatmullRomCurve3([new V(0,.1,-2),new V(0,.45,-3),new V(0,1.25,-3.5),new V(0,1.4,-4)]),20,.42,12)),skin,0,0,0,bird);
mesh(tint(new T.SphereGeometry(.6,24,18).scale(.95,.95,1.2)),skin,0,1.4,-4.1,bird);
mesh(new T.ConeGeometry(.26,1.2,12).rotateX(-M.PI/2),gold,0,1.25,-5.2,bird).rotation.x=-.2;
for(const s of[-1,1]){const e=ball(0xbff8ff,.11);e.material.toneMapped=false;e.position.set(s*.5,1.55,-4.45);bird.add(e)}
for(let i=-3;i<=3;i++)feather(bird,i%2?mid:cov,i*.1,1.9,-4.1,3.4-M.abs(i)*.5,.9,i*.16).rotation.x=-.5+M.abs(i)*.08;
for(let i=-6;i<=6;i++)feather(bird,[cov,mid,prim][M.abs(i)%3],i*.12,0,2,6-M.abs(i)*.3,2.4,i*.12);
const tail=[-3,-2,-1,0,1,2,3].map(i=>{const g=fgeo(0xffd040,0xff4a00,0xc0107a),o=feather(bird,g,i*.2,-.15,2.6,19-M.abs(i)*2.2,i%2?1.5:2.6,i*.13);o.frustumCulled=false;o.userData.base=g.attributes.position.array.slice();return o});
const aura=new T.Sprite(new T.SpriteMaterial({map:glow,color:C(0xff7a20),blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.4}));aura.scale.set(17,17,1);bird.add(aura,new T.PointLight(C(0xff8a30),2.5,160));
const N=900,pp=new Float32Array(N*3),pc=new Float32Array(N*3),PV=[...Array(N)].map(()=>({v:new V(),l:0}));let pi=0;
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('color',new T.BufferAttribute(pc,3));
const pts=new T.Points(pg,new T.PointsMaterial({size:5,map:glow,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));pts.frustumCulled=false;S.add(pts);
function emit(p,v,l){const i=pi++%N;p.toArray(pp,i*3);PV[i].v.copy(v);PV[i].l=l}
const burst=(p,n,s)=>{for(let i=0;i<n;i++)emit(p,new V(rnd(-s,s),rnd(-s,s),rnd(-s,s)),rnd(.6,1.6))};
Q.forEach(q=>{q.beam=new T.Mesh(new T.CylinderGeometry(9,9,700,16,1,true),new T.MeshBasicMaterial({color:C(0xffb030),transparent:true,opacity:.16,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));q.beam.position.set(q.x,520,q.z);S.add(q.beam)});
const sparks=[0,1,2,3,4].map(i=>{const o=ball(0xffdd55,4);o.position.set(Q[0].x+M.cos(i*1.256)*110,90+i*12,Q[0].z+M.sin(i*1.256)*110);S.add(o);return o});
const P=new V(-900,230,900),F=new V(),K={};let yaw=-.9,pitch=0,roll=0,v=55,en=100,t=0,lap=0,la=null,note='',nt=8,tx=0,ty=0,fingers=0,start=null;
onkeydown=e=>{K[e.code]=true;if(/Space|Arrow/.test(e.code))e.preventDefault();if(mode=='intro'&&/Escape|Enter/.test(e.code))finish();if(mode=='play'&&e.code=='KeyE'&&!e.repeat)cycle()};onkeyup=e=>K[e.code]=false;onblur=()=>{for(const k in K)K[k]=false};
const el=R.domElement,ids=new Set();el.onpointerdown=e=>{focus();ids.add(e.pointerId);if(e.pointerType!='mouse'){if(ids.size==1)start=e;fingers=ids.size}};
el.onpointermove=e=>{if(start&&e.pointerId==start.pointerId){tx=cl((start.clientX-e.clientX)/70,-1,1);ty=cl((start.clientY-e.clientY)/70,-1,1)}};
onpointerup=onpointercancel=e=>{ids.delete(e.pointerId);fingers=ids.size;if(!ids.size){start=null;tx=ty=0}};
onresize=()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();R.setSize(innerWidth,innerHeight)};
function win_(q){q.done=true;S.remove(q.beam);paint(q);const n=Q.filter(a=>a.done).length;burst(P,300,70);nt=6;note='';say(n==6?TX.finale:TX.wins[Q.indexOf(q)]+' ('+n+'/6)',7000)}
const hud=document.getElementById('hud'),msg=document.getElementById('msg'),A=new V();
let boost=0,since=0;
function flapBird(beat,amp,fold){for(const[a,b,s]of wings){const w=M.sin(t*beat)*amp;a.rotation.z=s*(w+.08);b.rotation.z=s*(M.sin(t*beat-.9)*amp*1.2);b.rotation.y=-s*(fold*.95);a.rotation.y=-s*(fold*.35)}
tail.forEach((f,i)=>{const q=f.geometry.attributes.position,o=f.userData.base;for(let j=0;j<q.count;j++){const z=o[j*3+2];q.setY(j,o[j*3+1]+M.sin(t*6-z*8+i)*z*1.3)}q.needsUpdate=true});}
function fxStep(dt){for(let i=0;i<N;i++){const p=PV[i],j=i*3;p.l-=dt;if(p.l>0){pp[j]+=p.v.x*dt;pp[j+1]+=p.v.y*dt;pp[j+2]+=p.v.z*dt;pc[j]=M.min(1,p.l*1.6);pc[j+1]=M.min(.7,p.l*p.l*.8);pc[j+2]=p.l*.08}else pc[j]=pc[j+1]=pc[j+2]=0}
pg.attributes.position.needsUpdate=pg.attributes.color.needsUpdate=true;}
function step(dt){t+=dt;traffic(t);const lit=.7+Q.filter(a=>a.done).length*.2;glowMats.forEach(m=>m.emissiveIntensity=lit);
const up=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)+ty,turn=(K.KeyA||K.ArrowLeft?1:0)-(K.KeyD||K.ArrowRight?1:0)+tx;
const dive=K.ShiftLeft||K.ShiftRight,flap=(K.Space||fingers==2)&&en>0,fire=K.KeyF||fingers>2;
roll+=(cl(turn,-1,1)*1.15-roll)*M.min(1,dt*3);pitch+=cl(up,-1,1)*1.3*dt;if(!up)pitch-=pitch*dt*.6;if(dive)pitch+=(-1.1-pitch)*dt*1.8;
const stall=flap||boost>0?0:cl((30-v)/30,0,1);pitch=cl(pitch-stall*1.3*dt,-1.35,1.1);
v=cl(v+(-24*M.sin(pitch)-v*v*(dive?.00025:.0009)-M.abs(roll)*2+(flap?20:0))*dt,24,170);
yaw+=M.tan(roll)*42/M.max(v,35)*dt;en=cl(en+(flap?-14:9)*dt,0,100);
F.set(-M.sin(yaw)*M.cos(pitch),M.sin(pitch),-M.cos(yaw)*M.cos(pitch));P.addScaledVector(F,v*dt);
P.y+=(-2-stall*35+(flap?26:0))*dt;
for(const q of Q)if(q.done&&M.hypot(P.x-q.x,P.z-q.z)<130&&P.y<500){P.y+=25*dt;en=M.min(100,en+20*dt)}
const ground=M.max(H(P.x,P.z),0)+4,floor=M.max(ground,(roofs.get(key(P.x,P.z))||0)+4);
if(K.KeyR||P.y<floor){if(boost<=0){burst(P,80,35);say(TX.reborn,1800)}boost=1.6}
if(boost>0){boost-=dt;pitch+=(.5-pitch)*M.min(1,dt*5);v=M.max(v,60);P.y+=55*dt}
P.y=M.max(P.y,ground);
P.y=M.min(P.y,800);if(M.abs(P.x)>2700||M.abs(P.z)>2700){yaw=M.atan2(P.x,P.z);note=TX.edge;nt=3}
P.x=cl(P.x,-2750,2750);P.z=cl(P.z,-2750,2750);
bird.position.copy(P);bird.rotation.set(pitch,yaw,roll,'YXZ');
flapBird(flap?11:dive?0:3,flap?.65:.16,dive?1:0);bird.updateMatrixWorld();
trail();
if(fire)for(let i=0;i<10;i++){A.set(0,1,-5.5).applyMatrix4(bird.matrixWorld);emit(A,F.clone().multiplyScalar(v+rnd(60,120)).add(new V(rnd(-15,15),rnd(-15,15),rnd(-15,15))),rnd(.5,1.1))}
Q.forEach((q,i)=>{if(q.done)return;const d=M.hypot(P.x-q.x,P.z-q.z);
if(i==0){for(const s of sparks)if(s.visible&&s.position.distanceTo(P)<22){s.visible=false;burst(P,60,30)}if(sparks.every(s=>!s.visible))win_(q)}
if(i==1&&fire&&d<230&&P.y<260)win_(q);
if(i==2){if(d<300){const a=M.atan2(P.z-q.z,P.x-q.x);if(la!==null)lap+=M.atan2(M.sin(a-la),M.cos(a-la));la=a;if(M.abs(lap)>6.2)win_(q)}else{la=null;lap=0}}
if(i==3&&d<55&&P.y<110&&v>80&&pitch<-.25)win_(q);
if(i==4&&M.abs(P.z-q.z)<22&&M.abs(P.x-q.x)<240&&P.y<74)win_(q);
if(i==5&&d<90&&P.y>360)win_(q)});
fxStep(dt);
A.copy(P).addScaledVector(F,-30);A.y+=11;A.y=M.max(A.y,H(A.x,A.z)+5,4);cam.position.lerp(A,1-M.exp(-dt*5));cam.lookAt(A.copy(P).addScaledVector(F,14));
cam.fov=62+cl((v-55)*.2,0,22);cam.updateProjectionMatrix();
sun.position.copy(P).addScaledVector(sunDir,900);sun.target.position.copy(P);
const n=Q.filter(a=>a.done).length;R.toneMappingExposure=.62+n*.02;su.glow.value=n/6;su.time.value=t;water.material.uniforms.time.value+=dt*.6;
nt-=dt;msg.hidden=t-since>14&&nt<=0&&!K.KeyH;msg.textContent=(nt>0?note+'\n':'')+TX.help;
hud.textContent=`${TX.speed} ${v*3.6|0} ${TX.kmh}   ${TX.alt} ${P.y|0} m   ${TX.power} ${'▮'.repeat(en/10|0)}\n`+Q.map(q=>{const a=M.atan2(-(q.x-P.x),-(q.z-P.z))-yaw,r=M.atan2(M.sin(a),M.cos(a));return q.done?'✔ '+q.label:(q==target?'▶ ':'')+`${M.abs(r)<.4?'↑':M.abs(r)>2.6?'↓':r>0?'←':'→'} ${q.label} ${M.hypot(q.x-P.x,q.z-P.z)|0} m: ${q.t}`}).join('\n');guide()}
const $=id=>document.getElementById(id),FOG=S.fog.color.clone(),DARK=C(0x1a1826),nest=new V(360,75,650);
let mode='menu',it=0,shot=-1,timer;
function say(x,hold){clearTimeout(timer);const e=$('sub');if(x)e.textContent=x;e.style.opacity=x?1:0;if(x&&hold)timer=setTimeout(()=>say(''),hold)}
function lightAll(v){Q.forEach(q=>q.lit=v);paint()}
function env(c){sun.position.copy(c).addScaledVector(sunDir,900);sun.target.position.copy(c);su.time.value=t;water.material.uniforms.time.value+=.01;traffic(t)}
function mood(w){S.fog.density=.00016+w*.00036;S.fog.color.copy(FOG).lerp(DARK,w);su.glow.value=-w*2.4;R.toneMappingExposure=.62-w*.28;glowMats.forEach(m=>m.emissiveIntensity=.9-w*.8)}
const SH=[[7,[-1500,430,1500],[-750,250,750],[0,40,-300],TX.story[0]],
[13,[760,200,-120],[440,130,-390],[150,90,-700],TX.story[1]],
[21,[-300,620,1500],[-100,820,1250],[0,0,0],TX.story[2]],
[27,[540,130,890],[430,90,740],[360,66,650],TX.story[3]],
[34,0,0,0,TX.story[4]],[39,0,0,0,TX.story[5]]];
const tmp=new V(),look=new V();
function intro(dt){it+=dt;t+=dt;const i=SH.findIndex(x=>it<x[0]);if(i<0)return finish();
const[end,a,b,l,line]=SH[i],from=i?SH[i-1][0]:0,u=cl((it-from)/(end-from),0,1),e=u*u*(3-2*u);
if(i!=shot){shot=i;say(line);if(i==4)burst(nest,250,45)}
mood([0,u*.6,.6+u*.4,1,1-u,0][i]);
if(i==2){const k=M.floor(u*8);Q.forEach((q,j)=>{if(j<k&&q.lit){q.lit=false;paint(q)}})}else if(i>2&&Q.some(q=>q.lit))lightAll(false);
if(i==3||i==4)for(let n=0;n<2;n++)emit(tmp.set(rnd(-7,7),rnd(68,74),rnd(-7,7)).add(tmp.clone().set(nest.x,0,nest.z)),new V(rnd(-3,3),rnd(4,18),rnd(-3,3)),rnd(.6,1.5));
if(i<4){bird.scale.setScalar(.001);cam.position.fromArray(a).lerp(tmp.fromArray(b),e);look.fromArray(l)}
else if(i==4){const g=u*7;P.set(nest.x+M.sin(g)*16*(1-u),nest.y+e*115,nest.z+M.cos(g)*16*(1-u)-30*e);
bird.position.copy(P);bird.rotation.set(1.2*(1-e),.83+(1-e)*6.283,0,'YXZ');bird.scale.setScalar(cl(u*2.5,.001,1));flapBird(7,.75,1-cl(u*2.2-.5,0,1));
const an=1.2+u*2,d=58-u*16;cam.position.set(P.x+M.sin(an)*d,P.y+8,P.z+M.cos(an)*d);look.copy(P);for(let n=0;n<3;n++)emit(P,new V(rnd(-20,20),rnd(-30,5),rnd(-20,20)),rnd(.4,1))}
else{yaw=.83;pitch=roll=0;bird.position.copy(P);bird.rotation.set(0,yaw,0,'YXZ');bird.scale.setScalar(1);flapBird(5,.45,0);
F.set(-M.sin(yaw),0,-M.cos(yaw));tmp.copy(P).addScaledVector(F,-28);tmp.y+=11;cam.position.lerp(tmp,1-M.exp(-dt*2));look.copy(P).addScaledVector(F,14*e)}
cam.lookAt(look);env(look)}
function begin(story){$('menu').hidden=true;document.activeElement.blur();focus();Q.forEach(q=>q.beam.visible=false);if(!story)return finish();mode='intro';it=0;shot=-1;lightAll(true);document.body.className='cine';$('skip').hidden=false}
function finish(){since=t;mode='play';document.body.className='play';$('menu').hidden=$('skip').hidden=true;lightAll(false);mood(0);Q.forEach(q=>q.beam.visible=true);
P.set(360,190,620);yaw=.83;pitch=roll=0;v=55;bird.scale.setScalar(1);note='';say(TX.start,7000)}
$('go').onclick=()=>begin(true);$('fast').onclick=$('skip').onclick=()=>begin(false);
lightAll(true);bird.scale.setScalar(.001);Q.forEach(q=>q.beam.visible=false);
cam.layers.enable(1);
function weld(g){const pos=[],col=[],ix=[];let n=0;for(const o of g.children.filter(o=>o.material===fmat&&!o.userData.base)){o.updateMatrix();const q=o.geometry.clone().applyMatrix4(o.matrix);pos.push(...q.attributes.position.array);col.push(...q.attributes.color.array);for(const i of q.index.array)ix.push(i+n);n+=q.attributes.position.count;g.remove(o)}
const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(pos,3));m.setAttribute('color',new T.Float32BufferAttribute(col,3));m.setIndex(ix);g.add(new T.Mesh(m,fmat))}
for(const[a,b]of wings){weld(a);weld(b)}weld(bird);
stone.emissive=C(0x4a3214);pink.emissive=C(0x45200e);lead.emissive=C(0x102238);
{const p=[],c=[];for(const q of Q)if(q.n[0]!='K'&&q.n[0]!='B')for(let a=0;a<6.28;a+=.13){const x=q.x+M.cos(a)*88,z=q.z+M.sin(a)*88;p.push(x,H(x,z)+4,z);c.push(1,.7,.25)}lights(p,c,10)}
const gm2=new T.MeshBasicMaterial({color:C(0xffc040),toneMapped:false}),mark=new T.Group();S.add(mark);mark.visible=false;
const rings=[62,46].map(r=>{const o=new T.Mesh(new T.TorusGeometry(r,1.1,8,96),gm2);mark.add(o);return o});
const gem=new T.Mesh(new T.OctahedronGeometry(9),gm2);gem.scale.y=1.8;mark.add(gem);
const path=lights(new Array(42).fill(0),[].concat(...new Array(14).fill([1,.65,.2])),12);path.visible=false;
const TY=[140,160,180,95,40,400],wp=$('wp'),pv=new V(),dir=new V();let target=null,pick=null;
function cycle(){const o=Q.filter(q=>!q.done);pick=o[(o.indexOf(target)+1)%o.length]}wp.onclick=cycle;
function guide(){const open=Q.filter(q=>!q.done),far=q=>M.hypot(q.x-P.x,q.z-P.z);
if(!open.length){mark.visible=path.visible=false;wp.hidden=true;return}
target=pick&&!pick.done?pick:open.reduce((a,q)=>far(q)<far(a)?q:a);
const i=Q.indexOf(target),y=TY[i],br=i==4;mark.visible=path.visible=true;mark.position.set(target.x,y,target.z);mark.scale.setScalar(br?.5:1);
rings[0].rotation.set(0,br?0:t*.8,0);rings[1].rotation.set(br?0:t*1.3,0,0);gem.visible=!br;gem.rotation.y=t*2;gem.position.y=45+M.sin(t*2)*6;
Q.forEach(q=>q.beam.visible=q==target);
dir.set(target.x,y,target.z).sub(P);const len=dir.length();dir.normalize();const a=path.geometry.attributes.position;
for(let k=0;k<14;k++){const d=M.min(len,35+(k*28+t*70)%392);a.setXYZ(k,P.x+dir.x*d,P.y+dir.y*d,P.z+dir.z*d)}a.needsUpdate=true;
cam.updateMatrixWorld();pv.set(target.x,y+(br?40:72),target.z).applyMatrix4(cam.matrixWorldInverse);const back=pv.z>0;pv.applyMatrix4(cam.projectionMatrix);
let x=pv.x*(back?-1:1),u=pv.y*(back?-1:1);const m=M.max(M.abs(x)/.82,M.abs(u)/.7),edge=back||m>1;if(edge){x/=m;u/=m}
wp.style.left=(x+1)*50+'%';wp.style.top=(1-u)*50+'%';wp.style.transform=`translate(-50%,${edge?-50:-100}%)`;wp.firstChild.style.transform=`rotate(${edge?M.atan2(x,u):M.PI}rad)`;
wp.lastChild.textContent=target.label+'\n'+(far(target)|0)+' m'}
const details=[];S.traverse(o=>{if(o.userData.detail)details.push(o)});
{const p=[],c=[];for(let x=-2500;x<2500;x+=21)for(let z=-2500;z<1300;z+=21){const d=dist(x,z);if(d>2&&d<18){p.push(x,H(x,z)+5,z);c.push(1,.68,.3)}}lights(p,c,8)}
const arch=tex(64,g=>{g.fillStyle='#fff';g.fillRect(0,0,64,64);g.fillStyle='#4a4250';g.beginPath();g.arc(32,26,11,M.PI,0);g.lineTo(43,50);g.lineTo(21,50);g.fill()});
arch.wrapS=arch.wrapT=T.RepeatWrapping;arch.repeat.set(16,1);arch.encoding=T.sRGBEncoding;
S.traverse(o=>{const q=o.geometry&&o.geometry.parameters;if(q&&q.radiusTop>=14&&(o.material==stone||o.material==pink)){o.material=o.material.clone();o.material.map=arch}});
const fade=tex(64,g=>{const r=g.createLinearGradient(0,0,0,64);r.addColorStop(0,'#000');r.addColorStop(1,'#fff');g.fillStyle=r;g.fillRect(0,0,64,64)});
Q.forEach(q=>{q.beam.material.map=fade;q.beam.material.opacity=.22});
const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:C(0xffa020),blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.45}));halo.scale.set(140,140,1);mark.add(halo);
const TL=22,trails=wings.map(([a,b,s])=>{const g=new T.BufferGeometry(),p=new Float32Array(TL*6),c=new Float32Array(TL*6),ix=[];for(let i=0;i<TL;i++){const k=(1-i/TL)**2*.55;c.set([k,k*.4,k*.06,k,k*.4,k*.06],i*6);if(i<TL-1){const j=i*2;ix.push(j,j+1,j+2,j+1,j+3,j+2)}}
g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setIndex(ix);const o=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));o.frustumCulled=false;S.add(o);return{b,s,p,g,live:false}});
const w0=new V(),w1=new V();
function trail(){for(const r of trails){r.b.localToWorld(w0.set(r.s*6,0,2));r.b.localToWorld(w1.set(r.s*5,0,2));
if(!r.live||w0.distanceTo(tmp.fromArray(r.p))>60){for(let i=0;i<TL*2;i++)w0.toArray(r.p,i*3);r.live=true}
r.p.copyWithin(6,0);w0.toArray(r.p,0);w1.toArray(r.p,3);r.g.attributes.position.needsUpdate=true}}
let last=0;
const loop=now=>{const dt=cl((now-last)/1000||.016,0,.05);last=now;
if(mode=='play')step(dt);else{if(mode=='intro')intro(dt);else{t+=dt;const a=t*.03+2.2;cam.position.set(M.sin(a)*1100,340,M.cos(a)*1100);cam.lookAt(look.set(0,40,-150));env(look)}if(mode!='play')fxStep(dt)}for(const o of details)o.visible=cam.position.distanceTo(o.geometry.boundingSphere.center)<800+o.geometry.boundingSphere.radius;R.render(S,cam)};R.setAnimationLoop(loop);
