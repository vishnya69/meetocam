/* Украшения: маркер и наклейки на кассете и альбоме.
   Координаты хранятся в долях высоты коробки, поэтому рисунок одинаков на полке, в руках и в редакторе.
   item: {k:'m',c:цвет,w:толщина,p:[x,y,x,y,…]} или {k:'s',n:наклейка,x,y,s:размер,r:поворот} */
window.Deco=(()=>{
const mk=(w,h)=>{const e=document.createElement('canvas');e.width=Math.round(w);e.height=Math.round(h);return e};
/* имя, тень, краска, насколько ярко горит на свету */
const INKS=[['Серебро','#7f838b','#dfe2e6',1],['Золото','#9a6a12','#f7cb5e',1],['Розовое золото','#a4584a','#f9bda9',1],['Чёрный лак','#050506','#26262b',.8],['Белый','#cfccc2','#ffffff',.55],['Красный','#8e0f0a','#f23a28',.8],['Синий','#071f78','#2f62ec',.8],['Зелёный','#07492b','#1fb877',.8]];
const WIDTHS=[.008,.015,.028];
/* ---------- наклейки ---------- */
const svg=(b,w=100,h=100)=>({w,h,src:`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w*3}" height="${h*3}" viewBox="0 0 ${w} ${h}">${b}</svg>`)}`});
const petals=(n,f)=>Array.from({length:n},(_,i)=>f(i*360/n)).join('');
const ART={
heart:svg('<defs><radialGradient id="a" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="#ff8f86"/><stop offset=".45" stop-color="#ec3226"/><stop offset="1" stop-color="#a5120f"/></radialGradient></defs><path d="M50 88C20 66 8 50 8 33 8 19 18 11 29 11c9 0 17 5 21 14 4-9 12-14 21-14 11 0 21 8 21 22 0 17-12 33-42 55z" fill="url(#a)"/><path d="M20 34c0-8 5-13 12-13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>'),
star:svg('<defs><linearGradient id="a" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".5" stop-color="#ffc931"/><stop offset="1" stop-color="#e88a08"/></linearGradient></defs><path d="M50 7l12.600 27.200 29.700 3.700-22 20.400 5.700 29.400L50 73.200 24 87.700l5.700-29.400-22-20.400 29.700-3.700z" fill="url(#a)" stroke="#b9690a" stroke-width="3" stroke-linejoin="round"/><path d="M50 7v44l12.600-16.800zM92.300 37.900L50 51l20.300 7.300zM76 87.700L50 51v22.200zM24 87.700L50 51 29.700 58.300zM7.700 37.900L50 51 37.400 34.200z" fill="#fff" opacity=".28"/>'),
daisy:svg(petals(10,a=>`<ellipse cx="50" cy="24" rx="10" ry="19" fill="#fff" stroke="#c9d3df" stroke-width="1.500" transform="rotate(${a} 50 50)"/>`)+'<circle cx="50" cy="50" r="15" fill="#ffc021"/><circle cx="46" cy="46" r="7" fill="#ffe27a" opacity=".8"/><path d="M42 56h1M49 60h1M56 56h1M58 48h1M50 52h1" stroke="#c97a06" stroke-width="3" stroke-linecap="round"/>'),
sun:svg(petals(12,a=>`<path d="M44 16l6-13 6 13z" fill="#ff8a1f" transform="rotate(${a} 50 50)"/>`)+'<circle cx="50" cy="50" r="32" fill="#ffd034"/><circle cx="42" cy="38" r="16" fill="#fff" opacity=".28"/><path d="M19 42h62v5c0 10-6 15-14 15-9 0-14-6-15-14h-4c-1 8-6 14-15 14-8 0-14-5-14-15z" fill="#17171c"/><path d="M26 47l9 9M58 47l9 9" stroke="#5db4e8" stroke-width="4" stroke-linecap="round"/><path d="M39 69c6 6 16 6 22 0" fill="none" stroke="#a84a05" stroke-width="4" stroke-linecap="round"/>'),
bolt:svg('<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ff0ff"/><stop offset="1" stop-color="#1b5cff"/></linearGradient></defs><path d="M60 5L20 55h25L36 95l44-55H54z" fill="url(#a)" stroke="#0b2b8f" stroke-width="4" stroke-linejoin="round"/><path d="M55 18L33 47" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>'),
flame:svg('<path d="M50 5c5 16 30 27 30 55 0 20-13 34-30 34S20 80 20 62c0-14 8-20 11-32 7 4 9 9 10 15 7-10 12-22 9-40z" fill="#f04a1d"/><path d="M52 34c3 12 16 18 16 33 0 13-8 21-18 21s-18-8-18-19c0-8 4-12 7-19 4 3 6 6 7 10 4-6 7-14 6-26z" fill="#ff9a1f"/><path d="M50 58c2 6 9 10 9 17 0 7-4 11-9 11s-9-4-9-10c0-7 7-10 9-18z" fill="#ffe27a"/>'),
cherry:svg('<path d="M34 66C36 40 52 22 74 12M68 70C68 46 66 30 74 12" fill="none" stroke="#3f7a2a" stroke-width="5" stroke-linecap="round"/><path d="M74 12c-16-8-32-4-40 6 14 7 30 6 40-6z" fill="#6fb83f" stroke="#3f7a2a" stroke-width="2.500"/><circle cx="31" cy="71" r="20" fill="#d81f2a"/><circle cx="69" cy="74" r="20" fill="#b3131f"/><path d="M20 66c1-5 4-8 9-9M58 69c1-5 4-8 9-9" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>'),
mushroom:svg('<path d="M36 52h28c-2 14 2 24 6 34 1 5-3 7-20 7s-21-2-20-7c4-10 8-20 6-34z" fill="#fff3dc" stroke="#cfb994" stroke-width="2"/><path d="M34 60c8 6 24 6 32 0" fill="none" stroke="#cfb994" stroke-width="4"/><path d="M5 54C5 26 26 8 50 8s45 18 45 46c0 6-20 9-45 9S5 60 5 54z" fill="#e0281c"/><g fill="#fff"><ellipse cx="50" cy="22" rx="10" ry="7"/><ellipse cx="25" cy="38" rx="8" ry="7"/><ellipse cx="74" cy="37" rx="9" ry="7"/><ellipse cx="48" cy="46" rx="8" ry="6"/><ellipse cx="14" cy="53" rx="4" ry="3.500"/><ellipse cx="86" cy="53" rx="4" ry="3.500"/></g>'),
rainbow:svg('<g fill="none" stroke-width="8"><path d="M14 64a42 42 0 0184 0" stroke="#ea3a2c"/><path d="M22 64a34 34 0 0168 0" stroke="#ff9a1f"/><path d="M30 64a26 26 0 0152 0" stroke="#ffd034"/><path d="M38 64a18 18 0 0136 0" stroke="#3aa857"/><path d="M46 64a10 10 0 0120 0" stroke="#2f7be0"/></g><g fill="#fff" stroke="#b9d3ea" stroke-width="2"><path d="M8 76c-6-8 2-17 10-14 3-9 17-9 19 0 9-2 14 9 7 14z"/><path d="M66 76c-6-8 2-17 10-14 3-9 17-9 19 0 9-2 14 9 7 14z"/></g>',112,84),
moon:svg('<path d="M66 8C38 8 16 28 16 54s22 40 42 40c12 0 22-4 29-12-6 1-12 1-18-1C50 75 42 62 44 46 46 28 54 16 66 8z" fill="#ffe27a" stroke="#d9a21f" stroke-width="3"/><path d="M36 60h1M46 78h1M30 46h1" stroke="#e0b13c" stroke-width="7" stroke-linecap="round"/><g fill="#8fd0ff"><path d="M76 24l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM88 50l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>'),
melon:svg('<path d="M6 30a44 44 0 0088 0z" fill="#2f8f3a"/><path d="M11 30a39 39 0 0078 0z" fill="#e9f5d0"/><path d="M15 30a35 35 0 0070 0z" fill="#f2434f"/><g fill="#26181a"><ellipse cx="34" cy="40" rx="2.500" ry="4"/><ellipse cx="50" cy="44" rx="2.500" ry="4"/><ellipse cx="66" cy="40" rx="2.500" ry="4"/><ellipse cx="42" cy="54" rx="2.500" ry="4"/><ellipse cx="58" cy="54" rx="2.500" ry="4"/></g>',100,80),
butterfly:svg('<g stroke="#15131c" stroke-width="3.500" stroke-linejoin="round"><path d="M48 46C38 16 12 8 7 20c-5 14 10 34 40 32z" fill="#ff7a2f"/><path d="M52 46c10-30 36-38 41-26 5 14-10 34-40 32z" fill="#ff7a2f"/><path d="M47 52C24 52 14 66 20 78c7 12 26 4 28-20z" fill="#ffb52f"/><path d="M53 52c23 0 33 14 27 26-7 12-26 4-28-20z" fill="#ffb52f"/></g><g fill="#fff"><circle cx="16" cy="22" r="3"/><circle cx="84" cy="22" r="3"/><circle cx="26" cy="74" r="3"/><circle cx="74" cy="74" r="3"/></g><path d="M50 34v40M50 36c-3-10-8-14-14-16M50 36c3-10 8-14 14-16" stroke="#15131c" stroke-width="5" stroke-linecap="round" fill="none"/>'),
crown:svg('<defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".5" stop-color="#f5b81f"/><stop offset="1" stop-color="#b9740a"/></linearGradient></defs><path d="M8 24l20 20L50 10l22 34 20-20-8 52H16z" fill="url(#a)" stroke="#8f5606" stroke-width="3" stroke-linejoin="round"/><path d="M16 66h68v10H16z" fill="#d9302a"/><g fill="#fff"><circle cx="30" cy="71" r="3"/><circle cx="50" cy="71" r="3"/><circle cx="70" cy="71" r="3"/></g><circle cx="50" cy="48" r="7" fill="#2f7be0" stroke="#fff" stroke-width="2"/><circle cx="8" cy="22" r="6" fill="#e5402f"/><circle cx="92" cy="22" r="6" fill="#e5402f"/><circle cx="50" cy="9" r="6" fill="#e5402f"/>',100,84),
paw:svg('<g fill="#5b3a22"><ellipse cx="22" cy="42" rx="11" ry="15" transform="rotate(-22 22 42)"/><ellipse cx="40" cy="23" rx="11" ry="16"/><ellipse cx="62" cy="23" rx="11" ry="16"/><ellipse cx="80" cy="42" rx="11" ry="15" transform="rotate(22 80 42)"/><path d="M51 46c16 0 29 17 29 31 0 11-9 15-17 12-8-3-16-3-24 0-8 3-17-1-17-12 0-14 13-31 29-31z"/></g><path d="M36 64c3-5 8-8 14-8" stroke="#a87a55" stroke-width="5" stroke-linecap="round" fill="none"/>'),
tape:svg('<rect x="3" y="4" width="114" height="72" rx="8" fill="#232327"/><rect x="11" y="10" width="98" height="38" rx="4" fill="#fff6e0"/><path d="M11 20h98v5H11z" fill="#e5402f"/><path d="M11 25h98v5H11z" fill="#ffb11f"/><path d="M11 30h98v5H11z" fill="#3a8fd0"/><rect x="28" y="38" width="64" height="22" rx="11" fill="#17171a"/><g fill="#fff"><circle cx="41" cy="49" r="8"/><circle cx="79" cy="49" r="8"/></g><g fill="#17171a"><circle cx="41" cy="49" r="3.500"/><circle cx="79" cy="49" r="3.500"/></g><path d="M30 76l5-12h50l5 12z" fill="#3b3b40"/>',120,80),
cam:svg('<rect x="4" y="20" width="102" height="62" rx="9" fill="#e9dcc0"/><path d="M4 42h102v22H4z" fill="#33302f"/><path d="M34 20l6-12h30l6 12z" fill="#cfc0a0"/><rect x="80" y="26" width="18" height="10" rx="3" fill="#e5402f"/><circle cx="55" cy="52" r="25" fill="#c9cacc"/><circle cx="55" cy="52" r="20" fill="#17171a"/><circle cx="55" cy="52" r="13" fill="#274a8f"/><circle cx="49" cy="46" r="5" fill="#bfe3ff"/><circle cx="18" cy="29" r="5" fill="#ffc632"/>',110,88),
eye:svg('<path d="M5 34C22 10 40 4 55 4s33 6 50 30C88 58 70 64 55 64S22 58 5 34z" fill="#fff" stroke="#17171c" stroke-width="5"/><circle cx="55" cy="34" r="22" fill="#1fa37a"/><circle cx="55" cy="34" r="22" fill="none" stroke="#0a5a42" stroke-width="4"/><circle cx="55" cy="34" r="10" fill="#0b0b0d"/><circle cx="47" cy="25" r="6" fill="#fff"/>',110,68),
palm:svg('<circle cx="50" cy="50" r="45" fill="#ff8a5c"/><path d="M5 50a45 45 0 0090 0z" fill="#d83a6a"/><circle cx="50" cy="48" r="22" fill="#ffd75a"/><path d="M5 62h90M9 72h82M16 82h68" stroke="#8a1f55" stroke-width="3"/><path d="M58 92c2-20 0-34-6-48" stroke="#2a1233" stroke-width="6" fill="none" stroke-linecap="round"/><g fill="#2a1233"><path d="M52 44c-8-14-24-14-32-4 12-2 20 0 32 4zM52 44c-14-2-24 8-24 20 8-10 14-14 24-20zM52 44c4-16 20-20 32-10-14 0-20 4-32 10zM52 44c14-2 26 6 26 20-8-10-14-16-26-20zM52 44c-4-12 0-22 10-26-2 10-4 16-10 26z"/></g>')};
const F='"Sofia Sans Condensed","Arial Narrow",sans-serif';
/* надписи рисуем шрифтами приложения */
const WORDS={
leto:['ЛЕТО','#ffd034','#e5402f',`120px "Dela Gothic One",${F}`],love:['люблю','#ff8fc4','#7a0f46','700 150px Caveat,cursive'],best:['ЛУЧШЕЕ','#c6ff2e','#17171c',`110px "Russo One",${F}`],secret:['СЕКРЕТНО','#fff6ec','#c22318',`96px "Russo One",${F}`],rec:['● REC','#17171c','#ff4a35','130px VT323,monospace']};
/* цветной скотч */
const WASHI={w1:(c,w,h)=>{c.fillStyle='#8fd0e8';c.fillRect(0,0,w,h);c.fillStyle='#fff';for(let x=-h;x<w;x+=34){c.beginPath();c.moveTo(x,h);c.lineTo(x+15,h);c.lineTo(x+15+h,0);c.lineTo(x+h,0);c.fill()}},
w2:(c,w,h)=>{c.fillStyle='#ffb3c4';c.fillRect(0,0,w,h);c.fillStyle='#fff';for(let y=0;y<3;y++)for(let x=0;x<w;x+=30){c.beginPath();c.arc(x+(y%2)*15,10+y*(h-20)/2,5.5,0,7);c.fill()}},
w3:(c,w,h)=>{c.fillStyle='#fff3c9';c.fillRect(0,0,w,h);c.fillStyle='#17171ce0';const q=h/4;for(let y=0;y<4;y++)for(let x=(y%2)*q;x<w;x+=q*2)c.fillRect(x,y*q,q,q)}};
/* белая кайма и тень, как у вырубных наклеек */
const die=(src,pad=13)=>{
  const e=mk(src.width+pad*2+10,src.height+pad*2+14),c=e.getContext('2d'),s=mk(e.width,e.height),g=s.getContext('2d');
  for(let a=0;a<32;a++)g.drawImage(src,pad+5+Math.cos(a*Math.PI/16)*pad*.8,pad+4+Math.sin(a*Math.PI/16)*pad*.8);g.globalCompositeOperation='source-in';g.fillStyle='#fdfcf8';g.fillRect(0,0,s.width,s.height);
  c.shadowColor='#0008';c.shadowBlur=7;c.shadowOffsetY=3;c.drawImage(s,0,0);c.shadowColor='transparent';c.drawImage(src,pad+5,pad+4);return e;
};
const made={},LIST=[];
const load=faces=>{ /* faces: лица Мито, уже загруженные картинки */
  LIST.push(...Object.keys(faces).map(k=>'mito_'+k),...Object.keys(ART),...Object.keys(WORDS),...Object.keys(WASHI));
  for(const[k,i]of Object.entries(faces)){made['mito_'+k]=()=>{if(!i.naturalWidth)return null;const e=mk(i.naturalWidth+12,i.naturalHeight+14),c=e.getContext('2d');c.shadowColor='#0008';c.shadowBlur=7;c.shadowOffsetY=3;c.drawImage(i,6,4);return e}}
  for(const k of Object.keys(WORDS)){made[k]=()=>{const[t,bg,ink,f]=WORDS[k],m=mk(9,9).getContext('2d');m.font=f;const w=m.measureText(t).width+56,e=mk(w,150),c=e.getContext('2d');c.fillStyle=bg;c.beginPath();c.roundRect(0,0,w,150,k==='secret'?6:34);c.fill();c.font=f;c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.fillText(t,w/2,k==='love'?70:80);if(k==='secret'){c.strokeStyle=ink;c.lineWidth=7;c.strokeRect(12,12,w-24,126)}return die(e,11)}}
  for(const k of Object.keys(WASHI)){made[k]=()=>{const w=420,h=96,e=mk(w,h),c=e.getContext('2d');c.beginPath();c.moveTo(0,0);c.lineTo(w,0);for(let y=0;y<=h;y+=8)c.lineTo(w-(y/8%2)*7,y);c.lineTo(0,h);for(let y=h;y>=0;y-=8)c.lineTo((y/8%2)*7,y);c.clip();c.globalAlpha=.9;WASHI[k](c,w,h);c.globalAlpha=1;const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff5');g.addColorStop(.3,'#fff0');g.addColorStop(1,'#0002');c.fillStyle=g;c.fillRect(0,0,w,h);return e}}
  return Promise.all(Object.entries(ART).map(([k,a])=>{const i=new Image();i.src=a.src;return i.decode().then(()=>{made[k]=()=>{const e=mk(a.w*2.6,a.h*2.6);e.getContext('2d').drawImage(i,0,0,e.width,e.height);return die(e)}}).catch(()=>{})}));
};
const pic={},sticker=n=>{if(pic[n])return pic[n];const f=made[n];if(typeof f!=='function')return null;const e=f();if(e)pic[n]=e;return e};
/* размер наклейки: s это её большая сторона в долях высоты коробки */
const size=it=>{const e=sticker(it.n);if(!e)return[it.s,it.s];const m=Math.max(e.width,e.height);return[e.width/m*it.s,e.height/m*it.s]};
const way=(c,p,H)=>{c.beginPath();c.moveTo(p[0]*H,p[1]*H);if(p.length===2){c.lineTo(p[0]*H+.01,p[1]*H);return}
  for(let i=2;i<p.length-2;i+=2)c.quadraticCurveTo(p[i]*H,p[i+1]*H,(p[i]+p[i+2])/2*H,(p[i+1]+p[i+3])/2*H);c.lineTo(p[p.length-2]*H,p[p.length-1]*H)};
const one=(c,it,H)=>{
  if(it.k==='s'){const e=sticker(it.n);if(!e)return;const[w,h]=size(it);c.save();c.translate(it.x*H,it.y*H);c.rotate(it.r);c.drawImage(e,-w*H/2,-h*H/2,w*H,h*H);c.restore();return}
  const q=INKS[it.c]||INKS[0],w=it.w*H;c.save();c.lineCap=c.lineJoin='round';way(c,it.p,H);c.lineWidth=w;c.strokeStyle=q[1];c.stroke();c.lineWidth=w*.84;c.strokeStyle=q[2];c.stroke();c.translate(-w*.1,-w*.14);way(c,it.p,H);c.lineWidth=w*.2;c.strokeStyle='#ffffff'+(q[3]===1?'70':'48');c.stroke();c.restore();
};
const paint=(c,list,H)=>{for(const it of list||[])one(c,it,H)};
/* где и насколько поверхность бликует: маркер ярко, наклейки чуть-чуть */
const mask=(list,W,H)=>{
  const e=mk(W,H),c=e.getContext('2d');
  for(const it of list)if(it.k==='m'){const q=INKS[it.c]||INKS[0];c.globalCompositeOperation='destination-out';c.strokeStyle='#000';c.lineCap=c.lineJoin='round';c.lineWidth=it.w*H;way(c,it.p,H);c.stroke();c.globalCompositeOperation='source-over';c.strokeStyle=`rgba(255,255,255,${q[3]})`;c.stroke()}
  else{const s=sticker(it.n);if(!s)continue;const t=mk(s.width,s.height),g=t.getContext('2d');g.drawImage(s,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,t.width,t.height);const[w,h]=size(it),d=(op,a)=>{c.save();c.globalCompositeOperation=op;c.globalAlpha=a;c.translate(it.x*H,it.y*H);c.rotate(it.r);c.drawImage(t,-w*H/2,-h*H/2,w*H,h*H);c.restore()};d('destination-out',1);d('source-over',.34)}
  return e;
};
/* полоса света едет по маркеру, за ней тёмная кромка, как на настоящем металлике. u это место блика от 0 до 1 */
const glint=(cv,m,u)=>{
  const c=cv.getContext('2d'),W=cv.width,H=cv.height,L=W*.95+H*.34,g=c.createLinearGradient(0,0,L*.94,L*.34),f=((u%1)+1)%1,S=[];
  for(const o of[-1,0,1])for(const[d,v]of[[-.20,'#0000'],[-.13,'#00000059'],[-.055,'#ffffff30'],[0,'#ffffff'],[.05,'#ffffffb0'],[.12,'#ffffff18'],[.17,'#00000040'],[.24,'#0000']])S.push([f+o+d,v]);
  S.filter(([q])=>q>=0&&q<=1).sort((a,b)=>a[0]-b[0]).forEach(([q,v])=>g.addColorStop(q,v));
  c.globalCompositeOperation='copy';c.fillStyle=g;c.fillRect(0,0,W,H);c.globalCompositeOperation='destination-in';c.drawImage(m,0,0,W,H);c.globalCompositeOperation='source-over';
};
/* что под пальцем: сверху вниз */
const hit=(list,x,y,pad=.012)=>{
  for(let i=list.length-1;i>=0;i--){const it=list[i];
    if(it.k==='s'){const[w,h]=size(it),dx=x-it.x,dy=y-it.y,a=-it.r,X=dx*Math.cos(a)-dy*Math.sin(a),Y=dx*Math.sin(a)+dy*Math.cos(a);if(Math.abs(X)<w/2+pad&&Math.abs(Y)<h/2+pad)return i}
    else{const r=it.w/2+pad,p=it.p;for(let j=0;j<p.length;j+=2){const ax=p[j],ay=p[j+1],bx=p[j+2]??ax,by=p[j+3]??ay,l=(bx-ax)**2+(by-ay)**2,t=l?Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/l)):0;if(Math.hypot(x-ax-t*(bx-ax),y-ay-t*(by-ay))<r)return i}}}
  return -1;
};
return{INKS,WIDTHS,LIST,load,sticker,size,paint,one,mask,glint,hit,mk};
})();
