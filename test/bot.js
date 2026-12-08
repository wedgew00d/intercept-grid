require('../js/sim.js');const T=globalThis.TD;
const PLANS={
 naive:[[1,'pulse'],[2,'pulse'],[4,'pulse'],[7,'pulse'],[6,'pulse'],[9,'pulse'],[0,'pulse'],[3,'pulse'],[10,'pulse'],[5,'pulse']],
 mixed:[[1,'pulse'],[2,'bay'],[4,'mortar'],[7,'lance'],[6,'bay'],[9,'pulse'],[0,'pulse'],[3,'mortar'],[10,'lance'],[5,'pulse'],[8,'pulse']]
};
function run(seed,plan,skills){
  const S=T.newGame(seed);let pi=0,t=0;const P=PLANS[plan];
  if(skills)T.heroMove(S,205,140);
  let guard=0;S.cw=[];
  while(!S.over&&guard++<60*60*30){
    if(S.wave===0&&S.t>2)T.startWave(S);
    if(guard%15===0){
      // build next in plan, else upgrade lowest level cheapest
      let acted=true,n=0;
      while(acted&&n++<4){acted=false;
        if(pi<P.length){if(S.gold>=T.TOWERS[P[pi][1]].cost[0]){T.build(S,P[pi][0],P[pi][1]);pi++;acted=true;}
          else if(pi>=4){ // interleave upgrades
            let best=null;for(const sl of S.slots){const tw=sl.tower;if(tw&&tw.lv<1){const c=T.TOWERS[tw.type].cost[tw.lv+1];if(!best||c<best.c)best={i:sl.i,c};}}
            if(best&&S.gold>=best.c+40&&S.wave>=4){T.upgrade(S,best.i);acted=true;}}}
        else{let best=null;for(const sl of S.slots){const tw=sl.tower;if(tw&&tw.lv<2){const c=T.TOWERS[tw.type].cost[tw.lv+1]+tw.lv*1000;if(!best||c<best.c)best={i:sl.i,c:c,cost:T.TOWERS[tw.type].cost[tw.lv+1]};}}
          if(best&&S.gold>=best.cost){T.upgrade(S,best.i);acted=true;}}
      }
      if(skills&&S.strikeCd<=0&&S.enemies.length){
        let best=null,bn=0;for(const e of S.enemies){let n=0;for(const f of S.enemies)if(Math.hypot(e.x-f.x,e.y-f.y)<24)n+=f.max/40;if(n>bn){bn=n;best=e;}}
        if(best&&bn>=4)T.castStrike(S,best.x,best.y);}
      if(skills&&S.dropCd<=0){let lead=null;for(const e of S.enemies)if(!e.fly&&(!lead||e.rem<lead.rem))lead=e;if(lead&&lead.rem<200)T.castDrop(S,lead.x,lead.y);}
    }
    T.step(S,1/60);for(const e of S.ev)if(e.k==='wave')S.cw[e.n]=S.core;S.ev.length=0;
  }
  return S;
}
const N=+process.argv[2]||60;
for(const [plan,sk] of [['naive',false],['mixed',false],['mixed',true]]){
  let win=0,core=0,time=0;const lostAt={};const cw=Array(11).fill(0);
  for(let s=1;s<=N;s++){const S=run(s*7+3,plan,sk);if(S.over===1){win++;core+=S.core;}else lostAt[S.wave]=(lostAt[S.wave]||0)+1;time+=S.t;for(let i=1;i<=10;i++)cw[i]+=(S.cw[i]===undefined?0:S.cw[i]);}
  console.log(plan,sk?'+skills':'',`win ${win}/${N}`,'avgCoreOnWin',win?(core/win).toFixed(1):'-','avgTime',(time/N).toFixed(0),'lostAt',JSON.stringify(lostAt),'coreAtWaveStart',cw.slice(1).map(v=>(v/N).toFixed(0)).join(' '));
}
