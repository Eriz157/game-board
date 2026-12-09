/* Mesin aturan Dooms Snake and Letter Piece (tanpa tampilan). */
(function(root){
'use strict';
const END=100, TRAP_BACK=5, TELE=15;
const COLORS=['Merah','Biru','Kuning','Hijau'];
const ROLES={
 assassin:{name:'Assassin',icon:'🗡️',every:3,max:2,color:'#ff3b6b',skill:'Serangan Bayangan',desc:'Kirim satu lawan mundur sejauh angka gacha 0 sampai 6 petak. Dapat 1 stak tiap 3 putaran, maksimum 2.'},
 guardian:{name:'Guardian',icon:'🔰',every:3,max:3,color:'#ffc43d',skill:'Benteng Suci',desc:'Aktifkan untuk menahan 1 efek negatif apa pun (termasuk ular). Efek tidak menumpuk. Dapat 1 stak tiap 3 putaran, maksimum 3.'},
 magician:{name:'Magician',icon:'🔮',every:5,max:1,color:'#b66bff',skill:'Takdir Pilihan',desc:'Tidak usah lempar dadu, pilih sendiri angka 1 sampai 6. Dapat 1 stak tiap 5 putaran, maksimum 1.'},
 explorer:{name:'Explorer',icon:'🧭',every:3,max:3,color:'#35e08a',skill:'Langkah Penjelajah',desc:'Tambah langkah pada dadu. Awalnya +3, naik 1 tiap naik tangga dan turun 1 tiap kena ular (paling kecil 1, paling besar 5). Dapat 1 stak tiap 3 putaran, maksimum 3.'}
};
const ITEMS={
 teleport:{name:'Teleport',icon:'🌀',need:'auto',desc:'Langsung pindah 15 petak ke depan. Tidak bisa dipakai kalau melewati petak 100.'},
 shield:{name:'Shield',icon:'🛡️',need:'auto',desc:'Kebal dari 1 serangan apa pun. Bertahan 2 putaran.'},
 trap:{name:'Trap',icon:'🪤',need:'cell',desc:'Pasang perangkap tersembunyi di satu petak. Lawan yang menginjaknya mundur 5 petak. Sekali pakai, bertahan 5 putaran.'},
 master:{name:'Dice Master',icon:'🎲',need:'oppnum',desc:'Tentukan angka dadu lawan pada lemparan berikutnya.'},
 swap:{name:'Swap',icon:'🔁',need:'opp',desc:'Bertukar posisi dengan pemain lain.'},
 freeze:{name:'Freeze',icon:'❄️',need:'opp',desc:'Satu lawan kehilangan giliran berikutnya.'},
 double:{name:'Double Trouble',icon:'✖️',need:'auto',desc:'Hasil dadumu pada lemparan ini digandakan.'},
 ladder:{name:'Ladder Builder',icon:'🪜',need:'cell',desc:'Bangun tangga sementara dari petak pilihanmu. Panjangnya acak, bertahan 3 putaran, bisa dinaiki siapa saja.'}
};
const KEYS=Object.keys(ITEMS), ROLE_KEYS=Object.keys(ROLES);
const TILES={
 cursed:{name:'Cursed Tile',icon:'💀',desc:'Lemparan dadu berikutnya bernilai negatif.'},
 treasure:{name:'Treasure Tile',icon:'💎',desc:'Dapat 1 mystery box.'},
 safe:{name:'Safe Tile',icon:'🕊️',desc:'Tidak bisa diserang atau kena perangkap, semua kutukan hilang.'},
 chaos:{name:'Chaos Tile',icon:'🌪️',desc:'Semua ular dan tangga diacak ulang.'}
};
const rowOf=n=>Math.floor((n-1)/10);

function create(opt){
  const rng=opt.rng||Math.random;
  const ri=(a,b)=>a+Math.floor(rng()*(b-a+1));
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=ri(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
  const G={active:opt.active.slice(),sixRule:opt.sixRule!==false,turn:-1,phase:'wait',v:0,events:[],winner:-1,ranking:[],turns:0,extras:0,last:0,
    snakes:[],ladders:[],temps:[],traps:[],tiles:{}};
  const roles=shuffle(ROLE_KEYS.slice());
  G.players=COLORS.map((_,c)=>({pos:0,role:roles[c],stack:0,count:0,bonus:3,guard:false,boost:false,curse:false,double:false,frozen:false,forced:0,shield:0,inv:[]}));
  const emit=e=>G.events.push(e);
  const P=c=>G.players[c];
  const opponents=c=>[0,1,2,3].filter(o=>o!==c&&G.active[o]);
  const tileAt=n=>G.tiles[n]||null;
  const isSafe=n=>tileAt(n)==='safe';

  /* ---------- papan ---------- */
  function makeTiles(){
    const place=(type,count,lo,hi)=>{
      /* sebar merata: bagi rentang jadi beberapa pita */
      const span=(hi-lo+1)/count;
      for(let k=0;k<count;k++){
        for(let t=0;t<60;t++){
          const n=ri(Math.floor(lo+span*k),Math.min(hi,Math.floor(lo+span*(k+1))));
          if(!G.tiles[n]){G.tiles[n]=type;break}
        }
      }
    };
    G.tiles={};
    place('chaos',1,35,75);place('safe',5,10,96);place('treasure',11,4,97);place('cursed',6,12,98);
  }
  /* tangga & ular dibuat pendek-menengah dan sebisa mungkin tidak saling silang, agar papan terbaca */
  const xy=n=>{const r=rowOf(n),k=(n-1)%10;return[r%2?9-k:k,r]};
  const side=(a,b,c)=>Math.sign((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
  const crosses=(p,q,r,s)=>side(p,q,r)*side(p,q,s)<0&&side(r,s,p)*side(r,s,q)<0;
  function makeLinks(){
    const busy=new Set([1,END,...Object.keys(G.tiles).map(Number),...G.players.map(p=>p.pos),...G.traps.map(t=>t.at),...G.temps.flatMap(t=>[t.from,t.to])]);
    const lines=[];
    G.ladders=[];G.snakes=[];
    for(let t=0;t<30000&&(G.ladders.length<7||G.snakes.length<7);t++){
      const snake=G.snakes.length<G.ladders.length,list=snake?G.snakes:G.ladders;
      if(list.length>=7)continue;
      /* sebar: tiap ular/tangga punya pita ketinggian sendiri */
      const row=t<12000?Math.min(8,Math.floor(list.length*9/7)+ri(0,1)):ri(0,8);
      const low=row*10+ri(1,10),high=Math.min(99,(row+ri(1,3))*10+ri(1,10));
      if(low<2||high>99||high-low<8||busy.has(low)||busy.has(high)||rowOf(low)===rowOf(high))continue;
      const a=xy(low),b=xy(high);
      if(Math.abs(a[0]-b[0])>(t<20000?3:5))continue;
      const n=lines.filter(([c,d])=>crosses(a,b,c,d)).length;
      if(n>(t<8000?0:t<20000?1:3))continue;
      busy.add(low);busy.add(high);lines.push([a,b]);
      list.push(snake?{from:high,to:low}:{from:low,to:high});
    }
  }
  makeTiles();makeLinks();

  /* ---------- pertahanan ---------- */
  /* true bila efek negatif tertahan (perisai item dulu, lalu Guardian) */
  function blocked(c,kind){
    const p=P(c);
    if(p.shield>0){p.shield=0;emit({type:'blocked',color:c,by:'shield',kind});return true}
    if(p.guard){p.guard=false;emit({type:'blocked',color:c,by:'guard',kind});return true}
    return false;
  }
  function purify(c){
    const p=P(c),had=p.curse||p.frozen||p.forced>0;
    p.curse=false;p.frozen=false;p.forced=0;
    emit({type:'safe',color:c,cleared:had});
  }
  function grant(c){
    const item=KEYS[ri(0,KEYS.length-1)];
    P(c).inv.push(item);
    emit({type:'box',color:c,item});
  }
  function move(c,to,kind,path){
    const p=P(c),from=p.pos;
    if(to===from&&!path)return;
    p.pos=to;
    emit({type:'move',color:c,from,to,kind,path:path||[from,to]});
  }
  const bonusShift=(c,d)=>{const p=P(c);if(p.role!=='explorer')return;const n=Math.max(1,Math.min(5,p.bonus+d));if(n!==p.bonus){p.bonus=n;emit({type:'bonus',color:c,bonus:n})}};
  const ladderAt=n=>G.ladders.find(l=>l.from===n)||G.temps.find(l=>l.from===n);

  function trapCheck(c,depth){
    const p=P(c),k=G.traps.findIndex(t=>t.at===p.pos&&t.owner!==c);
    if(k<0)return false;
    const t=G.traps.splice(k,1)[0];
    emit({type:'trapHit',color:c,at:t.at,owner:t.owner});
    if(blocked(c,'trap'))return false;
    move(c,Math.max(1,p.pos-TRAP_BACK),'trap');
    land(c,depth+1);
    return true;
  }
  /* terapkan aturan petak tempat pemain berhenti */
  function land(c,depth=0){
    const p=P(c),n=p.pos;
    if(G.phase==='over'||depth>6||n<1)return;
    if(n>=END){win(c);return}
    if(isSafe(n)){purify(c);return}
    if(trapCheck(c,depth))return;
    const l=ladderAt(n);
    if(l){move(c,l.to,'ladder');bonusShift(c,1);land(c,depth+1);return}
    const s=G.snakes.find(s=>s.from===n);
    if(s){
      if(!blocked(c,'snake')){move(c,s.to,'snake');bonusShift(c,-1);land(c,depth+1)}
      return;
    }
    const t=tileAt(n);
    if(t==='cursed'){if(!p.curse&&!blocked(c,'cursed')){p.curse=true;emit({type:'cursed',color:c})}}
    else if(t==='treasure'){emit({type:'treasure',color:c});grant(c)}
    else if(t==='chaos'){
      makeLinks();
      emit({type:'chaos',color:c,snakes:G.snakes.slice(),ladders:G.ladders.slice()});
    }
  }
  function win(c){
    if(G.phase==='over')return;
    G.phase='over';G.winner=c;
    G.ranking=[0,1,2,3].filter(o=>G.active[o]).sort((a,b)=>(b===c)-(a===c)||P(b).pos-P(a).pos);
    emit({type:'win',color:c,ranking:G.ranking});
  }

  /* ---------- giliran ---------- */
  function beginTurn(c){
    const p=P(c);
    G.turn=c;G.turns++;G.extras=0;G.phase='roll';
    emit({type:'turn',color:c});
    if(p.shield>0&&--p.shield===0)emit({type:'expire',what:'shield',color:c});
    for(const list of [G.traps,G.temps]){
      for(let k=list.length-1;k>=0;k--){
        const t=list[k];
        if(t.owner===c&&--t.ttl<=0){list.splice(k,1);emit({type:'expire',what:list===G.traps?'trap':'ladder',color:c,at:t.at||t.from})}
      }
    }
  }
  function nextTurn(){
    if(G.phase==='over')return;
    let c=G.turn;
    for(let guard=0;guard<12;guard++){
      do{c=(c+1)%4}while(!G.active[c]);
      beginTurn(c);
      if(!P(c).frozen)return;
      P(c).frozen=false;emit({type:'skip',color:c});
    }
  }
  /* akhir satu giliran penuh: isi kemampuan role */
  function endTurn(c){
    const p=P(c),r=ROLES[p.role];
    if(++p.count>=r.every){
      p.count=0;
      if(p.stack<r.max){p.stack++;emit({type:'charge',color:c,stack:p.stack})}
    }
    nextTurn();
  }

  function go(c,base,manual,forced){
    const p=P(c),mods=[];
    let value=base;
    if(forced)mods.push('master');
    if(p.double){value*=2;mods.push('double');p.double=false}
    if(p.boost){value+=p.bonus;mods.push('boost');p.boost=false}
    const cursed=p.curse;
    if(cursed){value=-value;mods.push('cursed');p.curse=false}
    G.last=base;
    emit({type:'roll',color:c,base,value,mods,manual,bonus:p.bonus});
    const from=p.pos,path=[from];
    let to=from,dir=Math.sign(value);
    for(let k=0;k<Math.abs(value);k++){
      if(to+dir>END)dir=-1;                    // mentok di 100: memantul
      if(to+dir<(from>0?1:0))break;
      to+=dir;path.push(to);
    }
    if(path.length>1){
      move(c,to,value<0?'back':'walk',path);
      land(c);
    }else emit({type:'noMove',color:c});
    if(G.phase==='over')return;
    if(G.sixRule&&base===6&&!manual&&!forced&&!cursed&&G.extras<2){
      G.extras++;emit({type:'again',color:c});
    }else endTurn(c);
  }
  const can=c=>G.phase==='roll'&&c===G.turn;
  function roll(c,value){
    if(!can(c))return false;
    const p=P(c),forced=p.forced;
    p.forced=0;G.v++;
    go(c,forced||value||ri(1,6),false,!!forced);
    return true;
  }

  /* ---------- kemampuan role ---------- */
  const attackable=c=>opponents(c).filter(o=>!isSafe(P(o).pos));
  function abilityTargets(c){
    const p=P(c);
    if(p.stack<1)return{ok:false,why:'Stak belum terisi'};
    if(p.role==='assassin'){const opp=attackable(c).filter(o=>P(o).pos>1);return{ok:!!opp.length,opp,why:'Lawan masih di start atau di petak aman'}}
    if(p.role==='guardian')return{ok:!p.guard,why:'Benteng sudah aktif'};
    if(p.role==='explorer')return{ok:!p.boost,why:'Sudah aktif untuk lemparan ini'};
    return{ok:true};
  }
  function ability(c,t={}){
    if(!can(c))return false;
    const p=P(c),T=abilityTargets(c);
    if(!T.ok)return false;
    if(p.role==='assassin'&&!T.opp.includes(t.opp))return false;
    if(p.role==='magician'&&!(Number.isInteger(t.value)&&t.value>=1&&t.value<=6))return false;
    p.stack--;G.v++;
    if(p.role==='assassin'){
      const n=ri(0,6),o=t.opp;
      emit({type:'ability',color:c,role:p.role,target:o,n});
      if(n>0&&!blocked(o,'assassin')){move(o,Math.max(1,P(o).pos-n),'assassin');land(o)}
    }else if(p.role==='guardian'){p.guard=true;emit({type:'ability',color:c,role:p.role})}
    else if(p.role==='explorer'){p.boost=true;emit({type:'ability',color:c,role:p.role,bonus:p.bonus})}
    else{
      p.forced=0;
      emit({type:'ability',color:c,role:p.role,value:t.value});
      go(c,t.value,true,false);
    }
    return true;
  }

  /* ---------- item mystery box ---------- */
  const occupied=n=>[0,1,2,3].some(o=>G.active[o]&&P(o).pos===n);
  const plain=n=>!tileAt(n)&&!occupied(n)&&!G.snakes.some(s=>s.from===n)&&!ladderAt(n)&&!G.traps.some(t=>t.at===n);
  function targets(c,item){
    const p=P(c),T={ok:true,why:''};
    const range=(a,b)=>Array.from({length:b-a+1},(_,k)=>a+k);
    switch(item){
      case 'teleport':T.ok=p.pos+TELE<=END;T.why='Akan melewati petak 100';break;
      case 'shield':T.ok=!p.shield;T.why='Perisai masih aktif';break;
      case 'double':T.ok=!p.double;T.why='Sudah aktif';break;
      case 'trap':T.cells=range(2,99).filter(plain);T.ok=!!T.cells.length;break;
      case 'ladder':T.cells=range(2,91).filter(plain);T.ok=!!T.cells.length;break;
      case 'master':T.opp=attackable(c).filter(o=>!P(o).forced);break;
      case 'freeze':T.opp=attackable(c).filter(o=>!P(o).frozen);break;
      case 'swap':T.opp=p.pos>0?attackable(c).filter(o=>P(o).pos>0&&P(o).pos!==p.pos):[];break;
    }
    if(T.opp){T.ok=!!T.opp.length;T.why=item==='swap'&&!p.pos?'Kamu masih di start':'Tidak ada lawan yang bisa dikenai'}
    return T;
  }
  const usable=(c,item)=>targets(c,item).ok;
  function use(c,slot,t={}){
    if(!can(c))return false;
    const p=P(c),item=p.inv[slot];
    if(!item)return false;
    const T=targets(c,item);
    if(!T.ok)return false;
    if(T.cells&&!T.cells.includes(t.cell))return false;
    if(T.opp&&!T.opp.includes(t.opp))return false;
    if(item==='master'&&!(Number.isInteger(t.value)&&t.value>=1&&t.value<=6))return false;
    p.inv.splice(slot,1);G.v++;
    const e={type:'item',color:c,item,target:t};
    switch(item){
      case 'teleport':emit(e);move(c,p.pos+TELE,'teleport');land(c);break;
      case 'shield':p.shield=2;emit(e);break;
      case 'double':p.double=true;emit(e);break;
      case 'trap':G.traps.push({at:t.cell,owner:c,ttl:5});emit(e);break;
      case 'ladder':{
        let len=ri(8,30),top=Math.min(99,t.cell+len);
        while(top>t.cell+1&&G.snakes.some(s=>s.from===top))top--;
        const l={from:t.cell,to:top,owner:c,ttl:3};
        G.temps.push(l);e.ladder={...l};emit(e);break;
      }
      case 'master':emit(e);if(!blocked(t.opp,'master'))P(t.opp).forced=t.value;break;
      case 'freeze':emit(e);if(!blocked(t.opp,'freeze'))P(t.opp).frozen=true;break;
      case 'swap':{
        emit(e);
        if(blocked(t.opp,'swap'))break;
        const o=P(t.opp),a=p.pos,b=o.pos;
        p.pos=b;o.pos=a;
        emit({type:'move',color:c,from:a,to:b,kind:'swap',path:[a,b]});
        emit({type:'move',color:t.opp,from:b,to:a,kind:'swap',path:[b,a]});
        for(const k of [c,t.opp]){if(isSafe(P(k).pos))purify(k);else trapCheck(k,0)}
        break;
      }
    }
    return true;
  }

  /* ---------- bot ---------- */
  function score(c,n){
    if(n===END)return 1000;
    let s=n;
    const l=ladderAt(n),sn=G.snakes.find(x=>x.from===n),t=tileAt(n);
    if(l)s=l.to+5;
    else if(sn&&!P(c).guard&&!P(c).shield)s=sn.to-5;
    if(t==='treasure')s+=8;
    if(t==='safe')s+=4;
    if(t==='cursed')s-=8;
    if(G.traps.some(x=>x.at===n&&x.owner===c))s+=0;
    return s;
  }
  const leader=list=>list.slice().sort((a,b)=>P(b).pos-P(a).pos)[0];
  function bot(){
    const c=G.turn,p=P(c);
    if(G.phase!=='roll')return null;
    const T=abilityTargets(c);
    if(T.ok){
      if(p.role==='assassin')return{t:'ability',target:{opp:leader(T.opp)}};
      if(p.role==='guardian')return{t:'ability',target:{}};
      if(p.role==='explorer'&&!p.curse&&p.pos+6+p.bonus<=END)return{t:'ability',target:{}};
      if(p.role==='magician'&&!p.curse){
        const best=[1,2,3,4,5,6].map(v=>{const n=p.pos+v*(p.double?2:1);return{v,gain:n>END?-1:score(c,n)-p.pos}}).sort((a,b)=>b.gain-a.gain)[0];
        if(best.gain>=6)return{t:'ability',target:{value:best.v}};
      }
    }
    for(let slot=0;slot<p.inv.length;slot++){
      const item=p.inv[slot],U=targets(c,item);
      if(!U.ok)continue;
      const act=target=>({t:'use',slot,item,target});
      if(item==='teleport'&&score(c,p.pos+TELE)>p.pos+6)return act({});
      if(item==='shield')return act({});
      if(item==='double'&&!p.curse&&p.pos<85)return act({});
      if(item==='freeze')return act({opp:leader(U.opp)});
      if(item==='master')return act({opp:leader(U.opp),value:p.curse?1:1});
      if(item==='swap'){const o=leader(U.opp);if(P(o).pos-p.pos>12)return act({opp:o})}
      if(item==='trap'){
        const o=leader(opponents(c));
        const cell=U.cells.find(n=>n>=P(o).pos+3&&n<=P(o).pos+8)??U.cells[ri(0,U.cells.length-1)];
        return act({cell});
      }
      if(item==='ladder'){
        const cell=U.cells.find(n=>n>=p.pos+2&&n<=p.pos+6);
        if(cell!==undefined)return act({cell});
      }
    }
    return{t:'roll'};
  }

  Object.assign(G,{roll,ability,use,abilityTargets,targets,usable,bot,land,tileAt,plain,makeLinks,
    start:()=>{G.turn=-1;G.phase='roll';nextTurn()}});
  return G;
}
root.Dooms={create,ROLES,ITEMS,TILES,KEYS,ROLE_KEYS,COLORS,END,TRAP_BACK,TELE};
})(typeof module!=='undefined'?module.exports:window);
