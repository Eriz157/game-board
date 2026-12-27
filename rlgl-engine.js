/* Mesin Red Light, Green Light: murni logika, tanpa DOM, bisa diuji di Node */
(function(root,f){typeof module==='object'&&module.exports?module.exports=f():root.Rlgl=f()})(this,function(){
const W=900,LEN=1600,PR=15,SPD=138,TAU=Math.PI*2,hyp=Math.hypot;
const NAMES=['Cyan','Merah','Kuning','Ungu'],HEX=['#19d3ff','#ff4d5e','#ffd23a','#a35bff'];
const PTS=[100,75,50,25];
const GREEN=[3,7],RED=[2,5],WARN=.45,TURN=.45,GRACE=.28,COUNT=3.4,DEAD=1.0,MOVE_V=14,BLAST=62,MINE_R=20;
const C=20,GW=Math.ceil(W/C),GH=Math.ceil((LEN+120)/C);

/* ---------- medan ---------- */
function genField(rng){
  for(let attempt=0;attempt<80;attempt++){
    const k=Math.max(.4,1-attempt*.015),F={rocks:[],jag:[],mines:[],spikes:[],seed:attempt},placed=[];
    const ok=(x,y,r)=>{if(Math.abs(x)>W/2-r-24)return false;if(y<250||y>LEN-190)return false;for(const p of placed)if(hyp(x-p.x,y-p.y)<p.r+r+38)return false;return true};
    const put=(arr,n,mk)=>{let t=0,c=0;n=Math.round(n*k);while(c<n&&t++<500){const o=mk();if(ok(o.x,o.y,o.r)){arr.push(o);placed.push(o);c++}}};
    const X=()=>(rng()-.5)*(W-70),Y=()=>260+rng()*(LEN-470);
    put(F.rocks,9,()=>({x:X(),y:Y(),r:26+rng()*30,s:(rng()*1e6)|0}));
    put(F.jag,4,()=>({x:X(),y:Y(),r:24+rng()*14,s:(rng()*1e6)|0}));
    put(F.spikes,5,()=>{const rx=64+rng()*44,ry=36+rng()*20;return{x:X(),y:Y(),rx,ry,r:rx*.9,s:(rng()*1e6)|0}});
    put(F.mines,17,()=>({x:X(),y:Y(),r:16,armed:true,t:0,ph:rng()*6}));
    const flow=makeFlow(F);if(flow){F.flow=flow;return F}
  }
  const F={rocks:[{x:-200,y:700,r:40,s:1},{x:220,y:1100,r:44,s:2}],jag:[],mines:[],spikes:[],seed:-1};F.flow=makeFlow(F);return F}
function blockedGrid(F){
  const B=new Uint8Array(GW*GH);
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const x=i*C+C/2-W/2,y=j*C+C/2;let b=0;
    if(Math.abs(x)>W/2-PR-4)b=1;
    else{for(const r of F.rocks)if(hyp(x-r.x,y-r.y)<r.r+PR+8){b=1;break}
      if(!b)for(const r of F.jag)if(hyp(x-r.x,y-r.y)<r.r+PR+12){b=1;break}
      if(!b)for(const m of F.mines)if(hyp(x-m.x,y-m.y)<MINE_R+PR+16){b=1;break}
      if(!b)for(const s of F.spikes){const u=(x-s.x)/(s.rx+PR+10),v=(y-s.y)/(s.ry+PR+10);if(u*u+v*v<1){b=1;break}}}
    B[j*GW+i]=b}
  return B}
/* peta jarak dari garis finis; mengembalikan null bila start tidak terhubung */
function makeFlow(F){
  const B=blockedGrid(F),d=new Float32Array(GW*GH).fill(1e9),q=[];
  const gy=Math.floor(LEN/C)+1;
  for(let j=gy;j<GH;j++)for(let i=0;i<GW;i++)if(!B[j*GW+i]){d[j*GW+i]=0;q.push(j*GW+i)}
  for(let qi=0;qi<q.length;qi++){const c=q[qi],cx=c%GW,cy=(c/GW)|0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const n=ny*GW+nx;if(B[n])continue;
      if(dx&&dy&&(B[cy*GW+nx]||B[ny*GW+cx]))continue;const v=d[c]+(dx&&dy?1.414:1);if(v<d[n]){d[n]=v;q.push(n)}}}
  let reach=0;for(let i=0;i<GW;i++){if(d[2*GW+i]<1e8)reach++}
  if(reach<8)return null;
  /* lorong harus selebar minimal satu pemain: sudah dijamin oleh jari-jari blok */
  return{d,B}}
const flowAt=(fl,x,y)=>{const i=Math.max(0,Math.min(GW-1,((x+W/2)/C)|0)),j=Math.max(0,Math.min(GH-1,(y/C)|0));return fl.d[j*GW+i]};

/* ---------- permainan ---------- */
function create(o){
  const n=o.n||2,bots=o.bots||[],rng=o.rng||Math.random,rounds=o.rounds||1,limit=o.limit||60;
  const G={n,rounds,limit,round:0,phase:'idle',time:0,rt:0,timeLeft:limit,events:[],field:null,light:'green',lt:0,ld:5,turn:0,finCount:0,over:false,ranking:[],winners:[],cd:COUNT,prevG:5,prevR:3,
    players:Array.from({length:n},(_,i)=>({i,bot:!!bots[i],x:0,y:24,vx:0,vy:0,face:Math.PI/2,state:'run',st:0,kind:'',fin:null,rank:0,pts:0,rounds:0,best:99,shots:0,booms:0,spikes:0,rocks:0,deaths:0,input:{a:0,m:0,t:0},grace:0,anim:0,rpts:0,rtime:null,b:null}))};
  const ev=e=>G.events.push(e);
  const lane=i=>{const s=n>2?170:230;return(i-(n-1)/2)*s};
  const pick=(lo,hi,prev)=>{let v=lo+rng()*(hi-lo);if(Math.abs(v-prev)<.8)v=lo+((v-lo)+(hi-lo)*.5)%(hi-lo);return v};
  function startRound(r){
    G.round=r;G.field=genField(rng);G.phase='count';G.cd=COUNT;G.rt=0;G.timeLeft=limit;G.finCount=0;G.light='green';G.lt=0;G.ld=pick(GREEN[0],GREEN[1],G.prevG);G.prevG=G.ld;G.turn=0;G.warned=false;G.redIdx=0;
    for(const p of G.players){Object.assign(p,{x:lane(p.i),y:24,vx:0,vy:0,face:Math.PI/2,state:'run',st:0,kind:'',fin:null,rank:0,grace:1,rpts:0,rtime:null});p.input.m=0;
      p.b={reflex:.12+rng()*.26,slip:.05+rng()*.07,cyc:-1,fail:false,rf:.2,dir:Math.PI/2,pause:0,speed:.8+rng()*.2}}
    ev({t:'round',r,field:G.field})}
  G.start=()=>startRound(1);
  G.setInput=(i,a,m)=>{const p=G.players[i];if(!p)return;p.input.a=a;p.input.m=m<.12?0:Math.min(1,(m-.12)/.82);p.input.t=G.time};
  function die(p,kind,x,y,extra){
    if(p.state!=='run')return;p.state=kind==='boom'?'boom':'shot';p.kind=kind;p.st=0;p.vx=p.vy=0;p.deaths++;
    if(kind==='shot')p.shots++;else if(kind==='boom')p.booms++;else if(kind==='spike')p.spikes++;else if(kind==='rock')p.rocks++;
    ev(Object.assign({t:'die',i:p.i,kind,x:p.x,y:p.y},extra||{}))}
  function respawn(p){p.x=lane(p.i);p.y=24;p.vx=p.vy=0;p.state='run';p.kind='';p.grace=.7;p.st=0;p.input.m=0;ev({t:'respawn',i:p.i})}
  function botInput(p,dt){
    const b=p.b,L=G.light,fl=G.field.flow;
    if(b.cyc!==G.redIdx){b.cyc=G.redIdx;b.fail=rng()<b.slip;b.rf=b.fail?.78+rng()*.3:b.reflex}
    const el=L==='green'?G.lt-(G.ld-WARN):WARN+G.lt;let stop=el>=b.rf;
    if(L==='green'&&b.pause>0){b.pause-=dt;stop=true}
    else if(L==='green'&&rng()<dt*.18&&G.lt>1&&G.ld-G.lt>1.6){b.pause=.25+rng()*.7}
    if(stop){p.input.m=0;p.input.t=G.time;return}
    /* arah: turun gradien peta jarak */
    let best=b.dir,bv=1e12;const cur=flowAt(fl,p.x,p.y);
    for(let k=0;k<20;k++){const a=-Math.PI*.15+k/19*(Math.PI*1.3),v=flowAt(fl,p.x+Math.cos(a)*44,p.y+Math.sin(a)*44)+Math.abs(a-b.dir)*3;if(v<bv){bv=v;best=a}}
    b.dir+=(best-b.dir)*Math.min(1,dt*7);
    p.input.a=b.dir;p.input.m=b.speed;p.input.t=G.time}
  function explode(mn){
    mn.armed=false;mn.t=0;ev({t:'boom',x:mn.x,y:mn.y});
    for(const q of G.players){if(q.state!=='run')continue;if(hyp(q.x-mn.x,q.y-mn.y)<BLAST)die(q,'boom',q.x,q.y)}}
  function movePlayer(p,dt){
    const inp=p.input;let m=inp.m;if(!p.bot&&G.time-inp.t>.4)m=0;
    const sp=SPD*m,tx=Math.cos(inp.a)*sp,ty=Math.sin(inp.a)*sp,k=Math.min(1,dt*14);
    p.vx+=(tx-p.vx)*k;p.vy+=(ty-p.vy)*k;if(m===0&&hyp(p.vx,p.vy)<6){p.vx=p.vy=0}
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    const sv=hyp(p.vx,p.vy);if(sv>20)p.face=Math.atan2(p.vy,p.vx);p.anim+=sv*dt*.07;
    if(p.x<-W/2+PR)p.x=-W/2+PR;if(p.x>W/2-PR)p.x=W/2-PR;if(p.y<8)p.y=8;
    const F=G.field;
    for(const r of F.rocks){const dx=p.x-r.x,dy=p.y-r.y,d=hyp(dx,dy),mn=r.r+PR*.85;if(d<mn){const nx=dx/(d||1),ny=dy/(d||1);p.x=r.x+nx*mn;p.y=r.y+ny*mn;const vn=p.vx*nx+p.vy*ny;if(vn<0){p.vx-=vn*nx;p.vy-=vn*ny}}}
    for(const r of F.jag)if(hyp(p.x-r.x,p.y-r.y)<r.r+PR*.6){die(p,'rock',p.x,p.y);return}
    for(const s of F.spikes){const u=(p.x-s.x)/(s.rx*.92),v=(p.y-s.y)/(s.ry*.92);if(u*u+v*v<1){die(p,'spike',p.x,p.y);return}}
    for(const mn of F.mines)if(mn.armed&&hyp(p.x-mn.x,p.y-mn.y)<MINE_R){explode(mn);return}
  }
  function endRound(){
    G.phase='roundEnd';const fin=G.players.filter(p=>p.fin!==null).sort((a,b)=>a.fin-b.fin);
    const res=G.players.map(p=>{const k=fin.indexOf(p);return{i:p.i,rank:k+1,time:p.fin,pts:k>=0?PTS[k]:0}});
    for(const r of res){const p=G.players[r.i];p.rpts=r.pts;p.pts+=r.pts;p.rtime=r.time;if(r.rank){p.rounds++;p.best=Math.min(p.best,r.time)}}
    ev({t:'roundEnd',r:G.round,last:G.round>=rounds,res})}
  G.advance=()=>{if(G.phase!=='roundEnd')return;if(G.round<rounds)startRound(G.round+1);else finish()};
  function finish(){
    G.phase='over';G.over=true;const P=G.players;
    G.ranking=P.map(p=>p.i).sort((a,b)=>P[b].pts-P[a].pts||P[a].best-P[b].best||a-b);
    const t=P[G.ranking[0]];G.winners=P.filter(p=>p.pts===t.pts&&p.best===t.best).map(p=>p.i);ev({t:'over'})}
  G.step=function(dt){
    if(G.over)return;G.time+=dt;
    if(G.phase==='count'){G.cd-=dt;
      for(const p of G.players)p.input.t=G.time;
      if(G.cd<=0){G.phase='play';ev({t:'go'});ev({t:'green',dur:G.ld})}return}
    if(G.phase!=='play')return;
    let rem=dt;while(rem>1e-9&&G.phase==='play'){const h=Math.min(1/60,rem);rem-=h;sub(h)}};
  function sub(dt){
    G.rt+=dt;G.timeLeft=G.limit-G.rt;G.lt+=dt;
    /* lampu */
    if(G.light==='green'){
      if(!G.warned&&G.ld-G.lt<=WARN){G.warned=true;ev({t:'warn'})}
      if(G.lt>=G.ld){G.light='red';G.lt=0;G.ld=pick(RED[0],RED[1],G.prevR);G.prevR=G.ld;G.redIdx++;G.warned=false;ev({t:'red',dur:G.ld})}}
    else if(G.lt>=G.ld){G.light='green';G.lt=0;G.ld=pick(GREEN[0],GREEN[1],G.prevG);G.prevG=G.ld;ev({t:'green',dur:G.ld})}
    const tg=G.light==='red'?1:0;G.turn+= Math.sign(tg-G.turn)*Math.min(Math.abs(tg-G.turn),dt/TURN);
    for(const mn of G.field.mines)if(!mn.armed){mn.t+=dt;if(mn.t>12)mn.armed=true}
    for(const p of G.players){
      if(p.state==='shot'||p.state==='boom'){p.st+=dt;if(p.st>=DEAD)respawn(p);continue}
      if(p.state==='done')continue;
      if(p.grace>0)p.grace-=dt;
      if(p.bot)botInput(p,dt);
      movePlayer(p,dt);if(p.state!=='run')continue;
      /* terlihat bergerak saat lampu merah */
      if(G.light==='red'&&G.lt>=GRACE&&p.grace<=0&&hyp(p.vx,p.vy)>MOVE_V){
        const side=p.x<0?0:1;die(p,'shot',p.x,p.y,{guard:side});continue}
      if(p.y>=LEN){p.state='done';p.fin=G.rt;p.rank=++G.finCount;p.vx=p.vy=0;ev({t:'finish',i:p.i,rank:p.rank,time:G.rt})}
    }
    /* tumbukan antar pemain: saling dorong lembut */
    for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){const p=G.players[a],q=G.players[b];if(p.state!=='run'||q.state!=='run')continue;
      const dx=q.x-p.x,dy=q.y-p.y,d=hyp(dx,dy),mn=PR*1.9;if(d<mn&&d>.01){const k=(mn-d)/2/d;p.x-=dx*k;p.y-=dy*k;q.x+=dx*k;q.y+=dy*k}}
    if(G.players.every(p=>p.state==='done')||G.timeLeft<=0)endRound()}
  return G}
return{create,genField,makeFlow,NAMES,HEX,PTS,W,LEN,PR,SPD,GREEN,RED,WARN,TURN,GRACE,COUNT,DEAD,BLAST,MINE_R,flowAt}
});
