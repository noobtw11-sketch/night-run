/* ===== 遊戲核心：關卡、物理、追擊者（不依賴 three.js，可單獨測試） ===== */
window.Core=(function(){
'use strict';
const K={G:26,JUMP_V:8.6,RUN_BASE:10.4,RUN_MAX:14.8,LAT:6.2,HW:0.3,H_STAND:1.75,H_LOW:0.9,HARD_V:13.8,DEATH_V:23.5,WR_TIME:1.4,WR_G:4,WR_REACH:1.8,LUNGE_T:0.48,BUL_V:46,AIM_T:0.9,DASH_T:0.2,DASH_V:9,DASH_CD:0.55,ZIP_V:22,HP:3,LUNGE_V:9,CHARGE_V:7,START_GAP:14,CH_V:11.1,ROLL_T:0.6,SLIDE_T:0.8};
function mul(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const R=mul(20261216);
const pick=a=>a[Math.floor(R()*a.length)];
const OPT={tut:true,goal:0}; // goal：這一局的終點（0 = 一路跑到 101）
const L={eggs:[],cross:[],bz:[],sigs:[],doors:[],fires:[],arches:[],planes:[],pools:[],steam:[],boxes:[],cyls:[],signs:[],bulbs:[],lights:[],hints:[],amb:[],npcs:[],cps:[],segs:[],streets:[],finishS:3075};
function box(x0,x1,y0,y1,s0,s1,mat,o){o=o||{};const b={minX:Math.min(x0,x1),maxX:Math.max(x0,x1),minY:Math.min(y0,y1),maxY:Math.max(y0,y1),minS:Math.min(s0,s1),maxS:Math.max(s0,s1),mat:mat||null,col:o.col!==false,wall:!!o.wall,npc:null,_st:0};L.boxes.push(b);return b;}
function deco(x0,x1,y0,y1,s0,s1,mat){return box(x0,x1,y0,y1,s0,s1,mat,{col:false});}
function cyl(x,y,s,r,h,mat,axis){L.cyls.push({x,y,s,r,h,mat,axis});}
function bulb(x,y,s,c,k){L.bulbs.push({x,y,s,c,k:k||0});}
function light(x,y,s,c){L.lights.push({x,y,s,c});}
function hint(s0,s1,t){L.hints.push({s0,s1,t});}
const FAC=['fA','fB','fC','fD'];
const VSET=[['鵝肉','lbr'],['熱炒','lby'],['麻油雞','lb'],['當舖','neonP'],['按摩','neonC'],['旅社','lbb'],['牙醫','lb'],['補習班','lby'],['小籠包','lbr'],['藥局','neonG'],['海產','lbb'],['鹹酥雞','lby'],['卡拉OK','neonP'],['銀樓','neonY'],['中醫','lb'],['網咖','neonC']];
const HSET=[['營業中','neonP'],['冷氣開放','lbb'],['牛肉麵','lbr'],['珍珠奶茶','lby'],['水電行','lb'],['停車場','lbb'],['24H','neonC'],['熱炒 100','neonY']];
const FOODS=['蚵仔煎','臭豆腐','烤香腸','鹽酥雞','豆花','刈包','滷味','炒花枝','木瓜牛奶','雞蛋糕','肉圓','胡椒餅'];
const WARM=['#ffd27a','#ffb35c','#ff8a5c','#fff0c2'];
const NEON=['#ff5a7a','#ffb347','#5ad8ff','#ff7ad9','#ffd27a','#7dff9a'];
function vsign(x,y,s,face,tx){const p=tx||pick(VSET);const n=[...p[0]].length;L.signs.push({x,y,s,face,text:p[0],style:p[1],vert:true,w:1.0,h:n*0.95+0.25});}
function hsign(x,y,s,w,face,text,style){if(!text){const p=pick(HSET);text=p[0];style=p[1];}const n=[...text].length;L.signs.push({x,y,s,face,text,style,vert:false,w,h:w*150/(128*n+70)});}

function waterTower(x,top,s,col){
  for(const dx of[-0.8,0.8])for(const ds of[-0.8,0.8])deco(x+dx-0.06,x+dx+0.06,top,top+1.3,s+ds-0.06,s+ds+0.06,'steel');
  deco(x-1,x+1,top+1.25,top+1.4,s-1,s+1,'steel');
  cyl(x,top+1.4,s,0.95,1.7,'tank');cyl(x,top+3.1,s,0.55,0.18,'tank');
  if(col)box(x-1,x+1,top,top+3.2,s-1,s+1,null);
}
function laundry(s,top,x0,x1,y){
  deco(x0-0.04,x0+0.04,top,top+y+0.1,s,s+0.08,'steel');deco(x1-0.04,x1+0.04,top,top+y+0.1,s,s+0.08,'steel');
  deco(x0,x1,top+y,top+y+0.03,s+0.02,s+0.05,'dark');
  for(let x=x0+0.4;x<x1-0.6;x+=0.7+R()*0.5){const w=0.4+R()*0.5;deco(x,x+w,top+y-0.45-R()*0.35,top+y,s+0.02,s+0.06,'sheet');}
}
function solar(x,top,s){const sd=Math.sign(x);box(x-0.75,x+0.75,top,top+0.9,s,s+2.2,null);
  deco(x-0.7,x+0.7,top,top+0.5,s+0.1,s+0.2,'steel');deco(x-0.7,x+0.7,top,top+0.9,s+2.0,s+2.1,'steel');
  deco(x-0.7,x+0.7,top+0.5,top+0.6,s+0.15,s+1.1,'solar');deco(x-0.7,x+0.7,top+0.7,top+0.8,s+1.05,s+2.05,'solar');cyl(x,top+1.05,s+2.0,0.22,1.5,'tank','x');}
/* 辦公大樓（不是老公寓）：sd=1 兩邊都蓋，sd=-1 只蓋在遠處當背景（河濱公園這種空曠的地方） */
function towers(s0,s1,x0,sd){let k=0;for(const side of[-1,1]){let z=s0;while(z<s1){const w=14+((z*7+k*13)%10),h=sd>0?24+((z*13+k*29)%46):30+((z*11+k*17)%60),xa=sd>0?x0:x0+40;
  box(side*xa,side*(xa+18+((z*3)%12)),0,h,z,Math.min(s1,z+w),'office',{col:false});deco(side*xa,side*(xa+18+((z*3)%12)),h,h+0.3,z,Math.min(s1,z+w),'roof');z+=w+4;k++;}}}
function sideBldgs(s0,s1,ref){
  for(const sd of[-1,1]){let s=s0;
    while(s<s1-1){let e=Math.min(s1,s+8+R()*14);if(s1-e<5)e=s1;
      const low=L.lowR&&sd>0&&e>L.lowR[0]&&s<L.lowR[1],tall=!low&&R()<0.28,h=low?Math.min(ref+2,6+R()*5):tall?ref+14+R()*34:Math.max(7,ref-7+R()*13);
      const x0=sd*(9+R()*1.2);box(x0,sd*30,0,h,s,e,tall?'office':pick(FAC),{col:false});
      const face=sd<0?'+x':'-x',fx=x0-sd*0.06;
      if(!tall){deco(x0,sd*30,h,h+0.2,s,e,'roof');if(R()<0.55)waterTower(sd*(14+R()*10),h+0.2,s+2+R()*Math.max(0.1,e-s-4),false);
        if(R()<0.35)deco(sd*(16+R()*4),sd*(26+R()*3),h+0.2,h+2.6,s+1,Math.min(e,s+1+5+R()*5),R()<0.5?'tinBlue':'tinRust');}
      if(R()<0.8){const n=1+(R()<0.45?1:0);for(let k=0;k<n;k++)vsign(fx,Math.max(3,Math.min(h-3,ref-2+R()*8)),s+1.2+R()*Math.max(0.1,e-s-2.4),face);}
      if(R()<0.4)hsign(fx,Math.max(2.5,Math.min(h-1.5,ref+1+R()*5)),(s+e)/2,Math.min(5,e-s-1),face);
      if(tall&&R()<0.6)hsign(fx,h-3,(s+e)/2,Math.min(9,e-s-1),face);
      s=e;}}
}
function roofBldg(s0,s1,top,fac){
  box(-7,7,0,top-0.3,s0,s1,fac);box(-7,7,top-0.3,top,s0,s1,'roof');
  box(-7,-6.75,top,top+0.85,s0,s1,'concrete');box(6.75,7,top,top+0.85,s0,s1,'concrete');
  for(let s=s0+4;s<s1-4;s+=5+R()*6){const sd=R()<0.5?-1:1;box(sd*6.75,sd*5.95,top,top+0.7,s,s+0.9,'ac');}
  for(let k=0;k<2;k++){const sd=R()<0.5?-1:1,ss=s0+4+R()*(s1-s0-10);solar(sd*4.9,top,ss);}
  for(let ss=s0+2+R()*4;ss<s1-2;ss+=4+R()*7){const sd=R()<0.5?-1:1,x=sd*(6.35-R()*0.2);deco(x-0.22,x+0.22,top,top+0.45,ss,ss+0.44,'pot');deco(x-0.3,x+0.3,top+0.45,top+0.95+R()*0.5,ss-0.05,ss+0.5,'plant');}
  if(R()<0.85){const x=(R()<0.5?-1:1)*(5.2+R()*1.2),s=s0+3+R()*(s1-s0-6);deco(x-0.04,x+0.04,top,top+4,s,s+0.08,'steel');deco(x-0.6,x+0.6,top+3.3,top+3.36,s,s+0.06,'steel');}
  sideBldgs(s0,s1,top);
}
function scooter(x,s){
  deco(x-0.2,x+0.2,0.25,0.8,s+0.2,s+1.6,'scooter');deco(x-0.24,x+0.24,0.3,1.12,s,s+0.25,'scooter');
  deco(x-0.19,x+0.19,0.8,0.95,s+0.65,s+1.4,'dark');deco(x-0.36,x+0.36,1.02,1.07,s+0.12,s+0.2,'steel');
  deco(x-0.06,x+0.06,0,0.42,s-0.05,s+0.4,'dark');deco(x-0.06,x+0.06,0,0.42,s+1.3,s+1.75,'dark');
}
const PT={A321:{len:44.5,r:2.0,belly:2.1,span:35.8,root:18.5,c0:6.2,c1:1.6,sw:0.466,dh:0.087,eng:5.75,er:1.05,el:4.6,fin:7.2,hs:12.5,gear:3.8,ng:5},
  A330:{len:58.8,r:2.82,belly:2.3,span:60.3,root:25,c0:10,c1:2.7,sw:0.577,dh:0.096,eng:9.4,er:1.5,el:6.5,fin:9.5,hs:19.4,gear:5.35,ng:5.5},
  ATR:{len:27.2,r:1.42,belly:0.9,span:27,root:12,c0:2.3,c1:1.6,sw:0,dh:0,eng:4.1,er:0.55,el:4.6,fin:5.2,hs:7.3,gear:2.0,ng:2.6,high:true}};
function plane(x,nose,type,liv,num,col){const T=PT[type];L.planes.push({x,nose,type,liv,T});
  deco(x-0.12,x+0.12,0.022,0.035,nose-T.len-8,nose+3,'yellow');deco(x-3,x+3,0.022,0.035,nose+1.2,nose+1.5,'yellow');
  L.signs.push({x:x+3.6,y:0.04,s:nose+4.2,face:'+y',text:num,style:'paint',vert:false,w:2.6,h:2.0});
  for(const sd of[-1,1])deco(x+sd*(T.span/2+2),x+sd*(T.span/2+2.2),0.022,0.035,nose-T.len-4,nose+4,'redP');
  if(!col)return;const cy=T.belly+T.r,rootY=T.belly+0.5;
  box(x-T.r,x+T.r,T.belly,T.belly+2*T.r,nose-T.len+6,nose-1,null);
  for(const sd of[-1,1]){const ex=x+sd*T.eng,le=nose-T.root-(T.eng-T.r)*T.sw;box(ex-T.er,ex+T.er,rootY-0.3-2*T.er+0.2,rootY-0.1,le-T.el*0.55,le+T.el*0.45,null);
    box(x+sd*(T.gear-0.3),x+sd*(T.gear+0.3),0,rootY,nose-T.root-4.2,nose-T.root-2.8,null);}
  box(x-0.35,x+0.35,0,T.belly,nose-T.ng-0.8,nose-T.ng,null);}
function npcAt(x,s,y){const n={x,s,ry:R()*6.28,c:R(),hit:false,hitT:0,dir:1};const b=box(x-0.28,x+0.28,y||0,(y||0)+1.7,s-0.2,s+0.2,null);b.npc=n;n.box=b;n.y=y||0;L.npcs.push(n);return n;}
function egg(id,x,y,s,name){L.eggs.push({id,x,y,s,name});}
function crossing(s,half,period,green,lanes,x0,noZebra){const ln=[];for(let i=0;i<lanes;i++){const ds=-half+half*2*(i+0.5)/lanes;ln.push({ds,dir:i<lanes/2?1:-1});}
  L.cross.push({s,half,period,green,lanes:ln,x0,x1:-x0,v:12,off:(s*7)%period});
  if(!noZebra){for(let z=s-half+0.4;z<s+half-0.4;z+=0.9)deco(-3,3,0.021,0.03,z,z+0.45,'white');for(const sd of[-1,1])deco(sd*3.4,sd*3.6,0.021,0.03,s-half,s+half,'white');}
  for(const sd of[-1,1]){deco(sd*3.8,sd*9.8,0.021,0.03,s-half+0.3,s-half+0.5,'white');deco(sd*3.8,sd*9.8,0.021,0.03,s-half+2.8,s-half+3.0,'white');}}
function roadX(s,half){deco(-90,90,0.012,0.02,s-half,s+half,'asphalt2');for(let x=-88;x<90;x+=6)for(const z of[s-half*0.5,s+half*0.5])deco(x,x+3,0.021,0.03,z-0.07,z+0.07,'white');deco(-90,90,0.021,0.03,s-0.1,s+0.1,'yellow');for(const sd of[-1,1])deco(-90,90,0,0.15,s+sd*half,s+sd*half+sd*0.4,'concrete');}
function signal(x,s,face){L.sigs.push({x,s,face});}
function streetName(x,s,name){deco(x-0.05,x+0.05,0,3.6,s,s+0.1,'steel');hsign(x,3.55,s-0.06,2.2,'-s',name,'lbb');}
function curbRow(sd,s0,s1,x){for(let ss=s0;ss<s1;ss+=0.85){if(R()<0.85)scooterX(sd*x,ss+0.42);deco(sd*(x-1.1),sd*(x+1.1),0.021,0.03,ss,ss+0.05,'white');}deco(sd*(x-1.1),sd*(x-1.05),0.021,0.03,s0,s1,'white');}
function sideRow(x,s0,s1){for(let ss=s0;ss<s1;){const e=Math.min(s1,ss+7+R()*9),h=8+R()*16;box(x-14,x,0,h,ss,e,pick(FAC),{col:false});deco(x-14,x,h,h+0.2,ss,e,'roof');hsign(x+0.04,3.8,(ss+e)/2,Math.min(e-ss-1,5),'+x');ss=e;}}
function roadLanes(x0,x1,s0,s1){deco(x1,x0,0.012,0.02,s0,s1,'asphalt2');for(let ss=s0;ss<s1;ss+=6)for(const x of[(x0+x1)/2-2.2,(x0+x1)/2+2.2])deco(x-0.07,x+0.07,0.021,0.03,ss,ss+3,'white');deco((x0+x1)/2-0.1,(x0+x1)/2+0.1,0.021,0.03,s0,s1,'yellow');}
function scooterX(x,s){const c=pick(['scooter','scooterR','scooterW','scooterB','scooterK','scooterW']),f=x>0?1:-1;
  deco(x-0.32*f,x+0.3*f,0.28,0.4,s-0.16,s+0.16,'dark');deco(x+0.05*f,x+0.72*f,0.35,0.82,s-0.18,s+0.18,c);deco(x-0.05*f,x+0.62*f,0.82,0.94,s-0.15,s+0.15,'seat');
  deco(x-0.82*f,x-0.58*f,0.32,1.12,s-0.2,s+0.2,c);deco(x-0.86*f,x-0.8*f,0.75,0.95,s-0.08,s+0.08,'lamp');deco(x-0.74*f,x-0.64*f,1.12,1.18,s-0.36,s+0.36,'steel');
  deco(x+0.7*f,x+0.74*f,0.6,0.7,s-0.08,s+0.08,'tail');cyl(x-0.62*f,0.24,s,0.24,0.12,'tire','s');cyl(x+0.56*f,0.24,s,0.24,0.14,'tire','s');}
function tables(x,ss){for(const s of ss){cyl(x,0,s,0.62,0.76,'tableR');box(x-0.62,x+0.62,0,0.78,s-0.62,s+0.62,null);for(const [dx,dz] of[[0.95,0],[-0.95,0],[0,0.95],[0,-0.95]])cyl(x+dx,0,s+dz,0.19,0.44,'stoolR');}}
function smallSeafood(sd,s0,s1){box(sd*4.9,sd*6.9,0,1.0,s0+1,s1-3,'iceC');deco(sd*4.95,sd*6.85,1.0,1.16,s0+1.2,s1-3.2,'seafood');
  deco(sd*6.9,sd*8.6,0.4,2.3,s0+0.5,s1-0.5,'tank2');for(let ss=s0+1;ss<s1-1;ss+=1.6)bulb(sd*5.9,2.75,ss,'#f4fbff',0);light(sd*5,3,(s0+s1)/2,'#e8f6ff');
  tables(sd*3.1,[s0+2,s0+6,s0+10]);box(sd*3.7,sd*4.3,0,1.2,s1-2,s1-1.2,'crateG');deco(sd*3.7,sd*4.3,1.2,1.6,s1-1.9,s1-1.3,'crateG');
  L.fires.push({x:sd*5.8,y:1.3,s:s1-2.2});L.steam.push({x:sd*5.8,y:1.6,s:s1-2.2});
  hsign(sd*6.93,2.9,(s0+s1)/2,3.4,sd<0?'+x':'-x','炒海瓜子 三杯中卷','lb');}
function bigSeafood(s0,s1){const sd=-1;box(-24,-9.6,0,3.6,s0,s1,'shopS');box(-24,-7,3.6,11.5,s0,s1,'fD');deco(-24,-7,11.5,11.7,s0,s1,'roof');
  for(let ps=s0+0.2;ps<s1-0.3;ps+=4.4)deco(-7.45,-7,0,3.6,ps,ps+0.45,'concrete');
  hsign(-6.93,4.6,(s0+s1)/2,11,'+x','鵝肉 活海鮮 熱炒','lbr');for(let ss=s0+0.6;ss<s1;ss+=0.8){bulb(-6.88,5.55,ss,'#ffd27a',0);bulb(-6.88,3.65,ss,'#ffd27a',0);}
  vsign(-6.95,8.6,s0+2.2,'+x',['海鮮','lbr']);vsign(-6.95,8.6,s1-2.2,'+x',['生猛','lby']);hsign(-6.93,7.2,(s0+s1)/2,8,'+x','營業到凌晨兩點','neonY');
  box(-6.9,-4.9,0,1.0,s0+1,s1-2,'iceC');deco(-6.85,-4.95,1.0,1.18,s0+1.2,s1-2.2,'seafood');deco(-8.9,-7.2,0.4,2.5,s0+0.5,s1-0.5,'tank2');
  for(let ss=s0+1;ss<s1-1;ss+=1.5)bulb(-5.9,2.8,ss,'#f4fbff',0);light(-5,3,s0+5,'#e8f6ff');light(-5,3,s1-5,'#e8f6ff');
  tables(-3.25,[s0+3,s0+7,s0+11,s0+15]);box(-4.3,-3.7,0,1.2,s1-1.6,s1-0.8,'crateG');
  L.fires.push({x:-5.8,y:1.3,s:s1-1.2});L.steam.push({x:-5.8,y:1.6,s:s1-1.2});hsign(-6.93,2.9,s0+5,3.2,'+x','炒蛤蜊 鵝肉','lb');}
function temple(s0,s1){const x0=7;box(6.6,14,0,0.3,s0,s1,'templeF');box(9.6,14,0.3,5.0,s0,s1,'templeW');deco(9.55,9.6,0.3,3.6,s0+3.5,s1-3.5,'templeIn');deco(13.4,13.6,1.2,3.4,s0+4.5,s1-4.5,'templeIn');
  for(const ss of[s0+0.6,s0+3.6,s1-3.9,s1-0.9])deco(x0,x0+0.4,0.3,4.6,ss,ss+0.3,'red');
  deco(6.4,10.2,4.6,4.95,s0-0.4,s1+0.4,'templeR');deco(8.6,10.2,4.95,6.1,s0-0.2,s1+0.2,'templeR');deco(9.2,9.6,6.1,6.4,s0-0.6,s1+0.6,'gold');
  deco(9.2,9.6,6.4,7.3,s0-0.9,s0-0.4,'gold');deco(9.2,9.6,6.4,7.3,s1+0.4,s1+0.9,'gold');deco(9.25,9.55,6.4,7.0,(s0+s1)/2-0.3,(s0+s1)/2+0.3,'gold');
  hsign(9.5,4.15,(s0+s1)/2,3.4,'-x','福聚宮','gate');for(const ss of[s0+2,s0+5,s1-5,s1-2]){cyl(7.6,3.5,ss,0.33,0.62,'lantern');bulb(7.6,3.8,ss,'#ff3b2a',2);}
  cyl(5.9,0,(s0+s1)/2,0.5,0.95,'bronze');L.steam.push({x:5.9,y:1.0,s:(s0+s1)/2});L.steam.push({x:5.85,y:1.0,s:(s0+s1)/2+0.2});light(8,3,(s0+s1)/2,'#ffb35c');
  box(14,24,0,12,s0,s1,'fA',{col:false});deco(14,24,12,12.2,s0,s1,'roof');}
function stationBase(s0,s1,name,ex){
  /* 車站本體：月台下面整段包起來、兩頭封起來、底下有完整樓板，從外面看是一整棟車站（都是裝飾，不擋路） */
  deco(-7.62,7.62,5.2,5.4,s0,s1,'concrete');for(const sd of[-1,1]){deco(sd*7.3,sd*7.62,8.1,10,s0,s1,'stationW');deco(sd*7.3,sd*7.62,5.4,6.3,s0,s1,'stationW');deco(sd*7.62,sd*7.7,9.6,9.8,s0,s1,'neonC');}
  for(const z of[s0,s1-0.3])deco(-7.62,7.62,5.2,9.9,z,z+0.3,'stationW');
  for(const sd of[-1,1]){const e=ex+(sd>0?14:0);for(let i=0;i<5;i++)deco(sd*7.7,sd*9.5,0,1.3+i*1.05,e+5.4+i*1.3,e+6.7+i*1.3,'glassS');deco(sd*7.62,sd*9.5,5.4,8.4,e+11.9,e+14.4,'glassS');deco(sd*7.62,sd*9.6,8.4,8.7,e+11.8,e+14.5,'roofM');for(let i=0;i<5;i++)deco(sd*7.75,sd*9.45,0.02+i*1.05,0.12+i*1.05,e+5.5+i*1.3,e+6.6+i*1.3,'escal');}
  deco(-4.8,4.8,5.6,8.6,s0+2,s1-2,'stationW');for(const sd of[-1,1]){deco(sd*7.3,sd*7.38,6.3,8.1,s0+2,s1-2,'glassS');deco(sd*4.8,sd*7.3,5.4,5.6,s0+1,s1-1,'concrete');}
  for(let ss=s0+3;ss<s1-2;ss+=12)for(const x of[-3,3])cyl(x,0,ss,0.75,5.6,'viaduct');
  for(const sd of[-1,1]){const f=sd<0?'+x':'-x',e=ex+(sd>0?14:0);deco(sd*8.9,sd*9.05,0,3.3,e,e+5,'stationIn');deco(sd*7.5,sd*9.1,3.3,3.55,e-0.6,e+5.6,'roofM');for(const z of[e-0.5,e+5.3])deco(sd*7.6,sd*7.8,0,3.3,z,z+0.2,'steel');
    hsign(sd*8.86,4.1,e+2.5,4.2,f,'捷運'+name+'站','lbb');deco(sd*7.3,sd*9,5.8,8.4,e+0.4,e+4.6,'glassS');deco(sd*7.3,sd*9,5.6,5.8,e+0.4,e+4.6,'concrete');light(sd*8,3,e+2.5,'#e8f0ff');bulb(sd*8.2,3.2,e+2.5,'#f2f6ff',0);}}
function mrtStation(s0,s1,name,tail,roofS){const pE=s1-tail;
  for(const sd of[-1,1]){box(sd*3.6,sd*7.0,10,11,s0,pE,'platform');deco(sd*3.62,sd*3.95,11,11.015,s0,pE,'yellow');
    deco(sd*3.55,sd*3.6,11,13.25,s0+0.5,pE-0.5,'psd');deco(sd*3.48,sd*3.68,13.25,13.8,s0+0.5,pE-0.5,'psdH');
    for(let s=s0+0.5;s<=pE-0.4;s+=2.6)deco(sd*3.5,sd*3.66,11,13.25,s,s+0.12,'steel');
    deco(sd*7.0,sd*7.3,10,14.2,roofS,s1,'louver');deco(sd*4.8,sd*7.3,5.6,8.6,s0,s1,'stationW');deco(sd*7.3,sd*7.6,5.6,14.6,roofS,s1,'steel');
    for(let s=s0+4;s<pE-2;s+=8){deco(sd*6.55,sd*6.85,11,14.2,s,s+0.35,'steel');deco(sd*5.2,sd*6.4,11,11.45,s+1.6,s+3.4,'bench');}
    for(let s=s0+7;s<pE-3;s+=17)hsign(sd*6.98,12.6,s,3.4,sd<0?'+x':'-x',name,'lbb');
    for(let s=s0+1.5;s<s1;s+=3)bulb(sd*5.3,14.05,s,'#f2f6ff',0);}
  for(let s=s0+9;s<pE-4;s+=20)for(const sd of[-1,1]){deco(sd*5.3,sd*5.36,13.7,14.6,s,s+0.06,'steel');deco(sd*4.5,sd*6.3,13.0,13.7,s,s+0.18,'pids');hsign(sd*5.4,13.35,s-0.02,1.7,'-s',sd<0?'往南港展覽館':'往動物園','led');}
  L.arches.push({s0:roofS,s1,w:7.6,y:14.2,h:3.4,cap:true});for(let s=roofS;s<=s1;s+=6)L.arches.push({s0:s,s1:Math.min(s1,s+0.4),w:7.75,y:14.15,h:3.5,rib:true});
  for(let s=s0+5;s<s1;s+=12)light(sd0(s)*3,15,s,'#e6eeff');
}
function sd0(s){return Math.round(s/12)%2?1:-1;}
function hangSign(x0,x1,y0,y1,s,text,style){box(x0,x1,y0,y1,s,s+0.3,'board');hsign((x0+x1)/2,(y0+y1)/2,s-0.02,(x1-x0)*0.92,'-s',text,style);}

/* --- ① 頂樓加蓋 --- */
box(-600,600,-1,0,-90,250,'asphalt');box(-600,-2,-1,0,250,264,'asphalt');box(2,600,-1,0,250,264,'asphalt');box(-600,600,-1,0,264,1503,'asphalt');box(-600,600,-1,0,1607,1770,'asphalt');box(-600,-1.7,-1,0,1770,1782,'asphalt');box(1.7,600,-1,0,1770,1782,'asphalt');box(-600,600,-1,0,1782,2290,'asphalt');box(-600,600,-1,0,2290,2356,'asphalt');box(-600,600,-1,0,2414,3400,'asphalt');
roofBldg(-30,40,15,'fA');
box(2.5,7,15,17.8,-14,-6,'tinBlue');deco(3.6,4.8,15,17.1,-6.02,-5.98,'dark');bulb(4.2,17.4,-5.9,'#ffe2a0',0);light(3,17.5,-4,'#ffcf8a');
waterTower(-4.6,15,10,true);
box(-7,7,15,16.0,24,24.4,'concrete');hint(17,24,'碰到矮牆會自動翻越');
laundry(31,15,-6,-1.5,1.9);
hint(33,40,'↑ 跳過去！');
roofBldg(45.6,84,15,'fB');
box(-6.3,-6.0,15,19.6,56,56.3,'steel');box(6.0,6.3,15,19.6,56,56.3,'steel');box(-6.3,6.3,16.15,19.6,56,56.3,'board');
hsign(0,17.9,55.97,11.4,'-s','預售屋 熱銷中','bill');hint(48,55.5,'↓ 滑鏟穿過看板');light(0,18.5,50,'#e8f0ff');
box(-7,7,15,17.8,64,84,'tinRust');deco(-2,1,17.8,18.4,70,72,'steel');hint(57.5,63.5,'↑ 跳起來攀上鐵皮屋');light(4,19,72,'#ffb35c');
hint(78,84,'↑ 跳！');
roofBldg(89,132,16,'fC');
box(-4,4,16,16.9,97,98.2,'ac');
box(3.6,7,16,18.8,108,116,'tinBlue');deco(3.58,3.62,16,18.1,112,113.2,'dark');bulb(3.5,18.4,112.6,'#ff6a5c',0);light(2,18.6,112,'#ff5a7a');
laundry(122,16,1.5,6.2,1.95);
hint(124,132,'↑ 跳！在空中 ↓ 準備翻滾');
roofBldg(136,168,12,'fA');
box(-7,7,12,13.1,150,150.8,'concrete');waterTower(4.6,12,158,true);light(-3,14.5,150,'#ffd27a');
hint(161,168,'↑ 跳！');
roofBldg(172,200,12,'fB');
box(-6.5,-6.2,12,14.6,184,184.2,'steel');box(6.2,6.5,12,14.6,184,184.2,'steel');box(-6.2,6.2,13.15,14.6,184,184.2,'sheet');hint(178,184,'↓ 滑鏟');
box(2.2,7,12,15,194,200,'tinBlue');box(-7,-2.2,12,15,194,200,'tinBlue');light(0,15,192,'#5ad8ff');
hint(187,200,'往下跳！在空中 ↓ 翻滾');
for(const s of[42.25,86.5,134,170]){L.streets.push(s);for(const sd of[-1,1])for(let x=-36;x<=36;x+=12)bulb(x+sd*3,6,s+sd*1.6,'#ffcf8a',2);}

/* --- ② 招牌窄巷 --- */
box(-18,-2,0,24,200,250,'fC',{wall:true});box(-18,-2,0,19,250,290,'fA',{wall:true});box(-18,-2,0,26,290,336,'fD',{wall:true});
box(2,18,0,21,200,240,'fB',{wall:true});box(2,18,0,25,240,300,'fD',{wall:true});box(2,18,0,18,300,336,'fA',{wall:true});
box(-2,2,6.7,7.0,202,216,'tinBlue');
box(-2,2,0,1.0,228,229,'crate');hint(222,228,'疊起來的箱子會自動翻越');
hangSign(-2,2,1.15,3.2,238,'小心碰頭','warn');hint(231,238,'↓ 滑鏟');
box(-2.6,-2,-14,0,250,264,'concrete',{wall:true});box(2,2.6,-14,0,250,264,'concrete',{wall:true});
box(-2,2,-14,0,249,250,'concrete');box(-2,2,-14,0,264,265,'concrete');box(-2,2,-15,-14,250,264,'dark');
hsign(1.94,2.6,246,2.6,'-x','施工中','warn');hsign(-1.94,2.6,246,2.6,'+x','注意坑洞','warn');
for(const sd of[-1,1])deco(sd*1.7,sd*1.9,0,1.0,248.2,248.4,'hazard');
hint(241,249.5,'↑ 跳！會自動貼牆跑過坑');
box(-2,2,0,2.9,278,278.5,'hazard');hint(271,278,'↑ 跳起來攀過圍牆');
box(-2,2,0,1.1,313,314.8,null);scooter(-0.9,313.1);scooter(0.1,313.1);scooter(1.1,313.1);
hangSign(-2,2,1.15,3.2,323,'限高 1.1M','warn');hint(316,323,'↓ 滑鏟');
for(let s=203;s<334;s+=4.1){const y=7.5+R()*5;deco(-2,2,y,y+0.03,s,s+0.03,'wire');if(R()<0.4)deco(-2,2,y+0.4,y+0.43,s+1.3,s+1.33,'wire');}
for(let s=206;s<334;s+=7+R()*5){if(s>244&&s<268)continue;const sd=R()<0.5?-1:1,y=4.2+R()*3;deco(sd*2,sd*1.35,y,y+1.9,s,s+2.2,'cage');deco(sd*1.4,sd*1.35,y,y+1.9,s,s+2.2,'fridge');}
for(let s=208;s<334;s+=9+R()*6){if(s>244&&s<268)continue;const sd=R()<0.5?-1:1;deco(sd*1.98,sd*2.0,0,2.3,s,s+1.3,'door');hsign(sd*1.96,2.6,s+0.65,0.7,sd<0?'+x':'-x',(20+Math.floor(R()*80))+'號','lbb');if(R()<0.6){deco(sd*1.95,sd*1.6,0,0.42,s+1.5,s+1.9,'pot');deco(sd*1.9,sd*1.65,0.42,0.9,s+1.55,s+1.85,'plant');}}
for(let s=284;s<310;s+=0.9)if(R()<0.8){const sd=s<297?-1:1;deco(sd*1.98,sd*1.7,0,0.06,s,s+0.6,'dark');}
for(let s=218;s<334;s+=3.2+R()*2.2){const sd=R()<0.5?-1:1;const y=s<220?14:3.8+R()*10;deco(sd*2,sd*1.45,y,y+0.6,s,s+0.9,'ac');}
for(let s=203;s<334;s+=7+R()*6){const sd=R()<0.5?-1:1;deco(sd*2,sd*1.88,0,22,s,s+0.14,'steel');}
for(let s=222;s<334;s+=5.5+R()*3){if((s>246&&s<268)||(s>273&&s<285))continue;const sd=R()<0.5?-1:1;const p=pick(VSET);const n=[...p[0]].length,h=n*0.95+0.25,y=4.2+h/2+R()*1.5;
  deco(sd*1.95,sd*0.95,y-h/2,y+h/2,s+0.03,s+0.2,'dark');vsign(sd*1.45,y,s,'-s',p);}
for(let s=220;s<334;s+=6+R()*5){const sd=R()<0.5?-1:1;hsign(sd*1.94,2.3+R()*0.6,s,2.2,sd>0?'-x':'+x');}
for(let s=212;s<334;s+=11+R()*6)laundry(s,0,-1.95,1.95,8+R()*4);
for(let s=219;s<334;s+=2.1)bulb(((Math.round(s)%4)<2?-1:1)*1.6,4.4+Math.sin(s)*0.3,s,pick(WARM),0);
light(0,4.5,206,'#ff8a5c');light(0,4,232,'#ff4d7a');light(0,3.5,257,'#ffb347');light(0,4,284,'#4dd8ff');light(0,4,301,'#ff5ad0');light(0,4,318,'#ffd27a');light(0,4,332,'#7dff9a');

/* --- ③ 遼寧街夜市 --- */
for(const sd of[-1,1]){let s=336;
  while(s<526){let e=Math.min(526,s+9+R()*9);const h=10+R()*14,face=sd<0?'+x':'-x',fx=sd*6.94,Z=sd<0?[450,468]:[452,465];
    if(s<Z[0]&&e>Z[0])e=Z[0];if(s>=Z[0]&&s<Z[1]){if(sd<0)bigSeafood(Z[0],Z[1]);else temple(Z[0],Z[1]);s=Z[1];continue;}
    box(sd*9.6,sd*24,0,3.6,s,e,'shopS');box(sd*7,sd*24,3.6,h,s,e,pick(FAC));deco(sd*7,sd*24,h,h+0.2,s,e,'roof');
    for(let ps=s+0.2;ps<e-0.3;ps+=4.4)deco(sd*7,sd*7.45,0,3.6,ps,ps+0.45,'concrete');bulb(sd*8.3,3.45,(s+e)/2,'#fff0d0',0);
    for(let ss=s+0.6;ss<e-0.6;ss+=0.95)if(R()<0.72)scooterX(sd*8.4,ss);
    hsign(fx,4.55,(s+e)/2,Math.min(e-s-1.2,6),face);
    for(let k=0;k<1+(R()<0.5?1:0);k++){const p=pick(VSET);const n=[...p[0]].length,hh=n*0.95+0.25,y=Math.min(h-hh/2-0.5,5.2+hh/2+R()*2),ss=s+1+R()*(e-s-2);deco(sd*6.95,sd*5.95,y-hh/2,y+hh/2,ss+0.03,ss+0.2,'dark');vsign(sd*6.45,y,ss,'-s',p);}
    if(h>13)vsign(fx,Math.min(h-3,10+R()*3),s+1+R()*(e-s-2),face);
    s=e;}}
box(-6.6,-6.0,0,6.6,342,342.6,'red');box(6.0,6.6,0,6.6,342,342.6,'red');deco(-6.6,6.6,5.2,6.6,342,342.6,'red');
hsign(0,5.9,341.96,10.6,'-s','遼寧街夜市','gate');
for(let s=346;s<520;s+=6.6){for(const sd of[-1,1]){if(R()<0.12)continue;if((sd<0&&s+5.2>448&&s<470)||(sd>0&&s+5.2>450&&s<466)||(sd>0&&s+5.2>392&&s<408))continue;
  box(sd*4.2,sd*6.0,0,0.95,s,s+5.2,pick(['stallR','stallY','stallB']));deco(sd*4.35,sd*5.9,0.95,1.15,s+0.3,s+3.4,'food');
  {const px=sd*5.0,ps=s+4.2;cyl(px,0.95,ps,0.28,0.32,'steel');L.steam.push({x:px,y:1.3,s:ps});}
  deco(sd*3.9,sd*6.6,2.4,2.52,s-0.2,s+5.4,pick(['awnR','awnB','awnG']));
  deco(sd*3.95,sd*4.05,0.95,2.4,s,s+0.1,'steel');deco(sd*3.95,sd*4.05,0.95,2.4,s+5.1,s+5.2,'steel');
  for(let k=0;k<3;k++)bulb(sd*4.6,2.25,s+0.8+k*1.8,pick(WARM),0);
  const f=pick(FOODS);hsign(sd*3.88,2.13,s+2.6,Math.min(2.6,0.55*[...f].length+0.4),sd<0?'+x':'-x',f,'stall');}}
for(let s=348;s<522;s+=12)for(let x=-3.6;x<=3.61;x+=1.2)bulb(x,4.5+Math.cos(x)*0.15,s,(Math.round(x*10)%3===0)?'#ffb347':'#ff3b3b',1);
for(let s=344,i=0;s<528;s+=10,i++)light((i%2?-2:2),4.2,s,NEON[i%NEON.length]);
box(-1.4,1.4,0,1.0,355,356.5,'table');deco(-1.3,1.3,1.0,1.5,355.2,356.3,'glass');deco(-1.6,1.6,2.0,2.1,354.8,356.7,'awnR');bulb(0,1.9,355.7,'#fff0c2',0);hint(348,355,'推車會自動翻越');
deco(-4.1,-3.95,0,2.1,388,388.15,'steel');deco(3.95,4.1,0,2.1,388,388.15,'steel');hangSign(-3.95,3.95,1.15,2.05,388,'週年慶 全面八折','bill');hint(381,388,'↓ 滑鏟');
box(-3.95,3.95,0,1.1,428,429.8,null);for(let x=-3.5;x<3.6;x+=0.62){box(x-0.29,x+0.29,0,0.42,428.2,428.8,'crateG');deco(x-0.29,x+0.29,0.42,0.84,428.25,428.75,'crateG');}for(let x=-3.2;x<3.3;x+=1.6){cyl(x,0.84,429.3,0.2,0.26,'stoolR');}hint(421,428,'矮的東西會自動翻越');
for(const sd of[-1,1])curbRow(sd,336.5,345,5.2);curbRow(1,1100.5,1109,5.4);
deco(-4.1,-3.95,0,2.1,507,507.15,'steel');deco(3.95,4.1,0,2.1,507,507.15,'steel');hangSign(-3.95,3.95,1.15,2.05,507,'歡迎光臨','bill');hint(500,507,'↓ 滑鏟');
box(-1.4,1.4,0,1.0,516,517.5,'table');deco(-1.3,1.3,1.0,1.5,516.2,517.3,'glass');deco(-1.6,1.6,2.0,2.1,515.8,517.7,'awnB');bulb(0,1.9,516.7,'#fff0c2',0);
smallSeafood(1,393,407);
for(const sd of[-1,1])deco(sd*4.02,sd*4.18,0.012,0.022,340,526,'redP');
for(let s=344;s<524;s+=6.3){const y=6.4+R()*3.2;deco(-7,7,y,y+0.035,s,s+0.035,'wire');if(R()<0.5){const y2=y+0.3+R()*0.6;deco(-7,7,y2,y2+0.03,s+0.8,s+0.83,'wire');}}
for(const sd of[-1,1])for(const y of[7.2,8.1])deco(sd*6.2,sd*6.235,y,y+0.035,336,526,'wire');
for(let s=350;s<522;s+=12)for(let x=-3;x<=3.01;x+=2){cyl(x,5.3,s+6,0.26,0.5,'lantern');bulb(x,5.55,s+6,'#ff3b2a',0);}
deco(-6.6,-5.9,0,1.2,338,339.2,'tbox');deco(5.9,6.6,0,1.0,522.5,524,'tbox');
const NP=[[366,-2.6],[368.5,1.9],[371,-0.6],[374,2.9],[377,-2.1],[380,1.0],[438,-1.5],[441,2.4],[444,0.3],[447,-1.2],[450,1.7],[457,-0.8],[520,-2.8],[522,2.6]];
for(const[s,x]of NP){const n={x,s,ry:R()*6.28,c:R(),hit:false,hitT:0,dir:1};const b=box(x-0.28,x+0.28,0,1.7,s-0.2,s+0.2,null);b.npc=n;n.box=b;L.npcs.push(n);}
/* --- ④ 文湖線高架（無教學） --- */
L.noTutS=526;L.roadS={s0:566,s1:840};
for(const sd of[-1,1]){deco(sd*4.4,sd*4.6,0,5.2,527,527.2,'steel');deco(sd*4.6,sd*2.2,4.9,5.2,527,527.2,'steel');bulb(sd*2.6,4.6,527.3,sd<0?'#ff3030':'#58ff8a',2);}
/* 南京復興站：A 線＝左邊 3 號出口樓梯；B 線＝計程車 → 騎樓頂 → 鐵窗 → 撞破玻璃衝進大廳 */
for(let i=0;i<13;i++)box(-4.2,-0.8,0,0.4615*(i+1),534+0.923*i,546,'stair');
for(let i=0;i<13;i++)deco(-4.45,-4.2,0,0.4615*(i+1)+1.0,534+0.923*i,534+0.923*(i+1),'steel');
for(let ss=534.5;ss<546;ss+=2.3)bulb(-4.1,0.4615*Math.ceil((ss-534)/0.923)+2.1,ss,'#eef4ff',0);
deco(-4.6,-0.6,2.9,3.1,530.5,534,'roofM');deco(-4.6,-4.4,0,2.9,530.5,530.8,'steel');
hsign(-2.5,2.35,530.45,3.2,'-s','捷運 出口 3','lbb');
box(-0.8,1.8,0,2.9,531,545.6,'shopS');box(-0.8,1.8,2.9,3.2,531,545.6,'concrete');
for(let ss=531.6;ss<545.6;ss+=1.7)deco(-0.75,1.75,3.2,4.1,ss,ss+0.06,'steel');
box(1.3,1.8,3.2,4.4,534.6,535.8,'ac');deco(1.35,1.75,4.4,4.45,534.7,535.7,'steel');deco(-0.7,0.2,3.2,3.9,536.4,537.2,'pot');deco(-0.6,0.1,3.9,4.7,536.5,537.1,'plant');
box(-0.8,1.8,3.2,6.4,541.2,545.6,'cage');box(-0.8,1.8,6.4,6.5,541.2,545.6,'tinBlue');
box(1.8,9,0,9.4,531,545.6,'fC');box(1.8,9,9.4,9.7,531,545.6,'roof');deco(2.2,6,9.7,12,532,540,'tinBlue');
for(const ss of[533,537,541])hsign(1.75,7.9,ss+1.5,2.4,'-x');
vsign(1.75,5.3,532.5,'-x',['旅社','lbb']);
box(-0.2,2.0,0,1.35,525.5,529.9,'taxi');deco(0.1,1.7,1.35,1.9,526.6,528.8,'taxi');deco(0.5,1.3,1.9,2.1,527.5,527.9,'yellow');
box(-14,-5,0,3.4,527,545,'shop');box(-14,-5,3.4,7.2,527,545,'fB');deco(-14,-5,7.2,7.4,527,545,'roof');hsign(-5.06,2.8,536,7,'+x','便利商店','lbb');bulb(-5.4,3.1,536,'#e8f8ff',2);
/* 車站本體與大廳 */
box(-9,9,0,5.7,546,566,'stationW');box(-9,9,5.7,6.0,546,566,'tile');
box(-9,9,9.6,10,546,555.5,'ceil');box(-9,3.8,9.6,10,555.5,566,'ceil');box(6.6,9,9.6,10,555.5,566,'ceil');
for(const sd of[-1,1])box(sd*9,sd*8.6,6,9.6,546,566,'glassS');
box(-9,-4.2,6,9.6,546,546.3,'glassS');box(4.4,9,6,9.6,546,546.3,'glassS');box(-4.2,-0.8,8.7,9.6,546,546.3,'stationW');
L.glass=[box(-0.8,4.4,6,9.6,546.05,546.25,null)];L.glass[0].brk=true;
hsign(-2.5,9.15,545.92,3,'-s','捷運入口','lb');
box(-4.2,7.2,6,7.05,551.5,552.2,'gate');for(let x=-3.8;x<7.1;x+=1.1)deco(x-0.08,x+0.08,7.05,7.3,551.5,552.2,'neonC');
deco(-8.4,-7.2,6,8.0,547.5,548.7,'fare');deco(-8.4,-7.2,6,8.0,549.1,550.3,'fare');deco(7.3,8.5,6,8.0,547.5,548.7,'fare');
deco(-8.4,-5.4,6,8.6,553.5,556.5,'booth');hsign(-6.9,8.1,553.45,2.6,'-s','詢問處','lb');
box(-9,3.9,6,9.6,565.6,566,'glassS');box(6.5,9,6,9.6,565.6,566,'glassS');
for(let i=0;i<22;i++)box(4.1,6.3,6,6+0.22727*(i+1),556.5+0.43182*i,566,'escal');
for(const x of[3.85,6.3]){for(let i=0;i<11;i++)deco(x,x+0.25,6+0.4545*i,6+0.4545*(i+1)+1.0,556.5+0.8636*i,556.5+0.8636*(i+1),'glass');deco(x,x+0.25,11,12.1,565,566,'glass');}
deco(3.8,6.6,8.75,9.5,554.6,554.75,'board');hsign(5.2,9.12,554.53,2.5,'-s','往動物園','lbb');
for(let ss=547;ss<566;ss+=3)for(const x of[-5,0,5])bulb(x,9.45,ss,'#f2f6ff',0);
light(0,9.2,550,'#e8f0ff');light(4,9.2,561,'#e8f0ff');
box(-4.8,4.8,8.6,9.7,566,812,'viaduct');box(-4.8,4.8,9.7,10,566,812,'deck');
for(let s=590;s<812;s+=24)deco(-1.3,1.3,0,8.6,s,s+2.6,'viaduct');
for(const sd of[-1,1]){box(sd*4.8,sd*4.5,10,11.2,630,640,'concrete');box(sd*4.8,sd*4.5,10,11.2,760,770,'concrete');box(sd*4.8,sd*7.3,8.6,10,566,630,'viaduct');box(sd*4.8,sd*7.3,8.6,10,770,812,'viaduct');
  box(sd*4.95,sd*4.5,10,14.6,640,760,'barrier',{wall:true});
  for(const tx of[-2.25,2.25])deco(tx+sd*0.72-0.05,tx+sd*0.72+0.05,10,10.16,566,812,'steel');}
for(const tx of[-2.25,2.25])deco(tx-0.25,tx+0.25,10,10.06,566,812,'dark');
mrtStation(566,630,'南京復興',8,546);stationBase(566,630,'南京復興',584);box(3.6,7.0,11,12.1,621.6,621.9,'fence');
deco(-7.3,7.3,10,14.2,546,546.4,'stationW');deco(-6.2,6.2,11.1,13.4,545.98,546.02,'board');hsign(0,12.25,545.96,11,'-s','南京復興站','lbb');
for(const x of[-7.6,-4,4,7.6])deco(x-0.5,x+0.5,0,8.6,600+Math.abs(x)*2,601+Math.abs(x)*2,'viaduct');
deco(-4.6,-4.45,10,12.5,631,631.3,'steel');deco(4.45,4.6,10,12.5,631,631.3,'steel');box(-4.5,4.5,11.15,12.4,631,631.3,'steel');
bulb(-2.25,12.0,630.9,'#ff2a2a',2);bulb(2.25,12.0,630.9,'#3aff7a',2);
box(0.5,4.2,10,11.0,637,638.5,'ac');box(0.5,4.2,10,11.0,664,665.5,'ac');
for(const s of[682,698,714]){box(-4.45,-3.7,10,11.2,s,s+2.5,'cabinet');box(-4.45,-3.7,10,12.4,s+2.5,s+10,'cabinet');for(let k=0;k<3;k++)bulb(-4.1,12.55,s+3.5+k*3,'#ffcf6a',0);}
for(let s=606;s<812;s+=18)for(const sd of[-1,1]){if(s<630||s>636)continue;deco(sd*4.62,sd*4.72,11.2,13.2,s,s+0.1,'steel');bulb(sd*4.3,13.2,s,'#ffb35c',2);}
for(let s=644;s<760;s+=12)for(const sd of[-1,1])bulb(sd*4.4,14.4,s,'#ffcf8a',0);
for(let s=604;s<812;s+=12)light(s%24?2.5:-2.5,12.8,s,s<640||s>760?'#ffb35c':'#9fd0ff');
mrtStation(770,812,'中山國中',6,770);stationBase(770,812,'中山國中',778);
deco(-7.3,-3.6,10,15.6,770,770.4,'stationW');deco(3.6,7.3,10,15.6,770,770.4,'stationW');deco(-3.6,3.6,15.6,16.4,770,770.4,'stationW');
deco(-3.4,3.4,15.65,16.35,769.96,770,'board');hsign(0,16,769.94,6.4,'-s','中山國中站','lbb');
deco(-7.3,-1.05,10,16.4,811.6,812,'stationW');deco(1.05,7.3,10,16.4,811.6,812,'stationW');deco(-1.05,1.05,12.6,16.4,811.6,812,'stationW');
/* --- ⑤ 大樓天台（無教學） --- */
box(-1,1,9.6,10,812,826,'grate');box(-1,1,9.6,10,830.5,846,'grate');
for(const sd of[-1,1]){deco(sd*1.0,sd*1.08,10,11,812,826,'steel');deco(sd*1.0,sd*1.08,10,11,830.5,846,'steel');for(let s=812;s<846;s+=2.5)if(s<825||s>831)deco(sd*0.98,sd*1.1,9.6,11,s,s+0.08,'steel');}
for(let s=814;s<846;s+=8)bulb(0,11.3,s,'#ffb35c',0);
box(-9,9,0,9.7,846,895,'office');box(-9,9,9.7,10,846,895,'concrete');
for(const sd of[-1,1])box(sd*9,sd*8.7,10,10.9,846,880,'concrete');
box(-6,6,10,11.2,860,862,'chiller');
for(const sd of[-1,1])deco(sd*5.6,sd*5.9,10,15.8,871,871.4,'steel');box(-5.9,5.9,11.15,15.8,871,871.4,'board');hsign(0,13.5,870.96,11,'-s','跨年煙火秀','neonP');
for(let s=850;s<895;s+=12)light(s%24?3:-3,13,s,'#ff9a5c');
box(-40,-2,0,86,880,935,'office',{wall:true});box(2,40,0,92,885,935,'office',{wall:true});
for(const sd of[-1,1]){deco(sd*2.0,sd*2.25,10,84,879.7,880.1,'neonC');deco(sd*2.0,sd*2.25,10,84,884.7,885.1,'neonC');deco(sd*1.98,sd*2.02,10.2,10.5,880,935,'neonC');}
for(const sd of[-1,1]){hsign(sd*1.96,26,905,8,sd<0?'+x':'-x',sd<0?'信義科技':'星辰金融','neonC');for(let y=14;y<80;y+=9)bulb(sd*1.9,y,890+((y*7)%40),'#bfe0ff',0);}
box(-2,2,7,9,912,935,'glass2');deco(-2,2,9,9.08,912,935,'steel');
deco(-1.6,-0.6,9,9.5,918,919.5,'steel');deco(0.8,1.7,9,9.4,921,922,'ac');
box(-2,2,10.15,11.2,928,928.3,'steel');deco(-0.1,0.1,11.2,30,928,928.3,'steel');
for(let s=913;s<935;s+=4)bulb(0,9.2,s,'#9fd0ff',0);light(0,11,924,'#9fd0ff');
box(-12,12,0,11.7,935,992,'fB');box(-12,12,11.7,12,935,992,'roof');
for(const sd of[-1,1])box(sd*12,sd*11.7,12,12.9,935,992,'concrete');
L.signs.push({x:0,y:12.03,s:952,face:'+y',text:'H',style:'heli',vert:false,w:6,h:6});
box(-5,5,12,13,945,946.4,'chiller');waterTower(-8.5,12,958,true);waterTower(8.5,12,972,true);
for(const sd of[-1,1])deco(sd*4.6,sd*4.8,12,13.3,962,962.3,'steel');box(-4.6,4.6,13.15,13.7,962,962.3,'steel');
deco(-0.08,0.08,12,26,980,980.16,'steel');bulb(0,26.3,980,'#ff2a2a',2);
for(const sd of[-1,1]){deco(sd*1.4,sd*1.2,12,15.2,989.5,990.3,'steel');}deco(-1.4,1.4,15.0,15.3,989.5,990.3,'steel');
for(let s=940;s<992;s+=13)light(s%26?3:-3,14,s,'#ffd27a');
L.zip={x0:0,y0:14.7,s0:991,x1:0,y1:7.0,s1:1058};L.zip.len=Math.hypot(L.zip.s1-L.zip.s0,L.zip.y1-L.zip.y0);
for(let u=0.04;u<1;u+=0.07){const z=L.zip;bulb(z.x0,z.y0+(z.y1-z.y0)*u-0.12,z.s0+(z.s1-z.s0)*u,(Math.round(u*100)%2)?'#ff4a5a':'#ffffff',0);}
for(const sd of[-1,1])deco(sd*1.4,sd*1.2,4,7.4,1057.5,1058.3,'steel');deco(-1.4,1.4,7.2,7.5,1057.5,1058.3,'steel');
box(-10,10,0,3.7,1050,1110,'fC');box(-10,10,3.7,4,1050,1110,'roof');for(const sd of[-1,1])box(sd*10,sd*9.7,4,4.9,1050,1110,'concrete');
for(let s=1062;s<1108;s+=4)for(const x of[-6,6])bulb(x,5.6,s,s%8?'#ffd27a':'#ff7ad9',0);
for(let x=-6;x<=6;x+=1.5)bulb(x,6.2,1076,'#ffd27a',0);light(0,7,1070,'#ffcf8a');light(0,7,1090,'#ff7ad9');
hsign(0,6.4,1084.9,6,'-s','倒數跨年','gate');
L.lowR=[930,1110];sideBldgs(806,880,10);sideBldgs(935,1110,8);
box(-14,-40,0,30,992,1050,'office',{col:false});box(14,40,0,7,992,1050,'fA',{col:false});deco(14,40,7,7.2,992,1050,'roof');
/* --- ⑥ 松山機場（無教學） --- */
box(-4,4,2.4,2.7,1113,1119,'roofM');for(const sd of[-1,1])for(const ss of[1113.2,1118.6])deco(sd*3.8,sd*3.95,0,2.4,ss,ss+0.15,'steel');hsign(3.0,1.9,1116,2.2,'-x','公車站','lbb');
for(let i=0;i<12;i++)box(-1.6,1.6,0,0.46*(i+1),1124+0.7*i,1132.4,'concrete');
box(-1.6,1.6,5.2,5.52,1132.4,1158,'concrete');
for(let i=0;i<12;i++)box(-1.6,1.6,0,5.52-0.46*(i+1),1158+0.7*i,1158+0.7*(i+1),'concrete');
for(const sd of[-1,1]){deco(sd*1.6,sd*1.7,0,6.7,1124,1166.4,'steel');for(let ss=1133;ss<1158;ss+=2)deco(sd*1.58,sd*1.68,5.52,6.6,ss,ss+0.06,'steel');}
for(const sd of[-1,1])deco(sd*1.5,sd*1.6,5.52,9,1145,1145.3,'steel');hangSign(-1.6,1.6,6.67,7.9,1145,'民權東路','lbb');
for(let ss=1133;ss<1158;ss+=4)bulb(0,7.4,ss,'#ffd27a',0);light(0,7,1140,'#ffd27a');light(0,7,1155,'#ffb35c');
L.streets.push(1141,1149);roadX(1145,9);crossing(1145,7,16,7,4,-50,true);L.cross[L.cross.length-1].bridge=true;curbRow(-1,1124,1131,4.8);curbRow(1,1159,1166,4.8);
box(1.5,4.4,0,1.45,1174,1178.4,'taxi');deco(1.7,4.2,1.45,1.95,1175,1177.6,'taxi');
box(-6,6,0,2.6,1185,1185.3,'fence');deco(-6,6,2.6,2.78,1185,1185.3,'steel');
for(let x=-30;x<=30;x+=3)if(Math.abs(x)>6)deco(x-0.05,x+0.05,0,2.6,1185,1185.3,'steel');deco(-30,30,0,2.6,1185.1,1185.2,'fence');
/* 大型停機坪：一架架飛機機頭朝航廈停著，你從中間穿過去 */
deco(-170,170,0,0.02,1186,1336,'apronC');
for(let ss=1192;ss<1336;ss+=6)for(const x of[-7.6,7.6])bulb(x,0.15,ss,ss%12?'#5aa8ff':'#e8f4ff',0);
const PL=[ // x, 機頭位置 s, 機型, 塗裝, 停機位, 會撞
  [-17,1238,'A321',1,'11'],[-41,1262,'ATR',4,'9'],[-41,1296,'ATR',5,'8'],
  [44,1252,'A321',6,'16'],[50,1318,'A330',1,'17'],[-63,1236,'A321',0,'7'],[-66,1304,'ATR',2,'6'],[74,1286,'A321',3,'18'],[-92,1270,'A330',5,'5'],[98,1240,'ATR',4,'19'],[118,1308,'A321',2,'20']];
for(const [x,nose,type,liv,num,col] of PL)plane(x,nose,type,liv,num,col);
/* 準備起飛的飛機：從登機梯上右邊機翼，站上去就開始滑行加速，在塔台旁邊往右跳下去 */
plane(0,1249.5,'A321',0,'12',false);L.planes.pop();L.taxi={x:0,nose0:1249.5,type:'A321',liv:0,a:4,vmax:22,hop0:1276,lift:1300};
box(-3.2,3.2,0,1.2,1198,1201.5,'cart');for(let k=0;k<3;k++)deco(-3.2,3.2,1.2,1.45,1198+k*1.15,1198+k*1.15+0.9,'bag');box(-5.0,-3.2,0,1.6,1198.2,1201.3,'tug');deco(-4.9,-3.3,1.6,2.4,1198.4,1199.6,'glass');
box(-6.8,-4.4,0,1.2,1209,1219,'truck');cyl(-5.6,2.15,1214.2,1.05,8.6,'tank','s');deco(-6.8,-4.4,1.2,3.0,1217.4,1219,'taxi');
for(let i=0;i<8;i++)box(3.0,4.4,0,0.444*(i+1),1214.5+1.25*i,1224.5,'stair');for(const x of[2.85,4.4])deco(x,x+0.15,0,4.6,1214.5,1224.5,'steel');deco(2.8,4.6,0,0.7,1212.6,1214.5,'truck');
box(3.2,6.9,0,1.7,1252,1258,'uld');for(let k=0;k<3;k++)deco(3.3,6.8,1.7,1.72,1252.2+k*2,1253.8+k*2,'steel');
box(-7,1.8,0,1.2,1276,1279,'cart');for(let k=0;k<3;k++)deco(-7,1.8,1.2,1.5,1276.1+k*1.0,1276.1+k*1.0+0.8,'bag');box(-8.8,-7,0,1.6,1276.2,1279,'tug');
for(const [x,ss] of[[-1.6,1196],[1.6,1196],[-2.6,1241],[2.6,1241],[5.6,1262],[-5.8,1288],[6,1290],[-3,1253],[1.9,1284]])deco(x-0.2,x+0.2,0,0.7,ss,ss+0.4,'cone');
for(const x of[-26,26,-72,72])for(const ss of[1196,1252,1308]){deco(x-0.25,x+0.25,0,24,ss,ss+0.5,'steel');deco(x-2.2,x+2.2,24,25.6,ss-0.2,ss+0.7,'roofM');for(let k=0;k<5;k++)bulb(x-1.8+k*0.9,24.6,ss-0.25,'#fff1d8',2);L.pools.push({x:x*0.82,s:ss+3,r:Math.abs(x)<40?26:34,c:'#ffdcae'});}
light(-6,11,1200,'#ffe2b8');light(6,11,1228,'#ffe2b8');light(-5,11,1258,'#ffe2b8');light(6,11,1286,'#ffe2b8');light(0,8,1318,'#cfe4ff');
L.jet={trig:1290};
/* 塔台：從機翼往右跳下來，落在塔台底座的屋頂，再爬樓梯上航廈屋頂的觀景台 */
box(8,27,0,2.4,1262,1336,'concrete');deco(8,27,2.4,2.46,1262,1336,'roofM');for(let z=1264;z<1336;z+=4)bulb(8.2,2.6,z,'#ffd27a',0);deco(7.95,8,0.4,2.0,1266,1332,'neonC');hsign(7.95,1.3,1272,6,'-x','航空站 塔台','lbb');
box(20,24,2.4,40,1288,1292,'tower');deco(19,25,40,45,1287,1293,'towerCab');deco(18.5,25.5,45,46,1286.5,1293.5,'roofM');bulb(22,46.8,1290,'#ff2a2a',2);for(const z of[1287,1293])bulb(22,43,z,'#9fe8ff',0);
for(const z of[1304,1314])box(16,18.4,2.4,3.4,z,z+1.6,'ac');light(12,7,1300,'#ffe2b8');light(10,8,1330,'#ffe2b8');
L.bz.push({s0:1204,s1:1214.5,y0:-9,y1:30,lo:[-7,3.05],hi:[7,4.35]},{s0:1214.5,s1:1224.5,y0:-9,y1:30,lo:[3.05,3.05],hi:[4.35,4.35]},{s0:1224.5,s1:1258,y0:3,y1:30,lo:[2.0,2.0],hi:[7,7]},
  {s0:1258,s1:1320,y0:2.3,y1:30,lo:[2.0,2.0],hi:[14,14]},{s0:1320,s1:1336,y0:2.3,y1:30,lo:[8.3,9.0],hi:[14,10.2]},
  {s0:1224.5,s1:1336,y0:-9,y1:2.3,lo:[-7,-7],hi:[7.7,7.7]});
/* 跑道在左手邊，沿著前進方向 */
deco(-420,-95,-0.01,0.0,1186,2400,'grass');deco(-205,-145,0,0.025,1180,2400,'runway');L.rwy={x:-175,s0:1180,s1:2400,w:60};
/* ===== ⑦ 內湖（無教學）：濱江街 → 疏散門 → 民權大橋 → 成功路 → 便利商店 → 後巷 → 內湖站 ===== */
box(-3,3,5.4,5.7,1410.2,1417,'roofM');for(const sd of[-1,1])deco(sd*2.8,sd*3,0,5.4,1416.6,1416.9,'steel');bulb(0,5.3,1413,'#fff0d0',0);box(-1.4,1.4,0,3.1,1413,1425,'bus');deco(-1.42,1.42,1.6,2.6,1413.3,1424.7,'busWin');deco(-1.2,1.2,3.1,3.3,1415,1423,'roofM');
box(-1.1,1.1,0,1.4,1428,1432.4,'taxi');deco(-0.9,0.9,1.4,1.9,1429,1431.6,'taxi');
deco(-60,60,0.012,0.022,1435,1436.6,'redP');curbRow(-1,1437,1445,5.6);curbRow(1,1437,1445,5.6);
crossing(1452,6,18,10,2,-40);signal(-4.6,1445,'-s');signal(4.6,1459,'+s');
deco(-60,60,0,0.15,1459,1461,'concrete');curbRow(-1,1461,1468,5.6);streetName(-5.4,1462,'濱江街');
box(-200,-2.5,0,6,1470,1474,'levee');box(2.5,200,0,6,1470,1474,'levee');box(-2.5,2.5,3.2,6,1470,1474,'levee');deco(-2.5,2.5,6,6.3,1470,1474,'levee');
for(const sd of[-1,1])deco(sd*2.5,sd*4.6,0,3.2,1469.6,1470,'gateY');hsign(0,4.6,1469.55,4.4,'-s','疏散門','lb');for(const sd of[-1,1])bulb(sd*2.2,3.0,1470.5,'#ffd27a',0);
deco(-60,60,0.01,0.03,1474,1503,'grass');deco(-1.6,1.6,0.031,0.04,1474,1503,'bikeP');for(let ss=1478;ss<1502;ss+=6)for(const sd of[-1,1]){deco(sd*5.2,sd*5.35,0,3.4,ss,ss+0.15,'steel');bulb(sd*5.2,3.5,ss,'#fff0d0',0);}
for(let i=0;i<17;i++)box(2.4,4.6,0,0.47*(i+1),1486+0.71*i,1498.2,'stair');deco(4.6,4.75,0,9,1486,1498.2,'steel');
box(-14,1.8,7.6,8,1462,1648,'bridgeD');box(1.8,4.6,7.6,8,1498,1555,'bridgeD');box(1.8,4.6,7.6,8,1559.5,1612,'bridgeD');for(const sd of[1555,1559.5])deco(2.2,4.6,8,8.6,sd-0.1,sd+0.1,'gateY');hsign(3.4,9.3,1551.9,2.6,'-s','伸縮縫施工','warn');deco(1.8,2.2,8,9.0,1498,1612,'concrete');deco(4.6,4.8,8,9.1,1498,1612,'steel');
for(let ss=1500;ss<1612;ss+=2.2)deco(4.62,4.72,8,9.05,ss,ss+0.06,'steel');for(let ss=1505;ss<1612;ss+=14){deco(1.9,2.1,9,15,ss,ss+0.2,'steel');deco(1.2,2.1,14.8,15,ss,ss+0.2,'steel');bulb(1.3,14.7,ss+0.1,'#ffd9a0',2);}
for(let ss=1510;ss<1606;ss+=24){deco(-9,0,-6,7.6,ss,ss+3,'bridgeP');}
box(2.2,3.2,8,9.05,1532,1533.2,'roadwork');for(const x of[2.6,3.3,4.1])deco(x-0.2,x+0.2,8,8.7,1530+x,1530.4+x,'cone');hsign(3.4,9.5,1531.9,2.4,'-s','道路施工','warn');
L.bz.push({s0:1478,s1:1486,y0:-9,y1:7.5,lo:[-4.4,2.65],hi:[4.4,4.35]},{s0:1486,s1:1498.2,y0:-9,y1:8.5,lo:[2.65,2.65],hi:[4.35,4.35]},{s0:1498.2,s1:1612,y0:7,y1:30,lo:[2.5,2.5],hi:[4.3,4.3]},
  {s0:1612,s1:1624,y0:-9,y1:8.5,lo:[2.65,2.65],hi:[4.35,4.35]},{s0:1624,s1:1632,y0:-9,y1:7,lo:[2.65,-2.2],hi:[4.35,2.2]},{s0:1636,s1:1700,y0:-9,y1:5,lo:[-1.3,-1.3],hi:[2.3,2.3]},
  {s0:1711,s1:1716,y0:-9,y1:3,lo:[-3.6,-0.8],hi:[3.6,0.8]},{s0:1716,s1:1742,y0:-9,y1:3,lo:[-3.4,-3.4],hi:[3.4,3.4]},{s0:1742,s1:1746.2,y0:-9,y1:3,lo:[-3.4,-0.6],hi:[3.4,0.6]},
  {s0:1746.2,s1:1749,y0:-9,y1:3,lo:[-3.4,-3.4],hi:[3.4,3.4]},{s0:1749,s1:1752.3,y0:-9,y1:3,lo:[-3.4,-0.9],hi:[3.4,0.9]},
  {s0:1802.5,s1:1822,y0:6,y1:30,lo:[-5,2.0],hi:[7,5.6]},{s0:1822,s1:1836.5,y0:6,y1:30,lo:[2.0,2.0],hi:[5.6,5.6]},{s0:1836.5,s1:1850,y0:9,y1:30,lo:[2.0,2.0],hi:[8.6,8.6]},{s0:1850,s1:1858,y0:9,y1:30,lo:[2.0,3.95],hi:[8.6,6.6]});
deco(-1200,1200,-2.62,-2.6,1503,1607,'river');L.rivS=[1503,1607];for(const ss of[1503,1605])deco(-90,90,-2.6,0,ss,ss+2,'concrete');
for(let i=0;i<17;i++)box(2.4,4.6,0,8-0.47*(i+1),1612+0.71*i,1612+0.71*(i+1),'stair');deco(4.6,4.75,0,9,1612,1624,'steel');
deco(-60,60,0.01,0.03,1607,1632,'grass');deco(-1.6,1.6,0.031,0.04,1607,1632,'bikeP');
box(-200,-2.5,0,6,1632,1636,'levee');box(2.5,200,0,6,1632,1636,'levee');box(-2.5,2.5,3.2,6,1632,1636,'levee');for(const sd of[-1,1])deco(sd*2.5,sd*4.6,0,3.2,1631.6,1632,'gateY');
/* 成功路：騎樓跑，左邊停滿機車，再過去是車道 */
for(let ss=1640;ss<1700;ss+=4)deco(-2.0,-1.6,0,3.6,ss,ss+0.4,'concrete');box(2.6,20,0,3.6,1640,1700,'shopS');box(-2,20,3.6,4.0,1640,1700,'concrete');
let ss7=1640;for(const [len,mat,h] of[[9,'fB',16],[7,'fC',12],[10,'fA',22],[8,'fD',14],[9,'fC',13],[8,'fB',18],[9,'fA',12]]){if(ss7>=1700)break;const e=Math.min(1700,ss7+len);box(2.6,22,4.0,h,ss7,e,mat);deco(2.6,22,h,h+0.2,ss7,e,'roof');hsign(2.56,5.2,(ss7+e)/2,Math.min(len-1.5,6),'-x');vsign(2.1,8.5+Math.random()*2,ss7+1,'-x');ss7=e;}
curbRow(-1,1641,1699,2.9);deco(-4.3,-4.15,0.012,0.022,1640,1700,'redP');for(let ss=1641;ss<1700;ss+=10)deco(-4.0,-3.9,0,1.1,ss,ss+0.12,'steel');
box(1.4,2.6,0,1.1,1648,1649.6,'scooterB');deco(1.5,2.5,1.1,1.35,1648.2,1649.4,'dark');
box(-1.6,2.6,0,0.32,1656,1666,'tile');box(-1.6,2.6,0,0.16,1666,1667,'tile');
box(0.9,2.6,0,1.25,1671,1672.4,'deliv');deco(1.3,2.3,1.25,1.9,1671.2,1672.2,'delivBox');
deco(2.0,2.6,0,2.4,1676,1679,'betel');for(let k=0;k<6;k++)bulb(2.2,2.5,1676.3+k*0.5,['#ff2a2a','#2aff6a','#2a8aff','#ffd23a','#ff4ad8','#ffffff'][k],0);hsign(2.05,2.7,1677.5,2.4,'-x','檳榔 香菸','neonG');
deco(2.62,2.7,0.2,3.4,1683,1693,'claw');hsign(2.56,3.0,1688,4.6,'-x','夾娃娃機','neonP');light(1.5,3,1688,'#ff6ad8');
hsign(2.56,3.0,1646,3.4,'-x','藥局','lbr');hsign(2.56,3.0,1661,4,'-x','手搖飲','lby');light(1.5,3.2,1660,'#ffe2a8');
for(let ss=1641;ss<1700;ss+=4.5)bulb(0.4,3.45,ss,'#fff0d0',0);
roadLanes(-4.4,-16,1630,1720);for(const sd of[-1,1])sideRow(-17.5,1640,1700);
/* 成功路 × 內湖路口 */
deco(-2,24,0.0,0.15,1700,1701,'concrete');crossing(1708,8,20,11,4,-42);signal(-4.4,1700.5,'-s');signal(4.4,1715.5,'+s');streetName(4.2,1700.2,'內湖路一段');
deco(-3.8,-1.2,0.022,0.03,1702.3,1704.6,'white');deco(-3.8,-1.2,0.022,0.03,1711.6,1713.8,'white');
/* 轉角的便利商店：前門進、後門出 */
deco(-2,24,0.0,0.15,1715,1716,'concrete');
box(-30,-4.25,0,8,1716,1754,'fB',{col:false});box(4.25,30,0,9,1716,1754,'fD',{col:false});
box(-3.9,3.9,3.2,7.6,1716,1754,'fC');deco(-3.9,3.9,7.6,7.8,1716,1754,'roof');
deco(-3.9,3.9,2.6,3.2,1715.9,1716.05,'storeBand');hsign(0,2.92,1715.85,5.4,'-s','夜貓便利 24H','store');
for(const sd of[-1,1])box(sd*1.1,sd*3.9,0,3.6,1716,1716.12,'glassS');box(-3.9,3.9,3.1,3.2,1716,1752,'ceil');L.doors.push({s:1716.06,x0:-1.1,x1:1.1,h:2.5,chime:true});
box(-3.9,3.9,0,0.12,1716,1752,'storeF');for(const sd of[-1,1])box(sd*3.9,sd*4.2,0,3.2,1716,1752,'stationW');
for(let ss=1717;ss<1752;ss+=1.5)for(const x of[-2.4,0,2.4])bulb(x,3.1,ss,'#f6fbff',0);light(0,3,1722,'#f2f8ff');light(0,3,1738,'#f2f8ff');
deco(3.45,3.9,0.12,2.3,1720,1746,'fridge');deco(-3.9,-3.45,0.12,2.3,1736,1746,'fridge');
box(-3.9,-1.6,0.12,1.05,1718.5,1724,'counter');deco(-3.8,-2.0,1.05,1.12,1719,1723.5,'steel');cyl(-1.95,1.05,1720.2,0.28,0.25,'eggPot');L.steam.push({x:-1.95,y:1.35,s:1720.2});deco(-3.4,-2.6,1.12,1.5,1722.4,1723.4,'register');
cyl(-2.4,1.05,1721.5,0.32,0.18,'oden');L.steam.push({x:-2.4,y:1.3,s:1721.5});
for(const x of[-1.4,1.6])box(x-0.35,x+0.35,0.12,1.7,1727,1742,'shelf');deco(-3.85,-3.5,0.12,1.4,1727,1734,'shelf');
deco(-3.7,-3.2,0.12,1.9,1717,1718,'atm');hsign(-3.45,2.25,1717.5,0.9,'+x','ATM','lbb');
box(0.9,1.5,0.12,0.75,1745,1745.5,'wetSign');
deco(-0.9,0.9,2.4,3.2,1746,1746.2,'stationW');hsign(0,2.8,1745.95,1.2,'-s','倉庫','lb');
box(-3.9,-0.9,0.12,3.2,1746,1746.2,'stationW');box(0.9,3.9,0.12,3.2,1746,1746.2,'stationW');
for(const [x,ss,h] of[[-2.8,1748,1.6],[2.6,1747.5,1.2],[-2.2,1750,1.0],[2.9,1750.5,2.0]])box(x-0.6,x+0.6,0.12,0.12+h,ss,ss+1.1,'cardboard');
L.glass.push(Object.assign(box(-1.2,1.2,0.12,2.4,1752.05,1752.25,null),{brk:true,kind:'door'}));hsign(0,1.6,1751.95,1.5,'-s','員工專用','lb');
deco(-3.9,-1.2,0,3.2,1752,1752.3,'stationW');deco(1.2,3.9,0,3.2,1752,1752.3,'stationW');deco(-1.2,1.2,2.4,3.2,1752,1752.3,'stationW');
/* 後巷：牆跑過施工坑，爬上頂樓加蓋 */
box(-14,-1.7,0,10,1752,1802.5,'fA',{wall:true});box(1.7,14,0,11,1752,1802.5,'fD',{wall:true});
for(const [x,ss] of[[-1.7,1758],[1.7,1764],[-1.7,1786],[1.7,1792]])deco(x>0?1.2:-1.7,x>0?1.7:-1.2,2.6,3.3,ss,ss+1.1,'ac');
for(let ss=1755;ss<1800;ss+=5)deco(-1.7,-1.6,0,9,ss,ss+0.12,'pipe');
box(-1.7,1.7,0,0.9,1760,1761.4,'trashBin');
L.pit7={s0:1770,s1:1782};deco(-1.7,1.7,-0.2,-0.1,1770,1782,'dark');for(const sd of[-1,1])deco(sd*1.7,sd*1.2,0,1.0,1769.6,1770,'gateY');hsign(0,1.6,1769.5,2.6,'-s','施工中','warn');
box(-1.6,1.6,0,1.3,1790,1794,'crate');box(-1.6,1.6,0,2.6,1794,1798,'crate');box(-1.6,1.6,0,3.9,1798,1802.5,'crate');
box(-6,8,0,6.7,1802.5,1832,'fC');box(-6,8,6.7,7.0,1802.5,1832,'roof');box(1.6,6,7.0,9.3,1822,1832,'tinBlue');deco(1.4,6.2,9.3,9.55,1821.8,1832.2,'tinRust');
waterTower(-4,7.0,1812,true);for(let ss=1803;ss<1832;ss+=7)bulb(7.2,7.3,ss,'#ffd27a',0);deco(-5.8,-3,7.0,8.4,1804,1808,'pot');
box(1.6,9,0,11.6,1836.5,1858,'fB');box(1.6,9,11.6,11.9,1836.5,1858,'roof');for(const sd of[1.6,9])deco(sd-0.2,sd+0.2,11.9,12.8,1836.5,1858,'concrete');
box(2.6,7.4,11.9,13.2,1846,1848,'chiller');
mrtStation(1862,1912,'內湖',6,1862);stationBase(1862,1912,'內湖',1880);deco(-7.3,7.3,10,14.2,1862,1862.4,'stationW');hsign(0,15.6,1861.95,6,'-s','內湖站','lbb');deco(-3.2,3.2,15,16.2,1861.98,1862.02,'board');
box(-4.8,4.8,8.6,9.7,1862,1975,'viaduct');box(-4.8,4.8,9.7,10,1862,1975,'deck');for(const sd of[-1,1])box(sd*4.8,sd*7.3,8.6,10,1862,1912,'viaduct');
for(let ss=1870;ss<1975;ss+=24)deco(-1.3,1.3,0,8.6,ss,ss+2.6,'viaduct');for(const tx of[-2.25,2.25])deco(tx-0.25,tx+0.25,10,10.06,1862,1975,'dark');
sideBldgs(1838,1975,12);
for(const sd of[-1,1])box(sd*9.5,sd*16,0,6,1800,1836,'fA',{col:false});
signal(-6,1137.5,'+s');signal(6,1152.5,'-s');signal(-6.5,527.2,'-s');signal(6.5,527.2,'-s');for(const st of[42.25,86.5,134,170])signal(7.5,st+3.6,'-s');
/* ===== ⑧ 南港（無教學）：文湖線高架 → 軟體園區頂樓 → 雙塔牆跑 → 南港展覽館波浪屋頂 → 南港展覽館站 ===== */
box(3.6,7.0,11,12.1,1905.6,1905.9,'fence');
for(const sd of[-1,1]){box(sd*4.8,sd*4.5,10,11.2,1912,1975,'concrete');for(let ss=1914;ss<1975;ss+=18){deco(sd*4.62,sd*4.72,11.2,13.2,ss,ss+0.1,'steel');bulb(sd*4.3,13.2,ss,'#ffb35c',2);}}
for(const sd of[-1,1])deco(sd*4.45,sd*4.6,10,12.5,1932,1932.3,'steel');box(-4.5,4.5,11.15,12.4,1932,1932.3,'steel');bulb(-2.25,12,1931.9,'#ff2a2a',2);bulb(2.25,12,1931.9,'#3aff7a',2);
box(-1.2,1.2,10,11.1,1950,1952.5,'cart');deco(-1.1,1.1,11.1,11.4,1950.3,1952.2,'gateY');for(let ss=1920;ss<1975;ss+=12)light(ss%24?2.5:-2.5,12.8,ss,'#ffb35c');
for(let k=0;k<10;k++){const x=-(k*k)*0.6,z=1975+k*6;deco(x-4.8,x+4.8,8.6,10,z,z+6.3,'viaduct');if(k%2)deco(x-1.3,x+1.3,0,8.6,z+2,z+4.4,'viaduct');}
box(-8,14,0,9.2,1976.5,2010,'office');box(-8,14,9.2,9.5,1976.5,2010,'roof');for(const x of[-8,14])deco(x-0.15,x+0.15,9.5,10.4,1976.5,2010,'concrete');
box(5,11,9.5,12.2,1983,1989,'chiller');for(const z of[1984.5,1987.5])cyl(8,12.2,z,1.2,0.4,'steel');box(-2.2,0.6,9.5,10.6,1992,1994,'ac');deco(-7,-3,9.5,9.9,1980,1990,'solar');deco(-7,-3,9.5,9.9,1993,2003,'solar');
deco(10.5,10.7,9.5,18,2000,2000.2,'steel');bulb(10.6,18.3,2000.1,'#ff2a2a',2);
deco(-6.5,-0.5,12,14.6,1985,1985.3,'board');hsign(-3.5,13.3,1984.95,5.6,'-s','雲端科技','neonC');for(const x of[-6,-1])deco(x-0.1,x+0.1,9.5,12,1985,1985.3,'steel');
box(-7,7,11.2,11.8,2004,2004.6,'steel');for(const x of[-7.4,7.4])deco(x-0.3,x+0.3,9.5,11.8,2004,2004.6,'steel');deco(-0.5,0.5,9.5,15,2003.8,2004.8,'steel');
box(-8,12,0,11.7,2016,2050,'office');box(-8,12,11.7,12,2016,2050,'roof');for(const x of[-8,12])deco(x-0.15,x+0.15,12,12.9,2016,2050,'concrete');
deco(-3,3,12,12.03,2026,2036,'glass2');for(let ss=2027;ss<2036;ss+=2)bulb(0,11.9,ss,'#bfe0ff',0);for(const x of[-3.1,3.1])deco(x-0.08,x+0.08,12,12.25,2026,2036,'steel');
for(const [x,z] of[[-6,2020],[-6,2023],[9,2040],[9,2043]]){deco(x-0.5,x+0.5,12,12.6,z,z+1,'pot');deco(x-0.4,x+0.4,12.6,13.6,z+0.1,z+0.9,'plant');}waterTower(8,12,2024,true);
box(-30,-2,0,60,2050,2064,'office',{wall:true});box(2,30,0,64,2050,2064,'office',{wall:true});for(const sd of[-1,1]){deco(sd*2.0,sd*2.25,12,58,2049.7,2050.1,'neonC');deco(sd*1.98,sd*2.02,12.2,12.5,2050,2064,'neonC');}
for(const sd of[-1,1])hsign(sd*1.96,26,2057,8,sd<0?'+x':'-x',sd<0?'晶片設計':'數位雲端','neonC');for(let y=16;y<56;y+=8)for(const sd of[-1,1])bulb(sd*1.9,y,2052+((y*5)%10),'#bfe0ff',0);
box(-8,10,0,11.7,2064,2092,'fB');box(-8,10,11.7,12,2064,2092,'roof');waterTower(-5,12,2072,true);deco(6,8.5,12,12.8,2068,2071,'ac');
for(const x of[-5.5,5.5])deco(x-0.12,x+0.12,12,18.5,2083,2083.25,'steel');deco(-5.5,5.5,15.4,15.6,2083,2083.25,'steel');deco(-5.2,5.2,15.6,18.4,2083.1,2083.2,'board');hsign(0,17,2083.05,9.6,'-s','南港軟體園區','lbb');
roadX(2095.5,3.2);crossing(2095.5,3,16,7,2,-60,true);L.cross[L.cross.length-1].bridge=true;
const ROOFY=z=>11+3.2*Math.pow(Math.sin(Math.PI*(z-2099)/65.5),2);
for(let z=2099;z<2230;z+=1.5){const y=ROOFY(z+0.75);box(-10,10,0,y,z,z+1.5,'expoRoof');if(Math.round((z-2099)/1.5)%5===0)deco(-8,8,y,y+0.03,z+0.3,z+0.9,'skyl');}
deco(-10,10,0,10.6,2098.6,2099,'terminal');deco(-7.2,7.2,8.2,10.2,2098.55,2098.6,'board');hsign(0,9.2,2098.5,13,'-s','南港展覽館','lbr');for(let x=-9;x<=9;x+=1.8)bulb(x,10.7,2098.5,'#ffd27a',0);
for(const z of[2120,2150,2176,2210])box(-1,1,ROOFY(z),ROOFY(z)+1.0,z,z+1.2,'ac');for(const z of[2135,2190]){light(-4,ROOFY(z)+3,z,'#ffe2b8');light(4,ROOFY(z)+3,z+12,'#ffe2b8');}
mrtStation(2236,2290,'南港展覽館',6,2236);stationBase(2236,2290,'南港展覽館',2244);box(-4.8,4.8,8.6,9.7,2236,2290,'viaduct');box(-4.8,4.8,9.7,10,2236,2290,'deck');
for(const sd of[-1,1])box(sd*4.8,sd*7.3,8.6,10,2236,2290,'viaduct');for(const tx of[-2.25,2.25]){deco(tx-0.25,tx+0.25,10,10.06,2236,2288,'dark');deco(tx-1.0,tx+1.0,10,11.4,2288,2289.2,'gateY');bulb(tx,11.6,2287.9,'#ff2a2a',2);}
deco(-7.3,7.3,10,14.2,2236,2236.4,'stationW');deco(-4.2,4.2,15,16.2,2235.98,2236.02,'board');hsign(0,15.6,2235.95,8,'-s','南港展覽館站','lbb');hsign(5.3,12.9,2258,3.6,'-s','轉乘 板南線','lbb');hsign(5.3,12.9,2272,3,'-s','終點站','lb');
for(let z=2240;z<2290;z+=24)deco(-1.3,1.3,0,8.6,z,z+2.6,'viaduct');
sideBldgs(1976,2100,14);towers(2100,2300,14,1);
L.bz.push({s0:1906,s1:1914,y0:-9,y1:10.6,lo:[-4.2,-4.2],hi:[6.6,4.2]},{s0:2205,s1:2230,y0:9,y1:30,lo:[-9,3.6],hi:[9,6.8]},{s0:2230,s1:2236,y0:-30,y1:30,lo:[3.8,3.95],hi:[6.8,6.6]},{s0:2236,s1:2290,y0:10.6,y1:12.8,lo:[3.95,3.95],hi:[6.6,6.6]},{s0:2290,s1:2308,y0:-9,y1:11.5,lo:[4.2,4.2],hi:[6.4,6.4]},{s0:2308,s1:2316,y0:-9,y1:3,lo:[4.2,-4],hi:[6.4,4]});
L.cps.push({s:1990,y:9.5},{s:2106,y:ROOFY(2106)});
L.amb.push({s0:2043,x0:0,y:12,type:'grab',act:2029},{s0:2081,x0:0,y:12,type:'low',act:2069});
egg('coffee',3,9.5,1998,'頂樓的工程師咖啡');egg('kite',-3,ROOFY(2197),2197,'展覽館屋頂的風箏');
/* ===== ⑨ 松山（無教學）：衝下車站樓梯 → 河濱 → 彩虹橋 → 饒河夜市 → 慈祐宮 → 八德路 → 松山車站 ===== */
box(3.6,7.0,10,11,2284,2290,'platform');deco(3.62,3.95,11,11.015,2284,2290,'yellow');deco(3.6,7.3,10,14.2,2289.6,2290,'stationW',{col:false});deco(3.9,6.7,11,13.6,2289.55,2289.6,'stationIn');
for(let i=0;i<24;i++)box(3.9,6.7,0,11-0.4583*(i+1),2290+0.75*i,2290+0.75*(i+1),'stair');for(const x of[3.75,6.7])deco(x,x+0.15,0,12,2290,2308,'steel');hsign(5.3,12.6,2289.5,3.4,'-s','往 南港車站','lbb');
deco(-60,60,0.01,0.03,2308,2356,'grass');deco(-1.6,1.6,0.031,0.04,2312,2340,'bikeP');for(let z=2312;z<2340;z+=7)for(const sd of[-1,1]){deco(sd*5.2,sd*5.35,0,3.4,z,z+0.15,'steel');bulb(sd*5.2,3.5,z,'#fff0d0',0);}
for(const [x,z] of[[-4,2318],[4.2,2326],[-4.3,2333]])deco(x-0.9,x+0.9,0,0.45,z,z+0.5,'bench');
for(let i=0;i<13;i++)box(-1.3,1.3,0,0.46*(i+1),2340+0.77*i,2350,'stair');for(const sd of[-1,1])deco(sd*1.3,sd*1.45,0,7,2340,2350,'steel');
const RAINY=z=>6+5.5*Math.sin(Math.PI*Math.max(0,Math.min(1,(z-2350)/70)));
for(let z=2350;z<2420;z+=1.4){const y=RAINY(z+0.7);box(-2.4,2.4,y-0.45,y,z,z+1.4,'rainbowD');}
for(let z=2350;z<2420;z+=1.4){const y=RAINY(z+0.7),k=Math.floor((z-2350)/4.2)%7,col=['ledR','ledO','ledY','ledG','ledC','ledB','ledP'][k];for(const sd of[-1,1]){deco(sd*2.4,sd*2.55,y,y+1.1,z,z+1.4,'steel');deco(sd*2.42,sd*2.55,y+1.08,y+1.16,z,z+1.4,col);}}
for(let z=2350;z<2420;z+=1.75){const u=(z-2350)/70,ay=6+26*Math.sin(Math.PI*u);deco(3.0,3.9,ay-0.9,ay,z,z+1.8,'archRed');if(Math.round((z-2350)/1.75)%3===0)deco(2.7,2.78,RAINY(z)+1.1,ay-0.9,z,z+0.08,'steel');}
for(let z=2352;z<2420;z+=6)bulb(3.45,6+26*Math.sin(Math.PI*(z-2350)/70)+0.2,z,['#ff4a4a','#ffb04a','#ffe24a','#5aff7a','#4ae2ff','#5a8aff','#c45aff'][Math.floor((z-2350)/10)%7],2);
deco(-1200,1200,-2.62,-2.6,2356,2414,'river');(L.rivL=L.rivL||[]).push([2356,2414]);for(const z of[2354,2414])deco(-90,90,-2.6,0,z,z+2,'concrete');
for(let i=0;i<13;i++)box(-1.3,1.3,0,6-0.46*(i+1),2420+0.77*i,2420+0.77*(i+1),'stair');for(const sd of[-1,1])deco(sd*1.3,sd*1.45,0,7,2420,2430,'steel');
deco(-60,60,0.01,0.03,2416,2432,'grass');
box(-200,-2.5,0,6,2432,2436,'levee');box(2.5,200,0,6,2432,2436,'levee');box(-2.5,2.5,3.2,6,2432,2436,'levee');for(const sd of[-1,1])deco(sd*2.5,sd*4.6,0,3.2,2431.6,2432,'gateY');hsign(0,4.6,2431.55,4.4,'-s','疏散門','lb');
/* 饒河夜市：中間兩排攤販，你跑右邊的走道 */
for(const sd of[-1,1]){deco(sd*5.6,sd*6.2,0,9,2439,2440,'red');}deco(-6.2,6.2,6.8,8.6,2439.2,2439.8,'red');deco(-6.6,6.6,8.6,9.0,2438.9,2440.1,'gold');hsign(0,7.7,2439.15,10,'-s','饒河街觀光夜市','gate');for(let x=-5;x<=5;x+=2.5){cyl(x,6.1,2439.5,0.32,0.62,'lantern');bulb(x,6.4,2439.5,'#ff3b2a',2);}
for(const sd of[-1,1]){let z=2440;while(z<2556){const e=Math.min(2556,z+7+R()*8),h=9+R()*10,face=sd<0?'+x':'-x';box(sd*8.2,sd*24,0,3.6,z,e,'shopS');box(sd*5.6,sd*24,3.6,h,z,e,pick(FAC));deco(sd*5.6,sd*24,h,h+0.2,z,e,'roof');
  for(let ps=z+0.2;ps<e-0.3;ps+=4.2)deco(sd*5.6,sd*6.0,0,3.6,ps,ps+0.4,'concrete');hsign(sd*5.56,4.6,(z+e)/2,Math.min(e-z-1.2,5.5),face);if(R()<0.6)vsign(sd*5.15,7.5,z+1,face);for(let q=z+0.5;q<e-0.5;q+=0.95)if(R()<0.6)scooterX(sd*7.1,q);z=e;}}
const FOOD=['藥燉排骨','大腸包小腸','麻辣臭豆腐','蚵仔煎','QQ蛋','烤魷魚','珍珠奶茶','滷味','香雞排','炭烤玉米','糖葫蘆','蔥油餅','鹽酥雞','雞蛋糕','烤香腸','花枝丸'];let fi=0;
for(let z=2446;z<2554;z+=5.4){if((z>2472&&z<2479)||(z>2504&&z<2511)||(z>2535&&z<2542))continue;for(const sd of[-1,1]){const c=pick(['stallR','stallY','stallB']);box(sd*0.08,sd*1.45,0,1.05,z,z+4.8,c);deco(sd*0.05,sd*1.7,2.45,2.65,z-0.1,z+4.9,c);deco(sd*0.1,sd*0.2,1.05,2.45,z,z+0.12,'steel');deco(sd*0.1,sd*0.2,1.05,2.45,z+4.68,z+4.8,'steel');
  deco(sd*0.15,sd*1.3,1.05,1.2,z+0.3,z+4.5,'seafood');hsign(sd*1.47,2.2,z+2.4,3.4,sd<0?'-x':'+x',FOOD[fi++%FOOD.length],pick(['lbr','lby','lb','neonY']));bulb(sd*1.0,2.4,z+2.4,'#ffe2a8',0);L.steam.push({x:sd*0.8,y:1.3,s:z+2.4});}}
for(let z=2442;z<2556;z+=3.6)for(const x of[-3.4,3.4]){cyl(x,4.6,z,0.24,0.46,'lantern');bulb(x,4.85,z,'#ff3b2a',0);}for(let z=2444;z<2556;z+=9)deco(-5.6,5.6,5.2,5.23,z,z+0.03,'wire');
for(let z=2450;z<2556;z+=12)light(3.2,4,z,'#ffd9a0');
cyl(4.4,0,2443.2,0.6,1.1,'tandoor');L.fires.push({x:4.4,y:1.0,s:2443.2});L.steam.push({x:4.4,y:1.3,s:2443.2});hsign(5.0,2.6,2443.2,2.4,'-x','福州胡椒餅','lbr');
box(1.7,2.9,0,1.2,2463,2464.6,'cart');deco(1.8,2.8,1.2,1.5,2463.2,2464.4,'seafood');
hangSign(1.6,5.2,1.15,3.0,2494,'營業中','warn');
for(let x=1.9;x<5.2;x+=0.45)cyl(x,0,2521.5,0.18,1.0,'tank');box(1.7,5.2,0,1.0,2521.2,2521.8,null);
for(const [z,x] of[[2448,3.6],[2452,2.2],[2457,4.4],[2468,2.6],[2470,4.6],[2483,3.0],[2487,4.7],[2499,2.1],[2502,4.2],[2514,2.7],[2517,4.6],[2530,3.3],[2545,2.2],[2548,4.5]])npcAt(x,z,0);
for(const sd of[-1,1]){deco(sd*5.6,sd*6.2,0,9,2556,2557,'red');}deco(-6.2,6.2,6.8,8.6,2556.2,2556.8,'red');deco(-6.6,6.6,8.6,9.0,2555.9,2557.1,'gold');hsign(0,7.7,2556.15,9,'-s','饒河夜市','gate');
L.bz.push({s0:2440,s1:2446,y0:-9,y1:5,lo:[-2.2,1.9],hi:[2.2,5.1]},{s0:2446,s1:2556,y0:-9,y1:5,lo:[1.9,1.9],hi:[5.1,5.1]},{s0:2556,s1:2562,y0:-9,y1:5,lo:[1.9,-4],hi:[5.1,4]});
/* 慈祐宮 */
box(6,30,0,0.4,2562,2592,'templeF');box(11,30,0.4,8,2564,2590,'templeW');deco(10.95,11,0.4,5,2569,2585,'templeIn');
for(const z of[2565,2569,2573,2581,2585,2589])deco(7.6,8.1,0.4,6.5,z,z+0.5,'red');deco(6.6,12,6.5,7.0,2563,2591,'templeR');deco(9.5,12,7.0,8.4,2563.4,2590.6,'templeR');deco(10.3,10.8,8.4,8.8,2562.6,2591.4,'gold');
for(const z of[2562.2,2591.3])deco(10.3,10.8,8.8,10.2,z,z+0.5,'gold');for(let z=2567;z<2590;z+=6)deco(10.4,10.7,8.8,9.6,z,z+0.6,'gold');
box(14,30,8,30,2566,2590,'templeW');for(let y=12;y<30;y+=4.5){deco(13.2,15,y,y+0.45,2565,2591,'templeR');for(let z=2567;z<2590;z+=3)bulb(13.6,y-0.3,z,'#ffcf70',0);}deco(15.5,16,30,33,2576,2580,'gold');
hsign(10.9,5.8,2577,4,'-x','慈祐宮','gate');for(let z=2564;z<2591;z+=2.2){cyl(7.9,5.6,z,0.3,0.55,'lantern');bulb(7.9,5.9,z,'#ff3b2a',0);}
cyl(4.6,0,2577,0.7,1.3,'bronze');for(const dz of[-0.3,0,0.3])L.steam.push({x:4.6,y:1.4,s:2577+dz});light(7,4,2570,'#ffb35c');light(7,4,2585,'#ffb35c');
/* 八德路 → 松山車站 */
deco(-30,30,0,0.15,2592,2593,'concrete');crossing(2599,6,18,10,4,-45);signal(-4.6,2592.5,'+s');signal(4.6,2605.5,'-s');streetName(-5.4,2593,'八德路四段');
deco(-30,30,0,0.15,2605,2606,'concrete');box(-44,-7,0,14,2608,2650,'stationGlass',{col:false});deco(-44,-6,14,15,2606,2652,'roofM');hsign(-6.95,11.5,2629,12,'+x','松山車站','lbb');deco(-7,-6.95,0,3.5,2618,2640,'stationIn');
deco(-6,5,5.2,5.5,2610,2636,'roofM');for(const z of[2611,2623,2635])for(const x of[-5.5,4.5])deco(x-0.12,x+0.12,0,5.2,z,z+0.24,'steel');for(let z=2612;z<2636;z+=3)bulb(-0.5,5.1,z,'#f2f6ff',0);
for(let z=2612;z<2634;z+=0.8){deco(-5.2,-4.0,0,0.9,z,z+0.08,'steel');deco(-5.6,-3.6,0.5,0.62,z-0.02,z+0.1,'bikeY');}
for(const [x,z] of[[2.6,2620],[-1.4,2630],[1.2,2640]])box(x-0.15,x+0.15,0,0.9,z,z+0.3,'steel');
box(1.8,4.4,0,1.45,2644,2648.4,'taxi');deco(2.0,4.2,1.45,1.95,2645,2647.4,'taxi');
for(const [z,x] of[[2614,1.0],[2626,-2.6],[2633,3.0]])npcAt(x,z,0);
towers(2290,2440,16,-1);sideBldgs(2592,2660,12);
/* ===== ⑩ 信義（無教學）：松山路 → 空橋 → 百貨公司之間 → 跨年人潮 → 101 底下 00:00 ===== */
curbRow(-1,2652,2690,5.4);curbRow(1,2652,2668,5.4);crossing(2676,6,16,9,2,-40);signal(-4.6,2669.5,'+s');signal(4.6,2682.5,'-s');streetName(5.4,2670,'松山路');
deco(-30,30,0,0.15,2668,2669,'concrete');deco(-30,30,0,0.15,2683,2684,'concrete');
for(let i=0;i<13;i++)box(-1.4,1.4,0,0.46*(i+1),2690+0.77*i,2700,'escal');for(const sd of[-1,1]){deco(sd*1.4,sd*1.6,0,7.2,2690,2700,'glass');deco(sd*1.4,sd*1.6,7.0,7.2,2690,2700,'neonC');}hsign(0,7.6,2689.9,3.4,'-s','往信義商圈','lbb');
box(-2.6,2.6,5.6,6,2700,2860,'bridgeW');for(const sd of[-1,1]){deco(sd*2.6,sd*2.75,6,7.2,2700,2860,'glassS');deco(sd*2.6,sd*2.8,9.2,9.5,2700,2860,'roofM');for(let z=2702;z<2860;z+=8)deco(sd*2.6,sd*2.75,6,9.3,z,z+0.2,'steel');}
deco(-2.8,2.8,9.5,9.6,2700,2860,'roofM');for(let z=2702;z<2860;z+=4)bulb(0,9.15,z,'#f2f6ff',0);for(let z=2710;z<2860;z+=24)light(0,8.6,z,'#e8f0ff');
for(const sd of[-1,1]){box(sd*3.2,sd*40,0,46,2716,2776,'mallA',{col:false});box(sd*3.2,sd*40,0,38,2792,2850,'mallB',{col:false});}
for(const sd of[-1,1]){deco(sd*3.15,sd*3.2,12,34,2722,2770,'ledScreen');deco(sd*3.15,sd*3.2,10,30,2798,2844,'ledScreen');}
hsign(-3.1,40,2746,18,'+x','百貨 A 館','lbb');hsign(3.1,40,2746,18,'-x','影城','lbb');hsign(-3.1,33,2821,16,'+x','百貨 B 館','lbr');hsign(3.1,33,2821,16,'-x','2027 倒數','neonP');
box(-2.6,-0.6,6,6.9,2732,2734.2,'bench');box(0.8,2.6,6,7.3,2758,2760,'kiosk');hangSign(-2.6,2.6,7.15,9.2,2784,'跨年活動','warn');box(-2.6,0.4,6,7.1,2812,2813.4,'bench');
for(const [z,x] of[[2712,1.2],[2724,-1.4],[2740,1.6],[2752,-1.2],[2770,1.0],[2790,-1.6],[2800,1.5],[2826,-0.8],[2840,1.4]])npcAt(x,z,6);
for(let i=0;i<13;i++)box(-1.4,1.4,0,6-0.46*(i+1),2860+0.77*i,2860+0.77*(i+1),'escal');for(const sd of[-1,1])deco(sd*1.4,sd*1.6,0,7.2,2860,2870,'glass');
/* 跨年人潮：拒馬中間留一條路給你跑 */
deco(-20,20,0.012,0.022,2870,3032,'plaza');for(const sd of[-1,1]){for(let z=2872;z<3028;z+=2.2){deco(sd*3.6,sd*3.75,0,1.1,z,z+2,'barrier2');}for(let z=2873;z<3026;z+=1.5)for(let k=0;k<2;k++){const x=sd*(4.5+k*1.1+((z*7+k*3)%1)*0.4);npcAt(x,z+k*0.5,0);}}
for(let z=2880;z<3030;z+=10){bulb(-3.7,1.2,z,'#ff3b3b',0);bulb(3.7,1.2,z,'#3b8bff',0);}for(let z=2876;z<3028;z+=24)for(const sd of[-1,1])npcAt(sd*4.0,z,0);
for(const sd of[-1,1]){box(sd*16,sd*50,0,28,2880,2960,'mallA',{col:false});deco(sd*15.95,sd*16,8,24,2890,2950,'ledScreen');}box(-16,-50,0,22,3024,3096,'mallB',{col:false});deco(-15.95,-16,6,18,3030,3090,'ledScreen');
deco(-30,-14,0,1.2,2978,3012,'stage',{col:false});deco(-14.4,-14,1.2,13,2980,3010,'ledScreen');for(const z of[2979,3011])deco(-14.6,-14,0,14,z-0.3,z+0.3,'steel');deco(-14.8,-14,13.4,14,2978,3012,'steel');
for(let z=2981;z<3010;z+=2.5)bulb(-14.6,13.2,z,['#ff4ad8','#4ae2ff','#ffe24a'][Math.round(z)%3],2);
box(-1.2,1.2,0,1.0,2930,2931.4,'barrier2');box(-3.4,-1.6,0,1.0,2985,2986.2,'barrier2');box(1.6,3.4,0,1.0,3010,3011.2,'barrier2');
/* 台北101 就在正前方：倒數跑到正門前，00:00 在樓下看第一發煙火；再跑進去排隊區左右繞、領降落傘，搭電梯衝上 89 樓，從 91 樓戶外觀景台跳下去，跟著後面的煙火開傘降落在市府前廣場 */
deco(50,135,0,14,3010,3112,'podium101',{col:false});deco(49,136,14,15,3009,3113,'roofM');hsign(49.9,10,3062,22,'-x','TAIPEI 101','lbb');for(let z=3014;z<3110;z+=4)bulb(49.6,14.5,z,'#ffe9b0',0);
/* A. 正門 */
deco(-10,50,0.013,0.024,3014,3032,'plaza');for(const sd of[-1,1]){deco(sd*3.2,sd*3.6,0,6.6,3031.6,3032.1,'steel');deco(sd*3.6,sd*5.4,0,6.2,3031.8,3031.9,'glassS');}deco(-3.6,3.6,6.2,6.6,3031.6,3032.1,'steel');
hsign(0,7.4,3031.5,8,'-s','TAIPEI 101 觀景台','lbb');for(const x of[-2.6,2.6])bulb(x,6.0,3031.4,'#fff0d0',2);
/* B. 一樓大廳：售票處、排隊區（三面展示牆左右交錯）、降落傘領取處、電梯 */
deco(-5,5,0.013,0.03,3032,3067,'tileF');deco(-5.2,5.2,6.5,6.8,3032,3067,'ceilW');for(const sd of[-1,1])deco(sd*5,sd*5.2,0,6.8,3032,3067,'marble');
for(let z=3034;z<3066;z+=4)for(const x of[-2.5,2.5])bulb(x,6.4,z,'#fff4dc',0);light(0,5.6,3040,'#fff0d8');light(0,5.6,3056,'#fff0d8');
deco(-3,3,5.3,6.2,3035.4,3035.6,'board');hsign(0,5.75,3035.35,5.6,'-s','觀景台售票處','lby');
for(const [ss,sd,t] of[[3038,-1,'每分鐘 1010 公尺'],[3045,1,'阻尼球 660 公噸'],[3052,-1,'高 508 公尺']]){const xa=sd<0?-5:-1.0,xb=sd<0?1.0:5;
  box(xa,xb,0,2.4,ss,ss+0.4,'dark');deco(xa+0.1,xb-0.1,2.25,2.35,ss-0.03,ss,'neonC');hsign((xa+xb)/2,1.5,ss-0.04,4.8,'-s',t,'led');
  for(const dz of[1.2,2.7])npcAt(sd<0?-4.3:4.3,ss+dz,0);
  L.signs.push({x:sd<0?2.4:-2.4,y:0.04,s:ss-3.2,face:'+y',text:sd<0?'→':'←',style:'paint',vert:false,w:1.5,h:1.5});}
box(2.8,5,0,1.1,3056,3060,'counter');for(let k=0;k<4;k++)deco(3.1+(k%2)*0.9,3.8+(k%2)*0.9,1.1,1.7,3056.4+k*0.85,3057.1+k*0.85,k%2?'chuteB':'chuteR');hsign(2.76,2.3,3058,3.6,'-x','降落傘領取處','lby');npcAt(4.6,3058,0);
L.chuteAt=[3057];
for(const sd of[-1,1])deco(sd*1.5,sd*5,0,6.5,3063.3,3063.5,'steel');deco(-1.5,1.5,3.2,6.5,3063.3,3063.5,'steel');hsign(0,4.1,3063.25,2.8,'-s','89F ↑','led');
L.lifts=[{s:3065.2,s0:3063.5,s1:3067,x:0,y0:0,y1:372,T:10}];
/* C. 89 樓室內觀景台：左邊整面窗、右邊看得到阻尼球 */
box(-4.8,4.8,371.6,372,3063.5,3078,'tileF');deco(-4.8,4.8,377.6,377.8,3063.5,3078,'ceilW');
deco(-4.8,-4.65,372,377.6,3063.5,3078,'glass2');for(let z=3064;z<3078;z+=2.4)deco(-4.85,-4.6,372,377.6,z,z+0.12,'steel');
deco(4.65,4.8,372,377.6,3063.5,3072,'marble');deco(4.65,4.8,372,373,3072,3078,'marble');deco(4.65,4.8,373,377.6,3072,3078,'glass2');
L.tmd=[{x:8.6,y:374.6,s:3080.5,r:2.5}];deco(5.4,11.8,377.3,377.6,3077.3,3083.7,'steel');for(const [x,z] of[[6.6,3078.5],[10.6,3078.5],[6.6,3082.5],[10.6,3082.5]])deco(x-0.08,x+0.08,372,377.3,z-0.08,z+0.08,'steel');deco(5.4,11.8,371.8,372,3077.3,3083.7,'tileF');hsign(4.6,373.8,3080.5,3,'+x','阻尼球','lby');
for(const z of[3066,3070,3074])npcAt(-4.25,z,372);npcAt(4.2,3070.2,372);
deco(-2.6,2.6,376.4,377.2,3067.6,3067.8,'board');hsign(0,376.8,3067.55,5,'-s','89F 觀景台','lbb');for(let z=3065;z<3078;z+=3)bulb(0,377.5,z,'#fff4dc',0);light(0,376,3070,'#fff0d8');
/* D. 樓梯上 91 樓戶外觀景台，盡頭就是跳傘出口 */
for(let i=0;i<13;i++)box(-1.6,1.6,372,372+0.4692*(i+1),3078+0.4615*i,3084,'stair');for(const x of[-1.75,1.6])deco(x,x+0.15,372,379,3078,3084,'steel');
deco(-2.2,2.2,376.9,377.5,3077.9,3078,'board');hsign(0,377.2,3077.85,4.2,'-s','91F 戶外觀景台 ↑','lby');
box(-6.9,7,377.7,378.1,3084,3088.9,'deck');deco(-6.9,-2,378.02,378.1,3049,3084,'deck');deco(-6.95,-6.85,378.1,380.5,3049,3088.9,'fence');
for(const [x0,x1] of[[-6.9,-1.2],[1.2,33]])deco(x0,x1,378.1,380.5,3088.75,3088.9,'fence');for(const sd of[-1,1])deco(sd*1.2,sd*1.35,378.1,381.6,3088.7,3088.9,'steel');
deco(-1.35,1.35,380.6,381.5,3088.75,3088.85,'board');hsign(0,381.05,3088.7,2.6,'-s','跳傘出口','warn');for(const x of[-1.2,1.2])bulb(x,381.7,3088.7,'#ff5a3a',2);
L.sky=[{s:3088.9}];
/* E. 市府前廣場：跨年晚會的人潮，降落在中間空出來的走道 */
box(-600,600,-1,0,3290,3486,'asphalt');box(-600,-1.8,-1,0,3486,3500,'asphalt');box(1.8,600,-1,0,3486,3500,'asphalt');box(-600,600,-1,0,3500,3700,'asphalt');deco(-60,60,0.012,0.024,3092,3580,'plaza');
for(const sd of[-1,1]){for(let z=3150;z<3496;z+=3)for(let k=0;k<2;k++)npcAt(sd*(9.2+k*1.4+((z*7+k*3)%1)*0.5),z+k*1.2,0);for(let z=3150;z<3496;z+=4)deco(sd*8.4,sd*8.55,0,1.1,z,z+3.6,'barrier2');for(let z=3152;z<3496;z+=12)bulb(sd*8.5,1.2,z,sd<0?'#ff3b3b':'#3b8bff',0);}
deco(-58,-26,0,1.6,3478,3532,'stage');deco(-26.4,-26,1.6,13,3482,3528,'ledScreen');hsign(-25.9,8,3505,18,'+x','2027 新年快樂','led');for(const z of[3478,3532])deco(-58,-26,0,16,z-0.3,z+0.3,'steel');
box(-50,50,0,36,3530,3580,'mallA',{col:false});deco(-50,50,36,37,3529,3581,'roofM');hsign(0,30,3529.9,16,'-s','臺北市政府','lbb');
L.landS=[3440];
sideBldgs(2652,2700,10);
L.bz.push({s0:2690,s1:2700,y0:-9,y1:7,lo:[-1.1,-1.1],hi:[1.1,1.1]},{s0:2700,s1:2860,y0:4,y1:30,lo:[-2.3,-2.3],hi:[2.3,2.3]},{s0:2860,s1:2870,y0:-9,y1:7,lo:[-1.1,-1.1],hi:[1.1,1.1]},{s0:2870,s1:3032,y0:-9,y1:9,lo:[-3.3,-3.3],hi:[3.3,3.3]},
  {s0:3032,s1:3036,y0:-9,y1:9,lo:[-3.3,-4],hi:[3.3,4]},{s0:3036,s1:3054,y0:-9,y1:9,lo:[-4,-4],hi:[4,4]},{s0:3054,s1:3063.5,y0:-9,y1:9,lo:[-4,-1.2],hi:[4,1.2]},{s0:3063.5,s1:3067,y0:-9,y1:9,lo:[-1.2,-1.2],hi:[1.2,1.2]},
  {s0:3063.5,s1:3067,y0:360,y1:377.5,lo:[-1.2,-1.2],hi:[1.2,1.2]},{s0:3067,s1:3069,y0:360,y1:377.5,lo:[-1.2,-3.6],hi:[1.2,3.6]},{s0:3069,s1:3075,y0:360,y1:377.5,lo:[-3.6,-3.6],hi:[3.6,3.6]},{s0:3075,s1:3078,y0:360,y1:377.5,lo:[-3.6,-1.4],hi:[3.6,1.4]},
  {s0:3078,s1:3084,y0:360,y1:381,lo:[-1.4,-1.4],hi:[1.4,1.4]},{s0:3084,s1:3088.9,y0:360,y1:392,lo:[-1.4,-1.0],hi:[1.4,1.0]},{s0:3088.9,s1:3600,y0:12,y1:600,lo:[-8,-8],hi:[8,8]},{s0:3092,s1:3484,y0:-9,y1:12,lo:[-8,-8],hi:[8,8]});
L.cps.push({s:2316,y:0},{s:2448,x:3.4,y:0},{s:2660,y:0},{s:2710,y:6});
L.amb.push({s0:2380,x0:0,y:RAINY(2380),type:'grab',act:2368},{s0:2530,x0:3.4,y:0,type:'low',act:2516},{s0:2770,x0:0,y:6,type:'grab',act:2757});
egg('pepper',2.6,0,2444,'饒河夜市的胡椒餅');egg('glasses',-1.8,6,2806,'空橋上的 2027 眼鏡');
L.winWhere='市府前廣場';L.winT='跨年成功！';L.winSub='2027 新年快樂';L.nextMsg='下一段：文山（製作中）。';
L.t101={x:20,s:3062};L.midS=2962;L.fwS=[2962,3600];L.finishS=3580; // midS：101 正門前 70 公尺（看得到整棟），00:00 在樓下看第一發煙火，再跑進去搭電梯上去
/* ===== 在 ⑨ 前面插入「南港車站」：⑨ 之後的東西全部往後移 ND 公尺 ===== */
const NS0=2290,ND=430,AS0=1336,AD=150; // AS0/AD：松山機場加長（最後才做，所以 NS0、MS0 都是加長以前的座標）
function u(s){return s>=AS0+AD?s-AD:s;}
function ridePt(Lf,e){const p=Lf.path;if(!Lf._c){Lf._c=[0];for(let i=1;i<p.length;i++)Lf._c.push(Lf._c[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));}
  const c=Lf._c,L0=e*c[c.length-1];let i=1;while(i<c.length-1&&c[i]<L0)i++;const u=(L0-c[i-1])/Math.max(1e-6,c[i]-c[i-1]);return[p[i-1][0]+(p[i][0]-p[i-1][0])*u,p[i-1][1]+(p[i][1]-p[i-1][1])*u];}
function deepY(s){if(L.deep)for(const d of L.deep)if(s>=d[0]&&s<d[1])return d[2];return -3;} // 地下捷運站那一段掉到 -3 以下也不算掉坑
function resumeChase(){S.safe=false;S.ch[0].d=S.pd-22;S.ch[1].d=S.ch[0].d-2.3;S.gap=22;emit('chase');} // 鬼搭下一班車又追上來
function turnK(s){if(L.turns)for(const t of L.turns)if(s>=t.s0&&s<t.s1)return t.a/(t.s1-t.s0);return 0;} // 執行時換回機場加長以前的座標，給寫死的範圍用
/* 把 S0 之後蓋好的東西全部往後移 D 公尺（L 裡面的陣列都會移；L.fwS 是陣列，也一起移） */
function shiftFrom(S0,D){const F=['s','s0','s1','minS','maxS','act'],seen=new Set(),ref=e=>typeof e.minS==='number'?e.minS:typeof e.s0==='number'?e.s0:e.s;
  for(const k in L){const a=L[k];if(!Array.isArray(a)||k==='segs')continue;for(let i=0;i<a.length;i++){const e=a[i];
    if(typeof e==='number'){if(e>=S0-0.1)a[i]=e+D;continue;}
    if(Array.isArray(e)){if(typeof e[0]==='number'&&e[0]>=S0-0.1)for(let j=0;j<e.length;j++)e[j]+=D;continue;}
    if(!e||typeof e!=='object'||seen.has(e))continue;const r=ref(e);if(typeof r==='number'&&r>=S0-0.1){seen.add(e);for(const f of F)if(typeof e[f]==='number')e[f]+=D;}}}
  L.t101.s+=D;L.midS+=D;L.finishS+=D;}
shiftFrom(NS0,ND);
/* ===== ⑨ 南港車站（無教學）：展覽館站下樓 → 南港路 → 地下一樓閘門 → 板南線月台 → 上樓轉乘通道 → 台鐵・高鐵月台 → 手扶梯上市民大道 → 流行音樂中心表演廳的山形屋頂 → 造型天橋 → 產業區水晶屋頂 ===== */
{
/* 地面：中間挖兩個洞給樓梯和手扶梯，其他地方是地下一樓的天花板 */
box(-600,600,-1,0,2290,2328,'asphalt');box(-600,-1.6,-1,0,2328,2338,'asphalt');box(1.6,600,-1,0,2328,2338,'asphalt');box(-600,600,-1,0,2338,2522,'asphalt');
box(-600,-1.6,-1,0,2522,2542,'asphalt');box(1.6,600,-1,0,2522,2542,'asphalt');box(-600,600,-1,0,2542,2720,'asphalt');
/* A. 從展覽館站月台走樓梯下到南港路 */
for(let i=0;i<24;i++)box(3.9,6.7,0,11-0.4583*(i+1),2290+0.75*i,2290+0.75*(i+1),'stair');for(const x of[3.75,6.7])deco(x,x+0.15,0,12,2290,2308,'steel');
/* B. 南港路：機車停一排，右邊是南港車站 */
curbRow(-1,2310,2324,4.7);streetName(-4.6,2309,'南港路一段');deco(-30,30,0,0.15,2306,2307,'concrete');
box(6.2,70,0,24,2310,2560,'stationGlass',{col:false});deco(6.1,70,24,25.2,2309,2561,'roofM');hsign(6.15,18,2336,16,'-x','南港車站','lbb');hsign(6.15,13.6,2336,12,'-x','捷運・台鐵・高鐵','lb');
for(const [c,z] of[['#2f6fe0',2322],['#1d3f8f',2328],['#f0702a',2334]])bulb(6.1,10.5,z,c,2);
box(-70,-8,0,16,2300,2330,'office',{col:false});deco(-70,-8,16,16.3,2300,2330,'roof');hsign(-7.95,8,2316,8,'+x','南港路','lbb');
deco(-3,3,3.3,3.6,2323,2340,'roofM');for(const x of[-2.8,2.8])deco(x-0.1,x+0.1,0,3.3,2323,2323.2,'steel');hsign(0,4.4,2322.9,5.6,'-s','南港車站 出入口','lbb');
/* 車站外殼（地下） */
for(const sd of[-1,1])deco(sd*10,sd*10.3,-14,-1,2326,2554,'tileW');deco(-10,10,-14,-1,2326,2326.3,'tileW');deco(-10,10,-14,-1,2553.7,2554,'tileW');box(-10,10,-14,-13,2328,2554,'tileF');
/* C. 下樓梯到地下一樓 */
for(let i=0;i<13;i++)box(-1.6,1.6,-7,-0.4615*(i+1),2328+0.77*i,2328+0.77*(i+1),'stair');for(const sd of[-1,1])deco(sd*1.6,sd*1.8,-7,0.95,2328,2338,'tileW');
/* D. 地下一樓大廳：閘門要翻過去 */
box(-10,10,-7,-6,2338,2364,'tileF');deco(-10,10,-1.1,-1,2338,2364,'ceilW');for(let z=2340;z<2364;z+=3)for(const x of[-5,0,5])bulb(x,-1.2,z,'#f2f6ff',0);light(0,-2.2,2344,'#eef4ff');light(0,-2.2,2358,'#eef4ff');
hsign(0,-2.3,2338.5,7,'-s','南港車站 Nangang','lbb');
box(-5,5,-6,-5.0,2352,2352.8,'fare');for(let x=-4.4;x<5;x+=1.1)deco(x-0.05,x+0.05,-5.0,-4.6,2352.1,2352.7,'steel');hsign(0,-3.4,2351.9,6,'-s','進站 刷卡','lb');
box(-8.6,-6.2,-6,-3.6,2341,2347,'booth');hsign(-6.15,-3.2,2344,2.4,'+x','服務台','lb');for(const z of[2355,2358,2361])box(6.4,7.6,-6,-4.2,z,z+1.6,'kiosk');
deco(-1.8,1.8,-2.6,-2.0,2362.5,2362.7,'board');hsign(0,-2.3,2362.45,3.4,'-s','↓ 板南線','lbb');
for(const [x,z] of[[-3.6,2343],[3.8,2348],[-4.2,2358],[3.6,2361]])npcAt(x,z,-6);
/* E. 下樓梯到板南線月台 */
for(let i=0;i<13;i++)box(-1.6,1.6,-13,-6-0.4615*(i+1),2364+0.77*i,2364+0.77*(i+1),'stair');for(const sd of[-1,1])deco(sd*1.6,sd*1.8,-13,-5,2364,2374,'tileW');
/* F. 板南線月台：左邊停著藍色列車，中間有招牌要滑過去 */
box(-2.2,6.2,-13,-12,2374,2420,'tileF');deco(-2.2,-1.9,-12,-11.99,2374,2420,'yellow');deco(-10,10,-6.1,-6,2374,2420,'ceilW');
for(let z=2377;z<2418;z+=2.4)deco(-2.15,-2.05,-12,-9.7,z,z+2.1,'pdoor');deco(-2.2,-2.0,-9.7,-9.3,2374,2420,'steel');
deco(-5.6,-2.6,-12.7,-9.3,2370,2424,'trainBL');for(let z=2380;z<2420;z+=9)bulb(-2.5,-10.6,z,'#bfe6ff',0);
deco(6.2,6.4,-12,-6,2374,2420,'tileW');for(const [z,t,st] of[[2384,'跨年 HAPPY NEW YEAR','neonP'],[2404,'南港 Nangang','lbb']])hsign(6.15,-9.4,z,7,'-x',t,st);
for(let z=2380;z<2418;z+=12)box(4.8,5.4,-12,-6,z,z+0.6,'tileW');for(let z=2378;z<2420;z+=3)bulb(1.6,-6.2,z,'#f2f6ff',0);light(1.5,-7.5,2386,'#eef4ff');light(1.5,-7.5,2410,'#eef4ff');
hangSign(-1.9,4.8,-10.85,-9.7,2398,'板南線 往頂埔','lbb');hsign(1.4,-7.2,2375,5,'-s','板南線 月台','lbb');
npcAt(3.6,2388,-12);npcAt(3.2,2412,-12);
/* G. 上樓梯到轉乘通道 */
for(let i=0;i<13;i++)box(-1.6,1.6,-13,-12+0.4615*(i+1),2420+0.77*i,2430,'stair');for(const sd of[-1,1])deco(sd*1.6,sd*1.8,-13,-4.5,2420,2430,'tileW');hsign(0,-8.6,2419.9,4.6,'-s','↑ 轉乘 台鐵・高鐵','lby');
/* H. 地下一樓轉乘通道 */
box(-3,3,-7,-6,2430,2452,'tileF');for(const sd of[-1,1])deco(sd*3,sd*3.2,-7,-1,2430,2452,'tileW');deco(-3,3,-2.6,-2.5,2430,2452,'ceilW');for(let z=2432;z<2452;z+=2.5)bulb(0,-2.7,z,'#f2f6ff',0);light(0,-3.2,2441,'#eef4ff');
hsign(2.95,-4.2,2436,3.6,'-x','台鐵 TRA','lbb');hsign(-2.95,-4.2,2442,3.6,'+x','高鐵 THSR','lby');box(-1.0,1.0,-6,-5.0,2444,2445.4,'cart');npcAt(1.9,2437,-6);
deco(-1.8,1.8,-3.6,-3.0,2451.5,2451.7,'board');hsign(0,-3.3,2451.45,3.4,'-s','↓ 台鐵・高鐵 月台','lby');
/* I. 再下樓梯到台鐵・高鐵月台 */
for(let i=0;i<13;i++)box(-1.6,1.6,-13,-6-0.4615*(i+1),2452+0.77*i,2452+0.77*(i+1),'stair');for(const sd of[-1,1])deco(sd*1.6,sd*1.8,-13,-5,2452,2462,'tileW');
/* J. 島式月台：左邊高鐵、右邊台鐵 */
box(-5,5,-13,-12,2462,2522,'tileF');for(const sd of[-1,1])deco(sd*4.5,sd*4.75,-12,-11.99,2462,2522,'yellow');deco(-10,10,-4.1,-4,2462,2522,'ceilW');
deco(-9,-5.4,-12.8,-8.9,2454,2532,'thsr');deco(5.4,9,-12.8,-9.0,2456,2530,'tra');for(let z=2466;z<2520;z+=6){bulb(-5.3,-10.2,z,'#ffe0b0',0);bulb(5.3,-10.2,z+3,'#ffe0b0',0);}
for(let z=2470;z<2520;z+=16)box(3.7,4.3,-12,-4,z,z+0.6,'tileW');for(let z=2464;z<2522;z+=3)bulb(0,-4.2,z,'#f2f6ff',0);light(0,-6,2476,'#eef4ff');light(0,-6,2504,'#eef4ff');
hsign(-4.9,-9.3,2472,4.6,'+x','高鐵 往左營','lby');hsign(4.9,-9.3,2480,4.6,'-x','台鐵 往基隆','lbb');deco(-3,3,-8.4,-7.4,2466,2466.2,'board');hsign(0,-7.9,2465.95,5.6,'-s','南港 Nangang','lb');
box(-1.2,1.2,-12,-11.0,2486,2487.6,'cart');deco(-1.1,1.1,-11.0,-10.7,2486.1,2487.5,'bag');box(2.8,4.2,-12,-11.55,2510,2512.4,'bench');
for(const [x,z] of[[3.6,2468],[-3.4,2478],[3.8,2494],[-3.6,2516]])npcAt(x,z,-12);
/* K. 長手扶梯上市民大道 */
for(let i=0;i<26;i++)box(-1.4,1.4,-13,-12+0.4615*(i+1),2522+0.77*i,2542,'escal');for(const sd of[-1,1]){deco(sd*1.4,sd*1.6,-13,1.2,2522,2542,'glass');deco(sd*1.4,sd*1.6,1.0,1.2,2522,2542,'neonC');}hsign(0,-8.8,2521.9,4.4,'-s','↑ 出口 市民大道','lbb');
/* L. 南港車站出口 → 市民大道 */
deco(-6,6,6,6.3,2540,2558,'roofM');for(const z of[2541,2557])for(const x of[-5.8,5.8])deco(x-0.12,x+0.12,0,6,z,z+0.24,'steel');for(let z=2543;z<2558;z+=3)bulb(0,5.9,z,'#f2f6ff',0);
deco(-60,60,0.01,0.03,2556,2568,'plaza');for(const [x,z] of[[-3.2,2549],[3.4,2553]])npcAt(x,z,0);
/* M. 流行音樂中心前面的大階梯 */
for(let i=0;i<10;i++)box(-7,7,0,0.46*(i+1),2560+0.8*i,2570,'concrete');for(const sd of[-1,1])deco(sd*7,sd*7.3,0,5.4,2560,2570,'steel');
box(-9,9,0,4.6,2568,2580,'plaza');deco(-9,9,4.6,4.63,2568,2580,'tmcGlass');for(let x=-8;x<=8;x+=2)bulb(x,4.75,2569,'#9fe8ff',0);
/* N. 表演廳：像台灣山脈一層一層的屋頂 */
const TMCY=z=>{const u=Math.max(0,Math.min(1,(z-2580)/75));return 4.6+6.4*u+3.6*Math.pow(Math.sin(2*Math.PI*u),2);};L.tmcY=TMCY;
for(let z=2580;z<2655;z+=0.75){const y=TMCY(z+0.375);box(-9,9,0,y,z,z+0.75,'tmcRoof');}for(let k=3,j=0;2580+0.75*k<2654;k+=6,j++){const z=2580+0.75*k,y=TMCY(z+0.375);deco(-8.8,8.8,y+0.005,y+0.035,z+0.2,z+0.55,['ledC','ledP','ledB'][j%3]);}
for(const sd of[-1,1])for(let z=2580;z<2655;z+=3){const y=TMCY(z+1.5);deco(sd*9,sd*9.25,0,y+0.4,z,z+3,'tmcWall');bulb(sd*8.6,y+0.15,z+1.5,['#6ac8ff','#9a7aff','#ff7ad9'][Math.floor((z-2580)/9)%3],2);}
deco(-9,9,4.6,9.2,2579.7,2580,'tmcWall');hsign(0,7.2,2579.65,11,'-s','臺北流行音樂中心','neonC');
/* 表演廳的完整外型：路線走中間的山谷，兩邊是一層一層的山（內層銀色、外層深色），前後都封起來（裝飾，不擋路） */
for(const sd of[-1,1])for(let z=2572;z<2660;z+=1.5){const u=(z-2572)/88,b=TMCY(Math.max(2580,Math.min(2654,z+0.75)));
  const hi=Math.max(b+2.2,9+8*Math.pow(Math.sin(Math.PI*(u*2+(sd>0?0.3:0))),2)+4*u),mid=hi*0.78,lo=hi*0.55;
  deco(sd*9.25,sd*15,0,hi,z,z+1.5,'tmcRoof');deco(sd*15,sd*22,0,mid,z,z+1.5,'tmcRoof');deco(sd*22,sd*30,0,lo,z,z+1.5,'tmcWall');
  if(Math.round((z-2572)/1.5)%4===0)bulb(sd*12,hi+0.2,z+0.75,['#6ac8ff','#9a7aff','#ff7ad9'][Math.round((z-2572)/6)%3],2);}
for(const sd of[-1,1]){deco(sd*10,sd*28,0.6,4.2,2571.9,2572,'glassS');deco(sd*10,sd*28,4.2,4.5,2571.85,2572,'ledC');deco(sd*2.4,sd*9.25,0,11.6,2655,2656,'tmcWall');}
light(-14,14,2600,'#c9b8ff');light(14,14,2640,'#9fe8ff');
box(-1.4,1.4,TMCY(2602),TMCY(2602)+1.0,2602,2603.4,'ac');box(2.6,4.6,TMCY(2617),TMCY(2617)+1.0,2617,2619,'ac');box(-4.6,-2.4,TMCY(2644),TMCY(2644)+1.1,2644,2646,'ac');
light(-3,TMCY(2595)+3,2595,'#c9b8ff');light(3,TMCY(2632)+3,2632,'#9fe8ff');
/* O. 造型天橋，底下是市民大道 */
box(-2.2,2.2,10.4,11,2655,2685,'bridgeW');for(let z=2656;z<2685;z+=3){for(const sd of[-1,1])deco(sd*2.3,sd*2.45,11,14,z,z+0.25,'archW');deco(-2.45,2.45,14,14.25,z,z+0.25,'archW');}
for(const sd of[-1,1])deco(sd*2.2,sd*2.3,11,12.1,2655,2685,'glassS');for(let z=2657;z<2685;z+=3)bulb(0,13.9,z,'#eaf4ff',0);
for(const sd of[-1,1])box(sd*1.0,sd*3.0,0,10.4,2667,2671,'concrete',{col:false});
deco(-90,90,0.016,0.03,2660,2680,'asphalt2');for(const z of[2665,2670,2675])deco(-90,90,0.031,0.04,z,z+0.15,'white');L.streets.push(2664,2676);streetName(-8,2659,'市民大道');
/* P. 產業區：會發光的水晶屋頂 */
box(-6,7.2,0,11,2685,2720,'tmcWall');deco(-6,7.2,11,11.02,2685,2720,'tmcGlass');for(const x of[-6.05,7.2])deco(x,x+0.05,1,10.9,2686,2719,'tmcGlass');
for(let z=2688;z<2718;z+=4)for(const x of[-4,1,5.6])bulb(x,11.1,z,['#9fe8ff','#ffb3f0','#ffffff'][Math.round(z/4)%3],0);
deco(3.6,7.2,11,12.1,2719.8,2720,'glassS');hsign(5.3,12.7,2719.6,3.4,'-s','河濱公園','lb');
/* 產業區的完整外型：兩邊是一塊一塊的發光水晶，越外面越高（裝飾，不擋路） */
for(const [sd,x0] of[[-1,6],[1,7.2]])for(let z=2684;z<2721;z+=2.5){const k=Math.round((z-2684)/2.5);
  deco(sd*x0,sd*(x0+5),0,12+(k%3)*0.8,z,z+2.5,'tmcGlass');deco(sd*(x0+5),sd*(x0+11),0,14.5+((k+1)%3)*1.2,z,z+2.5,'tmcGlass');deco(sd*(x0+11),sd*(x0+15),0,11+(k%2)*1.5,z,z+2.5,'tmcWall');}
/* 文化館：市民大道對面的方塊大樓 */
box(-48,-22,0,30,2650,2686,'tmcWall',{col:false});deco(-48,-22,30,30.4,2650,2686,'roofM');for(let y=4;y<30;y+=4.5){deco(-22,-21.95,y,y+0.3,2650,2686,['ledB','ledC','ledP'][Math.round(y/4.5)%3]);deco(-48,-22,y,y+0.3,2649.95,2650,'ledC');}
hsign(-21.9,25,2668,10,'+x','文化館','lb');
box(-1.2,1.2,11,12.0,2700,2701.6,'ac');
L.bz.push({s0:2290,s1:2308,y0:-20,y1:30,lo:[4.2,4.2],hi:[6.4,6.4]},{s0:2308,s1:2316,y0:-20,y1:30,lo:[4.2,-3.4],hi:[6.4,3.6]},{s0:2316,s1:2324,y0:-20,y1:30,lo:[-3.4,-3.4],hi:[3.6,3.6]},{s0:2324,s1:2328,y0:-20,y1:30,lo:[-3.4,-1.2],hi:[3.6,1.2]},
  {s0:2328,s1:2338,y0:-20,y1:30,lo:[-1.2,-1.2],hi:[1.2,1.2]},{s0:2338,s1:2342,y0:-20,y1:30,lo:[-1.2,-5],hi:[1.2,5]},{s0:2342,s1:2360,y0:-20,y1:30,lo:[-5,-5],hi:[5,5]},{s0:2360,s1:2364,y0:-20,y1:30,lo:[-5,-1.2],hi:[5,1.2]},
  {s0:2364,s1:2374,y0:-20,y1:30,lo:[-1.2,-1.2],hi:[1.2,1.2]},{s0:2374,s1:2378,y0:-20,y1:30,lo:[-1.2,-1.7],hi:[1.2,4.5]},{s0:2378,s1:2416,y0:-20,y1:30,lo:[-1.7,-1.7],hi:[4.5,4.5]},{s0:2416,s1:2420,y0:-20,y1:30,lo:[-1.7,-1.2],hi:[4.5,1.2]},
  {s0:2420,s1:2430,y0:-20,y1:30,lo:[-1.2,-1.2],hi:[1.2,1.2]},{s0:2430,s1:2434,y0:-20,y1:30,lo:[-1.2,-2.5],hi:[1.2,2.5]},{s0:2434,s1:2448,y0:-20,y1:30,lo:[-2.5,-2.5],hi:[2.5,2.5]},{s0:2448,s1:2452,y0:-20,y1:30,lo:[-2.5,-1.2],hi:[2.5,1.2]},
  {s0:2452,s1:2462,y0:-20,y1:30,lo:[-1.2,-1.2],hi:[1.2,1.2]},{s0:2462,s1:2466,y0:-20,y1:30,lo:[-1.2,-4.2],hi:[1.2,4.2]},{s0:2466,s1:2518,y0:-20,y1:30,lo:[-4.2,-4.2],hi:[4.2,4.2]},{s0:2518,s1:2522,y0:-20,y1:30,lo:[-4.2,-1.1],hi:[4.2,1.1]},
  {s0:2522,s1:2542,y0:-20,y1:30,lo:[-1.1,-1.1],hi:[1.1,1.1]},{s0:2542,s1:2546,y0:-20,y1:30,lo:[-1.1,-4],hi:[1.1,4]},{s0:2546,s1:2560,y0:-20,y1:30,lo:[-4,-4],hi:[4,4]},{s0:2560,s1:2568,y0:-20,y1:30,lo:[-4,-5.5],hi:[4,5.5]},
  {s0:2568,s1:2650,y0:-20,y1:30,lo:[-5.5,-5.5],hi:[5.5,5.5]},{s0:2650,s1:2655,y0:-20,y1:30,lo:[-5.5,-1.9],hi:[5.5,1.9]},{s0:2655,s1:2685,y0:-20,y1:30,lo:[-1.9,-1.9],hi:[1.9,1.9]},{s0:2685,s1:2689,y0:-20,y1:30,lo:[-1.9,-5],hi:[1.9,5]},
  {s0:2689,s1:2706,y0:-20,y1:30,lo:[-5,-5],hi:[5,5]},{s0:2706,s1:2716,y0:-20,y1:30,lo:[-5,4.2],hi:[5,6.4]},{s0:2716,s1:2720,y0:-20,y1:30,lo:[4.2,4.2],hi:[6.4,6.4]});
L.amb.push({s0:2502,x0:0,y:-12,type:'grab',act:2490},{s0:2676,x0:0,y:11,type:'low',act:2664});
egg('bento',3.5,-11.55,2511.2,'高鐵月台的便當');egg('vinyl',-4.8,TMCY(2638),2638,'流行音樂中心屋頂的黑膠唱片');
}
/* ===== 在 ⑪ 信義 前面插入「松山區」：信義之後的東西再往後移 MD 公尺 ===== */
const MS0=3081,MD=420;shiftFrom(MS0,MD);
box(-600,600,-1,0,3830,4300,'asphalt'); // 原本的地面只到 3830，往後移的路段要接上
/* ===== ⑪ 松山區（無教學）：富錦街林蔭道 → 鷹架爬上民生社區頂樓 → 跳過防火巷 → 跳到敦化北路中央公車站 → 林蔭大道 → 南京東路天橋 → 小巨蛋廣場 → 小巨蛋屋頂 → 南京東路 ===== */
{
/* A. 富錦街：兩排大樹在頭上蓋成綠色隧道，路邊是咖啡店 */
deco(-3.2,3.2,0.012,0.024,3084,3130,'asphalt2');for(const sd of[-1,1])deco(sd*3.2,sd*6.2,0,0.15,3084,3130,'concrete');streetName(-3.6,3087,'富錦街');deco(-30,30,0,0.15,3082,3083.5,'concrete');
for(let z=3088;z<3130;z+=6)for(const sd of[-1,1]){cyl(sd*4.2,0,z,0.32,4.8,'trunk');box(sd*3.9,sd*4.5,0,4.6,z-0.3,z+0.3,null);deco(sd*0.6,sd*7.6,4.4,8.4,z-3.3,z+3.3,'leaf');bulb(sd*3.0,4.2,z+3,'#ffe2a8',2);}
for(const sd of[-1,1]){let z=3084;for(const [w,h,f] of[[11,13,'fA'],[9,12,'fC'],[12,14,'fB'],[10,13,'fD']]){const e=Math.min(3128,z+w);box(sd*6.3,sd*22,0,h,z,e,f,{col:false});deco(sd*6.3,sd*22,h,h+0.25,z,e,'roof');deco(sd*6.25,sd*6.3,0.2,3.2,z+0.6,e-0.6,'shop');z=e;}}
hsign(6.2,3.7,3096,4.2,'-x','COFFEE 咖啡','lbr');hsign(-6.2,3.7,3106,4.2,'+x','早午餐','lby');hsign(6.2,3.7,3118,4.2,'-x','花店','lb');vsign(-6.1,7,3114,'+x',['民生社區','lbb']);
tables(5.2,[3100,3112]);curbRow(1,3090,3126,2.7);
box(-1.5,1.5,0,1.1,3104,3106.2,'cart');deco(-1.4,1.4,1.1,1.5,3104.2,3106,'bag');box(0.8,2.7,0,1.45,3116,3120.4,'taxi');deco(1.0,2.5,1.45,1.95,3117,3119.6,'taxi');
npcAt(-2.2,3096,0);npcAt(-1.9,3122,0);
/* B. 前面那棟公寓在整修，鷹架樓梯爬上頂樓 */
for(let i=0;i<20;i++)box(-1.4,1.4,0,0.46*(i+1),3128+0.77*i,3128+0.77*(i+1),'grate');for(const sd of[-1,1]){deco(sd*1.4,sd*1.55,0,10.4,3128,3143.4,'steel');deco(sd*1.6,sd*1.7,0,10.4,3128,3143.4,'fence');}
for(let z=3128;z<3144;z+=3)deco(-1.6,1.6,0,10.4,z,z+0.1,'steel');deco(-7,7,0,9.2,3143.1,3143.4,'fence');
roofBldg(3143.4,3166,9.2,'fA');waterTower(-4.6,9.2,3150,true);solar(4.6,9.2,3155);box(-1.0,1.0,9.2,10.2,3158,3159.4,'ac');
for(const [x,z] of[[-4.8,3160],[4.8,3146],[4.8,3162]]){deco(x-0.5,x+0.5,9.2,9.8,z,z+1,'pot');deco(x-0.4,x+0.4,9.8,10.8,z+0.1,z+0.9,'plant');}
deco(-60,60,0,0.02,3166,3171.5,'asphalt2');
roofBldg(3171.5,3200,9.2,'fB');laundry(3176,9.2,-2.8,2.8,1.9);laundry(3184,9.2,-2.8,2.8,1.9);for(const [x,z] of[[-4.8,3173],[4.8,3188],[-4.8,3194]]){deco(x-0.5,x+0.5,9.2,9.8,z,z+1,'pot');deco(x-0.4,x+0.4,9.8,10.8,z+0.1,z+0.9,'plant');}
waterTower(4.6,9.2,3196,true);light(0,12,3150,'#ffe2b8');light(0,12,3185,'#ffe2b8');
/* C. 往下跳：矮一點的屋頂 → 公車站的遮雨棚 → 敦化北路中間 */
roofBldg(3200,3212,6.2,'fC');box(-2.3,2.3,2.9,3.2,3212,3224,'roofM');for(const z of[3212.4,3223.4])for(const x of[-2.1,2.1])deco(x-0.08,x+0.08,0,2.9,z,z+0.16,'steel');deco(-2.2,-2.1,0.5,2.6,3214,3222,'glass2');
hsign(0,2.5,3211.9,4.2,'-s','敦化北路 公車站','lbb');for(let z=3214;z<3223;z+=2)bulb(0,2.8,z,'#f2f6ff',0);
/* D. 敦化北路林蔭大道：走中央分隔島，兩邊都是車 */
deco(-2.2,2.2,0.012,0.03,3224,3330,'bikeP');for(const sd of[-1,1]){deco(sd*2.2,sd*3.4,0,0.2,3200,3330,'concrete');deco(sd*3.4,sd*14,0.01,0.022,3200,3332,'asphalt2');for(let z=3204;z<3330;z+=8)for(const x of[5.6,9.4])deco(sd*x-0.08,sd*x+0.08,0.023,0.03,z,z+3,'white');}
for(let z=3226;z<3330;z+=7)for(const sd of[-1,1]){cyl(sd*2.85,0,z,0.36,6,'trunk');box(sd*2.55,sd*3.15,0,6,z-0.3,z+0.3,null);deco(sd*0.5,sd*6.5,5.4,10.5,z-3.6,z+3.6,'leaf');}
for(let z=3230,k=0;z<3330;z+=14,k++){const x=k%2?2.35:-2.35;deco(x-0.08,x+0.08,0,5,z,z+0.16,'steel');bulb(x*0.8,5.1,z,'#fff0d0',2);}
for(const sd of[-1,1]){let z=3196;while(z<3336){const e=z+22,h=40+((z*13)%30);box(sd*15,sd*42,0,h,z,e-2,'office',{col:false});z=e;}}
hsign(-15,12,3262,10,'+x','商業銀行','lbb');hsign(15,14,3296,10,'-x','證券大樓','lb');streetName(2.4,3228,'敦化北路');L.roadS2={s0:3196,s1:3336,lanes:[-11.5,-7.6,7.6,11.5]};
box(-1.2,1.2,0,1.1,3248,3249.6,'bikeY');deco(-1.1,1.1,1.1,1.25,3248.2,3249.4,'steel');box(1.1,2.2,0,0.45,3266,3268,'bench');box(-2.2,0.3,0,0.9,3292,3294,'concrete');deco(-2.1,0.2,0.9,1.5,3292.2,3293.8,'plant');
npcAt(-1.1,3278,0);
/* E. 南京東路：走天橋過去 */
for(let i=0;i<12;i++)box(-1.4,1.4,0,0.46*(i+1),3330+0.7*i,3338.4,'concrete');box(-1.4,1.4,5.2,5.52,3338.4,3356,'concrete');for(let i=0;i<12;i++)box(-1.4,1.4,0,5.52-0.46*(i+1),3356+0.7*i,3356+0.7*(i+1),'concrete');
for(const sd of[-1,1]){deco(sd*1.4,sd*1.5,0,6.7,3330,3364.4,'steel');for(let z=3339;z<3356;z+=2)deco(sd*1.38,sd*1.48,5.52,6.6,z,z+0.06,'steel');}
for(const sd of[-1,1])deco(sd*1.3,sd*1.4,5.52,9,3347,3347.3,'steel');hangSign(-1.4,1.4,6.67,7.9,3347,'南京東路','lbb');for(let z=3340;z<3356;z+=4)bulb(0,7.4,z,'#ffd27a',0);
deco(-90,90,0.016,0.03,3338,3358,'asphalt2');for(const z of[3341,3347,3353])deco(-90,90,0.031,0.04,z,z+0.15,'white');L.streets.push(3343,3352);
/* F. 小巨蛋廣場：演唱會剛散場的人潮 */
deco(-40,40,0.012,0.024,3364,3404,'plaza');for(const sd of[-1,1]){for(let z=3366;z<3380;z+=1.4)npcAt(sd*(3.9+((z*7)%1.3)),z,0);for(let z=3392;z<3402;z+=2.2)npcAt(sd*(3.5+((z*5)%1.2)),z,6);}
for(let i=0;i<13;i++)box(-8,8,0,0.4615*(i+1),3380+0.77*i,3404,'concrete');deco(-8,8,6,6.012,3390,3404,'plaza');for(const sd of[-1,1])deco(sd*8,sd*8.3,0,7,3380,3404,'steel');
/* G. 小巨蛋：外面的樓梯爬上圓弧屋頂 */
for(let i=0;i<18;i++)box(-1.4,1.4,6,6+0.4445*(i+1),3404+0.77*i,3418,'grate');for(const sd of[-1,1])deco(sd*1.4,sd*1.55,6,15.2,3404,3418,'steel');
box(-34,34,0,14,3418,3470,'arenaW');for(const sd of[-1,1])box(sd*1.6,sd*34,0,14,3404,3418,'arenaW',{col:false});
const ARY=z=>14+2.6*Math.sin(Math.PI*Math.max(0,Math.min(1,(z-3418)/52)));
for(let z=3418;z<3470;z+=0.75){const y=ARY(z+0.375);box(-26,26,14,y,z,z+0.75,'arenaR');}for(let k=2,j=0;3418+0.75*k<3468;k+=5,j++){const z=3418+0.75*k,y=ARY(z+0.375);deco(-25,25,y+0.005,y+0.035,z+0.2,z+0.5,['ledB','ledC','ledP'][j%3]);}
for(const sd of[-1,1]){deco(sd*1.6,sd*34,9.2,11.2,3403.95,3404,'ledScreen');}hsign(-16,12.6,3403.9,15,'-s','臺北小巨蛋','lbb');hsign(16,12.6,3403.9,15,'-s','TAIPEI ARENA','lb');
box(-1.0,1.0,ARY(3436),ARY(3436)+1.0,3436,3437.4,'ac');box(2.4,4.6,ARY(3452),ARY(3452)+1.1,3452,3454,'ac');light(-3,19,3430,'#9fc8ff');light(3,19,3456,'#c9b8ff');
/* H. 後面的樓梯下到南京東路 */
for(let i=0;i<30;i++)box(-1.4,1.4,0,14-0.4667*(i+1),3470+0.77*i,3470+0.77*(i+1),'grate');for(const sd of[-1,1])deco(sd*1.4,sd*1.55,0,15,3470,3493.1,'steel');
deco(-30,30,0,0.15,3494,3495,'concrete');curbRow(-1,3495,3501,4.6);streetName(4.6,3496,'南京東路四段');
L.bz.push({s0:3081,s1:3088,y0:-9,y1:30,lo:[-4.4,-3],hi:[4.4,3]},{s0:3088,s1:3124,y0:-9,y1:30,lo:[-3,-3],hi:[3,3]},{s0:3124,s1:3128,y0:-9,y1:30,lo:[-3,-1.1],hi:[3,1.1]},{s0:3128,s1:3143.4,y0:-9,y1:30,lo:[-1.1,-1.1],hi:[1.1,1.1]},
  {s0:3143.4,s1:3147,y0:-9,y1:30,lo:[-1.1,-3],hi:[1.1,3]},{s0:3147,s1:3206,y0:-9,y1:30,lo:[-3,-3],hi:[3,3]},{s0:3206,s1:3210,y0:-9,y1:30,lo:[-3,-2],hi:[3,2]},{s0:3210,s1:3224,y0:-9,y1:30,lo:[-2,-2],hi:[2,2]},{s0:3224,s1:3226,y0:-9,y1:30,lo:[-2,-2.2],hi:[2,2.2]},{s0:3226,s1:3326,y0:-9,y1:30,lo:[-2.2,-2.2],hi:[2.2,2.2]},
  {s0:3326,s1:3330,y0:-9,y1:30,lo:[-2.2,-1.1],hi:[2.2,1.1]},{s0:3330,s1:3364.4,y0:-9,y1:30,lo:[-1.1,-1.1],hi:[1.1,1.1]},{s0:3364.4,s1:3368,y0:-9,y1:30,lo:[-1.1,-3.3],hi:[1.1,3.3]},{s0:3368,s1:3376,y0:-9,y1:30,lo:[-3.3,-3.3],hi:[3.3,3.3]},
  {s0:3376,s1:3380,y0:-9,y1:30,lo:[-3.3,-1.3],hi:[3.3,1.3]},{s0:3380,s1:3390,y0:-9,y1:30,lo:[-1.3,-1.3],hi:[1.3,1.3]},{s0:3390,s1:3392,y0:-9,y1:30,lo:[-1.3,-3],hi:[1.3,3]},{s0:3392,s1:3400,y0:-9,y1:30,lo:[-3,-3],hi:[3,3]},
  {s0:3400,s1:3404,y0:-9,y1:30,lo:[-3,-1.1],hi:[3,1.1]},{s0:3404,s1:3418,y0:-9,y1:30,lo:[-1.1,-1.1],hi:[1.1,1.1]},{s0:3418,s1:3422,y0:-9,y1:30,lo:[-1.1,-5],hi:[1.1,5]},{s0:3422,s1:3466,y0:-9,y1:30,lo:[-5,-5],hi:[5,5]},
  {s0:3466,s1:3470,y0:-9,y1:30,lo:[-5,-1.1],hi:[5,1.1]},{s0:3470,s1:3493.1,y0:-9,y1:30,lo:[-1.1,-1.1],hi:[1.1,1.1]},{s0:3493.1,s1:3501,y0:-9,y1:30,lo:[-1.1,-4.4],hi:[1.1,4.4]});
L.amb.push({s0:3190,x0:0,y:9.2,type:'low',act:3178},{s0:3310,x0:0,y:0,type:'grab',act:3298},{s0:3398,x0:0,y:6,type:'grab',act:3388});
egg('shiba',2.5,0,3110,'富錦街的柴犬');egg('ticket',-3.4,ARY(3444),3444,'小巨蛋屋頂的跨年演唱會門票');
}
/* 彩蛋 */
egg('cat',2.5,0,120,'頂樓的黑貓');egg('lucky',1.0,0,300,'窄巷的招財貓');egg('charm',3.4,0,458,'福聚宮的平安符');egg('cactus',1.0,6.5,543.5,'鐵窗上的仙人掌');
egg('balloon',-3.2,0,975,'天台的跨年氣球');egg('plane',3.7,3.55,1223.7,'登機梯上的飛機模型');egg('teaegg',-1.2,0.12,1720.2,'便利商店的茶葉蛋');egg('doll',2.1,0,1688,'夾娃娃機的娃娃');
L.wheel={x:-330,s:1830,r:36};
sideBldgs(1110,1180,7);

sideBldgs(548,700,11);sideBldgs(700,840,11);
L.train={x:-2.25,hw:1.3,y:10,h:3.1,n:4,carL:12.2,gapL:0.5,trig:646,meet:692,v:19,stop:792,dec:2.4};
const TRB=[];for(let i=0;i<L.train.n;i++)TRB.push({minX:L.train.x-L.train.hw,maxX:L.train.x+L.train.hw,minY:L.train.y,maxY:L.train.y+L.train.h,minS:-1e4,maxS:-1e4,mat:null,col:false,wall:false,npc:null,_st:0,dyn:true});
L.trainBoxes=TRB;

const PLB=L.taxi?[[2.0,7.0,3.05,3.55,-25,-19.3],[-2.0,2.0,2.1,6.1,-38.5,-1]].map(o=>({minX:o[0],maxX:o[1],minY:o[2],maxY:o[3],minS:0,maxS:0,ds0:o[4],ds1:o[5],mat:null,col:true,wall:false,npc:null,_st:0,dyn:true})):[];L.planeBoxes=PLB;
function layoutPlane(){if(!L.taxi)return;const n=L.taxi.nose0+S.pl.ds;for(const b of PLB){b.minS=n+b.ds0;b.maxS=n+b.ds1;}}
for(const [ns,nx] of[[1446,2.2],[1580,3.5],[1652,1.6],[1684,0.1],[1731,-2.6],[1737,2.9],[1821,-2]])L.npcs.push((()=>{const n={x:nx,s:ns,ry:R()*6.28,c:R(),hit:false,hitT:0,dir:1};const b=box(nx-0.28,nx+0.28,nx===-2?7:0,(nx===-2?7:0)+1.7,ns-0.2,ns+0.2,null);b.npc=n;n.box=b;return n;})());

L.cps.push({s:6,y:15},{s:173.5,y:12},{s:339,y:0},{s:571,x:5.2,y:11},{s:808,y:10},{s:940,y:12},{s:1080,y:4},{s:1190,y:0},{s:1434,y:0},{s:1641,x:0.5,y:0});L.cps.sort((a,b)=>a.s-b.s);L.cps.forEach((c,i)=>c.gt=i*37);
// 選關用：內湖站月台（⑧ 起點）、南港展覽館站月台（⑨ 起點）、南港車站裡面、流行音樂中心、水晶屋頂盡頭（⑩ 起點）。gt：讓號誌時相和從下一個檢查點出發時一樣
L.cps.push({s:1896,x:5.2,y:11,gt:10*37-8.2},{s:2284,x:5.2,y:11,gt:12*37-40.1},{s:2400,x:1.5,y:-12,gt:12*37-28.9},{s:2470,y:-12,gt:12*37-21.2},{s:2574,y:4.6,gt:12*37-15.6},{s:2694,y:11,gt:12*37-4.7},{s:2716,x:5.2,y:11,gt:12*37-2.7},{s:3082,y:0,gt:14*37-34.4},{s:3150,y:9.2,gt:14*37-27},{s:3232,y:0,gt:14*37-21.1},{s:3370,y:0,gt:14*37-11.9},{s:3426,y:15.25,gt:14*37-7.7});L.cps.sort((a,b)=>a.s-b.s); // ⑪ 松山區的 gt 用模擬校正過
L.segs.push({s:-1e9,n:'① 頂樓加蓋',sub:'中山區老公寓屋頂'},{s:200,n:'② 招牌窄巷',sub:'南京東路巷弄'},{s:336,n:'③ 遼寧街夜市',sub:'往文湖線高架衝'},{s:526,n:'④ 文湖線高架',sub:'南京復興站 → 中山國中站'},{s:806,n:'⑤ 大樓天台',sub:'跨年夜的頂樓'},{s:1110,n:'⑥ 松山機場',sub:'民權東路 → 停機坪 → 觀景台'},{s:1404,n:'⑦ 內湖',sub:'民權大橋 → 成功路 → 內湖站'},{s:1906,n:'⑧ 南港',sub:'文湖線高架 → 軟體園區頂樓 → 南港展覽館'},{s:2284,n:'⑨ 南港車站',sub:'三鐵轉乘上下樓梯 → 流行音樂中心屋頂'},{s:2716,n:'⑩ 松山',sub:'彩虹橋 → 饒河夜市 → 松山車站'},{s:3081,n:'⑪ 松山區',sub:'富錦街 → 民生社區頂樓 → 敦化北路 → 小巨蛋'},{s:3501,n:'⑫ 信義',sub:'空橋 → 跨年人潮 → 101 樓下 00:00 → 電梯上 89 樓 → 跳傘'});
// 選關：每一段從離起點最近的檢查點出發
L.segCp=L.segs.map((g,i)=>{if(i===0)return 0;let b=0,bd=1e9;L.cps.forEach((c,k)=>{const d=Math.abs(c.s-g.s)+(c.s<g.s?0:6);if(d<bd){bd=d;b=k;}});return b;});
L.amb.push({s0:113.5,x0:2.2,y:16,type:'grab',act:99},{s0:303,x0:0,y:0,type:'low',act:283},{s0:414,x0:0,y:0,type:'grab',act:394},{s0:472,x0:-1.2,y:0,type:'low',act:450},{s0:492,x0:1.2,y:0,type:'grab',act:466},{s0:597,x0:5.2,y:11,type:'grab',act:577},{s0:790,x0:1.8,y:10,type:'low',act:768},{s0:892,x0:0,y:10,type:'low',act:874},{s0:984,x0:0,y:12,type:'grab',act:966},{s0:1692,x0:0.5,y:0,type:'low',act:1677},{s0:1740,x0:0,y:0.12,type:'grab',act:1727});
for(const a of L.amb){a.s=a.s0;a.x=a.x0;a.state='idle';a.t=0;}
L.shotPts=[110,406,600,849,1350,1540,1812,1945,2120,2470,2740,2950].map(s=>s>=NS0?s+ND:s).map(s=>s>=MS0?s+MD:s).concat([2480,2610,3240]).sort((a,b)=>a-b).map(s=>({s,used:false}));

/* ===== ⑥ 松山機場加長：停機坪上一架跳一架（兩架 ATR 的上單翼、A321 的後掠翼和機身），再爬上更像真的第一航廈觀景台（植生牆岔路、咖啡廳、山形景觀牆左右繞） ===== */
for(const b of L.boxes)if(b.minS<AS0-0.1&&b.maxS>AS0+0.1)b.maxS+=AD; // 地面、草地、跑道跟著變長
shiftFrom(AS0,AD);
L.rwy.s1+=AD;L.wheel.s+=AD;L.pit7.s0+=AD;L.pit7.s1+=AD;L.roadS2.s0+=AD;L.roadS2.s1+=AD;
for(const g of L.segs)if(g.s>=AS0)g.s+=AD;
for(const p of L.shotPts)if(Math.abs(p.s-(1350+AD))<0.01)p.s=1460; // 原本在舊觀景台上的子彈，改到新觀景台前面的空地
L.shotPts.sort((a,b)=>a.s-b.s);
{
/* 停在路線右邊的飛機：機頭朝右邊的維修棚廠，機翼橫在路線上 */
function parked(type,cx,cs,liv,num){const T=PT[type],pw=[];L.planes.push({x:0,nose:0,type,liv,T,rot:-Math.PI/2,cx,cs,noWL:true});
  box(cx-T.len+5,cx-1.2,T.belly,T.belly+2*T.r,cs-T.r,cs+T.r,null); // 機身
  box(cx-T.ng-0.4,cx-T.ng+0.4,0,T.belly,cs-0.3,cs+0.3,null); // 鼻輪
  if(T.high){for(const sd of[-1,1])box(cx-15.3,cx-11.9,0,T.belly+0.75,cs-sd*(T.r+0.3)-0.55,cs-sd*(T.r+0.3)+0.55,null); // 起落架整流罩
    pw.push(box(cx-T.root-T.c0,cx-T.root,T.belly+2*T.r-0.15,T.belly+2*T.r+0.25,cs-T.span/2,cs+T.span/2,null));} // 上單翼：一整片平的
  else{const a=T.r*0.85,d=T.span/2-a,y0=T.belly+0.95,N=18,w=d/N;
    for(const sd of[-1,1]){box(cx-T.root-4.1,cx-T.root-2.9,0,y0,cs-sd*T.gear-0.45,cs-sd*T.gear+0.45,null); // 主輪
      const ed=T.eng-a,ele=-T.root-ed*T.sw,es=ele+T.el*0.45-T.el/2;box(cx+es-T.el/2,cx+es+T.el/2,0.5,2.75,cs-sd*T.eng-T.er,cs-sd*T.eng+T.er,null); // 引擎
      for(let i=0;i<N;i++){const d0=i*w,d1=(i+1)*w,le=-T.root-d0*T.sw,te=-T.root-d1*T.sw-(T.c0+(T.c1-T.c0)*d1/d),l0=a+d0,l1=a+d1; // 後掠、有上反角的下單翼：切成一條一條
        pw.push(box(cx+te,cx+le,y0+d0*T.dh-0.45,y0+d1*T.dh,sd>0?cs-l1:cs+l0,sd>0?cs-l0:cs+l1,null));}}}
  for(const b of pw)b.plw=L.planes.length;
  deco(cx-T.len-6,cx+3,0.022,0.035,cs-0.12,cs+0.12,'yellow');deco(cx+1.2,cx+1.5,0.022,0.035,cs-3,cs+3,'yellow');
  L.signs.push({x:cx+4.2,y:0.04,s:cs+3.4,face:'+y',text:num,style:'paint',vert:false,w:2.6,h:2.0});
  for(const sd of[-1,1])deco(cx-T.len-4,cx+4,0.022,0.035,cs+sd*(T.span/2+1.9),cs+sd*(T.span/2+2.1),'redP');}
deco(-170,170,0,0.02,1336,1447,'apronC');
/* A. 塔台底座盡頭：黃色的機翼維修工作梯 */
for(let i=0;i<4;i++)box(8.6,10.6,0,2.4+0.4*(i+1),1336+1.35*i,1341.5,'stair');
for(const x of[8.45,10.6])deco(x,x+0.15,0,5.1,1336,1341.5,'yellow');for(const x of[8.45,10.6])deco(x,x+0.15,5.0,5.12,1336,1341.5,'yellow');
deco(8.6,10.6,0,0.3,1335.9,1341.6,'yellow');bulb(8.5,5.3,1341.3,'#ffb020',2);bulb(10.7,5.3,1341.3,'#ffb020',2);
/* B. 兩架 ATR 並排，機翼尖之間要跳；C. A321：從翼尖沿著後掠翼往機身跑、爬上機身、再從另一邊的機翼跑到翼尖 */
parked('ATR',22.4,1355,2,'21');parked('ATR',22.4,1386,4,'22');parked('A321',36.45,1420.9,5,'23');
/* D. 航廈前面的一層樓附屬建築＋外牆鐵梯上屋頂 */
box(3,16,0,4.1,1438.9,1447,'terminal');box(3,16,4.1,4.4,1438.9,1447,'concrete');deco(3,16,3.2,3.5,1438.85,1438.9,'neonC');
for(let i=0;i<9;i++)box(8.6,10.6,4.4,4.4+0.4667*(i+1),1440.7+0.7*i,1447,'stair');for(const x of[8.45,10.6])deco(x,x+0.15,4.4,9.6,1440.7,1447,'steel');
bulb(9.6,6.2,1440.4,'#ffd27a',0);
/* 停機坪的燈塔、右邊的維修棚廠 */
for(const [x,ss] of[[-30,1372],[-30,1430],[46,1372]]){deco(x-0.25,x+0.25,0,24,ss,ss+0.5,'steel');deco(x-2.2,x+2.2,24,25.6,ss-0.2,ss+0.7,'roofM');for(let k=0;k<5;k++)bulb(x-1.8+k*0.9,24.6,ss-0.25,'#fff1d8',2);L.pools.push({x:x*0.82,s:ss+3,r:30,c:'#ffdcae'});}
deco(52,120,0,20,1340,1446,'concrete');deco(51.9,52,2,18,1350,1436,'jetb');hsign(51.85,17,1393,18,'-x','維修棚廠','lb');
for(const ss of[1350,1380,1410,1440])light(9.5,9,ss,'#ffe2b8');light(14,10,1421,'#ffe2b8');
L.bz.push({s0:1336,s1:1403,y0:2.3,y1:30,lo:[9.0,9.0],hi:[10.2,10.2]}, // 工作梯、兩架 ATR 的機翼、中間的空隙
  {s0:1403,s1:1418.9,y0:2.3,y1:30,lo:[9.0,12.8],hi:[10.2,16.8]},{s0:1418.9,s1:1422.9,y0:2.3,y1:30,lo:[12.8,12.8],hi:[16.8,16.8]},{s0:1422.9,s1:1438.9,y0:2.3,y1:30,lo:[12.8,9.0],hi:[16.8,10.2]}, // A321 的後掠翼
  {s0:1438.9,s1:1447,y0:2.3,y1:30,lo:[8.9,8.9],hi:[10.3,10.3]},{s0:1336,s1:1447,y0:-9,y1:2.3,lo:[-12,-12],hi:[14,14]});
/* E. 第一航廈屋頂觀景台 */
box(-34,34,0,8.3,1447,1560,'terminal');box(-34,34,8.3,8.6,1447,1560,'concrete');for(const sd of[-1,1])box(sd*34,sd*33.7,8.6,9.4,1447,1560,'concrete');
deco(-34,34,6.8,7.4,1446.95,1447,'neonC');hsign(-16,4.6,1446.94,9,'-s','第一航廈','lb');
for(const [x0,x1] of[[-33.7,8.4],[10.8,33.7]]){deco(x0,x1,8.6,9.7,1447,1447.08,'glass2');deco(x0,x1,9.66,9.76,1446.98,1447.1,'steel');}
for(const sd of[-1,1])deco(sd*6.4,sd*6.7,8.6,13.6,1453,1453.3,'steel');deco(-6.7,6.7,10.9,13.4,1453,1453.3,'dark');hsign(0,12.15,1452.96,12.6,'-s','臺北松山機場','lbb');
/* 前面的空地：左邊山形景觀牆、右邊雲朵椅 */
deco(-11.5,-9.2,8.6,10.4,1455,1466,'mtnW');deco(-11.5,-9.2,10.4,11.4,1457,1463.5,'mtnW');deco(-11.5,-9.2,11.4,12.1,1459,1461.5,'mtnW');
for(const [x,ss,w] of[[10,1456,2.2],[10.6,1459.4,1.6],[9.7,1462.4,2.4],[10.8,1465,1.4]]){deco(x-w/2,x+w/2,8.6,9.05,ss,ss+w*0.9,'cloudS');deco(x-w/2+0.3,x+w/2-0.3,9.05,9.2,ss+0.25,ss+w*0.9-0.25,'cloudS');}
/* F. 岔路：中間一面 16 公尺長、3.5 公尺高的植生牆。左邊穿過觀景台咖啡（要滑過菜單看板）、右邊沿著花台（鵝卵石椅可以繞或翻） */
box(-1.6,1.6,8.6,12.1,1470,1486,'vwall');deco(-1.9,1.9,8.6,9.0,1469.7,1486.3,'pot');deco(-1.75,1.75,12.1,12.25,1469.85,1486.15,'steel');hsign(0,11.3,1469.94,2.6,'-s','植生牆','lb');
for(let ss=1472;ss<1486;ss+=4)for(const x of[-1.7,1.7])bulb(x,12.4,ss,'#c8ffb0',0);
box(-11,-7.2,8.6,11.8,1471,1485,'kiosk');deco(-7.2,-5.6,11.2,11.35,1471,1485,'awnG');deco(-7.25,-6.7,8.6,9.7,1473,1483,'counter');hsign(-7.24,11.9,1478,4.2,'+x','觀景台咖啡','lby');
hangSign(-7.0,-1.6,9.6,10.3,1478.5,'手沖咖啡','lby');for(const ss of[1474,1482])bulb(-6.2,11.1,ss,'#ffd9a0',0);
box(2.2,4.4,8.6,9.4,1475,1477.4,'pebble');box(4.3,6.6,8.6,9.4,1481,1483.4,'pebble');for(let ss=1467;ss<1488;ss+=3.5){deco(7.2,8.2,8.6,9.2,ss,ss+3,'pot');deco(7.3,8.1,9.2,9.7,ss+0.2,ss+2.8,'plant');}
egg('pass',-4.0,8.6,1482.5,'觀景台咖啡廳的登機證');
/* G. 山形景觀牆左右交錯：要左右繞過去 */
for(const [ss,sd] of[[1498,-1],[1509,1],[1520,-1],[1531,1]]){const xa=sd<0?-6.5:-0.6,xb=sd<0?0.6:6.5,pk=sd<0?xa+2.6:xb-2.6;
  box(xa,xb,8.6,11.0,ss,ss+1.2,'mtnW');box(xa+1.1,xb-1.1,11.0,11.7,ss,ss+1.2,'mtnW');box(pk-1.6,pk+1.2,11.7,12.3,ss,ss+1.2,'mtnW');box(pk-0.5,pk+0.4,12.3,12.8,ss,ss+1.2,'mtnW');
  for(let x=xa+0.6;x<xb;x+=1.5)bulb(x,10.8,ss-0.03,'#ffd9a0',0);
  L.signs.push({x:sd<0?3.3:-3.3,y:8.62,s:ss-4.5,face:'+y',text:sd<0?'→':'←',style:'paint',vert:false,w:1.8,h:1.8});}
for(const [x,ss,w] of[[-8,1492,2],[8.2,1502,1.6],[-8.4,1514,2.2],[8,1525,1.8],[-8.2,1535,1.6]]){deco(x-w/2,x+w/2,8.6,9.05,ss,ss+w*0.9,'cloudS');deco(x-w/2+0.3,x+w/2-0.3,9.05,9.2,ss+0.25,ss+w*0.9-0.25,'cloudS');}
for(const [x,ss] of[[7.6,1493],[-7.6,1505],[7.8,1516],[-7.5,1527]])box(x-0.7,x+0.7,8.6,9.5,ss,ss+1.4,'pebble');
/* H. 觀景台牌子、望遠鏡、往內湖的出口 */
hsign(0,11.1,1539.9,5,'-s','觀景台','lb');deco(-2.7,2.7,10.55,11.65,1539.95,1540.05,'board');for(const sd of[-1,1])deco(sd*2.6,sd*2.75,8.6,10.6,1540,1540.1,'steel');
for(const x of[-6,6])deco(x-0.12,x+0.12,8.6,9.9,1548,1548.3,'steel'),deco(x-0.3,x+0.3,9.9,10.3,1547.9,1548.6,'gear');
for(const sd of[-1,1]){deco(sd*12,sd*12.1,8.6,9.7,1536,1554,'steel');for(let ss=1537;ss<1553;ss+=4)deco(sd*10.8,sd*11.6,8.6,9.05,ss,ss+1.6,'bench');}
for(const sd of[-1,1]){deco(sd*1.6,sd*12,9.6,9.7,1553.9,1554,'steel');for(let x=1.6;x<=12;x+=2)deco(sd*x-0.04,sd*x+0.04,8.6,9.6,1553.9,1554,'steel');}hsign(0,10.3,1553.85,3.2,'-s','往內湖 →','lbb');
for(let ss=1500;ss<1554;ss+=6)for(const x of[-9,9])bulb(x,9.9,ss,'#ffd9a0',0);for(const ss of[1460,1478,1505,1526,1546])light(0,11.5,ss,'#ffd9a0');
L.bz.push({s0:1447,s1:1452,y0:7,y1:30,lo:[8.9,-8.5],hi:[10.3,8.5]},{s0:1452,s1:1466,y0:7,y1:30,lo:[-8.5,-8.5],hi:[8.5,8.5]},{s0:1466,s1:1469,y0:7,y1:30,lo:[-8.5,-7],hi:[8.5,7]},
  {s0:1469,s1:1488,y0:7,y1:30,lo:[-7,-7],hi:[7,7]},{s0:1488,s1:1496,y0:7,y1:30,lo:[-7,-6],hi:[7,6]},{s0:1496,s1:1533,y0:7,y1:30,lo:[-6,-6],hi:[6,6]},{s0:1533,s1:1538,y0:7,y1:30,lo:[-6,-8],hi:[6,8]},
  {s0:1538,s1:1549,y0:7,y1:30,lo:[-8,-8],hi:[8,8]},{s0:1549,s1:1553.5,y0:7,y1:30,lo:[-8,-1.4],hi:[8,1.4]},{s0:1553.5,s1:1560,y0:7,y1:30,lo:[-1.4,-1.4],hi:[1.4,1.4]});
L.amb.push({s0:1542,x0:0,y:8.6,type:'grab',act:1531,s:1542,x:0,state:'idle',t:0});
}
/* ===== ⑬ 文山（無教學）：市府前廣場 → 捷運跨年專車（地下隧道 → 出山洞上高架）→ 萬芳社區站 → 萬芳路右轉興隆路（經過一間學校）→ 木柵路左轉 → 景美溪水門、河濱、橋 → 政大 → 動物園 → 貓空纜車 → 貓空天空綠洲 ===== */
{
const prof=s=>s<4700?-12.6:s<4840?-12.6+(s-4700)*(23.6/140):11; // 捷運車廂地板的高度
/* A. 廣場上的捷運入口，下樓梯、過閘門、再下到月台 */
for(const sd of[-1,1]){deco(sd*1.8,sd*2.0,0,3.2,4484,4500,'glassS');deco(sd*1.8,sd*2.0,-7.5,0.2,4486,4500,'tileW');}deco(-2.3,2.3,3.2,3.45,4483.5,4500.5,'roofM');hsign(0,3.95,4483.4,3.4,'-s','捷運 市政府站','lbb');bulb(0,3.0,4484,'#f2f6ff',0);
for(let i=0;i<16;i++)box(-1.6,1.6,-7.8,-0.45*(i+1),4486+0.875*i,4486+0.875*(i+1),'stair');
box(-6,6,-7.8,-7.2,4500,4522,'tileF');deco(-6.2,6.2,-3.9,-3.7,4500,4522,'ceilW');for(const sd of[-1,1])deco(sd*6,sd*6.2,-7.2,-3.7,4500,4522,'tileW');
for(const x of[-2.7,-0.9,0.9,2.7]){box(x-0.18,x+0.18,-7.2,-6.2,4511,4512.6,'fare');deco(x-0.02,x+0.02,-6.2,-6.1,4511,4512.6,'neonC');}hsign(0,-4.5,4509.8,5,'-s','跨年專車 往萬芳社區 ↓','lby');
for(let z=4502;z<4522;z+=4)bulb(0,-3.95,z,'#f2f6ff',0);light(0,-4.5,4506,'#eef4ff');
for(let i=0;i<12;i++)box(-1.6,1.6,-13.2,-7.2-0.45*(i+1),4522+i,4523+i,'stair');for(const sd of[-1,1])deco(sd*1.6,sd*1.8,-13,-3.7,4522,4534,'tileW');
box(-5.2,1.6,-12.9,-12.6,4534,4540,'tileF');box(-5.2,-1.4,-12.9,-12.6,4540,4562,'tileF');deco(-5.2,-1.4,-9.2,-9.0,4534,4562,'ceilW');deco(-5.4,-5.2,-12.6,-9.0,4534,4562,'tileW');deco(-1.6,1.6,-9.2,-9.0,4534,4536,'ceilW');
for(const [z0,z1] of[[4540,4546.6],[4552.4,4562]]){deco(-1.45,-1.38,-12.6,-10.3,z0,z1,'psd');deco(-1.5,-1.35,-10.3,-9.9,z0,z1,'psdH');}
hsign(-5.15,-10.4,4548,5,'+x','跨年專車','lbr');for(let z=4536;z<4562;z+=3)bulb(-3.3,-9.3,z,'#f2f6ff',0);light(-3,-10,4550,'#eef4ff');
deco(1.5,3.2,-13.4,-8.2,4534,4700,'dark');deco(-1.6,1.6,-13.0,-12.9,4534,4700,'dark');
box(-1.4,1.4,-12.9,-12.6,4544,4562,null);box(-1.4,1.4,10.6,11,4893,4913,null); // 車廂地板（看不到）
L.lifts.push({kind:'metro',s0:4550,s1:4556,x:0,w:1.6,T:9,path:[[4551.5,-12.6],[4700,-12.6],[4840,11],[4902,11]]});
/* B. 隧道：燈一盞一盞飛過去，接著從山裡鑽出來上高架 */
for(let z=4562;z<4776;){const st=z<4700?5:1,y=prof(z+st/2);deco(-2.7,-2.4,y-0.9,y+4.2,z,z+st+0.05,'concrete');deco(2.4,2.7,y-0.9,y+4.2,z,z+st+0.05,'concrete');deco(-2.7,2.7,y+4.2,y+4.5,z,z+st+0.05,'dark');deco(-2.7,2.7,y-1.2,y-0.9,z,z+st+0.05,'concrete');z+=st;} // 上坡那段切細，才不會一階一階
for(let z=4565;z<4776;z+=9)for(const sd of[-1,1])bulb(sd*2.35,prof(z)+3.0,z,z%18<9?'#ffd9a0':'#bfe0ff',1);
/* 山：一層一層疊，中間留出隧道的洞（不然從車廂裡會看到一整片綠牆） */
for(let k=0;k<7;k++){const x0=-70+k*4,x1=70-k*5,y1=6+k*4.2;for(let z=4636+k*6;z<4776;z+=10){const z1=Math.min(4776,z+10),cy=Math.max(prof(z),prof(z1))+4.6;deco(x0,-2.7,-15,y1,z,z1,'leaf');deco(2.7,x1,-15,y1,z,z1,'leaf');if(y1>cy)deco(-2.7,2.7,cy,y1,z,z1,'leaf');}}
deco(-9,-2.7,-2,8.6,4772,4776,'concrete');deco(2.7,9,-2,8.6,4772,4776,'concrete');deco(-2.7,2.7,prof(4776)+4.6,8.6,4772,4776,'concrete'); // 山洞口
/* C. 高架到萬芳社區站 */
for(let z=4776;z<4895;){const st=z<4840?1:4,y=prof(z+st/2);deco(-1.9,1.9,y-1.5,y-0.6,z,z+st+0.05,'viaduct');for(const sd of[-1,1])deco(sd*1.9,sd*2.05,y-0.6,y+0.6,z,z+st+0.05,'barrier');z+=st;}
for(let z=4790;z<4895;z+=20)cyl(0,0,z,0.9,prof(z)-1.5,'viaduct');
box(-5.2,-1.4,10.4,11,4895,4945,'platform');deco(-1.42,-1.38,11,12.8,4895,4900.5,'psd');deco(-1.42,-1.38,11,12.8,4907,4945,'psd');deco(-1.9,1.9,10,10.4,4895,4945,'viaduct');
for(const sd of[-1,1])deco(sd*5.2,sd*5.5,10,15,4895,4945,'stationW');L.arches.push({s0:4895,s1:4945,w:5.6,y:15,h:3,cap:true});for(let z=4895;z<=4945;z+=6)L.arches.push({s0:z,s1:z+0.4,w:5.75,y:14.95,h:3.1,rib:true});
for(const z of[4912,4930])hsign(-5.15,12.8,z,4,'+x','萬芳社區','lbb');for(let z=4897;z<4945;z+=3)bulb(-3.3,14.2,z,'#f2f6ff',0);light(-3,13.5,4920,'#e6eeff');
for(let z=4897;z<4945;z+=12)cyl(0,0,z,1.1,10,'viaduct');
/* D. 月台盡頭的樓梯下到萬芳路 */
for(let i=0;i<24;i++)box(-4.6,-1.8,-0.3,11-0.458*(i+1),4945+1.2*i,4945+1.2*(i+1),'stair');for(const x of[-4.75,-1.8])deco(x,x+0.15,0,12,4945,4973.8,'glassS');deco(-4.8,-1.65,12.2,12.4,4945,4973.8,'roofM');
L.bz.push({s0:4484,s1:4486,y0:-9,y1:12,lo:[-8,-1.4],hi:[8,1.4]},{s0:4486,s1:4500,y0:-14,y1:3,lo:[-1.4,-1.4],hi:[1.4,1.4]},{s0:4500,s1:4522,y0:-9,y1:-3.7,lo:[-1.4,-1.4],hi:[1.4,1.4]},
  {s0:4522,s1:4534,y0:-14,y1:-3.7,lo:[-1.4,-1.4],hi:[1.4,1.4]},{s0:4534,s1:4540,y0:-14,y1:-8,lo:[-1.4,-4.6],hi:[1.4,-1.8]},{s0:4540,s1:4546.6,y0:-14,y1:-8,lo:[-4.6,-4.6],hi:[-1.8,-1.8]},{s0:4546.6,s1:4551,y0:-14,y1:-8,lo:[-4.6,-1.0],hi:[-1.8,1.0]},{s0:4551,s1:4562,y0:-14,y1:-8,lo:[-1.0,-1.0],hi:[1.0,1.0]},
  {s0:4900.5,s1:4907,y0:5,y1:20,lo:[-1.0,-4.6],hi:[1.0,-1.8]},{s0:4907,s1:4945,y0:5,y1:20,lo:[-4.6,-4.6],hi:[-1.8,-1.8]},{s0:4945,s1:4974,y0:-3,y1:20,lo:[-4.4,-4.4],hi:[-2.0,-2.0]});
box(-600,600,-1,0,4776,6600,'asphalt');L.deep=[[4484,4780,-16]];
box(-4.6,-1.8,11,11.9,4925,4926.2,'bench');
L.cps.push({s:4470,y:0,gt:359.77-5.1},{s:4912,x:-3.2,y:11,gt:377.72-5.1});
}
{
/* ⑬ 文山（續）：萬芳路 → 右轉興隆路四段（左邊是一間學校，不放校名）→ 左轉木柵路 → 景美溪水門、河濱、橋 → 左轉萬壽路 → 圖書館草坡上屋頂 → 動物園站 → 貓空纜車動物園站 */
function rowBldgs(s0,s1,sd,ref,x0s){let z=s0;while(z<s1-1){let e=Math.min(s1,z+8+R()*14);if(s1-e<5)e=s1;const tall=R()<0.25,h=tall?ref+12+R()*26:Math.max(7,ref-6+R()*12),x0=sd*((x0s||9)+R()*1.2);
    box(x0,sd*32,0,h,z,e,tall?'office':pick(FAC),{col:false});const face=sd<0?'+x':'-x',fx=x0-sd*0.06;if(!tall){deco(x0,sd*32,h,h+0.2,z,e,'roof');if(R()<0.5)waterTower(sd*(15+R()*10),h+0.2,z+2+R()*Math.max(0.1,e-z-4),false);}
    if(R()<0.85)vsign(fx,Math.max(3,Math.min(h-3,ref-2+R()*7)),z+1.2+R()*Math.max(0.1,e-z-2.4),face);if(R()<0.5)hsign(fx,Math.max(2.6,Math.min(h-1.5,3.4)),(z+e)/2,Math.min(5,e-z-1),face);z=e;}}
/* D. 萬芳路：車站高架在頭上，兩邊是山坡上的社區 */
deco(-7,7,0.012,0.022,4974,5010,'asphalt2');curbRow(1,4978,5006,6.2);rowBldgs(4974,5000,-1,10);box(8,18,0,14,4980,5008,'fC',{col:false});deco(8,18,14,14.2,4980,5008,'roof');
for(const z of[4990,5004])cyl(-3.2,0,z,1.0,10,'viaduct');deco(-5.2,-1.4,10,10.4,4945,5010,'viaduct');
signal(5.6,5008,'-s');streetName(-6.2,4992,'萬芳路');box(-5.5,5.5,0,0.9,4992,4994,'pot');deco(-5.3,5.3,0.9,1.5,4992.2,4993.8,'plant');
/* 右轉興隆路（轉角內側是一棟大樓） */
deco(-9,9,0.012,0.022,5010,5042,'asphalt2');for(let x=-6;x<6;x+=1.2)deco(x,x+0.6,0.025,0.032,5012,5015,'white');box(8,17,0,16,5010,5042,'fA',{col:false});deco(8,17,16,16.2,5010,5042,'roof');
/* E. 興隆路四段 */
deco(-7.6,7.6,0.012,0.022,5042,5232,'asphalt2');for(let z=5044;z<5230;z+=6)deco(-0.08,0.08,0.025,0.032,z,z+3,'yellow');streetName(6.6,5050,'興隆路四段');
rowBldgs(5042,5232,1,11,9);curbRow(1,5046,5140,6.6);
/* 左邊：學校（圍牆、校門、教學大樓、操場的燈），沒有任何校名 */
deco(-7.9,-7.6,0,2.2,5056,5104,'concrete');deco(-7.9,-7.6,0,2.2,5118,5204,'concrete');for(let z=5057;z<5204;z+=2.4)if(z<5104||z>5118)deco(-7.82,-7.68,2.2,3.3,z,z+0.08,'steel');deco(-7.82,-7.68,3.2,3.3,5056,5204,'steel');
for(const z of[5104,5117.2]){deco(-9.2,-7.2,0,4.6,z,z+0.8,'concrete');deco(-9.3,-7.1,4.6,4.9,z-0.1,z+0.9,'roofM');}deco(-9.2,-7.2,4.2,4.6,5104,5118,'concrete');bulb(-8,4.0,5111,'#fff0d0',2);
box(-13,-10,0,3,5106,5110,'kiosk',{col:false});deco(-10.02,-10,1.2,2.4,5106.4,5109.6,'glass');
box(-70,-24,0,34,5066,5126,'fB',{col:false});deco(-70,-24,34,35,5065,5127,'roofM');box(-64,-28,0,26,5134,5194,'fC',{col:false});deco(-64,-28,26,27,5133,5195,'roofM');
deco(-24,-12,4,4.3,5112,5116,'roofM');for(const x of[-23,-13])deco(x-0.1,x+0.1,0,4,5112,5116,'steel');
deco(-60,-10,0.013,0.02,5128,5200,'grass');for(const [x,z] of[[-14,5132],[-14,5196],[-56,5132],[-56,5196]]){deco(x-0.25,x+0.25,0,18,z,z+0.5,'steel');deco(x-1.6,x+1.6,18,19,z-0.2,z+0.7,'roofM');for(let k=0;k<4;k++)bulb(x-1.2+k*0.8,18.5,z-0.25,'#fff6e0',2);}
for(let z=5060;z<5204;z+=9){cyl(-9.4,0,z,0.18,3.2,'trunk');deco(-11,-7.9,3,5.6,z-1.6,z+1.6,'leaf');}
/* 路口、施工圍欄、塞車的公車和汽車（跳上公車車頂，或從車頂上跳過去） */
roadX(5075,5);crossing(5075,5,16,9,2,-40);signal(-6.4,5068,'+s');signal(6.4,5082,'-s');
box(-2,2,0,1.2,5125,5126,'roadwork');box(-5.5,5.5,0,1.1,5060,5061,'roadwork');box(-5.5,5.5,0,1.0,5100,5101,'barrier2');hangSign(-5.5,5.5,1.1,1.9,5221,'前方施工 請小心','warn');for(const x of[-1.6,1.6])bulb(x,1.35,5124.9,'#ff8a2a',2);
box(-1.4,1.4,0,3.1,5148,5160,'bus');deco(-1.42,1.42,1.6,2.6,5148.3,5159.7,'busWin');deco(-1.2,1.2,3.1,3.3,5150,5158,'roofM');hsign(0,2.9,5159.95,2.4,'+s','綠1','lbb');
for(const [x0,x1] of[[-5,-2.2],[2.2,5]])for(const z of[5146,5153.5]){box(x0,x1,0,1.45,z,z+4.2,'taxi');deco(x0+0.2,x1-0.2,1.45,1.9,z+1,z+3.2,'taxi');}
deco(5.4,6.4,0,2.6,5170,5176,'glassS');deco(5.2,6.6,2.6,2.8,5169.5,5176.5,'roofM');hsign(5.9,3.2,5169.4,2.4,'-s','興隆山莊','lbb');
/* 左轉木柵路，往景美溪 */
deco(-9,9,0.012,0.022,5232,5262,'asphalt2');box(-17,-8,0,15,5232,5262,'fD',{col:false});deco(-17,-8,15,15.2,5232,5262,'roof');
deco(-7.6,7.6,0.012,0.022,5262,5300,'asphalt2');rowBldgs(5262,5298,-1,9);rowBldgs(5262,5298,1,9);streetName(6.6,5268,'木柵路');
/* F. 堤防和水門，河濱步道，橋過景美溪 */
deco(-90,-2.2,0,6,5300,5306,'levee');deco(2.2,90,0,6,5300,5306,'levee');deco(-2.2,2.2,4.2,6,5300,5306,'levee');box(-2.2,2.2,1.05,4.2,5302,5302.4,'gateY');for(const sd of[-1,1])deco(sd*2.2,sd*2.4,0,4.2,5300,5306,'gateY');hsign(0,5.1,5299.9,3.4,'-s','道南水門','warn');
deco(-90,90,0.012,0.02,5306,5335,'grass');deco(-1.5,1.5,0.02,0.03,5306,5335,'bikeP');for(const x of[-5,5])for(let z=5310;z<5335;z+=12){deco(x-0.08,x+0.08,0,4,z,z+0.16,'steel');bulb(x,4.1,z,'#ffe2b8',2);}
for(const [x,z] of[[3.2,5314],[-3.4,5326]])box(x-0.8,x+0.8,0,0.5,z,z+1.6,'bench');box(-5,5,0,1.0,5340,5340.3,'bridgeP');box(-5.5,5.5,0,1.1,5470,5470.4,'steel');
deco(-600,600,-3.2,-3.1,5335,5395,'river');for(const z of[5333,5395])deco(-90,90,-3.1,0,z,z+2,'concrete');
box(-5,5,-0.7,0,5335,5397,'bridgeD');for(const sd of[-1,1]){deco(sd*5,sd*5.2,0,1.2,5335,5397,'bridgeP');for(let z=5338;z<5397;z+=10)bulb(sd*5.1,1.5,z,'#ffe2b8',2);}streetName(5.3,5338,'道南橋');
/* G. 對岸左轉萬壽路，政大的圖書館：跑上草坡、跑過屋頂、跳下來 */
deco(-9,9,0.012,0.022,5397,5452,'asphalt2');box(8,16,0,12,5400,5452,'fB',{col:false});deco(8,16,12,12.2,5400,5452,'roof');
deco(-7.6,7.6,0.012,0.022,5452,5640,'asphalt2');streetName(6.6,5456,'萬壽路');rowBldgs(5452,5478,1,10);
for(let i=0;i<20;i++)box(-6,6,0,0.45*(i+1),5476+1.5*i,5506,'grass');
box(-40,-6,0,9,5500,5550,'glassS',{col:false});box(-6,6,0,9,5506,5546,'roofM');deco(-40,-6,9,9.3,5500,5550,'roofM');for(let z=5504;z<5548;z+=6)deco(-36,-8,1,8,z,z+4,'stationIn');hsign(-6.1,6.5,5520,9,'+x','達賢圖書館','lbb');
for(let z=5510;z<5545;z+=8)box(-4.2,-2.2,9,9.8,z,z+2.4,'skyl');for(let z=5508;z<5546;z+=5)bulb(4.6,9.5,z,'#fff0d0',0);
box(-6,6,0,5.9,5551,5563,'roofM');deco(-6,6,5.9,6.1,5551,5563,'roof');box(-6,6,0,2.9,5565,5571,'kiosk');deco(-6,6,2.9,3.1,5564.5,5571.5,'awnG');
box(12,60,0,20,5478,5560,'leaf',{col:false});
/* H. 動物園站（文湖線終點）在頭上，動物園大門，貓空纜車動物園站 */
for(let z=5580;z<5650;z+=14)for(const x of[-3.2,3.2])cyl(x,0,z,0.8,10,'viaduct');deco(-5,5,10,11,5576,5646,'viaduct');deco(-5.2,5.2,11,15,5610,5646,'stationW');L.arches.push({s0:5610,s1:5646,w:5.4,y:15,h:2.6,cap:true});hsign(-5.25,13,5628,4,'+x','捷運動物園站','lbb');deco(-3,3,11,12.4,5574,5576,'gateY');
deco(-30,30,0.013,0.024,5646,5700,'plaza');
deco(-46,-14,0,8,5656,5660,'concrete');deco(-46,-14,8,9,5655,5661,'roofM');hsign(-30,6.8,5655.9,14,'-s','臺北市立動物園','lbb');
deco(-24,-22,0,6,5664,5668,'bronze');deco(-24.2,-21.8,6,9,5667,5668,'bronze');deco(-25,-21,4,6.2,5662,5669,'bronze');
box(-14,14,0,6,5700,5745,'stationW',{col:false});for(const x of[-2.7,-0.9,0.9,2.7])box(x-0.18,x+0.18,0,1.0,5690,5691.6,'fare');deco(-15,15,14,15,5698,5747,'roofM');deco(-14,14,6,14,5700,5700.3,'glassS');hsign(0,12.5,5699.8,10,'-s','貓空纜車 動物園站','lbb');
for(let i=0;i<13;i++)box(-2.5,2.5,0,0.4615*(i+1),5701+0.8*i,5745,'stair');box(-6,6,5.6,6,5711.4,5745,'platform');for(let z=5712;z<5745;z+=4)bulb(0,13.6,z,'#f2f6ff',0);light(0,12,5728,'#eef4ff');
L.bz.push({s0:4974,s1:4980,y0:-3,y1:20,lo:[-4.4,-5.5],hi:[-2,5.5]},{s0:4980,s1:5296,y0:-3,y1:20,lo:[-5.5,-5.5],hi:[5.5,5.5]},{s0:5296,s1:5306,y0:-3,y1:20,lo:[-2,-2],hi:[2,2]},{s0:5306,s1:5335,y0:-3,y1:20,lo:[-5,-5],hi:[5,5]},
  {s0:5335,s1:5397,y0:-3,y1:20,lo:[-4.6,-4.6],hi:[4.6,4.6]},{s0:5397,s1:5476,y0:-3,y1:20,lo:[-5.5,-5.5],hi:[5.5,5.5]},{s0:5476,s1:5570,y0:-3,y1:20,lo:[-5.5,-5.5],hi:[5.5,5.5]},{s0:5570,s1:5700,y0:-3,y1:20,lo:[-5.5,-5.5],hi:[5.5,5.5]},
  {s0:5700,s1:5712,y0:-3,y1:20,lo:[-2.2,-2.2],hi:[2.2,2.2]},{s0:5712,s1:5745,y0:-3,y1:20,lo:[-2.2,-1.2],hi:[2.2,1.2]});
L.amb.push({s0:5192,x0:0,y:0,type:'grab',act:5180,s:5192,x:0,state:'idle',t:0},{s0:5320,x0:0,y:0,type:'low',act:5308,s:5320,x:0,state:'idle',t:0},{s0:5462,x0:0,y:0,type:'grab',act:5450,s:5462,x:0,state:'idle',t:0});
L.shotPts.push({s:5212,used:false});L.shotPts.sort((a,b)=>a.s-b.s);
egg('tea',3.4,9,5530,'圖書館屋頂的鐵觀音');
L.cps.push({s:5046,y:0,gt:390.65-5.1},{s:5310,y:0,gt:415.44-5.1},{s:5650,y:0,gt:446.14-5.1});
}
{
/* ⑬ 文山（續）：貓空纜車一路爬上山（兩個轉角站、指南宮站），貓空站下車，跑到天空綠洲看臺北 */
const GP=[[5738.5,6],[5760,12],[5900,70],[6100,150],[6330,240],[6400,248]];
const gy=z=>{for(let i=1;i<GP.length;i++)if(z<=GP[i][0]){const a=GP[i-1],b=GP[i];return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0]);}return GP[GP.length-1][1];};
L.lifts.push({kind:'gondola',s0:5737,s1:5742,x:0,w:1.2,T:24,path:GP});
L.cables=[{x:0,pts:GP.map(p=>[p[0],p[1]+4.6])},{x:-7.5,pts:GP.map(p=>[p[0],p[1]+4.6])}];
/* 山：樹林和一層一層的茶園，比纜車低 */
for(let z=5745;z<6400;z+=10){const h=Math.max(0,gy(z+5)-(z<5800?14:22)-8*Math.sin(z*0.013)**2),tea=z>6130&&z<6330&&Math.floor(z/20)%2===0;deco(-260,-10,-1,h+4*Math.sin(z*0.05),z,z+10.05,'leaf');deco(4,260,-1,h+3*Math.cos(z*0.04),z,z+10.05,tea?'grass':'leaf');deco(-10,4,-1,h-3,z,z+10.05,'leaf');
  if(tea)for(let x=8;x<80;x+=6)deco(x,x+2.2,h+3*Math.cos(z*0.04),h+3*Math.cos(z*0.04)+0.8,z+1,z+9,'leaf');}
for(let z=5800;z<6380;z+=75){const top=gy(z)+5.6,bot=Math.max(0,gy(z)-26);deco(-4.4,-3.1,bot,top,z,z+1.2,'steel');deco(-9.5,1.6,top-0.5,top,z+0.2,z+1,'steel');bulb(-3.75,top+0.3,z+0.6,'#ff2a2a',2);}
for(const [z,t] of[[5905,'轉角站'],[6105,'轉角站']]){const y=gy(z);deco(-13,6,y+6.4,y+7.2,z-9,z+9,'roofM');for(const x of[-12.5,5.5])for(const dz of[-8,8])deco(x-0.3,x+0.3,Math.max(0,y-30),y+6.4,z+dz,z+dz+0.6,'steel');deco(-12,5,y-1.2,y-0.9,z-8,z+8,'concrete');}
{const z=6240,y=gy(z);for(const sd of[-1,1])deco(sd*7.6,sd*8,y-3,y+7,z-10,z+10,'stationW');deco(-9,9,y+7,y+8,z-11,z+11,'roofM');deco(-8,8,y-3.4,y-3,z-10,z+10,'concrete');hsign(7.5,y+5,z,5,'-x','指南宮站','lbb');
  const ty=Math.max(0,y-30);box(30,70,ty,ty+10,z-30,z+10,'templeW',{col:false});deco(28,72,ty+10,ty+12,z-32,z+12,'templeR');deco(34,66,ty+12,ty+15,z-26,z+6,'templeR');for(let k=0;k<7;k++)bulb(30+k*6.6,ty+9.5,z+10.2,'#ff3b2a',2);hsign(50,ty+7,z+10.1,8,'-s','指南宮','gate');}
/* 貓空站、天空綠洲 */
box(-6,6,247.4,248,6392,6426,'platform');for(const sd of[-1,1])deco(sd*6,sd*6.4,248,256,6392,6426,'stationW');deco(-7,7,256,257,6390,6428,'roofM');hsign(-5.9,254,6410,5,'+x','貓空站','lbb');for(let z=6394;z<6426;z+=4)bulb(0,255.6,z,'#f2f6ff',0);light(0,254,6410,'#eef4ff');
box(-9,9,247.4,248,6426,6474,'deck');for(const sd of[-1,1]){deco(sd*9,sd*9.1,248,249.2,6426,6474,'glass2');deco(sd*8.95,sd*9.15,249.15,249.3,6426,6474,'steel');}deco(-9,9,248,249.2,6473.9,6474,'glass2');
deco(-9,9,-1,247.4,6426,6474,'leaf');deco(-60,60,-1,240,6380,6474,'leaf');
hsign(-6,250.6,6440,4,'+x','LOVE','neonP');deco(-7.4,-7,248,252.4,6436,6444,'steel');hsign(6,249.8,6452,5,'-x','臺北天空綠洲','lbb');for(let z=6428;z<6474;z+=6)for(const x of[-8.6,8.6])bulb(x,249.5,z,'#fff0d0',0);
L.bz.push({s0:5745,s1:6392,y0:5,y1:400,lo:[-1.2,-1.2],hi:[1.2,1.2]},{s0:6392,s1:6400,y0:240,y1:270,lo:[-1.2,-5],hi:[1.2,5]},{s0:6400,s1:6426,y0:240,y1:270,lo:[-5,-5],hi:[5,5]},{s0:6426,s1:6480,y0:240,y1:270,lo:[-8,-8],hi:[8,8]});
egg('cat2',4.6,248,6460,'天空綠洲的貓空招財貓');
L.cps.push({s:6410,y:248,gt:479.77-5.1});
L.segs.push({s:4486,n:'⑬ 文山',sub:'捷運 → 萬芳 → 興隆路 → 景美溪 → 政大 → 貓空纜車'});
L.finishS=6468;L.winWhere='貓空';L.winT='甩掉他們了！';L.winSub='2027 新年快樂，從貓空看臺北';L.nextMsg='下一段：大安（製作中）。';
}
/* ===== 轉彎：路線在這些地方左轉右轉（畫面和整座城市跟著轉；a：轉的角度，正的是右轉）。物理還是一直線，轉彎的時候會被往外側甩，要往內側壓 ===== */
L.turns=[{s0:240,s1:290,a:0.5},{s0:700,s1:780,a:-0.35},{s0:3720,s1:3760,a:0.3},{s0:3800,s1:3840,a:-0.3},
  {s0:4600,s1:4690,a:0.5},{s0:5010,s1:5041.4,a:1.5708},{s0:5232,s1:5261,a:-1.0472},{s0:5420,s1:5452,a:-1.309},{s0:5585,s1:5625,a:0.7},{s0:5895,s1:5915,a:-0.96},{s0:6095,s1:6115,a:1.13}];
// 機場加長以後，後面的紅綠燈時相整個往前挪 ADT 秒（檢查點的 gt 一起補），挑一個從每個出發點跑都不會剛好撞上紅燈的值（用模擬找的）
const ADT=5.1;for(const c of L.cross)if(c.s>=1560)c.off-=ADT;for(const c of L.cps)if(c.s>=1560)c.gt+=ADT;
// 選關用：塔台底座（停機坪跳飛機之前）、觀景台上來的地方。gt：跑到內湖的時候和從內湖出發一樣（用模擬校正過）
L.cps.push({s:1330,x:9.5,y:2.4,gt:296+ADT-23.19},{s:1449,x:9.5,y:8.6,gt:296+ADT-13.08});
L.cps.sort((a,b)=>a.s-b.s);
for(const g of L.segs)if(g.n==='⑥ 松山機場')g.sub='停機坪 → 一架跳一架飛機 → 觀景台';
L.segCp=L.segs.map((g,i)=>{if(i===0)return 0;let b=0,bd=1e9;L.cps.forEach((c,k)=>{const d=Math.abs(c.s-g.s)+(c.s<g.s?0:6);if(d<bd){bd=d;b=k;}});return b;});

const CARB=[];for(const c of L.cross){const K=Math.max(1,Math.floor((c.period-c.green-4.4)/1.15)+1);c.cars=[];
  for(const ln of c.lanes)for(let k=0;k<K;k++){const sc=k<3,b={minX:0,maxX:0,minY:0,maxY:sc?1.25:1.45,minS:c.s+ln.ds-(sc?0.4:0.9),maxS:c.s+ln.ds+(sc?0.4:0.9),mat:null,col:false,wall:false,npc:null,_st:0,dyn:true,car:true,len:sc?1.9:4.4,sc,k,dir:ln.dir,c};CARB.push(b);c.cars.push(b);}}
L.carBoxes=CARB;
/* --- 碰撞索引 --- */
const BK=8,buckets=new Map();let stamp=0;
for(const b of L.boxes){if(!b.col)continue;const i0=Math.floor(b.minS/BK),i1=Math.floor(b.maxS/BK);for(let i=i0;i<=i1;i++){let a=buckets.get(i);if(!a){a=[];buckets.set(i,a);}a.push(b);}}
const qOut=[];
function near(s0,s1){stamp++;qOut.length=0;const i0=Math.floor(s0/BK),i1=Math.floor(s1/BK);for(let i=i0;i<=i1;i++){const a=buckets.get(i);if(!a)continue;for(const b of a){if(b._st===stamp)continue;b._st=stamp;if(b.col)qOut.push(b);}}
  if(S.tr&&(S.tr.on||S.tr.done))for(const b of TRB)if(b.maxS>=s0-1&&b.minS<=s1+1)qOut.push(b);
  for(const b of CARB)if(b.col&&b.maxS>=s0-1&&b.minS<=s1+1)qOut.push(b);
  for(const b of PLB)if(b.col&&b.maxS>=s0-1&&b.minS<=s1+1)qOut.push(b);
  return qOut;}
function ov(b,x,y,s,h){return x-K.HW<b.maxX-1e-4&&x+K.HW>b.minX+1e-4&&y<b.maxY-1e-3&&y+h>b.minY+1e-3&&s-K.HW<b.maxS-1e-4&&s+K.HW>b.minS+1e-4;}
function hits(x,y,s,h){for(const b of near(s-1,s+1))if(!b.npc&&ov(b,x,y,s,h))return b;return null;}
function supportTop(x,y,s){let best=-1e9;for(const b of near(s-1,s+1)){if(b.npc)continue;if(x-K.HW<b.maxX&&x+K.HW>b.minX&&s-K.HW<b.maxS&&s+K.HW>b.minS&&b.maxY<=y+0.02&&b.maxY>best)best=b.maxY;}return best;}
function bounds(s,y){if(L.taxi&&S.pl&&S.pl.on&&!S.onPlane&&S.mode!=='air'&&s>=1262&&s<1325&&y>=2.3)return[8.3,14]; // 跳下飛機以後留在塔台底座上
  const w=corridor(s);let lo=-w,hi=w;
  for(const z of L.bz)if(s>=z.s0&&s<z.s1&&y>=z.y0&&y<z.y1){const u=(s-z.s0)/(z.s1-z.s0);lo=z.lo[0]+(z.lo[1]-z.lo[0])*u;hi=z.hi[0]+(z.hi[1]-z.hi[0])*u;return[lo,hi];}
  if(s>=523&&s<546&&y<6)hi=Math.min(hi,s<527?w+(1.5-w)*(s-523)/4:1.5);
  if(s>=548&&s<566&&y>5.5&&y<10.5){const k=Math.min(1,(s-548)/7.5);lo=-w+(4.35+w)*k;hi=w+(6.05-w)*k;}
  if(s>=556&&s<630&&y>=10.5&&y<12.8){if(s<566){lo=4.4;hi=6.0;}else if(s<622){lo=3.95;hi=6.6;}else{const k=(s-622)/8;lo=3.95-(3.95+w)*k;hi=6.6-(6.6-w)*k;}}
  if(s>=622&&s<630&&y<10.5){const k=(s-622)/8;hi=6.6-(6.6-w)*k;}
  if(s>=764&&s<806&&y<10.6){const k=Math.min(1,(s-764)/6);lo=-w+(w-3.3)*k;hi=Math.min(hi,w-(w-3.25)*k);}
  if(s>=770&&s<806&&y>=10.6&&y<12.8){lo=3.95;hi=s<800?6.6:6.6-(6.6-4.2)*(s-800)/6;}
  if(u(s)>=1858&&u(s)<1906&&y>=10.6&&y<12.8){lo=3.95;hi=6.6;}
  return[lo,hi];}
function corridor(s){if(s>=AS0&&s<1410+AD)return 11;s=u(s);if(s>=MS0&&s<MS0+MD)return 4;if(s>=MS0+MD)s-=MD;if(s>=NS0&&s<NS0+ND)return 4;return corridor0(s>=NS0+ND?s-ND:s);}
function corridor0(s){if(s<186)return 6.2;if(s<193)return 6.2+(1.65-6.2)*(s-186)/7;if(s<336)return 1.65;if(s<341)return 1.65+(3.9-1.65)*(s-336)/5;if(s<526)return 3.9;if(s<530)return 3.9+(4.2-3.9)*(s-526)/4;if(s<806)return 4.2;if(s<812)return 4.2+(0.7-4.2)*(s-806)/6;if(s<846)return 0.7;if(s<850)return 0.7+(6-0.7)*(s-846)/4;if(s<874)return 6;if(s<882)return 6+(1.65-6)*(s-874)/8;if(s<935)return 1.65;if(s<939)return 1.65+(5-1.65)*(s-935)/4;if(s<1050)return 5;if(s<1110)return 6;if(s<1120)return 6+(4-6)*(s-1110)/10;if(s<1124)return 4+(1.3-4)*(s-1120)/4;if(s<1166)return 1.3;if(s<1170)return 1.3+(4.5-1.3)*(s-1166)/4;if(s<1186)return 4.5;if(s<1192)return 4.5+(7-4.5)*(s-1186)/6;if(s<1287)return 7;if(s<1295)return 7+(0.9-7)*(s-1287)/8;if(s<1336)return 0.9;if(s<1340)return 0.9+(11-0.9)*(s-1336)/4;if(s<1404)return 11;if(s<1408)return 11+(1.4-11)*(s-1404)/4;if(s<1426)return 1.4;if(s<1432)return 4;if(s<1468)return 5.2;if(s<1470)return 5.2+(2.2-5.2)*(s-1468)/2;if(s<1474)return 2.2;if(s<1482)return 5;if(s<1632)return 4.4;if(s<1636)return 2.2;if(s<1640)return 2.2;if(s<1700)return 2.6;if(s<1716)return 3.6;if(s<1752)return 3.6;if(s<1802.5)return 1.65;if(s<1832)return 5.6;if(s<1862)return 7;if(s<1975)return 4.2;if(s<2046)return 7;if(s<2050)return 7+(1.65-7)*(s-2046)/4;if(s<2064)return 1.65;if(s<2068)return 1.65+(7-1.65)*(s-2064)/4;if(s<2099)return 7;if(s<2232)return 9;if(s<2290)return 4.2;if(s<2312)return 4.2;if(s<2336)return 5;if(s<2340)return 5+(1.1-5)*(s-2336)/4;if(s<2350)return 1.1;if(s<2420)return 2.1;if(s<2430)return 1.1;if(s<2432)return 2.2;if(s<2436)return 2.2;if(s<2440)return 2.2;if(s<2650)return 4.4;return 4.4;}

/* --- 狀態 --- */
const S={p:{x:0,y:15,s:6},v:{x:0,y:0},cp:0,over:null};
let events=[];
function emit(t,d){events.push({t,d});}
function drain(){const e=events;events=[];return e;}
function H(){return(S.slideT>0||S.rollT>0)?K.H_LOW:K.H_STAND;}
function style(p,label){S.combo++;S.maxCombo=Math.max(S.maxCombo,S.combo);const pts=Math.round(p*(1+Math.min(S.combo,10)*0.1));S.style+=pts;emit('style',{p:pts,label,combo:S.combo});}

function reset(ci,fresh){
  const cp=L.cps[ci];S.cp=ci;
  S.p.x=cp.x||0;S.p.y=cp.y;S.p.s=cp.s;S.v.x=0;S.v.y=0;S.speed=K.RUN_BASE;S.mode='ground';
  S.slideT=0;S.rollT=0;S.stumbleT=0;S.coyote=0;S.jumpBuf=0;S.slideBuf=0;S.rollQ=false;S.jumped=false;S.lastWall=0;S.wallN=0;S.wrCool=0;S.wall=null;S.vk=null;S.ck=null;
  S.flow=ci===0?0:0.2;S.time=0;S.lastJump=-9;S.over=null;S.overT=0;S.ts=1;S.slowmo=0;S.alert='';S.hint='';S.lat=0;S.combo=0;
  S.path=[{x:cp.x||0,y:cp.y,s:cp.s,d:0}];S.pd=0;S.ch=[{d:-K.START_GAP},{d:-K.START_GAP-2.3}];S.gap=K.START_GAP;S.chV=9;
  for(const a of L.amb){a.s=a.s0;a.x=a.x0;a.state='idle';a.t=0;a.lx=0;}
  for(const n of L.npcs){n.hit=false;n.box.col=true;}
  for(const g of(L.glass||[]))g.col=true;S.glassN=0;S.lastPlw=0;S.chute=false;S.safe=false;S.lk=null;S.sk=null;S.rideDone=[];S.liftDone=false;S.liftT=0;S.landed=false;S.eggs={};S.gt=cp.gt!=null?cp.gt:ci*37;S.carCool=0;S.chBlk=false;for(const b of CARB)b.col=false;
  S.tr={on:false,s:-1e4,v:0,done:false};for(const b of TRB){b.col=false;b.minS=b.maxS=-1e4;}S.riding=false;S.carryV=0;S.boarded=false;S.rides=0;S.zips=0;S.zipU=0;S.pl={ds:0,v:0,on:false,lift:false,gone:false};for(const b of PLB)b.col=true;layoutPlane();S.onPlane=false;S.hop=false;
  S.hp=K.HP;S.aim=null;S.bul=[];S.dashT=0;S.dashDir=0;S.dashCool=0;S.dashBuf=0;S.dashBufDir=0;S.lastDash=-9;
  for(const sp of L.shotPts)sp.used=sp.s<=cp.s+1;
  if(ci===0||fresh||S.runTime===undefined){S.style=0;S.runTime=0;S.dodges=0;S.rolls=0;S.wallruns=0;S.maxCombo=0;S.retries=0;S.bdodges=0;S.shots=0;}else S.retries++;
  S.seg=-1;for(let i=0;i<L.segs.length;i++)if(cp.s>=L.segs[i].s)S.seg=i;
  events=[];emit('reset',ci);
}
function die(reason){if(S.over)return;S.over=reason;S.overT=0;S.slowmo=0;S.alert='';emit('die',reason);}
function npcHit(b){if(!b.col)return;b.col=false;const n=b.npc;n.hit=true;n.hitT=S.time;n.dir=Math.sign(n.x-S.p.x)||1;S.speed*=0.6;S.flow*=0.5;S.combo=0;emit('npc',n);}
function startRoll(perfect){S.rollT=K.ROLL_T;S.slideT=0;S.speed=Math.max(S.speed,K.RUN_BASE);S.rolls++;S.flow=Math.min(1,S.flow+(perfect?0.25:0.1));style(perfect?150:50,perfect?'完美翻滾':'翻滾');emit('roll',perfect);}
function land(top,imp){
  S.p.y=top;S.v.y=0;S.mode='ground';S.wall=null;S.carryV=0;S.lastWall=0;S.wallN=0;S.jumped=false;S.v.x*=0.5;
  if(imp>K.DEATH_V){die('fall');return;}
  if(imp>K.HARD_V){if(S.rollQ)startRoll(true);else{S.stumbleT=0.7;S.speed=2.5;S.flow=0;S.combo=0;emit('hard',imp);}}
  else if(S.rollQ&&imp>6)startRoll(false);
  else emit('land',imp);
  S.rollQ=false;
  if(imp>2)for(const b of near(S.p.s-1,S.p.s+1))if(b.plw&&b.plw!==S.lastPlw&&Math.abs(b.maxY-top)<0.05&&S.p.x-K.HW<b.maxX&&S.p.x+K.HW>b.minX&&S.p.s-K.HW<b.maxS&&S.p.s+K.HW>b.minS){S.lastPlw=b.plw;style(120,'跳飛機');break;}
}
function wallAt(side,fx){
  const P=S.p;let best=null,bd=1e9;
  for(const b of near(P.s-1,P.s+1)){if(!b.wall)continue;if(!(b.minS<=P.s+0.5&&b.maxS>=P.s))continue;if(!(b.minY<P.y+1.2&&b.maxY>P.y+0.6))continue;
    const face=side>0?b.minX:b.maxX,d=side>0?face-(P.x+K.HW):(P.x-K.HW)-face;
    if(d>=-0.05&&d<K.WR_REACH&&(fx===null||Math.abs(face-fx)<0.3)&&d<bd){bd=d;best=face;}}
  return best;
}
function tryWall(){
  if(!S.jumped||S.wrCool>0||S.wallN>=3||S.speed<5||S.v.y>6||S.v.y<-9)return;
  const pref=S.lat>0.3?1:S.lat<-0.3?-1:0;const order=pref?[pref]:(S.p.x>=0?[1,-1]:[-1,1]);
  for(const sd of order){if(sd===S.lastWall)continue;const f=wallAt(sd,null);if(f!==null){
    S.mode='wall';S.wall={side:sd,x:f,t:K.WR_TIME};S.v.y=S.wallN?Math.min(2,Math.max(S.v.y,0.5)):3;S.wallN++;S.v.x=0;S.wallruns++;S.flow=Math.min(1,S.flow+0.15);style(100,'牆跑');emit('wallrun',sd);return;}}
}
function endWall(){if(S.wall)S.lastWall=S.wall.side;S.wall=null;S.mode='air';S.wrCool=0.15;}
function startVault(b,ps,dur,kind){
  const P=S.p;P.s=Math.min(ps,b.minS-K.HW-2e-3);
  S.dashT=0;S.mode='vault';S.vk={t:0,dur,y0:P.y,y1:b.maxY+0.01,spd:Math.max(S.speed,7.5),kind};S.slideT=0;S.rollT=0;S.wall=null;S.v.y=0;S.v.x=0;
  S.flow=Math.min(1,S.flow+0.08);style(kind==='vault'?40:60,kind==='vault'?'翻越':'撐越');emit(kind);
}
function startClimb(b,ps){
  const P=S.p;P.s=Math.min(ps,b.minS-K.HW-2e-3);
  S.dashT=0;S.mode='climb';S.ck={ph:0,top:b.maxY,t:0,s0:P.s,y0:P.y};S.slideT=0;S.rollT=0;S.wall=null;S.v.y=0;S.v.x=0;
  style(60,'攀爬');emit('climb');
}
function frontal(b,ps,H0){
  const P=S.p,top=b.maxY,hg=top-P.y,hanging=b.minY>P.y+0.5,air=S.mode!=='ground';
  if(!hanging&&hg<=0.5&&!hits(P.x,top+0.002,P.s,H0)){P.y=top+0.001;if(S.mode==='air'&&S.v.y<=0)land(top+0.001,-S.v.y);return;}
  if(!hanging){
    if(hg<=1.35)return startVault(b,ps,0.24,'vault');
    if(hg<=1.75&&air)return startVault(b,ps,0.3,'mantle');
    if(hg<=(air&&S.v.y<-2?2.1:3.3)&&(air||S.time-S.lastJump<0.35))return startClimb(b,ps);
  }
  P.s=Math.min(ps,b.minS-K.HW-2e-3);const hard=S.speed>3.2;S.speed=0;
  if(S.mode==='wall')endWall();
  if(hard){S.stumbleT=0.4;S.flow=0;S.combo=0;emit('bonk',hanging?'sign':'wall');}
}
function record(){const P=S.p,l=S.path[S.path.length-1];const dx=P.x-l.x,dy=P.y-l.y,ds=P.s-l.s,d=Math.sqrt(dx*dx+dy*dy+ds*ds);S.pd=l.d+d;if(d>=0.3)S.path.push({x:P.x,y:P.y,s:P.s,d:S.pd});}

function step(h){
  const P=S.p,V=S.v;
  S.time+=h;S.jumpBuf-=h;S.slideBuf-=h;S.coyote-=h;S.wrCool-=h;S.stumbleT-=h;
  if(S.mode==='vault'){const k=S.vk;k.t+=h;const u=Math.min(1,k.t/k.dur),e=1-Math.pow(1-u,3);P.y=k.y0+(k.y1-k.y0)*e;P.s+=k.spd*0.8*h;
    if(u>=1){S.speed=k.spd;S.mode='air';V.y=0.5;S.jumped=false;S.coyote=0.08;}record();return;}
  if(S.mode==='zip'){const z=L.zip;S.zipU+=K.ZIP_V*h/z.len;const u=Math.min(1,S.zipU);P.x+=(z.x0+(z.x1-z.x0)*u-P.x)*Math.min(1,10*h);P.s=z.s0+(z.s1-z.s0)*u;P.y=z.y0+(z.y1-z.y0)*u-2.15;S.speed=K.ZIP_V*(z.s1-z.s0)/z.len;
    if(u>=1){S.mode='air';V.y=0;S.speed=11;S.jumped=false;S.coyote=0;emit('zipEnd');}record();return;}
  if(S.mode==='ground'&&!S.lk&&L.lifts)for(let i=0;i<L.lifts.length;i++){const Lf=L.lifts[i];if(S.rideDone[i])continue;const y0=Lf.path?Lf.path[0][1]:Lf.y0;
    if(P.s>=Lf.s0+0.6&&P.s<Lf.s1&&Math.abs(P.y-y0)<1&&Math.abs(P.x-Lf.x)<(Lf.w||1.5)){S.mode='lift';S.lk={u:0,L:Lf,i};S.rideDone[i]=1;S.safe=true;S.speed=0;S.slideT=0;S.rollT=0;emit('liftGo',Lf.kind||'elev');style(100,Lf.kind==='metro'?'搭上捷運':Lf.kind==='gondola'?'搭上纜車':'搭上電梯');break;}}
  if(S.mode==='lift'){const k=S.lk,Lf=k.L;k.u=Math.min(1,k.u+h/Lf.T);const e=k.u*k.u*(3-2*k.u); // 電梯、捷運、纜車：照路線自動走
    if(Lf.path){const q=ridePt(Lf,e);P.s=q[0];P.y=q[1];}else{P.y=Lf.y0+(Lf.y1-Lf.y0)*e;P.s+=(Lf.s-P.s)*Math.min(1,6*h);}
    P.x+=(Lf.x-P.x)*Math.min(1,6*h);S.speed=0;V.x=0;V.y=0;
    if(k.u>=1){S.mode='ground';const q=Lf.path?Lf.path[Lf.path.length-1]:[Lf.s,Lf.y1];P.y=q[1]+0.001;S.speed=3;S.lk=null;
      if(!Lf.kind){S.liftDone=true;S.liftT=S.runTime;}if(Lf.kind==='metro')resumeChase();emit('liftEnd',Lf.kind||'elev');}
    record();return;}
  if(S.chute&&!S.sk&&S.mode==='air'&&L.sky&&P.s>L.sky[0].s&&P.y>300){S.mode='sky';S.sk={t:0,open:false};S.speed=Math.max(S.speed,7);S.rollQ=false;emit('sky');}
  if(S.mode==='sky'){const k=S.sk,y0=P.y;k.t+=h; // 先自由落體，按跳（或掉到 170 公尺）開傘，開傘以後自動往廣場滑翔，左右可以自己控制
    if(!k.open&&((S.jumpBuf>0&&k.t>0.45)||P.y<170)){k.open=true;S.jumpBuf=0;emit('chute');style(200,'開傘');}
    if(!k.open){V.y=Math.max(-42,V.y-K.G*h);S.speed+=(9-S.speed)*Math.min(1,1.5*h);}
    else{const vd=Math.max(9,P.y/14);V.y+=(-vd-V.y)*Math.min(1,2.2*h);const want=Math.min(18,Math.max(4,(L.landS[0]-P.s)/Math.max(0.6,14*Math.log(Math.max(1,P.y)/126+1e-9)*(P.y>126?1:0)+Math.min(P.y,126)/9)));S.speed+=(want-S.speed)*Math.min(1,1.2*h);}
    V.x+=(S.lat*(k.open?5:3.5)-V.x)*Math.min(1,3*h);P.x+=V.x*h;P.s+=S.speed*h;P.y+=V.y*h;
    const bd=bounds(P.s,P.y);P.x=Math.min(bd[1],Math.max(bd[0],P.x));
    const top=supportTop(P.x,y0,P.s);if(top>-1e8&&P.y<=top){S.mode='air';S.sk=null;S.landed=top<60;land(top+0.001,Math.min(-V.y,12));if(S.landed){S.landAt=P.s;style(300,'降落成功');emit('landChute');if(L.finishS>L.landS[0]+200)resumeChase();}}
    record();return;}
  if(S.mode==='climb'){const c=S.ck;c.t+=h;
    if(c.ph===0){P.y+=9.5*h;if(P.y+1.05>=c.top){c.ph=1;c.t=0;c.y0=P.y;}}
    else{const u=Math.min(1,c.t/0.17);P.y=c.y0+(c.top+0.01-c.y0)*u;P.s=c.s0+0.95*u;if(u>=1){S.mode='ground';S.speed=8.6;V.y=0;S.jumped=false;emit('climbEnd');}}
    record();return;}
  if(S.slideT>0){S.slideT-=h;if(S.slideT<=0&&hits(P.x,P.y,P.s,K.H_STAND))S.slideT=0.03;}
  if(S.rollT>0){S.rollT-=h;if(S.rollT<=0&&hits(P.x,P.y,P.s,K.H_STAND))S.rollT=0.03;}
  const target=S.stumbleT>0?3:(S.riding||S.onPlane)?0.8:K.RUN_BASE+S.flow*(K.RUN_MAX-K.RUN_BASE);
  if(S.mode==='ground'){
    if(S.slideT>0&&S.speed>target)S.speed+=(target-S.speed)*0.8*h;
    else{const d=target-S.speed;S.speed+=Math.sign(d)*Math.min(Math.abs(d),(d>0?11:7)*h);}
  }else if(S.mode==='wall')S.speed=Math.min(K.RUN_MAX+1,S.speed+1.5*h);
  if(S.jumpBuf>0&&S.mode!=='wall'&&(S.mode==='ground'||S.coyote>0)){
    if((S.slideT>0||S.rollT>0)&&!hits(P.x,P.y,P.s,K.H_STAND)){S.slideT=0;S.rollT=0;}
    if(S.slideT<=0&&S.rollT<=0){V.y=K.JUMP_V;S.mode='air';S.jumped=true;S.jumpBuf=0;S.coyote=0;emit('jump');}
  }
  if(S.slideBuf>0&&S.mode==='ground'&&S.slideT<=0&&S.rollT<=0&&S.stumbleT<=0){S.slideT=K.SLIDE_T;S.speed=Math.min(K.RUN_MAX+1.5,Math.max(S.speed,K.RUN_BASE)+1.2);S.slideBuf=0;emit('slide');}
  if(S.mode==='wall'&&S.jumpBuf>0){const sd=S.wall.side;V.y=8.4;V.x=-sd*7.5;S.mode='air';S.lastWall=sd;S.wrCool=0.2;S.jumpBuf=0;S.wall=null;S.flow=Math.min(1,S.flow+0.12);style(80,'蹬牆跳');emit('walljump',sd);}
  S.dashCool-=h;S.dashBuf-=h;
  if(S.dashBuf>0&&S.dashCool<=0&&S.mode==='wall'&&S.dashBufDir===-S.wall.side){S.lastWall=S.wall.side;S.wall=null;S.mode='air';S.wrCool=0.25;}
  if(S.dashBuf>0&&S.dashCool<=0&&(S.mode==='ground'||S.mode==='air')){S.dashT=K.DASH_T;S.dashDir=S.dashBufDir;S.dashCool=K.DASH_CD;S.dashBuf=0;S.lastDash=S.time;emit('dash',S.dashDir);}
  const H0=H();
  const tk=turnK(P.s);
  if(S.mode==='wall'){const tx=S.wall.x-S.wall.side*(K.HW+0.12);P.x+=(tx-P.x)*Math.min(1,14*h);V.x=0;if(S.lat*S.wall.side<-0.6)endWall();}
  else{if(S.dashT>0){S.dashT-=h;V.x=S.dashDir*K.DASH_V;}else{const tv=(S.hop?10.5:S.lat*K.LAT*((S.slideT>0||S.rollT>0)?0.6:1))-(S.mode==='ground'||S.mode==='air'?tk*S.speed*S.speed*0.3:0),acc=S.mode==='ground'||S.hop?40:16;V.x+=Math.sign(tv-V.x)*Math.min(Math.abs(tv-V.x),acc*h);}
    P.x+=V.x*h;
    for(const b of near(P.s-1,P.s+1).slice()){if(!ov(b,P.x,P.y,P.s,H0))continue;if(b.npc){npcHit(b);continue;}
      if(V.x>0)P.x=b.minX-K.HW-1e-3;else if(V.x<0)P.x=b.maxX+K.HW+1e-3;else{const l=P.x-(b.minX-K.HW),r=(b.maxX+K.HW)-P.x;P.x+=l<r?-l-1e-3:r+1e-3;}V.x=0;}}
  const bd=bounds(P.s,P.y);if(P.x>bd[1]){P.x=bd[1];if(V.x>0)V.x=0;}if(P.x<bd[0]){P.x=bd[0];if(V.x<0)V.x=0;}
  if(tk&&S.mode==='ground'&&Math.abs(tk)*S.speed*S.speed>0.8&&(tk>0?P.x<=bd[0]+0.02:P.x>=bd[1]-0.02)){S.speed=Math.max(4,S.speed-6*h);S.flow=Math.max(0,S.flow-0.5*h);if(S.time-(S.scrapeT||-9)>1.2){S.scrapeT=S.time;emit('scrape');}}
  if(S.mode==='ground'){const top=supportTop(P.x,P.y,P.s);if(top<P.y-0.06&&top>P.y-0.7&&!S.jumped){P.y=top;V.y=0;}else if(top<P.y-0.06){S.mode='air';S.coyote=0.12;S.jumped=false;V.y=0;}else{P.y=Math.max(P.y,top);V.y=0;}}
  if(S.mode==='air'||S.mode==='wall'){
    V.y-=(S.mode==='wall'?K.WR_G:K.G)*h;if(V.y<-40)V.y=-40;
    const py=P.y;P.y+=V.y*h;let landTop=-1e9;
    for(const b of near(P.s-1,P.s+1).slice()){if(!ov(b,P.x,P.y,P.s,H0))continue;if(b.npc){npcHit(b);continue;}
      if(V.y<=0&&py>=b.maxY-0.08){if(b.maxY>landTop)landTop=b.maxY;}
      else if(V.y>0&&py+H0<=b.minY+0.08){P.y=b.minY-H0-1e-3;V.y=0;}}
    if(landTop>-1e8){land(landTop,-V.y);if(S.over)return;}
    else if(P.y<(u(P.s)>=NS0&&u(P.s)<NS0+ND?-15:deepY(P.s))){die(u(P.s)>1500&&u(P.s)<1612?'river':'pit');return;} // 南港車站地下層的地板在 -6 和 -12
    else if(S.mode==='air'){const z=L.zip;if(z&&P.s>=z.s0-1&&P.s<=z.s0+4&&Math.abs(P.x-z.x0)<1.6){const yc=z.y0+(z.y1-z.y0)*Math.max(0,(P.s-z.s0)/(z.s1-z.s0));if(P.y+2.45>yc&&P.y+1.0<yc){S.mode='zip';S.zipU=Math.max(0,(P.s-z.s0)/z.len);S.dashT=0;V.y=0;S.zips=(S.zips||0)+1;style(250,'滑索！');emit('zip');}}if(S.mode==='air')tryWall();}
    else if(S.mode==='wall'){S.wall.t-=h;if(S.wall.t<=0||wallAt(S.wall.side,S.wall.x)===null)endWall();}
  }
  const ps=P.s;P.s+=(S.speed+(S.mode==='air'?S.carryV:0))*h;
  let hb=null,lowY=1e9;
  for(const b of near(P.s-1.5,P.s+1.5).slice()){if(!ov(b,P.x,P.y,P.s,H0))continue;if(b.npc){npcHit(b);continue;}if(b.brk&&b.col&&S.speed>1){b.col=false;S.speed*=0.92;S.glassN=(S.glassN||0)+1;style(250,b.kind==='door'?'撞開後門！':'破窗而入！');emit('glass',{x:P.x,y:P.y+1.2,s:b.minS,kind:b.kind||'glass'});continue;}if(b.minY<lowY)lowY=b.minY;if(!hb||b.maxY>hb.maxY)hb=b;}
  if(hb){let top=hb.maxY;
    for(let k=0;k<3;k++){let up=null;for(const b of near(P.s-1.5,P.s+1.5)){if(b.npc||Math.abs(b.minY-top)>0.06||b.maxY<=top)continue;if(P.x-K.HW<b.maxX&&P.x+K.HW>b.minX&&b.minS<=P.s+K.HW+0.4&&b.maxS>P.s)up=up&&up.maxY>b.maxY?up:b;}if(!up)break;top=up.maxY;}
    frontal({minY:lowY,maxY:top,minS:hb.minS},ps,H0);}
  record();
}
function stepAmb(h){
  const P=S.p;
  for(const a of L.amb){
    if(a.state==='idle'){if(P.s>a.act&&P.s<a.s0-2){a.state='charge';emit('ambush',a);}continue;}
    if(a.state==='charge'){a.s-=K.CHARGE_V*h;a.x+=Math.max(-3*h,Math.min(3*h,P.x-a.x));
      const cs=K.LUNGE_V+Math.max(S.speed,4);if(a.s-P.s<cs*K.LUNGE_T){a.state='lunge';a.t=0;const tc=(a.s-P.s)/cs;a.lx=Math.max(-6,Math.min(6,(P.x-a.x)/Math.max(0.15,tc)));S.slowmo=1.0;S.alert=a.type==='grab'?'slide':'jump';emit('lunge',a);}
      else if(a.s<P.s-1){a.state='down';a.t=0;}
      continue;}
    if(a.state==='lunge'){a.t+=h;a.s-=K.LUNGE_V*h;a.x+=a.lx*h;
      if(Math.abs(a.s-P.s)<0.55&&Math.abs(a.x-P.x)<0.7){const lo=a.type==='grab'?0.95:0.05,hi=a.type==='grab'?1.65:0.75,b0=P.y-a.y,b1=b0+H();if(b0<hi&&b1>lo){a.state='got';die('grab');return;}}
      if(a.s<P.s-0.7){a.state='down';a.t=0;S.slowmo=0;S.alert='';S.dodges++;S.flow=Math.min(1,S.flow+0.35);style(300,'閃過！');emit('dodge',a);}
      else if(a.t>1.2){a.state='down';a.t=0;S.slowmo=0;S.alert='';}
      continue;}
    if(a.state==='down'){a.t+=h;a.s-=Math.max(0,5-a.t*12)*h;}
  }
}
function solidAt(x,y,s){for(const b of near(s-0.5,s+0.5))if(!b.npc&&x>b.minX&&x<b.maxX&&y>b.minY&&y<b.maxY&&s>b.minS&&s<b.maxS)return true;return false;}
function clearShot(){const P=S.p,c=sample(S.ch[0].d),x0=c.x,y0=c.y+1.4,s0=c.s,x1=P.x,y1=P.y+1.25,s1=P.s-0.6,n=Math.max(2,Math.ceil((s1-s0)/0.5));for(let i=1;i<n;i++){const u=i/n;if(solidAt(x0+(x1-x0)*u,y0+(y1-y0)*u,s0+(s1-s0)*u))return false;}return true;}
function fire(){const P=S.p,c=sample(S.ch[0].d);const b={x0:c.x,y0:c.y+1.4,s0:c.s,x:c.x,y:c.y+1.4,s:c.s,tx:P.x,ty:P.y+1.25,sT:P.s,near:false,res:null,dead:false};S.bul.push(b);S.aim=null;S.shots++;emit('fire',b);}
function bulletHit(){S.hp--;S.combo=0;S.flow=0;emit('hit',S.hp);if(S.hp<=0){die('shot');return;}S.speed=Math.min(S.speed,6);S.stumbleT=0.4;}
function bulletDodge(b){let p=100,l='閃過子彈';if(S.time-S.lastDash<0.8){p=250;l='側身閃過！';}else if(S.slideT>0||S.rollT>0){p=200;l='滑鏟閃子彈';}else if(S.mode==='air'){p=200;l='跳過子彈';}
  S.bdodges++;S.flow=Math.min(1,S.flow+0.3);style(p,l);emit('bdodge',b);}
function stepShoot(h){
  const P=S.p,busy=L.amb.some(a=>a.state==='charge'||a.state==='lunge');
  if(!S.aim){for(const sp of L.shotPts){if(sp.used||P.s<sp.s)continue;if(P.s>sp.s+16){sp.used=true;continue;}if(busy||S.slowmo>0)break;sp.used=true;if(S.gap>=5&&S.gap<=32){S.aim={t:0,wait:0};emit('aim');}break;}}
  else{S.aim.t+=h;if(S.aim.t>=K.AIM_T){if(S.mode!=='vault'&&S.mode!=='climb'&&!busy&&S.gap>=3&&clearShot())fire();else{S.aim.wait+=h;if(S.aim.wait>1.2){S.aim=null;emit('aimCancel');}}}}
  for(const b of S.bul){if(b.dead)continue;const ps=b.s;b.s+=K.BUL_V*h;const u=Math.min(1,(b.s-b.s0)/Math.max(0.5,b.sT-b.s0));b.x=b.x0+(b.tx-b.x0)*u;b.y=b.y0+(b.ty-b.y0)*u;
    if(solidAt(b.x,b.y,b.s)){b.dead=true;if(!b.res){b.res='wall';if(b.near)S.slowmo=0;}emit('spark',b);continue;}
    if(!b.res){
      if(!b.near&&P.s>b.s&&P.s-b.s<12){b.near=true;S.slowmo=Math.max(S.slowmo,0.9);emit('bnear',b);}
      if(ps<P.s&&b.s>=P.s){if(b.near)S.slowmo=0;
        if(Math.abs(b.x-P.x)<0.42&&b.y>P.y+0.05&&b.y<P.y+H()){b.res='hit';b.dead=true;bulletHit();if(S.over)return;}
        else{b.res='miss';bulletDodge(b);}}
    }else if(b.s>P.s+70)b.dead=true;}
  if(S.bul.length&&S.bul.every(b=>b.dead))S.bul.length=0;
}
function layoutTrain(){const T=L.train;for(let i=0;i<T.n;i++){const b=TRB[i];b.maxS=S.tr.s-i*(T.carL+T.gapL);b.minS=b.maxS-T.carL;b.col=true;}}
function crossPhase(c,t){const tc=((t+c.off)%c.period+c.period)%c.period;return{tc,green:tc<c.green,left:c.green-tc,flash:tc<c.green&&c.green-tc<4};}
function stepCars(h){S.gt+=h;if(S.carCool>0)S.carCool-=h;const P=S.p;
  for(const c of L.cross){if(Math.abs(P.s-c.s)>90){for(const b of c.cars)b.col=false;continue;}const ph=crossPhase(c,S.gt),span=c.x1-c.x0;
    for(const b of c.cars){b.col=false;for(const tc of[ph.tc,ph.tc+c.period]){const d=c.v*(tc-(c.green+0.4+b.k*1.15));if(d<0||d>span+b.len)continue;
      const x=b.dir>0?c.x0+d:c.x1-d;b.minX=x-b.len/2;b.maxX=x+b.len/2;b.col=true;break;}
      if(b.col&&ov(b,P.x,P.y,P.s,H())&&P.y<b.maxY-0.25&&!(S.carCool>0)){S.carCool=1.3;S.hp--;S.combo=0;S.flow=0;S.speed=Math.min(S.speed,4.5);S.stumbleT=0.5;emit('carHit',b.sc?'scooter':'car');if(S.hp<=0){die('car');return;}}}}
  for(const e of L.eggs)if(!S.eggs[e.id]&&Math.abs(P.x-e.x)<1.05&&Math.abs(P.s-e.s)<1.05&&P.y<e.y+1.2&&P.y+2.1>e.y){S.eggs[e.id]=1;style(150,'彩蛋：'+e.name);emit('egg',e);}}
function chaserBlocked(d){const cs=sample(d).s;for(const c of L.cross){if(c.bridge)continue;if(Math.abs(cs-c.s)<c.half&&!crossPhase(c,S.gt).green)return c;}return null;}
function stepTrain(h){
  const T=L.train,P=S.p,tr=S.tr;
  if(!tr.on&&!tr.done){S.riding=false;if(P.s>=T.trig&&P.s<T.stop-30){tr.on=true;const tm=Math.max(0,T.meet-P.s)/Math.max(6,S.speed);tr.s=Math.min(P.s-8,T.meet-T.v*tm);tr.v=T.v;layoutTrain();emit('train');}return;}
  if(!tr.on){S.riding=false;return;}
  const dist=T.stop-tr.s;tr.v=Math.min(T.v,Math.sqrt(Math.max(0,2*T.dec*dist)));
  let ds=tr.v*h,stopped=false;if(dist<=ds+0.01){ds=Math.max(0,dist);stopped=true;}
  let ride=false;if(S.mode==='ground')for(const b of TRB)if(Math.abs(P.y-b.maxY)<0.06&&P.x-K.HW<b.maxX&&P.x+K.HW>b.minX&&P.s-K.HW<b.maxS&&P.s+K.HW>b.minS){ride=true;break;}
  tr.s+=ds;if(stopped){tr.s=T.stop;tr.v=0;tr.on=false;tr.done=true;}
  layoutTrain();
  if(ride){P.s+=ds;if(!S.boarded){S.boarded=true;S.rides=(S.rides||0)+1;S.speed=Math.min(S.speed,2);style(300,'跳上列車！');emit('board');}S.carryV=tr.v;if(P.s>TRB[0].maxS-1.2)S.speed=0;}
  else if(S.mode==='ground')S.boarded=false;
  S.riding=ride&&!stopped;
  for(const b of TRB)if(ov(b,P.x,P.y,P.s,H())){die('train');return;}
  if(stopped)emit('trainStop');
}
function update(dtR,inp){
  if(S.over){S.overT+=dtR;return;}
  if(S.slowmo>0)S.slowmo-=dtR;
  const tsT=S.slowmo>0?(S.bul.some(b=>b.near&&!b.res)?0.42:0.5):1;S.ts+=(tsT-S.ts)*Math.min(1,dtR*(tsT<S.ts?20:5));
  const dt=dtR*S.ts;S.runTime+=dtR;
  if(inp.jump){S.jumpBuf=0.16;S.lastJump=S.time;}
  if(inp.slide){if(S.mode==='air'||S.mode==='wall')S.rollQ=true;else S.slideBuf=0.14;}
  if(inp.dash){S.dashBuf=0.15;S.dashBufDir=inp.dash;}
  S.lat=inp.lat||0;if(S.hop){if(S.mode==='air')S.lat=1;else S.hop=false;}
  const n=Math.max(1,Math.ceil(dt*150)),h=dt/n;
  for(let i=0;i<n&&!S.over;i++){step(h);if(!S.over)stepTrain(h);if(!S.over)stepPlane(h);if(!S.over)stepCars(h);if(!S.over)stepAmb(h);if(!S.over)stepShoot(h);}
  if(S.over)return;
  if(!S.safe){ // 上了 101 的電梯，門一關鬼就追不上了
  const gap=S.pd-S.ch[0].d,blk=chaserBlocked(S.ch[0].d+0.8),v=blk?0:K.CH_V+Math.max(0,Math.min(5,(gap-14)*0.35));if(blk&&!S.chBlk)emit('chBlock');S.chBlk=!!blk;
  S.ch[0].d+=v*dt;S.ch[1].d=S.ch[0].d-2.3;S.gap=S.pd-S.ch[0].d;S.chV=v;
  if(S.gap<0.9){die('caught');return;}}else S.chV=0;
  S.flow=Math.max(0,S.flow-0.035*dt);
  const P=S.p;
  S.hint='';if(OPT.tut)for(const q of L.hints)if(P.s>=q.s0&&P.s<q.s1){S.hint=q.t;break;}
  let al='';const lg=L.amb.find(a=>a.state==='lunge');
  const tr=S.tr;
  if(tr.on&&P.s-tr.s<38&&P.s-tr.s>-1&&P.x<-0.55&&P.x>-3.95&&P.y<11.3&&!S.riding)al='train';
  else if(lg)al=lg.type==='grab'?'slide':'jump';
  else if(S.bul.some(b=>!b.res&&!b.dead&&b.s<P.s))al='dash';
  else if(S.aim)al='aim';
  else if(OPT.tut&&P.s<L.noTutS&&(S.mode==='air'||S.mode==='wall')&&!S.rollQ){const top=supportTop(P.x,P.y,P.s);if(top>-1e8){const imp=Math.sqrt(S.v.y*S.v.y+2*K.G*Math.max(0,P.y-top));if(imp>K.HARD_V&&imp<=K.DEATH_V)al='roll';}}
  if(!S.chute&&L.chuteAt&&P.s>=L.chuteAt[0]&&P.y<5){S.chute=true;style(150,'拿到降落傘');emit('chuteGet');}
  if(S.sk&&!S.sk.open)al='chute';
  S.alert=al;if(S.onPlane&&L.taxi&&!lg)S.alert=L.taxi.nose0+S.pl.ds>=L.taxi.hop0?'hop':'hold';
  for(let i=S.cp+1;i<L.cps.length;i++)if(P.s>=L.cps[i].s&&S.mode==='ground'){S.cp=i;emit('cp',i);}
  let sg=0;for(let i=0;i<L.segs.length;i++)if(P.s>=L.segs[i].s)sg=i;if(sg!==S.seg){S.seg=sg;emit('seg',sg);}
  if(P.s>=(OPT.goal||L.finishS)&&S.mode!=='sky'&&S.mode!=='lift'){S.over='win';S.overT=0;emit('win');}
}
/* 起飛中的飛機：站上機翼就開始滑行加速，跳下去時自動往右邊的塔台跳 */
function stepPlane(h){const T=L.taxi;if(!T||S.pl.gone){S.onPlane=false;return;}const p=S.pl,P=S.p,b=PLB[0];
  const ride=!p.lift&&S.mode==='ground'&&Math.abs(P.y-b.maxY)<0.06&&P.x-K.HW<b.maxX&&P.x+K.HW>b.minX&&P.s-K.HW<b.maxS&&P.s+K.HW>b.minS;
  if(ride&&!p.on){p.on=true;p.v=3;S.speed=Math.min(S.speed,2);style(300,'跳上飛機！');emit('planeGo');}
  if(p.on){p.v=Math.min(p.lift?60:T.vmax,p.v+(p.lift?7:T.a)*h);const ds=p.v*h;p.ds+=ds;layoutPlane();
    if(ride){P.s+=ds;S.carryV=p.v;if(P.s>b.maxS-1.0)S.speed=0;}
    const nose=T.nose0+p.ds;
    if(!p.lift&&nose>=T.lift){p.lift=true;for(const q of PLB)q.col=false;emit('liftoff');if(ride){die('plane');return;}}
    if(nose>T.nose0+900)p.gone=true;}
  if(S.onPlane&&!ride&&S.mode==='air'&&T.nose0+p.ds>=T.hop0-8){S.hop=true;emit('hop');}
  S.onPlane=ride;}
function sample(d){
  const p=S.path;
  if(d<=0){const a=p[0];return{x:a.x,y:a.y,s:a.s+d,dx:0,ds:1};}
  let lo=0,hi=p.length-1;if(d>=p[hi].d){const a=p[hi];return{x:a.x,y:a.y,s:a.s,dx:0,ds:1};}
  while(hi-lo>1){const m=(lo+hi)>>1;if(p[m].d<=d)lo=m;else hi=m;}
  const a=p[lo],b=p[hi],u=(d-a.d)/Math.max(1e-6,b.d-a.d);
  return{x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,s:a.s+(b.s-a.s)*u,dx:b.x-a.x,ds:b.s-a.s};
}
reset(0);
return{K,L,S,OPT,crossPhase,reset,update,drain,sample,corridor,bounds,supportTop,layoutPlane,u,AS0,AD};
})();
