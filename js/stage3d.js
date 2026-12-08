/* INTERCEPT GRID 3D — stage renderer (grown from the look comparison). Rules (sim.js) and the heroine (hero.js) are reused as they are;
   only the stage is rebuilt as a low-res 3D diorama with an oblique (sheared orthographic) camera. */
(function(){
'use strict';
const T=TD,W=T.W,H=T.H,$=id=>document.getElementById(id);
const SP=GFX.build();
const canvas=$('game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.BasicShadowMap;
const FX={refl:1,shadow:1,rain:1,bloom:1,fog:1,mark:1};let coreL=null;const gateL=[];
let RW=320,RH=180,K=.75,camX=W/2,camZ=H/2,vt=0;const YOFF=12;
const U={uRes:{value:new THREE.Vector2(RW,RH)},uRefl:{value:1},uTime:{value:0}};
const scene=new THREE.Scene(),FOGC=new THREE.Color(0x0c1b25);scene.fog=new THREE.Fog(FOGC,430,1500);
const cam=new THREE.OrthographicCamera(-1,1,1,-1,1,2000);cam.position.set(0,0,600);
function setCam(){cam.left=-RW/2;cam.right=RW/2;cam.top=RH/2;cam.bottom=-RH/2;cam.updateProjectionMatrix();
  const S=new THREE.Matrix4().set(1,0,0,0, 0,1,-K,0, 0,0,1,0, 0,0,0,1);cam.projectionMatrix.multiply(S);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  cam.position.set(Math.round(camX),Math.round(K*(600-camZ)+YOFF),600);cam.updateMatrixWorld();}
/* ---------- textures ---------- */
function ctex(w,h,fn,rep){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),c);const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
const h2=GFX.h2;
function panel(base,seam,hi){return ctex(32,32,g=>{g.fillStyle=base;g.fillRect(0,0,32,32);
  for(let y=0;y<32;y+=2)for(let x=0;x<32;x+=2){const r=h2(x+3,y+7);if(r<.16){g.fillStyle='rgba(0,0,0,.14)';g.fillRect(x,y,2,2);}else if(r>.86){g.fillStyle='rgba(255,255,255,.1)';g.fillRect(x,y,2,2);}}
  g.fillStyle=seam;g.fillRect(0,15,32,1);g.fillRect(15,0,1,32);g.fillRect(0,31,32,1);g.fillRect(31,0,1,32);g.fillStyle=hi;g.fillRect(0,0,32,1);g.fillRect(0,16,32,1);g.fillRect(0,0,1,32);g.fillRect(16,0,1,32);
  g.fillStyle=seam;for(const p of [[3,3],[12,3],[3,12],[19,19],[28,19],[19,28]])g.fillRect(p[0],p[1],1,1);},true);}
const TX={metal:panel('#7d91a3','#46566a','#a3b7c7'),enemy:panel('#5f6270','#33343f','#868a99')};
// ground: reuse the 2D terrain as albedo, lifted to "day" brightness (the night comes from the lights)
const terrTex=ctex(W,H,(g,c)=>{g.drawImage(SP.terrain,0,0);const im=g.getImageData(0,0,W,H),d=im.data;for(let i=0;i<d.length;i+=4){d[i]=Math.min(255,d[i]*2.9+8);d[i+1]=Math.min(255,d[i+1]*2.75+8);d[i+2]=Math.min(255,d[i+2]*2.5+8);}g.putImageData(im,0,0);});
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),a=h2(xi,yi),b=h2(xi+1,yi),c=h2(xi,yi+1),d=h2(xi+1,yi+1);return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy;}
const wetTex=ctex(W,H,(g,c)=>{const dist=new Float32Array(W*H).fill(99);for(const k of ['A','B']){const p=T.PATHS[k];for(let i=0;i<=p.len;i++){const cx=p.xs[i],cy=p.ys[i];
    for(let y=Math.max(0,cy-10|0);y<=Math.min(H-1,cy+10|0);y++)for(let x=Math.max(0,cx-10|0);x<=Math.min(W-1,cx+10|0);x++){const d=Math.hypot(x-cx,y-cy),ix=y*W+x;if(d<dist[ix])dist[ix]=d;}}}
  const im=g.createImageData(W,H),d=im.data;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const n=vn(x/17+5,y/13+9)*.65+vn(x/6,y/6)*.35,road=dist[y*W+x]<7.6;
    const v=road?(n>.52?.9:.42):(n>.68?.8:.05);const i=(y*W+x)*4;d[i]=d[i+1]=d[i+2]=v*255;d[i+3]=255;}g.putImageData(im,0,0);});
/* ---------- materials ---------- */
const MS=(o)=>new THREE.MeshStandardMaterial(Object.assign({roughness:.72,metalness:.08},o));
TX.haz=ctex(16,8,g=>{g.fillStyle='#2a323b';g.fillRect(0,0,16,8);g.fillStyle='#c9d3dc';for(let i=-8;i<16;i+=8)for(let y=0;y<8;y++)g.fillRect(i+y,y,4,1);},true);
const M={metal:MS({map:TX.metal,color:0xaab6c4}),metalD:MS({map:TX.metal,color:0x6d7a88}),metalT:MS({map:TX.metal,color:0x7fb0b0}),enemy:MS({map:TX.enemy,color:0xc4c6d6}),enemyL:MS({map:TX.enemy,color:0xffffff}),black:MS({color:0x0d1218}),cap:MS({map:TX.metal,color:0xdfe9f2}),haz:MS({map:TX.haz})};
const EB=(r,g,b)=>{const m=new THREE.MeshBasicMaterial();m.color.setRGB(r,g,b);return m;};
const E={teal:EB(.3,1.55,1.35),tealD:EB(.1,.5,.45),white:EB(1.7,2,2),amber:EB(2.1,1.1,.3),amberD:EB(.7,.33,.08),lamp:EB(1.5,1.8,2.1)};
function uvFix(geo,w,h,d){const uv=geo.attributes.uv,dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let i=0;i<4;i++){const k=f*4+i;uv.setXY(k,uv.getX(k)*dims[f][0]/32,uv.getY(k)*dims[f][1]/32);}return geo;}
function box(par,w,h,d,x,y,z,mat,noShadow){const m=new THREE.Mesh(uvFix(new THREE.BoxGeometry(w,h,d),w,h,d),mat);m.position.set(x,y,z);if(!noShadow&&!mat.isMeshBasicMaterial){m.castShadow=true;m.receiveShadow=true;}par.add(m);return m;}
/* ---------- stage ---------- */
const ground=new THREE.Mesh(new THREE.PlaneGeometry(W,H),MS({map:terrTex,roughness:.9,metalness:0}));ground.rotation.x=-Math.PI/2;ground.position.set(W/2,0,H/2);ground.receiveShadow=true;scene.add(ground);
const skirt=new THREE.Mesh(new THREE.PlaneGeometry(1400,900),MS({color:0x2a3a48,roughness:1}));skirt.rotation.x=-Math.PI/2;skirt.position.set(W/2,-.3,H/2);skirt.receiveShadow=true;scene.add(skirt);
const rtOpt={minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,type:THREE.HalfFloatType,format:THREE.RGBAFormat};
let rtScene,rtRefl,rtA,rtB;
ground.material.onBeforeCompile=sh=>{sh.uniforms.tRefl={get value(){return rtRefl.texture;}};sh.uniforms.tWet={value:wetTex};sh.uniforms.uRes=U.uRes;sh.uniforms.uRefl=U.uRefl;sh.uniforms.uTime=U.uTime;
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tRefl,tWet;uniform vec2 uRes;uniform float uRefl,uTime;')
    .replace('#include <map_fragment>','#include <map_fragment>\nfloat wetv=texture2D(tWet,vUv).r;diffuseColor.rgb*=mix(1.,.74,wetv);')
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.5,wetv);')
    .replace('#include <dithering_fragment>','#include <dithering_fragment>\nvec2 ruv=gl_FragCoord.xy/uRes;ruv.x+=sin(vUv.y*700.+uTime*2.6)*.0016*wetv;vec3 rf=max(texture2D(tRefl,ruv).rgb-.3,0.);gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(1.25))+rf*(.1+.75*wetv)*uRefl;');};
// lights
scene.add(new THREE.HemisphereLight(0x6f8fb0,0x141c26,.4));const fill=new THREE.DirectionalLight(0x9fb6cc,.3);fill.position.set(W/2+60,120,H/2+400);fill.target.position.set(W/2,0,H/2);scene.add(fill,fill.target);
const moon=new THREE.DirectionalLight(0x8fb4e0,.42);moon.position.set(W/2-150,260,H/2-190);moon.target.position.set(W/2,0,H/2);scene.add(moon,moon.target);
moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);Object.assign(moon.shadow.camera,{left:-260,right:260,top:190,bottom:-190,near:10,far:700});moon.shadow.bias=-.002;
const lamps=[[124,84],[96,166],[226,166],[196,44],[316,46],[284,136],[52,54]];
lamps.forEach((p,i)=>{const g=new THREE.Group();g.position.set(p[0],0,p[1]);box(g,1.6,36,1.6,0,18,0,M.metalD);box(g,7,1.6,3.4,2.5,36,0,M.metalD);box(g,5,.8,2.4,3,35,0,E.lamp);scene.add(g);
  if(i===2||i===5){const s=new THREE.SpotLight(0xcfe6ff,2.3,150,1.0,.45,1.3);s.position.set(p[0]+3,34,p[1]);s.target.position.set(p[0]+3+(i===2?-14:10),0,p[1]+(i===2?-12:-14));s.castShadow=true;s.shadow.mapSize.set(512,512);s.shadow.bias=-.003;scene.add(s,s.target);}
  else{const l=new THREE.PointLight(0xcfe6ff,1.25,95,1.5);l.position.set(p[0]+3,32,p[1]);scene.add(l);}});
// core
{const g=new THREE.Group();g.position.set(T.CORE.x+10,0,T.CORE.y);box(g,40,3,54,0,1.5,0,M.metalD);box(g,28,24,34,3,15,-1,M.metal);box(g,14,2,14,3,28,-1,E.teal);box(g,8,3,8,3,29.5,-1,E.white);
  box(g,1,14,22,-11.2,11,-1,E.tealD);for(const z of [-24,22]){box(g,3,20,3,-16,10,z,M.metalD);box(g,1.6,1.6,1.6,-16,21,z,E.white);}scene.add(g);
  const l=new THREE.PointLight(0x3fe8d0,2.4,190,1.4);l.position.set(T.CORE.x+2,36,T.CORE.y);scene.add(l);coreL=l;}
// gates (enemy side: amber)
function gate(x,z,rot){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;box(g,8,30,7,0,15,-17,M.enemy);box(g,8,30,7,0,15,17,M.enemy);box(g,8,7,41,0,31,0,M.enemy);box(g,1,24,27,-2,12,0,M.black);box(g,.6,2,22,-1.4,22,0,E.amberD);box(g,1.2,2,2,4.2,26,-17,E.amber);box(g,1.2,2,2,4.2,26,17,E.amber);scene.add(g);
  const l=new THREE.PointLight(0xff9a3a,1.9,120,1.4);l.position.set(x+(rot?0:12),14,z+(rot?-12:0));scene.add(l);gateL.push(l);}
gate(2,70,0);gate(160,H-2,Math.PI/2);
// props that were flat paint in 2D
[[26,118,15,6],[44,127,15,6],[30,132,11,6],[296,18,15,6],[346,42,15,6],[236,188,15,6],[254,192,11,6],[58,172,15,6],[22,186,11,6],[356,186,15,6],[146,24,15,6],[122,30,11,6]]
  .forEach((q,i)=>box(scene,q[2],8,q[3]+3,q[0]+q[2]/2,4,q[1]+q[3]/2+1.5,i%3?M.metalD:M.metalT));
[[354,180,5],[366,172,4],[20,30,5],[92,188,4]].forEach(q=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(q[2],q[2],9,10),M.metal);m.position.set(q[0],4.5,q[1]);m.castShadow=m.receiveShadow=true;scene.add(m);});
/* ---------- towers ---------- */
function tower(type,lv){const g=new THREE.Group();box(g,24,2,15,0,1,0,M.metalD);box(g,24.4,1.2,.5,0,1,7.6,M.haz);g.userData.h=type==='pulse'?(lv>=2?48:36):type==='lance'?40+lv*6:type==='mortar'?34:38+lv*4;
  for(let i=0;i<=lv;i++)box(g,2.5,1,.6,-5+i*4,2.2,7.6,E.teal);
  if(type==='pulse'){box(g,9,20,9,0,12,0,M.metal);box(g,12,3,12,0,22.5,0,M.metalD);box(g,11,2,11,0,3,0,M.cap);box(g,9.4,1,9.4,0,12,0,M.metalD);box(g,3,6,.6,0,15,4.7,E.tealD);const hd=new THREE.Group();hd.position.y=29;g.add(hd);g.userData.head=hd;
    box(hd,15,10,12,0,0,0,M.metal);box(hd,13,1.2,10,0,5.4,0,M.cap);box(hd,4,4,12.6,-5,1,0,M.metalD);box(hd,.8,2,8,7.7,1,0,E.teal);const n=lv?2:1;for(let i=0;i<n;i++)box(hd,13,2.4,2.4,13,-1,n>1?(i?3:-3):0,M.metalD);
    g.userData.muzzle=17;if(lv>=1){box(hd,4,7,2,-2,0,7,M.metalD);box(hd,4,7,2,-2,0,-7,M.metalD);}if(lv>=2){box(hd,1,13,1,-5,11,0,M.metalD);box(hd,1.6,1.6,1.6,-5,18,0,E.white);}}
  else if(type==='lance'){const hh=34+lv*6;box(g,5,hh,5,-7,2+hh/2,0,M.metal);box(g,5,hh,5,7,2+hh/2,0,M.metal);box(g,19,4,6,0,9,0,M.metalD);box(g,6,1.4,6,-7,3,0,M.cap);box(g,6,1.4,6,7,3,0,M.cap);box(g,6,1.2,6,-7,hh+2.4,0,M.cap);box(g,6,1.2,6,7,hh+2.4,0,M.cap);box(g,9,6,4,0,5,0,M.metal);box(g,.8,hh-16,.6,-7,2+hh/2,2.7,E.tealD);box(g,.8,hh-16,.6,7,2+hh/2,2.7,E.tealD);
    const o=box(g,4.5+lv,4.5+lv,4.5+lv,0,hh-3,0,E.teal);o.rotation.set(.6,.78,0);box(g,2.4,2.4,2.4,0,hh-3,0,E.white).rotation.set(.6,.78,0);g.userData.orb=o;g.userData.oy=hh-3;if(lv>=2){box(g,9,1.5,3,0,hh+3,0,M.metalD);}}
  else if(type==='mortar'){box(g,22,10,15,0,7,0,M.metal);box(g,23,2,.6,0,5,7.7,E.tealD);box(g,23,1.4,16,0,12.4,0,M.cap);box(g,6,4,.6,-6,8.5,7.7,M.black);box(g,6,4,.6,6,8.5,7.7,M.black);const tb=new THREE.Group();tb.position.set(0,12,0);tb.rotation.z=-.3;g.add(tb);const w=9+lv*1.5;box(tb,w,18,w,0,8,0,M.metalD);box(tb,w-3,1,w-3,0,17.2,0,lv>=2?E.teal:M.black);
    if(lv>=1){box(g,4,6,4,-9,15,-4,M.metalD);box(g,4,6,4,9,15,-4,M.metalD);}g.userData.oy=30;}
  else{box(g,25,14,17,0,9,0,M.metal);box(g,21,3,13,0,17.5,0,M.metalD);box(g,26,1.4,18,0,16.4,0,M.cap);box(g,3,3,.6,-9,9,8.7,E.tealD);box(g,3,3,.6,9,9,8.7,E.tealD);box(g,7,2,7,-5,20,-1,M.metal);box(g,9,9,.8,0,6.5,8.7,M.black);box(g,9,1.4,.8,0,12.4,8.8,E.teal);box(g,1,17+lv*4,1,9,27+lv*2,-4,M.metalD);box(g,1.6,1.6,1.6,9,36+lv*4,-4,E.white);
    if(lv>=1){box(g,2,10,19,-13.5,7,0,M.metalD);box(g,2,10,19,13.5,7,0,M.metalD);}}
  return g;}
/* ---------- enemies ---------- */
const GLOW=(()=>{const m=EB(.2,.09,.02);m.transparent=true;m.blending=THREE.AdditiveBlending;m.depthWrite=false;return m;})(),EH={scout:9,runner:7,armored:15,flyer:28,carrier:14,boss:28},ESC={scout:1.3,runner:1.3,armored:1.1,flyer:1.2,carrier:1,boss:1};
function enemy(type){const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.userData.b=b;b.scale.setScalar(ESC[type]);
  const d=new THREE.Mesh(new THREE.CircleGeometry(T.ENEMIES[type].r*2.1+3,20),GLOW);d.rotation.x=-Math.PI/2;d.position.y=.5;g.add(d);g.userData.glow=d;
  if(type==='scout'){box(b,9,5,7,0,4.5,0,M.enemy);box(b,6,1.5,5,-.5,7.6,0,M.enemyL);box(b,.8,2,3,4.7,5,0,E.amber);for(const z of [-3.5,3.5])for(const x of [-3,2])box(b,1,3,1,x,1.5,z,M.enemy);}
  else if(type==='runner'){box(b,8,3.5,5,0,3.6,0,M.enemy);box(b,3,2,4,2,5.6,0,M.enemyL);box(b,4,.8,5.3,-.5,4,0,E.amber);box(b,1,2,5.6,-2.5,1,0,M.enemy);box(b,1,2,5.6,2.5,1,0,M.enemy);}
  else if(type==='armored'){box(b,12,10,11,0,7.5,0,M.enemy);box(b,2.2,13,13,6.6,7.5,0,M.enemyL);box(b,.7,1.5,7,7.9,10,0,E.amber);box(b,3,3,3,-3,1.5,-4,M.enemy);box(b,3,3,3,-3,1.5,4,M.enemy);box(b,3,3,3,3,1.5,-4,M.enemy);box(b,3,3,3,3,1.5,4,M.enemy);}
  else if(type==='flyer'){b.position.y=24;box(b,8,3,6,0,0,0,M.enemy);box(b,3,1.4,4,1,2,0,M.enemyL);g.userData.rotor=box(b,15,.6,2,0,2.6,0,M.enemyL);box(b,.8,1.4,2.4,4.2,0,0,E.amber);box(b,3,.6,3,0,-1.8,0,E.amberD);}
  else if(type==='carrier'){box(b,20,8,11,0,6.5,0,M.enemy);box(b,5,6,9,10,7.5,0,M.enemyL);box(b,.8,1.6,5,12.7,8,0,E.amber);for(let i=0;i<3;i++)box(b,3.2,2.4,3.2,-6+i*5.5,11.6,0,E.amber);box(b,20,3,13,0,1.5,0,M.black);}
  else{box(b,26,14,20,0,14,0,M.enemy);box(b,18,5,14,0,23.5,0,M.enemyL);box(b,1,8,8,13.3,14,0,E.amber);box(b,1.4,4,4,13.6,14,0,EB(2.4,1.9,1.1));box(b,14,3.4,3.4,14,23,0,M.enemy);box(b,3,10,22,-12,15,0,M.enemyL);
    for(const z of [-10,10])for(const x of [-9,0,9])box(b,3.4,8,3.4,x,4,z,M.enemy);}
  return g;}
/* ---------- billboards ---------- */
function spriteMat(canvasC,canvasE){const map=new THREE.CanvasTexture(canvasC);map.magFilter=map.minFilter=THREE.NearestFilter;map.generateMipmaps=false;
  const lit=document.createElement('canvas');lit.width=canvasC.width;lit.height=canvasC.height;const em=new THREE.CanvasTexture(lit);em.magFilter=em.minFilter=THREE.NearestFilter;em.generateMipmaps=false;
  const m=MS({map,color:0x848e9a,alphaTest:.5,roughness:1,metalness:0,emissiveMap:em,emissive:0xffffff,side:THREE.DoubleSide});
  const upd=()=>{const g=lit.getContext('2d');g.clearRect(0,0,lit.width,lit.height);g.globalAlpha=.07;g.drawImage(canvasC,0,0);g.globalAlpha=1;if(canvasE){g.globalCompositeOperation='lighter';for(let i=0;i<2;i++)g.drawImage(canvasE,0,0);g.globalCompositeOperation='source-over';}map.needsUpdate=true;em.needsUpdate=true;};
  upd();const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map,alphaTest:.5});return {m,dm,upd};}
const heroR0=HERO.render({x:0,y:0,face:1,walk:false,atkT:0,hit:0},0,0,true),heroS=spriteMat(heroR0.c,heroR0.e);
const heroM=new THREE.Mesh(new THREE.PlaneGeometry(52,46),heroS.m);heroM.customDepthMaterial=heroS.dm;heroM.castShadow=true;scene.add(heroM);
const solS=[spriteMat(SP.sol[0].c,SP.sol[0].e),spriteMat(SP.drop[0].c,SP.drop[0].e)];
function soldier(drop){const s=solS[drop?1:0],m=new THREE.Mesh(new THREE.PlaneGeometry(9,12),s.m);m.customDepthMaterial=s.dm;m.castShadow=true;return m;}
/* ---------- fx pools ---------- */
const flashes=[];for(let i=0;i<5;i++){const l=new THREE.PointLight(0xffffff,0,110,1.4);l.position.set(0,10,0);scene.add(l);flashes.push(l);}let fi=0;
function flash(x,y,z,col,int,dist){const l=flashes[fi=(fi+1)%flashes.length];l.position.set(x,y,z);l.color.set(col);l.intensity=int;l.distance=dist||110;}
const addM=(r,g,b)=>{const m=EB(r,g,b);m.transparent=true;m.blending=THREE.AdditiveBlending;m.depthWrite=false;m.side=THREE.DoubleSide;return m;};
const fxs=[];
function tracer(x0,y0,z0,x1,y1,z1,th,mat,life){const m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),mat);m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.lookAt(x1,y1,z1);m.scale.set(th,th,Math.hypot(x1-x0,y1-y0,z1-z0));scene.add(m);fxs.push({m,t:0,T:life,k:'t'});}
function ring(x,z,r0,r1,mat,life){const m=new THREE.Mesh(new THREE.RingGeometry(.82,1,40),mat);m.rotation.x=-Math.PI/2;m.position.set(x,.6,z);scene.add(m);fxs.push({m,t:0,T:life,k:'r',r0,r1});}
const AM={white:addM(1.6,1.9,1.9),teal:addM(.3,1.4,1.2),amber:addM(1.8,.9,.25),beam:EB(1.4,2.2,2.1)};
const PN=600,pgeo=new THREE.BufferGeometry(),ppos=new Float32Array(PN*3),pcol=new Float32Array(PN*3),pv=[];for(let i=0;i<PN;i++){pv.push({vx:0,vy:0,vz:0,l:0});ppos[i*3+1]=-99;}
pgeo.setAttribute('position',new THREE.BufferAttribute(ppos,3));pgeo.setAttribute('color',new THREE.BufferAttribute(pcol,3));
const pts=new THREE.Points(pgeo,new THREE.PointsMaterial({size:1.6,sizeAttenuation:false,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));pts.frustumCulled=false;scene.add(pts);let pi=0;
function burst(x,y,z,n,spd,r,g,b,life){for(let k=0;k<n;k++){const i=pi=(pi+1)%PN,a=Math.random()*6.283,e=Math.random()*1.2,v=spd*(.3+Math.random()*.7);ppos[i*3]=x;ppos[i*3+1]=y;ppos[i*3+2]=z;pcol[i*3]=r;pcol[i*3+1]=g;pcol[i*3+2]=b;const p=pv[i];p.vx=Math.cos(a)*Math.cos(e)*v;p.vz=Math.sin(a)*Math.cos(e)*v;p.vy=Math.sin(e)*v+10;p.l=life*(.5+Math.random()*.5);}}
// rain
const RN=380,rgeo=new THREE.BufferGeometry(),rpos=new Float32Array(RN*6),rs=[];for(let i=0;i<RN;i++)rs.push({x:-80+Math.random()*560,y:Math.random()*170,z:-60+Math.random()*330,v:230+Math.random()*90});
rgeo.setAttribute('position',new THREE.BufferAttribute(rpos,3));const rmat=new THREE.LineBasicMaterial({transparent:true,opacity:.32});rmat.color.setRGB(.42,.6,.72);const rain=new THREE.LineSegments(rgeo,rmat);rain.frustumCulled=false;scene.add(rain);

/* ---------- dynamic stage (driven by the sim state) ---------- */
const PADM=EB(.3,1.55,1.35),PADC=addM(.06,.3,.26);
const pads=[],tw={},en=new Map(),un=new Map(),shells=new Map(),bars=[],guides=[];
T.SLOT_POS.forEach((p,i)=>{const g=new THREE.Group();g.position.set(p[0],0,p[1]);box(g,24,2,15,0,1,0,M.metalD);box(g,24.4,1.2,.5,0,1,7.6,M.haz);g.userData.c=[];for(const [dx,dz] of [[-10,-6],[10,-6],[-10,6],[10,6]])g.userData.c.push(box(g,1.6,1,1.6,dx,2.4,dz,E.tealD));
  // buildable-pad highlight: glowing outline on the plate, a floating marker and a faint light column
  for(const q of [[26,.8,0,-8.6],[26,.8,0,8.6]])g.userData.c.push(box(g,q[0],.7,q[1],q[2],2.3,q[3],E.tealD));for(const x of [-13,13])g.userData.c.push(box(g,.8,.7,18,x,2.3,0,E.tealD));
  const bk=box(g,3.4,3.4,3.4,0,17,0,PADM,true);bk.rotation.set(.62,.78,0);g.userData.bk=bk;const col=new THREE.Mesh(new THREE.BoxGeometry(1.2,13,1.2),PADC);col.position.set(0,8.5,0);g.add(col);g.userData.col=col;
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(24,15),PADC);fl.rotation.x=-Math.PI/2;fl.position.y=2.2;g.add(fl);g.userData.fl=fl;scene.add(g);pads.push(g);tw[i]=null;});
for(const k of ['A','B']){const p=T.PATHS[k],end=k==='B'?70:p.len-10;let n=0;const o={};for(let i=8;i<end;i+=13){T.pathPos(p,i,(n%2?1:-1)*9.6,o);const m=box(scene,1.4,.9,1.4,Math.round(o.x),.45,Math.round(o.y),E.tealD,true);guides.push({m,k,n:n++});}}
const rally=new THREE.Mesh(new THREE.RingGeometry(.7,1,24),AM.teal);rally.rotation.x=-Math.PI/2;rally.visible=false;scene.add(rally);
const SLOW=addM(.15,.7,.6);
const EHT={scout:9,runner:7,armored:15,flyer:28,carrier:14,boss:28};
function scrX(X){return X-cam.position.x+RW/2;}function scrY(Y,Z){return RH/2-(Y-cam.position.y+K*(600-Z));}
function clearDyn(){for(const m of en.values())scene.remove(m);en.clear();for(const m of un.values())scene.remove(m);un.clear();for(const m of shells.values())scene.remove(m);shells.clear();
  for(const i in tw){if(tw[i]){scene.remove(tw[i]);tw[i]=null;}pads[i].visible=true;}for(const f of fxs)scene.remove(f.m);fxs.length=0;for(const l of flashes)l.intensity=0;heroM.visible=false;rally.visible=false;}
function sync(S,dt,ui){bars.length=0;ui=ui||{};
  const bLive=!!S&&(S.wave>=5||(S.wave===4&&!S.queue.length)),fl=.8+.2*Math.sin(vt*9)+.08*Math.sin(vt*23);
  gateL[0].intensity=S?1.9*fl:.7;gateL[1].intensity=bLive?1.9*fl:0;
  for(const q of guides){const live=q.k==='A'||bLive;const ph=((q.n*.5-vt*3)%7+7)%7;q.m.material=!live?M.black:ph<1?E.teal:E.tealD;}
  {const p=.62+.38*Math.sin(vt*3.2);PADM.color.setRGB(.3*p,1.55*p,1.35*p);PADC.color.setRGB(.07*p,.34*p,.3*p);}
  const low=!!S&&S.core<=6;coreL.color.setHex(low?0xff4a3d:0x3fe8d0);coreL.intensity=2.4*(low?.75+.25*Math.sin(vt*9):.93+.07*Math.sin(vt*2.2));
  if(!S){for(const i in tw){if(tw[i]){scene.remove(tw[i]);tw[i]=null;pads[i].visible=true;}const d=pads[i].userData;d.bk.visible=d.col.visible=d.fl.visible=false;for(const c of d.c)c.material=E.tealD;}heroM.visible=false;rally.visible=false;return;}
  rally.visible=false;
  for(const sl of S.slots){const t=sl.tower,key=t?t.type+t.lv:'';let g=tw[sl.i];
    if((g?g.userData.key:'')!==key){if(g)scene.remove(g);g=null;if(t){g=tower(t.type,t.lv);g.userData.key=key;g.position.set(sl.x,0,sl.y);scene.add(g);}tw[sl.i]=g;}
    const pad=pads[sl.i];pad.visible=!t;if(!t){const hot=ui.sel===sl.i||ui.hover===sl.i,can=ui.afford!==false;for(const c of pad.userData.c)c.material=hot?E.white:can?PADM:E.tealD;
      const d=pad.userData;d.bk.visible=d.col.visible=d.fl.visible=can||hot;d.bk.material=hot?E.white:PADM;d.bk.position.y=17+Math.sin(vt*2.4+sl.i)*1.4;d.bk.rotation.y+=dt*1.6;continue;}
    if(g.userData.head)g.userData.head.rotation.y=-t.ang;
    if(g.userData.orb){g.userData.fl=Math.max(0,(g.userData.fl||0)-dt);g.userData.orb.scale.setScalar(1+g.userData.fl*3);g.userData.orb.rotation.y+=dt*1.5;}
    if(t.units){if(ui.sel===sl.i){rally.visible=true;rally.position.set(t.rx,.7,t.ry);const r=5+((vt*6)%3);rally.scale.set(r,r,1);}
      for(const u of t.units){let m=un.get(u.id);if(!u.alive){if(m)m.visible=false;continue;}if(!m){m=soldier(false);m.userData.tw=sl.i;scene.add(m);un.set(u.id,m);}m.visible=true;m.position.set(Math.round(u.x)+(u.atkT>0?u.face:0),5,u.y);m.scale.x=u.face<0?-1:1;
        if(u.hp<u.max)bars.push({x:scrX(u.x),y:scrY(14,u.y),w:8,f:u.hp/u.max,e:0});}}}
  const live=new Set();for(const sl of S.slots)if(sl.tower&&sl.tower.units)for(const u of sl.tower.units)live.add(u.id);
  for(const u of S.drops){live.add(u.id);let m=un.get(u.id);if(!m){m=soldier(true);scene.add(m);un.set(u.id,m);}m.position.set(Math.round(u.x)+(u.atkT>0?u.face:0),5,u.y);m.scale.x=u.face<0?-1:1;if(u.hp<u.max)bars.push({x:scrX(u.x),y:scrY(14,u.y),w:8,f:u.hp/u.max,e:0});}
  for(const [id,m] of un)if(!live.has(id)){scene.remove(m);un.delete(id);}
  const seen=new Set();for(const e of S.enemies){seen.add(e.id);let m=en.get(e.id);if(!m){m=enemy(e.type);const sr=new THREE.Mesh(new THREE.RingGeometry(.6,1,16),SLOW);sr.rotation.x=-Math.PI/2;sr.position.y=.7;sr.scale.setScalar(T.ENEMIES[e.type].r+4);m.add(sr);m.userData.slow=sr;scene.add(m);en.set(e.id,m);}
    m.position.set(e.x,0,e.y);m.scale.x=e.face<0?-1:1;const b=m.userData.b;if(e.fly){b.position.y=24+Math.sin(vt*3+e.ph)*1.5;m.userData.rotor.rotation.y+=dt*40;}else b.position.y=e.blk?0:Math.abs(Math.sin(e.d*.45+e.ph))*.9;
    b.position.x=e.atkT>0?2:0;m.userData.glow.visible=!!FX.mark;m.userData.slow.visible=e.slow>0;
    bars.push({x:scrX(e.x),y:scrY(EHT[e.type]*ESC[e.type]+3,e.y),w:Math.max(9,T.ENEMIES[e.type].r*2.6),f:Math.max(0,e.hp/e.max),e:1,hit:e.hit>0,type:e.type,rem:e.rem});}
  for(const [id,m] of en)if(!seen.has(id)){scene.remove(m);en.delete(id);}
  const seenS=new Set();for(const s of S.shells){seenS.add(s);let m=shells.get(s);if(!m){m=new THREE.Mesh(new THREE.BoxGeometry(2.4,2.4,2.4),E.white);scene.add(m);shells.set(s,m);}const q=s.t/s.T;m.position.set(s.x0+(s.x-s.x0)*q,28*(1-q)+Math.sin(q*Math.PI)*46,s.y0+12+(s.y-s.y0-12)*q);}
  for(const [s,m] of shells)if(!seenS.has(s)){scene.remove(m);shells.delete(s);}
  const h=S.hero;heroM.visible=h.alive;if(h.alive){const r=HERO.render(h,vt,dt);heroS.upd();heroM.position.set(Math.round(h.x),r.oy-23,h.y);if(h.hp<h.max)bars.push({x:scrX(h.x),y:scrY(37,h.y),w:14,f:h.hp/h.max,e:0});}
}
function slotKey(S,x,y){for(const sl of S.slots)if(sl.x===x&&sl.y===y)return sl.i;return -1;}
function event(e,S){switch(e.k){
  case 'pulse':{const c=Math.cos(e.ang),s=Math.sin(e.ang),mx=e.x+c*18,mz=e.y+s*18,my=28;tracer(mx,my,mz,e.tx,5,e.ty+3,.9,AM.beam,.06);flash(mx,my,mz,0x9ffff0,1.5,70);burst(e.tx,4,e.ty+3,2,30,.8,1.6,1.5,.2);break;}
  case 'lance':{const g=tw[slotKey(S,e.x,e.y)],oy=g?g.userData.oy:34;tracer(e.x,oy,e.y,e.tx,5,e.ty+3,1.5+e.lv*.5,AM.beam,.2);flash(e.tx,8,e.ty,0x7ffff0,3.2,95);ring(e.tx,e.ty,1,9+e.lv*3,AM.teal,.25);burst(e.tx,5,e.ty,6,40,.5,1.6,1.4,.3);if(g)g.userData.fl=.2;break;}
  case 'mortar':flash(e.x,30,e.y,0xcffff5,1.6,60);burst(e.x,30,e.y,4,14,.5,.6,.65,.5);break;
  case 'boom':flash(e.x,10,e.y,0xbffff0,5,130);ring(e.x,e.y,e.r*.3,e.r,AM.white,.3);if(e.emp)ring(e.x,e.y,e.r*.5,e.r*1.3,AM.teal,.5);burst(e.x,3,e.y,14,60,1.2,1.9,1.8,.4);break;
  case 'kill':{const big=e.type==='boss'||e.type==='carrier';flash(e.x,8+(e.fly?20:0),e.y,0xffa040,big?5:2.2,big?150:70);burst(e.x,5+(e.fly?22:0),e.y,big?30:7,big?70:40,2,1,.3,big?.8:.4);if(big)ring(e.x,e.y,3,e.type==='boss'?40:16,AM.amber,.5);break;}
  case 'melee':if(e.hero){flash(e.x,12,e.y,0x7ffff0,1.6,60);ring(e.ux+e.face*6,e.uy,3,11,AM.white,.14);}burst(e.x,6,e.y,2,26,1.4,1.9,1.8,.2);break;
  case 'ehit':burst(e.x,7,e.y,2,24,2,1,.3,.2);break;
  case 'sweep':flash(e.x,12,e.y,0xaffff5,3.5,100);ring(e.x,e.y,4,e.r+3,AM.white,.3);break;
  case 'unitdown':burst(e.x,6,e.y,e.hero?18:7,40,.5,1.6,1.4,.45);if(e.hero)flash(e.x,12,e.y,0x7ffff0,3,90);break;
  case 'respawn':ring(e.x,e.y,9,2,AM.teal,.4);break;
  case 'build':ring(e.x,e.y,3,20,AM.white,.4);flash(e.x,16,e.y,0x7ffff0,3,90);burst(e.x,3,e.y,12,26,.5,1.6,1.4,.6);break;
  case 'upgrade':ring(e.x,e.y,20,3,AM.teal,.45);flash(e.x,22,e.y,0xcffff8,4,100);burst(e.x,6,e.y,16,34,1.2,1.9,1.8,.6);break;
  case 'sell':burst(e.x,8,e.y,12,30,.5,.6,.65,.5);break;
  case 'rally':ring(e.x,e.y,10,2,AM.white,.35);break;
  case 'leak':flash(T.CORE.x-6,20,T.CORE.y,0xff4030,7,200);ring(T.CORE.x-12,T.CORE.y,4,30,AM.amber,.5);break;
  case 'strike':{const m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),AM.white);m.position.set(e.x,170,e.y);m.scale.set(7,340,7);scene.add(m);fxs.push({m,t:0,T:.42,k:'c'});flash(e.x,22,e.y,0xcffff8,11,260);ring(e.x,e.y,6,e.r*1.3,AM.white,.5);ring(e.x,e.y,4,e.r*2,AM.teal,.7);burst(e.x,4,e.y,50,110,1.4,2,1.9,.7);break;}
  case 'drop':for(let i=0;i<2;i++)tracer(e.x+(i?5:-5),120,e.y+(i?3:-3),e.x+(i?5:-5),2,e.y+(i?3:-3),1.2,AM.beam,.16);ring(e.x,e.y,2,15,AM.white,.5);flash(e.x,10,e.y,0x9ffff0,3,90);break;
  case 'recall':burst(e.x,6,e.y,5,20,.2,.8,.7,.4);break;}}
function fxStep(dt){vt+=dt;U.uTime.value=vt;for(const l of flashes)l.intensity*=Math.pow(.0009,dt);
  for(let i=fxs.length-1;i>=0;i--){const f=fxs[i];f.t+=dt;const q=f.t/f.T;if(q>=1){scene.remove(f.m);f.m.geometry.dispose();fxs.splice(i,1);continue;}
    if(f.k==='r'){const r=f.r0+(f.r1-f.r0)*(1-(1-q)*(1-q));f.m.scale.set(r,r,1);f.m.visible=q<.8||((f.t*40|0)&1)===0;}else if(f.k==='c'){const w=7*(1-q);f.m.scale.x=f.m.scale.z=Math.max(.6,w);}}
  for(let i=0;i<PN;i++){const p=pv[i];if(p.l<=0)continue;p.l-=dt;if(p.l<=0){ppos[i*3+1]=-99;continue;}ppos[i*3]+=p.vx*dt;ppos[i*3+1]=Math.max(.5,ppos[i*3+1]+p.vy*dt);ppos[i*3+2]+=p.vz*dt;p.vy-=70*dt;p.vx*=1-2*dt;p.vz*=1-2*dt;}
  pgeo.attributes.position.needsUpdate=true;pgeo.attributes.color.needsUpdate=true;
  rain.visible=!!FX.rain;if(FX.rain){for(let i=0;i<RN;i++){const r=rs[i];r.y-=r.v*dt;if(r.y<0){r.y=150+Math.random()*30;r.x=-80+Math.random()*560;r.z=-60+Math.random()*330;}rpos[i*6]=r.x;rpos[i*6+1]=r.y;rpos[i*6+2]=r.z;rpos[i*6+3]=r.x-.8;rpos[i*6+4]=r.y+5;rpos[i*6+5]=r.z;}rgeo.attributes.position.needsUpdate=true;}}
/* ---------- post ---------- */
const qcam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qscene=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);qscene.add(quad);
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const SM=(fs,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false});
const mBright=SM('uniform sampler2D t;uniform vec2 px;varying vec2 vUv;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(mod(float(i),2.)-.5,floor(float(i)/2.)-.5)*px;c+=max(texture2D(t,vUv+o).rgb-.92,0.);}gl_FragColor=vec4(c*.25,1.);}',{t:{value:null},px:{value:new THREE.Vector2()}});
const mBlur=SM('uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.38).rgb+texture2D(t,vUv-d*1.38).rgb)*.316;c+=(texture2D(t,vUv+d*3.23).rgb+texture2D(t,vUv-d*3.23).rgb)*.07;gl_FragColor=vec4(c,1.);}',{t:{value:null},d:{value:new THREE.Vector2()}});
const mFinal=SM('uniform sampler2D tS,tB;uniform vec2 uRes;uniform float uBloom;varying vec2 vUv;void main(){vec2 p=(floor(vUv*uRes)+.5)/uRes;vec3 c=texture2D(tS,p).rgb+texture2D(tB,vUv).rgb*uBloom;c=c/(1.+max(c-.75,0.)*.8);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.14);c=mix(c,c*vec3(.9,1.03,1.1),smoothstep(.45,0.,l));c=pow(max(c,0.),vec3(.9));vec2 q=vUv-.5;c*=1.-dot(q,q)*.75;gl_FragColor=vec4(c,1.);}',{tS:{value:null},tB:{value:null},uRes:U.uRes,uBloom:{value:1}});
function pass(mat,target){quad.material=mat;renderer.setRenderTarget(target);renderer.render(qscene,qcam);}
function mkTargets(){for(const r of [rtScene,rtRefl,rtA,rtB])if(r)r.dispose();const half=!!renderer.capabilities.isWebGL2||!!renderer.extensions.get('OES_texture_half_float');const o=Object.assign({},rtOpt,{type:half?THREE.HalfFloatType:THREE.UnsignedByteType});
  rtScene=new THREE.WebGLRenderTarget(RW,RH,o);rtRefl=new THREE.WebGLRenderTarget(RW,RH,o);const b=Object.assign({},o,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false});
  rtA=new THREE.WebGLRenderTarget(RW>>1,RH>>1,b);rtB=new THREE.WebGLRenderTarget(RW>>1,RH>>1,b);U.uRes.value.set(RW,RH);}

/* ---------- api ---------- */
function render(shake){
  if(shake){cam.position.x+=Math.round((Math.random()*2-1)*shake);cam.position.y+=Math.round((Math.random()*2-1)*shake);cam.updateMatrixWorld();}
  if(FX.refl){ground.visible=false;skirt.visible=false;scene.scale.y=-1;scene.updateMatrixWorld(true);renderer.setRenderTarget(rtRefl);renderer.setClearColor(0x000000,1);renderer.clear();renderer.render(scene,cam);scene.scale.y=1;scene.updateMatrixWorld(true);ground.visible=true;skirt.visible=true;}
  renderer.setRenderTarget(rtScene);renderer.setClearColor(FOGC,1);renderer.clear();renderer.render(scene,cam);
  mBright.uniforms.t.value=rtScene.texture;mBright.uniforms.px.value.set(1/RW,1/RH);pass(mBright,rtA);
  for(const st of [1,2.2]){mBlur.uniforms.t.value=rtA.texture;mBlur.uniforms.d.value.set(st/(RW>>1),0);pass(mBlur,rtB);mBlur.uniforms.t.value=rtB.texture;mBlur.uniforms.d.value.set(0,st/(RH>>1));pass(mBlur,rtA);}
  mFinal.uniforms.tS.value=rtScene.texture;mFinal.uniforms.tB.value=rtA.texture;pass(mFinal,null);}
function applyFx(){moon.castShadow=!!FX.shadow;scene.fog.far=FX.fog?1500:1e6;scene.fog.near=FX.fog?430:9e5;U.uRefl.value=FX.refl?1:0;mFinal.uniforms.uBloom.value=FX.bloom?1:0;}
window.STAGE={FX,bars,SP,
  setRes(w,h,scale){RW=w;RH=h;mkTargets();renderer.setPixelRatio(1);renderer.setSize(RW*scale,RH*scale,false);applyFx();setCam();},
  setCam(x,z){camX=x;camZ=z;setCam();},get K(){return K;},get RW(){return RW;},get RH(){return RH;},get camY(){return cam.position.y;},get camPX(){return cam.position.x;},
  limits(){const zh0=(RH/2-YOFF-52)/K-8,zh1=H+16-(RH/2+YOFF)/K;return {x0:Math.min(W/2,RW/2-24),x1:Math.max(W/2,W+24-RW/2),z0:Math.min(zh0,(zh0+zh1)/2),z1:Math.max(zh1,(zh0+zh1)/2)};},
  scrX,scrY,groundAt(px,py){return {x:px-RW/2+cam.position.x,y:600-((RH/2-py)+cam.position.y)/K};},
  towerH(i){return tw[i]?tw[i].userData.h:0;},sync,event,fxStep,render,applyFx,reset:clearDyn,canvas};
})();
