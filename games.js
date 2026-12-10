/* DAFTAR GAME. Untuk menambah game baru: buat file .html-nya, lalu tambahkan satu blok di sini.
   thumb = gambar sampul (SVG sederhana atau <img src="...">). */
const GAMES=[
 {file:'snake.html',secret:true,title:'Dooms Snake and Letter Piece',tags:['Papan','Duel'],players:'2–4',big:true,thumb:`<svg viewBox="0 0 200 200"><defs><radialGradient id="dsg" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="#4b2282"/><stop offset="1" stop-color="#0b0716"/></radialGradient></defs><rect width="200" height="200" fill="url(#dsg)"/><g stroke="#ffd678" stroke-width="6" stroke-linecap="round"><path d="M38 170L88 50M70 180L120 60M46 150L78 160M56 126L88 136M66 102L98 112M76 78L108 88"/></g><path d="M150 52C110 70 190 100 150 122C112 142 178 160 128 182" fill="none" stroke="#0d5b2c" stroke-width="24" stroke-linecap="round"/><path d="M150 52C110 70 190 100 150 122C112 142 178 160 128 182" fill="none" stroke="#3ddc6a" stroke-width="16" stroke-linecap="round" /><ellipse cx="152" cy="48" rx="24" ry="19" fill="#3ddc6a" stroke="#0d5b2c" stroke-width="4"/><circle cx="144" cy="42" r="5" fill="#fff6a8"/><circle cx="161" cy="42" r="5" fill="#fff6a8"/><path d="M153 30v-14l-6-8M153 16l6-8" stroke="#ff2e55" stroke-width="3" fill="none"/><text x="58" y="46" font-size="38" text-anchor="middle">🎲</text></svg>`},
{file:'ludo.html',secret:true,title:'Ludo Chaos',tags:['Papan','Duel'],players:'2-4',big:true,
  thumb:`<svg viewBox="0 0 200 200"><rect width="200" height="200" fill="#fff"/><rect width="80" height="80" fill="#ff2b36"/><rect x="120" width="80" height="80" fill="#0a8dff"/><rect x="120" y="120" width="80" height="80" fill="#ffb40a"/><rect y="120" width="80" height="80" fill="#1fc400"/>
  <g fill="#fff"><rect x="16" y="16" width="48" height="48" rx="10"/><rect x="136" y="16" width="48" height="48" rx="10"/><rect x="16" y="136" width="48" height="48" rx="10"/><rect x="136" y="136" width="48" height="48" rx="10"/></g>
  <path d="M80 80L100 100L80 120Z" fill="#ff2b36"/><path d="M80 80L100 100L120 80Z" fill="#0a8dff"/><path d="M120 80L100 100L120 120Z" fill="#ffb40a"/><path d="M80 120L100 100L120 120Z" fill="#1fc400"/>
  <g transform="rotate(-12 100 100)"><rect x="62" y="64" width="76" height="68" rx="12" fill="#7b3ff2" stroke="#ffd33d" stroke-width="6"/><text x="100" y="116" text-anchor="middle" font-size="54" font-weight="900" fill="#fff" font-family="system-ui">?</text></g></svg>`},
 {file:'kawan.html',fast:true,title:'Kawan Kunci',tags:['Kerja Sama','Petualangan'],players:'2-4',big:true,
  thumb:`<svg viewBox="0 0 200 200"><rect width="200" height="200" fill="#6a4cff"/><circle cx="160" cy="38" r="60" fill="#ffffff14"/><path d="M0 160H200V200H0Z" fill="#a9673f"/><path d="M0 152H200V166H0Z" fill="#5fc34a"/>
  <g stroke="#14799b" stroke-width="4" fill="#37c8f0"><path d="M42 146C42 82 100 82 100 146Q100 154 90 154H52Q42 154 42 146Z"/></g>
  <g stroke="#b95b0c" stroke-width="4" fill="#ff9a3d"><path d="M48 92C48 36 96 36 96 92Q96 98 88 98H56Q48 98 48 92Z"/></g>
  <g fill="#fff"><circle cx="64" cy="122" r="8"/><circle cx="84" cy="122" r="8"/><circle cx="68" cy="74" r="7"/><circle cx="84" cy="74" r="7"/></g>
  <g fill="#241a40"><circle cx="67" cy="123" r="4"/><circle cx="87" cy="123" r="4"/><circle cx="71" cy="75" r="3.5"/><circle cx="87" cy="75" r="3.5"/></g>
  <g stroke="#ffd83d" stroke-width="11" fill="none" stroke-linecap="round"><circle cx="138" cy="66" r="16"/><path d="M150 78L180 108M167 95L156 106M178 106L168 116"/></g></svg>`},
 {file:'hoki.html',fast:true,title:'Neon Hoki',tags:['Olahraga','Duel'],players:'2-4',big:true,
  thumb:`<svg viewBox="0 0 200 200"><rect width="200" height="200" fill="#0b0d24"/><rect x="18" y="18" width="164" height="164" rx="18" fill="none" stroke="#8b5cff" stroke-width="3" opacity=".6"/>
  <g stroke-width="11" stroke-linecap="round"><path d="M70 164H130" stroke="#22e4ff"/><path d="M70 36H130" stroke="#ff3d9a"/><path d="M36 70V130" stroke="#ffd23f"/><path d="M164 70V130" stroke="#4dff88"/></g>
  <circle cx="100" cy="100" r="32" fill="none" stroke="#ff4d6d" stroke-width="3"/><path d="M60 100H140M100 60V140" stroke="#ff4d6d" stroke-width="2"/>
  <circle cx="82" cy="136" r="6" fill="#fff" opacity=".25"/><circle cx="97" cy="124" r="9" fill="#fff" opacity=".5"/><circle cx="118" cy="107" r="14" fill="#fff"/></svg>`}
];
