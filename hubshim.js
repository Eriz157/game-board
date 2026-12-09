/* Penghubung game <-> ruang tamu. Aktif hanya bila game dibuka di dalam MainBareng (?hub=host / ?hub=pad).
   Game tetap memakai kode PeerJS-nya; objek Peer diganti dengan versi tiruan yang mengirim lewat halaman induk. */
(function(){
'use strict';
const q=new URLSearchParams(location.search),mode=q.get('hub');
if(!mode||window.parent===window)return;
window.HUB=mode;
const names={},avs={};
window.HubName=cid=>names[String(cid)]||null;
window.HubAvatar=cid=>avs[String(cid)]||null;
const post=m=>parent.postMessage(Object.assign({hubmsg:1},m),'*');
const css=document.createElement('style');
css.textContent=mode==='host'
 ?'#qr,#code,#netinfo,#copy{display:none!important}.hubnote{font-size:14px;line-height:1.35;opacity:.85;margin:6px 0}'
 :'a[href="index.html"]{display:none!important}';
document.head.append(css);
class Em{constructor(){this.h={}}on(e,f){(this.h[e]=this.h[e]||[]).push(f);return this}
  emit(e,...a){(this.h[e]||[]).slice().forEach(f=>{try{f(...a)}catch(x){console.error(x)}})}}
let hostPeer=null,vconns=new Map(),curPad=null;
class VConn extends Em{
  constructor(vid){super();this.vid=vid;this.open=true;this.peer=vid}
  send(d){if(this.open)post({tx:1,vid:this.vid,d})}
  close(){if(!this.open)return;this.open=false;this.emit('close')}
}
class PConn extends Em{
  constructor(fast){super();this.open=false;this.fast=fast}
  send(d){
    if(!this.open)return;
    if(d&&d.t==='join')d=Object.assign({},d,{cid:q.get('pid')||d.cid,name:q.get('name')||'',av:q.get('av')||''});
    post({tx:1,d,fast:this.fast});
  }
  close(){this.open=false}
}
class FakePeer extends Em{
  constructor(a){
    super();this.destroyed=false;this.disconnected=false;
    this.host=typeof a==='string';
    if(this.host){hostPeer=this;setTimeout(()=>{this.emit('open',a);post({ready:1})},0)}
    else setTimeout(()=>this.emit('open','pad'),0);
  }
  connect(id,opts){
    const c=new PConn(!!(opts&&opts.reliable===false));
    curPad=c;this.conn=c;post({padready:1,fast:c.fast});return c;
  }
  reconnect(){}
  destroy(){this.destroyed=true;if(this.conn){this.conn.open=false;if(curPad===this.conn)curPad=null}if(hostPeer===this)hostPeer=null}
}
window.Peer=FakePeer;
addEventListener('message',e=>{
  const m=e.data;
  if(!m||!m.hubmsg||e.source!==parent)return;
  if(mode==='host'){
    if(m.open){
      const old=vconns.get(m.vid);if(old)old.open=false;
      const c=new VConn(m.vid);vconns.set(m.vid,c);
      if(hostPeer)hostPeer.emit('connection',c);
    }else if(m.close){const c=vconns.get(m.vid);if(c){vconns.delete(m.vid);c.close()}}
    else if(m.rx){
      const c=vconns.get(m.vid);if(!c)return;
      const d=m.d;
      if(d&&d.t==='join'){names[String(d.cid)]=d.name||'';avs[String(d.cid)]=d.av||''}
      c.emit('data',d);
    }
  }else{
    if(m.open&&curPad&&!curPad.open){curPad.open=true;curPad.emit('open')}
    else if(m.closed&&curPad&&curPad.open){curPad.open=false;curPad.emit('close')}
    else if(m.rx&&curPad&&curPad.open)curPad.emit('data',m.d);
  }
});
if(mode==='host')document.addEventListener('click',e=>{
  const a=e.target.closest&&e.target.closest('a[href="index.html"]');
  if(a){e.preventDefault();post({exit:1})}
},true);
if(mode==='host')document.addEventListener('DOMContentLoaded',()=>{
  const n=document.querySelector('#netinfo');
  if(n){const d=document.createElement('div');d.className='hubnote muted';d.textContent='Pemain masuk lewat ruang tamu MainBareng. Semua HP yang sudah scan otomatis ikut di sini.';n.after(d)}
});
})();
