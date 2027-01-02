import * as T from './three.js';
import {shared,seed,V,TAU,sin,cos} from './common.js';
export const pre=shared+`
uniform float time,wait,fade,sea,market,wager,crush,field,distanceToBody,wide;
uniform vec3 sun,eye;
uniform sampler2D pages;
const float PI=3.14159265,TAU=6.2831853;
vec3 patina(vec3 p,vec3 n,vec3 v,float gold,float age){
  vec3 l=normalize(vec3(.38,.85,.24));
  vec3 r=reflect(-v,n);
  float spec=pow(sat(dot(n,normalize(l+v))),23.);
  float rim=pow(1.-abs(dot(v,n)),3.);
  float diffuse=dot(l,n)*.37+.46;
  float shadow=.18+.82*smoothstep(-.81,.4,n.y);
  float stripes=.6*pow(abs(r.y),5.)+.42*pow(sat(dot(r,normalize(vec3(-1.,.2,.3)))),25.)+ .35*smoothstep(.85,.94,r.x);
  float rough=texture2D(grain,p.xy*.29+p.z*.16).a;
  vec3 bronze=vec3(1.,.64,.29)*(.055+diffuse*.29+stripes+rim*.52)+vec3(1.,.89,.59)*spec;
  vec3 coal=vec3(.14,.139,.151)*diffuse+vec3(.48,.48,.49)*(.24*stripes+rim*.43+spec*.46);
  vec3 pigment=mix(coal,bronze,gold);
  return pigment*(.77+.4*rough)*mix(1.,shadow,.49)*age;
}
`;
export const cast=pre+`
attribute vec4 randoms;
attribute float idx;
varying vec3 n,v,p;
varying vec2 st;
varying float kind,ao;
void expose(vec3 pos,vec3 normalAt){
  p=pos;st=uv;
  vec4 mv=modelViewMatrix*vec4(pos,1.);
  v=-mv.xyz;n=normalMatrix*normalAt;
  gl_Position=projectionMatrix*mv;
}`;
export const metal=pre+`
varying vec3 n,v,p;
varying float kind,ao;
void main(){
  vec3 color=patina(p,normalize(n),normalize(v),kind,ao);
  if(kind>1.5)color=mix(vec3(.3,.005,.003),vec3(1.,.095,.016),color.r+.12);
  gl_FragColor=vec4(color,1.);
}`;
export function group(parent){
  const g=new T.Group();parent.add(g);return g;
}
export function mesh(parent,geo,uniforms,vertexShader,fragmentShader,opts={}){
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide,...opts});
  const object=new T.Mesh(geo,mat);
  object.frustumCulled=false;parent.add(object);return object;
}
export function batch(parent,geometry,count,U,vertex,fragment=metal,opts={}){
  const geo=new T.InstancedBufferGeometry();
  geo.index=geometry.index;geo.attributes={...geometry.attributes};geo.instanceCount=count;
  const values=[],ids=[],rng=seed(361397+count);
  for(let i=0;i<count;i++){values.push(rng(),rng(),rng(),rng());ids.push(i)}
  geo.setAttribute('randoms',new T.InstancedBufferAttribute(new Float32Array(values),4));
  geo.setAttribute('idx',new T.InstancedBufferAttribute(new Float32Array(ids),1));
  return mesh(parent,geo,U,cast+vertex,fragment,opts);
}
export function trim(parent,U,r,w,gold=1){
  return mesh(parent,new T.TorusGeometry(r,w,10,256),U,cast+`
    void main(){kind=${gold.toFixed(3)};ao=1.;expose(position,normal);}`,metal);
}
export function ticker(parent,U,N,r,width,length,height,major=5){
  const g=new T.BoxGeometry(width,length,height);
  return batch(parent,g,N,U,`
    void main(){
      float a=idx*TAU/${N}.;
      vec3 b=position,m=normal;
      float big=1.-step(.5,mod(idx,${major}.));
      b.y*=(.29+.71*big);
      b.y+=${r.toFixed(3)};
      b.xy=rot(a)*b.xy;m.xy=rot(a)*m.xy;
      kind=.8+.2*big;ao=.74+.28*big;
      expose(b,m);
    }`);
}
// Fine suspended particles preserve the depth between occluding surfaces.
export function motes(parent,U,amount){
  const rng=seed(143);
  const geo=new T.BufferGeometry(),xyz=[];
  for(let i=0;i<amount;i++)xyz.push(rng()*32-16,rng()*28-14,rng()*32-16);
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  const material=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:pre+`
    uniform float pixel;
    varying vec4 tint;
    void main(){
      vec3 b=position;
      float h=fract(21.61*b.x+331.17*b.z);
      float t=clock*.19;
      b.y=mod(b.y+(t*(1.+h)+min(time,77.)*.95)+14.,28.)-14.;
      b.xz=rot(.19*t)*b.xz;
      b+=vec3(cos(t+b.z),sin(t*1.21+b.x),sin(2.*t+b.y))*.38;
      vec4 mv=modelViewMatrix*vec4(b,1.);
      gl_Position=projectionMatrix*mv;
      float size=clamp(pixel*(.3+pow(h,6.)*2.4)*13./max(1.,-mv.z),1.,26.);
      gl_PointSize=size;
      vec3 color=mix(vec3(.052,.027,.021),vec3(1.,.8,.47),step(.51,fract(27.*h)));
      if(fract(h*17.)>.79)color=vec3(.97,.084,.026);
      tint=vec4(color,(.37+.5*h)*smoothstep(.5,3.,-mv.z)*(1.-smoothstep(11.,20.,-mv.z))*(1.-.8*sea));
    }`,fragmentShader:`
    varying vec4 tint;
    void main(){gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.18,.52,length(gl_PointCoord-.5))));}
    `});
  const m=new T.Points(geo,material);m.frustumCulled=false;parent.add(m);
}
