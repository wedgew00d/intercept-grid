/* INTERCEPT GRID 3D — HUD, input and flow on top of the 3D stage. Rules, sound and the heroine are shared with the 2D version. */
(function(){
'use strict';
const T=TD,W=T.W,H=T.H,C=COL,VER='v0.2.1',SAVE='intercept-grid-3d.v1';
const $=id=>document.getElementById(id);
const app=$('app'),gc=$('game'),hc=$('hud'),h=hc.getContext('2d'),hb=GFX.cv(8,8),chb=hb.getContext('2d');
let S=null,mode='title',speed=1,sel=null,aim=null,hover=-1,preview=null,view='far';
let L={mx:0,my:0,mw:1,mh:1,k:1,s:1,vw:0,vh:0,hd:1};
let now=0,vt=0,shake=0,warn=0,banner=null,bloomOn=true,fps=60,fpsN=0,fpsT=0,showFps=false,rotDismissed=false;
const pops=[],cam={x:W/2,z:H/2},camT={x:W/2,z:H/2};
const comms={q:[],cur:null,seen:{}};let hintMsg=null,hintTo=0;
const HINT={strike:'<b>軌道砲撃</b>落としたい場所をタップ。0.7秒後に着弾し、範囲内の敵すべてに大ダメージ（空中にも当たる）',drop:'<b>増援</b>道の上をタップ。警備機2体が18秒だけ降りて、敵を足止めする',rally:'<b>集結点</b>円の中の道をタップ。警備機がそこで敵を待ち受ける',hero:'<b>フレーム</b>移動先をタップ。着いた場所で近くの敵を自動で斬り、足止めする'};
function flash(s){hintMsg={s};clearTimeout(hintTo);hintTo=setTimeout(()=>{hintMsg=null;updateUi(true);},2200);updateUi(true);}
let save={best:0,bgm:50,se:60};try{Object.assign(save,JSON.parse(localStorage.getItem(SAVE)||'{}'));}catch(e){}
function persist(){try{localStorage.setItem(SAVE,JSON.stringify(save));}catch(e){}}
const A=window.AUD;

/* ---------- layout / view ---------- */
function layout(){
  const vw=app.clientWidth,vh=app.clientHeight;if(!vw||!vh)return false;
  const dpr=window.devicePixelRatio||1,asp=Math.max(1.25,Math.min(2.45,vw/vh));
  const RH=view==='near'?180:Math.max(232,Math.ceil(452/asp)),RW=Math.round(RH*asp/2)*2;
  const fit=Math.min(vw*dpr/RW,vh*dpr/RH);let s=Math.max(1,Math.floor(fit+1e-3)),cw,ch;
  if(s*RW<vw*dpr*.86||s*RH<vh*dpr*.86){s+=1;const f=fit/s;cw=RW*s*f/dpr;ch=RH*s*f/dpr;gc.style.imageRendering='auto';}else{cw=RW*s/dpr;ch=RH*s/dpr;gc.style.imageRendering='pixelated';}
  while(RW*s*RH*s>2.8e6&&s>1)s--;
  if(RW!==STAGE.RW||RH!==STAGE.RH||s!==L.s)STAGE.setRes(RW,RH,s);
  const mx=Math.round((vw-cw)/2*dpr)/dpr,my=Math.round((vh-ch)/2*dpr)/dpr;
  gc.style.width=cw+'px';gc.style.height=ch+'px';gc.style.left=mx+'px';gc.style.top=my+'px';
  const hd=Math.min(2,dpr);hc.width=Math.round(vw*hd);hc.height=Math.round(vh*hd);hc.style.width=vw+'px';hc.style.height=vh+'px';hb.width=Math.ceil(hc.width/5);hb.height=Math.ceil(hc.height/5);
  L={mx,my,mw:cw,mh:ch,k:cw/RW,s,vw,vh,hd};
  const st=app.style;st.setProperty('--mx',mx+'px');st.setProperty('--my',my+'px');st.setProperty('--mw',cw+'px');st.setProperty('--mh',ch+'px');
  app.classList.toggle('compact',vh<430||vw<560);app.classList.toggle('wide',mx>=100);app.classList.toggle('tall',mx<100&&my>=56);
  $('rot').hidden=!(vh>vw*1.15&&vw<640)||rotDismissed;clampCam(true);placePanel();return true;
}
function setView(v,at){if(view===v&&L.vw)return;view=v;if(at){camT.x=at.x;camT.z=at.y;}layout();clampCam(true);if(S)updateUi(true);}
function clampCam(snap){const q=STAGE.limits();camT.x=Math.max(q.x0,Math.min(q.x1,camT.x));camT.z=Math.max(q.z0,Math.min(q.z1,camT.z));if(view==='far'){camT.x=(q.x0+q.x1)/2;camT.z=(q.z0+q.z1)/2;}if(snap){cam.x=camT.x;cam.z=camT.z;STAGE.setCam(cam.x,cam.z);}}
const sx=x=>L.mx+STAGE.scrX(x)*L.k,sy=(y,hh)=>L.my+STAGE.scrY(hh||0,y)*L.k;
function groundPt(ev){const r=app.getBoundingClientRect();return STAGE.groundAt((ev.clientX-r.left-L.mx)/L.k,(ev.clientY-r.top-L.my)/L.k);}
function onScreen(x,y,pad){return x>=L.mx+pad&&x<=L.mx+L.mw-pad&&y>=L.my+pad&&y<=L.my+L.mh-pad;}

/* ---------- HUD ---------- */
const FL='"Chakra Petch","Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif',FN='"Share Tech Mono","Chakra Petch",monospace';
let hr=63,hg=232,hbv=208;
const tc=a=>`rgba(${hr|0},${hg|0},${hbv|0},${a})`,wc=a=>`rgba(234,255,251,${a})`,ac=a=>`rgba(255,179,71,${a})`,rc=a=>`rgba(255,74,61,${a})`;
function txt(s,x,y,size,col,align,font,sp){h.font=`${font===FN?400:600} ${size}px ${font||FL}`;h.fillStyle=col;h.textAlign=align||'left';
  if('letterSpacing' in h)h.letterSpacing=(sp||0)+'px';h.fillText(s,x,y);if(sp&&'letterSpacing' in h)h.letterSpacing='0px';}
function brackets(x,y,w,hh,l,col,lw){h.strokeStyle=col;h.lineWidth=lw||1;h.beginPath();
  h.moveTo(x,y+l);h.lineTo(x,y);h.lineTo(x+l,y);h.moveTo(x+w-l,y);h.lineTo(x+w,y);h.lineTo(x+w,y+l);
  h.moveTo(x+w,y+hh-l);h.lineTo(x+w,y+hh);h.lineTo(x+w-l,y+hh);h.moveTo(x+l,y+hh);h.lineTo(x,y+hh);h.lineTo(x,y+hh-l);h.stroke();}
function leader(x0,y0,x1,y1,col){const d=Math.min(Math.abs(y1-y0),Math.abs(x1-x0)),dx=Math.sign(x1-x0)*d,dy=Math.sign(y1-y0)*d;
  h.strokeStyle=col;h.lineWidth=1;h.beginPath();h.moveTo(x0,y0);h.lineTo(x0+dx,y0+dy);h.lineTo(x1,y1);h.stroke();h.fillStyle=col;h.fillRect(x0-2,y0-2,4,4);}

function ell(x,y,rx,ry){h.beginPath();h.ellipse(x,y,rx,ry,0,0,6.2832);}
function mmRect(){const cmp=app.classList.contains('compact'),w=cmp?104:132,hh=Math.round(w*H/W)+2;return {x:L.mx+L.mw-w-8,y:Math.max(L.my,0)+(cmp?42:50),w,h:hh};}
function drawHud(dt){
  const {mx,my,mw,mh,k,vw,vh,hd}=L,cmp=app.classList.contains('compact'),K=STAGE.K;
  h.setTransform(hd,0,0,hd,0,0);h.clearRect(0,0,vw,vh);h.textBaseline='alphabetic';
  warn=Math.max(0,warn-dt*1.2);const wv=Math.min(1,warn+(S&&S.core<=6&&mode==='play'?.35+.2*Math.sin(now*6):0));
  hr=63+(255-63)*wv;hg=232+(74-232)*wv;hbv=208+(61-208)*wv;
  h.strokeStyle=tc(.22);h.lineWidth=1;h.strokeRect(mx+.5,my+.5,mw-1,mh-1);brackets(mx+.5,my+.5,mw-1,mh-1,16,tc(.9),1.5);
  if(wv>.01){const gr=h.createLinearGradient(0,my,0,my+mh);gr.addColorStop(0,rc(.28*wv));gr.addColorStop(.25,rc(0));gr.addColorStop(.75,rc(0));gr.addColorStop(1,rc(.28*wv));h.fillStyle=gr;h.fillRect(mx,my,mw,mh);}
  if(mode==='title'){hudBloom();return;}
  // world overlays
  const off={};
  for(const b of STAGE.bars){const x=mx+b.x*k,y=my+b.y*k,w=b.w*k,hh=Math.max(2,k*.8);
    if(b.e&&!onScreen(x,y+10,2)){const cx=mx+mw/2,cy=my+mh/2,px=Math.max(mx+16,Math.min(mx+mw-16,x)),py=Math.max(my+(cmp?48:58),Math.min(my+mh-16,y)),key=Math.round(px/34)+':'+Math.round(py/34);
      const o=off[key]||(off[key]={x:px,y:py,n:0,dx:x-cx,dy:y-cy,boss:0});o.n++;if(b.type==='boss')o.boss=1;continue;}
    h.fillStyle='rgba(2,5,7,.85)';h.fillRect(x-w/2-1,y-hh-1,w+2,hh+2);h.fillStyle=b.hit?wc(1):b.e?ac(.95):tc(.95);h.fillRect(x-w/2,y-hh,w*b.f,hh);
    if(b.e&&STAGE.FX.mark){h.strokeStyle=ac(.9);h.lineWidth=1.5;const s=k+2;h.beginPath();h.moveTo(x-s,y-hh-4-s);h.lineTo(x,y-hh-4);h.lineTo(x+s,y-hh-4-s);h.stroke();}}
  for(const key in off){const o=off[key],a=Math.atan2(o.dy,o.dx),bl=.7+.3*Math.sin(now*6);h.save();h.translate(o.x,o.y);h.rotate(a);h.fillStyle=o.boss?rc(bl):ac(bl);h.beginPath();h.moveTo(9,0);h.lineTo(-5,-7);h.lineTo(-2,0);h.lineTo(-5,7);h.closePath();h.fill();h.restore();
    if(o.n>1)txt(String(o.n),o.x-Math.cos(a)*16,o.y-Math.sin(a)*16+4,12,ac(1),'center',FN);}
  if(S)for(const kx of S.strikes){const q=kx.t/T.CFG.strike.delay,r=T.CFG.strike.r*k*(1+q*.8),x=sx(kx.x),y=sy(kx.y);
    h.strokeStyle=wc(.9);h.lineWidth=1.5;ell(x,y,r,r*K);h.stroke();brackets(x-r,y-r*K,r*2,r*2*K,8,tc(1),2);
    h.beginPath();h.moveTo(x-r-8,y);h.lineTo(x-r*.4,y);h.moveTo(x+r*.4,y);h.lineTo(x+r+8,y);h.moveTo(x,y-r*K-8);h.lineTo(x,y-r*K*.4);h.moveTo(x,y+r*K*.4);h.lineTo(x,y+r*K+8);h.stroke();}
  if(S&&mode==='play'){const can=S.gold>=70,pl=.6+.4*Math.sin(now*3.2);for(const sl of S.slots){if(sl.tower||(sel&&sel.k==='slot'&&sel.i===sl.i))continue;const x=sx(sl.x),y=sy(sl.y,26);if(!onScreen(x,y,6))continue;
      const a=can?pl:.35,r=cmp?7:8;h.fillStyle='rgba(3,8,11,.7)';h.beginPath();h.moveTo(x,y-r);h.lineTo(x+r,y);h.lineTo(x,y+r);h.lineTo(x-r,y);h.closePath();h.fill();h.strokeStyle=tc(a);h.lineWidth=1.5;h.stroke();
      h.strokeStyle=wc(can?.95:.5);h.lineWidth=1.8;h.beginPath();h.moveTo(x-3.5,y);h.lineTo(x+3.5,y);h.moveTo(x,y-3.5);h.lineTo(x,y+3.5);h.stroke();}}
  let ringT=null;
  if(sel&&sel.k==='slot'&&S){const sl=S.slots[sel.i],t=sl.tower,x=sx(sl.x),th=t?STAGE.towerH(sel.i)+4:0,y0=sy(sl.y,th)-(t?0:9*k*K),y1=sy(sl.y)+10*k*K,bw=30*k,pu=Math.sin(now*5)*1.5;
    brackets(x-bw/2-pu,y0-pu,bw+pu*2,y1-y0+pu*2,7,wc(.95),1.5);
    if(t)ringT={x:sl.x,y:sl.y,r:T.TOWERS[t.type].range[t.lv],c:tc(.8)};else if(preview)ringT={x:sl.x,y:sl.y,r:T.TOWERS[preview].range[0],c:tc(.65)};
    const pr=$('panel').getBoundingClientRect(),ar=app.getBoundingClientRect();
    if(!$('panel').hidden&&pr.width){const left=pr.left-ar.left>x;leader(x+(left?bw/2:-bw/2),(y0+y1)/2,left?pr.left-ar.left:pr.right-ar.left,pr.top-ar.top+14,tc(.8));}}
  if(ringT){const x=sx(ringT.x),y=sy(ringT.y),r=ringT.r*k;h.strokeStyle=ringT.c;h.lineWidth=1.2;h.setLineDash([2,5]);h.lineDashOffset=-now*8;ell(x,y,r,r*K);h.stroke();h.setLineDash([]);h.fillStyle=tc(.07);ell(x,y,r,r*K);h.fill();
    for(let i=0;i<12;i++){const a=i/12*6.283;h.fillStyle=tc(.95);h.fillRect(x+Math.cos(a)*r-1,y+Math.sin(a)*r*K-1,2,2);}}
  if(S&&sel&&sel.k==='hero'){const u=S.hero,x=sx(u.x),y0=sy(u.y,36),y1=sy(u.y)+4*k,pu=Math.sin(now*5)*1.5;brackets(x-13*k-pu,y0-pu,26*k+pu*2,y1-y0+pu*2,6,wc(.95),1.5);txt('FRAME',x,y0-7,11,wc(.9),'center',FL,1.5);}
  if(S&&S.hero.alive&&S.hero.moving){const u=S.hero,x=sx(u.hx),y=sy(u.hy);h.strokeStyle=tc(.8);h.lineWidth=1;h.setLineDash([3,4]);h.beginPath();h.moveTo(sx(u.x),sy(u.y));h.lineTo(x,y);h.stroke();h.setLineDash([]);brackets(x-6,y-4,12,8,3,wc(.9),1.5);}
  if(aim==='rally'&&sel&&S){const t=S.slots[sel.i].tower;if(t){const x=sx(t.x),y=sy(t.y),r=T.TOWERS.bay.range[t.lv]*k;h.strokeStyle=wc(.85);h.lineWidth=1.2;h.setLineDash([6,4]);ell(x,y,r,r*K);h.stroke();h.setLineDash([]);}}
  if(S&&S.wave<T.WAVES.length&&!S.queue.length&&mode==='play'){const nx=T.WAVES[S.wave],ps={};for(const q of nx)ps[q[4]]=1;const bl=.55+.45*Math.sin(now*4),top=my+(cmp?50:60);
    const at=(wx,wy,wh)=>({x:Math.max(mx+14,Math.min(mx+mw-70,sx(wx))),y:Math.max(top,Math.min(my+mh-22,sy(wy,wh)))});
    if(ps.A){const p=at(14,70,34);chev(p.x,p.y,1,0,'WEST',bl);}if(ps.B){const p=at(160,H-6,36);chev(p.x,p.y,0,-1,'SOUTH',bl);}if(ps.C){const p=at(14,26,40);chev(p.x,p.y-22,1,0,'AIR',bl);}}
  for(let i=pops.length-1;i>=0;i--){const p=pops[i];p.t+=dt;if(p.t>1.2){pops.splice(i,1);continue;}txt(p.s,sx(p.x),sy(p.y,p.h||18)-p.t*22,13,p.c(Math.min(1,(1.2-p.t)*3)),'center',FN);}
  if(comms.cur&&comms.cur.mark&&comms.cur.mark.el){const m=comms.cur.mark,r=$(m.el).getBoundingClientRect(),ar=app.getBoundingClientRect(),x=r.left-ar.left-4,y=r.top-ar.top-4,pu=Math.sin(now*6)*2;
    brackets(x-pu,y-pu,r.width+8+pu*2,r.height+8+pu*2,9,wc(.95),2);const lx=x<vw/2?x+r.width+60:x-52,ly=y-18;leader(x<vw/2?x+r.width+8:x,y,lx,ly,tc(.95));txt(m.label,lx+(x<vw/2?6:-6),ly+4,12,wc(.95),x<vw/2?'left':'right',FL,1);}
  else if(comms.cur&&comms.cur.mark){const m=comms.cur.mark,pt=typeof m.at==='function'?m.at():m.at;if(pt){const x=sx(pt.x),y=sy(pt.y,m.h||8),r=(m.r||10)*k,col=m.enemy?ac(.95):tc(.95);
    if(onScreen(x,y,10)){brackets(x-r,y-r,r*2,r*2,5,col,1.5);const lx=Math.min(mx+mw-120,Math.max(mx+90,x+(x>mx+mw*.6?-70:70))),ly=y-r-22;leader(x+(lx>x?r:-r),y-r,lx,ly,col);txt(m.label,lx+(lx>x?6:-6),ly+4,12,wc(.95),lx>x?'left':'right',FL,1);}}}
  // top bar
  const bh=cmp?34:42,y0=Math.max(my,0);
  const gr=h.createLinearGradient(0,y0,0,y0+bh+14);gr.addColorStop(0,'rgba(3,7,10,.9)');gr.addColorStop(.7,'rgba(3,7,10,.6)');gr.addColorStop(1,'rgba(3,7,10,0)');h.fillStyle=gr;h.fillRect(mx,y0,mw,bh+14);
  if(S){const by=y0+(cmp?22:27),big=cmp?17:20;
    let x=mx+14;txt('CORE',x,by,11,tc(.85),'left',FL,1.5);x+=44;
    const n=T.CFG.core,sw=cmp?5:6,sh2=cmp?10:12;for(let i=0;i<n;i++){h.fillStyle=i<S.core?(S.core<=6?rc(.95):tc(.95)):tc(.16);h.fillRect(x+i*(sw+2),by-sh2+1,sw,sh2);}
    x+=n*(sw+2)+6;txt(String(S.core).padStart(2,'0'),x,by,big,wc(.95),'left',FN);
    const cxm=mx+mw/2+(cmp?10:0);txt('WAVE',cxm-34,by,11,tc(.85),'right',FL,1.5);txt(String(Math.max(1,S.wave)).padStart(2,'0'),cxm-28,by,big,wc(.95),'left',FN);txt('/ '+T.WAVES.length,cxm-28+big*1.25,by,12,tc(.8),'left',FN);
    if(S.timer>0){const q=S.timer/T.CFG.waveGap;h.fillStyle=tc(.2);h.fillRect(cxm-60,by+6,120,2);h.fillStyle=ac(.95);h.fillRect(cxm-60,by+6,120*q,2);}
    else if(S.queue.length){const tot=T.WAVES[S.wave-1].reduce((a,q)=>a+q[1],0);h.fillStyle=tc(.2);h.fillRect(cxm-60,by+6,120,2);h.fillStyle=tc(.9);h.fillRect(cxm-60,by+6,120*(1-S.queue.length/tot),2);}
    const rx=mx+mw-(cmp?176:174);txt(String(S.gold),rx,by,big,wc(.95),'right',FN);txt('CR',rx-String(S.gold).length*big*.56-8,by,11,tc(.85),'right',FL,1.5);
    // minimap (near view): whole-field schematic, tap to jump
    if(view==='near'){const r=mmRect(),q=r.w/W;h.fillStyle='rgba(3,8,11,.78)';h.fillRect(r.x,r.y,r.w,r.h);h.strokeStyle=tc(.5);h.lineWidth=1;h.strokeRect(r.x+.5,r.y+.5,r.w-1,r.h-1);
      h.strokeStyle=tc(.45);h.lineWidth=2;for(const kx of ['A','B']){if(kx==='B'&&S.wave<4)continue;const p=T.PATHS[kx];h.beginPath();for(let i=0;i<=p.len;i+=6){const X=r.x+Math.max(0,Math.min(W,p.xs[i]))*q,Y=r.y+Math.max(0,Math.min(H,p.ys[i]))*q;i?h.lineTo(X,Y):h.moveTo(X,Y);}h.stroke();}
      for(const sl of S.slots){if(sl.tower){h.fillStyle=tc(.95);h.fillRect(r.x+sl.x*q-1.5,r.y+sl.y*q-1.5,3,3);}else{h.strokeStyle=wc(.55+.35*Math.sin(now*3.2));h.lineWidth=1;h.strokeRect(r.x+sl.x*q-2,r.y+sl.y*q-2,4,4);}}
      h.fillStyle=S.core<=6?rc(1):wc(.9);h.fillRect(r.x+T.CORE.x*q-2,r.y+T.CORE.y*q-3,4,6);
      for(const e of S.enemies){const big=e.type==='boss'?4:e.def.r>6?3:2;h.fillStyle=ac(1);h.fillRect(r.x+e.x*q-big/2,r.y+e.y*q-big/2,big,big);}
      if(S.hero.alive){h.fillStyle=wc(1);h.fillRect(r.x+S.hero.x*q-1.5,r.y+S.hero.y*q-2,3,4);}
      const g0=STAGE.groundAt(0,0),g1=STAGE.groundAt(STAGE.RW,STAGE.RH),vx0=Math.max(0,g0.x),vx1=Math.min(W,g1.x),vy0=Math.max(0,g0.y),vy1=Math.min(H,g1.y);
      h.strokeStyle=wc(.9);h.lineWidth=1;h.strokeRect(r.x+vx0*q+.5,r.y+vy0*q+.5,(vx1-vx0)*q-1,(vy1-vy0)*q-1);}
  }
  if(banner){banner.t+=dt;const q=banner.t;if(q>2.2)banner=null;else{const a=Math.min(1,q*8)*Math.min(1,(2.2-q)*3),gl=q<.24?(Math.random()*2-1)*14:0,y=my+mh*.3;
    h.fillStyle=`rgba(3,7,10,${.6*a})`;h.fillRect(mx,y-30,mw,52);h.fillStyle=(banner.red?rc:tc)(.8*a);h.fillRect(mx,y-30,mw*Math.min(1,q*5),1);h.fillRect(mx+mw*(1-Math.min(1,q*5)),y+21,mw*Math.min(1,q*5),1);
    txt(banner.s,mx+mw/2+gl,y+6,cmp?24:30,wc(a),'center',FL,6);if(banner.sub)txt(banner.sub,mx+mw/2-gl*.5,y+17,11,(banner.red?rc:tc)(.9*a),'center',FL,2);}}
  drawComms(dt,y0+bh+10,cmp);
  txt('SECTOR D-05  '+VER+(showFps?'  '+fps+'fps':''),mx+mw/2,my+mh-8,11,tc(.5),'center',FL,1.5);
  hudBloom();
}
function chev(x,y,dx,dy,label,a){h.strokeStyle=ac(a);h.lineWidth=2;for(let i=0;i<3;i++){const o=i*6+((now*10)%6);h.globalAlpha=1-i*.28;h.beginPath();
  if(dx){h.moveTo(x+o-4,y-6);h.lineTo(x+o+1,y);h.lineTo(x+o-4,y+6);}else{h.moveTo(x-6,y-o+4);h.lineTo(x,y-o-1);h.lineTo(x+6,y-o+4);}h.stroke();}
  h.globalAlpha=1;txt(label,dx?x+26:x,dx?y-10:y-24,11,ac(1),dx?'left':'center',FL,1.5);}
function hudBloom(){if(!bloomOn)return;chb.clearRect(0,0,hb.width,hb.height);chb.drawImage(hc,0,0,hb.width,hb.height);
  h.setTransform(1,0,0,1,0,0);h.globalCompositeOperation='lighter';h.globalAlpha=.45;h.drawImage(hb,0,0,hc.width,hc.height);h.globalAlpha=1;h.globalCompositeOperation='source-over';}
/* comms: non-blocking operator lines */
function say(id,text,mark,face){if(comms.seen[id])return;comms.seen[id]=1;comms.q.push({text,mark,t:0,face});}
function wrap(s,maxW,size){h.font=`600 ${size}px ${FL}`;const out=[];let cur='';for(const ch of s){const nx=cur+ch;
  if(h.measureText(nx).width>maxW&&cur){if('、。）」！？'.includes(ch)){cur=nx;continue;}out.push(cur);cur=ch;}else cur=nx;}if(cur)out.push(cur);return out;}
function drawComms(dt,top,cmp){
  if(!comms.cur&&comms.q.length){comms.cur=comms.q.shift();comms.cur.t=0;A.sfx('comm');}
  const c=comms.cur;if(!c)return;c.t+=dt;
  const wide=L.mx>=100,w=wide?Math.min(190,L.mx-12):Math.min(cmp?250:310,L.mw*.5),size=cmp?12:13,lines=c.lines||(c.lines=wrap(c.text,w-24,size)),hh=24+lines.length*(size+5)+6;
  const shown=Math.floor(c.t*34),total=c.text.length,dur=total/34+2+total*.13;
  if(c.t>dur){comms.cur=null;return;}
  const a=Math.min(1,(dur-c.t)*4),gl=c.t<.24?(Math.random()*2-1)*10:0,x=(wide?6:L.mx+12)+gl,y=wide?44:top;
  h.globalAlpha=a;h.fillStyle=`rgba(3,8,11,${shown<total+20?.82:.6})`;h.fillRect(x,y,w,hh);h.strokeStyle=tc(.45);h.lineWidth=1;h.strokeRect(x+.5,y+.5,w-1,hh-1);brackets(x+.5,y+.5,w-1,hh-1,7,tc(1),1.5);
  if(c.t<.7){h.fillStyle=wc(.3*(1-c.t/.7));h.fillRect(x,y,w,hh);}
  h.fillStyle=tc(.95);h.fillRect(x+10,y+8,3,10);txt('OPS',x+18,y+17,11,wc(.95),'left',FL,2);txt('管制',x+52,y+17,11,tc(.85),'left',FL,1);
  const talking=shown<total;for(let i=0;i<(wide?6:14);i++){const v=talking?2+Math.abs(Math.sin(now*17+i*1.7))*9*Math.abs(Math.sin(now*5+i)):2;h.fillStyle=tc(.9);h.fillRect(x+w-12-i*4,y+13-v/2,2,v);}
  let n=shown;for(let i=0;i<lines.length;i++){const s=lines[i].slice(0,Math.max(0,n));n-=lines[i].length;txt(s,x+12,y+24+(i+1)*(size+5)-3,size,wc(.96),'left',FL,.3);}
  h.fillStyle=tc(.5);h.fillRect(x,y+hh-1,w*(1-c.t/dur),1);h.globalAlpha=1;
}


/* ---------- sim events -> stage fx / sound / comms ---------- */
function pop(s,x,y,c,hh){pops.push({s,x,y,c:c||wc,t:0,h:hh});}
function findE(t){if(!S)return null;for(const e of S.enemies)if(e.type===t)return {x:e.x,y:e.y};return null;}
function onEvents(){
  for(const e of S.ev){STAGE.event(e,S);switch(e.k){
    case 'pulse':A.sfx('pulse');break;case 'lance':A.sfx('lance');break;case 'mortar':A.sfx('mortar');break;
    case 'boom':shake=Math.max(shake,1.2);A.sfx('boom');break;
    case 'kill':{const boss=e.type==='boss',big=boss||e.type==='carrier';if(big)shake=Math.max(shake,boss?5:2);A.sfx(big?'bigkill':'kill');if(boss)say('bossdown','攻城機、沈黙。残りを片づけてください。');break;}
    case 'leak':warn=1;shake=Math.max(shake,3);pop('-'+e.n,T.CORE.x-8,T.CORE.y,rc,34);A.sfx('leak');
      say('leak1','コアに侵入されました。耐久が減っています。',{at:{x:T.CORE.x+8,y:T.CORE.y},r:20,h:14,label:'CORE'});if(S.core<=6)say('low','コア、危険域。次に抜かれたら保ちません。');break;
    case 'melee':A.sfx(e.hero?'slash':'hit');break;case 'sweep':A.sfx('sweep');break;case 'ehit':A.sfx('ehit');break;
    case 'unitdown':if(e.hero){shake=Math.max(shake,2);warn=Math.max(warn,.6);say('herodown'+S.wave,'フレーム、戦闘不能。コアの前に復帰するまで'+T.CFG.hero.respawn+'秒。');}A.sfx('down');break;
    case 'build':A.sfx('build');break;case 'upgrade':A.sfx('upgrade');break;
    case 'sell':pop('+'+e.g,e.x,e.y,null,24);A.sfx('sell');break;
    case 'rally':case 'heromove':A.sfx('select');break;
    case 'strikeMark':A.sfx('charge');break;case 'strike':shake=Math.max(shake,5);A.sfx('strike');break;case 'drop':A.sfx('drop');break;
    case 'bonus':flash('早期呼び出しボーナス +'+e.g+' CR');break;
    case 'wave':onWave(e.n);break;
    case 'spawn':if(e.type==='armored')say('arm','装甲型を確認。機銃と迫撃は通りにくい。ランス砲なら貫通します。',{at:()=>findE('armored'),r:11,h:8,label:'ARMORED',enemy:1});
      else if(e.type==='carrier')say('car','キャリアです。撃破すると中からランナーが出ます。',{at:()=>findE('carrier'),r:13,h:8,label:'CARRIER',enemy:1});
      else if(e.type==='boss'){say('boss','攻城機が来ます。コアに取りつかれたら10持っていかれる。足止めを。',{at:()=>findE('boss'),r:20,h:14,label:'SIEGE UNIT',enemy:1});warn=1;}break;
    case 'win':endGame(true);break;case 'lose':endGame(false);break;
  }}
  S.ev.length=0;
}
function onWave(n){banner={t:0,s:'WAVE '+String(n).padStart(2,'0'),sub:n===T.WAVES.length?'FINAL — 攻城機接近':'敵群接近',red:n===T.WAVES.length};A.sfx('wave');A.music(n===T.WAVES.length?2:1);
  if(n===1)say('w1','敵は西ゲートから道なりにコアへ。右上の小さな地図で全体が見えます。地図をタップすると、そこへ移動します。');
  if(n===2)say('w2','左下の FRAME を押してから、マップの行き先をタップ。フレームが移動して、近くの敵を斬って足止めします。',{el:'bHero',label:'FRAME'});
  if(n===3)say('w3','右下の STRIKE を押してから、敵の固まりをタップ。軌道砲撃が落ちます。隣の SQUAD は、道の上に増援を降ろします。',{el:'bStrike',label:'STRIKE'});
  if(n===5){say('w5a','空中目標、北西から。迫撃砲と警備機は届きません。',{at:()=>findE('flyer'),r:10,h:26,label:'AIR',enemy:1});say('w5b','南ゲートが開きました。そちらからも来ます。',{at:{x:160,y:196},r:16,h:14,label:'SOUTH GATE',enemy:1});}
  updateUi(true);}
/* ---------- DOM ui ---------- */
const panel=$('panel');
const SP=STAGE.SP;
function icon(sp,sc){const c=document.createElement('canvas');c.width=sp.w;c.height=sp.h;c.getContext('2d').drawImage(sp.c,0,0);c.className='ic';c.style.width=sp.w*(sc||1.5)+'px';return c;}
function btn(cls,html,fn,dis){const b=document.createElement('button');b.className=cls;b.innerHTML=html;b.disabled=!!dis;b.addEventListener('click',ev=>{ev.stopPropagation();fn();});return b;}
let panelKey='';
function showPanel(force){
  if(!S||!sel||sel.k!=='slot'||aim){panel.hidden=true;panelKey='';return;}
  const sl=S.slots[sel.i],t=sl.tower,key=sel.i+':'+(t?t.type+t.lv:'-')+':'+S.gold;
  if(key===panelKey&&!force)return;panelKey=key;panel.hidden=false;panel.innerHTML='';
  if(!t){const hd=document.createElement('div');hd.className='ph';hd.innerHTML='<b>BUILD</b><span>建設</span>';panel.appendChild(hd);
    T.TOWER_ORDER.forEach((id,i)=>{const d=T.TOWERS[id],b=btn('row','',()=>{if(T.build(S,sel.i,id)){preview=null;sel=null;showPanel(true);}else A.sfx('deny');},S.gold<d.cost[0]);
      b.appendChild(icon(SP.tw[id][0]));const m=document.createElement('span');m.className='tx';m.innerHTML=`<b>${d.name}</b><i>${d.role}</i>`;b.appendChild(m);
      const c=document.createElement('span');c.className='cost';c.textContent=d.cost[0];b.appendChild(c);
      b.addEventListener('pointerenter',()=>preview=id);b.addEventListener('focus',()=>preview=id);b.addEventListener('pointerleave',()=>{if(preview===id)preview=null;});panel.appendChild(b);});
  }else{const d=T.TOWERS[t.type],lv=t.lv,hd=document.createElement('div');hd.className='ph';hd.innerHTML=`<b>${d.en}</b><span>${d.name}　Lv${lv+1}</span>`;panel.appendChild(hd);
    const st=document.createElement('div');st.className='stats';const nx=lv<2?lv+1:lv,ar=(a,u)=>lv<2&&a[lv]!==a[nx]?`${a[lv]}${u||''}<em>▸${a[nx]}${u||''}</em>`:a[lv]+(u||'');
    st.innerHTML=t.units?`<div><span>耐久</span>${ar(d.uhp)}</div><div><span>攻撃</span>${ar(d.udmg)}</div><div><span>展開</span>${ar(d.range)}</div>`
      :`<div><span>威力</span>${ar(d.dmg)}</div><div><span>間隔</span>${ar(d.cd,'s')}</div><div><span>射程</span>${ar(d.range)}</div>`;
    if(t.type==='mortar'&&lv===1)st.innerHTML+='<div class="note">Lv3：着弾点の敵を減速</div>';
    panel.appendChild(st);
    if(lv<2)panel.appendChild(btn('act',`<b>強化</b><span class="cost">${d.cost[lv+1]}</span>`,()=>{if(T.upgrade(S,sel.i))showPanel(true);else A.sfx('deny');},S.gold<d.cost[lv+1]));
    else{const mx=document.createElement('div');mx.className='note';mx.textContent='最大レベル';panel.appendChild(mx);}
    if(t.units)panel.appendChild(btn('act',`<b>集結点を変える</b>`,()=>{setAim('rally');}));
    panel.appendChild(btn('act sell',`<b>売却</b><span class="cost">+${Math.floor(T.towerSpent(t)*T.CFG.sell)}</span>`,()=>{T.sell(S,sel.i);sel=null;showPanel();}));}
  placePanel();
}
function placePanel(){if(panel.hidden||!S||!sel||sel.k!=='slot')return;const sl=S.slots[sel.i],x=sx(sl.x),y=sy(sl.y,14),pw=panel.offsetWidth,ph=panel.offsetHeight,gap=15*L.k+22;
  const top=Math.max(Math.max(L.my,0)+52,Math.min(L.vh-ph-74,y-ph*.4));
  const cover=l=>{let n=l<6||l+pw>L.vw-6?5:0;for(const o of S.slots){if(o.i===sel.i)continue;const ox=sx(o.x),oy=sy(o.y,10);if(ox>l-12&&ox<l+pw+12&&oy>top-10&&oy<top+ph+10)n++;}return n;};
  let left=cover(x+gap)<=cover(x-gap-pw)?x+gap:x-gap-pw;left=Math.max(6,Math.min(L.vw-pw-6,left));panel.style.left=left+'px';panel.style.top=top+'px';}
function setAim(a){aim=a;if(a&&a!=='rally')sel=null;showPanel(true);updateUi(true);}
let uiKey='';
function updateUi(force){
  if(!S)return;const cc=T.canCall(S)&&mode==='play',bonus=T.callBonus(S);
  const hk=mode!=='play'?null:hintMsg?'msg':aim||(sel&&sel.k==='hero'?'hero':null);
  const key=[cc,S.wave,bonus,speed,aim,sel&&sel.k,hk,hintMsg&&hintMsg.s,Math.ceil(S.strikeCd),Math.ceil(S.dropCd),S.hero.alive?Math.ceil(S.hero.hp/26):-Math.ceil(S.hero.resp)].join();
  if(key===uiKey&&!force)return;uiKey=key;
  const hint=$('hint');hint.hidden=!hk;hint.classList.toggle('warn',hk==='msg');if(hk){$('hintT').innerHTML=hk==='msg'?hintMsg.s:HINT[hk];$('hintX').hidden=hk==='msg';}
  const cb=$('call');cb.hidden=!cc;if(cc)cb.innerHTML=S.wave===0?'<b>▶ 第1波を開始</b>':`<b>次の波を呼ぶ</b><span>+${bonus} CR</span>`;
  $('speed').textContent='×'+speed;$('view').textContent=view==='near'?'全体':'寄り';
  const cd=(el,v,max)=>{el.style.setProperty('--cd',v>0?(v/max*100)+'%':'0%');el.classList.toggle('ready',v<=0&&S.wave>0);el.classList.toggle('cool',v>0);el.querySelector('.n').textContent=v>0?Math.ceil(v):'';};
  cd($('bStrike'),S.strikeCd,T.CFG.strike.cd);cd($('bDrop'),S.dropCd,T.CFG.drop.cd);
  $('bStrike').classList.toggle('on',aim==='strike');$('bDrop').classList.toggle('on',aim==='drop');
  const hb2=$('bHero');hb2.classList.toggle('on',!!(sel&&sel.k==='hero'));hb2.classList.toggle('dead',!S.hero.alive);
  hb2.querySelector('.n').textContent=S.hero.alive?'':Math.ceil(S.hero.resp);hb2.style.setProperty('--hp',S.hero.alive?(S.hero.hp/S.hero.max*100)+'%':'0%');
}
function openMenu(){if(mode!=='play')return;mode='paused';$('menu').hidden=false;}
function closeMenu(){if(mode!=='paused')return;mode='play';$('menu').hidden=true;}
function startGame(){S=T.newGame((Math.random()*1e9)|0);mode='play';speed=1;sel=null;aim=null;pops.length=0;STAGE.reset();setView('near');camT.x=cam.x=150;camT.z=cam.z=104;comms.q.length=0;comms.cur=null;comms.seen={};banner=null;warn=0;shake=0;
  for(const id of ['title','menu','result','help'])$(id).hidden=true;$('ui').hidden=false;hintMsg=null;A.init();A.music(0);uiKey='';panelKey='';updateUi(true);showPanel();
  say('intro','角が光っている台座をタップして、砲塔を選んで建設。準備ができたら「第1波を開始」を押してください。');}
function toTitle(){mode='title';S=null;STAGE.reset();setView('far');sel=null;aim=null;for(const id of ['menu','result'])$(id).hidden=true;$('ui').hidden=true;$('hint').hidden=true;panel.hidden=true;$('title').hidden=false;A.music(0);
  $('best').textContent=save.best?'最高評価 '+'★'.repeat(save.best)+'☆'.repeat(3-save.best):'';}
function endGame(win){mode='over';const stars=win?(S.core>=18?3:S.core>=10?2:1):0;if(stars>save.best){save.best=stars;persist();}
  $('resT').textContent=win?'DEFENSE COMPLETE':'CORE LOST';$('resS').textContent=win?'全10波を撃退':'第'+S.wave+'波で防衛線が破られた';$('result').classList.toggle('lose',!win);
  $('resStars').textContent=win?'★'.repeat(stars)+'☆'.repeat(3-stars):'';
  $('resB').innerHTML=`<div><span>コア残り</span>${S.core} / ${T.CFG.core}</div><div><span>撃破</span>${S.kills}</div><div><span>侵入</span>${S.leaks}</div><div><span>時間</span>${Math.floor(S.t/60)}:${String(Math.floor(S.t%60)).padStart(2,'0')}</div>`;
  sel=null;aim=null;panel.hidden=true;$('hint').hidden=true;setTimeout(()=>{$('result').hidden=false;},win?1400:900);A.music(0);A.sfx(win?'win':'lose');
  if(win)say('win','全波撃退。コアは無事です。お疲れさまでした。');}

/* ---------- input ---------- */
function pt(ev){const r=app.getBoundingClientRect();return {x:ev.clientX-r.left,y:ev.clientY-r.top};}
function slotAt(p){if(!S)return -1;let best=-1,bd=1e9;for(const sl of S.slots){const x=sx(sl.x),th=sl.tower?STAGE.towerH(sl.i):0,y0=sy(sl.y,th)-(sl.tower?2:9*L.k),y1=sy(sl.y)+10*L.k,dx=Math.abs(p.x-x);
  if(dx<=15*L.k&&p.y>=y0&&p.y<=y1){const d=dx+Math.abs(p.y-sy(sl.y))*.3+sl.y*-.01;if(d<bd){bd=d;best=sl.i;}}}return best;}
function inMini(p){if(view!=='near'||!S)return null;const r=mmRect();if(p.x<r.x||p.y<r.y||p.x>r.x+r.w||p.y>r.y+r.h)return null;return {x:(p.x-r.x)/r.w*W,y:(p.y-r.y)/r.w*W};}
let drag=null;
app.addEventListener('pointerdown',ev=>{
  A.init();if(mode!=='play'||!S)return;if(ev.target.closest('button,#panel,.ov,input'))return;
  if(ev.button===2){cancel();return;}
  const p=pt(ev),mm=inMini(p);
  if(mm){camT.x=mm.x;camT.z=mm.y;clampCam();drag={mini:1};return;}
  if(!onScreen(p.x,p.y,0)){cancel();return;}
  const g=groundPt(ev);
  if(aim==='strike'){if(T.castStrike(S,g.x,g.y))setAim(null);return;}
  if(aim==='drop'){if(T.castDrop(S,g.x,g.y))setAim(null);else{A.sfx('deny');pop('道の上へ',g.x,g.y,rc,8);}return;}
  if(aim==='rally'){if(sel&&T.setRally(S,sel.i,g.x,g.y)){aim=null;showPanel(true);updateUi(true);}else{A.sfx('deny');pop('範囲外',g.x,g.y,rc,8);}return;}
  const hu=S.hero,hxs=sx(hu.x);
  if(hu.alive&&Math.abs(p.x-hxs)<=10*L.k&&p.y>=sy(hu.y,36)&&p.y<=sy(hu.y)+5*L.k&&!(sel&&sel.k==='hero')){sel={k:'hero'};A.sfx('select');showPanel();updateUi(true);return;}
  const si=slotAt(p);
  if(si>=0){sel={k:'slot',i:si};preview=null;A.sfx('select');showPanel(true);updateUi(true);return;}
  drag={x:p.x,y:p.y,cx:camT.x,cz:camT.z,moved:0,g};try{app.setPointerCapture(ev.pointerId);}catch(e){}
});
app.addEventListener('pointermove',ev=>{const p=pt(ev);
  if(drag){if(drag.mini){const mm=inMini(p);if(mm){camT.x=mm.x;camT.z=mm.y;clampCam();}return;}
    const dx=p.x-drag.x,dy=p.y-drag.y;drag.moved=Math.max(drag.moved,Math.hypot(dx,dy));
    if(drag.moved>7&&view==='near'){camT.x=drag.cx-dx/L.k;camT.z=drag.cz-dy/L.k/STAGE.K;clampCam();cam.x=camT.x;cam.z=camT.z;}return;}
  if(ev.pointerType!=='mouse'||mode!=='play'){hover=-1;return;}hover=ev.target.closest('button,#panel')?-1:slotAt(p);app.style.cursor=aim?'crosshair':hover>=0?'pointer':inMini(p)?'pointer':'';});
function endDrag(){if(!drag)return;const d=drag;drag=null;if(d.mini||d.moved>7||mode!=='play'||!S)return;
  if(sel&&sel.k==='hero'&&S.hero.alive){T.heroMove(S,d.g.x,d.g.y);sel=null;updateUi(true);return;}sel=null;showPanel();updateUi(true);}
app.addEventListener('pointerup',endDrag);app.addEventListener('pointercancel',()=>{drag=null;});
app.addEventListener('wheel',ev=>{if(mode!=='play')return;if(ev.target.closest('#panel,.ov'))return;ev.preventDefault();if(ev.deltaY<0&&view==='far')setView('near',groundPt(ev));else if(ev.deltaY>0&&view==='near')setView('far');},{passive:false});
app.addEventListener('contextmenu',ev=>ev.preventDefault());
function cancel(){if(aim){setAim(null);return;}sel=null;showPanel();updateUi(true);}
function toggleSpeed(){speed=speed===1?2:1;updateUi(true);A.sfx('select');}
function toggleView(){A.sfx('select');if(view==='near')setView('far');else setView('near',S&&S.hero.alive?{x:S.hero.x,y:S.hero.y-10}:null);}
function heroBtn(){if(!S)return;if(!S.hero.alive){A.sfx('deny');flash('フレームは復帰中。あと '+Math.ceil(S.hero.resp)+' 秒');return;}if(aim)setAim(null);sel=sel&&sel.k==='hero'?null:{k:'hero'};if(sel&&view==='near'){camT.x=S.hero.x;camT.z=S.hero.y-10;clampCam();}A.sfx('select');showPanel();updateUi(true);}
function skillBtn(k){if(!S)return;if(S.wave===0){A.sfx('deny');flash('第1波を始めると使えます');return;}const cdv=k==='strike'?S.strikeCd:S.dropCd;if(cdv>0){A.sfx('deny');flash('再使用まであと '+Math.ceil(cdv)+' 秒');return;}setAim(aim===k?null:k);A.sfx('select');}
function callWave(){if(S&&T.startWave(S)){updateUi(true);}}
$('bHero').addEventListener('click',heroBtn);$('bStrike').addEventListener('click',()=>skillBtn('strike'));$('bDrop').addEventListener('click',()=>skillBtn('drop'));
$('call').addEventListener('click',callWave);$('speed').addEventListener('click',toggleSpeed);$('pause').addEventListener('click',openMenu);$('view').addEventListener('click',toggleView);
$('hintX').addEventListener('click',cancel);
function openHelp(){$('help').hidden=false;}function closeHelp(){$('help').hidden=true;}
$('helpBtn').addEventListener('click',openHelp);$('helpBtn2').addEventListener('click',openHelp);$('helpX').addEventListener('click',closeHelp);
$('start').addEventListener('click',startGame);$('resume').addEventListener('click',closeMenu);
$('restart').addEventListener('click',startGame);$('again').addEventListener('click',startGame);$('toTitle').addEventListener('click',toTitle);$('toTitle2').addEventListener('click',toTitle);
$('rotOk').addEventListener('click',()=>{rotDismissed=true;$('rot').hidden=true;});
$('fxBloom').addEventListener('change',ev=>{bloomOn=ev.target.checked;STAGE.FX.bloom=bloomOn?1:0;STAGE.applyFx();});$('fxFps').addEventListener('change',ev=>{showFps=ev.target.checked;});
for(const id of ['refl','shadow','rain','mark']){const el=$('fx_'+id);el.addEventListener('change',()=>{STAGE.FX[id]=el.checked?1:0;STAGE.applyFx();});}
for(const [id,k] of [['vBgm','bgm'],['vSe','se']]){const el=$(id);el.value=save[k];el.addEventListener('input',()=>{save[k]=+el.value;A.setVol(save.bgm,save.se);persist();});}
A.setVol(save.bgm,save.se);
const keys={};
window.addEventListener('keyup',ev=>{keys[ev.key]=0;});
window.addEventListener('keydown',ev=>{keys[ev.key]=1;if(ev.repeat)return;const k=ev.key.toLowerCase();
  if(!$('help').hidden){if(k==='escape')closeHelp();return;}
  if(mode==='title'){if(k==='enter'||k===' ')startGame();return;}
  if(k==='escape'){if(mode==='paused')closeMenu();else if(aim||sel)cancel();else openMenu();return;}
  if(k==='p'||k===' '){ev.preventDefault();mode==='paused'?closeMenu():openMenu();return;}
  if(mode!=='play')return;
  if(k==='f')toggleSpeed();else if(k==='v'||k==='tab'){ev.preventDefault();toggleView();}else if(k==='q')skillBtn('strike');else if(k==='w')skillBtn('drop');else if(k==='e')heroBtn();else if(k==='n'||k==='enter')callWave();
  else if(sel&&sel.k==='slot'){const sl=S.slots[sel.i];if(!sl.tower&&'1234'.includes(k)){if(!T.build(S,sel.i,T.TOWER_ORDER[+k-1]))A.sfx('deny');else sel=null;showPanel(true);}
    else if(sl.tower&&k==='u'){if(!T.upgrade(S,sel.i))A.sfx('deny');showPanel(true);}}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')openMenu();});

/* ---------- loop ---------- */
let last=0,acc=0,idle=0,ready=false;
function frame(ts){
  requestAnimationFrame(frame);
  if(!ready){if(!layout())return;ready=true;}
  let dt=Math.min(.05,(ts-last)/1000||0);last=ts;now=ts/1000;
  fpsN++;fpsT+=dt;if(fpsT>=.5){fps=Math.round(fpsN/fpsT);fpsN=0;fpsT=0;}
  const frozen=mode==='paused'||(mode==='over'&&!$('result').hidden);
  if(frozen){if((idle++)%6)return;dt=0;}else if(mode==='title'&&(idle++)%2)return;
  const sdt=mode==='play'?dt*speed:mode==='over'?dt:mode==='title'?dt*2:0;vt+=sdt;
  if(mode==='play'&&S){acc+=dt*speed;let n=0;while(acc>=1/60&&n++<6){T.step(S,1/60);acc-=1/60;if(S.ev.length)onEvents();if(mode!=='play')break;}if(n>=6)acc=0;
    const pv=140*dt;if(view==='near'){if(keys.ArrowLeft)camT.x-=pv;if(keys.ArrowRight)camT.x+=pv;if(keys.ArrowUp)camT.z-=pv;if(keys.ArrowDown)camT.z+=pv;clampCam();}}
  if(shake>0)shake=Math.max(0,shake-dt*14);
  const kk=Math.min(1,dt*12);cam.x+=(camT.x-cam.x)*kk;cam.z+=(camT.z-cam.z)*kk;STAGE.setCam(cam.x,cam.z);
  STAGE.fxStep(sdt);STAGE.sync(S,sdt,{sel:sel&&sel.k==='slot'?sel.i:-1,hover,afford:!S||S.gold>=70});STAGE.render(shake);if(shake>0)STAGE.setCam(cam.x,cam.z);
  drawHud(dt);
  if(mode==='play'){updateUi();showPanel();}
}
function fillIcons(){for(const el of document.querySelectorAll('[data-ic]')){const [k,id]=el.dataset.ic.split(':');if(k==='hero'){el.appendChild(HERO.icon(el.closest('#bHero')?1:2));continue;}const sp=k==='tw'?SP.tw[id][0]:SP.en[id][0];el.appendChild(icon(sp,id==='boss'?1.2:1.5));}}
function boot(){fillIcons();layout();toTitle();$('ver').textContent=VER;requestAnimationFrame(frame);}
if(window.ResizeObserver)new ResizeObserver(()=>{if(ready)layout();}).observe(app);window.addEventListener('resize',()=>{if(ready)layout();});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{comms.cur&&(comms.cur.lines=null);});
boot();
window.__game={get S(){return S;},get L(){return L;},get mode(){return mode;},get view(){return view;},start:startGame,T,
  fast(n){for(let i=0;i<n&&S&&!S.over;i++){T.step(S,1/60);if(S.ev.length)onEvents();STAGE.fxStep(1/60);}vt+=n/60;},
  sel(i){sel=i==null?null:i==='hero'?{k:'hero'}:{k:'slot',i};showPanel(true);updateUi(true);},setAim,setView,camTo(x,z){camT.x=cam.x=x;camT.z=cam.z=z;clampCam(true);},
  pt:(x,y,hh)=>({x:sx(x),y:sy(y,hh)}),speed:v=>{speed=v;}};
})();
