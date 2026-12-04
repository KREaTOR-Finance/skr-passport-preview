import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { setFlip, replayFlips } from './flipnum.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const Q = new URLSearchParams(location.search);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LS = 'skrPassportPreview.v1';
const ICON = {
  swap:'<path d="M7 7h11l-3-3M17 17H6l3 3"/>', stake:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  recv:'<path d="M12 4v13M6 11l6 6 6-6M5 21h14"/>', pay:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  risk:'<path d="M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>', gift:'<path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7"/>',
  ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', chev:'<path d="M6 9l6 6 6-6"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  book:'<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>', x:'<path d="M4 4l16 16M20 4L4 20"/>',
  chat:'<path d="M21 12a8 8 0 0 1-12 7l-5 1 1-4a8 8 0 1 1 16-4z"/>', bag:'<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>', code:'<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>', pen:'<path d="M4 20h16M6 16l10-10 2 2-10 10H6z"/>',
  wallet:'<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M16 13h2M3 10h18"/>'
};
const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;

const COLORS = [['Teal','#00c9a7'],['Chrome','#cfd3d6'],['Violet','#9b7bff'],['Solar','#ffb547'],['Coral','#ff6b6b'],['Ice','#5ab8ff']];
const BADGES = [['Builder','B'],['Trader','T'],['Collector','C'],['Explorer','E'],['OG','OG'],['Seeker','S']];
const today = new Date().toDateString();
const S = Object.assign({ color:0, badge:0, avatar:0, streak:7, lastCheck:null, tutorialDone:false }, JSON.parse(localStorage.getItem(LS) || 'null') || {});
if (S.avatar === 3) S.avatar = 0;
const save = () => localStorage.setItem(LS, JSON.stringify(S));
let sampleMode = false, extraStamps = [];
const accent = () => COLORS[S.color][1];
function applyAccent(){ const c = accent(); document.documentElement.style.setProperty('--accent', c);
  const [r,g,b] = [1,3,5].map(i=>parseInt(c.slice(i,i+2),16)); document.documentElement.style.setProperty('--accent-glow', `rgba(${r},${g},${b},.35)`);
  document.querySelector('meta[name=theme-color]').content = '#0a0a0a'; }

const logo = new Image(); logo.src = 'logo.jpg';
await Promise.race([Promise.all([new Promise(r=>{logo.onload=r;logo.onerror=r}), document.fonts.load('800 60px Inter'), document.fonts.load('600 30px Inter'), document.fonts.load('500 20px "JetBrains Mono"'), document.fonts.load('700 20px "JetBrains Mono"')]), new Promise(r=>setTimeout(r,3500))]);
let uploadImg = null;

/* ---------- 2D drawing for card faces ---------- */
function drawAvatar(ctx, i, x, y, r, sample){
  ctx.save(); ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.clip();
  if (sample){ ctx.fillStyle='#1b1e1d'; ctx.fillRect(x-r,y-r,2*r,2*r); ctx.fillStyle='#3a3f3e';
    ctx.beginPath(); ctx.arc(x,y-r*.18,r*.36,0,7); ctx.fill(); ctx.beginPath(); ctx.ellipse(x,y+r*.72,r*.68,r*.5,0,0,7); ctx.fill(); }
  else if (i===3 && uploadImg){ const s=Math.min(uploadImg.width,uploadImg.height); ctx.drawImage(uploadImg,(uploadImg.width-s)/2,(uploadImg.height-s)/2,s,s,x-r,y-r,2*r,2*r); }
  else if (i===0){ ctx.drawImage(logo,x-r*1.12,y-r*1.12,r*2.24,r*2.24); }
  else { const pal=[null,['#ff7a59','#7b2ff7'],['#00c9a7','#1d4ed8']][i]||['#444','#222'];
    const g=ctx.createLinearGradient(x-r,y-r,x+r,y+r); g.addColorStop(0,pal[0]); g.addColorStop(1,pal[1]); ctx.fillStyle=g; ctx.fillRect(x-r,y-r,2*r,2*r);
    ctx.globalAlpha=.22; ctx.fillStyle='#fff'; for(let k=0;k<5;k++){ctx.beginPath();ctx.arc(x-r+k*r*.5,y+r*.6-k*r*.3,r*.45,0,7);ctx.fill();} ctx.globalAlpha=1;
    ctx.fillStyle='#fff'; ctx.font=`800 ${r*.8}px Inter`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('TC',x,y+r*.04); }
  ctx.restore();
}
function hex(ctx,x,y,r){ ctx.beginPath(); for(let k=0;k<6;k++){const a=Math.PI/3*k-Math.PI/2; ctx.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));} ctx.closePath(); }
function drawBadge(ctx,i,x,y,r,col){
  const g=ctx.createLinearGradient(x-r,y-r,x+r,y+r); g.addColorStop(0,col); g.addColorStop(1,'#0c0f0e');
  hex(ctx,x,y,r); ctx.fillStyle=g; ctx.fill(); ctx.lineWidth=r*.08; ctx.strokeStyle='#e8e8e8'; ctx.stroke();
  hex(ctx,x,y,r*.78); ctx.lineWidth=r*.03; ctx.strokeStyle='rgba(255,255,255,.4)'; ctx.stroke();
  ctx.fillStyle='#fff'; ctx.font=`800 ${BADGES[i][1].length>1?r*.62:r*.8}px Inter`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(BADGES[i][1],x,y+r*.05);
}

/* Chrome-metal text with a short teal extrusion, drawn once into the card texture (the card itself tilts in 3D). */
function chromeText(ctx,txt,x,y,size,align='left'){
  ctx.save(); ctx.textAlign=align; ctx.textBaseline='middle'; ctx.font=`800 ${size}px Inter`;
  if('letterSpacing' in ctx) ctx.letterSpacing=(-size*.02)+'px';
  const w=ctx.measureText(txt).width, x0=align==='left'?x:align==='right'?x-w:x-w/2;
  for(let i=7;i>=1;i--){ ctx.fillStyle=`rgb(0,${Math.round(150-i*13)},${Math.round(125-i*11)})`; ctx.fillText(txt,x+i*.9,y+i*.9); }
  const g=ctx.createLinearGradient(x0,y-size*.5,x0+w*.35,y+size*.55);
  [[0,'#fbfbfb'],[.3,'#bdbfc0'],[.5,'#6d7170'],[.7,'#e9ebeb'],[1,'#9aa0a0']].forEach(([o,c])=>g.addColorStop(o,c));
  ctx.fillStyle=g; ctx.fillText(txt,x,y);
  ctx.restore();
}
function rr(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.roundRect(x,y,w,h,r); }
const W=1024,H=640;
function cardBase(ctx){
  ctx.clearRect(0,0,W,H); rr(ctx,0,0,W,H,44); ctx.save(); ctx.clip();
  const g=ctx.createLinearGradient(0,0,W,H); g.addColorStop(0,'#1a1d1c'); g.addColorStop(.55,'#0d0f0f'); g.addColorStop(1,'#050606'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  const rg=ctx.createRadialGradient(140,60,10,140,60,620); rg.addColorStop(0,accent()+'55'); rg.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=rg; ctx.fillRect(0,0,W,H);
  ctx.strokeStyle=accent()+'1c'; ctx.lineWidth=1.4;
  for(let k=0;k<26;k++){ ctx.beginPath(); for(let x=0;x<=W;x+=8){ const y=H*.5+Math.sin(x/90+k*.35)*(70+k*6)+Math.cos(x/37+k)*10; x?ctx.lineTo(x,y):ctx.moveTo(x,y);} ctx.stroke(); }
  ctx.restore();
  rr(ctx,16,16,W-32,H-32,34); ctx.lineWidth=2.5; ctx.strokeStyle=accent()+'bb'; ctx.stroke();
}
function drawFront(ctx){
  cardBase(ctx); const sm=sampleMode, a=accent();
  ctx.drawImage(logo,46,40,64,64); chromeText(ctx,'SKR PASSPORT',122,70,30);
  ctx.font='500 17px "JetBrains Mono"'; ctx.fillStyle='#9a9a9a'; ctx.fillText(sm?'SAMPLE CARD':'READ-ONLY · SOLANA SEEKER',124,100);
  drawBadge(ctx,S.badge,W-118,118,66,a); ctx.font='700 19px Inter'; ctx.fillStyle='#cfcfcf'; ctx.textAlign='center'; ctx.fillText(BADGES[S.badge][0].toUpperCase(),W-118,212);
  ctx.beginPath(); ctx.arc(190,370,124,0,7); ctx.fillStyle=a; ctx.shadowColor=a; ctx.shadowBlur=30; ctx.fill(); ctx.shadowBlur=0;
  drawAvatar(ctx,S.avatar,190,370,114,sm);
  ctx.textAlign='left'; { const nm=sm?'Your Name':'Thomas Cash'; let fs=64; do{ ctx.font=`800 ${fs}px Inter`; fs-=2; }while(ctx.measureText(nm).width>W-350-56&&fs>30); chromeText(ctx,nm,350,322,fs+2); }
  ctx.font='600 38px Inter'; ctx.fillStyle=a; ctx.fillText(sm?'you.skr':'thomas.skr',352,386);
  ctx.font='500 29px Inter'; ctx.fillStyle='#b9b9b9'; ctx.fillText(sm?'Your one-line title':'Builder at Builder Labs',352,436);
  const chips = sm?['SEEKER READY']:['SEEKER VERIFIED','SKR HOLDER','4 TROPHIES'];
  let x=352; ctx.font='700 18px Inter'; chips.forEach(c=>{ const w=ctx.measureText(c).width+30; rr(ctx,x,482,w,40,20); ctx.fillStyle='rgba(255,255,255,.07)'; ctx.fill(); ctx.strokeStyle=a+'88'; ctx.lineWidth=2; ctx.stroke(); ctx.fillStyle='#e8e8e8'; ctx.fillText(c,x+15,503); x+=w+10; });
  ctx.font='500 19px "JetBrains Mono"'; ctx.fillStyle='#7d7d7d'; ctx.fillText(sm?'No. SKR-000000':'No. SKR-000812  ·  SINCE 2026',54,592);
  ctx.strokeStyle=a+'99'; ctx.lineWidth=3; for(let k=1;k<4;k++){ ctx.beginPath(); ctx.arc(W-80,H-80,k*12,-.9,.9); ctx.stroke(); }
}
const STAMPS=[['Seeker','Verified','MAR 2026','#00c9a7',-.18],['First','Swap','APR 2026','#9b7bff',.12],['SKR','Holder','APR 2026','#ffb547',-.05],['First','Search','NOV 2026','#ff6b6b',.2]];
function drawStampInk(ctx,x,y,r,t1,t2,d,col,rot){
  ctx.save(); ctx.translate(x,y); ctx.rotate(rot); ctx.globalAlpha=.88; ctx.strokeStyle=col; ctx.fillStyle=col;
  ctx.lineWidth=5; ctx.beginPath(); ctx.arc(0,0,r,0,7); ctx.stroke(); ctx.lineWidth=2; ctx.beginPath(); ctx.arc(0,0,r-10,0,7); ctx.stroke();
  ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font=`800 ${r*.26}px Inter`; ctx.fillText(t1.toUpperCase(),0,-r*.2); ctx.fillText(t2.toUpperCase(),0,r*.12);
  ctx.font=`500 ${r*.16}px "JetBrains Mono"`; ctx.fillText(d,0,r*.45); ctx.restore();
}
function drawBack(ctx){
  cardBase(ctx); const a=accent();
  ctx.fillStyle='rgba(255,255,255,.05)'; ctx.fillRect(18,40,W-36,86);
  ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.font='800 34px Inter'; ctx.fillStyle='#e8e8e8'; ctx.fillText('PASSPORT',50,84);
  ctx.font='500 17px "JetBrains Mono"'; ctx.fillStyle='#9a9a9a'; ctx.fillText('TYPE P · ISSUER SKR',292,86);
  ctx.textAlign='right'; ctx.font='600 26px Inter'; ctx.fillStyle=a; ctx.fillText(sampleMode?'you.skr':'thomas.skr',W-50,84);
  const list = STAMPS.concat(extraStamps);
  list.slice(0,6).forEach((s,i)=>{ const col=i%3, row=Math.floor(i/3); drawStampInk(ctx,170+col*290+(row?140:0),250+row*135,72,s[0],s[1],s[2],s[3],s[4]); });
  ctx.textAlign='left'; ctx.font='600 20px Inter'; ctx.fillStyle='#bdbdbd'; ctx.fillText(`Trophies 4  ·  Stamps ${list.length}  ·  Read-only`,50,490);
  ctx.fillStyle='rgba(255,255,255,.04)'; ctx.fillRect(18,516,W-36,96);
  ctx.font='500 25px "JetBrains Mono"'; ctx.fillStyle='#8f8f8f';
  ctx.fillText(sampleMode?'P<SKR<YOUR<<NAME<<<<<<<<<<<<<<<<<<<<<<<<<<<':'P<SKR<CASH<<THOMAS<<<<<<<<<<<<<<<<<<<<<<<<<',46,548);
  ctx.fillText('7XKX9FQA<<SKR<<261130<<READ<ONLY<<<<<<<<08',46,584);
}

/* ---------- Scan metrics ---------- */
/* ---------- Home UI ---------- */
function series(n,seed,drift){ let v=1,out=[],s=seed; for(let i=0;i<n;i++){ s=(s*9301+49297)%233280; v+=(s/233280-.5)*.06+drift; out.push(v);} return out; }
const SER={1:[series(60,3,.0005),'▲ 0.4%'],24:[series(60,7,.0012),'▲ 3.2%'],7:[series(60,11,-.0004),'▼ 1.9%']};
function drawSpark(r){ const [d,c]=SER[r]; const mn=Math.min(...d),mx=Math.max(...d); const pts=d.map((v,i)=>[i/(d.length-1)*300,64-(v-mn)/(mx-mn)*58]);
  const p=pts.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' '); const up=c.includes('▲'), col=up?'#3ee08f':'#ff6b6b';
  $('#spark').innerHTML=`<defs><linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".35"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${p} L300 70 L0 70Z" fill="url(#sg)"/><path d="${p}" fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  const e=$('#rangeChg'); setFlip(e,c); e.className='chg '+(up?'up':'down'); }
$$('.seg button[data-r]').forEach(b=>b.onclick=()=>{ $$('.seg button[data-r]').forEach(x=>x.setAttribute('aria-pressed',x===b)); drawSpark(b.dataset.r); });
drawSpark(24);
const WH=[['up','Wallet 9fQa…x2 staked','12.0M SKR','2m ago'],['down','Wallet 4kLm…7p sold','3.4M SKR','9m ago'],['up','Wallet Hn3v…qq bought','2.1M SKR','14m ago'],['up','Wallet 7xKX…a1 staked','5.8M SKR','31m ago'],['down','Wallet Pq8r…zz unstaked','1.6M SKR','48m ago']];
$('#whales').innerHTML=WH.map(w=>`<li><span class="dot" style="background:var(--${w[0]})"></span><span>${w[1]} <b class="mono">${w[2]}</b></span><em>${w[3]}</em></li>`).join('');
const tk=WH.map(w=>`<span><span class="${w[0]}">${w[0]==='up'?'▲':'▼'}</span> ${w[1].replace('Wallet ','')} <b>${w[2]}</b></span>`).join(''); $('#tick').innerHTML=tk+tk;

/* ---------- Passport lists ---------- */
function renderStamps(){ const l=STAMPS.concat(extraStamps); $('#stampCount').textContent=l.length+' collected';
  $('#stamps').innerHTML=l.map(s=>`<div class="stamp" style="color:${s[3]};transform:rotate(${s[4]}rad)">${s[0]}<br>${s[1]}<small>${s[2]}</small></div>`).join(''); }
/* ---------- Links (all verified 200 with curl) ---------- */
const LINKS=[['globe','Solana Mobile','solanamobile.com','https://solanamobile.com'],['phone','Seeker','solanamobile.com/seeker','https://solanamobile.com/seeker'],['bag','Solana Mobile Store','store.solanamobile.com','https://store.solanamobile.com'],['book','Developer docs','docs.solanamobile.com','https://docs.solanamobile.com'],['x','X','@solanamobile','https://x.com/solanamobile'],['chat','Discord','discord.com/invite/solanamobile','https://discord.com/invite/solanamobile'],['pen','Blog','solanamobile.com/blog','https://solanamobile.com/blog'],['code','GitHub','github.com/solana-mobile','https://github.com/solana-mobile']];
$('#links').innerHTML=LINKS.map(l=>`<a class="glass link" href="${l[3]}" target="_blank" rel="noopener"><span class="lic">${svg(l[0])}</span><span><b>${l[1]}<span class="verified">✓ official</span></b><small>${l[2]}</small></span><svg class="ext" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${ICON.ext}</svg></a>`).join('');

let tt; function toast(m){ const t=$('#toast'); t.querySelector('span').textContent=m; t.classList.add('show'); clearTimeout(tt); tt=setTimeout(()=>t.classList.remove('show'),2800); }

/* ---------- v2: language + templates ---------- */
const LANG0 = (Q.get('lang') || navigator.language || 'en').slice(0,2).toLowerCase();
let LANG = LANG0==='es' ? 'es' : 'en';
let LEVEL = 'normal';
const NICK_LS = 'skrPassportPreview.nicknames';
const NICK = JSON.parse(localStorage.getItem(NICK_LS) || '{}');
const STR = {
 en:{scanTitle:'SeekerScan',scanSub:'Any wallet, explained in plain words.',go:'Go',ph:'Search any wallet, transaction, or .skr name',simpler:'Explain simpler',more:'Show more detail',
  tabScan:'Scan',tabPass:'Passport',tabLinks:'Links',yourScan:'Your SeekerScan',verified:'Verified',guess:'Best guess',solscan:'View on Solscan',read:'Read aloud',stop:'Stop',
  results:'Results for',sample:'Sample results',name:'.skr name',wallet:'Wallet',tx:'Transaction',tapNick:'Tap an unlisted address to give it a private nickname.',
  nickTitle:'Nickname this address',nickLabel:'Nickname',nickPrivate:'Private to you. Saved only on this phone and never shared.',remove:'Remove',save:'Save',nickSaved:'Nickname saved. Only you can see it.',nickRemoved:'Nickname removed.',
  noMatch:q=>`This preview only has sample data, so "${q}" can't be looked up yet. Try one of the sample searches above.`,
  yourNick:'your nickname',risk:'Risk',caution:'Caution',noSpeech:'Read aloud is not supported in this browser.',
  langTitle:"Follows your phone's language",langBody:'Explanations are built from the same facts with a sentence template for each language. English and Spanish today. Here is one fact in both:'},
 es:{scanTitle:'SeekerScan',scanSub:'Cualquier billetera, explicada con palabras claras.',go:'Ir',ph:'Busca una billetera, transacción o nombre .skr',simpler:'Explicar más simple',more:'Mostrar más detalle',
  tabScan:'Escanear',tabPass:'Pasaporte',tabLinks:'Enlaces',yourScan:'Tu SeekerScan',verified:'Verificado',guess:'Estimación',solscan:'Ver en Solscan',read:'Leer en voz alta',stop:'Detener',
  results:'Resultados para',sample:'Resultados de ejemplo',name:'nombre .skr',wallet:'Billetera',tx:'Transacción',tapNick:'Toca una dirección no listada para darle un apodo privado.',
  nickTitle:'Ponle un apodo a esta dirección',nickLabel:'Apodo',nickPrivate:'Solo lo ves tú. Se guarda únicamente en este teléfono y nunca se comparte.',remove:'Quitar',save:'Guardar',nickSaved:'Apodo guardado. Solo tú puedes verlo.',nickRemoved:'Apodo eliminado.',
  noMatch:q=>`Esta vista previa solo tiene datos de ejemplo, así que aún no se puede buscar "${q}". Prueba una de las búsquedas de ejemplo.`,
  yourNick:'tu apodo',risk:'Riesgo',caution:'Precaución',noSpeech:'Este navegador no puede leer en voz alta.',
  langTitle:'Sigue el idioma de tu teléfono',langBody:'Las explicaciones se arman con los mismos datos y una plantilla de frases por idioma. Hoy: inglés y español. Un mismo dato en ambos:'}
};
const t = k => STR[LANG][k];
const num = (v,d=2) => new Intl.NumberFormat(LANG,{maximumFractionDigits:d}).format(v);
const usd = v => new Intl.NumberFormat(LANG,{style:'currency',currency:'USD',maximumFractionDigits:v<1?3:2}).format(v);
const ago = h => new Intl.RelativeTimeFormat(LANG,{numeric:'auto'}).format(-Math.round(h<24?h:h/24), h<24?'hour':'day');

/* known apps / tokens (logo-ish icons) */
const APPS = { jupiter:['Jupiter','J','#c7f284'], orca:['Orca','O','#ffd166'], skr:['SKR staking','logo',''], pay:['Solana Pay','◎','#9b7bff'], tensor:['Tensor','T','#e8e8e8'], usdc:['USDC','$','#5ab8ff'] };
/* addresses: known names or behavior-labeled unlisted */
const B58='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const fake=(seed,len)=>{ let s=seed*7919+13, o=''; for(let i=0;i<len;i++){ s=(s*1103515245+12345)%2147483648; o+=B58[s%58]; } return o; };
const ADDR = {
 a1:{addr:fake(11,44), beh:'sentTo', n:3}, a2:{addr:fake(12,44), beh:'monthly'}, a3:{addr:fake(13,44), beh:'exchange'}, a4:{addr:fake(14,44), beh:'reported'},
 maya:{addr:fake(15,44), name:'maya.skr'}, me:{addr:'7xKX'+fake(16,36)+'9fQa', name:'thomas.skr'}
};
function addrLabel(key, you){
  const a=ADDR[key]; if(a.name) return {txt:a.name, unl:false};
  if(NICK[a.addr]) return {txt:`“${NICK[a.addr]}” (${t('yourNick')})`, unl:true, nick:true};
  const L = LANG==='es' ? {
    sentTo:`una billetera no listada a la que ${you?'enviaste':'esta cuenta envió'} ${a.n} veces`,
    monthly:`una billetera no listada que ${you?'te envía':'le envía'} dinero cerca de una vez al mes`,
    exchange:'una billetera no listada que actúa como un exchange (cientos de transferencias al día)',
    reported:'una billetera no listada que otros usuarios han reportado' } : {
    sentTo:`an unlisted wallet ${you?"you've":'this account has'} sent to ${a.n} times`,
    monthly:`an unlisted wallet that sends ${you?'you':'this account'} money about once a month`,
    exchange:'an unlisted wallet that behaves like an exchange (hundreds of transfers a day)',
    reported:'an unlisted wallet that other users have reported' };
  return {txt:L[a.beh], unl:true};
}
/* Sentence templates: same facts -> EN or ES, at three levels */
const TPL = {
 en:{
  swap:(f,S,w)=>({n:`${S} swapped ${num(f.a)} ${f.in} for ${num(f.b)} ${f.out} on ${APPS[f.app][0]}, about ${usd(f.fee)} in fees.`, s:`${S} traded ${f.in} for ${f.out} on ${APPS[f.app][0]}. The fee was tiny.`, m:`That works out to about ${num(f.b/f.a)} ${f.out} for each ${f.in}. ${APPS[f.app][0]} is a well-known trading app on Solana.`}),
  stake:(f,S)=>({n:`${S} staked ${num(f.a,0)} SKR. It is now earning rewards.`, s:`${S} locked up ${num(f.a,0)} SKR to earn rewards.`, m:'Staked SKR can be unstaked later. Rewards build up over time.'}),
  send:(f,S,w,L)=>({n:`${S} sent ${num(f.a)} ${f.tok} to ${L}.`, s:`${S} sent ${num(f.a)} ${f.tok} to ${L}.`, m:'This address is not on any public list, so we describe it by what it does.'}),
  recv:(f,S,w,L)=>({n:`${S} received ${num(f.a)} ${f.tok} from ${L}.`, s:`${S} got ${num(f.a)} ${f.tok} from ${L}.`, m:f.unl?'This address is not on any public list, so we describe it by what it does.':'This sender has a public .skr name.'}),
  pay:(f,S)=>({n:`${S} paid ${num(f.a)} ${f.tok} to ${f.shop} with Solana Pay.`, s:`${S} paid ${f.shop} ${num(f.a)} ${f.tok}.`, m:'Solana Pay sends money straight to the shop, with no card company in between.'}),
  approve:(f,S,w)=>({n:`An unlisted app asked to spend ${w.you?'your':"this wallet's"} tokens. It was not approved, so nothing moved.`, s:`A strange app asked to move ${w.you?'your':'these'} tokens. Nothing moved.`, m:'Only approve requests from apps you recognize. SKR Passport never asks you to sign anything.'}),
  claim:(f,S)=>({n:`${S} claimed ${num(f.a)} SKR in staking rewards.`, s:`${S} collected ${num(f.a)} SKR in rewards.`, m:'These rewards came from SKR that was already staked.'}),
  unknown:(f,S)=>({n:`${S} used an app we don't recognize, and ${num(f.a)} SOL left the wallet. It looks like a game or collectible mint.`, s:`${S} used an unknown app and spent ${num(f.a)} SOL.`, m:"We can't match this app to a known name, so this is our best reading of what happened."}),
  buy:(f,S)=>({n:`${S} bought a collectible on Tensor for ${num(f.a)} SOL.`, s:`${S} bought a collectible for ${num(f.a)} SOL.`, m:'Tensor is a known marketplace for Solana collectibles.'}),
  flags:{approve:'unknown app asked for permission to spend tokens', unknown:'unrecognized app moved funds', reported:'the sender was reported by other users'}
 },
 es:{
  swap:(f,S,w)=>({n:`${w.you?'Cambiaste':S+' cambió'} ${num(f.a)} ${f.in} por ${num(f.b)} ${f.out} en ${APPS[f.app][0]}, con unos ${usd(f.fee)} de comisión.`, s:`${w.you?'Cambiaste':S+' cambió'} ${f.in} por ${f.out} en ${APPS[f.app][0]}. La comisión fue mínima.`, m:`Eso equivale a unos ${num(f.b/f.a)} ${f.out} por cada ${f.in}. ${APPS[f.app][0]} es una app de intercambio conocida en Solana.`}),
  stake:(f,S,w)=>({n:`${w.you?'Pusiste':S+' puso'} ${num(f.a,0)} SKR en staking. Ahora genera recompensas.`, s:`${w.you?'Guardaste':S+' guardó'} ${num(f.a,0)} SKR para ganar recompensas.`, m:'El staking se puede retirar más tarde. Las recompensas se suman con el tiempo.'}),
  send:(f,S,w,L)=>({n:`${w.you?'Enviaste':S+' envió'} ${num(f.a)} ${f.tok} a ${L}.`, s:`${w.you?'Enviaste':S+' envió'} ${num(f.a)} ${f.tok} a ${L}.`, m:'Esta dirección no aparece en ninguna lista pública, así que la describimos por lo que hace.'}),
  recv:(f,S,w,L)=>({n:`${w.you?'Recibiste':S+' recibió'} ${num(f.a)} ${f.tok} de ${L}.`, s:`${w.you?'Te llegaron':'Le llegaron a '+S} ${num(f.a)} ${f.tok} de ${L}.`, m:f.unl?'Esta dirección no aparece en ninguna lista pública, así que la describimos por lo que hace.':'Quien lo envió tiene un nombre .skr público.'}),
  pay:(f,S,w)=>({n:`${w.you?'Pagaste':S+' pagó'} ${num(f.a)} ${f.tok} a ${f.shop} con Solana Pay.`, s:`${w.you?'Pagaste':S+' pagó'} ${num(f.a)} ${f.tok} a ${f.shop}.`, m:'Solana Pay envía el dinero directo a la tienda, sin una compañía de tarjetas de por medio.'}),
  approve:(f,S,w)=>({n:`Una app no listada pidió permiso para gastar ${w.you?'tus tokens':'los tokens de esta billetera'}. No se aprobó, así que nada se movió.`, s:`Una app extraña pidió mover ${w.you?'tus':'estos'} tokens. Nada se movió.`, m:'Aprueba solo solicitudes de apps que reconozcas. SKR Passport nunca te pide firmar nada.'}),
  claim:(f,S,w)=>({n:`${w.you?'Cobraste':S+' cobró'} ${num(f.a)} SKR de recompensas de staking.`, s:`${w.you?'Recogiste':S+' recogió'} ${num(f.a)} SKR de recompensas.`, m:'Estas recompensas vienen de SKR que ya estaba en staking.'}),
  unknown:(f,S,w)=>({n:`${w.you?'Usaste':S+' usó'} una app que no reconocemos y salieron ${num(f.a)} SOL de la billetera. Parece la creación de un juego o coleccionable.`, s:`${w.you?'Usaste':S+' usó'} una app desconocida y ${w.you?'gastaste':'gastó'} ${num(f.a)} SOL.`, m:'No podemos asociar esta app a un nombre conocido, así que es nuestra mejor lectura de lo que pasó.'}),
  buy:(f,S,w)=>({n:`${w.you?'Compraste':S+' compró'} un coleccionable en Tensor por ${num(f.a)} SOL.`, s:`${w.you?'Compraste':S+' compró'} un coleccionable por ${num(f.a)} SOL.`, m:'Tensor es un mercado conocido de coleccionables en Solana.'}),
  flags:{approve:'una app desconocida pidió permiso para gastar tokens', unknown:'una app no reconocida movió fondos', reported:'otros usuarios reportaron a quien lo envió'}
 }
};
const ICONS_T = { send:'↗', recv:'↙' };
/* Sample datasets (facts only; words come from templates) */
let sigN=100; const tx=(type,f,h,conf='v',extra={})=>({type,f,h,conf,sig:fake(sigN++,88),...extra});
const DATA = {
 me:{you:true, who:'thomas.skr', key:'me', items:[
  tx('swap',{a:2,in:'SOL',b:310,out:'USDC',fee:.004,app:'jupiter'},2),
  tx('send',{a:40,tok:'USDC',to:'a1'},5),
  tx('approve',{},14,'g',{flag:'approve',sev:'risk'}),
  tx('stake',{a:5000,app:'skr'},20),
  tx('pay',{a:12,tok:'USDC',shop:'Seeker Coffee',app:'pay'},28),
  tx('recv',{a:25,tok:'USDC',from:'maya'},50),
  tx('unknown',{a:.01},75,'g',{flag:'unknown',sev:'caution'})]},
 maya:{you:false, who:'maya.skr', key:'maya', items:[
  tx('swap',{a:120,in:'USDC',b:.77,out:'SOL',fee:.003,app:'orca'},1),
  tx('recv',{a:500,tok:'USDC',from:'a2'},9),
  tx('buy',{a:1.4,app:'tensor'},30),
  tx('claim',{a:41.2,app:'skr'},52)]},
 whale:{you:false, who:null, key:'whale', items:[
  tx('stake',{a:12000000,app:'skr'},.5),
  tx('send',{a:250000,tok:'USDC',to:'a3'},3),
  tx('recv',{a:18000,tok:'USDC',from:'a4'},7,'g',{flag:'reported',sev:'risk'})]},
};
ADDR.whale={addr:fake(17,44)};
const SUM = {
 me:{en:'thomas.skr mostly trades on Jupiter, stakes SKR and pays at shops with Solana Pay. One risky request was blocked this week.', es:'thomas.skr sobre todo intercambia en Jupiter, hace staking de SKR y paga en tiendas con Solana Pay. Esta semana se bloqueó una solicitud riesgosa.'},
 maya:{en:'maya.skr is a .skr name on a wallet that mostly swaps, collects and earns SKR rewards. Active for about 14 months.', es:'maya.skr es un nombre .skr de una billetera que sobre todo intercambia, colecciona y gana recompensas en SKR. Activa desde hace unos 14 meses.'},
 whale:{en:'This wallet holds a large amount of SKR and moves big sums. It has no public name.', es:'Esta billetera tiene una gran cantidad de SKR y mueve sumas grandes. No tiene nombre público.'}
};
function explain(item, ds){
  const you=ds.you, f={...item.f}; let L='', Lobj=null;
  const ak=f.to||f.from; if(ak){ Lobj=addrLabel(ak,you); L=Lobj.unl?`<span class="addr" role="button" tabindex="0" data-addr="${ak}" aria-label="${Lobj.txt}. ${t('tapNick')}">${Lobj.nick?`<span class="nk">${Lobj.txt}</span>`:Lobj.txt}</span>`:`<b>${Lobj.txt}</b>`; f.unl=Lobj.unl; }
  const S = you ? (LANG==='es'?'':'You') : (ds.who || (LANG==='es'?'Esta billetera':'This wallet'));
  const out = TPL[LANG][item.type](f,S,{you},L);
  return out;
}
const plain = html => html.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
function appIcon(item){
  const k=item.f.app; if(k==='skr') return `<span class="appic" aria-hidden="true"><img src="logo.jpg" alt=""></span>`;
  if(k&&APPS[k]) return `<span class="appic" style="background:${APPS[k][2]}" aria-hidden="true">${APPS[k][1]}</span>`;
  if(item.type==='approve'||item.type==='unknown') return `<span class="appic unl" aria-hidden="true">?</span>`;
  if(item.type==='send'||item.type==='recv'){ const ak=item.f.to||item.f.from; return ADDR[ak].name?`<span class="appic" style="background:#00c9a7" aria-hidden="true">${ADDR[ak].name[0].toUpperCase()}</span>`:`<span class="appic unl" aria-hidden="true">${ICONS_T[item.type]}</span>`; }
  return `<span class="appic unl" aria-hidden="true">•</span>`;
}
const I_CHECK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M5 12l4 4L19 6"/></svg>';
const I_Q='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01"/></svg>';
const I_WARN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>';
const I_SPK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
function renderItems(ds){
  return ds.items.map((it,i)=>{
    const e=explain(it,ds); const main = LEVEL==='simple'?e.s:e.n; const more = LEVEL==='more'?`<span class="more">${e.m}</span>`:'';
    const flag = it.flag ? `<div class="flag ${it.sev==='caution'?'caution':''}" role="note">${I_WARN}<span>${it.sev==='caution'?t('caution'):t('risk')}: ${TPL[LANG].flags[it.flag]}</span></div>` : '';
    const conf = it.conf==='v' ? `<span class="conf v">${I_CHECK}${t('verified')}</span>` : `<span class="conf g">${I_Q}${t('guess')}</span>`;
    const speakText = plain(main+' '+(LEVEL==='more'?e.m:'')+' '+(it.flag?(it.sev==='caution'?t('caution'):t('risk'))+': '+TPL[LANG].flags[it.flag]:''));
    return `<article class="glass item" aria-label="${plain(main).replace(/"/g,'&quot;')}"><div class="top">${appIcon(it)}<p class="say">${main}${more}</p></div>${flag}
      <div class="meta2">${conf}<span>${ago(it.h)}</span></div>
      <div class="acts"><a class="act" href="https://solscan.io/tx/${it.sig}" target="_blank" rel="noopener" aria-label="${t('solscan')} (sample transaction)">${svg('ext')}${t('solscan')}</a>
      <button class="act speak" aria-pressed="false" data-say="${speakText.replace(/"/g,'&quot;')}">${I_SPK}<span>${t('read')}</span></button></div></article>`; }).join('');
}
function renderDataset(el, key, label, kind){
  const ds=DATA[key];
  el.innerHTML = (label?`<div class="rhead"><span class="muted" style="font-size:14px">${t('results')}</span><b>${label}</b><span class="tag">${kind}</span><span class="tag warn">${t('sample')}</span></div>`:'')+
   `<div class="glass summary">${SUM[key][LANG]}</div><p class="sub" style="margin:0 2px 10px;font-size:13.5px">${t('tapNick')}</p>`+renderItems(ds);
  bindItems(el);
}
function bindItems(el){
  el.querySelectorAll('.addr[data-addr]').forEach(b=>{ b.onclick=()=>openNick(b.dataset.addr); b.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); openNick(b.dataset.addr); } }; });
  el.querySelectorAll('.speak').forEach(b=>b.onclick=()=>speak(b));
}
let speaking=null;
function speak(b){
  if(!('speechSynthesis' in window)){ toast(t('noSpeech')); return; }
  speechSynthesis.cancel(); $$('.speak').forEach(x=>{x.setAttribute('aria-pressed','false');x.querySelector('span').textContent=t('read');});
  if(speaking===b){ speaking=null; return; }
  const u=new SpeechSynthesisUtterance(b.dataset.say); u.lang=LANG==='es'?'es-ES':'en-US'; u.rate=.95;
  u.onend=u.onerror=()=>{ b.setAttribute('aria-pressed','false'); b.querySelector('span').textContent=t('read'); speaking=null; };
  speaking=b; b.setAttribute('aria-pressed','true'); b.querySelector('span').textContent=t('stop'); speechSynthesis.speak(u);
}
/* search */
const SAMPLES=[['maya.skr','name','maya.skr'],[ADDR.whale.addr,'wallet',ADDR.whale.addr.slice(0,4)+'…'+ADDR.whale.addr.slice(-4)],[DATA.me.items[0].sig,'tx',DATA.me.items[0].sig.slice(0,4)+'…'+DATA.me.items[0].sig.slice(-4)]];
let lastQuery=null;
function runSearch(q){
  q=(q||'').trim(); if(!q) return; lastQuery=q; $('#q').value=q; const el=$('#results');
  const short=s=>s.length>16?s.slice(0,6)+'…'+s.slice(-6):s;
  if(/\.skr$/i.test(q)){ const nm=q.toLowerCase(); if(nm==='maya.skr'){ renderDataset(el,'maya',nm,t('name')); } else if(nm==='thomas.skr'){ renderDataset(el,'me',nm,t('name')); } else el.innerHTML=`<div class="glass empty">${STR[LANG].noMatch(q)}</div>`; }
  else if(q===ADDR.whale.addr){ renderDataset(el,'whale',short(q),t('wallet')); }
  else if(q===DATA.me.items[0].sig){ const ds={...DATA.me, items:[DATA.me.items[0]]}; DATA._tx=ds; SUM._tx={en:'One swap on Jupiter. It went through.',es:'Un intercambio en Jupiter. Se completó.'}; renderDataset(el,'_tx',short(q),t('tx')); }
  else el.innerHTML=`<div class="glass empty">${STR[LANG].noMatch(q.length>40?short(q):q)}</div>`;
}
$('#searchForm').onsubmit=e=>{ e.preventDefault(); runSearch($('#q').value); $('#q').blur(); };
$('#q').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); $('#searchForm').requestSubmit(); } });
function renderSamples(){ $('#samples').innerHTML=SAMPLES.map((s,i)=>`<button class="chip" data-i="${i}"><small>${t(s[1])}</small>${s[2]}</button>`).join(''); $$('#samples .chip').forEach(b=>b.onclick=()=>runSearch(SAMPLES[+b.dataset.i][0])); }
/* nicknames */
let nickKey=null;
function openNick(key){ nickKey=key; const a=ADDR[key]; $('#nickWhat').textContent=addrLabel(key,true).txt.replace(/^“.*” \(.*\)$/,'')||a.addr.slice(0,6)+'…';
  $('#nickWhat').textContent=`${a.addr.slice(0,6)}…${a.addr.slice(-6)}`; $('#nickIn').value=NICK[a.addr]||''; $('#scrim').classList.add('show'); $('#nick').classList.add('show'); setTimeout(()=>$('#nickIn').focus(),300); }
function closeNick(){ $('#nick').classList.remove('show'); $('#scrim').classList.remove('show'); }
function saveNick(del){ const a=ADDR[nickKey].addr, v=$('#nickIn').value.trim(); if(del||!v) delete NICK[a]; else NICK[a]=v; localStorage.setItem(NICK_LS,JSON.stringify(NICK)); closeNick(); rerender(); toast(del||!v?t('nickRemoved'):t('nickSaved')); }
$('#nickSave').onclick=()=>saveNick(false); $('#nickDel').onclick=()=>saveNick(true);
$('#nickIn').addEventListener('keydown',e=>{ if(e.key==='Enter') saveNick(false); });
/* language + level */
function applyLang(){
  document.documentElement.lang=LANG; $$('[data-t]').forEach(el=>{ const v=STR[LANG][el.dataset.t]; if(typeof v==='string') el.textContent=v; });
  $('#q').placeholder=t('ph'); $('#q').setAttribute('aria-label',t('ph'));
  $$('#langs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===LANG));
  const f={a:2,in:'SOL',b:310,out:'USDC',fee:.004,app:'jupiter'}; const keep=LANG;
  const pair=['en','es'].map(g=>{ LANG=g; const s=TPL[g].swap(f,g==='es'?'':'You',{you:true}).n; return `<div><span>${g.toUpperCase()}</span>${s}</div>`; }).join(''); LANG=keep;
  $('#langnote').innerHTML=`<b>${t('langTitle')}</b>${t('langBody')}<div class="pair">${pair}</div>`;
  renderSamples(); rerender();
}
function rerender(){ if(lastQuery) runSearch(lastQuery); renderDataset($('#ownScan'),'me',null,null); }
$$('#langs button').forEach(b=>b.onclick=()=>{ LANG=b.dataset.g; applyLang(); });
$$('#levels button').forEach(b=>b.onclick=()=>{ LEVEL = LEVEL===b.dataset.l ? 'normal' : b.dataset.l; $$('#levels button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.l===LEVEL)); rerender(); });

/* ---------- THREE: 3D card ---------- */
let gl=true, renderer;
try{ renderer=new THREE.WebGLRenderer({antialias:true,alpha:true}); }catch(e){ gl=false; $('#nogl').style.display='grid'; }
const frontC=document.createElement('canvas'), backC=document.createElement('canvas'); [frontC,backC].forEach(c=>{c.width=W;c.height=H;});
const fctx=frontC.getContext('2d'), bctx=backC.getContext('2d');
let scene,camera,card,frontTex,backTex,edgeMat,sheenMats=[],fx=[];
const CW=1.6,CH=1.0;
if(gl){
  renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
  const el=renderer.domElement; el.setAttribute('tabindex','0'); el.setAttribute('role','img'); el.setAttribute('aria-label','Your 3D passport card. Press Enter to flip, arrow keys to spin.');
  scene=new THREE.Scene(); const pm=new THREE.PMREMGenerator(renderer); scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
  camera=new THREE.PerspectiveCamera(32,1,.1,50); camera.position.set(0,0,3.6);
  const key=new THREE.DirectionalLight(0xffffff,1.4); key.position.set(2,3,4); scene.add(key); scene.add(new THREE.AmbientLight(0xffffff,.25));
  frontTex=new THREE.CanvasTexture(frontC); backTex=new THREE.CanvasTexture(backC); [frontTex,backTex].forEach(t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;});
  card=new THREE.Group(); scene.add(card);
  const shape=new THREE.Shape(), r=.07, w=CW/2, hh=CH/2;
  shape.moveTo(-w+r,-hh); shape.lineTo(w-r,-hh); shape.quadraticCurveTo(w,-hh,w,-hh+r); shape.lineTo(w,hh-r); shape.quadraticCurveTo(w,hh,w-r,hh); shape.lineTo(-w+r,hh); shape.quadraticCurveTo(-w,hh,-w,hh-r); shape.lineTo(-w,-hh+r); shape.quadraticCurveTo(-w,-hh,-w+r,-hh);
  const eg=new THREE.ExtrudeGeometry(shape,{depth:.022,bevelEnabled:false,curveSegments:10}); eg.translate(0,0,-.011);
  edgeMat=new THREE.MeshStandardMaterial({color:accent(),metalness:.9,roughness:.25}); card.add(new THREE.Mesh(eg,edgeMat));
  const pg=new THREE.PlaneGeometry(CW,CH);
  const mk=(tex,z,ry)=>{ const m=new THREE.Mesh(pg,new THREE.MeshPhysicalMaterial({map:tex,transparent:true,alphaTest:.5,roughness:.38,metalness:.2,clearcoat:1,clearcoatRoughness:.15})); m.position.z=z; m.rotation.y=ry; card.add(m);
    const sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uShift:{value:0},uColor:{value:new THREE.Color(1,1,1)}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform float uShift;uniform vec3 uColor;varying vec2 vUv;float sd(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}void main(){vec2 p=(vUv-.5)*vec2(1.6,1.);if(sd(p,vec2(.8,.5),.07)>0.)discard;float t=(vUv.x*.8+vUv.y*.6)-uShift;float b=exp(-pow(t*5.,2.))*.26+exp(-pow((t-.22)*13.,2.))*.13;vec3 c=mix(uColor,vec3(1.),.6);gl_FragColor=vec4(c*b,b);}'});
    const s=new THREE.Mesh(pg,sm); s.position.z=z+(z>0?.001:-.001); s.rotation.y=ry; card.add(s); sheenMats.push(sm); };
  mk(frontTex,.0115,0); mk(backTex,-.0115,Math.PI);
}
function redraw(){ window.dispatchEvent(new CustomEvent('pp-name',{detail:sampleMode?'Your Name':'Thomas Cash'})); drawFront(fctx); drawBack(bctx); if(gl){frontTex.needsUpdate=true;backTex.needsUpdate=true;edgeMat.color.set(accent());sheenMats.forEach(m=>m.uniforms.uColor.value.set(accent()));} }

let rotY=0, velY=0, rotX=0, target=0, dragging=false, settling=true, pulse=0;
const nearestFace=v=>Math.round(v/Math.PI)*Math.PI;
const isBack=()=>Math.abs(Math.round(rotY/Math.PI))%2===1;
function flip(){ target=nearestFace(rotY)+Math.PI; settling=true; velY=0; }
function showFace(back){ const f=nearestFace(rotY); target=(isBack()===back)?f:f+Math.PI; settling=true; }
if(gl){ const el=renderer.domElement; let sx,sy,lx,t0,moved;
  el.addEventListener('pointerdown',e=>{ dragging=true; settling=false; sx=lx=e.clientX; sy=e.clientY; t0=performance.now(); moved=0; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove',e=>{ if(!dragging)return; const dx=e.clientX-lx; lx=e.clientX; rotY+=dx*.012; velY=dx*.012; rotX=THREE.MathUtils.clamp((e.clientY-sy)*.004,-.45,.45); moved=Math.max(moved,Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)); });
  const up=()=>{ if(!dragging)return; dragging=false; if(moved<8&&performance.now()-t0<350) flip(); else settling='inertia'; };
  el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up);
  el.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){e.preventDefault();flip();} if(e.key==='ArrowLeft'){target=nearestFace(rotY)-Math.PI;settling=true;} if(e.key==='ArrowRight'){target=nearestFace(rotY)+Math.PI;settling=true;} });
}
let stageEl=null;
function mountCard(id){ if(!gl)return; stageEl=$(id); stageEl.prepend(renderer.domElement); resize(); }
function resize(){ if(!gl||!stageEl)return; const w=stageEl.clientWidth,h=stageEl.clientHeight; if(!w)return; renderer.setSize(w,h,false); camera.aspect=w/h;
  const tf=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)); camera.position.z=Math.max((CW+.3)/2/tf/camera.aspect,(CH+.45)/2/tf); camera.updateProjectionMatrix(); }
addEventListener('resize',()=>{resize();sizeShelf();});

function particles(origin,color,n=60){
  const g=new THREE.BufferGeometry(), pos=new Float32Array(n*3), vel=[]; for(let i=0;i<n;i++){pos.set([origin.x,origin.y,origin.z],i*3); const a=Math.random()*6.28,s=.6+Math.random()*1.4; vel.push(new THREE.Vector3(Math.cos(a)*s,Math.sin(a)*s,(Math.random()-.2)*1.2));}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3)); const m=new THREE.PointsMaterial({color,size:.035,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}); const p=new THREE.Points(g,m); scene.add(p);
  fx.push({t:0,dur:1.2,up:(dt,k)=>{ for(let i=0;i<n;i++){ pos[i*3]+=vel[i].x*dt; pos[i*3+1]+=vel[i].y*dt-k*dt*.6; pos[i*3+2]+=vel[i].z*dt; } g.attributes.position.needsUpdate=true; m.opacity=1-k; },end:()=>{scene.remove(p);g.dispose();m.dispose();}});
}
function stampDrop(onImpact){
  if(!gl||reduce){ onImpact(); return; }
  const col=new THREE.Color(accent()); const st=new THREE.Group(); const mat=new THREE.MeshStandardMaterial({color:0x2a2d2c,metalness:.8,roughness:.3});
  const handle=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,.28,24),mat); handle.rotation.x=Math.PI/2; handle.position.z=.2; st.add(handle);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.11,24,16),mat); knob.position.z=.36; st.add(knob);
  const foot=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.06,40),new THREE.MeshStandardMaterial({color:col,metalness:.4,roughness:.35,emissive:col,emissiveIntensity:.3})); foot.rotation.x=Math.PI/2; foot.position.z=.03; st.add(foot);
  card.add(st); st.position.set(.38,-.12,1.6); let hit=false;
  fx.push({t:0,dur:1.25,up:(dt,k)=>{
      st.position.z = k<.45 ? THREE.MathUtils.lerp(1.6,.012,(k/.45)**2) : k<.7 ? .012 : THREE.MathUtils.lerp(.012,1.8,((k-.7)/.3)**1.5);
      st.rotation.z=(1-Math.min(k/.45,1))*1.2; st.scale.setScalar(k>.85?Math.max(.01,1-(k-.85)/.15):1);
      if(!hit&&k>=.45){ hit=true; pulse=1; onImpact();
        const ring=new THREE.Mesh(new THREE.RingGeometry(.18,.22,48),new THREE.MeshBasicMaterial({color:col,transparent:true,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));
        ring.position.set(.38,-.12,.02); card.add(ring);
        fx.push({t:0,dur:.7,up:(d,kk)=>{ring.scale.setScalar(1+kk*3);ring.material.opacity=1-kk;},end:()=>card.remove(ring)});
        particles(card.localToWorld(new THREE.Vector3(.38,-.12,.05)),col); } },end:()=>card.remove(st)});
}
function makeTrophy(kind,col){
  const g=new THREE.Group(); const silver=new THREE.MeshStandardMaterial({color:0xe8e8e8,metalness:1,roughness:.18}); const acc=new THREE.MeshStandardMaterial({color:col,metalness:.7,roughness:.25,emissive:col,emissiveIntensity:.15});
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.16,.19,.08,32),new THREE.MeshStandardMaterial({color:0x1b1e1d,metalness:.6,roughness:.4})); base.position.y=-.3; g.add(base);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.175,.008,8,48),acc); ring.rotation.x=Math.PI/2; ring.position.y=-.26; g.add(ring);
  if(kind==='cup'){ const pts=[[0,-.26],[.05,-.26],[.05,-.2],[.025,-.12],[.025,-.04],[.1,0],[.15,.08],[.17,.22],[.165,.24],[0,.24]].map(p=>new THREE.Vector2(p[0],p[1])); g.add(new THREE.Mesh(new THREE.LatheGeometry(pts,40),silver));
    [-1,1].forEach(s=>{const h=new THREE.Mesh(new THREE.TorusGeometry(.06,.014,10,24,Math.PI),acc); h.position.set(s*.17,.13,0); h.rotation.z=s>0?-Math.PI/2:Math.PI/2; g.add(h);}); }
  if(kind==='swap'){ const a=new THREE.Mesh(new THREE.TorusGeometry(.11,.03,16,48),silver); a.position.set(-.05,0,0); const b=new THREE.Mesh(new THREE.TorusGeometry(.11,.03,16,48),acc); b.position.set(.05,0,0); b.rotation.y=Math.PI/2; g.add(a,b); }
  if(kind==='coin'){ const c2=document.createElement('canvas'); c2.width=c2.height=256; c2.getContext('2d').drawImage(logo,0,0,256,256); const t=new THREE.CanvasTexture(c2); t.colorSpace=THREE.SRGBColorSpace;
    const fm=new THREE.MeshStandardMaterial({map:t,metalness:.4,roughness:.3}); const c=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.04,48),[silver,fm,fm]); c.rotation.x=Math.PI/2; c.position.y=-.02; g.add(c); }
  if(kind==='gem'){ const m=new THREE.Mesh(new THREE.OctahedronGeometry(.17,0),new THREE.MeshStandardMaterial({color:'#ff8a5b',metalness:.2,roughness:.1,emissive:'#ff5a2a',emissiveIntensity:.35,flatShading:true})); m.scale.y=1.35; m.position.y=-.02; g.add(m); }
  return g;
}
function trophyReveal(kind,label){
  if(!gl){ toast('Trophy earned: '+label); return; }
  const tr=makeTrophy(kind,new THREE.Color(accent())); tr.scale.setScalar(.01); scene.add(tr);
  const halo=new THREE.Mesh(new THREE.CircleGeometry(.6,48),new THREE.MeshBasicMaterial({color:accent(),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false})); halo.position.set(0,.05,.45); scene.add(halo);
  let burst=false;
  fx.push({t:0,dur:reduce?1.2:3.2,up:(dt,k)=>{ const e=k<.3?1-(1-k/.3)**3:1; tr.scale.setScalar(.01+e*1.5*(k>.85?1-(k-.85)/.15:1)); tr.position.set(0,THREE.MathUtils.lerp(-.8,.05,e),.7); tr.rotation.y+=dt*(k<.3?14:3);
      halo.material.opacity=(k<.3?k/.3:k>.8?(1-k)/.2:1)*.35;
      if(!burst&&k>.28){burst=true;particles(new THREE.Vector3(0,.05,.7),new THREE.Color(accent()),90);particles(new THREE.Vector3(0,.05,.7),new THREE.Color('#ffffff'),40);} },
    end:()=>{scene.remove(tr);scene.remove(halo);}});
}

/* ---------- Trophy shelf (second small renderer) ---------- */
const TRO=[['cup','Finished tutorial','Earned for completing the 5-step walkthrough.'],['swap','First swap','Your first token swap, explained in plain English.'],['coin','SKR holder','Held SKR in your connected wallet.'],['gem','First search','Explained your first wallet with SeekerScan.']];
let tro=null;
function initShelf(){
  if(!gl||tro)return; const el=$('#shelf'); const r2=new THREE.WebGLRenderer({antialias:true,alpha:true}); r2.setPixelRatio(Math.min(devicePixelRatio,2)); r2.outputColorSpace=THREE.SRGBColorSpace; r2.toneMapping=THREE.ACESFilmicToneMapping;
  r2.domElement.setAttribute('role','img'); r2.domElement.setAttribute('aria-label','Trophy shelf with 4 earned trophies'); el.appendChild(r2.domElement);
  const sc=new THREE.Scene(); const pm=new THREE.PMREMGenerator(r2); sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
  const cam=new THREE.PerspectiveCamera(30,1,.1,20); cam.position.set(0,.3,3.4); cam.lookAt(0,-.08,0);
  sc.add(new THREE.AmbientLight(0xffffff,.4)); const dl=new THREE.DirectionalLight(0xffffff,1.3); dl.position.set(1,2,3); sc.add(dl);
  const shelf=new THREE.Mesh(new THREE.BoxGeometry(2.7,.05,.5),new THREE.MeshStandardMaterial({color:0x202322,metalness:.7,roughness:.35})); shelf.position.y=-.37; sc.add(shelf);
  const glow=new THREE.Mesh(new THREE.BoxGeometry(2.7,.008,.01),new THREE.MeshBasicMaterial({color:accent()})); glow.position.set(0,-.345,.25); sc.add(glow);
  const items=TRO.map((t,i)=>{ const m=makeTrophy(t[0],new THREE.Color(accent())); m.position.x=-.99+i*.66; sc.add(m); return m; });
  tro={r2,sc,cam,items,sel:0,spin:0,glow,el};
  $('#troLabels').innerHTML=TRO.map((t,i)=>`<button aria-pressed="false" data-i="${i}">${t[1]}</button>`).join('');
  $$('#troLabels button').forEach(b=>b.onclick=()=>selTro(+b.dataset.i));
  let lx=null,sx=0; const rc=new THREE.Raycaster(); const c=r2.domElement;
  c.addEventListener('pointerdown',e=>{lx=sx=e.clientX;c.setPointerCapture(e.pointerId);});
  c.addEventListener('pointermove',e=>{ if(lx==null)return; tro.spin+=(e.clientX-lx)*.02; lx=e.clientX; });
  c.addEventListener('pointerup',e=>{ if(Math.abs(e.clientX-sx)<6){ const b=c.getBoundingClientRect(); rc.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),cam);
      const hit=rc.intersectObjects(items,true)[0]; if(hit){ let o=hit.object; while(!items.includes(o))o=o.parent; selTro(items.indexOf(o)); } } lx=null; });
  sizeShelf(); selTro(0);
}
function selTro(i){ tro.sel=i; $$('#troLabels button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i)); $('#troDesc').textContent=TRO[i][2]; }
function sizeShelf(){ if(!tro)return; const w=tro.el.clientWidth,h=tro.el.clientHeight; if(!w)return; tro.r2.setSize(w,h,false); tro.cam.aspect=w/h; tro.cam.position.z=Math.max(3.2,1.5/Math.tan(THREE.MathUtils.degToRad(15))/tro.cam.aspect); tro.cam.updateProjectionMatrix(); }

/* ---------- Loop ---------- */
let tab='scan', last=performance.now(), T=0, tutOpen=false;
function loop(now){
  requestAnimationFrame(loop); const dt=Math.min((now-last)/1000,.05); last=now; T+=dt;
  if(!gl||document.hidden||tab!=='pass')return;
  if(settling==='inertia'){ rotY+=velY; velY*=.93; if(Math.abs(velY)<.004){ target=nearestFace(rotY); settling=true; } }
  else if(settling===true){ rotY+=(target-rotY)*(reduce?1:.12); }
  if(!dragging) rotX+=(0-rotX)*.1;
  pulse*=.9; const idle=reduce?0:1;
  card.rotation.set(rotX+Math.sin(T*.8)*.04*idle, rotY+Math.sin(T*.5)*.06*idle, Math.sin(T*.6)*.015*idle);
  card.position.y=Math.sin(T*1.1)*.025*idle; card.scale.setScalar(1-pulse*.05);
  sheenMats.forEach(m=>m.uniforms.uShift.value=.65+Math.sin(card.rotation.y)*.6+card.rotation.x*.8+Math.sin(T*.35)*.15);
  for(let i=fx.length-1;i>=0;i--){ const f=fx[i]; f.t+=dt; const k=Math.min(f.t/f.dur,1); f.up(dt,k); if(k>=1){ f.end(); fx.splice(i,1);} }
  renderer.render(scene,camera);
  if(tro){ tro.items.forEach((m,i)=>{ m.rotation.y=(reduce?0:T*.6)+i+tro.spin; const s=i===tro.sel?1.15:.9; m.scale.setScalar(m.scale.x+(s-m.scale.x)*.15); m.position.y=i===tro.sel?Math.sin(T*2)*.03+.03:0; }); tro.glow.material.color.set(accent()); tro.r2.render(tro.sc,tro.cam); }
}

/* ---------- Tabs ---------- */
function go(tb){ tab=tb; $$('nav.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===tb)); $$('.view').forEach(v=>v.classList.toggle('active',v.id==='v-'+tb)); $('#main').scrollTop=0;
  if(tb==='scan') replayFlips($('#v-scan'));
  if(tb==='pass'){ mountCard('#passStage'); initShelf(); requestAnimationFrame(()=>{resize();sizeShelf();}); } }
$$('nav.tabs button').forEach(b=>b.onclick=()=>{ if(tutOpen) endTut(false); go(b.dataset.tab); });
$$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
$('#flipBtn').onclick=flip;

/* ---------- Edit card sheet ---------- */
function avatarCanvas(i){ const c=document.createElement('canvas'); c.width=c.height=116; drawAvatar(c.getContext('2d'),i,58,58,58,false); return c; }
function renderSheet(){
  const av=$('#avatars'); av.innerHTML='';
  [0,1,2].concat(uploadImg?[3]:[]).forEach(i=>{ const b=document.createElement('button'); b.className='av'; b.setAttribute('role','radio'); b.setAttribute('aria-checked',S.avatar===i); b.setAttribute('aria-label',['SKR logo','Sunset initials','Ocean initials','Your photo'][i]); b.appendChild(avatarCanvas(i)); b.onclick=()=>{S.avatar=i;save();redraw();renderSheet();}; av.appendChild(b); });
  const up=document.createElement('label'); up.className='av up'; up.innerHTML='<span style="font-size:20px;line-height:1">+</span>Photo<input type="file" accept="image/*" class="sr" aria-label="Upload a profile photo">';
  up.querySelector('input').onchange=e=>{ const f=e.target.files[0]; if(!f)return; const img=new Image(); img.onload=()=>{uploadImg=img;S.avatar=3;redraw();renderSheet();}; img.src=URL.createObjectURL(f); }; av.appendChild(up);
  $('#swatches').innerHTML=COLORS.map((c,i)=>`<button class="sw" role="radio" aria-checked="${S.color===i}" aria-label="${c[0]}" data-i="${i}"><span style="background:${c[1]}"></span></button>`).join('');
  $$('#swatches .sw').forEach(b=>b.onclick=()=>{S.color=+b.dataset.i;save();applyAccent();redraw();renderSheet();});
  const bd=$('#badges'); bd.innerHTML=''; BADGES.forEach((b,i)=>{ const btn=document.createElement('button'); btn.className='opt'; btn.setAttribute('role','radio'); btn.setAttribute('aria-checked',S.badge===i);
    const c=document.createElement('canvas'); c.width=c.height=92; drawBadge(c.getContext('2d'),i,46,46,40,accent()); btn.append(c,b[0]); btn.onclick=()=>{S.badge=i;save();redraw();renderSheet();}; bd.appendChild(btn); });
}
function openSheet(){ renderSheet(); $('#scrim').classList.add('show'); $('#sheet').classList.add('show'); showFace(false); $('#sheetDone').focus(); }
function closeSheet(){ $('#scrim').classList.remove('show'); $('#sheet').classList.remove('show'); toast('Card updated.'); }
$('#editBtn').onclick=openSheet; $('#sheetDone').onclick=closeSheet;
$('#scrim').onclick=()=>{ if($('#nick').classList.contains('show')) closeNick(); else closeSheet(); };
document.addEventListener('keydown',e=>{ if(e.key!=='Escape')return; if($('#nick').classList.contains('show')) closeNick(); else if($('#sheet').classList.contains('show')) closeSheet(); });

/* ---------- Tutorial ---------- */
let step=0;
const STEPS=[
 ()=>({tab:'pass',t:'Meet your SKR Passport',p:'Part business card, part passport. This is a sample card: drag it to spin, or tap to flip it.',a:'Create your passport'}),
 ()=>({tab:'scan',t:'Search a .skr name',p:'SeekerScan explains any wallet in plain words. Try a sample:',html:`<button class="tsearch" id="tq" style="width:100%"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span>Search <b style="color:#fff">maya.skr</b></span></button>`}),
 ()=>({tab:'scan',t:'Plain words, no raw data',p:'One clear sentence per action, with a confidence label, a Solscan link and Read aloud.',html:`<div class="tquote">${(()=>{const d=DATA.maya;return plain(explain(d.items[0],d).n);})()}</div>`,a:'Next'}),
 ()=>({tab:'scan',t:'Connect your wallet',p:'Read-only. We never ask you to sign anything. (This step is a mock in the preview.)',html:`<div class="wallets">${[['Seed Vault','Built into your Seeker'],['Phantom','Mobile Wallet Adapter'],['Solflare','Mobile Wallet Adapter']].map(w=>`<button class="wallet"><span class="lic">${svg('wallet')}</span><span>${w[0]}<small>${w[1]}</small></span></button>`).join('')}</div>`}),
 ()=>({tab:'pass',t:'Your passport is ready',p:'<b>Finished tutorial</b> is your first trophy. Your own SeekerScan page is right below your card.',a:'Open my passport'})];
function renderTut(){
  const s=STEPS[step](); if(tab!==s.tab) go(s.tab);
  $('#tdots').innerHTML=STEPS.map((_,i)=>`<i class="${i<=step?'on':''}"></i>`).join('');
  $('#tbody').innerHTML=`<h3 class="display" id="tutT">${s.t}</h3><p>${s.p}</p>${s.html||''}${s.a?`<button class="btn" id="tnext">${s.a}</button>`:''}`;
  $('#tskip').style.visibility=step===4?'hidden':'visible';
  if(s.a) $('#tnext').onclick=nextStep;
  if(step===1) $('#tq').onclick=()=>{ runSearch('maya.skr'); setTimeout(nextStep,350); };
  if(step===3) $$('.wallet').forEach(b=>b.onclick=()=>{ $$('.wallet').forEach(x=>x.disabled=true); b.insertAdjacentHTML('beforeend','<span class="spin" role="status" aria-label="Connecting"></span>');
    setTimeout(()=>{ b.querySelector('.spin').remove(); b.insertAdjacentHTML('beforeend','<span class="mono" style="margin-left:auto;color:var(--accent);font-size:12px">7xKX…9fQa ✓</span>'); sampleMode=false; redraw(); setTimeout(nextStep,700); },1100); });
  if(step===4){ sampleMode=false; redraw(); showFace(false); setTimeout(()=>stampDrop(()=>{}),300); setTimeout(()=>trophyReveal('cup','Finished tutorial'),1500); }
}
function nextStep(){ if(step===4){ endTut(true); return; } step++; renderTut(); }
function openTut(at=0){ tutOpen=true; step=at; sampleMode=at<3; redraw(); $('#tut').classList.add('show'); renderTut(); }
function endTut(toPass){ tutOpen=false; sampleMode=false; S.tutorialDone=true; save(); redraw(); $('#tut').classList.remove('show'); if(toPass){ go('pass'); toast('Welcome to your passport.'); } }
$('#tskip').onclick=()=>endTut(false);
$('#replay').onclick=()=>openTut(0);
$('#reset').onclick=()=>{ localStorage.removeItem(LS); localStorage.removeItem(NICK_LS); location.href=location.pathname; };

/* ---------- Boot ---------- */
applyAccent(); redraw(); renderStamps(); applyLang(); requestAnimationFrame(loop);
const qt=Q.get('tab'); if(qt) go(qt);
if(Q.get('q')) runSearch(Q.get('q')==='sample'?'maya.skr':Q.get('q'));
if(Q.has('tutorial')) openTut(+Q.get('tutorial')||0); else if(!S.tutorialDone && !qt && !Q.get('q')) openTut(0);
if(Q.has('angle')){ rotY=target=+Q.get('angle'); }
if(Q.has('scroll')) setTimeout(()=>{ const el=$(Q.get('scroll')); if(el) $('#main').scrollTop=el.offsetTop-70; },300);
