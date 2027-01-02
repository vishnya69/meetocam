{
/* Телеграм и GitHub держат старую страницу до десяти минут. Поэтому при запуске спрашиваем номер
   свежей версии мимо кэша и, если он больше, открываем её. Номер менять здесь, в version.json и в index.html */
const VER=29;
/* Андроид греется сильнее: там кадр поменьше, а лишние проходы и пробуждения убраны */
const LITE=/Android/i.test(navigator.userAgent);
if(!window.claude)fetch('version.json?'+Date.now(),{cache:'no-store'}).then(r=>r.json()).then(({v})=>{
  if(v<=VER||document.body.classList.contains('rec')||src.kind==='cam')return;
  let seen='';try{seen=sessionStorage.getItem('upd');sessionStorage.setItem('upd',v)}catch{}
  if(seen!==String(v))location.replace(location.pathname+'?v='+v+(API?'&api='+API:'')+location.hash);
}).catch(()=>{});
/* адрес бота приходит в кнопке из чата. По нему снимки можно прислать в этот чат */
const API=(a=>/^meetocam-bot\.[a-z0-9-]+\.workers\.dev$/.test(a)?a:'')(new URLSearchParams(location.search).get('api')||'');
/* для общей статистики: открыл камеру, взял плёнку, доснял. Без названий и снимков */
const tell=ev=>{try{if(API&&tg?.initData)fetch(`https://${API}/seen`,{method:'POST',mode:'no-cors',keepalive:true,body:JSON.stringify({init:tg.initData,ev:[ev]})}).catch(()=>{})}catch{}};
const $=i=>document.getElementById(i), feed=$('feed'), cv=$('screen');
const pad=n=>String(n).padStart(2,'0');
const KEY='kasseta';
const MODE={bw:1,add:0,hz:9500}; /* скорость одна, SP */
const S={wear:35,date:'now',fmt:'4:3',rot:0,mirror:'on',month:'',cur:'',kind:'video',film:'',fmonth:'',flash:'on',leaks:'norm',cv:0,cp:0,buys:[],inv:'',face:'environment',shine:'on',tilt:0};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
delete S.mode;
/* ---------- плёнки: у каждой своя картинка, звук и обложка ---------- */
const TAPES={
home:{name:'Семейная',mood:'love',say:'Тёплая и домашняя. Как отец снимал на даче.',sat:1.06,con:.4,tint:[1.03,1,.95],lift:[0,0,0],trail:0,ghost:0,nz:1,cs:1,step:1,hz:1,w:0,line:['#e5402f','#f5bd1f','#3f9be0'],},
night:{name:'Ночной эфир',mood:'sleep',say:'Холодная синева и двойные тени. Для тех, кто не спит в три ночи.',sat:.85,con:.7,tint:[.8,.98,1.24],lift:[0,.012,.045],trail:0,ghost:.24,nz:1.25,cs:1.3,step:1,hz:.85,w:.1,line:['#5b7cff','#9fd8ff','#1d2b6b'],},
beach:{name:'Пляж-89',mood:'cool',say:'Выцвела на солнце ещё в прошлом веке. Кадр будто пахнет кремом.',sat:.74,con:.08,tint:[1.1,.97,.84],lift:[.13,.065,.085],trail:0,ghost:0,nz:.8,cs:1.3,step:1,hz:1,w:0,line:['#ff7a59','#ffd9a0','#23a6a8'],},
guard:{name:'Охрана',mood:'shock',say:'Чёрно-белая и дёрганая. Улыбнись, тебя уже снимают.',sat:0,con:.6,tint:[.93,1.05,.95],lift:[.03,.045,.032],trail:0,ghost:0,nz:1.75,cs:1,step:3,hz:.5,w:.12,line:['#9db8a2','#3d4a40','#9db8a2'],},
pirate:{name:'Пиратка',mood:'laugh',say:'Копия с копии с копии. Цвет уплыл, звук утонул, зато душевно.',sat:1.42,con:.62,tint:[1.1,.96,.9],lift:[.02,.005,.02],trail:0,ghost:.17,nz:1.6,cs:2.1,step:1,hz:.6,w:.3,line:['#1b1a1d','#1b1a1d','#1b1a1d'],},
disco:{name:'Дискотека',mood:'dizzy',say:'Всё светится и тянется следом. Держись за что-нибудь.',sat:1.75,con:.75,tint:[1.06,.92,1.16],lift:[.015,0,.03],trail:.87,ghost:0,nz:.8,cs:1.6,step:1,hz:1,w:0,line:['#ff2f9a','#c6ff2e','#7a3cff'],}};
let T=TAPES.home;
/* приложение может быть открыто дважды, например из чата с подарком: не затираем то, что выдали в соседнем окне */
const catchUp=()=>{try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');if((o.buys||[]).length>(S.buys||[]).length){S.buys=o.buys;S.cv=o.cv;S.cp=o.cp;S.inv=o.inv||S.inv}}catch{}};
const keep=()=>{catchUp();try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const wear=()=>Math.min(1,S.wear/100+MODE.add+T.w);

/* ---------- сообщение в видоискателе ---------- */
let msgT,tg=null;
const say=(t,ms=6000)=>{$('msg').textContent=t;$('msg').hidden=!t;clearTimeout(msgT);if(t&&ms)msgT=setTimeout(()=>$('msg').hidden=true,ms)};

/* ---------- видеотракт ----------
   cam:  кадр камеры + дата, как их видит матрица
   smr:  вертикальные столбы от ярких ламп (старые CCD)
   tape: сам сигнал на ленте: яркость и цвет с разной полосой, дрожь строк, шум
   out:  растягивание на экран */
const gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:!LITE,powerPreference:LITE?'low-power':'default'});
const VS='attribute vec2 a;varying vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const HEAD='precision highp float;varying vec2 uv;';
const FS={
cam:HEAD+`uniform sampler2D v,o,old;uniform vec2 rot;uniform vec3 tint,lift;uniform float fa,sa,k,sat,con,trail,mir;
void main(){
  vec2 p=(uv-.5)*vec2(fa*mir,1.); /* mir=-1: фронталка как зеркало, дата при этом не переворачивается */
  p=vec2(rot.x*p.x-rot.y*p.y,rot.y*p.x+rot.x*p.y)*k;
  vec2 q=.5+p/vec2(sa,1.);
  vec3 c=texture2D(v,q).rgb*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
  c=min(c*1.1,1.);
  c=mix(c,c*c*(3.-2.*c),con);
  float y=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(y),c,sat)*tint;
  c=lift+max(c,0.)*(1.-lift);
  vec3 pv=texture2D(old,uv).rgb;
  c=max(c,pv*trail-.006*step(.01,trail));
  vec4 t=texture2D(o,uv);
  c=mix(c,t.rgb,t.a);
  gl_FragColor=vec4(c,dot(mix(c,pv,.6),vec3(.299,.587,.114))); /* в прозрачности едет яркость для нечётных строк: полукадр пополам с прошлым */
}`,
smr:HEAD+`uniform sampler2D c;
void main(){
  float s=0.;
  for(int i=0;i<32;i++){vec3 q=texture2D(c,vec2(uv.x,(float(i)+.5)/32.)).rgb;s+=smoothstep(.93,1.,min(q.r,min(q.g,q.b)));}
  gl_FragColor=vec4(vec3(min(s/32.,.16)*3.),1.);
}`,
/* сдвиг каждой строки считаем один раз на строку, а не на каждую точку */
ln:HEAD+`uniform vec2 R;uniform float t,seed,w,hold;
float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
void main(){
  float ln=floor((1.-uv.y)*R.y);
  if(hold>.5)ln-=mod(ln,2.);
  float fromEnd=R.y-1.-ln;
  /* дрожь строк */
  float off=(n1(ln*.018+t*1.9)-.5)*(1.4+5.*w)+(h2(vec2(ln,seed))-.5)*(.5+2.*w);
  off+=exp(-ln/10.)*(3.+22.*w)*(n1(t*2.3)-.35);
  /* переключение головок внизу кадра */
  float hh=6.+5.*w+2.*h1(seed);
  float hs=clamp(1.-fromEnd/hh,0.,1.);
  hs=hs>0.?.35+.65*hs:0.;
  off+=hs*(26.+34.*n1(t*3.+9.))+hs*(h2(vec2(ln,seed+3.))-.5)*18.;
  /* полоса сбитого трекинга */
  float gate=smoothstep(.9-.5*w,1.08-.36*w,n1(t*.31+4.))*smoothstep(.02,.3,w);
  float c0=mix(fract(t*.11),.16+.1*n1(t*5.),hold)*R.y*1.2-R.y*.1;
  float amt=max(gate,hold*(.45+.5*w));
  float bd=min(exp(-pow((ln-c0)/(9.+16.*w),2.))*amt,1.);
  off+=bd*((h2(vec2(ln,seed+7.))-.5)*70.+18.);
  float o=clamp(off/512.+.5,0.,.9999)*255.;
  gl_FragColor=vec4(floor(o)/255.,fract(o),hs,bd);
}`,
/* цвет на ленте очень узкий, поэтому его хватает в четверть ширины и половину высоты */
chr:HEAD+`uniform sampler2D cur,prv;uniform vec2 R;uniform float bw;
void main(){
  vec3 cc=vec3(0.);float sc=0.;
  for(int i=-4;i<=4;i++){
    float f=float(i),a=exp(-f*f/7.4);
    vec2 q=vec2(uv.x+f*3.78*bw/R.x,uv.y+.75/R.y);
    cc+=a*mix(texture2D(cur,q).rgb,texture2D(prv,q).rgb,.35);sc+=a;
  }
  cc/=sc;
  float y=dot(cc,vec3(.299,.587,.114));
  gl_FragColor=vec4((cc.b-y)*.5+.5,(cc.r-y)*.7+.5,0.,1.);
}`,
tape:HEAD+`uniform sampler2D cur,smr,lns,chr,nt;uniform vec2 R;uniform float t,seed,w,bw,hold,nz,cs,ghost,gray;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
/* шум берём из готовой картинки: строка целая, вдоль строки плавно */
vec4 nl(float x,float l){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return texture2D(nt,vec2(mod(i+seed*57.,256.)+f+.5,mod(floor(l),256.)+.5)/256.);}
void main(){
  float px=1./R.x,py=1./R.y;
  float ln=floor((1.-uv.y)*R.y);
  float odd=mod(ln,2.);
  if(hold>.5){ln-=odd;}
  float y0=1.-(ln+.5)*py;
  vec4 L=texture2D(lns,vec2(.5,y0));
  float off=((floor(L.r*255.+.5)+L.g)/255.-.5)*512.,hs=L.b,bd=L.a;
  float x=uv.x+off*px;
  /* яркость: узкая полоса + подчёркивание контура */
  vec3 W=vec3(.299,.587,.114);
  float yn=0.,yw=0.,sn=0.,sw=0.;
  float fld=odd*(1.-hold);
  for(int i=-4;i<=4;i++){
    float f=float(i);
    vec2 q=vec2(x+f*px*bw*1.05,y0);
    vec4 k=texture2D(cur,q);
    float l=mix(dot(k.rgb,W),k.a,fld),a=exp(-f*f/1.9),b=exp(-(f+1.2)*(f+1.2)/9.);
    yn+=l*a;sn+=a;yw+=l*b;sw+=b;
  }
  yn/=sn;yw/=sw;
  float Y=yn+(yn-yw)*(.75-.2*w);
  if(ghost>0.)Y+=(dot(texture2D(cur,vec2(x-19.*px,y0)).rgb,W)-yw)*ghost;
  Y+=texture2D(smr,vec2(x,.5)).r*.55;
  /* цвет запаздывает вправо и вниз */
  float sh=(3.5+5.*w)*bw*cs;
  vec2 C=(texture2D(chr,vec2(x-sh*px,y0+py*(1.+2.*w))).rg-.5)*vec2(.493/.5,.877/.7);
  float X=uv.x*R.x;
  if(gray>0.){
    vec2 cn=nl(X/26.,ln/2.+seed*13.).rg+nl(X/90.,ln/5.+seed*5.+90.).ba-1.;
    C+=cn*(.035+.11*w)*(.55+.45*smoothstep(.02,.3,Y));
  }
  C*=(1.-.28*w)*(1.-hs*.8)*(1.-bd*.7);
  C+=vec2(.006,.004)*sin(t*.5)*w*gray;
  /* шум яркости тянется вдоль строки */
  vec4 n3=nl(X/3.,ln+seed*41.);
  float g=(nl(X/1.7,ln+seed*31.).r-.5)*.6+(nl(X/5.,ln+seed*37.).g-.5)*.5;
  Y+=g*nz*(.055+.15*w)*(1.15-.5*Y);
  Y+=(hs*.55+bd*1.1)*(n3.b-.42);
  if(bd>.01)Y=mix(Y,.92,step(.72-.3*bd,nl(X/9.,ln+seed*43.).a)*bd*.75);
  /* выпадения: короткие белые царапины с хвостом */
  float d=h2(vec2(ln,seed+11.));
  float th=1.-.0009-.012*w*w;
  if(d>th){
    float s=h2(vec2(ln,seed+13.)),L2=.015+.13*h2(vec2(ln,seed+17.))*(.4+w);
    float u=(uv.x-s)/L2;
    if(u>0.&&u<1.)Y=mix(Y,.97,(1.-u)*.95);
  }
  Y=.045+Y*.9;
  Y=min(Y,.965);
  gl_FragColor=vec4(Y+1.14*C.y,Y-.395*C.x-.581*C.y,Y+2.032*C.x,1.);
}`,
out:HEAD+`uniform sampler2D c;uniform vec2 R;
void main(){
  vec2 p=vec2(.35,.5)/R;
  vec3 a=texture2D(c,uv).rgb*.6+(texture2D(c,uv+p).rgb+texture2D(c,uv-p).rgb)*.2;
  gl_FragColor=vec4(a,1.);
}`};
const prog={};
const tex=()=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);return x};
const buf=(w,h)=>{const x=tex();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);return{x,f,w,h}};
let W=768,H=576,B=null,vt,ot,nt;const UP=LITE?1:1.5;
const initGL=()=>{
  for(const n in FS){
    const p=gl.createProgram();
    for(const[k,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS[n]]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(n+': '+gl.getShaderInfoLog(o));gl.attachShader(p,o)}
    gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);prog[n]={p,u:{}};
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  vt=tex();ot=tex();nt=tex();B=null;
  const d=new Uint8Array(262144);for(let i=0;i<d.length;i++)d[i]=Math.random()*256;
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,d);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.REPEAT);
};
const size=fmt=>{
  const tall=fmt==='3:4';W=tall?576:768;H=tall?768:576;
  cv.width=W*UP;cv.height=H*UP;
  document.documentElement.style.setProperty('--ar',tall?'3/4':'4/3');
  if(B)for(const b of Object.values(B)){gl.deleteTexture(b.x);gl.deleteFramebuffer(b.f)}
  B={a:buf(W,H),b:buf(W,H),s:buf(160,1),l:buf(1,H),c:buf(W/4,H/2),t:buf(W,H)};
  osd.width=W;osd.height=H;osdKey='';
};
const pass=(n,to,set)=>{
  const q=prog[n];gl.useProgram(q.p);
  gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.f:null);gl.viewport(0,0,to?to.w:cv.width,to?to.h:cv.height);
  let unit=0;
  for(const k in set){
    const l=q.u[k]??=gl.getUniformLocation(q.p,k),v=set[k];
    if(v instanceof WebGLTexture){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(l,unit++)}
    else if(v.length===3)gl.uniform3f(l,v[0],v[1],v[2]);else if(v.length)gl.uniform2f(l,v[0],v[1]);else gl.uniform1f(l,v);
  }
  gl.drawArrays(gl.TRIANGLES,0,3);
};
const upload=(t,el)=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,el)};

/* ---------- дата: свой шрифт 5×7, впечатывается до ленты, поэтому плывёт вместе с кадром ---------- */
const G={0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],3:[31,2,4,2,1,17,14],4:[2,6,10,18,31,2,2],5:[31,16,30,1,1,17,14],6:[6,8,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,2,12],':':[0,4,4,0,4,4,0],'.':[0,0,0,0,0,12,12],
A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[28,18,17,17,17,18,28],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],J:[7,2,2,2,2,18,12],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,17,25,21,19,17,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],Y:[17,17,17,10,4,4,4]};
const osd=document.createElement('canvas'),og=osd.getContext('2d');let osdKey='';
const drawDate=()=>{
  const d=new Date(),key=S.date+W+(S.date==='off'?'':Math.floor(d/1000));
  if(key===osdKey)return;osdKey=key;
  og.clearRect(0,0,W,H);
  if(S.date!=='off'){
    const m='JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')[d.getMonth()];
    const rows=[`${d.getHours()}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,`${d.getDate()}.${m}.${S.date==='1996'?1996:d.getFullYear()}`];
    const z=4,step=6*z;
    for(const[c,o]of[['#0d0d14',-3],['#0d0d14',4],['#f6f4ec',0]]){
      og.fillStyle=c;og.globalAlpha=o?.8:1;
      rows.forEach((r,j)=>{let x=W-W*.075-r.length*step+o;const y=H-H*.105-(1-j)*9.5*z-7*z+o;
        for(const ch of r){(G[ch]||[]).forEach((b,i)=>{for(let k=0;k<5;k++)if(b>>(4-k)&1)og.fillRect(x+k*z-(o?1:0),y+i*z-(o?1:0),z+(o?2:0),z+(o?2:0))});x+=step}});
    }
  }
  upload(ot,osd);
};

/* ---------- кадр ---------- */
let src={kind:'off'},zoom=1,zWant=1,zHold=0,holdUntil=0,frameN=0,zShow=0;
const setZoom=z=>{zWant=Math.min(10,Math.max(1,z));zShow=performance.now()+1300};
const zoomStep=()=>{if(zHold)setZoom(zWant*Math.exp(zHold*(.012+.045*Math.abs(zHold))));zoom+=(zWant-zoom)*.35};
const setSrc=o=>{src=o;document.body.classList.toggle('cam',o.kind==='cam')};
const render=(hold=false)=>{
  const now=performance.now()/1000,frozen=hold||performance.now()<holdUntil;
  let el=null,w=0,h=0;
  if(src.kind==='img'){el=src.el;w=el.width;h=el.height}
  else if(src.el?.readyState>=2&&src.el.videoWidth){el=src.el;w=el.videoWidth;h=el.videoHeight}
  zoomStep();
  if(el&&!(frozen&&!hold)&&(hold||frameN%T.step===0)){
    upload(vt,el);drawDate();
    [B.a,B.b]=[B.b,B.a];
    const r=src.kind==='cam'?S.rot:0,fa=W/H,sa=w/h,sw=r%2;
    const k=Math.min(sa/(sw?1:fa),1/(sw?fa:1))/(src.kind==='cam'?zoom:1);
    pass('cam',B.a,{v:vt,o:ot,rot:[[1,0],[0,1],[-1,0],[0,-1]][r],fa,sa,k,mir:src.front&&S.mirror==='on'?-1:1,old:B.b.x,sat:T.sat,con:T.con,tint:T.tint,lift:T.lift,trail:T.trail});
  }
  pass('smr',B.s,{c:B.a.x});
  frameN=(frameN+1)%997;
  const t=now%3600,w1=wear(),hd=frozen?1:0,bw=MODE.bw,sz=[W,H];
  pass('ln',B.l,{R:sz,t,seed:frameN,w:w1,hold:hd});
  pass('chr',B.c,{cur:B.a.x,prv:B.b.x,R:sz,bw});
  pass('tape',B.t,{cur:B.a.x,smr:B.s.x,lns:B.l.x,chr:B.c.x,nt,R:sz,t,seed:frameN,w:w1,bw,hold:hd,nz:T.nz,cs:T.cs,ghost:T.ghost,gray:T.sat?1:0});
  pass('out',null,{c:B.t.x,R:[W,H]});
};
let last=0;
/* кадров 25 в секунду, а экран телефона обновляется до 120: между кадрами спим, чтобы не греть */
const again=ms=>ms>8?setTimeout(()=>requestAnimationFrame(loop),ms):requestAnimationFrame(loop);
const loop=t=>{
  if(!mr&&(document.hidden||document.body.classList.contains('home')||$('tv').classList.contains('open')||$('dark').classList.contains('open')))return again(150);
  if(t-last<39)return again(0);last=t-last>200?t:last+40;
  if(src.kind!=='cam'){tick();return again(150)} /* камера выключена: экран тёмный, рисовать нечего */
  const eye=S.kind==='photo';
  if(eye){zoomStep();aimEye();motor();tick();return again(LITE?30:0)}
  if(gl.isContextLost())return again(200);
  render();if(mr)strip();
  motor();tick();again(LITE?Math.max(0,last+40-performance.now()-9):0);
};

/* ---------- звук: моно, узкая полоса, насыщение, плавание, шипение ---------- */
let ac,A;
const audio=()=>{
  if(ac){ac.resume();return}
  ac=new(window.AudioContext||window.webkitAudioContext)();ac.resume();
  const f=(type,hz)=>{const n=ac.createBiquadFilter();n.type=type;n.frequency.value=hz;return n},g=v=>{const n=ac.createGain();n.gain.value=v;return n};
  const inp=g(1.2),hp=f('highpass',110),lp=f('lowpass',9500),lp2=f('lowpass',9500),sat=ac.createWaveShaper(),cmp=ac.createDynamicsCompressor(),dl=ac.createDelay(.1),mix=g(1),out=ac.createMediaStreamDestination();
  inp.channelCount=1;inp.channelCountMode='explicit';
  sat.curve=Float32Array.from({length:1024},(_,i)=>Math.tanh((i/511.5-1)*2.2)/Math.tanh(2.2));
  cmp.threshold.value=-26;cmp.ratio.value=5;dl.delayTime.value=.02;
  inp.connect(hp).connect(cmp).connect(sat).connect(dl).connect(lp).connect(lp2).connect(mix).connect(out);
  const lfo=(hz,d)=>{const o=ac.createOscillator(),q=g(d);o.frequency.value=hz;o.connect(q).connect(dl.delayTime);o.start();return q};
  const wow=lfo(.55,.0006),flu=lfo(6.7,.00003);
  const nb=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const ns=ac.createBufferSource();ns.buffer=nb;ns.loop=true;const hiss=g(.01);ns.connect(f('highpass',1400)).connect(hiss).connect(lp2);ns.start();
  const hum=ac.createOscillator(),hg=g(.004);hum.frequency.value=50;hum.connect(hg).connect(mix);hum.start();
  /* моторчик зума: тихий шелест маленьких шестерёнок, почти без тона. Идёт мимо автоусиления, чтобы не раздувался */
  const mg=g(0),am=g(.72),mlp=f('lowpass',3600),n1=f('bandpass',1250),n2=f('bandpass',2900),q1=g(1),q2=g(.3),gear=ac.createOscillator(),gd=g(.22),sway=ac.createOscillator(),sd=g(.08),m1=ac.createOscillator(),m2=ac.createOscillator(),w1=g(.035),w2=g(.02);
  n1.Q.value=1.6;n2.Q.value=1.2;gear.frequency.value=58;sway.frequency.value=6.3;m1.type='triangle';m1.frequency.value=392;m2.frequency.value=791;
  ns.connect(n1).connect(q1).connect(am);ns.connect(n2).connect(q2).connect(am);m1.connect(w1).connect(am);m2.connect(w2).connect(am);
  gear.connect(gd).connect(am.gain);sway.connect(sd).connect(am.gain);am.connect(mlp).connect(mg).connect(lp);for(const o of[gear,sway,m1,m2])o.start();
  A={inp,lp,lp2,wow,flu,hiss,hg,out,mg,m1,m2,gear};tone();
};
/* на плёнке моторчик едва слышен, как у настоящей камеры, а в руке лёгкая дрожь */
let lastZ=1,hum=0;const MOTOR=.1;
const motor=()=>{
  const v=src.kind==='cam'?Math.min(1,Math.abs(Math.log(zoom/lastZ))/.05):0,on=v>.03;lastZ=zoom;
  if(on&&++hum%2===0){if(tg?.HapticFeedback)try{tg.HapticFeedback.selectionChanged()}catch{}else navigator.vibrate?.(6)}
  if(!A)return;const t=ac.currentTime,set=(p,x,k)=>p.setTargetAtTime(x,t,k);
  set(A.mg.gain,on?MOTOR*(.6+.4*v):0,on?.09:.13);
  set(A.m1.frequency,372+46*v,.12);set(A.m2.frequency,752+92*v,.12);set(A.gear.frequency,46+22*v,.12);
};
const tone=()=>{if(!A)return;const w=wear(),hz=MODE.hz*(1-.3*w)*T.hz;A.lp.frequency.value=A.lp2.frequency.value=hz;A.wow.gain.value=.0003+.0016*w;A.flu.gain.value=.00001+.00009*w;A.hiss.gain.value=.006+.03*w;A.hg.gain.value=.002+.006*w};

/* ---------- камера ----------
   Телеграм на Андроиде спрашивает разрешение при каждом включении камеры и ответ не запоминает.
   Поэтому включаем только то, чего ещё нет, а размер кадра меняем на ходу, без нового запроса. */
let camS,micS,micN,face=S.face==='user'?'user':'environment',lampOn=false,busy=false,noMic=false,wake;
const live=m=>m?.getTracks()[0]?.readyState==='live';
const camSize=()=>S.kind==='photo'?{width:{ideal:1920},height:{ideal:1440},frameRate:{ideal:24}}
  :LITE?{width:{ideal:960},height:{ideal:720},frameRate:{ideal:25}}:{width:{ideal:1280},height:{ideal:960},frameRate:{ideal:30}};
const stopCam=()=>{camS?.getTracks().forEach(t=>t.stop());camS=null};
const stopMic=()=>{micS?.getTracks().forEach(t=>t.stop());micS=null;micN?.disconnect();micN=null};
const inTgDroid=()=>LITE&&!!tg;
/* ---- просмотр: камера, микрофон и звук съёмки выключаются совсем ----
   Пока микрофон включён, айфон ведёт звук как в телефонном разговоре, и кассету почти не слышно. */
let watching=false,camBack=false;
const session=type=>{try{if(navigator.audioSession)navigator.audioSession.type=type}catch{}};
const quiet=()=>{
  stopCam();stopMic();feed.srcObject=null;ck?.close().catch(()=>{});ck=null;lampOn=false;lampUI();zHold=0;
  const old=ac;ac=null;A=null;return old;
};
const rest=()=>{
  if(watching||mr)return;watching=true;if(src.kind==='cam'||busy){camBack=true;setSrc({kind:'off'})}
  quiet()?.close().catch(()=>{});wake?.release?.().catch(()=>{});wake=null;session('playback');$('out').hidden=true;
};
/* досмотрели: возвращаем камеру, если вышли прямо к ней. У прилавка она подождёт кнопки «Снимать» */
const unrest=async()=>{
  const c=document.body.classList;if(!watching||c.contains('home')||['tv','dark','album','case'].some(i=>$(i).classList.contains('open')))return;
  watching=false;session('auto');const on=camBack&&!c.contains('shop');camBack=false;if(!on)return;
  while(busy)await nap(80);if(!watching&&!asleep)await startCam();
};
const startCam=async swap=>{
  if(busy||watching)return false;busy=true;say('');const photo=S.kind==='photo';session('auto');
  try{
    if(!photo)audio();
    if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(Error(),{name:'NotAllowedError'});
    const needV=swap||!live(camS),needA=!photo&&!live(micS)&&!noMic;
    if(needV)stopCam();
    if(needV||needA){
      const video={facingMode:{ideal:face},...camSize()},audioQ={echoCancellation:false,noiseSuppression:false,autoGainControl:true};let st;
      try{st=await navigator.mediaDevices.getUserMedia({...(needV&&{video}),...(needA&&{audio:audioQ})})}
      catch(e){if(!needA)throw e;noMic=true;if(needV)st=await navigator.mediaDevices.getUserMedia({video})}
      if(asleep||watching){st?.getTracks().forEach(t=>t.stop());if(watching)camBack=true;else back=true;return false}
      if(st?.getVideoTracks().length)camS=new MediaStream(st.getVideoTracks());
      if(st?.getAudioTracks().length){micS=new MediaStream(st.getAudioTracks());micN?.disconnect();micN=ac.createMediaStreamSource(micS);micN.connect(A.inp)}
    }
    if(feed.srcObject!==camS)feed.srcObject=camS;await feed.play();
    const tr=camS.getVideoTracks()[0];
    setSrc({kind:'cam',el:feed,front:(tr.getSettings?.().facingMode||face)==='user'});if(needV)zWant=zoom=1;eyeKey='';
    lampOn=false;lampUI();$('gate').hidden=true;
    try{wake=await navigator.wakeLock?.request('screen')}catch{}
    if(!photo&&noMic&&!live(micS))say('Микрофон закрыт, на плёнке будет только шипение.');
    return true;
  }catch(e){
    setSrc({kind:'off'});$('gate').hidden=document.body.classList.contains('shop');
    say(e.name==='NotFoundError'?'Камера не нашлась.'
      :e.name==='NotReadableError'?'Камера занята другим приложением. Закрой его и попробуй ещё раз.'
      :'Доступа к камере нет. Если ты только что разрешил, нажми ещё раз. '+(window.claude?'В приложении Claude камера закрыта: открой MeetoCam в Телеграме или браузере.':tg?'Если не помогло, проверь в настройках телефона, что Телеграму можно пользоваться камерой и микрофоном.':'Если не помогло, проверь доступ к камере в настройках браузера.'),0);
    return false;
  }finally{busy=false}
};
/* смена «видео/фото»: камера та же, только просим у неё другой размер */
const refit=()=>{if(S.kind==='photo')stopMic();const t=camS?.getVideoTracks()[0];if(live(camS))t.applyConstraints(camSize()).catch(()=>{})};
const torch=()=>!!camS?.getVideoTracks()[0]?.getCapabilities?.().torch;
const setTorch=on=>camS.getVideoTracks()[0].applyConstraints({advanced:[{torch:on}]});
const lampUI=()=>{
  const ph=S.kind==='photo',on=ph?S.flash!=='off':lampOn;
  $('lamp').hidden=!ph&&!(src.kind==='cam'&&torch());$('lamp').firstChild.textContent=ph?'Вспышка':'Свет';
  $('lamp').classList.toggle('on',on);$('lamp').setAttribute('aria-pressed',on);
};

/* ---------- лента ----------
   Кассета рассчитана на 30 минут в режиме SP. LP идёт вдвое медленнее, EP втрое,
   поэтому на ту же плёнку влезает час или полтора, зато картинка хуже. */
const LEN=1800,SHOT=5; /* SHOT: сколько секунд показывать фото из первой версии */
const RATE={SP:1,LP:.5,EP:1/3},BITS=5e6; /* LP и EP остались у старых сцен */
let tapes=[],clips=[];
const cur=()=>tapes.find(t=>t.id===S.cur&&!t.done);
/* фотоплёнки и снимки лежат отдельно от кассет и сцен */
let films=[],shots=[];
const isP=()=>S.kind==='photo';
const film=()=>films.find(f=>f.id===S.film&&!f.done);
const item=()=>isP()?film():cur();
const shotsOf=f=>shots.filter(c=>c.tape===f.id).sort((a,b)=>a.no-b.no);
const frames=n=>word(n,'кадр','кадра','кадров');
const stock=id=>TAPES[id]||Film.stocks[id];
const nap=ms=>new Promise(r=>setTimeout(r,ms));
const of=t=>clips.filter(c=>c.tape===t.id).sort((a,b)=>a.at-b.at);
const hms=s=>{s=Math.max(0,Math.floor(s));return`${Math.floor(s/3600)}:${pad(Math.floor(s/60)%60)}:${pad(s%60)}`};
const ms=s=>{s=Math.max(0,Math.ceil(s));return`${Math.floor(s/60)}:${pad(s%60)}`};
const word=(n,a,b,c)=>{const d=n%100,e=n%10;return n+' '+(d>10&&d<20?c:e===1?a:e>1&&e<5?b:c)};
const day=t=>{const d=new Date(t);return`${d.getDate()}.${pad(d.getMonth()+1)}.${d.getFullYear()}`};
const fileName=t=>(t.title.replace(/[^\p{L}\p{N} _-]/gu,'').trim().replace(/\s+/g,'-')||'MeetoCam');

/* ---------- склад в памяти браузера ---------- */
const db=new Promise(r=>{try{const q=indexedDB.open(KEY,2);q.onupgradeneeded=()=>{for(const n of['clips','tapes','parts'])if(!q.result.objectStoreNames.contains(n))q.result.createObjectStore(n,{keyPath:'id'})};q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
const io=async(n,fn,mode='readwrite')=>{const d=await db;if(!d)return null;return new Promise(r=>{try{const t=d.transaction(n,mode),q=fn(t.objectStore(n));t.oncomplete=()=>r(q?.result??true);t.onerror=t.onabort=()=>r(null)}catch{r(null)}})};
const saveTape=t=>{const{pic,...o}=t;return io('tapes',s=>s.put(o))};
/* Сцена лежит на складе кусками сырых байтов. Не файлами: Сафари теряет файлы,
   которые достали из хранилища и положили обратно. Файл собирается в памяти, когда нужен. */
const partId=(id,i)=>id+'-'+String(i).padStart(5,'0');
const range=id=>IDBKeyRange.bound(id+'-',id+'-~');
const blobOf=async c=>{
  if(c.n){const list=[];for(let i=0;i<c.n;i++){const p=await io('parts',s=>s.get(partId(c.id,i)),'readonly');if(!p?.buf)throw Error('нет куска '+(i+1)+' из '+c.n);list.push(new Blob([p.buf]))}return new Blob(list,{type:c.type||'video/mp4'})}
  if(c.blob)return new Blob([await c.blob.arrayBuffer()],{type:c.blob.type||'video/mp4'});
  throw Error('пустая сцена');
};
const toParts=async(c,blob)=>{let n=0;for(let p=0;p<blob.size;p+=4e6){const buf=await blob.slice(p,p+4e6).arrayBuffer();if(!await io('parts',s=>s.put({id:partId(c.id,n),buf})))return 0;n++}return n};
const putClip=c=>io('clips',s=>s.put(c));
const dropClip=async c=>{await io('clips',s=>s.delete(c.id));await io('parts',s=>s.delete(range(c.id)))};

/* ---------- запись ---------- */
let mr,t0=0,recRate=1;
/* порядок важен: H.264 телефон сжимает отдельной микросхемой, а VP9 процессором, и тогда он греется */
const TYPES=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4;codecs=avc1.640028,opus','video/mp4;codecs=avc1.42E01F,opus','video/webm;codecs=h264,opus','video/webm;codecs=avc1,opus',...(LITE?['video/webm;codecs=vp8,opus']:[]),'video/mp4','video/webm;codecs=vp9,opus','video/webm'];
/* лента кадров: два маленьких снимка в секунду. По ним видик показывает картинку при перемотке */
const sm=document.createElement('canvas'),sg=sm.getContext('2d');let strips=[],stripT=0;
const strip=()=>{
  const now=performance.now();if(now-stripT<490)return;stripT=now;
  const q=288/Math.max(W,H);if(sm.width!==Math.round(W*q)||sm.height!==Math.round(H*q)){sm.width=Math.round(W*q);sm.height=Math.round(H*q)}
  sg.drawImage(cv,0,0,sm.width,sm.height);const o={t:(now-t0)/1000,b:null},l=strips;l.push(o);sm.toBlob(async b=>{if(b)o.b=await b.arrayBuffer()},'image/jpeg',.62);
};
const putStrip=(id,n,l)=>io('parts',s=>s.put({id:id+'-s'+String(n).padStart(5,'0'),t:l.map(o=>o.t),f:l.map(o=>o.b)}));
const thumb=()=>{const c=document.createElement('canvas');c.width=cv.width/4.8;c.height=cv.height/4.8;c.getContext('2d').drawImage(cv,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.8)};
const recStart=()=>{
  const tape=cur();if(!tape){shop();return false}
  if(!window.MediaRecorder||!cv.captureStream){say('Этот браузер не умеет записывать видео. Нужен Safari на iOS 15 или новее.');return false}
  audio();
  const st=new MediaStream([...cv.captureStream(25).getVideoTracks(),...A.out.stream.getAudioTracks()]);
  const type=TYPES.find(t=>MediaRecorder.isTypeSupported(t))||'',opt={videoBitsPerSecond:BITS,audioBitsPerSecond:128000,videoKeyFrameIntervalDuration:2000};
  try{mr=new MediaRecorder(st,{mimeType:type||undefined,...opt})}catch{mr=new MediaRecorder(st,opt)}
  const id=Date.now(),me=mr;let n=0,queue=[],chain=Promise.resolve(),spare=[];recRate=1;strips=[];stripT=0;
  render();const clip={id,tape:tape.id,kind:'video',at:id,mode:'SP',thumb:thumb(),sec:0,type:(me.mimeType||type||'video/mp4').split(';')[0]};
  /* каждые несколько секунд кусок сразу уходит на склад: если телефон уснёт, снятое не пропадёт */
  const flush=()=>{
    if(!queue.length)return;const b=new Blob(queue),i=n++,sec=(performance.now()-t0)/1000,fr=strips.filter(o=>o.b);queue=[];strips=strips.filter(o=>!o.b);
    chain=chain.then(async()=>{const buf=await b.arrayBuffer();if(!await io('parts',s=>s.put({id:partId(id,i),clip:{...clip,sec},buf})))spare[i]=b;if(fr.length)await putStrip(id,i,fr)});
  };
  me.ondataavailable=e=>{if(!e.data.size)return;queue.push(e.data);if(queue.length>=4)flush()};
  me.onstop=async()=>{
    const sec=(performance.now()-t0)/1000;mr=null;await new Promise(r=>setTimeout(r,60));
    document.body.classList.remove('rec');$('tl').hidden=true;$('rec').setAttribute('aria-label','Запись');try{tg?.disableClosingConfirmation()}catch{}
    tape.used=Math.min(LEN,tape.used+sec*recRate);reels();await saveTape(tape);
    if(me.mimeType)clip.type=me.mimeType.split(';')[0];
    flush();await chain;clip.sec=sec;clip.n=n;
    if(!n)say('Сцена вышла пустой. Попробуй ещё раз.');
    else{
      if(spare.some(Boolean)){ /* склад полон: сцена живёт в памяти до закрытия */
        const list=[];for(let i=0;i<n;i++)list.push(spare[i]||new Blob([(await io('parts',s=>s.get(partId(id,i)),'readonly')).buf]));clip.blob=new Blob(list,{type:clip.type});clip.n=0;say('В телефоне кончилось место. Вытащи кассету и оцифруй её сейчас.',0);
      }else await putClip(clip);
      clips.push(clip);
    }
    if(LEN-tape.used<1)finish(tape,true);
  };
  me.start(1000); /* без нарезки iOS 26 замораживает картинку в длинных записях */t0=performance.now();try{tg?.enableClosingConfirmation()}catch{}
  document.body.classList.add('rec');$('tl').hidden=false;$('rec').setAttribute('aria-label','Остановить запись');
  return true;
};
const recStop=()=>{if(mr?.state==='recording')mr.stop()};
let shown='',zs='',lcd='';
const zoomOsd=()=>{
  $('zb').classList.toggle('up',src.kind==='cam'&&performance.now()<zShow);
  const z=zoom.toFixed(1);
  if(z!==zs){zs=z;$('zx').textContent='×'+z;$('zf').style.width=Math.log(zoom)/Math.log(10)*100+'%';$('rock').setAttribute('aria-valuenow',z)}
};
const lcdFilm=()=>{const f=film(),n=f?f.size-f.used:0,k=f?f.id+n:'';if(k===lcd)return;lcd=k;const b=document.createElement('b');b.textContent=f?n:'--';$('count').replaceChildren(b,f?frames(n).split(' ')[1]:'');$('lm').textContent='ISO';$('num').textContent=f?stock(f.look).iso:'--'};
const reels=(x=0)=>{
  if(isP()){lcdFilm();return 0}
  const t=cur(),u=(t?.used||0)+x,q=Math.min(1,u/LEN);for(const[a,b]of[['ra',2116-q*1540],['rb',576+q*1540]]){$(a).setAttribute('r',Math.sqrt(b));$(a).nextElementSibling.style.setProperty('--'+a,Math.sqrt(b)+'px')}
  const a=hms(u),b=t?'-'+ms(LEN-u):'--:--';if(a+b!==lcd){lcd=a+b;$('count').textContent=a;$('num').textContent=b}
  return LEN-u;
};
const tick=()=>{
  if(isP()){zoomOsd();return}
  const live=mr?(performance.now()-t0)/1000:0,left=reels(live*recRate);
  const top='SP'+(cur()&&left<120?(frameN%24<14?' END':'    '):'');
  if(top!==shown){$('tr').textContent=shown=top}
  zoomOsd();
  if(mr){const c=hms(live).replace(/^0:/,'');if($('clock').textContent!==c)$('clock').textContent=c;if(left<=0)recStop()}
};

/* ---------- кнопки ---------- */
const buzz=k=>{try{tg?.HapticFeedback?.impactOccurred(k)}catch{}};
document.querySelectorAll('.key,#flip').forEach(b=>b.addEventListener('click',()=>buzz('light')));
$('rec').addEventListener('click',()=>buzz('heavy'));
/* зерно пластика */
{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),d=g.createImageData(128,128);for(let i=0;i<d.data.length;i+=4){const v=Math.random()<.5?0:255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=Math.random()*17}g.putImageData(d,0,0);document.documentElement.style.setProperty('--grain',`url(${c.toDataURL()})`);}
/* нажатые кнопки грузим заранее, чтобы при касании картинка не моргала */
for(const n of['p-key-dn','p-key-on','v-key-dn','p-rec-dn','v-rec-dn','p-flip-dn','v-flip-dn','v-led-on','p-bezel','p-door','p-key','p-rec','p-well','p-rock','p-flip','p-lamp','p-name'])new Image().src='skin/'+n+'.webp';
const seg=(id,key,fn)=>{const r=()=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S[key]));$(id).onclick=e=>{const v=e.target.dataset.v;if(!v)return;if(mr)return say('Сначала останови запись.',2500);S[key]=v;keep();r();fn?.()};r()};
addEventListener('resize',()=>eyeKey='');
const note=()=>{tone();reels()};
seg('date','date');seg('leaks','leaks');seg('mirror','mirror');seg('shine','shine',async()=>{if(S.shine==='on'&&!await Shine.ask()){S.shine='off';keep();shineRow()}});
const wv=()=>{$('wearV').textContent=S.wear+'%';tone()};
$('wear').value=S.wear;$('wear').oninput=e=>{S.wear=+e.target.value;wv();keep()};
$('turn').onclick=()=>{S.rot=(S.rot+1)%4;keep();if(src.kind!=='cam')say('Поворот сработает, когда включишь камеру.',3000)};
$('ver').textContent='Версия '+VER;
$('set').onclick=()=>$('panel').showModal();
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>e.target===d&&d.close()));
$('on').onclick=startCam;
$('rec').onclick=async()=>{if(isP())return snap();if(mr)return recStop();if(!cur())return shop();if(src.kind==='off'&&!await startCam())return;recStart()};
$('flip').onclick=async()=>{if(busy||snapping)return;S.face=face=face==='user'?'environment':'user';keep();await startCam(true)};
$('lamp').onclick=async()=>{if(S.kind==='photo'){S.flash=S.flash==='off'?'on':'off';keep();return lampUI()}lampOn=!lampOn;try{await setTorch(lampOn)}catch{lampOn=false;say('Свет не включился.',2500)}lampUI()};
$('shelf').onclick=()=>{if(isP())return room();if(mr)return say('Сначала останови запись.',2500);const t=cur();if(t&&of(t).length)tv.open(t);else if(tapes.some(t=>t.done))room();else say('Смотреть пока нечего: сними первую сцену.',2800)};
$('title').oninput=e=>{const t=item();if(t){t.title=e.target.value;saveTape(t)}};$('title').onkeydown=e=>e.key==='Enter'&&e.target.blur();
/* качелька: чем дальше увёл палец, тем быстрее едет зум; отпустил, и она вернулась */
{
  const r=$('rock'),lever=r.querySelector('i');let pid=null;
  const move=e=>{const b=r.getBoundingClientRect(),d=Math.max(-1,Math.min(1,(e.clientX-b.left-b.width/2)/(b.width*.42)));
    const was=Math.sign(zHold);zHold=Math.abs(d)<.12?0:d;if(Math.sign(zHold)!==was&&zHold)buzz('light');
    lever.style.transform=`translateX(${d*b.width*.085}px) perspective(160px) rotateY(${d*17}deg)`};
  const drop=()=>{pid=null;zHold=0;r.classList.remove('grab');lever.style.transform=''};
  r.onpointerdown=e=>{if(src.kind!=='cam'){say('Зум заработает, когда включишь камеру.',2500)}pid=e.pointerId;try{r.setPointerCapture(pid)}catch{}r.classList.add('grab');move(e)};
  r.onpointermove=e=>e.pointerId===pid&&move(e);
  r.onpointerup=r.onpointercancel=r.onlostpointercapture=drop;
  r.oncontextmenu=e=>e.preventDefault();
  r.onkeydown=e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();setZoom(zWant*(d>0?1.15:1/1.15))}};
}
/* щипок двумя пальцами по экрану */
{
  const f=$('finder'),pts=new Map();let d0=0,z0=1;
  const dist=()=>{const[a,b]=[...pts.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
  f.addEventListener('pointerdown',e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===2){d0=dist();z0=zWant}});
  f.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===2&&d0>10&&src.kind==='cam')setZoom(z0*dist()/d0)});
  for(const n of['pointerup','pointercancel','pointerleave'])f.addEventListener(n,e=>pts.delete(e.pointerId));
}

/* ---------- прилавок Мито ---------- */
const MON='Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь'.split(' ');
const MONA='января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
const month=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)};
const nextGift=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth()+1,1)};
let pick='',state='',taps=0;
const face2={};['hi','love','sleep','cool','shock','laugh','dizzy','cry','huh','wink'].forEach(m=>{const i=new Image();i.src='mito/'+m+'.webp';face2[m]=i});
const mito=(mood,head,text)=>{const i=$('mi'),u='mito/'+mood+'.webp';if(!i.src.endsWith(u))i.src=u;i.classList.remove('pop');void i.offsetWidth;i.classList.add('pop');$('mh').textContent=head;$('mt').textContent=text};
const look=id=>{if(TAPES[id]){T=TAPES[id];tone()}const r=document.documentElement.style;stock(id).line.forEach((c,i)=>r.setProperty('--s'+(i+1),c))};
const buttons=(box,a)=>{$(box).hidden=!a.length;$(box).replaceChildren(...a.map(([t,fn,cl])=>{const b=document.createElement('button');b.textContent=t;if(cl)b.className=cl;if(fn)b.onclick=()=>{buzz('light');fn()};else b.disabled=true;return b}))};
const acts=(...a)=>buttons('buy',a);
const view=(id)=>{for(const n of['start','racks','sign','now','wait','pass'])$(n).hidden=n!==id;state=id};
const racks=()=>{
  const ph=isP(),R=$('racks');
  if(R.dataset.k!==S.kind){R.dataset.k=S.kind;R.replaceChildren(...(ph?Object.keys(Film.stocks):Art.looks).map(l=>{const b=document.createElement('button');b.className='boxy'+(ph?' can':'');b.dataset.id=l;b.setAttribute('aria-label',stock(l).name);b.append(ph?Art.can(l):Art.front(l));b.onclick=()=>{buzz('light');choose(l)};return b}));R.scrollLeft=0}
  R.querySelectorAll('.boxy').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===pick))};
const choose=id=>{pick=id;look(id);racks();const q=stock(id);mito(q.mood,q.name,q.say);$('racks').querySelector(`[data-id=${id}]`).scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'});acts(['Сменить камеру',menu,'alt'],['Взять эту плёнку',isP()?naming:shaping])};
/* видео или фото: меняем корпус, видоискатель и размер кадра у камеры */
const setKind=k=>{
  S.kind=k;keep();const ph=k==='photo';document.body.classList.toggle('photo',ph);
  $('kind').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===k));$('shelf').firstChild.textContent=ph?'Полка':'Смотреть';$('reel').firstChild.textContent=ph?'Плёнка':'Кассета';$('tr').hidden=ph;
  $('rec').setAttribute('aria-label',ph?'Снять кадр':'Запись');$('title').setAttribute('aria-label',ph?'Подпись на плёнке':'Подпись на кассете');
  if(lampOn){setTorch(false).catch(()=>{});lampOn=false}lcd=shown='';eyeKey='';refit();lampUI();insert(item());paint();
};
const paint=()=>{const ph=isP();document.querySelector('meta[name=theme-color]').content=ph?'#1d1d20':'#3c3c3f';try{tg?.setHeaderColor(ph?'#1d1d20':'#48484b');tg?.setBackgroundColor(ph?'#1d1d20':'#2c2c2f')}catch{}};
const toChrome=()=>{const u=location.origin+location.pathname;try{tg.openLink(u,{try_browser:'chrome'})}catch{open(u,'_blank')}};
/* большая карточка: картинка, название, подпись */
const card=(k,name,art,note,fn)=>{const b=document.createElement('button');b.dataset.k=k;const a=document.createElement('div');a.className='art';a.append(...[art].flat());const n=document.createElement('b'),e=document.createElement('em');n.textContent=name;e.textContent=note;b.append(a,n,e);b.onclick=()=>{buzz('light');fn(k)};return b};
/* ---- главный экран: видео или фото ---- */
const menu=()=>{
  if(mr)return say('Сначала останови запись.',2500);if(snapping)return;
  say('');document.body.classList.add('shop');$('gate').hidden=true;$('out').hidden=!(src.kind==='cam'&&item());view('start');
  const v=cur(),f=film(),soon='Новая 1 '+MONA[nextGift().getMonth()],first=!tapes.length&&!films.length;
  const open=k=>{setKind(k);shop()};
  $('start').replaceChildren(
    card('video','Видео',Art.front(v?v.look:'home',v?{title:v.title,img:v.pic}:{}),v?roomFor(v):S.month!==month()||S.cv?'Кассета ждёт тебя':soon,open),
    card('photo','Фото',Art.can(f?f.look:'sun',f?{title:f.title}:{}),f?'Осталось '+frames(f.size-f.used):S.fmonth!==month()||S.cp?'Плёнка ждёт тебя':soon,open));
  mito(first?'hi':'wink',first?'Привет, я Мито!':'Что снимаем?',inTgDroid()?'Видео или фото? А в Chrome камера спросит разрешение всего один раз.':first?'Раз в месяц дарю кассету и фотоплёнку. Что снимаем сегодня?':'Видео на кассету или фото на плёнку?');
  acts(...(tapes.some(t=>t.done)||films.some(t=>t.done)?[['Полка',room,'alt']]:[]),...(inTgDroid()?[['Открыть в Chrome',toChrome,'alt']]:[]),...(first||window.claude||S.inv===month()?[]:[['Позвать друга',()=>inviteView(menu),'alt']]));
};
/* сколько видео ещё поместится: «осталось 24:10» похоже на обратный отсчёт */
const roomFor=t=>{const q=Math.max(0,LEN-t.used);return'Ещё влезет '+(q<60?Math.round(q)+' с':Math.floor(q/60)+' мин')};
/* плёнки сверх подарка: купленные за звёзды или полученные по паролю. Тратятся только после месячного подарка */
const ck2=()=>isP()?'cp':'cv';
const extra=()=>S[ck2()]|0;
const gifted=()=>isP()?S.fmonth:S.month,setGift=m=>{if(isP())S.fmonth=m;else S.month=m;keep()};
const shop=()=>{
  if(mr)return say('Сначала останови запись.',2500);if(snapping)return;
  const t=item();say('');document.body.classList.add('shop');$('gate').hidden=true;$('out').hidden=!(src.kind==='cam'&&t);
  if(t)return loaded(t);
  document.body.classList.add('empty');
  if(gifted()!==month()||extra())return gift();
  waiting();
};
const gift=()=>{
  pick='';view('racks');racks();acts(['Сменить камеру',menu,'alt'],['Выбери плёнку']);
  const m=MON[new Date().getMonth()];
  if(gifted()===month())return mito('love',isP()?'Ещё одна фотоплёнка':'Ещё одна кассета',(extra()>1?`Их у тебя ${extra()}. `:'')+(isP()?`На ней ${Film.SIZE} кадров. Выбирай.`:'В неё влезет 30 минут видео. Выбирай.'));
  if(isP())mito('hi',films.length?m+' пришёл!':'Фотоплёнка в подарок',`На ней ${Film.SIZE} кадров. Снимай, когда захочется, а что вышло, увидишь после проявки.`);
  else if(tapes.length)mito('hi',m+' пришёл!','Держи новую кассету. В неё влезет 30 минут видео, снимай понемногу в любой день.');
  else mito('hi','Кассета в подарок','В неё влезет 30 минут видео. Снимай понемногу, в любой день.');
};
/* формат выбираем отдельно от имени: у кассеты он один навсегда */
const SHAPES={'4:3':['Горизонтально','горизонтально'],'3:4':['Вертикально','вертикально']};
const shapeArt=f=>{
  const tall=f==='3:4',c=document.createElement('canvas'),w=c.width=tall?240:320,h=c.height=tall?320:240,x=c.getContext('2d'),m=12;
  x.fillStyle='#17171c';x.beginPath();x.roundRect(0,0,w,h,20);x.fill();x.beginPath();x.roundRect(m,m,w-m*2,h-m*2,10);x.clip();
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#5db4e8');g.addColorStop(1,'#ffe9b0');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.fillStyle='#ffb80f';x.beginPath();x.arc(w*.66,h*.42,30,0,7);x.fill();
  x.fillStyle='#4f9a52';x.beginPath();x.ellipse(w*.18,h*1.02,w*.62,h*.36,0,0,7);x.fill();x.fillStyle='#2f7a45';x.beginPath();x.ellipse(w*.9,h*1.06,w*.66,h*.32,0,0,7);x.fill();
  x.fillStyle='#e5402f';x.beginPath();x.arc(36,38,9,0,7);x.fill();return c;
};
let shape='';
const shaping=()=>{
  view('start');state='shape';
  const draw=()=>{$('start').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===shape));acts(['Назад',()=>{shape='';view('racks');choose(pick)},'alt'],shape?['Дальше',naming]:['Выбери формат'])};
  $('start').replaceChildren(...Object.keys(SHAPES).map(f=>card(f,SHAPES[f][0],shapeArt(f),f,k=>{shape=S.fmt=k;keep();size(k);draw()})));
  mito('cool','Как будем снимать?','Вся кассета будет в одном формате, потом его не поменять.');draw();
};
const naming=()=>{
  view('sign');const d=new Date();$('name').value=MON[d.getMonth()]+' '+d.getFullYear();
  mito('wink','Как назовём?',isP()?'Имя останется на альбоме и на полке.':`Снимаем ${SHAPES[S.fmt][1]}. Имя останется на коробке и на полке.`);
  acts(['Назад',()=>{if(!isP())return shaping();view('racks');choose(pick)},'alt'],['Зарядить',take]);
};
$('name').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
const take=async()=>{
  const title=$('name').value.trim()||MON[new Date().getMonth()],now=Date.now();let t;shape='';
  if(isP()){t={id:'f'+now,kind:'film',look:pick,title,born:now,size:Film.SIZE,used:0,done:0,dev:0};films.push(t);S.film=t.id;tell('photo')}
  else{t={id:'t'+now,look:pick,title,fmt:S.fmt,born:now,used:0,done:0,cover:null};tapes.push(t);S.cur=t.id;tell('video')}
  if(gifted()!==month())setGift(month());else if(extra()){S[ck2()]--;t.extra=1;keep()}
  saveTape(t);try{navigator.storage?.persist?.()}catch{}
  insert(t);leave();
};
const insert=t=>{
  document.body.classList.toggle('empty',!t);$('title').value=t?.title||'';
  if(t){look(t.look);if(t.kind!=='film'){S.fmt=t.fmt;size(t.fmt)}}
  reels()};
const leave=async()=>{
  const t=item();if(t)look(t.look);document.body.classList.remove('shop');eyeKey='';
  document.body.classList.add('load');setTimeout(()=>document.body.classList.remove('load'),750);buzz('heavy');
  if(src.kind!=='cam'||!isP()&&!live(micS)&&!noMic){$('gate').hidden=src.kind==='cam';await startCam()}
};
const loaded=t=>{
  insert(t);view('now');const ph=isP(),n=ph?t.used:of(t).length,all=ph?t.size:LEN;
  const d=document.createElement('div');d.innerHTML='<strong></strong><em></em><u><i></i></u><span></span>';
  d.querySelector('strong').textContent=t.title;d.querySelector('em').textContent=ph?'Осталось '+frames(t.size-t.used):roomFor(t);d.querySelector('i').style.width=Math.max(2,t.used/all*100)+'%';
  d.querySelector('span').textContent=ph?`«${stock(t.look).name}», ISO ${stock(t.look).iso}`:`${n?word(n,'сцена','сцены','сцен')+' на ленте':'Лента чистая'}`;
  const a=ph?Art.can(t.look,{title:t.title}):Art.front(t.look,{title:t.title,img:t.pic});if(ph)a.className='can';$('now').replaceChildren(a,d);
  const on=src.kind==='cam';
  if(ph)mito(on?'wink':'hi',on?'Плёнка на месте':'С возвращением!',n?'Подглядеть нельзя. Снимки увидишь, когда проявим.':'Целься не спеша: кадров мало, а переснять нельзя.');
  else mito(on?'wink':'hi',on?'Кассета на месте':'С возвращением!',n?'Пишем дальше, сцена за сценой. Переснять нельзя, и в этом вся прелесть.':'В кассету влезет 30 минут видео. Снимай понемногу, в любой день.');
  acts(['Сменить камеру',menu,'alt'],[n?'Вытащить':'Другую',()=>n?eject(t):undo(t),'alt'],['Снимать',leave]);
};
const undo=async t=>{if(isP()){films=films.filter(x=>x!==t);S.film=''}else{tapes=tapes.filter(x=>x!==t);S.cur=''}io('tapes',s=>s.delete(t.id));if(t.extra){S[ck2()]=extra()+1;keep()}else setGift('');shop()};
const eject=t=>{
  const g=nextGift(),has=gifted()!==month()||extra()>0,ph=isP(),a=ph?'Доснять её потом не выйдет':'Дописать её потом не выйдет';
  mito('shock','Точно вытащить?',has?a+'.':`${a}, а новую подарю 1 ${MONA[g.getMonth()]}.`);
  acts(['Оставить',()=>loaded(t),'alt'],['Вытащить',()=>ph?finishFilm(t):finish(t),'bad']);
};
const finishFilm=async(f,full)=>{f.done=Date.now();S.film='';keep();await saveTape(f);buzz('heavy');insert(null);document.body.classList.remove('load');shop();lab(f,full)};
const finish=async(t,full)=>{
  t.done=Date.now();S.cur='';keep();tell('tape');await saveTape(t);buzz('heavy');insert(null);
  document.body.classList.remove('load');shop();room();hold(t,full?'Плёнка кончилась! Кассета готова.':'Кассета готова. Покрути её.');
};
const waiting=()=>{
  view('wait');const ph=isP(),g=nextGift(),n=Math.ceil((g-Date.now())/864e5),all=[...tapes,...films].filter(t=>t.done),last=(ph?films:tapes).filter(t=>t.done).sort((a,b)=>b.done-a.done)[0];
  if(last)look(last.look);
  $('leaf').querySelector('b').textContent=MON[g.getMonth()];$('leaf').querySelector('span').textContent='1';
  $('wait').querySelector('p').textContent=`До новой плёнки ${word(n,'день','дня','дней')}. Самое время пересмотреть то, что уже снято.`;
  mito('sleep',ph?'Кадры кончились':'Плёнки кончились',`Следующую подарю 1 ${MONA[g.getMonth()]}.`);
  acts(['Сменить камеру',menu,'alt'],...(all.length?[['Полка',room,'alt']]:[]),...(window.claude?[]:[['Ещё одну',moreView]]));
};
/* ---- ещё одна плёнка в том же месяце: за друга или за звёзды ---- */
const moreView=()=>{
  const ph=isP(),used=S.inv===month(),pic=l=>ph?Art.can(l):Art.front(l);view('start');state='more';
  $('start').replaceChildren(
    card('friend','Позвать друга',ph?[pic('sun'),pic('neon')]:[pic('beach'),pic('night')],used?'Снова 1 '+MONA[nextGift().getMonth()]:'Обоим по плёнке',()=>inviteView(moreView)),
    card('buy','Купить',pic(ph?'late':'home'),'250 звёзд',buyView));
  $('start').firstChild.firstChild.classList.add('two');
  mito('hi','Хочешь ещё одну?','Позови друга, и я подарю по плёнке вам обоим. Или купи.');
  acts(['Назад',waiting,'alt']);
};
/* Раз в месяц и только за нового друга: это проверяет бот, он же присылает обоим кнопки с подарком */
const inviteView=back=>{
  const ph=isP();view('now');state='friend';
  const art=ph?Art.can('sun'):Art.front('beach',{title:'Для друга'});if(ph)art.className='can';
  const d=document.createElement('div');d.innerHTML='<strong>Вам обоим</strong><em>по плёнке</em><span>Раз в месяц, только за нового друга</span>';$('now').replaceChildren(art,d);
  if(S.inv===month()){mito('wink','Подарок уже у тебя',`Следующего друга зови 1 ${MONA[nextGift().getMonth()]}.`);return acts(['Назад',back,'alt'])}
  mito('love','Позови друга','Отправь ему ссылку. Он нажмёт «Старт», и бот пришлёт подарок вам обоим.');
  acts(['Назад',back,'alt'],['Отправить ссылку',()=>sendLink(back)]);
};
const sendLink=back=>{
  const u=tg?.initDataUnsafe?.user,chat=`https://t.me/${BOT}?start=`,e=encodeURIComponent;
  const go=()=>{try{
    if(u?.id)tg.openTelegramLink(`https://t.me/share/url?url=${e(chat+'i_'+u.id.toString(36))}&text=${e('Это MeetoCam, камера, которая снимает как на VHS и на фотоплёнку. Приходи по ссылке, и нам обоим подарят ещё по плёнке.')}`);
    else if(tg)tg.openTelegramLink(chat+'invite');else open(chat+'invite_web','_blank');
  }catch{}};
  /* без разрешения писать бот не сможет прислать подарок */
  if(u?.id&&!u.allows_write_to_pm)try{tg.requestWriteAccess(go)}catch{go()}else go();
  mito('love','Жду твоего друга','Когда он придёт, подарок будет в чате с ботом.');
  acts(['Назад',back,'alt'],['Отправить ещё раз',()=>sendLink(back)]);
};
/* ---- ещё одна плёнка за звёзды ----
   Ссылки на оплату лежат в shop.json. Если их там нет или открыт обычный браузер, покупка идёт в чате с ботом.
   После оплаты бот присылает кнопку «Забрать»: она нужна, если приложение закрылось раньше времени. */
const BOT='MeetoCam_bot';
const buyView=async()=>{
  const ph=isP(),k=S.kind;let sh={price:250};view('now');state='buy';
  const art=ph?Art.can('sun'):Art.front('home');if(ph)art.className='can';
  const d=document.createElement('div');d.innerHTML='<strong></strong><em></em><span></span><a></a>';
  d.querySelector('strong').textContent=ph?'Плёнка':'Кассета';d.querySelector('span').textContent=(ph?`${Film.SIZE} кадров`:'30 минут видео')+', около 500 ₽';
  const a=d.querySelector('a');a.textContent='Покупая, ты принимаешь условия';a.href='terms.html';a.onclick=e=>{e.preventDefault();try{tg.openLink(new URL('terms.html',location.href).href)}catch{open('terms.html','_blank')}};
  const show=()=>{d.querySelector('em').textContent=sh.price+' звёзд';
    mito('huh','Точно нужна ещё одна?',`Цена высокая нарочно: вдруг лучше подождать? 1 ${MONA[nextGift().getMonth()]} подарю новую.`);
    acts(['Подожду',waiting,'alt'],[`Купить за ${sh.price} ⭐`,()=>pay(sh[k],k)])};
  $('now').replaceChildren(art,d);show();
  try{const q=await(await fetch('shop.json',{cache:'no-store'})).json();if(state==='buy'&&S.kind===k){sh={...sh,...q};show()}}catch{}
};
const pay=(link,k)=>{
  if(!link||!tg){const u=`https://t.me/${BOT}?start=buy_${k}`;try{tg?tg.openTelegramLink(u):open(u+'_web','_blank')}catch{}acts(['Назад',waiting,'alt']);return mito('wink','Жду тебя в чате','Оплати там и забери плёнку по кнопке.')}
  acts(['Назад',waiting,'alt'],['Оплата…']);
  try{tg.openInvoice(link,st=>{
    if(st==='paid'){credit(k);if(S.kind===k&&/buy|wait/.test(state)&&!item())gift();buzz('heavy')}
    else if(state==='buy')buyView().then(()=>{if(st==='failed')mito('cry','Оплата не прошла','Звёзды остались у тебя. Попробуй ещё раз.');else if(st==='pending')mito('sleep','Платёж ещё идёт','Когда он пройдёт, забери плёнку в чате с ботом.')});
  })}catch{buyView().then(()=>mito('cry','Телеграм устарел','Обнови его, и можно будет платить звёздами.'))}
};
const credit=(k,code='')=>{S[k==='photo'?'cp':'cv']=(S[k==='photo'?'cp':'cv']|0)+1;S.buys=[...(S.buys||[]),{k,at:Date.now(),c:code}].slice(-60);keep()};
/* кнопка «Забрать» из чата: вид плёнки, время оплаты и код. Один код срабатывает один раз,
   а если плёнка уже пришла сразу после оплаты, второй раз не выдаём */
const claim=q=>{
  const[k,at,code]=String(q).split('.');if(!/^(video|photo)$/.test(k)||!/^\d+$/.test(at)||!/^\w{6,}$/.test(code||''))return'';
  const l=S.buys||[];if(l.some(b=>b.c===code))return'old';
  const b=l.find(b=>!b.c&&b.k===k&&Math.abs(b.at/1000-at)<900);if(b){b.c=code;keep();return'old'}
  credit(k,code);return k;
};
/* подарок за друга: вид плёнки и код. У пригласившего код с месяцем, у нового друга без него */
const claimGift=q=>{
  const[k,code]=String(q).split('.'),m=/^(?:new_[0-9a-z]+|inv_[0-9a-z]+_(\d{4})(\d\d))$/.exec(code||'');if(!/^(video|photo)$/.test(k)||!m)return'';
  if((S.buys||[]).some(b=>b.c===code))return'old';
  if(m[1])S.inv=m[1]+'-'+m[2];credit(k,code);return k;
};
/* ---- секрет: семь раз щёлкнуть Мито по носу, и он спросит пароль ----
   Самого пароля тут нет, только его отпечаток */
const PASS='3342b4908ab293611570d7f7f42b00b8c6b30ccc9e66ef29435f0411f13c90fc';let miss=0;
const askPass=()=>{
  view('pass');const i=$('word');i.value='';mito('wink','Пароль?','Скажи волшебное слово, и я достану ещё одну плёнку.');
  acts(['Назад',waiting,'alt'],['Сказать',tryPass]);i.focus();
};
const tryPass=async()=>{
  const v=$('word').value.trim().toLowerCase();if(!v)return $('word').focus();if(miss>=5)return mito('sleep','Дай отдохнуть','Слишком много попыток. Приходи через минуту.');
  acts(['Назад',waiting,'alt'],['Думаю…']);const e=new TextEncoder();let h='';
  try{const k=await crypto.subtle.importKey('raw',e.encode(v),'PBKDF2',false,['deriveBits']);h=[...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:e.encode('meetocam:mito'),iterations:200000},k,256))].map(x=>x.toString(16).padStart(2,'0')).join('')}catch{}
  if(state!=='pass')return;$('word').blur();
  if(h===PASS){miss=0;S[ck2()]=extra()+1;keep();buzz('heavy');gift();return mito('love','Ладно, уговорил','Держи ещё одну. Только никому.')}
  if(++miss===5)setTimeout(()=>miss=0,60000);buzz('rigid');$('word').value='';mito('huh','Не-а','Это не то слово.');acts(['Назад',waiting,'alt'],['Сказать',tryPass]);
};
$('word').onkeydown=e=>{if(e.key==='Enter')tryPass()};
$('mi').onclick=()=>{buzz('light');taps++;clearTimeout($('mi').t);$('mi').t=setTimeout(()=>taps=0,2500);if(taps>=7&&state==='wait'){taps=0;askPass()}};
$('out').onclick=leave;
$('reel').onclick=$('win').onclick=shop;
/* переключатель под экраном виден всегда: сразу другая камера, а если в ней нет плёнки, то прилавок */
$('kind').onclick=e=>{
  const k=e.target.dataset.v;if(!k||k===S.kind)return;
  if(mr)return say('Сначала останови запись.',2500);if(snapping||busy)return;
  buzz('heavy');const open=document.body.classList.contains('shop');setKind(k);open||!item()?shop():leave();
};

/* ---------- полка ---------- */
const meta=t=>{const c=of(t),v=c.filter(x=>x.kind==='video').length,p=c.length-v,sec=c.reduce((a,x)=>a+x.sec,0);return{c,v,p,sec}};
const facts=t=>{const m=meta(t),a=day(m.c[0]?.at||t.born),b=day(t.done||Date.now());return['Снято: '+(a===b?a:a+' – '+b),[m.v&&word(m.v,'сцена','сцены','сцен'),m.p&&word(m.p,'фото','фото','фото'),hms(m.sec).replace(/^0:/,'')].filter(Boolean).join(', '),`Плёнка «${TAPES[t.look].name}»`]};
const art=t=>({look:t.look,title:t.title,fmt:t.fmt,img:t.pic,fit:t.fit,mito:face2.hi.naturalWidth?face2.hi:null});
/* Полка объёмная: у коробок есть верх и бока, за ними стенка. dx и dy говорят, куда уходит глубина, их меняет наклон телефона */
let tip={x:0,y:0},deepKey='';
const deep=()=>{
  const d=Math.PI/180,x=Math.max(-32,Math.min(32,5-Math.sin(tip.x*d)*30)),y=Math.max(1.5,Math.min(19,9+Math.sin(tip.y*d)*16)),k=x.toFixed(1)+y.toFixed(1);if(k===deepKey)return;deepKey=k;
  const r=$('rows'),s=r.style;s.setProperty('--dx',x.toFixed(2));s.setProperty('--dy',y.toFixed(2));s.setProperty('--rx',Math.max(0,x).toFixed(2));s.setProperty('--lx',Math.max(0,-x).toFixed(2));r.classList.toggle('lf',x<0);
};
const box3=(c,cover)=>{
  const b=document.createElement('span'),el=k=>{const e=document.createElement('i');e.className=k;b.append(e);return e};b.className='bx';el('ws');
  const tone=(x,y,k)=>{try{const p=c.getContext('2d').getImageData(c.width*x|0,c.height*y|0,1,1).data;return`rgb(${[0,1,2].map(i=>Math.round(p[i]*k+(k<1?0:14))).join()})`}catch{return'#333'}};
  el('tp').style.backgroundColor=tone(.5,.03,1);el('sl').style.backgroundColor=tone(.06,.5,.7);const r=el('sr');r.style.backgroundColor=tone(.94,.5,.7);if(cover)r.append(cover);
  b.append(c);return b;
};
/* место на полке: корешок с украшениями, а у крайней коробки видна и обложка */
const fillSlot=(b,t,open)=>{
  const o=art(t),f=t.kind==='film',c=f?Art.album(o):Art.spine(o),q=open?f?Art.albumFront(o):Art.front(t.look,o):null,e=box3(c,q);
  Deco.paint(c.getContext('2d'),t.deco?.s,c.height);if(q)Deco.paint(q.getContext('2d'),t.deco?.f,q.height);b.replaceChildren(e);
};
const slot=t=>[...$('rows').querySelectorAll('button')].find(b=>b.dataset.id===String(t.id));
/* доска под каждым рядом и обои на задней стенке */
const planks=()=>{
  const r=$('rows');r.querySelector('.back')?.remove();const h=parseFloat(getComputedStyle(r).getPropertyValue('--h'))+48,H=Math.max(r.scrollHeight,r.clientHeight),b=document.createElement('div');
  b.className='back';b.style.height=H+'px';const add=(k,i)=>{const e=document.createElement('i');e.className=k;e.style.setProperty('--r',i);b.append(e)};
  add('wl',0);for(let i=0;i<H/h;i++){add('pl',i);add('pf',i)}r.prepend(b);
};
addEventListener('resize',()=>document.body.classList.contains('home')&&planks());
const room=()=>{
  if(mr||snapping)return;document.body.classList.add('home');rest();
  const list=[...tapes,...films].filter(t=>t.done).sort((a,b)=>a.done-b.done),nt=list.filter(t=>t.kind!=='film').length,nf=list.length-nt;
  $('cnt').textContent=[nt&&word(nt,'кассета','кассеты','кассет'),nf&&word(nf,'плёнка','плёнки','плёнок')].filter(Boolean).join(', ');
  const el=list.map((t,i)=>{const b=document.createElement('button'),f=t.kind==='film';
    b.setAttribute('aria-label',f?(t.dev?'Альбом ':'Непроявленная плёнка ')+t.title:'Кассета '+t.title);
    b.style.setProperty('--i',i);b.dataset.id=t.id;const nx=list[i+1],raw=f&&!t.dev;b.dataset.open=!nx||nx.kind==='film'&&!nx.dev?1:'';
    if(raw){b.className='can';const s=document.createElement('i');s.className='ws';b.append(s,Art.can(t.look,{title:t.title}))}else fillSlot(b,t,b.dataset.open);
    b.onclick=()=>{if(held||fly)return;buzz('light');raw?lab(t):hold(t)};return b});
  const i=new Image();i.src='mito/'+(list.length?'cool':'huh')+'.webp';i.alt='';
  if(!list.length){const p=document.createElement('p');p.textContent='Пока пусто. Сюда встанут отснятые кассеты и альбомы с фотографиями.';el.push(p)}
  $('rows').replaceChildren(...el,i);deepKey='';deep();planks();
};
$('roomx').onclick=()=>{document.body.classList.remove('home');if(document.body.classList.contains('shop')){if(state==='start')menu()}else if(!item())shop();unrest()};

/* ---------- фотоаппарат ----------
   Кадр сохраняется таким, каким его увидела камера, и никому не показывается.
   Зерно, цвет и засветы появляются только в проявочной. */
let snapping=false,eyeKey='',ck=null;
const aimEye=()=>{
  const m=src.front&&S.mirror==='on'?-1:1,z=zoom.toFixed(3),k=[S.rot,m,z].join();if(k===eyeKey)return;eyeKey=k;
  const q=S.rot%2;feed.style.width=q?'100cqh':'100cqw';feed.style.height=q?'100cqw':'100cqh';
  feed.style.transform=`translate(-50%,-50%) scale(${z*m},${z}) rotate(${S.rot*90}deg)`;
};
const grabFrame=()=>{
  const tall=innerHeight>=innerWidth,a=tall?2/3:3/2,q=S.rot%2,vw=feed.videoWidth,vh=feed.videoHeight,fw=q?vh:vw,fh=q?vw:vh;
  const cw=Math.min(fw,fh*a)/zoom,ch=cw/a,k=Math.max(1200,Math.min(2048,Math.max(cw,ch)))/Math.max(cw,ch),c=document.createElement('canvas');c.width=Math.round(cw*k);c.height=Math.round(ch*k);
  const g=c.getContext('2d'),sw=q?ch:cw,sh=q?cw:ch;g.imageSmoothingQuality='high';g.translate(c.width/2,c.height/2);if(src.front&&S.mirror==='on')g.scale(-1,1);g.rotate(S.rot*Math.PI/2);
  g.drawImage(feed,(vw-sw)/2,(vh-sh)/2,sw,sh,-sw*k/2,-sh*k/2,sw*k,sh*k);return c;
};
/* щелчок затвора и короткая протяжка плёнки */
const clack=()=>{try{
  ck??=new(window.AudioContext||window.webkitAudioContext)();ck.resume();const t=ck.currentTime+.01,b=ck.createBuffer(1,ck.sampleRate*.9,ck.sampleRate),d=b.getChannelData(0),sr=ck.sampleRate;
  const hit=(at,len,v)=>{const a=at*sr|0;for(let i=0;i<len*sr&&a+i<d.length;i++)d[a+i]+=(Math.random()*2-1)*v*Math.exp(-i/(len*sr*.22))};
  hit(0,.03,.9);hit(.055,.05,.6);for(let i=0;i<13;i++)hit(.2+i*.045,.02,.16+.05*Math.sin(i));
  const s=ck.createBufferSource(),f=ck.createBiquadFilter(),g=ck.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=2300;f.Q.value=.6;g.gain.value=.55;s.connect(f).connect(g).connect(ck.destination);s.start(t);
}catch{}};
/* свет включился не сразу в нужную силу: ждём, пока камера подстроится, иначе лицо выгорит */
const probe=document.createElement('canvas');probe.width=24;probe.height=32;const pgx=probe.getContext('2d',{willReadFrequently:true});
const settle=async()=>{
  const t=performance.now();let was=-1,ok=0;await nap(170);
  while(performance.now()-t<900){
    pgx.drawImage(feed,0,0,24,32);const d=pgx.getImageData(0,0,24,32).data;let m=0;for(let i=0;i<d.length;i+=4)m+=d[i]+d[i+1]+d[i+2];m/=2304;
    if(was>=0&&Math.abs(m-was)<1+was*.025){if(++ok>1)break}else ok=0;was=m;await nap(55)}
};
const snap=async()=>{
  const f=film();if(!f)return shop();if(snapping||busy)return;
  if(src.kind!=='cam')return startCam();
  if(feed.readyState<2)return;
  snapping=true;say('');const fl=S.flash!=='off',tor=fl&&!src.front&&torch(),pop=$('pop'),began=performance.now();pop.className='';
  try{
    if(tor){await setTorch(true).catch(()=>{});await settle()}
    else if(fl&&src.front){pop.className='pre';await nap(200)} /* экран светит в лицо вместо вспышки */
    const shot=grabFrame();
    if(fl){pop.className='';void pop.offsetWidth;pop.className='go'}
    clack();buzz('heavy');if(tor)setTorch(false).catch(()=>{});
    document.body.classList.add('wind');for(let i=0;i<6;i++)setTimeout(()=>{if(tg?.HapticFeedback)try{tg.HapticFeedback.selectionChanged()}catch{}else navigator.vibrate?.(6)},210+i*85);
    const at=Date.now(),c={id:at,tape:f.id,kind:'shot',no:f.used+1,at,type:'image/jpeg',n:1,seed:Math.random()*1e9|0,date:S.date,leaks:S.leaks,flash:fl?1:0,dev:0};
    const b=await new Promise(r=>shot.toBlob(r,'image/jpeg',.93)),buf=b&&await b.arrayBuffer();
    if(!buf||!await io('parts',s=>s.put({id:partId(at,0),buf}))||!await putClip(c)){await dropClip(c);say('Кадр не сохранился: в телефоне кончилось место.',0);return}
    f.used++;shots.push(c);await saveTape(f);lcdFilm();
    await nap(Math.max(0,950-(performance.now()-began)));
    if(f.used>=f.size){snapping=false;await finishFilm(f,true)}
  }catch(e){console.error(e);say('Кадр не вышел. Попробуй ещё раз.',3000)}
  finally{snapping=false;document.body.classList.remove('wind');if(pop.className==='pre')pop.className=''}
};

/* ---------- проявочная ---------- */
let roll=null,labRun=0,bigN=0,bigU='';
const picture=async b=>{const i=new Image(),u=URL.createObjectURL(b);i.src=u;await i.decode();i.done=()=>URL.revokeObjectURL(u);return i};
const mini=(c,l=420)=>{const k=l/Math.max(c.width,c.height),e=document.createElement('canvas');e.width=Math.round(c.width*k);e.height=Math.round(c.height*k);const g=e.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,e.width,e.height);return e.toDataURL('image/jpeg',.82)};
const close=id=>$(id).classList.remove('open');
const lab=(f,full)=>{
  rest();roll=f;const n=shotsOf(f).filter(c=>!c.dev).length,c=Art.can(f.look,{title:f.title});c.className='can';
  $('dt').textContent=f.title;$('bath').replaceChildren(c);$('rope').replaceChildren();$('dbar').hidden=true;
  $('dinfo').textContent=n?(full?'Плёнка кончилась! ':'')+`${frames(n)} ${n%10===1&&n%100!==11?'ждёт':'ждут'} проявки. Никто их ещё не видел, даже ты.`:'На этой плёнке пусто.';
  buttons('dact',n?[['Позже',()=>$('darkx').click(),'alt'],['Проявить',()=>soak(f)]]:[['Выбросить',()=>trash(f)]]);$('dark').classList.add('open');
};
const soak=async f=>{
  const me=++labRun,all=shotsOf(f),todo=all.filter(c=>!c.dev),base=all.length-todo.length,bar=$('dbar').firstChild;let bad=0;
  buttons('dact',[]);$('dbar').hidden=false;bar.style.width=base/all.length*100+'%';
  for(const[i,c]of todo.entries()){
    if(me!==labRun)return;const t=performance.now();$('dinfo').textContent=`Проявляю кадр ${base+i+1} из ${all.length}`;
    try{
      const neg=await blobOf(c),raw=await picture(neg),out=Film.develop(raw,{look:f.look,seed:c.seed,no:c.no,at:c.at,date:c.date,flash:c.flash,leaks:c.leaks});raw.done();
      const b=await new Promise(r=>out.toBlob(r,'image/jpeg',.9)),buf=await b.arrayBuffer(),th=mini(out);
      /* негатив храним: по нему снимок можно будет напечатать заново */
      const nb=await neg.arrayBuffer();await io('parts',s=>s.put({id:c.id+'-n',buf:nb}));
      if(!await io('parts',s=>s.put({id:partId(c.id,0),buf})))throw Error('склад');
      c.dev=1;c.thumb=th;c.w=out.width;c.h=out.height;await putClip(c);if(me!==labRun)return;
      const im=()=>{const q=new Image();q.src=th;q.alt='';return q},p=document.createElement('div');p.className='paper'+(c.w>c.h?' wide':'');p.append(im());$('bath').replaceChildren(p);buzz('light');
      await nap(Math.max(60,(i<4?1000:i<10?620:380)-(performance.now()-t)));
      const s=document.createElement('span');s.append(im());$('rope').prepend(s);while($('rope').children.length>7)$('rope').lastChild.remove();
    }catch(e){console.error(e);bad++}
    bar.style.width=(base+i+1)/all.length*100+'%';
  }
  Film.free();if(me!==labRun)return;
  if(bad){$('dinfo').textContent=`Не проявилось: ${frames(bad)}.`;buttons('dact',[['Ещё раз',()=>soak(f)],...(bad<all.length?[['Смотреть остальное',()=>dry(f),'alt']]:[])]);return}
  dry(f);
};
const dry=async f=>{f.dev=Date.now();tell('film');await saveTape(f);buzz('heavy');close('dark');if(document.body.classList.contains('home'))room();else shop();album(f)};
$('darkx').onclick=()=>{labRun++;close('dark');Film.free();room()};
const trash=async f=>{for(const c of shotsOf(f))await dropClip(c);shots=shots.filter(c=>c.tape!==f.id);films=films.filter(x=>x!==f);await io('tapes',s=>s.delete(f.id));close('dark');close('album');room()};

/* ---------- альбом ---------- */
const album=f=>{
  rest();roll=f;const l=shotsOf(f).filter(c=>c.dev);$('at').textContent=f.title;$('ainfo').textContent=`${frames(l.length)}, плёнка «${stock(f.look).name}», ISO ${stock(f.look).iso}`;
  $('prints').replaceChildren(...l.map((c,i)=>{const b=document.createElement('button'),q=new Image();q.src=c.thumb;q.alt='Кадр '+c.no;q.loading='lazy';q.style.aspectRatio=c.w+'/'+c.h;b.style.setProperty('--a',(Math.sin(c.seed)*2.2).toFixed(2)+'deg');b.append(q);b.onclick=()=>{buzz('light');big(i)};return b}));
  const all=async chat=>{const a=[];for(const c of l)a.push(await shotFile(f,c));(chat?toChat:save)(a,`«${f.title}», плёнка «${stock(f.look).name}»`,$('ainfo'),'Сохранено. Альбом остаётся на полке.')};
  buttons('aact',[...(l.length?[...(tg&&!viaChat()?[['Прислать в чат',()=>all(true),'alt']]:[]),[saveWord('Сохранить все'),()=>all()]]:[])]);
  $('album').classList.add('open');
};
$('albumx').onclick=()=>{close('album');if(!held)room()};
const shotFile=async(f,c)=>new File([await blobOf(c)],`${fileName(f)}-${pad(c.no)}.jpg`,{type:'image/jpeg'});
const bigList=()=>shotsOf(roll).filter(c=>c.dev);
const big=async(i,dir=0)=>{
  const l=bigList();bigN=Math.max(0,Math.min(l.length-1,i));const c=l[bigN],im=$('bim');$('bt').textContent=`${bigN+1} из ${l.length}`;$('binfo').textContent='';$('big').classList.add('open');
  if(!dir)im.src=c.thumb;
  buttons('bact',[['Повернуть',()=>spin90(c),'alt'],[saveWord('Сохранить'),async()=>save([await shotFile(roll,c)],`«${roll.title}», кадр ${c.no}`,$('binfo'),'Сохранено.'),'main']]);
  try{const b=await blobOf(c);if(l[bigN]!==c)return;const u=URL.createObjectURL(b);im.src=u;if(bigU)URL.revokeObjectURL(bigU);bigU=u}catch{$('binfo').textContent='Этот кадр не открылся.'}
};
$('bigx').onclick=()=>{close('big');$('bim').removeAttribute('src');if(bigU)URL.revokeObjectURL(bigU);bigU='';album(roll)};
const spin90=async c=>{
  const i=await picture(await blobOf(c)),e=document.createElement('canvas');e.width=i.naturalHeight;e.height=i.naturalWidth;const g=e.getContext('2d');g.translate(e.width/2,e.height/2);g.rotate(Math.PI/2);g.drawImage(i,-i.naturalWidth/2,-i.naturalHeight/2);i.done();
  const b=await new Promise(r=>e.toBlob(r,'image/jpeg',.94)),buf=await b.arrayBuffer();if(!await io('parts',s=>s.put({id:partId(c.id,0),buf})))return;c.thumb=mini(e);c.w=e.width;c.h=e.height;await putClip(c);big(bigN);
};
{const st=$('stage'),im=$('bim');let x0=null,dx=0;
  st.onpointerdown=e=>{x0=e.clientX;dx=0;im.style.transition='none';try{st.setPointerCapture(e.pointerId)}catch{}};
  st.onpointermove=e=>{if(x0===null)return;dx=e.clientX-x0;im.style.transform=`translateX(${dx}px)`};
  st.onpointerup=st.onpointercancel=()=>{if(x0===null)return;x0=null;im.style.transition='';im.style.transform='';const n=bigList().length;if(Math.abs(dx)>50){const q=bigN+(dx<0?1:-1);if(q>=0&&q<n){buzz('light');big(q)}}};
  addEventListener('keydown',e=>{if($('big').classList.contains('open')&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))big(bigN+(e.key==='ArrowRight'?1:-1))})}

/* ---------- кассета или альбом в руках: крутится пальцем и наклоном, с инерцией и светом ---------- */
let held=null,rx=-8,ry=90,vx=0,vy=0,goal=null,spin=0,grab=null,digi=null,fly=null,wide=.6024,E=null,was=null,grow=1,slip=0,deep1=0,letGo=()=>{};
const SIDE={fa:'f',fl:'s',fb:'b'},gls={},faceEl=c=>document.querySelector('#cube .'+c),isFilm=t=>t?.kind==='film';
const picOf=async t=>{if(t.cover&&!t.pic)try{const i=new Image();i.src=typeof t.cover==='string'?t.cover:URL.createObjectURL(t.cover);await i.decode();t.pic=i}catch{}};
const words=t=>{if(!isFilm(t))return facts(t);const n=shotsOf(t).filter(c=>c.dev).length,q=stock(t.look);return['Проявлена '+day(t.dev||t.done||Date.now()),`${frames(n)}, плёнка «${q.name}», ISO ${q.iso}`]};
/* слой с рисунком и слой с бликом поверх стороны */
const dress=c=>{
  const el=faceEl(c),base=el.firstElementChild;el.querySelectorAll('.dc,.gl').forEach(e=>e.remove());delete gls[c];const l=held?.deco?.[SIDE[c]]||[];if(!base||!l.length&&!E)return;
  const d=Deco.mk(base.width,base.height);d.className='dc';Deco.paint(d.getContext('2d'),l,d.height);el.append(d);if(!l.length)return;
  const h=Math.round(Math.min(996,$('cube').offsetHeight*1.5||600)),g=Deco.mk(h*base.width/base.height,h);g.className='gl';el.append(g);gls[c]={cv:g,m:Deco.mask(l,g.width,g.height),u:9};
};
const wrap=async t=>{
  await picOf(t);const o=art(t),f=isFilm(t),th=(await Promise.all((f?shotsOf(t).filter(c=>c.dev):meta(t).c).slice(0,f?9:6).map(c=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=c.thumb})))).filter(Boolean);
  const d=new Date(t.born);wide=f?.753:.6024;$('cube').style.setProperty('--R',wide);
  const a=f?{fa:Art.albumFront(o),fl:Art.album(o),fr:Art.pages(o),ft:Art.pagesTop(o),fu:Art.pagesTop(o),fb:Art.albumBack({...o,thumbs:th,facts:words(t).reverse()})}
    :{fa:Art.front(t.look,o),fl:Art.spine(o),fr:Art.side(t.look),ft:Art.cap(t.look),fu:Art.cap(t.look),fb:Art.back({...o,thumbs:th,facts:facts(t),code:`4 ${String(d.getFullYear()).slice(2)}${pad(d.getMonth()+1)}${pad(d.getDate())} ${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`})};
  for(const c in a)faceEl(c).replaceChildren(a[c]);for(const c in SIDE)dress(c);
};
const hold=async(t,msg)=>{
  if(held||fly)return;held=t;digi=null;$('ct').textContent=t.title;$('info').textContent=msg||words(t)[1];$('bar').hidden=true;vx=vy=spin=0;goal=null;rx=-7;ry=-24;was=null;grow=1;slip=deep1=0;
  await wrap(t);$('case').classList.add('open');grid();launch(1,msg?null:slot(t));requestAnimationFrame(turn);
};
/* полёт: с полки к экрану и обратно. На полке коробка стоит к нам корешком, отсюда поворот */
const launch=(dir,b,done)=>{
  if(b&&dir<0)b.scrollIntoView({block:'nearest'});
  const h=$('hand').getBoundingClientRect(),H=$('cube').offsetHeight,c=b?.querySelector('.bx>canvas'),q=c?.getBoundingClientRect();
  const from=q?{x:q.left+q.width/2-h.left-h.width/2,y:q.top+q.height/2-h.top-h.height/2,r:c.offsetHeight/H,z:b===[...$('rows').querySelectorAll('button')].at(-1)&&b.previousElementSibling?.tagName==='BUTTON'?3.5:0}:{x:0,y:innerHeight,r:.8,z:dir<0?24:0};
  fly={dir,from,done,b,t0:0,D:matchMedia('(prefers-reduced-motion:reduce)').matches?1:dir>0?720:600,a:90+360*Math.round((ry-90)/360)};b?.classList.add('out');$('case').classList.add('fly');$('case').style.setProperty('--o',dir>0?0:1);
};
const ease=q=>q<.5?4*q*q*q:1-Math.pow(-2*q+2,3)/2,lim01=v=>Math.max(0,Math.min(1,v));
const turn=now=>{
  if(!$('case').classList.contains('open'))return;requestAnimationFrame(turn);const H=$('cube').offsetHeight,hr=$('hand').getBoundingClientRect(),mid=hr.top+hr.height/2,to=E?E.face==='fl'?H*wide/2:H*.0783:0;
  /* в редакторе коробка крупнее и стоит ровно в плоскости экрана; размер меняем плавно, без скачка */
  if(was){grow*=was[0]/H;slip+=was[1]-mid}const go=1-Math.pow(.83,Math.min(30,(now-(was?.[2]??now-16))/16.7));was=[H,mid,now];grow+=(1-grow)*go;slip*=1-go;deep1+=(to-deep1)*go;
  if(E&&!fly){ry+=(E.a-ry)*go;rx*=1-go;if(Math.abs(E.a-ry)<.15&&Math.abs(rx)<.15&&Math.abs(grow-1)<.002&&Math.abs(slip)<.4&&Math.abs(to-deep1)<.4){ry=E.a;rx=slip=0;grow=1;deep1=to;if(!E.ok){E.ok=true;frame()}}}
  else if(goal!==null&&!grab){ry+=(goal-ry)*.085;rx+=(-7-rx)*.08;if(Math.abs(goal-ry)<.2)goal=null}
  else if(!grab){ry+=vy+spin;rx=Math.max(-80,Math.min(80,rx+vx));vy*=.95;vx*=.93;if(Math.abs(vx)<.05)rx+=(-7-rx)*.01}
  let RX=rx-(E?0:tip.y*.32),RY=ry+(E?0:tip.x*.4),T='',end=null; /* к повороту пальцем добавляется наклон телефона */
  if(fly){
    fly.t0||=now;const p=lim01((now-fly.t0)/fly.D),q=fly.dir>0?p:1-p,e=ease(q),er=ease(lim01((q-.1)/.9)),k=1-e,f=fly.from,w=H*wide/2,s=f.r*1000/(1000+f.r*w),m=1000/(1000-s*w),up=Math.sin(q*Math.PI),z=s+(1-s)*e+up*.07;
    RX*=er;RY=fly.a+(RY-fly.a)*er;T=`translate3d(${f.x/m*k}px,${f.y/m*k-up*30}px,0) scale3d(${z},${z},${z}) rotateZ(${f.z*k}deg) `;$('case').style.setProperty('--o',e);if(p>=1)end=fly;
  }
  if(!fly&&(grow!==1||slip||deep1))T=`translate3d(0,${slip}px,${-deep1}px) scale3d(${grow},${grow},${grow}) `;
  $('cube').style.transform=T+`rotateX(${RX}deg) rotateY(${RY}deg)`;
  const a=RX*Math.PI/180,b=RY*Math.PI/180,half={fa:H*.0783,fb:H*.0783,fl:H*wide/2,fr:H*wide/2,ft:H/2,fu:H/2};
  for(const[c,x,y,z]of[['fa',0,0,1],['fb',0,0,-1],['fl',-1,0,0],['fr',1,0,0],['ft',0,-1,0],['fu',0,1,0]]){
    const X=x*Math.cos(b)+z*Math.sin(b),Z0=-x*Math.sin(b)+z*Math.cos(b),Y=y*Math.cos(a)-Z0*Math.sin(a),Z=y*Math.sin(a)+Z0*Math.cos(a),on=fly?Z>0:Z*1000>half[c];
    const l=X*-.38+Y*-.5+Z*.78,e=faceEl(c).style;e.visibility=on?'visible':'hidden';e.setProperty('--k',E?0:Math.max(0,Math.min(.6,.56-l*.72)).toFixed(3));e.setProperty('--g',(50+X*120+Y*40).toFixed(1)+'%');
    const g=gls[c];if(g&&on){const u=.34+X*1.5+Y*1.1;if(Math.abs(u-g.u)>.004){g.u=u;Deco.glint(g.cv,g.m,u)}}
  }
  if(C?.dirty){C.dirty=false;Art.blend(C.cv,C.p,held.pic,held.fit)}
  if(end){fly=null;$('case').classList.remove('fly');end.done?.()}
};
const grid=()=>{
  const t=held,b=(x,fn,c)=>{const e=document.createElement('button');e.textContent=x;if(c)e.className=c;if(fn)e.onclick=()=>{buzz('light');fn(e)};return e},f=isFilm(t),has=f?shotsOf(t).some(c=>c.dev):meta(t).c.length;
  if(digi)return $('grid').replaceChildren(b(`${saveWord('Сохранить на телефон')}, ${(digi.reduce((a,f)=>a+f.size,0)/1048576).toFixed(0)||1} МБ`,saveAll,'wide2'),b('Смотреть',()=>tv.open(t),'main'),b('Готово',()=>{digi=null;dropDigi();$('info').textContent=facts(t)[1];grid()},'half soft'));
  let armed=false;
  $('grid').replaceChildren(...(!has?[]:f?[b('Смотреть фото',()=>album(t),'wide2')]:[b('Смотреть',()=>tv.open(t),'main'),b('Оцифровать',()=>digitize(t),'main')]),b('Украсить',edit,'soft'),
    b(t.cover?'Обложка':'Своя обложка',()=>cover(t),'soft'),
    b('Выбросить',async e=>{if(!armed){armed=true;e.textContent='Точно?';e.classList.add('arm');return}
      for(const c of f?shotsOf(t):of(t))await dropClip(c);if(f){shots=shots.filter(c=>c.tape!==t.id);films=films.filter(x=>x!==t)}else{clips=clips.filter(c=>c.tape!==t.id);tapes=tapes.filter(x=>x!==t)}
      await io('tapes',s=>s.delete(t.id));room();launch(-1,null,putDown)},'soft'));
};
const putDown=()=>{$('case').classList.remove('open','fly');held=null;fly=null;digi=null;for(const c of['fa','fb','fl','fr','ft','fu'])faceEl(c).replaceChildren();for(const k in gls)delete gls[k];$('rows').querySelectorAll('.out').forEach(b=>b.classList.remove('out'));deepKey='';deep()};
$('casex').onclick=()=>{
  if(busyD||fly)return;if(E)return editDone();digi=null;dropDigi();goal=null;vx=vy=spin=0;let b=slot(held);if(!b){room();b=slot(held)}if(!b)return putDown();
  fillSlot(b,held,b.dataset.open);launch(-1,b,putDown);
};

/* ---------- украшаем: маркер, наклейки, ластик ---------- */
const FACES=[['fa','Обложка',0,-24],['fl','Корешок',90,62],['fb','Сзади',180,156]];
const deco=()=>{held.deco??={f:[],s:[],b:[]};return held.deco[SIDE[E.face]]};
const nearTo=(a,r)=>a+360*Math.round((r-a)/360);
let saveT=0;const saveSoon=()=>{clearTimeout(saveT);const t=held;saveT=setTimeout(()=>saveTape(t),500)};
const edit=()=>{letGo();E={face:'fa',a:nearTo(0,ry),ok:false,tool:'pen',ink:0,w:1,sel:-1,undo:[],p:new Map()};goal=null;vx=vy=spin=0;$('case').classList.add('edit');for(const c in SIDE)dress(c);kit()};
const editDone=()=>{
  const g=FACES.find(f=>f[0]===E.face)[3],cr=E.tool==='crop';E=C=null;$('case').classList.remove('edit','crop');$('hint').hidden=true;if(cr)wrap(held);$('sel').hidden=true;if(held.deco&&!Object.values(held.deco).some(l=>l.length))delete held.deco;
  clearTimeout(saveT);saveTape(held);for(const c in SIDE)dress(c);goal=nearTo(g,ry);grid();
};
const faceTo=c=>{E.face=c;E.a=nearTo(FACES.find(f=>f[0]===c)[2],ry);E.ok=false;E.sel=-1;frame();kit()};
const stepBack=()=>{E.undo.push([E.face,JSON.stringify(deco())]);if(E.undo.length>40)E.undo.shift()};
const redo=()=>{dress(E.face);frame();kitActs();saveSoon()};
const kitActs=()=>buttons('ka',[['Отменить',E.undo.length?()=>{const[c,j]=E.undo.pop();if(c!==E.face)faceTo(c);held.deco[SIDE[c]]=JSON.parse(j);E.sel=-1;redo()}:null,'soft'],['Готово',editDone,'main']]);
const kit=()=>{
  const seg=(id,a,v,fn)=>$(id).replaceChildren(...a.map(([k,n])=>{const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-pressed',k===v);b.onclick=()=>{buzz('light');fn(k)};return b}));
  seg('kf',FACES,E.face,faceTo);seg('kt',[['pen','Маркер'],['pic','Наклейки'],['rub','Ластик']],E.tool,k=>{E.tool=k;E.sel=-1;frame();kit()});
  const row=$('kr'),mk=(tag,cl)=>{const e=document.createElement(tag);e.className=cl;return e};row.className=E.tool;
  if(E.tool==='pen'){
    const l=mk('div','inks'),w=mk('div','nibs');
    Deco.INKS.forEach(([n,a,b],i)=>{const e=mk('button','ink');e.style.background=`linear-gradient(120deg,${a},${b} 38%,#fff 50%,${b} 62%,${a})`;e.setAttribute('aria-label',n);e.setAttribute('aria-pressed',i===E.ink);e.onclick=()=>{buzz('light');E.ink=i;kit()};l.append(e)});
    Deco.WIDTHS.forEach((q,i)=>{const e=mk('button','nib');e.setAttribute('aria-label',['Тонкий','Средний','Толстый'][i]);e.setAttribute('aria-pressed',i===E.w);const d=mk('i','');d.style.cssText=`width:${6+i*7}px;height:${6+i*7}px`;e.append(d);e.onclick=()=>{buzz('light');E.w=i;kit()};w.append(e)});
    const x=row.querySelector('.inks')?.scrollLeft||0;row.replaceChildren(l,w);l.scrollLeft=x;
  }else if(E.tool==='pic'){
    if(!row.querySelector('.chips')){const l=mk('div','chips');for(const n of Deco.LIST){const s=Deco.sticker(n);if(!s)continue;const k=116/Math.max(s.width,s.height),c=Deco.mk(s.width*k,s.height*k),b=mk('button','chip');c.getContext('2d').drawImage(s,0,0,c.width,c.height);b.append(c);b.setAttribute('aria-label','Наклейка');b.onclick=()=>stick(n);l.append(b)}row.replaceChildren(l)}
  }else{const p=mk('p','');p.textContent='Проведи по рисунку или наклейке, и они исчезнут.';row.replaceChildren(p)}
  kitActs();
};
const stick=n=>{const s=E.face==='fl',l=(stepBack(),deco());buzz('light');l.push({k:'s',n,x:s?.078:wide/2,y:.5+(Math.random()-.5)*.1,s:s?.13:.24,r:(Math.random()-.5)*.3});E.sel=l.length-1;redo()};
/* где сейчас сторона на экране: она смотрит прямо на нас, поэтому хватает прямоугольника */
const plane=()=>faceEl(E.face).getBoundingClientRect();
const spot=e=>{const r=plane();return[(e.clientX-r.left)/r.height,(e.clientY-r.top)/r.height]};
const frame=()=>{
  const b=$('sel'),it=E&&E.ok&&E.tool==='pic'&&E.sel>=0?deco()[E.sel]:null;b.hidden=!it;if(!it)return;
  const r=plane(),h=$('hand').getBoundingClientRect(),[w,q]=Deco.size(it);const X=r.left-h.left+it.x*r.height,Y=r.top-h.top+it.y*r.height,W=w*r.height+10,Q=q*r.height+10,c=Math.cos(it.r),s=Math.sin(it.r),low=Math.max(0,document.querySelector('#case>header').getBoundingClientRect().bottom-h.top);
  $('selb').style.cssText=`left:${X}px;top:${Y}px;width:${W}px;height:${Q}px;transform:translate(-50%,-50%) rotate(${it.r}rad)`;
  /* кнопки держатся за углы, но с экрана не уходят */
  for(const[id,i]of[['selx',-.5],['selt',.5]]){const x=X+(W*c-Q*s)*i,y=Y+(W*s+Q*c)*i;$(id).style.left=Math.max(20,Math.min(h.width-20,x))+'px';$(id).style.top=Math.max(low+20,Math.min(h.height-20,y))+'px'}
};
/* пока тянем, остальное лежит готовой картинкой */
const lift=()=>{const d=faceEl(E.face).querySelector('.dc'),s=Deco.mk(d.width,d.height),l=deco();Deco.paint(s.getContext('2d'),E.sel<0?l:l.filter((_,i)=>i!==E.sel),s.height);faceEl(E.face).querySelector('.gl')?.remove();delete gls[E.face];return it=>{const g=d.getContext('2d');g.clearRect(0,0,d.width,d.height);g.drawImage(s,0,0);Deco.one(g,it,d.height)}};
const r4=v=>Math.round(v*1e4)/1e4;
const tool={
  down(e){
    if(!E.ok)return;if(E.tool==='crop')return pan.down(e);const[x,y]=spot(e);E.p.set(e.pointerId,[e.clientX,e.clientY]);
    if(E.tool==='pen'){if(E.it)return;stepBack();E.sel=-1;E.draw=lift();E.it={k:'m',c:E.ink,w:Deco.WIDTHS[E.w],p:[r4(x),r4(y)]};E.id=e.pointerId;E.draw(E.it)}
    else if(E.tool==='rub'){E.cut=false;this.rub(x,y)}
    else if(E.p.size===2&&E.it)this.pinch();
    else if(E.p.size===1){const l=deco(),i=Deco.hit(l.map(q=>q.k==='s'?q:{k:'m',w:-9,p:[9,9]}),x,y,.02);if(i<0){E.sel=-1;return frame()}stepBack();l.push(...l.splice(i,1));E.sel=l.length-1;this.take(x,y)}
  },
  take(x,y){E.it=deco()[E.sel];E.draw=lift();E.at={x,y,X:E.it.x,Y:E.it.y};E.two=null;E.draw(E.it);frame()},
  pinch(){const[a,b]=[...E.p.values()];E.two={d:Math.hypot(b[0]-a[0],b[1]-a[1])||1,a:Math.atan2(b[1]-a[1],b[0]-a[0]),s:E.it.s,r:E.it.r,mx:(a[0]+b[0])/2,my:(a[1]+b[1])/2,X:E.it.x,Y:E.it.y}},
  rub(x,y){const l=deco(),i=Deco.hit(l,x,y,.008);if(i<0)return;if(!E.cut){stepBack();E.cut=true}l.splice(i,1);buzz('light');dress(E.face);saveSoon()},
  move(e){
    if(E.tool==='crop')return pan.move(e);if(!E.p.has(e.pointerId))return;E.p.set(e.pointerId,[e.clientX,e.clientY]);
    if(E.tool==='pen'&&E.it&&e.pointerId===E.id){const r=plane(),p=E.it.p;let n=0;for(const q of e.getCoalescedEvents?.()?.length?e.getCoalescedEvents():[e]){const x=(q.clientX-r.left)/r.height,y=(q.clientY-r.top)/r.height;if(Math.hypot(x-p.at(-2),y-p.at(-1))>.0035){p.push(r4(x),r4(y));n++}}if(n)E.draw(E.it)}
    else if(E.tool==='rub')this.rub(...spot(e));
    else if(E.tool==='pic'&&E.it){const h=plane().height;
      if(E.two&&E.p.size>1){const[a,b]=[...E.p.values()],t=E.two;E.it.s=Math.max(.05,Math.min(1.2,t.s*Math.hypot(b[0]-a[0],b[1]-a[1])/t.d));E.it.r=t.r+Math.atan2(b[1]-a[1],b[0]-a[0])-t.a;E.it.x=t.X+((a[0]+b[0])/2-t.mx)/h;E.it.y=t.Y+((a[1]+b[1])/2-t.my)/h}
      else if(E.at){const[x,y]=spot(e);E.it.x=E.at.X+x-E.at.x;E.it.y=E.at.Y+y-E.at.y}
      E.draw(E.it);frame()}
  },
  up(e){
    if(E.tool==='crop')return pan.up(e);if(!E.p.delete(e.pointerId))return;
    if(E.tool==='pen'&&E.it&&e.pointerId===E.id){deco().push(E.it);E.it=null;redo()}
    else if(E.tool==='rub'){kitActs();frame()}
    else if(E.tool==='pic'&&E.it){if(E.p.size){const[q]=E.p.values(),[x,y]=spot({clientX:q[0],clientY:q[1]});E.two=null;E.at={x,y,X:E.it.x,Y:E.it.y};return}
      const t=E.it;t.x=r4(Math.max(-.05,Math.min((E.face==='fl'?.157:wide)+.05,t.x)));t.y=r4(Math.max(-.05,Math.min(1.05,t.y)));t.s=r4(t.s);t.r=r4(t.r);E.it=E.at=E.two=null;redo()}
  }
};
/* уголки рамки: крестик убирает наклейку, стрелка тянет размер и поворот */
$('selx').onpointerdown=e=>{e.stopPropagation();stepBack();deco().splice(E.sel,1);E.sel=-1;buzz('light');redo()};
$('selt').onpointerdown=e=>{
  e.stopPropagation();const k=$('selt');k.setPointerCapture(e.pointerId);stepBack();E.it=deco()[E.sel];E.draw=lift();const r=plane(),cx=r.left+E.it.x*r.height,cy=r.top+E.it.y*r.height,d=Math.hypot(e.clientX-cx,e.clientY-cy)||1,a=Math.atan2(e.clientY-cy,e.clientX-cx),s=E.it.s,o=E.it.r;E.draw(E.it);
  k.onpointermove=q=>{E.it.s=Math.max(.05,Math.min(1.2,s*Math.hypot(q.clientX-cx,q.clientY-cy)/d));E.it.r=o+Math.atan2(q.clientY-cy,q.clientX-cx)-a;E.draw(E.it);frame()};
  k.onpointerup=k.onpointercancel=()=>{k.onpointermove=k.onpointerup=k.onpointercancel=null;E.it.s=r4(E.it.s);E.it.r=r4(E.it.r);E.it=null;redo()};
};
{const h=$('hand'),on=new Map(),cap=(v,m)=>Math.max(-m,Math.min(m,v));
/* каждый палец двигает коробку только на свой собственный сдвиг, поэтому два пальца её не дёргают. С двумя пальцами нет и разгона */
h.onpointerdown=e=>{if(fly)return;try{h.setPointerCapture(e.pointerId)}catch{}if(E){on.clear();return tool.down(e)}on.set(e.pointerId,[e.clientX,e.clientY]);if(!grab)grab={m:0,t:0,many:false};if(on.size>1)grab.many=true;goal=null;vx=vy=0};
h.onpointermove=e=>{if(E)return tool.move(e);const p=on.get(e.pointerId);if(!grab||!p)return;const dx=(e.clientX-p[0])/on.size,dy=(e.clientY-p[1])/on.size;p[0]=e.clientX;p[1]=e.clientY;grab.m+=Math.abs(dx)+Math.abs(dy);grab.t=performance.now();
  ry+=dx*.55;rx=cap(rx-dy*.45,80);vy=grab.many?0:cap(vy*.4+dx*.33,9);vx=grab.many?0:cap(vx*.4-dy*.27,8)};
h.onpointerup=h.onpointercancel=e=>{if(E)return tool.up(e);on.delete(e.pointerId);if(!grab||on.size)return;if(performance.now()-grab.t>90)vx=vy=0;if(grab.m<6&&!grab.many){goal=Math.round((ry+24)/180)*180+156;vy=0}grab=null};
letGo=()=>{on.clear();grab=null};}
addEventListener('resize',()=>{if(E){E.ok=false}});

/* ---------- своя обложка: картинку можно положить в рамку или на всю, подвинуть, приблизить и повернуть ---------- */
let C=null,cutN=0;
const FIT=()=>({m:isFilm(held)?'frame':'full',z:1,x:.5,y:.5,r:0});
const crop=()=>{letGo();E={face:'fa',a:nearTo(0,ry),ok:false,tool:'crop',sel:-1,undo:[],p:new Map()};goal=null;vx=vy=spin=0;held.fit??={...FIT(),m:'full'};$('case').classList.add('edit','crop');$('hint').hidden=false;recut();cropKit()};
/* слои готовим один раз, а при движении только складываем их заново */
const recut=()=>{if(!held.pic)return C=null;C={p:Art.parts(art(held),isFilm(held)),cv:faceEl('fa').firstElementChild,dirty:true};tidy()};
const tidy=()=>{const f=held.fit,w=C.p.win,q=Art.lay(held.pic,w.w,w.h,f);f.x=q.x;f.y=q.y;C.dirty=true;$('size')&&($('size').value=Math.log(f.z)/Math.log(ZMAX)*100)};
const ZMAX=6;
const pan={
  mid(){const l=[...E.p.values()],n=l.length;return{x:l.reduce((a,q)=>a+q[0],0)/n,y:l.reduce((a,q)=>a+q[1],0)/n,d:n>1?Math.hypot(l[0][0]-l[1][0],l[0][1]-l[1][1]):0}},
  down(e){if(!C)return;E.p.set(e.pointerId,[e.clientX,e.clientY]);E.m=this.mid();$('hint').hidden=true},
  move(e){if(!C||!E.p.has(e.pointerId))return;E.p.set(e.pointerId,[e.clientX,e.clientY]);const o=E.m,m=E.m=this.mid();this.by(m.x-o.x,m.y-o.y,o.d>10&&m.d>10?m.d/o.d:1,m.x,m.y)},
  up(e){if(!E.p.delete(e.pointerId))return;E.m=E.p.size?this.mid():null;saveSoon()},
  by(dx,dy,s,px,py){
    const f=held.fit,w=C.p.win,r=plane(),u=C.cv.height/r.height,co=Math.cos(w.a||0),si=Math.sin(w.a||0),turned=(x,y)=>[x*co+y*si,y*co-x*si],q=Art.lay(held.pic,w.w,w.h,f);
    const[a,b]=turned(dx*u,dy*u),[cx,cy]=turned((px-r.left)*u-w.x-w.w/2,(py-r.top)*u-w.y-w.h/2),z=Math.max(1,Math.min(ZMAX,f.z*s)),t=z/f.z,k=q.k*t;
    f.x=.5-(cx+((.5-q.x)*q.iw*q.k-cx+a)*t)/(q.iw*k);f.y=.5-(cy+((.5-q.y)*q.ih*q.k-cy+b)*t)/(q.ih*k);f.z=z;tidy();
  }
};
$('hand').addEventListener('wheel',e=>{if(E?.tool!=='crop'||!C||!E.ok)return;e.preventDefault();pan.by(0,0,Math.exp(-e.deltaY*.002),e.clientX,e.clientY);saveSoon()},{passive:false});
const cropKit=()=>{
  const t=held,film=isFilm(t),mk=(tag,cl,x)=>{const e=document.createElement(tag);if(cl)e.className=cl;if(x)e.textContent=x;return e},tap=(b,fn)=>{b.onclick=()=>{buzz('light');fn()};return b};
  $('kf').replaceChildren(...[['frame','В рамке'],['full','На всю обложку']].map(([k,n])=>{const b=tap(mk('button','',n),()=>{t.fit.m=k;recut();cropKit();saveSoon()});b.setAttribute('aria-pressed',t.fit.m===k);return b}));
  const turnB=tap(mk('button','spin'),()=>{const f=t.fit;f.r=(f.r+1)%4;[f.x,f.y]=[1-f.y,f.x];if(C)tidy();saveSoon()}),size=mk('input');
  turnB.setAttribute('aria-label','Повернуть картинку');turnB.innerHTML='<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.6-5.4M19 3v5h-5"/></svg>';
  size.type='range';size.id='size';size.min=0;size.max=100;size.step=.5;size.setAttribute('aria-label','Размер картинки');size.value=Math.log(t.fit.z)/Math.log(ZMAX)*100;size.oninput=()=>{if(!C)return;t.fit.z=ZMAX**(size.value/100);tidy();saveSoon()};
  $('kr').className='cut';$('kr').replaceChildren(turnB,mk('i','small'),size,mk('i','large'));
  const l=mk('div','chips'),old=$('kp').firstChild?.scrollLeft||0;l.append(tap(mk('button','pill','Из галереи'),()=>$('cover').click()));
  if(film)for(const c of shotsOf(t).filter(c=>c.dev)){const b=mk('button','shot'),i=new Image();i.src=c.thumb;i.alt='';b.append(i);b.setAttribute('aria-label','Кадр '+c.no);l.append(tap(b,async()=>{try{await setCover(await blobOf(c))}catch{}}))}
  $('kp').replaceChildren(l);l.scrollLeft=old;
  buttons('ka',[['Убрать',async()=>{t.cover=t.pic=null;delete t.fit;C=null;editDone()},'soft'],['Готово',editDone,'main']]);
};
const setCover=async blob=>{
  const t=held,n=++cutN,im=await picture(blob),k=Math.min(1,1800/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=im.naturalWidth*k;c.height=im.naturalHeight*k;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);im.done();
  if(n!==cutN||held!==t)return;t.cover=c.toDataURL('image/jpeg',.88);t.pic=null;await picOf(t);t.fit={...FIT(),...(t.fit?{m:t.fit.m}:{})};if(held!==t)return;
  if(E?.tool==='crop'){recut();cropKit()}else if(!E)crop();await saveTape(t);
};
$('cover').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!held)return;try{await setCover(f)}catch{$('info').textContent='Эта картинка не открылась. Попробуй другую.'}};
/* у альбома сразу кладём в рамку первый снимок, у кассеты просим картинку */
const cover=async t=>{
  if(t.cover&&t.pic)return crop();const c=isFilm(t)&&shotsOf(t).find(c=>c.dev);
  if(c)try{return await setCover(await blobOf(c))}catch{}$('cover').click();
};

/* ---------- оцифровка: сцены склеиваются в один ролик без пересжатия ---------- */
let busyD=false;
const dropDigi=()=>io('parts',s=>s.delete(IDBKeyRange.bound('dig-','dig-~')));
/* готовый файл пишется на склад кусками, чтобы большая кассета не съела память телефона */
const sink=(tag,huge)=>{const list=[];let end=0;return{
  stream:new WritableStream({async write({data,position}){
    let d=data.slice(),p=position;
    for(const q of list)if(p<q.pos+q.len&&p+d.length>q.pos&&p>=q.pos){const n=Math.min(d.length,q.pos+q.len-p),b=new Uint8Array(await q.blob.arrayBuffer());b.set(d.subarray(0,n),p-q.pos);q.blob=new Blob([b]);d=d.subarray(n);p+=n;if(!d.length)return}
    if(p>end){const gap=new Uint8Array(p-end);list.push({pos:end,len:gap.length,blob:new Blob([gap])});end=p}
    let blob=new Blob([d]);const id=`dig-${tag}-${list.length}`;
    if(huge&&d.length>1e6&&await io('parts',s=>s.put({id,blob}))){const g=await io('parts',s=>s.get(id),'readonly');if(g?.blob?.size===d.length)blob=g.blob}
    list.push({pos:p,len:d.length,blob});end=p+d.length;
  }}),
  file:n=>new File(list.map(q=>q.blob),n,{type:'video/mp4'})}};
const hex=d=>d?[...new Uint8Array(d.buffer||d,d.byteOffset||0,d.byteLength)].map(b=>b.toString(16)).join(''):'';
const digitize=async t=>{
  if(busyD)return;busyD=true;spin=1.6;goal=null;$('grid').replaceChildren();$('bar').hidden=false;
  const bar=$('bar').firstChild,m=meta(t),vids=m.c.filter(c=>c.kind==='video'),total=vids.reduce((a,c)=>a+c.sec,0)||1;
  const prog=x=>{const p=Math.min(99,x/total*100|0);bar.style.width=p+'%';$('info').textContent=`Оцифровываю… ${p}%`};prog(0);
  const name=fileName(t),out=[],part=viaChat()?PART:0;let before=0;const huge=total*6.5e5>3e8;
  try{
    await dropDigi();
    if(vids.length){
      const M=await import('./lib/mediabunny.min.mjs');let o=null,key='',base=0;
      const close=async()=>{if(!o)return;await o.out.finalize();o.sink.meta=o.meta;out.push(o.sink);o=null};
      for(const c of vids){
        const inp=new M.Input({source:new M.BlobSource(await blobOf(c)),formats:M.ALL_FORMATS});
        const v=await inp.getPrimaryVideoTrack(),a=await inp.getPrimaryAudioTrack();if(!v)continue;
        const vc=await v.getDecoderConfig(),acf=a&&await a.getDecoderConfig(),k=[vc.codec,hex(vc.description),acf?.codec,hex(acf?.description)].join();
        const begin=async()=>{await close();key=k;base=0;const s=sink(out.length,huge&&!part);o={sink:s,bytes:0,meta:{w:vc.codedWidth,h:vc.codedHeight,sec:0,thumb:c.thumb},out:new M.Output({format:new M.Mp4OutputFormat({fastStart:part?'in-memory':false}),target:new M.StreamTarget(s.stream,{chunked:true,chunkSize:8*2**20})}),v:new M.EncodedVideoPacketSource(await v.getCodec())};o.out.addVideoTrack(o.v);if(a){o.a=new M.EncodedAudioPacketSource(await a.getCodec());o.out.addAudioTrack(o.a)}await o.out.start()};
        if(!o||k!==key||base>3600)await begin();
        const vi=new M.EncodedPacketSink(v).packets(),ai=a?new M.EncodedPacketSink(a).packets():null;
        let vp=(await vi.next()).value,ap=ai&&(await ai.next()).value,start=Math.min(vp?.timestamp??0,ap?.timestamp??1e9),last=base,nV=0,nA=0;const first=start;
        while(vp||ap){
          const isV=vp&&(!ap||vp.timestamp<=ap.timestamp),p=isV?vp:ap;
          if(part&&isV&&p.type==='key'&&o.bytes>part){await begin();start=p.timestamp;last=nV=nA=0}
          const ts=base+p.timestamp-start;o.bytes+=p.byteLength;
          if(isV){await o.v.add(p.clone({timestamp:ts}),nV++?undefined:{decoderConfig:vc});vp=(await vi.next()).value}
          else{if(o.a)await o.a.add(p.clone({timestamp:ts}),nA++?undefined:{decoderConfig:acf});ap=(await ai.next()).value}
          last=Math.max(last,ts+(p.duration||.04));o.meta.sec=last;if((nV+nA)%200===0){prog(before+p.timestamp-first);await new Promise(r=>setTimeout(r))}
        }
        before+=c.sec;base=last;prog(before);inp.dispose?.();
      }
      await close();
    }
    digi=out.map((s,i)=>Object.assign(s.file(name+(out.length>1?'-часть-'+(i+1):'')+'.mp4'),{meta:s.meta}));
    let k=0;for(const c of m.c)if(c.kind==='photo')digi.push(new File([await blobOf(c)],`${name}-фото-${++k}.jpg`,{type:'image/jpeg'}));
    bar.style.width='100%';$('info').textContent='Готово! Кассета оцифрована.';buzz('heavy');
  }catch(e){
    console.error(e);
    /* не склеилось: отдаём сцены по отдельности, ничего не теряем */
    digi=[];let bad=0;
    for(const[i,c]of m.c.entries())try{const b=await blobOf(c);digi.push(new File([b],`${name}-${pad(i+1)}.${c.kind==='photo'?'jpg':b.type.includes('webm')?'webm':'mp4'}`,{type:b.type}))}catch{bad++}
    $('info').textContent=!digi.length?'Эта кассета не читается.':'В один ролик не склеилось, отдаю сцены по отдельности.'+(bad?` Не читается: ${bad}.`:'');if(!digi.length)digi=null;
  }
  busyD=false;spin=0;goal=-24+Math.round(ry/360)*360;setTimeout(()=>$('bar').hidden=true,900);if(held===t)grid();
};
/* ---------- снимки в чат с ботом ----------
   Телеграм на Андроиде не даёт мини-приложению сохранить файл, поэтому снимки присылает бот, и из чата их можно сохранить.
   Фото уходят альбомами по десять, кассета частями до 44 МБ: больше 50 боту нельзя. */
const canFiles=()=>{try{return!!navigator.canShare?.({files:[new File(['x'],'x.jpg',{type:'image/jpeg'})]})}catch{return false}};
const viaChat=()=>!!tg&&(LITE||!!API)&&!canFiles(),saveWord=w=>viaChat()?'Прислать в чат':w,PART=44e6,TOO_BIG=48.5*1048576;
const save=(files,cap,i,done)=>viaChat()?toChat(files,cap):share(files,i,done);
let job=null;
const note2=(mood,head,text,bar,a)=>{$('pm').src='mito/'+mood+'.webp';$('phd').textContent=head;$('ptx').textContent=text;$('pbar').hidden=bar===null;if(bar!==null)$('pbar').firstElementChild.style.width=bar+'%';buttons('pact',a);$('post').classList.add('open')};
const shut=()=>{if(job){job.off=true;job.x?.abort();job.lock?.release?.().catch(()=>{});job=null}$('post').classList.remove('open')};
const chatLink=q=>{shut();try{tg.openTelegramLink(`https://t.me/${BOT}${q||''}`)}catch{}};
const toChat=async(files,cap)=>{
  if(job)return;if(!API)return note2('huh','Открой камеру из чата','Напиши мне в чат, и я дам кнопку. Зайдёшь через неё, и снимки можно будет прислать. Всё снятое останется на месте.',null,[['Позже',shut,'alt'],['В чат',()=>chatLink('?start=send')]]);
  const ok=files.filter(f=>f.size<=TOO_BIG),big=files.length-ok.length,pics=ok.filter(f=>f.type.startsWith('image/')),vids=ok.filter(f=>!f.type.startsWith('image/')),packs=[];
  if(!ok.length)return note2('cry','Слишком большое видео','Боту можно присылать файлы до 50 МБ.',null,[['Понятно',shut]]);
  for(const[i,f]of vids.entries()){const m=f.meta||{},th=m.thumb?await(await fetch(m.thumb)).blob().catch(()=>null):null;packs.push({n:1,parts:[...(th?[th]:[]),f],meta:{kind:'video',type:f.type,name:f.name,w:m.w,h:m.h,sec:m.sec,caption:cap+(vids.length>1?`, часть ${i+1} из ${vids.length}`:'')}})}
  for(let i=0;i<pics.length;i+=10){const l=pics.slice(i,i+10);packs.push({n:l.length,parts:l,meta:{kind:'photo',caption:i?'':cap}})}
  for(const p of packs){p.meta.sizes=p.parts.map(b=>b.size);p.sum=p.meta.sizes.reduce((a,b)=>a+b,0)}
  const total=packs.reduce((a,p)=>a+p.sum,0),what=vids.length?'':`Снимков: ${pics.length}. `;
  const run=async from=>{
    const me=job={off:false};try{me.lock=await navigator.wakeLock?.request('screen')}catch{}
    let sent=packs.slice(0,from).reduce((a,p)=>a+p.sum,0);const show=(x,t)=>!me.off&&note2('wink','Отправляю в чат',t||what+'Не закрывай камеру, пока не закончу.',Math.min(99,x/total*100),[['Отмена',shut,'alt']]);show(sent);
    for(let i=from;i<packs.length;i++){
      const p=packs[i],q=await push(p,x=>show(sent+x*.97),me);if(me.off)return;
      if(q.ok){sent+=p.sum;show(sent);continue}
      if(q.error==='wait'&&q.sec<=90){for(let s=q.sec+1;s>0&&!me.off;s--){show(sent,`Телеграм просит подождать ${s} с.`);await nap(1000)}if(me.off)return;i--;continue}
      job=null;me.lock?.release?.().catch(()=>{});
      if(q.error==='write'&&!me.asked&&tg.requestWriteAccess){try{return tg.requestWriteAccess(y=>y?run(i):note2('cry','Нужно разрешение','Без него я не смогу прислать снимки в чат.',null,[['Закрыть',shut,'alt'],['Открыть чат',()=>chatLink('?start=send')]]))}catch{}}
      const[h,t,again]={write:['Напиши мне в чат','Нажми там «Старт», и я смогу присылать снимки.',0],who:['Не узнаю тебя','Закрой камеру, открой её снова и попробуй ещё раз.',0],old:['Не узнаю тебя','Камера открыта слишком давно. Закрой её, открой снова и попробуй ещё раз.',0],many:['На сегодня хватит','Я уже много всего прислал. Продолжим завтра.',0],big:['Слишком большое видео','Боту можно присылать файлы до 50 МБ.',0]}[q.error]||['Не отправилось',(i?'Часть снимков уже в чате. ':'')+'Проверь интернет и попробуй ещё раз.',1];
      return note2('cry',h,t,null,[['Закрыть',shut,'alt'],again?['Ещё раз',()=>run(i)]:['Открыть чат',()=>chatLink(q.error==='write'?'?start=send':'')]]);
    }
    job=null;me.lock?.release?.().catch(()=>{});buzz('heavy');
    note2('love','Готово, всё в чате',big?`Кроме больших файлов, их ${big}: боту можно присылать только до 50 МБ.`:'Там снимки можно сохранить в галерею или переслать. На полке они тоже остались.',null,[['Остаться',shut,'alt'],['Открыть чат',()=>chatLink()]]);
  };
  run(0);
};
const push=(p,on,me)=>new Promise(r=>{
  const x=me.x=new XMLHttpRequest();x.open('POST',`https://${API}/send`);x.setRequestHeader('x-init',tg.initData||'');x.setRequestHeader('x-meta',encodeURIComponent(JSON.stringify(p.meta)));x.setRequestHeader('content-type','application/octet-stream');
  x.upload.onprogress=e=>on(e.loaded);x.onload=()=>{try{r(JSON.parse(x.responseText))}catch{r({error:'net'})}};x.onerror=x.onabort=()=>r({error:'net'});x.send(new Blob(p.parts));
});
let dl=null;try{window.claude?.use?.('downloads').then(d=>dl=d).catch(()=>{})}catch{}
const share=async(files,i,done='Сохранено. Кассета остаётся на полке.')=>{
  let can=false;try{can=!!navigator.canShare?.({files})}catch{}
  if(can)try{await navigator.share({files});i.textContent=done;return}catch(e){if(e.name==='AbortError')return}
  if(window.claude){if(!dl){i.textContent='Здесь сохранить нельзя.';return}try{for(const f of files)await dl.save({filename:f.name,data:f});i.textContent='Сохранено.'}catch{i.textContent='Не сохранилось, нажми ещё раз.'}return}
  for(const f of files){const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);await new Promise(r=>setTimeout(r,350))}
  i.textContent=tg?'Нет файла? Значит, Телеграм не пустил.':done;
};
const saveAll=()=>save(digi,`«${held.title}»`,$('info'),'Сохранено. Кассета остаётся на полке.');

/* ---------- телевизор с видиком ----------
   Сцены идут подряд, как на ленте. По ленте нельзя прыгнуть, её можно только перемотать кнопками,
   а на экране в это время бежит картинка с полосами. Шкала лишь показывает, где мы.
   При перемотке сам ролик не трогаем: картинку берём из ленты кадров, поэтому она видна всегда. */
const tv=(()=>{
  const v=$('vid'),im=$('pic'),fx=$('fx'),c2=fx.getContext('2d'),tape=$('seek'),pc=document.createElement('canvas'),pg=pc.getContext('2d');
  let list=[],off=[],total=0,i=0,on=false,pt=0,pl=0,u='',name='',turnN=0,busy=false,wind=null,w=0,settle=0,dark=0,tickT=0,osdT=0,ang=0,phase=0,fin=false,sess=0,ahead=null;
  const PLAY='M7 4v16l13-8z',PAUSE='M6 5h4v14H6zM14 5h4v14h-4z';
  const ph=()=>list[i]?.kind==='photo';
  const show=(t,ms=1500)=>{$('vo').textContent=t;osdT=ms?performance.now()+ms:0};
  const icon=()=>{const p=on&&!wind;$('ppi').setAttribute('d',p?PAUSE:PLAY);$('pp').setAttribute('aria-label',p?'Пауза':'Играть');$('rw').classList.toggle('on',wind?.dir<0);$('ff').classList.toggle('on',wind?.dir>0)};
  const pos=()=>wind?w:Math.min(total,off[i]+Math.min(list[i].sec,ph()?pt:v.currentTime||0));
  const at=p=>{let n=0;while(n<off.length-1&&off[n+1]<=p)n++;return n};
  const fail=t=>{$('vt').textContent=`Сцена ${i+1} не открылась: ${t}`;on=false;wind=null;icon()};
  /* следующую сцену достаём со склада заранее, чтобы чёрный промежуток был короче */
  const fetchClip=c=>{if(ahead?.id===c.id){const q=ahead.p;ahead=null;return q}return blobOf(c)};
  const prep=()=>{const c=list[i+1];if(c&&ahead?.id!==c.id&&(c.n||0)<30){const q=blobOf(c);q.catch(()=>{});ahead={id:c.id,p:q}}};
  const load=async(n,from=0)=>{
    i=n;const me=++turnN,c=list[n];busy=true;dark=performance.now()+420;pt=from;let b;
    try{b=await fetchClip(c)}catch(e){if(me===turnN){busy=false;fail(e.message)}return}
    if(me!==turnN||!$('tv').classList.contains('open'))return;
    if(u)URL.revokeObjectURL(u);u=URL.createObjectURL(b);const p=c.kind==='photo';im.hidden=!p;v.hidden=p;
    if(p){v.pause();im.src=u;busy=false;return}
    await new Promise(r=>{const done=()=>{v.removeEventListener('loadeddata',done);r()};v.addEventListener('loadeddata',done);setTimeout(done,2500);v.src=u;v.load();if(from)v.addEventListener('loadedmetadata',()=>{try{v.currentTime=from}catch{}},{once:true});if(on&&!wind)v.play().catch(()=>{})});
    if(me===turnN){busy=false;if(on)setTimeout(()=>me===turnN&&prep(),900)}
  };
  const run=()=>{if(ph())return;v.play().catch(e=>{if(e.name==='NotAllowedError'){on=false;icon()}})};

  /* ---- лента кадров ---- */
  const reel=new Map();
  const thumbImg=c=>{const q=new Image();q.src=c.thumb||'';return q};
  const loadReel=async c=>{
    const o={t:[],f:[],bm:new Map(),th:thumbImg(c)};reel.set(c.id,o);if(c.kind==='photo')return o;
    const l=await io('parts',s=>s.getAll(IDBKeyRange.bound(c.id+'-s',c.id+'-s~')),'readonly');
    if(Array.isArray(l))for(const q of l){o.t.push(...q.t);o.f.push(...q.f)}
    return o;
  };
  /* старые сцены сняты без ленты: один раз достаём из ролика опорные кадры и запоминаем */
  const develop=async(c,o,my)=>{
    if(c.sec>900||typeof VideoDecoder==='undefined')return;
    const M=await import('./lib/mediabunny.min.mjs'),inp=new M.Input({source:new M.BlobSource(await blobOf(c)),formats:M.ALL_FORMATS});
    try{
      const tr=await inp.getPrimaryVideoTrack();if(!tr||!await tr.canDecode())return;
      const ps=new M.EncodedPacketSink(tr),keys=[];let p=await ps.getFirstPacket(),z=p?.timestamp||0;
      while(p&&my===sess){if(!keys.length||p.timestamp-keys[keys.length-1]>.4)keys.push(p.timestamp);p=await ps.getNextKeyPacket(p)}
      let want=keys;if(c.sec/Math.max(1,keys.length)>3&&c.sec<240){want=[];for(let q=0;q<c.sec;q+=.5)want.push(z+q)}
      const tall=tr.displayHeight>tr.displayWidth,cs=new M.CanvasSink(tr,{[tall?'height':'width']:288,poolSize:1}),l=[];
      for await(const q of cs.canvasesAtTimestamps(want)){
        if(my!==sess)return;if(!q)continue;
        const b=await new Promise(r=>q.canvas.toBlob?q.canvas.toBlob(r,'image/jpeg',.62):q.canvas.convertToBlob({type:'image/jpeg',quality:.62}).then(r));
        if(b){const a={t:Math.max(0,q.timestamp-z),b:await b.arrayBuffer()};l.push(a);o.t.push(a.t);o.f.push(a.b)}
      }
      for(let k=0;k<l.length;k+=16)await putStrip(c.id,k/16,l.slice(k,k+16));
    }finally{inp.dispose?.()}
  };
  const gather=async my=>{
    for(const c of list){if(my!==sess)return;await loadReel(c)}
    for(const c of list){const o=reel.get(c.id);if(my!==sess)return;if(c.kind==='video'&&!o.f.length)try{await develop(c,o,my)}catch(e){console.warn('лента кадров',e)}}
  };
  const near=(a,q)=>{let l=0,h=a.length-1;while(l<h){const m=l+h+1>>1;a[m]<=q?l=m:h=m-1}return l};
  const need=(o,k)=>{if(k<0||k>=o.f.length||o.bm.has(k))return;o.bm.set(k,null);createImageBitmap(new Blob([o.f[k]],{type:'image/jpeg'})).then(b=>{o.bm.set(k,b)}).catch(()=>{});
    if(o.bm.size>40)for(const[x,b]of o.bm){if(Math.abs(x-k)>12){b?.close?.();o.bm.delete(x)}if(o.bm.size<=26)break}};
  const picture=(p,dir)=>{
    const n=at(p),o=reel.get(list[n].id);if(!o)return null;
    if(o.f.length){const k=near(o.t,p-off[n]);for(let q=0;q<6;q++)need(o,k+q*dir);for(let q=0;q<5;q++)for(const e of[k-q,k+q]){const b=o.bm.get(e);if(b)return b}}
    return o.th.complete&&o.th.naturalWidth?o.th:null;
  };

  /* ---- рисуем ---- */
  const nzc=document.createElement('canvas');nzc.width=512;nzc.height=256;
  {const g=nzc.getContext('2d');for(let y=0;y<256;y++){let x=-Math.random()*40;while(x<512){const l=6+Math.random()*Math.random()*90,a=Math.random();g.fillStyle=a<.5?`rgba(255,255,255,${a*.9})`:`rgba(0,0,0,${(a-.5)*.7})`;g.fillRect(x,y,l,1);x+=l}}}
  const streaks=(y,h,a)=>{c2.globalAlpha=a;c2.drawImage(nzc,Math.random()*200,Math.random()*(256-Math.min(200,h/2)),300,Math.min(200,Math.max(2,h/2)),0,y,fx.width,h);c2.globalAlpha=1};
  /* пустая лента: чёрный экран, чуть живой от шума */
  const blank=()=>{
    const W=fx.width,H=fx.height;c2.globalAlpha=1;c2.fillStyle='#060607';c2.fillRect(0,0,W,H);streaks(0,H,.13);const y=(performance.now()/2600%1)*(H+70)-70;streaks(y,46,.1);
    streaks(H-9,9,.4);if(Math.random()<.28){c2.fillStyle='#ffffff99';c2.fillRect(Math.random()*W*.8,Math.random()*H,14+Math.random()*50,1.5)}
  };
  const draw=(sp,dir,p)=>{
    const W=fx.width,H=fx.height,src=picture(p,dir),k=Math.min(1,sp/14);
    if(src){const sw=src.width||src.naturalWidth,sh=src.height||src.naturalHeight,q=Math.min(W/sw,H/sh);pg.fillStyle='#000';pg.fillRect(0,0,W,H);pg.drawImage(src,(W-sw*q)/2,(H-sh*q)/2,sw*q,sh*q);
      pg.globalCompositeOperation='saturation';pg.globalAlpha=.2+.3*k;pg.fillStyle='#777';pg.fillRect(0,0,W,H);pg.globalCompositeOperation='source-over';pg.globalAlpha=1;pc.ok=true}
    if(!pc.ok)return blank();
    c2.globalAlpha=1;c2.drawImage(pc,0,(Math.random()-.5)*4*k);streaks(0,H,.05);
    /* полосы трекинга: картинка в них съезжает вбок, сверху светлый шум */
    const n=sp>7?3:2,bh=H*(.045+.02*k);
    for(let b=0;b<n;b++){
      const y0=(((b/n+phase)%1)+1)%1*(H+bh)-bh;
      for(let y=0;y<bh;y+=4){const yy=Math.round(y0+y),e=Math.sin(Math.PI*(y+2)/bh);if(yy<0||yy>H-4)continue;c2.drawImage(pc,0,yy,W,4,dir*(6+34*e),yy,W,4);streaks(yy,4,.16+.5*e)}
    }
  };
  /* перемотка: разгоняется, как настоящая */
  const start=dir=>{
    if(!list.length)return;
    if(wind){if(wind.dir!==dir){wind.dir=dir;wind.sp=3}}
    else{w=fin?total:pos();fin=false;v.pause();pc.ok=false;wind={dir,sp:3};buzz('rigid')}
    icon();
  };
  const stop=()=>{
    if(!wind)return;const p=w,n=at(p),end=p>=total-.05;wind=null;settle=performance.now()+4000;buzz('rigid');
    fin=end;if(end)on=false;
    if(n!==i||busy){load(n,p-off[n]);dark=0}else if(ph())pt=p-off[i];else try{v.currentTime=p-off[i]}catch{}
    if(on){run();show('PLAY')}else show(end?'END':'PAUSE');icon();
  };
  const ready=()=>!busy&&(ph()?im.complete:v.readyState>=2&&!v.seeking);
  const loop2=t=>{
    if(!$('tv').classList.contains('open'))return;
    if(t-pl<(wind?30:on||busy?36:90))return requestAnimationFrame(loop2);requestAnimationFrame(loop2);
    const dt=Math.min(.12,(t-pl)/1000),now=performance.now();pl=t;
    if(wind){
      wind.sp=Math.min(26,6+total/20,wind.sp+dt*(5+wind.sp*.7));
      w=Math.max(0,Math.min(total,w+wind.dir*wind.sp*dt));phase+=wind.dir*dt*(.25+wind.sp*.018);
      fx.hidden=false;const n=at(w),seam=n&&Math.abs(w-off[n])<wind.sp*.03;seam?blank():draw(wind.sp,wind.dir,w);show((wind.dir>0?'FF ':'REW ')+'x'+Math.round(wind.sp),0);
      /* дрожь катушек: чем быстрее крутится, тем чаще щелчки */
      if(t-tickT>Math.max(LITE?70:42,120-wind.sp*4)){tickT=t;if(tg?.HapticFeedback)try{tg.HapticFeedback.selectionChanged()}catch{}else navigator.vibrate?.(7)}
      if(w<=0&&wind.dir<0||w>=total&&wind.dir>0)stop();
    }else{
      if(on&&ph()&&!busy){pt+=dt;if(pt>=list[i].sec)next()}
      if(settle&&(ready()||now>settle)&&now>settle-3800)settle=0;
      if(settle){fx.hidden=false;draw(4,1,w)}
      else if(dark&&(!ready()||now<dark)){fx.hidden=false;blank()}
      else{dark=0;fx.hidden=true}
      if(osdT&&now>osdT){$('vo').textContent='';osdT=0}
    }
    const p=pos();$('pos').textContent=hms(p);const pc100=total?p/total*100:0;tape.firstChild.style.width=pc100+'%';tape.setAttribute('aria-valuenow',Math.round(pc100));
    ang+=dt*(wind?wind.dir*(160+wind.sp*70):on?70:0);const q=total?p/total:0;
    for(const[a,b]of[['ta',1-q],['tb',q]]){const R=Math.sqrt(430+b*1500),e=$(a),w=e.nextElementSibling;e.setAttribute('r',R);w.style.setProperty('--'+a,R+'px');w.nextElementSibling.setAttribute('transform',`rotate(${-ang} 50 50)`)}
  };
  const next=()=>{if(i<list.length-1)load(i+1);else{on=false;fin=true;v.pause();show('END',0);icon()}};
  v.onended=()=>{if(on&&!wind)next()};
  v.onerror=()=>{if(u&&$('tv').classList.contains('open')&&!ph())fail('код '+(v.error?.code||0))};
  $('pp').onclick=()=>{
    buzz('light');if(wind){on=true;return stop()}
    on=!on;if(on&&(fin||pos()>=total-.3)){fin=false;load(0).then(run);show('PLAY')}else if(on){run();show('PLAY')}else{v.pause();show('PAUSE',0)}icon();
  };
  /* держишь: мотает, пока держишь. Коротко нажал: мотает сама до конца или до следующего нажатия */
  for(const[id,d]of[['rw',-1],['ff',1]]){const b=$(id);let t0=0,was=false;
    b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}t0=performance.now();was=wind?.dir===d;start(d)};
    b.onpointerup=b.onpointercancel=()=>{if(!t0)return;const long=performance.now()-t0>350;t0=0;if(long||was)stop()};
    b.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();wind?.dir===d?stop():start(d)}};b.oncontextmenu=e=>e.preventDefault()}
  $('tvx').onclick=()=>{on=false;wind=null;turnN++;sess++;busy=false;settle=dark=0;ahead=null;v.pause();if(u)URL.revokeObjectURL(u);u='';v.removeAttribute('src');v.load();for(const o of reel.values())for(const b of o.bm.values())b?.close?.();reel.clear();$('tv').classList.remove('open');unrest()};
  return{pause(){if($('tv').classList.contains('open')&&(on||wind)){if(wind)stop();on=false;v.pause();icon()}},open(t){
    list=of(t);if(!list.length)return;name=t.title;total=0;off=list.map(c=>{const o=total;total+=c.sec;return o});
    $('vt').textContent=name;const tall=t.fmt==='3:4';$('tube').style.aspectRatio=tall?'3/4':'4/3';pc.width=fx.width=tall?360:480;pc.height=fx.height=tall?480:360;pc.ok=false;blank();fx.hidden=false;
    rest();$('tv').classList.add('open');v.muted=false;v.volume=1;on=true;wind=null;fin=false;settle=0;icon();show('PLAY');
    /* айфону нужно касание, чтобы потом играть самому: будим плеер прямо здесь */
    v.play().catch(()=>{});load(0).then(()=>{if(on&&!wind&&!ph()&&v.paused)run()});gather(++sess);pl=performance.now();requestAnimationFrame(loop2)}};
})();

/* ---------- свернули: камера и микрофон выключаются совсем, вернулись: включаются сами ---------- */
let asleep=false,back=false;
const sleep=()=>{
  if(asleep)return;asleep=true;const mrLast=!!mr;recStop();tv.pause();
  if(src.kind==='cam'||busy){back=true;setSrc({kind:'off'})}
  const old=quiet();setTimeout(()=>old?.close().catch(()=>{}),mrLast?400:0);
};
const awake=async()=>{
  if(document.hidden||!asleep)return;asleep=false;catchUp();
  if(document.body.classList.contains('shop')&&state==='wait'&&(gifted()!==month()||extra()))shop();
  if(back&&watching){back=false;camBack=true}
  if(back){back=false;while(busy)await new Promise(r=>setTimeout(r,80));if(!asleep)await startCam();if(document.body.classList.contains('shop')&&!asleep)$('out').hidden=!(src.kind==='cam'&&item())}
};
document.addEventListener('visibilitychange',()=>document.hidden?sleep():awake());
addEventListener('pagehide',sleep);addEventListener('pageshow',awake);
/* после паузы айфон иногда будит звук только по касанию */
addEventListener('pointerdown',()=>{if(ac&&ac.state!=='running'&&!asleep)ac.resume().catch(()=>{})},true);
cv.addEventListener('webglcontextlost',e=>e.preventDefault());
cv.addEventListener('webglcontextrestored',()=>{initGL();size(S.fmt)});

/* ---------- Телеграм: скрипт грузим, только если открыто внутри него ---------- */
if(/tgWebApp/.test(location.hash)){
  const j=document.createElement('script');j.src='https://telegram.org/js/telegram-web-app.js';
  j.onload=()=>{
    tg=window.Telegram?.WebApp;if(!tg)return;
    const has=v=>tg.isVersionAtLeast?.(v),go=f=>{try{f()}catch{}};
    go(()=>tg.ready());go(()=>tg.expand());tell('open');
    paint();
    if(has('7.7'))go(()=>tg.disableVerticalSwipes()); /* чтобы приближение пальцем не закрывало камеру */
    if(has('8.0')){
      go(()=>{tg.onEvent('deactivated',sleep);tg.onEvent('activated',awake)}); /* свёрнуто внутри самого Телеграма */
      if(/ios|android/.test(tg.platform))go(()=>tg.requestFullscreen());
      $('home').hidden=LITE;if(LITE){$('chrome').hidden=false;$('chrome').firstChild.onclick=toChrome;if(state==='start')menu()}$('home').onclick=()=>go(()=>tg.addToHomeScreen());
    }
  };
  document.head.append(j);
}


/* ---------- старт ---------- */
const Q=new URLSearchParams(location.search),gave=Q.get('gift')?claimGift(Q.get('gift')):'',got=Q.get('paid')?claim(Q.get('paid')):gave;
note();wv();
/* блики, полка и кассета двигаются от наклона телефона. В Телеграме работают сразу. В браузере сначала просто слушаем датчики,
   а если он молчит, в меню остаётся «Выключены», и разрешение спросим по нажатию */
const inTg=/tgWebApp/.test(location.hash);let felt=false;
const shineRow=()=>{const ask=!inTg&&Shine.needAsk();$('shineRow').hidden=!S.tilt&&!ask;const v=S.shine==='on'&&(felt||!ask)?'on':'off';$('shine').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))};
shineRow();if(!inTg&&S.tilt&&S.shine==='on')addEventListener('pointerup',()=>felt||Shine.ask(),{once:true});
Shine.run({tg:()=>tg,lite:LITE,dpr:()=>LITE?1:Math.min(2,devicePixelRatio||1),gap:()=>LITE?50:mr?33:15,
  live:()=>{
    if(S.shine!=='on'||inTg&&!tg||asleep||document.hidden||$('panel').open)return'';const open=i=>$(i).classList.contains('open');
    if(E||open('tv')||open('dark')||open('album')||open('big'))return'';
    return open('case')||document.body.classList.contains('home')?'lean':watching||LITE&&mr?'':'body';
  },
  move:(x,y)=>{tip={x,y};if(!$('case').classList.contains('open'))deep()},
  seen:()=>{felt=true;if(!S.tilt){S.tilt=1;keep()}shineRow()}});
if(!gl)say('Видеоускорение выключено, эффект плёнки не заработает.',0);
else{initGL();size(S.fmt);requestAnimationFrame(loop)}
(async()=>{
  const[a,b,c]=await Promise.all([io('tapes',s=>s.getAll(),'readonly'),io('clips',s=>s.getAll(),'readonly'),io('parts',s=>s.getAllKeys(),'readonly')]);
  const allT=Array.isArray(a)?a:[],allC=Array.isArray(b)?b:[];dropDigi();
  tapes=allT.filter(t=>t.kind!=='film');films=allT.filter(t=>t.kind==='film');clips=allC.filter(c=>c.kind!=='shot');shots=allC.filter(c=>c.kind==='shot');
  /* сцена, которую оборвало посреди записи: куски есть, а записи о ней нет */
  const have=new Set(allC.map(x=>String(x.id))),lost={};(Array.isArray(c)?c:[]).forEach(k=>{const[id,i]=[k.slice(0,k.lastIndexOf('-')),+k.slice(k.lastIndexOf('-')+1)];if(i===i&&id!=='dig'&&!id.startsWith('dig-')&&!have.has(id))(lost[id]??=[]).push(i)});
  for(const id in lost){
    const n=Math.max(...lost[id])+1,p=await io('parts',s=>s.get(partId(id,n-1)),'readonly'),m=p?.clip,t=m&&tapes.find(x=>x.id===m.tape);if(!t||lost[id].length!==n){if(!m)await io('parts',s=>s.delete(range(id)));continue}
    const k={...m,n};
    if(p.blob){const l=[];for(let i=0;i<n;i++)l.push((await io('parts',s=>s.get(partId(id,i)),'readonly')).blob);try{k.n=await toParts(k,new Blob([await new Blob(l).arrayBuffer()]))}catch{continue}}
    await putClip(k);clips.push(k);t.used=Math.min(LEN,t.used+k.sec*RATE[k.mode]);await saveTape(t);
  }
  /* записи из первой версии, где кассет ещё не было */
  const old=clips.filter(x=>!x.tape);
  if(old.length){const t={id:'old',look:TAPES[S.tape]?S.tape:'home',title:'Первые записи',fmt:'4:3',born:Math.floor(Math.min(...old.map(x=>x.id))),used:LEN,done:Date.now(),cover:null};if(!tapes.some(x=>x.id==='old')){tapes.push(t);await saveTape(t)}for(const x of old){x.tape='old';x.at=Math.floor(x.id);x.sec=x.sec||SHOT}}
  for(const t of[...tapes,...films])await picOf(t);
  Promise.resolve(Deco.load(face2)).then(()=>{if(document.body.classList.contains('home')&&!held&&!fly)room()});
  const full=cur();if(full&&LEN-full.used<1){full.done=Date.now();S.cur='';keep();await saveTape(full)}
  for(const f of films)f.used=Math.max(f.used,shotsOf(f).length);
  const fullF=film();if(fullF&&fullF.used>=fullF.size){fullF.done=Date.now();S.film='';keep();await saveTape(fullF)}
  await Art.fonts();setKind(S.kind==='photo'?'photo':'video');menu();
  if(got==='video'||got==='photo'){
    setKind(got);
    if(item())mito('love','Плёнка твоя!','Достану её, когда кончится та, что уже стоит.');
    else{const two=gifted()!==month();shop();if(two)mito('love',isP()?'Две фотоплёнки твои!':'Две кассеты твои!','Одна от меня за этот месяц, вторая сверх неё. Выбирай первую.')}
  }else if(gave==='old')mito('wink','Подарок уже у тебя','Взять можно что-то одно: кассету или фотоплёнку.');
  /* старые сцены лежат файлами: перекладываем в байты, пока читаются */
  for(const x of clips)if(x.blob&&!x.n)try{const b=new Blob([await x.blob.arrayBuffer()],{type:x.blob.type});if(!b.size)continue;const n=await toParts(x,b);if(n){x.type=b.type||'video/mp4';x.n=n;const{blob,...o}=x;if(await putClip(o))delete x.blob;else x.n=0}}catch{}
})();
}
