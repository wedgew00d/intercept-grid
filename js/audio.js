/* synthesized sound: all Web Audio, no files. build(ac) works on a live or an offline context. */
(function(G){
'use strict';
const SV={pulse: 0.2919, lance: 0.3081, mortar: 0.1823, boom: 0.3025, kill: 0.4017, bigkill: 0.3704, leak: 0.7462, hit: 0.4321, slash: 0.4005, sweep: 0.3476, ehit: 0.1823, down: 0.3599, build: 0.3049, upgrade: 0.4697, sell: 0.3304, select: 0.1727, deny: 0.233, wave: 0.3361, charge: 0.3714, strike: 0.297, drop: 0.3019, comm: 0.2525, win: 0.612, lose: 0.6806};
const LT={pad: 0.033, arp: 0.241, bass: 0.2105, drum: 0.126, lead: 0.2838};
const MIN={pulse:.055,hit:.07,kill:.045,ehit:.09,boom:.08,lance:.06,slash:.08,select:.03,mortar:.08};
const mtof=m=>440*Math.pow(2,(m-69)/12);
const CH=[[52,55,59],[52,55,59],[48,52,55],[48,52,55],[45,48,52],[45,48,52],[47,50,54],[50,54,57]];
const BPM=104,STEP=60/BPM/4;
function build(ac){
  const nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),nd=nb.getChannelData(0);let s=1234567;for(let i=0;i<nd.length;i++){s=(s*1664525+1013904223)>>>0;nd[i]=s/2147483648-1;}
  const bgm=ac.createGain(),se=ac.createGain(),hp1=ac.createBiquadFilter(),hp2=ac.createBiquadFilter(),cmp=ac.createDynamicsCompressor();
  hp1.type=hp2.type='highpass';hp1.frequency.value=hp2.frequency.value=85;cmp.threshold.value=-10;cmp.ratio.value=6;cmp.attack.value=.003;cmp.release.value=.12;
  bgm.connect(hp1);hp1.connect(ac.destination);se.connect(cmp);cmp.connect(hp2);hp2.connect(ac.destination);
  const lay={};for(const k in LT){lay[k]=ac.createGain();lay[k].gain.value=0;lay[k].connect(bgm);}
  function osc(dest,type,f0,f1,t,dur,gain,att){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+(att||.004));g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(dest);o.start(t);o.stop(t+dur+.02);return g;}
  function noise(dest,t,dur,gain,type,f0,f1,q,att){const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=nb;n.loop=true;f.type=type;f.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,t+dur);f.Q.value=q||.8;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+(att||.003));g.gain.exponentialRampToValueAtTime(.0001,t+dur);n.connect(f);f.connect(g);g.connect(dest);n.start(t,(t*7.13)%0.9);n.stop(t+dur+.02);}
  const FX={
    pulse(d,t,v){noise(d,t,.05,.5*v,'bandpass',2600,1400,2);osc(d,'square',950,280,t,.05,.16*v);},
    lance(d,t,v){osc(d,'sawtooth',1500,200,t,.24,.2*v);osc(d,'sine',2400,800,t,.2,.2*v);noise(d,t,.09,.25*v,'highpass',4000);},
    mortar(d,t,v){osc(d,'sine',190,90,t,.2,.7*v);noise(d,t,.13,.5*v,'lowpass',700,300);},
    boom(d,t,v){noise(d,t,.5,.9*v,'lowpass',1400,140);osc(d,'triangle',170,90,t,.32,.6*v);noise(d,t,.06,.4*v,'bandpass',2500,2500,1);},
    kill(d,t,v){osc(d,'square',560,150,t,.1,.2*v);noise(d,t,.07,.3*v,'bandpass',1900,900,1.5);},
    bigkill(d,t,v){noise(d,t,.8,1*v,'lowpass',1600,110);osc(d,'triangle',230,90,t,.55,.7*v);for(let i=1;i<4;i++)noise(d,t+i*.08,.12,.5*v,'bandpass',900+i*500,500,2);},
    leak(d,t,v){for(let i=0;i<3;i++){osc(d,'square',i%2?330:440,0,t+i*.13,.12,.25*v);}noise(d,t,.3,.3*v,'lowpass',500,200);},
    hit(d,t,v){noise(d,t,.045,.4*v,'bandpass',1300,900,2);osc(d,'square',300,180,t,.04,.12*v);},
    slash(d,t,v){noise(d,t,.11,.45*v,'bandpass',5200,1500,1.4);osc(d,'sawtooth',900,300,t,.07,.1*v);osc(d,'sine',3100,2400,t,.09,.06*v);},
    sweep(d,t,v){noise(d,t,.24,.6*v,'bandpass',4600,900,1.2);osc(d,'triangle',360,140,t,.22,.35*v);osc(d,'sine',2600,1800,t,.2,.08*v);},
    ehit(d,t,v){osc(d,'square',190,120,t,.06,.2*v);noise(d,t,.04,.2*v,'bandpass',700,500,2);},
    down(d,t,v){osc(d,'triangle',330,95,t,.34,.35*v);noise(d,t,.2,.3*v,'lowpass',900,300);},
    build(d,t,v){noise(d,t,.03,.3*v,'highpass',3000);osc(d,'triangle',440,0,t,.09,.3*v);osc(d,'triangle',660,0,t+.08,.14,.3*v);},
    upgrade(d,t,v){[523,659,880].forEach((f,i)=>osc(d,'triangle',f,0,t+i*.07,.16,.3*v));osc(d,'sine',1760,0,t+.21,.25,.12*v);},
    sell(d,t,v){osc(d,'triangle',660,0,t,.08,.3*v);osc(d,'triangle',440,0,t+.07,.14,.3*v);},
    select(d,t,v){osc(d,'sine',980,0,t,.05,.3*v);osc(d,'sine',1960,0,t,.03,.1*v);},
    deny(d,t,v){osc(d,'square',170,150,t,.11,.25*v);},
    wave(d,t,v){osc(d,'sawtooth',220,0,t,.7,.2*v,.06);osc(d,'sawtooth',277.2,0,t,.7,.14*v,.06);osc(d,'sine',110,0,t,.7,.3*v,.05);osc(d,'sawtooth',329.6,0,t+.22,.5,.16*v,.04);},
    charge(d,t,v){osc(d,'sine',280,1900,t,.7,.3*v,.3);noise(d,t,.7,.2*v,'bandpass',600,5000,3,.4);},
    strike(d,t,v){noise(d,t,1,1*v,'lowpass',3600,120);osc(d,'sine',150,88,t,.7,.8*v);osc(d,'sawtooth',1700,110,t,.34,.3*v);noise(d,t,.08,.6*v,'highpass',5000);},
    drop(d,t,v){noise(d,t,.26,.4*v,'bandpass',700,3400,2,.15);osc(d,'sine',150,95,t+.26,.12,.5*v);},
    comm(d,t,v){osc(d,'sine',1320,0,t,.06,.3*v);osc(d,'sine',1760,0,t+.07,.09,.3*v);},
    win(d,t,v){[64,67,71,76].forEach((m,i)=>osc(d,'triangle',mtof(m),0,t+i*.14,.5,.3*v));},
    lose(d,t,v){[59,55,52].forEach((m,i)=>osc(d,'sawtooth',mtof(m),0,t+i*.22,.6,.2*v,.03));}
  };
  const lastT={};
  function sfx(name,at){const f=FX[name];if(!f)return;const t=at!==undefined?at:ac.currentTime+.005;if(MIN[name]&&lastT[name]!==undefined&&t-lastT[name]<MIN[name])return;lastT[name]=t;f(se,t,SV[name]);}
  function step(i,t,level){ // i: 16th index
    const bar=(i>>4)&7,st=i&15,ch=CH[bar];
    if(st===0){for(const m of ch){const o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),D=STEP*16;o.type='sine';o2.type='triangle';o.frequency.value=mtof(m);o2.frequency.value=mtof(m+12)*1.003;
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.11,t+.5);g.gain.linearRampToValueAtTime(.07,t+D*.7);g.gain.linearRampToValueAtTime(0,t+D+.25);const g2=ac.createGain();g2.gain.value=.25;o.connect(g);o2.connect(g2);g2.connect(g);g.connect(lay.pad);o.start(t);o2.start(t);o.stop(t+D+.3);o2.stop(t+D+.3);}}
    if(st%2===0){const pat=[0,1,2,1,0,2,1,2],n=ch[pat[(st>>1)&7]]+12+(((st>>1)===5)?12:0),acc=st%8===0?1:.6;
      const o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='triangle';o.frequency.value=mtof(n);f.type='lowpass';f.frequency.setValueAtTime(2600,t);f.frequency.exponentialRampToValueAtTime(600,t+.2);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16*acc,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+.26);o.connect(f);f.connect(g);g.connect(lay.arp);o.start(t);o.stop(t+.3);}
    if(st%2===0){const root=[52,52,48,48,45,45,47,50][bar],m=(st===6||st===14)?root+7:root,hz=mtof(m)<109?mtof(m+12):mtof(m);
      const o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.value=hz;f.type='lowpass';f.frequency.setValueAtTime(900,t);f.frequency.exponentialRampToValueAtTime(260,t+.16);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(f);f.connect(g);g.connect(lay.bass);o.start(t);o.stop(t+.24);}
    if(st%4===0)osc(lay.drum,'sine',165,98,t,.11,.5);
    if(st===4||st===12){noise(lay.drum,t,.1,.3,'bandpass',1900,1500,.9);osc(lay.drum,'triangle',230,170,t,.06,.15);}
    if(st%2===0)noise(lay.drum,t,.03,st%4===2?.16:.07,'highpass',7000);
    if(st===0&&(bar&1)===0){for(const m of ch){const o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.value=mtof(m+12);f.type='lowpass';f.frequency.setValueAtTime(3200,t);f.frequency.exponentialRampToValueAtTime(500,t+.5);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.1,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.7);o.connect(f);f.connect(g);g.connect(lay.lead);o.start(t);o.stop(t+.75);}}
    if(bar===7&&st>=12)osc(lay.lead,'sine',[196,165,147,123][st-12],0,t,.12,.3);
  }
  function setLevel(level,t,fast){const tg={pad:LT.pad*(level?.8:1),arp:LT.arp*(level?1:.8),bass:level?LT.bass:0,drum:level?LT.drum:0,lead:level>1?LT.lead:0};
    for(const k in tg){if(fast)lay[k].gain.setValueAtTime(tg[k],t);else lay[k].gain.setTargetAtTime(tg[k],t,.35);}}
  return {bgm,se,sfx,step,setLevel,FX,lay};
}
let ac=null,B=null,level=0,next=0,idx=0,timer=null,vol={bgm:50,se:60};
const KB=1.19,KS=1;
function applyVol(){if(!B)return;B.bgm.gain.value=KB*Math.pow(vol.bgm/50,1.6);B.se.gain.value=KS*Math.pow(vol.se/60,1.6);}
function tick(){if(!ac||ac.state!=='running')return;if(next<ac.currentTime)next=ac.currentTime+.06;while(next<ac.currentTime+.7){B.step(idx,next,level);idx=(idx+1)%128;next+=STEP;}}
const AUD={
  init(){if(ac){if(ac.state==='suspended'&&!document.hidden)ac.resume();return;}
    try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch(e){ac=null;return;}
    B=build(ac);applyVol();B.setLevel(level,ac.currentTime,true);next=ac.currentTime+.1;timer=setInterval(tick,200);
    document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend();else ac.resume();});},
  sfx(n){if(B&&ac.state==='running')B.sfx(n);},
  music(l){level=l;if(B)B.setLevel(l,ac.currentTime);},
  setVol(b,s){vol.bgm=b;vol.se=s;applyVol();},
  _build:build,_STEP:STEP,_SV:SV,_LT:LT,_K:{KB,KS}
};
G.AUD=AUD;
})(window);
