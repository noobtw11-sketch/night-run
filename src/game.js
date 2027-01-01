import * as THREE from 'three';
const C=window.Core,K=C.K,L=C.L,S=C.S;
/* ---------- 轉彎：物理還是一條直線（x 左右、s 前進），畫面把整座城市沿著路線彎過去 ----------
   L.turns：[{s0,s1,a}] 在 s0～s1 之間轉 a 弧度（正的右轉）。每個頂點在 shader 裡換到「彎過的世界」，再轉到以鏡頭為準的座標 */
const BEND=(()=>{const T=(L.turns||[]).filter(t=>t.s1>t.s0&&t.a).slice().sort((a,b)=>a.s0-b.s0);if(!T.length)return null;
  const NB=64,S0=[-1e6],F=[0],K=[0],CU=[0],CV=[-1e6];let s=-1e6,f=0,cu=0,cv=-1e6;
  const adv=s1=>{const k=K[K.length-1],t=s1-s;if(Math.abs(k)<1e-9){cu+=t*Math.sin(f);cv+=t*Math.cos(f);}else{const f1=f+k*t;cu+=(Math.cos(f)-Math.cos(f1))/k;cv+=(Math.sin(f1)-Math.sin(f))/k;f=f1;}s=s1;};
  for(const t of T){if(S0.length>NB-3)break;adv(Math.max(s,t.s0));S0.push(s);F.push(f);K.push(t.a/(t.s1-t.s0));CU.push(cu);CV.push(cv);adv(t.s1);S0.push(s);F.push(f);K.push(0);CU.push(cu);CV.push(cv);}
  const n=S0.length,fa=a=>{const v=new Float32Array(NB);v.fill(a===S0?1e9:0);a.forEach((x,i)=>v[i]=x);return v;};
  const U={bS:{value:fa(S0)},bF:{value:fa(F)},bK:{value:fa(K)},bCU:{value:fa(CU)},bCV:{value:fa(CV)},bN:{value:n},bCam:{value:new THREE.Vector2()},bAc:{value:new THREE.Vector2()},bRot:{value:new THREE.Vector2(1,0)},bPhi:{value:0}};
  function abs(x,s){let lo=0,hi=n;while(hi-lo>1){const m=(lo+hi)>>1;if(S0[m]<=s)lo=m;else hi=m;}const t=s-S0[lo],f0=F[lo],k=K[lo];let u,v,ff=f0;
    if(Math.abs(k)<1e-9){u=CU[lo]+t*Math.sin(f0);v=CV[lo]+t*Math.cos(f0);}else{ff=f0+k*t;u=CU[lo]+(Math.cos(f0)-Math.cos(ff))/k;v=CV[lo]+(Math.sin(ff)-Math.sin(f0))/k;const lim=0.92/Math.abs(k);x=k>0?Math.min(x,lim):Math.max(x,-lim);}
    return[u+x*Math.cos(ff),v-x*Math.sin(ff),ff];}
  let st={x:0,s:0,a:abs(0,0)};
  function setCam(x,s){const a=abs(x,s);st={x,s,a};U.bCam.value.set(x,s);U.bAc.value.set(a[0],a[1]);U.bRot.value.set(Math.cos(a[2]),Math.sin(a[2]));U.bPhi.value=a[2];}
  function local(x,s){const a=abs(x,s),du=a[0]-st.a[0],dv=a[1]-st.a[1],c=Math.cos(st.a[2]),sn=Math.sin(st.a[2]);return[st.x+du*c-dv*sn,st.s+du*sn+dv*c,a[2]-st.a[2]];}
  const near=(s0,s1)=>T.some(t=>s1>t.s0-2&&s0<t.s1+2);
  const GLSL=`#define BNB ${NB}
uniform float bS[BNB];uniform float bF[BNB];uniform float bK[BNB];uniform float bCU[BNB];uniform float bCV[BNB];uniform int bN;uniform vec2 bCam;uniform vec2 bAc;uniform vec2 bRot;uniform float bPhi;
vec3 bendW(vec3 w,out float dphi){float s=-w.z,x=w.x;int lo=0,hi=bN;
  for(int it=0;it<7;it++){if(hi-lo>1){int m=(lo+hi)/2;if(bS[m]<=s)lo=m;else hi=m;}}
  float t=s-bS[lo],f0=bF[lo],k=bK[lo],f=f0;vec2 C=vec2(bCU[lo],bCV[lo]);
  if(abs(k)<1e-9){C+=t*vec2(sin(f0),cos(f0));}else{f=f0+k*t;C+=vec2(cos(f0)-cos(f),sin(f)-sin(f0))/k;float lim=0.92/abs(k);x=k>0.0?min(x,lim):max(x,-lim);}
  vec2 A=C+x*vec2(cos(f),-sin(f)),d=A-bAc;dphi=f-bPhi;
  float yo=(abs(w.y)<0.06&&(lo-(lo/2)*2)==1)?0.015:0.0;
  return vec3(bCam.x+d.x*bRot.x-d.y*bRot.y,w.y+yo,-(bCam.y+d.x*bRot.y+d.y*bRot.x));}
`;
  const PROJ=`vec4 bw0=vec4(transformed,1.0);
#ifdef USE_INSTANCING
bw0=instanceMatrix*bw0;
#endif
bw0=modelMatrix*bw0;float bdp;vec3 bw=bendW(bw0.xyz,bdp);vec4 mvPosition=viewMatrix*vec4(bw,1.0);gl_Position=projectionMatrix*mvPosition;`;
  const NORM=`#include <beginnormal_vertex>
{vec4 bn0=vec4(position,1.0);
#ifdef USE_INSTANCING
bn0=instanceMatrix*bn0;
#endif
bn0=modelMatrix*bn0;float bdn;bendW(bn0.xyz,bdn);float bc=cos(bdn),bsn=sin(bdn);vec2 nv=vec2(objectNormal.x,-objectNormal.z);nv=vec2(nv.x*bc+nv.y*bsn,-nv.x*bsn+nv.y*bc);objectNormal.x=nv.x;objectNormal.z=-nv.y;}`;
  function mat(m){if(!m||m.userData.noBend||m.userData.bent)return;m.userData.bent=true;const prev=m.onBeforeCompile;
    m.onBeforeCompile=(sh,r)=>{if(prev)prev.call(m,sh,r);Object.assign(sh.uniforms,U);let v=sh.vertexShader;
      if(v.includes('#include <project_vertex>'))v=v.replace('#include <project_vertex>',PROJ);
      else if(v.includes('vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );'))v=v.replace('vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );','vec4 bc0=modelMatrix*vec4(0.0,0.0,0.0,1.0);float bdq;vec4 mvPosition=viewMatrix*vec4(bendW(bc0.xyz,bdq),1.0);');
      else return;
      if(v.includes('#include <beginnormal_vertex>'))v=v.replace('#include <beginnormal_vertex>',NORM);
      sh.vertexShader=GLSL+v;};
    const pk=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;m.customProgramCacheKey=()=>'bend1|'+(pk?pk():'');m.needsUpdate=true;}
  function scene0(root){root.traverse(o=>{if(o.userData.noBend)return;o.frustumCulled=false;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms)mat(m);});}
  const kAt=s=>{for(const t of T)if(s>=t.s0&&s<t.s1)return t.a/(t.s1-t.s0);return 0;};
  return{U,abs,setCam,local,near,mat,scene:scene0,kAt};})();
const $=id=>document.getElementById(id);
const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;

/* ---------- renderer ---------- */
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:!touch,powerPreference:'high-performance'});}
catch(e){$('startBtn').textContent='這台裝置不支援 WebGL';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,touch?1.35:1.75));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
renderer.autoClear=false;
const scene=new THREE.Scene();
const FOG=new THREE.Color('#21183a');
scene.fog=new THREE.FogExp2(FOG,0.0135);scene.background=FOG.clone();
const camera=new THREE.PerspectiveCamera(70,1,0.08,2800);camera.rotation.order='YXZ';
const armScene=new THREE.Scene(),armCam=new THREE.PerspectiveCamera(70,1,0.01,5);
const hemi=new THREE.HemisphereLight(0x8d94e0,0x2b1e33,0.95);scene.add(hemi);
const moon=new THREE.DirectionalLight(0xaab9ff,0.55);moon.position.set(-0.4,1,0.35);scene.add(moon);
const pool=[];for(let i=0;i<5;i++){const l=new THREE.PointLight(0xffffff,0,26,2);scene.add(l);pool.push(l);}

/* ---------- canvas textures ---------- */
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const ANI=Math.min(8,renderer.capabilities.getMaxAnisotropy());
function T(c,rep=true){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=ANI;return t;}
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
function speck(g,w,h,n,a){for(let i=0;i<n;i++){const v=rnd()<.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${(rnd()*a).toFixed(3)})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*4);}}
const lam=o=>new THREE.MeshLambertMaterial(o);
function facade(base,lit,tile){
  const W=256,c=cv(W,W),e=cv(W,W),g=c.getContext('2d'),q=e.getContext('2d');
  g.fillStyle=base;g.fillRect(0,0,W,W);
  if(tile){g.strokeStyle='rgba(0,0,0,.09)';g.lineWidth=1;for(let y=0;y<W;y+=8){g.beginPath();g.moveTo(0,y+.5);g.lineTo(W,y+.5);g.stroke();}}
  speck(g,W,W,1500,.08);
  for(let i=0;i<12;i++){g.fillStyle='rgba(20,14,10,.10)';g.fillRect(rnd()*W,rnd()*60,2+rnd()*6,W);}
  q.fillStyle='#000';q.fillRect(0,0,W,W);
  const cols=['#ffcf80','#ffe2a8','#ffd9b0','#bfe0ff','#ffb0c8','#e8f0ff'];
  for(let f=0;f<2;f++)for(let i=0;i<3;i++){
    const x=18+i*82,y=20+f*128,w=56,h=72,on=rnd()<lit,col=on?cols[(rnd()*cols.length)|0]:'#151821';
    g.fillStyle=col;g.fillRect(x,y,w,h);
    if(on){q.fillStyle=col;q.fillRect(x,y,w,h);if(rnd()<.5){const cx=x+w*(.25+rnd()*.4);q.fillStyle='rgba(0,0,0,.5)';q.fillRect(cx,y,w*.35,h);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(cx,y,w*.35,h);}}
    for(const k of[g,q]){k.strokeStyle=k===g?'#3a3c44':'#000';k.lineWidth=3;k.strokeRect(x-7,y-7,w+14,h+14);k.lineWidth=2;
      for(let j=1;j<6;j++){const lx=x-7+j*(w+14)/6;k.beginPath();k.moveTo(lx,y-7);k.lineTo(lx,y+h+7);k.stroke();}
      k.beginPath();k.moveTo(x-7,y+h*.5);k.lineTo(x+w+7,y+h*.5);k.stroke();}
    if(rnd()<.55){g.fillStyle='#cfccc4';g.fillRect(x+6,y+h+12,42,24);g.fillStyle='#8f8c85';for(let j=0;j<5;j++)g.fillRect(x+10+j*7,y+h+16,3,16);}
  }
  g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,122,W,6);g.fillRect(0,250,W,6);
  return lam({map:T(c),emissive:0xffffff,emissiveMap:T(e),emissiveIntensity:1});
}
function officeTex(lit,base){
  const W=256,c=cv(W,W),e=cv(W,W),g=c.getContext('2d'),q=e.getContext('2d');
  g.fillStyle=base;g.fillRect(0,0,W,W);q.fillStyle='#000';q.fillRect(0,0,W,W);
  for(let r=0;r<8;r++){const rowLit=rnd()<.7;for(let k=0;k<8;k++){const on=rowLit&&rnd()<lit,col=on?(rnd()<.7?'#b9cdf0':'#f0d9a8'):'#0e1422';g.fillStyle=col;g.fillRect(k*32+2,r*32+4,28,22);if(on){q.fillStyle=col;q.fillRect(k*32+2,r*32+4,28,22);}}}
  g.fillStyle='rgba(255,255,255,.06)';for(let k=0;k<8;k++)g.fillRect(k*32,0,2,W);
  return{c,e};
}
function plainTex(base,fn,w=128,h=128){const c=cv(w,h),g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,w,h);fn&&fn(g,w,h);return T(c);}
const stripes=(a,b)=>plainTex(a,(g,w,h)=>{g.fillStyle=b;for(let x=0;x<w;x+=32)g.fillRect(x,0,16,h);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,h-10,w,10);});
const M={
  fA:facade('#a8927c',.42),fB:facade('#8d8f94',.36),fC:facade('#b4847f',.46,true),fD:facade('#6f7b72',.32),
  roof:lam({map:plainTex('#4c5b4f',(g,w,h)=>{speck(g,w,h,900,.12);for(let i=0;i<7;i++){g.fillStyle=`rgba(${rnd()<.5?20:120},${rnd()<.5?40:140},${rnd()<.5?30:110},.18)`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,10+rnd()*40,6+rnd()*20,rnd()*3,0,7);g.fill();}g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=2;g.strokeRect(1,1,w-2,h-2);})}),
  tinBlue:lam({map:plainTex('#3f6fa8',(g,w,h)=>{for(let x=0;x<w;x+=16){const gr=g.createLinearGradient(x,0,x+16,0);gr.addColorStop(0,'rgba(255,255,255,.18)');gr.addColorStop(.5,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.28)');g.fillStyle=gr;g.fillRect(x,0,16,h);}speck(g,w,h,300,.1);for(let i=0;i<5;i++){g.fillStyle='rgba(120,60,30,.22)';g.fillRect(rnd()*w,rnd()*h,3,20+rnd()*60);}})}),
  tinRust:lam({map:plainTex('#8a5a3a',(g,w,h)=>{for(let x=0;x<w;x+=16){const gr=g.createLinearGradient(x,0,x+16,0);gr.addColorStop(0,'rgba(255,220,180,.16)');gr.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=gr;g.fillRect(x,0,16,h);}speck(g,w,h,500,.15);})}),
  asphalt:new THREE.MeshPhongMaterial({map:plainTex('#1b1c24',(g,w,h)=>{speck(g,w,h,1600,.10);for(let i=0;i<4;i++){g.fillStyle='rgba(140,140,190,.07)';g.beginPath();g.ellipse(rnd()*w,rnd()*h,10+rnd()*30,5+rnd()*12,0,0,7);g.fill();}},256,256),shininess:90,specular:0x4a4a5c}),
  concrete:lam({map:plainTex('#77736d',(g,w,h)=>speck(g,w,h,900,.12))}),
  steel:lam({color:'#8c949c'}),tank:lam({color:'#c9d1d8',emissive:'#1e2228'}),
  hazard:lam({map:plainTex('#f2c400',(g,w,h)=>{g.fillStyle='#16161a';for(let i=-h;i<w;i+=40){g.beginPath();g.moveTo(i,h);g.lineTo(i+20,h);g.lineTo(i+20+h,0);g.lineTo(i+h,0);g.fill();}}),emissive:'#2a2000'}),
  crate:lam({map:plainTex('#2468c8',(g,w,h)=>{g.fillStyle='#163f7c';for(let y=14;y<h-10;y+=22)for(let x=12;x<w-10;x+=22)g.fillRect(x,y,12,12);g.strokeStyle='#4f8ee8';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);})}),
  board:lam({color:'#e6e2d6',emissive:'#5a5850'}),
  ac:lam({map:plainTex('#d4d2cc',(g,w,h)=>{g.fillStyle='#9a978f';for(let x=10;x<w-10;x+=9)g.fillRect(x,16,4,h-32);g.strokeStyle='#aaa69d';g.lineWidth=4;g.strokeRect(2,2,w-4,h-4);})}),
  scooter:lam({color:'#9a2234'}),table:lam({color:'#a7adb4'}),dark:lam({color:'#1d1f26'}),red:lam({color:'#b3202c',emissive:'#300508'}),
  awnR:lam({map:stripes('#d22a2a','#f4efe6'),emissive:'#3a1010'}),awnB:lam({map:stripes('#2a59c2','#f4efe6'),emissive:'#101a3a'}),awnG:lam({map:stripes('#2a9a5a','#f4efe6'),emissive:'#0e2a18'}),
  viaduct:lam({map:plainTex('#9b9a96',(g,w,h)=>speck(g,w,h,700,.12))}),
  sheet:lam({map:plainTex('#c94',(g,w,h)=>{const cs=['#e05a5a','#f0c040','#5aa0e0','#f4f0e8','#7ad07a','#d070c0'];for(let i=0;i<10;i++){g.fillStyle=cs[i%cs.length];g.fillRect((i%5)*26,Math.floor(i/5)*64,26,64);}}),side:THREE.DoubleSide}),
  food:lam({map:plainTex('#d9a050',(g,w,h)=>{const cs=['#c0392b','#f1c40f','#e67e22','#8e5a2b','#f5e6c8','#6a8f3a'];for(let i=0;i<40;i++){g.fillStyle=cs[i%cs.length];g.beginPath();g.arc(rnd()*w,rnd()*h,6+rnd()*10,0,7);g.fill();}}),emissive:'#3a2208'}),
  glass:new THREE.MeshLambertMaterial({color:'#bfe6ff',emissive:'#3a5060',transparent:true,opacity:.45}),
  barrier:lam({map:plainTex('#5d7f92',(g,w,h)=>{g.fillStyle='rgba(180,230,255,.25)';g.fillRect(6,6,w-12,h-12);g.fillStyle='#3b4a55';g.fillRect(0,0,w,8);g.fillRect(0,h-8,w,8);g.fillRect(0,0,6,h);g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<5;i++)g.fillRect(14+i*22,10,3,h-20);}),emissive:'#16242c'}),
  cabinet:lam({map:plainTex('#8c9a7e',(g,w,h)=>{g.strokeStyle='#5e6a54';g.lineWidth=4;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#f2c400';g.fillRect(w/2-14,h/2-10,28,20);g.fillStyle='#111';g.fillRect(w/2-3,h/2-7,6,14);speck(g,w,h,300,.12);})}),
  roofM:lam({color:'#4a515c',emissive:'#141820'}),deck:lam({map:plainTex('#56585c',(g,w,h)=>{speck(g,w,h,900,.14);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,0,w,3);})}),
  chiller:lam({map:plainTex('#9a9c9e',(g,w,h)=>{g.fillStyle='#6e7072';for(let x=8;x<w;x+=32)g.fillRect(x,10,18,h-20);g.strokeStyle='#7a7c7e';g.lineWidth=5;g.strokeRect(2,2,w-4,h-4);})}),neonC:new THREE.MeshBasicMaterial({color:'#3ff3ff',toneMapped:false}),
  scooterR:lam({color:'#b8262e',emissive:'#2a0608'}),scooterW:lam({color:'#e8e6e0',emissive:'#2a2a2a'}),wire:new THREE.MeshBasicMaterial({color:'#101116'}),
  lantern:new THREE.MeshBasicMaterial({color:'#ff4a2a',toneMapped:false}),tbox:lam({color:'#2f6b3a',emissive:'#0a1a0e'}),tableR:lam({color:'#c82a26',emissive:'#300806'}),stoolR:lam({color:'#e0302a',emissive:'#380a08'}),
  iceC:lam({map:plainTex('#c9d0d6',(g,w,h)=>{g.fillStyle='#8a939c';g.fillRect(0,h-20,w,20);},64,64),emissive:'#3a4048'}),
  seafood:lam({map:plainTex('#e8f4ff',(g,w,h)=>{const cs=['#ff6a4a','#f2a03a','#c0392b','#ffd0b0','#6a7a8a','#3a5068','#e85a8a','#9a6a3a'];for(let i=0;i<70;i++){g.fillStyle=cs[(rnd()*cs.length)|0];g.beginPath();g.ellipse(rnd()*w,rnd()*h,4+rnd()*9,2+rnd()*4,rnd()*3,0,7);g.fill();}speck(g,w,h,300,.25);},128,64),emissive:'#ffffff',emissiveIntensity:0.32}),
  tank2:new THREE.MeshBasicMaterial({map:plainTex('#2a7fb8',(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#7fe0ff');gr.addColorStop(1,'#1a5a8a');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<40;i++){g.beginPath();g.arc(rnd()*w,rnd()*h,1+rnd()*2.5,0,7);g.fill();}g.fillStyle='#e8f4ff';g.fillRect(0,0,w,4);g.fillRect(w/2-1,0,2,h);},128,64),toneMapped:false}),
  crateG:lam({map:plainTex('#2a7a3a',(g,w,h)=>{g.fillStyle='#1c5a28';for(let y=0;y<h;y+=32)g.fillRect(0,y,w,5);for(let x=0;x<w;x+=42)g.fillRect(x,0,4,h);g.fillStyle='#e8d070';g.fillRect(w/2-14,h/2-6,28,12);},128,128),emissive:'#06180a'}),
  templeF:lam({color:'#8a8a84',emissive:'#1a1a18'}),templeW:lam({map:plainTex('#8a2a1e',(g,w,h)=>{g.strokeStyle='rgba(0,0,0,.18)';for(let y=0;y<h;y+=10){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}}),emissive:'#2a0806'}),
  templeIn:new THREE.MeshBasicMaterial({map:plainTex('#ffcf70',(g,w,h)=>{g.fillStyle='#c8102e';g.fillRect(0,0,w,18);g.fillStyle='#ffe9a8';g.fillRect(w*0.35,h*0.3,w*0.3,h*0.5);g.fillStyle='#b8862a';for(let x=8;x<w;x+=24)g.fillRect(x,h*0.85,10,h*0.15);},128,128),toneMapped:false}),
  templeR:lam({map:plainTex('#c4562a',(g,w,h)=>{g.fillStyle='#8a3418';for(let x=0;x<w;x+=10)g.fillRect(x,0,3,h);}),emissive:'#2a0c04'}),
  gold:lam({color:'#e8b84a',emissive:'#6a4a10'}),bronze:lam({color:'#6a5a3a',emissive:'#1a1408'}),
  bus:lam({map:plainTex('#e8eaee',(g,w,h)=>{g.fillStyle='#1f6fbf';g.fillRect(0,h*0.72,w,h*0.12);g.fillStyle='#f2c400';g.fillRect(0,h*0.86,w,h*0.05);},128,128),emissive:'#30343a'}),
  busWin:new THREE.MeshBasicMaterial({map:plainTex('#1a2230',(g,w,h)=>{for(let x=4;x<w;x+=32){g.fillStyle=rnd()<0.5?'#ffe2a8':'#2a3444';g.fillRect(x,8,26,h-16);}},128,32),toneMapped:false}),
  bridgeD:lam({map:plainTex('#6a6d72',(g,w,h)=>speck(g,w,h,600,.1)),emissive:'#16181c'}),bridgeP:lam({color:'#8a8e94',emissive:'#1a1c20'}),
  levee:lam({map:plainTex('#9a9890',(g,w,h)=>{speck(g,w,h,500,.08);g.fillStyle='rgba(0,0,0,.12)';for(let y=0;y<h;y+=32)g.fillRect(0,y,w,3);g.fillStyle='#2f6b3a';g.fillRect(0,0,w,10);}),emissive:'#1e1e1c'}),
  gateY:lam({map:plainTex('#ffd400',(g,w,h)=>{g.fillStyle='#111';for(let i=-h;i<w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i+16,0);g.lineTo(i+16+h,h);g.lineTo(i+h,h);g.fill();}},64,64),emissive:'#3a3000'}),
  bikeP:new THREE.MeshBasicMaterial({color:'#7a2a2a'}),roadwork:lam({map:plainTex('#ff6a1a',(g,w,h)=>{g.fillStyle='#fff';for(let x=0;x<w;x+=32)g.fillRect(x,0,16,h);},64,32),emissive:'#401800'}),
  storeBand:new THREE.MeshBasicMaterial({map:plainTex('#1f3f8f',(g,w,h)=>{g.fillStyle='#ffb020';g.fillRect(0,h*0.72,w,h*0.14);g.fillStyle='#e8f4ff';g.fillRect(0,0,w,h*0.12);},128,32),toneMapped:false}),
  storeF:lam({map:plainTex('#e6e8ea',(g,w,h)=>{g.strokeStyle='rgba(0,0,0,.12)';for(let i=0;i<=w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}}),emissive:'#5a5c60'}),
  fridge:new THREE.MeshBasicMaterial({map:plainTex('#dff4ff',(g,w,h)=>{const cs=['#e8302a','#2a7ad0','#f2c400','#2aa84a','#ff7a1a','#ffffff','#7a3ad0'];for(let y=6;y<h;y+=22)for(let x=4;x<w;x+=10){g.fillStyle=cs[(rnd()*cs.length)|0];g.fillRect(x,y,6,14);}g.fillStyle='#9aa4ae';for(let x=0;x<w;x+=64)g.fillRect(x,0,4,h);},128,128),toneMapped:false}),
  counter:lam({map:plainTex('#d8dce0',(g,w,h)=>{g.fillStyle='#1f3f8f';g.fillRect(0,h*0.7,w,h*0.1);},64,64),emissive:'#3a3c40'}),eggPot:lam({color:'#3a2a1a',emissive:'#1a0c04'}),oden:lam({color:'#c8a060',emissive:'#3a2a10'}),
  register:lam({color:'#2a2e33',emissive:'#0a0c0e'}),
  shelf:lam({map:plainTex('#f0f0f0',(g,w,h)=>{const cs=['#e8302a','#2a7ad0','#f2c400','#2aa84a','#ff7a1a','#7a3ad0','#ffffff','#c46a10'];for(let y=0;y<h;y+=32){g.fillStyle='#b8bec6';g.fillRect(0,y,w,4);for(let x=2;x<w;x+=9){g.fillStyle=cs[(rnd()*cs.length)|0];g.fillRect(x,y+6,7,22);}}},128,128),emissive:'#ffffff',emissiveIntensity:0.28}),
  atm:lam({color:'#3a5a8a',emissive:'#10203a'}),wetSign:lam({color:'#ffd400',emissive:'#3a3000'}),cardboard:lam({map:plainTex('#b08a5a',(g,w,h)=>{g.fillStyle='#8a6a40';g.fillRect(0,h/2-3,w,6);}),emissive:'#1a1208'}),
  pipe:lam({color:'#7a7e84',emissive:'#141618'}),trashBin:lam({color:'#2a6b3a',emissive:'#0a1a0e'}),deliv:lam({color:'#3a3d42'}),delivBox:lam({color:'#ff4a8a',emissive:'#3a0a1a'}),
  betel:new THREE.MeshBasicMaterial({map:plainTex('#2a0a2a',(g,w,h)=>{const cs=['#ff2a2a','#2aff6a','#2a8aff','#ffd23a','#ff4ad8'];for(let y=0;y<h;y+=8){g.fillStyle=cs[(y/8)%5];g.fillRect(0,y,w,3);}},64,64),toneMapped:false}),
  claw:new THREE.MeshBasicMaterial({map:plainTex('#2a0a30',(g,w,h)=>{for(let x=0;x<w;x+=32){g.fillStyle='#ff6ad8';g.fillRect(x+2,4,28,h-8);g.fillStyle='#ffe2f4';g.fillRect(x+6,10,20,h*0.55);for(let k=0;k<5;k++){g.fillStyle=['#ffd23a','#7ad0ff','#ff8a5a','#a0ff8a','#ffffff'][k];g.beginPath();g.arc(x+9+k*3.5,h*0.55,4,0,7);g.fill();}}},128,64),toneMapped:false}),
  asphalt2:lam({map:plainTex('#2a2c30',(g,w,h)=>speck(g,w,h,800,.1)),emissive:'#08090a'}),
  scooterB:lam({color:'#3a6ad0',emissive:'#0a1a3a'}),scooterK:lam({color:'#2a2c30',emissive:'#08090a'}),seat:lam({color:'#16171a'}),lamp:new THREE.MeshBasicMaterial({color:'#fff4d8',toneMapped:false}),
  tail:new THREE.MeshBasicMaterial({color:'#ff2a2a',toneMapped:false}),tire:lam({color:'#141416'}),
  door:lam({map:plainTex('#8a9098',(g,w,h)=>{g.fillStyle='#6a7078';g.fillRect(6,6,w-12,h-12);g.fillStyle='#d0d4d8';g.fillRect(w*0.75,h*0.45,10,6);},64,128),emissive:'#1a1c20'}),
  stationIn:new THREE.MeshBasicMaterial({map:plainTex('#eaf2ff',(g,w,h)=>{g.fillStyle='#9aa6b4';for(let i=0;i<8;i++)g.fillRect(i*16,h*0.35+i*8,16,4);g.fillStyle='#c48c31';g.fillRect(0,0,w,10);g.fillStyle='#1f57c3';g.fillRect(w*0.1,14,w*0.8,16);},128,128),toneMapped:false}),
  expoRoof:lam({map:plainTex('#c9ced6',(g,w,h)=>{g.fillStyle='rgba(0,0,0,.14)';for(let x=0;x<w;x+=16)g.fillRect(x,0,2,h);g.fillStyle='rgba(255,255,255,.18)';for(let y=0;y<h;y+=64)g.fillRect(0,y,w,3);speck(g,w,h,300,.05);}),emissive:'#3a4048'}),
  rainbowD:lam({color:'#b9bcc2',emissive:'#2a2c30'}),archRed:lam({color:'#d0262e',emissive:'#4a0808'}),
  ledR:new THREE.MeshBasicMaterial({color:'#ff3a3a',toneMapped:false}),ledO:new THREE.MeshBasicMaterial({color:'#ff9a2a',toneMapped:false}),ledY:new THREE.MeshBasicMaterial({color:'#ffe23a',toneMapped:false}),
  ledG:new THREE.MeshBasicMaterial({color:'#3aff6a',toneMapped:false}),ledC:new THREE.MeshBasicMaterial({color:'#3ae2ff',toneMapped:false}),ledB:new THREE.MeshBasicMaterial({color:'#4a6aff',toneMapped:false}),ledP:new THREE.MeshBasicMaterial({color:'#c44aff',toneMapped:false}),
  tandoor:lam({color:'#8a5a3a',emissive:'#2a1408'}),bikeY:lam({color:'#f2a01a',emissive:'#3a2600'}),
  stationGlass:lam({map:plainTex('#2a3a4a',(g,w,h)=>{for(let x=0;x<w;x+=32)for(let y=0;y<h;y+=32){g.fillStyle=rnd()<0.7?'#ffe9c0':'#3a4a5a';g.fillRect(x+3,y+3,26,26);}}),emissive:0xffffff,emissiveMap:plainTex('#000',(g,w,h)=>{for(let x=0;x<w;x+=32)for(let y=0;y<h;y+=32){g.fillStyle=rnd()<0.7?'#c8b080':'#000';g.fillRect(x+3,y+3,26,26);}}),emissiveIntensity:0.8}),
  bridgeW:lam({map:plainTex('#c9ccd0',(g,w,h)=>{g.strokeStyle='rgba(0,0,0,.12)';for(let i=0;i<=w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();}}),emissive:'#4a4c50'}),
  mallA:(()=>{const o=officeTex(.8,'#1a2236');return lam({map:T(o.c),emissive:0xffffff,emissiveMap:T(o.e),emissiveIntensity:1.0});})(),
  mallB:(()=>{const o=officeTex(.7,'#2a1a30');return lam({map:T(o.c),emissive:0xffffff,emissiveMap:T(o.e),emissiveIntensity:1.0});})(),
  ledScreen:new THREE.MeshBasicMaterial({map:plainTex('#101830',(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#ff3d9a');gr.addColorStop(0.5,'#5a3aff');gr.addColorStop(1,'#3ae2ff');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='900 64px sans-serif';g.textAlign='center';g.fillText('2027',w/2,h*0.55);g.font='700 26px sans-serif';g.fillText('HAPPY NEW YEAR',w/2,h*0.8);},256,256),toneMapped:false}),
  kiosk:lam({color:'#e8e8e2',emissive:'#3a3a38'}),barrier2:lam({map:plainTex('#d8dce0',(g,w,h)=>{g.fillStyle='#c8102e';for(let x=0;x<w;x+=32)g.fillRect(x,h*0.3,16,h*0.25);},64,64),emissive:'#2a2c30'}),
  plaza:lam({map:plainTex('#5a5a62',(g,w,h)=>{g.strokeStyle='rgba(0,0,0,.25)';for(let i=0;i<=w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}speck(g,w,h,400,.06);}),emissive:'#1a1a1e'}),
  stage:lam({color:'#1a1a22',emissive:'#08080c'}),podium101:lam({map:plainTex('#3a5a62',(g,w,h)=>{for(let x=0;x<w;x+=16){g.fillStyle='#bfe8e0';g.fillRect(x+2,10,12,h-20);}g.fillStyle='#d8c080';g.fillRect(0,h-12,w,6);},128,64),emissive:'#3a6a6a'}),
  platform:lam({map:plainTex('#b9b6ae',(g,w,h)=>{speck(g,w,h,400,.06);g.strokeStyle='rgba(0,0,0,.16)';for(let i=0;i<=w;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}}),emissive:'#3a3a38'}),
  psd:new THREE.MeshLambertMaterial({color:'#c6ecff',emissive:'#2f4e62',transparent:true,opacity:.26,side:THREE.DoubleSide,depthWrite:false}),
  psdH:lam({map:plainTex('#2a2e34',(g,w,h)=>{g.fillStyle='#0b0d10';g.fillRect(8,30,w-16,60);g.fillStyle='#ffb020';for(let x=14;x<w-14;x+=9)g.fillRect(x,52,4,14);g.fillStyle='#c48c31';g.fillRect(0,h-14,w,8);},128,128),emissive:'#3a2a10'}),
  louver:new THREE.MeshLambertMaterial({map:plainTex('rgba(0,0,0,0)',(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#aab2bb';for(let x=0;x<w;x+=16)g.fillRect(x,0,9,h);g.fillRect(0,0,w,8);g.fillRect(0,h-8,w,8);}),transparent:true,alphaTest:0.3,side:THREE.DoubleSide,emissive:'#2a3038'}),
  bench:lam({color:'#9a7550',emissive:'#20160c'}),pids:lam({color:'#0f1318',emissive:'#05070a'}),
  roofArch:new THREE.MeshLambertMaterial({map:plainTex('#8f99a4',(g,w,h)=>{g.fillStyle='rgba(0,0,0,.18)';for(let x=0;x<w;x+=16)g.fillRect(x,0,2,h);speck(g,w,h,200,.05);}),emissive:'#2c333c',side:THREE.DoubleSide}),
  rib:new THREE.MeshLambertMaterial({color:'#c8ced6',emissive:'#30343a',side:THREE.DoubleSide}),cap:new THREE.MeshLambertMaterial({color:'#d9d6cf',emissive:'#303030',side:THREE.DoubleSide}),
  skyl:new THREE.MeshBasicMaterial({color:'#dff0ff',side:THREE.DoubleSide}),
  apronC:lam({map:plainTex('#5b5e62',(g,w,h)=>{speck(g,w,h,1400,.09);g.strokeStyle='rgba(20,20,20,.55)';g.lineWidth=2;for(let i=0;i<=w;i+=128){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}for(let i=0;i<5;i++){g.fillStyle='rgba(255,255,255,.035)';g.beginPath();g.ellipse(rnd()*w,rnd()*h,20+rnd()*40,8+rnd()*20,rnd()*3,0,7);g.fill();}},256,256),emissive:'#16181c'}),
  truck:lam({color:'#e6e6de',emissive:'#26262a'}),tank:lam({color:'#c9ced4',emissive:'#202428'}),tug:lam({color:'#e0a020',emissive:'#2a1e04'}),
  uld:lam({map:plainTex('#b8bec6',(g,w,h)=>{g.fillStyle='#8a9098';for(let x=0;x<w;x+=12)g.fillRect(x,0,3,h);g.fillStyle='#2a6bd0';g.fillRect(0,0,w,10);}),emissive:'#22262a'}),
  cone:lam({color:'#ff6a1a',emissive:'#501800'}),redP:new THREE.MeshBasicMaterial({color:'#a02020'}),white:new THREE.MeshBasicMaterial({color:'#dcdcd4'}),
  grass:lam({map:plainTex('#1d3324',(g,w,h)=>speck(g,w,h,900,.12)),emissive:'#06100a'}),runway:lam({map:plainTex('#24262a',(g,w,h)=>speck(g,w,h,1200,.1)),emissive:'#08090a'}),
  river:new THREE.MeshBasicMaterial({map:plainTex('#24406a',(g,w,h)=>{for(let i=0;i<140;i++){const y=rnd()*h,x=rnd()*w;g.fillStyle=`rgba(${rnd()<0.5?'255,214,150':'170,200,255'},${(0.15+rnd()*0.35).toFixed(2)})`;g.fillRect(x,y,8+rnd()*40,1.5);}},256,256),toneMapped:false}),tower:lam({color:'#d8dce0',emissive:'#3a3e44'}),towerCab:new THREE.MeshBasicMaterial({color:'#5f9a96'}),
  stair:lam({map:plainTex('#8d8a84',(g,w,h)=>{speck(g,w,h,500,.1);g.fillStyle='#e0b020';g.fillRect(0,h-10,w,6);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,h-4,w,4);})}),
  shopS:lam({map:plainTex('#2a2c33',(g,w,h)=>{g.fillStyle='#ffe7b8';g.fillRect(8,14,w-16,h*0.55);g.fillStyle='rgba(60,40,20,.55)';for(let x=8;x<w-8;x+=22)g.fillRect(x,14,3,h*0.55);g.fillStyle='#c0392b';g.fillRect(0,0,w,12);g.fillStyle='#8a8f98';for(let y=h*0.62;y<h;y+=5)g.fillRect(0,y,w,2);},128,128),emissive:'#ffffff',emissiveMap:plainTex('#000',(g,w,h)=>{g.fillStyle='#d8b880';g.fillRect(8,14,w-16,h*0.55);g.fillStyle='#a02818';g.fillRect(0,0,w,12);},128,128)}),
  cage:new THREE.MeshLambertMaterial({map:plainTex('rgba(0,0,0,0)',(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#b8bcc2';for(let x=0;x<w;x+=12)g.fillRect(x,0,3,h);g.fillRect(0,0,w,5);g.fillRect(0,h/2,w,4);g.fillRect(0,h-5,w,5);g.strokeStyle='#b8bcc2';g.lineWidth=2;for(let x=0;x<w;x+=24){g.beginPath();g.arc(x+12,h*0.25,7,0,7);g.stroke();}}),transparent:true,alphaTest:0.3,side:THREE.DoubleSide,emissive:'#202428'}),
  stationW:lam({map:plainTex('#d9d6cf',(g,w,h)=>{speck(g,w,h,300,.05);g.fillStyle='#c48c31';g.fillRect(0,h*0.78,w,h*0.06);})}),
  tile:lam({map:plainTex('#c9c6be',(g,w,h)=>{g.strokeStyle='rgba(0,0,0,.18)';for(let i=0;i<=w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}g.fillStyle='#e0b020';g.fillRect(0,60,w,6);}),emissive:'#3a3a38'}),
  ceil:lam({map:plainTex('#e8eaee',(g,w,h)=>{g.fillStyle='#ffffff';for(let x=8;x<w;x+=42)g.fillRect(x,0,14,h);}),emissive:'#8a8e96'}),
  glassS:new THREE.MeshLambertMaterial({color:'#9fd0f0',emissive:'#2a4a60',transparent:true,opacity:.38,side:THREE.DoubleSide}),
  glassBrk:new THREE.MeshLambertMaterial({color:'#c8ecff',emissive:'#5a8aa8',transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false}),
  gate:lam({map:plainTex('#9aa0a8',(g,w,h)=>{for(let x=0;x<w;x+=34){g.fillStyle='#5a6068';g.fillRect(x,0,14,h);g.fillStyle='#38f2ff';g.fillRect(x+3,8,8,8);g.fillStyle='#ff5050';g.fillRect(x+3,22,8,6);}}),emissive:'#2a3038'}),
  fare:lam({map:plainTex('#2f6fc0',(g,w,h)=>{g.fillStyle='#0c1830';g.fillRect(16,14,w-32,40);g.fillStyle='#7fd0ff';g.fillRect(20,18,w-40,32);g.fillStyle='#e9ecef';g.fillRect(24,70,w-48,10);},128,128),emissive:'#10305a'}),
  booth:lam({map:plainTex('#e9ecef',(g,w,h)=>{g.fillStyle='#bfe6ff';g.fillRect(6,10,w-12,h*0.45);g.fillStyle='#c48c31';g.fillRect(0,h*0.6,w,8);},128,128),emissive:'#4a5058'}),
  escal:lam({map:plainTex('#5a5e66',(g,w,h)=>{g.fillStyle='#2a2c30';for(let x=0;x<w;x+=8)g.fillRect(x,0,3,h);g.fillStyle='#e0b020';g.fillRect(0,h-8,w,8);})}),
  shop:lam({color:'#e8f4ff',emissive:'#9ab8d0'}),
  fence:lam({map:plainTex('rgba(0,0,0,0)',(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#9aa6b0';g.lineWidth=3;for(let i=-h;i<w;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.stroke();g.beginPath();g.moveTo(i+h,0);g.lineTo(i,h);g.stroke();}}),transparent:true,alphaTest:0.3,side:THREE.DoubleSide}),
  yellow:new THREE.MeshBasicMaterial({color:'#e0b020'}),cart:lam({color:'#3a5a8a',emissive:'#0c1830'}),bag:lam({map:plainTex('#c94',(g,w,h)=>{const cs=['#c0392b','#2c3e50','#8e44ad','#16a085','#f39c12','#7f8c8d'];for(let i=0;i<16;i++){g.fillStyle=cs[i%cs.length];g.fillRect((i%4)*32,Math.floor(i/4)*32,30,30);}})}),
  plane:lam({map:plainTex('#eef1f4',(g,w,h)=>{g.fillStyle='#1f4f9a';g.fillRect(0,h*0.62,w,h*0.1);g.fillStyle='#1c2430';for(let x=6;x<w;x+=16)g.fillRect(x,h*0.36,8,10);},128,128),emissive:'#3a4048'}),
  cockpit:new THREE.MeshBasicMaterial({color:'#1a3550'}),livery:lam({color:'#1f4f9a',emissive:'#0a1a33'}),engine:lam({color:'#b8c0c8',emissive:'#20262c'}),gear:lam({color:'#2a2c30'}),
  jetb:lam({map:plainTex('#c8ccd0',(g,w,h)=>{g.fillStyle='#9aa0a6';for(let x=0;x<w;x+=32)g.fillRect(x,0,3,h);g.fillStyle='#7fc8ff';g.fillRect(0,h*0.4,w,h*0.18);})}),
  terminal:(()=>{const c=cv(256,256),e=cv(256,256),g=c.getContext('2d'),q=e.getContext('2d');g.fillStyle='#2a3440';g.fillRect(0,0,256,256);q.fillStyle='#000';q.fillRect(0,0,256,256);
    for(let x=0;x<256;x+=64){const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#3b4d62');gr.addColorStop(0.55,'#c9b48a');gr.addColorStop(1,'#ffe2b0');g.fillStyle=gr;g.fillRect(x+4,6,56,244);
      const qr=q.createLinearGradient(0,0,0,256);qr.addColorStop(0,'#0a0f16');qr.addColorStop(0.6,'#8a7350');qr.addColorStop(1,'#ffd9a0');q.fillStyle=qr;q.fillRect(x+4,6,56,244);
      for(const k of[g,q]){k.fillStyle='#1a1d22';for(let i=0;i<4;i++)k.fillRect(x+8+i*13,214,10,22);k.fillRect(x+6,236,52,4);}
      if(rnd()<0.6){for(const k of[g,q]){k.fillStyle='#151820';const px=x+14+rnd()*30;k.fillRect(px,190,7,40);k.beginPath();k.arc(px+3.5,186,5,0,7);k.fill();}}}
    g.fillStyle='#8a929c';for(let y=0;y<256;y+=128)g.fillRect(0,y,256,6);
    return lam({map:T(c),emissive:0xffffff,emissiveMap:T(e),emissiveIntensity:0.9});})(),
  taxi:lam({color:'#f2c400',emissive:'#3a2c00'}),
  grate:lam({map:plainTex('#5a6068',(g,w,h)=>{g.fillStyle='#2a2e34';for(let y=0;y<h;y+=10)for(let x=0;x<w;x+=10)g.fillRect(x+2,y+2,6,6);}),emissive:'#101216'}),
  glass2:new THREE.MeshLambertMaterial({color:'#9fd8ff',emissive:'#1a3a52',transparent:true,opacity:.55}),
  solar:lam({color:'#1f3c6e',emissive:'#0c1a33'}),pot:lam({color:'#8a4b2e'}),plant:lam({color:'#2f6b3a',emissive:'#0a1a0c'}),
  /* 南港車站、流行音樂中心 */
  tileW:lam({map:plainTex('#e4e7ea',(g,w,h)=>{g.fillStyle='#c4c9cf';for(let x=0;x<w;x+=16)g.fillRect(x,0,1,h);for(let y=0;y<h;y+=16)g.fillRect(0,y,w,1);speck(g,w,h,80,.04);}),emissive:'#4a4e54'}),
  tileF:lam({map:plainTex('#a9adb2',(g,w,h)=>{g.fillStyle='#8a8f96';for(let x=0;x<w;x+=32)g.fillRect(x,0,2,h);for(let y=0;y<h;y+=32)g.fillRect(0,y,w,2);speck(g,w,h,200,.06);}),emissive:'#26282c'}),
  ceilW:lam({map:plainTex('#d6dade',(g,w,h)=>{g.fillStyle='#f8fbff';for(let y=8;y<h;y+=32)g.fillRect(0,y,w,6);g.fillStyle='#b8bec6';for(let x=0;x<w;x+=32)g.fillRect(x,0,1,h);}),emissive:'#8a9098'}),
  pdoor:new THREE.MeshLambertMaterial({map:plainTex('rgba(0,0,0,0)',(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='rgba(160,210,240,.35)';g.fillRect(0,0,w,h);g.fillStyle='#c8cdd3';g.fillRect(0,0,w,6);g.fillRect(0,0,5,h);g.fillRect(w-5,0,5,h);g.fillRect(w/2-2,0,4,h);}),transparent:true,emissive:'#1a3040',depthWrite:false}),
  trainBL:lam({map:plainTex('#e9ecef',(g,w,h)=>{g.fillStyle='#1f5fbf';g.fillRect(0,h*0.66,w,h*0.1);g.fillRect(0,h*0.2,w,4);g.fillStyle='#22303c';for(let x=6;x<w;x+=32)g.fillRect(x,h*0.25,22,h*0.3);}),emissive:'#4a5058'}),
  thsr:lam({map:plainTex('#f2f3f5',(g,w,h)=>{g.fillStyle='#1c2430';g.fillRect(0,h*0.3,w,h*0.2);g.fillStyle='#f0702a';g.fillRect(0,h*0.55,w,h*0.07);g.fillStyle='#1c2430';g.fillRect(0,h*0.64,w,h*0.03);}),emissive:'#4a4e54'}),
  tra:lam({map:plainTex('#eef0f2',(g,w,h)=>{g.fillStyle='#24346a';g.fillRect(0,h*0.28,w,h*0.24);g.fillStyle='#f2c400';g.fillRect(0,h*0.56,w,h*0.05);g.fillStyle='#d23a3a';g.fillRect(0,h*0.63,w,h*0.03);}),emissive:'#44484e'}),
  tmcRoof:lam({map:plainTex('#8d969f',(g,w,h)=>{for(let i=0;i<14;i++){g.fillStyle='rgba(200,220,255,'+(0.06+rnd()*0.12).toFixed(2)+')';g.beginPath();const x=rnd()*w,y=rnd()*h;g.moveTo(x,y);g.lineTo(x+40,y+10);g.lineTo(x+10,y+44);g.fill();}g.strokeStyle='rgba(20,26,34,.45)';g.lineWidth=2;for(let x=-h;x<w;x+=24){g.beginPath();g.moveTo(x,0);g.lineTo(x+h,h);g.stroke();}}),emissive:'#262c34'}),
  tmcWall:lam({map:plainTex('#2c3138',(g,w,h)=>{g.fillStyle='#4a525c';for(let x=0;x<w;x+=6)g.fillRect(x,0,2,h);g.fillStyle='rgba(160,200,255,.25)';for(let y=0;y<h;y+=24)g.fillRect(0,y,w,2);}),emissive:'#0e1216'}),
  tmcGlass:(()=>{const c=cv(128,128),e=cv(128,128),g=c.getContext('2d'),q=e.getContext('2d');g.fillStyle='#2a3848';g.fillRect(0,0,128,128);q.fillStyle='#000';q.fillRect(0,0,128,128);const cs=['#9fe8ff','#c9b8ff','#ffb3f0','#e8f6ff','#6ac8ff'];
    for(let y=0;y<128;y+=8)for(let x=0;x<128;x+=8){const k=rnd();if(k<0.55){const col=cs[Math.floor(rnd()*cs.length)];g.fillStyle=col;g.fillRect(x+1,y+1,6,6);q.fillStyle=k<0.3?col:'#202838';q.fillRect(x+1,y+1,6,6);}}
    return lam({map:T(c),emissive:0xffffff,emissiveMap:T(e),emissiveIntensity:0.75});})(),
  archW:lam({color:'#e8ecf0',emissive:'#6a7078'}),
  /* 松山區：行道樹、小巨蛋 */
  trunk:lam({color:'#4a3426',emissive:'#120a06'}),
  leaf:lam({map:plainTex('#2c5a2e',(g,w,h)=>{const cs=['#3f7a3a','#24502a','#5a8f45','#1c3f22'];for(let i=0;i<260;i++){g.fillStyle=cs[i%4];g.beginPath();g.arc(rnd()*w,rnd()*h,3+rnd()*7,0,7);g.fill();}}),emissive:'#10301a'}),
  arenaW:lam({map:plainTex('#d9dee4',(g,w,h)=>{g.fillStyle='#b8c0c8';for(let x=0;x<w;x+=16)g.fillRect(x,0,2,h);g.fillStyle='#4aa8ff';g.fillRect(0,h*0.45,w,6);g.fillStyle='#9fd8ff';g.fillRect(0,h*0.2,w,2);}),emissive:'#3a4048'}),
  arenaR:lam({map:plainTex('#aeb6bf',(g,w,h)=>{g.fillStyle='#8c949e';for(let x=0;x<w;x+=12)g.fillRect(x,0,1,h);for(let y=0;y<h;y+=32)g.fillRect(0,y,w,2);speck(g,w,h,120,.05);}),emissive:'#24282e'}),
  /* 松山機場觀景台 */
  vwall:lam({map:plainTex('#2c5a2e',(g,w,h)=>{const cs=['#4f9a3e','#2a6a30','#7ab84a','#1e4a26','#9bd060','#3a7a34'];for(let i=0;i<420;i++){g.fillStyle=cs[i%6];g.beginPath();g.ellipse(rnd()*w,rnd()*h,2+rnd()*5,1.5+rnd()*3,rnd()*3,0,7);g.fill();}g.fillStyle='rgba(20,30,20,.5)';for(let x=0;x<w;x+=32)g.fillRect(x,0,1,h);}),emissive:'#12301a'}),
  mtnW:lam({map:plainTex('#cfd6dc',(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#eef2f5');gr.addColorStop(1,'#9aa6b2');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='rgba(80,100,120,.35)';for(let y=0;y<h;y+=21)g.fillRect(0,y,w,2);speck(g,w,h,160,.05);}),emissive:'#2a3036'}),
  cloudS:lam({color:'#f4f6f8',emissive:'#3a3e44'}),
  /* 101 一樓大廳、降落傘 */
  marble:lam({map:plainTex('#d9cdb8',(g,w,h)=>{g.strokeStyle='rgba(150,130,100,.35)';for(let i=0;i<14;i++){g.beginPath();g.moveTo(rnd()*w,0);g.bezierCurveTo(rnd()*w,h*0.3,rnd()*w,h*0.7,rnd()*w,h);g.stroke();}g.fillStyle='rgba(90,80,60,.4)';for(let x=0;x<w;x+=64)g.fillRect(x,0,1,h);}),emissive:'#3a342a'}),
  chuteR:lam({color:'#e8403a',emissive:'#3a0e0c'}),chuteB:lam({color:'#2f6fd8',emissive:'#0c1a3a'}),pebble:lam({map:plainTex('#b9ad9a',(g,w,h)=>{speck(g,w,h,300,.12);}),emissive:'#2a261e'}),
  stallR:lam({map:stripes('#c8323a','#f3e2c0'),emissive:'#2a0c0e'}),stallY:lam({map:stripes('#e0a020','#fff3d0'),emissive:'#2a1e06'}),stallB:lam({map:stripes('#2f6fc0','#eef3ff'),emissive:'#0c1830'}),
};
{const o=officeTex(.42,'#1a2234');M.office=lam({map:T(o.c),emissive:0xffffff,emissiveMap:T(o.e),emissiveIntensity:0.55});}
const TILE={marble:[3,3],leaf:[3,3],vwall:[2.5,2.5],mtnW:[3,2.4],pebble:[1.5,1.5],arenaW:[6,6],arenaR:[4,4],tileW:[2,2],tileF:[2,2],ceilW:[3,3],pdoor:[2.1,2.3],trainBL:[16,3.4],thsr:[20,3.9],tra:[18,3.8],tmcRoof:[4,4],tmcWall:[3,3],tmcGlass:[3,3],mallA:[6,8],mallB:[6,8],podium101:[8,12],plaza:[2,2],barrier2:[2,1.1],stationGlass:[6,8],bridgeW:[2,2],expoRoof:[4,4],river:[30,30],levee:[4,6],bridgeD:[4,4],shelf:[1.2,1.6],fridge:[1.4,2.2],storeF:[1.2,1.2],cardboard:[1.1,1.1],asphalt2:[8,8],gateY:[0.6,0.6],crateG:[0.6,0.4],templeR:[1,1],templeW:[2,2],seafood:[1.9,1.9],tank2:[1.6,1.9],iceC:[1,1],apronC:[10,10],terminal:[6,8.3],uld:[1.2,1.7],runway:[20,20],grass:[8,8],louver:[2,4.2],platform:[2,2],psdH:[2.6,0.55],stair:[3,0.46],shopS:[2.6,2.9],cage:[1.6,1.6],stationW:[4,5.7],tile:[2,2],ceil:[3,3],gate:[3.4,1.05],fare:[1.2,2],escal:[2,0.44],fence:[2,2.6],plane:[3,4.2],jetb:[3,4.1],terminal:[3,3],bag:[1,1],chiller:[3,1.2],grate:[0.8,0.8],deck:[3,3],barrier:[2.2,4.6],cabinet:[1.2,1.2],stallR:[0.9,0.9],stallY:[0.9,0.9],stallB:[0.9,0.9],fA:[6,6],fB:[6,6],fC:[6,6],fD:[6,6],office:[8,8],roof:[5,5],tinBlue:[2.4,2.4],tinRust:[2.4,2.4],asphalt:[7,7],concrete:[3,3],hazard:[1.2,1.2],crate:[0.55,0.55],ac:[0.9,0.7],awnR:[1.1,1.1],awnB:[1.1,1.1],awnG:[1.1,1.1],viaduct:[4,4],sheet:[1.6,1.6],food:[0.8,0.8]};

/* ---------- geometry merge ---------- */
function mergeGeos(gs){
  let nv=0,ni=0;const hasC=gs.every(g=>g.attributes.color);
  for(const g of gs){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;}
  const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),col=hasC?new Float32Array(nv*3):null,idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni);
  let vo=0,io=0;
  for(const g of gs){const n=g.attributes.position.count;pos.set(g.attributes.position.array,vo*3);nor.set(g.attributes.normal.array,vo*3);uv.set(g.attributes.uv.array,vo*2);if(col)col.set(g.attributes.color.array,vo*3);
    if(g.index){const a=g.index.array;for(let k=0;k<a.length;k++)idx[io+k]=a[k]+vo;io+=a.length;}else{for(let k=0;k<n;k++)idx[io+k]=vo+k;io+=n;}
    vo+=n;g.dispose();}
  const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(pos,3));out.setAttribute('normal',new THREE.BufferAttribute(nor,3));out.setAttribute('uv',new THREE.BufferAttribute(uv,2));if(col)out.setAttribute('color',new THREE.BufferAttribute(col,3));
  out.setIndex(new THREE.BufferAttribute(idx,1));out.computeBoundingSphere();return out;
}
function boxGeo(b){
  const w=b.maxX-b.minX,h=b.maxY-b.minY,d=b.maxS-b.minS,ds=BEND&&d>3&&BEND.near(b.minS,b.maxS)?Math.min(200,Math.ceil(d/2.5)):1,g=new THREE.BoxGeometry(w,h,d,1,1,ds),t=TILE[b.mat],uv=g.attributes.uv;
  if(t){if(ds===1){const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,uv.getX(i)*dims[f][0]/t[0],uv.getY(i)*dims[f][1]/t[1]);}}
    else{const nm=g.attributes.normal;for(let i=0;i<uv.count;i++){const ax=Math.abs(nm.getX(i)),ay=Math.abs(nm.getY(i)),dd=ax>0.5?[d,h]:ay>0.5?[w,d]:[w,h];uv.setXY(i,uv.getX(i)*dd[0]/t[0],uv.getY(i)*dd[1]/t[1]);}}}
  g.translate((b.minX+b.maxX)/2,(b.minY+b.maxY)/2,-(b.minS+b.maxS)/2);return g;
}
function addStatic(buckets,mats,opts={}){for(const k in buckets){const m=mats[k];if(!m)continue;const mesh=new THREE.Mesh(mergeGeos(buckets[k]),m);mesh.matrixAutoUpdate=false;mesh.updateMatrix();if(opts.noCull)mesh.frustumCulled=false;scene.add(mesh);}}

/* ---------- signs ---------- */
const SST={lb:{bg:'#f7f3e8',fg:'#d0142c',gl:'#fff1d6',ed:'#c9c2b0'},lby:{bg:'#ffd23f',fg:'#c8102e',gl:'#ffd23f',ed:'#e0a800'},lbr:{bg:'#d61a2f',fg:'#fff6e0',gl:'#ff3b4e',ed:'#8a0f1c'},lbb:{bg:'#1f57c3',fg:'#ffffff',gl:'#4f8dff',ed:'#123a88'},
  neonP:{bg:'#170a19',fg:'#ff4fd8',gl:'#ff4fd8',neon:1},neonC:{bg:'#07141a',fg:'#3ff3ff',gl:'#3ff3ff',neon:1},neonG:{bg:'#0a170c',fg:'#59ff7a',gl:'#59ff7a',neon:1},neonY:{bg:'#1a1406',fg:'#ffd54a',gl:'#ffd54a',neon:1},
  bill:{bg:'#ffffff',fg:'#d0142c',gl:'#ffffff',ed:'#1f57c3',bill:1},warn:{bg:'#ffd400',fg:'#111111',gl:'#ffd400',warn:1},gate:{bg:'#b3141f',fg:'#ffe08a',gl:'#ff4040',ed:'#ffd25a'},stall:{bg:'#fff4d6',fg:'#c8102e',gl:'#ffe7b0',ed:'#e9b949'},heli:{bg:'#2a2d33',fg:'#f4f4f4',gl:'#ffd23f',heli:1},led:{bg:'#07080a',fg:'#ffb020',gl:'#ffb020',neon:1},store:{bg:'#1f3f8f',fg:'#ffffff',gl:'#5a9aff',ed:'#ffb020'},paint:{bg:'rgba(0,0,0,0)',fg:'#e8c020',gl:'#e8c020',paint:1}};
const FONT='"Noto Sans TC","PingFang TC","Heiti TC","Microsoft JhengHei","Noto Sans CJK TC",sans-serif';
const signCache={};
function signTex(text,sty,vert){
  const key=text+'|'+sty+'|'+(vert?1:0);if(signCache[key])return signCache[key];
  const ch=[...text],n=ch.length,st=SST[sty]||SST.lb;
  const c=st.heli?cv(256,256):vert?cv(128,128*n+32):cv(128*n+70,150),g=c.getContext('2d'),W=c.width,Hh=c.height;
  g.fillStyle=st.bg;g.fillRect(0,0,W,Hh);
  if(st.paint){g.clearRect(0,0,W,Hh);g.fillStyle=st.fg;g.textAlign='center';g.textBaseline='middle';g.font=`900 120px ${FONT}`;g.fillText(text,W/2,80);const t=T(c,false);return signCache[key]={tex:t,glow:st.gl,neon:false,key,noHalo:true,paint:true};}
  if(st.heli){g.strokeStyle='#ffd23f';g.lineWidth=14;g.beginPath();g.arc(128,128,112,0,7);g.stroke();g.fillStyle=st.fg;g.font=`900 150px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('H',128,136);const t=T(c,false);return signCache[key]={tex:t,glow:st.gl,neon:false,key,noHalo:true};}
  if(st.warn){g.fillStyle='#111';for(let i=-40;i<W;i+=36){g.beginPath();g.moveTo(i,0);g.lineTo(i+16,0);g.lineTo(i+4,14);g.lineTo(i-12,14);g.fill();g.beginPath();g.moveTo(i,Hh-14);g.lineTo(i+16,Hh-14);g.lineTo(i+4,Hh);g.lineTo(i-12,Hh);g.fill();}}
  if(st.bill){g.fillStyle=st.ed;g.fillRect(0,Hh-22,W,22);}
  if(st.ed&&!st.bill){g.strokeStyle=st.ed;g.lineWidth=10;g.strokeRect(5,5,W-10,Hh-10);}
  if(st.neon){g.strokeStyle=st.fg;g.globalAlpha=.5;g.lineWidth=4;g.strokeRect(8,8,W-16,Hh-16);g.globalAlpha=1;}
  g.textAlign='center';g.textBaseline='middle';g.font=`900 ${vert?98:104}px ${FONT}`;
  const draw=()=>{if(vert)ch.forEach((t,i)=>g.fillText(t,64,16+64+128*i+4));else g.fillText(text,W/2,(st.warn?76:72)+2);};
  if(st.neon){g.shadowColor=st.gl;g.shadowBlur=24;g.fillStyle=st.fg;draw();draw();g.shadowBlur=0;g.globalAlpha=.55;g.fillStyle='#fff';draw();g.globalAlpha=1;}
  else{g.fillStyle=st.fg;draw();}
  const t=T(c,false);t.generateMipmaps=true;
  return signCache[key]={tex:t,glow:st.gl,neon:!!st.neon,key};
}
function glowTex(){const c=cv(128,128),g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return T(c,false);}
const GLOW=glowTex();
function orient(g,face){if(face==='+y')g.rotateX(-Math.PI/2);else if(face==='+x')g.rotateY(Math.PI/2);else if(face==='-x')g.rotateY(-Math.PI/2);else if(face==='+s')g.rotateY(Math.PI);}

/* ---------- build world ---------- */
function buildWorld(){
  const bk={};const add=(k,g)=>(bk[k]=bk[k]||[]).push(g);
  for(const b of L.boxes)if(b.mat&&M[b.mat])add(b.mat,boxGeo(b));
  for(const c of L.cyls){const g=new THREE.CylinderGeometry(c.r,c.r,c.h,16,c.axis==='s'&&BEND&&BEND.near(c.s-c.h/2,c.s+c.h/2)?Math.ceil(c.h/2.5):1);if(c.axis==='s'){g.rotateX(Math.PI/2);g.translate(c.x,c.y,-c.s);}else if(c.axis==='x'){g.rotateZ(Math.PI/2);g.translate(c.x,c.y,-c.s);}else g.translate(c.x,c.y+c.h/2,-c.s);add(c.mat,g);}
  for(const a of L.arches){const Rr=(a.w*a.w+a.h*a.h)/(2*a.h),cy=a.y+a.h-Rr,hh=Math.asin(a.w/Rr),len=a.s1-a.s0;
    const g=new THREE.CylinderGeometry(Rr,Rr,len,a.rib?28:36,1,true,Math.PI-hh,2*hh);g.rotateX(Math.PI/2);g.translate(0,cy,-(a.s0+a.s1)/2);add(a.rib?'rib':'roofArch',g);
    if(!a.rib){const g2=new THREE.CylinderGeometry(Rr-0.06,Rr-0.06,len,8,1,true,Math.PI-0.09,0.18);g2.rotateX(Math.PI/2);g2.translate(0,cy,-(a.s0+a.s1)/2);add('skyl',g2);
      if(a.cap){const sh=new THREE.Shape();sh.moveTo(-a.w,a.y);for(let i=0;i<=24;i++){const f=-hh+2*hh*i/24;sh.lineTo(Rr*Math.sin(f),cy+Rr*Math.cos(f));}sh.lineTo(a.w,a.y);
        for(const ss of[a.s0,a.s1]){const cg=new THREE.ShapeGeometry(sh);cg.translate(0,0,-ss);add('cap',cg);}}}}
  addStatic(bk,M);
  buildPlanes();
  /* signs + halos */
  const sg={},sm={},halos=[];const tmpC=new THREE.Color();
  for(const s of L.signs){const st=signTex(s.text,s.style,s.vert);
    const g=new THREE.PlaneGeometry(s.w,s.h);orient(g,s.face);g.translate(s.x,s.y,-s.s);(sg[st.key]=sg[st.key]||[]).push(g);
    if(!sm[st.key])sm[st.key]=new THREE.MeshBasicMaterial({map:st.tex,toneMapped:false,transparent:!!st.paint,depthWrite:!st.paint});
    if(st.noHalo)continue;
    const hg=new THREE.PlaneGeometry(s.w*1.35+0.7,s.h*1.25+0.7);orient(hg,s.face);
    const off=s.face==='+x'?-0.03:s.face==='-x'?0.03:0,offz=s.face==='-s'?-0.03:s.face==='+s'?0.03:0;
    hg.translate(s.x+off,s.y,-s.s+offz);tmpC.set(st.glow).multiplyScalar(st.neon?0.9:0.5);
    const ca=new Float32Array(12);for(let i=0;i<4;i++){ca[i*3]=tmpC.r;ca[i*3+1]=tmpC.g;ca[i*3+2]=tmpC.b;}hg.setAttribute('color',new THREE.BufferAttribute(ca,3));halos.push(hg);}
  addStatic(sg,sm);
  const streak=(x,s0,w,l,col,k)=>{const g=new THREE.PlaneGeometry(w,l);g.rotateX(-Math.PI/2);g.translate(x,0.03,-(s0+l*0.35));tmpC.set(col).multiplyScalar(k);const ca=new Float32Array(12);for(let i=0;i<4;i++)ca.set([tmpC.r,tmpC.g,tmpC.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(ca,3));halos.push(g);};
  for(const b of L.bulbs){if(b.k===1)streak(b.x,b.s,0.7,3.6,b.c,0.38);else if(b.k===0&&b.y>3.5&&b.y<5&&b.s>218&&b.s<334)streak(b.x,b.s,0.45,2.4,b.c,0.3);}
  for(const sn of L.signs){if(sn.face==='-s'&&sn.vert&&sn.s>218&&sn.s<526&&Math.abs(sn.x)<6.6){const st=signTex(sn.text,sn.style,sn.vert);streak(sn.x,sn.s,0.9,4.5,st.glow,0.28);}}
  for(const RV of[L.rivS,...(L.rivL||[])].filter(Boolean))for(let i=0;i<70;i++){const x=(rnd()-0.5)*260,s0=RV[0]+4+rnd()*(RV[1]-RV[0]-8);const w=0.5+rnd()*1.2,l=6+rnd()*14,g=new THREE.PlaneGeometry(w,l);g.rotateX(-Math.PI/2);g.translate(x,-2.57,-(s0+l*0.35));tmpC.set(rnd()<0.6?'#ffc880':'#9fc8ff').multiplyScalar(0.55);const ca=new Float32Array(12);for(let k=0;k<4;k++)ca.set([tmpC.r,tmpC.g,tmpC.b],k*3);g.setAttribute('color',new THREE.BufferAttribute(ca,3));halos.push(g);}
  for(const pl of L.pools){const g=new THREE.PlaneGeometry(pl.r*2,pl.r*1.6);g.rotateX(-Math.PI/2);g.translate(pl.x,0.05,-pl.s);tmpC.set(pl.c).multiplyScalar(0.34);const ca=new Float32Array(12);for(let i=0;i<4;i++)ca.set([tmpC.r,tmpC.g,tmpC.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(ca,3));halos.push(g);}
  const hm=new THREE.Mesh(mergeGeos(halos),new THREE.MeshBasicMaterial({map:GLOW,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));hm.renderOrder=2;scene.add(hm);
  /* bulbs */
  const DOT=GLOW;const groups=[[],[],[]];for(const b of L.bulbs)groups[b.k].push(b);
  const sizes=[0.55,1.25,0.9];
  groups.forEach((arr,k)=>{if(!arr.length)return;const p=new Float32Array(arr.length*3),c=new Float32Array(arr.length*3);arr.forEach((b,i)=>{p.set([b.x,b.y,-b.s],i*3);tmpC.set(b.c);c.set([tmpC.r,tmpC.g,tmpC.b],i*3);});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));
    const pts=new THREE.Points(g,new THREE.PointsMaterial({size:sizes[k],map:DOT,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));pts.renderOrder=3;scene.add(pts);});
  buildSky();
}
const skyGroup=new THREE.Group(),SKY={};skyGroup.userData.noBend=true;
function buildSky(){
  const sg=new THREE.SphereGeometry(2600,32,16),pa=sg.attributes.position,ca=new Float32Array(pa.count*3);
  const top=new THREE.Color('#06050f'),mid=new THREE.Color('#1c1438'),hor=new THREE.Color('#5b2a57'),c=new THREE.Color();
  for(let i=0;i<pa.count;i++){const y=pa.getY(i)/2600;if(y>0.18)c.copy(mid).lerp(top,Math.min(1,(y-0.18)/0.6));else c.copy(hor).lerp(mid,Math.max(0,(y+0.05)/0.23));ca.set([c.r,c.g,c.b],i*3);}
  sg.setAttribute('color',new THREE.BufferAttribute(ca,3));
  const sky=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));sky.renderOrder=-1;skyGroup.add(sky);scene.add(skyGroup);SKY.sg=sg;
  {const hp=[],hi=[],N=90;for(let i=0;i<=N;i++){const az=-Math.PI*0.62+Math.PI*1.24*i/N,h=70+90*Math.abs(Math.sin(i*0.37))+60*Math.abs(Math.sin(i*0.11+1))+40*Math.sin(i*1.7)**2,R0=2150;
      const x=Math.sin(az)*R0,z=-Math.cos(az)*R0;hp.push(x,-20,z,x,h,z);if(i<N){const b=i*2;hi.push(b,b+2,b+1,b+1,b+2,b+3);}}
    const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hp,3));hg.setIndex(hi);
    SKY.hillM=new THREE.MeshBasicMaterial({color:'#0b0d1a',fog:false,side:THREE.DoubleSide,depthWrite:false});const hm=new THREE.Mesh(hg,SKY.hillM);hm.renderOrder=-1;skyGroup.add(hm);
    const lp=[];for(let i=0;i<220;i++){const az=-Math.PI*0.6+rnd()*Math.PI*1.2,R0=2140,x=Math.sin(az)*R0,z=-Math.cos(az)*R0;lp.push(x,-10+rnd()*70,z);}
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));SKY.hillL=new THREE.PointsMaterial({size:1.6,sizeAttenuation:false,color:'#ffd9a0',transparent:true,opacity:.7,fog:false,depthWrite:false});
    const lpts=new THREE.Points(lg,SKY.hillL);lpts.frustumCulled=false;skyGroup.add(lpts);
    SKY.sun=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:'#ffb072',transparent:true,opacity:0,blending:THREE.AdditiveBlending,fog:false,depthWrite:false}));SKY.sun.scale.set(1900,800,1);SKY.sun.position.set(2150,60,780);skyGroup.add(SKY.sun);}
  if(L.wheel){const W0=L.wheel,wg=new THREE.Group(),wm=new THREE.MeshBasicMaterial({color:'#39405a',fog:false});
    const ring=new THREE.Mesh(new THREE.TorusGeometry(W0.r,0.8,6,48),wm);wg.add(ring);
    for(let i=0;i<16;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(0.5,W0.r*2,0.5),wm);sp.rotation.z=i*Math.PI/16;wg.add(sp);}
    for(const sd of[-1,1]){const lg=new THREE.Mesh(new THREE.BoxGeometry(1.4,W0.r+8,1.4),wm);lg.position.set(sd*W0.r*0.35,-(W0.r+8)/2,0);lg.rotation.z=sd*0.33;wg.add(lg);}
    const mall=new THREE.Mesh(new THREE.BoxGeometry(150,30,60),new THREE.MeshBasicMaterial({color:'#2a3048',fog:false}));mall.position.set(0,-W0.r-23,20);wg.add(mall);
    const gp=[],gc=[],tc=new THREE.Color();for(let i=0;i<48;i++){const a=i/48*Math.PI*2;gp.push(Math.cos(a)*W0.r,Math.sin(a)*W0.r,0);tc.setHSL(i/48,0.8,0.62);gc.push(tc.r,tc.g,tc.b);}
    const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(gp,3));gg.setAttribute('color',new THREE.Float32BufferAttribute(gc,3));
    wg.add(new THREE.Points(gg,new THREE.PointsMaterial({size:3.2,map:GLOW,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false})));
    wg.position.set(W0.x,W0.r+32,-W0.s);wg.traverse(o=>o.frustumCulled=false);scene.add(wg);SKY.wheel=wg;}
  /* distant skyline */
  const o=officeTex(.55,'#2a3150'),skyMat=new THREE.MeshBasicMaterial({map:T(o.c),color:'#8a90b4',fog:false});SKY.skyMat=skyMat;
  const geos=[];
  for(let i=0;i<90;i++){const side=rnd()<.5?-1:1,x=side*(140+rnd()*620),s=-400+rnd()*1900,w=20+rnd()*45,d=20+rnd()*45,h=40+rnd()*rnd()*230;
    const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv;const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let k=0;k<4;k++){const j=f*4+k;uv.setXY(j,uv.getX(j)*dims[f][0]/18,uv.getY(j)*dims[f][1]/18);}
    g.translate(x,h/2-2,-s);geos.push(g);}
  for(let i=0;i<60;i++){let x=-900+rnd()*1800;if(Math.abs(x)<140)x=(x<0?-1:1)*(140+rnd()*300);const z=2300+C.AD+rnd()*2200,w=24+rnd()*40,h=40+rnd()*rnd()*190,g=new THREE.BoxGeometry(w,h,w);g.translate(x,h/2,-z);geos.push(g);}
  for(let i=0;i<26;i++){let x=-900+rnd()*1800;if(Math.abs(x)<160)x=(x<0?-1:1)*(160+rnd()*200);if(Math.abs(x+330)<70)x+=160;const s=1790+C.AD+rnd()*520,w=24+rnd()*46,h=30+rnd()*rnd()*150,g=new THREE.BoxGeometry(w,h,w);g.translate(x,h/2,-s);geos.push(g);}
  const sk=new THREE.Mesh(mergeGeos(geos),skyMat);sk.frustumCulled=false;scene.add(sk);
  /* 101 剪影 */
  const g101=(dark)=>{const c=cv(128,256),g=c.getContext('2d');g.fillStyle=dark?'#1f3a44':'#2c5560';g.fillRect(0,0,128,256);for(let y=0;y<256;y+=8){g.fillStyle='rgba(160,230,210,.25)';g.fillRect(0,y,128,1);for(let x=2;x<128;x+=6)if(Math.random()<0.45){g.fillStyle=Math.random()<0.8?'#bfeee0':'#ffe9b0';g.fillRect(x,y+2,4,4);}}return T(c);};
  const t101=new THREE.Group(),m1=new THREE.MeshBasicMaterial({map:g101(true),fog:false}),m2=new THREE.MeshBasicMaterial({map:g101(false),fog:false});
  const base=new THREE.Mesh(new THREE.BoxGeometry(60,90,60),m1);base.position.y=45;t101.add(base);
  for(let i=0;i<8;i++){const tier=new THREE.Mesh(new THREE.CylinderGeometry(38,28,36,4,1),i%2?m1:m2);tier.rotation.y=Math.PI/4;tier.position.y=90+18+i*36;t101.add(tier);}
  const crown=new THREE.Mesh(new THREE.BoxGeometry(26,40,26),m1);crown.position.y=398;t101.add(crown);
  const spire=new THREE.Mesh(new THREE.CylinderGeometry(1.5,3,80,6),m2);spire.position.y=458;t101.add(spire);
  const T1=L.t101||{x:260,s:1550};t101.position.set(T1.x,0,-T1.s);t101.traverse(o=>o.frustumCulled=false);scene.add(t101);
  const tipG=new THREE.BufferGeometry();const tp=[];for(let i=0;i<8;i++)for(let a=0;a<8;a++)tp.push(T1.x+Math.cos(a/8*6.28)*30,90+36*i+34,-T1.s+Math.sin(a/8*6.28)*30);tp.push(T1.x,500,-T1.s);
  tipG.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));
  const tips=new THREE.Points(tipG,new THREE.PointsMaterial({size:7,map:GLOW,color:'#9ff5ff',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:false}));tips.frustumCulled=false;scene.add(tips);
  /* stars */
  const st=[];for(let i=0;i<260;i++){const a=rnd()*6.28,e=0.25+rnd()*1.2;st.push(Math.cos(a)*2400*Math.cos(e),2400*Math.sin(e),Math.sin(a)*2400*Math.cos(e));}
  const sgeo=new THREE.BufferGeometry();sgeo.setAttribute('position',new THREE.Float32BufferAttribute(st,3));
  const stars=new THREE.Points(sgeo,new THREE.PointsMaterial({size:2,sizeAttenuation:false,color:'#c9c4ff',transparent:true,opacity:.55,fog:false,depthWrite:false}));stars.frustumCulled=false;skyGroup.add(stars);SKY.stars=stars.material;
}

/* ---------- runners (追擊者 / 埋伏者) ---------- */
const hoodMat=lam({color:'#16171f'}),pantMat=lam({color:'#0b0c10'}),trimMat=new THREE.MeshBasicMaterial({color:'#5a0d16',toneMapped:false}),faceMat=new THREE.MeshBasicMaterial({color:'#030304'}),eyeMat=new THREE.MeshBasicMaterial({color:'#ff2238',toneMapped:false});
function mkRunner(mt){mt=mt||{};const HM=mt.hood||hoodMat,PM=mt.pant||pantMat,TM=mt.trim||trimMat,FM=mt.face||faceMat,EM=mt.eye||eyeMat;
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const bx=(w,h,d,m,x,y,z,p)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);(p||body).add(o);return o;};
  bx(0.52,0.7,0.32,HM,0,1.16,0);bx(0.48,0.42,0.3,HM,0,0.66,-0.02);bx(0.46,0.06,0.33,TM,0,1.02,0);
  const head=new THREE.Group();head.position.set(0,1.62,0);body.add(head);
  bx(0.36,0.38,0.38,HM,0,0.04,-0.02,head);bx(0.26,0.24,0.02,FM,0,0.01,0.175,head);
  bx(0.07,0.03,0.02,EM,-0.06,0.04,0.19,head);bx(0.07,0.03,0.02,EM,0.06,0.04,0.19,head);
  const limb=(x,y,len,th,m)=>{const p=new THREE.Group();p.position.set(x,y,0);body.add(p);bx(th,len,th,m,0,-len/2,0,p);return p;};
  const la=limb(-0.33,1.46,0.66,0.14,HM),ra=limb(0.33,1.46,0.66,0.14,HM),ll=limb(-0.12,0.88,0.88,0.17,PM),rl=limb(0.12,0.88,0.88,0.17,PM);
  scene.add(g);return{g,body,head,la,ra,ll,rl};
}
function poseRun(r,ph,amp=1){const s=Math.sin(ph)*0.95*amp;r.ll.rotation.x=s;r.rl.rotation.x=-s;r.la.rotation.x=-s*0.85;r.ra.rotation.x=s*0.85;r.la.rotation.z=0;r.ra.rotation.z=0;r.body.rotation.x=0.28*amp;r.body.position.y=Math.abs(Math.cos(ph))*0.08*amp;r.body.rotation.z=0;}
const chR=[mkRunner(),mkRunner()];
const amR=L.amb.map(()=>mkRunner());
const allR=[...chR,...amR];
const eyeGlow=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(allR.length*3),3));const p=new THREE.Points(g,new THREE.PointsMaterial({size:0.75,map:GLOW,color:'#ff2238',transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));p.frustumCulled=false;scene.add(p);return g;})();
const _hv=new THREE.Vector3();
function updEyes(){const a=eyeGlow.attributes.position.array;allR.forEach((r,i)=>{if(!r.g.visible){a[i*3+1]=-999;return;}r.g.updateMatrixWorld(true);r.head.getWorldPosition(_hv);const d=_hv.clone().set(Math.sin(r.g.rotation.y),0,Math.cos(r.g.rotation.y));a[i*3]=_hv.x+d.x*0.2;a[i*3+1]=_hv.y+0.04;a[i*3+2]=_hv.z+d.z*0.2;});eyeGlow.attributes.position.needsUpdate=true;}

/* ---------- NPCs (路人) ---------- */
const npcG=(()=>{const parts=[];const b=(w,h,d,x,y)=>{const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,0);parts.push(g);};b(0.17,0.84,0.2,-0.11,0.42);b(0.17,0.84,0.2,0.11,0.42);b(0.48,0.62,0.28,0,1.14);b(0.12,0.56,0.13,-0.31,1.12);b(0.12,0.56,0.13,0.31,1.12);return mergeGeos(parts);})();
const headG=new THREE.BoxGeometry(0.26,0.3,0.26);headG.translate(0,1.62,0);
const npcM=new THREE.InstancedMesh(npcG,lam({color:'#ffffff'}),L.npcs.length),npcH=new THREE.InstancedMesh(headG,lam({color:'#2a1f1a'}),L.npcs.length);
{const cs=['#c94f4f','#4f7fc9','#e0c060','#6aa86a','#d6d0c4','#8a5ac9','#e07a3a','#3ab0b0'],c=new THREE.Color();L.npcs.forEach((n,i)=>{c.set(cs[i%cs.length]);npcM.setColorAt(i,c);});}
npcM.frustumCulled=false;npcH.frustumCulled=false;scene.add(npcM,npcH);
const _o=new THREE.Object3D();
let npcInit=false;
function updNPC(t){const ps=S.p.s;L.npcs.forEach((n,i)=>{if(npcInit&&Math.abs(n.s-ps)>70&&!n.wasNear)return;n.wasNear=Math.abs(n.s-ps)<=70;
  const sc=0.9+((i*37)%17)/100;_o.scale.set(sc,sc,sc);_o.position.set(n.x,n.box?n.box.minY:0,-n.s);_o.rotation.set(0,n.ry+Math.sin(t*0.7+i)*0.15,0);
  if(n.hit){const k=Math.min(1,(S.time-n.hitT)*5);_o.rotation.set(0,0,-n.dir*k*1.35);_o.position.x=n.x+n.dir*k*0.5;}
  _o.updateMatrix();npcM.setMatrixAt(i,_o.matrix);npcH.setMatrixAt(i,_o.matrix);});npcInit=true;npcM.instanceMatrix.needsUpdate=true;npcH.instanceMatrix.needsUpdate=true;}

/* ---------- 文湖線列車 / 車流 / 雨 ---------- */
const trainTex=(()=>{const c=cv(512,128),g=c.getContext('2d'),e=cv(512,128),q=e.getContext('2d');g.fillStyle='#e9ecef';g.fillRect(0,0,512,128);g.fillStyle='#8a5a2a';g.fillRect(0,92,512,12);q.fillStyle='#000';q.fillRect(0,0,512,128);
  for(let x=20;x<500;x+=60){g.fillStyle='#ffe9b8';g.fillRect(x,28,44,40);q.fillStyle='#ffe0a0';q.fillRect(x,28,44,40);}return{m:T(c,false),e:T(e,false)};})();
const trainMat=lam({map:trainTex.m,emissive:0xffffff,emissiveMap:trainTex.e});
const T0=L.train,trainCars=L.trainBoxes.map((b,i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(T0.hw*2,T0.h,T0.carL),trainMat);m.visible=false;scene.add(m);return m;});
const noseM=new THREE.Mesh(new THREE.BoxGeometry(T0.hw*2-0.2,1.0,0.06),new THREE.MeshBasicMaterial({color:'#1a1a22'}));scene.add(noseM);noseM.visible=false;
const headL=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-0.8,0,0,0.8,0,0],3));const p=new THREE.Points(g,new THREE.PointsMaterial({size:1.5,map:GLOW,color:'#fff6d8',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));p.frustumCulled=false;p.visible=false;scene.add(p);return p;})();
const beam=(()=>{const g=new THREE.PlaneGeometry(2.6,22);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:GLOW,color:'#fff0c8',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));m.frustumCulled=false;scene.add(m);return m;})();
function updTrain(){const on=S.tr&&(S.tr.on||S.tr.done);L.trainBoxes.forEach((b,i)=>{const m=trainCars[i];m.visible=on;if(on)m.position.set((b.minX+b.maxX)/2,(b.minY+b.maxY)/2,-(b.minS+b.maxS)/2);});
  noseM.visible=headL.visible=on;if(on){const f=S.tr.s;noseM.position.set(T0.x,T0.y+2.1,-f-0.04);headL.position.set(T0.x,T0.y+0.9,-f-0.1);beam.position.set(T0.x,T0.y+0.04,-(f+11));beam.material.opacity=S.tr.on?0.5:0.12;}else beam.material.opacity=0;}
const roadPts=(()=>{const n=18,g=new THREE.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*3);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));const cl=new THREE.Color();for(let i=0;i<n;i++){cl.set(i%2?'#ff3030':'#fff2d0');c.set([cl.r,cl.g,cl.b],i*3);}
  const pts=new THREE.Points(g,new THREE.PointsMaterial({size:1.3,map:GLOW,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));pts.frustumCulled=false;scene.add(pts);return{g,p,n};})();
const steamN=Math.min(90,L.steam.length*4),steamG=new THREE.BufferGeometry(),steamA=new Float32Array(steamN*3),steamT=new Float32Array(steamN);steamG.setAttribute('position',new THREE.BufferAttribute(steamA,3));
for(let i=0;i<steamN;i++)steamT[i]=Math.random();
const steamP=new THREE.Points(steamG,new THREE.PointsMaterial({size:0.9,map:GLOW,color:'#d8dce8',transparent:true,opacity:.16,depthWrite:false,toneMapped:false}));steamP.frustumCulled=false;scene.add(steamP);
const carPts=(()=>{const n=L.streets.length*6,g=new THREE.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*3);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));
  const cl=new THREE.Color();for(let i=0;i<n;i++){cl.set(i%2?'#ff3030':'#fff2d0');c.set([cl.r,cl.g,cl.b],i*3);}
  const pts=new THREE.Points(g,new THREE.PointsMaterial({size:1.4,map:GLOW,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));pts.frustumCulled=false;scene.add(pts);return{g,p,n};})();
const RN=touch?520:900,rainP=new Float32Array(RN*6),drops=[];
const rainG=new THREE.BufferGeometry();rainG.setAttribute('position',new THREE.BufferAttribute(rainP,3));
const rain=new THREE.LineSegments(rainG,new THREE.LineBasicMaterial({color:'#a9b8ff',transparent:true,opacity:.28}));rain.frustumCulled=false;rain.userData.noBend=true;scene.add(rain);
for(let i=0;i<RN;i++)drops.push([Math.random()*32-16,Math.random()*22-8,Math.random()*40-20]);

/* ---------- 滑索 / 跨年煙火 ---------- */
const zipCable=(()=>{const z=L.zip;if(!z)return null;const a=new THREE.Vector3(z.x0,z.y0,-z.s0),b=new THREE.Vector3(z.x1,z.y1,-z.s1),m=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.07,a.distanceTo(b)),lam({color:'#d0d6dc',emissive:'#7a828a'}));m.position.copy(a).add(b).multiplyScalar(0.5);m.lookAt(b);scene.add(m);
  const tr=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.12,0.32),lam({color:'#ffcf3a',emissive:'#4a3a00'}));tr.visible=false;scene.add(tr);return{tr};})();
const FW=900,fwP=new Float32Array(FW*3),fwC=new Float32Array(FW*3),fwV=new Float32Array(FW*3),fwL=new Float32Array(FW),fwC0=new Float32Array(FW*3);
for(let i=0;i<FW;i++)fwP[i*3+1]=-9999;
const fwG=new THREE.BufferGeometry();fwG.setAttribute('position',new THREE.BufferAttribute(fwP,3));fwG.setAttribute('color',new THREE.BufferAttribute(fwC,3));
const fwPts=new THREE.Points(fwG,new THREE.PointsMaterial({size:16,map:GLOW,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:false}));fwPts.frustumCulled=false;scene.add(fwPts);
let fwNext=0,fwHead=0;const FWC=['#ff4d6d','#ffd23f','#4dd2ff','#b06cff','#7dff9a','#ffffff','#ff9a3d'];
function burst(x,y,z){const c=new THREE.Color(FWC[(Math.random()*FWC.length)|0]),c2=new THREE.Color(FWC[(Math.random()*FWC.length)|0]),n=80,sp=26+Math.random()*30;
  for(let k=0;k<n;k++){const i=fwHead;fwHead=(fwHead+1)%FW;const u=Math.random()*2-1,a=Math.random()*6.283,r=Math.sqrt(1-u*u),v=sp*(0.85+Math.random()*0.3);
    fwP[i*3]=x;fwP[i*3+1]=y;fwP[i*3+2]=z;fwV[i*3]=r*Math.cos(a)*v;fwV[i*3+1]=u*v;fwV[i*3+2]=r*Math.sin(a)*v;fwL[i]=1.6+Math.random()*0.9;const cc=k%3?c:c2;fwC0[i*3]=cc.r;fwC0[i*3+1]=cc.g;fwC0[i*3+2]=cc.b;}
  if(A.ctx&&!A.muted){const d=Math.hypot(x-camera.position.x,z-camera.position.z)/340;const t=A.ctx.currentTime+Math.min(4,d);tone(t,70,30,0.6,0.35);nz(t,0.5,500,0.5,0.25,'lowpass');}}
function updFireworks(dt){
  if(L.fwS&&S.p.s>L.fwS[0]&&S.p.s<L.fwS[1]&&(playing||S.over==='win')){fwNext-=dt;if(fwNext<=0){fwNext=(S.mode==='sky'?0.22:0.35)+Math.random()*(S.over==='win'?0.25:S.mode==='sky'?0.35:0.9);
    const T1=L.t101,P=S.p;if(S.mode==='sky'&&Math.random()<0.55)burst(P.x+(Math.random()-.5)*90,Math.max(40,P.y-30+(Math.random()-.5)*80),-(P.s+25+Math.random()*90));else if(Math.random()<0.75)burst(T1.x+(Math.random()-.5)*110,120+Math.random()*260,-T1.s+(Math.random()-.5)*110);else burst((Math.random()-.5)*500,110+Math.random()*150,-(S.p.s+260+Math.random()*500));}}
  for(let i=0;i<FW;i++){if(fwL[i]<=0)continue;fwL[i]-=dt;const j=i*3;fwV[j+1]-=9.8*dt;fwV[j]*=0.985;fwV[j+1]*=0.985;fwV[j+2]*=0.985;fwP[j]+=fwV[j]*dt;fwP[j+1]+=fwV[j+1]*dt;fwP[j+2]+=fwV[j+2]*dt;
    const k=Math.max(0,Math.min(1,fwL[i]/1.2));fwC[j]=fwC0[j]*k;fwC[j+1]=fwC0[j+1]*k;fwC[j+2]=fwC0[j+2]*k;if(fwL[i]<=0)fwP[j+1]=-9999;}
  fwG.attributes.position.needsUpdate=true;fwG.attributes.color.needsUpdate=true;
  if(zipCable){zipCable.tr.visible=S.mode==='zip';if(S.mode==='zip')zipCable.tr.position.set(S.p.x,S.p.y+2.2,-S.p.s);}
}

/* ---------- 飛機 ---------- */
const LIV=['#1f3f8f','#6a2a7a','#0f6b6b','#b3262e','#16823e','#c46a10','#2b2b33'];
function fuseMat(col){const c=cv(256,64),e=cv(256,64),g=c.getContext('2d'),q=e.getContext('2d');
  g.fillStyle='#f1f2f4';g.fillRect(0,0,256,64);q.fillStyle='#000';q.fillRect(0,0,256,64);
  g.fillStyle='#c4c8cf';g.fillRect(0,0,24,64);g.fillRect(232,0,24,64);
  g.fillStyle=col;g.fillRect(57,0,11,64);g.fillRect(188,0,11,64);
  for(const wx of[73,177])for(let y=4;y<64;y+=16){g.fillStyle='#262c34';g.fillRect(wx,y,7,9);q.fillStyle=rnd()<0.86?'#ffd49a':'#000';q.fillRect(wx,y,7,9);}
  return lam({map:T(c),emissive:0xffffff,emissiveMap:T(e),emissiveIntensity:0.85});}
const PLM={white:lam({color:'#eef0f3',emissive:'#30343a'}),wing:lam({color:'#c9ced5',emissive:'#262a30'}),dark:new THREE.MeshBasicMaterial({color:'#141a22'}),
  eng:lam({color:'#d6dade',emissive:'#2a2e34'}),gear:lam({color:'#3a3d42',emissive:'#0c0d0f'}),tire:lam({color:'#141416'}),prop:new THREE.MeshLambertMaterial({color:'#2a2c30',transparent:true,opacity:.55}),
  shadow:new THREE.MeshBasicMaterial({map:GLOW,color:'#000000',transparent:true,opacity:.18,depthWrite:false}),body:LIV.map(fuseMat),tail:LIV.map(c=>lam({color:c,emissive:new THREE.Color(c).multiplyScalar(0.35)}))};
function slab(pts,th){const v=[],q=pts.map(p=>[p[0],p[1],p[2]]),b=pts.map(p=>[p[0],p[1]-th,p[2]]);
  const tri=(a,c,d)=>v.push(...a,...c,...d);const quad=(a,c,d,e)=>{tri(a,c,d);tri(a,d,e);};
  quad(q[0],q[1],q[2],q[3]);quad(b[0],b[3],b[2],b[1]);for(let i=0;i<4;i++){const j=(i+1)%4;quad(q[i],b[i],b[j],q[j]);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(v.length/3*2),2));return g;}
function cylZ(r0,r1,len,x,y,s,seg){const g=new THREE.CylinderGeometry(r1,r0,len,seg||16,1,false);g.rotateX(Math.PI/2);g.translate(x,y,-s);return g;} // r0 = 前端(大 s) 半徑
function planeParts(o,lights){
  const T0=o.T,x=o.x,n=o.nose,r=T0.r,cy=T0.belly+r,tail=n-T0.len,noseL=r*2.1,tailL=r*3.0,P={body:[],white:[],dark:[],wing:[],eng:[],gear:[],tire:[],prop:[],tail:[],shadow:[]};
  const bl=T0.len-noseL-tailL,bm=tail+tailL+bl/2;
  {const g=new THREE.CylinderGeometry(r,r,bl,22,1,true);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*bl/2);g.rotateX(Math.PI/2);g.translate(x,cy,-bm);P.body.push(g);}
  {const g=new THREE.SphereGeometry(r,22,12,0,Math.PI*2,0,Math.PI/2);g.rotateX(-Math.PI/2);g.scale(1,1,noseL/r);g.translate(x,cy,-(n-noseL));P.white.push(g);
   const w=new THREE.BoxGeometry(r*1.15,0.42,0.9);w.rotateX(-0.45);w.translate(x,cy+r*0.48,-(n-noseL*0.5));P.dark.push(w);}
  {const g=new THREE.CylinderGeometry(r*0.16,r,tailL,22,1,true);g.rotateX(Math.PI/2);g.translate(x,cy+r*0.28,-(tail+tailL/2));P.white.push(g);}
  const sh=new THREE.PlaneGeometry(T0.span*0.75,T0.len*0.9);sh.rotateX(-Math.PI/2);sh.translate(x,0.06,-(n-T0.len*0.5));P.shadow.push(sh);
  const halfS=T0.span/2,rootLE=n-T0.root;
  for(const sd of[-1,1]){
    let y0,y1,rx=x+sd*r*0.85,tx=x+sd*halfS,d=halfS-r*0.85;
    if(T0.high){y0=T0.belly+2*r+0.25;y1=y0;rx=x;d=halfS;}else{y0=T0.belly+0.95;y1=y0+d*T0.dh;}
    const le0=rootLE,te0=rootLE-T0.c0,le1=rootLE-d*T0.sw,te1=le1-T0.c1;
    P.wing.push(slab([[rx,y0,-le0],[tx,y1,-le1],[tx,y1,-te1],[rx,y0,-te0]],T0.high?0.4:0.45));
    if(!T0.high&&!o.noWL){const wl=new THREE.BoxGeometry(0.08,1.7,T0.c1*0.9);wl.translate(tx,y1+0.8,-(te1+T0.c1*0.5));P.tail.push(wl);}
    lights.nav.push([tx,y1,-(te1+T0.c1*0.5),sd<0?'#ff2020':'#20ff50']);lights.strobe.push([tx,y1+0.1,-(te1+T0.c1*0.3)]);
    const ex=x+sd*T0.eng,ed=T0.high?T0.eng:T0.eng-r*0.85,ele=rootLE-ed*T0.sw,eyW=T0.high?y0-0.4:y0+ed*T0.dh-0.45;
    const ey=T0.high?eyW-T0.er*0.35:eyW-T0.er-0.25,es=ele+T0.el*(T0.high?0.35:0.45)-T0.el/2;
    P.eng.push(cylZ(T0.er,T0.er*0.78,T0.el,ex,ey,es,18));
    {const c=new THREE.CircleGeometry(T0.er*0.86,18);c.rotateY(Math.PI);c.translate(ex,ey,-(es+T0.el/2)-0.02);P.dark.push(c);}
    {const pl=new THREE.BoxGeometry(0.3,Math.max(0.2,eyW-ey),T0.el*0.6);pl.translate(ex,(ey+eyW)/2+0.2,-es);P.wing.push(pl);}
    if(T0.high){const hub=cylZ(0.28,0.1,0.8,ex,ey,es+T0.el/2+0.4,10);P.dark.push(hub);for(let b=0;b<6;b++){const bl2=new THREE.BoxGeometry(0.22,1.95,0.06);bl2.translate(0,0.98,0);bl2.rotateZ(b*Math.PI/3+0.3);bl2.translate(ex,ey,-(es+T0.el/2+0.3));P.prop.push(bl2);}}
    const gx=x+sd*T0.gear,gs=rootLE-3.5;if(T0.high){const sp=new THREE.BoxGeometry(1.1,0.9,3.4);sp.translate(x+sd*(r+0.3),T0.belly+0.3,-(n-T0.len*0.5));P.white.push(sp);}
    else{const st=new THREE.CylinderGeometry(0.13,0.13,y0);st.translate(gx,y0/2,-gs);P.gear.push(st);}
    for(const dz of[-0.45,0.45]){const tw=new THREE.CylinderGeometry(0.55,0.55,0.38,14);tw.rotateZ(Math.PI/2);tw.translate(T0.high?x+sd*(r+0.3):gx+sd*0.25,0.55,-(gs+dz*2.2));P.tire.push(tw);}}
  {const ns=n-T0.ng,st=new THREE.CylinderGeometry(0.1,0.1,T0.belly);st.translate(x,T0.belly/2,-ns);P.gear.push(st);
   for(const sd of[-1,1]){const tw=new THREE.CylinderGeometry(0.36,0.36,0.26,12);tw.rotateZ(Math.PI/2);tw.translate(x+sd*0.22,0.36,-ns);P.tire.push(tw);}}
  {const fc=T0.len*0.17,fb=tail+tailL*0.15,fy=cy+r*0.55,top=fy+T0.fin,sw=T0.fin*0.75;
   const fin=new THREE.BufferGeometry();{const v=[],a=[x,fy,-(fb+fc)],b=[x,top,-(fb+fc-sw)],c=[x,top,-(fb+fc-sw-fc*0.45)],d=[x,fy,-fb];
     for(const off of[0.16,-0.16]){const A=[a[0]+off,a[1],a[2]],B=[b[0]+off*0.6,b[1],b[2]],C=[c[0]+off*0.6,c[1],c[2]],D=[d[0]+off,d[1],d[2]];if(off>0)v.push(...A,...B,...C,...A,...C,...D);else v.push(...A,...C,...B,...A,...D,...C);}
     fin.setAttribute('position',new THREE.Float32BufferAttribute(v,3));fin.computeVertexNormals();fin.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(v.length/3*2),2));}
   P.tail.push(fin);
   const hy=T0.high?top-0.1:cy+r*0.3,hs=T0.hs/2,hle=T0.high?fb+fc-sw:tail+tailL*0.55+fc*0.5,hc=T0.high?1.6:fc*0.55;
   for(const sd of[-1,1])P.wing.push(slab([[x+sd*0.3,hy,-hle],[x+sd*hs,hy+(T0.high?0:0.5),-(hle-hs*0.6)],[x+sd*hs,hy+(T0.high?0:0.5),-(hle-hs*0.6-hc*0.45)],[x+sd*0.3,hy,-(hle-hc)]],0.25));
   lights.nav.push([x,cy+r*0.3,-(tail+0.2),'#ffffff']);lights.beacon.push([x,cy+r+0.12,-(n-T0.len*0.45)],[x,T0.belly-0.06,-(n-T0.len*0.55)]);}
  return P;}
const BEA={p:[],t:[]};
function rotParts(o,lights){ // 轉了方向停的飛機：先在原點做，再轉過去放好
  const lt={nav:[],beacon:[],strobe:[]},P=planeParts({x:0,nose:0,T:o.T,liv:o.liv,noWL:o.noWL},lt),c=Math.cos(o.rot),sn=Math.sin(o.rot);
  for(const k in P)for(const g of P[k]){g.rotateY(o.rot);g.translate(o.cx,0,-o.cs);}
  for(const k in lt)for(const p of lt[k]){const q=[p[0]*c+p[2]*sn+o.cx,p[1],-p[0]*sn+p[2]*c-o.cs];lights[k].push(p.length>3?q.concat(p.slice(3)):q);}
  return P;}
function buildPlanes(){if(!L.planes.length)return;const bk={},lights={nav:[],beacon:[],strobe:[]};
  for(const o of L.planes){const P=o.rot?rotParts(o,lights):planeParts(o,lights);for(const k in P){const key=k==='body'?'body'+o.liv:k==='tail'?'tail'+o.liv:k;(bk[key]=bk[key]||[]).push(...P[k]);}}
  const mats={white:PLM.white,dark:PLM.dark,wing:PLM.wing,eng:PLM.eng,gear:PLM.gear,tire:PLM.tire,prop:PLM.prop,shadow:PLM.shadow};LIV.forEach((c,i)=>{mats['body'+i]=PLM.body[i];mats['tail'+i]=PLM.tail[i];});
  addStatic(bk,mats);
  const tc=new THREE.Color(),np=[],nc=[];for(const l of lights.nav){np.push(l[0],l[1],l[2]);tc.set(l[3]);nc.push(tc.r,tc.g,tc.b);}
  const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.Float32BufferAttribute(np,3));ng.setAttribute('color',new THREE.Float32BufferAttribute(nc,3));
  const nav=new THREE.Points(ng,new THREE.PointsMaterial({size:1.1,map:GLOW,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));nav.renderOrder=3;scene.add(nav);
  const mk=(arr,col,size)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr.flat(),3));const m=new THREE.PointsMaterial({size,map:GLOW,color:col,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});const p=new THREE.Points(g,m);p.renderOrder=3;p.frustumCulled=false;scene.add(p);return m;};
  BEA.b=mk(lights.beacon,'#ff2a2a',2.2);BEA.s=mk(lights.strobe,'#ffffff',3.0);}
function updBeacons(t){if(!BEA.b)return;const a=t%1.1,b=t%1.35;BEA.b.opacity=a<0.14?1:0;BEA.s.opacity=(b<0.05||(b>0.13&&b<0.18))?1:0;}
function planeGroup(type,liv){const T0=PT_R[type],lights={nav:[],beacon:[],strobe:[]},P=planeParts({x:0,nose:0,T:T0,liv},lights),g=new THREE.Group();
  for(const k in P){if(!P[k].length)continue;const m=k==='body'?PLM.body[liv]:k==='tail'?PLM.tail[liv]:PLM[k];g.add(new THREE.Mesh(mergeGeos(P[k]),m));}
  const ap=lights.nav.concat(lights.strobe.map(p=>[...p,'#ffffff'])),pg=new THREE.BufferGeometry(),pc=[],tc=new THREE.Color();
  pg.setAttribute('position',new THREE.Float32BufferAttribute(ap.map(l=>[l[0],l[1],l[2]]).flat(),3));for(const l of ap){tc.set(l[3]);pc.push(tc.r,tc.g,tc.b);}pg.setAttribute('color',new THREE.Float32BufferAttribute(pc,3));
  g.add(new THREE.Points(pg,new THREE.PointsMaterial({size:1.6,map:GLOW,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false})));
  const ll=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,T0.belly*0.6,-T0.ng+0.6],3)),new THREE.PointsMaterial({size:7,map:GLOW,color:'#fff6e0',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false}));g.add(ll);
  g.rotation.order='YXZ';g.traverse(o=>{o.frustumCulled=false;if(o.material&&o.isMesh){o.material=o.material.clone();o.material.fog=false;}});scene.add(g);return g;}
const PT_R={A321:{len:44.5,r:2.0,belly:2.1,span:35.8,root:18.5,c0:6.2,c1:1.6,sw:0.466,dh:0.087,eng:5.75,er:1.05,el:4.6,fin:7.2,hs:12.5,gear:3.8,ng:5},A330:{len:58.8,r:2.82,belly:2.3,span:60.3,root:25,c0:10,c1:2.7,sw:0.577,dh:0.096,eng:9.4,er:1.5,el:6.5,fin:9.5,hs:19.4,gear:5.35,ng:5.5}};

/* ---------- 時間：跨年夜 → 清晨 ---------- */
const CLK=$('clock');let dayLast=-1;
let DUSK=false;function dayK(s){const m=clockMin(s),sm=u=>u<=0?0:u>=1?1:u*u*(3-2*u);if(m<-285){DUSK=true;return 0.42*sm((-285-m)/60);}DUSK=false;return sm((m-210)/150);} // 傍晚剩一點餘暉；03:30 開始變亮
function clockMin(s){const M0=L.midS||3060,C0=M0-95;s=Math.max(0,s);if(s<C0)return -345+344*s/C0;return -1+(s-C0)/95;} // 18:15 天剛黑出發，倒數那段是 23:59，跑到 101 底下剛好 00:00
function clockStr(m){m=Math.floor(m);const h=((Math.floor(m/60)%24)+24)%24,mm=((m%60)+60)%60;return String(h).padStart(2,'0')+':'+String(mm).padStart(2,'0');}
const DC={top0:new THREE.Color('#06050f'),mid0:new THREE.Color('#1c1438'),hor0:new THREE.Color('#5b2a57'),top1:new THREE.Color('#2b4d8c'),mid1:new THREE.Color('#5f83c0'),hor1:new THREE.Color('#c4a3bb'),glow:new THREE.Color('#ffa868'),
  fog0:new THREE.Color('#21183a'),fog1:new THREE.Color('#5d6992'),hs0:new THREE.Color(0x8d94e0),hs1:new THREE.Color('#b8c6ff'),hg0:new THREE.Color(0x2b1e33),hg1:new THREE.Color('#3f3c4a'),
  m0:new THREE.Color('#aab9ff'),m1:new THREE.Color('#ffcfa0'),sk0:new THREE.Color('#8a90b4'),sk1:new THREE.Color('#5a6688'),hl0:new THREE.Color('#0b0d1a'),hl1:new THREE.Color('#2a3352')};
const EM=[];for(const k in M){const m=M[k];if(m&&m.emissiveMap&&m.emissiveIntensity!==undefined)EM.push([m,m.emissiveIntensity]);}
function applyDay(k){
  if(SKY.sg){const pa=SKY.sg.attributes.position,ca=SKY.sg.attributes.color,c=new THREE.Color(),c2=new THREE.Color(),E=DUSK?[-0.94,0,-0.34]:[0.94,0,0.34];
    for(let i=0;i<pa.count;i++){const X=pa.getX(i)/2600,Y=pa.getY(i)/2600,Z=pa.getZ(i)/2600;
      const lerp3=(t,m,h)=>Y>0.18?c.copy(m).lerp(t,Math.min(1,(Y-0.18)/0.6)):c.copy(h).lerp(m,Math.max(0,(Y+0.05)/0.23));
      lerp3(DC.top1,DC.mid1,DC.hor1);c2.copy(c);lerp3(DC.top0,DC.mid0,DC.hor0);c.lerp(c2,k);
      const e=Math.max(0,X*E[0]+Z*E[2]),hw=1-Math.min(1,Math.max(0,(Y+0.02)/0.4));c.lerp(DC.glow,Math.min(1,e*e*e*hw*Math.pow(k,1.3)*0.95));ca.setXYZ(i,c.r,c.g,c.b);}
    ca.needsUpdate=true;}
  scene.fog.color.copy(DC.fog0).lerp(DC.fog1,k);scene.fog.density=0.0135-0.0045*k;scene.background.copy(scene.fog.color);
  hemi.color.copy(DC.hs0).lerp(DC.hs1,k);hemi.groundColor.copy(DC.hg0).lerp(DC.hg1,k);hemi.intensity=0.95+0.4*k;
  moon.color.copy(DC.m0).lerp(DC.m1,k);moon.intensity=0.55+0.35*k;moon.position.set(-0.4+1.4*k,1-0.68*k,0.35);
  if(SKY.stars)SKY.stars.opacity=0.55*Math.max(0,1-k*1.7);if(SKY.skyMat)SKY.skyMat.color.copy(DC.sk0).lerp(DC.sk1,k);if(SKY.hillM)SKY.hillM.color.copy(DC.hl0).lerp(DC.hl1,k);
  if(SKY.hillL)SKY.hillL.opacity=0.7*(1-0.6*k);if(SKY.sun)SKY.sun.material.opacity=Math.pow(k,1.6)*0.9;
  rain.material.opacity=0.28*Math.max(0,1-Math.max(0,(k-0.08)/0.3));rain.visible=rain.material.opacity>0.01;
  for(const [m,b] of EM)m.emissiveIntensity=b*(1-0.3*k);}
const CNT=$('count');let nyDone=false;
function updCount(){if(!CNT||!L.midS)return;const s=S.p.s,m=L.midS;let txt='';
  if(playing&&!S.over&&s>m-95&&s<m)txt=String(Math.max(1,Math.ceil((m-s)/9.5)));else if(playing&&s>=m&&s<m+45)txt='2027 新年快樂';
  if(CNT.textContent!==txt){CNT.textContent=txt;CNT.classList.toggle('ny',txt.length>2);CNT.classList.remove('pulse');void CNT.offsetWidth;if(txt)CNT.classList.add('pulse');}
  if(!nyDone&&playing&&s>=m&&s<m+40){nyDone=true;const T1=L.t101;for(let i=0;i<9;i++){const sd=i%3===2?0:i%2?1:-1;burst(T1.x+sd*(34+Math.random()*36),100+Math.random()*200,-(T1.s-30+Math.random()*40));}sfx.win();} // 第一發：在 101 兩側，樓下抬頭看得到
  if(s<m-100)nyDone=false;}
function updDay(){const s=S.p.s,k=dayK(s);updCount();if(Math.abs(k-dayLast)>0.004||dayLast<0){dayLast=k;applyDay(k);}
  {const base=0.0135-0.0045*k,hy=Math.max(S.p.y,camera.position.y);scene.fog.density=hy>25?base*Math.max(0.04,25/hy):base;}
  if(CLK){const m=clockMin(s),txt=clockStr(m);if(CLK.textContent!==txt)CLK.textContent=txt;CLK.classList.toggle('ny',m>=-1&&m<5);}}

/* ---------- 熱炒的爐火 ---------- */
const FIRE=(()=>{const n=L.fires.length*6;if(!n)return null;const p=new Float32Array(n*3),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
  const m=new THREE.PointsMaterial({size:0.55,map:GLOW,color:'#ff8a2a',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});const pts=new THREE.Points(g,m);pts.frustumCulled=false;scene.add(pts);return{p,g,m};})();
function updFire(t){if(!FIRE)return;let j=0;for(const f of L.fires)for(let k=0;k<6;k++){FIRE.p[j*3]=f.x+(Math.random()-0.5)*0.35;FIRE.p[j*3+1]=f.y+Math.random()*0.5*(0.5+0.5*Math.sin(t*23+k));FIRE.p[j*3+2]=-(f.s+(Math.random()-0.5)*0.35);j++;}
  FIRE.g.attributes.position.needsUpdate=true;FIRE.m.size=0.45+Math.random()*0.35;}

/* ---------- 紅綠燈、過馬路的車、便利商店自動門、彩蛋 ---------- */
const SIGM={red:new THREE.MeshBasicMaterial({color:'#ff2a2a',toneMapped:false}),yel:new THREE.MeshBasicMaterial({color:'#ffc21a',toneMapped:false}),grn:new THREE.MeshBasicMaterial({color:'#20ff7a',toneMapped:false}),off:new THREE.MeshBasicMaterial({color:'#1a1d22'}),
  pole:lam({color:'#9aa0a6',emissive:'#202428'}),box:lam({color:'#2a2e33',emissive:'#08090a'})};
function nearCross(s){let best=null,bd=1e9;for(const c of L.cross){const d=Math.abs(c.s-s);if(d<bd){bd=d;best=c;}}return bd<20?best:null;}
const SIGS=L.sigs.map(sg=>{const g=new THREE.Group(),side=sg.x>0?1:-1;
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.14,5.6,10),SIGM.pole);pole.position.set(0,2.8,0);g.add(pole);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(5.5,0.16,0.16),SIGM.pole);arm.position.set(-side*2.75,5.4,0);g.add(arm);
  const vh=new THREE.Mesh(new THREE.BoxGeometry(0.4,0.5,1.5),SIGM.box);vh.position.set(-side*4.9,5.0,0);g.add(vh);
  const lamps=[];for(let i=0;i<3;i++){const m=new THREE.Mesh(new THREE.CircleGeometry(0.17,14),SIGM.off);m.rotation.y=side>0?Math.PI/2:-Math.PI/2;m.position.set(-side*4.9-side*0.21,5.0,-0.45+i*0.45);g.add(m);lamps.push(m);}
  const c=cv(64,128),ctx=c.getContext('2d'),tex=T(c,false),ph=new THREE.Mesh(new THREE.PlaneGeometry(0.42,0.84),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
  const hb=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.95,0.3),SIGM.box);hb.position.set(0,3.0,0);g.add(hb);
  ph.position.set(0,3.0,sg.face==='-s'?0.16:-0.16);if(sg.face==='+s')ph.rotation.y=Math.PI;g.add(ph);
  if(sg.face==='-s')ph.position.z=0.16;g.position.set(sg.x,0,-sg.s);g.traverse(o=>o.frustumCulled=false);scene.add(g);
  return{sg,lamps,ctx,tex,last:'',c:nearCross(sg.s)||{period:18,green:9,off:sg.s%18}};});
function drawPed(S0,st,left,t){const g=S0.ctx;g.fillStyle='#08090b';g.fillRect(0,0,64,128);
  const man=(y,col,walk)=>{g.fillStyle=col;g.beginPath();g.arc(32,y-16,5,0,7);g.fill();g.fillRect(28,y-10,8,14);const k=walk?Math.sin(t*8)*5:0;g.fillRect(28+(walk?k*0.3:0),y+4,4,12);g.fillRect(32-(walk?k*0.3:0),y+4,4,12);g.fillRect(22,y-8,5,3);g.fillRect(37,y-8,5,3);};
  man(34,st==='red'?'#ff3030':'#2a1010',false);
  const on=st==='green'||(st==='flash'&&Math.floor(t*3)%2===0);man(92,on?'#2aff8a':'#0e2a18',st!=='red');
  if(st!=='red'){g.fillStyle='#ffb020';g.font='900 22px sans-serif';g.textAlign='center';g.fillText(String(Math.max(0,Math.ceil(left))),52,126);}
  S0.tex.needsUpdate=true;}
const VEH=(L.carBoxes||[]).map((b,i)=>{const g=new THREE.Group(),f=b.dir;
  const paint=b.sc?lam({color:['#e8e6e0','#2a2c30','#b8262e','#3a6ad0','#f0c020'][i%5]}):lam({color:['#e8eaee','#9aa0a8','#16181c','#b3262e','#f2c400','#2b4d8c'][i%6]});
  if(b.sc){const bd=new THREE.Mesh(new THREE.BoxGeometry(1.7,0.6,0.55),paint);bd.position.set(0,0.6,0);g.add(bd);const rd=new THREE.Mesh(new THREE.BoxGeometry(0.4,0.75,0.5),lam({color:'#2a2a33'}));rd.position.set(-f*0.1,1.25,0);g.add(rd);
    const hm=new THREE.Mesh(new THREE.SphereGeometry(0.2,10,8),lam({color:['#f2f2f2','#d42020','#1a1a1a','#3a7bd5'][i%4]}));hm.position.set(-f*0.05,1.8,0);g.add(hm);
    for(const dx of[-0.6,0.6]){const w=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.26,0.14,12),PLM.tire);w.rotation.x=Math.PI/2;w.position.set(dx,0.26,0);g.add(w);}}
  else{const bd=new THREE.Mesh(new THREE.BoxGeometry(4.4,0.75,1.8),paint);bd.position.set(0,0.65,0);g.add(bd);const cb=new THREE.Mesh(new THREE.BoxGeometry(2.3,0.55,1.62),new THREE.MeshLambertMaterial({color:'#1c2430',emissive:'#0a1018'}));cb.position.set(-f*0.2,1.3,0);g.add(cb);
    for(const dx of[-1.4,1.4])for(const dz of[-0.8,0.8]){const w=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.34,0.24,12),PLM.tire);w.rotation.x=Math.PI/2;w.position.set(dx,0.34,dz);g.add(w);}}
  const hp=[],hc=[];const L2=b.sc?0.95:2.22;for(const dz of(b.sc?[0]:[-0.6,0.6])){hp.push(f*L2,b.sc?0.9:0.7,dz);hc.push(1,0.97,0.85);hp.push(-f*L2,b.sc?0.8:0.75,dz);hc.push(1,0.1,0.08);}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(hp,3));pg.setAttribute('color',new THREE.Float32BufferAttribute(hc,3));
  g.add(new THREE.Points(pg,new THREE.PointsMaterial({size:b.sc?0.7:0.9,map:GLOW,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false})));
  g.visible=false;g.traverse(o=>o.frustumCulled=false);scene.add(g);return{b,g};});
const DOORS=(L.doors||[]).map(d=>{const m=M.glassS,ps=[-1,1].map(sd=>{const p=new THREE.Mesh(new THREE.BoxGeometry((d.x1-d.x0)/2,d.h,0.06),m);p.position.set(sd*(d.x1-d.x0)/4,0.12+d.h/2,-d.s);scene.add(p);return p;});return{d,ps,open:0,rang:false};});
const EGGM={};const EGG=(L.eggs||[]).map(e=>{const g=new THREE.Group(),m=(c,em)=>lam({color:c,emissive:em||'#000'}),bx=(w,h,d,c,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m(c,c));o.material.emissiveIntensity=0.25;o.position.set(x,y,z);g.add(o);};
  if(e.id==='cat'){bx(0.5,0.28,0.24,'#141418',0,0.2,0);bx(0.24,0.22,0.22,'#141418',0.28,0.38,0);bx(0.06,0.1,0.05,'#141418',0.24,0.53,-0.07);bx(0.06,0.1,0.05,'#141418',0.24,0.53,0.07);bx(0.05,0.05,0.24,'#ffd23a',0.4,0.4,0);bx(0.06,0.4,0.06,'#141418',-0.27,0.35,0);}
  else if(e.id==='lucky'){bx(0.34,0.36,0.3,'#f6f2ea',0,0.22,0);bx(0.3,0.26,0.28,'#f6f2ea',0,0.52,0);bx(0.08,0.24,0.08,'#f6f2ea',0.14,0.72,0.12);bx(0.36,0.06,0.32,'#d42020',0,0.4,0);bx(0.1,0.1,0.06,'#ffd23a',0,0.32,0.16);}
  else if(e.id==='teaegg'){const o=new THREE.Mesh(new THREE.SphereGeometry(0.16,14,10),m('#7a4a22','#3a1c08'));o.scale.set(1,1.3,1);o.position.y=0.25;g.add(o);}
  else if(e.id==='cactus'){bx(0.3,0.22,0.3,'#b5651d',0,0.11,0);bx(0.14,0.5,0.14,'#2f8a3a',0,0.45,0);bx(0.1,0.2,0.1,'#2f8a3a',0.12,0.5,0);}
  else if(e.id==='balloon'){const o=new THREE.Mesh(new THREE.SphereGeometry(0.3,14,10),m('#ff3a5a','#601020'));o.scale.set(1,1.2,1);o.position.y=1.3;g.add(o);bx(0.02,0.95,0.02,'#eeeeee',0,0.5,0);}
  else if(e.id==='plane'){bx(0.9,0.14,0.14,'#eef0f3',0,0.3,0);bx(0.16,0.04,0.9,'#c9ced5',0.05,0.3,0);bx(0.12,0.24,0.04,'#1f3f8f',-0.4,0.42,0);}
  else if(e.id==='coffee'){bx(0.22,0.28,0.22,'#f4f4f0',0,0.14,0);bx(0.2,0.03,0.2,'#5a3418',0,0.29,0);bx(0.05,0.12,0.03,'#f4f4f0',0.14,0.16,0);}
  else if(e.id==='kite'){const k=new THREE.Mesh(new THREE.OctahedronGeometry(0.4,0),m('#ff5a3a','#601808'));k.scale.set(1,1.3,0.12);k.position.y=1.6;g.add(k);bx(0.02,1.2,0.02,'#eeeeee',0,0.8,0);}
  else if(e.id==='pepper'){const o=new THREE.Mesh(new THREE.SphereGeometry(0.2,12,8),m('#c8862a','#4a2a08'));o.scale.set(1,0.6,1);o.position.y=0.15;g.add(o);}
  else if(e.id==='glasses'){bx(0.5,0.16,0.04,'#ffd23a',0,1.55,0);bx(0.16,0.12,0.05,'#ff3d9a',-0.14,1.55,0.01);bx(0.16,0.12,0.05,'#3ae2ff',0.14,1.55,0.01);}
  else if(e.id==='shiba'){bx(0.46,0.24,0.2,'#d9893a',0,0.3,0);bx(0.2,0.2,0.18,'#d9893a',0.28,0.44,0);bx(0.12,0.08,0.12,'#f6efe4',0.36,0.38,0);bx(0.05,0.08,0.04,'#d9893a',0.26,0.58,-0.06);bx(0.05,0.08,0.04,'#d9893a',0.26,0.58,0.06);bx(0.08,0.16,0.08,'#d9893a',-0.26,0.46,0);for(const dx of[-0.16,0.16])for(const dz of[-0.07,0.07])bx(0.06,0.18,0.06,'#d9893a',dx,0.09,dz);}
  else if(e.id==='tea'){bx(0.2,0.16,0.2,'#f4efe2',0,0.08,0);bx(0.18,0.02,0.18,'#8a6a2a',0,0.165,0);bx(0.5,0.04,0.34,'#7a4a22',0,0.02,0);}
  else if(e.id==='cat2'){bx(0.34,0.36,0.3,'#f6f2ea',0,0.22,0);bx(0.3,0.26,0.28,'#f6f2ea',0,0.52,0);bx(0.08,0.24,0.08,'#f6f2ea',-0.14,0.72,0.12);bx(0.36,0.06,0.32,'#2a7ad8',0,0.4,0);bx(0.1,0.1,0.06,'#ffd23a',0,0.32,0.16);}
  else if(e.id==='pass'){bx(0.52,0.03,0.24,'#f4f6f8',0,0.35,0);bx(0.52,0.035,0.07,'#1f4f9a',0,0.352,-0.085);bx(0.1,0.036,0.1,'#ffd23a',0.17,0.353,0.04);}
  else if(e.id==='ticket'){bx(0.5,0.03,0.22,'#ff4ad8',0,0.35,0);bx(0.14,0.035,0.22,'#ffd23a',0.18,0.352,0);}
  else if(e.id==='bento'){bx(0.42,0.12,0.3,'#c8323a',0,0.06,0);bx(0.4,0.04,0.28,'#f3e2c0',0,0.14,0);bx(0.12,0.06,0.1,'#8a4b2e',0.08,0.18,0);bx(0.1,0.05,0.08,'#e8c04a',-0.1,0.18,0.04);}
  else if(e.id==='vinyl'){const o=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.34,0.03,24),m('#111114','#050506'));o.rotation.x=Math.PI/2.4;o.position.y=0.4;g.add(o);const l=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,0.035,16),m('#ff3d9a','#601030'));l.rotation.x=Math.PI/2.4;l.position.y=0.4;g.add(l);}
  else if(e.id==='doll'){bx(0.34,0.36,0.26,'#ff8ac8',0,0.2,0);bx(0.3,0.28,0.26,'#ff8ac8',0,0.52,0);bx(0.09,0.09,0.09,'#ff8ac8',0.1,0.7,0);bx(0.09,0.09,0.09,'#ff8ac8',-0.1,0.7,0);}
  else{bx(0.24,0.32,0.04,'#e8c04a',0,0.3,0);bx(0.18,0.08,0.05,'#c8102e',0,0.36,0.01);}
  const sp=new THREE.BufferGeometry();const pp=[];for(let i=0;i<8;i++)pp.push(Math.cos(i)*0.55,0.3+(i%3)*0.25,Math.sin(i)*0.55);sp.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));
  const spk=new THREE.Points(sp,new THREE.PointsMaterial({size:0.22,map:GLOW,color:'#ffe9a0',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));g.add(spk);
  g.position.set(e.x,e.y,-e.s);g.traverse(o=>o.frustumCulled=false);scene.add(g);return{e,g,spk};});
let eggSaved={};try{eggSaved=JSON.parse(localStorage.getItem('nr_eggs')||'{}')||{};}catch(e){}
function eggSummary(){const n=L.eggs.length,got=L.eggs.filter(e=>S.eggs&&S.eggs[e.id]);const all=L.eggs.filter(e=>eggSaved[e.id]).length;
  return ' 這次找到彩蛋 '+got.length+' / '+n+(got.length?'：'+got.map(e=>e.name).join('、'):'')+'。全部收集 '+all+' / '+n+'。';}
function eggTip(){const el=$('eggTip');if(!el)return;const all=L.eggs.filter(e=>eggSaved[e.id]).length;el.textContent='沿路藏了 '+L.eggs.length+' 個彩蛋，目前找到 '+all+' 個。';}
eggTip();
if(L.rwy){const R0=L.rwy,p=[],c=[],tc=new THREE.Color(),add=(x,s,col)=>{p.push(x,0.3,-s);tc.set(col);c.push(tc.r,tc.g,tc.b);};
  for(let s=R0.s0;s<=R0.s1;s+=30){add(R0.x-R0.w/2,s,'#f4f0e0');add(R0.x+R0.w/2,s,'#f4f0e0');}for(let s=R0.s0;s<=R0.s1;s+=15)add(R0.x,s,R0.s1-s<300?(Math.floor(s/15)%2?'#ff3030':'#f4f0e0'):'#f4f0e0');
  for(let x=-R0.w/2;x<=R0.w/2;x+=3){add(R0.x+x,R0.s0,'#30ff6a');add(R0.x+x,R0.s1,'#ff2a2a');}for(let s=R0.s0;s<=R0.s1;s+=40)add(R0.x+R0.w/2+52,s,'#3a7bff');
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  const pts=new THREE.Points(g,new THREE.PointsMaterial({size:2.2,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false,fog:false,toneMapped:false}));pts.frustumCulled=false;scene.add(pts);}
function upd7(t){const P=S.p;
  for(const s0 of SIGS){if(Math.abs(s0.sg.s-P.s)>120)continue;const c=s0.c,ph=C.crossPhase(c,S.gt||0),st=ph.green?(ph.flash?'flash':'green'):'red';
    const yel=!ph.green&&ph.tc-c.green<1.4;s0.lamps[0].material=(!ph.green||false)?SIGM.off:SIGM.off;s0.lamps[0].material=ph.green?SIGM.red:SIGM.off;s0.lamps[1].material=yel?SIGM.yel:SIGM.off;s0.lamps[2].material=!ph.green&&!yel?SIGM.grn:SIGM.off;
    const key=st+Math.ceil(ph.left)+(st==='green'||st==='flash'?Math.floor(t*6)%2:0);if(key!==s0.last){s0.last=key;drawPed(s0,st,ph.left,t);}}
  for(const v of VEH){const b=v.b;v.g.visible=!!b.col;if(b.col)v.g.position.set((b.minX+b.maxX)/2,0,-(b.minS+b.maxS)/2);}
  for(const D0 of DOORS){const d=D0.d,near=P.s>d.s-6&&P.s<d.s+3,tgt=near?1:0;D0.open+=(tgt-D0.open)*Math.min(1,0.016*10);const w=(d.x1-d.x0)/2;D0.ps[0].position.x=-w/2-D0.open*w;D0.ps[1].position.x=w/2+D0.open*w;
    if(near&&!D0.rang&&playing){D0.rang=true;if(d.chime)sfx.chime();}if(!near&&P.s<d.s-8)D0.rang=false;}
  for(const E of EGG){const got=S.eggs&&S.eggs[E.e.id];E.g.visible=!got&&Math.abs(E.e.s-P.s)<90;if(E.g.visible){E.g.rotation.y=t*1.2;E.spk.material.opacity=0.6+0.4*Math.sin(t*5);}}}

/* ---------- 可撞破的玻璃 ---------- */
const glassM=(L.glass||[]).map(b=>{const m=new THREE.Mesh(new THREE.BoxGeometry(b.maxX-b.minX,b.maxY-b.minY,b.maxS-b.minS),b.kind==='door'?M.door:M.glassBrk);m.position.set((b.minX+b.maxX)/2,(b.minY+b.maxY)/2,-(b.minS+b.maxS)/2);
  const fr=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),new THREE.LineBasicMaterial({color:'#9fe8ff'}));m.add(fr);scene.add(m);return m;});
const SH=180,shG=new THREE.BufferGeometry(),shA=new Float32Array(SH*3),shV=new Float32Array(SH*3);shA.fill(-999);shG.setAttribute('position',new THREE.BufferAttribute(shA,3));
const shards=new THREE.Points(shG,new THREE.PointsMaterial({size:0.16,color:'#d8f4ff',transparent:true,opacity:0.9,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));shards.frustumCulled=false;scene.add(shards);let shT=-1;
function breakGlass(d){for(const [i,b] of (L.glass||[]).entries())if(!b.col)glassM[i].visible=false;if(d.kind==='door'){shards.material.color.set('#9aa0a6');}else shards.material.color.set('#d8f4ff');
  for(let i=0;i<SH;i++){shA[i*3]=d.x+(rnd()-0.5)*3.4;shA[i*3+1]=d.y+(rnd()-0.5)*2.6;shA[i*3+2]=-(d.s+rnd()*0.2);shV[i*3]=(rnd()-0.5)*5;shV[i*3+1]=rnd()*4-1;shV[i*3+2]=-(4+rnd()*9);}shT=0;}
function updShards(dt){if(shT<0)return;shT+=dt;for(let i=0;i<SH;i++){shV[i*3+1]-=18*dt;shA[i*3]+=shV[i*3]*dt;shA[i*3+1]+=shV[i*3+1]*dt;shA[i*3+2]+=shV[i*3+2]*dt;if(shA[i*3+1]<6.02&&shA[i*3+2]<-546){shA[i*3+1]=6.02;shV[i*3]*=0.6;shV[i*3+1]*=-0.25;shV[i*3+2]*=0.6;}}
  shG.attributes.position.needsUpdate=true;if(shT>5){shT=-1;shA.fill(-999);shG.attributes.position.needsUpdate=true;}}

/* ---------- 起飛的飛機 ---------- */
const jet={g:planeGroup('A321',3),t:-1},taxiP=planeGroup('A330',0);jet.g.visible=false;
/* 準備起飛的那架：跟著 core 的位置跑，過了起飛點就抬頭飛過航廈 */
const tkf=L.taxi?planeGroup(L.taxi.type,L.taxi.liv):null;
function updTakeoff(){if(!tkf)return;const T=L.taxi,p=S.pl||{ds:0},n=T.nose0+p.ds;let y=0,pt=0;if(p.lift){const d=Math.max(0,n-T.lift);pt=Math.min(0.3,d*0.02);y=d*Math.tan(pt)*0.95;}tkf.position.set(T.x,y,-n);tkf.rotation.x=pt;tkf.visible=!p.gone;}
/* 101 的觀景台電梯：跟著你一起往上衝，門上面的螢幕顯示樓層；阻尼球；降落傘 */
const LIFT=(()=>{if(!L.lifts||!L.lifts.length)return null;const Lf=L.lifts[0],g=new THREE.Group(),w=1.5,d=(Lf.s1-Lf.s0)/2,h=3.0;
  const wm=lam({color:'#b9bec6',emissive:'#5a5e66'}),dm=lam({color:'#8e949c',emissive:'#3a3e46'}),cm=new THREE.MeshBasicMaterial({color:'#fff3da'});
  const bx=(W,H,D,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(W,H,D),m);o.position.set(x,y,z);g.add(o);return o;};
  for(const sd of[-1,1])bx(0.08,h,d*2,sd*w,h/2,0,wm);bx(w*2,0.08,d*2,0,h,0,wm);bx(w*1.4,0.04,d*1.4,0,h-0.05,0,cm);bx(w*2,0.06,d*2,0,0.02,0,dm);
  const doors=[];for(const end of[-1,1])for(const sd of[-1,1]){const o=bx(w,h,0.06,sd*w/2,h/2,-end*d,dm);o.userData={end,sd};doors.push(o);}
  const cv=document.createElement('canvas');cv.width=256;cv.height=128;const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(1.8,0.9),new THREE.MeshBasicMaterial({map:tx,toneMapped:false}));scr.position.set(0,2.05,-d+0.05);g.add(scr);
  g.position.set(Lf.x,Lf.y0,-(Lf.s0+Lf.s1)/2);g.traverse(o=>o.frustumCulled=false);scene.add(g);
  let last='';
  return{upd(){const k=S.lk&&S.lk.L===Lf?S.lk:null,u=k?k.u:(S.liftDone?1:0),e=u*u*(3-2*u);g.position.y=Lf.y0+(Lf.y1-Lf.y0)*e;
      const shut=k?1:0;for(const o of doors){const {end,sd}=o.userData;const open=end<0?(S.liftDone?0:1-shut):(S.liftDone?1:0);o.position.x+=((sd*w/2)+sd*open*w*0.95-o.position.x)*0.15;}
      const fl=k?Math.round(5+84*e):S.liftDone?89:5,cd=0,txt=fl+'|'+cd;if(txt===last)return;last=txt;
      const c=cv.getContext('2d');c.fillStyle='#05070c';c.fillRect(0,0,256,128);c.fillStyle='#ffcf5a';c.font='700 56px sans-serif';c.textAlign='left';c.fillText(fl+'F',14,62);
      c.fillStyle='#8fe3ff';c.font='500 22px sans-serif';c.fillText(k?'↑ 1010 m/min':S.liftDone?'觀景台到了':'觀景台專用',14,104);
      if(cd){c.fillStyle='#ff5a7a';c.font='800 84px sans-serif';c.textAlign='right';c.fillText(String(cd),244,96);}tx.needsUpdate=true;}};})();
if(L.tmd)for(const t of L.tmd){const m=new THREE.Mesh(new THREE.SphereGeometry(t.r,32,20),lam({color:'#d9a441',emissive:'#4a3208'}));m.position.set(t.x,t.y,-t.s);scene.add(m);
  for(const a of[0,2.1,4.2]){const c=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.9,6),lam({color:'#6a6e76'}));c.position.set(t.x+Math.cos(a)*t.r*0.45,t.y+t.r+0.1,-t.s+Math.sin(a)*t.r*0.45);scene.add(c);}}
/* 捷運跨年專車的車廂：搭上去以後跟著你一起跑 */
const METRO=(()=>{const Lf=(L.lifts||[]).find(l=>l.kind==='metro');if(!Lf)return null;const g=new THREE.Group(),P0=Lf.path[0],P1=Lf.path[Lf.path.length-1],len=18,w=1.42,h=3.0;
  const wm=lam({color:'#d9dde2',emissive:'#4a4e54'}),fm=lam({color:'#5a6068',emissive:'#1a1c20'}),gm=new THREE.MeshLambertMaterial({color:'#7fb8e8',emissive:'#1a3a52',transparent:true,opacity:.35}),sm=lam({color:'#3a6fb8',emissive:'#0c1a33'}),pm=lam({color:'#c8ccd2',emissive:'#30343a'}),lm=new THREE.MeshBasicMaterial({color:'#fff6e4'});
  const bx=(W,H,D,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(W,H,D),m);o.position.set(x,y,z);g.add(o);return o;};
  for(const sd of[-1,1]){bx(0.08,0.9,len,sd*w,0.45,0,wm);bx(0.08,0.7,len,sd*w,h-0.35,0,wm);bx(0.04,1.4,len,sd*w,1.6,0,gm);for(let z=-len/2+1;z<len/2;z+=2.2)bx(0.1,1.4,0.12,sd*w,1.6,z,wm);bx(0.5,0.45,len-2,sd*(w-0.3),0.45,0,sm);}
  bx(w*2,0.08,len,0,h,0,wm);bx(w*2,0.06,len,0,0.03,0,fm);bx(w*2,h,0.08,0,h/2,-len/2,wm);bx(w*2,h,0.08,0,h/2,len/2,wm);for(const sd of[-1,1])bx(0.5,0.03,len-1,sd*0.5,h-0.04,0,lm);
  for(let z=-len/2+2;z<len/2-1;z+=3){const p=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,h,6),pm);p.position.set(0,h/2,z);g.add(p);}
  const cv=document.createElement('canvas');cv.width=256;cv.height=64;const c=cv.getContext('2d');c.fillStyle='#05070c';c.fillRect(0,0,256,64);c.fillStyle='#ff9a3a';c.font='700 30px sans-serif';c.textAlign='center';c.fillText('下一站 萬芳社區',128,42);
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;const scr=new THREE.Mesh(new THREE.PlaneGeometry(1.6,0.4),new THREE.MeshBasicMaterial({map:tx,toneMapped:false}));scr.position.set(0,h-0.35,-len/2+0.06);g.add(scr);
  g.traverse(o=>o.frustumCulled=false);scene.add(g);
  return{upd(){const k=S.lk&&S.lk.L===Lf?S.lk:null,P=S.p;let cs,cy;if(k){cs=P.s+2.5;cy=P.y;}else if(S.rideDone&&S.rideDone[L.lifts.indexOf(Lf)]){cs=P1[0]+2.5;cy=P1[1];}else{cs=P0[0]+2.5;cy=P0[1];}
    g.position.set(Lf.x,cy,-cs);g.visible=Math.abs(P.s-cs)<220;}};})();
/* 貓空纜車：你坐的那台跟著你走；鋼纜照路線畫；另一條線有下山的車廂 */
const GOND=(()=>{const Lf=(L.lifts||[]).find(l=>l.kind==='gondola');if(!Lf)return null;const P0=Lf.path[0],P1=Lf.path[Lf.path.length-1];
  const mk=(crystal)=>{const g=new THREE.Group(),fm=lam({color:'#2f8a5a',emissive:'#0c2a1a'}),wm=lam({color:'#e8ecf0',emissive:'#3a3e44'}),gm=new THREE.MeshLambertMaterial({color:'#9fd8ff',emissive:'#1a3a52',transparent:true,opacity:.3}),hm=lam({color:'#6a6e76'});
    const bx=(W,H,D,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(W,H,D),m);o.position.set(x,y,z);g.add(o);return o;};
    bx(2.2,0.12,2.0,0,0.06,0,crystal?gm:fm);bx(2.2,0.5,2.0,0,0.35,0,fm);for(const sd of[-1,1]){bx(0.06,1.5,2.0,sd*1.1,1.35,0,gm);bx(2.2,1.5,0.06,0,1.35,sd*1.0,gm);}bx(2.3,0.35,2.1,0,2.25,0,wm);bx(0.12,2.2,0.12,0,3.5,0,hm);bx(0.6,0.3,0.6,0,4.6,0,hm);
    g.traverse(o=>o.frustumCulled=false);scene.add(g);return g;};
  const me=mk(true),rt=[];for(let i=0;i<9;i++)rt.push(mk(false));
  const at=(e)=>{const p=Lf.path;if(!Lf._c2){Lf._c2=[0];for(let i=1;i<p.length;i++)Lf._c2.push(Lf._c2[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));}const c=Lf._c2,L0=e*c[c.length-1];let i=1;while(i<c.length-1&&c[i]<L0)i++;const u=(L0-c[i-1])/Math.max(1e-6,c[i]-c[i-1]);return[p[i-1][0]+(p[i][0]-p[i-1][0])*u,p[i-1][1]+(p[i][1]-p[i-1][1])*u];};
  /* 鋼纜：細長方塊一小段一小段接起來 */
  for(const cb of(L.cables||[])){const geos=[];for(let i=1;i<cb.pts.length;i++){const a=cb.pts[i-1],b=cb.pts[i],ds=b[0]-a[0],dy=b[1]-a[1],n=Math.max(1,Math.ceil(ds/4));for(let k=0;k<n;k++){const s0=a[0]+ds*k/n,s1=a[0]+ds*(k+1)/n,y0=a[1]+dy*k/n,y1=a[1]+dy*(k+1)/n,l=Math.hypot(s1-s0,y1-y0),gg=new THREE.BoxGeometry(0.07,0.07,l);gg.rotateX(Math.atan2(y1-y0,s1-s0));gg.translate(cb.x,(y0+y1)/2,-(s0+s1)/2);geos.push(gg);}}
    const m=new THREE.Mesh(mergeGeos(geos),new THREE.MeshBasicMaterial({color:'#3a3e46'}));m.frustumCulled=false;scene.add(m);}
  return{upd(t){const k=S.lk&&S.lk.L===Lf?S.lk:null,P=S.p;let cs,cy;if(k){cs=P.s;cy=P.y;}else if(S.rideDone&&S.rideDone[L.lifts.indexOf(Lf)]){cs=P1[0];cy=P1[1];}else{cs=P0[0];cy=P0[1];}
    me.position.set(Lf.x,cy-0.02,-cs);const near=P.s>P0[0]-250;me.visible=near;
    rt.forEach((g,i)=>{const e=((i/rt.length)-t*0.012)%1,q=at(e<0?e+1:e);g.position.set(-7.5,q[1],-q[0]);g.visible=near;});}};})();
/* 從 101 往下看的信義區：一整片亮著窗的大樓和路燈（跑到信義才顯示） */
const CITY=(()=>{if(!L.lifts)return null;const T1=L.t101,g=new THREE.Group(),bg=new THREE.BoxGeometry(1,1,1);bg.translate(0,0.5,0);
  const N=560,im=new THREE.InstancedMesh(bg,M.office,N),m4=new THREE.Matrix4();let n=0;
  for(let bx=-720;bx<=720;bx+=60)for(let bz=T1.s-520;bz<=T1.s+900;bz+=60){if(Math.abs(bx)<75&&bz>T1.s-700&&bz<T1.s+560)continue;if(Math.abs(bx-T1.x)<95&&Math.abs(bz-T1.s)<85)continue;
    for(let k=0;k<2&&n<N;k++){const w=14+rnd()*22,d=14+rnd()*22,h=12+rnd()*rnd()*110;m4.makeScale(w,h,d);m4.setPosition(bx+(rnd()-.5)*26,0,-(bz+(rnd()-.5)*26));im.setMatrixAt(n++,m4);}}
  im.count=n;im.frustumCulled=false;g.add(im);
  const pp=[];for(let x=-750;x<=750;x+=60)for(let z=T1.s-540;z<=T1.s+920;z+=9)pp.push(x+30,1.2,-z);for(let z=T1.s-540;z<=T1.s+920;z+=60)for(let x=-750;x<=750;x+=9)pp.push(x,1.2,-(z+30));
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));const pts=new THREE.Points(pg,new THREE.PointsMaterial({size:2.6,map:GLOW,color:'#ffc870',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));pts.frustumCulled=false;g.add(pts);
  g.visible=false;scene.add(g);return g;})();
const CHUTE=(()=>{const g=new THREE.Group(),cols=['#ff4d6d','#ffd23f','#ffffff','#4dd2ff','#ff4d6d','#ffd23f','#ffffff','#4dd2ff','#ff4d6d'];
  cols.forEach((c,i)=>{const a=(i-4)*0.16,o=new THREE.Mesh(new THREE.BoxGeometry(1.05,0.32,2.6),lam({color:c,emissive:new THREE.Color(c).multiplyScalar(0.25)}));o.position.set(Math.sin(a)*4.6,Math.cos(a)*4.6-4.6,0);o.rotation.z=-a;g.add(o);});
  const lm=new THREE.LineBasicMaterial({color:'#e8e8e8',transparent:true,opacity:.7}),pts=[];for(let i=0;i<9;i+=2){const a=(i-4)*0.16;for(const dz of[-1,1]){pts.push(new THREE.Vector3((a<0?-1:a>0?1:(dz<0?-1:1))*0.42,-3.55,4.4),new THREE.Vector3(Math.sin(a)*4.6,Math.cos(a)*4.6-4.75,dz));}}
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),lm));g.visible=false;g.traverse(o=>o.frustumCulled=false);scene.add(g);let k=0;
  return{upd(dt){const on=S.mode==='sky'&&S.sk&&S.sk.open;k=on?Math.min(1,k+dt*3):0;g.visible=on;if(!on)return;const P=S.p;g.position.set(P.x,P.y+4.9,-(P.s+5.0));g.scale.set(0.3+0.7*k,0.3+0.7*k,0.3+0.7*k);g.rotation.z=-S.v.x*0.05;}};})();
function updJet(dt){
  if(jet.t<0&&L.jet&&S.p.s>L.jet.trig&&playing&&!S.over){jet.t=0;sfx.jet();}
  if(jet.t>=0){jet.t+=dt;const t=jet.t,ss=1250+8*t+3.4*t*t,lift=Math.max(0,t-9);jet.g.visible=t<40;
    jet.g.position.set(L.rwy?L.rwy.x:-175,2.2*lift*lift+5*lift,-ss);jet.g.rotation.set(Math.min(0.22,0.07*lift),0,0);}
  {const tt=performance.now()/1000;taxiP.position.set(-122,0,-(1280+((tt*6)%520)));taxiP.rotation.y=0;taxiP.visible=S.p.s>1150&&S.p.s<1900+C.AD;}
  upd7(performance.now()/1000);
  updBeacons(performance.now()/1000);updFire(performance.now()/1000);}
/* ---------- 臺北市小地圖 ---------- */
const mini=$('mini'),mctx=mini.getContext('2d'),MAPI=new Image();let MAP=null,miniFull=false;
MAPI.src='map/taipei.png';fetch('map/meta.json').then(r=>r.json()).then(j=>{MAP=j;}).catch(()=>{});
function sizeMini(){const r=Math.min(2,devicePixelRatio||1),w=miniFull?200:132,h=miniFull?262:132;mini.width=w*r;mini.height=h*r;mini.classList.toggle('full',miniFull);}
sizeMini();mini.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();miniFull=!miniFull;sizeMini();});
function routeAt(s){const R=MAP.route;if(s<=R[0][0])return[R[0][1],R[0][2],R[1][1]-R[0][1],R[1][2]-R[0][2]];for(let i=1;i<R.length;i++)if(s<=R[i][0]||i===R.length-1){const a=R[i-1],b=R[i],u=Math.max(0,Math.min(1,(s-a[0])/(b[0]-a[0])));return[a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,b[1]-a[1],b[2]-a[2]];}}
function drawMini(){
  if(!MAP||!MAPI.complete||!MAPI.naturalWidth||$('hud').hidden)return;
  const r=Math.min(2,devicePixelRatio||1),W=mini.width,H=mini.height,c=mctx,P=S.p,me=routeAt(P.s);
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);
  let k,ox,oy;if(miniFull){k=W/MAP.W;ox=0;oy=(H-MAP.H*k)/2;}else{k=W/64;ox=W/2-me[0]*k;oy=H/2-me[1]*k;}
  c.setTransform(k,0,0,k,ox,oy);c.imageSmoothingEnabled=true;c.drawImage(MAPI,0,0);
  const line=(pts,col,w,dash)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.strokeStyle=col;c.lineWidth=w/k*r;c.setLineDash(dash?dash.map(v=>v/k*r):[]);c.stroke();};
  line(MAP.mrt,'#c48c31',miniFull?1.6:3);
  line(MAP.loop.map(p=>[p[1],p[2]]),'rgba(255,255,255,.55)',miniFull?1.4:2,[4,4]);
  const done=MAP.route.filter(p=>p[0]<=P.s).map(p=>[p[1],p[2]]);done.push([me[0],me[1]]);
  line(MAP.route.map(p=>[p[1],p[2]]),'rgba(255,255,255,.85)',miniFull?1.6:2.4);line(done,'#38f2ff',miniFull?2:3);
  c.setTransform(1,0,0,1,0,0);c.setLineDash([]);
  const toS=(gx,gy)=>[gx*k+ox,gy*k+oy];
  c.font=`700 ${(miniFull?11:10)*r}px "Noto Sans TC",sans-serif`;c.textAlign='center';c.textBaseline='middle';
  const label=(t,x,y,col)=>{c.lineWidth=3*r;c.strokeStyle='rgba(8,6,18,.9)';c.strokeText(t,x,y);c.fillStyle=col||'#fff';c.fillText(t,x,y);};
  if(miniFull){MAP.loop.slice(0,-1).forEach(p=>{const q=toS(p[1],p[2]);c.fillStyle='#ffd166';c.beginPath();c.arc(q[0],q[1],2.6*r,0,7);c.fill();label(p[0],q[0],q[1]-9*r,'#ffd166');});}
  else{for(const m of MAP.marks){const q=toS(m[1],m[2]);if(q[0]>-20&&q[0]<W+20&&q[1]>-10&&q[1]<H+10)label(m[0],q[0],q[1]-8*r,'#ffd166');}}
  if(S.tr&&(S.tr.on||S.tr.done)){const t=routeAt(S.tr.s),q=toS(t[0],t[1]);c.fillStyle='#e9ecef';c.strokeStyle='#a1662f';c.lineWidth=2*r;c.fillRect(q[0]-4*r,q[1]-4*r,8*r,8*r);c.strokeRect(q[0]-4*r,q[1]-4*r,8*r,8*r);}
  {const cs=C.sample(S.ch[0].d).s,t=routeAt(cs),q=toS(t[0],t[1]);c.fillStyle='#ff3d55';c.shadowColor='#ff3d55';c.shadowBlur=8*r;c.beginPath();c.arc(q[0],q[1],3.6*r,0,7);c.fill();c.shadowBlur=0;}
  if(rivalS&&(RUN.live||RUN.ghost)){const t=routeAt(rivalS.s),q=toS(t[0],t[1]),col=RUN.live?'#ffb347':'#9fe8ff';c.fillStyle=col;c.shadowColor=col;c.shadowBlur=8*r;c.beginPath();c.arc(q[0],q[1],3.4*r,0,7);c.fill();c.shadowBlur=0;}
  {const q=toS(me[0],me[1]),a=Math.atan2(me[3],me[2]);c.save();c.translate(q[0],q[1]);c.rotate(a);c.fillStyle='#38f2ff';c.strokeStyle='#08121a';c.lineWidth=1.5*r;c.beginPath();c.moveTo(7*r,0);c.lineTo(-5*r,4.5*r);c.lineTo(-2.5*r,0);c.lineTo(-5*r,-4.5*r);c.closePath();c.fill();c.stroke();c.restore();}
  if(miniFull){c.font=`700 ${10*r}px "Noto Sans TC",sans-serif`;label('順時針環臺北・點一下縮小',W/2,H-8*r,'#cfd6ff');}
}
const tInd=$('trainInd'),tTxt=$('trainTxt'),tArr=$('trainArrow');
function updTrainInd(){
  const P=S.p,tr=S.tr;let txt='',ang=null,danger=false;
  if(playing&&!S.over&&tr){
    if(S.riding)txt='搭上列車了';
    else if(tr.on){const d=P.s-tr.s,len=L.train.n*(L.train.carL+L.train.gapL);
      if(d>0){txt=`列車　後方 ${Math.round(d)} m　左側軌道`;ang=45;danger=d<40&&P.x<-0.55&&P.x>-3.95&&P.y<11.3;}
      else if(d>-len){txt='列車在你左邊';ang=90;}else{txt='列車開到前面了';ang=135;}}
    else if(!tr.done&&P.s>618&&P.s<L.train.trig)txt='前方隔音牆：列車會從背後的左側軌道開來',ang=45;
    else if(tr.done&&P.s>720&&P.s<L.train.stop)txt='列車停在前方左側軌道',ang=180;}
  tInd.hidden=!txt;if(txt){if(tTxt.textContent!==txt)tTxt.textContent=txt;tInd.classList.toggle('danger',danger);tArr.style.visibility=ang===null?'hidden':'visible';if(ang!==null)tArr.style.transform=`rotate(${ang}deg)`;}
}

/* ---------- 子彈 / 瞄準雷射 ---------- */
const addMat=(c,o=1)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
const laser=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),addMat('#ff2a3a',0.8));laser.visible=false;laser.frustumCulled=false;scene.add(laser);
function mkDot(c,size){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0],3));const p=new THREE.Points(g,new THREE.PointsMaterial({size,map:GLOW,color:c,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));p.frustumCulled=false;scene.add(p);return p;}
const laserDot=mkDot('#ff3040',0.9),fxMuzzle=mkDot('#ffb050',3.2),fxSpark=mkDot('#ffe08a',1.6);
fxMuzzle.userData.v=0;fxSpark.userData.v=0;
function flashAt(p,x,y,s,v){p.position.set(x,y,-s);p.userData.v=v;}
const bulletMeshes=[0,1,2,3].map(()=>{const g=new THREE.Group();const core=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.06,1.8),new THREE.MeshBasicMaterial({color:'#fff0c0',toneMapped:false}));g.add(core);
  const gl=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.22,2.6),addMat('#ff8a30',0.55));g.add(gl);g.visible=false;scene.add(g);return g;});
const _v=new THREE.Vector3(),_w=new THREE.Vector3();
function updateShots(dt,t){
  const P=S.p;
  if(S.aim&&!S.over){const c=C.sample(S.ch[0].d);_v.set(c.x,c.y+1.4,-c.s);_w.set(P.x,P.y+1.25,-P.s).sub(_v);const len=_w.length();_w.normalize();
    const L2=len+45;laser.visible=true;laser.position.copy(_v).addScaledVector(_w,L2/2);laser.scale.set(0.022,0.022,L2);_w.multiplyScalar(L2).add(_v);laser.lookAt(_w);
    const k=S.aim.t/K.AIM_T;laser.material.opacity=0.35+0.55*k*(0.6+0.4*Math.sin(t*(20+40*k)));laserDot.position.copy(_w);laserDot.material.opacity=laser.material.opacity;
    beepT-=dt;if(beepT<=0){sfx.beep();beepT=0.28-0.2*Math.min(1,k);}}
  else{laser.visible=false;laserDot.material.opacity=0;}
  let i=0;for(const b of S.bul){if(b.dead||i>=bulletMeshes.length)continue;const m=bulletMeshes[i++];m.visible=true;m.position.set(b.x,b.y,-b.s);
    const u=(b.s-b.s0)/Math.max(0.5,b.sT-b.s0);if(u<1)_w.set(b.tx-b.x0,b.ty-b.y0,-(b.sT-b.s0)).normalize();else _w.set(0,0,-1);_w.add(m.position);m.lookAt(_w);}
  for(;i<bulletMeshes.length;i++)bulletMeshes[i].visible=false;
  for(const f of[fxMuzzle,fxSpark]){f.userData.v=Math.max(0,f.userData.v-dt*7);f.material.opacity=f.userData.v;}
}

/* ---------- first-person arms ---------- */
armScene.add(new THREE.HemisphereLight(0xc4ccff,0x4a3440,2.4));
const sleeve=lam({color:'#3a4150'}),glove=lam({color:'#202128'}),skin=lam({color:'#c58d68'}),band=new THREE.MeshBasicMaterial({color:'#1fa9b8',toneMapped:false});
function mkArm(sd){const g=new THREE.Group();const bx=(w,h,d,m,x,y,z,rx)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);if(rx)o.rotation.x=rx;g.add(o);return o;};
  bx(0.072,0.072,0.34,sleeve,0,0,0.05);bx(0.076,0.076,0.014,band,0,0,-0.1);
  bx(0.056,0.05,0.05,skin,0,-0.002,-0.135);bx(0.078,0.034,0.09,glove,0,-0.004,-0.195);
  bx(0.072,0.026,0.06,glove,0,-0.014,-0.258,0.38);bx(0.022,0.022,0.055,glove,-sd*0.043,0.004,-0.185);
  armScene.add(g);return{g};}
const arms=[mkArm(-1),mkArm(1)];

/* ---------- audio ---------- */
const A={ctx:null,muted:false};
function audioInit(){
  if(A.ctx){A.ctx.resume&&A.ctx.resume();return;}
  try{const AC=window.AudioContext||window.webkitAudioContext;A.ctx=new AC();}catch(e){return;}
  const c=A.ctx;A.master=c.createGain();A.master.gain.value=0.75;A.master.connect(c.destination);
  const len=c.sampleRate*2,buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;A.noise=buf;
  const src=c.createBufferSource();src.buffer=buf;src.loop=true;const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=700;bp.Q.value=0.5;const wg=c.createGain();wg.gain.value=0;src.connect(bp).connect(wg).connect(A.master);src.start();A.wind=wg;A.windF=bp;
  const rs=c.createBufferSource();rs.buffer=buf;rs.loop=true;const rf=c.createBiquadFilter();rf.type='highpass';rf.frequency.value=3500;const rg=c.createGain();rg.gain.value=0;A.hiss=rg;rs.connect(rf).connect(rg).connect(A.master);rs.start(0.7);
  A.mus=c.createGain();A.mus.gain.value=0.34;A.musF=c.createBiquadFilter();A.musF.type='lowpass';A.musF.frequency.value=2200;A.mus.connect(A.musF).connect(A.master);
  {const ts=c.createBufferSource();ts.buffer=buf;ts.loop=true;const tf=c.createBiquadFilter();tf.type='lowpass';tf.frequency.value=160;const tg=c.createGain();tg.gain.value=0;ts.connect(tf).connect(tg).connect(A.master);ts.start(0.3);A.rumble=tg;}
  A.nextT=c.currentTime+0.1;A.step=0;A.hb=0;
}
/* 切到別的 App、關螢幕、縮到背景：聲音整個停掉；回來才再開 */
function audioSleep(){if(A.ctx&&A.ctx.state==='running')A.ctx.suspend().catch(()=>{});}
function audioWake(){if(A.ctx&&A.ctx.state!=='running'&&!document.hidden)A.ctx.resume().catch(()=>{});}
document.addEventListener('visibilitychange',()=>{document.hidden?audioSleep():audioWake();});
addEventListener('pagehide',audioSleep);addEventListener('blur',()=>{if(document.hidden)audioSleep();});addEventListener('focus',audioWake);
window.__nrSleep=audioSleep;window.__nrWake=audioWake;
function nz(t,dur,f,q,vol,type='bandpass',dest){const c=A.ctx;const s=c.createBufferSource();s.buffer=A.noise;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);s.connect(fl).connect(g).connect(dest||A.master);s.start(t,Math.random()*1.5);s.stop(t+dur+0.05);}
function tone(t,f0,f1,dur,vol,type='sine',dest){const c=A.ctx;const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);o.connect(g).connect(dest||A.master);o.start(t);o.stop(t+dur+0.05);}
const on=()=>A.ctx&&!A.muted;
const sfx={
  step(sp){if(!on())return;const t=A.ctx.currentTime;nz(t,0.07,260+Math.random()*80,1.2,0.22*Math.min(1,sp/9));tone(t,90,50,0.06,0.12);},
  jump(){if(!on())return;const t=A.ctx.currentTime;nz(t,0.22,900,0.8,0.22);tone(t,160,90,0.08,0.15);},
  land(i){if(!on())return;const t=A.ctx.currentTime;tone(t,110,40,0.18,Math.min(0.7,0.15+i*0.03));nz(t,0.12,500,0.8,Math.min(0.5,0.1+i*0.02),'lowpass');},
  roll(){if(!on())return;const t=A.ctx.currentTime;nz(t,0.45,600,0.5,0.3);tone(t,120,45,0.2,0.4);},
  slide(){if(!on())return;const t=A.ctx.currentTime;nz(t,0.7,2200,0.4,0.18,'highpass');},
  grab(){if(!on())return;const t=A.ctx.currentTime;nz(t,0.08,1500,1,0.3);tone(t,700,420,0.07,0.12,'triangle');},
  wall(){if(!on())return;const t=A.ctx.currentTime;nz(t,0.9,1800,0.6,0.12);},
  whoosh(){if(!on())return;const t=A.ctx.currentTime;nz(t,0.35,1200,0.6,0.28);},
  bonk(){if(!on())return;const t=A.ctx.currentTime;tone(t,80,32,0.35,0.8);nz(t,0.2,300,1,0.5,'lowpass');},
  lunge(){if(!on())return;const t=A.ctx.currentTime;tone(t,190,55,1.1,0.5);nz(t,1.0,400,0.4,0.25,'lowpass');},
  dodge(){if(!on())return;const t=A.ctx.currentTime;tone(t,420,1100,0.25,0.25,'triangle');nz(t,0.3,5000,0.6,0.15);},
  die(){if(!on())return;const t=A.ctx.currentTime;tone(t,320,60,0.8,0.5,'sawtooth');nz(t,0.6,800,0.5,0.4);},
  win(){if(!on())return;const t=A.ctx.currentTime;[440,554,659,880].forEach((f,i)=>tone(t+i*0.11,f,f,0.35,0.22,'triangle'));},
  heart(){if(!on())return;const t=A.ctx.currentTime;tone(t,70,40,0.14,0.55);tone(t+0.16,62,36,0.12,0.4);},
  gun(){if(!on())return;const t=A.ctx.currentTime;nz(t,0.45,900,0.4,0.9,'lowpass');tone(t,170,42,0.32,0.8);nz(t,0.07,4200,0.6,0.55,'highpass');},
  beep(){if(!on())return;const t=A.ctx.currentTime;tone(t,1900,1900,0.05,0.09,'square');},
  whiz(pan){if(!on())return;const c=A.ctx,t=c.currentTime,s=c.createBufferSource();s.buffer=A.noise;const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=3;f.frequency.setValueAtTime(4500,t);f.frequency.exponentialRampToValueAtTime(600,t+0.5);
    const g=c.createGain();g.gain.setValueAtTime(0.0008,t);g.gain.exponentialRampToValueAtTime(0.7,t+0.06);g.gain.exponentialRampToValueAtTime(0.0008,t+0.55);let node=g;
    if(c.createStereoPanner){const pn=c.createStereoPanner();pn.pan.value=Math.max(-1,Math.min(1,pan*0.8));g.connect(pn);node=pn;}s.connect(f).connect(g);node.connect(A.master);s.start(t,Math.random());s.stop(t+0.6);},
  hit(){if(!on())return;const t=A.ctx.currentTime;tone(t,240,70,0.28,0.35,'square');nz(t,0.25,600,0.6,0.7,'lowpass');},
  spark(){if(!on())return;const t=A.ctx.currentTime;nz(t,0.08,5200,0.8,0.22,'highpass');tone(t,2600,1300,0.09,0.08,'triangle');},
  dash(){if(!on())return;const t=A.ctx.currentTime;nz(t,0.22,1300,0.7,0.32);tone(t,300,140,0.12,0.12);},
  horn(){if(!on())return;const t=A.ctx.currentTime;for(const[f,d]of[[370,0],[466,0],[370,0.55],[466,0.55]]){const o=A.ctx.createOscillator();o.type='sawtooth';o.frequency.value=f;const fl=A.ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.value=1400;const g=A.ctx.createGain();g.gain.setValueAtTime(0.0008,t+d);g.gain.exponentialRampToValueAtTime(0.12,t+d+0.04);g.gain.setValueAtTime(0.12,t+d+0.4);g.gain.exponentialRampToValueAtTime(0.0008,t+d+0.5);o.connect(fl).connect(g).connect(A.master);o.start(t+d);o.stop(t+d+0.55);}},
  zip(){if(!on())return;const t=A.ctx.currentTime;nz(t,3.2,2600,1.2,0.16,'bandpass');tone(t,900,1400,3.0,0.035,'sawtooth');},
  chime(){if(!on())return;const t=A.ctx.currentTime;tone(t,988,988,0.5,0.16,'sine');tone(t+0.32,784,784,0.7,0.16,'sine');},
  bang(){if(!on())return;const t=A.ctx.currentTime;nz(t,0.35,600,0.6,0.7,'lowpass');tone(t,140,60,0.3,0.4,'square');},
  ding(){if(!on())return;const t=A.ctx.currentTime;tone(t,1318,1318,0.5,0.12,'sine');tone(t+0.18,1046,1046,0.7,0.1,'sine');},
  chute(){if(!on())return;const t=A.ctx.currentTime;nz(t,0.35,900,0.6,0.5,'lowpass');nz(t+0.05,0.5,2600,0.5,0.25,'bandpass');},
  egg(){if(!on())return;const t=A.ctx.currentTime;[784,988,1175,1568].forEach((f,i)=>tone(t+i*0.07,f,f,0.25,0.12,'triangle'));},
  glass(){if(!on())return;const t=A.ctx.currentTime;nz(t,0.5,5200,0.5,0.5,'highpass');for(let i=0;i<9;i++)tone(t+0.02+i*0.045,2400+rnd()*3200,1800,0.12,0.06,'triangle');nz(t,0.25,900,0.35,0.4,'lowpass');},
  jet(){if(!on())return;const t=A.ctx.currentTime;const c=A.ctx,s2=c.createBufferSource();s2.buffer=A.noise;s2.loop=true;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(300,t);f.frequency.linearRampToValueAtTime(900,t+5);f.frequency.linearRampToValueAtTime(250,t+11);const g=c.createGain();g.gain.setValueAtTime(0.0008,t);g.gain.exponentialRampToValueAtTime(0.55,t+4.5);g.gain.exponentialRampToValueAtTime(0.0008,t+12);s2.connect(f).connect(g).connect(A.master);s2.start(t);s2.stop(t+12.2);tone(t+3,110,70,5,0.18,'sawtooth');},
  brake(){if(!on())return;const t=A.ctx.currentTime;tone(t,2600,1700,1.4,0.05,'triangle');},
  cp(){if(!on())return;const t=A.ctx.currentTime;tone(t,660,660,0.12,0.15,'triangle');tone(t+0.1,990,990,0.18,0.15,'triangle');},
};
const BASS=[55,0,55,65.41,0,55,82.41,73.42,55,0,55,65.41,0,49,43.65,49];
function music(){
  if(!on()||!playing)return;const c=A.ctx,spb=60/132/4;if(A.nextT<c.currentTime)A.nextT=c.currentTime+0.05;
  while(A.nextT<c.currentTime+0.15){const st=A.step,t=A.nextT,b=st%16;
    if(b%4===0){tone(t,130,42,0.28,0.9,'sine',A.mus);}
    if(b===4||b===12)nz(t,0.16,1800,0.7,0.45,'bandpass',A.mus);
    if(b%2===1)nz(t,0.04,8000,0.7,b%4===3?0.16:0.08,'highpass',A.mus);
    const f=BASS[b];if(f){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f*(st>=16&&b>=8?1.189:1);const fl=c.createBiquadFilter();fl.type='lowpass';fl.Q.value=6;fl.frequency.setValueAtTime(300+S.flow*1600,t);fl.frequency.exponentialRampToValueAtTime(120,t+spb*1.6);const g=c.createGain();g.gain.setValueAtTime(0.32,t);g.gain.exponentialRampToValueAtTime(0.001,t+spb*1.8);o.connect(fl).connect(g).connect(A.mus);o.start(t);o.stop(t+spb*2);}
    A.step=(st+1)%32;A.nextT+=spb;}
  A.musF.frequency.setTargetAtTime(S.ts<0.8?380:2000+S.flow*3000,c.currentTime,0.08);
}

/* ---------- HUD helpers ---------- */
const hud={seg:$('segName'),sub:$('segSub'),chF:$('chaseFill'),chM:$('chaseM'),spd:$('spdV'),flow:$('flowFill'),sty:$('styV'),prompt:$('prompt'),pops:$('pops'),banner:$('banner'),vig:$('vig'),flash:$('flash')};
function pop(text,extra,bad){const d=document.createElement('div');d.className='pop'+(bad?' bad':'');d.textContent=text;if(extra){const e=document.createElement('em');e.textContent=extra;d.appendChild(e);}hud.pops.appendChild(d);setTimeout(()=>d.remove(),800);while(hud.pops.children.length>2)hud.pops.firstChild.remove();}
let bannerT=0;function banner(t,sub){hud.banner.textContent=t;if(sub){const s=document.createElement('small');s.textContent=sub;hud.banner.appendChild(s);}hud.banner.classList.add('on');bannerT=1.8;}
let flashV=0,flashRed=0;

/* ---------- input ---------- */
const inp={lat:0,jump:false,slide:false,dash:0};const lastTap={};const keys=new Set();let lookHeld=false;const tps=new Map();let playing=false;
const JK=['Space','ArrowUp','KeyW'],SK=['ArrowDown','KeyS','ShiftLeft','ShiftRight','KeyC','ControlLeft'];
addEventListener('keydown',e=>{const k=e.code;if(e.target&&e.target.closest&&e.target.closest('input,textarea,select'))return;
  if(JK.includes(k)||SK.includes(k)||k.startsWith('Arrow'))e.preventDefault();
  if(!e.repeat){if(JK.includes(k))inp.jump=true;if(SK.includes(k))inp.slide=true;
    if(k==='KeyZ')inp.dash=-1;if(k==='KeyX')inp.dash=1;
    const dd=(k==='ArrowLeft'||k==='KeyA')?-1:(k==='ArrowRight'||k==='KeyD')?1:0;if(dd){const n=performance.now();if(n-(lastTap[dd]||0)<260)inp.dash=dd;lastTap[dd]=n;}
    if(k==='KeyQ')lookHeld=true;if(k==='KeyM')toggleMute();
    if(k==='Enter'&&!playing&&!$('startBtn').disabled&&!$('menu').hidden)start();
    if((k==='KeyR'||k==='Enter')&&S.over&&!$('over').hidden)$('cpBtn').click();}
  keys.add(k);});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyQ')lookHeld=false;});
addEventListener('blur',()=>{keys.clear();lookHeld=false;});
addEventListener('touchstart',e=>{if(!playing||(e.target&&e.target.closest&&e.target.closest('button,#mini')))return;for(const t of e.changedTouches)tps.set(t.identifier,{x0:t.clientX,y0:t.clientY,x:t.clientX,y:t.clientY,t0:performance.now(),mode:null});},{passive:true});
addEventListener('touchmove',e=>{if(!playing)return;e.preventDefault();for(const t of e.changedTouches){const o=tps.get(t.identifier);if(!o)continue;o.x=t.clientX;o.y=t.clientY;
  const dx=o.x-o.x0,dy=o.y-o.y0;
  const el=performance.now()-o.t0;
  if(o.mode!=='steer'&&Math.abs(dy)>28&&Math.abs(dy)>Math.abs(dx)*1.1){if(dy<0)inp.jump=true;else inp.slide=true;o.mode='swipe';o.y0=o.y;o.x0=o.x;}
  else if(!o.mode&&Math.abs(dx)>48&&el<230){inp.dash=dx>0?1:-1;o.mode='steer';o.x0=o.x;}
  else if(!o.mode&&Math.abs(dx)>14&&el>=230){o.mode='steer';}}},{passive:false});
const tend=e=>{for(const t of e.changedTouches){const o=tps.get(t.identifier);if(!o)continue;if(!o.mode&&performance.now()-o.t0<260&&playing)inp.jump=true;tps.delete(t.identifier);}};
addEventListener('touchend',tend);addEventListener('touchcancel',tend);
function readLat(){let l=0;if(keys.has('ArrowLeft')||keys.has('KeyA'))l-=1;if(keys.has('ArrowRight')||keys.has('KeyD'))l+=1;
  for(const o of tps.values())if(o.mode==='steer')l+=clamp((o.x-o.x0)/55,-1,1);
  return clamp(l,-1,1);}
const lb=$('lookBtn');lb.addEventListener('pointerdown',e=>{e.preventDefault();lookHeld=true;});for(const ev of['pointerup','pointerleave','pointercancel'])lb.addEventListener(ev,()=>lookHeld=false);
function toggleMute(){A.muted=!A.muted;$('muteBtn').setAttribute('aria-pressed',String(A.muted));$('muteBtn').textContent=A.muted?'靜音':'聲音';if(A.master)A.master.gain.value=A.muted?0:0.75;}
$('muteBtn').addEventListener('click',toggleMute);

/* ---------- game flow ---------- */
let overTimer=-1,hbT=0,lastSeg=-1,toldShot=false,beepT=0;
{const on=$('tutOn'),off=$('tutOff');let v=true;try{v=localStorage.getItem('nr_tut')!=='0';}catch(e){}
  const set=t=>{C.OPT.tut=t;on.setAttribute('aria-pressed',String(t));off.setAttribute('aria-pressed',String(!t));try{localStorage.setItem('nr_tut',t?'1':'0');}catch(e){}};
  set(v);on.addEventListener('click',()=>set(true));off.addEventListener('click',()=>set(false));}
function start(){startRun(0);}
function retry(ci){$('over').hidden=true;$('hud').hidden=false;C.reset(ci);C.drain();playing=true;onReset();banner(L.segs[S.seg].n,'從檢查點出發');}
function onReset(){cam.py=S.p.y;jet.t=-1;jet.g.visible=false;dayLast=-1;glassM.forEach(m=>m.visible=true);shT=-1;shA.fill(-999);shG.attributes.position.needsUpdate=true;overTimer=-1;cam.look=0;cam.trauma=0;cam.dip=0;cam.dipV=0;hud.pops.textContent='';lastSeg=S.seg;flashV=0;cam.kick=0;if(A.ctx)A.nextT=A.ctx.currentTime+0.05;}
$('startBtn').addEventListener('click',start);
$('cpBtn').addEventListener('click',()=>{if(S.over==='win'){if(RUN.live){if(LIVE.host&&LIVE.open)openMp('mpRoom');}else again();}else retry(S.cp);});
$('rsBtn').addEventListener('click',()=>again());
const fmt=t=>{const m=Math.floor(t/60),s=t%60;return(m?m+':':'')+(m?s.toFixed(1).padStart(4,'0'):s.toFixed(1)+' 秒');};
function showOver(){
  const win=S.over==='win';const R={caught:['被抓到了','差一點！'],grab:['被埋伏撲倒','沒閃過'],shot:['中彈倒地','被打中三槍'],train:['被列車撞到','列車來了'],fall:['摔下去了','太高了'],pit:['掉進施工坑','要貼牆跑'],river:['掉進基隆河','要跳過伸縮縫'],car:['被車撞倒','紅燈別硬闖'],plane:['被飛機載走了','跟著起飛了'],win:['成功逃脫','甩掉了！']}[S.over]||['遊戲結束',''];
  $('ovKick').textContent=R[0];$('ovTitle').textContent=R[1];
  const st=[[fmt(S.runTime),'用時'],[S.style.toLocaleString(),'技巧分'],[S.dodges+' / '+L.amb.filter(a=>a.s0>=L.cps[RUN.cp0].s&&a.s0<=(C.OPT.goal||L.finishS)).length,'閃過埋伏'],[S.bdodges+' / '+S.shots,'閃過子彈'],[S.rolls,'翻滾'],[S.wallruns,'牆跑']];
  if(!win){st.pop();st.unshift([Math.round(Math.max(0,S.p.s-6))+' m','跑了']);}
  const box=$('ovStats');box.textContent='';for(const[v,l]of st){const d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');b.textContent=v;s.textContent=l;d.append(b,s);box.appendChild(d);}
  $('ovNext').textContent=S.over==='plane'?'站上機翼後飛機會開始加速，看到「跳下飛機」就跳，會自動往右邊的塔台跳過去。':S.over==='river'?'橋上人行道有一段伸縮縫在施工，看到黃黑斑馬條就要跳。':S.over==='car'?'紅燈時車會衝過來，看對面的小綠人倒數秒數。追你的人遇到紅燈也會被擋住。':win?(clockStr(clockMin(L.finishS))+' 抵達'+(L.winWhere||'終點')+'。'+(L.winMsg||'')+(S.rides?'你還跳上了列車。':'高架上的列車其實可以從電箱跳上去搭。')+(L.nextMsg||'')+eggSummary()):S.over==='car'?'過馬路請走天橋。':S.over==='train'?'列車從背後開過來時，離開左邊的軌道，或從電箱上跳上車頂。':(S.over==='shot'?(touch?'提示：聽到嗶嗶的瞄準聲後會開槍，看到「側身閃過」就左右快滑。滑鏟或跳也閃得過。':'提示：聽到嗶嗶的瞄準聲後會開槍，看到「側身閃過」就按 Z / X（或連按 ←→）。滑鏟或跳也閃得過。'):S.over==='fall'||S.over==='pit'?'提示：從高處落下前，在空中下滑（或按 ↓）就能翻滾落地。':S.over==='grab'?'提示：埋伏的人撲過來時會慢動作，看提示滑鏟或跳。':'提示：撞牆、重摔都會掉速度，連續做動作能累積心流加速。');
  $('cpBtn').textContent=win?'再跑一次':'從檢查點再來';$('rsBtn').hidden=win;
  ovExtra(win);
  $('hud').hidden=true;$('over').hidden=false;playing=false;showVs();
}
/* ---------- 選關、影子賽跑、直接連線 ---------- */
const Net=window.Net;
const RUN={cp0:0,goal:0,ghost:null,live:false,myT:0};
const REC=new Net.Rec(0.1);
const LIVE={link:null,open:false,host:false,name:'',buf:[],end:null,myEnd:null,sendT:0,cd:0,offer:'',answer:''};
let pendGhost=null,lvlAll=false,roomAll=false,WORLD=false,rivalS=null,mpOn=false;
const segEnd=i=>i+1<L.segs.length?L.segs[i+1].s:L.finishS;
function segIdxOfCp(ci){const i=L.segCp.indexOf(ci);if(i>=0)return i;let g=0;L.segs.forEach((x,k)=>{if(L.cps[ci].s>=x.s)g=k;});return g;}
function routeName(ci,goal){const i=segIdxOfCp(ci);return goal&&goal<L.finishS?L.segs[i].n:(i?L.segs[i].n+' → 終點':'全程');}
function myName(){const v=($('myName').value||'').trim();return v||'玩家';}
function hideOv(){for(const id of['menu','over','lvl','mp'])$(id).hidden=true;}
function showMenu(){hideOv();clearTimeout(LIVE.cd);$('ready').textContent='';$('hud').hidden=true;$('menu').hidden=false;playing=false;RUN.live=false;RUN.ghost=null;$('startBtn').focus({preventScroll:true});}
/* 手機用瀏覽器玩的時候，按開始就全螢幕並鎖定橫向（App 本身已經固定橫向；瀏覽器只有全螢幕時才能鎖方向） */
function goLandscape(){try{if(!touch||/appassets\.androidplatform\.net/.test(location.host)||matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches||window.self!==window.top)return;
  const lock=()=>{try{const p=screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape');if(p&&p.catch)p.catch(()=>{});}catch(e){}};
  const el=document.documentElement;if(!document.fullscreenElement&&el.requestFullscreen){const p=el.requestFullscreen({navigationUI:'hide'});if(p&&p.then)p.then(lock,()=>{});}else lock();}catch(e){}}
function startRun(ci,o){if(!WORLD)return;o=o||{};if(!o.hold)goLandscape();toldShot=false;audioInit();hideOv();clearTimeout(LIVE.cd);$('ready').textContent='';$('hud').hidden=false;
  RUN.cp0=ci;RUN.goal=o.goal||0;RUN.ghost=o.ghost||null;RUN.live=!!o.live;RUN.myT=0;rivalS=null;
  C.OPT.goal=RUN.goal;C.reset(ci,true);C.drain();REC.reset();onReset();
  playing=!o.hold;if(o.hold)return;
  const i=segIdxOfCp(ci);banner(ci?L.segs[i].n:'他們追上來了！',RUN.ghost?'跟 '+(RUN.ghost.name||'朋友')+' 的影子比快':ci?(RUN.goal?'跑完這一段':'一路跑到終點'):'快跑');}
function again(){startRun(RUN.cp0,{goal:RUN.goal,ghost:RUN.ghost});}

/* 影子和對手：半透明的人 + 頭上的名字 */
function mkMate(col){
  const m=new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.5,depthWrite:false,toneMapped:false});
  const r=mkRunner({hood:m,pant:m,trim:m,face:m,eye:m});
  const c=cv(256,64),g=c.getContext('2d'),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false}));
  sp.scale.set(2.6,0.65,1);sp.position.y=2.4;sp.renderOrder=9;r.g.add(sp);
  r.label=t=>{if(r.lt===t)return;r.lt=t;g.clearRect(0,0,256,64);g.font='900 34px "Noto Sans TC",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=8;g.strokeStyle='rgba(8,6,18,.92)';g.strokeText(t,128,33);g.fillStyle=col;g.fillText(t,128,33);tex.needsUpdate=true;};
  r.g.visible=false;r.ph=0;return r;}
const mate=mkMate('#9fe8ff'),foe=mkMate('#ffb347');
function rivalPos(){
  if(RUN.live){const b=LIVE.buf;if(!b.length)return null;const tt=performance.now()-140;let a=b[b.length-1],c=a;
    for(let i=b.length-1;i>0;i--){if(b[i-1].t<=tt){a=b[i-1];c=b[i];break;}}
    if(a===c||tt>=c.t)return c;const u=clamp((tt-a.t)/Math.max(1,c.t-a.t),0,1);if(Math.abs(c.s-a.s)>9)return u<.5?a:c;
    return{s:a.s+(c.s-a.s)*u,x:a.x+(c.x-a.x)*u,y:a.y+(c.y-a.y)*u,f:c.f,o:c.o};}
  if(RUN.ghost)return Net.ghostAt(RUN.ghost,S.runTime);
  return null;}
function updRival(){
  const r=RUN.live?foe:mate;(RUN.live?mate:foe).g.visible=false;
  const p=(RUN.live||RUN.ghost)&&($('hud').hidden===false)?rivalPos():null;rivalS=p;
  if(!p||Math.abs(p.s-S.p.s)>170){r.g.visible=false;r.ps=undefined;return;}
  r.label(RUN.live?(LIVE.name||'對手'):(RUN.ghost.name||'朋友'));
  const ds=r.ps===undefined?0:p.s-r.ps,dx=r.ps===undefined?0:p.x-r.px;r.ps=p.s;r.px=p.x;
  r.g.visible=true;r.g.position.set(p.x,p.y,-p.s);if(Math.abs(ds)>0.004||Math.abs(dx)>0.004)r.g.rotation.y=Math.atan2(dx,-ds);
  r.ph+=Math.min(1,Math.hypot(ds,dx))*1.15;
  if(p.f&1){r.body.rotation.x=1.15;r.body.position.y=0;r.g.position.y=p.y-0.45;r.ll.rotation.x=r.rl.rotation.x=1.3;r.la.rotation.x=r.ra.rotation.x=-0.7;r.la.rotation.z=r.ra.rotation.z=0;}
  else poseRun(r,r.ph,Math.abs(ds)>0.004?1:0.15);}
/* 算距離用最新收到的位置往前推（畫面上的人物會晚 0.14 秒，動作才順） */
function rivalNowS(){if(!RUN.live)return rivalS?rivalS.s:null;const b=LIVE.buf;if(!b.length)return null;const c=b[b.length-1],a=b.length>1?b[b.length-2]:c,dt=Math.max(1,c.t-a.t)/1000,v=Math.abs(c.s-a.s)>9?0:clamp((c.s-a.s)/dt,0,20);return c.s+v*Math.min(0.3,(performance.now()-c.t)/1000);}
function updRivalHUD(){
  const el=$('rival'),on=!!(RUN.live||RUN.ghost)&&!$('hud').hidden;if(el.hidden===on)el.hidden=!on;if(!on)return;
  const nm=RUN.live?(LIVE.name||'對手'):(RUN.ghost.name||'朋友')+' 的影子';let t;
  if(RUN.live&&!LIVE.open)t=nm+' 斷線了';
  else if(RUN.live?LIVE.end!=null:(RUN.ghost&&S.runTime>=RUN.ghost.time))t=nm+' 已到終點';
  else if(!rivalS)t=nm+' 準備中';
  else{const d=(rivalNowS()??rivalS.s)-S.p.s;t=Math.abs(d)<1.5?nm+' 就在旁邊':d>0?nm+' 領先 '+Math.round(d)+' m':nm+' 落後 '+Math.round(-d)+' m';}
  if(el.dataset.t!==t){el.dataset.t=t;$('rivalTxt').textContent=t;}el.classList.toggle('live',!!RUN.live);}

/* 結算畫面 */
function ovExtra(win){
  const i=segIdxOfCp(RUN.cp0),seg=RUN.goal&&RUN.goal<L.finishS;
  if(win&&seg)$('ovNext').textContent=clockStr(clockMin(L.cps[RUN.cp0].s))+' 出發，'+clockStr(clockMin(S.p.s))+' 跑完 '+L.segs[i].n+'。'+(i+1<L.segs.length?'下一段是 '+L.segs[i+1].n+'。':'')+eggSummary();
  $('rsBtn').textContent=RUN.cp0?'從這段起點重來':'從頭開始';
  $('nextBtn').hidden=!(win&&seg&&!RUN.live&&i+1<L.segs.length);
  $('shareBtn').hidden=!win||!(mpOn||RUN.ghost||RUN.live);$('shareTip').hidden=true;$('shareCode').hidden=true;
  const cb=$('cpBtn');cb.disabled=false;
  if(RUN.live){$('rsBtn').hidden=true;if(win){cb.textContent=LIVE.host?'再比一次':'等房主開下一場';cb.disabled=!LIVE.host||!LIVE.open;}$('menuBtn').textContent=LIVE.open?'回房間':'回選單';}
  else $('menuBtn').textContent='回選單';}
function showVs(){
  const el=$('ovVs');if($('over').hidden)return;let t='';
  if(RUN.ghost){const g=RUN.ghost,nm=g.name||'朋友';
    if(S.over==='win'){const d=(Math.round(RUN.myT*10)-Math.round(g.time*10))/10;t='你 '+fmt(RUN.myT)+'，'+nm+' '+fmt(g.time)+'：'+(d===0?'平手！':d<0?'你快了 '+(-d).toFixed(1)+' 秒！':nm+' 快了 '+d.toFixed(1)+' 秒，再試一次？');}
    else if(rivalS){const d=rivalS.s-S.p.s;t=nm+' 的影子'+(d>=0?'在你前面 '+Math.round(d)+' m。':'在你後面 '+Math.round(-d)+' m。');}}
  else if(RUN.live){const nm=LIVE.name||'對手';
    if(S.over==='win'){if(LIVE.end==null)t=LIVE.open?'你先到了！等 '+nm+' 跑完…':'你到終點了，'+nm+' 斷線了。';else{const d=(Math.round(RUN.myT*10)-Math.round(LIVE.end*10))/10;t='你 '+fmt(RUN.myT)+'，'+nm+' '+fmt(LIVE.end)+'：'+(d===0?'平手！':d<0?'你贏了！快 '+(-d).toFixed(1)+' 秒':nm+' 贏了，快 '+d.toFixed(1)+' 秒。');}}
    else t=LIVE.end!=null?nm+' 已經到終點了，還是可以跑完。':rivalS?((rivalNowS()??rivalS.s)>S.p.s?nm+' 領先你 '+Math.round((rivalNowS()??rivalS.s)-S.p.s)+' m，快追！':'你還領先 '+nm+' '+Math.round(S.p.s-(rivalNowS()??rivalS.s))+' m。'):'';}
  el.textContent=t;el.hidden=!t;}

/* 直接連線 */
function liveSend(m){if(LIVE.link)LIVE.link.send(m);}
function liveTick(){if(!RUN.live||!LIVE.open||$('hud').hidden)return;const n=performance.now();if(n-LIVE.sendT<80)return;LIVE.sendT=n;
  liveSend({t:'p',s:+S.p.s.toFixed(2),x:+S.p.x.toFixed(2),y:+S.p.y.toFixed(2),f:(S.slideT>0||S.rollT>0)?1:0,o:S.over?1:0});}
function liveCountdown(seg,all){
  seg=clamp(seg|0,0,L.segs.length-1);LIVE.end=null;LIVE.myEnd=null;LIVE.buf=[];
  startRun(L.segCp[seg],{goal:all?0:segEnd(seg),live:true,hold:true});
  const el=$('ready');let n=3;
  const step=()=>{if(!RUN.live)return;if(n>0){el.textContent=String(n);sfx.beep();n--;LIVE.cd=setTimeout(step,1000);}
    else{el.textContent='';playing=true;sfx.cp();banner('跑！',L.segs[seg].n+(all?' → 終點':'')+'，跟 '+(LIVE.name||'對手')+' 比');}};
  step();}
function onLive(m){
  switch(m.t){
    case'hi':LIVE.name=String(m.n||'對手').slice(0,12);roomUI();break;
    case'p':if(typeof m.s==='number'&&isFinite(m.s)){LIVE.buf.push({t:performance.now(),s:m.s,x:+m.x||0,y:+m.y||0,f:m.f|0,o:m.o|0});if(LIVE.buf.length>14)LIVE.buf.shift();}break;
    case'go':if(!LIVE.host)liveCountdown(m.seg,!!m.all);break;
    case'end':if(!RUN.live)break;LIVE.end=+m.r||0;if(playing&&!S.over)banner((LIVE.name||'對手')+' 到終點了',fmt(LIVE.end));showVs();break;
    case'bye':if(LIVE.link)LIVE.link.close();break;}}
function newLink(host){
  if(LIVE.link)LIVE.link.close();const k=new Net.Link();LIVE.link=k;LIVE.host=host;LIVE.open=false;LIVE.name='';
  k.on('open',()=>{if(LIVE.link!==k)return;LIVE.open=true;k.send({t:'hi',n:myName(),v:1});sfx.chime();openMp('mpRoom');});
  k.on('msg',m=>{if(LIVE.link===k)onLive(m);});
  k.on('close',()=>{if(LIVE.link!==k)return;LIVE.open=false;if(RUN.live&&playing)banner((LIVE.name||'對手')+' 斷線了','你可以繼續跑完');roomUI();showVs();ovExtraLive();});
  k.on('fail',()=>{if(LIVE.link!==k||LIVE.open)return;setSt(host?'hostSt':'joinSt','連不上。兩支手機連同一個 Wi-Fi，按「取消」再重來一次（用行動網路常常連不上）。');});
  return k;}
function ovExtraLive(){if(!$('over').hidden&&RUN.live)ovExtra(S.over==='win');}
function leaveRoom(){liveSend({t:'bye'});const k=LIVE.link;LIVE.link=null;LIVE.open=false;if(k)k.close();RUN.live=false;}
function roomUI(){
  if($('mp').hidden)return;
  if(!$('mpRoom').hidden){if(!LIVE.open){$('roomSt').textContent='已斷線。按「離開房間」再重新建立。';$('roomHost').hidden=true;$('roomWait').hidden=true;return;}
    $('roomSt').textContent='已連線：'+(LIVE.name||'對手');$('roomHost').hidden=!LIVE.host;$('roomWait').hidden=LIVE.host;}}

/* 畫面切換 */
function setSt(id,t){const e=$(id);if(e)e.textContent=t||'';}
function mpShow(sec){for(const id of['mpHome','mpHost','mpJoin','mpRoom'])$(id).hidden=id!==sec;}
function openMp(sec){hideOv();$('hud').hidden=true;playing=false;$('mp').hidden=false;$('mp').scrollTop=0;mpShow(sec||(LIVE.open?'mpRoom':'mpHome'));roomUI();ghostInfo();}
function qrPx(){return Math.round(Math.min(innerHeight*0.64,innerWidth*0.78,340)*Math.min(3,devicePixelRatio||1));}
async function shareTo(pr,id){const r=await pr;setSt(id,r==='copied'?'已複製，貼到 LINE 傳給朋友。':r==='fail'?'沒辦法自動分享，請長按代碼自己複製。':'');return r;}
function setTog(a,b,v){$(a).setAttribute('aria-pressed',String(!v));$(b).setAttribute('aria-pressed',String(v));}
function ghostInfo(){const box=$('ghostInfo');if(!pendGhost){box.hidden=true;return;}const g=pendGhost;$('ghostTxt').textContent=(g.name||'朋友')+' 的影子：'+routeName(g.ci,g.goalS)+'，'+fmt(g.time);box.hidden=false;}
async function loadGhost(text){
  const f=Net.findCode(text);if(!f||f.kind!=='G'){setSt('ghostSt','找不到影子代碼，請貼上朋友傳來的整段連結。');return false;}
  try{const g=await Net.decodeGhost(f.code);if(g.lv!==Math.round(L.finishS))throw new Error('old');let ci=0,bd=1e9;L.cps.forEach((c,k)=>{const d=Math.abs(c.s-g.s0);if(d<bd){bd=d;ci=k;}});
    g.ci=ci;g.goalS=g.goal>=L.finishS-1?0:g.goal;pendGhost=g;ghostInfo();setSt('ghostSt','');$('ghostPaste').value='';requestAnimationFrame(()=>{$('ghostInfo').scrollIntoView({block:'center'});$('ghostGo').focus({preventScroll:true});});return true;}
  catch(e){setSt('ghostSt',e&&e.message==='nozip'?'這個瀏覽器讀不了影子，請用 Chrome 打開。':e&&e.message==='old'?'這個影子是舊版遊戲錄的，路線已經改過了。請朋友更新遊戲以後再跑一次、重新傳給你。':'代碼不完整，請重新複製朋友傳來的整段連結。');return false;}}
async function doJoin(text){
  const f=Net.findCode(text);if(!f||f.kind!=='O'){setSt('joinSt','找不到房間代碼，請貼上房主傳來的整段連結。');return;}
  if(!Net.Link.supported){setSt('joinSt','這個瀏覽器不能直接連線，請用 Chrome 打開。');return;}
  const k=newLink(false);$('joinOut').hidden=true;setSt('joinSt','產生回傳代碼中…');
  try{const a=await k.join(f.code);if(LIVE.link!==k)return;LIVE.answer=a;Net.QR.draw($('joinQR'),a,qrPx());$('joinOut').hidden=false;setSt('joinSt','把回傳代碼傳給房主，房主貼上後就會自動連線。');}
  catch(e){if(LIVE.link===k)setSt('joinSt','房間代碼壞掉或過期了，請房主重新建立房間。');}}
function scanInto(cb,stId){const box=$('scan'),v=$('scanV');box.hidden=false;Net.Scan.start(v,t=>{box.hidden=true;cb(t);}).catch(()=>{Net.Scan.stop(v);box.hidden=true;setSt(stId,'沒辦法打開相機，請改用貼上的方式。');});}
function readHash(){
  let h='';try{h=decodeURIComponent(location.hash||'');}catch(e){h=location.hash||'';}
  const f=Net.findCode(h);if(!f)return;try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  if(playing)return;
  if(f.kind==='G'){openMp('mpHome');loadGhost(f.code);}
  else if(f.kind==='O'){openMp('mpJoin');$('offPaste').value=f.code;doJoin(f.code);}}
function initPlay(){
  /* 選關 */
  try{lvlAll=localStorage.getItem('nr_lvlAll')==='1';}catch(e){}
  setTog('lgSeg','lgAll',lvlAll);
  $('lgSeg').addEventListener('click',()=>{lvlAll=false;setTog('lgSeg','lgAll',false);try{localStorage.setItem('nr_lvlAll','0');}catch(e){}});
  $('lgAll').addEventListener('click',()=>{lvlAll=true;setTog('lgSeg','lgAll',true);try{localStorage.setItem('nr_lvlAll','1');}catch(e){}});
  const grid=$('lvlGrid'),sel=$('roomSeg');
  L.segs.forEach((g,i)=>{const t0=clockStr(clockMin(L.cps[L.segCp[i]].s));
    const b=document.createElement('button');b.className='lvlBtn';const bt=document.createElement('b');bt.textContent=g.n;const sp=document.createElement('span');sp.textContent=t0+' 出發・'+g.sub;b.append(bt,sp);
    b.addEventListener('click',()=>startRun(L.segCp[i],{goal:lvlAll?0:segEnd(i)}));grid.appendChild(b);
    const o=document.createElement('option');o.value=String(i);o.textContent=g.n+'（'+t0+'）';sel.appendChild(o);});
  $('lvlBtn').addEventListener('click',()=>{hideOv();$('lvl').hidden=false;$('lvl').scrollTop=0;grid.firstChild&&grid.firstChild.focus({preventScroll:true});});
  $('lvlBack').addEventListener('click',showMenu);
  /* 結算畫面按鈕 */
  $('menuBtn').addEventListener('click',()=>{if(RUN.live&&LIVE.open)openMp('mpRoom');else showMenu();});
  $('nextBtn').addEventListener('click',()=>{const i=segIdxOfCp(RUN.cp0)+1;if(i<L.segs.length)startRun(L.segCp[i],{goal:segEnd(i)});});
  $('shareBtn').addEventListener('click',async()=>{const btn=$('shareBtn');btn.disabled=true;
    try{const code=await Net.encodeGhost({name:myName(),lv:Math.round(L.finishS),s0:L.cps[RUN.cp0].s,goal:RUN.goal||L.finishS,time:RUN.myT,dt:REC.dt,pts:REC.pts});
      const url=Net.siteBase()+'#g='+code,txt='我在狂奔臺北跑 '+routeName(RUN.cp0,RUN.goal)+' 用了 '+fmt(RUN.myT)+'，打開連結跟我的影子比快！';
      const r=await Net.share(txt,url),tip=$('shareTip');
      if(r==='copied'){tip.textContent='已複製連結，貼到 LINE 傳給朋友。';tip.hidden=false;}
      else if(r==='fail'){tip.textContent='沒辦法自動分享，長按下面的連結全選複製：';tip.hidden=false;const sc=$('shareCode');sc.value=url;sc.hidden=false;}
    }catch(e){const tip=$('shareTip');tip.textContent='做影子的時候出錯了，再按一次試試。';tip.hidden=false;}finally{btn.disabled=false;}});
  /* 一起玩 */
  const nm=$('myName');try{nm.value=localStorage.getItem('nr_name')||'';}catch(e){}
  nm.addEventListener('input',()=>{try{localStorage.setItem('nr_name',nm.value.trim());}catch(e){}});
  $('mpBtn').addEventListener('click',()=>openMp());
  /* 一起玩藏在密碼後面：選單最下面的空白框打對密碼才會出現（只存雜湊，看程式碼看不到密碼）。朋友收到的連結還是可以直接進來 */
  const cyrb53=str=>{let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<str.length;i++){const ch=str.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677);}h1=Math.imul(h1^(h1>>>16),2246822507);h1^=Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507);h2^=Math.imul(h1^(h1>>>13),3266489909);return 4294967296*(2097151&h2)+(h1>>>0);};
  try{mpOn=localStorage.getItem('nr_mp')==='1';}catch(e){}$('mpBtn').hidden=!mpOn;
  $('secret').addEventListener('input',()=>{const el=$('secret');if(cyrb53(el.value.replace(/\s+/g,''))!==4742986042647958)return;mpOn=true;try{localStorage.setItem('nr_mp','1');}catch(e){}el.value='';el.blur();$('mpBtn').hidden=false;$('mpBtn').focus({preventScroll:true});sfx.chime();});
  $('mpBack').addEventListener('click',showMenu);
  $('ghostLoad').addEventListener('click',()=>loadGhost($('ghostPaste').value));
  $('ghostPaste').addEventListener('paste',()=>setTimeout(()=>loadGhost($('ghostPaste').value),0));
  $('ghostGo').addEventListener('click',()=>{const g=pendGhost;if(g){if(LIVE.open)leaveRoom();startRun(g.ci,{goal:g.goalS,ghost:g});}});
  $('hostBtn').addEventListener('click',async()=>{
    if(!Net.Link.supported){setSt('mpSt','這個瀏覽器不能直接連線，請用 Chrome 打開。');return;}
    mpShow('mpHost');$('hostShare').disabled=$('hostCopy').disabled=true;$('ansPaste').value='';const cvs=$('hostQR');cvs.width=cvs.height=1;setSt('hostSt','準備房間中…');
    const k=newLink(true);
    try{const code=await k.host();if(LIVE.link!==k)return;LIVE.offer=code;Net.QR.draw(cvs,Net.siteBase()+'#j='+code,qrPx());$('hostShare').disabled=$('hostCopy').disabled=false;setSt('hostSt','');}
    catch(e){if(LIVE.link===k)setSt('hostSt','建立房間失敗，請再按一次「取消」重來。');}});
  $('hostShare').addEventListener('click',()=>shareTo(Net.share('來跟我比狂奔臺北！打開連結加入我的房間，再把畫面上的回傳代碼傳回給我。',Net.siteBase()+'#j='+LIVE.offer),'hostSt'));
  $('hostCopy').addEventListener('click',async()=>setSt('hostSt',(await Net.copy(Net.siteBase()+'#j='+LIVE.offer))?'已複製連結，貼到 LINE 傳給朋友。':'複製失敗。'));
  $('ansGo').addEventListener('click',async()=>{const f=Net.findCode($('ansPaste').value);
    if(!f||f.kind!=='A'){setSt('hostSt',f&&f.kind==='O'?'這是你自己的房間代碼。請貼上朋友「傳回來」的那一段。':'找不到回傳代碼，請貼上朋友傳回來的整段文字。');return;}
    if(!LIVE.link){setSt('hostSt','房間已關閉，請按「取消」重新建立。');return;}
    try{setSt('hostSt','連線中…');await LIVE.link.accept(f.code);}catch(e){setSt('hostSt','這段代碼不是這個房間的，或已經用過了。請朋友重新打開你的連結。');}});
  $('ansPaste').addEventListener('paste',()=>setTimeout(()=>{if(Net.findCode($('ansPaste').value))$('ansGo').click();},0));
  $('hostCancel').addEventListener('click',()=>{leaveRoom();setSt('hostSt','');mpShow('mpHome');});
  $('joinBtn').addEventListener('click',()=>{if(!Net.Link.supported){setSt('mpSt','這個瀏覽器不能直接連線，請用 Chrome 打開。');return;}mpShow('mpJoin');$('joinOut').hidden=true;setSt('joinSt','');$('offPaste').focus({preventScroll:true});});
  $('offGo').addEventListener('click',()=>doJoin($('offPaste').value));
  $('offPaste').addEventListener('paste',()=>setTimeout(()=>{if(Net.findCode($('offPaste').value))doJoin($('offPaste').value);},0));
  $('joinShare').addEventListener('click',()=>shareTo(Net.share('狂奔臺北回傳代碼（請貼到房主的畫面）：\n'+LIVE.answer),'joinSt'));
  $('joinCopy').addEventListener('click',async()=>setSt('joinSt',(await Net.copy(LIVE.answer))?'已複製，貼到 LINE 傳給房主。':'複製失敗。'));
  $('joinCancel').addEventListener('click',()=>{leaveRoom();setSt('joinSt','');mpShow('mpHome');});
  $('leaveBtn').addEventListener('click',()=>{leaveRoom();mpShow('mpHome');});
  setTog('rgSeg','rgAll',false);
  $('rgSeg').addEventListener('click',()=>{roomAll=false;setTog('rgSeg','rgAll',false);});
  $('rgAll').addEventListener('click',()=>{roomAll=true;setTog('rgSeg','rgAll',true);});
  $('roomGo').addEventListener('click',()=>{if(!LIVE.open)return;const seg=+$('roomSeg').value||0;liveSend({t:'go',seg,all:roomAll});liveCountdown(seg,roomAll);});
  Net.Scan.ok().then(v=>{$('ansScan').hidden=!v;$('offScan').hidden=!v;});
  $('ansScan').addEventListener('click',()=>scanInto(t=>{$('ansPaste').value=t;$('ansGo').click();},'hostSt'));
  $('offScan').addEventListener('click',()=>scanInto(t=>{$('offPaste').value=t;doJoin(t);},'joinSt'));
  $('scanX').addEventListener('click',()=>{Net.Scan.stop($('scanV'));$('scan').hidden=true;});
  addEventListener('hashchange',readHash);
  readHash();}

function handleEvents(){
  for(const e of C.drain()){
    switch(e.t){
      case'jump':sfx.jump();break;
      case'land':sfx.land(e.d);cam.dipV-=Math.min(2.2,e.d*0.12);break;
      case'hard':sfx.bonk();cam.dipV-=3.2;cam.trauma=Math.min(1,cam.trauma+0.65);pop('重摔！','掉速',true);break;
      case'roll':sfx.roll();break;
      case'planeGo':sfx.jet();pop('跳上飛機！','抓穩');break;
      case'liftoff':sfx.jet();break;
      case'hop':sfx.whoosh();cam.trauma=Math.min(1,cam.trauma+0.3);break;
      case'chuteGet':sfx.egg();pop('拿到降落傘！','背好');break;
      case'liftGo':sfx.ding();pop('電梯門關上了','鬼追不上了');break;
      case'liftEnd':sfx.ding();break;
      case'sky':sfx.whoosh();cam.trauma=Math.min(1,cam.trauma+0.4);break;
      case'chute':sfx.chute();cam.dipV+=2.2;cam.trauma=Math.min(1,cam.trauma+0.35);break;
      case'landChute':sfx.land(8);break;
      case'scrape':pop('轉彎太快！','擦到牆了，靠內側跑',true);sfx.land(3);break;
      case'slide':sfx.slide();break;
      case'vault':case'mantle':case'climb':sfx.grab();break;
      case'wallrun':sfx.wall();break;
      case'walljump':sfx.whoosh();break;
      case'bonk':sfx.bonk();cam.trauma=Math.min(1,cam.trauma+0.6);pop(e.d==='sign'?'撞到招牌！':'撞牆！','掉速',true);break;
      case'npc':sfx.land(8);cam.trauma=Math.min(1,cam.trauma+0.35);pop('撞到路人','減速',true);break;
      case'style':if(e.d.p>=140||e.d.combo>=4||/彩蛋/.test(e.d.label))pop(e.d.label,'+'+e.d.p+(e.d.combo>1?'  x'+e.d.combo:''));break;
      case'ambush':break;
      case'lunge':sfx.lunge();cam.trauma=Math.min(1,cam.trauma+0.2);break;
      case'dodge':sfx.dodge();flashV=0.35;break;
      case'cp':sfx.cp();pop('檢查點','已存');break;
      case'seg':if(S.seg!==lastSeg){lastSeg=S.seg;banner(L.segs[S.seg].n,L.segs[S.seg].sub);}break;
      case'aim':beepT=0;if(!toldShot){toldShot=true;banner('背後有人開槍！',touch?'看到提示就左右快滑側身閃過':'看到提示按 Z / X 側身閃過');}break;
      case'fire':sfx.gun();{const c=C.sample(S.ch[0].d);flashAt(fxMuzzle,c.x,c.y+1.4,c.s,1);}break;
      case'bdodge':sfx.whiz(Math.sign(e.d.x-S.p.x)||1);flashV=Math.max(flashV,0.18);break;
      case'hit':sfx.hit();flashV=0.55;flashRed=0.6;cam.trauma=Math.min(1,cam.trauma+0.8);cam.dipV-=2.5;pop('中彈！','體力 -1',true);break;
      case'spark':sfx.spark();flashAt(fxSpark,e.d.x,e.d.y,e.d.s,1);break;
      case'dash':sfx.dash();cam.kick=e.d;break;
      case'train':sfx.horn();banner('列車進站！','從背後的左側軌道開過來');break;
      case'trainStop':sfx.brake();break;
      case'board':sfx.land(10);cam.dipV-=1.5;break;
      case'zip':sfx.grab();sfx.zip();cam.dipV-=1.2;break;
      case'zipEnd':sfx.whoosh();break;
      case'die':sfx.die();overTimer=e.d==='fall'||e.d==='pit'?1.2:1.0;cam.trauma=1;flashV=e.d==='fall'||e.d==='pit'?0:0.6;break;
      case'glass':breakGlass(e.d);if(e.d.kind==='door'){sfx.bang();pop('撞開後門！','+250');}else{sfx.glass();pop('破窗而入！','+250');}cam.trauma=Math.min(1,cam.trauma+0.5);break;
      case'carHit':sfx.bonk();sfx.horn();flashV=0.5;flashRed=0.5;cam.trauma=Math.min(1,cam.trauma+0.8);pop(e.d==='scooter'?'被機車擦撞！':'被車撞到！','體力 -1',true);break;
      case'chBlock':pop('鬼被紅燈擋住了！','');break;
      case'egg':sfx.egg();eggSaved[e.d.id]=1;try{localStorage.setItem('nr_eggs',JSON.stringify(eggSaved));}catch(er){}eggTip();pop('找到彩蛋！',e.d.name);break;
      case'win':{sfx.win();overTimer=2.2;RUN.myT=S.runTime;if(RUN.live){LIVE.myEnd=S.runTime;liveSend({t:'end',r:+S.runTime.toFixed(2)});}
        if(C.OPT.goal&&C.OPT.goal<L.finishS)banner('跑完 '+L.segs[segIdxOfCp(RUN.cp0)].n+'！',clockStr(clockMin(S.p.s))+' 抵達');else banner(L.winT||'逃脫成功！',(L.winSub||'')+'　凌晨 '+clockStr(clockMin(L.finishS)));break;}
    }
  }
}

/* ---------- camera & arms ---------- */
const cam={py:0,eye:1.62,bob:0,dip:0,dipV:0,trauma:0,tilt:0,look:0,fov:70,pOff:0,idle:0,kick:0};
function updateCamera(dt){
  const P=S.p,live=playing&&!S.over,low=S.slideT>0||S.rollT>0;
  cam.eye+=((low?0.82:1.62)-cam.eye)*Math.min(1,dt*14);
  const grounded=S.mode==='ground'&&!low&&live,sp=S.speed||0;
  if(grounded){const pv=cam.bob;cam.bob+=dt*S.ts*sp*1.02;if(Math.floor(cam.bob/Math.PI)!==Math.floor(pv/Math.PI))sfx.step(sp);}
  const ba=grounded?Math.min(1,sp/9):0,by=(Math.abs(Math.sin(cam.bob))*0.075-0.037)*ba,bx=Math.cos(cam.bob)*0.035*ba;
  cam.dipV+=(-cam.dip*170-cam.dipV*15)*dt;cam.dip+=cam.dipV*dt;cam.dip=clamp(cam.dip,-0.6,0.3);
  cam.trauma=Math.max(0,cam.trauma-dt*1.5);const tr=cam.trauma*cam.trauma,rn=()=>Math.random()-.5;
  cam.kick*=Math.exp(-dt*7);let tilt=-S.v.x*0.012-cam.kick*0.2;if(S.mode==='wall'&&S.wall)tilt+=S.wall.side*0.2;
  cam.tilt+=(tilt-cam.tilt)*Math.min(1,dt*8);
  let po=-0.035;if(S.mode==='sky')po=S.sk&&S.sk.open?0.15:-0.62;else if(S.mode==='zip')po=-0.12;else if(S.mode==='climb')po=0.5;else if(S.mode==='vault')po=-0.2;else if(S.slideT>0)po=-0.07;
  if(S.over==='fall'||S.over==='pit')po=-0.9;
  cam.pOff+=(po-cam.pOff)*Math.min(1,dt*(S.mode==='sky'?2.5:7));
  let pitch=cam.pOff+cam.dip*0.5;
  if(S.rollT>0&&live){const k=clamp(1-S.rollT/K.ROLL_T,0,1);pitch-=Math.PI*2*ease(k);}
  const endV=L.lifts&&S.p.y>200&&S.p.s>L.finishS-30&&!S.lk;const lt=(lookHeld&&live)||S.over==='caught'||endV?Math.PI:0;cam.look+=(lt-cam.look)*Math.min(1,dt*9);
  if(!playing&&!S.over){cam.idle+=dt;}
  const sway=!playing&&!S.over?Math.sin(cam.idle*0.3)*0.25:0;
  if(S.mode==='ground'&&Math.abs(P.y-cam.py)<0.75)cam.py+=(P.y-cam.py)*Math.min(1,dt*16);else cam.py=P.y;
  camera.position.set(P.x+bx+rn()*tr*0.25,cam.py+cam.eye+by+cam.dip*0.4+rn()*tr*0.25,-P.s);
  {let ct=0,cp=0;const T1=L.t101;if(T1&&typeof endV!=='undefined'&&endV){const q=BEND?BEND.local(T1.x,T1.s):[T1.x,T1.s],dx=q[0]-P.x,dz=P.s-q[1];let a=Math.atan2(-dx,-dz)-Math.PI;a=Math.atan2(Math.sin(a),Math.cos(a));ct=clamp(a,-1.3,1.3);cp=-0.08;}
    else if(live&&T1&&L.lifts&&P.s>T1.s-150&&P.s<T1.s-31&&P.y<5){const k=Math.min(1,(P.s-(T1.s-150))/30)*Math.min(1,(T1.s-31-P.s)/9),dx=T1.x-P.x,dz=P.s-T1.s;ct=clamp(Math.atan2(-dx,-dz),-1.35,1.35)*k*0.5;cp=Math.min(0.6,Math.atan2(260,Math.hypot(dx,dz)))*k;}
    else if(live&&T1&&!L.lifts&&P.s>L.midS-75&&P.s<L.midS+45){const k=Math.min(1,(P.s-(L.midS-75))/30)*Math.min(1,(L.midS+45-P.s)/25),dx=T1.x-P.x,dz=P.s-T1.s;ct=clamp(Math.atan2(-dx,-dz),-1.35,1.35)*k;cp=Math.min(0.72,Math.atan2(150,Math.hypot(dx,dz)))*k;}cam.cine=(cam.cine||0)+(ct-(cam.cine||0))*Math.min(1,dt*2.6);cam.cineP=(cam.cineP||0)+(cp-(cam.cineP||0))*Math.min(1,dt*2.6);pitch+=cam.cineP;}
  camera.rotation.set(pitch+rn()*tr*0.05,cam.look+sway+cam.cine,cam.tilt+rn()*tr*0.08);
  if(BEND)BEND.setCam(camera.position.x,-camera.position.z);
  const asp=innerWidth/Math.max(1,innerHeight);
  const hf=88+Math.max(0,sp-K.RUN_BASE)*2.6*(live?1:0)+(S.slideT>0?6:0)-(1-S.ts)*14+Math.abs(cam.kick)*7;
  const vf=clamp(2*Math.atan(Math.tan(hf*Math.PI/360)/asp)*180/Math.PI,55,106);
  cam.fov+=(vf-cam.fov)*Math.min(1,dt*6);camera.fov=cam.fov;camera.aspect=asp;camera.updateProjectionMatrix();
  armCam.aspect=asp;armCam.updateProjectionMatrix();
  /* arms */
  const ax=Math.min(0.2,Math.tan(35*Math.PI/180)*asp*0.42*0.55),ph=cam.bob,show=live&&!(S.rollT>0);
  arms.forEach((a,i)=>{const sd=i?1:-1;a.g.visible=show||(!playing&&!S.over);
    let x=sd*ax,y=-0.3,z=-0.42,rx=0.1,rz=0;
    if(grounded){const sw=Math.sin(ph+(i?Math.PI:0));z+=sw*0.12;y+=Math.max(0,sw)*0.05-0.02;rx+=sw*0.25;}
    if(S.mode==='air'){y+=0.06;z-=0.04;rx+=0.25;}
    if(S.mode==='wall'&&S.wall){if(sd===S.wall.side){x=sd*(ax+0.12);y=-0.08;z=-0.42;rz=-sd*0.6;}else{y=-0.24;z=-0.3;}}
    if(S.mode==='vault'||S.mode==='climb'&&S.ck&&S.ck.ph===1){x=sd*ax*0.7;y=-0.33;z=-0.5;rx=-0.5;}
    if(S.mode==='zip'){x=sd*0.08;y=0.33;z=-0.5;rx=0.9;rz=-sd*0.12;}
    if(S.mode==='sky'){if(S.sk&&S.sk.open){x=sd*0.36;y=0.0+Math.sin(S.time*3+i)*0.02;z=-0.46;rx=0.55;rz=-sd*0.12;}else{x=sd*0.55;y=-0.05+Math.sin(S.time*9+i*2)*0.03;z=-0.34;rx=0.5;rz=-sd*0.9;}}
    if(S.mode==='lift'){x=sd*ax*0.9;y=-0.36;z=-0.3;rx=0;}
    if(S.mode==='climb'&&S.ck&&S.ck.ph===0){x=sd*ax*0.8;y=0.02+Math.sin(S.time*20+i*3)*0.06;z=-0.45;rx=0.9;}
    if(S.slideT>0){if(i){x=sd*ax*0.6;y=-0.2;z=-0.48;rx=0.2;}else{y=-0.42;z=-0.25;}}
    if(S.alert==='slide'||S.alert==='jump'||S.alert==='dash'){y+=0.04;}
    x-=cam.kick*0.07;
    a.g.position.x+=(x-a.g.position.x)*Math.min(1,dt*16);a.g.position.y+=(y-a.g.position.y)*Math.min(1,dt*16);a.g.position.z+=(z-a.g.position.z)*Math.min(1,dt*16);
    a.g.rotation.x+=(rx-a.g.rotation.x)*Math.min(1,dt*14);a.g.rotation.z+=(rz-a.g.rotation.z)*Math.min(1,dt*14);});
}

/* ---------- world animation ---------- */
const lightAnchors=[...L.lights].sort((a,b)=>a.s-b.s);const _c=new THREE.Color();
function updateWorld(dt,t){
  const P=S.p;
  /* light pool: 5 nearest anchors ahead */
  let i0=lightAnchors.findIndex(a=>a.s>P.s-8);if(i0<0)i0=lightAnchors.length;
  pool.forEach((l,k)=>{const a=lightAnchors[i0+k];if(a){if(BEND){const q=BEND.local(a.x,a.s);l.position.set(q[0],a.y,-q[1]);}else l.position.set(a.x,a.y,-a.s);l.color.set(a.c);l.intensity=38;}else l.intensity=0;});
  /* chasers */
  chR.forEach((r,i)=>{const d=S.ch[i].d,p=C.sample(d);r.g.position.set(p.x,p.y,-p.s);r.g.rotation.y=Math.atan2(p.dx,-p.ds);
    const ph=d*1.15;poseRun(r,ph);if(S.over==='caught'&&i===0){r.la.rotation.x=r.ra.rotation.x=-1.4;r.body.rotation.x=0.5;}});
  /* ambushers */
  L.amb.forEach((a,i)=>{const r=amR[i];r.g.position.set(a.x,a.y,-a.s);r.g.rotation.set(0,0,0);r.body.rotation.set(0,0,0);r.body.position.y=0;
    if(a.state==='idle'){r.la.rotation.x=r.ra.rotation.x=-0.3;r.ll.rotation.x=r.rl.rotation.x=0;r.la.rotation.z=-0.35;r.ra.rotation.z=0.35;r.body.rotation.x=0.15;r.head.rotation.y=Math.sin(t*1.3+i)*0.3;}
    else if(a.state==='charge')poseRun(r,t*11+i);
    else if(a.state==='lunge'||a.state==='got'){if(a.type==='grab'){r.body.rotation.x=0.85;r.la.rotation.x=r.ra.rotation.x=-1.5;r.la.rotation.z=-0.25;r.ra.rotation.z=0.25;r.ll.rotation.x=0.6;r.rl.rotation.x=-0.5;}
      else{r.g.position.y=a.y-0.35;r.body.rotation.x=1.35;r.la.rotation.x=r.ra.rotation.x=-2.7;r.ll.rotation.x=r.rl.rotation.x=0.4;}}
    else if(a.state==='down'){const k=Math.min(1,a.t*4);r.body.rotation.x=1.45*k;r.g.position.y=a.y+0.22*k;r.la.rotation.x=r.ra.rotation.x=-2.8;r.ll.rotation.x=r.rl.rotation.x=0;}
    r.g.visible=Math.abs(a.s-P.s)<140;});
  updNPC(t);
  updTrain();updEyes();
  {const rp=roadPts.p,mid=r=>(r.s0+r.s1)/2,R0=L.roadS2&&Math.abs(S.p.s-mid(L.roadS2))<Math.abs(S.p.s-mid(L.roadS))?L.roadS2:L.roadS,LN=R0.lanes||[-6.6,-3.4,3.4,6.6];for(let m=0;m<roadPts.n;m++){const dir=m%2?1:-1,lane=LN[m%4],L2=R0.s1-R0.s0,s=R0.s0+(((t*(10+m%5)*dir+m*37)%L2)+L2)%L2;rp[m*3]=lane;rp[m*3+1]=0.7;rp[m*3+2]=-s;}roadPts.g.attributes.position.needsUpdate=true;}
  for(let i=0;i<steamN;i++){const src=L.steam[i%L.steam.length];steamT[i]+=dt*0.35;if(steamT[i]>1)steamT[i]-=1;const k=steamT[i];steamA[i*3]=src.x+Math.sin(i*7.1+k*5)*0.18*k;steamA[i*3+1]=src.y+k*1.6;steamA[i*3+2]=-(src.s+Math.cos(i*3.3)*0.15);}steamG.attributes.position.needsUpdate=true;
  /* traffic */
  const cp=carPts.p;let j=0;L.streets.forEach((s,k)=>{for(let m=0;m<6;m++){const dir=m%2?1:-1,x=((t*(9+m)+m*31+k*17)%90)-45;cp[j*3]=x*dir;cp[j*3+1]=0.7;cp[j*3+2]=-(s+(dir>0?1.5:-1.5));j++;}});carPts.g.attributes.position.needsUpdate=true;
  /* rain */
  const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z,rp=rainP;skyGroup.position.set(cx,0,cz);
  for(let k=0;k<RN;k++){const d=drops[k];d[1]-=24*dt*(S.ts||1);d[0]+=1.5*dt;if(d[1]<-9)d[1]+=22;
    const x=((d[0]-cx+16)%32+32)%32-16+cx,z=((d[2]-cz+20)%40+40)%40-20+cz,y=cy+d[1],o=k*6;
    rp[o]=x;rp[o+1]=y;rp[o+2]=z;rp[o+3]=x-0.04;rp[o+4]=y+0.75;rp[o+5]=z;}
  rainG.attributes.position.needsUpdate=true;
  {const P=S.p,Pu=C.u(P.s),inSt=S.mode==='lift'||(P.s>4484&&P.s<4776&&P.y<4)||(L.lifts&&P.s>L.lifts[0].s0-31.5&&P.s<L.lifts[0].s1&&P.y<8)||(L.lifts&&P.s>L.lifts[0].s0&&P.s<L.lifts[0].s0+14.5&&P.y>365&&P.y<377.5)||(Pu>546&&Pu<630&&P.y>5.5)||(Pu>770&&Pu<812&&P.y>9.5&&P.y<14)||(Pu>1862&&Pu<1912&&P.y>9.5)||(Pu>2236&&Pu<2290&&P.y>9.5)||(Pu>3550&&Pu<3710&&P.y>5)||(Pu>3040&&Pu<3066&&P.y<5)||(Pu>2326&&Pu<2544&&P.y<-0.5)||(Pu>2540&&Pu<2558&&P.y<6)||(Pu>2655&&Pu<2685&&P.y>10)||(Pu>1716&&Pu<1752&&P.y<3);rain.visible=!inSt&&rain.material.opacity>0.01;}
}

/* ---------- HUD & FX ---------- */
const fx=$('fx'),fg=fx.getContext('2d');
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);fx.width=w;fx.height=h;
  $('orient').textContent=touch&&h>w?'建議把手機橫放，視野更寬。':'';}
addEventListener('resize',resize);resize();
const ALERT2={chute:[touch?'↑ 往上滑開傘！':'↑ 空白鍵開傘！','hot'],hop:['→ 跳下飛機！','hot'],hold:['飛機要起飛了！站穩','warn'],slide:['埋伏！','hot'],jump:['埋伏！','hot'],aim:['背後瞄準中…','warn'],dash:['子彈！','hot'],train:['列車！','warn']};
const ALERT={chute:[touch?'↑ 往上滑開傘！':'↑ 空白鍵開傘！','hot'],hop:['→ 跳下飛機！','hot'],hold:['飛機要起飛了！站穩','warn'],train:['列車！','warn'],roll:['↓ 翻滾！','warn'],slide:['↓ 滑鏟閃過！','hot'],jump:['↑ 跳過去！','hot'],aim:['背後瞄準中…','warn'],dash:[touch?'← 左右快滑 → 側身閃過！':'Z / X 側身閃過！','hot']};
function updateHUD(dt){
  if(!playing&&!S.over){if(A.ctx&&A.wind){const t=A.ctx.currentTime;A.wind.gain.setTargetAtTime(0,t,0.1);A.hiss.gain.setTargetAtTime(0,t,0.1);A.rumble.gain.setTargetAtTime(0,t,0.1);}return;}
  const g=Math.max(0,S.gap);if(S.safe){hud.chF.style.width='0%';hud.chM.textContent=S.mode==='sky'||(S.liftDone&&S.p.y>20&&S.over)?'高度 '+Math.round(S.p.y)+' m':'甩掉了';}else{hud.chF.style.width=(clamp(1-(g-1)/24,0,1)*100).toFixed(1)+'%';hud.chM.textContent=g.toFixed(0)+' m';}
  hud.spd.textContent=Math.round((S.mode==='climb'?3:S.speed+(S.riding?S.tr.v:S.mode==='air'?S.carryV:0))*3.6);hud.flow.style.width=(S.flow*100).toFixed(1)+'%';hud.sty.textContent=S.style.toLocaleString();
  if(S.seg>=0){hud.seg.textContent=L.segs[S.seg].n;hud.sub.textContent=L.segs[S.seg].sub;}
  if(hud.hpv!==S.hp){hud.hpv=S.hp;[...$('hp').children].forEach((el,i)=>el.classList.toggle('off',i>=S.hp));}
  const al=S.over?null:(S.p.s>=L.noTutS||!C.OPT.tut?ALERT2:ALERT)[S.alert];const txt=al?al[0]:(S.over?'':S.hint);
  if(hud.prompt.textContent!==txt)hud.prompt.textContent=txt;
  hud.prompt.className=(txt?'on ':'')+(al?al[1]:'');
  if(bannerT>0){bannerT-=dt;if(bannerT<=0)hud.banner.classList.remove('on');}
  /* danger vignette / heartbeat */
  const danger=S.over?0:clamp((10-g)/8,0,1),slow=1-S.ts;
  let vo=danger*0.85,vc='rgba(255,30,60,.65)';if(S.aim&&!S.over)vo=Math.max(vo,0.3+0.2*Math.sin(performance.now()/60));if(slow>0.1){vo=slow*0.9;vc='rgba(56,242,255,.45)';}
  if(S.over==='fall'||S.over==='pit'){vo=Math.min(1,S.overT);vc='rgba(0,0,0,.95)';}
  hud.vig.style.opacity=vo.toFixed(2);hud.vig.style.setProperty('--vc',vc);
  if(danger>0&&!S.over){hbT-=dt;if(hbT<=0){sfx.heart();hbT=0.35+0.55*(g/10);}}
  flashV=Math.max(0,flashV-dt*2.2);hud.flash.style.opacity=flashV.toFixed(2);
  flashRed=Math.max(0,flashRed-dt);if(S.over==='caught'||S.over==='grab'||S.over==='shot'||flashRed>0)hud.flash.style.background='#ff2040';else hud.flash.style.background='#fff';
  /* speed lines */
  fg.clearRect(0,0,fx.width,fx.height);
  const k=S.over?0:clamp((S.speed+(S.riding?S.tr.v:0)-10)/3.5,0,1)*(S.ts>0.8?1:0)+(S.mode==='wall'?0.3:0)+(S.mode==='zip'?0.4:0);
  if(k>0.02){const w=fx.width,h=fx.height,cx2=w/2,cy2=h*0.48,R=Math.hypot(w,h)/2;fg.strokeStyle='#fff';fg.lineWidth=1.5;
    for(let i=0;i<34;i++){const a=Math.random()*6.283,r0=R*(0.45+Math.random()*0.45),len=30+Math.random()*110*k;fg.globalAlpha=k*0.35*Math.random();
      fg.beginPath();fg.moveTo(cx2+Math.cos(a)*r0,cy2+Math.sin(a)*r0);fg.lineTo(cx2+Math.cos(a)*(r0+len),cy2+Math.sin(a)*(r0+len));fg.stroke();}fg.globalAlpha=1;}
  if(A.ctx&&!A.muted&&A.rumble){const tr=S.tr,d=tr&&tr.on?Math.abs(S.p.s-(tr.s-24)):999;A.rumble.gain.setTargetAtTime(playing&&tr&&tr.on&&!S.over?clamp(1-d/70,0,1)*0.55:0,A.ctx.currentTime,0.15);}
  if(A.ctx&&!A.muted){const t=A.ctx.currentTime;A.hiss.gain.setTargetAtTime(playing&&!S.over?0.035:0,t,0.3);A.wind.gain.setTargetAtTime(!playing||S.over?0:clamp((S.speed-4)/10,0,1)*0.22+(S.mode==='air'?0.06:0),t,0.1);A.windF.frequency.setTargetAtTime(500+S.speed*60,t,0.1);}
}

/* ---------- main loop ---------- */
let last=performance.now(),wt=0,frameN=0;
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(0.05,(now-last)/1000);last=now;wt+=dt;
  if(playing&&!window.__freeze){inp.lat=readLat();C.update(dt,inp);inp.jump=false;inp.slide=false;inp.dash=0;handleEvents();REC.tick(S.runTime,S.p.s,S.p.x,S.p.y,(S.slideT>0||S.rollT>0)?1:0);
    if(S.over&&overTimer>0){overTimer-=dt;if(overTimer<=0)showOver();}}
  music();liveTick();
  updateCamera(dt);updateWorld(dt,wt);updRival();updateShots(dt,wt);updFireworks(dt);updJet(dt);updTakeoff();if(LIFT)LIFT.upd();if(METRO)METRO.upd();if(GOND)GOND.upd(wt);CHUTE.upd(dt);if(CITY)CITY.visible=S.p.s>L.t101.s-300;updShards(dt);updDay();updateHUD(dt);updRivalHUD();updTrainInd();if((++frameN&1)===0||miniFull)drawMini();
  renderer.clear();renderer.render(scene,camera);renderer.clearDepth();renderer.render(armScene,armCam);
}
const fontsReady=document.fonts&&document.fonts.load?Promise.race([Promise.all([document.fonts.load('900 64px "Noto Sans TC"'),document.fonts.load('700 16px "Noto Sans TC"')]),new Promise(r=>setTimeout(r,2500))]):Promise.resolve();
/* ---------- 安裝成 App（PWA） ---------- */
{const inApp=/appassets\.androidplatform\.net/.test(location.host),standalone=matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches||navigator.standalone;
  if(!inApp&&'serviceWorker' in navigator&&location.protocol==='https:'){try{navigator.serviceWorker.register('sw.js').catch(()=>{});}catch(e){}}
  let deferred=null;const ib=$('installBtn'),tip=$('installTip');
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;if(!standalone)ib.hidden=false;});
  ib.addEventListener('click',async()=>{if(!deferred)return;deferred.prompt();try{await deferred.userChoice;}catch(e){}deferred=null;ib.hidden=true;});
  addEventListener('appinstalled',()=>{ib.hidden=true;});
  if(!inApp&&!standalone&&/iPhone|iPad|iPod/.test(navigator.userAgent)){tip.textContent='想裝成 App：點 Safari 下方的分享鈕，選「加入主畫面」。';tip.hidden=false;}
  /* 一打開就問要不要安裝 */
  let inFrame=true;try{inFrame=window.self!==window.top;}catch(e){}
  const KEY='nr_install_ask',now=Date.now();let rec=null;try{rec=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}
  const muted=rec&&(rec.never||now-rec.t<3*864e5);
  const ask=$('installAsk'),how=$('iaHow'),yes=$('iaYes');
  const save=v=>{try{localStorage.setItem(KEY,JSON.stringify(v));}catch(e){}};
  const close=()=>{ask.hidden=true;$('startBtn').focus({preventScroll:true});};
  const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),samsung=/SamsungBrowser/.test(ua),inAppBrowser=/Line\/|FBAN|FBAV|Instagram|MicroMessenger/.test(ua);
  function showManual(){how.textContent=ios?'iPhone：點 Safari 下方的分享鈕（方框加箭頭），往下找「加入主畫面」，再按「新增」。'
    :inAppBrowser?'你現在是在 App 裡面開的網頁，這裡沒辦法安裝。請點右上角選單，選「用瀏覽器開啟」，再到 Chrome 或三星網際網路裡打開。'
    :samsung?'三星網際網路：點網址列旁的下載圖示，或右下角選單（三條線）→「新增網頁至」→「主螢幕」。'
    :'點瀏覽器右上角選單（三個點）→「安裝應用程式」或「加到主畫面」。';how.hidden=false;yes.textContent='知道了';yes.dataset.manual='1';}
  function open(){if(ask.hidden===false)return;ask.hidden=false;yes.focus({preventScroll:true});}
  if(touch&&!inApp&&!standalone&&!inFrame&&!muted&&!/[GOA]1[zp]\./.test(location.hash)){
    addEventListener('beforeinstallprompt',()=>{how.hidden=true;yes.textContent='安裝';delete yes.dataset.manual;open();});
    setTimeout(()=>{if(!deferred&&ask.hidden&&!playing){showManual();open();}},3500);}
  yes.addEventListener('click',async()=>{if(yes.dataset.manual||!deferred){save({t:Date.now()});close();return;}
    deferred.prompt();let out=null;try{out=await deferred.userChoice;}catch(e){}deferred=null;ib.hidden=true;save({t:Date.now(),done:out&&out.outcome==='accepted'});close();});
  $('iaLater').addEventListener('click',()=>{save({t:Date.now()});close();});
  $('iaNever').addEventListener('click',()=>{save({t:Date.now(),never:true});close();});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!ask.hidden){save({t:Date.now()});close();}});}
/* 有新版：跟臺灣內戰一樣，上面跳出橘色的「有新版本，點這裡更新」，點了就換成新版（App 和加到主畫面的都一樣） */
{const my=(window.NR_VER||{}).v,bar=$('updBar');let shown=false;
  const chk=()=>{if(shown||!my||navigator.onLine===false)return;fetch('src/ver.js?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{const m=/"v"\s*:\s*"([^"]+)"/.exec(t||'');if(m&&m[1]!==my){shown=true;bar.hidden=false;}}).catch(()=>{});};
  if(bar){bar.addEventListener('click',()=>{bar.textContent='更新中…';location.reload();});setTimeout(chk,4000);setInterval(chk,180000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk();});}}
window.__night={start,cam,camera,scene,M,THREE,jet,taxiP,get playing(){return playing;},setLook(v){lookHeld=v;}};
fontsReady.catch(()=>{}).then(()=>{
  buildWorld();WORLD=true;if(BEND)BEND.scene(scene);
  requestAnimationFrame(frame);
  const b=$('startBtn');b.disabled=false;b.textContent='開始逃跑';b.focus({preventScroll:true});$('lvlBtn').disabled=false;$('mpBtn').disabled=false;
  initPlay();
});
