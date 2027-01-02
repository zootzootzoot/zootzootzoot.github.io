import * as T from './three.js';
import {seed,V,sin,cos,PI,TAU,smooth,lerp} from './common.js';
import {group,mesh,batch,pre,cast,metal,ticker,trim} from './casting.js';

const screen=pre+`
varying vec3 p,v,n;
varying vec2 st;
varying float kind,ao;
varying float serial;
vec3 watch(vec2 uv,float seed){
  vec2 q=uv-.5;
  q.y*=1.48;
  float blink=pow(max(0.,cos(1.42*clock+seed*.86)),36.);
  float lid=(.295-.286*blink)*max(0.,1.-sq(q.x*2.06));
  vec2 d=q-vec2(.122*sin(seed+floor(clock*.84)),.045*sin(clock*3.+seed));
  float r=length(d);
  float a=atan(d.y,d.x);
  float streak=texture2D(grain,vec2(a*.083,r*.08)).b;
  vec3 iris=mix(vec3(.12,.005,.005),vec3(1.,.28,.035),.35+.6*streak);
  iris*=smoothstep(.078,.098,r)*(1.-smoothstep(.16,.198,r));
  vec3 eye=mix(iris,vec3(1.,.94,.77)*(.67+lid),smoothstep(.194,.201,r));
  eye+=1.18*(1.-smoothstep(.03,.037,length(d-vec2(-.054,.067))));
  eye=mix(eye,vec3(.009,.013,.02),smoothstep(lid-.018,lid+.004,abs(q.y)));
  float ring=abs(length(q)-.443);
  return eye+vec3(1.,.083,.023)*(1.-smoothstep(.003,.007,ring));
}
void main(){
  vec2 uv=st;
  float tv=time*1.4+serial;
  float h=fract(serial*25.193);
  vec2 q=2.*uv-1.;
  vec2 a=max(abs(q)-vec2(.82,.87),0.);
  float edge=length(a*vec2(1.,1.43));
  if(edge>.179)discard;
  uv+=q*dot(q,q)*.017;
  float r=hash21(vec2(floor(uv.y*137.),floor(tv*18.)));
  uv.x+=.052*step(.975,r)*sin(clock+serial);
  float id=mod(kind,9.);
  vec2 loc=vec2(mod(id,3.),2.-floor(id/3.));
  vec3 ink=texture2D(pages,(loc+clamp(uv,.002,.998))/3.).rgb;
  vec3 card=ink*vec3(1.2,.97,.93);
  float cold=step(.63,h);
  card=mix(card,vec3(.045,.195,.23)+ink.grr*vec3(.56,.84,.89),cold);
  if(h<.28||time>35.9+.8*h)card=watch(uv,floor(serial));
  float scan=sin(690.*uv.y+20.*clock);
  float line=pow(abs(cos(3.14*(uv.y+.37*clock+h))),75.);
  card*=(.87+.113*scan+.18*line+.07*sin(27.*tv));
  card+=.06*hash21(gl_FragCoord.xy)+line*vec3(.06,.13,.23);
  vec3 col=mix(card,vec3(.036,.043,.061),smoothstep(.106,.123,edge));
  col+=vec3(.37,.51,.59)*(1.-smoothstep(.0,.016,abs(edge-.148)))*(.58+.43*q.y);
  col*=mix(.62,1.08,h);
  float fog=smoothstep(7.,24.,v.z);
  col=mix(col,vec3(.038,.104,.127),fog);
  gl_FragColor=vec4(col*ao,1.);
}`;
function market(hall,U){
  const city=group(hall);
  // Towers of bevelled prints on three helical tracks, with gaps across the horizon.
  for(let i=0;i<3;i++){
    batch(city,new T.PlaneGeometry(1,1,9,13),[120,308,384][i],U,`
      varying float serial;
      void main(){
        float tier=${i}.;
        float cols=${[12,22,32][i]}.;
        float j=mod(idx,cols);
        float h=floor(idx/cols);
        float speed=2.4+1.35*tier;
        float b=h*5.-34.+(time-20.)*speed;
        float ang=j*TAU/cols+.21*clock*(1.-.65*tier)+sin(.36*h)*.44;
        float r=6.32+tier*6.+randoms.x*.65;
        float rising=mod(b+25.,50.)-25.;
        r+=.48*sin(.28*clock+randoms.w*32.);
        float size=3.*(.9+.135*randoms.y);
        float turn=sin(ang)*.22+.22*(randoms.z-.5);
        vec3 d=vec3(sin(ang)*r,rising,cos(ang)*r);
        vec3 offset=position*vec3(size,1.48*size,1.);
        offset.z=dot(offset.xy,offset.xy)*.072;
        offset.xy=rot(.084*sin(idx*3.63+time*.3))*offset.xy;
        offset.yz=rot(turn)*offset.yz;
        offset.xz=rot(PI-ang)*offset.xz;
        float visible=1.-smoothstep(.02,.45,dot(normalize(eye),normalize(d)));
        visible*=smoothstep(.0,.8,market)*(1.-smoothstep(20.,25.,abs(rising)));
        vec3 pos=d+offset*visible;
        ao=.79+randoms.w*.26;
        kind=mod(idx*7.+3.*floor(h/2.),9.);
        serial=idx+12.*tier;
        expose(pos,normal);
      }`,screen);
  }
  return (t)=>{city.visible=t>14&&t<42};
}

function inlay(){
  const order=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  const c=document.createElement('canvas');c.width=4096;c.height=256;
  const x=c.getContext('2d'),w=4096/37;
  x.font='bold 86px Georgia';x.textAlign='center';
  for(let i=0;i<37;i++){
    x.fillStyle=i===0?'#00613f':i%2?'#dd1a0a':'#121117';
    x.fillRect(i*w,0,w+1,256);
    x.fillStyle='#fbe9c0';x.fillText(order[i],i*w+w*.5,108,w*.85);
    x.fillStyle='#030205cc';x.fillRect(i*w,137,w+1,114);
    x.fillStyle='#fdcc81';x.fillRect(i*w,0,3,256);x.fillRect(i*w,136,w,4);
  }
  const texture=new T.CanvasTexture(c);texture.wrapS=T.RepeatWrapping;texture.anisotropy=8;
  return texture;
}
function roulette(scene,U){
  const table=group(scene),drum=group(table);
  const cloth=new T.RingGeometry(2.94,4.62,444,8);
  mesh(drum,cloth,{...U,felt:{value:inlay()}},cast+`
    void main(){
      vec3 b=position;
      b.z=.45*(length(b.xy)-3.);
      expose(b,normal);
    }`,pre+`
    uniform sampler2D felt;varying vec3 p,v,n;
    void main(){
      float a=atan(p.y,p.x)/TAU;
      float r=(length(p.xy)-2.94)/1.68;
      vec3 ink=texture2D(felt,vec2(-a,r)).rgb;
      float h=.4+.7*pow(abs(sin(a*8.+.31*clock)),2.);
      gl_FragColor=vec4(ink*(h+.09*hash21(gl_FragCoord.xy))+.04,1.);
    }`);
  for(let [r,z,w,k] of [[2.8,-.08,.14,.36],[2.99,.03,.072,1],[3.73,.35,.05,1],[4.61,.78,.105,1],[4.81,.8,.103,.27],[4.97,.96,.036,1],[5.62,1.,.018,1],[6.91,1.,.03,.4],[2.37,-.5,.055,1],[1.81,-.89,.023,1]]){
    const rail=trim(drum,U,r,w,k);rail.position.z=z;
  }
  const slots=ticker(drum,U,37,3.37,.058,.79,.115,1);slots.position.z=.21;slots.rotation.z=.25*TAU;
  const rack=ticker(drum,U,222,5.45,.037,.54,.27,3);rack.position.z=1.02;
  ticker(drum,U,148,2.33,.035,1.2,.26,4).position.z=-.42;
  const ball=mesh(table,new T.SphereGeometry(.233,40,24),U,cast+`
    void main(){expose(position,normal);}`,pre+`
    varying vec3 n;
    void main(){vec3 N=normalize(n);float g=max(0.,dot(N,vec3(.3,.64,.7)));
    gl_FragColor=vec4(vec3(.97,.925,.81)*(.38+g*.75)+pow(g,18.),1.);}`);
  // Discs flip over the bevel as they spiral out of the wheel.
  batch(table,new T.CylinderGeometry(.34,.34,.086,32),132,U,`
    varying vec3 local;
    void main(){
      float a=randoms.x*TAU-clock*(.32+randoms.z*.42);
      float r=5.44+5.45*randoms.y;
      vec3 b=position,m=normal;
      float t=clock*1.15+randoms.z*51.;
      b.xy=rot(t)*b.xy;b.xz=rot(.65*t)*b.xz;
      m.xy=rot(t)*m.xy;m.xz=rot(.65*t)*m.xz;
      vec3 d=vec3(r*cos(a),r*sin(a),sin(clock*.5+idx)*3.+2.);
      local=position;kind=randoms.w;
      expose(b+d,m);
    }`,pre+`
    varying vec3 local,n;
    varying float kind;
    void main(){
      float r=length(local.xz);
      vec3 c=kind<.3?vec3(.043,.035,.032):vec3(.89,.043,.017);
      if(r>.259&&sin(10.*atan(local.x,local.z))>.04||abs(r-.211)<.009)c=vec3(1.,.89,.66);
      gl_FragColor=vec4(c*(.46+.59*abs(normalize(n).y)),1.);
    }`);
  return (t,c)=>{
    table.visible=t>36&&t<61;
    const k=smooth(36,46,t),end=smooth(53,61,t);
    table.position.y=-1.52-15*(1-k)+15*end;
    table.rotation.set(-PI*.5+.21*sin(c*.71),.09*cos(c),.26);
    drum.rotation.z=c*.46+.78*sin(c*.42);
    let a=-c*1.32-.63*t,r=4.48-.99*smooth(44,55,t);
    ball.position.set(r*cos(a),r*sin(a),.98-.42*smooth(44,55,t));
  };
}

function teeth(scene,U){
  const pit=group(scene);
  // Curved, fluted teeth, on staggered counter-rotating jaws.
  const fangs=new T.CylinderGeometry(.016,.485,1.,9,14);
  batch(pit,fangs,520,U,`
    varying float edge,tone;
    void main(){
      float row=floor(idx/40.);
      float j=mod(idx,40.);
      float dir=mod(row,2.)*2.-1.;
      float k=fract(row/13.+.092*(time-59.));
      float t=position.y+.5;
      float scale=smoothstep(.02,.25,k)*(1.-smoothstep(.81,.99,k));
      float power=crush*scale;
      float a=j*TAU/40.+dir*(.21*clock+.55*crush)+.56*row;
      float r=5.7+.38*sin(j*4.75+clock*.74)-crush*.97;
      float h=power*(.91+.17*randoms.x+.12*sin(clock*1.32+idx));
      vec3 b=vec3(position.x*1.32+dir*t*t*h*1.56,r-t*3.5*h,position.z*1.28+sin(t*PI)*.23);
      b.xy=rot(a)*b.xy;
      vec3 m=normal;m.xy=rot(a+PI)*m.xy;
      b.z+=(k-.59)*14.;
      b.xy*=1.+2.*(1.-crush);
      tone=randoms.x;edge=t;expose(b,m);
    }`,pre+`
    varying vec3 n,v,p;varying float edge,tone;
    void main(){
      vec3 m=normalize(n);
      float razor=pow(abs(m.y),15.);
      vec3 col=patina(p,m,normalize(v),.34,.68);
      col*=vec3(.75,.31,.23);
      float sparks=pow(edge,4.)*(tone+.5);
      col+=vec3(1.,.084,.013)*(sparks*.77+razor*.31);
      gl_FragColor=vec4(col,1.);
    }`);
  for(let j=-3;j<=3;j++){
    const ring=trim(pit,U,5.24,.254,.37);ring.position.z=j*1.53;
    const teeth=ticker(pit,U,102,5.73,.182,1.44,.54,2);
    teeth.position.z=j*1.53;
  }
  return (t,c)=>{
    pit.visible=t>53&&t<76.41;
    pit.rotation.set(.085*sin(c),.21*cos(c),.19*c);
    // The axis follows the orbit so the camera can look down the throat.
    pit.position.set(0,0,0);
    pit.lookAt(U.axle.value);
    pit.rotateZ(-c*.12);
    pit.translateZ(-(1-U.crush.value)*16);
  };
}
export function machine(scene,U,mobile){
  const steps=[market(scene,U),roulette(scene,U),teeth(scene,U)];
  return (t,c,r)=>{for(const f of steps)f(t,c,r)};
}
