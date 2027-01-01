/* Фотоплёнки и проявка. Film.stocks: какие бывают плёнки, Film.develop(картинка, сведения о кадре): готовый снимок.
   Цвет, зерно, ореолы и засветы считает видеокарта, дату и пылинки дорисовываем сверху. */
window.Film=(()=>{
/* g: контраст каждого слоя, mid: где слой держит серое, hi и lo: самое светлое и самое тёмное на отпечатке,
   wb: к какому свету плёнка привыкла, dye: густота красителей, mix: как слои влияют друг на друга, up: насколько плёнка вытягивает темноту */
const stocks={
sun:{name:'Солнце',iso:200,mood:'cool',say:'ISO 200. Тёплая, как июль: кожа персиковая, зелень в желтизну.',g:[1.34,1.3,1.24],mid:[.2,.18,.158],hi:[.93,.9,.81],lo:[.0075,.006,.006],wb:[1.05,1,.9],dye:.22,mix:[.02,.1,.06],up:1.35,gr:.5,hal:.5,leak:.13,fog:0,dust:2,line:['#e5402f','#ff9d1f','#ffd34d']},
field:{name:'Дача',iso:100,mood:'love',say:'ISO 100. Мелкое зерно и нежный цвет. Нужен дневной свет.',g:[1.14,1.13,1.13],mid:[.196,.19,.18],hi:[.92,.91,.86],lo:[.012,.0125,.012],wb:[1.01,1,.97],dye:.12,mix:[.03,.05,.05],up:1.2,gr:.3,hal:.25,leak:.05,fog:0,dust:1,line:['#3f8f4a','#f5e9b8','#3f9be0']},
neon:{name:'Неон',iso:800,mood:'dizzy',say:'ISO 800. Для вечеринок: тени в синеву, вокруг огней красный ореол.',g:[1.36,1.3,1.2],mid:[.172,.184,.196],hi:[.93,.91,.88],lo:[.006,.009,.0135],wb:[.96,1,1.1],dye:.34,mix:[.02,.02,.1],up:1.7,gr:.85,hal:1.5,leak:.07,fog:0,dust:2,line:['#ff2f9a','#22d3ee','#7a3cff']},
late:{name:'Просрочка',iso:400,mood:'laugh',say:'ISO 400. Годна до 1996-го: цвет выцвел, тени порозовели, край бывает засвечен.',g:[1.02,1.1,.98],mid:[.2,.178,.172],hi:[.86,.83,.71],lo:[.034,.021,.029],wb:[1.05,.99,.95],dye:.02,mix:[.08,.12,.1],up:1.45,gr:1.05,hal:.5,leak:.32,fog:.006,dust:7,line:['#b5563c','#e8c27a','#7d8f6a']},
silver:{name:'Серебро',iso:400,mood:'wink',say:'ISO 400, чёрно-белая. Строгая, с мягким серым.',bw:[.3,.55,.15],g:[1.38,1.38,1.38],mid:[.185,.183,.179],hi:[.91,.9,.87],lo:[.007,.0068,.0066],wb:[1,1,1],dye:0,mix:[0,0,0],up:1.5,gr:.75,hal:.25,leak:.04,fog:0,dust:2,line:['#1b1a1d','#b9b7b0','#1b1a1d']},
coal:{name:'Уголь',iso:3200,mood:'shock',say:'ISO 3200, чёрно-белая. Снимает почти в темноте, зерно как крупа.',bw:[.42,.44,.14],g:[1.72,1.72,1.72],mid:[.19,.189,.187],hi:[.9,.895,.88],lo:[.0045,.0045,.0045],wb:[1,1,1],dye:0,mix:[0,0,0],up:2.4,gr:1.7,hal:.4,leak:0,fog:0,dust:3,line:['#1b1a1d','#e5402f','#1b1a1d']}};
const rnd=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const VS='attribute vec2 a;varying vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;varying vec2 uv;
uniform sampler2D im,bl,gn;uniform vec2 R,go;uniform vec3 g,mid,hi,lo,wb,mixr,bw;uniform float seed,ev,dye,gr,gz,hal,flash,mono,first,fog;
uniform vec4 L0,L1;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+19.)*.15;}
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}
const vec3 Y=vec3(.2126,.7152,.0722);
/* засвет от края: сторона, где вдоль края, ширина, сила. Дальше пятой части кадра не заходит */
float leak(vec4 l){
  vec2 d=vec2(cos(l.x),sin(l.x)),p=(uv-.5)*vec2(R.x/R.y,1.);
  float reach=.5*(abs(d.x)*R.x/R.y+abs(d.y)),a=dot(p,vec2(-d.y,d.x)),e=(reach-dot(p,d))/min(1.,R.x/R.y);
  e+=(fbm(vec2(a*2.3+seed,l.y*9.))-.5)*l.z*.9;
  return l.w*exp(-pow(max(e,0.)/l.z,1.5))*exp(-pow((a-l.y)/.34,2.));
}
void main(){
  vec2 c0=uv-.5;float r2=dot(c0,c0);
  /* стекло: в середине резко, к углам чуть мягче */
  vec2 px=1./R;float s=(.5+1.5*r2)*max(R.x,R.y)/1800.;vec2 ca=c0*r2*.0028;
  vec3 a=vec3(0.);
  for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):i==1?vec2(s,0.):i==2?vec2(-s,0.):i==3?vec2(0.,s):vec2(0.,-s);float k=i==0?.44:.14;
    a+=k*lin(vec3(texture2D(im,uv+o*px+ca).r,texture2D(im,uv+o*px).g,texture2D(im,uv+o*px-ca).b));}
  /* телефон уже прижал света и добавил контраста: возвращаем свет таким, каким он падал на плёнку */
  float k=.5*dot(a,Y)+.5*max(a.r,max(a.g,a.b))+1e-5,e=k/(1.-.74*k);e=.18*pow(e/.18,.93);
  vec3 c=a*(e/k)*ev*wb;
  /* вспышка слабеет к краям */
  c*=1.-flash*smoothstep(.06,.5,r2)*.55;
  /* ореол: свет от ярких огней отражается от подложки и краснит вокруг */
  vec2 b=texture2D(bl,uv).rg;b*=b;
  c+=hal*mix(vec3(.5,.085,.012),vec3(.2),mono)*b.r+hal*mix(vec3(.16,.035,.01),vec3(.07),mono)*b.g;
  /* засвет у края и заправленный конец плёнки на первом кадре */
  float l=leak(L0)+leak(L1),q=uv.x-.05-(fbm(vec2(uv.y*3.,seed))-.5)*.07;
  l+=first*1.5*exp(-max(q,0.)*26.);
  c+=mix(vec3(1.5,.42,.05),vec3(.8),mono)*l+mix(vec3(.9,.75,.25),vec3(.7),mono)*l*l;
  c*=1.-r2*.5;
  c+=fog;
  if(mono>.5)c=vec3(dot(c,bw));
  /* слои чуть подсвечивают друг друга: чистых цифровых цветов на плёнке не бывает */
  float m=dot(c,vec3(.3,.5,.2));c+=(m-c)*mixr;
  /* негатив и отпечаток: плавная кривая, света не обрываются, а тают */
  vec3 k3=pow(mid,g)*(hi/.18-1.);
  vec3 x=pow(max(c,1e-5),g);x=lo+(hi-lo)*x/(x+k3);
  /* дальше всё в плотностях, как на бумаге: насыщенный цвет темнеет, а не светится */
  vec3 D=-log(x)/2.3026;float dm=dot(D,vec3(.3,.45,.25));
  D+=(D-dm)*dye;
  vec2 gp=uv*R/gz/512.+go;vec3 n=texture2D(gn,gp).rgb+texture2D(gn,gp*.47+.31).brg*.55-.775;
  n=mix(n,vec3(n.g),mono>.5?1.:.45);
  D+=n*gr*.34*sqrt(clamp(D,.02,1.1))*(1.-.45*smoothstep(.9,1.8,D));
  gl_FragColor=vec4(enc(pow(vec3(10.),-max(D,0.))),1.);
}`;
/* зерно: размытый шум с нормальным распределением, плитка 512, края сходятся */
let gnc=null;
const grain=()=>{
  if(gnc)return gnc;const n=512,d=new Uint8Array(n*n*4);
  for(let ch=0;ch<3;ch++){
    let a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=Math.random()+Math.random()+Math.random()-1.5;
    const o=new Float32Array(n*n),w=[.27,.46,.27];
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)v+=a[((y+j)&511)*n+((x+i)&511)]*w[j+1]*w[i+1];o[y*n+x]=v}
    for(let i=0;i<o.length;i++)d[i*4+ch]=Math.max(0,Math.min(255,128+o[i]*128*1.15));
  }
  for(let i=3;i<d.length;i+=4)d[i]=255;return gnc=d;
};
/* смотрим на кадр, как лаборант: насколько он тёмный и где в нём яркие огни */
const meter=(img,w,h)=>{
  const q=192/Math.max(w,h),W=Math.round(w*q),H=Math.round(h*q),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';
  {const m=document.createElement('canvas');m.width=w>>2;m.height=h>>2;const k=m.getContext('2d');k.imageSmoothingQuality='high';k.drawImage(img,0,0,m.width,m.height);g.drawImage(m,0,0,W,H)}
  const p=g.getImageData(0,0,W,H).data,n=W*H,L=new Float32Array(n),hot=new Float32Array(n);let sl=0,sw=0;
  const f=v=>{v/=255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4};
  for(let i=0;i<n;i++){const r=f(p[i*4]),G=f(p[i*4+1]),b=f(p[i*4+2]),y=.2126*r+.7152*G+.0722*b,x=(i%W)/W-.5,v=(i/W|0)/H-.5,k=1-1.1*(x*x+v*v);L[i]=y;sl+=Math.log(y+.004)*k;sw+=k;hot[i]=Math.max(0,(Math.max(r,G,b)-.8)/.2)}
  const s=Float32Array.from(L).sort();
  const pass=(a,r,dx,dy)=>{const b=new Float32Array(n);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let u=0;for(let j=-r;j<=r;j++)u+=a[Math.max(0,Math.min(H-1,y+j*dy))*W+Math.max(0,Math.min(W-1,x+j*dx))];b[y*W+x]=u/(2*r+1)}return b};
  const blur=(a,r)=>pass(pass(pass(pass(a,r,1,0),r,0,1),r,1,0),r,0,1);
  return{W,H,hot,blur,avg:Math.exp(sl/sw)-.004,p97:s[n*.97|0]};
};
let gl,prog,loc={},cv;
const boot=()=>{
  cv=document.createElement('canvas');gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});if(!gl)throw Error('нет видеоускорения');
  prog=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(prog,o)}
  gl.linkProgram(prog);gl.useProgram(prog);loc={};
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  for(const u of[0,1,2]){const e=u===2?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const[x,y]of[[gl.TEXTURE_WRAP_S,e],[gl.TEXTURE_WRAP_T,e],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,x,y)}
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,grain());['im','bl','gn'].forEach((n,i)=>gl.uniform1i(gl.getUniformLocation(prog,n),i));
};
const set=(n,v)=>{const l=loc[n]??=gl.getUniformLocation(prog,n);if(!Array.isArray(v))gl.uniform1f(l,v);else gl['uniform'+v.length+'f'](l,...v)};
/* цифры даты: семь палочек, как на задней крышке фотоаппарата */
const SEG={0:119,1:36,2:93,3:109,4:46,5:107,6:123,7:37,8:127,9:111};
const stamp=(c,w,h,text)=>{
  const s=Math.min(w,h)*.021,x1=w-Math.min(w,h)*.065,y=h-Math.min(w,h)*.06-s*1.9;let x=x1-text.length*s*1.35;
  c.save();c.lineCap='round';c.lineWidth=s*.24;c.shadowColor='#ff5a14';c.shadowBlur=s*.55;c.strokeStyle='#ff9a3d';c.globalAlpha=.9;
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
  for(let i=0;i<n/2;i++)if(R()<.22){const e=R()<.5,u=R()*.14,x=e?(R()<.5?u:1-u)*w:R()*w,y=e?R()*h:(R()<.5?u:1-u)*h,a=R()*7,l=12+R()*50;c.globalAlpha=.35+R()*.3;c.strokeStyle='#fffdf5';c.lineWidth=.8+R();c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*l+R()*14,y+Math.sin(a)*l,x+Math.cos(a+.9)*l,y+Math.sin(a+.9)*l);c.stroke()}
  c.restore();
};
const develop=(img,o)=>{
  if(!gl||gl.isContextLost())boot();
  const q=stocks[o.look]||stocks.sun,w=img.width||img.naturalWidth,h=img.height||img.naturalHeight,R=rnd(o.seed);cv.width=w;cv.height=h;
  gl.viewport(0,0,w,h);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.activeTexture(gl.TEXTURE0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  /* лаборант подбирает свет под кадр: тёмный вытягивает, насколько плёнка позволяет, светлый придерживает */
  const M=meter(img,w,h);let ev=Math.pow(.15/Math.max(.012,M.avg),.42);ev=Math.max(.6,Math.min(q.up,ev));if(M.p97*ev>.8)ev=Math.max(.6,.8/M.p97);
  /* ореол дают только маленькие яркие огни: белая стена или небо светиться не должны */
  const wide=M.blur(M.hot,22),spot=M.hot.map((v,i)=>v*Math.max(0,1-wide[i]*4)),near=M.blur(spot,2),far=M.blur(spot,7),hb=new Uint8Array(M.W*M.H*4);
  for(let i=0;i<near.length;i++){const k=(M.H-1-(i/M.W|0))*M.W+i%M.W;hb[k*4]=255*Math.sqrt(Math.min(1,near[i]));hb[k*4+1]=255*Math.sqrt(Math.min(1,far[i]*2));hb[k*4+3]=255}
  gl.activeTexture(gl.TEXTURE1);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,M.W,M.H,0,gl.RGBA,gl.UNSIGNED_BYTE,hb);
  /* засвет бывает редко, зависит от плёнки и от настройки, и всегда сидит у края */
  const lk=q.leak*(o.leaks==='off'?0:o.leaks==='more'?2.6:1),one=k=>R()<k?[[0,Math.PI,0,Math.PI,Math.PI/2,-Math.PI/2][R()*6|0]+(R()-.5)*.3,(R()-.5)*.8,.035+R()*.055,.6+R()*.8]:[0,0,.1,0];
  const a=one(lk),b2=a[3]?one(.25):[0,0,.1,0];
  const v={R:[w,h],g:q.g,mid:q.mid,hi:q.hi,lo:q.lo,wb:q.wb,mixr:q.mix,bw:q.bw||[.3,.59,.11],seed:(o.seed%977)/7,go:[R(),R()],ev,dye:q.dye,gr:q.gr,gz:Math.max(w,h)/2048*(.85+.38*Math.min(1.7,q.gr)),hal:q.hal,flash:o.flash?1:0,mono:q.bw?1:0,first:o.no===1&&lk?1:0,fog:q.fog,L0:a,L1:b2};
  for(const n in v)set(n,v[n]);
  gl.drawArrays(gl.TRIANGLES,0,3);
  const e=document.createElement('canvas');e.width=w;e.height=h;const c=e.getContext('2d');c.drawImage(cv,0,0);
  dust(c,w,h,q.dust,R,Math.max(w,h)/1500);
  if(o.date&&o.date!=='off'){const d=new Date(o.at);stamp(c,w,h,`'${String(o.date==='1996'?1996:d.getFullYear()).slice(2)} ${d.getMonth()+1} ${d.getDate()}`)}
  return e;
};
/* после проявки видеокарту отпускаем, чтобы не держать лишнюю память */
const free=()=>{gl?.getExtension('WEBGL_lose_context')?.loseContext();gl=null;cv=null};
return{stocks,develop,free,SIZE:36};
})();
