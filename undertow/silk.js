import * as T from './three.js';
import {shared,V,seed,TAU,cos,sin} from './common.js';

const vs=shared+`
attribute vec4 thread;
attribute vec3 spool;
varying vec2 st;
varying vec3 wn;
varying float type,crush,shade;
const float PI=3.14159265;
vec3 fabric(float t,float across){
  float id=thread.x;
  float base=thread.y;
  float width=thread.z;
  float seed=thread.w;
  float radius=spool.x;
  float sheet=spool.y;
  float turn=spool.z;
  float x=t*radius;
  float T=clock*(.83+.27*dark)+journey*.19;
  float wind=sin(2.94*x-T*1.92+seed)+.4*sin(6.*x-T*2.4);
  float release=smoothstep(.54,1.,lift);
  float a=base-turn*log(1.+x*.75) +.18*sin(1.42*x-T+seed)+.054*wind;
  float plume=sin(x*1.05-T*.54+seed);
  float root=smoothstep(.02,.85,x);
  a+=.1*tilt.x+.38*dark+.22*effort*plume;
  a=mix(a,4.71+.54*cos(base)+.23*plume,release*.87);
  vec3 point=vec3(x*cos(a),x*sin(a)*.8,root*(.75*sin(x*1.42+seed-T*.85)+.32*wind)-.16);
  point.xy+=vec2(-.025,.037*sin(.94*clock+1.55)+.065);
  point.z+=root*sheet*.26;
  point.y-=release*release*(5.35+seed*.31);
  float twist=.94*sin(3.84*x-T*1.62+seed)+.57*sin(1.64*x+seed+T*.56)+x*.62+sheet*.52;
  float folds=.39*sin(4.2*across+1.65*x+wind*.74)+.13*sin(9.7*across-1.4*x-T*.94)+
    .069*sin(17.3*across+wind*1.72+seed)+.038*sin(37.4*across-T*3.+sin(x*6.));
  folds+=.19*sin(9.8*x-T*4.1+across*1.59)+.06*sin(23.*x-T*2.6+across*5.3);
  float billow=(.36+.64*root)*(.91+.19*sin(x*1.96-T*.8))*(1.-smoothstep(.61,1.,t));
  float w=width*billow;
  vec3 side=vec3(-sin(a),cos(a),0.);
  vec3 forward=vec3(0.,0.,1.);
  point+=w*(side*(across*cos(twist)-folds*sin(twist))+forward*(across*sin(twist)+folds*cos(twist)));
  point.xy+=.33*w*vec2(cos(a),sin(a))*sin(4.*across+5.*x-T);
  return point;
}
void main(){
  st=uv;
  float t=uv.x,y=uv.y*2.-1.;
  vec3 p=fabric(t,y);
  vec3 tangent=fabric(t+.00035,y)-p;
  vec3 side=fabric(t,y+.006)-p;
  wn=normalMatrix*normalize(cross(tangent,side));
  shade=sin(y*8.5+t*16.+clock)*.067;
  crush=p.z;
  type=thread.z;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const fs=shared+`
varying vec2 st;
varying vec3 wn;
varying float type,crush,shade;
void main(){
  vec3 n=normalize(wn);
  if(n.z<0.) n=-n;
  float d=dot(n,normalize(vec3(.35,.71,.52)));
  float g=hash21(gl_FragCoord.xy);
  float glint=pow(max(0.,dot(n,normalize(vec3(-.56,.12,.81)))),12.);
  float fres=pow(1.-max(n.z,0.),2.);
  float light=sat(.46*d+.49+shade+.071*g+.14*crush);
  vec3 color=mix(vec3(.19,.004,.017),vec3(1.,.055,.008),light);
  color+=vec3(.58,.154,.069)*(glint*.71+.88*fres);
  color+=vec3(.07,.015,.008)*(g-.5);
  color=mix(color,vec3(.025,.009,.014)+color*.17,dark*.9);
  if(type<.011){
    color=mix(vec3(.84,.021,.015),vec3(.23,.008,.014),dark);
  }
  color*=1.-.62*smoothstep(.48,1.,st.x);
  gl_FragColor=vec4(color,1.);
}`;

// One indexed mesh carries the long satin bands and their frayed selvedges.
export function silk(scene,U,waist) {
  const rand=seed(3800),uv=[],keys=[],spool=[],idx=[];
  function strip(base,width,phase,length,sheet,curl){
    const id=uv.length/2,steps=width>.01?204:128,across=width>.01?26:1;
    for(let i=0;i<=steps;i++) for(let j=0;j<=across;j++){
      uv.push(i/steps,j/across);
      keys.push(id,base,width,phase);
      spool.push(length,sheet,curl);
      const a=id+i*(across+1)+j,b=a+across+1;
      if(i<steps&&j<across)idx.push(a,b,a+1,a+1,b,b+1);
    }
  }
  strip(3.43,.132,.78,5.3,0,.94);
  strip(3.31,.056,1.05,4.7,-.2,1.08);
  strip(.51,.094,3.42,5.45,-.21,.97);
  strip(.67,.041,3.08,3.63,-.4,1.27);
  for(let i=0;i<17;i++){
    const side=i%2;
    strip((side?3.39:.5)+(rand()-.5)*.55,.0025+rand()*.005,(side?.81:3.31)+rand()*.85,
      2.7+rand()*3.75,rand()*2-1,.68+rand()*.72);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(uv.length*1.5),3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('thread',new T.Float32BufferAttribute(keys,4));
  geo.setAttribute('spool',new T.Float32BufferAttribute(spool,3));geo.setIndex(idx);
  const m=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:U,side:T.DoubleSide}));
  m.frustumCulled=false;scene.add(m);

  const bind=new T.Mesh(new T.PlaneGeometry(1,1,140,14),new T.ShaderMaterial({
    uniforms:U,side:T.DoubleSide,
    vertexShader:shared+`
    uniform float sea; varying float brightness;
    void main(){
      float angle=uv.x*17.1+clock*.35;
      float z=sin(angle),x=cos(angle);
      float y=.059+uv.x*.14+(uv.y-.5)*.074+sin(angle)*.042;
      float r=.201+.008*sin(21.*uv.y+angle)+.006*sin(40.*uv.y-angle);
      vec3 p=vec3(r*x-.018,y,.235*z);
      p*=(1.-smoothstep(.71,.91,lift))*(1.-sea);
      brightness=.75+.13*sin(21.*uv.y+angle)+.14*sin(40.*uv.y-angle)+.18*x;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,fragmentShader:shared+`
    varying float brightness;
    void main(){gl_FragColor=vec4(mix(vec3(.85,.037,.014),vec3(.21,.009,.012),dark)*brightness,1.);}`
  }));
  waist.add(bind);
}

// The thread ends stay on the animated wrists, ankles and torso. The far
// ends wind around the throat of the vortex as gravity takes over.
export function draglines(scene,U,anchors) {
  const coords=[],list=[],index=[];
  const rand=seed(15432);
  const len=102, ropes=53;
  for(let i=0;i<ropes;i++){
    const at=coords.length/3;
    const channel=i%6;
    const strand=(i+1)/ropes;
    const phase=rand()*TAU,range=.23+rand()*.79;
    for(let j=0;j<=len;j++)for(let side of [-1,1]){
      coords.push(j/len,side,channel);
      list.push(strand,phase,range);
      if(j<len && side===-1){
        const p=at+j*2;
        index.push(p,p+1,p+2,p+1,p+3,p+2);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geo.setAttribute('fiber',new T.Float32BufferAttribute(list,3));geo.setIndex(index);
  const points=anchors.map(()=>V());
  U.anchors={value:points};
  const web=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:U,side:T.DoubleSide,vertexShader:shared+`
    uniform vec3 anchors[6];
    attribute vec3 fiber;
    varying float glint,thick;
    vec3 cord(float t,vec3 start,float angle,float line){
      float u=t*line;
      float rnd=fiber.y;
      float w=(.095+.10*dark)*clock;
      float drift=sin(t*6.+clock*1.3+rnd)*.24;
      float curl=1.51*log(1.+u*.72);
      float theta=angle+cos(rnd)*.32+drift-.83*curl;
      float tug=sin(u*3.+rnd-clock*1.8)*.071;
      vec2 radius=vec2(cos(theta),sin(theta));
      vec2 lateral=vec2(-radius.y,radius.x);
      start.xy+=u*radius+lateral*(tug+.042*cos(11.*u-clock+rnd))*smoothstep(.0,.5,u);
      start.z+=u*(.44*sin(fiber.y*4.)-.08)+.27*u*cos(theta*1.31+clock*.67);
      return start;
    }
    void main(){
      int id=int(position.z);
      float a=-2.41;
      if(id==1)a=1.46;
      if(id==2)a=-1.23;
      if(id==3)a=.12;
      if(id==4)a=.36;
      if(id==5)a=2.65;
      vec3 start=(viewMatrix*vec4(anchors[id],1.)).xyz;
      a+=.16*sin(fiber.y+clock*.79);
      float pull=smoothstep(fiber.x*.60,.37+fiber.x*.61,dark);
      float line=(5.5+fiber.z*5.)*pull;
      float t=position.x;
      vec3 p=cord(t,start,a,line);
      vec3 dir=cord(t+.00065,start,a,line)-p;
      float width=(.0035+.012*pow(fiber.z,2.6))*(1.+t*1.8)*pull*(1.-smoothstep(.7,1.,t));
      p.xy+=width*position.y*normalize(vec2(-dir.y,dir.x)+vec2(1.e-7));
      glint=sin(fiber.y*7.8+clock*.46+t*22.);
      thick=fiber.z;
      gl_Position=projectionMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    varying float glint,thick;
    void main(){
      float v=pow(max(glint,0.),5.);
      vec3 ink=vec3(.033,.005,.011)+vec3(.14,.017,.008)*v;
      if(thick<.36)ink+=vec3(.76,.045,.01)*(.61+.39*v);
      gl_FragColor=vec4(ink,1.);
    }`
  }));
  web.frustumCulled=false;scene.add(web);
  return amount=>{
    web.visible=amount>.001;
    if(web.visible)anchors.forEach((p,i)=>p.getWorldPosition(points[i]));
  };
}
