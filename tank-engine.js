/* TANK BATTLE: mesin game. Tidak menyentuh DOM, bisa diuji di Node. Satuan: 1 = satu petak. Sumbu y menghadap ke bawah layar. */
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.Tank=f()})(this,function(){
const COLS=24,ROWS=14,R=.36,TAU=Math.PI*2,hyp=Math.hypot;
const NAMES=['Kuning','Biru','Merah','Hijau'],HEX=['#ffc928','#2f8cff','#ee3b3b','#3fcf4f'];
const SPD=3.3,ROT=2.4,BSPD=11,HOLD_T=.16,AIM_T=1.5,RELOAD=3,MAXAMMO=5,HP=3,COUNT=3.4,TLIM=120,PUP_EVERY=7;
/* sepertiga peta (12x7) dicerminkan ke empat sudut agar adil. . lantai B bata S baja b semak W air M ranjau X tong P duri i es */
const MAPS=[
 {name:'Desert Arena',sub:'Gurun, bebatuan, reruntuhan, dinding bata',q:[
  '............','............','...BB..S.b..','...BB..S.b..','..M.....B...','.....BB.B.X.','.S...BB.....']},
 {name:'Industrial Zone',sub:'Pabrik, kontainer, mesin, dinding baja',q:[
  '............','...SS.......','.....BBBB...','.X...B..S...','.....B..S.P.','..S.........','..S..BB..M..']},
 {name:'Forest Battlefield',sub:'Pepohonan, semak, jalur sempit, area terbuka',q:[
  '............','..bbb..WW...','..bbb..W..b.','.....b.W..b.','.BB..b....BB','.BB.WWW.....','....W.b..M..']},
 {name:'Frozen Base',sub:'Salju, es, bangunan militer, bebatuan',q:[
  '............','...SS..B....','...S...B..i.','.......B.i..','..BBB.....X.','..B...SS....','....M.SS..P.']}];
const SPAWN=[[1.5,1.5],[COLS-1.5,ROWS-1.5],[COLS-1.5,1.5],[1.5,ROWS-1.5]];
const mkMap=m=>{const g=new Array(COLS*ROWS).fill('.');const q=MAPS[m].q;
  for(let r=0;r<7;r++)for(let c=0;c<12;c++){const ch=q[r][c];for(const[cc,rr]of[[c,r],[COLS-1-c,r],[c,ROWS-1-r],[COLS-1-c,ROWS-1-r]])g[rr*COLS+cc]=ch}
  return g};
const solidT=ch=>ch==='B'||ch==='S'||ch==='W'||ch==='X';
const solidB=ch=>ch==='B'||ch==='S'||ch==='X';
const wrap=a=>{a%=TAU;if(a>Math.PI)a-=TAU;if(a<-Math.PI)a+=TAU;return a};
function create(o){
  const n=o.n||2,rng=o.rng||Math.random;
  const G={n,mode:n===4&&o.mode==='team'?'team':n===2&&o.mode==='team'?'team':'ffa',map:o.map||0,rounds:o.rounds||3,phase:'idle',round:0,t:0,cd:0,timeLeft:TLIM,events:[],grid:[],mines:[],spikes:[],bullets:[],pups:[],tanks:[],teamScore:[0,0],endT:0,over:false,ranking:[],winners:[],last:null,pupT:PUP_EVERY,bid:0,COLS,ROWS};
  const teamOf=i=>G.mode==='team'&&n===4?(i===0||i===2?0:1):i;
  for(let i=0;i<n;i++)G.tanks.push({i,team:teamOf(i),bot:!!(o.bots&&o.bots[i]),b:{cd:0,mode:'idle',until:0,stk:0,px:0,py:0,path:null,pt:0},x:0,y:0,a:0,hp:HP,ammo:MAXAMMO,reload:0,alive:true,k:0,score:0,
    down:false,seen:0,fireSeen:null,fireQ:0,downT:0,holding:false,ccwUntil:0,eff:{shield:0,speed:0,dmg:0},hit:0,recoil:0,trk:0,spikeCd:0,wreck:0,moved:0,deaths:0,wins:0,rhp:0});
  const ev=e=>G.events.push(e);
  G.cell=(c,r)=>c<0||r<0||c>=COLS||r>=ROWS?'S':G.grid[r*COLS+c];
  function setup(){
    G.grid=mkMap(G.map);G.mines=[];G.spikes=[];G.bullets=[];G.pups=[];G.pupT=PUP_EVERY;G.timeLeft=TLIM;G.endT=0;G.last=null;
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const ch=G.grid[r*COLS+c];
      if(ch==='M'){G.mines.push({x:c+.5,y:r+.5,c,r});G.grid[r*COLS+c]='.'}
      else if(ch==='P'){G.spikes.push({x:c+.5,y:r+.5,c,r});G.grid[r*COLS+c]='.'}}
    for(const t of G.tanks){const s=SPAWN[t.i];Object.assign(t,{x:s[0],y:s[1],a:Math.atan2(ROWS/2-s[1],COLS/2-s[0]),hp:HP,ammo:MAXAMMO,reload:0,alive:true,down:false,fireQ:0,downT:0,holding:false,ccwUntil:0,eff:{shield:0,speed:0,dmg:0},hit:0,recoil:0,spikeCd:0,wreck:0,rhp:0});t.b.cd=.4+rng()*.6;t.b.mode='idle'}
    G.phase='count';G.cd=COUNT;ev({t:'round',r:G.round})}
  G.start=()=>{G.round=1;for(const t of G.tanks){t.score=0;t.k=0;t.deaths=0}G.teamScore=[0,0];G.over=false;setup()};
  G.advance=()=>{if(G.phase!=='roundEnd')return;if(G.round>=G.rounds){finish()}else{G.round++;setup()}};
  function finish(){
    G.phase='over';G.over=true;const T=G.tanks;
    if(G.mode==='team'&&n===4){const a=G.teamScore;G.winners=a[0]===a[1]?[0,1,2,3]:a[0]>a[1]?[0,2]:[1,3];G.ranking=T.map(t=>t.i).sort((x,y)=>(G.winners.includes(y)-G.winners.includes(x))||T[y].score-T[x].score||T[y].k-T[x].k)}
    else{G.ranking=T.map(t=>t.i).sort((x,y)=>T[y].score-T[x].score||T[y].k-T[x].k);const top=T[G.ranking[0]].score;G.winners=G.ranking.filter(i=>T[i].score===top)}
    ev({t:'over'})}
  /* satu state machine tombol: setButton menerima status tekan dan penghitung tap kumulatif dari kontroler */
  G.setButton=(i,down,fireN)=>{const t=G.tanks[i];if(!t)return;down=!!down;let fired=0;
    if(fireN!==undefined&&fireN!==null){if(t.fireSeen===null)t.fireSeen=fireN;else if(fireN>t.fireSeen){fired=Math.min(3,fireN-t.fireSeen);t.fireQ+=fired;t.fireSeen=fireN}}
    if(down&&!t.down)t.edgeDown=true;if(!down&&t.down)t.edgeUp=true;
    /* paket tekan hilang tapi tap terhitung: anggap tap utuh */
    if(fired&&!down&&!t.down&&!t.isDown){t.edgeDown=true;t.edgeUp=true}
    t.down=down};
  G.press=i=>{const t=G.tanks[i];if(t)t.fireQ++};
  function fire(t){
    if(!t.alive||G.phase!=='play'||t.ammo<=0)return;
    t.ammo--;t.recoil=1;const d=R+.22;
    G.bullets.push({id:++G.bid,x:t.x+Math.cos(t.a)*d,y:t.y+Math.sin(t.a)*d,a:t.a,own:t.i,team:t.team,dmg:t.eff.dmg>0?2:1,life:2.6});
    ev({t:'shoot',i:t.i,x:t.x,y:t.y,a:t.a});
    if(t.ammo===0){t.reload=RELOAD;ev({t:'empty',i:t.i})}}
  function dmgTank(t,n,by,x,y){
    if(!t.alive||G.phase!=='play')return;
    if(t.eff.shield>0){ev({t:'shield',i:t.i,x:t.x,y:t.y});return}
    t.hp-=n;t.hit=.3;ev({t:'hit',i:t.i,by,x:x===undefined?t.x:x,y:y===undefined?t.y:y,hp:t.hp});
    if(t.hp<=0){t.hp=0;t.alive=false;t.wreck=1;t.deaths++;t.down=false;t.holding=false;
      if(by>=0&&by!==t.i&&G.tanks[by].team!==t.team)G.tanks[by].k++;
      ev({t:'die',i:t.i,by,x:t.x,y:t.y});explode(t.x,t.y,1.3,'tank',by,true)}}
  function explode(x,y,rad,kind,by,quiet){
    ev({t:'boom',x,y,rad,kind});
    const c0=Math.floor(x-rad),c1=Math.floor(x+rad),r0=Math.floor(y-rad),r1=Math.floor(y+rad);
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){if(c<0||r<0||c>=COLS||r>=ROWS)continue;const ch=G.grid[r*COLS+c];
      if(hyp(c+.5-x,r+.5-y)>rad+.4)continue;
      if(ch==='B'&&kind!=='tank'){G.grid[r*COLS+c]='.';ev({t:'brick',c,r,x:c+.5,y:r+.5})}
      else if(ch==='X'&&!(Math.abs(c+.5-x)<.01&&Math.abs(r+.5-y)<.01)){G.grid[r*COLS+c]='.';ev({t:'barrel',c,r,x:c+.5,y:r+.5});explode(c+.5,r+.5,1.9,'barrel',by,false)}}
    if(!quiet||kind!=='tank')for(const t of G.tanks){if(t.alive&&hyp(t.x-x,t.y-y)<rad+R*.6)dmgTank(t,1,by,x,y)}
    for(let k=G.mines.length-1;k>=0;k--){const m=G.mines[k];if(kind!=='mine'&&hyp(m.x-x,m.y-y)<rad){G.mines.splice(k,1);explode(m.x,m.y,1.2,'mine',by,false)}}}
  const hitCell=(x,y)=>{const c=Math.floor(x),r=Math.floor(y);return[c,r,G.cell(c,r)]};
  function stepBullets(dt){
    for(let k=G.bullets.length-1;k>=0;k--){const b=G.bullets[k];let dead=false;const dist=BSPD*dt,sub=Math.max(1,Math.ceil(dist/.12)),sd=dist/sub;
      for(let s=0;s<sub&&!dead;s++){
        b.x+=Math.cos(b.a)*sd;b.y+=Math.sin(b.a)*sd;
        const[c,r,ch]=hitCell(b.x,b.y);
        if(solidB(ch)){dead=true;
          if(ch==='B'){G.grid[r*COLS+c]='.';ev({t:'brick',c,r,x:c+.5,y:r+.5,hit:true,a:b.a});if(b.dmg>1){}}
          else if(ch==='X'){G.grid[r*COLS+c]='.';ev({t:'barrel',c,r,x:c+.5,y:r+.5});explode(c+.5,r+.5,1.9,'barrel',b.own,false)}
          else ev({t:'spark',x:b.x,y:b.y,a:b.a});
          break}
        for(const t of G.tanks){if(!t.alive||t.team===b.team)continue;if(hyp(t.x-b.x,t.y-b.y)<R+.1){dmgTank(t,b.dmg,b.own,b.x,b.y);dead=true;break}}}
      b.life-=dt;if(dead||b.life<=0)G.bullets.splice(k,1)}}
  function resolveWalls(t){
    for(let it=0;it<2;it++)for(let r=Math.floor(t.y-R);r<=Math.floor(t.y+R);r++)for(let c=Math.floor(t.x-R);c<=Math.floor(t.x+R);c++){
      if(!solidT(G.cell(c,r)))continue;
      const nx=Math.max(c,Math.min(t.x,c+1)),ny=Math.max(r,Math.min(t.y,r+1));let dx=t.x-nx,dy=t.y-ny,d=hyp(dx,dy);
      if(d<R){if(d<1e-6){dx=t.x-(c+.5);dy=t.y-(r+.5);d=hyp(dx,dy)||1}const p=(R-d)/d;t.x+=dx*p;t.y+=dy*p}}
    t.x=Math.max(R,Math.min(COLS-R,t.x));t.y=Math.max(R,Math.min(ROWS-R,t.y))}
  G.step=function(dt){
    dt=Math.min(dt,.05);
    if(G.phase==='idle'||G.phase==='over')return;
    G.t+=dt;
    for(const t of G.tanks){t.hit=Math.max(0,t.hit-dt);t.recoil=Math.max(0,t.recoil-dt*5);for(const k in t.eff)t.eff[k]=Math.max(0,t.eff[k]-dt)}
    if(G.phase==='count'){G.cd-=dt;if(G.cd<=0){G.phase='play';ev({t:'go'})}return}
    if(G.phase==='roundEnd'){stepBullets(dt);return}
    if(G.mode==='team'||true){G.timeLeft-=dt}
    for(const t of G.tanks){if(t.bot&&t.alive)think(t,dt)}
    for(const t of G.tanks){
      if(!t.alive){t.fireQ=0;t.edgeDown=t.edgeUp=false;t.isDown=false;continue}
      /* rotasi, tembak, maju: semuanya dari satu tempat ini */
      if(t.edgeDown){t.edgeDown=false;t.downT=0;t.holding=false;t.isDown=true}
      if(t.isDown&&t.down){t.downT+=dt;if(t.downT>=HOLD_T)t.holding=true}
      if(t.edgeUp){t.edgeUp=false;t.isDown=false;if(!t.holding){t.ccwUntil=G.t+AIM_T;ev({t:'tap',i:t.i})}t.holding=false}
      if(t.down&&!t.isDown){t.isDown=true;t.downT=0;t.holding=false}
      while(t.fireQ>0){t.fireQ--;fire(t)}
      /* tap yang sudah dilepas sebelum frame ini diproses tetap membuka jendela bidik */
      let dir=G.t<t.ccwUntil?-1:1;if(t.ammo===0)dir=1;
      const moving=t.holding&&t.down;
      if(!moving||t.ammo===0)t.a=wrap(t.a+dir*ROT*dt);
      if(moving){const sp=SPD*(t.eff.speed>0?1.5:1)*dt,ox=t.x,oy=t.y;t.x+=Math.cos(t.a)*sp;t.y+=Math.sin(t.a)*sp;resolveWalls(t);t.trk+=hyp(t.x-ox,t.y-oy)*3;t.moved=hyp(t.x-ox,t.y-oy)/dt}else t.moved=0;
      if(t.ammo===0){t.reload-=dt;if(t.reload<=0){t.ammo=MAXAMMO;t.reload=0;ev({t:'reloaded',i:t.i})}}
      t.spikeCd=Math.max(0,t.spikeCd-dt);
      for(const s of G.spikes)if(t.spikeCd<=0&&hyp(t.x-s.x,t.y-s.y)<.5){t.spikeCd=1.2;ev({t:'spike',i:t.i,x:s.x,y:s.y});dmgTank(t,1,-1)}
      for(let k=G.mines.length-1;k>=0;k--){const m=G.mines[k];if(t.alive&&hyp(t.x-m.x,t.y-m.y)<.5){G.mines.splice(k,1);explode(m.x,m.y,1.2,'mine',-1,false)}}
      for(let k=G.pups.length-1;k>=0;k--){const p=G.pups[k];if(t.alive&&hyp(t.x-p.x,t.y-p.y)<.6){G.pups.splice(k,1);pick(t,p.k)}}}
    /* tank saling dorong */
    for(let a=0;a<G.tanks.length;a++)for(let b=a+1;b<G.tanks.length;b++){const p=G.tanks[a],q=G.tanks[b];if(!p.alive||!q.alive)continue;const dx=q.x-p.x,dy=q.y-p.y,d=hyp(dx,dy);
      if(d<R*2&&d>1e-6){const o=(R*2-d)/2,ux=dx/d,uy=dy/d;p.x-=ux*o;p.y-=uy*o;q.x+=ux*o;q.y+=uy*o;resolveWalls(p);resolveWalls(q)}}
    stepBullets(dt);
    /* power-up */
    G.pupT-=dt;if(G.pupT<=0){G.pupT=PUP_EVERY+rng()*3;if(G.pups.length<3)spawnPup()}
    for(const p of G.pups)p.age+=dt;
    /* akhir ronde */
    const alive=G.tanks.filter(t=>t.alive),teams=new Set(alive.map(t=>t.team));
    if(G.endT===0&&G.phase==='play'){
      if(teams.size<=1)G.endT=1.4;
      else if(G.timeLeft<=0){G.endT=.05;G.timeUp=true}}
    if(G.endT>0){G.endT-=dt;if(G.endT<=0)endRound()}};
  function endRound(){
    const alive=G.tanks.filter(t=>t.alive);let win=null,draw=false;const T=G.tanks;
    const teams=[...new Set(alive.map(t=>t.team))];
    if(teams.length===1)win=teams[0];
    else if(teams.length===0)draw=true;
    else{const hp={};for(const t of alive)hp[t.team]=(hp[t.team]||0)+t.hp;const best=Math.max(...Object.values(hp)),w=Object.keys(hp).filter(k=>hp[k]===best);if(w.length===1)win=+w[0];else draw=true}
    if(!draw){for(const t of T)if(t.team===win){t.score++;t.wins++}if(G.mode==='team'&&n===4)G.teamScore[win]++}
    const wl=draw?[]:T.filter(t=>t.team===win).map(t=>t.i);
    G.last={r:G.round,draw,winners:wl,timeUp:!!G.timeUp};G.timeUp=false;G.phase='roundEnd';
    ev({t:'roundEnd',r:G.round,draw,winners:wl,last:G.round>=G.rounds})}
  function pick(t,k){ev({t:'pick',i:t.i,k,x:t.x,y:t.y});
    if(k==='shield')t.eff.shield=6;else if(k==='speed')t.eff.speed=7;else if(k==='dmg')t.eff.dmg=8;
    else if(k==='repair')t.hp=Math.min(HP,t.hp+1);else if(k==='ammo'){t.ammo=MAXAMMO;t.reload=0}}
  function spawnPup(){
    for(let tr=0;tr<30;tr++){const c=1+Math.floor(rng()*(COLS-2)),r=1+Math.floor(rng()*(ROWS-2));
      if(G.cell(c,r)!=='.')continue;const x=c+.5,y=r+.5;
      if(G.tanks.some(t=>t.alive&&hyp(t.x-x,t.y-y)<2))continue;if(G.mines.some(m=>m.c===c&&m.r===r)||G.spikes.some(m=>m.c===c&&m.r===r))continue;
      const ks=['shield','speed','dmg','repair','ammo'];G.pups.push({x,y,k:ks[Math.floor(rng()*5)],age:0,id:++G.bid});ev({t:'pup',x,y});return}}
  /* ---------- bot: memakai satu tombol yang sama ---------- */
  function los(x0,y0,x1,y1){const d=hyp(x1-x0,y1-y0),n=Math.ceil(d/.25);for(let s=1;s<n;s++){const x=x0+(x1-x0)*s/n,y=y0+(y1-y0)*s/n;if(solidB(G.cell(Math.floor(x),Math.floor(y))))return false}return true}
  function flow(tx,ty){const d=new Int16Array(COLS*ROWS).fill(-1),q=[],s=Math.floor(ty)*COLS+Math.floor(tx);d[s]=0;q.push(s);
    const bad=(c,r)=>{const ch=G.cell(c,r);return solidT(ch)||G.mines.some(m=>m.c===c&&m.r===r)||G.spikes.some(m=>m.c===c&&m.r===r)};
    for(let h=0;h<q.length;h++){const u=q[h],c=u%COLS,r=(u/COLS)|0;for(const[dc,dr]of[[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dc,nr=r+dr;if(nc<0||nr<0||nc>=COLS||nr>=ROWS)continue;const v=nr*COLS+nc;if(d[v]>=0||bad(nc,nr))continue;d[v]=d[u]+1;q.push(v)}}
    return d}
  function think(t,dt){
    const b=t.b;b.cd-=dt;
    if(G.phase!=='play'){t.down=false;return}
    if(b.mode!=='idle'&&G.t>=b.until){b.mode='idle';t.down=false}
    if(b.mode!=='idle'||b.cd>0)return;
    b.cd=.1+rng()*.08;
    let tg=null,bd=1e9;for(const o of G.tanks){if(!o.alive||o.team===t.team)continue;const d=hyp(o.x-t.x,o.y-t.y);if(d<bd){bd=d;tg=o}}
    if(!tg)return;
    const ang=Math.atan2(tg.y-t.y,tg.x-t.x),diff=wrap(ang-t.a),vis=los(t.x,t.y,tg.x,tg.y);
    if(vis&&t.ammo>0&&bd<11&&Math.abs(diff)<.07+.07*rng()){b.mode='tap';b.until=G.t+.07;t.down=true;t.fireQ++;return}
    if(vis&&bd<2.2&&Math.abs(diff)<.5&&t.ammo>0){b.mode='idle';return}
    /* navigasi */
    if(!b.path||G.t-b.pt>.6||b.pk!==tg.i){b.path=flow(tg.x,tg.y);b.pt=G.t;b.pk=tg.i}
    const d=b.path,c=Math.floor(t.x),r=Math.floor(t.y);let best=d[r*COLS+c]<0?1e9:d[r*COLS+c],bx=-1,by=-1;
    for(const[dc,dr]of[[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dc,nr=r+dr;if(nc<0||nr<0||nc>=COLS||nr>=ROWS)continue;const v=d[nr*COLS+nc];if(v>=0&&v<best){best=v;bx=nc;by=nr}}
    let wa=ang;if(bx>=0&&!(vis&&bd<6))wa=Math.atan2(by+.5-t.y,bx+.5-t.x);
    const wd=wrap(wa-t.a);
    if(Math.abs(wd)<.32){b.mode='hold';b.until=G.t+.22+rng()*.2;t.down=true;if(t.ammo>0&&rng()<.55)t.fireQ+=0;
      /* tahan menembak satu peluru saat mulai menekan, sama seperti pemain */
      if(t.ammo>1||t.ammo===0)t.fireQ++}
    else if(wd<-1.3&&t.ammo>1&&t.ammo<MAXAMMO+1){b.mode='tap';b.until=G.t+.07;t.down=true;t.fireQ++}
  }
  return G}
return{create,mkMap,MAPS,NAMES,HEX,COLS,ROWS,R,SPD,ROT,HOLD_T,AIM_T,RELOAD,MAXAMMO,HP,SPAWN,solidT,solidB}});
