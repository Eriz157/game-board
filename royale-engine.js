/* SNAKE ROYALE - logika murni (tanpa DOM). Gerak kontinu 360 derajat, langkah simulasi tetap 1/120 detik. */
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.Royale=f()})(this,function(){
'use strict';
const W=1600,H=1000,SEG=8,SUB=1/120;
const SPEED=165,BOOST_MUL=1.9,FX_MUL=1.5,TURN=4.4,TURN_BOOST=3.4;
const START_MASS=12,MIN_MASS=5,BOOST_MIN=8,DRAIN=3.2;   /* NOS: mulai dari massa 8, memakan 3,2 segmen per detik */
const DUR={speed:5,shield:8,magnet:6,ghost:4};
const LIFE={golden:10,speed:10,poison:14,pow:12};
const POW=['shield','speed','magnet','ghost'];
const NAMES=['Cyan','Hijau','Ungu','Oranye'];
const HEX=['#22e4ff','#5dff4a','#b46bff','#ff8a1f'];
const FR={normal:7,drop:5,golden:11,speed:9,poison:9};
const radius=m=>9+Math.min(8,m*.055);
const TAU=Math.PI*2;
const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};

function create(o){
  const rng=o.rng||Math.random;
  const G={W,H,SEG,rng,time:0,limit:o.limit||0,acc:0,snakes:[],foods:[],pows:[],events:[],over:false,winner:-1,draw:false,ranking:[],
    shrinkAt:o.shrinkAt||0,inset:0,warn:false,nid:1,tick:0,nextGolden:0,nextSpeed:0,nextPoison:0,nextPow:0,nextFood:0};
  const active=o.active||[true,true,false,false];
  const spawn=[[260,240],[W-260,H-240],[W-260,240],[260,H-240]];
  let ci=0;
  for(let i=0;i<4;i++){
    const s={i,on:!!active[i],alive:!!active[i],bot:!!(o.bots&&o.bots[i]),auto:false,x:0,y:0,ang:0,aim:0,boost:false,boosting:false,
      mass:START_MASS,pts:[],score:0,eaten:0,diedAt:null,cause:'',eff:{shield:0,speed:0,magnet:0,ghost:0},inv:0,peak:START_MASS,
      skill:.55+rng()*.45,think:0,bt:0,bb:0};
    if(s.on){
      const [sx,sy]=spawn[ci++];s.x=sx;s.y=sy;
      s.ang=Math.atan2(H/2-sy,W/2-sx)+.5;s.aim=s.ang;
      for(let k=0;k<START_MASS;k++)s.pts.push({x:sx-Math.cos(s.ang)*SEG*k,y:sy-Math.sin(s.ang)*SEG*k});
    }
    G.snakes.push(s);
  }
  G.count=G.snakes.filter(s=>s.on).length;
  G.nextGolden=8+rng()*6;G.nextSpeed=12+rng()*6;G.nextPoison=6+rng()*5;G.nextPow=5+rng()*3;
  const ev=e=>G.events.push(e);
  const alive=()=>G.snakes.filter(s=>s.alive);G.alive=alive;
  const rect=()=>({x0:G.inset,y0:G.inset,x1:W-G.inset,y1:H-G.inset});G.rect=rect;
  const countKind=k=>G.foods.filter(f=>f.k===k).length;

  function freeSpot(){
    const r=rect(),heads=alive().map(s=>s);
    for(let n=0;n<80;n++){
      const x=r.x0+50+rng()*(r.x1-r.x0-100),y=r.y0+50+rng()*(r.y1-r.y0-100);
      if(heads.some(s=>(s.x-x)**2+(s.y-y)**2<130*130))continue;
      if(G.foods.some(f=>(f.x-x)**2+(f.y-y)**2<30*30))continue;
      return{x,y};
    }
    return null;
  }
  function addFood(k,life){const c=freeSpot();if(!c)return;G.foods.push({id:G.nid++,k,x:c.x,y:c.y,born:G.time,life:life||0});ev({t:'spawn',k,x:c.x,y:c.y})}
  function addPow(){const c=freeSpot();if(!c)return;const k=POW[rng()*4|0];G.pows.push({id:G.nid++,k,x:c.x,y:c.y,born:G.time,life:LIFE.pow});ev({t:'spawnp',k,x:c.x,y:c.y})}
  const target=()=>12+8*alive().length;
  for(let n=0;n<target();n++){const c=freeSpot();if(c)G.foods.push({id:G.nid++,k:'normal',x:c.x,y:c.y,born:0,life:0})}

  /* ---------- kontrol ---------- */
  G.setAim=(i,a)=>{const s=G.snakes[i];if(s&&s.alive&&isFinite(a))s.aim=a};
  G.setBoost=(i,b)=>{const s=G.snakes[i];if(s)s.boost=!!b};

  /* ---------- bot ---------- */
  function botThink(s){
    const r=radius(s.mass),R=rect();
    const others=G.snakes.filter(o=>o.alive&&o!==s);
    let best=0,bs=-1e9;
    const goods=G.foods.filter(f=>f.k!=='poison').concat(G.pows);
    /* makanan paling menarik di depan */
    let tf=null,tv=-1;
    for(const f of goods){const d=Math.hypot(f.x-s.x,f.y-s.y);if(d>520)continue;
      const w=(f.k==='golden'?3:f.k==='normal'||f.k==='drop'?1:1.6)/(d+40);if(w>tv){tv=w;tf=f}}
    const fa=tf?Math.atan2(tf.y-s.y,tf.x-s.x):null;
    for(let c=-8;c<=8;c++){
      const off=c*.16,a=s.ang+off;let v=0;
      for(const d of[35,75,125,190]){
        const px=s.x+Math.cos(a)*d,py=s.y+Math.sin(a)*d,wt=1+(190-d)/120;
        if(px<R.x0+r+12||px>R.x1-r-12||py<R.y0+r+12||py>R.y1-r-12)v-=90*wt;
        if(!s.eff.ghost)for(const o of others){
          const ro=radius(o.mass)+r+10;
          if((o.x-px)**2+(o.y-py)**2<(ro+16)**2)v-=70*wt;
          for(let k=2;k<o.pts.length;k+=2){const q=o.pts[k];if((q.x-px)**2+(q.y-py)**2<ro*ro){v-=60*wt;break}}
        }
        for(let k=Math.ceil(r*3/SEG)+3;k<s.pts.length;k+=2){const q=s.pts[k];if((q.x-px)**2+(q.y-py)**2<(r*2.2)**2){v-=45*wt;break}}
      }
      if(fa!==null)v+=Math.cos(angDiff(a,fa))*28*(.6+s.skill*.4);
      v-=Math.abs(off)*3;v+=rng()*2.5*(1.3-s.skill);
      if(v>bs){bs=v;best=off}
    }
    s.aim=s.ang+best*1.3;
    /* NOS: sesekali saat aman dan cukup panjang */
    if(s.bb>0)s.bb-=.08;
    else if(s.mass>28&&bs>-5&&rng()<.012*s.skill)s.bb=1.2;
    s.boost=s.bb>0&&bs>-10&&s.mass>BOOST_MIN+4;
  }

  /* ---------- kematian ---------- */
  function kill(s,cause,by){
    if(!s.alive)return;
    s.alive=false;s.diedAt=G.time;s.cause=cause;s.boosting=false;
    const pts=s.pts.map(p=>({x:p.x,y:p.y}));
    ev({t:'die',i:s.i,cause,by:by===undefined?-1:by,pts,x:s.x,y:s.y,r:radius(s.mass)});
    /* ular yang mati meninggalkan butiran makanan */
    for(let k=2;k<pts.length&&G.foods.length<220;k+=3)G.foods.push({id:G.nid++,k:'drop',c:s.i,x:pts[k].x+(rng()-.5)*10,y:pts[k].y+(rng()-.5)*10,born:G.time,life:0});
  }

  function move(s){
    const sp=s.boost&&s.mass>BOOST_MIN;
    s.boosting=sp;
    if(sp){s.mass=Math.max(MIN_MASS,s.mass-DRAIN*SUB)}
    const mul=Math.max(sp?BOOST_MUL:1,s.eff.speed>0?FX_MUL:1)*(sp&&s.eff.speed>0?1.12:1);
    const rate=sp?TURN_BOOST:TURN,d=angDiff(s.ang,s.aim),mx=rate*SUB;
    s.ang+=Math.max(-mx,Math.min(mx,d));
    s.x+=Math.cos(s.ang)*SPEED*mul*SUB;s.y+=Math.sin(s.ang)*SPEED*mul*SUB;
    const want=Math.max(4,Math.round(s.mass)),p=s.pts;
    while(p.length<want)p.push({x:p[p.length-1].x,y:p[p.length-1].y});
    while(p.length>want)p.pop();
    p[0].x=s.x;p[0].y=s.y;
    for(let k=1;k<p.length;k++){
      const dx=p[k-1].x-p[k].x,dy=p[k-1].y-p[k].y,d=Math.hypot(dx,dy);
      if(d>SEG){p[k].x=p[k-1].x-dx/d*SEG;p[k].y=p[k-1].y-dy/d*SEG}
    }
    if(p.length>s.peak)s.peak=p.length;
  }

  function collisions(){
    const R=rect(),dead=new Map();
    const mark=(s,why,by)=>{if(!dead.has(s))dead.set(s,{why,by})};
    for(const a of alive()){
      const ra=radius(a.mass);
      /* dinding */
      if(a.x<R.x0+ra*.5||a.x>R.x1-ra*.5||a.y<R.y0+ra*.5||a.y>R.y1-ra*.5){
        if(a.eff.shield>0){
          a.eff.shield=0;a.inv=1.2;ev({t:'shield',i:a.i,x:a.x,y:a.y});
          a.x=Math.max(R.x0+ra+4,Math.min(R.x1-ra-4,a.x));a.y=Math.max(R.y0+ra+4,Math.min(R.y1-ra-4,a.y));
          a.ang=Math.atan2((R.y0+R.y1)/2-a.y,(R.x0+R.x1)/2-a.x);a.aim=a.ang;a.pts[0].x=a.x;a.pts[0].y=a.y;
        }else mark(a,'wall');
        continue;
      }
      /* tubuh sendiri */
      const skip=Math.ceil(ra*3/SEG)+3;
      if(a.inv<=0)for(let k=skip;k<a.pts.length;k++){const q=a.pts[k];if((q.x-a.x)**2+(q.y-a.y)**2<(ra*1.5)**2){mark(a,'self');break}}
      if(a.inv>0||a.eff.ghost>0)continue;
      for(const b of G.snakes){
        if(b===a||!b.alive)continue;
        const rb=radius(b.mass),hr=(ra+rb)*.78;
        if((b.x-a.x)**2+(b.y-a.y)**2<hr*hr){if(!(b.eff.ghost>0||b.inv>0)){mark(a,'head',b.i);mark(b,'head',a.i)}continue}
        for(let k=1;k<b.pts.length;k++){const q=b.pts[k];if((q.x-a.x)**2+(q.y-a.y)**2<hr*hr){mark(a,'body',b.i);break}}
        if(dead.has(a))break;
      }
    }
    for(const [s,v] of dead){
      if(s.eff.shield>0&&v.why!=='wall'&&v.why!=='self'){s.eff.shield=0;s.inv=1.2;ev({t:'shield',i:s.i,x:s.x,y:s.y});continue}
      kill(s,v.why,v.by);
    }
  }

  function eat(s){
    const r=radius(s.mass);
    for(let n=G.foods.length-1;n>=0;n--){
      const f=G.foods[n],rr=r+FR[f.k];
      if((f.x-s.x)**2+(f.y-s.y)**2>rr*rr)continue;
      G.foods.splice(n,1);
      if(f.k==='normal'){s.mass+=1;s.score+=10;s.eaten++}
      else if(f.k==='drop'){s.mass+=.8;s.score+=5;s.eaten++}
      else if(f.k==='golden'){s.mass+=3;s.score+=50;s.eaten++}
      else if(f.k==='speed'){s.eff.speed=DUR.speed;s.eaten++}
      else if(f.k==='poison'){s.mass=Math.max(MIN_MASS,s.mass-2);s.score=Math.max(0,s.score-20)}
      ev({t:'eat',i:s.i,k:f.k,x:f.x,y:f.y,c:f.c});
    }
    for(let n=G.pows.length-1;n>=0;n--){
      const f=G.pows[n],rr=r+13;if((f.x-s.x)**2+(f.y-s.y)**2>rr*rr)continue;
      G.pows.splice(n,1);s.eff[f.k]=DUR[f.k];ev({t:'power',i:s.i,k:f.k,x:f.x,y:f.y});
    }
  }

  function sub(){
    G.tick++;G.time+=SUB;
    for(const s of alive()){
      for(const k in s.eff)if(s.eff[k]>0){s.eff[k]=Math.max(0,s.eff[k]-SUB);if(s.eff[k]===0&&k!=='shield')ev({t:'end',i:s.i,k})}
      if(s.inv>0)s.inv=Math.max(0,s.inv-SUB);
    }
    /* makanan dan power-up */
    if(G.time>=G.nextFood){G.nextFood=G.time+.12;if(G.foods.filter(f=>f.k==='normal').length<target())addFood('normal')}
    if(G.time>=G.nextGolden){G.nextGolden=G.time+12+rng()*8;if(!countKind('golden'))addFood('golden',LIFE.golden)}
    if(G.time>=G.nextSpeed){G.nextSpeed=G.time+16+rng()*8;if(!countKind('speed'))addFood('speed',LIFE.speed)}
    if(G.time>=G.nextPoison){G.nextPoison=G.time+9+rng()*6;if(countKind('poison')<3)addFood('poison',LIFE.poison)}
    if(G.time>=G.nextPow){G.nextPow=G.time+8+rng()*5;if(G.pows.length<2)addPow()}
    G.foods=G.foods.filter(f=>!(f.life&&G.time-f.born>f.life));
    G.pows=G.pows.filter(f=>G.time-f.born<=f.life);
    /* arena menyempit (mode survival) */
    if(G.shrinkAt>0){
      G.warn=G.time>=G.shrinkAt-8&&G.inset<G.maxInset();
      if(G.time>=G.shrinkAt){const ni=Math.min(G.maxInset(),(G.time-G.shrinkAt)*9);if(ni>G.inset){if(G.inset===0)ev({t:'shrink'});G.inset=ni;const R=rect();
        G.foods=G.foods.filter(f=>f.x>R.x0&&f.x<R.x1&&f.y>R.y0&&f.y<R.y1)}}
    }
    for(const s of alive()){
      if(s.bot||s.auto){s.think-=SUB;if(s.think<=0){s.think=.08;botThink(s)}}
      move(s);
    }
    collisions();
    for(const s of alive()){
      eat(s);
      if(s.eff.magnet>0){
        for(const f of G.foods){if(f.k==='poison')continue;const dx=s.x-f.x,dy=s.y-f.y,d=Math.hypot(dx,dy);
          if(d<190&&d>1){const m=Math.min(d,300*SUB);f.x+=dx/d*m;f.y+=dy/d*m}}
      }
    }
    const al=alive();
    if(!G.over){
      if(G.count>=2&&al.length<=1)finish(false);
      else if(G.count<2&&al.length===0)finish(false);
      else if(G.limit&&G.time>=G.limit)finish(true);
    }
  }
  G.maxInset=()=>Math.min(W,H)/2-190;

  function finish(timeout){
    G.over=true;
    const on=G.snakes.filter(s=>s.on);
    const al=on.filter(s=>s.alive).sort((a,b)=>b.score-a.score||b.mass-a.mass);
    const dead=on.filter(s=>!s.alive).sort((a,b)=>b.diedAt-a.diedAt||b.score-a.score);
    G.ranking=al.concat(dead).map(s=>s.i);
    G.winner=G.ranking.length?G.ranking[0]:-1;
    if(G.ranking.length>1){const a=G.snakes[G.ranking[0]],b=G.snakes[G.ranking[1]];
      G.draw=(timeout&&a.alive&&b.alive&&a.score===b.score&&Math.round(a.mass)===Math.round(b.mass))||(!timeout&&!a.alive&&a.diedAt===b.diedAt&&a.score===b.score)}
    ev({t:'over',winner:G.winner,draw:G.draw,timeout});
  }
  G.step=function(dt){
    if(G.over)return;
    G.acc+=Math.min(dt,.25);
    while(G.acc>=SUB&&!G.over){G.acc-=SUB;sub()}
  };
  return G;
}
return{create,W,H,SEG,SUB,SPEED,BOOST_MUL,BOOST_MIN,DRAIN,DUR,LIFE,POW,NAMES,HEX,radius,angDiff};
});
