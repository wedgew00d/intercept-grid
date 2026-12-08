/* code-drawn pixel art: terrain bake, sprites, stepped glows */
(function(G){
'use strict';
const T=G.TD,W=T.W,H=T.H;
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function h2(x,y){let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
  const a=h2(xi,yi),b=h2(xi+1,yi),c=h2(xi,yi+1),d=h2(xi+1,yi+1);return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy;}
function fbm(x,y){return vn(x,y)*.6+vn(x*2.1+7,y*2.1+3)*.28+vn(x*4.3+1,y*4.3+9)*.12;}
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function bay(x,y){return (BAYER[(y&3)*4+(x&3)]+.5)/16;}
function rgb(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}
const C={teal:'#3fe8d0',tealD:'#1c7f78',tealDD:'#12403f',white:'#eafffb',amber:'#ffb347',amberD:'#b8621c',hot:'#ffe9bd',red:'#ff4a3d',
  m0:'#0b1118',m1:'#1e2833',m2:'#33414f',m3:'#4f6375',m4:'#8ea5b6',m5:'#c5d5df',
  e0:'#08090c',e1:'#1b1c23',e2:'#30323c',e3:'#51545f',e4:'#7d818d',ol:'#04070a'};
G.COL=C;

/* ---------- terrain ---------- */
function bakeTerrain(){
  const c=cv(W,H),g=c.getContext('2d'),im=g.createImageData(W,H),b=im.data;
  const dist=new Float32Array(W*H).fill(99),along=new Float32Array(W*H),shade=new Float32Array(W*H).fill(1);
  for(const k of ['A','B']){const p=T.PATHS[k];
    for(let i=0;i<=p.len;i++){const cx=p.xs[i],cy=p.ys[i];
      for(let y=Math.max(0,(cy-13)|0);y<=Math.min(H-1,(cy+13)|0);y++)for(let x=Math.max(0,(cx-13)|0);x<=Math.min(W-1,(cx+13)|0);x++){
        const d=Math.hypot(x-cx,y-cy),ix=y*W+x;if(d<dist[ix]){dist[ix]=d;along[ix]=i;}}}}
  const GA=['#0c131b','#101923','#15202c','#1a2836'].map(rgb),GB=['#111418','#161b20','#1c2229','#232a33'].map(rgb);
  const RD=['#18202a','#1c2530','#202b37'].map(rgb);
  const set=(x,y,col)=>{if(x<0||y<0||x>=W||y>=H)return;const i=(y*W+x)*4;b[i]=col[0];b[i+1]=col[1];b[i+2]=col[2];b[i+3]=255;};
  const setH=(x,y,h)=>set(x,y,rgb(h));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const ix=y*W+x,d=dist[ix];
    const n=fbm(x/34,y/34),reg=fbm(x/90+40,y/90+12);
    let lv=Math.floor((n+(bay(x,y)-.5)*.08)*5.2-.6);lv=Math.max(0,Math.min(3,lv));
    let col=(reg+(bay(x,y)-.5)*.1>.53?GB:GA)[lv];
    const sp=h2(x*3+1,y*7+5);
    if(sp<.012)col=rgb('#1d2b38');else if(sp>.99)col=rgb('#070b10');
    if(d<11){
      if(d<7.6){const rn=vn(x/5+3,y/5+8);col=RD[rn<.35?0:rn<.75?1:2];
        if(Math.abs(d-3.6)<.7&&h2(x,y)<.6)col=RD[0];
        if(d<.9&&(along[ix]%12)<6)col=rgb('#2d3d4d');
        if(h2(x*5,y*3)<.01)col=rgb('#0f151c');}
      else if(d<8.7)col=rgb(h2(x,y)<.12?'#233242':'#34485b');
      else if(d-8.7<bay(x,y)*2.4)col=rgb('#070b10');
    }
    set(x,y,col);
  }
  const sh=(x,y,a)=>{if(x<0||y<0||x>=W||y>=H)return;const i=y*W+x;shade[i]=Math.min(shade[i],a);};
  const free=(x,y,r)=>{if(x<2||y<2||x>W-3||y>H-3)return false;if(dist[(y|0)*W+(x|0)]<r)return false;
    for(const s of T.SLOT_POS)if(Math.hypot(s[0]-x,s[1]-y)<r+6)return false;
    if(x>346&&y>92&&y<150)return false;return true;};
  const items=[];
  // craters
  for(let i=0;i<9;i++){const x=10+h2(i,91)*380|0,y=10+h2(i,37)*190|0,r=4+h2(i,5)*5|0;if(free(x,y,r+12))items.push({y,f(){
    for(let yy=-r;yy<=r;yy++)for(let xx=-r-2;xx<=r+2;xx++){const q=Math.hypot(xx/1.35,yy)/r;if(q>1.08)continue;
      if(q>.8){setH(x+xx,y+yy,(xx+yy*1.4)>0?'#22303d':'#06090d');}else if(q>.55||bay(x+xx,y+yy)<.4)setH(x+xx,y+yy,(xx+yy)<0?'#070b10':'#0b1118');}}});}
  // rocks
  for(let i=0;i<110;i++){const x=4+h2(i,11)*392|0,y=4+h2(i,23)*200|0,r=1.4+h2(i,7)*3.2;if(!free(x,y,r+12.5))continue;items.push({y:y+r,f(){
    const rx=r*1.25,ry=r*.8;
    for(let yy=-ry-1;yy<=ry+1;yy++)for(let xx=-rx-1;xx<=rx+1;xx++){const q=(xx/rx)**2+(yy/ry)**2+(h2(x+xx,y+yy)-.5)*.3;if(q>1)continue;
      const l=(-xx/rx-yy/ry)*.5;setH(Math.round(x+xx),Math.round(y+yy),l>.35?'#3a4959':l>-.1?'#263341':'#141c25');}
    for(let xx=-rx;xx<=rx+2;xx++)for(let k=0;k<2;k++)sh(Math.round(x+xx+1),Math.round(y+ry+k),.6);}});}
  const box=(x,y,w,h,d,top,front,stripe)=>items.push({y:y+h+d,f(){
    for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)setH(x+xx,y+yy,(xx%3===2)?top[1]:top[0]);
    for(let xx=0;xx<w;xx++)setH(x+xx,y,top[2]);
    for(let yy=0;yy<d;yy++)for(let xx=0;xx<w;xx++)setH(x+xx,y+h+yy,front);
    if(stripe)for(let xx=1;xx<w-1;xx++)setH(x+xx,y+h+1,stripe);
    for(let yy=2;yy<h+d+2;yy++)for(let xx=0;xx<3;xx++)sh(x+w+xx,y+yy,.55);
    for(let xx=2;xx<w+3;xx++){sh(x+xx,y+h+d,.55);sh(x+xx,y+h+d+1,.55);}}});
  const CT=['#2b3b4a','#22303e','#465b6e'];
  [[26,118,15,6],[44,127,15,6],[30,132,11,6],[296,18,15,6],[346,42,15,6],[236,188,15,6],[254,192,11,6],[58,172,15,6],[22,186,11,6],[356,186,15,6],[146,24,15,6],[122,30,11,6]]
    .forEach((q,i)=>box(q[0],q[1],q[2],q[3],4,CT,'#141d26',i%3===0?'#1d6f69':i%3===1?'#5d7388':null));
  // solar arrays
  const solar=(x,y)=>items.push({y:y+7,f(){for(let yy=0;yy<6;yy++)for(let xx=0;xx<10;xx++){
      setH(x+xx,y+yy,(xx%5===4||yy===3)?'#0a1622':(xx+yy)%7===3?'#3b6f93':'#163650');}
    for(let xx=0;xx<10;xx++)setH(x+xx,y+6,'#0b1118');for(let xx=1;xx<12;xx++)sh(x+xx,y+7,.6);}});
  [[10,146],[22,146],[10,156],[22,156],[262,170],[274,170],[262,180],[274,180],[318,20],[330,20]].forEach(q=>solar(q[0],q[1]));
  // tanks
  const tank=(x,y,r)=>items.push({y:y+r+3,f(){for(let yy=-r;yy<=r+3;yy++)for(let xx=-r;xx<=r;xx++){
      const top=Math.hypot(xx,yy/.75)<=r;const side=!top&&yy>0&&Math.abs(xx)<=r&&Math.hypot(xx,(yy-3)/.75)<=r;
      if(top){const l=(-xx-yy)/r;setH(x+xx,y+yy,l>.6?'#5a7084':l>0?'#34475a':'#243342');}else if(side)setH(x+xx,y+yy,xx<-r*.4?'#1e2a36':'#121a22');}
    for(let yy=0;yy<r+4;yy++)for(let xx=0;xx<3;xx++)sh(x+r+1+xx,y+yy,.55);}});
  tank(354,178,5);tank(366,170,4);tank(20,28,5);tank(92,186,4);
  // pipes
  items.push({y:160,f(){for(let y=146;y<H;y++){setH(391,y,'#2a3b4b');setH(392,y,'#1a2632');if(y%9===0){setH(390,y,'#4b6072');setH(391,y,'#4b6072');setH(392,y,'#4b6072');}sh(393,y,.6);sh(394,y,.6);}
    for(let x=300;x<W;x++){setH(x,196,'#2a3b4b');setH(x,197,'#1a2632');if(x%11===0){setH(x,195,'#4b6072');setH(x,196,'#4b6072');}sh(x,198,.6);}}});
  // barriers at bends
  const barrier=(x,y)=>items.push({y:y+3,f(){for(let xx=0;xx<5;xx++){setH(x+xx,y,'#6d8294');setH(x+xx,y+1,xx%2?'#c9d6df':'#2c3a47');setH(x+xx,y+2,'#18212b');sh(x+xx+1,y+3,.6);}}});
  [[122,56],[130,56],[96,160],[96,152],[222,162],[222,154],[196,46],[196,54],[312,48],[312,56],[286,132],[278,132]].forEach(q=>{if(dist[q[1]*W+q[0]]>10)barrier(q[0],q[1]);});
  items.sort((a,b)=>a.y-b.y).forEach(i=>i.f());
  // build pads
  for(const s of T.SLOT_POS){const x=s[0],y=s[1];
    for(let yy=-5;yy<=5;yy++)for(let xx=-9;xx<=9;xx++){const cut=Math.abs(xx)+Math.abs(yy)*1.6;if(cut>13.5)continue;
      const edge=cut>11.6||Math.abs(yy)===5||Math.abs(xx)===9;
      setH(x+xx,y+yy,edge?(yy<0||xx<-6?'#3d5265':'#24323f'):((xx+yy*2)%6===0?'#141c25':'#19232d'));}
    for(const [dx,dy] of [[-6,-3],[6,-3],[-6,3],[6,3]])setH(x+dx,y+dy,'#5b7489');
    for(let xx=-8;xx<=10;xx++)sh(x+xx,y+6,.6);}
  // core facility
  (function(){const cx=T.CORE.x+6,cy=T.CORE.y;
    for(let yy=-26;yy<=26;yy++)for(let xx=-22;xx<=18;xx++){const cut=Math.abs(xx)+Math.abs(yy);if(cut>38)continue;
      const X=cx+xx,Y=cy+yy;if(X>=W)continue;
      const edge=cut>36||Math.abs(yy)===26||xx===-22;
      setH(X,Y,edge?'#3a4e61':((X%6===0||Y%6===0)?'#131b24':'#1a242e'));}
    for(let yy=-16;yy<=12;yy++)for(let xx=-8;xx<=18;xx++){const X=cx+xx,Y=cy+yy;if(X>=W)continue;setH(X,Y,yy===-16?'#6f8799':xx===-8?'#40566a':'#2a3947');}
    for(let yy=13;yy<=18;yy++)for(let xx=-8;xx<=18;xx++){const X=cx+xx,Y=cy+yy;if(X>=W)continue;setH(X,Y,yy===13?'#0b1118':'#151e27');}
    for(let yy=-8;yy<=8;yy++)for(let xx=-8;xx<=8;xx++){const q=Math.hypot(xx,yy/.8);if(q<=8)setH(cx+5+xx,cy-2+yy,q>6.4?'#506779':q>5?'#0b1118':'#0e2b2d');}
    for(let yy=-7;yy<=7;yy++){setH(cx-10,cy+yy,(yy+70)%4<2?'#c9d6df':'#1a222b');setH(cx-9,cy+yy,(yy+71)%4<2?'#c9d6df':'#1a222b');}
    for(const dy of [-22,20]){for(let k=0;k<6;k++){setH(cx-16,cy+dy-k,'#4f6375');setH(cx-15,cy+dy-k,'#26323e');}}
    for(let yy=-20;yy<=24;yy++)sh(cx-23,cy+yy,1);
  })();
  // breaches
  for(let yy=-13;yy<=13;yy++)for(let xx=0;xx<7;xx++){const a=Math.abs(yy);setH(xx,70+yy,a>10?(xx<5?'#39414d':'#1b2028'):xx===6&&a>8?'#1b2028':'#020304');}
  for(let xx=-13;xx<=13;xx++)for(let yy=0;yy<7;yy++){const a=Math.abs(xx);setH(160+xx,H-1-yy,a>10?(yy<5?'#39414d':'#1b2028'):'#020304');}
  // shadows + vignette
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;let f=shade[i];
    const vx=Math.abs(x-W/2)/(W/2),vy=Math.abs(y-H/2)/(H/2),v=Math.max(0,Math.max(vx,vy)-.72)/.28;
    if(v>0)f*=1-.34*Math.min(1,v+(bay(x,y)-.5)*.25);
    if(f<1){b[i*4]*=f;b[i*4+1]*=f;b[i*4+2]*=f*1.06;}}
  g.putImageData(im,0,0);return c;
}

/* ---------- sprites ---------- */
function spr(w,h,fn){const c=cv(w,h),e=cv(w,h),g=c.getContext('2d'),ge=e.getContext('2d');
  const P=(x,y,col,ww,hh)=>{g.fillStyle=col;g.fillRect(x,y,ww||1,hh||1);};
  const E=(x,y,col,ww,hh)=>{P(x,y,col,ww,hh);ge.fillStyle=col;ge.fillRect(x,y,ww||1,hh||1);};
  fn(P,E);return finish({c,e,w,h});}
function finish(s){ // outline + white silhouette + flipped copies
  const w=s.w,h=s.h,g=s.c.getContext('2d'),im=g.getImageData(0,0,w,h),d=im.data,o=g.createImageData(w,h),od=o.data;
  const wh=cv(w,h),gw=wh.getContext('2d'),wi=gw.createImageData(w,h);
  const op=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&d[(y*w+x)*4+3]>0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;
    if(d[i+3]>0){od[i]=d[i];od[i+1]=d[i+1];od[i+2]=d[i+2];od[i+3]=255;wi.data[i]=wi.data[i+1]=wi.data[i+2]=wi.data[i+3]=255;}
    else if(op(x-1,y)||op(x+1,y)||op(x,y-1)||op(x,y+1)){od[i]=4;od[i+1]=7;od[i+2]=10;od[i+3]=255;}}
  g.putImageData(o,0,0);gw.putImageData(wi,0,0);s.w_=wh;
  const fl=src=>{const f=cv(w,h),fg=f.getContext('2d');fg.translate(w,0);fg.scale(-1,1);fg.drawImage(src,0,0);return f;};
  s.cf=fl(s.c);s.ef=fl(s.e);s.wf=fl(wh);return s;}
const M=C;
function towerSprite(type,lv){return spr(24,30,(P,E)=>{
  P(6,21,M.m1,12,4);P(6,21,M.m3,12,1);P(7,25,M.m0,10,1);P(6,22,M.m2,1,3);
  for(let i=0;i<=lv;i++)E(8+i*3,23,C.teal,2,1);
  if(type==='pulse'){
    P(10,14,M.m2,4,7);P(10,14,M.m3,1,7);P(13,14,M.m1,1,7);
    const hw=lv?10:8,hx=12-hw/2;P(hx,8,M.m2,hw,6);P(hx,8,M.m4,hw,1);P(hx,9,M.m3,1,5);P(hx+hw-1,9,M.m1,1,5);E(10,11,C.teal,4,1);
    if(lv>=1){P(hx-2,10,M.m1,2,3);P(hx+hw,10,M.m1,2,3);P(hx-2,10,M.m3,2,1);P(hx+hw,10,M.m3,2,1);}
    if(lv>=2){P(12,3,M.m3,1,5);E(12,2,C.white);P(8,17,M.m3,8,2);P(8,17,M.m4,8,1);E(10,12,C.tealD,4,1);}
  }else if(type==='lance'){
    const top=10-lv*2;
    P(8,top,M.m2,2,21-top);P(14,top,M.m2,2,21-top);P(8,top,M.m4,1,21-top);P(14,top,M.m3,1,21-top);P(8,17,M.m1,8,2);P(8,17,M.m3,8,1);
    P(8,top,M.m5,2,1);P(14,top,M.m5,2,1);
    if(lv>=2){P(10,top+1,M.m3,1,1);P(13,top+1,M.m3,1,1);E(7,top+4,C.tealD,1,2);E(16,top+4,C.tealD,1,2);}
    const os=2+lv,ox=12-os/2|0,oy=top+2;E(ox,oy,C.teal,os,os);E(ox+((os-1)/2|0),oy+((os-1)/2|0),C.white,os>3?2:1,os>3?2:1);
    if(lv>=1){E(11,oy+os+2,C.tealD,2,1);}
  }else if(type==='mortar'){
    P(5,15,M.m2,14,6);P(5,15,M.m4,14,1);P(5,16,M.m3,1,5);P(18,16,M.m1,1,5);
    P(6,19,M.m5,2,1);P(10,19,M.m5,2,1);P(14,19,M.m5,2,1);
    const tw=lv?8:6;for(let y=7;y<15;y++){const sx=12-tw/2+((14-y)/3|0);P(sx,y,M.m1,tw,1);P(sx,y,M.m3,1,1);P(sx+tw-1,y,M.m0,1,1);}
    const mx=12-tw/2+2;P(mx,6,M.m4,tw,1);P(mx+1,7,M.m0,tw-2,1);
    if(lv>=2){E(4,13,C.teal,1,2);E(19,13,C.teal,1,2);P(4,12,M.m3,1,1);P(19,12,M.m3,1,1);E(mx+1,6,C.tealD,tw-2,1);}
  }else{ // bay
    P(4,12,M.m2,16,9);P(4,12,M.m3,16,1);P(5,10,M.m2,14,2);P(5,10,M.m4,14,1);P(4,13,M.m3,1,8);P(19,13,M.m1,1,8);
    P(9,15,M.m0,6,6);E(9,14,C.teal,6,1);P(9,15,M.m1,1,6);
    P(18,4,M.m3,1,7);E(18,3,C.white);
    if(lv>=1){P(3,14,M.m3,1,6);P(20,14,M.m3,1,6);E(6,16,C.tealD,1,2);E(17,16,C.tealD,1,2);}
    if(lv>=2){E(11,11,C.teal,2,1);P(16,5,M.m3,5,1);P(16,6,M.m2,1,1);P(20,6,M.m2,1,1);P(7,8,M.m3,10,2);P(7,8,M.m5,10,1);}
  }});}
function enemySprite(type,f){
  const e1=C.e1,e2=C.e2,e3=C.e3,e4=C.e4,A=C.amber,AD=C.amberD;
  if(type==='scout')return spr(12,10,(P,E)=>{P(2,3,e2,7,4);P(3,2,e2,5,1);P(3,2,e4,4,1);P(2,3,e3,1,3);P(2,6,e1,7,1);E(8,4,A);E(7,4,AD);
    if(f){P(3,7,e3);P(5,8,e3);P(8,7,e3);P(1,6,e3);}else{P(2,8,e3);P(5,7,e3);P(7,8,e3);P(9,6,e3);}});
  if(type==='runner')return spr(10,8,(P,E)=>{P(1,3,e2,6,2);P(2,2,e4,4,1);P(7,4,e3);P(1,5,e1,6,1);E(3,4,A,3,1);
    if(f){P(1,6,e3);P(5,6,e3);}else{P(2,6,e3);P(6,6,e3);}});
  if(type==='armored')return spr(16,15,(P,E)=>{P(2,3,e2,10,8);P(2,3,e4,10,1);P(2,4,e3,1,7);P(3,10,e1,9,1);
    P(11,2,e3,3,10);P(13,2,e4,1,10);P(11,2,C.m5,3,1);E(8,6,A,3,1);P(4,6,e1,3,1);P(4,8,e1,3,1);
    if(f){P(3,11,e3,2,2);P(8,11,e3,2,1);}else{P(3,11,e3,2,1);P(8,11,e3,2,2);}});
  if(type==='flyer')return spr(14,9,(P,E)=>{P(4,3,e2,6,3);P(5,2,e4,4,1);P(4,6,e1,6,1);E(9,4,A);E(6,6,AD,2,1);
    if(f){P(1,2,e4,4,1);P(10,2,e4,3,1);}else{P(2,2,e3,2,1);P(11,2,e3,2,1);}P(3,3,e3,1,1);P(10,3,e3,1,1);});
  if(type==='carrier')return spr(22,15,(P,E)=>{P(2,4,e2,16,7);P(3,3,e4,14,1);P(2,4,e3,1,7);P(2,10,e1,16,1);
    for(let i=0;i<3;i++){E(5+i*4,5,A,2,2);P(5+i*4,7,AD,2,1);}
    P(17,5,e3,3,6);P(19,5,e4,1,6);E(18,7,A,2,1);P(2,11,e1,17,2);for(let i=0;i<6;i++)P(3+i*3+(f?1:0),12,e3);});
  // boss
  return spr(32,28,(P,E)=>{P(6,8,e2,18,12);P(8,6,e2,14,2);P(8,6,e4,14,1);P(6,8,e3,1,12);P(6,19,e1,18,1);
    P(3,10,e3,3,8);P(3,10,C.m5,3,1);P(24,10,e3,3,8);P(26,10,e4,1,8);P(24,10,C.m5,3,1);
    E(12,11,A,5,5);E(13,12,C.hot,3,3);P(11,10,e1,7,1);P(11,16,e1,7,1);
    P(22,7,e1,7,2);P(22,7,e3,7,1);E(29,7,AD,1,2);E(21,13,A,2,1);
    for(let i=0;i<3;i++){const up=(i+f)%2;P(6+i*7,20,e3,2,up?4:5);P(6+i*7,20,e4,1,2);P(5+i*7,(up?24:25),e3,4,1);}});
}
function soldierSprite(f,drop){return spr(9,12,(P,E)=>{P(3,1,drop?C.m5:C.m4,3,3);P(3,1,C.m5,3,1);E(5,2,C.teal);P(3,4,C.m3,3,4);P(3,4,drop?C.teal:C.m4,3,1);P(6,4,C.m5,1,4);P(2,5,C.m2,1,2);
  if(f){P(3,8,C.m2,1,2);P(5,8,C.m2,1,3);}else{P(3,8,C.m2,1,3);P(5,8,C.m2,1,2);}});}
function heroSprite(f,atk){return spr(17,23,(P,E)=>{
  const HA='#e6eff4',HB='#c3d1db',HC='#93a6b4',SK='#f2cdb4',SD='#cf9f86',S1='#1b2838',S2='#2d4157',S3='#48627b',S4='#6f8da6',BT='#27343f';
  // long silver hair down the back
  P(5,3,HB,2,9);P(5,5,HC,1,8);P(4,9,HC,1,3);P(6,12,HC,1,1);
  P(7,1,HA,4,2);P(6,2,HA,1,3);P(7,3,HB,2,2);P(9,3,SK,2,2);P(10,4,SD,1,1);P(10,2,HA,1,1);P(8,5,SK,2,1);
  // short jacket tail, body suit
  P(6,7,'#121b26',1,5);P(7,6,S1,3,5);P(7,6,S2,1,4);
  const by=f?7:6;P(9,by,S2,3,3);P(10,by,S3,2,2);P(11,by+1,S4,1,1);P(9,by+2,S1,2,1);
  E(7,10,C.teal,2,1);P(9,10,S1,1,1);
  P(6,11,S1,4,2);P(9,11,S2,1,1);P(6,12,'#121b26',1,1);
  // thighs + long boots
  if(f){P(6,13,SK,2,2);P(8,13,SK,2,1);P(6,15,BT,2,6);P(8,14,BT,2,6);P(6,15,S3,1,1);P(8,14,S3,1,1);P(9,20,BT,2,1);}
  else{P(6,13,SK,2,1);P(8,13,SK,2,2);P(6,14,BT,2,6);P(8,15,BT,2,6);P(6,14,S3,1,1);P(8,15,S3,1,1);P(7,20,BT,2,1);}
  // arm + blade
  if(atk){P(9,7,SK,1,1);P(10,9,SK,3,1);E(13,8,C.white,4,1);E(13,9,C.teal,3,1);}
  else{P(8,8,S2,1,2);P(8,10,SK,1,1);P(3,13,C.m5,1,1);P(2,14,C.m4,1,4);E(2,13,C.tealD,1,1);}});}
function glow(r,hex,steps,peak){const s=r*2+1,c=cv(s,s),g=c.getContext('2d'),im=g.createImageData(s,s),d=im.data,col=rgb(hex);
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){const q=Math.hypot(x-r,y-r)/r;if(q>=1)continue;
    let v=(1-q)*steps+(bay(x,y)-.5)*.9;v=Math.max(0,Math.floor(v));if(v<=0)continue;
    const a=Math.min(1,(v/steps)**1.6*peak);const i=(y*s+x)*4;d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=a*255;}
  g.putImageData(im,0,0);return c;}
function build(){
  const S={terrain:bakeTerrain(),tw:{},en:{},sol:[soldierSprite(0),soldierSprite(1)],drop:[soldierSprite(0,1),soldierSprite(1,1)],
    hero:[heroSprite(0),heroSprite(1),heroSprite(0,1)],glow:{}};
  for(const t of T.TOWER_ORDER)S.tw[t]=[0,1,2].map(l=>towerSprite(t,l));
  for(const e in T.ENEMIES)S.en[e]=[enemySprite(e,0),enemySprite(e,1)];
  S.glow.teal=glow(22,C.teal,4,.42);S.glow.tealS=glow(10,C.teal,3,.5);S.glow.amber=glow(12,C.amber,3,.42);S.glow.amberL=glow(26,C.amber,4,.5);
  S.glow.white=glow(16,'#cffff6',4,.8);S.glow.core=glow(44,C.teal,5,.5);S.glow.red=glow(44,C.red,5,.6);S.glow.boom=glow(30,'#bffff2',5,.95);
  return S;}
G.GFX={build,cv,bay,h2,towerSprite,enemySprite};
})(window);
