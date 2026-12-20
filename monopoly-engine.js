/* MONOPOLI: mesin aturan murni (tanpa tampilan). Dipakai layar laptop, konsol HP, dan bot.
   Semua perubahan lewat G.act(pemain, aksi). Hasil animasi dikirim lewat G.events. */
(function(root,f){if(typeof module==='object'&&module.exports)module.exports=f();else root.Mono=f()})(this,function(){
'use strict';

const NAMES=['Rubi','Safir','Zamrud','Topaz'];
const HEX=['#ff3b5c','#3b8bff','#1fd6a0','#ffc233'];
const GROUPS={
  brown:{n:'Cokelat',c:'#9a5b3a'},lblue:{n:'Biru Muda',c:'#7fd6ff'},pink:{n:'Merah Muda',c:'#ff6fb8'},orange:{n:'Jingga',c:'#ff9a3c'},
  red:{n:'Merah',c:'#ff3b4e'},yellow:{n:'Kuning',c:'#ffe23d'},green:{n:'Hijau',c:'#2fcf6e'},dblue:{n:'Biru Tua',c:'#2f5bff'}
};
const GORDER=['brown','lblue','pink','orange','red','yellow','green','dblue'];
const P=(n,g,p,h,r)=>({k:'prop',n,g,p,h,r});
const SQ=[
  {k:'go',n:'MULAI'},
  P('Sabang','brown',60,50,[2,10,30,90,160,250]),
  {k:'chest',n:'Dana Umum'},
  P('Ternate','brown',60,50,[4,20,60,180,320,450]),
  {k:'tax',n:'Pajak Penghasilan',a:200},
  {k:'station',n:'Stasiun Gambir',p:200},
  P('Pontianak','lblue',100,50,[6,30,90,270,400,550]),
  {k:'chance',n:'Kesempatan'},
  P('Jambi','lblue',100,50,[6,30,90,270,400,550]),
  P('Manado','lblue',120,50,[8,40,100,300,450,600]),
  {k:'jail',n:'Penjara'},
  P('Palembang','pink',140,100,[10,50,150,450,625,750]),
  {k:'util',n:'Listrik PLN',p:150},
  P('Padang','pink',140,100,[10,50,150,450,625,750]),
  P('Medan','pink',160,100,[12,60,180,500,700,900]),
  {k:'station',n:'Stasiun Bandung',p:200},
  P('Banjarmasin','orange',180,100,[14,70,200,550,750,950]),
  {k:'chest',n:'Dana Umum'},
  P('Pekanbaru','orange',180,100,[14,70,200,550,750,950]),
  P('Makassar','orange',200,100,[16,80,220,600,800,1000]),
  {k:'park',n:'Rehat'},
  P('Semarang','red',220,150,[18,90,250,700,875,1050]),
  {k:'chance',n:'Kesempatan'},
  P('Solo','red',220,150,[18,90,250,700,875,1050]),
  P('Malang','red',240,150,[20,100,300,750,925,1100]),
  {k:'station',n:'Stasiun Tugu',p:200},
  P('Bandung','yellow',260,150,[22,110,330,800,975,1150]),
  P('Denpasar','yellow',260,150,[22,110,330,800,975,1150]),
  {k:'util',n:'Air PDAM',p:150},
  P('Surabaya','yellow',280,150,[24,120,360,850,1025,1200]),
  {k:'gojail',n:'Masuk Penjara'},
  P('Yogyakarta','green',300,200,[26,130,390,900,1100,1275]),
  P('Balikpapan','green',300,200,[26,130,390,900,1100,1275]),
  {k:'chest',n:'Dana Umum'},
  P('Batam','green',320,200,[28,150,450,1000,1200,1400]),
  {k:'station',n:'Stasiun Gubeng',p:200},
  {k:'chance',n:'Kesempatan'},
  P('Jakarta','dblue',350,200,[35,175,500,1100,1300,1500]),
  {k:'tax',n:'Pajak Mewah',a:100},
  P('Nusantara','dblue',400,200,[50,200,600,1400,1700,2000])
];
const STATIONS=[5,15,25,35],UTILS=[12,28];
const GROUP_SQ={};SQ.forEach((s,i)=>{if(s.g)(GROUP_SQ[s.g]=GROUP_SQ[s.g]||[]).push(i)});
const priceOf=i=>SQ[i].p||0;
const ownable=i=>{const k=SQ[i].k;return k==='prop'||k==='station'||k==='util'};

/* kartu: tx=teks, e=efek */
const CHANCE=[
  {tx:'Maju ke MULAI. Ambil $200.',e:'adv',to:0},
  {tx:'Maju ke Makassar. Lewat MULAI, ambil $200.',e:'adv',to:19},
  {tx:'Maju ke Semarang. Lewat MULAI, ambil $200.',e:'adv',to:21},
  {tx:'Maju ke Nusantara.',e:'adv',to:39},
  {tx:'Maju ke utilitas terdekat. Kalau ada pemilik, bayar 10 kali lemparan dadu.',e:'near',kind:'util'},
  {tx:'Maju ke stasiun terdekat. Kalau ada pemilik, bayar sewa dua kali lipat.',e:'near',kind:'station'},
  {tx:'Maju ke stasiun terdekat. Kalau ada pemilik, bayar sewa dua kali lipat.',e:'near',kind:'station'},
  {tx:'Bank membayar dividen $50.',e:'cash',a:50},
  {tx:'Kartu Bebas Penjara. Simpan sampai dipakai.',e:'gooj'},
  {tx:'Mundur 3 petak.',e:'back',n:3},
  {tx:'Masuk Penjara. Jangan lewat MULAI.',e:'jail'},
  {tx:'Perbaikan bangunan: bayar $25 per rumah dan $100 per hotel.',e:'repair',h:25,t:100},
  {tx:'Denda ngebut $15.',e:'cash',a:-15},
  {tx:'Naik kereta ke Stasiun Gambir. Lewat MULAI, ambil $200.',e:'adv',to:5},
  {tx:'Kamu jadi ketua panitia. Bayar $50 ke setiap pemain.',e:'each',a:-50},
  {tx:'Pinjaman bangunan jatuh tempo. Terima $150.',e:'cash',a:150}
];
const CHEST=[
  {tx:'Maju ke MULAI. Ambil $200.',e:'adv',to:0},
  {tx:'Kesalahan bank menguntungkanmu. Terima $200.',e:'cash',a:200},
  {tx:'Biaya dokter. Bayar $50.',e:'cash',a:-50},
  {tx:'Jual saham, terima $50.',e:'cash',a:50},
  {tx:'Kartu Bebas Penjara. Simpan sampai dipakai.',e:'gooj'},
  {tx:'Masuk Penjara. Jangan lewat MULAI.',e:'jail'},
  {tx:'Dana liburan cair. Terima $100.',e:'cash',a:100},
  {tx:'Pengembalian pajak. Terima $20.',e:'cash',a:20},
  {tx:'Hari ulang tahunmu. Terima $10 dari setiap pemain.',e:'each',a:10},
  {tx:'Asuransi jiwa cair. Terima $100.',e:'cash',a:100},
  {tx:'Biaya rumah sakit. Bayar $100.',e:'cash',a:-100},
  {tx:'Uang sekolah. Bayar $50.',e:'cash',a:-50},
  {tx:'Jasa konsultasi. Terima $25.',e:'cash',a:25},
  {tx:'Perbaikan jalan: bayar $40 per rumah dan $115 per hotel.',e:'repair',h:40,t:115},
  {tx:'Juara kedua lomba. Terima $10.',e:'cash',a:10},
  {tx:'Warisan. Terima $100.',e:'cash',a:100}
];

function shuffle(a,rng){for(let i=a.length-1;i>0;i--){const j=rng()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}

function create(opts={}){
  const rng=opts.rng||Math.random;
  const active=(opts.active||[true,true,false,false]).slice(0,4);
  const startCash=opts.cash||1500;
  const G={
    active,SQ,
    P:[0,1,2,3].map(i=>({on:!!active[i],cash:active[i]?startCash:0,pos:0,jail:0,gooj:0,bankrupt:false,rank:0})),
    owner:Array(40).fill(-1),houses:Array(40).fill(0),mort:Array(40).fill(false),
    bankHouses:32,bankHotels:12,
    turn:-1,phase:'roll',dice:[0,0],dbl:0,extra:false,round:1,limit:opts.limit||0,v:0,
    auction:null,trade:null,debt:null,buy:-1,winner:-1,order:[],
    deck:{chance:shuffle(CHANCE.map((_,i)=>i),rng),chest:shuffle(CHEST.map((_,i)=>i),rng)},
    events:[],lastCard:null,status:''
  };
  const ev=e=>G.events.push(e);
  const alive=()=>[0,1,2,3].filter(i=>G.P[i].on&&!G.P[i].bankrupt);
  const bump=()=>{G.v++};

  /* ---------------- bantuan ---------------- */
  const ownedBy=c=>{const r=[];for(let i=0;i<40;i++)if(G.owner[i]===c)r.push(i);return r};
  const count=(c,k)=>(k==='station'?STATIONS:UTILS).filter(i=>G.owner[i]===c).length;
  const hasSet=(c,g)=>GROUP_SQ[g].every(i=>G.owner[i]===c);
  function rentOf(i,dice){
    const s=SQ[i],o=G.owner[i];
    if(o<0||G.mort[i])return 0;
    if(s.k==='prop'){
      const h=G.houses[i];
      if(h>0)return s.r[h];
      return s.r[0]*(hasSet(o,s.g)?2:1);
    }
    if(s.k==='station')return 25*Math.pow(2,count(o,'station')-1);
    if(s.k==='util')return (count(o,'util')===2?10:4)*dice;
    return 0;
  }
  const buildingsOf=c=>ownedBy(c).reduce((a,i)=>a+(G.houses[i]===5?0:G.houses[i]),0);
  const hotelsOf=c=>ownedBy(c).filter(i=>G.houses[i]===5).length;
  function netWorth(c){
    let w=G.P[c].cash;
    for(const i of ownedBy(c)){w+=G.mort[i]?priceOf(i)/2:priceOf(i);if(SQ[i].k==='prop')w+=G.houses[i]*SQ[i].h}
    return w;
  }
  /* uang yang bisa dikumpulkan kalau menjual semua */
  function liquid(c){
    let w=G.P[c].cash;
    for(const i of ownedBy(c)){if(!G.mort[i])w+=priceOf(i)/2;if(SQ[i].k==='prop')w+=G.houses[i]*SQ[i].h/2}
    return w;
  }
  const groupHas=(g,fn)=>GROUP_SQ[g].some(fn);

  function canBuild(c,i){
    const s=SQ[i];if(s.k!=='prop'||G.owner[i]!==c||G.mort[i])return false;
    if(!hasSet(c,s.g)||groupHas(s.g,j=>G.mort[j]))return false;
    const h=G.houses[i];if(h>=5)return false;
    if(G.P[c].cash<s.h)return false;
    if(GROUP_SQ[s.g].some(j=>G.houses[j]<h))return false;      /* bangun merata */
    if(h===4)return G.bankHotels>0;
    return G.bankHouses>0;
  }
  function canSell(c,i){
    const s=SQ[i];if(s.k!=='prop'||G.owner[i]!==c||G.houses[i]<=0)return false;
    if(GROUP_SQ[s.g].some(j=>G.houses[j]>G.houses[i]))return false;
    if(G.houses[i]===5&&G.bankHouses<4)return false;
    return true;
  }
  function canMortgage(c,i){
    if(!ownable(i)||G.owner[i]!==c||G.mort[i])return false;
    if(SQ[i].k==='prop'&&groupHas(SQ[i].g,j=>G.houses[j]>0))return false;
    return true;
  }
  const mortValue=i=>priceOf(i)/2;
  const unmortCost=i=>Math.ceil(priceOf(i)/2*1.1);
  const canUnmortgage=(c,i)=>ownable(i)&&G.owner[i]===c&&G.mort[i]&&G.P[c].cash>=unmortCost(i);

  /* ---------------- uang ---------------- */
  function gain(c,a,why,from){G.P[c].cash+=a;ev({t:'cash',c,d:a,why,from})}
  /* c harus membayar a ke "to" (pemain, -1 = bank, 'each' = tiap pemain lain a/n) */
  function charge(c,a,to,why){
    if(a<=0)return true;
    if(G.P[c].cash>=a){settle(c,a,to,why);return true}
    G.debt={c,a,to,why};G.phase='debt';ev({t:'debt',c,a});
    if(liquid(c)<a){bankrupt(c,to,true)}
    return false;
  }
  function settle(c,a,to,why){
    G.P[c].cash-=a;
    if(to==='each'){
      const others=alive().filter(o=>o!==c);const per=a/Math.max(1,others.length);
      ev({t:'cash',c,d:-a,why});others.forEach(o=>{G.P[o].cash+=per;ev({t:'cash',c:o,d:per,why,from:c})});
    }else{
      ev({t:'cash',c,d:-a,why,to});
      if(to>=0){G.P[to].cash+=a;ev({t:'cash',c:to,d:a,why,from:c})}
    }
  }
  function checkDebt(){
    const d=G.debt;if(!d)return;
    if(G.P[d.c].cash>=d.a){const{c,a,to,why}=d;G.debt=null;settle(c,a,to,why);resumeAfterDebt(c)}
  }
  function resumeAfterDebt(c){
    G.phase='roll';afterLand(c);
  }

  function bankrupt(c,to,silent){
    const p=G.P[c];
    /* bangunan dijual ke bank setengah harga */
    for(const i of ownedBy(c)){
      const h=G.houses[i];
      if(h>0){
        if(h===5){G.bankHotels++}else G.bankHouses+=h;
        p.cash+=h*SQ[i].h/2;G.houses[i]=0;
      }
    }
    const toP=(typeof to==='number'&&to>=0&&G.P[to].on&&!G.P[to].bankrupt)?to:-1;
    if(toP>=0){
      G.P[toP].cash+=p.cash;G.P[toP].gooj+=p.gooj;
      ownedBy(c).forEach(i=>{G.owner[i]=toP});
    }else{
      ownedBy(c).forEach(i=>{G.owner[i]=-1;G.mort[i]=false});
    }
    p.cash=0;p.gooj=0;p.bankrupt=true;p.jail=0;
    G.order.push(c);
    ev({t:'bankrupt',c,to:toP});
    G.debt=null;
    const left=alive();
    if(left.length<=1){finishGame(left[0]);return}
    if(G.turn===c){G.dbl=0;G.extra=false;nextTurn()}else G.phase=G.phase==='debt'?'roll':G.phase;
  }

  function finishGame(w){
    G.phase='over';
    if(w===undefined){
      /* batas putaran: yang terkaya menang */
      const r=alive().sort((a,b)=>netWorth(b)-netWorth(a));w=r[0];
      G.ranking=r.concat(G.order.slice().reverse());
    }else{
      G.ranking=[w].concat(G.order.slice().reverse());
    }
    G.winner=w;ev({t:'win',c:w});bump();
  }

  /* ---------------- gerak ---------------- */
  function moveTo(c,to,opts2={}){
    const p=G.P[c],from=p.pos;
    const fwd=opts2.back?false:true;
    let path=[],pass=false;
    if(fwd){let x=from;while(x!==to){x=(x+1)%40;path.push(x);if(x===0)pass=true}}
    else{let x=from;while(x!==to){x=(x+39)%40;path.push(x)}}
    p.pos=to;
    ev({t:'move',c,from,to,path,back:!!opts2.back});
    if(pass&&!opts2.noGo){gain(c,200,'go')}
  }
  function sendJail(c){
    const p=G.P[c];p.pos=10;p.jail=1;G.dbl=0;G.extra=false;
    ev({t:'jail',c});
  }
  function nextTurn(){
    G.dbl=0;G.extra=false;G.dice=[0,0];G.buy=-1;
    const a=alive();
    if(a.length<=1){finishGame(a[0]);return}
    const prev=G.turn;let t=prev;
    do{t=(t+1)%4}while(!(G.P[t].on&&!G.P[t].bankrupt));
    if(prev>=0&&t<=prev)G.round++;           /* putaran baru ketika giliran kembali ke awal */
    G.turn=t;G.phase='roll';G.status='';
    if(G.limit&&G.round>G.limit){G.round=G.limit;finishGame();return}
    ev({t:'turn',c:t});bump();
  }
  function afterLand(c){
    if(G.phase==='over')return;
    if(G.P[c].bankrupt){return}
    if(G.extra&&G.P[c].jail===0&&G.dbl>0&&G.dbl<3){G.phase='roll';G.extra=false;ev({t:'again',c})}
    else{G.phase='end'}
    bump();
  }

  /* ---------------- pendaratan ---------------- */
  function land(c,opt={}){
    const p=G.P[c],i=p.pos,s=SQ[i];
    ev({t:'land',c,sq:i});
    if(ownable(i)){
      const o=G.owner[i];
      if(o<0){G.phase='buy';G.buy=i;bump();return}
      if(o!==c&&!G.mort[i]){
        let a=rentOf(i,G.dice[0]+G.dice[1]);
        if(opt.near==='station')a=25*Math.pow(2,count(o,'station')-1)*2;
        if(opt.near==='util')a=10*(G.dice[0]+G.dice[1]);
        ev({t:'rent',c,to:o,sq:i,a});
        if(!charge(c,a,o,'rent'))return;
      }
      afterLand(c);return;
    }
    if(s.k==='tax'){ev({t:'tax',c,a:s.a});if(!charge(c,s.a,-1,'tax'))return;afterLand(c);return}
    if(s.k==='gojail'){sendJail(c);G.phase='end';bump();return}
    if(s.k==='chance'||s.k==='chest'){drawCard(c,s.k);return}
    afterLand(c);
  }
  function drawCard(c,deckName){
    const deck=G.deck[deckName],src=deckName==='chance'?CHANCE:CHEST;
    const id=deck.shift();const card=src[id];
    if(card.e!=='gooj')deck.push(id);
    G.lastCard={deck:deckName,id,c,tx:card.tx};
    ev({t:'card',c,deck:deckName,id,tx:card.tx});
    const p=G.P[c];
    switch(card.e){
      case 'cash':
        if(card.a>=0){gain(c,card.a,'card');afterLand(c)}
        else if(charge(c,-card.a,-1,'card'))afterLand(c);
        return;
      case 'adv':moveTo(c,card.to);land(c);return;
      case 'back':moveTo(c,(p.pos+40-card.n)%40,{back:true});land(c);return;
      case 'jail':sendJail(c);G.phase='end';bump();return;
      case 'gooj':p.gooj++;afterLand(c);return;
      case 'near':{
        const list=card.kind==='station'?STATIONS:UTILS;
        let to=list.find(x=>x>p.pos);if(to===undefined)to=list[0];
        moveTo(c,to);land(c,{near:card.kind});return;
      }
      case 'repair':{
        const a=buildingsOf(c)*card.h+hotelsOf(c)*card.t;
        if(a>0){if(!charge(c,a,-1,'card'))return}
        afterLand(c);return;
      }
      case 'each':{
        const others=alive().filter(o=>o!==c);
        if(card.a>0){others.forEach(o=>{const pay=Math.min(card.a,G.P[o].cash);G.P[o].cash-=pay;ev({t:'cash',c:o,d:-pay,why:'card',to:c});gain(c,pay,'card',o)});afterLand(c)}
        else{const tot=-card.a*others.length;if(charge(c,tot,'each','card'))afterLand(c)}
        return;
      }
    }
    afterLand(c);
  }

  /* ---------------- aksi ---------------- */
  const fail=e=>({ok:false,error:e});
  const OK={ok:true};
  function act(c,a){
    if(G.phase==='over')return fail('selesai');
    const P_=G.P[c];if(!P_||!P_.on||P_.bankrupt)return fail('bukan pemain');
    const t=a.t;
    /* aksi di luar giliran */
    if(t==='bid'||t==='pass')return auctionAct(c,a);
    if(t==='tradeAccept'||t==='tradeReject'||t==='tradeCancel')return tradeAct(c,a);
    if(t==='trade')return proposeTrade(c,a);
    if(G.auction||G.trade)return fail('sedang ada lelang atau dagang');
    if(G.turn!==c){return fail('bukan gilirmu')}
    const ph=G.phase;
    switch(t){
      case 'roll':{
        if(ph!=='roll')return fail('tidak bisa melempar');
        const d1=1+(rng()*6|0),d2=1+(rng()*6|0);return rollDice(c,d1,d2);
      }
      case 'jailpay':{
        if(ph!=='roll'||P_.jail===0)return fail('tidak di penjara');
        if(P_.cash<50)return fail('uang kurang');
        P_.cash-=50;ev({t:'cash',c,d:-50,why:'jail'});P_.jail=0;ev({t:'free',c});bump();return OK;
      }
      case 'jailcard':{
        if(ph!=='roll'||P_.jail===0||P_.gooj<1)return fail('tidak bisa');
        P_.gooj--;P_.jail=0;ev({t:'free',c,card:true});
        if(!G.deck.chance.includes(8))G.deck.chance.push(8);else G.deck.chest.push(4);
        bump();return OK;
      }
      case 'buy':{
        if(ph!=='buy')return fail('tidak ada yang dibeli');
        const i=G.buy,pr=priceOf(i);
        if(P_.cash<pr)return fail('uang kurang');
        P_.cash-=pr;G.owner[i]=c;ev({t:'buy',c,sq:i,a:pr});ev({t:'cash',c,d:-pr,why:'buy'});
        G.buy=-1;afterLand(c);bump();return OK;
      }
      case 'decline':{
        if(ph!=='buy')return fail('tidak ada yang dibeli');
        const i=G.buy;G.buy=-1;startAuction(i,c);bump();return OK;
      }
      case 'end':{
        if(ph!=='end')return fail('belum bisa mengakhiri giliran');
        nextTurn();bump();return OK;
      }
      case 'build':{
        if(ph==='buy'||ph==='over')return fail('tidak sekarang');
        const i=a.sq;if(!canBuild(c,i))return fail('tidak bisa membangun');
        const s=SQ[i];P_.cash-=s.h;
        if(G.houses[i]===4){G.bankHotels--;G.bankHouses+=4}else G.bankHouses--;
        G.houses[i]++;ev({t:'build',c,sq:i,n:G.houses[i]});ev({t:'cash',c,d:-s.h,why:'build'});bump();return OK;
      }
      case 'sell':{
        const i=a.sq;if(!canSell(c,i))return fail('tidak bisa menjual');
        const s=SQ[i];
        if(G.houses[i]===5){G.bankHotels++;G.bankHouses-=4}else G.bankHouses++;
        G.houses[i]--;P_.cash+=s.h/2;ev({t:'sell',c,sq:i,n:G.houses[i]});ev({t:'cash',c,d:s.h/2,why:'sell'});
        if(ph==='debt')checkDebt();bump();return OK;
      }
      case 'mortgage':{
        const i=a.sq;if(!canMortgage(c,i))return fail('tidak bisa digadai');
        G.mort[i]=true;P_.cash+=mortValue(i);ev({t:'mort',c,sq:i,on:true});ev({t:'cash',c,d:mortValue(i),why:'mort'});
        if(ph==='debt')checkDebt();bump();return OK;
      }
      case 'unmortgage':{
        const i=a.sq;if(ph==='debt')return fail('lunasi utang dulu');
        if(!canUnmortgage(c,i))return fail('tidak bisa menebus');
        G.mort[i]=false;P_.cash-=unmortCost(i);ev({t:'mort',c,sq:i,on:false});ev({t:'cash',c,d:-unmortCost(i),why:'unmort'});bump();return OK;
      }
      case 'bankrupt':{
        if(ph!=='debt')return fail('belum berhutang');
        bankrupt(c,G.debt.to,false);bump();return OK;
      }
    }
    return fail('aksi tidak dikenal');
  }

  function rollDice(c,d1,d2){
    const p=G.P[c];
    G.dice=[d1,d2];const dbl=d1===d2;
    ev({t:'roll',c,d:[d1,d2]});
    if(p.jail>0){
      if(dbl){p.jail=0;ev({t:'free',c,doubles:true});G.dbl=0;G.extra=false;
        moveTo(c,(p.pos+d1+d2)%40);land(c);bump();return OK}
      p.jail++;
      if(p.jail>3){
        /* giliran ketiga gagal: wajib bayar $50 lalu jalan */
        p.jail=0;ev({t:'free',c,forced:true});
        if(!charge(c,50,-1,'jail')){bump();return OK}
        moveTo(c,(p.pos+d1+d2)%40);land(c);bump();return OK;
      }
      G.phase='end';ev({t:'stay',c});bump();return OK;
    }
    if(dbl){G.dbl++;G.extra=true}else{G.dbl=0;G.extra=false}
    if(G.dbl>=3){ev({t:'speed',c});sendJail(c);G.phase='end';bump();return OK}
    moveTo(c,(p.pos+d1+d2)%40);
    land(c);bump();return OK;
  }

  /* ---------------- lelang ---------------- */
  function startAuction(sq,decliner){
    const order=[];for(let k=1;k<=4;k++){const o=(decliner+k)%4;if(G.P[o].on&&!G.P[o].bankrupt)order.push(o)}
    G.auction={sq,bid:0,high:-1,order,passed:order.map(()=>false),idx:0,t:0};
    G.phase='auction';ev({t:'auction',sq});
    skipBroke();
  }
  function bidder(){const A=G.auction;return A.order[A.idx]}
  function skipBroke(){
    const A=G.auction;if(!A)return;
    for(let guard=0;guard<24;guard++){
      if(endAuctionIfDone())return;
      const o=bidder(),k=A.idx;
      if(!A.passed[k]&&(G.P[o].cash<A.bid+10||G.P[o].bankrupt)&&o!==A.high){A.passed[k]=true;ev({t:'pass',c:o,auto:true});advance();continue}
      if(A.passed[k]){advance();continue}
      if(o===A.high){advance();continue}
      return;
    }
  }
  function advance(){const A=G.auction;A.idx=(A.idx+1)%A.order.length}
  function endAuctionIfDone(){
    const A=G.auction;
    const open=A.order.filter((o,k)=>!A.passed[k]&&o!==A.high);
    if(A.high>=0&&open.length===0){
      const w=A.high;G.P[w].cash-=A.bid;G.owner[A.sq]=w;
      ev({t:'buy',c:w,sq:A.sq,a:A.bid,auction:true});ev({t:'cash',c:w,d:-A.bid,why:'buy'});
      G.auction=null;
      resumeAfterAuction();return true;
    }
    if(A.high<0&&open.length===0){
      ev({t:'nosale',sq:A.sq});G.auction=null;resumeAfterAuction();return true;
    }
    return false;
  }
  function resumeAfterAuction(){
    G.phase='roll';afterLand(G.turn);
  }
  function auctionAct(c,a){
    const A=G.auction;if(!A)return fail('tidak ada lelang');
    if(bidder()!==c)return fail('bukan giliranmu menawar');
    const k=A.idx;
    if(a.t==='pass'){A.passed[k]=true;ev({t:'pass',c});advance()}
    else{
      const amt=a.amount|0;
      if(amt<A.bid+10||amt>G.P[c].cash)return fail('tawaran tidak sah');
      A.bid=amt;A.high=c;ev({t:'bid',c,a:amt});advance();
    }
    skipBroke();bump();return OK;
  }

  /* ---------------- dagang ---------------- */
  function tradeValid(T){
    const {from,to,give,take}=T;
    if(from===to||!G.P[from].on||!G.P[to].on||G.P[from].bankrupt||G.P[to].bankrupt)return 'pemain tidak sah';
    const chk=(who,list,cash)=>{
      if(cash<0||cash>G.P[who].cash)return 'uang tidak cukup';
      for(const i of list){
        if(!ownable(i)||G.owner[i]!==who)return 'bukan milik pemain';
        if(SQ[i].k==='prop'&&groupHas(SQ[i].g,j=>G.houses[j]>0))return 'ada bangunan di kelompok warna itu';
      }
      return '';
    };
    return chk(from,give.props,give.cash)||chk(to,take.props,take.cash)||((give.props.length+give.cash+take.props.length+take.cash)===0?'penawaran kosong':'');
  }
  function proposeTrade(c,a){
    if(G.auction||G.trade||G.debt)return fail('sedang sibuk');
    if(G.phase!=='roll'&&G.phase!=='end')return fail('tidak sekarang');
    const T={from:c,to:a.to|0,give:{cash:a.give&&a.give.cash|0,props:((a.give&&a.give.props)||[]).map(Number)},take:{cash:a.take&&a.take.cash|0,props:((a.take&&a.take.props)||[]).map(Number)}};
    const e=tradeValid(T);if(e)return fail(e);
    G.trade=T;ev({t:'trade',from:c,to:T.to});bump();return OK;
  }
  function tradeAct(c,a){
    const T=G.trade;if(!T)return fail('tidak ada dagang');
    if(a.t==='tradeCancel'){if(c!==T.from)return fail('bukan penawar');G.trade=null;ev({t:'tradeno',from:T.from,to:T.to,cancel:true});bump();return OK}
    if(c!==T.to)return fail('bukan penerima');
    if(a.t==='tradeReject'){G.trade=null;ev({t:'tradeno',from:T.from,to:T.to});bump();return OK}
    const e=tradeValid(T);if(e){G.trade=null;bump();return fail(e)}
    const mv=(list,fr,to)=>list.forEach(i=>{G.owner[i]=to;
      if(G.mort[i]){const fee=Math.ceil(mortValue(i)*.1);G.P[to].cash-=Math.min(fee,G.P[to].cash)}});
    mv(T.give.props,T.from,T.to);mv(T.take.props,T.to,T.from);
    G.P[T.from].cash+=T.take.cash-T.give.cash;G.P[T.to].cash+=T.give.cash-T.take.cash;
    ev({t:'tradeok',from:T.from,to:T.to,T});
    G.trade=null;bump();return OK;
  }

  /* ---------------- bot ---------------- */
  function propValue(c,i){
    const s=SQ[i];let v=priceOf(i);
    if(s.k==='prop'){
      const grp=GROUP_SQ[s.g],mine=grp.filter(j=>G.owner[j]===c).length;
      v*=1+.35*mine;
      if(mine===grp.length-1&&grp.every(j=>G.owner[j]===c||G.owner[j]<0))v*=1.5;
    }else if(s.k==='station')v*=1+.25*count(c,'station');
    return v;
  }
  function botDecide(){
    if(G.phase==='over')return null;
    if(G.auction){
      const A=G.auction,c=bidder();
      const val=propValue(c,A.sq)*(.85+((c*7+A.sq)%10)/40);
      const maxBid=Math.floor(Math.min(val,G.P[c].cash-100)/10)*10;
      if(A.bid+10<=maxBid){
        let amt=Math.floor((A.bid+10+Math.min(40,Math.max(0,(maxBid-A.bid-10)/4)))/10)*10;
        amt=Math.min(Math.max(amt,A.bid+10),maxBid);
        return{c,a:{t:'bid',amount:amt}};
      }
      return{c,a:{t:'pass'}};
    }
    if(G.trade){
      const T=G.trade,c=T.to,f=T.from;
      const rich=G.P[c].cash>3000?.4:1;             /* uang berlimpah nilainya turun */
      const val=(who,props,cash)=>props.reduce((s,i)=>s+propValue(who,i),0)+cash*rich;
      const completes=(who,newProps)=>newProps.some(i=>SQ[i].g&&GROUP_SQ[SQ[i].g].every(j=>G.owner[j]===who||newProps.includes(j)));
      let gets=val(c,T.give.props,T.give.cash),loses=val(c,T.take.props,T.take.cash);
      if(completes(c,T.give.props))gets*=1.3;          /* aku melengkapi satu set warna */
      if(completes(f,T.take.props))loses*=1.8;         /* lawan melengkapi satu set warna */
      return{c,a:{t:gets>=loses*1.05?'tradeAccept':'tradeReject'}};
    }
    const c=G.turn,p=G.P[c];
    if(G.phase==='roll'){
      if(p.jail>0){
        if(p.gooj>0)return{c,a:{t:'jailcard'}};
        if(p.cash>400&&p.jail<3)return{c,a:{t:'jailpay'}};
      }
      return{c,a:{t:'roll'}};
    }
    if(G.phase==='buy'){
      const i=G.buy,pr=priceOf(i);
      const reserve=G.round<4?100:200;
      const ok=p.cash-pr>=reserve||(p.cash>=pr&&propValue(c,i)>pr*1.6&&p.cash-pr>=30);
      return{c,a:{t:ok?'buy':'decline'}};
    }
    if(G.phase==='debt'){
      const d=G.debt;
      /* jual bangunan dulu, lalu gadai */
      for(const i of ownedBy(c).sort((x,y)=>priceOf(x)-priceOf(y)))if(canSell(c,i))return{c,a:{t:'sell',sq:i}};
      for(const i of ownedBy(c).sort((x,y)=>priceOf(x)-priceOf(y)))if(canMortgage(c,i))return{c,a:{t:'mortgage',sq:i}};
      return{c,a:{t:'bankrupt'}};
    }
    if(G.phase==='end'){
      /* tebus dan bangun selama uang aman */
      for(const i of ownedBy(c))if(G.mort[i]&&G.P[c].cash-unmortCost(i)>=300)return{c,a:{t:'unmortgage',sq:i}};
      const opts2=ownedBy(c).filter(i=>canBuild(c,i)&&p.cash-SQ[i].h>=120).sort((x,y)=>SQ[x].h-SQ[y].h||G.houses[x]-G.houses[y]);
      if(opts2.length)return{c,a:{t:'build',sq:opts2[0]}};
      const tr=botTrade(c);if(tr)return{c,a:tr};
      return{c,a:{t:'end'}};
    }
    return null;
  }

  /* bot menawar dagang: lengkapi set warna yang kurang satu petak */
  G.botTried={};
  function botTrade(c){
    if(G.botTried[c]===G.round)return null;
    G.botTried[c]=G.round;
    for(const g of GORDER){
      const grp=GROUP_SQ[g],mine=grp.filter(i=>G.owner[i]===c);
      if(mine.length!==grp.length-1)continue;
      const miss=grp.find(i=>G.owner[i]!==c);const o=G.owner[miss];
      if(o<0||o===c||G.P[o].bankrupt)continue;
      if(grp.some(i=>G.houses[i]>0))continue;
      const key=c+':'+miss;G.botTry=G.botTry||{};const att=G.botTry[key]=(G.botTry[key]||0)+1;
      const price=priceOf(miss),offer=Math.floor(price*(1.6+.5*att)/10)*10;
      if(G.P[c].cash-offer<150)continue;
      return{t:'trade',to:o,give:{cash:offer,props:[]},take:{cash:0,props:[miss]}};
    }
    return null;
  }
  /* menjalankan bot sampai selesai (untuk uji) */
  G.act=act;G.botDecide=botDecide;
  G.alive=alive;G.ownedBy=ownedBy;G.rentOf=rentOf;G.netWorth=netWorth;G.liquid=liquid;
  G.canBuild=i=>canBuild(G.turn,i);
  G.can={build:canBuild,sell:canSell,mortgage:canMortgage,unmortgage:canUnmortgage,buildCost:i=>SQ[i].h,mortValue,unmortCost};
  G.bidder=()=>G.auction?bidder():-1;
  G.start=()=>{G.turn=-1;G.round=1;nextTurn();G.events.length=0;ev({t:'turn',c:G.turn});bump()};
  G.finish=()=>finishGame();
  G.rollWith=(d1,d2)=>rollDice(G.turn,d1,d2);   /* untuk uji */
  G.forceCard=(c,deck)=>drawCard(c,deck);
  return G;
}

return {create,SQ,NAMES,HEX,GROUPS,GORDER,GROUP_SQ,STATIONS,UTILS,CHANCE,CHEST,priceOf,ownable};
});
