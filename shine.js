/* Живые блики. Вокруг телефона висят воображаемые окно и лампы, а детали корпуса отражают их каждая по-своему:
   хром чётко, шлифованный металл полосой, пластик чуть-чуть. Форма деталей лежит в skin/v-form.webp и p-form.webp
   (четыре этажа: наклон по x, наклон по y, сила отражения, шероховатость), посчитана из тех же моделей, что и сами детали.
   Отсюда же берут наклон полка и кассета в руках. */
window.Shine=(()=>{
const MAP={v:{h:784,bezel:[0,2,264,304],rec:[266,2,272,272],flip:[540,2,204,204],door:[0,308,216,200],well:[218,308,256,192],key:[476,308,252,164],rock:[0,510,268,164],name:[270,510,320,124],hinge:[0,676,532,102],lamp:[592,510,108,108]},
  p:{h:680,bezel:[0,2,264,304],rec:[266,2,272,272],flip:[540,2,204,204],door:[0,308,216,200],well:[218,308,256,192],key:[476,308,252,164],rock:[0,510,268,164],name:[270,510,320,124],lamp:[592,510,108,108]}};
const CUT={bezel:[48,48,72,48],door:[34,34,34,34],key:[32,32,32,32],well:[48,48,48,48]}; /* нарезка рамок, как в border-image */
const VS=`attribute vec2 p,u;attribute vec4 a,b;uniform vec2 V;varying vec2 P,U;varying vec4 A,B;
void main(){P=p;U=u;A=a;B=b;gl_Position=vec4(p.x/V.x*2.-1.,1.-p.y/V.y*2.,0.,1.);}`;
const FS=`precision highp float;varying vec2 P,U;varying vec4 A,B;uniform sampler2D T;uniform vec3 C[6],X[6],Y[6],E;uniform vec4 S[6];
vec3 env(vec3 d,float r){vec3 s=vec3(0.);float w=.025+r*1.05;
 for(int i=0;i<6;i++){float k=dot(d,C[i]);if(k>.08){vec2 q=1.-smoothstep(S[i].xy-w*.6,S[i].xy+w,abs(vec2(dot(d,X[i]),dot(d,Y[i])))/k);s+=q.x*q.y*S[i].z*mix(vec3(.88,.95,1.),vec3(1.,.84,.6),S[i].w);}}
 return s/(1.+r*3.);}
/* на стекле тот же свет, но растёкшийся: мягкие пятна без углов и краёв */
vec3 glow(vec3 d){vec3 s=vec3(0.);
 for(int i=0;i<6;i++){float k=dot(d,C[i]);if(k>.05){vec2 q=vec2(dot(d,X[i]),dot(d,Y[i]))/k/(S[i].xy*.95+vec2(.105,.12));float e=dot(q,q);s+=(.5*exp(-1.15*e)+.62*exp(-4.2*e))*smoothstep(.05,.35,k)*S[i].z*mix(vec3(.90,.96,1.),vec3(1.,.90,.74),S[i].w);}}
 return s;}
float hash(float n){n=fract(n*.1031);n*=n+33.33;n*=n+n;return fract(n);} /* без синуса от больших чисел: на части видеочипов он врёт */
float map(float f){return texture2D(T,vec2(U.x,(U.y+f)*.25)).r;}
void main(){
 vec3 v=normalize(vec3(E.x-P.x,P.y-E.y,E.z)),n,c;float f,r,kind=B.x;
 if(kind>3.5){gl_FragColor=vec4(0.,0.,0.,B.y*clamp(map(2.)*22.,0.,1.));return;}
 if(kind>2.5){vec2 q=abs(P-A.xy)-A.zw+B.w;gl_FragColor=vec4(0.,0.,0.,B.y*clamp(.5-(length(max(q,0.))+min(max(q.x,q.y),0.)-B.w)/B.z,0.,1.));return;} /* краска и стекло поверх металла */
 if(kind>1.5){ /* стекло: чуть выпуклое, углы скруглены */
  vec2 l=(P-A.xy)/A.zw;n=normalize(vec3(l.x*B.z,-l.y*B.z,1.));
  vec2 q=abs(P-A.xy)-A.zw+B.w;f=clamp(.5-(length(max(q,0.))+min(max(q.x,q.y),0.)-B.w),0.,1.);
  c=glow(reflect(-v,n))*f*(1.+4.*pow(1.-max(dot(n,v),0.),3.));
 }else{
  f=map(2.);if(f<.02)discard;r=map(3.);vec2 m=vec2(map(0.),map(1.))*2.-1.;m*=abs(m);n=normalize(vec3(m,sqrt(max(.02,1.-dot(m,m)))));
  if(r>.5){ /* шлифованный металл: отражение размазано поперёк рисок */
   vec2 o=vec2(P.x-A.x,A.y-P.y);vec3 g=kind>.5?vec3(o/max(length(o),1.),0.):vec3(0.,1.,0.);float t=kind>.5?length(o):P.y+floor(P.x/37.)*.37;c=vec3(0.);
   for(int i=0;i<6;i++){float z=(float(i)-2.5)*.15;c+=env(reflect(-v,normalize(n+g*z)),.10)*(1.-abs(z));}
   c*=.25*(.82+.36*hash(floor(t*2.)));
  }else c=env(reflect(-v,n),r);
  c*=f;
 }
 c*=B.y;float m=max(c.r,max(c.g,c.b));if(kind>1.5){float z=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/190.*step(.004,m);c+=z;m+=z;} /* крупинка, чтобы мягкий свет не шёл ступеньками */
 gl_FragColor=vec4(clamp(c,0.,1.),clamp(m*.86,0.,1.));}`;
/* свет: где висит (вправо и вверх от взгляда зеркала, градусы), полуширина, полувысота, поворот, сила, теплота */
const LAMPS=[[-21,40,.085,.36,9,1.05,0],[-10,38,.085,.36,9,1.05,0],[26,63,.58,.05,-17,1.1,.9],[40,14,.09,.34,4,.75,.15],[-56,74,.42,.055,32,.85,.8],[4,101,.5,.11,-6,.75,.1]].map(([az,el,w,h,ro,i,warm])=>{
  const a=az*Math.PI/180,e=el*Math.PI/180,q=ro*Math.PI/180,c=[Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)],x=[Math.cos(a),0,-Math.sin(a)],y=[-Math.sin(a)*Math.sin(e),Math.cos(e),-Math.cos(a)*Math.sin(e)];
  return{c,x:x.map((v,k)=>v*Math.cos(q)+y[k]*Math.sin(q)),y:y.map((v,k)=>y[k]*Math.cos(q)-x[k]*Math.sin(q)),s:[w,h,i,warm]};
});
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const $=i=>document.getElementById(i);
let dead=false,opt,cv,gl,pr,loc={},buf,tex={},count=0,part=[0,0,0],sig='',W=0,H=0,dpr=1,cam='',n=0;
/* наклон: up это направление вверх в осях экрана, yaw поворот вокруг него */
let up=null,raw=null,gyro=null,yaw=0,turn=0,tAcc=0,running='',seen=false,last=0,drawn=null,mode='',base=null,byaw=0;

const feed=(x,y,z,t=performance.now())=>{const l=Math.hypot(x,y,z);if(l<2||l>40)return;raw=[x/l,y/l,z/l];tAcc=t;if(!seen){seen=true;opt.seen?.()}};
/* на боку экран повёрнут относительно телефона: смотрим, какой край сейчас сверху */
const face=v=>{
  if(innerWidth>innerHeight&&matchMedia('(pointer:coarse)').matches){const a=screen.orientation?.angle;turn=raw&&Math.abs(raw[0])>.35?Math.sign(raw[0]):turn||(a===270?-1:1)}else turn=0;
  return turn?[-v[1]*turn,v[0]*turn,v[2]]:v;
};
const settle=dt=>{
  if(!raw)return false;const g=face(raw);if(!up){up=g;return true}
  const w=gyro&&!opt.lite?face(gyro):null;
  if(w){const c=cross(w,up);up=up.map((v,k)=>v-c[k]*dt);yaw=(yaw+dot(w,up)*dt)*Math.exp(-dt/7)}
  const k=1-Math.exp(-dt/(w?.3:.09));up=norm(up.map((v,i)=>v+(g[i]-v)*k));return true;
};

/* насколько телефон наклонили от привычного положения, в градусах. К новому положению рука привыкает секунд за пять */
const lean=dt=>{
  base??=(byaw=yaw,up.slice());const D=180/Math.PI,lim=v=>Math.max(-30,Math.min(30,v)),a=Math.atan2(up[2],up[1])-Math.atan2(base[2],base[1]);
  const x=(up[0]-base[0])/Math.max(.6,Math.min(1,Math.abs(up[2])))*D-(yaw-byaw)*up[1]*D,y=Math.atan2(Math.sin(a),Math.cos(a))*D,k=1-Math.exp(-dt/5);
  base=norm(base.map((v,i)=>v+(up[i]-v)*k));byaw+=(yaw-byaw)*k;opt.move(lim(x),lim(y));
};

const TGA=()=>{const t=opt.tg();return t?.isVersionAtLeast?.('8.0')&&t.Accelerometer?t:null};
const needAsk=()=>!opt?.tg()&&typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission==='function';
const ios=/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
const onA=()=>{const a=opt.tg().Accelerometer;feed(-a.x,-a.y,-a.z)},onG=()=>{const g=opt.tg().Gyroscope;gyro=[g.x,g.y,g.z]};
const onM=e=>{const a=e.accelerationIncludingGravity,r=e.rotationRate,s=ios?-1:1,d=Math.PI/180;if(!a||a.x===null)return;feed(a.x*s,a.y*s,a.z*s);if(r&&r.beta!==null&&!opt.lite)gyro=[r.beta*d,r.gamma*d,r.alpha*d]};
const start=()=>{
  if(running)return;const t=TGA();
  if(t){running='tg';t.onEvent('accelerometerChanged',onA);try{t.Accelerometer.start({refresh_rate:opt.lite?50:20})}catch{}
    if(!opt.lite){t.onEvent('gyroscopeChanged',onG);try{t.Gyroscope.start({refresh_rate:20})}catch{}}}
  else if(typeof DeviceMotionEvent!=='undefined'){running='web';addEventListener('devicemotion',onM)}
};
const stop=()=>{
  if(!running)return;const t=running==='tg'&&opt.tg();
  if(t){t.offEvent('accelerometerChanged',onA);t.offEvent('gyroscopeChanged',onG);try{t.Accelerometer.stop();if(!opt.lite)t.Gyroscope.stop()}catch{}}else removeEventListener('devicemotion',onM);
  running='';gyro=null;raw=null;up=null;
};

const init=()=>{
  cv=document.createElement('canvas');cv.id='gleam';cv.setAttribute('aria-hidden','true');$('app').append(cv);
  gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});if(!gl)return false;
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;cv.remove();document.body.classList.remove('shine')});
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
  pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));['p','u','a','b'].forEach((k,i)=>gl.bindAttribLocation(pr,i,k));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error('link');gl.useProgram(pr);
  for(const k of['V','T','E','C','X','Y','S'])loc[k]=gl.getUniformLocation(pr,/[CXYS]/.test(k)?k+'[0]':k);
  buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);[[0,2,0],[1,2,8],[2,4,16],[3,4,32]].forEach(([i,c,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,c,gl.FLOAT,false,48,o)});
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1i(loc.T,0);return true;
};
const sheet=c=>{
  if(tex[c]!==undefined)return tex[c];tex[c]=null;const im=new Image();
  im.onload=()=>{if(dead)return;const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,gl.LUMINANCE,gl.UNSIGNED_BYTE,im);for(const[k,v]of[['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE']])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl[v]);tex[c]=t;sig='';drawn=null};
  im.onerror=()=>{};im.src=`skin/${c}-form.webp?v=1`;return null;
};
/* раскладываем детали туда, где они стоят на экране */
const lay=()=>{
  const b=document.body.classList,c=b.contains('photo')?'p':'v',shop=b.contains('shop'),box=[],R=e=>{const r=e?.getBoundingClientRect();return r&&r.width>2&&r.height>2?r:null};
  const add=(k,e,g=1)=>{const r=R(e);if(r)box.push([k,r.left,r.top,r.width,r.height,g])},lid=$('lid');
  add('bezel',lid);add('name',document.querySelector('#brand b'));add('lamp',$('tally'));
  if(!shop){
    if(c==='v'&&getComputedStyle(lid,'::after').display!=='none'){const r=R(lid);if(r)box.push(['hinge',r.left+r.width/2-133,r.bottom-18,266,51,1])}
    add('door',$('door'));document.querySelectorAll('.key i').forEach(e=>add('key',e));
    add('well',$('rock'));add('rock',document.querySelector('#rock i'));add('rec',$('rec'));add('flip',document.querySelector('#flip i'));
  }
  /* второй слой стирает блик там, где поверх металла краска или стекло, третий рисует само стекло */
  const metal=box.length;add('wipe',$('kind'),1);if(c==='p'){add('name',document.querySelector('#brand b'),.9);add('ink',document.querySelector('#brand u'),.6)}
  if(!shop){add('wipe',$('hatch'));add('wipe',$('lcd'));if(c==='p')document.querySelectorAll('.key i svg').forEach(e=>add('ink',e,.4))}
  const wiped=box.length;add('glass',$('finder'));if(!shop){add('pane',$('hatch'));add('pane',$('lcd'))}
  const s=c+innerWidth+'x'+innerHeight+box.map(q=>q.slice(1).map(v=>Math.round(v*2)).join()).join('|');if(s===sig)return;sig=s;cam=c;
  const M=MAP[c],F=[],quad=(x0,y0,x1,y1,u0,v0,u1,v1,a,d)=>{if(x1-x0<.01||y1-y0<.01)return;const P=(x,y,u,v)=>F.push(x,y,u/800,v/M.h,...a,...d);P(x0,y0,u0,v0);P(x1,y0,u1,v0);P(x0,y1,u0,v1);P(x0,y1,u0,v1);P(x1,y0,u1,v0);P(x1,y1,u1,v1)};
  let at=0;part=[];
  for(const[k,x,y,w,h,g]of box){
    if(at===metal||at===wiped)part.push(F.length/12);at++;
    const a=[x+w/2,y+h/2,w/2,h/2];
    if(k==='wipe'){quad(x-1,y-1,x+w+1,y+h+1,0,0,0,0,a,[3,g,1,7]);continue}
    if(k==='ink'){quad(x-12,y-12,x+w+12,y+h+12,0,0,0,0,a,[3,g,14,8]);continue}
    if(k==='glass'){quad(x,y,x+w,y+h,0,0,0,0,a,[2,.12,c==='v'?.2:.05,c==='v'?6:12]);continue}
    if(k==='pane'){quad(x,y,x+w,y+h,0,0,0,0,a,[2,.13,.04,6]);continue}
    const[mx,my,mw,mh]=M[k],gain=c==='v'?.95:.72;
    if(k==='name'){if(c==='p'&&at<=metal)continue;quad(x,y,x+w,y+h,mx+36,my+38,mx+36+w*2,my+38+h*2,a,c==='v'?[0,1,0,0]:[4,g,0,0]);continue}
    if(CUT[k]){
      const[t,r,bo,l]=CUT[k],X=x-18,Y=y-18,WW=w+36,HH=h+36,z=Math.min(1,WW/(l+r),HH/(t+bo)),xs=[X,X+l*z,X+WW-r*z,X+WW],ys=[Y,Y+t*z,Y+HH-bo*z,Y+HH],us=[mx,mx+l*2,mx+mw-r*2,mx+mw],vs=[my,my+t*2,my+mh-bo*2,my+mh];
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)quad(xs[i],ys[j],xs[i+1],ys[j+1],us[i],vs[j],us[i+1],vs[j+1],a,[0,gain,0,0]);continue;
    }
    const o=k==='rec'?w*.18:k==='flip'?w*.2727:k==='hinge'?0:18;
    quad(x-o,y-o,x+w+o,y+h+o,mx,my,mx+mw,my+mh,a,[k==='rec'||k==='flip'?1:0,gain,0,0]);
  }
  count=F.length/12;while(part.length<2)part.push(count);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(F),gl.DYNAMIC_DRAW);drawn=null;
};
const paint=()=>{
  /* оси комнаты в осях экрана: вверх, вправо и на смотрящего */
  let fw=[0,1,-1];const k=dot(fw,up);fw=norm(fw.map((v,i)=>v-up[i]*k));const rt=cross(fw,up),bk=fw.map(v=>-v),c=Math.cos(yaw),s=Math.sin(yaw);
  const key=[...up,yaw];if(drawn&&key.every((v,i)=>Math.abs(v-drawn[i])<.0012))return;drawn=key;
  const put=d=>{const x=d[0]*c-d[2]*s,z=d[0]*s+d[2]*c;return[0,1,2].map(i=>x*rt[i]+d[1]*up[i]+z*bk[i])},L=(k2)=>new Float32Array(LAMPS.flatMap(l=>k2==='s'?l.s:put(l[k2])));
  const w=innerWidth,h=innerHeight;if(W!==w||H!==h||dpr!==opt.dpr()){W=w;H=h;dpr=opt.dpr();cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);gl.viewport(0,0,cv.width,cv.height)}
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(!tex[cam])return;gl.bindTexture(gl.TEXTURE_2D,tex[cam]);
  gl.uniform2f(loc.V,w,h);gl.uniform3f(loc.E,w/2,h*.42,1150);gl.uniform3fv(loc.C,L('c'));gl.uniform3fv(loc.X,L('x'));gl.uniform3fv(loc.Y,L('y'));gl.uniform4fv(loc.S,L('s'));
  const go=(a,b)=>b>a&&gl.drawArrays(gl.TRIANGLES,a,b-a);go(0,part[0]);gl.blendFunc(gl.ZERO,gl.ONE_MINUS_SRC_ALPHA);go(part[0],part[1]);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);go(part[1],count);
};
const loop=t=>{
  const now=opt.live();if(now!==mode){mode=now;base=null;if(mode!=='body')document.body.classList.remove('shine')}
  if(!mode){stop();last=0;return setTimeout(()=>requestAnimationFrame(loop),350)}
  requestAnimationFrame(loop);start();if(t-last<opt.gap()-2)return;const dt=Math.min(.1,(t-last)/1000||.016);last=t;
  if(!settle(dt))return;
  if(mode==='lean')return lean(dt);
  if(dead)return;
  try{if(!cv&&!init()){dead=true;return}if(n++%4===0||!count){lay();sheet(cam)}paint();document.body.classList.toggle('shine',!!tex[cam])}catch(e){console.warn('блики',e);dead=true;cv?.remove();document.body.classList.remove('shine')}
};
return{
  run(o){opt=o;requestAnimationFrame(loop)},needAsk,
  /* в Safari датчики включаются только по нажатию и с согласия */
  async ask(){try{return!needAsk()||await DeviceMotionEvent.requestPermission()==='granted'}catch{return false}},
  feed,get state(){return{up,yaw,running,seen,count,turn}}
};
})();
