/* Pilih kursi sendiri (warna / posisi) sebelum main. Dipakai oleh keempat game.
   HP: SeatPick.pad({names,colors,send,canChange}) ; laptop: SeatPick.host({seats,canSit,sit,canStand,stand,nameOf}) */
(function(){
'use strict';
const css=document.createElement('style');
css.textContent=`#spk{position:fixed;inset:0;z-index:300;background:#0b0620f4;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px;text-align:center;color:#fff;overflow:auto}
#spk.on{display:flex}
#spk h2{margin:0;font-size:24px}#spk p{margin:0;opacity:.8;font-size:14px}
#spk .g{display:grid;grid-template-columns:1fr 1fr;gap:12px;width:min(440px,100%);margin-top:6px}
#spk button{border:0;border-radius:18px;padding:16px 8px;font:800 19px/1.1 inherit;font-family:inherit;color:#fff;background:var(--k);box-shadow:inset 0 -5px 0 #0004,0 8px 18px -8px var(--k);-webkit-tap-highlight-color:transparent}
#spk button:active:not(:disabled){transform:scale(.96)}
#spk button small{display:block;font-weight:600;font-size:12.5px;opacity:.92;margin-top:5px}
#spk button:disabled{background:#ffffff17;box-shadow:none;color:#ffffff80}
#spchg{position:fixed;right:max(8px,env(safe-area-inset-right));top:max(8px,env(safe-area-inset-top));z-index:120;display:none;background:#ffffff22;color:#fff;border:0;border-radius:12px;padding:6px 12px;font:700 13px inherit;font-family:inherit;backdrop-filter:blur(6px)}
#spchg.on{display:block}
@media(orientation:landscape) and (max-height:520px){#spk{flex-direction:column;gap:4px;padding:8px}#spk .g{grid-template-columns:repeat(4,1fr);width:min(760px,100%)}#spk button{padding:12px 4px;font-size:16px}}`;
document.head.append(css);
window.SeatPick={
  pad(o){
    let box=null,chg=null,seated=false,last=null;
    const note=v=>{try{if(window.parent!==window)parent.postMessage({hubmsg:1,picking:v},'*')}catch(e){}};
    const build=()=>{
      if(box)return;
      box=document.createElement('div');box.id='spk';document.body.append(box);
      chg=document.createElement('button');chg.id='spchg';chg.textContent='↺ Ganti kursi';
      chg.onclick=()=>{if(o.canChange())o.send({t:'stand'})};document.body.append(chg);
      setInterval(()=>chg.classList.toggle('on',seated&&!!o.canChange()),700);
    };
    const render=list=>{
      last=list;
      const free=list.filter(x=>!x.n&&!x.x).length;
      box.innerHTML=`<h2>Pilih kursimu</h2><p>${free?'Ketuk warna yang kamu mau':'Semua kursi sudah terisi'}</p><div class="g">`+
        list.map(x=>`<button data-c="${x.c}" style="--k:${o.colors[x.c]}" ${x.n||x.x?'disabled':''}>${o.names[x.c]}<small>${x.n?('✔ '+String(x.n).replace(/[<&]/g,'')):x.x?'tidak ikut main':'Kosong'}</small></button>`).join('')+'</div>';
      box.querySelectorAll('button[data-c]').forEach(b=>b.onclick=()=>o.send({t:'sit',c:+b.dataset.c}));
    };
    return{
      msg(m){
        if(!m)return false;
        if(m.t==='pick'){note(1);build();if(window.ConnUI&&ConnUI.done)ConnUI.done();seated=false;render(m.list);box.classList.add('on');return true}
        if(m.t==='unseat'){seated=false;return true}
        return false;
      },
      seated(){note(0);build();seated=true;box.classList.remove('on')},
      reset(){seated=false}
    };
  },
  host(o){
    const waiting=new Map();let lastJson='';
    const tk=s=>o.taken?o.taken(s):!!s.type;
    const list=()=>o.seats.map((s,c)=>({c,n:tk(s)?o.nameOf(s):null,x:!tk(s)&&!o.canSit(c)}));
    const refresh=force=>{
      const l=list(),j=JSON.stringify(l);
      if(!force&&j===lastJson)return;lastJson=j;
      waiting.forEach((cn,cid)=>{if(cn.open)cn.send({t:'pick',list:l})});
    };
    return{
      wait(conn,cid){waiting.set(cid,conn);conn.send({t:'pick',list:list()})},
      msg(conn,m){
        if(m.t==='sit'){
          let cid;waiting.forEach((v,k)=>{if(v===conn)cid=k});
          if(cid===undefined)return true;
          const c=+m.c;
          if(c>=0&&c<o.seats.length&&!tk(o.seats[c])&&o.canSit(c)){waiting.delete(cid);o.sit(conn,cid,c);refresh(true)}
          else refresh(true);
          return true;
        }
        if(m.t==='stand'){
          const c=o.seats.findIndex(s=>s.conn===conn);
          if(c>=0&&o.canStand()){const cid=o.seats[c].cid;o.stand(c);waiting.set(cid,conn);conn.send({t:'unseat'});refresh(true)}
          return true;
        }
        return false;
      },
      drop(conn){waiting.forEach((v,k)=>{if(v===conn)waiting.delete(k)})},
      refresh
    };
  }
};
})();
