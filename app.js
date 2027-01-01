{
/* Телеграм и GitHub держат старую страницу до десяти минут. Поэтому при запуске спрашиваем номер
   свежей версии мимо кэша и, если он больше, открываем её. Номер менять здесь, в version.json и в index.html */
const VER=11;
if(!window.claude)fetch('version.json?'+Date.now(),{cache:'no-store'}).then(r=>r.json()).then(({v})=>{
  if(v<=VER||document.body.classList.contains('rec')||src.kind==='cam')return;
  let seen='';try{seen=sessionStorage.getItem('upd');sessionStorage.setItem('upd',v)}catch{}
  if(seen!==String(v))location.replace(location.pathname+'?v='+v+location.hash);
}).catch(()=>{});
const $=i=>document.getElementById(i), feed=$('feed'), cv=$('screen');
const pad=n=>String(n).padStart(2,'0');
const KEY='kasseta';
const MODES={SP:{bw:1,add:0,hz:9500,note:'30 минут на кассету, самая чёткая запись'},LP:{bw:1.45,add:.1,hz:6800,note:'Час на кассету. Мутнее, цвет сильнее плывёт'},EP:{bw:2,add:.24,hz:4600,note:'Полтора часа на кассету. Почти каша, звук глухой'}};
const S={mode:'SP',wear:35,date:'now',fmt:'4:3',rot:0,mirror:'on',month:'',cur:''};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
if(!MODES[S.mode])S.mode='SP';
/* ---------- плёнки: у каждой своя картинка, звук и обложка ---------- */
const TAPES={
home:{name:'Семейная',mood:'love',say:'Тёплая и домашняя. Как отец снимал на даче.',sat:1.06,con:.4,tint:[1.03,1,.95],lift:[0,0,0],trail:0,ghost:0,nz:1,cs:1,step:1,hz:1,w:0,line:['#e5402f','#f5bd1f','#3f9be0'],},
night:{name:'Ночной эфир',mood:'sleep',say:'Холодная синева и двойные тени. Для тех, кто не спит в три ночи.',sat:.85,con:.7,tint:[.8,.98,1.24],lift:[0,.012,.045],trail:0,ghost:.24,nz:1.25,cs:1.3,step:1,hz:.85,w:.1,line:['#5b7cff','#9fd8ff','#1d2b6b'],},
beach:{name:'Пляж-89',mood:'cool',say:'Выцвела на солнце ещё в прошлом веке. Кадр будто пахнет кремом.',sat:.74,con:.08,tint:[1.1,.97,.84],lift:[.13,.065,.085],trail:0,ghost:0,nz:.8,cs:1.3,step:1,hz:1,w:0,line:['#ff7a59','#ffd9a0','#23a6a8'],},
guard:{name:'Охрана',mood:'shock',say:'Чёрно-белая и дёрганая. Улыбнись, тебя уже снимают.',sat:0,con:.6,tint:[.93,1.05,.95],lift:[.03,.045,.032],trail:0,ghost:0,nz:1.75,cs:1,step:3,hz:.5,w:.12,line:['#9db8a2','#3d4a40','#9db8a2'],},
pirate:{name:'Пиратка',mood:'laugh',say:'Копия с копии с копии. Цвет уплыл, звук утонул, зато душевно.',sat:1.42,con:.62,tint:[1.1,.96,.9],lift:[.02,.005,.02],trail:0,ghost:.17,nz:1.6,cs:2.1,step:1,hz:.6,w:.3,line:['#1b1a1d','#1b1a1d','#1b1a1d'],},
disco:{name:'Дискотека',mood:'dizzy',say:'Всё светится и тянется следом. Держись за что-нибудь.',sat:1.75,con:.75,tint:[1.06,.92,1.16],lift:[.015,0,.03],trail:.87,ghost:0,nz:.8,cs:1.6,step:1,hz:1,w:0,line:['#ff2f9a','#c6ff2e','#7a3cff'],}};
let T=TAPES.home;
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const wear=()=>Math.min(1,S.wear/100+MODES[S.mode].add+T.w);

/* ---------- сообщение в видоискателе ---------- */
let msgT,tg=null;
const say=(t,ms=6000)=>{$('msg').textContent=t;$('msg').hidden=!t;clearTimeout(msgT);if(t&&ms)msgT=setTimeout(()=>$('msg').hidden=true,ms)};

/* ---------- видеотракт ----------
   cam:  кадр камеры + дата, как их видит матрица
   smr:  вертикальные столбы от ярких ламп (старые CCD)
   tape: сам сигнал на ленте: яркость и цвет с разной полосой, дрожь строк, шум
   out:  растягивание на экран */
const gl=cv.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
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
  c=max(c,texture2D(old,uv).rgb*trail-.006*step(.01,trail));
  vec4 t=texture2D(o,uv);
  gl_FragColor=vec4(mix(c,t.rgb,t.a),1.);
}`,
smr:HEAD+`uniform sampler2D c;
void main(){
  float s=0.;
  for(int i=0;i<32;i++){vec3 q=texture2D(c,vec2(uv.x,(float(i)+.5)/32.)).rgb;s+=smoothstep(.93,1.,min(q.r,min(q.g,q.b)));}
  gl_FragColor=vec4(vec3(min(s/32.,.16)*3.),1.);
}`,
tape:HEAD+`uniform sampler2D cur,prv,smr;uniform vec2 R;uniform float t,seed,w,bw,hold,nz,cs,ghost,gray;
float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float nl(float x,float l){float i=floor(x),f=fract(x);return mix(h2(vec2(i,l)),h2(vec2(i+1.,l)),f);}
void main(){
  float px=1./R.x,py=1./R.y;
  float ln=floor((1.-uv.y)*R.y);
  float odd=mod(ln,2.);
  if(hold>.5){ln-=odd;}
  float y0=1.-(ln+.5)*py;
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
  float bd=exp(-pow((ln-c0)/(9.+16.*w),2.))*amt;
  off+=bd*((h2(vec2(ln,seed+7.))-.5)*70.+18.);
  float x=uv.x+off*px;
  /* яркость: узкая полоса + подчёркивание контура */
  vec3 W=vec3(.299,.587,.114);
  float yn=0.,yw=0.,sn=0.,sw=0.;
  float fld=odd*.6*(1.-hold);
  for(int i=-4;i<=4;i++){
    float f=float(i);
    vec2 q=vec2(x+f*px*bw*1.05,y0);
    float l=dot(mix(texture2D(cur,q).rgb,texture2D(prv,q).rgb,fld),W);
    float a=exp(-f*f/1.9),b=exp(-(f+1.2)*(f+1.2)/9.);
    yn+=l*a;sn+=a;yw+=l*b;sw+=b;
  }
  yn/=sn;yw/=sw;
  float Y=yn+(yn-yw)*(.75-.2*w);
  Y+=(dot(texture2D(cur,vec2(x-19.*px,y0)).rgb,W)-yw)*ghost;
  Y+=texture2D(smr,vec2(x,.5)).r*.55;
  /* цвет: очень узкая полоса, запаздывает вправо и вниз */
  vec3 cc=vec3(0.);float sc=0.;
  float sh=(3.5+5.*w)*bw*cs;
  for(int i=-5;i<=5;i++){
    float f=float(i),a=exp(-f*f/11.);
    vec2 q=vec2(x+(f*3.1*bw-sh)*px,y0+py*(1.+2.*w));
    vec2 q2=q+vec2(0.,py*2.);
    cc+=a*(texture2D(cur,q).rgb*.4+texture2D(cur,q2).rgb*.25+texture2D(prv,q).rgb*.35);sc+=a;
  }
  cc/=sc;
  float cy=dot(cc,W);
  vec2 C=vec2((cc.b-cy)*.493,(cc.r-cy)*.877);
  float X=uv.x*R.x;
  float cl=floor(ln/2.);
  vec2 cn=vec2(nl(X/26.,cl+seed*13.),nl(X/26.+50.,cl+seed*17.))-.5;
  cn+=vec2(nl(X/90.,floor(ln/5.)+seed*5.),nl(X/90.+20.,floor(ln/5.)+seed*7.))-.5;
  C+=cn*gray*(.035+.11*w)*(.55+.45*smoothstep(.02,.3,Y));
  C*=(1.-.28*w)*(1.-hs*.8)*(1.-min(bd,1.)*.7);
  C+=vec2(.006,.004)*sin(t*.5)*w*gray;
  /* шум яркости тянется вдоль строки */
  float g=(nl(X/1.7,ln+seed*31.)-.5)*.6+(nl(X/5.,ln+seed*37.)-.5)*.5;
  Y+=g*nz*(.055+.15*w)*(1.15-.5*Y);
  Y+=(hs*.55+bd*1.1)*(nl(X/3.,ln+seed*41.)-.42);
  float sn2=step(.72-.3*min(bd,1.),nl(X/9.,ln+seed*43.))*min(bd,1.);
  Y=mix(Y,.92,sn2*.75);
  /* выпадения: короткие белые царапины с хвостом */
  float d=h2(vec2(ln,seed+11.));
  float th=1.-.0009-.012*w*w;
  if(d>th){
    float s=h2(vec2(ln,seed+13.)),L=.015+.13*h2(vec2(ln,seed+17.))*(.4+w);
    float u=(uv.x-s)/L;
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
let W=768,H=576,B=null,vt,ot;
const initGL=()=>{
  for(const n in FS){
    const p=gl.createProgram();
    for(const[k,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS[n]]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(n+': '+gl.getShaderInfoLog(o));gl.attachShader(p,o)}
    gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);prog[n]={p,u:{}};
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  vt=tex();ot=tex();B=null;
};
const size=fmt=>{
  const tall=fmt==='3:4';W=tall?576:768;H=tall?768:576;
  cv.width=W*1.5;cv.height=H*1.5;
  document.documentElement.style.setProperty('--ar',tall?'3/4':'4/3');
  if(B)for(const b of[B.a,B.b,B.s,B.t]){gl.deleteTexture(b.x);gl.deleteFramebuffer(b.f)}
  B={a:buf(W,H),b:buf(W,H),s:buf(160,1),t:buf(W,H)};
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

/* ---------- заставка до включения камеры: зимний двор ---------- */
const demo=document.createElement('canvas');demo.width=960;demo.height=720;const dg=demo.getContext('2d');
const flakes=Array.from({length:130},()=>[Math.random(),Math.random(),.4+Math.random()]);
const lit=Array.from({length:400},()=>Math.random());
const drawDemo=t=>{
  const g=dg,sx=Math.sin(t*.5)*16+Math.sin(t*1.7)*4,sy=Math.sin(t*.8)*7;
  g.setTransform(1,0,0,1,0,0);
  let s=g.createLinearGradient(0,0,0,520);s.addColorStop(0,'#27306b');s.addColorStop(.55,'#8a5a86');s.addColorStop(1,'#f0a071');g.fillStyle=s;g.fillRect(0,0,960,720);
  g.setTransform(1.06,0,0,1.06,sx-28,sy-22);
  const house=(x,y,c,r,col,k)=>{g.fillStyle=col;g.fillRect(x,y,c*44+16,620-y);for(let i=0;i<r;i++)for(let j=0;j<c;j++){const q=lit[(k+i*c+j)%400];g.fillStyle=q>.52?(q>.86?'#cfe6ff':q>.7?'#ffd98a':'#ffb45c'):'#232347';g.fillRect(x+12+j*44,y+16+i*42,28,24)}};
  house(-10,150,6,11,'#4b4a72',0);house(690,110,7,12,'#55507a',90);house(300,250,8,8,'#3a3a62',200);
  g.fillStyle='#c9cbe6';g.beginPath();g.moveTo(-60,580);g.quadraticCurveTo(300,540,1040,585);g.lineTo(1040,800);g.lineTo(-60,800);g.fill();
  g.fillStyle='#a5a8d0';g.beginPath();g.ellipse(560,690,260,40,0,0,7);g.fill();
  /* качели */
  g.strokeStyle='#d43a2c';g.lineWidth=11;g.lineCap='round';g.beginPath();g.moveTo(120,660);g.lineTo(165,470);g.lineTo(210,660);g.moveTo(165,470);g.lineTo(385,470);g.moveTo(340,660);g.lineTo(385,470);g.lineTo(430,660);g.stroke();
  const a=Math.sin(t*1.5)*.32;g.save();g.translate(275,472);g.rotate(a);g.strokeStyle='#22203a';g.lineWidth=4;g.beginPath();g.moveTo(-24,0);g.lineTo(-24,130);g.moveTo(24,0);g.lineTo(24,130);g.stroke();g.fillStyle='#f0b62a';g.fillRect(-36,126,72,12);g.restore();
  /* фонарь */
  g.strokeStyle='#1d1b30';g.lineWidth=12;g.beginPath();g.moveTo(660,680);g.lineTo(660,330);g.quadraticCurveTo(660,290,610,292);g.stroke();
  s=g.createRadialGradient(600,304,6,600,304,210);s.addColorStop(0,'#fff6d8cc');s.addColorStop(.2,'#ffdf9a66');s.addColorStop(1,'#ffdf9a00');g.fillStyle=s;g.fillRect(380,90,440,440);
  g.fillStyle='#fff';g.beginPath();g.ellipse(600,304,26,13,0,0,7);g.fill();
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#fffd';
  for(const[x,y,z]of flakes){const Y=(y+t*.09*z)%1,X=(x+Math.sin(t*.6+y*20)*.02+t*.012)%1;g.beginPath();g.arc(X*960,Y*720,2.6*z+.8,0,7);g.fill()}
};

/* ---------- кадр ---------- */
let src={kind:'demo'},zoom=1,zWant=1,zHold=0,holdUntil=0,frameN=0,zShow=0;
const setZoom=z=>{zWant=Math.min(10,Math.max(1,z));zShow=performance.now()+1300};
const render=(hold=false)=>{
  const now=performance.now()/1000,frozen=hold||performance.now()<holdUntil;
  let el=null,w=0,h=0;
  if(src.kind==='demo'){drawDemo(now);el=demo;w=960;h=720}
  else if(src.kind==='img'){el=src.el;w=el.width;h=el.height}
  else if(src.el.readyState>=2&&src.el.videoWidth){el=src.el;w=el.videoWidth;h=el.videoHeight}
  if(zHold)setZoom(zWant*Math.exp(zHold*(.012+.045*Math.abs(zHold))));
  zoom+=(zWant-zoom)*.35;
  if(el&&!(frozen&&!hold)&&(hold||frameN%T.step===0)){
    upload(vt,el);drawDate();
    [B.a,B.b]=[B.b,B.a];
    const r=src.kind==='cam'?S.rot:0,fa=W/H,sa=w/h,sw=r%2;
    const k=Math.min(sa/(sw?1:fa),1/(sw?fa:1))/(src.kind==='cam'?zoom:1);
    pass('cam',B.a,{v:vt,o:ot,rot:[[1,0],[0,1],[-1,0],[0,-1]][r],fa,sa,k,mir:src.front&&S.mirror==='on'?-1:1,old:B.b.x,sat:T.sat,con:T.con,tint:T.tint,lift:T.lift,trail:T.trail});
  }
  pass('smr',B.s,{c:B.a.x});
  frameN=(frameN+1)%997;
  pass('tape',B.t,{cur:B.a.x,prv:B.b.x,smr:B.s.x,R:[W,H],t:now%3600,seed:frameN,w:wear(),bw:MODES[S.mode].bw,hold:frozen?1:0,nz:T.nz,cs:T.cs,ghost:T.ghost,gray:T.sat?1:0});
  pass('out',null,{c:B.t.x,R:[W,H]});
};
let last=0;
const loop=t=>{
  requestAnimationFrame(loop);
  if(!mr&&(document.body.classList.contains('home')||$('tv').classList.contains('open')))return;
  if(t-last<39)return;last=t-last>200?t:last+40; /* PAL: 25 кадров в секунду */
  if(gl.isContextLost())return;
  render();motor();tick();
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
const tone=()=>{if(!A)return;const w=wear(),hz=MODES[S.mode].hz*(1-.3*w)*T.hz;A.lp.frequency.value=A.lp2.frequency.value=hz;A.wow.gain.value=.0003+.0016*w;A.flu.gain.value=.00001+.00009*w;A.hiss.gain.value=.006+.03*w;A.hg.gain.value=.002+.006*w};

/* ---------- камера ---------- */
let hinted=0,camS,micS,micN,face='environment',lampOn=false,busy=false,wake;
const stopCam=()=>{camS?.getTracks().forEach(t=>t.stop());camS=null};
const startCam=async()=>{
  if(busy)return false;busy=true;say('');
  try{
    audio();
    if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(Error(),{name:'NotAllowedError'});
    const video={facingMode:{ideal:face},width:{ideal:1280},height:{ideal:960},frameRate:{ideal:30}};
    stopCam();
    const live=micS?.getAudioTracks()[0]?.readyState==='live';
    const au={echoCancellation:false,noiseSuppression:false,autoGainControl:true};
    let st,quiet=false;
    try{st=await navigator.mediaDevices.getUserMedia(live?{video}:{video,audio:au})}
    catch(e){if(live)throw e;st=await navigator.mediaDevices.getUserMedia({video});quiet=true}
    if(asleep){st.getTracks().forEach(t=>t.stop());back=true;return false}
    camS=new MediaStream(st.getVideoTracks());
    if(st.getAudioTracks().length){micS=new MediaStream(st.getAudioTracks());micN?.disconnect();micN=ac.createMediaStreamSource(micS);micN.connect(A.inp)}
    feed.srcObject=camS;await feed.play();
    src={kind:'cam',el:feed,front:(camS.getVideoTracks()[0].getSettings?.().facingMode||face)==='user'};zWant=zoom=1;
    const cap=camS.getVideoTracks()[0].getCapabilities?.()||{};
    lampOn=false;$('lamp').classList.remove('on');$('lamp').hidden=!cap.torch;
    $('gate').hidden=true;
    try{wake=await navigator.wakeLock?.request('screen')}catch{}
    if(quiet)say('Микрофон закрыт, на плёнке будет только шипение.');
    else if(S.fmt==='4:3'&&innerHeight>innerWidth&&!hinted++)say('Поверни телефон боком: в кадр влезет больше.',4500);
    return true;
  }catch(e){
    src={kind:'demo'};$('gate').hidden=document.body.classList.contains('shop');
    say(e.name==='NotFoundError'?'Камера не нашлась.'
      :e.name==='NotReadableError'?'Камера занята другим приложением. Закрой его и попробуй ещё раз.'
      :'Доступа к камере нет. Если ты только что разрешил, нажми ещё раз. '+(window.claude?'В приложении Claude камера закрыта: открой MeetoCam в Телеграме или Safari.':tg?'Если не помогло, проверь в настройках айфона, что Телеграму можно пользоваться камерой и микрофоном.':'Если не помогло, проверь доступ к камере в настройках Safari.'),0);
    return false;
  }finally{busy=false}
};

/* ---------- лента ----------
   Кассета рассчитана на 30 минут в режиме SP. LP идёт вдвое медленнее, EP втрое,
   поэтому на ту же плёнку влезает час или полтора, зато картинка хуже. */
const LEN=1800,SHOT=5; /* SHOT: сколько секунд показывать фото из первой версии */
const RATE={SP:1,LP:.5,EP:1/3},BITS={SP:5e6,LP:2.8e6,EP:1.9e6};
let tapes=[],clips=[];
const cur=()=>tapes.find(t=>t.id===S.cur&&!t.done);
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
const TYPES=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'];
const thumb=()=>{const c=document.createElement('canvas');c.width=cv.width/4.8;c.height=cv.height/4.8;c.getContext('2d').drawImage(cv,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.8)};
const recStart=()=>{
  const tape=cur();if(!tape){shop();return false}
  if(!window.MediaRecorder||!cv.captureStream){say('Этот браузер не умеет записывать видео. Нужен Safari на iOS 15 или новее.');return false}
  audio();
  const st=new MediaStream([...cv.captureStream(25).getVideoTracks(),...A.out.stream.getAudioTracks()]);
  const type=TYPES.find(t=>MediaRecorder.isTypeSupported(t))||'',opt={videoBitsPerSecond:BITS[S.mode],audioBitsPerSecond:128000,videoKeyFrameIntervalDuration:2000};
  try{mr=new MediaRecorder(st,{mimeType:type||undefined,...opt})}catch{mr=new MediaRecorder(st,opt)}
  const id=Date.now(),me=mr;let n=0,queue=[],chain=Promise.resolve(),spare=[];recRate=RATE[S.mode];
  render();const clip={id,tape:tape.id,kind:'video',at:id,mode:S.mode,thumb:thumb(),sec:0,type:(me.mimeType||type||'video/mp4').split(';')[0]};
  /* каждые несколько секунд кусок сразу уходит на склад: если телефон уснёт, снятое не пропадёт */
  const flush=()=>{
    if(!queue.length)return;const b=new Blob(queue),i=n++,sec=(performance.now()-t0)/1000;queue=[];
    chain=chain.then(async()=>{const buf=await b.arrayBuffer();if(!await io('parts',s=>s.put({id:partId(id,i),clip:{...clip,sec},buf})))spare[i]=b});
  };
  me.ondataavailable=e=>{if(!e.data.size)return;queue.push(e.data);if(queue.length>=4)flush()};
  me.onstop=async()=>{
    const sec=(performance.now()-t0)/1000;mr=null;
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
const reels=(x=0)=>{
  const t=cur(),u=(t?.used||0)+x,q=Math.min(1,u/LEN);$('ra').setAttribute('r',Math.sqrt(2116-q*1540));$('rb').setAttribute('r',Math.sqrt(576+q*1540));
  const a=hms(u),b=t?'-'+ms((LEN-u)/RATE[S.mode]):'--:--';if(a+b!==lcd){lcd=a+b;$('count').textContent=a;$('num').textContent=b}
  return LEN-u;
};
const tick=()=>{
  const live=mr?(performance.now()-t0)/1000:0,left=reels(live*recRate);
  const top=S.mode+(cur()&&left<120?(frameN%24<14?' END':'    '):'');
  if(top!==shown){$('tr').textContent=shown=top;$('lm').textContent=S.mode}
  $('zb').classList.toggle('up',src.kind==='cam'&&performance.now()<zShow);
  const z=zoom.toFixed(1);
  if(z!==zs){zs=z;$('zx').textContent='×'+z;$('zf').style.width=Math.log(zoom)/Math.log(10)*100+'%';$('rock').setAttribute('aria-valuenow',z)}
  if(mr){const c=hms(live).replace(/^0:/,'');if($('clock').textContent!==c)$('clock').textContent=c;if(left<=0)recStop()}
};

/* ---------- кнопки ---------- */
const buzz=k=>{try{tg?.HapticFeedback?.impactOccurred(k)}catch{}};
document.querySelectorAll('.key,#flip').forEach(b=>b.addEventListener('click',()=>buzz('light')));
$('rec').addEventListener('click',()=>buzz('heavy'));
/* зерно пластика */
{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),d=g.createImageData(128,128);for(let i=0;i<d.data.length;i+=4){const v=Math.random()<.5?0:255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=Math.random()*17}g.putImageData(d,0,0);document.documentElement.style.setProperty('--grain',`url(${c.toDataURL()})`);}
const seg=(id,key,fn)=>{const r=()=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S[key]));$(id).onclick=e=>{const v=e.target.dataset.v;if(!v)return;if(mr)return say('Сначала останови запись.',2500);S[key]=v;keep();r();fn?.()};r()};
const note=()=>{$('modeNote').textContent=MODES[S.mode].note;tone();reels()};
seg('mode','mode',note);seg('date','date');seg('mirror','mirror');seg('fmt','fmt',()=>size(S.fmt));
const wv=()=>{$('wearV').textContent=S.wear+'%';tone()};
$('wear').value=S.wear;$('wear').oninput=e=>{S.wear=+e.target.value;wv();keep()};
$('turn').onclick=()=>{S.rot=(S.rot+1)%4;keep();if(src.kind!=='cam')say('Поворот сработает, когда включишь камеру.',3000)};
$('ver').textContent='Версия '+VER;
$('set').onclick=()=>$('panel').showModal();
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>e.target===d&&d.close()));
$('on').onclick=startCam;
$('rec').onclick=async()=>{if(mr)return recStop();if(!cur())return shop();if(src.kind==='demo'&&!await startCam())return;recStart()};
$('flip').onclick=async()=>{face=face==='user'?'environment':'user';await startCam()};
$('lamp').onclick=async()=>{lampOn=!lampOn;try{await camS.getVideoTracks()[0].applyConstraints({advanced:[{torch:lampOn}]});$('lamp').classList.toggle('on',lampOn);$('lamp').setAttribute('aria-pressed',lampOn)}catch{lampOn=false;say('Свет не включился.',2500)}};
$('shelf').onclick=()=>{if(mr)return say('Сначала останови запись.',2500);const t=cur();if(t&&of(t).length)tv.open(t);else if(tapes.some(t=>t.done))room();else say('Смотреть пока нечего: сними первую сцену.',2800)};
$('title').oninput=e=>{const t=cur();if(t){t.title=e.target.value;saveTape(t)}};$('title').onkeydown=e=>e.key==='Enter'&&e.target.blur();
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
const look=id=>{T=TAPES[id];tone();const r=document.documentElement.style;T.line.forEach((c,i)=>r.setProperty('--s'+(i+1),c))};
const acts=(...a)=>$('buy').replaceChildren(...a.map(([t,fn,cl])=>{const b=document.createElement('button');b.textContent=t;if(cl)b.className=cl;if(fn)b.onclick=()=>{buzz('light');fn()};else b.disabled=true;return b}));
const view=(id)=>{for(const n of['racks','sign','now','wait'])$(n).hidden=n!==id;state=id};
const racks=()=>{if(!$('racks').children.length)$('racks').append(...Art.looks.map(l=>{const b=document.createElement('button');b.className='boxy';b.dataset.id=l;b.setAttribute('aria-label',TAPES[l].name);b.append(Art.front(l));b.onclick=()=>{buzz('light');choose(l)};return b}));$('racks').querySelectorAll('.boxy').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===pick))};
const choose=id=>{pick=id;look(id);racks();mito(TAPES[id].mood,TAPES[id].name,TAPES[id].say);$('racks').querySelector(`[data-id=${id}]`).scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'});acts(['Взять эту плёнку',naming])};
const shop=()=>{
  if(mr)return say('Сначала останови запись.',2500);
  say('');document.body.classList.add('shop');$('gate').hidden=true;$('out').hidden=!(src.kind==='cam'&&cur());
  const t=cur();
  if(t)return loaded(t);
  document.body.classList.add('empty');
  if(S.month!==month())return gift();
  waiting();
};
const gift=()=>{
  pick='';view('racks');racks();acts(['Выбери плёнку']);
  const m=MON[new Date().getMonth()];
  if(tapes.length)mito('hi',m+' пришёл!','Держи плёнку на весь месяц. Всего 30 минут, так что береги кадры.');
  else mito('hi','Привет, я Мито!','Раз в месяц дарю одну плёнку, 30 минут. Мало? Зато каждый кадр дорог.');
};
const naming=()=>{
  view('sign');const d=new Date();$('name').value=MON[d.getMonth()]+' '+d.getFullYear();
  mito('wink','Как назовём?','Имя останется на коробке и на полке.');
  acts(['Назад',()=>{view('racks');choose(pick)},'alt'],['Зарядить',take]);
};
$('name').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
const take=async()=>{
  const t={id:'t'+Date.now(),look:pick,title:$('name').value.trim()||MON[new Date().getMonth()],fmt:S.fmt,born:Date.now(),used:0,done:0,cover:null};
  tapes.push(t);S.cur=t.id;S.month=month();keep();saveTape(t);try{navigator.storage?.persist?.()}catch{}
  insert(t);leave();
};
const insert=t=>{document.body.classList.toggle('empty',!t);$('title').value=t?.title||'';if(t){look(t.look);S.fmt=t.fmt;size(t.fmt);$('fmt').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===t.fmt))}reels()};
const leave=async()=>{
  const t=cur();if(t)look(t.look);document.body.classList.remove('shop');
  document.body.classList.add('load');setTimeout(()=>document.body.classList.remove('load'),750);buzz('heavy');
  if(src.kind!=='cam'){$('gate').hidden=false;await startCam()}
};
const loaded=t=>{
  insert(t);view('now');const n=of(t),left=(LEN-t.used)/RATE[S.mode];
  const d=document.createElement('div');d.innerHTML='<strong></strong><em></em><u><i></i></u><span></span>';
  d.querySelector('strong').textContent=t.title;d.querySelector('em').textContent='Осталось '+ms(left);d.querySelector('i').style.width=Math.max(2,t.used/LEN*100)+'%';
  d.querySelector('span').textContent=`${n.length?word(n.length,'сцена','сцены','сцен')+' на ленте':'Лента чистая'}. Режим ${S.mode}.`;
  $('now').replaceChildren(Art.front(t.look,{title:t.title,img:t.pic}),d);
  mito(src.kind==='cam'?'wink':'hi',src.kind==='cam'?'Кассета на месте':'С возвращением!',n.length?'Пишем дальше, сцена за сценой. Переснять нельзя, и в этом вся прелесть.':'30 минут на целый месяц. Снимай то, к чему захочешь вернуться.');
  const any=tapes.some(x=>x.done);
  acts([n.length?'Вытащить':'Другую',()=>n.length?eject(t):undo(t),'alt'],...(any?[['Полка',room,'alt']]:[]),['Снимать',leave]);
};
const undo=async t=>{tapes=tapes.filter(x=>x!==t);io('tapes',s=>s.delete(t.id));S.cur='';S.month='';keep();shop()};
const eject=t=>{
  const g=nextGift(),has=S.month!==month();
  mito('shock','Точно вытащить?',has?'Дописать её потом не выйдет.':`Дописать её потом не выйдет, а новую подарю 1 ${MONA[g.getMonth()]}.`);
  acts(['Оставить',()=>loaded(t),'alt'],['Вытащить',()=>finish(t),'bad']);
};
const finish=async(t,full)=>{
  t.done=Date.now();S.cur='';keep();await saveTape(t);buzz('heavy');insert(null);
  document.body.classList.remove('load');shop();room();hold(t,full?'Плёнка кончилась! Кассета готова.':'Кассета готова. Покрути её.');
};
const waiting=()=>{
  view('wait');const g=nextGift(),n=Math.ceil((g-Date.now())/864e5),last=tapes.filter(t=>t.done).sort((a,b)=>b.done-a.done)[0];
  if(last)look(last.look);
  $('leaf').querySelector('b').textContent=MON[g.getMonth()];$('leaf').querySelector('span').textContent='1';
  $('wait').querySelector('p').textContent=`До новой плёнки ${word(n,'день','дня','дней')}. Самое время пересмотреть то, что уже снято.`;
  mito('sleep','Плёнки кончились',`Следующую подарю 1 ${MONA[g.getMonth()]}.`);
  acts(tapes.some(t=>t.done)?['Открыть полку',room]:['Ждём']);
};
/* секрет: семь раз щёлкнуть Мито по носу, и он даст плёнку вне очереди */
$('mi').onclick=()=>{buzz('light');taps++;clearTimeout($('mi').t);$('mi').t=setTimeout(()=>taps=0,2500);if(taps>=7&&!cur()&&S.month===month()){taps=0;S.month='';keep();gift();mito('love','Ладно, уговорил','Держи ещё одну. Только никому.')}};
$('out').onclick=leave;
$('reel').onclick=$('win').onclick=shop;

/* ---------- полка ---------- */
const meta=t=>{const c=of(t),v=c.filter(x=>x.kind==='video').length,p=c.length-v,sec=c.reduce((a,x)=>a+x.sec,0);return{c,v,p,sec}};
const facts=t=>{const m=meta(t),a=day(m.c[0]?.at||t.born),b=day(t.done||Date.now());return['Снято: '+(a===b?a:a+' – '+b),[m.v&&word(m.v,'сцена','сцены','сцен'),m.p&&word(m.p,'фото','фото','фото'),hms(m.sec).replace(/^0:/,'')].filter(Boolean).join(', '),`Плёнка «${TAPES[t.look].name}»`]};
const art=t=>({look:t.look,title:t.title,fmt:t.fmt,mito:face2.hi.naturalWidth?face2.hi:null});
const room=()=>{
  if(mr)return;document.body.classList.add('home');
  const list=tapes.filter(t=>t.done).sort((a,b)=>a.done-b.done);
  $('cnt').textContent=list.length?word(list.length,'кассета','кассеты','кассет'):'';
  const el=list.map(t=>{const b=document.createElement('button');b.setAttribute('aria-label','Кассета '+t.title);b.append(Art.spine(art(t)));b.onclick=()=>{buzz('light');hold(t)};return b});
  const i=new Image();i.src='mito/'+(list.length?'cool':'huh')+'.webp';i.alt='';
  if(!list.length){const p=document.createElement('p');p.textContent='Пока пусто. Отснятые кассеты встанут сюда, и их можно будет покрутить в руках и пересмотреть.';el.push(p)}
  $('rows').replaceChildren(...el,i);
};
$('roomx').onclick=()=>{document.body.classList.remove('home');if(!document.body.classList.contains('shop')&&!cur())shop()};

/* ---------- коробка в руках: крутится пальцем, с инерцией и светом ---------- */
let held=null,rx=-8,ry=90,vx=0,vy=0,goal=null,spin=0,grab=null,digi=null;
const side=(c,e)=>document.querySelector('#cube .'+c).replaceChildren(e);
const picOf=async t=>{if(t.cover&&!t.pic)try{const i=new Image();i.src=typeof t.cover==='string'?t.cover:URL.createObjectURL(t.cover);await i.decode();t.pic=i}catch{}};
const wrap=async(t)=>{
  const o=art(t);await picOf(t);
  const th=await Promise.all(meta(t).c.slice(0,6).map(c=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=c.thumb})));
  side('fa',Art.front(t.look,{title:t.title,img:t.pic}));side('fl',Art.spine(o));side('fr',Art.side(t.look));side('ft',Art.cap(t.look));side('fu',Art.cap(t.look));
  const d=new Date(t.born);side('fb',Art.back({...o,thumbs:th.filter(Boolean),facts:facts(t),code:`4 ${String(d.getFullYear()).slice(2)}${pad(d.getMonth()+1)}${pad(d.getDate())} ${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`}));
};
const hold=async(t,msg)=>{
  held=t;digi=null;$('ct').textContent=t.title;$('info').textContent=msg||facts(t)[1];$('bar').hidden=true;rx=-6;ry=92;vx=vy=0;goal=-24;spin=0;
  await wrap(t);$('case').classList.add('open');grid();requestAnimationFrame(turn);
};
const turn=()=>{
  if(!$('case').classList.contains('open'))return;requestAnimationFrame(turn);
  if(goal!==null&&!grab){ry+=(goal-ry)*.085;rx+=(-7-rx)*.08;if(Math.abs(goal-ry)<.2)goal=null}
  else if(!grab){ry+=vy+spin;rx=Math.max(-80,Math.min(80,rx+vx));vy*=.95;vx*=.93;if(Math.abs(vx)<.05)rx+=(-7-rx)*.01}
  $('cube').style.transform=`rotateX(${rx}deg) rotateY(${ry}deg)`;
  const a=rx*Math.PI/180,b=ry*Math.PI/180,H=$('cube').offsetHeight,half={fa:H*.0783,fb:H*.0783,fl:H*.3012,fr:H*.3012,ft:H/2,fu:H/2};
  for(const[c,x,y,z]of[['fa',0,0,1],['fb',0,0,-1],['fl',-1,0,0],['fr',1,0,0],['ft',0,-1,0],['fu',0,1,0]]){
    const X=x*Math.cos(b)+z*Math.sin(b),Z0=-x*Math.sin(b)+z*Math.cos(b),Y=y*Math.cos(a)-Z0*Math.sin(a),Z=y*Math.sin(a)+Z0*Math.cos(a);
    const l=X*-.38+Y*-.5+Z*.78,e=document.querySelector('#cube .'+c).style;e.visibility=Z*1000>half[c]?'visible':'hidden';e.setProperty('--k',Math.max(0,Math.min(.6,.56-l*.72)).toFixed(3));e.setProperty('--g',(50+X*120+Y*40).toFixed(1)+'%');
  }
};
{const h=$('hand');
h.onpointerdown=e=>{grab={x:e.clientX,y:e.clientY,m:0};goal=null;vx=vy=0;try{h.setPointerCapture(e.pointerId)}catch{}};
h.onpointermove=e=>{if(!grab)return;const dx=e.clientX-grab.x,dy=e.clientY-grab.y;grab.x=e.clientX;grab.y=e.clientY;grab.m+=Math.abs(dx)+Math.abs(dy);vy=dx*.55;vx=-dy*.45;ry+=vy;rx=Math.max(-80,Math.min(80,rx+vx))};
h.onpointerup=h.onpointercancel=()=>{if(!grab)return;if(grab.m<6){goal=Math.round((ry+24)/180)*180+156;vy=0}grab=null};}
const grid=()=>{
  const t=held,b=(x,fn,c)=>{const e=document.createElement('button');e.textContent=x;if(c)e.className=c;if(fn)e.onclick=()=>{buzz('light');fn(e)};return e},has=meta(t).c.length;
  if(digi)return $('grid').replaceChildren(b(`Сохранить на телефон, ${(digi.reduce((a,f)=>a+f.size,0)/1048576).toFixed(0)||1} МБ`,saveAll,'wide2'),b('Смотреть',()=>tv.open(t)),b('Готово',()=>{digi=null;dropDigi();$('info').textContent=facts(t)[1];grid()},'soft'));
  let armed=false;
  $('grid').replaceChildren(...(has?[b('Смотреть',()=>tv.open(t),'main'),b('Оцифровать',()=>digitize(t),'main')]:[]),b(t.cover?'Вернуть обложку':'Своя обложка',async()=>{if(t.cover){t.cover=t.pic=null;await saveTape(t);await wrap(t);goal=-24;grid()}else $('cover').click()},'soft'),
    b('Выбросить',async e=>{if(!armed){armed=true;e.textContent='Точно выбросить?';e.classList.add('arm');return}for(const c of of(t))await dropClip(c);clips=clips.filter(c=>c.tape!==t.id);tapes=tapes.filter(x=>x!==t);await io('tapes',s=>s.delete(t.id));$('casex').click()},'soft'));
};
$('casex').onclick=()=>{if(busyD)return;$('case').classList.remove('open');held=null;digi=null;dropDigi();document.querySelectorAll('#cube>div').forEach(d=>d.replaceChildren());room()};
$('cover').onchange=async e=>{const f=e.target.files[0],t=held;e.target.value='';if(!f||!t)return;
  try{const im=new Image(),u=URL.createObjectURL(f);im.src=u;await im.decode();const k=Math.min(1,1400/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=im.naturalWidth*k;c.height=im.naturalHeight*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
    t.cover=c.toDataURL('image/jpeg',.88);t.pic=null;await saveTape(t);await wrap(t);goal=-24+Math.round(ry/360)*360;grid();$('info').textContent='Обложка наклеена.'}
  catch{$('info').textContent='Эта картинка не открылась. Попробуй другую.'}};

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
  const name=fileName(t),out=[];let before=0;const huge=total*6.5e5>3e8;
  try{
    await dropDigi();
    if(vids.length){
      const M=await import('./lib/mediabunny.min.mjs');let o=null,key='',base=0;
      const close=async()=>{if(!o)return;await o.out.finalize();out.push(o.sink);o=null};
      for(const c of vids){
        const inp=new M.Input({source:new M.BlobSource(await blobOf(c)),formats:M.ALL_FORMATS});
        const v=await inp.getPrimaryVideoTrack(),a=await inp.getPrimaryAudioTrack();if(!v)continue;
        const vc=await v.getDecoderConfig(),acf=a&&await a.getDecoderConfig(),k=[vc.codec,hex(vc.description),acf?.codec,hex(acf?.description)].join();
        if(!o||k!==key||base>3600){await close();key=k;base=0;const s=sink(out.length,huge);o={sink:s,out:new M.Output({format:new M.Mp4OutputFormat({fastStart:false}),target:new M.StreamTarget(s.stream,{chunked:true,chunkSize:8*2**20})}),v:new M.EncodedVideoPacketSource(await v.getCodec())};o.out.addVideoTrack(o.v);if(a){o.a=new M.EncodedAudioPacketSource(await a.getCodec());o.out.addAudioTrack(o.a)}await o.out.start()}
        const vi=new M.EncodedPacketSink(v).packets(),ai=a?new M.EncodedPacketSink(a).packets():null;
        let vp=(await vi.next()).value,ap=ai&&(await ai.next()).value,start=Math.min(vp?.timestamp??0,ap?.timestamp??1e9),last=base,nV=0,nA=0;
        while(vp||ap){
          const isV=vp&&(!ap||vp.timestamp<=ap.timestamp),p=isV?vp:ap,ts=base+p.timestamp-start;
          if(isV){await o.v.add(p.clone({timestamp:ts}),nV++?undefined:{decoderConfig:vc});vp=(await vi.next()).value}
          else{if(o.a)await o.a.add(p.clone({timestamp:ts}),nA++?undefined:{decoderConfig:acf});ap=(await ai.next()).value}
          last=Math.max(last,ts+(p.duration||.04));if((nV+nA)%200===0){prog(before+ts-base);await new Promise(r=>setTimeout(r))}
        }
        before+=c.sec;base=last;prog(before);inp.dispose?.();
      }
      await close();
    }
    digi=out.map((s,i)=>s.file(name+(out.length>1?'-часть-'+(i+1):'')+'.mp4'));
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
let dl=null;try{window.claude?.use?.('downloads').then(d=>dl=d).catch(()=>{})}catch{}
const saveAll=async()=>{
  const files=digi,i=$('info');let can=false;try{can=!!navigator.canShare?.({files})}catch{}
  if(can)try{await navigator.share({files});i.textContent='Сохранено. Кассета остаётся на полке.';return}catch(e){if(e.name==='AbortError')return}
  if(window.claude){if(!dl){i.textContent='Здесь сохранить нельзя.';return}try{for(const f of files)await dl.save({filename:f.name,data:f});i.textContent='Сохранено.'}catch{i.textContent='Не сохранилось, нажми ещё раз.'}return}
  for(const f of files){const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);await new Promise(r=>setTimeout(r,350))}
  i.textContent=tg?'Нет файла? Значит, Телеграм не пустил.':'Сохранено. Кассета остаётся на полке.';
};

/* ---------- телевизор с видиком ----------
   Сцены идут подряд, как на ленте. По ленте нельзя прыгнуть, её можно только перемотать:
   палец на шкале или на кнопке крутит плёнку туда, а на экране бежит картинка с полосами. */
const tv=(()=>{
  const v=$('vid'),im=$('pic'),fx=$('fx'),c2=fx.getContext('2d'),seek=$('seek');
  let list=[],off=[],total=0,i=0,on=false,pt=0,pl=0,u='',name='',turnN=0,busy=false,wind=null,w=0,drag=false,lastSeek=0,settle=0,tickT=0,osdT=0,ang=0,phase=0,fin=false;
  const PLAY='M7 4v16l13-8z',PAUSE='M6 5h4v14H6zM14 5h4v14h-4z';
  const ph=()=>list[i]?.kind==='photo';
  const show=(t,ms=1500)=>{$('vo').textContent=t;osdT=ms?performance.now()+ms:0};
  const icon=()=>{const p=on&&!wind;$('ppi').setAttribute('d',p?PAUSE:PLAY);$('pp').setAttribute('aria-label',p?'Пауза':'Играть');$('rw').classList.toggle('on',wind?.dir<0);$('ff').classList.toggle('on',wind?.dir>0)};
  const pos=()=>wind?w:Math.min(total,off[i]+Math.min(list[i].sec,ph()?pt:v.currentTime||0));
  const at=p=>{let n=0;while(n<off.length-1&&off[n+1]<=p)n++;return n};
  const fail=t=>{$('vt').textContent=`Сцена ${i+1} не открылась: ${t}`;on=false;wind=null;icon()};
  const load=async(n,from=0)=>{
    i=n;const me=++turnN,c=list[n];busy=true;pt=from;let b;
    try{b=await blobOf(c)}catch(e){if(me===turnN){busy=false;fail(e.message)}return}
    if(me!==turnN||!$('tv').classList.contains('open'))return;
    if(u)URL.revokeObjectURL(u);u=URL.createObjectURL(b);const p=c.kind==='photo';im.hidden=!p;v.hidden=p;
    if(p){v.pause();im.src=u;busy=false;return}
    await new Promise(r=>{const done=()=>{v.removeEventListener('loadeddata',done);r()};v.addEventListener('loadeddata',done);setTimeout(done,2500);v.src=u;v.load();if(from)v.addEventListener('loadedmetadata',()=>{try{v.currentTime=from}catch{}},{once:true});if(on&&!wind)v.play().catch(()=>{})});
    if(me===turnN)busy=false;
  };
  const run=()=>{if(ph())return;v.play().catch(e=>{if(e.name==='NotAllowedError'){on=false;icon()}})};
  /* перемотка: разгоняется, как настоящая, и притормаживает у цели */
  const start=(dir,target=null)=>{
    if(!list.length)return;
    if(wind){wind.target=target;if(wind.dir!==dir){wind.dir=dir;wind.sp=3}}
    else{w=fin?total:pos();fin=false;v.pause();wind={dir,target,sp:3};buzz('rigid')}
    icon();
  };
  const stop=()=>{
    if(!wind)return;const p=w,n=at(p),end=p>=total-.05;wind=null;settle=performance.now()+260;buzz('rigid');
    fin=end;if(end)on=false;
    if(n!==i||busy)load(n,p-off[n]);else if(ph())pt=p-off[i];else try{v.currentTime=p-off[i]}catch{}
    if(on){run();show('PLAY')}else show(end?'END':'PAUSE');icon();
  };
  const draw=(sp,dir)=>{
    const W=fx.width,H=fx.height,src=ph()?im:v,ok=ph()?im.complete&&im.naturalWidth:v.readyState>=2&&v.videoWidth,k=Math.min(1,sp/14);
    c2.globalAlpha=1;
    if(ok&&!busy){const sw=src.videoWidth||src.naturalWidth,sh=src.videoHeight||src.naturalHeight,q=Math.min(W/sw,H/sh),dw=sw*q,dh=sh*q,jx=(Math.random()-.5)*3*k,jy=(Math.random()-.5)*7*k;c2.fillStyle='#000';c2.fillRect(0,0,W,H);try{c2.drawImage(src,(W-dw)/2+jx,(H-dh)/2+jy,dw,dh)}catch{}}
    c2.globalCompositeOperation='saturation';c2.globalAlpha=.35+.45*k;c2.fillStyle='#777';c2.fillRect(0,0,W,H);c2.globalCompositeOperation='source-over';c2.globalAlpha=1;
    const n=2+Math.round(k*3),bh=H*(.05+.035*k);
    for(let b=0;b<n;b++){
      const y0=(((b/n+phase)%1)+1)%1*(H+bh)-bh;
      for(let y=0;y<bh;y+=3){const e=Math.sin(Math.PI*y/bh),dx=dir*(10+70*e*Math.random());try{c2.drawImage(fx,0,Math.max(0,y0+y),W,3,dx,y0+y,W,3)}catch{}
        for(let q=0;q<5;q++){c2.fillStyle=Math.random()<.62?`rgba(240,240,245,${.25+.6*e*Math.random()})`:`rgba(0,0,0,${.5*e})`;c2.fillRect(Math.random()*W,y0+y,20+Math.random()*120,2)}}
    }
    if(busy)for(let q=0;q<260;q++){const g=Math.random()*210|0;c2.fillStyle=`rgb(${g},${g},${g})`;c2.fillRect(Math.random()*W,Math.random()*H,10+Math.random()*50,2)}
  };
  const loop2=t=>{
    if(!$('tv').classList.contains('open'))return;requestAnimationFrame(loop2);
    const dt=Math.min(.1,(t-pl)/1000);pl=t;
    if(wind){
      const far=wind.target===null?1e9:Math.abs(wind.target-w),top=wind.target===null?Math.min(26,6+total/20):Math.min(60,6+total/12,3+far*.9);
      wind.sp=Math.min(top,wind.sp+dt*(5+wind.sp*.7));
      w=Math.max(0,Math.min(total,w+wind.dir*wind.sp*dt));phase+=wind.dir*dt*(.25+wind.sp*.018);
      const hit=wind.target!==null&&(wind.dir>0?w>=wind.target:w<=wind.target);
      if(hit)w=wind.target;
      const n=at(w);
      if(n!==i&&!busy)load(n,w-off[n]);
      else if(n===i&&!busy){if(ph())pt=w-off[i];else if(!v.seeking&&t-lastSeek>60){lastSeek=t;const q=w-off[i];try{v.fastSeek&&wind.sp>10?v.fastSeek(q):v.currentTime=q}catch{}}}
      fx.hidden=false;draw(wind.sp,wind.dir);show((wind.dir>0?'FF ':'REW ')+'x'+Math.round(wind.sp),0);
      /* дрожь катушек: чем быстрее крутится, тем чаще щелчки */
      if(t-tickT>Math.max(42,120-wind.sp*4)){tickT=t;if(tg?.HapticFeedback)try{tg.HapticFeedback.selectionChanged()}catch{}else navigator.vibrate?.(7)}
      if(hit||w<=0&&wind.dir<0||w>=total&&wind.dir>0)stop();
    }else{
      if(on&&ph()&&!busy){pt+=dt;if(pt>=list[i].sec)next()}
      if(performance.now()<settle||busy){fx.hidden=false;draw(4,1)}else fx.hidden=true;
      if(osdT&&performance.now()>osdT){$('vo').textContent='';osdT=0}
    }
    const p=pos();$('pos').textContent=hms(p);if(!drag)seek.value=p/total*1000;
    ang+=dt*(wind?wind.dir*(160+wind.sp*70):on?70:0);const q=total?p/total:0;
    for(const[a,b]of[['ta',1-q],['tb',q]]){$(a).setAttribute('r',Math.sqrt(430+b*1500));$(a).nextElementSibling.setAttribute('transform',`rotate(${-ang} 50 50)`)}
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
  const aim=()=>{const g=seek.value/1000*total;if(Math.abs(g-pos())<.15)return;start(g>pos()?1:-1,g)};
  seek.oninput=()=>{drag=true;aim()};seek.onchange=()=>{aim();drag=false};
  $('tvx').onclick=()=>{on=false;wind=null;turnN++;busy=false;v.pause();if(u)URL.revokeObjectURL(u);u='';v.removeAttribute('src');v.load();$('tv').classList.remove('open')};
  return{pause(){if($('tv').classList.contains('open')&&(on||wind)){if(wind)stop();on=false;v.pause();icon()}},open(t){
    list=of(t);if(!list.length)return;name=t.title;total=0;off=list.map(c=>{const o=total;total+=c.sec;return o});
    $('vt').textContent=name;const tall=t.fmt==='3:4';$('tube').style.aspectRatio=tall?'3/4':'4/3';fx.width=tall?360:480;fx.height=tall?480:360;c2.fillRect(0,0,480,480);
    $('tv').classList.add('open');on=true;wind=null;fin=false;icon();show('PLAY');
    /* айфону нужно касание, чтобы потом играть самому: будим плеер прямо здесь */
    v.play().catch(()=>{});load(0).then(()=>{if(on&&!wind&&!ph()&&v.paused)run()});pl=performance.now();requestAnimationFrame(loop2)}};
})();

/* ---------- свернули: камера и микрофон выключаются совсем, вернулись: включаются сами ---------- */
let asleep=false,back=false;
const sleep=()=>{
  if(asleep)return;asleep=true;const mrLast=!!mr;recStop();tv.pause();
  if(src.kind==='cam'||busy){back=true;src={kind:'demo'}}
  stopCam();micS?.getTracks().forEach(t=>t.stop());micS=null;micN?.disconnect();micN=null;feed.srcObject=null;
  lampOn=false;$('lamp').classList.remove('on');zHold=0;const old=ac;ac=null;A=null;setTimeout(()=>old?.close().catch(()=>{}),mrLast?400:0);
};
const awake=async()=>{
  if(document.hidden||!asleep)return;asleep=false;
  if(document.body.classList.contains('shop')&&state==='wait'&&S.month!==month())shop();
  if(back){back=false;while(busy)await new Promise(r=>setTimeout(r,80));if(!asleep)await startCam();if(document.body.classList.contains('shop')&&!asleep)$('out').hidden=!(src.kind==='cam'&&cur())}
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
    go(()=>tg.ready());go(()=>tg.expand());
    go(()=>{tg.setHeaderColor('#48484b');tg.setBackgroundColor('#2c2c2f')});
    if(has('7.7'))go(()=>tg.disableVerticalSwipes()); /* чтобы приближение пальцем не закрывало камеру */
    if(has('8.0')){
      go(()=>{tg.onEvent('deactivated',sleep);tg.onEvent('activated',awake)}); /* свёрнуто внутри самого Телеграма */
      if(/ios|android/.test(tg.platform))go(()=>tg.requestFullscreen());
      $('home').hidden=false;$('home').onclick=()=>go(()=>tg.addToHomeScreen());
    }
  };
  document.head.append(j);
}


/* ---------- старт ---------- */
note();wv();
if(!gl)say('Видеоускорение выключено, эффект плёнки не заработает.',0);
else{initGL();size(S.fmt);requestAnimationFrame(loop)}
(async()=>{
  const[a,b,c]=await Promise.all([io('tapes',s=>s.getAll(),'readonly'),io('clips',s=>s.getAll(),'readonly'),io('parts',s=>s.getAllKeys(),'readonly')]);
  tapes=Array.isArray(a)?a:[];clips=Array.isArray(b)?b:[];dropDigi();
  /* сцена, которую оборвало посреди записи: куски есть, а записи о ней нет */
  const have=new Set(clips.map(x=>String(x.id))),lost={};(Array.isArray(c)?c:[]).forEach(k=>{const[id,i]=[k.slice(0,k.lastIndexOf('-')),+k.slice(k.lastIndexOf('-')+1)];if(id!=='dig'&&!id.startsWith('dig-')&&!have.has(id))(lost[id]??=[]).push(i)});
  for(const id in lost){
    const n=Math.max(...lost[id])+1,p=await io('parts',s=>s.get(partId(id,n-1)),'readonly'),m=p?.clip,t=m&&tapes.find(x=>x.id===m.tape);if(!t||lost[id].length!==n){if(!m)await io('parts',s=>s.delete(range(id)));continue}
    const k={...m,n};
    if(p.blob){const l=[];for(let i=0;i<n;i++)l.push((await io('parts',s=>s.get(partId(id,i)),'readonly')).blob);try{k.n=await toParts(k,new Blob([await new Blob(l).arrayBuffer()]))}catch{continue}}
    await putClip(k);clips.push(k);t.used=Math.min(LEN,t.used+k.sec*RATE[k.mode]);await saveTape(t);
  }
  /* записи из первой версии, где кассет ещё не было */
  const old=clips.filter(x=>!x.tape);
  if(old.length){const t={id:'old',look:TAPES[S.tape]?S.tape:'home',title:'Первые записи',fmt:'4:3',born:Math.floor(Math.min(...old.map(x=>x.id))),used:LEN,done:Date.now(),cover:null};if(!tapes.some(x=>x.id==='old')){tapes.push(t);await saveTape(t)}for(const x of old){x.tape='old';x.at=Math.floor(x.id);x.sec=x.sec||SHOT}}
  for(const t of tapes)await picOf(t);
  const full=cur();if(full&&LEN-full.used<1){full.done=Date.now();S.cur='';keep();await saveTape(full)}
  await Art.fonts();shop();
  /* старые сцены лежат файлами: перекладываем в байты, пока читаются */
  for(const x of clips)if(x.blob&&!x.n)try{const b=new Blob([await x.blob.arrayBuffer()],{type:x.blob.type});if(!b.size)continue;const n=await toParts(x,b);if(n){x.type=b.type||'video/mp4';x.n=n;const{blob,...o}=x;if(await putClip(o))delete x.blob;else x.n=0}}catch{}
})();
}
