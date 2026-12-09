/* Layar status sambungan untuk HP: tahap demi tahap, plus tombol coba lagi dan tips bila lama. */
(function(){
'use strict';
const room=new URLSearchParams(location.search).get('room');
const ConnUI={stage(){},done(){},err(){},fail(){}};
window.ConnUI=ConnUI;
if(!room||/[?&]hub=/.test(location.search))return;
const STEPS=['Memuat game','Menghubungi server perantara','Mencari ruang '+room,'Mengambil kursi'];
const ERR={
 'peer-unavailable':'Ruang tidak ditemukan. Pastikan laptop masih membuka game dan kode '+room+' benar.',
 'network':'Server perantara tidak terjangkau. Sinyal HP mungkin lemah.',
 'server-error':'Server perantara sedang bermasalah.',
 'socket-error':'Server perantara tidak terjangkau. Sinyal HP mungkin lemah.',
 'socket-closed':'Sambungan ke server perantara terputus.',
 'webrtc':'Jaringan memblokir sambungan langsung ke laptop.',
 'browser-incompatible':'Browser ini tidak mendukung WebRTC. Coba Chrome atau Safari.'
};
let began=false,times=[],el=null,cur=0,t0=performance.now(),finished=false,lastErr='',tick=null;
function build(){
  if(el||finished)return;
  const s=document.createElement('style');
  s.textContent='#connui{position:fixed;inset:0;z-index:99;background:#0d0724f2;color:#fff;font-family:"Baloo 2",system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center}#connui h2{font-size:24px;line-height:1.15}#connui ol{list-style:none;text-align:left;font-size:17px;font-weight:700;display:flex;flex-direction:column;gap:6px}#connui li{opacity:.4}#connui li.on{opacity:1}#connui li.ok{opacity:.85;color:#7dff9a}#connui li.ok::before{content:"✔ "}#connui li.on::before{content:"⏳ "}#connui li:not(.ok):not(.on)::before{content:"○ "}#connui .spin{width:46px;height:46px;border-radius:50%;border:5px solid #ffffff30;border-top-color:#ffd33d;animation:cs 1s linear infinite}@keyframes cs{to{transform:rotate(360deg)}}#connui .err{color:#ffb4a8;font-weight:700;font-size:15px;max-width:340px}#connui .tips{font-size:14px;line-height:1.4;max-width:340px;text-align:left;background:#ffffff14;border-radius:16px;padding:10px 14px}#connui button{background:#ffd33d;color:#241a50;border:0;border-radius:14px;padding:8px 30px;font:800 19px inherit;cursor:pointer}';
  document.head.append(s);
  el=document.createElement('div');el.id='connui';document.body.append(el);
  tick=setInterval(render,500);render();
}
function render(){
  if(!el)return;
  const sec=Math.round((performance.now()-t0)/1000),slow=sec>=8;
  el.innerHTML='<div class="spin"></div><h2>Menyambungkan ke laptop…</h2><ol>'+STEPS.map((t,i)=>`<li class="${i<cur?'ok':i===cur?'on':''}">${t}${i<cur&&times[i]!==undefined?' <small>('+times[i]+' dtk)</small>':''}</li>`).join('')+'</ol><div class="muted">'+sec+' detik</div>'
   +(lastErr?`<div class="err">${lastErr}</div>`:'')
   +(slow?'<div class="tips"><b>Masih lama? Coba ini:</b><br>• Satu Wi-Fi dengan laptop, atau matikan Wi-Fi dan pakai data seluler saja.<br>• Wi-Fi kampus atau kantor kadang memblokir. Coba hotspot dari HP lain.<br>• Matikan VPN atau penghemat data.</div><button id="cuRetry">Coba lagi</button>':'');
  const b=el.querySelector('#cuRetry');if(b)b.onclick=()=>location.reload();
}
ConnUI.stage=n=>{if(!began){began=true;t0=performance.now();setTimeout(build,1200)}for(let i=cur;i<n;i++)if(times[i]===undefined)times[i]=((performance.now()-t0)/1000).toFixed(1);cur=Math.max(cur,n);lastErr='';render()};
ConnUI.err=type=>{lastErr=ERR[type]||('Gagal tersambung'+(type?' ('+type+')':'')+'. Mencoba lagi…');render()};
ConnUI.fail=msg=>{lastErr=msg;build();render()};
ConnUI.done=()=>{finished=true;clearInterval(tick);if(el){el.remove();el=null}};
/* tampilkan lebih awal bila halaman sudah lama memuat */
})();
