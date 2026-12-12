/* Mesin game "Kawan Kunci": logika murni tanpa tampilan, agar level mudah diuji dan ditambah. */
(function(root){
'use strict';
const T=48, COLS=30, ROWS=16, PW=34, PH=42, SPEED=260, GRAV=2200, JUMP=715;

/* ===================== LEVEL =====================
   Satuan = petak (30 x 16). y pada benda di lantai = tinggi permukaan tempat ia berdiri.
   Lompat sendiri: naik 2 petak. Berdiri di atas teman: naik 3 petak.            */
const LEVELS=[
{name:'Halo, Kawan!',diff:1,theme:0,
 hint:'Kuncinya tinggi. Jadikan temanmu pijakan!',
 spawn:[2,14],door:[27,14],key:[20,10],
 solid:[[0,14,8,2],[10,14,20,2],[18,11,4,1]],
 lava:[[8,15,2,1]],
 walkers:[{x:23,y:14,min:22,max:25,speed:60}]},

{name:'Pintu Bergantian',diff:2,theme:0,
 hint:'Satu menahan tombol, yang lain lewat. Lalu gantian.',
 spawn:[2,14],door:[28,14],key:[25,13],
 solid:[[0,14,30,2],[10,0,1,11],[20,0,1,11]],
 gates:[{x:10,y:11,w:1,h:3,ch:'a'},{x:20,y:11,w:1,h:3,ch:'b'}],
 plates:[{x:7,y:14,ch:'a'},{x:13,y:14,ch:'a'},{x:17,y:14,ch:'b'},{x:23,y:14,ch:'b'}],
 spikes:[[15,13,1]],
 walkers:[{x:27,y:14,min:25,max:28,speed:70}]},

{name:'Tangga Kawan',diff:3,theme:1,
 hint:'Panjat dinding, lalu injak tombol untuk memunculkan tangga.',
 spawn:[2,14],door:[28,14],key:[23,11],
 solid:[[0,14,30,2],[13,11,5,3],[22,12,3,.5]],
 plates:[{x:16,y:11,ch:'b',latch:true}],
 bridges:[{x:11,y:12,w:2,h:2,ch:'b'}],
 saws:[{x:6.5,y:13.6,x2:9,y2:13.6,speed:80,r:17}],
 walkers:[{x:20,y:14,min:19,max:26,speed:90}]},

{name:'Feri Gergaji',diff:4,theme:1,
 hint:'Feri jalan kalau SEMUA sudah naik. Lompati gergajinya!',
 spawn:[2,14],door:[29,14],key:[25,10],
 solid:[[0,14,7,2],[22,14,8,2],[24,11,3,.5]],
 lava:[[7,15,15,1]],
 lifts:[{x:7,y:14,w:4,x2:18,y2:14,speed:150,riders:99}],
 saws:[{x:13.5,y:13.8,r:14},{x:17,y:13.8,r:14}],
 bats:[{x:12,y:10,x2:18,speed:90,amp:.6}]},

{name:'Kebun Gigit',diff:5,theme:2,
 hint:'Injak DUA tombol hijau bersamaan. Pegas membawamu tinggi.',
 spawn:[2,14],door:[29,14],key:[27,8],
 solid:[[0,14,18,2],[20,14,10,2],[24,0,1,11]],
 lava:[[18,15,2,1]],
 chompers:[{x:5,y:14,period:3,phase:0},{x:8,y:14,period:3,phase:1},{x:11,y:14,period:3,phase:2}],
 walkers:[{x:14,y:14,min:13,max:16,speed:100}],
 gates:[{x:24,y:11,w:1,h:3,ch:'d'}],
 plates:[{x:15,y:14,ch:'d',latch:true,each:true},{x:22,y:14,ch:'d',latch:true,each:true}],
 springs:[[26,14]]},

{name:'Peti Berat',diff:6,theme:2,
 hint:'Dorong peti bersama-sama. Awas es runcing di atas!',
 spawn:[2,14],door:[28,14],key:[25,13],
 solid:[[0,14,30,2],[16,10,4,4],[23,7,1,1],[26,7,1,1]],
 crates:[{x:6,y:14,w:2,h:1,need:2}],
 plates:[{x:18,y:10,ch:'e',latch:true}],
 bridges:[{x:13,y:11,w:1,h:.5,ch:'e'}],
 icicles:[{x:23,y:8},{x:26,y:8}],
 walkers:[{x:23,y:14,min:21,max:27,speed:70,spiky:true}]},

{name:'Gua Runtuh',diff:7,theme:3,
 hint:'Lantai retak! Jangan diam, dan menyeberang bergiliran.',
 spawn:[2,14],door:[29,14],key:[26,10],
 solid:[[0,14,5,2],[15,14,15,2],[20,0,1,11],[25,11,3,.5]],
 lava:[[5,15,10,1]],
 crumbles:[[5,14,10]],
 bats:[{x:6,y:11.6,x2:13,speed:120,amp:.9}],
 gates:[{x:20,y:11,w:1,h:3,ch:'f'}],
 plates:[{x:17,y:14,ch:'f'},{x:23,y:14,ch:'f'}],
 icicles:[{x:15,y:6}]},

{name:'Laser dan Tipuan',diff:8,theme:3,
 hint:'Tidak semua kunci itu asli...',
 spawn:[2,14],door:[29,14],key:[27,9],
 solid:[[0,14,30,2]],
 lasers:[{x:8,y:0,h:14,ch:'g'},{x:15,y:0,h:14,on:1.3,off:1.5},{x:22,y:0,h:14,ch:'h'}],
 plates:[{x:5,y:14,ch:'g'},{x:11,y:14,ch:'g'},{x:19,y:14,ch:'h'},{x:24,y:14,ch:'h'}],
 fakes:[{x:13,y:13,spawn:{x:18,y:14,min:17,max:21,speed:90,spiky:true}},
        {x:20,y:13,spawn:{x:27,y:14,min:26,max:28,speed:80}}],
 springs:[[26,14]]},

{name:'Menara Gergaji',diff:9,theme:4,
 hint:'Naik tiga lantai. Yang di atas, bantu yang di bawah.',
 spawn:[27,14],door:[2,5],key:[22,7],
 solid:[[0,14,30,2],[0,11,22,.5],[6,8,24,.5],[0,5,24,.5]],
 spikes:[[10,13,1],[15,13,1]],
 plates:[{x:19,y:11,ch:'i',latch:true},{x:8,y:8,ch:'j',latch:true},{x:21,y:5,ch:'k',latch:true}],
 bridges:[{x:24,y:12,w:2,h:.5,ch:'i'},{x:2,y:9,w:2,h:.5,ch:'j'},{x:26,y:6,w:2,h:.5,ch:'k'}],
 saws:[{x:9,y:10.75,x2:16,y2:10.75,speed:90,r:14},{x:8,y:4.75,x2:16,y2:4.75,speed:130,r:14}],
 walkers:[{x:14,y:8,min:12,max:18,speed:70,spiky:true}],
 bats:[{x:10,y:2.5,x2:18,speed:110,amp:.7}]},

{name:'Benteng Terakhir',diff:10,theme:4,
 hint:'Semua jurusmu diuji di sini. Kompak!',
 spawn:[1,14],door:[29,14],key:[27,10],
 solid:[[0,14,7,2],[10,14,20,2],[22,10,2,4],[26,11,3,.5],[18,6,1,1]],
 lava:[[7,15,3,1]],
 chompers:[{x:4,y:14,period:2.6,phase:0}],
 saws:[{x:8,y:10,x2:8,y2:15,speed:150,r:18}],
 lasers:[{x:13,y:0,h:14,ch:'l'}],
 plates:[{x:11,y:14,ch:'l'},{x:15,y:14,ch:'l'},{x:22,y:10,ch:'m',latch:true}],
 crates:[{x:17,y:14,w:2,h:1,need:2}],
 bridges:[{x:19,y:11,w:1,h:.5,ch:'m'}],
 icicles:[{x:18,y:7}],
 walkers:[{x:27,y:14,min:25,max:28,speed:110}],
 fakes:[{x:25,y:13,spawn:{x:28,y:14,min:26,max:29,speed:90,spiky:true}}]}
];

/* ===================== LEVEL 11-30 =====================
   Dirakit dari "ruang tantangan". Tiap ruang lebarnya 10 petak (lantai di y=14).
   Level = ruang kiri (x=5) + ruang kanan (x=15) + tujuan (x=25).
   d = bintang kesulitan 1-5: makin besar, makin banyak rintangan tambahan.      */
const ROOMS={
 gerbang:(a,x,d,c)=>{a.add('solid',[x+4,0,1,11]);a.add('gates',{x:x+4,y:11,w:1,h:3,ch:c});
   a.add('plates',{x:x+2,y:14,ch:c},{x:x+6,y:14,ch:c});
   if(d>=3)a.add('icicles',{x:x+8,y:6});
   if(d>=4)a.add('saws',{x:x+5.5,y:9,x2:x+5.5,y2:13.6,speed:110,r:15})},
 laser:(a,x,d,c)=>{a.add('lasers',{x:x+4,y:0,h:14,ch:c});a.add('plates',{x:x+2,y:14,ch:c},{x:x+6,y:14,ch:c});
   if(d>=3)a.add('lasers',{x:x+8,y:0,h:14,on:1.1,off:1.7});
   if(d>=5)a.add('bats',{x:x+1,y:11,x2:x+8,speed:110,amp:.8})},
 jembatan:(a,x,d,c)=>{a.pit(x+3,5);a.add('bridges',{x:x+3,y:14,w:5,h:.5,ch:c});a.add('plates',{x:x+1,y:14,ch:c},{x:x+8,y:14,ch:c});
   if(d>=3)a.add('bats',{x:x+3,y:12.2,x2:x+7,speed:90+d*10,amp:1});
   if(d>=5)a.add('saws',{x:x+5.5,y:10,x2:x+5.5,y2:15,speed:130,r:16})},
 feri:(a,x,d)=>{a.pit(x+2,6);a.add('lifts',{x:x+2,y:14,w:4,x2:x+4,y2:14,speed:70,riders:99});
   if(d>=3)a.add('saws',{x:x+6.5,y:13.8,r:13});
   if(d>=4)a.add('bats',{x:x+2,y:10.5,x2:x+8,speed:110,amp:.8})},
 panjat:(a,x,d,c)=>{a.add('solid',[x+4,11,3,3]);a.add('bridges',{x:x+2,y:12,w:2,h:2,ch:c});a.add('plates',{x:x+5,y:11,ch:c,latch:true});
   if(d>=3)a.add('chompers',{x:x+8,y:14,period:3,phase:0});
   if(d>=4)a.add('bats',{x:x+2,y:7.5,x2:x+8,speed:100,amp:.9})},
 peti:(a,x,d,c)=>{a.add('crates',{x:x+1,y:14,w:2,h:1,need:2});a.add('solid',[x+7,10,2,4]);
   a.add('bridges',{x:x+4,y:11,w:1,h:.5,ch:c});a.add('plates',{x:x+8,y:10,ch:c,latch:true});
   if(d>=3)a.add('icicles',{x:x+3,y:6});
   if(d>=4)a.add('bats',{x:x+2,y:7.5,x2:x+6,speed:100,amp:.7})},
 retak:(a,x,d)=>{a.pit(x+1,7);a.add('crumbles',[x+1,14,7]);
   if(d>=3)a.add('bats',{x:x+1,y:11.8,x2:x+7,speed:80+d*12,amp:1});
   if(d>=4)a.add('icicles',{x:x+8,y:6})},
 loncat:(a,x,d)=>{a.pit(x+2,2);a.pit(x+6,2);
   if(d>=2)a.add('saws',{x:x+3,y:10,x2:x+3,y2:15,speed:90+d*12,r:15});
   if(d>=3)a.add('saws',{x:x+7,y:15,x2:x+7,y2:10,speed:80+d*12,r:15});
   if(d>=4)a.add('walkers',{x:x+4,y:14,min:x+4,max:x+5.2,speed:50})},
 kebun:(a,x,d)=>{a.add('chompers',{x:x+2,y:14,period:3,phase:0},{x:x+4,y:14,period:3,phase:1.4});
   a.add('walkers',{x:x+6,y:14,min:x+5.5,max:x+8,speed:60+d*10,spiky:d>=4});
   if(d>=5)a.add('chompers',{x:x+8.5,y:14,period:2.6,phase:.7})},
 pegas:(a,x,d)=>{a.add('springs',[x+3,14]);a.add('solid',[x+5,10,1,4]);
   if(d>=2)a.add('spikes',[x+4,13,1]);
   if(d>=3)a.add('walkers',{x:x+7,y:14,min:x+6.5,max:x+8.5,speed:70,spiky:d>=4});
   if(d>=5)a.add('saws',{x:x+3,y:7,x2:x+8,y2:7,speed:150,r:17})},
 ban:(a,x,d)=>{a.add('belts',{x:x+1,y:14,w:8,speed:-(80+d*18)});
   a.add('saws',{x:x+4,y:13.75,r:13});
   if(d>=3)a.add('saws',{x:x+7,y:13.75,r:13});
   if(d>=4)a.add('bats',{x:x+1,y:10.8,x2:x+8,speed:120,amp:.8})},
 kembar:(a,x,d,c)=>{a.add('solid',[x+8,0,1,11]);a.add('gates',{x:x+8,y:11,w:1,h:3,ch:c});
   a.add('plates',{x:x+1,y:14,ch:c,latch:true,each:true},{x:x+7,y:14,ch:c,latch:true,each:true});
   if(d>=2)a.add('walkers',{x:x+4,y:14,min:x+3,max:x+5,speed:60+d*10});
   if(d>=4)a.add('chompers',{x:x+3,y:14,period:2.8,phase:0},{x:x+5,y:14,period:2.8,phase:1.4})},
 lift:(a,x,d,c)=>{const q=c+'n';a.add('solid',[x+5,9,3,5]);a.add('lifts',{x:x+2,y:14,w:3,x2:x+2,y2:9,speed:130,ch:c});
   a.add('plates',{x:x,y:14,ch:c},{x:x+6,y:9,ch:q,latch:true});
   a.add('bridges',{x:x+1,y:12,w:1,h:.5,ch:q},{x:x+3,y:10.5,w:1,h:.5,ch:q});
   if(d>=3)a.add('bats',{x:x+2,y:6.5,x2:x+8,speed:100,amp:.8});
   if(d>=4)a.add('walkers',{x:x+8,y:14,min:x+8,max:x+9,speed:50,spiky:true})}
};
const GOALS={
 lantai:(a,d)=>{a.key=[27,13];a.add('walkers',{x:27,y:14,min:25.5,max:28,speed:50+d*14,spiky:d>=4})},
 tumpuk:(a,d)=>{a.key=[26,10];a.add('solid',[26,11,2,.5]);if(d>=3)a.add('walkers',{x:27,y:14,min:26.5,max:28,speed:60,spiky:d>=4})},
 lontar:(a,d)=>{a.key=[27,9];a.add('springs',[26,14]);if(d>=4)a.add('bats',{x:24,y:7,x2:28,speed:100,amp:.7})},
 tipu:(a,d)=>{a.key=[26,10];a.add('solid',[26,11,2,.5]);
   a.add('fakes',{x:27,y:13,spawn:{x:25,y:14,min:24.5,max:28,speed:60+d*12,spiky:d>=4}})}
};
/* [nama, bintang, tema, ruang kiri, ruang kanan, tujuan, petunjuk] */
const EXTRA=[
 ['Jembatan Sahabat',2,0,'jembatan','loncat','lantai','Tahan jembatan untuk temanmu, lalu gantian.'],
 ['Lompat Pegas',1,2,'pegas','kebun','lontar','Pegas melontarkanmu. Tahan arah saat di udara!'],
 ['Ban Berjalan',2,1,'ban','gerbang','lantai','Lantainya melawan arah. Lompati gergaji!'],
 ['Dua Injakan',2,2,'kembar','panjat','lantai','Dua tombol harus diinjak bersamaan.'],
 ['Lift Gantung',3,3,'lift','retak','lantai','Satu menahan tombol, yang lain naik lift.'],
 ['Penyeberangan',3,1,'feri','kebun','tumpuk','Naik feri bersama-sama.'],
 ['Gudang Peti',2,0,'peti','loncat','lantai','Peti jadi pijakan pertama.'],
 ['Lorong Laser',3,3,'laser','ban','tipu','Matikan laser untuk temanmu. Awas kunci palsu.'],
 ['Tanah Rapuh',4,3,'retak','jembatan','tumpuk','Menyeberang satu per satu.'],
 ['Taman Berbahaya',3,2,'kebun','pegas','tipu','Tunggu tanaman bersembunyi.'],
 ['Pabrik Gergaji',4,4,'ban','loncat','lantai','Sabar, lalu lompat tepat waktu.'],
 ['Menara Kembar',3,1,'panjat','lift','lontar','Dua dinding, dua cara naik.'],
 ['Sinar Ganda',4,4,'laser','gerbang','tumpuk','Bergantian dua kali. Jangan terburu-buru.'],
 ['Pelabuhan Lava',4,1,'feri','jembatan','lontar','Lava di mana-mana. Tetap kompak.'],
 ['Gua Es',4,3,'peti','gerbang','tipu','Pancing es jatuh dulu, baru lewat.'],
 ['Rimba Pemangsa',5,2,'kebun','retak','tipu','Semua yang bergerak berbahaya.'],
 ['Roda Maut',5,4,'loncat','ban','lontar','Level ketangkasan. Satu per satu.'],
 ['Benteng Berlapis',4,4,'kembar','peti','tumpuk','Kerahkan semua tangan.'],
 ['Istana Laser',5,4,'lift','laser','tipu','Perhatikan irama lasernya.'],
 ['Gerbang Legenda',5,4,'jembatan','pegas','tumpuk','Ujian terakhir para sahabat!']
];
LEVELS.forEach(l=>l.stars=Math.ceil(l.diff/2));
EXTRA.forEach(([name,d,theme,left,right,goal,hint])=>{
  const L={name,stars:d,theme,hint,rooms:[left,right],goal,spawn:[1,14],door:[29,14]},pits=[];
  const a={add:(k,...v)=>(L[k]=L[k]||[]).push(...v),pit:(x,w)=>pits.push([x,w])};
  ROOMS[left](a,5,d,'r1');ROOMS[right](a,15,d,'r2');GOALS[goal](a,d);L.key=a.key;
  let from=0;
  for(const [x,w] of pits.sort((p,q)=>p[0]-q[0])){a.add('solid',[from,14,x-from,2]);a.add('lava',[x,15,w,1]);from=x+w}
  a.add('solid',[from,14,30-from,2]);
  LEVELS.push(L);
});

const hit=(a,b)=>a.x<b.x+b.w-.01&&a.x+a.w>b.x+.01&&a.y<b.y+b.h-.01&&a.y+a.h>b.y+.01;
const rect=(x,y,w,h)=>({x:x*T,y:y*T,w:w*T,h:h*T});

function create(index,count,opt){
  const L=LEVELS[index], god=!!(opt&&opt.god);
  const G={index,L,count,time:0,status:'play',events:[],deadT:0};
  const emit=(type,x,y,i)=>G.events.push({type,x,y,i});
  /* PENYEIMBANG 2-4 PEMAIN:
     makin banyak pemain, makin banyak yang harus kompak (tombol, peti, feri),
     tetapi rintangan sedikit lebih longgar karena peluang ada yang celaka lebih besar. */
  const hold=Math.max(1,Math.floor(count/2));          // orang per tombol tahan: 1, 1, 2
  const pace=count>=4?.82:count===3?.9:1;              // kecepatan musuh dan gergaji
  const grace=count>=4?.3:count===3?.15:0;             // tambahan waktu aman (detik)
  G.balance={hold,pace,grace};

  G.players=Array.from({length:count},(_,i)=>({kind:'p',i,w:PW,h:PH,
    x:L.spawn[0]*T+(L.spawn[0]>15?-i:i)*40,y:L.spawn[1]*T-PH,vx:0,vy:0,ground:null,coyote:0,buffer:0,jn:null,face:L.spawn[0]>15?-1:1,carry:0,done:false,dead:false,squash:0,walk:0}));
  const solids=(L.solid||[]).map(r=>rect(...r));
  G.gates=(L.gates||[]).map(g=>({...rect(g.x,g.y,g.w,g.h),ch:g.ch,on:true}));
  G.bridges=(L.bridges||[]).map(g=>({...rect(g.x,g.y,g.w,g.h),ch:g.ch,on:false}));
  G.plates=(L.plates||[]).map(p=>({x:p.x*T+4,y:p.y*T,w:T-8,ch:p.ch,latch:!!p.latch,each:!!p.each,need:p.latch&&!p.each?1:hold,n:0,down:false}));
  G.channels={};
  G.lifts=(L.lifts||[]).map(l=>({kind:'lift',x:l.x*T,y:l.y*T,w:l.w*T,h:18,ax:l.x*T,ay:l.y*T,bx:l.x2*T,by:l.y2*T,speed:l.speed,riders:l.riders,ch:l.ch,go:false,vx:0,count:0,need:0,empty:0}));
  G.crates=(L.crates||[]).map(c=>({kind:'crate',x:c.x*T,y:(c.y-c.h)*T,w:c.w*T,h:c.h*T,vy:0,need:count,n:0}));
  G.belts=(L.belts||[]).map(b=>({x:b.x*T,y:b.y*T,w:b.w*T,speed:b.speed*pace}));
  G.crumbles=[];(L.crumbles||[]).forEach(([x,y,n])=>{for(let k=0;k<n;k++)G.crumbles.push({x:(x+k)*T,y:y*T,w:T,h:T*.5,on:true,t:0})});
  G.springs=(L.springs||[]).map(([x,y])=>({x:x*T,y:y*T,w:T,t:0}));
  G.spikes=(L.spikes||[]).map(([x,y,n])=>({x:x*T,y:y*T+T*.5,w:n*T,h:T*.5}));
  G.lava=(L.lava||[]).map(r=>rect(...r));
  G.saws=(L.saws||[]).map(s=>({ax:s.x*T,ay:s.y*T,bx:(s.x2??s.x)*T,by:(s.y2??s.y)*T,r:s.r,speed:(s.speed||0)*pace,x:s.x*T,y:s.y*T,t:0}));
  const walker=w=>({x:w.x*T,y:w.y*T-28,w:36,h:28,min:w.min*T,max:w.max*T,speed:w.speed*pace,dir:1,spiky:!!w.spiky,alive:true,gone:0});
  G.walkers=(L.walkers||[]).map(walker);
  G.bats=(L.bats||[]).map(b=>({x:b.x*T,y:b.y*T,w:34,h:24,ax:b.x*T,bx:b.x2*T,by:b.y*T,speed:b.speed*pace,amp:b.amp*T,dir:1}));
  G.chompers=(L.chompers||[]).map(c=>({cx:(c.x+.5)*T,y:c.y*T,period:c.period+grace,phase:c.phase,up:0}));
  G.icicles=(L.icicles||[]).map(c=>({x:c.x*T+10,y:c.y*T,hy:c.y*T,w:28,h:40,state:'idle',t:0,vy:0}));
  G.lasers=(L.lasers||[]).map(l=>({x:l.x*T+T*.4,y:l.y*T,w:T*.2,h:l.h*T,ch:l.ch,on:l.on,off:l.off&&l.off+grace,active:true,warn:false}));
  G.fakes=(L.fakes||[]).map(f=>({x:f.x*T+8,y:f.y*T+8,w:32,h:32,spawn:f.spawn,on:true}));
  G.key={x:L.key[0]*T+8,y:L.key[1]*T+8,w:32,h:32,holder:null,used:false};
  G.door={x:L.door[0]*T-6,y:L.door[1]*T-76,w:60,h:76,open:false};

  const active=()=>G.players.filter(p=>!p.done);
  const bodies=()=>[...active(),...G.crates];
  const statics=()=>[...solids,...G.gates.filter(g=>g.on),...G.bridges.filter(g=>g.on),...G.crumbles.filter(c=>c.on)];
  const onTop=(a,b)=>Math.abs(a.y+a.h-b.y)<1.5&&a.x<b.x+b.w-.5&&a.x+a.w>b.x+.5;
  const ridersOf=(s,seen)=>bodies().filter(o=>o!==s&&!seen.has(o)&&onTop(o,s)&&o.vy>=0);

  /* gerak mendatar: mendorong teman, membawa yang berdiri di atas */
  function moveX(b,dx,seen){
    if(!dx)return 0;
    seen=seen||new Set();seen.add(b);
    const riders=ridersOf(b,seen);
    const from=b.x, dir=Math.sign(dx);
    let to=Math.max(0,Math.min(COLS*T-b.w,b.x+dx));
    const clamp=o=>{
      const box={x:to,y:b.y,w:b.w,h:b.h};
      if(!hit(box,o))return;
      const edge=dir>0?o.x-b.w:o.x+o.w;
      to=dir>0?Math.max(from,Math.min(to,edge)):Math.min(from,Math.max(to,edge));
    };
    statics().forEach(clamp);
    G.lifts.forEach(l=>{if(l!==b)clamp(l)});
    for(const o of bodies()){
      if(o===b||seen.has(o)||!hit({x:to,y:b.y,w:b.w,h:b.h},o))continue;
      /* pemain tidak bisa mendorong pemain lain: yang diam tetap diam, hanya digerakkan konsolnya sendiri */
      clamp(o);
    }
    b.x=to;
    const moved=to-from;
    if(moved)for(const r of riders)if(!seen.has(r))moveX(r,moved,seen);
    return moved;
  }
  /* gerak tegak */
  function moveY(b,dy,seen){
    seen=seen||new Set();seen.add(b);
    let to=b.y+dy;
    if(dy>0){
      let ground=null;
      const land=o=>{
        if(o===b||b.x>=o.x+o.w-.5||b.x+b.w<=o.x+.5)return;
        if(b.y+b.h<=o.y+1.5&&to+b.h>=o.y){to=o.y-b.h;ground=o}
      };
      statics().forEach(land);G.lifts.forEach(land);bodies().forEach(land);
      b.y=to;return ground;
    }
    const bump=o=>{
      if(o===b||!hit({x:b.x,y:to,w:b.w,h:b.h},o)||o.y+o.h>b.y+1.5)return;
      to=Math.max(to,o.y+o.h);b.vy=0;
    };
    statics().forEach(bump);G.lifts.forEach(bump);
    for(const o of bodies()){
      if(o===b||seen.has(o)||!hit({x:b.x,y:to,w:b.w,h:b.h},o)||o.y+o.h>b.y+3)continue;
      if(o.kind==='p'){moveY(o,to-(o.y+o.h),seen)}
      if(hit({x:b.x,y:to,w:b.w,h:b.h},o)){to=Math.max(to,o.y+o.h);b.vy=0}
    }
    b.y=Math.min(b.y,to);return null;
  }

  /* jumlah badan di atas suatu benda, termasuk yang bertumpuk */
  function stack(list){
    const seen=new Set(list);
    for(const b of seen)for(const o of bodies())if(!seen.has(o)&&onTop(o,b))seen.add(o);
    return seen.size;
  }

  function updateSwitches(){
    for(const p of G.plates){
      const on=bodies().filter(b=>Math.abs(b.y+b.h-p.y)<2&&b.x<p.x+p.w&&b.x+b.w>p.x);
      p.n=stack(on);
    }
    const names=new Set(G.plates.map(p=>p.ch));
    for(const ch of names){
      const ps=G.plates.filter(p=>p.ch===ch);
      const now=ps[0].each?ps.every(p=>p.n>=p.need):ps.reduce((a,p)=>a+p.n,0)>=ps[0].need;
      const was=!!G.channels[ch];
      G.channels[ch]=now||(was&&ps[0].latch);
      if(G.channels[ch]&&!was)emit('switch',ps[0].x,ps[0].y);
      ps.forEach(p=>p.down=p.n>0||(p.latch&&G.channels[ch]));
    }
    const free=r=>!bodies().some(b=>hit(b,r));
    for(const g of G.gates){const open=!!G.channels[g.ch];if(open)g.on=false;else if(!g.on&&free(g))g.on=true}
    for(const g of G.bridges){const want=!!G.channels[g.ch];if(!want)g.on=false;else if(!g.on&&free(g))g.on=true}
  }

  function updateLifts(dt){
    for(const l of G.lifts){
      const on=bodies().filter(b=>onTop(b,l)&&b.vy>=0);
      l.count=stack(on);l.need=Math.min(l.riders,count);
      if(l.ch)l.go=!!G.channels[l.ch];
      else{
        if(l.count>=l.need)l.go=true;
        l.empty=l.count?0:l.empty+dt;
        if(l.empty>2.5)l.go=false;
      }
      const tx=l.go?l.bx:l.ax, ty=l.go?l.by:l.ay;
      const d=Math.hypot(tx-l.x,ty-l.y),s=Math.min(d,l.speed*dt);
      l.vx=0;
      if(d<.01)continue;
      const dx=(tx-l.x)/d*s, dy=(ty-l.y)/d*s;
      /* semua yang menumpang, termasuk yang bertumpuk di atas penumpang */
      const riders=[];
      for(let fr=bodies().filter(b=>onTop(b,l)&&b.vy>=0);fr.length;){
        const next=[];
        for(const r of fr)if(!riders.includes(r)){riders.push(r);for(const o of bodies())if(o!==r&&!riders.includes(o)&&onTop(o,r)&&o.vy>=0)next.push(o)}
        fr=next;
      }
      /* lift tidak boleh menembus atau menggencet siapa pun: kalau jalannya terhalang, lift berhenti dulu */
      const nl={x:l.x+dx,y:l.y+dy,w:l.w,h:l.h},st=statics();
      let blocked=false;
      for(const o of bodies())if(!riders.includes(o)&&hit(nl,o)&&!hit(l,o)){blocked=true;break}
      if(!blocked)for(const r of riders){
        const nr={x:r.x+dx,y:r.y+dy,w:r.w,h:r.h};
        if(st.some(o=>hit(nr,o)&&!hit(r,o))||bodies().some(o=>o!==r&&!riders.includes(o)&&hit(nr,o)&&!hit(r,o))||nr.x<0||nr.x+nr.w>COLS*T){blocked=true;break}
      }
      if(blocked)continue;
      l.x+=dx;l.y+=dy;l.vx=dx/dt;
      const seen=new Set();
      for(const r of riders){if(dy)r.y+=dy}
      for(const r of riders)if(!seen.has(r))moveX(r,dx,seen);
    }
  }

  function updateCrates(dt,inputs){
    for(const c of G.crates){
      c.n=0;
      for(const dir of [1,-1]){
        const pushing=p=>{const k=inputs[p.i]||{};return dir>0?k.r&&!k.l:k.l&&!k.r};
        const set=new Set(active().filter(p=>pushing(p)&&p.y<c.y+c.h-2&&p.y+p.h>c.y+2&&Math.abs(dir>0?p.x+p.w-c.x:p.x-(c.x+c.w))<3));
        for(const q of set)for(const p of active())
          if(!set.has(p)&&pushing(p)&&p.y<q.y+q.h-2&&p.y+p.h>q.y+2&&Math.abs(dir>0?p.x+p.w-q.x:p.x-(q.x+q.w))<3)set.add(p);
        if(!set.size)continue;
        c.n=set.size;
        if(set.size>=c.need&&moveX(c,dir*95*dt))emit('push',c.x,c.y+c.h);
      }
      c.vy=Math.min(900,c.vy+GRAV*dt);
      if(moveY(c,c.vy*dt))c.vy=0;
    }
  }

  function die(p,why){
    if(god||G.status!=='play')return;
    p.dead=true;G.status='dead';G.deadT=1.3;G.why=why;G.who=p.i;emit('die',p.x+p.w/2,p.y+p.h/2,p.i);
  }

  function updatePlayers(dt,inputs){
    const order=active().sort((a,b)=>(b.y+b.h)-(a.y+a.h));
    for(const p of order){
      const k=inputs[p.i]||{};
      const dir=(k.r?1:0)-(k.l?1:0);
      if(dir){p.face=dir;p.walk+=dt*12}else p.walk=0;
      const jn=k.j||0;
      if(p.jn!==null&&jn>p.jn)p.buffer=.12;
      p.jn=jn;
      p.buffer-=dt;p.coyote-=dt;p.squash*=Math.pow(.001,dt);
      if(p.buffer>0&&p.coyote>0){
        p.vy=-JUMP;p.buffer=0;p.coyote=0;p.squash=-.25;
        p.carry=p.ground&&p.ground.kind==='lift'?p.ground.vx:0;
        p.ground=null;emit('jump',p.x,p.y,p.i);
      }
      moveX(p,(dir*SPEED+(p.ground?0:p.carry))*dt);
      p.vy=Math.min(900,p.vy+GRAV*dt);
      const wasAir=!p.ground, vy=p.vy;
      const g=moveY(p,p.vy*dt);
      p.ground=g;
      if(g)for(const b of G.belts)
        if(Math.abs(p.y+p.h-b.y)<2&&p.x+p.w/2>b.x&&p.x+p.w/2<b.x+b.w)moveX(p,b.speed*dt);
      if(g){
        p.vy=0;p.coyote=.08;p.carry=0;
        if(wasAir&&vy>300){p.squash=.25;emit('land',p.x+p.w/2,p.y+p.h,p.i)}
      }
      for(const s of G.springs){
        if(p.vy>=0&&Math.abs(p.y+p.h-s.y)<3&&p.x+p.w>s.x+6&&p.x<s.x+s.w-6){
          p.vy=-1050;p.ground=null;p.coyote=0;s.t=.3;emit('spring',s.x,s.y);
        }
      }
    }
  }

  function updateHazards(dt){
    for(const c of G.crumbles){
      if(c.on){
        if(c.t>0||bodies().some(b=>onTop(b,c)))c.t+=dt;
        if(c.t>.6+grace){c.on=false;c.t=0;emit('crumble',c.x+c.w/2,c.y)}
      }else{c.t+=dt;if(c.t>2.4-grace&&!bodies().some(b=>hit(b,c))){c.on=true;c.t=0}}
    }
    G.springs.forEach(s=>s.t=Math.max(0,s.t-dt));
    for(const s of G.saws){
      const d=Math.hypot(s.bx-s.ax,s.by-s.ay);
      if(d){s.t+=dt*s.speed/d;const u=1-Math.abs(s.t%2-1);s.x=s.ax+(s.bx-s.ax)*u;s.y=s.ay+(s.by-s.ay)*u}
    }
    for(const w of G.walkers){
      if(!w.alive){w.gone+=dt;continue}
      if(w.safe>0)w.safe-=dt;
      w.x+=w.dir*w.speed*dt;
      if(w.x>=w.max){w.x=w.max;w.dir=-1}if(w.x<=w.min){w.x=w.min;w.dir=1}
    }
    for(const b of G.bats){
      b.x+=b.dir*b.speed*dt;
      if(b.x>=b.bx){b.x=b.bx;b.dir=-1}if(b.x<=b.ax){b.x=b.ax;b.dir=1}
      b.y=b.by+Math.sin(G.time*3+b.ax)*b.amp;
    }
    for(const c of G.chompers){
      const u=(G.time+c.phase)%c.period;
      c.up=u<1.5+grace?0:Math.min(1,(u-1.5-grace)/.25,(c.period-u)/.25);
    }
    for(const c of G.icicles){
      c.t+=dt;
      if(c.state==='idle'&&active().some(p=>p.x+p.w>c.x-20&&p.x<c.x+c.w+20&&p.y>c.y)){c.state='shake';c.t=0}
      else if(c.state==='shake'&&c.t>.45+grace){c.state='fall';c.vy=0}
      else if(c.state==='fall'){
        c.vy+=1500*dt;c.y+=c.vy*dt;
        if(c.y>ROWS*T||[...solids,...G.crates].some(s=>hit(c,s))){emit('shatter',c.x+14,c.y+30);c.state='gone';c.t=0}
      }else if(c.state==='gone'&&c.t>2.2){c.state='idle';c.y=c.hy;c.t=0}
    }
    for(const l of G.lasers){
      if(l.ch){l.active=!G.channels[l.ch];l.warn=false}
      else{const u=G.time%(l.on+l.off);l.active=u>l.off;l.warn=!l.active&&u>l.off-.4}
    }

    for(const p of active()){
      const body={x:p.x+5,y:p.y+5,w:p.w-10,h:p.h-7};
      if(p.y>ROWS*T)die(p,'jatuh');
      if(G.lava.some(r=>hit(p,r))){if(god&&p.y+p.h>ROWS*T-4)p.dead=true;die(p,'lava')}
      if(G.spikes.some(r=>hit(body,r)))die(p,'duri');
      for(const s of G.saws){
        const dx=s.x-Math.max(body.x,Math.min(s.x,body.x+body.w)),dy=s.y-Math.max(body.y,Math.min(s.y,body.y+body.h));
        if(dx*dx+dy*dy<(s.r-2)*(s.r-2))die(p,'gergaji');
      }
      for(const w of G.walkers){
        if(!w.alive||!hit(p,w))continue;
        if(!w.spiky&&p.vy>0&&p.y+p.h-w.y<18){w.alive=false;p.vy=-480;p.ground=null;emit('stomp',w.x+18,w.y)}
        else if(!(w.safe>0)&&hit(body,w))die(p,'musuh');
      }
      if(G.bats.some(b=>hit(body,b)))die(p,'kelelawar');
      if(G.chompers.some(c=>c.up>.35&&hit(body,{x:c.cx-15,y:c.y-58*c.up,w:30,h:58*c.up})))die(p,'pengunyah');
      if(G.icicles.some(c=>c.state==='fall'&&hit(body,c)))die(p,'es');
      if(G.lasers.some(l=>l.active&&hit(body,l)))die(p,'laser');
    }
  }

  function updateGoal(){
    const k=G.key;
    for(const f of G.fakes){
      if(f.on&&active().some(p=>hit(p,f))){
        f.on=false;emit('fake',f.x+16,f.y+16);
        const w=walker(f.spawn);w.safe=.8;G.walkers.push(w);
      }
    }
    if(k.holder===null){
      const p=active().find(p=>hit(p,k));
      if(p){k.holder=p.i;emit('key',k.x,k.y,p.i)}
    }else if(!k.used){
      const h=G.players[k.holder];
      k.x+=(h.x-h.face*26-k.x)*.12;k.y+=(h.y-8-k.y)*.12;
      if(hit(h,G.door)){G.door.open=true;k.used=true;emit('open',G.door.x+30,G.door.y+38)}
    }
    if(G.door.open){
      for(const p of active()){
        const cx=p.x+p.w/2;
        if(cx>G.door.x+8&&cx<G.door.x+G.door.w-8&&p.y+p.h>G.door.y+30&&p.y<G.door.y+G.door.h){p.done=true;emit('enter',cx,p.y+20,p.i)}
      }
      if(!active().length){G.status='win';emit('win')}
    }
  }

  G.step=function(dt,inputs){
    if(G.status==='dead'){G.deadT-=dt;return}
    if(G.status!=='play')return;
    G.time+=dt;
    updateSwitches();
    updateLifts(dt);
    updateCrates(dt,inputs);
    updatePlayers(dt,inputs);
    updateHazards(dt);
    if(G.status==='play')updateGoal();
  };
  G.solids=solids;
  return G;
}

root.Kawan={T,COLS,ROWS,LEVELS,create};
})(typeof module!=='undefined'?module.exports:window);
