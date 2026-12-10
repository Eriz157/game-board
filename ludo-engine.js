/* Mesin aturan Ludo Chaos (tanpa tampilan). */
(function(root){
'use strict';
/* posisi bidak r: -1 = markas, 0..50 = lintasan, 51..55 = lorong warna, 56 = finis */
const FINISH=56, START=[0,13,26,39], STARS=[8,21,34,47];
const SAFE=new Set([...START,...STARS]);          // petak lintasan (mutlak) yang aman
const BOX_REL=new Set(STARS);                     // hanya petak bintang memberi mystery box
const COLORS=['Merah','Biru','Kuning','Hijau'];
const ITEMS={
 sniper:{name:'Sniper',icon:'🎯',need:'opp',desc:'Tembak satu bidak lawan di luar markas, ia pulang ke markas. Tidak bisa jika lawan di zona aman (bintang atau petak warna) atau berperisai.'},
 lucky:{name:'Lucky Step',icon:'🍀',need:'own',desc:'Satu bidakmu bergerak acak dari -1 sampai +6 langkah. Kalau dapat 0, bidak diam dan giliranmu langsung lewat.'},
 shield:{name:'Force Shield',icon:'🛡️',need:'own',desc:'Lindungi satu bidakmu sampai giliranmu berikutnya: tidak bisa ditembak, dimakan, atau terkena efek item lawan.'},
 teleport:{name:'Teleporter',icon:'🌀',need:'tele',desc:'Pindahkan satu bidakmu ke petak mana pun di lintasan, kecuali zona aman, area warnamu sendiri, dan petak yang ada bidak lawan.'},
 freeze:{name:'Time Freeze',icon:'❄️',need:'color',desc:'Bekukan satu warna lawan. Giliran dia berikutnya dilewati. Bidak berperisai tetap bebas.'},
 magnet:{name:'Magnetic Pull',icon:'🧲',need:'opp',desc:'Tarik satu bidak lawan mundur 3 langkah (paling jauh sampai petak mulainya). Aturan papan tetap berlaku di tempat mendarat.'},
 wings:{name:'Golden Wings',icon:'🪽',need:'own',desc:'Satu bidakmu melompat maju 5 langkah tanpa dadu.'},
 mirror:{name:'Mirror Cursed',icon:'🪞',need:'color',desc:'Kutuk satu warna lawan. Pada giliran berikutnya, bidak yang ia jalankan malah MUNDUR sebanyak angka dadu.'},
 golden:{name:'Golden Loot',icon:'🎁',need:'auto',desc:'Coba lagi! Langsung membuka satu mystery box tambahan.'},
 swap:{name:'Position Swap',icon:'🔁',need:'swap',desc:'Tukar posisi satu bidakmu dengan satu bidak lawan di lintasan.'}
};
const KEYS=Object.keys(ITEMS);
const absOf=(c,r)=>(START[c]+r)%52;
const relOf=(c,a)=>(a-START[c]+52)%52;
const onTrack=r=>r>=0&&r<=50;
/* area sendiri = seluruh lengan papan di samping markas (termasuk jalur menuju lorong finis) */
const ownArea=r=>r<=4||r>=44;

function create(opt){
  const rng=opt.rng||Math.random;
  const G={active:opt.active.slice(),turn:-1,phase:'roll',dice:0,sixes:0,v:0,events:[],winner:-1,ranking:[],turns:0,done:[false,false,false,false],order:[],miss:[0,0,0,0]};
  G.pieces=COLORS.map(()=>[0,1,2,3].map(()=>({r:-1,shield:false})));
  G.inv=COLORS.map(()=>[]);
  G.frozen=[null,null,null,null];G.mirror=[null,null,null,null];  // kutukan yang menunggu: {immune:[...]}
  G.cur={freeze:null,mirror:null};
  if(opt.quick)G.active.forEach((on,c)=>{if(on)G.pieces[c][0].r=0});
  const emit=e=>G.events.push(e);
  const P=(c,i)=>G.pieces[c][i];
  const opponents=c=>[0,1,2,3].filter(o=>o!==c&&G.active[o]&&!G.done[o]);

  function nextTurn(){
    if(G.phase==='over')return;
    for(let guard=0;guard<12;guard++){
      do{G.turn=(G.turn+1)%4}while(!G.active[G.turn]||G.done[G.turn]);
      const c=G.turn;
      G.turns++;G.sixes=0;G.dice=0;G.phase='roll';
      G.pieces[c].forEach(p=>p.shield=false);
      G.cur={freeze:G.frozen[c],mirror:G.mirror[c]};
      G.frozen[c]=null;G.mirror[c]=null;
      emit({type:'turn',color:c});
      /* beku: lewati, kecuali ada bidak yang kebal karena perisai */
      if(G.cur.freeze&&!G.cur.freeze.immune.some(i=>P(c,i).r>=0&&P(c,i).r<FINISH)){emit({type:'skip',color:c});continue}
      return;
    }
  }

  function grant(c,depth=0){
    let item=KEYS[Math.floor(rng()*KEYS.length)];
    if(item==='golden'&&depth>=4)item='wings';
    emit({type:'box',color:c,item});
    if(item==='golden')grant(c,depth+1);else G.inv[c].push(item);
  }

  /* Pemain yang semua bidaknya finis masuk peringkat. Permainan jalan terus sampai tinggal satu pemain (yang kalah). */
  function checkWin(){
    if(G.phase==='over')return true;
    for(let c=0;c<4;c++){
      if(!G.active[c]||G.done[c]||!G.pieces[c].every(p=>p.r===FINISH))continue;
      G.done[c]=true;G.order.push(c);
      emit({type:'rank',color:c,place:G.order.length});
    }
    const left=[0,1,2,3].filter(c=>G.active[c]&&!G.done[c]);
    if(left.length>1)return false;
    if(left.length===1){G.done[left[0]]=true;G.order.push(left[0])}
    G.phase='over';G.winner=G.order[0];G.ranking=G.order.slice();
    emit({type:'win',color:G.winner,ranking:G.ranking});
    return true;
  }

  /* pindahkan bidak lalu terapkan aturan petak tujuan */
  function place(c,i,to,kind){
    const p=P(c,i),from=p.r;
    p.r=to;
    emit({type:'move',color:c,i,from,to,kind});
    return arrive(c,i,from);
  }
  function arrive(c,i,from){
    const p=P(c,i),res={captured:false,finished:false};
    if(p.r===from)return res;
    if(onTrack(p.r)){
      const a=absOf(c,p.r);
      if(!SAFE.has(a))for(const o of opponents(c))G.pieces[o].forEach((q,j)=>{
        if(onTrack(q.r)&&absOf(o,q.r)===a){
          if(q.shield){emit({type:'blocked',color:o,i:j});return}
          const f=q.r;q.r=-1;res.captured=true;
          emit({type:'capture',color:o,i:j,by:c});
          emit({type:'move',color:o,i:j,from:f,to:-1,kind:'home'});
        }
      });
      if(BOX_REL.has(p.r))grant(c);
    }
    if(p.r===FINISH){res.finished=true;emit({type:'finish',color:c,i});if(!G.pieces[c].every(q=>q.r===FINISH))grant(c)}
    return res;
  }

  /* ---------- dadu & jalan ---------- */
  function legal(c=G.turn){
    const out=[],d=G.dice;
    if(G.phase!=='move'||c!==G.turn)return out;
    G.pieces[c].forEach((p,i)=>{
      if(G.cur.freeze&&!G.cur.freeze.immune.includes(i))return;
      const mirrored=!!G.cur.mirror&&!G.cur.mirror.immune.includes(i);
      if(mirrored){if(p.r>0&&p.r<FINISH)out.push({i,to:Math.max(0,p.r-d),mirrored})}
      else if(p.r<0){if(d===6)out.push({i,to:0})}
      else if(p.r<FINISH&&p.r+d<=FINISH)out.push({i,to:p.r+d});
    });
    return out;
  }
  function endMove(extra){
    if(checkWin())return;
    if(extra&&!G.done[G.turn]){G.phase='roll';G.dice=0;emit({type:'again',color:G.turn})}else nextTurn();
  }
  function roll(c,forced){
    if(G.phase!=='roll'||c!==G.turn)return false;
    /* semua bidak di markas: peluang angka 6 naik tiap lemparan gagal (1/6, lalu +14% tiap kali, maks 85%) */
    const stuck=G.pieces[c].every(p=>p.r<0||p.r===FINISH)&&G.pieces[c].some(p=>p.r<0);
    let d=forced;
    if(!d){
      if(stuck){const p6=Math.min(.85,1/6+.14*G.miss[c]);d=rng()<p6?6:1+Math.floor(rng()*5)}
      else d=1+Math.floor(rng()*6);
    }
    G.miss[c]=stuck&&d!==6?G.miss[c]+1:0;
    G.dice=d;G.phase='move';G.v++;
    emit({type:'roll',color:c,value:d,boost:stuck&&G.miss[c]>1});
    if(!legal(c).length){emit({type:'noMove',color:c,value:d});endMove(d===6)}
    return true;
  }
  function move(c,i){
    const m=legal(c).find(m=>m.i===i);
    if(!m)return false;
    G.v++;
    const wasOut=P(c,i).r<0;
    if(m.mirrored)G.cur.mirror=null;               // kutukan habis setelah satu gerakan
    const res=place(c,i,m.to,wasOut?'out':m.mirrored?'back':'walk');
    endMove(G.dice===6||res.captured||res.finished);
    return true;
  }

  /* ---------- item ---------- */
  function targets(c,item){
    const mine=f=>G.pieces[c].map((p,i)=>({p,i})).filter(({p})=>f(p)).map(x=>x.i);
    const theirs=f=>opponents(c).flatMap(o=>G.pieces[o].map((p,i)=>({p,i,o})).filter(({p,o})=>f(p,o)).map(x=>({color:x.o,i:x.i})));
    const board=p=>p.r>=0&&p.r<FINISH;
    switch(item){
      case 'sniper':return{opp:theirs((p,o)=>onTrack(p.r)&&!p.shield&&!SAFE.has(absOf(o,p.r)))};
      case 'magnet':return{opp:theirs(p=>p.r>0&&p.r<=50&&!p.shield)};
      case 'lucky':case 'wings':return{own:mine(board)};
      case 'shield':return{own:mine(p=>board(p)&&!p.shield)};
      case 'teleport':{
        const cells=[];const taken=new Set(opponents(c).flatMap(o=>G.pieces[o].filter(q=>onTrack(q.r)).map(q=>absOf(o,q.r))));
        for(let r=1;r<=50;r++)if(!ownArea(r)&&!SAFE.has(absOf(c,r))&&!taken.has(absOf(c,r)))cells.push(r);
        return{own:mine(p=>p.r<FINISH),cells};
      }
      case 'freeze':return{colors:opponents(c).filter(o=>!G.frozen[o])};
      case 'mirror':return{colors:opponents(c).filter(o=>!G.mirror[o])};
      case 'swap':{
        /* petak tepat di belakang petak mulai tidak ada di lintasan warna tsb */
        const opp=theirs((p,o)=>onTrack(p.r)&&!p.shield&&relOf(c,absOf(o,p.r))<=50);
        const own=mine(p=>onTrack(p.r));
        return{own,opp};
      }
    }
    return{};
  }
  function usable(c,item){
    const t=targets(c,item);
    if(item==='swap')return t.own.some(i=>t.opp.some(o=>swapOk(c,i,o)));
    return !!((t.own&&t.own.length)||(t.opp&&t.opp.length)||(t.colors&&t.colors.length));
  }
  function swapOk(c,i,o){
    const a=absOf(c,P(c,i).r),b=absOf(o.color,P(o.color,o.i).r);
    return a!==b&&relOf(o.color,a)<=50&&relOf(c,b)<=50;
  }
  function use(c,slot,t){
    if(G.phase!=='roll'||c!==G.turn)return false;
    const item=G.inv[c][slot];
    if(!item||!t)return false;
    const T=targets(c,item);
    const own=()=>T.own.includes(t.own);
    const opp=()=>t.opp&&T.opp.some(o=>o.color===t.opp.color&&o.i===t.opp.i);
    const ok={sniper:opp,magnet:opp,lucky:own,wings:own,shield:own,
      teleport:()=>own()&&T.cells.includes(t.cell)&&P(c,t.own).r!==t.cell,
      freeze:()=>T.colors.includes(t.color),mirror:()=>T.colors.includes(t.color),
      swap:()=>own()&&opp()&&swapOk(c,t.own,t.opp)}[item];
    if(!ok||!ok())return false;
    G.inv[c].splice(slot,1);G.v++;
    emit({type:'item',color:c,item,target:t});
    let skip=false;
    switch(item){
      case 'sniper':{const{color,i}=t.opp,from=P(color,i).r;P(color,i).r=-1;emit({type:'move',color,i,from,to:-1,kind:'home'});break}
      case 'magnet':{const{color,i}=t.opp;place(color,i,Math.max(0,P(color,i).r-3),'back');break}
      case 'wings':place(c,t.own,Math.min(FINISH,P(c,t.own).r+5),'fly');break;
      case 'lucky':{
        const n=Math.floor(rng()*8)-1,r=P(c,t.own).r;
        emit({type:'lucky',color:c,i:t.own,n});
        if(n===0)skip=true;else place(c,t.own,Math.max(0,Math.min(FINISH,r+n)),n<0?'back':'walk');
        break;
      }
      case 'shield':P(c,t.own).shield=true;break;
      case 'teleport':place(c,t.own,t.cell,'teleport');break;
      case 'freeze':case 'mirror':{
        const immune=G.pieces[t.color].map((p,i)=>p.shield?i:-1).filter(i=>i>=0);
        (item==='freeze'?G.frozen:G.mirror)[t.color]={immune};
        break;
      }
      case 'swap':{
        const a=P(c,t.own),{color,i}=t.opp,b=P(color,i);
        const ra=a.r,rb=b.r,na=relOf(c,absOf(color,rb)),nb=relOf(color,absOf(c,ra));
        a.r=na;b.r=nb;
        emit({type:'move',color:c,i:t.own,from:ra,to:na,kind:'swap'});
        emit({type:'move',color,i,from:rb,to:nb,kind:'swap'});
        if(BOX_REL.has(na))grant(c);
        if(BOX_REL.has(nb))grant(color);
        break;
      }
    }
    if(!checkWin()){if(G.done[c])nextTurn();else if(skip){emit({type:'skip',color:c,lucky:true});nextTurn()}}
    return true;
  }

  /* ---------- bot ---------- */
  function botItem(){
    const c=G.turn;
    if(G.phase!=='roll')return null;
    const prog=o=>G.pieces[o].reduce((s,p)=>s+Math.max(0,p.r),0);
    for(let slot=0;slot<G.inv[c].length;slot++){
      const item=G.inv[c][slot],T=targets(c,item);
      if(!usable(c,item))continue;
      const far=list=>list.slice().sort((a,b)=>P(b.color,b.i).r-P(a.color,a.i).r)[0];
      const mineFar=()=>T.own.slice().sort((a,b)=>P(c,b).r-P(c,a).r)[0];
      if(item==='sniper'||item==='magnet')return{slot,t:{opp:far(T.opp)}};
      if(item==='freeze'||item==='mirror')return{slot,t:{color:T.colors.slice().sort((a,b)=>prog(b)-prog(a))[0]}};
      if(item==='wings'||item==='lucky')return{slot,t:{own:mineFar()}};
      if(item==='shield'){const own=T.own.filter(i=>onTrack(P(c,i).r)&&!SAFE.has(absOf(c,P(c,i).r)));if(own.length)return{slot,t:{own:own[0]}}}
      if(item==='teleport'){const i=T.own.slice().sort((a,b)=>P(c,a).r-P(c,b).r)[0];if(P(c,i).r<30)return{slot,t:{own:i,cell:T.cells[T.cells.length-1]}}}
      if(item==='swap'){
        for(const i of T.own)for(const o of T.opp)
          if(swapOk(c,i,o)&&relOf(c,absOf(o.color,P(o.color,o.i).r))-P(c,i).r>12)return{slot,t:{own:i,opp:o}};
      }
    }
    return null;
  }
  function botMove(){
    const c=G.turn,list=legal(c);
    const score=m=>{
      const p=P(c,m.i);let s=m.to-p.r;
      if(m.to===FINISH)s+=100;
      if(p.r<0)s+=40;
      if(onTrack(m.to)){
        const a=absOf(c,m.to);
        if(!SAFE.has(a)&&opponents(c).some(o=>G.pieces[o].some(q=>onTrack(q.r)&&absOf(o,q.r)===a)))s+=60;
        if(SAFE.has(a))s+=12;
        if(BOX_REL.has(m.to))s+=25;
      }else if(m.to>50)s+=15;
      return s+rng();
    };
    return list.sort((a,b)=>score(b)-score(a))[0];
  }

  Object.assign(G,{roll,move,use,legal,targets,usable,swapOk,botItem,botMove,start:()=>{G.turn=-1;nextTurn()},grant,checkWin});
  return G;
}
root.Ludo={create,ITEMS,KEYS,COLORS,START,STARS,SAFE,BOX_REL,FINISH,absOf,relOf};
})(typeof module!=='undefined'?module.exports:window);
