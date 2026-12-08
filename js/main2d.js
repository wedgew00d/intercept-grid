/* INTERCEPT GRID — view, HUD, input */
(function(){
'use strict';
const T=TD,W=T.W,H=T.H,C=COL,VER='v0.1.4',SAVE='intercept-grid.v1';
const $=id=>document.getElementById(id);
const app=$('app'),gc=$('game'),hc=$('hud'),g=gc.getContext('2d'),h=hc.getContext('2d');
const loC=GFX.cv(W,H),lo=loC.getContext('2d'),emC=GFX.cv(W,H),em=emC.getContext('2d');
const b0=GFX.cv(W/2,H/2),b1=GFX.cv(W/4,H/4),b2=GFX.cv(W/8,H/8),hb=GFX.cv(8,8);
const c0=b0.getContext('2d'),c1=b1.getContext('2d'),c2=b2.getContext('2d'),chb=hb.getContext('2d');
let SP=null,S=null,mode='title',speed=1,sel=null,aim=null,hover=-1,preview=null;
let L={mx:0,my:0,mw:1,mh:1,k:1,s:1,vw:0,vh:0,hd:1};
let now=0,vt=0,shake=0,warn=0,coreFlash=0,banner=null,bloomOn=true,fps=60,fpsN=0,fpsT=0,showFps=false;
const fx=[],parts=[],pops=[],bars=[],glowG=[],glowF=[],draws=[];
const comms={q:[],cur:null,seen:{}};let hintMsg=null,hintTo=0;
const HINT={strike:'<b>軌道砲撃</b>落としたい場所をタップ。0.7秒後に着弾し、範囲内の敵すべてに大ダメージ（空中にも当たる）',drop:'<b>増援</b>道の上をタップ。警備機2体が18秒だけ降りて、敵を足止めする',rally:'<b>集結点</b>円の中の道をタップ。警備機がそこで敵を待ち受ける',hero:'<b>フレーム</b>移動先をタップ。着いた場所で近くの敵を自動で斬り、足止めする'};
function flash(s){hintMsg={s};clearTimeout(hintTo);hintTo=setTimeout(()=>{hintMsg=null;updateUi(true);},2200);updateUi(true);}
let save={best:0,bgm:50,se:60};try{Object.assign(save,JSON.parse(localStorage.getItem(SAVE)||'{}'));}catch(e){}
function persist(){try{localStorage.setItem(SAVE,JSON.stringify(save));}catch(e){}}
const A=window.AUD;

/* ---------- layout ---------- */
function layout(){
  const vw=app.clientWidth,vh=app.clientHeight;if(!vw||!vh)return false;
  const dpr=window.devicePixelRatio||1,fit=Math.min(vw*dpr/W,vh*dpr/H);
  let s=Math.max(1,Math.floor(fit+1e-3)),cw,ch;
  if(s*W<vw*dpr*.8&&s*H<vh*dpr*.8){s+=1;const f=fit/s;cw=W*s*f/dpr;ch=H*s*f/dpr;gc.style.imageRendering='auto';}
  else{cw=W*s/dpr;ch=H*s/dpr;gc.style.imageRendering='pixelated';}
  if(gc.width!==W*s){gc.width=W*s;gc.height=H*s;}
  const mx=Math.round((vw-cw)/2*dpr)/dpr,my=Math.round((vh-ch)/2*dpr)/dpr;
  gc.style.width=cw+'px';gc.style.height=ch+'px';gc.style.left=mx+'px';gc.style.top=my+'px';
  const hd=Math.min(2,dpr);hc.width=Math.round(vw*hd);hc.height=Math.round(vh*hd);hc.style.width=vw+'px';hc.style.height=vh+'px';
  hb.width=Math.ceil(hc.width/5);hb.height=Math.ceil(hc.height/5);
  L={mx,my,mw:cw,mh:ch,k:cw/W,s,vw,vh,hd};
  const st=app.style;st.setProperty('--mx',mx+'px');st.setProperty('--my',my+'px');st.setProperty('--mw',cw+'px');st.setProperty('--mh',ch+'px');
  app.classList.toggle('compact',vh<430||vw<560);app.classList.toggle('wide',mx>=100);app.classList.toggle('tall',mx<100&&my>=56);
  $('rot').hidden=!(vh>vw*1.15&&vw<640)||rotDismissed;
  placePanel();return true;
}
let rotDismissed=false;
const sx=x=>L.mx+x*L.k,sy=y=>L.my+y*L.k;

/* ---------- low-res drawing helpers ---------- */
function px(x,y,col,w,hh){lo.fillStyle=col;lo.fillRect(x|0,y|0,w||1,hh||1);}
function pe(x,y,col,w,hh){lo.fillStyle=col;lo.fillRect(x|0,y|0,w||1,hh||1);em.fillStyle=col;em.fillRect(x|0,y|0,w||1,hh||1);}
function line(x0,y0,x1,y1,col,emis,dash,ph){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
  let dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sxx=x0<x1?1:-1,syy=y0<y1?1:-1,err=dx+dy,i=ph|0;const f=emis?pe:px;
  for(let n=0;n<700;n++){if(!dash||((i++)%dash)<(dash>>1||1))f(x0,y0,col);if(x0===x1&&y0===y1)break;const e2=2*err;if(e2>=dy){err+=dy;x0+=sxx;}if(e2<=dx){err+=dx;y0+=syy;}}}
function ring(cx,cy,r,col,emis,sq,gap){if(r<.5)return;const n=Math.max(8,Math.ceil(r*6.4)),f=emis?pe:px;sq=sq||.72;
  for(let i=0;i<n;i++){if(gap&&(i%gap)>=(gap>>1))continue;const a=i/n*6.2832;f(Math.round(cx+Math.cos(a)*r),Math.round(cy+Math.sin(a)*r*sq),col);}}
function disc(cx,cy,r,col,emis,sq){const f=emis?pe:px;sq=sq||.72;const ry=Math.max(1,Math.round(r*sq));
  for(let y=-ry;y<=ry;y++){const w=Math.round(Math.sqrt(Math.max(0,1-(y/ry)**2))*r);f(cx-w,cy+y,col,w*2+1,1);}}
function shadow(x,y,w){lo.fillStyle='rgba(0,0,0,.42)';lo.fillRect((x-w)|0,y|0,w*2+1,1);lo.fillRect((x-w+1)|0,(y+1)|0,w*2-1,1);}
function drawGlows(list){if(!list.length)return;lo.globalCompositeOperation='lighter';
  for(const q of list){const c=SP.glow[q.n],w=c.width*q.s,hh=c.height*q.s*(q.q||.72);lo.globalAlpha=Math.min(1,q.a);lo.drawImage(c,Math.round(q.x-w/2),Math.round(q.y-hh/2),Math.round(w),Math.round(hh));}
  lo.globalAlpha=1;lo.globalCompositeOperation='source-over';list.length=0;}
function GG(n,x,y,a,s,q){glowG.push({n,x,y,a,s:s||1,q});}
function GF(n,x,y,a,s,q){glowF.push({n,x,y,a,s:s||1,q});}
function part(x,y,vx,vy,life,col,emis,grav,big){parts.push({x,y,vx,vy,life,max:life,col,emis,grav:grav||0,big});}
function burst(x,y,n,spd,col,life,emis,up){for(let i=0;i<n;i++){const a=Math.random()*6.283,v=spd*(.35+Math.random()*.65);part(x,y,Math.cos(a)*v,Math.sin(a)*v*.72-(up||0),life*(.5+Math.random()*.5),col,emis,up?40:0);}}

/* ---------- guide lights ---------- */
const lights=[];
function initLights(){for(const k of ['A','B']){const p=T.PATHS[k],end=k==='B'?70:p.len-10;let n=0;const o={};
  for(let i=8;i<end;i+=13){T.pathPos(p,i,(n%2?1:-1)*9.6,o);lights.push({x:Math.round(o.x),y:Math.round(o.y),k,n:n++});}}}

/* ---------- world render ---------- */
function drawTower(t){
  const sp=SP.tw[t.type][t.lv],x=t.x,y=t.y;
  lo.drawImage(sp.c,x-12,y-24);em.drawImage(sp.e,x-12,y-24);
  if(t.type==='pulse'){const c=Math.cos(t.ang),s=Math.sin(t.ang),bx=x+.5,by=y-13.5,len=t.flash>.04?5:7;
    const n=t.lv?1:0;for(let k=-n;k<=n;k+=2){const ox=-s*k*.9,oy=c*k*.9;line(bx+c*2+ox,by+s*2+oy,bx+c*len+ox,by+s*len+oy,C.m5);if(!n)break;}
    if(t.flash>.03){pe(bx+c*8,by+s*8,C.white,2,2);GF('tealS',bx+c*8,by+s*8,.9,1,1);}}
  else if(t.type==='lance'){const top=10-t.lv*2,oy=y-24+top+2;
    if(t.flash>0){pe(x-2,oy-1,C.white,4+t.lv,4+t.lv);GF('white',x,oy+1,t.flash*8,1,1);}
    else if(t.cd<.35&&t.has){pe(x-1,oy,C.white,2+t.lv,2+t.lv);}}
  else if(t.type==='mortar'){if(t.flash>0){pe(x-1,y-20,C.white,3,2);GF('white',x,y-19,t.flash*7,.8,1);}}
}
function drawUnit(u,hero){
  const moving=u.walk,f=moving?((vt*7+u.id)|0)&1:0;
  let sp=hero?SP.hero[u.atkT>0?2:f]:(u.kind==='drop'?SP.drop:SP.sol)[f];
  const lunge=u.atkT>0?u.face:0,x=Math.round(u.x-sp.w/2)+lunge,y=Math.round(u.y-sp.h+2);
  shadow(Math.round(u.x),Math.round(u.y)+1,hero?4:3);
  lo.drawImage(u.hit>0?(u.face<0?sp.wf:sp.w_):(u.face<0?sp.cf:sp.c),x,y);
  em.drawImage(u.face<0?sp.ef:sp.e,x,y);
  if(u.hp<u.max)bars.push({x:u.x,y:u.y-sp.h-1,w:hero?12:8,f:u.hp/u.max,e:0});
}
function drawHero(u,dt){const r=HERO.render(u,vt,dt),x=Math.round(u.x)-r.ox,y=Math.round(u.y)-r.oy+1;shadow(Math.round(u.x),Math.round(u.y)+1,6);
  lo.drawImage(r.c,x,y);em.drawImage(r.e,x,y);if(u.hp<u.max)bars.push({x:u.x,y:u.y-37,w:14,f:u.hp/u.max,e:0});}
function drawEnemy(e){
  const sp=SP.en[e.type][e.blk?(e.atkT>0?1:0):(((e.d*.45+e.ph)|0)&1)];
  const fl=e.fly?9+Math.round(Math.sin(vt*3+e.ph)*1.2):0;
  const lunge=e.atkT>0?e.face:0,x=Math.round(e.x-sp.w/2)+lunge,y=Math.round(e.y-sp.h+3)-fl;
  if(e.fly)shadow(Math.round(e.x)+2,Math.round(e.y)+2,3);else shadow(Math.round(e.x),Math.round(e.y)+2,Math.max(3,sp.w/2-2|0));
  lo.drawImage(e.hit>0?(e.face<0?sp.wf:sp.w_):(e.face<0?sp.cf:sp.c),x,y);
  em.drawImage(e.face<0?sp.ef:sp.e,x,y);
  if(e.slow>0&&((vt*12|0)&1))pe(Math.round(e.x)+((vt*30|0)%5)-2,Math.round(e.y)+1,C.teal);
  if(e.hp<e.max||e.type==='boss')bars.push({x:e.x,y:e.y-sp.h-fl+1,w:e.type==='boss'?26:Math.max(8,sp.w-2),f:Math.max(0,e.hp/e.max),e:1,hit:e.hit>0});
}
function drawWorld(dt){
  bars.length=0;draws.length=0;
  lo.drawImage(SP.terrain,0,0);em.clearRect(0,0,W,H);
  const st=S||{wave:0,timer:-1,slots:[],enemies:[],drops:[],shells:[],strikes:[],core:20,queue:[]};
  // guide lights (chase toward the core while the lane is live)
  const bLive=st.wave>=5||(st.wave===4&&!st.queue.length);
  for(const l of lights){const live=l.k==='A'||bLive;
    if(!live){px(l.x,l.y,'#101820');continue;}
    const ph=((l.n*.5-vt*3)%7+7)%7;
    if(ph<1){pe(l.x,l.y,C.teal);GG('tealS',l.x,l.y,.35,.7);}else px(l.x,l.y,C.tealDD);}
  // breaches
  const fl=.75+.25*Math.sin(vt*9)+.1*Math.sin(vt*23);
  if(mode!=='title'){GG('amberL',6,70,.5*fl,1,.9);for(let i=-8;i<=8;i+=4)if(((vt*6+i)|0)&1)pe(1+(i&2),70+i,C.amberD);}
  if(bLive){GG('amberL',160,H-4,.5*fl,1,.9);for(let i=-8;i<=8;i+=4)if(((vt*6+i)|0)&1)pe(160+i,H-2-(i&2),C.amberD);}
  // core
  const cx=T.CORE.x+11,cy=T.CORE.y-2,low=st.core<=6,cp=.55+.12*Math.sin(vt*(low?9:2.2));
  disc(cx,cy,4,low&&((vt*4|0)&1)?C.red:C.teal,true,.8);disc(cx,cy,2,C.white,true,.8);
  GG(low?'red':'core',cx,cy,cp,1,.8);
  if(coreFlash>0){GF('red',cx-6,cy,coreFlash*1.4,1.2,.8);coreFlash-=dt*1.6;}
  for(const dy of [-22,20])if(((vt*1.5|0)&1)||low)pe(T.CORE.x-10,T.CORE.y+dy-6,low?C.red:C.white);
  // pads
  for(const sl of st.slots){
    if(!sl.tower){const hot=(sel&&sel.k==='slot'&&sel.i===sl.i)||hover===sl.i;
      const can=!S||S.gold>=70,pl=.5+.5*Math.sin(vt*3.2+sl.i);for(const [dx,dy] of [[-6,-3],[6,-3],[-6,3],[6,3]])pe(sl.x+dx,sl.y+dy,hot?C.white:can&&pl>.35?C.teal:C.tealD);
      if(can&&mode==='play'){for(let i=-1;i<=1;i++){pe(sl.x+i,sl.y,pl>.5?C.white:C.teal);pe(sl.x,sl.y+i,pl>.5?C.white:C.teal);}}
      GG('tealS',sl.x,sl.y,hot?.8:can?.3+.3*pl:.12,1.3);}
    else{const t=sl.tower;draws.push({y:sl.y,k:0,o:t});GG('tealS',sl.x,sl.y-1,.4,1.1);
      if(t.units){ // rally beacon
        const on=sel&&sel.k==='slot'&&sel.i===sl.i;px(t.rx,t.ry,on?C.white:C.tealD);if(on)ring(t.rx,t.ry,4+((vt*6)%3),C.teal,true);
        for(const u of t.units)if(u.alive)draws.push({y:u.y,k:1,o:u});}}}
  for(const u of st.drops)draws.push({y:u.y,k:1,o:u});
  if(S&&S.hero.alive){draws.push({y:S.hero.y,k:2,o:S.hero});GG('tealS',S.hero.x,S.hero.y,.55,1.3);}
  for(const e of st.enemies){if(!e.fly)draws.push({y:e.y,k:3,o:e});GG(e.type==='boss'?'amberL':'amber',e.x,e.y,e.type==='boss'?.5:.3,e.def.r>6?1.3:1);}
  drawGlows(glowG);
  draws.sort((a,b)=>a.y-b.y);
  for(const d of draws){if(d.k===0)drawTower(d.o);else if(d.k===1)drawUnit(d.o,false);else if(d.k===2)drawHero(d.o,dt);else drawEnemy(d.o);}
  for(const e of st.enemies)if(e.fly)drawEnemy(e);
  // shells
  for(const s of st.shells){const q=s.t/s.T,x=s.x0+(s.x-s.x0)*q,gy=s.y0+12+(s.y-s.y0-12)*q,y=s.y0+(s.y-s.y0)*q-Math.sin(q*3.1416)*26;
    shadow(Math.round(x),Math.round(gy),1);pe(x-1,y-1,C.white,2,2);pe(x-(s.x-s.x0)*.02,y+1,C.teal);
    ring(s.x,s.y,s.r*(1-q*.5),q>.5&&((vt*20|0)&1)?C.teal:C.tealD,false,.72,4);}
  // effects
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;const q=f.t/f.T;if(q>=1){fx.splice(i,1);continue;}
    switch(f.k){
      case 'tracer':line(f.x0,f.y0,f.x1,f.y1,q<.5?C.white:C.teal,true,q<.5?0:2,f.t*90);break;
      case 'beam':{const col=q<.3?C.white:q<.65?C.teal:C.tealD;line(f.x0,f.y0,f.x1,f.y1,col,true,q<.65?0:2,vt*40);
        if(f.lv>0&&q<.5)line(f.x0,f.y0+1,f.x1,f.y1+1,C.teal,true);GF('white',f.x1,f.y1,(1-q)*.9,.7,1);break;}
      case 'ring':ring(f.x,f.y,f.r0+(f.r1-f.r0)*(1-(1-q)*(1-q)),q>.6?f.c2||f.col:f.col,f.em!==false,f.sq,q>.75?2:0);break;
      case 'disc':disc(Math.round(f.x),Math.round(f.y),f.r*(.6+q*.5),q<.4?C.white:f.col,true);break;
      case 'glow':GF(f.n,f.x,f.y,f.a*(1-q)*(1-q),f.s,f.q);break;
      case 'ghost':{if(GFX.bay((vt*60)|0,i)>q*.9){const sp=f.sp;lo.globalAlpha=1-q;lo.drawImage(f.face<0?sp.wf:sp.w_,f.x,f.y-q*4);lo.globalAlpha=1;}break;}
      case 'column':{const w=Math.max(1,Math.round(7*(1-q)));pe(f.x-(w>>1),0,q<.35?C.white:C.teal,w,f.y);
        if(w>2){pe(f.x-(w>>1)-1,0,C.tealD,1,f.y);pe(f.x+(w>>1)+1,0,C.tealD,1,f.y);}break;}
      case 'slash':{const n=7,a0=f.face>0?-1.2:Math.PI+1.2,dir=f.face>0?1:-1;for(let j=0;j<n;j++){const tq=j/(n-1);if(tq>q*1.6+.2||tq<q-.25)continue;
          const a=a0+dir*tq*2.4;pe(f.x+Math.cos(a)*f.r,f.y-(f.oy||6)+Math.sin(a)*f.r*.8,tq>.4?C.white:C.teal,f.big?2:1,1);}break;}
      case 'fall':{const yy=f.y-(1-q)*(1-q)*120;pe(f.x,yy-6,C.white,1,6);pe(f.x,yy-12,C.teal,1,6);break;}
    }}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;if(p.life<=0){parts.splice(i,1);continue;}
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.grav*dt;p.vx*=1-2.2*dt;if(!p.grav)p.vy*=1-2.2*dt;
    const q=p.life/p.max;if(q<.35&&((p.x+p.y+vt*30)|0)&1)continue;(p.emis?pe:px)(p.x,p.y,p.col,p.big?2:1,p.big?2:1);}
  drawGlows(glowF);
}
function composite(){
  const s=L.s,ox=shake>0?Math.round((Math.random()*2-1)*shake):0,oy=shake>0?Math.round((Math.random()*2-1)*shake):0;
  g.globalCompositeOperation='source-over';g.globalAlpha=1;g.imageSmoothingEnabled=false;
  if(ox||oy){g.fillStyle='#04070a';g.fillRect(0,0,gc.width,gc.height);}
  g.drawImage(loC,ox*s,oy*s,W*s,H*s);
  if(bloomOn){c0.clearRect(0,0,b0.width,b0.height);c0.drawImage(emC,0,0,b0.width,b0.height);
    c1.clearRect(0,0,b1.width,b1.height);c1.drawImage(b0,0,0,b1.width,b1.height);
    c2.clearRect(0,0,b2.width,b2.height);c2.drawImage(b1,0,0,b2.width,b2.height);
    g.imageSmoothingEnabled=true;g.globalCompositeOperation='lighter';
    g.globalAlpha=.55;g.drawImage(b1,ox*s,oy*s,W*s,H*s);g.globalAlpha=.5;g.drawImage(b2,ox*s,oy*s,W*s,H*s);
    g.globalAlpha=1;g.globalCompositeOperation='source-over';}
}

/* ---------- HUD (crisp, not pixel) ---------- */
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
function drawHud(dt){
  const {mx,my,mw,mh,k,vw,vh,hd}=L,cmp=app.classList.contains('compact');
  h.setTransform(hd,0,0,hd,0,0);h.clearRect(0,0,vw,vh);h.textBaseline='alphabetic';
  warn=Math.max(0,warn-dt*1.2);const wv=Math.min(1,warn+(S&&S.core<=6&&mode==='play'?.35+.2*Math.sin(now*6):0));
  hr=63+(255-63)*wv;hg=232+(74-232)*wv;hbv=208+(61-208)*wv;
  // frame
  h.strokeStyle=tc(.22);h.lineWidth=1;h.strokeRect(mx+.5,my+.5,mw-1,mh-1);brackets(mx+.5,my+.5,mw-1,mh-1,16,tc(.9),1.5);
  h.fillStyle=tc(.35);for(let x=25;x<W;x+=25){const l=x%100===0?6:3;h.fillRect(sx(x),my+mh-l,1,l);}
  if(wv>.01){const gr=h.createLinearGradient(0,my,0,my+mh);gr.addColorStop(0,rc(.28*wv));gr.addColorStop(.25,rc(0));gr.addColorStop(.75,rc(0));gr.addColorStop(1,rc(.28*wv));h.fillStyle=gr;h.fillRect(mx,my,mw,mh);}
  if(mode==='title'){hudBloom();return;}
  // world overlays
  for(const b of bars){const x=sx(b.x)-b.w*k/2,y=sy(b.y),w=b.w*k,hh=Math.max(2,k*.9);
    h.fillStyle='rgba(2,5,7,.8)';h.fillRect(x-1,y-1,w+2,hh+2);h.fillStyle=b.hit?wc(1):b.e?ac(.95):tc(.95);h.fillRect(x,y,w*b.f,hh);}
  if(S)for(const kx of S.strikes){const q=kx.t/T.CFG.strike.delay,r=T.CFG.strike.r*k*(1+q*.8),x=sx(kx.x),y=sy(kx.y);
    h.strokeStyle=wc(.9);h.lineWidth=1.5;h.beginPath();h.arc(x,y,r,0,6.283);h.stroke();brackets(x-r,y-r,r*2,r*2,8,tc(1),2);
    h.beginPath();h.moveTo(x-r-8,y);h.lineTo(x-r*.4,y);h.moveTo(x+r*.4,y);h.lineTo(x+r+8,y);h.moveTo(x,y-r-8);h.lineTo(x,y-r*.4);h.moveTo(x,y+r*.4);h.lineTo(x,y+r+8);h.stroke();}
  let ringT=null;
  if(sel&&sel.k==='slot'&&S){const sl=S.slots[sel.i],t=sl.tower,x=sx(sl.x),y=sy(sl.y-(t?8:0)),bw=(t?26:24)*k,bh=(t?32:16)*k,pu=1+Math.sin(now*5)*.04;
    brackets(x-bw*pu/2,y-bh*pu/2,bw*pu,bh*pu,6,wc(.95),1.5);
    if(t)ringT={x:sl.x,y:sl.y,r:T.TOWERS[t.type].range[t.lv],c:tc(.75)};
    else if(preview)ringT={x:sl.x,y:sl.y,r:T.TOWERS[preview].range[0],c:tc(.6)};
    const pr=$('panel').getBoundingClientRect(),ar=app.getBoundingClientRect();
    if(!$('panel').hidden&&pr.width){const left=pr.left-ar.left>x;leader(x+(left?bw/2:-bw/2),y,left?pr.left-ar.left:pr.right-ar.left,pr.top-ar.top+14,tc(.8));}}
  if(ringT){const x=sx(ringT.x),y=sy(ringT.y),r=ringT.r*k;h.strokeStyle=ringT.c;h.lineWidth=1;h.setLineDash([2,5]);h.lineDashOffset=-now*8;h.beginPath();h.arc(x,y,r,0,6.283);h.stroke();h.setLineDash([]);
    h.fillStyle=tc(.06);h.beginPath();h.arc(x,y,r,0,6.283);h.fill();
    for(let i=0;i<12;i++){const a=i/12*6.283;h.fillStyle=tc(.9);h.fillRect(x+Math.cos(a)*r-1,y+Math.sin(a)*r-1,2,2);}}
  if(S&&sel&&sel.k==='hero'){const u=S.hero,x=sx(u.x),y=sy(u.y-16),r=21*k,pu=1+Math.sin(now*5)*.04;brackets(x-13*k*pu,y-r*pu,26*k*pu,r*2*pu,6,wc(.95),1.5);
    txt('FRAME',x,y-r-6,11,wc(.9),'center',FL,1.5);}
  if(S&&S.hero.alive&&S.hero.moving){const u=S.hero,x=sx(u.hx),y=sy(u.hy);h.strokeStyle=tc(.8);h.lineWidth=1;h.setLineDash([3,4]);h.beginPath();h.moveTo(sx(u.x),sy(u.y-4));h.lineTo(x,y);h.stroke();h.setLineDash([]);brackets(x-5,y-5,10,10,3,wc(.9),1.5);}
  if(aim==='rally'&&sel&&S){const t=S.slots[sel.i].tower;if(t){const x=sx(t.x),y=sy(t.y),r=T.TOWERS.bay.range[t.lv]*k;h.strokeStyle=wc(.8);h.setLineDash([6,4]);h.beginPath();h.arc(x,y,r,0,6.283);h.stroke();h.setLineDash([]);}}
  // incoming lane markers
  if(S&&S.wave<T.WAVES.length&&!S.queue.length&&mode==='play'){const nx=T.WAVES[S.wave],ps={};for(const q of nx)ps[q[4]]=1;const bl=.55+.45*Math.sin(now*4);
    if(ps.A)chev(mx+12,sy(70),1,0,'WEST',bl);if(ps.B)chev(sx(160),my+mh-14,0,-1,'SOUTH',bl);if(ps.C)chev(mx+12,sy(26),1,0,'AIR',bl);}
  // popups
  for(let i=pops.length-1;i>=0;i--){const p=pops[i];p.t+=dt;if(p.t>1.2){pops.splice(i,1);continue;}txt(p.s,sx(p.x),sy(p.y)-p.t*22,13,p.c(Math.min(1,(1.2-p.t)*3)),'center',FN);}
  // comm marks
  if(comms.cur&&comms.cur.mark&&comms.cur.mark.el){const m=comms.cur.mark,r=$(m.el).getBoundingClientRect(),ar=app.getBoundingClientRect(),x=r.left-ar.left-4,y=r.top-ar.top-4,pu=Math.sin(now*6)*2;
    brackets(x-pu,y-pu,r.width+8+pu*2,r.height+8+pu*2,9,wc(.95),2);const lx=x<vw/2?x+r.width+60:x-52,ly=y-18;leader(x<vw/2?x+r.width+8:x,y,lx,ly,tc(.95));txt(m.label,lx+(x<vw/2?6:-6),ly+4,12,wc(.95),x<vw/2?'left':'right',FL,1);}
  else if(comms.cur&&comms.cur.mark){const m=comms.cur.mark,pt=typeof m.at==='function'?m.at():m.at;if(pt){const x=sx(pt.x),y=sy(pt.y),r=(m.r||10)*k,col=m.enemy?ac(.95):tc(.95);
    brackets(x-r,y-r,r*2,r*2,5,col,1.5);const lx=Math.min(mx+mw-120,Math.max(mx+90,x+(x>mx+mw*.6?-70:70))),ly=y-r-22;leader(x+(lx>x?r:-r),y-r,lx,ly,col);
    txt(m.label,lx+(lx>x?6:-6),ly+4,12,wc(.95),lx>x?'left':'right',FL,1);}}
  // top bar
  const bh=cmp?34:42,gy=my<bh-8?0:my,y0=Math.min(my,gy);
  const gr=h.createLinearGradient(0,y0,0,y0+bh+14);gr.addColorStop(0,'rgba(3,7,10,.86)');gr.addColorStop(.7,'rgba(3,7,10,.55)');gr.addColorStop(1,'rgba(3,7,10,0)');h.fillStyle=gr;h.fillRect(mx,y0,mw,bh+14);
  if(S){const by=y0+(cmp?22:27),big=cmp?17:20;
    // core
    let x=mx+14;txt('CORE',x,by,11,tc(.85),'left',FL,1.5);x+=44;
    const n=T.CFG.core,sw=cmp?5:6,sh2=cmp?10:12;for(let i=0;i<n;i++){h.fillStyle=i<S.core?(S.core<=6?rc(.95):tc(.95)):tc(.16);h.fillRect(x+i*(sw+2),by-sh2+1,sw,sh2);}
    x+=n*(sw+2)+6;txt(String(S.core).padStart(2,'0'),x,by,big,wc(.95),'left',FN);
    // wave
    const cxm=mx+mw/2;txt('WAVE',cxm-34,by,11,tc(.85),'right',FL,1.5);txt(String(Math.max(1,S.wave)).padStart(2,'0'),cxm-28,by,big,wc(.95),'left',FN);txt('/ '+T.WAVES.length,cxm-28+big*1.25,by,12,tc(.8),'left',FN);
    if(S.timer>0){const q=S.timer/T.CFG.waveGap;h.fillStyle=tc(.2);h.fillRect(cxm-60,by+6,120,2);h.fillStyle=ac(.95);h.fillRect(cxm-60,by+6,120*q,2);}
    else if(S.queue.length){const tot=T.WAVES[S.wave-1].reduce((a,q)=>a+q[1],0);h.fillStyle=tc(.2);h.fillRect(cxm-60,by+6,120,2);h.fillStyle=tc(.9);h.fillRect(cxm-60,by+6,120*(1-S.queue.length/tot),2);}
    // credits
    const rx=mx+mw-(L.mx>=100?14:cmp?100:112);txt(String(S.gold),rx,by,big,wc(.95),'right',FN);txt('CR',rx-String(S.gold).length*big*.56-8,by,11,tc(.85),'right',FL,1.5);
  }
  // banner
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

/* ---------- sim events -> fx / sound / comms ---------- */
const AD=['#ffb347','#ffe9bd','#b8621c'];
function pop(s,x,y,c){pops.push({s,x,y,c:c||wc,t:0});}
function onEvents(){
  for(const e of S.ev){switch(e.k){
    case 'pulse':{const c=Math.cos(e.ang),s=Math.sin(e.ang);fx.push({k:'tracer',t:0,T:.07,x0:e.x+c*8,y0:e.y-13+s*8,x1:e.tx,y1:e.ty-3});part(e.tx,e.ty-3,(Math.random()-.5)*30,-20-Math.random()*20,.2,C.white,true,90);A.sfx('pulse');break;}
    case 'lance':fx.push({k:'beam',t:0,T:.24,x0:e.x,y0:e.y-13-e.lv*2,x1:e.tx,y1:e.ty-3,lv:e.lv});fx.push({k:'ring',t:0,T:.22,x:e.tx,y:e.ty-2,r0:1,r1:6+e.lv*2,col:C.white,c2:C.teal});burst(e.tx,e.ty-3,4+e.lv*2,34,C.teal,.3,true);A.sfx('lance');break;
    case 'mortar':for(let i=0;i<4;i++)part(e.x+(Math.random()-.5)*4,e.y-20,(Math.random()-.5)*10,-14-Math.random()*10,.6,'#3a4856',false);A.sfx('mortar');break;
    case 'boom':fx.push({k:'disc',t:0,T:.1,x:e.x,y:e.y,r:e.r*.45,col:C.teal});fx.push({k:'ring',t:0,T:.32,x:e.x,y:e.y,r0:e.r*.3,r1:e.r,col:C.white,c2:C.teal});
      fx.push({k:'glow',t:0,T:.35,n:'boom',x:e.x,y:e.y,a:1,s:e.r/18});burst(e.x,e.y,10,60,C.white,.35,true);burst(e.x,e.y-1,7,26,'#35424f',.8,false,22);
      if(e.emp)fx.push({k:'ring',t:0,T:.5,x:e.x,y:e.y,r0:e.r*.5,r1:e.r*1.25,col:C.teal,c2:C.tealD});shake=Math.max(shake,1.2);A.sfx('boom');break;
    case 'kill':{const sp=SP.en[e.type][0],boss=e.type==='boss',big=boss||e.type==='carrier';fx.push({k:'ghost',t:0,T:.28,sp,x:Math.round(e.x-sp.w/2),y:Math.round(e.y-sp.h+3)-(e.fly?9:0),face:1});
      burst(e.x,e.y-3-(e.fly?9:0),boss?46:big?16:6,boss?80:big?55:40,AD[0],boss?.9:.4,true);burst(e.x,e.y-3,boss?20:3,30,AD[1],.3,true);
      fx.push({k:'glow',t:0,T:boss?.8:.25,n:'amberL',x:e.x,y:e.y,a:boss?1.2:.7,s:boss?2.2:big?1.2:.6});
      if(big){fx.push({k:'ring',t:0,T:boss?.7:.4,x:e.x,y:e.y,r0:3,r1:boss?40:16,col:AD[1],c2:AD[0]});shake=Math.max(shake,boss?5:2);}A.sfx(big?'bigkill':'kill');
      if(boss)say('bossdown','攻城機、沈黙。残りを片づけてください。');break;}
    case 'leak':coreFlash=1;warn=1;shake=Math.max(shake,3);pop('-'+e.n,T.CORE.x-8,T.CORE.y-22,rc);A.sfx('leak');
      say('leak1','コアに侵入されました。耐久が減っています。',{at:{x:T.CORE.x+8,y:T.CORE.y},r:20,label:'CORE'});if(S.core<=6)say('low','コア、危険域。次に抜かれたら保ちません。');break;
    case 'melee':if(e.hero){fx.push({k:'slash',t:0,T:.16,x:e.ux+e.face*3,y:e.uy,r:13,oy:19,face:e.face,big:1});A.sfx('slash');}else A.sfx('hit');part(e.x,e.y-3,(Math.random()-.5)*30,-24,.18,C.white,true,80);break;
    case 'sweep':fx.push({k:'slash',t:0,T:.26,x:e.x,y:e.y,r:17,oy:17,face:1,big:1});fx.push({k:'slash',t:0,T:.26,x:e.x,y:e.y,r:17,oy:17,face:-1,big:1});fx.push({k:'ring',t:0,T:.3,x:e.x,y:e.y,r0:4,r1:e.r+2,col:C.white,c2:C.teal});fx.push({k:'glow',t:0,T:.3,n:'white',x:e.x,y:e.y-3,a:.9,s:1.2});A.sfx('sweep');break;
    case 'ehit':part(e.x,e.y-4,(Math.random()-.5)*26,-22,.2,AD[0],true,80);A.sfx('ehit');break;
    case 'unitdown':burst(e.x,e.y-4,e.hero?18:7,40,C.teal,.45,true);if(e.hero){shake=Math.max(shake,2);warn=Math.max(warn,.6);say('herodown'+S.wave,'フレーム、戦闘不能。コアの前に復帰するまで'+T.CFG.hero.respawn+'秒。');}A.sfx('down');break;
    case 'respawn':fx.push({k:'ring',t:0,T:.4,x:e.x,y:e.y,r0:8,r1:2,col:C.teal});break;
    case 'build':fx.push({k:'ring',t:0,T:.4,x:e.x,y:e.y,r0:2,r1:16,col:C.white,c2:C.teal});fx.push({k:'glow',t:0,T:.4,n:'teal',x:e.x,y:e.y-6,a:.9});for(let i=0;i<8;i++)part(e.x-8+i*2.2,e.y+2,0,-26-Math.random()*20,.5,C.teal,true);A.sfx('build');break;
    case 'upgrade':fx.push({k:'ring',t:0,T:.45,x:e.x,y:e.y-8,r0:14,r1:3,col:C.teal,c2:C.white,sq:1});fx.push({k:'glow',t:0,T:.5,n:'white',x:e.x,y:e.y-10,a:1,s:1.3});for(let i=0;i<12;i++)part(e.x-9+Math.random()*18,e.y+2,0,-30-Math.random()*26,.6,i&1?C.white:C.teal,true);A.sfx('upgrade');break;
    case 'sell':burst(e.x,e.y-6,10,30,'#4f6375',.5,false,20);pop('+'+e.g,e.x,e.y-14);A.sfx('sell');break;
    case 'rally':fx.push({k:'ring',t:0,T:.35,x:e.x,y:e.y,r0:9,r1:2,col:C.white});A.sfx('select');break;
    case 'heromove':A.sfx('select');break;
    case 'strikeMark':A.sfx('charge');break;
    case 'strike':fx.push({k:'column',t:0,T:.4,x:Math.round(e.x),y:Math.round(e.y)});fx.push({k:'disc',t:0,T:.14,x:e.x,y:e.y,r:e.r*.6,col:C.teal});
      fx.push({k:'ring',t:0,T:.5,x:e.x,y:e.y,r0:6,r1:e.r*1.3,col:C.white,c2:C.teal});fx.push({k:'ring',t:0,T:.7,x:e.x,y:e.y,r0:4,r1:e.r*1.9,col:C.teal,c2:C.tealD});
      fx.push({k:'glow',t:0,T:.7,n:'boom',x:e.x,y:e.y,a:1.6,s:2.4});burst(e.x,e.y,34,95,C.white,.6,true);burst(e.x,e.y,14,36,'#35424f',1,false,26);shake=Math.max(shake,5);A.sfx('strike');break;
    case 'drop':for(let i=0;i<2;i++)fx.push({k:'fall',t:-i*.06,T:.3,x:Math.round(e.x+(i?5:-5)),y:e.y+(i?3:-3)});fx.push({k:'ring',t:-.25,T:.6,x:e.x,y:e.y,r0:2,r1:14,col:C.white,c2:C.teal});A.sfx('drop');break;
    case 'recall':burst(e.x,e.y-4,5,20,C.tealD,.4,true,30);break;
    case 'bonus':pop('+'+e.g+' CR',W/2,34);break;
    case 'wave':onWave(e.n);break;
    case 'spawn':if(e.type==='armored')say('arm','装甲型を確認。機銃と迫撃は通りにくい。ランス砲なら貫通します。',{at:()=>findE('armored'),r:9,label:'ARMORED',enemy:1});
      else if(e.type==='carrier')say('car','キャリアです。撃破すると中からランナーが出ます。',{at:()=>findE('carrier'),r:11,label:'CARRIER',enemy:1});
      else if(e.type==='boss'){say('boss','攻城機が来ます。コアに取りつかれたら10持っていかれる。足止めを。',{at:()=>findE('boss'),r:15,label:'SIEGE UNIT',enemy:1});warn=1;}break;
    case 'win':endGame(true);break;case 'lose':endGame(false);break;
  }}
  S.ev.length=0;
}
function findE(t){if(!S)return null;for(const e of S.enemies)if(e.type===t)return {x:e.x,y:e.y-4};return null;}
function onWave(n){banner={t:0,s:'WAVE '+String(n).padStart(2,'0'),sub:n===T.WAVES.length?'FINAL — 攻城機接近':'敵群接近',red:n===T.WAVES.length};A.sfx('wave');A.music(n===T.WAVES.length?2:1);
  if(n===1)say('w1','敵は西ゲートから道なりにコアへ。建てた砲塔をタップすると、強化と売却ができます。');
  if(n===2)say('w2','左下の FRAME を押してから、マップの行き先をタップ。フレームが移動して、近くの敵を斬って足止めします。',{el:'bHero',label:'FRAME'});
  if(n===3)say('w3','右下の STRIKE を押してから、敵の固まりをタップ。軌道砲撃が落ちます。隣の SQUAD は、道の上に増援を降ろします。',{el:'bStrike',label:'STRIKE'});
  if(n===5){say('w5a','空中目標、北西から。迫撃砲と警備機は届きません。',{at:()=>findE('flyer'),r:8,label:'AIR',enemy:1});say('w5b','南ゲートが開きました。そちらからも来ます。',{at:{x:160,y:196},r:13,label:'SOUTH GATE',enemy:1});}
  updateUi(true);}

/* ---------- DOM ui ---------- */
const panel=$('panel');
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
function placePanel(){if(panel.hidden||!S||!sel||sel.k!=='slot')return;const sl=S.slots[sel.i],x=sx(sl.x),y=sy(sl.y),pw=panel.offsetWidth,ph=panel.offsetHeight,gap=26*L.k*.5+22;
  let left=x+gap;if(left+pw>L.vw-6)left=x-gap-pw;left=Math.max(6,Math.min(L.vw-pw-6,left));
  let top=Math.max(Math.max(L.my,0)+52,Math.min(L.vh-ph-6,y-ph*.4));
  if(L.mx>=100){left=L.vw-pw-6;top=Math.max(44,Math.min(46,L.vh-ph-72));}panel.style.left=left+'px';panel.style.top=top+'px';}
function setAim(a){aim=a;if(a&&a!=='rally')sel=null;showPanel(true);updateUi(true);}
let uiKey='';
function updateUi(force){
  if(!S)return;const cc=T.canCall(S)&&mode==='play',bonus=T.callBonus(S);
  const hk=mode!=='play'?null:hintMsg?'msg':aim||(sel&&sel.k==='hero'?'hero':null);
  const key=[cc,S.wave,bonus,speed,aim,sel&&sel.k,hk,hintMsg&&hintMsg.s,Math.ceil(S.strikeCd),Math.ceil(S.dropCd),S.hero.alive?Math.ceil(S.hero.hp/26):-Math.ceil(S.hero.resp)].join();
  if(key===uiKey&&!force)return;uiKey=key;
  const hint=$('hint');hint.hidden=!hk;hint.classList.toggle('warn',hk==='msg');if(hk){$('hintT').innerHTML=hk==='msg'?hintMsg.s:HINT[hk];$('hintX').hidden=hk==='msg';}
  const cb=$('call');cb.hidden=!cc;if(cc)cb.innerHTML=S.wave===0?'<b>▶ 第1波を開始</b>':`<b>次の波を呼ぶ</b><span>+${bonus} CR</span>`;
  $('speed').textContent='×'+speed;
  const cd=(el,v,max)=>{el.style.setProperty('--cd',v>0?(v/max*100)+'%':'0%');el.classList.toggle('ready',v<=0&&S.wave>0);el.classList.toggle('cool',v>0);el.querySelector('.n').textContent=v>0?Math.ceil(v):'';};
  cd($('bStrike'),S.strikeCd,T.CFG.strike.cd);cd($('bDrop'),S.dropCd,T.CFG.drop.cd);
  $('bStrike').classList.toggle('on',aim==='strike');$('bDrop').classList.toggle('on',aim==='drop');
  const hb2=$('bHero');hb2.classList.toggle('on',!!(sel&&sel.k==='hero'));hb2.classList.toggle('dead',!S.hero.alive);
  hb2.querySelector('.n').textContent=S.hero.alive?'':Math.ceil(S.hero.resp);hb2.style.setProperty('--hp',S.hero.alive?(S.hero.hp/S.hero.max*100)+'%':'0%');
}
function openMenu(){if(mode!=='play')return;mode='paused';$('menu').hidden=false;}
function closeMenu(){if(mode!=='paused')return;mode='play';$('menu').hidden=true;}
function startGame(){S=T.newGame((Math.random()*1e9)|0);mode='play';speed=1;sel=null;aim=null;fx.length=parts.length=pops.length=0;comms.q.length=0;comms.cur=null;comms.seen={};banner=null;warn=0;shake=0;
  for(const id of ['title','menu','result','help'])$(id).hidden=true;$('ui').hidden=false;hintMsg=null;A.init();A.music(0);uiKey='';panelKey='';updateUi(true);showPanel();
  say('intro','角が光っている台座をタップして、砲塔を選んで建設。準備ができたら「第1波を開始」を押してください。');}
function toTitle(){mode='title';S=null;sel=null;aim=null;for(const id of ['menu','result'])$(id).hidden=true;$('ui').hidden=true;$('hint').hidden=true;panel.hidden=true;$('title').hidden=false;A.music(0);
  $('best').textContent=save.best?'最高評価 '+'★'.repeat(save.best)+'☆'.repeat(3-save.best):'';}
function endGame(win){mode='over';const stars=win?(S.core>=18?3:S.core>=10?2:1):0;if(stars>save.best){save.best=stars;persist();}
  $('resT').textContent=win?'DEFENSE COMPLETE':'CORE LOST';$('resS').textContent=win?'全10波を撃退':'第'+S.wave+'波で防衛線が破られた';$('result').classList.toggle('lose',!win);
  $('resStars').textContent=win?'★'.repeat(stars)+'☆'.repeat(3-stars):'';
  $('resB').innerHTML=`<div><span>コア残り</span>${S.core} / ${T.CFG.core}</div><div><span>撃破</span>${S.kills}</div><div><span>侵入</span>${S.leaks}</div><div><span>時間</span>${Math.floor(S.t/60)}:${String(Math.floor(S.t%60)).padStart(2,'0')}</div>`;
  sel=null;aim=null;panel.hidden=true;$('hint').hidden=true;setTimeout(()=>{$('result').hidden=false;},win?1400:900);A.music(0);A.sfx(win?'win':'lose');
  if(win)say('win','全波撃退。コアは無事です。お疲れさまでした。');}

/* ---------- input ---------- */
function mapPt(ev){const r=app.getBoundingClientRect();return {x:(ev.clientX-r.left-L.mx)/L.k,y:(ev.clientY-r.top-L.my)/L.k};}
function slotAt(p){if(!S)return -1;let best=-1,bd=1e9;for(const sl of S.slots){const dx=Math.abs(p.x-sl.x),dy=p.y-(sl.y-(sl.tower?7:0)),lim=sl.tower?15:9;
  if(dx<=13&&Math.abs(dy)<=lim){const d=dx+Math.abs(dy);if(d<bd){bd=d;best=sl.i;}}}return best;}
app.addEventListener('pointerdown',ev=>{
  A.init();if(mode!=='play'||!S)return;if(ev.target.closest('button,#panel,.ov,input'))return;
  if(ev.button===2){cancel();return;}
  const p=mapPt(ev),inside=p.x>=0&&p.y>=0&&p.x<=W&&p.y<=H;
  if(!inside){cancel();return;}
  if(aim==='strike'){if(T.castStrike(S,p.x,p.y))setAim(null);return;}
  if(aim==='drop'){if(T.castDrop(S,p.x,p.y))setAim(null);else{A.sfx('deny');pop('道の上へ',p.x,p.y-6,rc);}return;}
  if(aim==='rally'){if(sel&&T.setRally(S,sel.i,p.x,p.y)){aim=null;showPanel(true);updateUi(true);}else{A.sfx('deny');pop('範囲外',p.x,p.y-6,rc);}return;}
  const hu=S.hero;
  if(hu.alive&&Math.abs(p.x-hu.x)<=9&&p.y>=hu.y-34&&p.y<=hu.y+5&&!(sel&&sel.k==='hero')){sel={k:'hero'};A.sfx('select');showPanel();updateUi(true);return;}
  const si=slotAt(p);
  if(si>=0){sel={k:'slot',i:si};preview=null;A.sfx('select');showPanel(true);updateUi(true);return;}
  if(sel&&sel.k==='hero'&&hu.alive){T.heroMove(S,p.x,p.y);sel=null;updateUi(true);return;}
  sel=null;showPanel();updateUi(true);
});
app.addEventListener('pointermove',ev=>{if(ev.pointerType!=='mouse'||mode!=='play'){hover=-1;return;}hover=ev.target.closest('button,#panel')?-1:slotAt(mapPt(ev));app.style.cursor=aim?'crosshair':hover>=0?'pointer':'';});
app.addEventListener('contextmenu',ev=>ev.preventDefault());
function cancel(){if(aim){setAim(null);return;}sel=null;showPanel();updateUi(true);}
function toggleSpeed(){speed=speed===1?2:1;updateUi(true);A.sfx('select');}
function heroBtn(){if(!S)return;if(!S.hero.alive){A.sfx('deny');flash('フレームは復帰中。あと '+Math.ceil(S.hero.resp)+' 秒');return;}if(aim)setAim(null);sel=sel&&sel.k==='hero'?null:{k:'hero'};A.sfx('select');showPanel();updateUi(true);}
function skillBtn(k){if(!S)return;if(S.wave===0){A.sfx('deny');flash('第1波を始めると使えます');return;}const cdv=k==='strike'?S.strikeCd:S.dropCd;if(cdv>0){A.sfx('deny');flash('再使用まであと '+Math.ceil(cdv)+' 秒');return;}setAim(aim===k?null:k);A.sfx('select');}
function callWave(){if(S&&T.startWave(S)){updateUi(true);}}
$('bHero').addEventListener('click',heroBtn);$('bStrike').addEventListener('click',()=>skillBtn('strike'));$('bDrop').addEventListener('click',()=>skillBtn('drop'));
$('call').addEventListener('click',callWave);$('speed').addEventListener('click',toggleSpeed);$('pause').addEventListener('click',openMenu);
$('hintX').addEventListener('click',cancel);
function openHelp(){$('help').hidden=false;}function closeHelp(){$('help').hidden=true;}
$('helpBtn').addEventListener('click',openHelp);$('helpBtn2').addEventListener('click',openHelp);$('helpX').addEventListener('click',closeHelp);$('start').addEventListener('click',startGame);$('resume').addEventListener('click',closeMenu);
$('restart').addEventListener('click',startGame);$('again').addEventListener('click',startGame);$('toTitle').addEventListener('click',toTitle);$('toTitle2').addEventListener('click',toTitle);
$('rotOk').addEventListener('click',()=>{rotDismissed=true;$('rot').hidden=true;});
$('fxBloom').addEventListener('change',ev=>{bloomOn=ev.target.checked;});$('fxFps').addEventListener('change',ev=>{showFps=ev.target.checked;});
for(const [id,k] of [['vBgm','bgm'],['vSe','se']]){const el=$(id);el.value=save[k];el.addEventListener('input',()=>{save[k]=+el.value;A.setVol(save.bgm,save.se);persist();});}
A.setVol(save.bgm,save.se);
window.addEventListener('keydown',ev=>{if(ev.repeat)return;const k=ev.key.toLowerCase();
  if(!$('help').hidden){if(k==='escape')closeHelp();return;}
  if(mode==='title'){if(k==='enter'||k===' ')startGame();return;}
  if(k==='escape'){if(mode==='paused')closeMenu();else if(aim||sel)cancel();else openMenu();return;}
  if(k==='p'||k===' '){ev.preventDefault();mode==='paused'?closeMenu():openMenu();return;}
  if(mode!=='play')return;
  if(k==='f')toggleSpeed();else if(k==='q')skillBtn('strike');else if(k==='w')skillBtn('drop');else if(k==='e')heroBtn();else if(k==='n'||k==='enter')callWave();
  else if(sel&&sel.k==='slot'){const sl=S.slots[sel.i];if(!sl.tower&&'1234'.includes(k)){if(!T.build(S,sel.i,T.TOWER_ORDER[+k-1]))A.sfx('deny');else sel=null;showPanel(true);}
    else if(sl.tower&&k==='u'){if(!T.upgrade(S,sel.i))A.sfx('deny');showPanel(true);}}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')openMenu();});

/* ---------- loop ---------- */
let last=0,acc=0,idleSkip=0;
function frame(ts){
  requestAnimationFrame(frame);
  if(!SP||!L.vw){if(!layout())return;}
  let dt=Math.min(.05,(ts-last)/1000||0);last=ts;now=ts/1000;
  fpsN++;fpsT+=dt;if(fpsT>=.5){fps=Math.round(fpsN/fpsT);fpsN=0;fpsT=0;}
  if(mode==='paused'||(mode==='over'&&!$('result').hidden)){if((idleSkip++)%6)return;dt=0;}
  else if(mode==='title'&&(idleSkip++)%2)return;
  const sdt=mode==='play'||mode==='over'?dt*(mode==='play'?speed:1):mode==='title'?dt*2:0;
  vt+=sdt;
  if(mode==='play'&&S){acc+=dt*speed;let n=0;while(acc>=1/60&&n++<6){T.step(S,1/60);acc-=1/60;if(S.ev.length)onEvents();if(mode!=='play')break;}if(n>=6)acc=0;}
  if(shake>0)shake=Math.max(0,shake-dt*14);
  drawWorld(sdt);composite();drawHud(dt);
  if(mode==='play'){updateUi();showPanel();}
}
function fillIcons(){for(const el of document.querySelectorAll('[data-ic]')){const [k,id]=el.dataset.ic.split(':');if(k==='hero'){el.appendChild(HERO.icon(el.closest('#bHero')?1:2));continue;}const sp=k==='tw'?SP.tw[id][0]:SP.en[id][0];el.appendChild(icon(sp,id==='boss'?1.2:1.5));}}
function boot(){SP=GFX.build();initLights();fillIcons();layout();toTitle();$('ver').textContent=VER;requestAnimationFrame(frame);}
if(window.ResizeObserver)new ResizeObserver(()=>layout()).observe(app);window.addEventListener('resize',layout);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{comms.cur&&(comms.cur.lines=null);});
boot();
/* debug hook */
window.__game={get S(){return S;},get L(){return L;},get mode(){return mode;},start:startGame,T,
  fast(n){for(let i=0;i<n&&S&&!S.over;i++){T.step(S,1/60);if(S.ev.length)onEvents();}vt+=n/60;},
  sel(i){sel=i==null?null:i==='hero'?{k:'hero'}:{k:'slot',i};showPanel(true);updateUi(true);},setAim,pt:(x,y)=>({x:sx(x),y:sy(y)}),fx,parts,layout,speed:v=>{speed=v;}};
})();
