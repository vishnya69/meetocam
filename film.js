/* Фотоплёнки и проявка. Film.stocks: какие бывают плёнки, Film.develop(картинка, сведения о кадре): готовый снимок.
   Цвет, зерно, ореолы и засветы считает видеокарта, дату и пылинки дорисовываем сверху. */
window.Film=(()=>{
const stocks={
sun:{name:'Солнце',iso:200,mood:'cool',say:'ISO 200. Тёплая, как июль, и любит жёлтые засветы.',ev:1.02,con:.5,sat:1.14,sh:[.07,.035,.02],hi:[1,.975,.86],wb:[1.1,1,.84],gr:.42,hal:.35,leak:.82,lc:[1,.74,.2],dust:3,line:['#e5402f','#ff9d1f','#ffd34d']},
field:{name:'Дача',iso:100,mood:'love',say:'ISO 100. Мелкое зерно и нежный цвет. Нужен дневной свет.',ev:.9,con:.28,sat:.96,sh:[.045,.06,.05],hi:[.985,.985,.94],wb:[1.02,1.02,.95],gr:.24,hal:.15,leak:.2,lc:[1,.6,.25],dust:1,line:['#3f8f4a','#f5e9b8','#3f9be0']},
neon:{name:'Неон',iso:800,mood:'dizzy',say:'ISO 800. Для вечеринок: огни горят красными ореолами.',ev:1.22,con:.6,sat:1.22,sh:[.02,.045,.085],hi:[1,.95,.95],wb:[.95,1,1.14],gr:.8,hal:1,leak:.34,lc:[1,.25,.3],dust:2,line:['#ff2f9a','#22d3ee','#7a3cff']},
late:{name:'Просрочка',iso:400,mood:'laugh',say:'ISO 400. Годна до 1996-го. Засвечена почти вся, зато какая!',ev:1.1,con:.12,sat:.72,sh:[.15,.085,.12],hi:[.97,.93,.8],wb:[1.07,.97,.93],gr:.95,hal:.4,leak:1,lc:[1,.58,.14],dust:9,line:['#b5563c','#e8c27a','#7d8f6a']},
silver:{name:'Серебро',iso:400,mood:'wink',say:'ISO 400, чёрно-белая. Строгая, с мягким серым.',bw:[.34,.5,.16],ev:1.05,con:.55,sat:0,sh:[.035,.035,.04],hi:[.97,.965,.95],wb:[1,1,1],gr:.62,hal:.3,leak:.16,lc:[1,1,.96],dust:3,line:['#1b1a1d','#b9b7b0','#1b1a1d']},
coal:{name:'Уголь',iso:3200,mood:'shock',say:'ISO 3200, чёрно-белая. Снимает почти в темноте, зерно как крупа.',bw:[.42,.44,.14],ev:1.5,con:.95,sat:0,sh:[.015,.015,.015],hi:[.95,.95,.94],wb:[1,1,1],gr:1.5,hal:.55,leak:.08,lc:[1,1,1],dust:4,line:['#1b1a1d','#e5402f','#1b1a1d']}};
const rnd=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const VS='attribute vec2 a;varying vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;varying vec2 uv;
uniform sampler2D im,bl;uniform vec2 R;uniform vec3 sh,hi,wb,lc,bw;uniform float seed,ev,con,sat,gr,hal,flash,mono,first;
uniform vec4 L0,L1,L2;uniform vec4 M0;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+19.)*.15;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
/* засвет от края: угол, где вдоль края, ширина, сила */
float leak(vec4 l){
  vec2 d=vec2(cos(l.x),sin(l.x)),p=(uv-.5)*vec2(R.x/R.y,1.);
  float reach=.5*(abs(d.x)*R.x/R.y+abs(d.y));
  float a=dot(p,vec2(-d.y,d.x)),e=reach-dot(p,d);
  e+=(fbm(vec2(a*2.6+seed,e*1.3+l.y*9.))-.5)*.3*(.25+l.z);
  return l.w*exp(-pow(max(e,0.)/l.z,1.25))*(.35+.65*exp(-pow((a-l.y)/.42,2.)));
}
vec3 fire(float i,vec3 c){return c*vec3(i*1.7,pow(i,1.25)*1.5,pow(i,1.9)*1.25)+vec3(1.,.93,.72)*pow(i,4.)*.9;}
void main(){
  vec2 c0=uv-.5;float r2=dot(c0,c0);
  /* старое стекло: к краям мягче, цвета чуть расходятся */
  vec2 px=1./R;float s=(.55+2.6*r2)*R.y/1100.;vec2 ca=c0*r2*.0075;
  vec3 a=vec3(0.);
  for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):i==1?vec2(s,0.):i==2?vec2(-s,0.):i==3?vec2(0.,s):vec2(0.,-s);float k=i==0?.36:.16;
    a+=k*vec3(texture2D(im,uv+o*px+ca).r,texture2D(im,uv+o*px).g,texture2D(im,uv+o*px-ca).b);}
  vec3 c=lin(a)*ev*wb;
  /* вспышка: середина ярче, углы проваливаются */
  float f=1.-smoothstep(.02,.42,r2*1.35);
  c*=mix(vec3(1.),vec3(.5+1.05*f,.5+1.03*f,.5+1.0*f),flash);
  /* ореол вокруг ярких мест */
  vec3 g=vec3(0.);
  for(int i=0;i<16;i++){float t=float(i)*2.39996,q=sqrt((float(i)+.5)/16.)*.05;vec3 b=texture2D(bl,uv+vec2(cos(t)*q*R.y/R.x,sin(t)*q)).rgb;g+=smoothstep(vec3(.72),vec3(1.),b);}
  g/=16.;c+=hal*mix(vec3(.62,.15,.045),vec3(.3),mono)*g*1.25;
  /* засветы: свет, попавший на плёнку мимо объектива */
  float l=leak(L0)+leak(L1)+leak(L2);
  float st=(uv.x-M0.x)+(fbm(vec2(uv.y*2.2+seed*1.7,3.))-.5)*.06;
  l+=M0.z*exp(-pow(st/M0.y,2.))*(.55+.45*fbm(vec2(uv.y*1.7,seed)));
  /* первый кадр: край плёнки засвечен, пока её заряжали */
  float b=uv.x-(.3+(fbm(vec2(uv.y*3.1,seed))-.5)*.2);
  l+=first*(1.35*(1.-smoothstep(-.04,.05,b))+.75*exp(-max(b,0.)*7.));
  c+=fire(min(l,1.45),lc)*(1.-.35*c);
  /* проявка: плавный завал в светах, подкрашенные тени и света */
  c=1.-exp(-c*1.55);c=pow(c/(1.-exp(-1.55*1.12)),vec3(1./2.2));c=min(c,1.);
  c=mix(c,c*c*(3.-2.*c),con);
  float y=dot(c,mono>.5?bw:vec3(.299,.587,.114));
  c=mix(vec3(y),c,sat);
  c=sh+c*(hi-sh);
  c*=1.-r2*.62;
  /* зерно: крупнее у чувствительных плёнок, заметнее в серых местах */
  float z=R.y/1150.*(.95+.55*gr);vec2 gp=uv*R/z;
  vec3 n=vec3(vn(gp+seed*13.)+vn(gp*2.03+seed*29.+31.),vn(gp+seed*17.+77.)+vn(gp*2.03+seed*31.+5.),vn(gp*.9+seed*19.+131.)+vn(gp*1.9+seed*37.+63.))-1.;
  n=mix(n,vec3(n.r),mono>.5?1.:.55);
  float yy=dot(c,vec3(.333));
  c+=n*gr*.15*(.25+.75*sqrt(max(4.*yy*(1.-yy),0.)));
  gl_FragColor=vec4(c,1.);
}`;
let gl,prog,loc={},cv;
const boot=()=>{
  cv=document.createElement('canvas');gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});if(!gl)throw Error('нет видеоускорения');
  prog=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(prog,o)}
  gl.linkProgram(prog);gl.useProgram(prog);loc={};
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  for(const u of[0,1]){gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const[x,y]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,x,y)}
};
const set=(n,v)=>{const l=loc[n]??=gl.getUniformLocation(prog,n);if(!Array.isArray(v))gl.uniform1f(l,v);else gl['uniform'+v.length+'f'](l,...v)};
/* цифры даты: семь палочек, как на задней крышке фотоаппарата */
const SEG={0:119,1:36,2:93,3:109,4:46,5:107,6:123,7:37,8:127,9:111};
const stamp=(c,w,h,text)=>{
  const s=Math.min(w,h)*.034,x1=w-Math.min(w,h)*.06,y=h-Math.min(w,h)*.06-s*1.9;let x=x1-text.length*s*1.35;
  c.save();c.lineCap='round';c.lineWidth=s*.2;c.shadowColor='#ff4a10';c.shadowBlur=s*.7;c.strokeStyle='#ffa347';c.globalAlpha=.92;
  for(const ch of text){
    const p=(a,b,d,e)=>{c.beginPath();c.moveTo(x+a*s,y+b*s);c.lineTo(x+d*s,y+e*s);c.stroke()},m=SEG[ch];
    if(ch==="'")p(.55,0,.45,.35);
    if(m!==undefined){if(m&1)p(.12,0,.88,0);if(m&2)p(0,.1,0,.85);if(m&4)p(1,.1,1,.85);if(m&8)p(.12,.95,.88,.95);if(m&16)p(0,1.05,0,1.8);if(m&32)p(1,1.05,1,1.8);if(m&64)p(.12,1.9,.88,1.9)}
    x+=s*1.35}
  c.restore();
};
const dust=(c,w,h,n,R,k)=>{
  c.save();c.scale(k,k);w/=k;h/=k;
  for(let i=0;i<n*3;i++){c.globalAlpha=.25+R()*.5;c.fillStyle='#fffdf5';c.beginPath();c.arc(R()*w,R()*h,.5+R()*R()*2.2,0,7);c.fill()}
  for(let i=0;i<n/2;i++)if(R()<.6){const x=R()*w,y=R()*h,a=R()*7,l=12+R()*50;c.globalAlpha=.35+R()*.3;c.strokeStyle='#fffdf5';c.lineWidth=.8+R();c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*l+R()*14,y+Math.sin(a)*l,x+Math.cos(a+.9)*l,y+Math.sin(a+.9)*l);c.stroke()}
  c.restore();
};
const develop=(img,o)=>{
  if(!gl||gl.isContextLost())boot();
  const q=stocks[o.look]||stocks.sun,w=img.width||img.naturalWidth,h=img.height||img.naturalHeight,R=rnd(o.seed);cv.width=w;cv.height=h;
  gl.viewport(0,0,w,h);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.activeTexture(gl.TEXTURE0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  const s=document.createElement('canvas');s.width=Math.round(w/16);s.height=Math.round(h/16);const g=s.getContext('2d');g.imageSmoothingQuality='high';
  {const m=document.createElement('canvas');m.width=w>>2;m.height=h>>2;m.getContext('2d').drawImage(img,0,0,m.width,m.height);g.drawImage(m,0,0,s.width,s.height)}
  gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s);
  gl.uniform1i(gl.getUniformLocation(prog,'im'),0);gl.uniform1i(gl.getUniformLocation(prog,'bl'),1);
  /* где и как сильно засвечен именно этот кадр */
  const one=k=>R()<q.leak*k?[[0,Math.PI,Math.PI/2,-Math.PI/2][R()*4|0]+(R()-.5)*.7,(R()-.5)*.9,.09+R()*R()*.36,(.85+R()*.85)*(.6+.4*q.leak)]:[0,0,.1,0];
  const set3=[one(.85),one(.5),one(.28)],M=R()<q.leak*.38?[R(),.03+R()*.12,.35+R()*.5,0]:[0,.1,0,0];
  const v={R:[w,h],sh:q.sh,hi:q.hi,wb:q.wb,lc:q.lc,bw:q.bw||[.3,.59,.11],seed:(o.seed%977)/7,ev:q.ev,con:q.con,sat:q.sat,gr:q.gr,hal:q.hal,flash:o.flash||0,mono:q.bw?1:0,first:o.no===1?1:0,L0:set3[0],L1:set3[1],L2:set3[2],M0:M};
  for(const n in v)set(n,v[n]);
  gl.drawArrays(gl.TRIANGLES,0,3);
  const e=document.createElement('canvas');e.width=w;e.height=h;const c=e.getContext('2d');c.drawImage(cv,0,0);
  dust(c,w,h,q.dust,R,Math.max(w,h)/1500);
  if(o.date&&o.date!=='off'){const d=new Date(o.at),p=n=>String(n).padStart(2,' ');stamp(c,w,h,`'${String(o.date==='1996'?1996:d.getFullYear()).slice(2)} ${p(d.getMonth()+1)} ${p(d.getDate())}`)}
  return e;
};
/* после проявки видеокарту отпускаем, чтобы не держать лишнюю память */
const free=()=>{gl?.getExtension('WEBGL_lose_context')?.loseContext();gl=null;cv=null};
return{stocks,develop,free,SIZE:36};
})();
