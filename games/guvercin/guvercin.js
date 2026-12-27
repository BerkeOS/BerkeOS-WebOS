
const T=THREE,$=i=>document.getElementById(i),R=(a,b)=>a+Math.random()*(b-a),PRE='guvercinavi3d-',COL=[0xff4d40,0x2fb0ff,0xffd23f,0x4ee07e],AX=8,AZ=10;
const ren=new T.WebGLRenderer({antialias:true,alpha:true});ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.15;document.body.prepend(ren.domElement);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.1,300);sc.fog=new T.Fog(0xf2a273,24,100);
const hemi=new T.HemisphereLight(0xbfc4ff,0x8a4a3a,.75);sc.add(hemi);
const sun=new T.DirectionalLight(0xffc98a,1.05);sun.position.set(12,14,6);sun.castShadow=true;sun.shadow.normalBias=.03;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14});sc.add(sun);
function resize(){ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?80:65;cam.updateProjectionMatrix()}onresize=resize;resize();

const mat=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.8},o));
function mesh(geo,m,x=0,y=0,z=0,par=sc){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;par.add(o);return o}
const box=(w,h,d)=>new T.BoxGeometry(w,h,d),ball=r=>new T.SphereGeometry(r,16,12),cyl=(a,b,h,n=12)=>new T.CylinderGeometry(a,b,h,n);
function tex(draw,rx,ry){const c=document.createElement('canvas');c.width=c.height=512;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=ren.capabilities.getMaxAnisotropy();return t}
const fill=(x,c,a=0,b=0,w=512,h=512)=>{x.fillStyle=c;x.fillRect(a,b,w,h)},speck=(x,n)=>{for(let i=0;i<n;i++)fill(x,i%2?'#ffffff16':'#00000020',R(0,512),R(0,512),R(1,4),R(1,4))};
const grad=(x,st)=>{const q=x.createLinearGradient(0,0,0,512);st.forEach((c,i)=>q.addColorStop(i/(st.length-1),c));fill(x,q)};
const tiles=tex(x=>{fill(x,'#6e5254');for(let i=0;i<8;i++)for(let j=0;j<8;j++)fill(x,`hsl(${R(12,24)},${R(20,30)}%,${R(43,50)}%)`,i*64+1,j*64+1,62,62);for(let i=0;i<30;i++){const a=R(40,470),b=R(40,470),r=R(12,40),q=x.createRadialGradient(a,b,0,a,b,r);q.addColorStop(0,'#2b1a2238');q.addColorStop(1,'#2b1a2200');fill(x,q,a-r,b-r,r*2,r*2)}speck(x,9000)},4,5);
const wins=tex(x=>{fill(x,'#8a6680');speck(x,2500);for(let i=24;i<512;i+=96)for(let j=20;j<512;j+=96){const on=Math.random()<.35;fill(x,'#e8c9a8',i-5,j-5,58,72);fill(x,on?'#ffd27a':'#342c5c',i,j,48,62);fill(x,on?'#fff0b8':'#5a5590',i,j,48,22);fill(x,'#e8c9a8',i+22,j,4,62)}},1,1);
const block=(w,h,d)=>{const g=box(w,h,d),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*Math.round(i<8?d:w)/5,u.getY(i)*Math.round(h)/5.5);return g};
const plaster=tex(x=>{fill(x,'#e0b08e');speck(x,7000)},4,1);
const sky=tex(x=>{const q=x.createLinearGradient(0,0,0,512);[[0,'#17153f'],[.26,'#2f3272'],[.37,'#6b4b93'],[.43,'#c8628a'],[.47,'#ff8f62'],[.5,'#ffd08a'],[1,'#f2a273']].forEach(v=>q.addColorStop(v[0],v[1]));fill(x,q);
const puff=(a,b,rx,ry,c,o)=>{for(const d of[-512,0,512]){x.save();x.translate(a+d,b);x.scale(rx,ry);const r=x.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,`rgba(${c},${o})`);r.addColorStop(1,`rgba(${c},0)`);x.fillStyle=r;x.fillRect(-1,-1,2,2);x.restore()}};
for(let i=0;i<24;i++){const a=R(0,512),b=R(182,234);for(let j=0;j<8;j++){const u=a+R(-18,18),w=b+R(-4,3);puff(u,w+2,R(5,13),R(3,6),'112,62,128',.5);puff(u,w,R(4,10),R(2,5),'255,205,170',.45)}}},1,1);
const skyM=new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false,toneMapped:false});sc.add(new T.Mesh(new T.SphereGeometry(150,32,24),skyM));
{const t=tex(x=>{const r=x.createRadialGradient(256,256,0,256,256,256);[[0,'#fffbe0'],[.13,'#ffe7a0'],[.17,'#ffd58077'],[1,'#ffb06000']].forEach(v=>r.addColorStop(v[0],v[1]));fill(x,r)},1,1),m=new T.Sprite(new T.SpriteMaterial({map:t,fog:false,depthWrite:false}));m.position.set(35,13,-110);m.scale.set(50,50,1);sc.add(m);sc.userData.sun=m}
const n0=sc.children.length;
mesh(box(AX*2+1,1,AZ*2+1),mat(0xffffff,{map:tiles}),0,-.5,0);
mesh(block(AX*2+1,20,AZ*2+1),mat(0xffffff,{map:wins}),0,-11,0);
const bricks=tex(x=>{fill(x,'#d9b8a0');for(let j=0;j<16;j++)for(let i=-1;i<8;i++)fill(x,`hsl(${R(4,14)},${R(40,52)}%,${R(36,45)}%)`,i*64+(j%2)*32+2,j*32+2,60,28);speck(x,4000)},1,1),
planks=tex(x=>{for(let i=0;i<6;i++){fill(x,`hsl(28,${R(40,52)}%,${R(34,44)}%)`,0,i*86,512,82);fill(x,'#2a160c',0,i*86+82,512,4)}speck(x,3000)},1,1),
grill=tex(x=>{fill(x,'#b9c0cc');for(let i=48;i<460;i+=34)fill(x,'#4b5263',48,i,416,14);speck(x,2000)},1,1),vent=mat(0xffffff,{map:grill}),cap=mat(0xb98a78,{map:plaster});
const stone=mat(0xffffff,{map:plaster}),brick=mat(0xffffff,{map:bricks}),metal=mat(0x8796ad,{metalness:.5,roughness:.4}),dark=mat(0x4a3560),wood=mat(0xffffff,{map:planks});
for(const s of[-1,1]){mesh(rbox(.5,.4,AZ*2+1),stone,s*(AX+.5),.2,0);mesh(rbox(.62,.08,AZ*2+1),cap,s*(AX+.5),.44,0);mesh(rbox(AX*2+1.5,.4,.5),stone,0,.2,s*(AZ+.5));mesh(rbox(AX*2+1.62,.08,.62),cap,0,.44,s*(AZ+.5))}
for(const[x,z]of[[-7,-9],[7,-6]]){mesh(rbox(1,2.2,1),brick,x,1.1,z);mesh(rbox(1.3,.25,1.3),stone,x,2.3,z);for(const i of[-.22,.22])mesh(cyl(.13,.16,.45,14),cap,x+i,2.62,z)}
mesh(cyl(1.2,1.2,1.8,24),metal,6,2.1,-9);mesh(cyl(0,1.35,.7,24),dark,6,3.35,-9);for(const i of[-.7,.7])mesh(box(.15,1.2,.15),dark,6+i,.6,-9);
mesh(rbox(1.6,.8,1),vent,-6.8,.4,6);
for(const[x,z,h]of[[2,-9,.6],[2.7,-9.1,.4],[6.8,7,.5]])mesh(rbox(.6,h,.6),wood,x,h/2,z);
for(const[x,z]of[[7.3,2],[-7.3,-3]]){mesh(cyl(.05,.05,1.05),metal,x,.52,z);mesh(new T.SphereGeometry(.7,20,10,0,6.3,0,.9),mat(0xe9e4dc,{side:T.DoubleSide}),x,1.5,z-.52).rotation.x=2.3}
const POTS=[[-7.5,-6],[-7.5,-.5],[-7.5,9.4],[7.5,4.5],[7.5,-3.8],[7.4,9.4],[3.5,9.5],[1.8,9.5]],terra=mat(0xc8694a),leaf=[0x4f8a5b,0x6fa35a,0x3d7a68].map(c=>mat(c));
for(const[x,z]of POTS){mesh(cyl(.25,.17,.36,16),terra,x,.18,z);mesh(cyl(.29,.29,.07,16),terra,x,.37,z);for(let i=0;i<9;i++)mesh(ball(R(.1,.17)),leaf[i%3],x+R(-.17,.17),R(.45,.75),z+R(-.17,.17)).scale.y=R(.7,1.4)}
const bulb=new T.MeshBasicMaterial({color:0xffe6a0}),wire=new T.LineBasicMaterial({color:0x2b1e3f});
for(const[ax,az,bx,bz]of[[-8.4,-10.4,8.4,-10.4],[-8.4,-10.4,-8.4,10.4],[8.4,-10.4,8.4,10.4]]){for(const[x,z]of[[ax,az],[bx,bz]])mesh(cyl(.04,.06,2.8),dark,x,1.4,z);const q=[];for(let i=0;i<=24;i++){const t=i/24,p=new T.Vector3(ax+(bx-ax)*t,2.8-Math.sin(t*3.14)*.6,az+(bz-az)*t);q.push(p);if(i%2)mesh(ball(.07),bulb,p.x,p.y-.08,p.z).castShadow=false}sc.add(new T.Line(new T.BufferGeometry().setFromPoints(q),wire))}
const cloths=[];for(const x of[-6,-.8])mesh(cyl(.05,.05,2.1),dark,x,1.05,8.5);mesh(box(5.2,.02,.02),dark,-3.4,2.07,8.5);
[0xf4f0e8,0x2fa4a0,0xffd23f,0xd94f6b].forEach((c,i)=>{const g=new T.Group();g.position.set(-5.2+i*1.2,2.05,8.5);sc.add(g);mesh(box(.85,.8,.03),mat(c),0,-.4,0,g);cloths.push(g)});
const cg=box(.035,.02,.05),crumb=mat(0xffdf8a);
const tints=[0xffffff,0xffc4a0,0xc4ccff,0xffe2ad,0xe8b8c8].map(c=>mat(c,{map:wins}));
for(let i=0;i<100;i++){const k=i%3,a=i*2.399,r=17+k*13+R(0,8),w=R(3,6),d=R(3,6),top=R(-7,-1)+k*3,h=top+20,x=Math.cos(a)*r,z=Math.sin(a)*r;
 if(Math.abs(x+5)<10&&z<-22&&z>-40)continue;
 const put=(g,m,y,dx=0)=>{mesh(g,m,x+dx,y,z).castShadow=false};
 put(block(w,h,d),tints[i%5],top-h/2);put(box(w+.3,.35,d+.3),i%2?brick:dark,top+.15);
 if(i%3==0)put(cyl(.6,.6,1),metal,top+.9,w*.2);
 if(i%4==1){put(box(.06,2,.06),dark,top+1.3);put(box(.9,.05,.05),dark,top+2)}
 if(i%4==2)put(cyl(0,.75,1.6,4).rotateY(.785).scale(w,1,d),i%2?dark:brick,top+1.1)}
for(const[g,m,y]of[[cyl(2.2,2.6,23,24),stone,-6.5],[cyl(2.7,2.7,.5,24),brick,5.2],[cyl(1.8,1.8,2,24),stone,6.4],[cyl(0,2.3,4,24),dark,9.4]])mesh(g,m,19,y,-29).castShadow=false;
mesh(new T.PlaneGeometry(400,400).rotateX(-Math.PI/2),mat(0x7a5268),0,-20,0);
mesh(new T.PlaneGeometry(150,400).rotateX(-Math.PI/2),mat(0x56689a,{metalness:.35,roughness:.25}),135,-19.8,0);
mesh(rbox(2.4,2,1.6),stone,-2.6,1,-9.2);mesh(rbox(2.7,.2,1.9),brick,-2.6,2.1,-9.2);mesh(rbox(.7,1.4,.06),wood,-2.6,.7,-8.37);
for(const[x,z]of[[-7.2,2.5],[7.2,-1.5]]){mesh(rbox(1,.25,1.1),metal,x,.12,z);mesh(cyl(.28,.34,.4,20),metal,x,.45,z);mesh(ball(.42),metal,x,.78,z).scale.y=.7;for(let i=0;i<10;i++){const f=mesh(new T.TorusGeometry(.43,.018,6,16,3.14),dark,x,.78,z);f.rotation.y=i*.314;f.scale.y=.7}}

const arch=tex(x=>{fill(x,'#ead3b4');speck(x,5000);for(let i=0;i<4;i++){const a=40+i*128;x.fillStyle='#b08868';x.beginPath();x.arc(a+24,230,36,Math.PI,0);x.fill();x.fillRect(a-12,230,72,190);x.fillStyle='#4a3a66';x.beginPath();x.arc(a+24,230,26,Math.PI,0);x.fill();x.fillRect(a-2,230,52,180)}fill(x,'#b08868',0,50,512,22)},1,1),
lead=tex(x=>{fill(x,'#8b97ac');for(let i=0;i<512;i+=32)fill(x,'#5d687e',i,0,4,512);speck(x,3000)},1,1);
const mq=new T.Group();mq.position.set(-5,-3,-30);sc.add(mq);
const wall=mat(0xffffff,{map:arch}),roof=mat(0xffffff,{map:lead,roughness:.75}),gold=mat(0xffc94a,{emissive:0x6a4400}),ivory=mat(0xf0dcc0,{map:plaster});
const dome=(r,x,y,z)=>{mesh(new T.SphereGeometry(r,32,16,0,6.29,0,1.57),roof,x,y,z,mq);mesh(cyl(r*1.03,r*1.03,.2,32),ivory,x,y,z,mq);mesh(cyl(.03,.06,r*.4),gold,x,y+r*1.18,z,mq);mesh(ball(r*.07+.05),gold,x,y+r*1.4,z,mq)};
mesh(box(10,16,8),ivory,0,-9,0,mq);mesh(box(10,4,8),wall,0,1,0,mq);mesh(box(10.5,.35,8.5),ivory,0,3.1,0,mq);
mesh(cyl(3.6,3.6,1.3,16),wall,0,3.9,0,mq);dome(3.5,0,4.55,0);dome(1.9,0,3.2,3.4);
for(const x of[-3.9,3.9])for(const z of[-2.9,2.9])dome(1,x,3.4,z);
for(const x of[-6.4,6.4]){mesh(cyl(.36,.46,29,16),ivory,x,-2.5,2,mq);for(const y of[5.5,9]){mesh(cyl(.8,.42,.55,16),ivory,x,y,2,mq);mesh(cyl(.78,.78,.3,16),cap,x,y+.4,2,mq)}mesh(cyl(0,.5,3.2,16),roof,x,13.5,2,mq);mesh(ball(.14),gold,x,15.2,2,mq)}

const gR=new T.Group();sc.children.slice(n0).forEach(o=>gR.add(o));sc.add(gR);
let G,cur;const A=(g,m,x,y,z)=>mesh(g,m,x,y,z,G),ico=r=>new T.IcosahedronGeometry(r,2),
lamp=(x,z)=>{A(cyl(.06,.11,2.8,12),dark,x,1.4,z);A(ball(.2),bulb,x,2.95,z).castShadow=false;A(cyl(0,.3,.2,16),dark,x,3.2,z)},
skyTex=(cols,stars,clouds)=>tex(x=>{x.canvas.width=x.canvas.height=2048;x.scale(4,4);grad(x,cols);for(let i=0;i<stars;i++){const r=R(.25,.6);fill(x,'#fff',R(0,512),R(0,245),r,r*1.6)}
 for(let i=0;i<clouds;i++){const a=R(50,460),b=R(140,225);for(let j=0;j<8;j++){const u=a+R(-24,24),w=b+R(-5,5),r=R(7,17),q=x.createRadialGradient(u,w,0,u,w,r);q.addColorStop(0,'#ffffffcc');q.addColorStop(1,'#ffffff00');fill(x,q,u-r,w-r,r*2,r*2)}}},1,1);
function park(){G=new T.Group();sc.add(G);
 const faces=[18,40,200,350,95].map(h=>mat(0xffffff,{map:tex(x=>{fill(x,`hsl(${h},35%,66%)`);speck(x,4000);for(let j=0;j<5;j++)for(let i=0;i<4;i++){const u=i*128+34,v=j*100+16;fill(x,'#fff6e8',u-6,v-6,72,74);fill(x,'#35506e',u,v,60,62);fill(x,'#9fc4dd',u,v,60,20);fill(x,'#fff6e8',u+28,v,4,62);fill(x,`hsl(${h+170},35%,36%)`,u-20,v-4,12,68);fill(x,'#5b4a3e',u-14,v+68,88,9)}},1,1)}));
 const grass=tex(x=>{fill(x,'#5c9c4a');for(let i=0;i<9000;i++)fill(x,`hsl(${R(85,120)},${R(35,55)}%,${R(30,52)}%)`,R(0,512),R(0,512),2,R(3,8))},24,24),
 cobble=tex(x=>{fill(x,'#5e564e');for(let j=0;j<8;j++)for(let i=-1;i<8;i++)fill(x,`hsl(28,${R(9,17)}%,${R(43,53)}%)`,i*64+(j%2)*32+2,j*64+2,60,60);speck(x,6000)},6,8),
 water=mat(0x6fd0e8,{roughness:.1,metalness:.3,transparent:true,opacity:.85}),trunk=mat(0x7a4f35,{map:planks}),fl=[0xff5d73,0xffd23f,0xffffff,0xb56cff].map(c=>mat(c));
 A(new T.PlaneGeometry(300,300).rotateX(-1.5708),mat(0xffffff,{map:grass}),0,-.02,0);A(new T.PlaneGeometry(17,21).rotateX(-1.5708),mat(0xffffff,{map:cobble}),0,0,0);
 A(cyl(1.7,1.85,.45,40),stone,0,.22,0);A(new T.TorusGeometry(1.7,.13,12,48).rotateX(1.5708),ivory,0,.48,0);A(cyl(1.6,1.6,.02,40),water,0,.47,0);
 A(cyl(.22,.36,1.3,20),ivory,0,1,0);A(cyl(.9,.3,.26,32),ivory,0,1.65,0);A(cyl(.8,.8,.03,32),water,0,1.79,0);A(cyl(.1,.14,.6,16),ivory,0,2,0);A(ball(.17),gold,0,2.38,0);
 const jets=[];for(let i=0;i<72;i++)jets.push(A(ball(.035),water,0,0,0));
 for(const s of[-1,1]){A(rbox(.5,.45,21.6),leaf[2],s*8.65,.22,0);A(rbox(17,.45,.5),leaf[2],0,.22,s*10.65)}
 for(let i=0;i<120;i++)A(ball(R(.05,.09)),fl[i%4],(i%2?1:-1)*R(8.45,8.85),R(.44,.52),R(-10,10));
 const TR=[[-6,-6.5],[6,-6.5],[-6,6.5],[6,6.5],[-12,-3],[12,2],[-12,9],[12,-10],[-4,-14],[5,14]];
 for(const[x,z]of TR)A(cyl(.13,.24,3,10),trunk,x,1.5,z);
 for(const col of[0x3f7d3a,0x5c9a45,0x86b552]){const im=new T.InstancedMesh(new T.IcosahedronGeometry(.24,0),mat(col),TR.length*90),o=new T.Object3D();let k=0;for(const[x,z]of TR)for(let i=0;i<90;i++){const a=R(0,6.3),u=R(-1,1),r=Math.sqrt(1-u*u)*R(.7,1.5);o.position.set(x+Math.cos(a)*r,3.5+u*R(.7,1.1),z+Math.sin(a)*r);o.rotation.set(R(0,3),R(0,3),0);o.updateMatrix();im.setMatrixAt(k++,o.matrix)}im.castShadow=true;G.add(im)}
 for(const[x,z,ry]of[[-7.4,0,1.5708],[7.4,0,-1.5708],[0,-9.3,0],[0,9.3,3.1416]]){const b=new T.Group();b.position.set(x,0,z);b.rotation.y=ry;G.add(b);
  for(let i=0;i<3;i++){mesh(rbox(1.8,.07,.16),wood,0,.45,-.18+i*.19,b);mesh(rbox(1.8,.13,.06),wood,0,.65+i*.17,-.32,b)}
  for(const s of[-.8,.8]){mesh(rbox(.08,.45,.55),dark,s,.22,0,b);mesh(rbox(.08,.65,.08),dark,s,.75,-.34,b)}}
 for(const x of[-7.6,7.6])for(const z of[-9.4,9.4])lamp(x,z);
 for(let i=0;i<24;i++){const a=i/24*6.283,r=R(27,35),w=R(4,6),h=R(6,13),x=Math.cos(a)*r,z=Math.sin(a)*r;A(block(w,h,w),faces[i%5],x,h/2,z);A(cyl(0,.75,2,4).rotateY(.785).scale(w,1,w),brick,x,h+1,z)}
 return{g:G,sky:skyTex(['#2f7fd8','#72b7ee','#d6f0ff','#9ccf8a','#6a9a55'],0,14),fog:0xc4e4f4,h:0xdff0ff,hi:.75,s:0xfff2d8,si:1,disc:0xffffff,
  ob:[[0,0,1.5,1.5,1],...[[-6,-6.5],[6,-6.5],[-6,6.5],[6,6.5]].map(p=>[...p,.25,.25,0]),[-7.4,0,.35,.9,0],[7.4,0,.35,.9,0],[0,-9.3,.9,.35,0],[0,9.3,.9,.35,0]],
  tick:t=>jets.forEach((d,i)=>{const k=(t/1100+i/72*5)%1,a=i%12*.5236,r=.1+k*1.15;d.position.set(Math.cos(a)*r,2.4+k*1.1-k*k*3,Math.sin(a)*r)})}}
function pier(){G=new T.Group();sc.add(G);
 const dk=tex(x=>{for(let i=0;i<8;i++){fill(x,`hsl(26,${R(30,42)}%,${R(32,44)}%)`,0,i*64,512,64);fill(x,'#1c1009',0,i*64,512,3);for(let k=0;k<14;k++)fill(x,'#00000030',R(0,450),i*64+R(6,58),R(30,130),1.5);const e=R(40,470);fill(x,'#1c1009',e,i*64,3,64);for(const d of[-11,11])fill(x,'#2a2a30',e+d,i*64+30,5,5)}speck(x,5000)},3,4);
 const rope=mat(0xd8b57a),red=mat(0xd9413f),white=mat(0xf4f0e8),sea=new T.PlaneGeometry(300,300,60,60).rotateX(-1.5708);
 A(rbox(17.4,.5,21.4),mat(0xc9ad90,{map:dk}),0,-.25,0);for(const x of[-8,0,8])for(let z=-10;z<=10;z+=5)A(cyl(.3,.3,3,10),wood,x,-1.9,z);
 A(sea,mat(0x1f5a86,{metalness:.55,roughness:.22}),0,-2,0).castShadow=false;
 for(const s of[-1,1])for(let z=-10;z<=10;z+=4){A(cyl(.16,.21,.8,16),dark,s*8.4,.4,z);A(ball(.19),gold,s*8.4,.83,z);if(z<10)A(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(s*8.4,.7,z),new T.Vector3(s*8.4,.2,z+2),new T.Vector3(s*8.4,.7,z+4)),16,.045,6),rope,0,0,0)}
 const keg=new T.LatheGeometry([[0,0],[.36,0],[.46,.25],[.48,.5],[.46,.75],[.36,1],[0,1]].map(p=>new T.Vector2(...p)),20),K=[[-6.8,-7],[-5.8,-7.5],[6.8,3],[6.6,-8],[-6.6,4],[3,7]];
 for(const[x,z]of K){A(keg,wood,x,0,z);for(const y of[.15,.85])A(new T.TorusGeometry(.43,.03,6,24).rotateX(1.5708),dark,x,y,z)}
 A(rbox(3,1.8,2),mat(0x2fa4a0,{map:planks}),-2,.9,-9);A(cyl(0,.75,1,4).rotateY(.785).scale(3.4,1,2.4),brick,-2,2.3,-9);A(rbox(.8,1.3,.08),wood,-2,.65,-7.96);A(rbox(.5,.4,.06),bulb,-1,1.1,-7.98);
 for(const x of[-7.7,7.7])for(const z of[-9.6,9.6])lamp(x,z);
 for(const z of[-5,5]){const l=new T.PointLight(0xffb45a,1.1,13);l.position.set(0,3,z);G.add(l)}
 for(let i=0;i<22;i++){const a=3.4+i*.12,r=R(52,62),h=R(4,13),x=Math.cos(a)*r,z=Math.sin(a)*r;A(block(4,h,4),tints[i%5],x,h/2-2,z).castShadow=false}
 for(const x of[-7.7,7.7])for(let i=1;i<28;i++){const k=i/28;A(ball(.06),bulb,x,2.85-Math.sin(k*3.14)*.7,-9.6+19.2*k).castShadow=false}
 A(ico(4),dark,20,-3,-28);for(let i=0;i<6;i++)A(cyl(1.6-i*.15,1.75-i*.15,2.4,24),i%2?white:red,20,i*2.4,-28);A(ball(1),bulb,20,14,-28);A(cyl(0,1.3,1,20),red,20,15.3,-28);
 const beam=new T.Group();beam.position.set(20,14,-28);G.add(beam);mesh(new T.CylinderGeometry(.2,2.5,24,20,1,true).rotateZ(1.5708).translate(12,0,0),new T.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide}),0,0,0,beam).castShadow=false;
 const boats=[[-16,-8],[15,9],[-11,19]].map(([x,z],i)=>{const b=new T.Group();b.position.set(x,-1.6,z);G.add(b);mesh(new T.SphereGeometry(1,20,10,0,6.3,1.57,1.58).scale(1.3,1,3),mat([0xd94f6b,0xffd23f,0xf4f0e8][i],{side:T.DoubleSide}),0,.3,0,b);mesh(cyl(1,1,.06,24).scale(1.2,1,2.8),wood,0,.27,0,b);mesh(cyl(.05,.07,3.4,8),dark,0,2,0,b);mesh(cyl(0,1,2.6,3).scale(.06,1,1.3),white,0,2.2,.6,b);return b});
 return{g:G,sky:skyTex(['#050a24','#141f4f','#4a4a82','#1b2c52','#0b1830'],600,0),fog:0x2c3666,h:0x9fb0ff,hi:.7,s:0xa8c0ff,si:.7,disc:0x9fc0ff,
  ob:[[-2,-9,1.5,1,1],...K.map(p=>[...p,.48,.48,0])],
  tick:t=>{const p=sea.attributes.position,q=t/900;for(let i=0;i<p.count;i++)p.setY(i,Math.sin(p.getX(i)*.45+q)*.2+Math.cos(p.getZ(i)*.55+q*1.3)*.15);p.needsUpdate=true;sea.computeVertexNormals();beam.rotation.y=t/1400;boats.forEach((b,i)=>{b.position.y=-1.6+Math.sin(q+i*2)*.18;b.rotation.z=Math.sin(q*.8+i)*.07})}}}
const border=(g,m,y)=>{for(let z=-10.5;z<=10.5;z+=1.2)for(const x of[-8.8,8.8])A(g,m,x,y,z);for(let x=-7.5;x<=7.5;x+=1.2)for(const z of[-10.8,10.8])A(g,m,x,y,z)},
ground=m=>A(new T.PlaneGeometry(300,300).rotateX(-1.5708),m,0,0,0).castShadow=false;
function kapa(){G=new T.Group();sc.add(G);
 const sand=mat(0xffffff,{map:tex(x=>{fill(x,'#c4946a');speck(x,14000);for(let i=0;i<80;i++)fill(x,'#9f714c',R(0,500),R(0,500),R(4,11),R(2,6))},24,24)}),
 rock=mat(0xffffff,{map:tex(x=>{grad(x,['#8a5a48','#e8c49c','#c98f68','#efd5ae','#d3a175']);speck(x,9000)},1,1)}),
 chim=new T.LatheGeometry([[1.3,0],[1,1],[.72,2.5],[.45,3.5],[.68,3.65],[.34,4.5],[0,5]].map(p=>new T.Vector2(...p)),14),IN=[[-5,-5.5],[5,-5],[-5,5],[5.2,5.5]];
 ground(sand);border(ico(.36),rock,.12);
 for(const[x,z]of IN)A(chim,rock,x,0,z).scale.setScalar(.55);
 for(let i=0;i<46;i++){const a=i*2.399,r=R(13,44),k=R(.6,2.1);A(chim,rock,Math.cos(a)*r,0,Math.sin(a)*r).scale.set(k,k*R(.8,1.4),k)}
 const skin=[['#e8453c','#ffe9b0'],['#2f7fd8','#ffd23f'],['#7b3fa0','#ff9f5a']].map(([a,b])=>mat(0xffffff,{map:tex(x=>{for(let i=0;i<16;i++)fill(x,i%2?a:b,i*32,0,32,512);fill(x,b,0,270,512,36)},1,1),roughness:.55}));
 const bl=Array.from({length:11},(_,i)=>{const b=new T.Group(),a=i*.58,r=R(20,48),y=R(8,19),m=skin[i%3];b.position.set(Math.cos(a)*r,y,Math.sin(a)*r);b.userData.y=y;G.add(b);mesh(ball(2),m,0,0,0,b).scale.y=1.12;mesh(cyl(1.55,.45,1.5,24),m,0,-2.05,0,b);mesh(rbox(.75,.55,.75),wood,0,-3.6,0,b);for(const d of[-.3,.3])mesh(cyl(.02,.02,.9),dark,d,-3,0,b);return b});
 return{g:G,sky:skyTex(['#3d55a8','#a98ac9','#ffd2a0','#d9a87a','#b07f58'],0,10),fog:0xeabfa0,h:0xffdccc,hi:.6,s:0xffbd80,si:1.15,disc:0xfff0c0,
  ob:IN.map(p=>[...p,.7,.7,1]),tick:t=>bl.forEach((b,i)=>b.position.y=b.userData.y+Math.sin(t/1500+i)*.8)}}
function snow(){G=new T.Group();sc.add(G);
 const white=mat(0xf4f8ff,{map:tex(x=>{fill(x,'#e4ecf8');speck(x,9000)},20,20)}),pine=mat(0x2f5d4a),carrot=mat(0xff8a2a),IN=[[-5,-5],[5,5]];
 ground(white);border(ball(.5),white,-.05);
 for(let i=0;i<60;i++){const a=i*2.399,r=R(13,36),x=Math.cos(a)*r,z=Math.sin(a)*r,k=R(.8,1.6);A(cyl(.18,.25,1),wood,x,.5,z);for(let j=0;j<3;j++){A(cyl(0,(1.35-j*.3)*k,1.4*k,10),pine,x,.9+(.6+j*.75)*k,z);A(cyl(0,(.6-j*.12)*k,.55*k,10),white,x,.95+(1.05+j*.75)*k,z)}}
 for(const[x,z]of[[-12,-5],[12,4],[-3,-15],[5,15]]){const c=new T.Group();c.position.set(x,0,z);c.rotation.y=Math.atan2(-x,-z);G.add(c);mesh(rbox(4,2.4,3),brick,0,1.2,0,c);mesh(cyl(0,.75,1.5,4).rotateY(.785).scale(4.6,1,3.6),white,0,3.1,0,c);mesh(rbox(.8,1.4,.1),wood,0,.7,1.5,c);for(const d of[-1.3,1.3])mesh(rbox(.75,.7,.08),bulb,d,1.4,1.5,c);mesh(rbox(.45,1.2,.45),dark,1,3.2,0,c)}
 for(const[x,z]of IN){A(ball(.55),white,x,.45,z);A(ball(.38),white,x,1.18,z);A(ball(.25),white,x,1.7,z);A(cyl(0,.06,.35),carrot,x,1.7,z+.35).rotation.x=1.57;A(cyl(.18,.18,.3),dark,x,2,z);A(new T.TorusGeometry(.27,.06,8,24).rotateX(1.57),carrot,x,1.48,z)}
 for(const x of[-7.6,7.6])for(const z of[-9.4,9.4])lamp(x,z);
 const fl=fall(0xffffff,.07,600);G.add(fl);
 return{g:G,sky:skyTex(['#14244c','#46639c','#b9cde8','#dfe8f5','#dfe8f5'],220,6),fog:0xb4c8e4,h:0xbcd4ff,hi:.6,s:0xdde8ff,si:.7,disc:0xe8f0ff,
  ob:IN.map(p=>[...p,.5,.5,0]),tick:t=>fl.position.y=-(t/900%8)}}
function fall(col,size,n){const a=[];for(let i=0;i<n;i++){const x=R(-11,11),y=R(0,8),z=R(-13,13);a.push(new T.Vector3(x,y,z),new T.Vector3(x,y+8,z))}return new T.Points(new T.BufferGeometry().setFromPoints(a),new T.PointsMaterial({color:col,size}))}
const MAPS=[{g:gR,sky,fog:0xf2a273,h:0xbfc4ff,hi:.75,s:0xffc98a,si:1.05,disc:0xffffff},park(),pier(),kapa(),snow()];
function setMap(i){cur=MAPS[i];MAPS.forEach(o=>o.g.visible=o==cur);skyM.map=cur.sky;sc.fog.color.set(cur.fog);hemi.color.set(cur.h);hemi.intensity=cur.hi;sun.color.set(cur.s);sun.intensity=cur.si;sc.userData.sun.material.color.set(cur.disc);OB.length=0;OB.push(...cur.ob)}
MAPS.forEach((m,i)=>m.g.visible=!i);
const bodyT=tex(x=>{grad(x,['#59647f','#b4bfd4','#95a2bc','#7d89a5','#30364a']);x.strokeStyle='#2b314540';x.lineWidth=3;for(let j=60;j<512;j+=22)for(let i=j%44?12:0;i<520;i+=24){x.beginPath();x.arc(i,j,12,0,3.14);x.stroke()}},1,1),
neckT=tex(x=>{grad(x,['#6d7894','#2f9c80','#8d52ad','#76829e']);speck(x,3000)},1,1),
wingT=tex(x=>{grad(x,['#9aa6c0','#8591ac','#5d677f']);for(const i of[317,362,410,455])fill(x,'#2a2f40',i-11,0,22);speck(x,2000)},1,1);
const body=mat(0xffffff,{map:bodyT,roughness:.65}),wing=mat(0xffffff,{map:wingT}),neck=mat(0xffffff,{map:neckT,metalness:.4,roughness:.3}),grey=mat(0x74809c),light=mat(0xb9c3d8),blk=mat(0x2c3040),pink=mat(0xe0566a),orange=mat(0xff8a1f,{emissive:0x662200}),white=mat(0xf4eee6);
const bodyG=new T.LatheGeometry([[.001,-.52],[.09,-.42],[.2,-.24],[.29,-.02],[.3,.14],[.25,.3],[.15,.41],[.001,.46]].map(p=>new T.Vector2(p[0],p[1])),24).rotateX(Math.PI/2),tailG=cyl(.08,.19,.48,12).rotateX(Math.PI/2);
function bird(){const g=new T.Group(),torso=new T.Group(),nk=new T.Group(),head=new T.Group(),legs=[];
 torso.position.y=.35;g.add(torso);nk.position.set(0,.2,.22);torso.add(nk);
 mesh(bodyG,body,0,.12,0,torso).rotation.x=-.18;
 mesh(ball(.17),neck,0,0,0,nk);mesh(cyl(.12,.19,.44,18),neck,0,.165,.1,nk).rotation.x=.545;
 const tl=mesh(tailG,blk,0,.07,-.6,torso);tl.scale.y=.25;tl.rotation.x=-.12;
 head.position.set(0,.33,.2);nk.add(head);mesh(ball(.155),grey,0,0,0,head).scale.z=1.12;
 mesh(cyl(0,.05,.17),blk,0,-.02,.23,head).rotation.x=1.57;mesh(ball(.042),white,0,.03,.17,head).scale.set(1,.7,1.2);
 for(const s of[-1,1]){mesh(ball(.04),orange,s*.135,.03,.07,head);mesh(ball(.019),blk,s*.171,.03,.078,head);
  const w=mesh(ball(.25),wing,s*.235,.16,-.1,torso);w.scale.set(.24,.58,1.4);w.rotation.x=-.15;
  mesh(cyl(0,.07,.42,8),blk,s*.19,.1,-.52,torso).rotation.x=-1.66;
  const l=new T.Group();l.position.set(s*.1,.27,0);g.add(l);legs.push(l);mesh(cyl(.022,.028,.27),pink,0,-.13,0,l);for(const t of[-.6,0,.6])mesh(box(.022,.022,.14),pink,Math.sin(t)*.06,-.26,Math.cos(t)*.06,l).rotation.y=t}
 g.userData={head,nk,torso,legs,walk:R(0,6)};sc.add(g);return g}

let P=[],M=[],C=[],F=[],L=[],peer,conn,conns=[],isHost=false,playing=false,over=false,me=-1,time=0,hud={c:[]},inp={x:0,y:0},sent=0;
const marker=c=>{const o=new T.Mesh(new T.ConeGeometry(.18,.4,4),new T.MeshBasicMaterial({color:c}));o.rotation.x=Math.PI;sc.add(o);L.push(o);return o};
let marks=[],yaw=0,pitch=0,raw={x:0,y:0};
const msg=t=>$('msg').textContent=t,send=(c,d)=>c.open&&c.send(d);
function emit(d){conns.forEach(c=>send(c,d));apply(d)}
function setup(n){M.forEach(o=>sc.remove(o));L.forEach(o=>sc.remove(o));L=[];marks=[];M=[];for(let i=0;i<n;i++)M.push(bird())}
function apply(d){
 if(d.t=='start'){setMap(d.map||0);setup(d.n);if(!isHost){me=d.me;P=M.map(()=>({x:0,z:0,a:0}))}yaw=Math.PI;pitch=-.1;raw={x:0,y:0};playing=true;over=false;hud={c:[]};why='';lastH=30;lastE=0;$('menu').hidden=true;touchUI(true)}
 if(d.t=='s'){if(!isHost)d.p.forEach((v,i)=>{const[x,z,a,k,m,dead]=v;P[i]={x,z,a,k,m,dead}});hud=d}
 if(d.t=='shot'){const mine=d.s==me;if(d.v==me){why=_L('Vuruldun!');banner(why,'#ff5a4d')}else if(mine)banner(d.v<0?_L('Sıradan güvercindi…'):_L('GERÇEK AVCI!'),d.v<0?'#fff':'#ffd23f');else if(d.v>=0)banner(_L('Bir avcı düştü!'),'#ffd23f');shake=d.v<0?.25:.8;if(d.v>=0){tone(523,523,.15,.2,'triangle',.1);tone(784,784,.3,.2,'triangle',.25)}if((mine||d.v==me)&&navigator.vibrate)navigator.vibrate(d.v<0?40:150);
  const a=M[d.a].position,b=M[d.b].position;
  const l=new T.Line(new T.BufferGeometry().setFromPoints([a.clone().setY(.8),b.clone().setY(.5)]),new T.LineBasicMaterial({color:0xfff3a0}));sc.add(l);F.push({o:l,l:.6,v:new T.Vector3()});
  const fl=mesh(ball(.16),new T.MeshBasicMaterial({color:0xfff3a0}),a.x,.95,a.z);F.push({o:fl,l:.6,st:1,v:new T.Vector3()});burst(b);bang()}
 if(d.t=='boom'){burst(M[d.b].position);bang();const t=d.s==2?_L('Kedi yakaladı!'):d.s?_L('Açlıktan bayıldın!'):_L('Mermin bitti, patladın!');if(d.i==me){why=t;banner(t,'#ff5a4d')}else banner(_L('Bir avcı düştü!'),'#ffd23f')}
 if(d.t=='end'){over=true;d.who.forEach((i,k)=>{const o=marker(COL[k]);marks.push([o,i])});
  setTimeout(()=>{playing=false;touchUI(false);$('menu').hidden=false;msg((d.w<0?_L('Botlar kazandı.'):d.w==me?_L('Kazandın!'):_L('Oyuncu ')+(d.w+1)+_L(' kazandı!'))+(isHost?'':_L(' Kurucunun yeniden başlatmasını bekle.')))},3000)}}
const fg=ball(.06).scale(.7,.2,1.8);
function burst(p){for(let i=0;i<30;i++){const o=mesh(fg,i%3?light:blk,p.x,.5,p.z);F.push({o,l:R(.8,1.6),v:new T.Vector3(R(-2,2),R(1,4),R(-2,2))})}}
let ac;function bang(){if(!ac)return;const n=ac.sampleRate*.3,b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n)**4*.6;const s=ac.createBufferSource();s.buffer=b;s.connect(ac.destination);s.start()}

function rbox(w,h,d){const r=Math.min(.1,Math.min(w,h,d)*.25),g=new T.BoxGeometry(w,h,d,4,4,4),P=g.attributes.position,N=g.attributes.normal,S=[w,h,d];for(let i=0;i<P.count;i++){const v=[P.getX(i),P.getY(i),P.getZ(i)].map((a,k)=>Math.abs(a)>S[k]*.1&&Math.abs(a)<S[k]*.4?Math.sign(a)*(S[k]/2-r):a),c=v.map((a,k)=>Math.max(r-S[k]/2,Math.min(S[k]/2-r,a))),n=new T.Vector3(v[0]-c[0],v[1]-c[1],v[2]-c[2]).normalize();P.setXYZ(i,c[0]+n.x*r,c[1]+n.y*r,c[2]+n.z*r);N.setXYZ(i,n.x,n.y,n.z)}return g}
let ev=0,evT=10,lastE=0,cat={x:0,z:0},FD=[],ft=0,fi=0,why='',shake=0,lastH=30,beat=0;
const spot=()=>{let x,z;do{x=R(-5.5,5.5);z=R(-7,7)}while(OB.some(o=>Math.abs(x-o[0])<o[2]+.9&&Math.abs(z-o[1])<o[3]+.9));return[x,z]},dist=(s,p)=>Math.hypot(s[0]-p.x,s[1]-p.z),near=p=>FD.reduce((a,b)=>dist(b,p)<dist(a,p)?b:a);
const bite=(p,c)=>{p.k=.8;if(c&&(ev==1||dist(near(p),p)<1.4))c.h=Math.min(30,c.h+12)};
function tone(a,b,d,v,type='sine',at=0){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(v,t+d*.2);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d)}
const coo=v=>{tone(420,500,.18,v);tone(480,320,.45,v,'sine',.2)};
function banner(t,c){const b=$('big');b.textContent=t;b.style.color=c;b.className='';void b.offsetWidth;b.className='on'}
const kg=new T.SphereGeometry(.07,8,6).scale(1,.75,1.4),kc=[0xffd23f,0xff9f1c,0xfff0a0].map(c=>mat(c,{emissive:c,emissiveIntensity:.4,roughness:.45})),
glow=o=>new T.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:o,depthWrite:false,side:T.DoubleSide,fog:false}),
food=[0,1,2].map(()=>{const g=new T.Group();
 mesh(new T.TorusGeometry(1.3,.07,8,48),glow(.95),0,.05,0,g).rotation.x=1.5708;
 mesh(cyl(.75,.85,.08,32),wood,0,.04,0,g);
 for(let i=0;i<70;i++){const a=R(0,6.3),r=Math.sqrt(Math.random())*.65;mesh(kg,kc[i%3],Math.cos(a)*r,.1+R(0,.3)*(1-r/.65),Math.sin(a)*r,g).rotation.set(R(-.5,.5),R(0,6),R(-.5,.5))}
 mesh(new T.OctahedronGeometry(.12),glow(1),0,1.2,0,g);
 g.traverse(o=>o.castShadow=false);g.visible=false;sc.add(g);return g});
const rain=fall(0xffd23f,.11,350),kitty=new T.Group();sc.add(rain,kitty);rain.visible=kitty.visible=false;
{const fur=mat(0xe8862e),eye=new T.MeshBasicMaterial({color:0x9dff3a}),K=(g,m,x,y,z)=>mesh(g,m,x,y,z,kitty);K(ball(.35),fur,0,.5,0).scale.set(1.7,1,1);K(ball(.27),fur,.62,.82,0);for(const d of[-1,1]){K(cyl(0,.1,.22,4),fur,.62,1.1,d*.15);K(ball(.045),eye,.86,.87,d*.1);for(const x of[-.35,.35])K(cyl(.08,.07,.42),fur,x,.21,d*.2)}K(cyl(.05,.09,.85),fur,-.75,.85,0).rotation.z=.6}
const OB=[[-7.3,-9,.9,.6,1],[7.3,-6,.9,.6,1],[-2.6,-9.35,1.3,1.05,1],[6.6,-9.4,1.6,1.1,0],[-7.1,6,1.1,.5,0],[2.35,-9.4,.65,.7,0],[7.2,7,.7,.3,0],[7.6,2,.5,.2,0],[-7.6,-3,.5,.2,0],[-6,8.5,.1,.1,0],[-.8,8.5,.1,.1,0],[-7.45,2.5,.75,.65,0],[7.45,-1.5,.75,.65,0]];
for(const[x,z]of POTS)OB.push([x,z,.25,.25,0]);
MAPS[0].ob=[...OB];
function solid(p){let hit=false;for(const[x,z,w,d]of OB){const dx=p.x-x,dz=p.z-z,ox=w+.42-Math.abs(dx),oz=d+.42-Math.abs(dz);if(ox>0&&oz>0){hit=true;if(ox<oz)p.x+=dx<0?-ox:ox;else p.z+=dz<0?-oz:oz}}
 const a=AX-.45,b=AZ-.45;if(Math.abs(p.x)>a||Math.abs(p.z)>b){hit=true;p.x=Math.max(-a,Math.min(a,p.x));p.z=Math.max(-b,Math.min(b,p.z))}return hit}
function separate(){const Q=P.filter(p=>!p.dead);for(let i=0;i<Q.length;i++)for(let j=i+1;j<Q.length;j++){const a=Q[i],b=Q[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||.01;if(d<.75){const k=(.75-d)/2/d;a.x-=dx*k;a.z-=dz*k;b.x+=dx*k;b.z+=dz*k}}}
const blocked=(a,b)=>{for(let t=.04;t<1;t+=.04){const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;if(OB.some(o=>o[4]&&Math.abs(x-o[0])<o[2]&&Math.abs(z-o[1])<o[3]))return true}return false};
function start(){const map=+$('map').value;setMap(map);
 const humans=1+conns.length;let bots=Math.min(+$('bots').value,4-humans);if(humans+bots<2)bots=1;
 const n=humans+bots,N=n*4;
 P=Array.from({length:N},()=>({x:R(-AX+1,AX-1),z:R(-AZ+1,AZ-1),a:R(0,6),k:0,m:0,t:R(0,2),dead:0}));
 C=Array.from({length:n},(_,i)=>({i,b:i,bot:i>=humans,alive:true,h:30,ammo:n==4?3:2,x:0,y:0,cool:0,seen:0,boom:0,next:R(8,14)}));
 ev=0;evT=10;FD=[spot(),spot(),spot()];ft=fi=0;P.forEach(solid);time=-3;conns.forEach((c,i)=>{c.slot=i+1;send(c,{t:'start',n:N,me:i+1,map})});me=0;apply({t:'start',n:N,map})}
const move=(p,x,y)=>{p.m=x||y?1:0;if(p.m)p.a=Math.atan2(x,y)};
const peck=c=>{const p=P[c.b];if(c.alive&&!p.k)bite(p,c)};
function fire(c,i){const q=P[i];if(!c.alive||over||time<0||c.cool>0||c.ammo<1||!q||q.dead||i==c.b||blocked(P[c.b],q))return;
 c.ammo--;c.cool=1.2;c.seen=time+4;q.dead=1;if(C[i])C[i].alive=false;emit({t:'shot',a:c.b,b:i,s:c.i,v:C[i]?i:-1});if(!c.ammo)c.boom=1;check()}
function check(){if(over)return;const a=C.filter(c=>c.alive);if(a.length>1&&a.some(c=>!c.bot))return;
 over=true;emit({t:'end',w:a.length==1&&!a[0].bot?a[0].i:-1,who:C.map(c=>c.b)})}
function sim(dt){time+=dt;
 if(time>0&&!over){if($('evs').checked&&(evT-=dt)<=0){ev=ev?0:1+(Math.random()*4|0);evT=ev?9:13;cat={x:-AX-1,z:R(-6,6)}}
  if(ev==2){cat.x+=2.1*dt;P.forEach((p,i)=>{if(p.dead)return;const c=C[i],d=Math.hypot(p.x-cat.x,p.z-cat.z);if((!c||c.bot)&&d<3){move(p,p.x-cat.x,p.z-cat.z||1);p.t=.3}if(c&&c.alive&&d<.75){c.alive=false;p.dead=1;emit({t:'boom',b:c.b,i:c.i,s:2});check()}})}}
 if(time>0&&(ft+=dt)>12){ft=0;FD[fi++%3]=spot()}
 for(const c of C){c.cool-=dt;const p=P[c.b];
  if(!c.bot&&c.alive){if(p.k)p.m=0;else move(p,c.x,c.y)}
  if(c.boom>0&&(c.boom-=dt)<=0&&c.alive&&!over){c.alive=false;p.dead=1;emit({t:'boom',b:c.b,i:c.i});check()}
  if(c.alive&&time>0&&!over&&(c.h-=dt)<=0){c.alive=false;p.dead=1;emit({t:'boom',b:c.b,i:c.i,s:1});check()}
  if(c.bot&&c.alive&&time>0){const s=C.find(o=>o!=c&&o.alive&&o.seen>time);
   if(s){if(Math.random()<dt*.6)fire(c,s.b)}else if((c.next-=dt)<0){c.next=R(8,15);if(c.ammo>1)fire(c,Math.random()*P.length|0)}}}
 P.forEach((p,i)=>{if(p.dead)return;const c=C[i];
  if((!c||c.bot)&&(p.t-=dt)<0){p.t=R(.4,1.6);const r=Math.random(),f=near(p);if(dist(f,p)<.9&&r<.7){p.m=0;bite(p,c)}else if((c&&c.h<18)||r<.35)move(p,f[0]-p.x+R(-.5,.5),f[1]-p.z+R(-.5,.5));else if(r<.7)move(p,R(-1,1),R(-1,1));else{p.m=0;if(r<.85)p.k=.8}}
  p.k=Math.max(0,p.k-dt);
  if(p.m){p.k=0;const v=ev==4?3:1.5;p.x+=Math.sin(p.a)*v*dt;p.z+=Math.cos(p.a)*v*dt;
   if(Math.abs(p.x)>AX-.3||Math.abs(p.z)>AZ-.3){p.x=Math.max(-AX+.3,Math.min(AX-.3,p.x));p.z=Math.max(-AZ+.3,Math.min(AZ-.3,p.z));if(!c||c.bot)move(p,-p.x,-p.z)}}});
 separate();P.forEach((p,i)=>{if(p.dead)return;const c=C[i];if(solid(p)&&(!c||c.bot)){move(p,R(-3,3)-p.x,R(-3,3)-p.z);p.t=R(.5,1.5)}});
 if((sent+=dt)>.066){sent=0;emit({t:'s',tm:time,p:P.map(p=>[+p.x.toFixed(2),+p.z.toFixed(2),p.a,+p.k.toFixed(2),p.m,p.dead]),c:C.map(c=>[c.ammo,c.alive,+Math.max(0,c.h).toFixed(1)]),f:FD,e:ev,k:cat.x,kz:cat.z})}}

function lobby(){$('join').hidden=true;$('room').hidden=!isHost;if(isHost)msg(_L('Oda kodu: ')+peer.code+_L('. Oyuncu: ')+(1+conns.length)+'/4');conns.forEach((c,i)=>send(c,{t:'lobby',n:i+2}))}
const fail=e=>msg(e.type=='peer-unavailable'?_L('Oda bulunamadı. Kodu kontrol et.'):_L('Bağlantı hatası: ')+e.type);
$('host').onclick=()=>{const code=Math.random().toString(36).slice(2,7).toUpperCase();isHost=true;msg(_L('Oda kuruluyor…'));peer=new Peer(PRE+code);peer.code=code;peer.on('open',lobby);peer.on('error',fail);
 peer.on('connection',c=>c.on('open',()=>{if(playing||conns.length>2)return c.close();conns.push(c);lobby();
  c.on('data',d=>{const k=C[c.slot];if(!k||!playing)return;if(d.t=='i'){k.x=Math.sign(d.x)*Math.min(1,Math.abs(d.x));k.y=Math.sign(d.y)*Math.min(1,Math.abs(d.y))}if(d.t=='f')fire(k,d.q);if(d.t=='p')peck(k)});
  c.on('close',()=>{conns=conns.filter(o=>o!=c);const k=C[c.slot];if(k&&playing){k.alive=false;P[k.b].dead=1;check()}else lobby()})}))};
$('enter').onclick=()=>{const code=$('code').value.trim().toUpperCase();if(!code)return;msg(_L('Bağlanıyor…'));peer=new Peer();peer.on('error',fail);
 peer.on('open',()=>{conn=peer.connect(PRE+code,{reliable:true});conn.on('data',d=>{if(d.t=='lobby'){$('join').hidden=true;msg(_L('Odadasın (')+d.n+_L('/4). Kurucu başlatacak.'))}else apply(d)});conn.on('close',()=>{playing=false;$('menu').hidden=false;msg(_L('Oda kapandı. Sayfayı yenile.'))})})};
$('solo').onclick=()=>{isHost=true;$('bots').value=3;$('join').hidden=true;$('room').hidden=false;msg(_L('Bot sayısını seç ve başla.'))};
$('fs').onclick=()=>{const d=document,el=d.documentElement,no=()=>banner(_L('Tarayıcıda aç'),'#fff');
 if(d.fullscreenElement||d.webkitFullscreenElement)return (d.exitFullscreen||d.webkitExitFullscreen).call(d);
 const f=el.requestFullscreen||el.webkitRequestFullscreen;if(!f)return no();Promise.resolve(f.call(el)).catch(no)};
$('map').onchange=e=>setMap(+e.target.value);
$('go').onclick=()=>{ac=ac||new AudioContext();start()};
document.addEventListener('pointerdown',()=>{ac=ac||new AudioContext()},{once:true});

function input(x,y){if(x==inp.x&&y==inp.y)return;inp={x,y};if(isHost){C[0]&&Object.assign(C[0],inp)}else conn&&send(conn,{t:'i',x,y})}
const doPeck=()=>{if(!playing)return;if(hud.e!=1&&hud.f&&P[me]&&!P[me].dead&&!hud.f.some(f=>dist(f,P[me])<1.4))banner(_L('Burada yem yok!'),'#fff');isHost?peck(C[0]):send(conn,{t:'p'})};
const touch=matchMedia('(pointer:coarse)').matches;
function touchUI(on){$('stick').style.display=on&&touch?'block':'none';$('peck').style.display=$('shoot').style.display=$('aim').style.display=on?'block':'none'}
const st=$('stick'),knob=st.firstChild;
function drag(e){const r=st.getBoundingClientRect();let x=e.clientX-r.left-55,y=e.clientY-r.top-55,l=Math.hypot(x,y)||1,k=Math.min(1,36/l);knob.style.transform=`translate(${x*k}px,${y*k}px)`;raw=l>12?{x:x/l,y:y/l}:{x:0,y:0}}
st.onpointerdown=e=>{st.setPointerCapture(e.pointerId);drag(e)};st.onpointermove=e=>st.hasPointerCapture(e.pointerId)&&drag(e);
st.onpointerup=st.onpointercancel=()=>{knob.style.transform='';raw={x:0,y:0}};
$('peck').onpointerdown=doPeck;
const down={},v=new T.Vector3(),cv=ren.domElement;
function keys(e){if(!playing)return;down[e.code]=e.type=='keydown';const k=(a,b)=>down[a]||down[b]?1:0;raw={x:k('KeyD')-k('KeyA'),y:k('KeyS','ArrowDown')-k('KeyW','ArrowUp')};if(e.code=='Space'){e.preventDefault();if(down.Space&&!e.repeat)doPeck()}if(e.code=='KeyF'&&down.KeyF&&!e.repeat)shoot()}
onkeydown=onkeyup=keys;
function aimed(){let best=-1,bd=1;M.forEach((o,i)=>{if(i==me||!o.visible||blocked(P[me],P[i]))return;v.copy(o.position).setY(.55);const far=v.distanceTo(cam.position);v.project(cam);if(v.z>1)return;const d=Math.hypot(v.x*innerWidth/2,v.y*innerHeight/2)/Math.max(24,.25*innerHeight/far);if(d<bd){bd=d;best=i}});return best}
function shoot(){if(!playing||over)return;const i=aimed();if(i<0)return;isHost?fire(C[0],i):send(conn,{t:'f',q:i})}
$('shoot').onpointerdown=shoot;
let drg=null;
const gvLock=()=>{if(touch)return;try{const r=cv.requestPointerLock();r&&r.catch(()=>{})}catch(e){}},gvLocked=()=>document.pointerLockElement===cv;
cv.onmousedown=e=>{if(!gvLocked())return;if(e.button==2)doPeck();else if(e.button==0)shoot()};
cv.onmousemove=e=>{if(!gvLocked())return;yaw-=e.movementX*.0025;pitch=Math.max(-.7,Math.min(.5,pitch-e.movementY*.002))};
cv.oncontextmenu=e=>e.preventDefault();
$('go').addEventListener('click',gvLock);
setInterval(()=>{if(!playing&&gvLocked())document.exitPointerLock()},300);
cv.onpointerdown=e=>{if(e.pointerType=='mouse'&&playing){if(!gvLocked())gvLock();return}drg={id:e.pointerId,x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!drg||drg.id!=e.pointerId)return;yaw-=(e.clientX-drg.x)*.006;pitch=Math.max(-.7,Math.min(.5,pitch-(e.clientY-drg.y)*.004));drg.x=e.clientX;drg.y=e.clientY};
cv.onpointerup=cv.onpointercancel=()=>drg=null;

let last=0;const look=new T.Vector3();
function loop(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;
 if(playing&&isHost)sim(dt);
 M.forEach((o,i)=>{const p=P[i];if(!p)return;const u=o.userData,s=Math.min(1,dt*14);o.visible=!p.dead&&!(playing&&i==me);
  o.position.x+=(p.x-o.position.x)*s;o.position.z+=(p.z-o.position.z)*s;o.rotation.y=p.a;
  if(p.m)u.walk+=dt*12;const w=p.m?Math.sin(u.walk):0,e=p.k?Math.abs(Math.sin(p.k*12)):0;
  u.legs[0].rotation.x=w*.7;u.legs[1].rotation.x=-w*.7;u.torso.rotation.x=e*.5;u.nk.rotation.x=e*1.2;u.head.rotation.x=-e*.5;u.head.position.z=.2+(p.m?Math.cos(u.walk*2)*.05:0);if(p.k&&!u.pk){const d=o.position.distanceTo(cam.position);if(d<4)tone(1100,250,.05,.12/(1+d),'square')}u.pk=p.k>0});
 for(const f of F){f.l-=dt;if(!f.o.isLine&&!f.st){f.v.y-=5*dt;f.v.multiplyScalar(.98);f.o.position.addScaledVector(f.v,dt);f.o.position.y=Math.max(.05,f.o.position.y);f.o.rotation.x+=dt*6}if(f.l<=0)sc.remove(f.o)}
 F=F.filter(f=>f.l>0);
 const my=playing&&M[me];
 if(my){
  marks.forEach(([o,i])=>o.position.set(M[i].position.x,1.7,M[i].position.z));
  if(down.ArrowLeft||down.KeyQ)yaw+=dt*2.2;if(down.ArrowRight||down.KeyE)yaw-=dt*2.2;
  const S=Math.sin(yaw),Co=Math.cos(yaw),p=P[me];input(+(-Co*raw.x-S*raw.y).toFixed(2),+(S*raw.x-Co*raw.y).toFixed(2));
  if(p.dead){cam.position.set(0,14,15);cam.lookAt(0,0,0)}
  else{const e=p.k?Math.abs(Math.sin(p.k*12)):0,t=pitch-e*.6,h=.92-e*.5+(p.m?Math.sin(my.userData.walk*2)*.03:0),x=my.position.x+S*.25,z=my.position.z+Co*.25;
   cam.position.set(x,h,z);cam.lookAt(x+S*Math.cos(t),h+Math.sin(t),z+Co*Math.cos(t))}
  $('aim').style.borderColor=!p.dead&&aimed()>=0?'#ff3b30':'#fff';
  const c=hud.c[me];$('hud').textContent=c?(time<0&&isHost||hud.tm<0?_L('Hazırlan: ')+Math.ceil(-hud.tm)+_L('\nAltın halkada durup yem ye!'):(c[1]?_L('Mermin: ')+('●'.repeat(c[0])||_L('bitti!')):(why||_L('Elendin!'))+_L(' İzliyorsun.')))+_L('\nKalan avcı: ')+hud.c.filter(x=>x[1]).length:''}
 else{const a=now/9000;cam.position.set(Math.sin(a)*16,9,Math.cos(a)*16);cam.lookAt(0,0,-3);$('hud').textContent=''}
 cloths.forEach((c,i)=>c.rotation.x=Math.sin(now/600+i)*.18);
 const me2=playing&&hud.c[me],bar=$('bar');bar.style.display=me2&&me2[1]&&hud.tm>=0?'block':'none';
 if(me2&&me2[1]){const h=me2[2];bar.firstChild.style.cssText=`width:${h/30*100}%;background:${h<9?'#ff4d40':'#ffd23f'}`;if(h>lastH+1){tone(660,990,.15,.2,'triangle');banner(_L('Nam! +yem'),'#8dff7a')}lastH=h;if(h<9&&(beat-=dt)<0){beat=.7;tone(90,45,.18,.5)}}
 const ar=$('arr');let on=false;ar.style.display=me2&&me2[1]&&hud.f?'block':'none';
 if(me2&&me2[1]&&hud.f){const p=P[me],f=hud.f.reduce((a,b)=>dist(b,p)<dist(a,p)?b:a),d=dist(f,p);on=d<1.4||hud.e==1;ar.firstChild.style.transform=`rotate(${yaw-Math.atan2(f[0]-p.x,f[1]-p.z)}rad)`;ar.lastChild.textContent=on?_L('Yem burada, bas!'):_L('Yem ')+Math.ceil(d)+' m'}
 $('peck').style.background=on?'#ff9f1c':'#0004';
 food.forEach((g,i)=>{g.children[g.children.length-1].rotation.y=now/400;const f=playing&&hud.f&&hud.f[i];g.visible=!!f;if(f){g.position.set(f[0],0,f[1]);g.children[0].scale.setScalar(1+Math.sin(now/250)*.06)}});
 if(playing&&Math.random()<dt*.3)coo(R(.03,.08));
 if(shake>0){cam.position.x+=R(-.1,.1)*shake;cam.position.y+=R(-.1,.1)*shake;shake-=dt*1.5}
 const e=playing&&hud.e||0;if(e!=lastE){lastE=e;if(e){banner(['',_L('Yem yağmuru!'),_L('Kedi! Kaç!'),_L('Elektrik gitti!'),'Turbo!'][e],'#7ff0ff');tone(400,900,.4,.15,'sawtooth')}}
 ren.toneMappingExposure=e==3?.22:1.15;skyM.color.setScalar(e==3?.25:1);rain.visible=e==1;rain.position.y=-(now/250%8);kitty.visible=e==2;if(e==2)kitty.position.set(hud.k,0,hud.kz);
 cur&&cur.tick&&cur.tick(now);ren.render(sc,cam);requestAnimationFrame(loop)}
requestAnimationFrame(loop);
