import * as T from './three.js';
import {PI,TAU,sin,cos,lerp,smooth,V} from './common.js';
import {cast,pre,batch,group,mesh} from './casting.js';

export const horizon=`
float cloudscape(vec2 q){
  vec4 k=texture2D(grain,q*.082-.001*clock);
  vec4 h=texture2D(grain,q*.64+.002*clock);
  return dot(k-.5,vec4(.88,.42,.29,.18))+dot(h-.5,vec4(.102,.068,.049,.03));
}
vec3 sky(vec3 rd){
  float morning=smoothstep(90.,105.,time);
  float h=rd.y;
  float r=length(sun-rd);
  vec2 p=rd.xz/(.18+abs(rd.y));
  float mist=cloudscape(p*1.67);
  float band=cloudscape(rd.xy*vec2(2.,19.)+rd.z*2.);
  float wisp=mist*.39+band*.34;
  float arc=exp(-max(0.,h)*6.);
  float fog=exp(-max(.0,h)*13.);
  float disc=.119+.062*morning+.048*(1.-wide)*(-1.);
  float d=r-disc;
  vec3 midnight=mix(vec3(.015,.029,.066),vec3(.28,.48,.59),arc);
  midnight+=vec3(.41,.77,1.)*(.64*exp(-3.5*r)+.61*exp(-26.*abs(d))+.5*exp(-125.*abs(d)));
  float corona=.79+.18*cloudscape(rd.xy*36.);
  midnight+=vec3(.69,.87,1.)*corona*(1.-smoothstep(.001,.0048,abs(d)));
  midnight=mix(midnight,vec3(.005,.013,.027)*(.94+.5*wisp),1.-smoothstep(-.003,.0,d));
  midnight+=vec3(.12,.19,.26)*wisp;
  vec2 stars=rd.xy*463.;
  midnight+=max(0.,1.-length(fract(stars)-.5)*2.9)*step(.985,hash21(floor(stars)))*smoothstep(.01,.08,d);
  vec3 sunrise=mix(vec3(.166,.332,.484),vec3(1.11,.61,.242),.21+.79*arc);
  sunrise+=vec3(1.,.673,.278)*(.62*exp(-2.5*r)+.39*exp(-9.*abs(d)));
  sunrise+=vec3(.28,.26,.29)*wisp;
  sunrise=mix(sunrise,vec3(1.3,1.24,1.07),1.-smoothstep(-.002,.0,d));
  vec3 col=mix(midnight,sunrise,morning);
  col+=vec3(.28,.26,.23)*fog*(.11+morning*.63);
  // Four ridgelines, each partly lost in the morning mist.
  for(int i=0;i<4;i++){
    float j=float(i);
    float z=dot(rd.xz,vec2(1.32,1.18))+.072*j;
    float samples=cloudscape(vec2(z*1.91,123.+j)+.001*clock);
    float ridge=.094+.15*samples+.064*cos(7.*z+j*.8)-.044*j;
    ridge*=.45+smoothstep(.18,.66,r)*.86;
    ridge-=.57*(1.-smoothstep(99.,115.,time));
    float cover=1.-smoothstep(ridge-.001,ridge+.001,h);
    float glow=exp(-3.2*r);
    vec3 peak=mix(vec3(.12,.162,.205),vec3(1.09,.654,.273),.66*glow+.1+.29*exp(-j));
    peak*=.84+.16*band+.49*exp(-abs(h-ridge)*24.)*glow;
    col=mix(col,peak,cover*(.58+.12*j));
  }
  return col;
}`;

const water=pre+horizon+`
uniform sampler2D mirror;
varying vec3 at;
float ripple(vec2 p){
  float t=clock*.73;
  float d=length(p);
  float swell=sin(19.*d-t*4.1)*exp(-d*.55);
  float wave=texture2D(grain,.075*p*vec2(.44,1.28)+.015*t).b;
  float r=texture2D(grain,.11*p*vec2(.53,1.92)-.021*t).g;
  return wave+.57*r+.23*swell;
}
void main(){
  vec2 p=at.xz;
  vec3 dir=normalize(at-eye);
  float w=ripple(p);
  vec2 slope=vec2(ripple(p+vec2(.019,0.)),ripple(p+vec2(0.,.019)))-w;
  float far=smoothstep(6.,34.,length(at-eye));
  vec3 normal=normalize(vec3(slope.x*1.45,1.,slope.y*.66));
  vec3 ref=reflect(dir,normal);
  vec3 color=sky(ref)*vec3(.52,.71,.78);
  vec2 uv=gl_FragCoord.xy/resolution;
  uv+=slope*vec2(.041,.105);
  vec4 silhouette=texture2D(mirror,clamp(uv,0.,1.));
  color=mix(color,silhouette.rgb*.57,silhouette.a*.91);
  color+=vec3(.81,.9,1.)*pow(max(0.,dot(ref,sun)),240.)*.43;
  color+=vec3(.044,.067,.08)*(w-.26);
  color*=.47+.53*smoothstep(.08,1.38,length(at.xz));
  gl_FragColor=vec4(mix(color,sky(dir),far),1.);
}`;

const grass=`
  varying vec3 shade;
  float earth(vec2 q){return -.984-.13*sq(length(q)*.44)+.14*sin(q.x*.71)*sin(q.y);}
  void main(){
    float r=.18+16.*pow(randoms.y,1.24);
    float a=TAU*randoms.x;
    vec2 q=r*vec2(cos(a),sin(a));
    float height=(.31+.52*randoms.z)*smoothstep(.19,1.32,r);
    float wind=sin(q.x*1.7+q.y*.93-clock*1.6)+.45*sin(q.y*3.5+clock*1.42);
    vec2 lean=vec2(.31+.18*wind,.12*sin(clock*1.46+randoms.w*34.));
    float y=uv.y;
    vec3 b=position;
    float bloom=smoothstep(110.+min(6.,r*.39),119.+min(6.,r*.39),time);
    float rim=pow(randoms.w,5.);
    float wave=(.57+.17*sin(wind)+rim*.29);
    float sunlit=.12+.65*smoothstep(0.,1.,y);
    vec3 color=mix(vec3(.028,.042,.046),vec3(.91,.61,.226),sunlit*wave);
#ifdef BLOOM
    y=1.;
    b*=.094+.087*randoms.z;
    b.y+=.38*length(b.xz);
    b.xz=rot(21.*randoms.z)*b.xz;
    b.xy=rot(.14*wind+.27)*b.xy;
    color=mix(vec3(.33,.004,.005),vec3(1.,.088,.013),uv.y*.96)*(.73+.37*wave);
    color+=vec3(.29,.152,.059)*pow(uv.y,8.);
    color*=.8+.2*cos(uv.x*6.);
#elif defined(STEM)
    b.x*=.007;b.y=0.;
    color*=.28;
#else
    b.x*=.028*(1.-y*y);b.y=0.;
    b.xz=rot(63.*randoms.z)*b.xz;
    height*=.86;
#endif
    b.xz+=q+lean*height*y*y;
    b.y+=earth(q)+height*y-2.1*(1.-bloom);
    shade=color*mix(vec3(.82,.64,.64),vec3(1.13,1.,.96),randoms.w);
    expose(b,normal);
  }`;

function meadow(scene,U,mobile){
  const plants=group(scene);
  const frag=pre+`
    varying vec3 shade,v;
    void main(){
      vec3 color=mix(shade,vec3(.94,.461,.162),smoothstep(6.,33.,length(v))*.76);
      gl_FragColor=vec4(color,1.);
    }`;
  batch(plants,new T.PlaneGeometry(1,1,1,3),mobile?27000:64000,U,grass,frag);
  const flower=new T.BufferGeometry();
  let vertices=[],uv=[],faces=[];
  for(let i=0;i<5;i++){
    let base=vertices.length/3;
    for(let j=0;j<=4;j++)for(let k=0;k<=4;k++){
      let u=k*.25,v=j*.25,a=TAU*(i+u*1.4)/5;
      let r=.093+v*(.51+.14*sin(u*PI)+.11*cos(i*13));
      vertices.push(r*cos(a),.24*v*v+.073*cos(u*12+i),r*sin(a));
      uv.push(u,v);
      let id=base+j*5+k;
      if(j<4&&k<4)faces.push(id,id+5,id+1,id+1,id+5,id+6);
    }
  }
  flower.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  flower.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  flower.setIndex(faces);flower.computeVertexNormals();
  const count=mobile?940:2250;
  for(let [g,define] of [[flower,'BLOOM'],[new T.PlaneGeometry(1,1,1,4),'STEM']]){
    batch(plants,g,count,U,'\n#define '+define+'\n'+grass,frag);
  }
  const island=new T.PlaneGeometry(34,34,170,170);
  mesh(plants,island,U,cast+`
  void main(){
    vec2 q=position.xy;
    float h=-.991-.13*sq(length(q)*.44)+.14*sin(q.x*.71)*sin(q.y);
    h-=2.1*(1.-smoothstep(110.+min(6.,length(q)*.39),119.+min(6.,length(q)*.39),time));
    expose(vec3(q.x,h,q.y),normal);
  }`,`void main(){gl_FragColor=vec4(.042,.026,.025,1.);}`);
  // Loose petals carry the red thread out of frame.
  batch(plants,new T.PlaneGeometry(1,1,4,4),mobile?390:880,U,`
    varying vec3 shade;
    void main(){
      float id=randoms.w;
      float phase=fract(.046*clock+randoms.x);
      vec3 b=position*vec3(.09,.14,.06);
      b.z+=.11*position.x*position.x+.023*sin(5.*position.y+idx);
      b.xy=rot(clock*1.52+idx)*b.xy;b.yz=rot(clock*2.64+idx)*b.yz;
      b*=smoothstep(115.,121.,time)*smoothstep(0.,.19,phase)*(1.-smoothstep(.65,1.,phase));
      b.x+=phase*21.-10.;
      b.y+=randoms.y*5.-1.42+.45*sin(idx+6.*phase+clock*.53);
      b.z+=randoms.z*14.-10.;
      shade=vec3(.87,.04,.017)*(.45+.55*id);
      expose(b,normal);
    }`,frag);
  return plants;
}

export function shore(scene,U,mobile,person){
  const ocean=mesh(scene,new T.PlaneGeometry(340.,340.,1,1),U,pre+`
    varying vec3 at;
    void main(){
      at=vec3(position.x,position.z,position.y)+vec3(0.,modelMatrix[3].y,0.);
      gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
    }`,water);
  const flowers=meadow(scene,U,mobile);
  const tip=person.userData.anchors[1],line={value:V()};
  const rope=batch(scene,new T.PlaneGeometry(1,1,1,136),6,{...U,tip:line},`
    uniform vec3 tip;
    varying float light;
    void main(){
      float t=uv.y,u=smoothstep(90.,102.,time);
      vec3 b=tip;
      b.y+=t*14.;
      float angle=randoms.z*TAU+clock*.78+t*6.;
      float k=t*(.16+randoms.x*.28+u*1.2);
      b.xz+=k*vec2(cos(angle),sin(angle));
      float tension=smoothstep(94.,100.,time);
      b.x+=(.038+.74*u)*sin(11.*t+clock+idx)*sin(3.14*t);
      b.x+=position.x*(.008+.013*randoms.x)*(1.-tension);
      b.z+=position.x*.008*(1.-tension);
      light=.75+.25*sin(41.*t+idx+clock);
      expose(b,normal);
    }`,`varying float light;void main(){gl_FragColor=vec4(1.,.112*light,.023,1.);}`);
  return (t,c,r)=>{
    const k=smooth(90,102,t);
    flowers.visible=t>109;
    ocean.visible=t>=76.35&&t<118;
    rope.visible=t>=76.35&&t<100;
    ocean.position.y=-.19-.97*smooth(90,96,t)-11.*k;
    U.level.value=ocean.position.y;
    U.reflecting.value=t>=76.35&&t<=99.5;
    if(rope.visible)tip.getWorldPosition(line.value);
  };
}
