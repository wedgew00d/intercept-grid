/* FRAME: 32px heroine drawn from a skeleton every frame (no sprite sheet). Same recipe as night-street's lead:
   bones -> square stamps, head 7px with the eye hidden behind a strand, rope ponytail, spring chest. */
(function(G){
'use strict';
const BW=52,BH=46,OX=26,OY=41;
const PAL=[null,'#f1f6f9','#c9d6de','#8fa2b1','#f3d0b8','#c9977f','#e6edf2','#b7c6d1','#8193a3','#2b3d52','#172230','#5d7286','#394b60','#3fe8d0','#eafffb','#243446','#34495f','#aebdc9'];
const RGB=PAL.map(h=>h?[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]:null);
const buf=new Uint8Array(BW*BH);
const mk=()=>{const c=document.createElement('canvas');c.width=BW;c.height=BH;return c;};
const cv=mk(),ce=mk(),g=cv.getContext('2d'),ge=ce.getContext('2d'),im=g.createImageData(BW,BH),ime=ge.createImageData(BW,BH);
let face=1;
function set(dx,dy,c){const x=OX+Math.round(dx)*face,y=OY+Math.round(dy);if(x<1||y<1||x>=BW-1||y>=BH-1)return;buf[y*BW+x]=c;}
function setW(x,y,c){x=Math.round(x);y=Math.round(y);if(x<1||y<1||x>=BW-1||y>=BH-1)return;buf[y*BW+x]=c;}
function stamp(dx,dy,s,c){const x0=Math.round(dx-(s-1)/2),y0=Math.round(dy-(s-1)/2);for(let y=0;y<s;y++)for(let x=0;x<s;x++)set(x0+x,y0+y,c);}
function bone(x0,y0,x1,y1,s,c){const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)));for(let i=0;i<=n;i++)stamp(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,s,c);}
function knee(hx,hy,fx,fy,L){let dx=fx-hx,dy=fy-hy,d=Math.hypot(dx,dy)||1;const m=Math.min(d,L*2-.05),k=Math.sqrt(Math.max(0,L*L-m*m/4));
  const mx=hx+dx/d*m/2,my=hy+dy/d*m/2;return [mx+(dy/d)*k,my-(dx/d)*k];}
const V={ph:0,lx:null,ly:0,rope:null,cp:-23,cv:0,co:0,acc:0,atkDur:.18,lastAtk:0,tail:0};
function render(u,vt,dt,still){
  buf.fill(0);face=u.face<0?-1:1;
  const walking=!!u.walk&&!still;
  if(V.lx!==null&&walking)V.ph+=Math.hypot(u.x-V.lx,u.y-V.ly)*.34;V.lx=u.x;V.ly=u.y;
  if(u.atkT>V.lastAtk+.01)V.atkDur=u.atkT;V.lastAtk=u.atkT>0?u.atkT:0;
  const atk=u.atkT>0?1-u.atkT/V.atkDur:-1;
  const ph=V.ph,br=still?0:Math.sin(vt*2.2)*.45;
  const hy=-13-(walking?Math.abs(Math.sin(ph))*.9:0),lean=walking?1:atk>=0?1:0;
  const shx=lean,shy=Math.round(hy-10+(walking?0:br)),hyr=Math.round(hy);
  // spring chest + coat lag
  // soft, well-damped spring at a fixed 60Hz step against the un-rounded body height; 1px at most, with hysteresis so it never buzzes
  const tf=hy-10;
  if(!still){V.acc=Math.min(.1,V.acc+dt);while(V.acc>=1/60){V.acc-=1/60;V.cv+=(tf-V.cp)*.07;V.cv*=.8;V.cp+=V.cv;}if(Math.abs(V.cp-tf)>4){V.cp=tf;V.cv=0;}
    const raw=(V.cp-tf)*1.3;if(Math.abs(raw-V.co)>.7)V.co=Math.max(-1,Math.min(1,Math.round(raw)));}else{V.cp=tf;V.cv=0;V.co=0;}
  const cb=V.co;
  V.tail+=((walking?1:0)-V.tail)*Math.min(1,dt*6);
  // coat tail (behind; square stamps, never wraps to the front)
  for(let k=0;k<2;k++){let x=-1.5-k*.5,y=hyr-3;const a0=1.64+V.tail*.3+k*.1+Math.sin(vt*3+k)*.05*(1+V.tail*2);
    for(let i=0;i<5;i++){const a=a0+i*.04;x+=Math.cos(a)*1.9;y+=Math.sin(a)*1.9;stamp(Math.min(-2,x),y,2,i>3||k?8:7);}}
  // ponytail rope (world space so it trails on turns)
  const ax=u.x+(shx-3)*face,ay=u.y+shy-7;
  if(!V.rope||still){V.rope=[];for(let i=0;i<8;i++)V.rope.push({x:ax-face*.6*i,y:ay+i*1.5,px:ax-face*.6*i,py:ay+i*1.5});}
  if(!still){const r=V.rope;r[0].x=ax;r[0].y=ay;
    for(let i=1;i<r.length;i++){const p=r[i],vx=(p.x-p.px)*.86,vy=(p.y-p.py)*.86;p.px=p.x;p.py=p.y;p.x+=vx-face*.05;p.y+=vy+.22;}
    for(let it=0;it<3;it++)for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,L=1.55;if(d>8){b.x=a.x;b.y=a.y+L;b.px=b.x;b.py=b.y;continue;}b.x=a.x+dx/d*L;b.y=a.y+dy/d*L;}}
  for(let i=V.rope.length-1;i>=1;i--){const p=V.rope[i],x=OX+(p.x-u.x),y=OY+(p.y-u.y),c=i>5?3:i>2?2:1;setW(x,y,c);setW(x+(face>0?-1:1),y,c);setW(x,y+1,c);if(i<6)setW(x+(face>0?-1:1),y+1,i>2?3:2);}
  // back arm
  const sw=walking?Math.sin(ph+Math.PI)*3:0;
  bone(shx-1,shy+1,shx-1.5+sw*.5,shy+5,2,8);bone(shx-1.5+sw*.5,shy+5,shx-1+sw,shy+9,2,8);stamp(shx-1+sw,shy+10,2,5);
  // legs (back, then front)
  for(let i=0;i<2;i++){const a=ph+i*Math.PI;let fx,fy;
    if(walking){fx=Math.sin(a)*4.6;fy=-Math.max(0,Math.cos(a))*2.6;}else{fx=i?2:-1.6;fy=0;if(atk>=0){fx=i?4:-3;}}
    const hx=i?.5:-.5,kn=knee(hx,hyr,fx,fy-1,6.6);
    bone(hx,hyr,kn[0],kn[1],3,i?9:10);bone(kn[0],kn[1],fx,fy-1.5,2,i?11:12);stamp(fx+.5,fy-.5,2,i?11:12);set(fx+2,fy,i?11:12);
    if(i){set(kn[0]+1,kn[1]-3,13);set(kn[0]+1,kn[1]-2,13);set(kn[0]+1,kn[1]+1,1);}}
  // hips + torso
  for(let y=hyr-2;y<=hyr+1;y++)for(let x=-2;x<=2;x++)set(x,y,x===2?16:x===-2?10:9);
  for(let y=shy;y<=hyr-3;y++){const t=(hyr-3-y)/Math.max(1,hyr-3-shy),ox=Math.round(shx*t),waist=y>=hyr-5;
    for(let x=waist?-1:-2;x<=2;x++)set(ox+x,y,x===2?6:x<=-1?8:7);}
  set(Math.round(shx)-2,hyr-3,13);set(Math.round(shx)-1,hyr-3,13);set(0,hyr-3,13);set(1,hyr-3,13);set(2,hyr-3,13);
  // chest: its own shape, follows on a spring
  {const x=shx+2,y=shy+2+cb;set(x,y,6);set(x+1,y,6);set(x+2,y,6);set(x,y+1,6);set(x+1,y+1,6);set(x+2,y+1,1);set(x+3,y+1,6);set(x,y+2,6);set(x+1,y+2,6);set(x+2,y+2,6);set(x+3,y+2,7);set(x,y+3,7);set(x+1,y+3,7);set(x+2,y+3,7);set(x,y+4,8);set(x+1,y+4,8);}
  // neck + head (7px, eye hidden: strand in front, eye is skin-shadow)
  set(shx,shy-1,5);set(shx+1,shy-1,4);
  {const cx=shx,cy=shy-5;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){if(dx*dx+dy*dy>11)continue;
      let c=dy<=-2?1:dx<=-2&&dy>=0?3:2;
      if(dy>=0&&dx>=1){c=4;if(dx===2&&dy<=1)c=2;if(dx===1&&dy===0)c=5;if(dy===3)c=5;}
      if(dy===-1&&dx>=1)c=dx===3?2:1;
      set(cx+dx,cy+dy,c);}
    set(cx-4,cy-2,13);set(cx-4,cy-1,13);}
  // front arm + blade
  let hx,hyy,tx,ty;const sx0=shx+1,sy0=shy+1;
  if(atk>=0){const a=-2.0+Math.min(1,atk*1.35)*2.75;hx=sx0+Math.cos(a)*6;hyy=sy0+Math.sin(a)*6;tx=sx0+Math.cos(a)*17;ty=sy0+Math.sin(a)*17;bone(sx0,sy0,hx,hyy,2,6);}
  else{const ex=sx0+.5-sw*.3,ey=sy0+4;hx=sx0+3-sw*.5;hyy=sy0+8;bone(sx0,sy0,ex,ey,2,6);bone(ex,ey,hx,hyy,2,6);tx=hx+8;ty=hyy+5;}
  stamp(hx,hyy,2,4);
  {const n=Math.ceil(Math.hypot(tx-hx,ty-hyy));for(let i=2;i<=n;i++){const q=i/n;set(hx+(tx-hx)*q,hyy+(ty-hyy)*q,i<4?17:i>n-2?13:14);}}
  return blit(u.hit>0);
}
function blit(white){
  const d=im.data,e=ime.data;
  for(let y=0;y<BH;y++)for(let x=0;x<BW;x++){const i=y*BW+x,c=buf[i],j=i*4;
    if(c){const r=white?[255,255,255]:RGB[c];d[j]=r[0];d[j+1]=r[1];d[j+2]=r[2];d[j+3]=255;
      if(c===13||c===14){e[j]=r[0];e[j+1]=r[1];e[j+2]=r[2];e[j+3]=255;}else e[j+3]=0;}
    else{e[j+3]=0;const o=x>0&&x<BW-1&&y>0&&y<BH-1&&(buf[i-1]||buf[i+1]||buf[i-BW]||buf[i+BW]);if(o){d[j]=4;d[j+1]=7;d[j+2]=10;d[j+3]=255;}else d[j+3]=0;}}
  g.putImageData(im,0,0);ge.putImageData(ime,0,0);return {c:cv,e:ce,ox:OX,oy:OY};
}
function icon(scale){const r=render({x:0,y:0,face:1,walk:false,atkT:0,hit:0},0,0,true),c=document.createElement('canvas');
  const x0=OX-9,y0=OY-34,w=30,h=37;c.width=w;c.height=h;c.getContext('2d').drawImage(r.c,x0,y0,w,h,0,0,w,h);c.className='ic';c.style.width=w*scale+'px';V.rope=null;V.lx=null;return c;}
G.HERO={render,icon,H:33};
})(window);
