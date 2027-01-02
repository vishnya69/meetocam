/* Обложки кассет. Всё рисуется кодом на холсте 600×996, готовых картинок нет (кроме лица Мито).
   Art.front(look,{img,title}), Art.back(tape), Art.spine(tape), Art.side(), Art.cap(look) возвращают <canvas>. */
window.Art=(()=>{
const FW=600,FH=996,SW=156;
const mk=(w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e};
const rnd=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const lin=(c,x0,y0,x1,y1,...st)=>{const g=c.createLinearGradient(x0,y0,x1,y1);st.forEach((s,i)=>Array.isArray(s)?g.addColorStop(s[0],s[1]):g.addColorStop(i/(st.length-1),s));return g};
const rad=(c,x,y,r0,r1,...st)=>{const g=c.createRadialGradient(x,y,r0,x,y,r1);st.forEach((s,i)=>Array.isArray(s)?g.addColorStop(s[0],s[1]):g.addColorStop(i/(st.length-1),s));return g};
const box=(c,x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
const poly=(c,p,f)=>{c.fillStyle=f;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fill()};
const dot=(c,x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
const line=(c,p,s,w)=>{c.strokeStyle=s;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()};
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
const txt=(c,t,x,y,font,f,al='center')=>{c.font=font;c.fillStyle=f;c.textAlign=al;c.fillText(t,x,y)};
const fit=(c,t,w,mk,max)=>{let s=max;do{c.font=mk(s)}while(c.measureText(t).width>w&&--s>10);return mk(s)};
const LOGO='italic 800 30px "Sofia Sans Condensed","Arial Narrow",sans-serif';
const stripes=(c,x,y,w,h,l)=>l.forEach((q,i)=>box(c,x,y+i*h/3,w,h/3+.5,q));
/* зерно бумаги */
const grain=(c,w,h,a,R)=>{const n=mk(200,200),g=n.getContext('2d'),d=g.createImageData(200,200);for(let i=0;i<d.data.length;i+=4){const v=R()<.5?0:255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=R()*a}g.putImageData(d,0,0);c.fillStyle=c.createPattern(n,'repeat');c.fillRect(0,0,w,h)};
/* потёртости: белёсые рёбра, царапины, залом на углу, блик плёнки */
const worn=(c,w,h,seed,k=1)=>{
  const R=rnd(seed);c.save();
  grain(c,w,h,26,R);
  c.globalAlpha=.5*k;
  for(let i=0;i<260;i++){const e=R()*4|0,t=R(),d=R()*R()*9;const x=e<2?(e?w-d:d):t*w,y=e<2?t*h:(e===2?d:h-d);dot(c,x,y,.6+R()*2.2,'#f4ead8')}
  for(const[x,y]of[[0,0],[w,0],[0,h],[w,h]])for(let i=0;i<46;i++){const a=R()*7,d=R()*R()*30;dot(c,x+Math.cos(a)*d,y+Math.sin(a)*d,1+R()*2.6,'#efe3cd')}
  c.globalAlpha=.16*k;
  for(let i=0;i<26;i++){const x=R()*w,y=R()*h,l=20+R()*130,a=R()*.5-1.2;line(c,[[x,y],[x+Math.cos(a)*l,y+Math.sin(a)*l]],R()<.6?'#fff':'#000',.6+R())}
  c.globalAlpha=.22*k;line(c,[[w-70,0],[w-38,34],[w,58]],'#fff',1.6);line(c,[[w-69,2],[w-37,36],[w,61]],'#000',1.2);
  c.globalAlpha=1;
  c.fillStyle=lin(c,0,0,w,0,[0,'#0007'],[.03,'#0000'],[.045,'#fff3'],[.06,'#fff0'],[.97,'#0000'],[1,'#0004']);c.fillRect(0,0,w,h);
  c.restore();
};
const logo=(c,x,y,f,l,al='left')=>{txt(c,'MeetoCam',x,y,LOGO,f,al);const w=c.measureText('MeetoCam').width;const sx=al==='left'?x+w+12:x-w-54;l.forEach((q,i)=>poly(c,[[sx+4+i*13,y-20],[sx+17+i*13,y-20],[sx+13+i*13,y-4],[sx+i*13,y-4]],q))};

const PAL={
  home:{bg:'#f0e6cc',ink:'#3a2414',line:['#d8432f','#f0b02a','#3f86c0'],lab:'#fffaf0',pen:'#2b3f9e'},
  night:{bg:'#0d1238',ink:'#9fdcff',line:['#4e6bff','#7fe0ff','#c24bd0'],lab:'#dfe9ff',pen:'#131a4a'},
  beach:{bg:'#ffb98a',ink:'#7a1f2b',line:['#e8503a','#ffd38a','#1f9a9c'],lab:'#fff3dc',pen:'#9a2030'},
  guard:{bg:'#171d19',ink:'#c4dccb',line:['#5f7566','#c4dccb','#5f7566'],lab:'#d5e2d8',pen:'#1b231d'},
  pirate:{bg:'#a97c49',ink:'#20170d',line:['#20170d','#20170d','#20170d'],lab:'#f4efdf',pen:'#1f37b0'},
  disco:{bg:'#170726',ink:'#ff6fc0',line:['#ff2f9a','#c6ff2e','#7a3cff'],lab:'#fbe9ff',pen:'#5a12a0'}};

const DRAW={
home(c,R){
  box(c,0,0,FW,FH,'#f0e6cc');
  c.save();rr(c,30,30,540,780,14);c.clip();
  box(c,0,0,FW,820,lin(c,0,30,0,560,'#f2a65a','#ffd48a','#fff0c9'));
  box(c,0,0,FW,820,rad(c,455,330,10,420,[0,'#fffbe6'],[.12,'#fff2bbee'],[.4,'#ffdf8a66'],[1,'#ffdf8a00']));dot(c,455,330,44,'#fffdf0');
  for(let i=0;i<9;i++){const x=40+R()*520,y=70+R()*170;for(let j=0;j<9;j++){c.fillStyle='#fff6dd44';c.beginPath();c.ellipse(x+R()*120-60,y+R()*18,26+R()*40,7+R()*8,0,0,7);c.fill()}}
  for(let i=0;i<7;i++){const x=120+R()*260,y=210+R()*70;line(c,[[x-9,y-4],[x,y],[x+9,y-5]],'#6b4128',2)}
  for(const[y,f,a]of[[420,'#b9a25a',40],[446,'#8f9a4a',52],[474,'#5f7f3a',66]]){c.fillStyle=f;c.beginPath();c.moveTo(0,820);for(let x=0;x<=600;x+=9)c.lineTo(x,y-Math.abs(Math.sin(x*.05+a))*a*.35-R()*a*.45);c.lineTo(600,820);c.fill()}
  box(c,0,486,FW,340,lin(c,0,486,0,810,'#a9b24a','#6f9a3a','#3f6e2c'));
  /* берёзы */
  for(const[x,y,s]of[[520,560,1.15],[560,600,1.3]]){poly(c,[[x-7*s,y],[x+7*s,y],[x+4*s,y-300*s],[x-3*s,y-300*s]],lin(c,x-8,0,x+8,0,'#fffdf4','#d8cfbb'));for(let i=0;i<13;i++)box(c,x-6*s+R()*6,y-20-R()*270*s,5+R()*6,2+R()*3,'#3c3027');for(let i=0;i<230;i++){const a=R()*7,d=Math.sqrt(R())*92*s;c.fillStyle=['#7fa336','#a7bd44','#d3c24e','#5d8530'][R()*4|0]+'d0';c.beginPath();c.ellipse(x+Math.cos(a)*d,y-265*s+Math.sin(a)*d*1.15,6+R()*5,4+R()*3,R()*3,0,7);c.fill()}}
  /* дом */
  const hx=64,hy=392;
  poly(c,[[hx,hy+186],[hx+262,hy+186],[hx+470,hy+232],[hx+190,hy+260]],'#35521f66');
  box(c,hx,hy,262,188,lin(c,hx,0,hx+262,0,'#a8622f','#d0884a'));
  for(let i=0;i<12;i++){box(c,hx,hy+i*15.6,262,2,'#6d3a1a');box(c,hx,hy+i*15.6+2,262,1.5,'#e9a968')}
  for(let i=0;i<90;i++)box(c,hx+R()*258,hy+R()*184,8+R()*26,1,'#5d301680');
  box(c,hx-9,hy-4,16,196,'#8a4d24');box(c,hx+255,hy-4,16,196,'#b86f38');
  poly(c,[[hx-30,hy+6],[hx+131,hy-128],[hx+292,hy+6]],lin(c,hx,0,hx+290,0,'#5f2a1e','#a54432'));
  poly(c,[[hx+6,hy+3],[hx+131,hy-100],[hx+256,hy+3]],lin(c,0,hy-100,0,hy,'#d99a58','#b46d35'));
  for(let i=1;i<9;i++)line(c,[[hx+6+i*27,hy+2],[hx+6+i*27,hy+2-Math.min(i,9.2-i)*19]],'#7c451f',1.6);
  for(let i=0;i<24;i++){const k=i/23,x=hx-30+k*322,y=hy+6-(1-Math.abs(k*2-1))*134;dot(c,x,y+3,4.4,'#fff3d8')}
  box(c,hx+196,hy-132,30,70,'#9c3f2f');for(let i=0;i<7;i++)box(c,hx+196,hy-130+i*10,30,1.5,'#6c241a');box(c,hx+191,hy-138,40,9,'#7b2f23');
  for(let i=0;i<26;i++){const k=i/25;dot(c,hx+211+Math.sin(k*5)*15+k*52,hy-146-k*130,6+k*22,`rgba(255,250,235,${.34*(1-k)})`)}
  const win=(x,y,w,h)=>{box(c,x-13,y-15,w+26,h+28,'#fbf3dc');poly(c,[[x-18,y-14],[x+w/2,y-38],[x+w+18,y-14]],'#fbf3dc');for(let i=0;i<5;i++)dot(c,x-10+i*(w+20)/4,y+h+15,5,'#fbf3dc');dot(c,x+w/2,y-22,4.500,'#4d86ad');for(const s of[-1,1]){box(c,s<0?x-31:x+w+14,y-8,17,h+16,'#4d86ad');for(let i=0;i<6;i++)box(c,s<0?x-29:x+w+16,y-3+i*(h+10)/6,13,2,'#2f5f80')}
    box(c,x,y,w,h,lin(c,x,y,x+w,y+h,'#ffd873','#ff9d3a'));poly(c,[[x,y],[x+w*.42,y],[x,y+h*.7]],'#fff6e0cc');poly(c,[[x+w,y],[x+w*.58,y],[x+w,y+h*.7]],'#fff6e0cc');box(c,x+w/2-2,y,4,h,'#fbf3dc');box(c,x,y+h*.36,w,4,'#fbf3dc')};
  win(hx+50,hy+62,50,62);win(hx+168,hy+62,50,62);dot(c,hx+131,hy-42,17,'#fbf3dc');dot(c,hx+131,hy-42,12,'#ffb54a');box(c,hx+129,hy-55,4,26,'#fbf3dc');
  /* забор */
  for(let x=10;x<600;x+=21)if(x<300||x>400){const h=62+R()*6,y=640;poly(c,[[x,y],[x,y-h],[x+7,y-h-10],[x+14,y-h],[x+14,y]],lin(c,x,0,x+14,0,'#fffaf0','#d9cbb0'))}
  box(c,10,594,292,7,'#e9dec6');box(c,402,594,190,7,'#e9dec6');
  /* яблоня */
  line(c,[[330,706],[336,620],[318,560]],'#5b3a20',15);line(c,[[335,640],[372,572]],'#5b3a20',9);
  for(let i=0;i<420;i++){const a=R()*7,d=Math.sqrt(R())*78;c.fillStyle=['#3f6f28','#5b8f33','#7fac3f','#2f5a22'][R()*4|0];c.beginPath();c.ellipse(342+Math.cos(a)*d*1.1,532+Math.sin(a)*d,7+R()*4,4.500+R()*2,R()*3,0,7);c.fill()}
  for(let i=0;i<17;i++){const a=R()*7,d=Math.sqrt(R())*66,x=342+Math.cos(a)*d*1.1,y=536+Math.sin(a)*d;dot(c,x,y,7.500,'#d3301f');dot(c,x-2,y-2.500,2.200,'#ffb39a')}
  for(let i=0;i<5;i++)dot(c,290+R()*110,704+R()*18,6.500,'#c52c1e');
  /* трава, цветы */
  for(let i=0;i<1500;i++){const y=640+R()*175,x=R()*600,h=6+(y-630)*.11;line(c,[[x,y],[x+R()*6-3,y-h]],['#2f5f22','#5d8f30','#86ab3b','#c6c152'][R()*4|0],1.300)}
  for(let i=0;i<70;i++){const y=690+R()*118,x=R()*600;dot(c,x,y,2.500+R()*2.500,['#fff','#ffe15a','#e9503a','#f6f1ff'][R()*4|0])}
  /* качели */
  c.save();c.translate(0,0);const q='#d8432f',sw=[[398,806],[438,612],[478,806]],s2=[[520,806],[560,612],[598,806]];
  poly(c,[[398,806],[600,806],[600,820],[380,820]],'#24401966');line(c,sw,'#8f2415',13);line(c,sw,q,9);line(c,s2,'#8f2415',13);line(c,s2,q,9);line(c,[[438,612],[560,612]],'#8f2415',13);line(c,[[438,610],[560,610]],'#f0654e',8);
  line(c,[[474,614],[462,742]],'#3a2a20',2.500);line(c,[[524,614],[512,738]],'#3a2a20',2.500);line(c,[[453,746],[521,740]],'#b67d12',12);line(c,[[453,743],[521,737]],'#ffcf3f',8);c.restore();
  c.restore();
  c.strokeStyle='#3a2414';c.lineWidth=3;rr(c,30,30,540,780,14);c.stroke();
  c.save();c.shadowColor='#7a3a12';c.shadowBlur=0;c.shadowOffsetX=4;c.shadowOffsetY=5;txt(c,'Семейная',300,166,'600 132px Caveat,cursive','#fffdf2');c.restore();
  txt(c,'видеоальбом',300,206,'600 36px Caveat,cursive','#6b3314');
  stripes(c,0,832,FW,48,PAL.home.line);
  logo(c,34,938,'#3a2414',PAL.home.line);txt(c,'PAL · 30 мин',566,938,'700 28px "Sofia Sans Condensed",sans-serif','#3a2414','right');txt(c,'цветная видеокассета',34,968,'500 21px "Sofia Sans Condensed",sans-serif','#6b4a2c','left');
},
night(c,R){
  box(c,0,0,FW,FH,lin(c,0,0,0,FH,'#070a26','#111a4e','#0a0c2a'));
  /* обои */
  for(let y=0;y<11;y++)for(let x=0;x<9;x++){const X=x*74+(y%2)*37-10,Y=y*62+150;c.fillStyle='#1a2766';c.beginPath();c.ellipse(X,Y,9,17,0,0,7);c.fill();for(const s of[-1,1]){c.beginPath();c.ellipse(X+s*13,Y+7,5,11,s*.6,0,7);c.fill()}}
  /* окно */
  box(c,352,176,206,264,'#2c3a86');box(c,364,188,182,240,lin(c,0,188,0,428,'#050720','#1f2c77'));
  for(let i=0;i<60;i++)dot(c,366+R()*178,190+R()*150,.6+R()*1.300,'#fff');
  box(c,364,188,182,240,rad(c,496,246,10,120,'#fff8d055','#fff8d000'));dot(c,496,246,30,'#fff6cf');dot(c,487,240,6,'#e6d9a4');dot(c,505,256,8,'#e6d9a4');dot(c,500,236,3,'#e6d9a4');
  for(const[x,w,y]of[[364,62,330],[430,54,300],[488,58,346]]){box(c,x,y,w,428-y,'#0b0f33');for(let j=0;j<(428-y)/14-1;j++)for(let i=0;i<w/13-1;i++)if(R()<.34)box(c,x+5+i*13,y+7+j*14,7,7,R()<.6?'#ffc96b':'#8fd4ff')}
  box(c,451,188,8,240,'#2c3a86');box(c,364,290,182,7,'#2c3a86');box(c,340,436,230,13,'#3a4aa0');
  for(const s of[0,1]){const x=s?520:338;c.fillStyle=lin(c,x,0,x+66,0,'#3d2b7c','#5a3fa8','#3d2b7c');c.beginPath();c.moveTo(x,160);for(let y=160;y<500;y+=10)c.lineTo(x+(s?0:62)+(s?Math.sin(y*.05)*5:Math.sin(y*.04)*6)-(s?0:(y>380?(y-380)*.12:0)),y);c.lineTo(x+(s?66:0),500);c.lineTo(x+(s?66:0),160);c.fill();for(let i=1;i<5;i++)line(c,[[x+i*12,164],[x+i*12+3,494]],'#2b1d60',2)}
  box(c,326,152,256,12,'#8a6a3a');dot(c,326,158,10,'#b58a4a');dot(c,582,158,10,'#b58a4a');
  /* свет от телевизора */
  box(c,0,300,FW,696,rad(c,262,600,90,470,[0,'#6fd0ff77'],[.5,'#3f78ff2e'],[1,'#3f78ff00']));
  /* тумба */
  box(c,20,776,500,120,lin(c,0,776,0,896,'#5d3a24','#3b2215'));for(let i=0;i<26;i++)box(c,20+R()*420,780+R()*112,40+R()*120,1.300,'#2a170d99');box(c,8,764,524,18,lin(c,0,764,0,782,'#9a6a41','#5d3a24'));for(const x of[40,282]){c.strokeStyle='#26140a';c.lineWidth=3;c.strokeRect(x,800,216,76);dot(c,x+108,838,7,'#d2a452')}
  /* телевизор */
  c.fillStyle='#0006';c.beginPath();c.ellipse(266,768,236,14,0,0,7);c.fill();
  rr(c,46,452,432,312,26);c.fillStyle=lin(c,46,452,46,764,'#8a5a34','#5b3319');c.fill();for(let i=0;i<44;i++)box(c,56+R()*380,458+R()*298,20+R()*80,1.200,'#3c1f0e66');
  rr(c,60,466,404,284,20);c.fillStyle='#15120f';c.fill();
  const tx=78,ty=484,tw=290,th=248;c.save();rr(c,tx,ty,tw,th,36);c.clip();
  box(c,tx,ty,tw,th,'#8b93a6');for(let i=0;i<=12;i++){box(c,tx+i*tw/12-1,ty,2,th,'#eef3ff');box(c,tx,ty+i*th/10-1,tw,2,'#eef3ff')}
  c.save();c.beginPath();c.arc(tx+tw/2,ty+th/2,106,0,7);c.clip();['#f2f2f2','#e7d52f','#2fd0d4','#3fc556','#cf46c9','#e03b2f','#2f4fe0'].forEach((f,i)=>box(c,tx+39+i*30.4,ty,31,140,f));['#111','#333','#666','#999','#ccc','#fff'].forEach((f,i)=>box(c,tx+39+i*36,ty+140,36.500,34,f));box(c,tx+39,ty+174,212,26,'#111');for(let i=0;i<34;i++)box(c,tx+44+i*i*.18+i*.2,ty+176,i*.1+1,22,'#fff');box(c,tx+39,ty+200,212,40,'#f2f2f2');c.restore();
  c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(tx+tw/2,ty+th/2,106,0,7);c.stroke();box(c,tx+92,ty+104,106,24,'#111');txt(c,'03:00',tx+tw/2,ty+124,'24px VT323,monospace','#fff');
  for(let y=0;y<th;y+=4)box(c,tx,ty+y,tw,1.500,'#0003');box(c,tx,ty,tw,th,rad(c,tx+tw*.4,ty+th*.35,20,220,'#bfeaff55','#0000','#0009'));poly(c,[[tx+18,ty],[tx+120,ty],[tx+20,ty+150],[tx,ty+150],[tx,ty+20]],'#ffffff26');c.restore();
  for(let i=0;i<9;i++)box(c,386,642+i*9,60,4,'#3a332c');for(const y of[512,568]){dot(c,416,y,22,'#2b2621');dot(c,416,y,17,'#7e7568');line(c,[[416,y],[416+11,y-11]],'#1a1613',4)}dot(c,392,616,4.500,'#ff4b36');for(let i=0;i<3;i++)box(c,408+i*14,611,9,10,'#8d8373');
  line(c,[[252,452],[150,330]],'#c9ced8',4);line(c,[[272,452],[330,300]],'#c9ced8',4);dot(c,150,330,6,'#fff');dot(c,330,300,6,'#fff');c.fillStyle='#2b2621';c.beginPath();c.ellipse(262,452,36,12,0,Math.PI,0);c.fill();
  /* кот */
  c.fillStyle='#05071c';c.beginPath();c.ellipse(528,842,48,58,0,0,7);c.fill();dot(c,522,772,32,'#05071c');poly(c,[[494,760],[490,722],[518,744]],'#05071c');poly(c,[[528,742],[552,720],[552,760]],'#05071c');line(c,[[566,884],[592,868],[586,826],[596,806]],'#05071c',13);line(c,[[490,786],[486,836]],'#6fd0ff',2);dot(c,508,770,4.500,'#c9ff5a');dot(c,530,770,4.500,'#c9ff5a');box(c,507,767,2,7,'#05071c');box(c,529,767,2,7,'#05071c');
  box(c,0,896,FW,100,'#060820');
  c.save();c.shadowColor='#3fb6ff';c.shadowBlur=34;for(let i=0;i<2;i++){txt(c,'НОЧНОЙ',30,98,'82px "Russo One",sans-serif','#dff6ff','left');txt(c,'ЭФИР',30,176,'82px "Russo One",sans-serif','#dff6ff','left')}c.restore();
  txt(c,'после последних новостей',32,212,'500 25px "Sofia Sans Condensed",sans-serif','#7fb7ff','left');
  logo(c,30,956,'#9fdcff',PAL.night.line);txt(c,'PAL · 30 мин',570,956,'700 28px "Sofia Sans Condensed",sans-serif','#9fdcff','right');
},
beach(c,R){
  box(c,0,0,FW,FH,lin(c,0,0,0,560,'#ff6f61','#ff9a6b','#ffc98a','#ffe3ae'));
  box(c,0,0,FW,600,rad(c,300,430,60,430,[0,'#fff6d0'],[.25,'#ffe39a99'],[1,'#ffe39a00']));
  for(let i=0;i<30;i++){const a=-Math.PI*i/29;c.fillStyle=i%2?'#ffffff12':'#ffffff00';c.beginPath();c.moveTo(300,430);c.arc(300,430,760,a,a+Math.PI/29);c.fill()}
  dot(c,300,430,134,lin(c,0,300,0,560,'#fffbe0','#ffd34d','#ff7a3c'));
  for(let i=0;i<8;i++){const y=90+R()*210,x=R()*600;for(let j=0;j<7;j++){c.fillStyle='#fff3dd4d';c.beginPath();c.ellipse(x+j*26-80,y+R()*9,38,5+R()*6,0,0,7);c.fill()}}
  /* море */
  box(c,0,492,FW,250,lin(c,0,492,0,742,'#f59a5e','#3fa39b','#137a82'));
  for(let i=0;i<700;i++){const k=R(),y=494+k*k*236,w=(6+k*46)*(.4+R()),near=Math.abs(R()-.5)*2,x=R()<.45?300+(R()-.5)*(150+k*190)*near:R()*600;box(c,x-w/2,y,w,1+k*3,R()<.5?'#fff3c466':(R()<.5?'#0c5f6a55':'#ffd27a77'))}
  /* парусники, остров */
  c.fillStyle='#8a4a52';c.beginPath();c.moveTo(20,494);c.quadraticCurveTo(70,452,120,470);c.quadraticCurveTo(160,440,214,494);c.fill();
  for(const[x,y,s]of[[440,508,1.2],[508,500,.7]]){poly(c,[[x-26*s,y],[x+26*s,y],[x+17*s,y+11*s],[x-18*s,y+11*s]],'#7a1f2b');poly(c,[[x,y-4],[x,y-70*s],[x+30*s,y-6]],'#fff7e6');poly(c,[[x-4*s,y-4],[x-4*s,y-54*s],[x-22*s,y-6]],'#ffd9b0')}
  /* прибой и песок */
  c.fillStyle='#fff4df';c.beginPath();c.moveTo(0,722);for(let x=0;x<=600;x+=6)c.lineTo(x,712+Math.sin(x*.021)*13+Math.sin(x*.07)*4);c.lineTo(600,800);c.lineTo(0,800);c.fill();
  c.fillStyle=lin(c,0,730,0,996,'#f7d59a','#e8b46c');c.beginPath();c.moveTo(0,742);for(let x=0;x<=600;x+=6)c.lineTo(x,730+Math.sin(x*.021+.3)*13+Math.sin(x*.06)*3);c.lineTo(600,996);c.lineTo(0,996);c.fill();
  for(let i=0;i<2200;i++)box(c,R()*600,752+R()*244,1.600,1.600,R()<.5?'#c98f4a88':'#fff0c899');
  /* полотенце */
  c.save();c.translate(232,838);c.transform(1,-.1,-.5,1,0,0);for(let i=0;i<9;i++)box(c,i*24,0,24,74,i%2?'#fff7e6':'#e8503a');for(let i=0;i<27;i++)box(c,-7,i*2.8,7,1.300,'#fff7e6');c.restore();
  /* магнитофон */
  c.save();c.translate(306,772);poly(c,[[-4,92],[176,92],[204,104],[14,104]],'#a86d3466');rr(c,0,0,172,92,8);c.fillStyle=lin(c,0,0,0,92,'#5a5f6b','#2b2e37');c.fill();line(c,[[18,0],[24,-22],[148,-22],[154,0]],'#3a3e49',7);box(c,8,7,156,12,'#1c1f27');for(let i=0;i<13;i++)box(c,14+i*11,11,1.500,5,'#ffcf6b');box(c,92,8,3,10,'#ff4b36');for(const x of[36,136]){dot(c,x,54,29,'#16181f');dot(c,x,54,25,'#3d424e');for(let r=21;r>4;r-=5){c.strokeStyle='#14161c';c.lineWidth=2;c.beginPath();c.arc(x,54,r,0,7);c.stroke()}dot(c,x,54,6,'#aeb4c2')}box(c,70,28,32,24,'#10131a');dot(c,79,40,5,'#ddd');dot(c,93,40,5,'#ddd');for(let i=0;i<5;i++)box(c,69+i*7,60,5,9,i?'#c9cdd8':'#ff4b36');c.restore();
  /* зонт */
  line(c,[[128,906],[166,640]],'#fff3dc',9);line(c,[[131,906],[169,640]],'#c99a62',2.500);
  c.save();c.translate(170,640);c.rotate(.14);for(let i=0;i<8;i++){const a=Math.PI+i*Math.PI/8;c.fillStyle=['#e8503a','#fff3dc','#1f9a9c','#fff3dc'][i%4];c.beginPath();c.moveTo(0,-4);c.ellipse(0,26,158,120,0,a,a+Math.PI/8+.01);c.fill()}for(let i=0;i<8;i++){const a=Math.PI+(i+.5)*Math.PI/8;c.fillStyle=['#c33c29','#eadcbc','#157a7c','#eadcbc'][i%4];c.beginPath();c.arc(Math.cos(a)*158*.985,26+Math.sin(a)*3,15,0,Math.PI);c.fill()}c.fillStyle='#0000001c';c.beginPath();c.ellipse(0,26,158,120,0,-Math.PI/2,0);c.lineTo(0,26);c.fill();dot(c,0,-96,7,'#7a1f2b');c.restore();
  c.fillStyle='#a8652f55';c.beginPath();c.ellipse(150,910,120,15,0,0,7);c.fill();
  /* мяч и звезда */
  dot(c,64,872,30,'#fff7e6');for(let i=0;i<3;i++){c.fillStyle=['#e8503a','#ffd34d','#1f9a9c'][i];c.beginPath();c.moveTo(64,872);c.arc(64,872,30,i*2.1,i*2.1+1.05);c.fill()}dot(c,54,860,7,'#ffffffaa');
  c.save();c.translate(548,910);c.rotate(.4);c.fillStyle='#d8432f';c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?10:24;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.fill();c.restore();
  /* пальма */
  for(let i=0;i<22;i++){const k=i/21;box(c,604-k*48-9,420-k*330,20,17,i%2?'#7a3b2a':'#96503a')}
  for(let i=0;i<11;i++){const a=Math.PI*.62+i*.24,L=150+R()*40;c.save();c.translate(556,92);c.rotate(a);for(let j=0;j<26;j++){const k=j/25,y=k*k*56;poly(c,[[k*L,y],[k*L+9,y+2],[k*L+16,y+34*(1-k*.6)]],j%2?'#6d2030':'#8c2a36');poly(c,[[k*L,y],[k*L+9,y+2],[k*L+18,y-20*(1-k*.6)]],'#5a1828')}c.restore()}
  for(const[x,y,s]of[[92,330,1],[168,298,.7],[222,344,.6]]){c.strokeStyle='#7a1f2b';c.lineWidth=3.500*s;c.beginPath();c.moveTo(x-22*s,y-8*s);c.quadraticCurveTo(x-9*s,y-13*s,x,y);c.quadraticCurveTo(x+9*s,y-13*s,x+22*s,y-8*s);c.stroke()}
  /* растр */
  c.fillStyle='#7a1f2b14';for(let y=0;y<166;y++)for(let x=0;x<100;x++){c.beginPath();c.arc(x*6+(y%2)*3,y*6,1.500,0,7);c.fill()}
  c.save();c.shadowColor='#b3262f';c.shadowOffsetX=6;c.shadowOffsetY=6;txt(c,'ПЛЯЖ',34,150,'104px "Dela Gothic One",sans-serif','#fff8e2','left');c.restore();
  c.save();c.translate(118,236);c.rotate(-.08);txt(c,'’89',0,0,'600 118px Caveat,cursive','#fff8e2');c.restore();
  logo(c,30,964,'#7a1f2b',PAL.beach.line);txt(c,'PAL · 30 мин',570,964,'700 28px "Sofia Sans Condensed",sans-serif','#7a1f2b','right');
},
guard(c,R){
  box(c,0,0,FW,FH,'#0c100d');
  const vx=318,vy=470,sh=(v)=>`rgb(${v*.86|0},${v|0},${v*.9|0})`;
  const at=(x,y,k)=>[vx+(x-vx)*k,vy+(y-vy)*k];
  /* коридор: стены, пол, потолок сегментами к точке схода */
  const Z=[1,.72,.53,.4,.31,.245,.2,.166,.14];
  for(let i=0;i<Z.length-1;i++){const a=Z[i],b=Z[i+1],l=92-i*5+(i%2?26:0);
    poly(c,[at(-60,-40,a),at(660,-40,a),at(660,-40,b),at(-60,-40,b)],sh(l*.62));
    poly(c,[at(-60,1010,a),at(660,1010,a),at(660,1010,b),at(-60,1010,b)],sh(l*.5+(i%2?18:0)));
    poly(c,[at(-60,-40,a),at(-60,1010,a),at(-60,1010,b),at(-60,-40,b)],sh(l*.86));
    poly(c,[at(660,-40,a),at(660,1010,a),at(660,1010,b),at(660,-40,b)],sh(l*.72));
    poly(c,[at(-60,560,a),at(-60,1010,a),at(-60,1010,b),at(-60,560,b)],sh(l*.55));poly(c,[at(660,560,a),at(660,1010,a),at(660,1010,b),at(660,560,b)],sh(l*.45));
    for(const s of[-60,660]){const m=a+(b-a)*.22,n=a+(b-a)*.78;poly(c,[at(s,200,m),at(s,1010,m),at(s,1010,n),at(s,200,n)],sh(l*.34));poly(c,[at(s,225,a+(b-a)*.28),at(s,1010,a+(b-a)*.28),at(s,1010,a+(b-a)*.72),at(s,225,a+(b-a)*.72)],sh(l*.48));const h=at(s,640,a+(b-a)*(s<0?.66:.34));dot(c,h[0],h[1],6*a,sh(190))}
    if(i%2===0){const m=a+(b-a)*.3,n=a+(b-a)*.8;poly(c,[at(190,-40,m),at(430,-40,m),at(430,-40,n),at(190,-40,n)],i===2?sh(70):'#eefdf0');if(i!==2){const g=at(310,-40,(m+n)/2);c.fillStyle=rad(c,g[0],g[1]+8,4,210*a,'#e6ffe988','#e6ffe900');c.fillRect(0,0,FW,FH);const f=at(310,1010,(m+n)/2);c.fillStyle=rad(c,f[0],f[1],4,180*a,'#dff7e244','#dff7e200');c.fillRect(0,0,FW,FH)}}
  }
  const e=Z.at(-1);poly(c,[at(-60,-40,e),at(660,-40,e),at(660,1010,e),at(-60,1010,e)],sh(30));
  box(c,vx-22,vy-26,44,104,'#dff0e2');c.fillStyle=rad(c,vx,vy+20,8,150,'#e9ffec99','#e9ffec00');c.fillRect(vx-170,vy-150,340,340);
  /* тот, кто стоит в конце */
  const px=vx+2,py=vy+78;poly(c,[[px-7,py],[px+9,py],[px+62,py+330],[px-70,py+330]],'#00000070');
  c.fillStyle='#050705';c.beginPath();c.ellipse(px,py-70,8,10,0,0,7);c.fill();poly(c,[[px-15,py-56],[px+15,py-56],[px+13,py-16],[px+8,py],[px+2,py],[px,py-16],[px-2,py],[px-8,py],[px-13,py-16]],'#050705');line(c,[[px-14,py-54],[px-17,py-14]],'#050705',4.500);line(c,[[px+14,py-54],[px+17,py-14]],'#050705',4.500);
  dot(c,px-3,py-71,1.100,'#eafff0');dot(c,px+3,py-71,1.100,'#eafff0');
  /* каталка */
  c.save();c.translate(86,742);poly(c,[[0,0],[118,-34],[150,-10],[34,30]],sh(150));poly(c,[[34,30],[150,-10],[150,0],[34,42]],sh(80));for(const[x,y]of[[8,4],[36,38],[146,0]])line(c,[[x,y],[x,y+74]],sh(120),4);for(const[x,y]of[[8,80],[36,114],[146,76]])dot(c,x,y,8,sh(40));c.restore();
  /* помехи съёмки */
  c.fillStyle=rad(c,300,470,220,720,[0,'#0000'],[1,'#000d']);c.fillRect(0,0,FW,FH);
  for(let y=0;y<FH;y+=4)box(c,0,y,FW,1.500,'#00000055');
  for(let i=0;i<9000;i++)box(c,R()*FW,R()*FH,1+R()*3,1.300,R()<.5?'#dfffe622':'#00000033');
  for(const y of[316,640])for(let i=0;i<260;i++)box(c,R()*FW,y+(R()-.5)*(R()*34),8+R()*50,1.600,`rgba(225,250,230,${R()*.5})`);
  line(c,[[34,120],[34,86],[68,86]],'#dfeee2',4);line(c,[[566,120],[566,86],[532,86]],'#dfeee2',4);line(c,[[34,800],[34,834],[68,834]],'#dfeee2',4);line(c,[[566,800],[566,834],[532,834]],'#dfeee2',4);
  dot(c,62,122,10,'#ff3a28');txt(c,'REC',82,133,'40px VT323,monospace','#eafff0','left');txt(c,'КАМ 04',548,133,'34px Tiny5,monospace','#eafff0','right');txt(c,'03:14:07',548,816,'44px VT323,monospace','#eafff0','right');
  box(c,0,852,FW,144,'#0b0f0c');box(c,0,0,FW,70,'#0b0f0c');
  txt(c,'ОХРАНА',300,944,'116px Tiny5,monospace','#d5ecda');
  logo(c,30,46,'#c4dccb',PAL.guard.line);txt(c,'PAL · 30 мин',570,46,'700 28px "Sofia Sans Condensed",sans-serif','#c4dccb','right');txt(c,'объект под наблюдением',300,978,'500 24px "Sofia Sans Condensed",sans-serif','#7f9986');
},
pirate(c,R){
  box(c,0,0,FW,FH,lin(c,0,0,FW,FH,'#bd9058','#a67945','#8d6336'));
  for(let x=0;x<FW;x+=7)box(c,x,0,2,FH,`rgba(70,42,16,${.06+R()*.08})`);
  for(let i=0;i<900;i++)box(c,R()*FW,R()*FH,2+R()*16,1,R()<.5?'#6d482355':'#e0b67c55');
  /* ксерокопия плаката */
  c.save();c.translate(300,500);c.rotate(-.035);c.shadowColor='#0008';c.shadowBlur=18;c.shadowOffsetY=6;box(c,-236,-246,472,560,'#eeeade');c.shadowColor='transparent';
  c.save();c.beginPath();c.rect(-220,-230,440,470);c.clip();box(c,-220,-230,440,470,lin(c,0,-230,0,240,'#2b2b2b','#8a8a88','#e8e6df'));
  const ex=40,ey=0;for(let i=0;i<60;i++){const a=R()*7,l=130+R()*260;poly(c,[[ex+Math.cos(a-.03)*40,ey+Math.sin(a-.03)*40],[ex+Math.cos(a)*l,ey+Math.sin(a)*l],[ex+Math.cos(a+.03)*40,ey+Math.sin(a+.03)*40]],R()<.6?'#f6f4ecaa':'#9c9a93aa')}
  for(let i=0;i<120;i++){const a=R()*7,d=R()*116;dot(c,ex+Math.cos(a)*d,ey+Math.sin(a)*d*.9,16+R()*30,['#fbfaf4','#dedbd0','#b7b4aa','#6f6d67'][Math.min(3,d/40+R()*1.400|0)])}
  for(let i=0;i<40;i++){const a=R()*7,d=130+R()*150;c.save();c.translate(ex+Math.cos(a)*d,ey+Math.sin(a)*d);c.rotate(a);box(c,-9,-3,8+R()*20,4+R()*6,'#1d1d1d');c.restore()}
  /* город, вертолёт, герой */
  for(let x=-220;x<220;x+=34){const h=60+R()*110;box(c,x,240-h,32,h,'#1a1a1a');for(let j=0;j<h/13-1;j++)for(let i=0;i<3;i++)if(R()<.4)box(c,x+5+i*9,246-h+j*13,5,6,'#cfccc0')}
  c.save();c.translate(-132,-150);c.rotate(.16);c.fillStyle='#101010';c.beginPath();c.ellipse(0,0,44,19,0,0,7);c.fill();poly(c,[[30,-8],[112,-6],[112,2],[30,8]],'#101010');poly(c,[[104,-26],[118,-26],[114,4],[102,4]],'#101010');line(c,[[-86,-28],[92,-28]],'#101010',4);box(c,-3,-28,6,14,'#101010');line(c,[[-34,28],[36,28]],'#101010',4);poly(c,[[-38,-4],[-18,-13],[-16,2],[-36,4]],'#d9d6ca');c.restore();
  c.save();c.translate(-52,92);poly(c,[[-40,150],[-30,-6],[-54,-16],[-44,-46],[44,-46],[58,-14],[36,-4],[42,150],[10,150],[2,50],[-6,150]],'#0a0a0a');dot(c,0,-70,25,'#0a0a0a');poly(c,[[-25,-82],[0,-106],[28,-84],[32,-66],[-29,-72]],'#0a0a0a');line(c,[[48,-34],[92,-4],[138,-40]],'#0a0a0a',21);poly(c,[[128,-58],[196,-76],[200,-62],[146,-44],[150,-20],[136,-22]],'#0a0a0a');line(c,[[-46,-34],[-78,16],[-52,54]],'#0a0a0a',20);line(c,[[-22,-46],[20,60]],'#45433e',6);c.restore();
  c.globalCompositeOperation='multiply';c.fillStyle='#55524a';for(let y=0;y<94;y++)for(let x=0;x<88;x++){c.beginPath();c.arc(-220+x*5+(y%2)*2.500,-230+y*5,.9+R()*.5,0,7);c.fill()}c.globalCompositeOperation='source-over';
  for(let i=0;i<7;i++)box(c,-220,-230+R()*470,440,1+R()*3,R()<.5?'#fff9':'#0005');c.restore();
  txt(c,'БОЕВИК · 2 СЕРИИ',0,284,'700 40px "Sofia Sans Condensed",sans-serif','#1d1d1d');for(let i=0;i<40;i++)box(c,-236+R()*472,-246+R()*560,1+R()*3,1+R()*3,'#1118');c.restore();
  /* скотч */
  for(const[x,y,a,w]of[[86,246,-.7,140],[520,250,.62,140],[90,790,.6,130],[514,786,-.64,130]]){c.save();c.translate(x,y);c.rotate(a);box(c,-w/2,-20,w,40,'#f3e3b2b0');for(let i=0;i<20;i++)box(c,-w/2+R()*w,-20,1,40,'#c9a86433');for(let i=0;i<10;i++){poly(c,[[-w/2,-20+i*4],[-w/2-4,-18+i*4],[-w/2,-16+i*4]],'#f3e3b2b0');poly(c,[[w/2,-20+i*4],[w/2+4,-18+i*4],[w/2,-16+i*4]],'#f3e3b2b0')}c.restore()}
  /* надпись маркером на пластыре */
  c.save();c.translate(296,136);c.rotate(-.05);c.shadowColor='#0006';c.shadowBlur=8;c.shadowOffsetY=3;box(c,-250,-78,500,140,'#f7f3e6');c.shadowColor='transparent';for(let i=0;i<5;i++)box(c,-250,-50+i*27,500,1.500,'#9fb4d655');for(let i=0;i<3;i++)txt(c,'Пиратка',R()*3-4,32+R()*3,'600 150px Caveat,cursive','#1f37b0');c.restore();
  /* след кружки, печать, наклейка */
  c.save();c.globalAlpha=.5;for(let i=0;i<5;i++){c.strokeStyle='#4f2c0e55';c.lineWidth=3+R()*4;c.beginPath();c.arc(508+R()*3,884+R()*3,62+R()*5,R()*6,5+R()*6);c.stroke()}c.restore();
  c.save();c.translate(442,684);c.rotate(-.32);c.globalAlpha=.86;c.strokeStyle='#c3271d';c.lineWidth=7;rr(c,-122,-46,244,92,10);c.stroke();c.lineWidth=2.500;rr(c,-112,-36,224,72,6);c.stroke();txt(c,'КОПИЯ №7',0,13,'37px "Russo One",sans-serif','#c3271d');c.globalCompositeOperation='destination-out';c.restore();
  c.save();c.translate(112,886);c.rotate(.06);dot(c,0,0,58,'#f2d22e');c.strokeStyle='#20170d';c.lineWidth=3;c.beginPath();c.arc(0,0,51,0,7);c.stroke();txt(c,'перевод',0,-8,'700 26px "Sofia Sans Condensed",sans-serif','#20170d');txt(c,'одноголосый',0,16,'700 18px "Sofia Sans Condensed",sans-serif','#20170d');c.restore();
  logo(c,206,904,'#20170d',PAL.pirate.line);txt(c,'PAL · 30 мин · не стирать!',206,940,'600 34px Caveat,cursive','#1f37b0','left');
},
disco(c,R){
  box(c,0,0,FW,FH,lin(c,0,0,0,FH,'#12041f','#2a0b4a','#3b0d52'));
  const bx=300,by=356;
  c.globalCompositeOperation='lighter';
  for(let i=0;i<22;i++){const a=i*.2856+.1,f=['#ff2f9a','#7a3cff','#2fd0ff','#c6ff2e'][i%4];c.fillStyle=rad(c,bx,by,110,820,f+'7a',f+'00');c.beginPath();c.moveTo(bx,by);c.arc(bx,by,900,a,a+.085);c.fill()}
  for(let i=0;i<46;i++){const x=R()*600,y=R()*820,r=7+R()*26,f=['#ff2f9a','#7a3cff','#2fd0ff','#ffd34d'][R()*4|0];c.fillStyle=rad(c,x,y,r*.2,r,f+'66',f+'33',f+'00');c.fillRect(x-r,y-r,r*2,r*2)}
  c.globalCompositeOperation='source-over';
  /* шар из зеркал */
  line(c,[[bx,0],[bx,by-150]],'#b9b2cc',5);box(c,bx-17,by-164,34,22,'#8f88a6');
  dot(c,bx,by,152,'#1a0d2c');
  for(let la=-8;la<=8;la++){const p=la*.185,cy=Math.sin(p),cr=Math.cos(p),n=Math.max(6,Math.round(34*cr));for(let i=0;i<n;i++){const t0=-Math.PI/2+i*Math.PI/n,t1=t0+Math.PI/n*.9,X0=Math.sin(t0)*cr,X1=Math.sin(t1)*cr,p1=p+.165,c1=Math.cos(p1),s1=Math.sin(p1),X2=Math.sin(t1)*c1,X3=Math.sin(t0)*c1;
    const nx=(X0+X1)/2,nz=Math.cos((t0+t1)/2)*cr,L=Math.max(0,nx*-.5+cy*-.62+nz*.6);let v=40+L*150+R()*80;const f=R();let col=`rgb(${v*.92|0},${v*.88|0},${Math.min(255,v*1.1)|0})`;if(f<.13)col='#ff4fb0';else if(f<.23)col='#5fdcff';else if(f<.3)col='#c6ff2e';else if(f<.38)col='#8b5cff';else if(L>.72&&f>.7)col='#fff';
    if(s1<1)poly(c,[[bx+X0*150,by+cy*150],[bx+X1*150,by+cy*150],[bx+X2*150,by+s1*150],[bx+X3*150,by+s1*150]],col)}}
  c.fillStyle=rad(c,bx-50,by-60,20,200,[0,'#ffffff22'],[.5,'#0000'],[1,'#05000fcc']);c.beginPath();c.arc(bx,by,151,0,7);c.fill();
  const flare=(x,y,s)=>{c.globalCompositeOperation='lighter';c.fillStyle=rad(c,x,y,0,s,'#ffffffcc','#ffb0e633','#0000');c.fillRect(x-s,y-s,s*2,s*2);for(const a of[0,Math.PI/2])poly(c,[[x-Math.cos(a)*s*1.700,y-Math.sin(a)*s*1.700],[x-Math.sin(a)*3,y+Math.cos(a)*3],[x+Math.cos(a)*s*1.700,y+Math.sin(a)*s*1.700],[x+Math.sin(a)*3,y-Math.cos(a)*3]],'#ffffffd0');c.globalCompositeOperation='source-over'};
  flare(bx-62,by-74,54);flare(bx+70,by-20,30);flare(bx-16,by+62,24);
  /* колонки */
  for(const s of[0,1]){const x=s?468:12;box(c,x,520,120,330,lin(c,x,0,x+120,0,'#0a0412','#241038','#0a0412'));c.strokeStyle='#4d2a72';c.lineWidth=3;c.strokeRect(x+4,524,112,322);for(const[y,r]of[[578,34],[682,48],[790,48]]){dot(c,x+60,y,r,'#05010a');dot(c,x+60,y,r*.86,rad(c,x+50,y-10,2,r,'#5b4a78','#1b0f2b'));c.strokeStyle='#05010a';c.lineWidth=2;for(let q=r*.7;q>r*.3;q-=6){c.beginPath();c.arc(x+60,y,q,0,7);c.stroke()}dot(c,x+60,y,r*.26,'#ff2f9a')}}
  /* дым и танцпол */
  c.globalCompositeOperation='lighter';for(let i=0;i<50;i++){const x=R()*600,y=690+R()*130;c.fillStyle=rad(c,x,y,4,90,i%2?'#ff2f9a1c':'#4f7dff1c','#0000');c.fillRect(x-90,y-90,180,180)}c.globalCompositeOperation='source-over';
  /* толпа */
  const man=(x,y,s,f,up)=>{dot(c,x,y,17*s,f);c.fillStyle=f;c.beginPath();c.moveTo(x-36*s,y+150*s);c.quadraticCurveTo(x-40*s,y+22*s,x,y+19*s);c.quadraticCurveTo(x+40*s,y+22*s,x+36*s,y+150*s);c.fill();const a=up?[[x-28*s,y+36*s],[x-46*s,y-6*s],[x-(26+R()*22)*s,y-(50+R()*16)*s]]:[[x-28*s,y+36*s],[x-54*s,y+52*s],[x-50*s,y+14*s]];line(c,a,f,12*s);const b=R()<.65?[[x+28*s,y+36*s],[x+48*s,y-4*s],[x+(22+R()*30)*s,y-(48+R()*20)*s]]:[[x+28*s,y+36*s],[x+58*s,y+44*s],[x+70*s,y+10*s]];line(c,b,f,12*s)};
  for(let i=0;i<9;i++)man(20+i*70+R()*20,722+R()*20,.72,'#5a1f7a',R()<.7);for(let i=0;i<8;i++)man(6+i*84+R()*26,764+R()*22,.95,'#300d4a',R()<.7);
  for(let i=0;i<7;i++){const x=20+i*96+R()*26,y=824+R()*18;man(x,y,1.250,'#0b0214',R()<.75);if(i%2)poly(c,[[x-22,y-8],[x-27,y-38],[x+2,y-27],[x+28,y-36],[x+22,y-6]],'#0b0214')}
  box(c,0,896,FW,100,'#0b0214');
  c.save();c.textAlign='center';const F=fit(c,'ДИСКОТЕКА',548,s=>s+'px "Russo One",sans-serif',110);c.font=F;c.lineJoin='round';c.shadowColor='#ff2f9a';c.shadowBlur=30;c.strokeStyle='#ff2f9a';c.lineWidth=9;c.strokeText('ДИСКОТЕКА',300,120);c.shadowBlur=12;c.strokeStyle='#ffd6ee';c.lineWidth=3.500;c.strokeText('ДИСКОТЕКА',300,120);c.restore();
  c.save();c.shadowColor='#c6ff2e';c.shadowBlur=14;txt(c,'до утра',300,172,'600 52px Caveat,cursive','#e4ff8f');c.restore();
  logo(c,30,956,'#ff8fd0',PAL.disco.line);txt(c,'PAL · 30 мин',570,956,'700 28px "Sofia Sans Condensed",sans-serif','#ff8fd0','right');
}};

const memo={};
const base=look=>{if(memo[look])return memo[look];const e=mk(FW,FH),c=e.getContext('2d');DRAW[look](c,rnd(look.length*977+look.charCodeAt(0)*31));worn(c,FW,FH,look.charCodeAt(1)*77);return memo[look]=e};
const clone=e=>{const n=mk(e.width,e.height);n.getContext('2d').drawImage(e,0,0);return n};
/* бумажка с подписью от руки */
const sticker=(c,t,x,y,w,h,p,a=0)=>{c.save();c.translate(x,y);c.rotate(a);c.shadowColor='#0007';c.shadowBlur=7;c.shadowOffsetY=3;box(c,-w/2,-h/2,w,h,p.lab);c.shadowColor='transparent';stripes(c,-w/2,h/2-9,w,9,p.line);for(let i=0;i<2;i++)box(c,-w/2+10,-h/2+h*(.4+i*.3),w-20,1.200,'#7f92b855');txt(c,t,0,h*.17,fit(c,t,w-26,s=>`600 ${s}px Caveat,cursive`,h*.78),p.pen);c.restore()};
/* ---------- своя картинка ----------
   Обложка собирается из трёх слоёв: что под картинкой, сама картинка в окне и что поверх неё. Так её можно двигать пальцем
   без перерисовки всего остального. fit: m — «в рамке» или «на всю», z — увеличение, x и y — какая точка картинки в центре окна, r — четверти оборота */
const FIT={m:'full',z:1,x:.5,y:.5,r:0},lim=(v,a,b)=>a>b?.5:Math.max(a,Math.min(b,v)),sz=i=>[i.naturalWidth||i.width,i.naturalHeight||i.height];
const lay=(i,W,H,f)=>{let[iw,ih]=sz(i);if(f.r&1)[iw,ih]=[ih,iw];const k=Math.max(W/iw,H/ih)*f.z,a=W/2/(iw*k),b=H/2/(ih*k);return{k,iw,ih,x:lim(f.x,a,1-a),y:lim(f.y,b,1-b)}};
const into=(c,w,fn)=>{c.save();c.translate(w.x+w.w/2,w.y+w.h/2);c.rotate(w.a||0);fn(-w.w/2,-w.h/2);c.restore()};
const place=(c,i,w,f)=>into(c,w,(X,Y)=>{
  const q=lay(i,w.w,w.h,f),[a,b]=sz(i);if(w.r)rr(c,X,Y,w.w,w.h,w.r);else{c.beginPath();c.rect(X,Y,w.w,w.h)}c.clip();c.imageSmoothingQuality='high';
  c.translate((.5-q.x)*q.iw*q.k,(.5-q.y)*q.ih*q.k);c.rotate((f.r||0)*Math.PI/2);c.scale(q.k,q.k);c.drawImage(i,-a/2,-b/2)});
const blend=(e,p,i,f)=>{const c=e.getContext('2d');c.drawImage(p.under,0,0);if(i)place(c,i,p.win,{...FIT,...f});c.drawImage(p.over,0,0);return e};
/* окно под картинку у каждой кассеты своё: экран телевизора, камера охраны, плакат или наклеенный снимок */
const WIN={
  home:{x:66,y:238,w:468,h:496,a:-.014,mat:'#fffdf6',tag:[300,792,310,72,.012]},
  beach:{x:82,y:268,w:436,h:462,a:.022,mat:'#fffdf6',tag:[300,790,310,70,-.02]},
  disco:{x:84,y:218,w:432,h:500,r:16,neon:1,tag:[300,788,310,70,-.015]},
  night:{x:78,y:484,w:290,h:248,r:36,tv:1},guard:{x:0,y:70,w:600,h:782,cam:1},pirate:{x:80,y:270,w:440,h:470,a:-.035,tape:1}};
const OVER={
  mat(c,w){into(c,w,(X,Y)=>{c.strokeStyle='#0004';c.lineWidth=3;c.strokeRect(X,Y,w.w,w.h);for(const[a,b]of[[1,1],[-1,1],[1,-1],[-1,-1]])corner(c,-a*(w.w/2+20),-b*(w.h/2+20),a,b)})},
  neon(c,w){into(c,w,(X,Y)=>{c.lineJoin='round';for(const[f,l,q]of[['#ff2f9a',9,30],['#ffd6ee',3.5,12]]){c.shadowColor='#ff2f9a';c.shadowBlur=q;c.strokeStyle=f;c.lineWidth=l;rr(c,X-5,Y-5,w.w+10,w.h+10,20);c.stroke()}})},
  tv(c,w){into(c,w,(X,Y)=>{rr(c,X,Y,w.w,w.h,w.r);c.clip();for(let y=0;y<w.h;y+=4)box(c,X,Y+y,w.w,1.5,'#0003');box(c,X,Y,w.w,w.h,rad(c,X+w.w*.4,Y+w.h*.35,20,230,'#bfeaff40','#0000','#0009'));poly(c,[[X+18,Y],[X+120,Y],[X+20,Y+150],[X,Y+150],[X,Y+20]],'#ffffff26')})},
  cam(c,w){const R=rnd(3);
    c.fillStyle=rad(c,300,470,260,640,[0,'#0000'],[1,'#000b']);c.fillRect(0,w.y,FW,w.h);for(let y=w.y;y<w.y+w.h;y+=4)box(c,0,y,FW,1.5,'#00000048');for(let i=0;i<3500;i++)box(c,R()*FW,w.y+R()*w.h,1+R()*3,1.3,R()<.5?'#dfffe61c':'#0000002a');
    line(c,[[34,120],[34,86],[68,86]],'#dfeee2',4);line(c,[[566,120],[566,86],[532,86]],'#dfeee2',4);line(c,[[34,800],[34,834],[68,834]],'#dfeee2',4);line(c,[[566,800],[566,834],[532,834]],'#dfeee2',4);
    dot(c,62,122,10,'#ff3a28');txt(c,'REC',82,133,'40px VT323,monospace','#eafff0','left');txt(c,'КАМ 04',548,133,'34px Tiny5,monospace','#eafff0','right');txt(c,'03:14:07',548,816,'44px VT323,monospace','#eafff0','right')},
  tape(c,w){const R=rnd(8);into(c,w,(X,Y)=>{c.strokeStyle='#0005';c.lineWidth=2;c.strokeRect(X,Y,w.w,w.h)});
    for(const[x,y,a,l]of[[86,246,-.7,140],[520,250,.62,140],[90,790,.6,130],[514,786,-.64,130]]){c.save();c.translate(x,y);c.rotate(a);box(c,-l/2,-20,l,40,'#f3e3b2b0');for(let i=0;i<20;i++)box(c,-l/2+R()*l,-20,1,40,'#c9a86433');c.restore()}
    c.save();c.translate(442,684);c.rotate(-.32);c.globalAlpha=.86;c.strokeStyle='#c3271d';c.lineWidth=7;rr(c,-122,-46,244,92,10);c.stroke();c.lineWidth=2.5;rr(c,-112,-36,224,72,6);c.stroke();txt(c,'КОПИЯ №7',0,13,'37px "Russo One",sans-serif','#c3271d');c.restore()}};
const tapeParts=(look,o={})=>{
  const p=PAL[look],over=mk(FW,FH),c=over.getContext('2d');
  if(o.fit?.m!=='frame'){
    const under=mk(FW,FH);box(under.getContext('2d'),0,0,FW,FH,p.bg);box(c,0,FH-96,FW,96,p.bg);
    stripes(c,0,FH-96,FW,12,p.line);logo(c,30,FH-32,p.ink,p.line);txt(c,'PAL · 30 мин',570,FH-32,'700 28px "Sofia Sans Condensed",sans-serif',p.ink,'right');
    if(o.title)sticker(c,o.title,190,70,300,76,p,-.03);worn(c,FW,FH,91,.8);return{under,over,win:{x:0,y:0,w:FW,h:FH-96}}}
  const w=WIN[look],under=clone(base(look)),u=under.getContext('2d'),s=w.tag||SPOT[look];
  if(w.mat)into(u,w,(X,Y)=>{u.shadowColor='#0009';u.shadowBlur=16;u.shadowOffsetY=6;box(u,X-15,Y-15,w.w+30,w.h+30,w.mat)});
  if(w.neon)into(u,w,(X,Y)=>{u.shadowColor='#000';u.shadowBlur=30;rr(u,X-12,Y-12,w.w+24,w.h+24,22);u.fillStyle='#12041f';u.fill()});
  into(c,w,(X,Y)=>{if(w.r)rr(c,X,Y,w.w,w.h,w.r);else{c.beginPath();c.rect(X,Y,w.w,w.h)}c.clip();c.translate(X,Y);grain(c,w.w,w.h,24,rnd(21))});
  for(const k in OVER)if(w[k])OVER[k](c,w);
  if(o.title)sticker(c,o.title,s[0],s[1],s[2],s[3],p,s[4]);return{under,over,win:w}};
const front=(look,o={})=>!o.img?o.title?front2(look,o):clone(base(look)):blend(mk(FW,FH),tapeParts(look,o),o.img,o.fit);
/* имя на готовой обложке: наклейка в свободном углу */
const SPOT={home:[412,252,250,64,.03],night:[168,256,262,64,-.04],beach:[420,300,262,64,.04],guard:[186,786,270,64,-.03],pirate:[400,842,300,66,.03],disco:[300,232,270,64,-.02]};
const front2=(look,o)=>{const e=clone(base(look)),s=SPOT[look];sticker(e.getContext('2d'),o.title,s[0],s[1],s[2],s[3],PAL[look],s[4]);return e};
const back=t=>{
  const e=mk(FW,FH),c=e.getContext('2d'),p=PAL[t.look],R=rnd(5);
  box(c,0,0,FW,FH,p.bg);if(t.look==='pirate')for(let x=0;x<FW;x+=7)box(c,x,0,2,FH,`rgba(70,42,16,${.05+R()*.08})`);
  stripes(c,0,34,FW,20,p.line);txt(c,t.title,300,128,fit(c,t.title,520,s=>`600 ${s}px Caveat,cursive`,84),p.ink);
  const th=(t.thumbs||[]).slice(0,6),n=th.length,cols=n>1?2:1,tall=t.fmt==='3:4',cw=cols===2?(n>4?214:246):(tall?330:440),ch=tall?(cols===2?(n>4?164:190):400):cw*.75,rows=Math.ceil(n/cols);
  const gap=18,ox=(FW-cols*cw-(cols-1)*gap)/2;
  th.forEach((im,i)=>{const x=ox+(i%cols)*(cw+gap),y=160+(i/cols|0)*(ch+gap);c.save();c.translate(x+cw/2,y+ch/2);c.rotate((i%2?1:-1)*.012);c.shadowColor='#0008';c.shadowBlur=9;c.shadowOffsetY=4;box(c,-cw/2,-ch/2,cw,ch,'#fff');c.shadowColor='transparent';const iw=cw-14,ih=ch-14,k=Math.max(iw/im.width,ih/im.height);c.beginPath();c.rect(-iw/2,-ih/2,iw,ih);c.clip();c.drawImage(im,-im.width*k/2,-im.height*k/2,im.width*k,im.height*k);c.restore()});
  let y=160+(n?rows*(ch+gap)+26:80);const f='600 27px "Sofia Sans Condensed",sans-serif';
  (t.facts||[]).forEach(q=>{txt(c,q,34,y,f,p.ink,'left');y+=34});
  box(c,34,FH-150,212,112,'#fff');let bx=46;while(bx<232){const w=1+(R()*4|0);box(c,bx,FH-142,w,80,'#111');bx+=w+1+(R()*4|0)}txt(c,t.code||'0 000000 000000',140,FH-44,'24px VT323,monospace','#111');
  if(t.mito)c.drawImage(t.mito,430,FH-190,140,140*t.mito.height/t.mito.width);
  logo(c,262,FH-48,p.ink,p.line);worn(c,FW,FH,33,.8);return e};
/* своя картинка заходит с обложки на корешок */
const strip=(c,t,w)=>{if(!t.img||t.fit?.m==='frame')return;c.save();c.beginPath();c.rect(0,0,SW,FH);c.clip();place(c,t.img,{x:0,y:0,w,h:FH},{...FIT,...t.fit});c.restore();c.fillStyle='#0000002e';c.fillRect(0,0,SW,FH)};
const spine=t=>{
  const e=mk(SW,FH),c=e.getContext('2d'),p=PAL[t.look];
  c.drawImage(base(t.look),20,0,120,FH,0,0,SW,FH);c.globalAlpha=.9;box(c,0,0,SW,FH,p.bg);c.globalAlpha=1;strip(c,t,600);
  stripes(c,0,30,SW,42,p.line);stripes(c,0,FH-72,SW,42,p.line);
  c.save();c.translate(SW/2,FH/2-54);c.rotate(-Math.PI/2);c.shadowColor='#0006';c.shadowBlur=6;box(c,-310,-56,620,112,p.lab);c.shadowColor='transparent';box(c,-310,42,620,2,p.line[0]);txt(c,t.title,0,26,fit(c,t.title,590,s=>`600 ${s}px Caveat,cursive`,92),p.pen);c.restore();
  if(t.mito)c.drawImage(t.mito,16,FH-236,124,124*t.mito.height/t.mito.width);
  worn(c,SW,FH,t.title.length+7,.9);return e};
/* открытый бок: видно торец самой кассеты */
const side=look=>{const e=mk(SW,FH),c=e.getContext('2d'),p=PAL[look];box(c,0,0,SW,FH,p.bg);rr(c,14,14,SW-28,FH-28,8);c.fillStyle=lin(c,14,0,SW-14,0,'#08080a','#2e2d32','#141317','#2a292e','#08080a');c.fill();for(let i=0;i<26;i++)box(c,24,120+i*9,SW-48,3,'#0b0b0d');for(let i=0;i<26;i++)box(c,24,640+i*9,SW-48,3,'#0b0b0d');rr(c,40,430,76,130,6);c.fillStyle='#0a0a0c';c.fill();line(c,[[78,452],[78,500]],'#55545c',8);poly(c,[[60,500],[96,500],[78,530]],'#55545c');c.fillStyle=lin(c,0,0,0,FH,'#fff2','#fff0','#0006');c.fillRect(0,0,SW,FH);worn(c,SW,FH,9,.6);return e};
const cap=look=>{const e=mk(FW,SW),c=e.getContext('2d'),p=PAL[look];box(c,0,0,FW,SW,p.bg);stripes(c,0,SW-44,FW,26,p.line);logo(c,34,84,p.ink,p.line);txt(c,'PAL · 30 мин',566,84,'700 28px "Sofia Sans Condensed",sans-serif',p.ink,'right');worn(c,FW,SW,14,.8);return e};
/* ---------- фотоплёнки: катушка 35 мм с этикеткой, холст 600×760 ---------- */
const CW=600,CH=760,F8='800 %spx "Sofia Sans Condensed","Arial Narrow",sans-serif',F7='700 %spx "Sofia Sans Condensed","Arial Narrow",sans-serif',fz=(f,s)=>f.replace('%s',s);
const PALF={
  sun:{bg:'#f7b321',ink:'#7a1d10',line:['#e5402f','#ff8a1f','#ffd34d'],lab:'#fff6dd',pen:'#8a2413',iso:200,name:'Солнце',base:'#5a2f1c'},
  field:{bg:'#dff0e2',ink:'#1f5a34',line:['#3f8f4a','#f0d56a','#3f9be0'],lab:'#fffef4',pen:'#20507a',iso:100,name:'Дача',base:'#55301f'},
  neon:{bg:'#140a2e',ink:'#ff7cc8',line:['#ff2f9a','#22d3ee','#7a3cff'],lab:'#f3e6ff',pen:'#4a129a',iso:800,name:'Неон',base:'#4a2a22'},
  late:{bg:'#d9c39a',ink:'#5b3a25',line:['#b5563c','#d9a95a','#7d8f6a'],lab:'#f4e8cc',pen:'#4a3a7a',iso:400,name:'Просрочка',base:'#6b452c'},
  silver:{bg:'#c9cacb',ink:'#17171a',line:['#17171a','#8d8f92','#17171a'],lab:'#f7f7f5',pen:'#1b1b20',iso:400,name:'Серебро',base:'#3c3d42'},
  coal:{bg:'#141416',ink:'#f2efe8',line:['#f2efe8','#e5402f','#f2efe8'],lab:'#ece9e0',pen:'#1b1b1d',iso:3200,name:'Уголь',base:'#333338'}};
/* картинка на этикетке: область 0,0–300,470 */
const LAB={
sun(c,R){box(c,0,0,300,470,lin(c,0,0,0,470,'#ffd34d','#fca51f','#f0641f'));for(let i=0;i<24;i++){const a=i*Math.PI/12;poly(c,[[150,300],[150+Math.cos(a)*420,300+Math.sin(a)*420],[150+Math.cos(a+.13)*420,300+Math.sin(a+.13)*420]],'#fff3b055')}dot(c,150,300,96,'#e5402f');dot(c,150,300,78,'#ff8a1f');dot(c,150,300,58,'#ffd34d');
  c.fillStyle='#b3301c';c.beginPath();c.moveTo(0,470);for(let x=0;x<=300;x+=6)c.lineTo(x,352+Math.sin(x*.05)*9);c.lineTo(300,470);c.fill();for(let i=0;i<8;i++)box(c,70+R()*120-i*4,362+i*9,60+R()*50,3,'#ffd34daa')},
field(c,R){box(c,0,0,300,470,lin(c,0,0,0,470,'#7cc4ee','#d8f0f6','#f4f3d2'));for(let i=0;i<5;i++){const x=R()*260,y=170+R()*60;for(let j=0;j<7;j++)dot(c,x+j*11,y+Math.sin(j)*6,11+R()*9,'#fffffff0')}
  c.fillStyle='#8fbf52';c.beginPath();c.moveTo(0,470);c.lineTo(0,300);c.quadraticCurveTo(110,262,300,316);c.lineTo(300,470);c.fill();c.fillStyle='#4f9440';c.beginPath();c.moveTo(0,470);c.lineTo(0,352);c.quadraticCurveTo(170,302,300,350);c.lineTo(300,470);c.fill();
  for(let i=0;i<70;i++){const x=R()*300,y=352+R()*110;line(c,[[x,y+12],[x+R()*6-3,y-4]],'#2f6e2c',1.6)}for(let i=0;i<16;i++){const x=12+R()*276,y=352+R()*92,k=5+R()*4;for(let j=0;j<8;j++)dot(c,x+Math.cos(j*.785)*k,y+Math.sin(j*.785)*k,k*.55,'#fff');dot(c,x,y,k*.55,'#f2b81f')}
  box(c,196,258,44,38,'#c9693a');poly(c,[[188,260],[218,232],[248,260]],'#8b3a22');box(c,211,270,13,14,'#ffe08a')},
neon(c,R){box(c,0,0,300,470,lin(c,0,0,0,470,'#0c0524','#2a0c55','#5a1466'));for(let x=0;x<300;x+=34){const h=90+R()*120;box(c,x,400-h,31,h+70,'#0a0420');for(let y=412-h;y<400;y+=15)for(let k=0;k<2;k++)if(R()<.5)box(c,x+6+k*12,y,7,8,['#ffd06a','#22d3ee','#ff7cc8'][R()*3|0])}
  c.globalCompositeOperation='lighter';for(let i=0;i<20;i++){const x=R()*300,y=190+R()*230,q=12+R()*34,f=['#ff2f9a','#22d3ee','#7a3cff','#ffb13d'][R()*4|0];c.fillStyle=rad(c,x,y,q*.2,q,f+'88',f+'44',f+'00');c.fillRect(x-q,y-q,q*2,q*2)}c.globalCompositeOperation='source-over';
  for(let i=0;i<13;i++)line(c,[[150+(i-6)*12,400],[150+(i-6)*70,470]],'#ff2f9a99',1.6);for(let i=0;i<5;i++)line(c,[[0,402+i*i*4+i*3],[300,402+i*i*4+i*3]],'#ff2f9a99',1.6)},
late(c,R){box(c,0,0,300,470,lin(c,0,0,300,470,'#e6d2a6','#d3b787','#c79b6c'));for(let i=0;i<40;i++){c.fillStyle=rad(c,R()*300,R()*470,2,40+R()*60,'#8a5a2c1c','#0000');c.fillRect(0,0,300,470)}for(let i=0;i<7;i++)box(c,0,210+i*13,300,7,['#b5563c77','#d9a95a77','#7d8f6a77'][i%3]);
  c.save();c.translate(150,354);c.rotate(-.16);c.strokeStyle='#a8281b';c.globalAlpha=.85;c.lineWidth=6;rr(c,-122,-44,244,88,8);c.stroke();txt(c,'ГОДНА ДО',0,-9,fz(F7,26),'#a8281b');txt(c,'01.1996',0,30,fz(F8,42),'#a8281b');c.restore();poly(c,[[300,410],[300,470],[226,470]],'#efe0bd');poly(c,[[300,410],[240,420],[226,470]],'#a98656')},
silver(c,R){box(c,0,0,300,470,lin(c,0,0,300,470,'#f4f4f3','#a9abae','#e9e9e8','#8f9195'));for(let y=0;y<30;y++)for(let x=0;x<22;x++){const d=Math.hypot(x*14-150,y*14-90);dot(c,x*14+(y%2)*7,200+y*9.5,Math.max(.6,6.4-d*.024),'#17171a')}dot(c,150,330,70,'#f4f4f3');dot(c,150,330,54,'#17171a');dot(c,150,330,36,'#8d8f92');dot(c,150,330,20,'#17171a');dot(c,138,316,8,'#fff')},
coal(c,R){box(c,0,0,300,470,'#0d0d0f');c.fillStyle=lin(c,0,190,0,470,'#fff6d8ee','#fff6d822','#0000');c.beginPath();c.moveTo(138,206);c.lineTo(162,206);c.lineTo(286,470);c.lineTo(14,470);c.fill();poly(c,[[118,208],[182,208],[168,180],[132,180]],'#e5402f');line(c,[[150,0],[150,182]],'#55555a',4);dot(c,150,212,11,'#fffbe8');for(let i=0;i<2600;i++){const y=190+R()*280;box(c,R()*300,y,1+R()*2,1+R()*2,R()<.5?'#ffffff55':'#00000077')}poly(c,[[112,470],[120,392],[136,372],[132,350],[150,338],[168,350],[164,372],[180,392],[188,470]],'#0d0d0f')}};
const memoF={};
const can0=look=>{if(memoF[look])return memoF[look];
  const e=mk(CW,CH),c=e.getContext('2d'),p=PALF[look],R=rnd(look.length*311+look.charCodeAt(1)*17);
  /* хвостик плёнки с перфорацией */
  c.save();c.beginPath();c.moveTo(330,178);c.lineTo(520,178);c.quadraticCurveTo(590,182,594,300);c.lineTo(594,430);c.quadraticCurveTo(560,436,540,470);c.quadraticCurveTo(520,606,470,606);c.lineTo(330,606);c.closePath();
  c.fillStyle=lin(c,330,0,600,0,'#1b0f0a',p.base,look==='silver'||look==='coal'?'#7c7d84':'#8a6a55',p.base,'#1c1310');c.fill();c.clip();c.fillStyle=lin(c,330,180,600,600,'#ffffff00','#ffffff26','#ffffff00');c.fillRect(330,170,270,440);
  c.globalCompositeOperation='destination-out';for(let x=392;x<600;x+=31){rr(c,x,194,17,25,4);c.fillStyle='#000';c.fill();rr(c,x,564,17,25,4);c.fill()}c.restore();
  /* шпулька, корпус, крышки */
  c.fillStyle=lin(c,160,0,262,0,'#050506','#4b4b50','#141416','#050506');rr(c,160,34,102,70,10);c.fill();box(c,196,34,30,26,'#050506');
  c.fillStyle=lin(c,160,0,262,0,'#050506','#4b4b50','#141416','#050506');rr(c,166,676,90,44,8);c.fill();
  c.save();c.beginPath();c.rect(62,120,300,540);c.clip();c.translate(62,150);LAB[look](c,R);c.restore();
  const dk=look==='neon'||look==='coal';
  c.save();c.translate(62,150);txt(c,p.name,150,62,fit(c,p.name,262,q=>fz(F8,q),72),dk?'#fff':p.ink);
  box(c,24,80,252,92,dk?'#ffffff':'#17171a');txt(c,String(p.iso),150,157,fz(F8,96),dk?'#17171a':'#fff');
  box(c,0,424,300,46,dk?'#000':'#fffdf4');logo(c,16,456,dk?'#fff':'#17171a',p.line);txt(c,'36',284,457,fz(F8,34),dk?'#fff':'#17171a','right');c.restore();
  for(const[y,h]of[[104,48],[616,52]]){c.fillStyle=lin(c,54,0,370,0,'#3a3a3e','#f4f4f2','#8f9094','#dcdcda','#5a5b60','#2b2b2f');rr(c,54,y,316,h,9);c.fill();box(c,58,y+h*.3,308,3,'#0005');box(c,58,y+h*.3+3,308,2,'#fff8')}
  c.fillStyle=lin(c,62,0,362,0,[0,'#000a'],[.1,'#0004'],[.26,'#fff5'],[.36,'#fff1'],[.7,'#0002'],[1,'#000b']);c.fillRect(62,152,300,464);
  c.fillStyle=lin(c,352,0,378,0,'#1a1a1c','#3c3c40','#0b0b0c');rr(c,352,150,26,468,5);c.fill();for(let i=0;i<90;i++)box(c,354+R()*20,154+R()*458,2,5,'#ffffff18');
  for(let i=0;i<18;i++){const x=70+R()*280,y=160+R()*440;line(c,[[x,y],[x+R()*26-13,y+10+R()*34]],R()<.6?'#ffffff3a':'#0003',.8+R())}
  return memoF[look]=e};
/* имя пишем на полоске пластыря поперёк катушки */
const can=(look,o={})=>{const e=clone(can0(look));if(o.title){const c=e.getContext('2d'),p=PALF[look];c.save();c.translate(212,420);c.rotate(-.06);c.shadowColor='#0007';c.shadowBlur=8;c.shadowOffsetY=3;box(c,-158,-37,316,74,p.lab);c.shadowColor='transparent';txt(c,o.title,0,17,fit(c,o.title,292,q=>`600 ${q}px Caveat,cursive`,60),p.pen);c.restore()}return e};
/* корешок фотоальбома */
const album=t=>{
  const e=mk(SW,FH),c=e.getContext('2d'),p=PALF[t.look],R=rnd(t.title.length*13+3);
  box(c,0,0,SW,FH,p.bg);strip(c,t,680);c.fillStyle=lin(c,0,0,SW,0,[0,'#0006'],[.14,'#fff3'],[.3,'#0000'],[.86,'#0000'],[1,'#0007']);c.fillRect(0,0,SW,FH);
  for(const y of[64,FH-92])for(const d of[0,18])box(c,0,y+d,SW,6,p.ink+'66');
  for(let i=0;i<2;i++)for(let y=130;y<FH-130;y+=27)box(c,i?SW-20:8,y,12,15,p.ink+'40');
  c.save();c.translate(SW/2,FH/2-30);c.rotate(-Math.PI/2);c.shadowColor='#0006';c.shadowBlur=6;box(c,-300,-46,600,92,p.lab);c.shadowColor='transparent';txt(c,t.title,0,22,fit(c,t.title,570,q=>`600 ${q}px Caveat,cursive`,78),p.pen);c.restore();
  txt(c,String(p.iso),SW/2,FH-112,fit(c,String(p.iso),SW-44,q=>fz(F8,q),56),p.ink);txt(c,'ФОТО',SW/2,54,fz(F8,34),p.ink);
  worn(c,SW,FH,t.title.length+19,.9);return e};
/* ---------- фотоальбом целиком: обложка, задник и обрез страниц. Холст 750×996 ---------- */
const AW=750;
const cloth=(c,w,h,p,R)=>{
  box(c,0,0,w,h,p.bg);c.globalAlpha=.10;for(let y=0;y<h;y+=4)box(c,0,y,w,1.6,y%8?'#000':'#fff');for(let x=0;x<w;x+=4)box(c,x,0,1.6,h,x%8?'#000':'#fff');c.globalAlpha=1;
  for(let i=0;i<14;i++){const x=R()*w,y=R()*h,q=90+R()*190;c.fillStyle=rad(c,x,y,0,q,i%2?'#ffffff14':'#00000014','#0000');c.fillRect(x-q,y-q,q*2,q*2)}
};
/* сгиб у корешка и прошивка */
const hinge=(c,x,p,m)=>{c.fillStyle=lin(c,x-16,0,x+16,0,[0,'#0000'],[.4,'#0008'],[.52,'#000a'],[.62,'#fff5'],[1,'#0000']);c.fillRect(x-16,0,32,FH);for(let y=22;y<FH-10;y+=27){rr(c,m?x+26:x-40,y,7,15,3);c.fillStyle=p.ink+'66';c.fill()}};
const corner=(c,x,y,sx,sy)=>{c.save();c.translate(x,y);c.scale(sx,sy);poly(c,[[0,0],[78,0],[0,78]],lin(c,0,0,46,46,'#fbfbf8','#b9b8b2','#8d8c87'));line(c,[[78,0],[0,78]],'#0005',3);line(c,[[62,6],[6,62]],'#fff9',2);c.restore()};
const albumParts=t=>{
  const under=mk(AW,FH),over=mk(AW,FH),u=under.getContext('2d'),c=over.getContext('2d'),p=PALF[t.look],full=t.img&&t.fit?.m!=='frame',R=rnd(t.look.length*91+7),win=full?{x:70,y:0,w:AW-70,h:FH}:{x:156,y:196,w:508,h:522};cloth(u,AW,FH,p,R);
  if(full)sticker(c,t.title,300,FH-104,380,98,p,-.03);
  else{
    txt(u,'ФОТОАЛЬБОМ',410,112,fz(F8,66),p.ink);box(u,150,136,520,5,p.ink+'aa');
    u.save();u.shadowColor='#0008';u.shadowBlur=16;u.shadowOffsetY=6;box(u,134,174,552,566,'#fffdf6');u.restore();
    if(!t.img){u.save();u.beginPath();u.rect(156,196,508,522);u.clip();u.translate(156,196);u.scale(508/300,508/300);u.translate(0,-150);LAB[t.look](u,R);u.restore()}
    c.strokeStyle='#0004';c.lineWidth=3;c.strokeRect(156,196,508,522);for(const[x,y,a,b]of[[128,168,1,1],[692,168,-1,1],[128,746,1,-1],[692,746,-1,-1]])corner(c,x,y,a,b);
    sticker(c,t.title,410,826,500,96,p,-.012);logo(c,112,950,p.ink,p.line);txt(c,`«${p.name}», ISO ${p.iso}`,700,950,fz(F7,32),p.ink,'right');
  }
  hinge(c,70,p);worn(c,AW,FH,t.title.length+41,.8);return{under,over,win}};
const albumFront=t=>blend(mk(AW,FH),albumParts(t),t.img,t.fit);
const albumBack=t=>{
  const e=mk(AW,FH),c=e.getContext('2d'),p=PALF[t.look],R=rnd(77);cloth(c,AW,FH,p,R);
  txt(c,t.title,345,118,fit(c,t.title,560,q=>`600 ${q}px Caveat,cursive`,92),p.ink);
  /* контрольный отпечаток: плёнка, разрезанная на полоски */
  const th=(t.thumbs||[]).slice(0,9),n=Math.max(3,Math.ceil(th.length/3)*3);
  for(let r=0;r<n/3;r++){const y=160+r*200;c.save();c.translate(345,y+88);c.rotate((r%2?1:-1)*.007);c.shadowColor='#0007';c.shadowBlur=10;c.shadowOffsetY=4;box(c,-290,-90,580,180,'#121113');c.shadowColor='transparent';for(let x=-280;x<280;x+=23)for(const q of[-83,69]){rr(c,x,q,13,13,3);c.fillStyle=p.bg;c.fill()}
    for(let i=0;i<3;i++){const im=th[r*3+i],x=-284+i*190,w=184,h=124;box(c,x+3,-62,w,h,im?'#fff':'#2a2224');if(im){const k=Math.max(w/im.width,h/im.height);c.save();c.beginPath();c.rect(x+3,-62,w,h);c.clip();c.drawImage(im,x+3+w/2-im.width*k/2,-im.height*k/2,im.width*k,im.height*k);c.restore()}}c.restore()}
  let y=160+n/3*200+38;(t.facts||[]).forEach(q=>{txt(c,q,56,y,fz(F7,30),p.ink,'left');y+=38});
  logo(c,56,950,p.ink,p.line);if(t.mito)c.drawImage(t.mito,500,FH-196,150,150*t.mito.height/t.mito.width);
  hinge(c,AW-70,p,1);worn(c,AW,FH,57,.8);return e};
/* страницы между корками, сбоку и сверху */
const pages=t=>{const e=mk(SW,FH),c=e.getContext('2d'),p=PALF[t.look],R=rnd(9);box(c,0,0,SW,FH,'#e9dfc8');for(let x=15;x<SW-15;x+=3.2){box(c,x,0,1.5,FH,R()<.14?'#8a7a5e':R()<.5?'#cdbf9f':'#fffaf0');if(R()<.16)box(c,x,90+R()*500,2.4,80+R()*200,['#b5563c','#3f7bb0','#6d8f4a','#33302e'][R()*4|0]+'bb')}for(const x of[0,SW-15])box(c,x,0,15,FH,p.bg);c.fillStyle=lin(c,0,0,SW,0,[0,'#0000'],[.1,'#0007'],[.24,'#0000'],[.76,'#0000'],[.9,'#0007'],[1,'#0000']);c.fillRect(0,0,SW,FH);return e};
const pagesTop=t=>{const e=mk(AW,SW),c=e.getContext('2d'),p=PALF[t.look],R=rnd(4);box(c,0,0,AW,SW,'#e9dfc8');for(let y=15;y<SW-15;y+=3.2)box(c,0,y,AW,1.5,R()<.14?'#8a7a5e':R()<.5?'#cdbf9f':'#fffaf0');for(const y of[0,SW-15])box(c,0,y,AW,15,p.bg);box(c,0,0,22,SW,p.bg);c.fillStyle=lin(c,0,0,0,SW,[0,'#0000'],[.1,'#0007'],[.24,'#0000'],[.76,'#0000'],[.9,'#0007'],[1,'#0000']);c.fillRect(0,0,AW,SW);return e};
const fonts=()=>Promise.race([Promise.all(['600 90px Caveat','80px "Russo One"','80px "Dela Gothic One"','80px Tiny5','40px VT323','italic 800 30px "Sofia Sans Condensed"','700 28px "Sofia Sans Condensed"','500 28px "Sofia Sans Condensed"','800 90px "Sofia Sans Condensed"'].map(f=>document.fonts.load(f,'Плёнка PAL 0123'))),new Promise(r=>setTimeout(r,4000))]).then(()=>{for(const k in memo)delete memo[k];for(const k in memoF)delete memoF[k]}).catch(()=>{});
return{front,lay,blend,parts:(t,film)=>film?albumParts(t):tapeParts(t.look,t),back,spine,side,cap,can,album,albumFront,albumBack,pages,pagesTop,fonts,PAL,PALF,looks:Object.keys(DRAW)};
})();
