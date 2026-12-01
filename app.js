import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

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
await Promise.race([Promise.all([new Promise(r=>{logo.onload=r;logo.onerror=r}), document.fonts.load('italic 800 60px Syne'), document.fonts.load('600 30px Outfit'), document.fonts.load('500 20px "JetBrains Mono"')]), new Promise(r=>setTimeout(r,3500))]);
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
    ctx.fillStyle='#fff'; ctx.font=`italic 800 ${r*.8}px Syne`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('TC',x,y+r*.04); }
  ctx.restore();
}
function hex(ctx,x,y,r){ ctx.beginPath(); for(let k=0;k<6;k++){const a=Math.PI/3*k-Math.PI/2; ctx.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));} ctx.closePath(); }
function drawBadge(ctx,i,x,y,r,col){
  const g=ctx.createLinearGradient(x-r,y-r,x+r,y+r); g.addColorStop(0,col); g.addColorStop(1,'#0c0f0e');
  hex(ctx,x,y,r); ctx.fillStyle=g; ctx.fill(); ctx.lineWidth=r*.08; ctx.strokeStyle='#e8e8e8'; ctx.stroke();
  hex(ctx,x,y,r*.78); ctx.lineWidth=r*.03; ctx.strokeStyle='rgba(255,255,255,.4)'; ctx.stroke();
  ctx.fillStyle='#fff'; ctx.font=`italic 800 ${BADGES[i][1].length>1?r*.62:r*.8}px Syne`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(BADGES[i][1],x,y+r*.05);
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
  ctx.drawImage(logo,46,40,64,64); ctx.fillStyle='#e8e8e8'; ctx.font='italic 800 30px Syne'; ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillText('SKR PASSPORT',122,70);
  ctx.font='500 17px "JetBrains Mono"'; ctx.fillStyle='#9a9a9a'; ctx.fillText(sm?'SAMPLE CARD':'READ-ONLY · SOLANA SEEKER',124,100);
  drawBadge(ctx,S.badge,W-118,118,66,a); ctx.font='700 19px Outfit'; ctx.fillStyle='#cfcfcf'; ctx.textAlign='center'; ctx.fillText(BADGES[S.badge][0].toUpperCase(),W-118,212);
  ctx.beginPath(); ctx.arc(190,370,124,0,7); ctx.fillStyle=a; ctx.shadowColor=a; ctx.shadowBlur=30; ctx.fill(); ctx.shadowBlur=0;
  drawAvatar(ctx,S.avatar,190,370,114,sm);
  ctx.textAlign='left'; ctx.fillStyle='#f4f4f4'; { const nm=sm?'Your Name':'Thomas Cash'; let fs=64; do{ ctx.font=`italic 800 ${fs}px Syne`; fs-=2; }while(ctx.measureText(nm).width>W-350-56&&fs>30); ctx.fillText(nm,350,322); }
  ctx.font='600 38px Outfit'; ctx.fillStyle=a; ctx.fillText(sm?'you.skr':'thomas.skr',352,386);
  ctx.font='500 29px Outfit'; ctx.fillStyle='#b9b9b9'; ctx.fillText(sm?'Your one-line title':'Builder at Builder Labs',352,436);
  const chips = sm?['SEEKER READY']:['SEEKER VERIFIED','4 TROPHIES','STREAK '+S.streak];
  let x=352; ctx.font='700 18px Outfit'; chips.forEach(c=>{ const w=ctx.measureText(c).width+30; rr(ctx,x,482,w,40,20); ctx.fillStyle='rgba(255,255,255,.07)'; ctx.fill(); ctx.strokeStyle=a+'88'; ctx.lineWidth=2; ctx.stroke(); ctx.fillStyle='#e8e8e8'; ctx.fillText(c,x+15,503); x+=w+10; });
  ctx.font='500 19px "JetBrains Mono"'; ctx.fillStyle='#7d7d7d'; ctx.fillText(sm?'No. SKR-000000':'No. SKR-000812  ·  SINCE 2026',54,592);
  ctx.strokeStyle=a+'99'; ctx.lineWidth=3; for(let k=1;k<4;k++){ ctx.beginPath(); ctx.arc(W-80,H-80,k*12,-.9,.9); ctx.stroke(); }
}
const STAMPS=[['Seeker','Verified','MAR 2026','#00c9a7',-.18],['First','Swap','APR 2026','#9b7bff',.12],['SKR','Holder','APR 2026','#ffb547',-.05],['Streak','7 Days','NOV 2026','#ff6b6b',.2]];
function drawStampInk(ctx,x,y,r,t1,t2,d,col,rot){
  ctx.save(); ctx.translate(x,y); ctx.rotate(rot); ctx.globalAlpha=.88; ctx.strokeStyle=col; ctx.fillStyle=col;
  ctx.lineWidth=5; ctx.beginPath(); ctx.arc(0,0,r,0,7); ctx.stroke(); ctx.lineWidth=2; ctx.beginPath(); ctx.arc(0,0,r-10,0,7); ctx.stroke();
  ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font=`800 ${r*.26}px Outfit`; ctx.fillText(t1.toUpperCase(),0,-r*.2); ctx.fillText(t2.toUpperCase(),0,r*.12);
  ctx.font=`500 ${r*.16}px "JetBrains Mono"`; ctx.fillText(d,0,r*.45); ctx.restore();
}
function drawBack(ctx){
  cardBase(ctx); const a=accent();
  ctx.fillStyle='rgba(255,255,255,.05)'; ctx.fillRect(18,40,W-36,86);
  ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.font='italic 800 34px Syne'; ctx.fillStyle='#e8e8e8'; ctx.fillText('PASSPORT',50,84);
  ctx.font='500 17px "JetBrains Mono"'; ctx.fillStyle='#9a9a9a'; ctx.fillText('TYPE P · ISSUER SKR',292,86);
  ctx.textAlign='right'; ctx.font='600 26px Outfit'; ctx.fillStyle=a; ctx.fillText(sampleMode?'you.skr':'thomas.skr',W-50,84);
  const list = STAMPS.concat(extraStamps);
  list.slice(0,6).forEach((s,i)=>{ const col=i%3, row=Math.floor(i/3); drawStampInk(ctx,170+col*290+(row?140:0),250+row*135,72,s[0],s[1],s[2],s[3],s[4]); });
  ctx.textAlign='left'; ctx.font='600 20px Outfit'; ctx.fillStyle='#bdbdbd'; ctx.fillText(`Trophies 4  ·  Stamps ${list.length}  ·  Streak ${S.streak} days`,50,490);
  ctx.fillStyle='rgba(255,255,255,.04)'; ctx.fillRect(18,516,W-36,96);
  ctx.font='500 25px "JetBrains Mono"'; ctx.fillStyle='#8f8f8f';
  ctx.fillText(sampleMode?'P<SKR<YOUR<<NAME<<<<<<<<<<<<<<<<<<<<<<<<<<<':'P<SKR<CASH<<THOMAS<<<<<<<<<<<<<<<<<<<<<<<<<',46,548);
  ctx.fillText('7XKX9FQA<<SKR<<261130<<READ<ONLY<<<<<<<<08',46,584);
}

/* ---------- Home UI ---------- */
const dn=['M','T','W','T','F','S','S'];
function renderWeek(){ const done=S.lastCheck===today; const t=(new Date().getDay()+6)%7;
  $('#week').innerHTML=dn.map((d,i)=>{ const on = i<t ? (t-i)<=S.streak-(done?1:0) : (i===t&&done); return `<div class="day ${on?'on':''} ${i===t?'today':''}"><i></i>${d}</div>`; }).join('');
  const b=$('#checkin'); b.classList.toggle('done',done); b.querySelector('span').textContent = done?`Checked in today · ${S.streak}-day streak`:`Check in · Day ${S.streak+1}`;
  $('#sStreak').textContent=S.streak; }
const hr=new Date().getHours(); $('#greet').textContent=(hr<12?'Good morning':hr<18?'Good afternoon':'Good evening')+', Thomas';
function series(n,seed,drift){ let v=1,out=[],s=seed; for(let i=0;i<n;i++){ s=(s*9301+49297)%233280; v+=(s/233280-.5)*.06+drift; out.push(v);} return out; }
const SER={1:[series(60,3,.0005),'▲ 0.4%'],24:[series(60,7,.0012),'▲ 3.2%'],7:[series(60,11,-.0004),'▼ 1.9%']};
function drawSpark(r){ const [d,c]=SER[r]; const mn=Math.min(...d),mx=Math.max(...d); const pts=d.map((v,i)=>[i/(d.length-1)*300,64-(v-mn)/(mx-mn)*58]);
  const p=pts.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' '); const up=c.includes('▲'), col=up?'#3ee08f':'#ff6b6b';
  $('#spark').innerHTML=`<defs><linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".35"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${p} L300 70 L0 70Z" fill="url(#sg)"/><path d="${p}" fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  const e=$('#rangeChg'); e.textContent=c; e.className='chg '+(up?'up':'down'); }
$$('.seg button').forEach(b=>b.onclick=()=>{ $$('.seg button').forEach(x=>x.setAttribute('aria-pressed',x===b)); drawSpark(b.dataset.r); });
drawSpark(24);
const WH=[['up','Wallet 9fQa…x2 staked','12.0M SKR','2m ago'],['down','Wallet 4kLm…7p sold','3.4M SKR','9m ago'],['up','Wallet Hn3v…qq bought','2.1M SKR','14m ago'],['up','Wallet 7xKX…a1 staked','5.8M SKR','31m ago'],['down','Wallet Pq8r…zz unstaked','1.6M SKR','48m ago']];
$('#whales').innerHTML=WH.map(w=>`<li><span class="dot" style="background:var(--${w[0]})"></span><span>${w[1]} <b class="mono">${w[2]}</b></span><em>${w[3]}</em></li>`).join('');
const tk=WH.map(w=>`<span><span class="${w[0]}">${w[0]==='up'?'▲':'▼'}</span> ${w[1].replace('Wallet ','')} <b>${w[2]}</b></span>`).join(''); $('#tick').innerHTML=tk+tk;

/* ---------- News ---------- */
const NEWS=[
 ['Staking','2h ago','Staking inflows outpace unstakes for a fifth day','More SKR was staked than unstaked again today, nudging the staked share up. Most of the flow came from a handful of large wallets.','Solana Mobile blog','https://solanamobile.com/blog'],
 ['Solana Mobile','5h ago','Seeker dApp Store adds new featured apps','Solana Mobile highlighted a new batch of apps for Seeker owners. Several reward SKR holders for early use.','Seeker page','https://solanamobile.com/seeker'],
 ['Exchanges','9h ago','SKR trading volume jumps during US hours','Volume across Solana DEXes rose about a fifth versus yesterday, with buys leading sells. Price spreads between venues stayed under 1%.','@solanamobile on X','https://x.com/solanamobile'],
 ['Team','1d ago','Developer docs get a Seed Vault update','The Solana Mobile docs added guidance for apps that read wallet data without asking users to sign.','docs.solanamobile.com','https://docs.solanamobile.com'],
 ['Solana Mobile','2d ago','Community call recap posted in Discord','The team answered questions about Seeker updates and the SKR roadmap. A summary is pinned in announcements.','Solana Mobile Discord','https://discord.com/invite/solanamobile']];
const CATS=['All','Staking','Exchanges','Solana Mobile','Team']; let cat='All';
function renderNews(){ $('#chips').innerHTML=CATS.map(c=>`<button class="chip" aria-pressed="${c===cat}">${c}</button>`).join('');
  $$('#chips .chip').forEach(b=>b.onclick=()=>{cat=b.textContent;renderNews();});
  $('#feed').innerHTML=NEWS.filter(n=>cat==='All'||n[0]===cat).map(n=>`<article class="glass news"><div class="meta"><span class="tag">${n[0]}</span><span>${n[1]}</span><span class="tag warn" style="margin-left:auto">Sample</span></div><h3>${n[2]}</h3><p>${n[3]}</p><a class="src" href="${n[5]}" target="_blank" rel="noopener">Source: ${n[4]} ${svg('ext')}</a></article>`).join(''); }
renderNews();

/* ---------- Passport lists ---------- */
function renderStamps(){ const l=STAMPS.concat(extraStamps); $('#stampCount').textContent=l.length+' collected';
  $('#stamps').innerHTML=l.map(s=>`<div class="stamp" style="color:${s[3]};transform:rotate(${s[4]}rad)">${s[0]}<br>${s[1]}<small>${s[2]}</small></div>`).join(''); }
const LEDGER=[
 ['swap','You swapped <b>2 SOL</b> for <b>310 USDC</b> on Jupiter, about $0.004 in fees.','Today, 9:42 AM','Program: Jupiter Aggregator v6<br>Sig: 4vJ9…kQ2m (sample)<br>Fee: 0.000025 SOL incl. priority'],
 ['stake','You staked <b>5,000 SKR</b>. It is now earning rewards.','Today, 8:10 AM','Program: SKR staking<br>Sig: 2pXa…77Lc (sample)<br>Fee: 0.000005 SOL'],
 ['risk','An unknown app asked to spend your tokens. You did not approve it, so nothing moved.','Yesterday, 11:03 PM','Type: token approval request (not signed)<br>Origin: unverified site<br>Status: declined in your wallet'],
 ['pay','You paid <b>12 USDC</b> to Seeker Coffee with Solana Pay.','Yesterday, 4:15 PM','Program: Token Program · Solana Pay ref<br>Sig: 5Hn1…c9Rt (sample)<br>Fee: 0.000005 SOL'],
 ['recv','You received <b>25 USDC</b> from maya.skr.','Nov 28','Program: Token Program<br>Sig: 3kTe…Wq0d (sample)'],
 ['gift','You claimed <b>41.2 SKR</b> in staking rewards.','Nov 27','Program: SKR staking · claim<br>Sig: 9mPz…aa1F (sample)']];
$('#ledger').innerHTML=LEDGER.map(l=>`<li class="${l[0]==='risk'?'risk':''}"><button class="lrow" aria-expanded="false"><span class="lic">${svg(l[0])}</span><span class="ltxt">${l[1]}<small>${l[2]}${l[0]==='risk'?' · Risk flag':''} · tap for details</small></span><svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${ICON.chev}</svg></button><div class="raw mono">${l[3]}</div></li>`).join('');
$$('#ledger .lrow').forEach(b=>b.onclick=()=>{ const li=b.parentElement; li.classList.toggle('open'); b.setAttribute('aria-expanded',li.classList.contains('open')); });

/* ---------- Links (all verified 200 with curl) ---------- */
const LINKS=[['globe','Solana Mobile','solanamobile.com','https://solanamobile.com'],['phone','Seeker','solanamobile.com/seeker','https://solanamobile.com/seeker'],['bag','Solana Mobile Store','store.solanamobile.com','https://store.solanamobile.com'],['book','Developer docs','docs.solanamobile.com','https://docs.solanamobile.com'],['x','X','@solanamobile','https://x.com/solanamobile'],['chat','Discord','discord.com/invite/solanamobile','https://discord.com/invite/solanamobile'],['pen','Blog','solanamobile.com/blog','https://solanamobile.com/blog'],['code','GitHub','github.com/solana-mobile','https://github.com/solana-mobile']];
$('#links').innerHTML=LINKS.map(l=>`<a class="glass link" href="${l[3]}" target="_blank" rel="noopener"><span class="lic">${svg(l[0])}</span><span><b>${l[1]}<span class="verified">✓ official</span></b><small>${l[2]}</small></span><svg class="ext" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${ICON.ext}</svg></a>`).join('');

let tt; function toast(m){ const t=$('#toast'); t.querySelector('span').textContent=m; t.classList.add('show'); clearTimeout(tt); tt=setTimeout(()=>t.classList.remove('show'),2800); }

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
function redraw(){ drawFront(fctx); drawBack(bctx); if(gl){frontTex.needsUpdate=true;backTex.needsUpdate=true;edgeMat.color.set(accent());sheenMats.forEach(m=>m.uniforms.uColor.value.set(accent()));} }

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
const TRO=[['cup','Finished tutorial','Earned for completing the 5-step walkthrough.'],['swap','First swap','Your first token swap, explained in plain English.'],['coin','SKR holder','Held SKR in your connected wallet.'],['gem','7-day streak','Checked in seven days in a row. Next: 30 days.']];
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
let tab='home', last=performance.now(), T=0, tutOpen=false;
function loop(now){
  requestAnimationFrame(loop); const dt=Math.min((now-last)/1000,.05); last=now; T+=dt;
  if(!gl||document.hidden)return;
  if(tab==='home'||tab==='pass'){
    if(settling==='inertia'){ rotY+=velY; velY*=.93; if(Math.abs(velY)<.004){ target=nearestFace(rotY); settling=true; } }
    else if(settling===true){ rotY+=(target-rotY)*(reduce?1:.12); }
    if(!dragging) rotX+=(0-rotX)*.1;
    pulse*=.9; const idle=reduce?0:1;
    card.rotation.set(rotX+Math.sin(T*.8)*.04*idle, rotY+Math.sin(T*.5)*.06*idle, Math.sin(T*.6)*.015*idle);
    card.position.y=Math.sin(T*1.1)*.025*idle; card.scale.setScalar(1-pulse*.05);
    sheenMats.forEach(m=>m.uniforms.uShift.value=.65+Math.sin(card.rotation.y)*.6+card.rotation.x*.8+Math.sin(T*.35)*.15);
    for(let i=fx.length-1;i>=0;i--){ const f=fx[i]; f.t+=dt; const k=Math.min(f.t/f.dur,1); f.up(dt,k); if(k>=1){ f.end(); fx.splice(i,1);} }
    renderer.render(scene,camera);
  }
  if(tab==='pass'&&tro){ tro.items.forEach((m,i)=>{ m.rotation.y=(reduce?0:T*.6)+i+tro.spin; const s=i===tro.sel?1.15:.9; m.scale.setScalar(m.scale.x+(s-m.scale.x)*.15); m.position.y=i===tro.sel?Math.sin(T*2)*.03+.03:0; }); tro.glow.material.color.set(accent()); tro.r2.render(tro.sc,tro.cam); }
}

/* ---------- Tabs ---------- */
function go(t){ tab=t; $$('nav.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t)); $$('.view').forEach(v=>v.classList.toggle('active',v.id==='v-'+t)); $('#main').scrollTop=0;
  if(t==='home'){ mountCard('#homeStage'); showFace(false); }
  if(t==='pass'){ mountCard('#passStage'); showFace(true); initShelf(); requestAnimationFrame(sizeShelf); } }
$$('nav.tabs button').forEach(b=>b.onclick=()=>{ if(tutOpen) endTut(false); go(b.dataset.tab); });
$$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
$('#flipBtn').onclick=flip;

/* ---------- Check in ---------- */
$('#checkin').onclick=()=>{
  if(S.lastCheck===today){ toast(`Already checked in today. Come back tomorrow for day ${S.streak+1}.`); return; }
  showFace(false);
  setTimeout(()=>stampDrop(()=>{ S.streak++; S.lastCheck=today; save();
    extraStamps=[['Day '+S.streak,'Check-in',new Date().toLocaleString('en',{month:'short'}).toUpperCase()+' '+new Date().getFullYear(),accent(),-.1]];
    redraw(); renderStamps(); renderWeek(); toast(`Day ${S.streak} checked in. Next trophy at 30 days.`); if(navigator.vibrate)navigator.vibrate(30); }), gl&&!reduce?350:0);
};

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
$('#editBtn').onclick=openSheet; $('#sheetDone').onclick=closeSheet; $('#scrim').onclick=closeSheet;
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&$('#sheet').classList.contains('show')) closeSheet(); });

/* ---------- Tutorial ---------- */
let step=0;
const STEPS=[
 ()=>({t:'Meet your SKR Passport',p:'Part business card, part passport: your onchain life in plain English. This is a sample card. Drag it to spin, or tap to flip it.',a:'Create your passport'}),
 ()=>({t:'Connect your wallet',p:'Read-only. We never ask you to sign anything. (This step is a mock in the preview.)',html:`<div class="wallets">${[['Seed Vault','Built into your Seeker'],['Phantom','Mobile Wallet Adapter'],['Solflare','Mobile Wallet Adapter']].map(w=>`<button class="wallet"><span class="lic">${svg('wallet')}</span><span>${w[0]}<small>${w[1]}</small></span></button>`).join('')}</div>`}),
 ()=>({t:'Your first explained transaction',p:'Raw blockchain data goes in. A sentence you can actually read comes out.',html:`<div class="txdemo"><div class="rawtx mono">ix: JUP6…route · in: 2000000000 lamports (wSOL)<br>out: 310000000 (EPjF…USDC) · fee: 5000 + prio</div><div class="arrow">▼ EXPLAINED</div><div class="plain" id="typed"></div></div>`,a:'Looks good'}),
 ()=>({t:'Pick your color',p:'You choose your color, badge and photo. We take care of the rest.',html:`<div class="swatches" style="margin-bottom:16px" id="tsw">${COLORS.map((c,i)=>`<button class="sw" aria-label="${c[0]}" aria-checked="${S.color===i}" data-i="${i}"><span style="background:${c[1]}"></span></button>`).join('')}</div>`,a:'Use this color'}),
 ()=>({t:'Trophy earned!',p:'<b>Finished tutorial</b> is the first trophy on your shelf. Check in daily to grow your streak and earn more.',a:'Open my passport'})];
function renderTut(){
  const s=STEPS[step](); $('#tdots').innerHTML=STEPS.map((_,i)=>`<i class="${i<=step?'on':''}"></i>`).join('');
  $('#tbody').innerHTML=`<h3 class="display" id="tutT">${s.t}</h3><p>${s.p}</p>${s.html||''}${s.a?`<button class="btn" id="tnext">${s.a}</button>`:''}`;
  $('#tskip').style.visibility=step===4?'hidden':'visible';
  if(s.a) $('#tnext').onclick=nextStep;
  if(step===1) $$('.wallet').forEach(b=>b.onclick=()=>{ $$('.wallet').forEach(x=>x.disabled=true); b.insertAdjacentHTML('beforeend','<span class="spin" role="status" aria-label="Connecting"></span>');
    setTimeout(()=>{ b.querySelector('.spin').remove(); b.insertAdjacentHTML('beforeend','<span class="mono" style="margin-left:auto;color:var(--accent);font-size:12px">7xKX…9fQa ✓</span>'); sampleMode=false; redraw(); setTimeout(nextStep,700); },1100); });
  if(step===2){ const txt='You swapped <b>2 SOL</b> for <b>310 USDC</b> on Jupiter, about $0.004 in fees.'; const el=$('#typed'); if(reduce||Q.has('still')){el.innerHTML=txt;return;}
    const plain=txt.replace(/<[^>]+>/g,''); let i=0; const iv=setInterval(()=>{ i+=2; el.textContent=plain.slice(0,i); if(i>=plain.length){clearInterval(iv); el.innerHTML=txt;} },28); }
  if(step===3) $$('#tsw .sw').forEach(b=>b.onclick=()=>{ S.color=+b.dataset.i; applyAccent(); redraw(); $$('#tsw .sw').forEach(x=>x.setAttribute('aria-checked',x===b)); });
  if(step===4) setTimeout(()=>trophyReveal('cup','Finished tutorial'),250);
}
function nextStep(){ if(step===4){ endTut(true); return; } step++; renderTut(); }
function openTut(at=0){ tutOpen=true; step=at; sampleMode=at<2; redraw(); go('home'); $('#tut').classList.add('show'); renderTut(); }
function endTut(toPass){ tutOpen=false; sampleMode=false; S.tutorialDone=true; save(); redraw(); $('#tut').classList.remove('show'); if(toPass){ go('pass'); toast('Welcome to your passport.'); } }
$('#tskip').onclick=()=>endTut(false);
$('#replay').onclick=()=>openTut(0);
$('#reset').onclick=()=>{ localStorage.removeItem(LS); location.href=location.pathname; };

/* ---------- Boot ---------- */
applyAccent(); redraw(); renderWeek(); renderStamps(); mountCard('#homeStage'); requestAnimationFrame(loop);
const qt=Q.get('tab'); if(qt) go(qt);
if(Q.has('tutorial')) openTut(+Q.get('tutorial')||0); else if(!S.tutorialDone && !qt) openTut(0);
if(Q.has('angle')){ rotY=target=+Q.get('angle'); }
