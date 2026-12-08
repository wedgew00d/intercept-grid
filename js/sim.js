/* INTERCEPT GRID — rules only (no DOM, no canvas). Runs in browser and Node. */
(function(G){
'use strict';
const W=400,H=208;
function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function mkPath(pts,r){
  const out=[];
  for(let i=0;i<pts.length;i++){
    const p=pts[i];
    if(i===0||i===pts.length-1||!r){out.push(p);continue;}
    const a=pts[i-1],b=pts[i+1];
    const la=Math.hypot(p[0]-a[0],p[1]-a[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]);
    const rr=Math.min(r,la/2,lb/2);
    const s=[p[0]+(a[0]-p[0])/la*rr,p[1]+(a[1]-p[1])/la*rr],e=[p[0]+(b[0]-p[0])/lb*rr,p[1]+(b[1]-p[1])/lb*rr];
    for(let k=0;k<=6;k++){const t=k/6,u=1-t;out.push([u*u*s[0]+2*u*t*p[0]+t*t*e[0],u*u*s[1]+2*u*t*p[1]+t*t*e[1]]);}
  }
  const xs=[out[0][0]],ys=[out[0][1]];let carry=0;
  for(let i=1;i<out.length;i++){
    const ax=out[i-1][0],ay=out[i-1][1],bx=out[i][0],by=out[i][1];
    const L=Math.hypot(bx-ax,by-ay);if(L<1e-6)continue;
    let d=1-carry;
    while(d<=L){xs.push(ax+(bx-ax)*d/L);ys.push(ay+(by-ay)*d/L);d+=1;}
    carry=L-(d-1);
  }
  return {xs,ys,len:xs.length-1};
}
const A_PTS=[[-12,70],[110,70],[110,150],[210,150],[210,60],[300,60],[300,120],[372,120]];
const PATHS={
  A:mkPath(A_PTS,13),
  B:mkPath([[160,222],[160,150],[210,150],[210,60],[300,60],[300,120],[372,120]],13),
  C:mkPath([[-12,24],[90,34],[190,96],[290,104],[372,120]],40)
};
PATHS.A.ground=true;PATHS.B.ground=true;PATHS.C.ground=false;
function pathPos(p,d,off,o){
  let i=d|0;if(i<0)i=0;if(i>=p.len)i=p.len-1;
  const f=Math.min(1,Math.max(0,d-i));
  const dx=p.xs[i+1]-p.xs[i],dy=p.ys[i+1]-p.ys[i];
  o.x=p.xs[i]+dx*f-dy*off;o.y=p.ys[i]+dy*f+dx*off;o.dx=dx;o.dy=dy;return o;
}
function nearestPath(x,y,maxd){
  let best=null,bd=maxd*maxd;
  for(const k of ['A','B']){const p=PATHS[k];
    for(let i=0;i<=p.len;i+=2){const dx=p.xs[i]-x,dy=p.ys[i]-y,q=dx*dx+dy*dy;if(q<bd){bd=q;best={x:p.xs[i],y:p.ys[i],d:Math.sqrt(q)};}}}
  return best;
}
const CORE={x:376,y:120};
const SLOT_POS=[[78,48],[78,100],[140,112],[136,182],[182,112],[182,40],[240,130],[255,92],[255,38],[330,88],[334,152],[190,184]];
const TOWERS={
  pulse:{id:'pulse',name:'パルス機銃',en:'PULSE',role:'速射・対空可',cost:[70,90,140],dmg:[5,8,13],cd:[.42,.38,.32],range:[50,54,58],kind:'ph',air:true},
  bay:{id:'bay',name:'警備機ベイ',en:'BAY',role:'足止め・近接',cost:[80,100,150],uhp:[45,70,105],udmg:[4,6,9],uarm:[0,.15,.3],range:[42,46,50]},
  lance:{id:'lance',name:'ランス砲',en:'LANCE',role:'高威力・貫通',cost:[100,130,190],dmg:[30,52,85],cd:[1.7,1.6,1.5],range:[58,62,66],kind:'en',air:true},
  mortar:{id:'mortar',name:'迫撃砲',en:'MORTAR',role:'範囲・地上のみ',cost:[120,150,210],dmg:[20,34,54],cd:[2.6,2.5,2.4],range:[68,74,80],splash:[17,19,22],kind:'ph',air:false}
};
const TOWER_ORDER=['pulse','bay','lance','mortar'];
const ENEMIES={
  scout:{name:'スカウト',hp:34,armor:0,spd:16,atk:4,bounty:6,leak:1,r:4},
  runner:{name:'ランナー',hp:20,armor:0,spd:29,atk:2,bounty:5,leak:1,r:3},
  armored:{name:'装甲型',hp:150,armor:.5,spd:10,atk:9,bounty:16,leak:2,r:6},
  flyer:{name:'フライヤー',hp:30,armor:0,spd:22,atk:0,bounty:8,leak:1,r:4,fly:true},
  carrier:{name:'キャリア',hp:240,armor:.25,spd:9,atk:8,bounty:24,leak:3,r:8,spawn:4},
  boss:{name:'攻城機',hp:1400,armor:.35,spd:7,atk:28,bounty:200,leak:10,r:12}
};
// [type, count, gap, delay, path]
const WAVES=[
  [['scout',8,1.4,0,'A']],
  [['scout',10,1.1,0,'A'],['runner',4,.8,8,'A']],
  [['runner',10,.6,0,'A'],['scout',8,1.0,5,'A']],
  [['armored',3,3,0,'A'],['scout',10,1.0,4,'A']],
  [['flyer',6,1.2,0,'C'],['scout',10,1.0,3,'B'],['runner',6,.7,10,'A']],
  [['armored',5,2.5,0,'A'],['runner',12,.5,6,'B'],['flyer',5,1.1,12,'C']],
  [['carrier',2,6,0,'A'],['scout',14,.8,2,'B'],['armored',3,2.6,14,'B']],
  [['flyer',12,.8,0,'C'],['armored',6,2,4,'A'],['runner',16,.45,10,'B']],
  [['carrier',3,5,0,'A'],['armored',6,2.2,2,'B'],['scout',20,.6,8,'A'],['flyer',8,.9,16,'C']],
  [['scout',16,.7,0,'A'],['armored',6,2.5,5,'B'],['boss',1,1,6,'A'],['flyer',10,.9,14,'C'],['runner',20,.4,18,'B'],['carrier',2,6,24,'A']]
];
const CFG={startGold:220,core:20,waveGap:15,hpScale:.12,sell:.6,
  strike:{cd:38,delay:.7,dmg:140,r:28},drop:{cd:24,ttl:18,hp:60,dmg:7,n:2},
  hero:{hp:260,dmg:12,cd:.6,spd:38,regen:8,respawn:14,sweepCd:7,sweepDmg:32,sweepR:15,engage:24}};
let UID=1;
function mkUnit(kind,x,y,hp,dmg,arm){return {id:UID++,kind,x,y,hx:x,hy:y,hp,max:hp,dmg,arm:arm||0,acd:0,tgt:null,alive:true,resp:0,spd:kind==='hero'?CFG.hero.spd:30,idle:0,face:1,atkT:0,hit:0,ttl:0,moving:false,sweep:0};}
function newGame(seed){
  const S={W,H,t:0,rnd:rng(seed||1),gold:CFG.startGold,core:CFG.core,wave:0,queue:[],wt:0,timer:-1,
    enemies:[],shells:[],drops:[],ev:[],kills:0,leaks:0,spent:0,over:0,
    slots:SLOT_POS.map((p,i)=>({i,x:p[0],y:p[1],tower:null})),
    strikeCd:0,dropCd:0,strikes:[],hero:null,stats:{built:0,strike:0,drop:0}};
  S.hero=mkUnit('hero',300,96,CFG.hero.hp,CFG.hero.dmg,.2);
  return S;
}
function towerSpent(t){let s=0;for(let i=0;i<=t.lv;i++)s+=TOWERS[t.type].cost[i];return s;}
function bayHomes(t){const o=[[0,-5],[-5,4],[5,4]];t.units.forEach((u,i)=>{u.hx=t.rx+o[i][0];u.hy=t.ry+o[i][1];});}
function build(S,si,type){
  const sl=S.slots[si],def=TOWERS[type];if(!sl||sl.tower||!def||S.over)return false;
  if(S.gold<def.cost[0])return false;
  S.gold-=def.cost[0];S.spent+=def.cost[0];S.stats.built++;
  const t={slot:si,type,lv:0,cd:.3,ang:0,x:sl.x,y:sl.y,units:null,rx:0,ry:0,flash:0,charge:0};
  if(type==='bay'){
    const n=nearestPath(sl.x,sl.y,def.range[0]+30)||{x:sl.x,y:sl.y+12};t.rx=n.x;t.ry=n.y;
    t.units=[0,1,2].map(()=>mkUnit('sol',sl.x,sl.y+4,def.uhp[0],def.udmg[0],def.uarm[0]));bayHomes(t);
  }
  sl.tower=t;S.ev.push({k:'build',x:sl.x,y:sl.y,type});return true;
}
function upgrade(S,si){
  const sl=S.slots[si],t=sl&&sl.tower;if(!t||t.lv>=2||S.over)return false;
  const def=TOWERS[t.type],c=def.cost[t.lv+1];if(S.gold<c)return false;
  S.gold-=c;S.spent+=c;t.lv++;
  if(t.units)for(const u of t.units){u.max=def.uhp[t.lv];u.dmg=def.udmg[t.lv];u.arm=def.uarm[t.lv];if(u.alive)u.hp=u.max;}
  S.ev.push({k:'upgrade',x:sl.x,y:sl.y,type:t.type});return true;
}
function release(u){if(u.tgt){if(u.tgt.blk===u)u.tgt.blk=null;u.tgt=null;}}
function sell(S,si){
  const sl=S.slots[si],t=sl&&sl.tower;if(!t)return false;
  const g=Math.floor(towerSpent(t)*CFG.sell);S.gold+=g;
  if(t.units)for(const u of t.units){release(u);u.alive=false;}
  sl.tower=null;S.ev.push({k:'sell',x:sl.x,y:sl.y,g});return true;
}
function setRally(S,si,x,y){
  const sl=S.slots[si],t=sl&&sl.tower;if(!t||!t.units)return false;
  const r=TOWERS.bay.range[t.lv];
  const n=nearestPath(x,y,14);if(!n)return false;
  if(Math.hypot(n.x-sl.x,n.y-sl.y)>r+1)return false;
  t.rx=n.x;t.ry=n.y;bayHomes(t);for(const u of t.units)release(u);
  S.ev.push({k:'rally',x:n.x,y:n.y});return true;
}
function heroMove(S,x,y){
  const h=S.hero;x=Math.max(6,Math.min(W-6,x));y=Math.max(14,Math.min(H-6,y));
  h.hx=x;h.hy=y;h.moving=true;release(h);S.ev.push({k:'heromove',x,y});return true;
}
function castStrike(S,x,y){
  if(S.strikeCd>0||S.over||S.wave===0)return false;
  S.strikeCd=CFG.strike.cd;S.strikes.push({x,y,t:CFG.strike.delay});S.stats.strike++;S.ev.push({k:'strikeMark',x,y});return true;
}
function castDrop(S,x,y){
  if(S.dropCd>0||S.over||S.wave===0)return false;
  const n=nearestPath(x,y,22);if(!n)return false;
  S.dropCd=CFG.drop.cd;S.stats.drop++;
  for(let i=0;i<CFG.drop.n;i++){const u=mkUnit('drop',n.x+(i?5:-5),n.y+(i?3:-3),CFG.drop.hp,CFG.drop.dmg,.1);u.ttl=CFG.drop.ttl;S.drops.push(u);}
  S.ev.push({k:'drop',x:n.x,y:n.y});return true;
}
function canCall(S){return !S.over&&S.wave<WAVES.length&&S.queue.length===0;}
function callBonus(S){return S.wave>0&&S.timer>0?Math.ceil(S.timer)*2:0;}
function startWave(S){
  if(!canCall(S))return false;
  const b=callBonus(S);if(b){S.gold+=b;S.ev.push({k:'bonus',g:b});}
  S.wave++;S.wt=0;S.timer=-1;
  const w=WAVES[S.wave-1];S.queue=[];
  for(const g of w)for(let i=0;i<g[1];i++)S.queue.push({t:g[3]+i*g[2],type:g[0],path:g[4]});
  S.queue.sort((a,b)=>a.t-b.t);
  S.ev.push({k:'wave',n:S.wave});return true;
}
function spawn(S,type,pk,d){
  const def=ENEMIES[type],p=PATHS[pk];
  const sc=1+CFG.hpScale*(S.wave-1);
  const e={id:UID++,type,def,pk,p,d:d||0,off:(S.rnd()*2-1)*(def.r>7?1.5:4),x:0,y:0,hp:def.hp*sc,max:def.hp*sc,armor:def.armor,
    slow:0,blk:null,acd:.6,fly:!!def.fly,face:1,hit:0,dead:false,rem:0,ph:S.rnd()*6};
  pathPos(p,e.d,e.off,e);e.rem=p.len-e.d;S.enemies.push(e);return e;
}
function hurt(S,e,a,kind){
  if(e.dead)return;
  e.hp-=kind==='en'?a:a*(1-e.armor);e.hit=.12;
  if(e.hp<=0){
    e.dead=true;S.gold+=e.def.bounty;S.kills++;
    if(e.blk){if(e.blk.tgt===e)e.blk.tgt=null;e.blk=null;}
    S.ev.push({k:'kill',x:e.x,y:e.y,type:e.type,fly:e.fly});
    if(e.def.spawn)for(let i=0;i<e.def.spawn;i++){const c=spawn(S,'runner',e.pk,Math.max(0,e.d-i*4));c.off=(i-1.5)*2.5;}
  }
}
function pickTarget(S,t,range,air){
  let best=null,br=1e9;const r2=range*range;
  for(const e of S.enemies){if(e.dead||(!air&&e.fly))continue;
    const dx=e.x-t.x,dy=e.y-t.y;if(dx*dx+dy*dy>r2)continue;
    if(e.rem<br){br=e.rem;best=e;}}
  return best;
}
const _o={x:0,y:0,dx:0,dy:0};
function stepUnit(S,u,dt,engage,canFight){
  if(u.hit>0)u.hit-=dt;if(u.atkT>0)u.atkT-=dt;
  if(u.tgt&&(u.tgt.dead||Math.hypot(u.tgt.x-u.hx,u.tgt.y-u.hy)>engage+12))release(u);
  if(!u.tgt&&canFight){
    let best=null,bd=engage*engage,bestB=null,bdB=bd;
    for(const e of S.enemies){if(e.dead||e.fly)continue;
      const dx=e.x-u.hx,dy=e.y-u.hy,q=dx*dx+dy*dy;
      if(!e.blk){if(q<bd){bd=q;best=e;}}else if(q<bdB){bdB=q;bestB=e;}}
    const e=best||bestB;
    if(e){u.tgt=e;if(!e.blk){e.blk=u;e.acd=Math.max(e.acd,.5);}}
  }
  let tx=u.hx,ty=u.hy,fight=false;
  if(u.tgt){const e=u.tgt;let dx=u.x-e.x,dy=u.y-e.y,L=Math.hypot(dx,dy)||1;const st=e.def.r+3;
    tx=e.x+dx/L*st;ty=e.y+dy/L*st;if(L<=st+2.5)fight=true;u.face=e.x>=u.x?1:-1;}
  const dx=tx-u.x,dy=ty-u.y,L=Math.hypot(dx,dy);
  if(!fight&&L>.6){const s=Math.min(L,u.spd*dt);u.x+=dx/L*s;u.y+=dy/L*s;if(!u.tgt)u.face=dx>=0?1:-1;u.walk=true;}
  else{u.walk=false;if(!u.tgt)u.moving=false;}
  u.acd-=dt;
  if(fight){u.idle=0;
    if(u.acd<=0){u.acd=u.kind==='hero'?CFG.hero.cd:.9;u.atkT=.18;hurt(S,u.tgt,u.dmg,'ph');S.ev.push({k:'melee',x:u.tgt?u.tgt.x:u.x,y:u.tgt?u.tgt.y:u.y,hero:u.kind==='hero',ux:u.x,uy:u.y,face:u.face});}
  }else if(!u.tgt){u.idle+=dt;}
}
function unitHurt(S,u,a){
  u.hp-=a*(1-u.arm);u.hit=.12;u.idle=0;
  if(u.hp<=0){u.alive=false;release(u);S.ev.push({k:'unitdown',x:u.x,y:u.y,hero:u.kind==='hero'});
    u.resp=u.kind==='hero'?CFG.hero.respawn:9;}
}
function step(S,dt){
  if(S.over)return;
  S.t+=dt;
  // waves
  if(S.queue.length){S.wt+=dt;while(S.queue.length&&S.queue[0].t<=S.wt){const q=S.queue.shift();const e=spawn(S,q.type,q.path,0);S.ev.push({k:'spawn',type:q.type,path:q.path,x:e.x,y:e.y});}
    if(!S.queue.length&&S.wave<WAVES.length)S.timer=CFG.waveGap;}
  else if(S.wave>0&&S.wave<WAVES.length&&S.timer>0){S.timer-=dt;if(S.timer<=0){S.timer=0;startWave(S);}}
  // towers
  for(const sl of S.slots){const t=sl.tower;if(!t)continue;
    if(t.flash>0)t.flash-=dt;
    const def=TOWERS[t.type];
    if(t.units){
      for(const u of t.units){
        if(!u.alive){u.resp-=dt;if(u.resp<=0){u.alive=true;u.hp=u.max;u.x=t.x;u.y=t.y+4;u.tgt=null;S.ev.push({k:'respawn',x:u.x,y:u.y});}continue;}
        stepUnit(S,u,dt,20,true);
        if(u.idle>3&&u.hp<u.max)u.hp=Math.min(u.max,u.hp+3*dt);
      }
      continue;
    }
    t.cd-=dt;
    const range=def.range[t.lv];
    const e=pickTarget(S,t,range,def.air);
    if(e){t.ang=Math.atan2(e.y-(t.y-10),e.x-t.x);t.has=true;}else t.has=false;
    if(t.cd<=0&&e){
      t.cd=def.cd[t.lv];t.flash=.1;
      if(t.type==='pulse'){hurt(S,e,def.dmg[t.lv],'ph');S.ev.push({k:'pulse',x:t.x,y:t.y,tx:e.x,ty:e.y-(e.fly?10:0),ang:t.ang,lv:t.lv});}
      else if(t.type==='lance'){hurt(S,e,def.dmg[t.lv],'en');S.ev.push({k:'lance',x:t.x,y:t.y,tx:e.x,ty:e.y-(e.fly?10:0),lv:t.lv});}
      else{ // mortar: lead the target
        const lead=e.blk?0:e.def.spd*(e.slow>0?.6:1)*.8;pathPos(e.p,Math.min(e.p.len,e.d+lead),e.off,_o);
        S.shells.push({x0:t.x,y0:t.y-12,x:_o.x,y:_o.y,t:0,T:.8,dmg:def.dmg[t.lv],r:def.splash[t.lv],emp:t.lv===2});
        S.ev.push({k:'mortar',x:t.x,y:t.y});
      }
    }
  }
  // shells
  for(const s of S.shells){s.t+=dt;if(s.t>=s.T){s.done=true;
    for(const e of S.enemies){if(e.dead||e.fly)continue;const d=Math.hypot(e.x-s.x,e.y-s.y);if(d>s.r+e.def.r*.5)continue;
      const f=d<s.r*.5?1:1-.5*(d-s.r*.5)/(s.r*.5+e.def.r*.5);hurt(S,e,s.dmg*f,'ph');if(s.emp&&!e.dead)e.slow=1.6;}
    S.ev.push({k:'boom',x:s.x,y:s.y,r:s.r,emp:s.emp});}}
  if(S.shells.length)S.shells=S.shells.filter(s=>!s.done);
  // skills
  if(S.strikeCd>0)S.strikeCd=Math.max(0,S.strikeCd-dt);
  if(S.dropCd>0)S.dropCd=Math.max(0,S.dropCd-dt);
  for(const k of S.strikes){k.t-=dt;if(k.t<=0){k.done=true;
    for(const e of S.enemies){if(e.dead)continue;const d=Math.hypot(e.x-k.x,e.y-k.y);if(d<=CFG.strike.r+e.def.r*.5)hurt(S,e,CFG.strike.dmg*(d<CFG.strike.r*.6?1:.6),'en');}
    S.ev.push({k:'strike',x:k.x,y:k.y,r:CFG.strike.r});}}
  if(S.strikes.length)S.strikes=S.strikes.filter(k=>!k.done);
  for(const u of S.drops){u.ttl-=dt;if(u.ttl<=0&&u.alive){u.alive=false;release(u);S.ev.push({k:'recall',x:u.x,y:u.y});}
    if(u.alive)stepUnit(S,u,dt,22,true);}
  if(S.drops.length)S.drops=S.drops.filter(u=>u.alive);
  // hero
  const h=S.hero;
  if(!h.alive){h.resp-=dt;if(h.resp<=0){h.alive=true;h.hp=h.max;h.x=CORE.x-14;h.y=CORE.y;h.tgt=null;h.moving=true;S.ev.push({k:'respawn',x:h.x,y:h.y,hero:true});}}
  else{
    const far=Math.hypot(h.hx-h.x,h.hy-h.y)>5;
    stepUnit(S,h,dt,CFG.hero.engage,!(h.moving&&far));
    if(h.sweep>0)h.sweep-=dt;
    if(h.tgt&&!h.walk&&h.sweep<=0){h.sweep=CFG.hero.sweepCd;h.atkT=.3;
      for(const e of S.enemies){if(e.dead||e.fly)continue;if(Math.hypot(e.x-h.x,e.y-h.y)<=CFG.hero.sweepR+e.def.r*.5)hurt(S,e,CFG.hero.sweepDmg,'ph');}
      S.ev.push({k:'sweep',x:h.x,y:h.y,r:CFG.hero.sweepR});}
    if(h.idle>3&&h.hp<h.max)h.hp=Math.min(h.max,h.hp+CFG.hero.regen*dt);
  }
  // enemies
  for(const e of S.enemies){if(e.dead)continue;
    if(e.hit>0)e.hit-=dt;if(e.slow>0)e.slow-=dt;if(e.atkT>0)e.atkT-=dt;
    if(e.blk&&!e.blk.alive)e.blk=null;
    if(e.blk){e.acd-=dt;const u=e.blk;e.face=u.x>=e.x?1:-1;
      if(e.acd<=0&&Math.hypot(u.x-e.x,u.y-e.y)<=e.def.r+7){e.acd=e.type==='boss'?1.2:1;e.atkT=.2;unitHurt(S,u,e.def.atk);S.ev.push({k:'ehit',x:u.x,y:u.y});}
      continue;}
    e.d+=e.def.spd*(e.slow>0?.6:1)*dt;
    const px=e.x;pathPos(e.p,e.d,e.off,e);if(Math.abs(e.x-px)>.01)e.face=e.x>px?1:-1;
    e.rem=e.p.len-e.d;
    if(e.d>=e.p.len){e.dead=true;e.leaked=true;S.core-=e.def.leak;S.leaks++;S.ev.push({k:'leak',x:e.x,y:e.y,n:e.def.leak});
      if(S.core<=0){S.core=0;S.over=-1;S.ev.push({k:'lose'});return;}}
  }
  if(S.enemies.some(e=>e.dead))S.enemies=S.enemies.filter(e=>!e.dead);
  if(S.wave===WAVES.length&&!S.queue.length&&!S.enemies.length){S.over=1;S.ev.push({k:'win'});}
}
G.TD={W,H,PATHS,CORE,SLOT_POS,TOWERS,TOWER_ORDER,ENEMIES,WAVES,CFG,newGame,step,build,upgrade,sell,setRally,heroMove,castStrike,castDrop,startWave,canCall,callBonus,towerSpent,nearestPath,pathPos};
})(typeof globalThis!=='undefined'?globalThis:this);
