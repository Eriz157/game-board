/* MINI GOLF BATTLE: engine, fisika, level, skor, bot. Tanpa DOM, bisa diuji lewat Node. */
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.Golf=f()})(this,function(){
'use strict';
const NAMES=['Cyan','Merah','Kuning','Ungu'],HEX=['#19d3ff','#ff4d5e','#ffd23a','#a35bff'];
const BR=7,HOLE_R=12,MAXV=800,MINV=70,MAXSTR=8,PEN=2,STEP=1/120;
const FRIC={grass:[95,.26],sand:[330,1.1]},E_WALL=.78,SINK_V=430;
const hyp=Math.hypot,TAU=Math.PI*2;

/* ---------- pembangun bentuk ---------- */
const ell=(cx,cy,rx,ry,n=20,rot=0)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU,x=Math.cos(a)*rx,y=Math.sin(a)*ry;return[cx+x*Math.cos(rot)-y*Math.sin(rot),cy+x*Math.sin(rot)+y*Math.cos(rot)]});
const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
function spline(c,per=14){const o=[];for(let i=0;i<c.length-1;i++){const p0=c[Math.max(0,i-1)],p1=c[i],p2=c[i+1],p3=c[Math.min(c.length-1,i+2)];
  for(let k=0;k<per;k++){const t=k/per,t2=t*t,t3=t2*t;o.push([0,1].map(d=>.5*(2*p1[d]+(-p0[d]+p2[d])*t+(2*p0[d]-5*p1[d]+4*p2[d]-p3[d])*t2+(-p0[d]+3*p1[d]-3*p2[d]+p3[d])*t3)))}}
  o.push(c[c.length-1]);return o}
function ribbon(c,w,per){const s=spline(c,per),L=[],R=[];
  for(let i=0;i<s.length;i++){const a=s[Math.max(0,i-1)],b=s[Math.min(s.length-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const d=hyp(dx,dy)||1;dx/=d;dy/=d;
    L.push([s[i][0]-dy*w/2,s[i][1]+dx*w/2]);R.push([s[i][0]+dy*w/2,s[i][1]-dx*w/2])}
  return{poly:L.concat(R.reverse()),center:s}}

/* ---------- level ---------- */
const OASIS=ribbon([[110,630],[360,640],[640,620],[900,550],[1040,400],[960,240],[720,160],[450,200],[240,310]],210,14);
const LEVELS=[
{id:'windmill',name:'WINDMILL VALLEY',sub:'Taman patung dan kincir angin',par:3,theme:'garden',
 world:[1200,800],tee:[150,600],hole:[1050,255],
 outline:[[80,470],[470,470],[470,170],[1120,170],[1120,700],[80,700]],
 solids:[rect(940,300,18,170),rect(940,452,180,18),rect(540,545,150,22),rect(740,610,150,22)],
 pillars:[{x:330,y:590,r:34,k:'fountain'},{x:215,y:520,r:16,k:'pawn'},{x:640,y:420,r:24,k:'statue'},{x:640,y:250,r:20,k:'bust'},{x:1000,y:600,r:22,k:'lion'}],
 windmills:[{x:790,y:290,len:100,w:9,spd:1.1,n:4}],
 sand:[],water:[],bridges:[],boosts:[],slopes:[],pads:[],portals:[],movers:[]},
{id:'oasis',name:'WATER KINGDOM',sub:'Oasis, sungai, dan jembatan batu',par:4,theme:'oasis',
 world:[1200,800],tee:[130,632],hole:[262,300],
 outline:OASIS.poly,center:OASIS.center,
 solids:[rect(470,150,170,10),rect(470,200,170,10)],
 pillars:[{x:790,y:560,r:16,k:'rock'}],
 sand:[ell(930,520,70,42,18,-.5),ell(620,520,80,16,14),ell(612,722,80,14,14),ell(250,360,60,34,14)],
 water:[ell(640,620,100,72,22),ell(985,330,55,70,16)],
 bridges:[{x:520,y:600,w:240,h:40,a:0}],
 boosts:[{x:340,y:640,w:110,h:70,a:0,f:620}],
 windmills:[],slopes:[],pads:[],portals:[],movers:[]},
{id:'neon',name:'NEON GALAXY',sub:'Portal, bounce pad, dan platform bergerak',par:4,theme:'neon',
 world:[1200,800],tee:[150,470],hole:[1020,255],
 outline:[[90,300],[420,300],[420,520],[870,520],[870,460],[760,460],[760,160],[1110,160],[1110,460],[940,460],[940,600],[90,600]],
 solids:[],pillars:[{x:600,y:560,r:12,k:'crystal'}],
 sand:[],water:[rect(800,380,56,64)],bridges:[],
 boosts:[{x:480,y:530,w:130,h:60,a:0,f:700}],
 slopes:[{poly:rect(950,170,160,130),gx:0,gy:150}],
 pads:[{x:880,y:300,r:18},{x:1075,y:430,r:16},{x:395,y:570,r:16}],
 portals:[{a:[350,360],b:[820,230],r:20}],
 movers:[{x:250,y:430,hw:9,hh:58,dx:0,dy:70,per:3.4,ph:0}],windmills:[]}
];

/* versi cermin tiap level, dipakai untuk turnamen 9 dan 18 hole supaya lapangan tidak persis berulang */
function mirror(L){
  const W=L.world[0],fp=p=>[W-p[0],p[1]],fl=p=>p.map(fp),c=JSON.parse(JSON.stringify(L));
  c.id=L.id+'m';c.mirrored=true;c.tee=fp(L.tee);c.hole=fp(L.hole);c.outline=fl(L.outline).reverse();if(L.center)c.center=fl(L.center);
  c.solids=L.solids.map(fl);c.sand=L.sand.map(fl);c.water=L.water.map(fl);
  c.pillars=L.pillars.map(p=>({...p,x:W-p.x}));c.windmills=L.windmills.map(m=>({...m,x:W-m.x,spd:-m.spd}));
  c.bridges=L.bridges.map(b=>({...b,x:W-b.x-b.w}));c.boosts=L.boosts.map(b=>({...b,x:W-b.x-b.w,a:Math.PI-b.a}));
  c.slopes=L.slopes.map(z=>({poly:fl(z.poly),gx:-z.gx,gy:z.gy}));c.pads=L.pads.map(p=>({...p,x:W-p.x}));
  c.portals=L.portals.map(q=>({a:fp(q.a),b:fp(q.b),r:q.r}));c.movers=L.movers.map(m=>({...m,x:W-m.x,dx:-m.dx}));
  return c}
const ALL=LEVELS.concat(LEVELS.map(mirror));
/* geometri dasar */
function inPoly(p,x,y){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function segsOf(poly,out){for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];out.push([a[0],a[1],b[0],b[1],Math.min(a[0],b[0])-BR,Math.min(a[1],b[1])-BR,Math.max(a[0],b[0])+BR,Math.max(a[1],b[1])+BR])}}
function prep(L){
  if(L._p)return L;
  L.segs=[];segsOf(L.outline,L.segs);L.solids.forEach(s=>segsOf(s,L.segs));
  L.waterBB=L.water.map(w=>w);L._p=1;
  L.bounds=L.outline.reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[1e9,1e9,-1e9,-1e9]);
  return L}
const inRectO=(r,x,y)=>{const a=(r.a||0),c=Math.cos(a),s=Math.sin(a),dx=x-(r.x+r.w/2),dy=y-(r.y+r.h/2),lx=dx*c+dy*s,ly=-dx*s+dy*c;return Math.abs(lx)<=r.w/2&&Math.abs(ly)<=r.h/2};

/* hambatan bergerak pada waktu t: daftar OBB {cx,cy,ux,uy,hl,hw,vx,vy,om,ox,oy} */
function movingAt(L,t){
  const o=[];
  for(const m of L.windmills||[]){
    for(let k=0;k<m.n;k++){const th=m.spd*t+k*TAU/m.n,ux=Math.cos(th),uy=Math.sin(th);
      o.push({cx:m.x+ux*m.len/2,cy:m.y+uy*m.len/2,ux,uy,hl:m.len/2,hw:m.w,vx:0,vy:0,om:m.spd,ox:m.x,oy:m.y})}}
  for(const m of L.movers||[]){const w=TAU/m.per,s=Math.sin(w*t+m.ph),c=Math.cos(w*t+m.ph);
    o.push({cx:m.x+m.dx*s,cy:m.y+m.dy*s,ux:1,uy:0,hl:m.hw,hw:m.hh,vx:m.dx*c*w,vy:m.dy*c*w,om:0,ox:0,oy:0})}
  return o}
function surface(L,x,y){
  for(const b of L.bridges)if(inRectO(b,x,y))return'bridge';
  for(const w of L.water)if(inPoly(w,x,y))return'water';
  for(const s of L.sand)if(inPoly(s,x,y))return'sand';
  return'grass'}

/* satu langkah fisika bola. mengembalikan daftar event kecil */
function stepBall(L,b,dt,t,ev){
  const sp0=hyp(b.vx,b.vy),n=Math.max(1,Math.ceil(sp0*dt/4));const h=dt/n;
  for(let s=0;s<n&&!b.out;s++){const tt=t+s*h;sub(L,b,h,tt,ev)}
}
function sub(L,b,h,t,ev){
  const surf=surface(L,b.x,b.y);b.surf=surf;
  if(surf==='water'){b.out='water';b.vx=b.vy=0;ev&&ev.push({t:'splash',x:b.x,y:b.y});return}
  let sp=hyp(b.vx,b.vy),ax=0,ay=0;
  for(const z of L.slopes)if(inPoly(z.poly,b.x,b.y)){ax+=z.gx;ay+=z.gy}
  for(const z of L.boosts)if(inRectO(z,b.x,b.y)){const c=Math.cos(z.a),s=Math.sin(z.a);ax+=c*z.f;ay+=s*z.f;if(!b.inBoost){b.inBoost=1;ev&&ev.push({t:'boost',x:b.x,y:b.y})}}else if(b.inBoost===1&&!L.boosts.some(q=>inRectO(q,b.x,b.y)))b.inBoost=0;
  const[F0,F1]=FRIC[surf==='sand'?'sand':'grass'];
  if(sp>0){const d=(F0+F1*sp)*h;if(d>=sp){b.vx=b.vy=0}else{b.vx-=b.vx/sp*d;b.vy-=b.vy/sp*d}}
  b.vx+=ax*h;b.vy+=ay*h;sp=hyp(b.vx,b.vy);
  if(sp>MAXV*1.15){b.vx*=MAXV*1.15/sp;b.vy*=MAXV*1.15/sp;sp=MAXV*1.15}
  /* tarikan lubang */
  const hx=L.hole[0]-b.x,hy=L.hole[1]-b.y,hd=hyp(hx,hy);
  if(hd<HOLE_R+5&&sp<300&&hd>0){b.vx+=hx/hd*520*h;b.vy+=hy/hd*520*h}
  b.x+=b.vx*h;b.y+=b.vy*h;
  if(hd<HOLE_R-1&&sp<SINK_V){b.sunk=true;b.x=L.hole[0];b.y=L.hole[1];b.vx=b.vy=0;return}
  /* dinding statis */
  for(const g of L.segs){
    if(b.x<g[4]||b.x>g[6]||b.y<g[5]||b.y>g[7])continue;
    const dx=g[2]-g[0],dy=g[3]-g[1],l2=dx*dx+dy*dy;let u=((b.x-g[0])*dx+(b.y-g[1])*dy)/l2;u=u<0?0:u>1?1:u;
    const px=g[0]+dx*u,py=g[1]+dy*u;let nx=b.x-px,ny=b.y-py;const d=hyp(nx,ny);
    if(d<BR){if(d<1e-6){const l=Math.sqrt(l2);nx=-dy/l;ny=dx/l}else{nx/=d;ny/=d}
      b.x=px+nx*BR;b.y=py+ny*BR;const vn=b.vx*nx+b.vy*ny;
      if(vn<0){b.vx-=(1+E_WALL)*vn*nx;b.vy-=(1+E_WALL)*vn*ny;b.vx*=.992;b.vy*=.992;if(ev&&-vn>40)ev.push({t:'wall',v:-vn,x:px,y:py})}}}
  for(const p of L.pillars){let nx=b.x-p.x,ny=b.y-p.y;const d=hyp(nx,ny),rr=p.r+BR;
    if(d<rr){if(d<1e-6){nx=1;ny=0}else{nx/=d;ny/=d}b.x=p.x+nx*rr;b.y=p.y+ny*rr;const vn=b.vx*nx+b.vy*ny;
      if(vn<0){b.vx-=(1+E_WALL)*vn*nx;b.vy-=(1+E_WALL)*vn*ny;if(ev&&-vn>40)ev.push({t:'wall',v:-vn,x:p.x+nx*p.r,y:p.y+ny*p.r})}}}
  /* hambatan bergerak (kincir, platform) */
  const mv=movingAt(L,t);
  for(const o of mv){
    const dx=b.x-o.cx,dy=b.y-o.cy,lx=dx*o.ux+dy*o.uy,ly=-dx*o.uy+dy*o.ux;
    const qx=Math.max(-o.hl,Math.min(o.hl,lx)),qy=Math.max(-o.hw,Math.min(o.hw,ly));
    let nxl=lx-qx,nyl=ly-qy,d=hyp(nxl,nyl);
    if(d<BR){
      if(d<1e-6){ /* pusat bola di dalam kotak: dorong keluar lewat sisi terdekat */
        const ox=o.hl-Math.abs(lx),oy=o.hw-Math.abs(ly);if(ox<oy){nxl=Math.sign(lx)||1;nyl=0;d=-ox}else{nxl=0;nyl=Math.sign(ly)||1;d=-oy}
      }else{nxl/=d;nyl/=d}
      const nx=nxl*o.ux-nyl*o.uy,ny=nxl*o.uy+nyl*o.ux;
      const cpx=o.cx+qx*o.ux-qy*o.uy,cpy=o.cy+qx*o.uy+qy*o.ux;
      const pen=BR-d;b.x+=nx*pen;b.y+=ny*pen;
      const sx=o.vx+(-(cpy-o.oy))*o.om,sy=o.vy+(cpx-o.ox)*o.om;
      const rvx=b.vx-sx,rvy=b.vy-sy,vn=rvx*nx+rvy*ny;
      if(vn<0){b.vx-=(1+E_WALL)*vn*nx;b.vy-=(1+E_WALL)*vn*ny;if(ev&&-vn>40)ev.push({t:'wall',v:-vn,x:cpx,y:cpy,m:1})}
    }}
  for(const o of L.windmills||[]){const dx=b.x-o.x,dy=b.y-o.y,d=hyp(dx,dy),rr=15+BR;
    if(d<rr&&d>0){const nx=dx/d,ny=dy/d;b.x=o.x+nx*rr;b.y=o.y+ny*rr;const vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=(1+E_WALL)*vn*nx;b.vy-=(1+E_WALL)*vn*ny}}}
  /* bounce pad */
  for(const p of L.pads){const dx=b.x-p.x,dy=b.y-p.y,d=hyp(dx,dy);
    if(d<p.r+BR*.4&&d>0&&(b.padT===undefined||t-b.padT>.25||t<b.padT)){const nx=dx/d,ny=dy/d,v=Math.max(hyp(b.vx,b.vy)*1.15,430);b.vx=nx*v;b.vy=ny*v;b.padT=t;ev&&ev.push({t:'pad',x:p.x,y:p.y,id:L.pads.indexOf(p)})}}
  /* portal */
  for(const q of L.portals){
    for(const[src,dst]of[[q.a,q.b],[q.b,q.a]]){
      if(hyp(b.x-src[0],b.y-src[1])<q.r-3&&(b.portT===undefined||t-b.portT>.8||t<b.portT)){
        ev&&ev.push({t:'portal',x:src[0],y:src[1],x2:dst[0],y2:dst[1]});
        b.x=dst[0];b.y=dst[1];b.portT=t;const v=hyp(b.vx,b.vy)||1,k=Math.max(260,v)/v;b.vx*=k;b.vy*=k;
        /* lepaskan dari lubang portal dengan sedikit dorongan */
        return}}}
  const moving=hyp(b.vx,b.vy);
  if(moving<10&&!(ax||ay)){b.vx=b.vy=0}
}

/* ---------- peta jarak (untuk bot dan uji) ---------- */
function distField(L){
  if(L._df)return L._df;
  const C=16,W=Math.ceil(L.world[0]/C),H=Math.ceil(L.world[1]/C),d=new Float32Array(W*H).fill(1e9),ok=new Uint8Array(W*H);
  const free=(x,y)=>{if(!inPoly(L.outline,x,y))return false;for(const s of L.solids)if(inPoly(s,x,y))return false;
    for(const p of L.pillars)if(hyp(x-p.x,y-p.y)<p.r+BR)return false;
    const sf=surface(L,x,y);if(sf==='water')return false;
    for(const g of L.segs){const dx=g[2]-g[0],dy=g[3]-g[1],l2=dx*dx+dy*dy;let u=((x-g[0])*dx+(y-g[1])*dy)/l2;u=u<0?0:u>1?1:u;if(hyp(x-g[0]-dx*u,y-g[1]-dy*u)<BR+1)return false}
    return true};
  for(let j=0;j<H;j++)for(let i=0;i<W;i++)ok[j*W+i]=free(i*C+C/2,j*C+C/2)?1:0;
  const cell=(x,y)=>Math.max(0,Math.min(H-1,y/C|0))*W+Math.max(0,Math.min(W-1,x/C|0));
  const q=[];const hc=cell(L.hole[0],L.hole[1]);d[hc]=0;ok[hc]=1;q.push(hc);
  const portalLinks=[];for(const p of L.portals){portalLinks.push([cell(p.a[0],p.a[1]),cell(p.b[0],p.b[1])],[cell(p.b[0],p.b[1]),cell(p.a[0],p.a[1])])}
  const relax=(to,v)=>{if(v<d[to]){d[to]=v;q.push(to)}};
  for(let qi=0;qi<q.length;qi++){const c=q[qi],cx=c%W,cy=c/W|0,dc=d[c];
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const n=ny*W+nx;if(!ok[n])continue;relax(n,dc+(dx&&dy?1.414:1))}
    for(const[a,b]of portalLinks)if(b===c&&ok[a])relax(a,dc+2)}
  L._df={d,W,H,C,ok,at:(x,y)=>d[cell(x,y)]};
  return L._df}

/* ---------- permainan ---------- */
function labelOf(strokes,par,gaveUp){
  if(gaveUp)return'BATAS PUKULAN';if(strokes===1)return'HOLE IN ONE';const df=strokes-par;
  return df<=-2?'EAGLE':df===-1?'BIRDIE':df===0?'PAR':df===1?'BOGEY':df===2?'DOUBLE BOGEY':'TRIPLE BOGEY+'}
function create(o){
  const n=o.n||2,bots=o.bots||[],holes=o.holes||[0,1,2],rng=o.rng||Math.random;
  const G={n,holes,hi:-1,level:null,time:0,t:0,state:'idle',turn:0,order:[],events:[],over:false,winners:[],ranking:[],labelOf,
    players:Array.from({length:n},(_,i)=>({i,bot:!!bots[i],ball:null,strokes:0,done:false,gaveUp:false,scores:[],labels:[],total:0,shots:0,water:0,aces:0,best:99,farthest:0,last:null,aim:null,wait:0})),holeEnd:0};
  const ev=e=>G.events.push(e);
  function curP(){return G.players[G.turn]}
  function loadHole(k){
    G.hi=k;const L=G.level=prep(ALL[holes[k]]);G.t=0;G.state='aim';G.moveT=0;
    for(const p of G.players){p.ball={x:L.tee[0],y:L.tee[1],vx:0,vy:0,sunk:false,out:null};p.strokes=0;p.done=false;p.gaveUp=false;p.last=[L.tee[0],L.tee[1]];p.aim=null}
    G.order=G.players.map(p=>p.i);
    if(k>0)G.order.sort((a,b)=>(G.players[a].scores[k-1]-G.players[b].scores[k-1])||a-b);
    G.turn=G.order[0];ev({t:'hole',h:k,level:L.id});ev({t:'turn',i:G.turn});
  }
  function nextTurn(){
    const idx=G.order.indexOf(G.turn);
    for(let s=1;s<=G.n;s++){const i=G.order[(idx+s)%G.n];if(!G.players[i].done){G.turn=i;G.state='aim';G.moveT=0;ev({t:'turn',i});return true}}
    return false}
  G.hold=0;
  G.shoot=function(i,ang,pw){
    if(G.state!=='aim'||G.turn!==i)return false;const p=G.players[i];if(p.done)return false;
    pw=Math.max(0,Math.min(1,pw));if(pw<.04)return false;
    const v=MINV+(MAXV-MINV)*pw;p.last=[p.ball.x,p.ball.y];p.ball.vx=Math.cos(ang)*v;p.ball.vy=Math.sin(ang)*v;p.ball.out=null;p.ball.padT=undefined;p.ball.portT=undefined;
    p.strokes++;p.shots++;G.state='roll';G.moveT=0;G.still=0;ev({t:'shot',i,pw,ang,x:p.ball.x,y:p.ball.y});return true};
  G.aimSet=(i,a,pw)=>{const p=G.players[i];if(p)p.aim=a===null?null:{a,pw}};
  /* prediksi lintasan: simulasi pada salinan bola, hambatan bergerak dibekukan pada waktu sekarang */
  G.predict=function(i,ang,pw,maxLen){
    const p=G.players[i],L=G.level,b={x:p.ball.x,y:p.ball.y,vx:0,vy:0,padT:undefined,portT:undefined};const v=MINV+(MAXV-MINV)*pw;b.vx=Math.cos(ang)*v;b.vy=Math.sin(ang)*v;
    const pts=[[b.x,b.y]];let len=0,bounces=0,px=b.x,py=b.y;
    for(let k=0;k<200&&len<maxLen;k++){const e=[];stepBall(L,b,1/60,G.t,e);if(b.out||b.sunk){pts.push([b.x,b.y]);break}
      len+=hyp(b.x-px,b.y-py);px=b.x;py=b.y;if(k%3===0)pts.push([b.x,b.y]);if(e.some(z=>z.t==='wall'||z.t==='pad')&&++bounces>2)break;if(hyp(b.vx,b.vy)<8)break}
    return pts};
  function endRoll(p){
    const b=p.ball;b.vx=b.vy=0;
    if(b.out==='water'){p.strokes++;p.water++;ev({t:'penalty',i:p.i,why:'water'});b.x=p.last[0];b.y=p.last[1];b.out=null;b.vx=b.vy=0}
    if(b.sunk){p.done=true;finishPlayer(p)}
    else if(p.strokes>=MAXSTR){p.done=true;p.gaveUp=true;finishPlayer(p)}
    if(!p.done)p.farthest=Math.max(p.farthest,hyp(b.x-p.last[0],b.y-p.last[1]));
    if(G.players.every(q=>q.done)){G.state='holeEnd';G.holeEnd=0;ev({t:'holeEnd',h:G.hi})}
    else{nextTurn()}
  }
  function finishPlayer(p){
    const L=G.level,sc=p.gaveUp?MAXSTR+PEN:p.strokes,lab=labelOf(sc,L.par,p.gaveUp);
    p.scores[G.hi]=sc;p.labels[G.hi]=lab;p.total=p.scores.reduce((a,b)=>a+(b||0),0);if(sc===1&&!p.gaveUp)p.aces++;if(!p.gaveUp)p.best=Math.min(p.best,sc);
    ev({t:p.ball.sunk?'sink':'giveup',i:p.i,strokes:sc,label:lab,par:L.par})}
  G.step=function(dt){
    if(G.over)return;G.time+=dt;if(G.hold>0){G.hold-=dt;G.t+=dt;return}
    if(G.state==='aim'){const p=curP();if(p.bot){p.wait+=dt;if(p.wait>1.1){p.wait=0;const s=G.botPlan(p.i);G.shoot(p.i,s.a,s.p)}}}
    if(G.state==='roll'){
      const p=curP();let rem=dt;
      while(rem>1e-9){const h=Math.min(STEP,rem);rem-=h;const e=[];stepBall(G.level,p.ball,h,G.t,e);G.t+=h;G.moveT+=h;for(const z of e)ev(z);
        if(p.ball.sunk||p.ball.out)break}
      const sp=hyp(p.ball.vx,p.ball.vy);
      if(p.ball.sunk||p.ball.out||sp<1||G.moveT>16){if(G.moveT>16){p.ball.vx=p.ball.vy=0}G.still+=dt;
        if(p.ball.sunk||p.ball.out||G.still>.25){G.still=0;if(p.ball.sunk)ev({t:'drop',i:p.i,x:p.ball.x,y:p.ball.y});endRoll(p)}}
      else G.still=0;
    }else if(G.state==='aim'||G.state==='holeEnd')G.t+=dt;
    if(G.state==='holeEnd'){G.holeEnd+=dt;if(G.holeEnd>4.2){if(G.hi+1<holes.length)loadHole(G.hi+1);else finishGame()}}
  };
  G.skipHoleEnd=()=>{if(G.state==='holeEnd'&&G.holeEnd>.8)G.holeEnd=9};
  function finishGame(){
    G.over=true;G.state='over';const P=G.players;
    P.forEach(p=>p.total=p.scores.reduce((a,b)=>a+(b||0),0));
    G.ranking=P.map(p=>p.i).sort((a,b)=>P[a].total-P[b].total||P[a].best-P[b].best||a-b);
    const m=P[G.ranking[0]].total;G.winners=P.filter(p=>p.total===m).map(p=>p.i);ev({t:'over'})}
  /* bot: coba banyak pukulan pada simulasi, pilih yang paling dekat dengan lubang menurut peta jarak */
  G.botPlan=function(i){
    const p=G.players[i],L=G.level,df=distField(L),cands=[];
    for(let k=0;k<72;k++){const a=k/72*TAU;
      for(const pw of[.35,.55,.75,1]){
        const b={x:p.ball.x,y:p.ball.y,vx:Math.cos(a)*(MINV+(MAXV-MINV)*pw),vy:Math.sin(a)*(MINV+(MAXV-MINV)*pw)};
        let t=G.t;for(let s=0;s<480&&!b.out&&!b.sunk;s++){stepBall(L,b,1/60,t,null);t+=1/60;if(hyp(b.vx,b.vy)<6)break}
        let sc=b.sunk?-1000:b.out?900:df.at(b.x,b.y);if(!b.sunk&&!b.out&&!df.ok[Math.max(0,Math.min(df.H-1,b.y/df.C|0))*df.W+Math.max(0,Math.min(df.W-1,b.x/df.C|0))])sc+=40;
        cands.push({a,p:pw,sc})}}
    cands.sort((x,y)=>x.sc-y.sc);const top=cands.slice(0,3),c=top[Math.min(top.length-1,rng()*3|0)];
    const err=(rng()-.5)*.075*(p.strokes>=5?.3:1),perr=(rng()-.5)*.08;
    return{a:c.a+err,p:Math.max(.08,Math.min(1,c.p+perr)),sc:c.sc}};
  loadHole(0);
  return G}
return{create,LEVELS,ALL,NAMES,HEX,BR,HOLE_R,MAXV,MINV,MAXSTR,PEN,STEP,labelOf,prep,surface,distField,movingAt,stepBall,inPoly,ell,rect,hyp}
});
