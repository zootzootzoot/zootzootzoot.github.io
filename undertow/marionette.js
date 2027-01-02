import * as T from './three.js';
import {V,TAU,PI,sin,cos,smooth,lerp,seed} from './common.js';
import {cast,pre,group,mesh,batch,trim,ticker} from './casting.js';

// Quantized iso-surface of the hand. The fourth channel is baked ambient occlusion.
async function carve(){
  const data=await (await fetch(new URL('./media/hand.bin',import.meta.url))).arrayBuffer();
  const [n,m]=new Uint32Array(data,0,2);
  const geo=new T.BufferGeometry();
  const p=Float32Array.from(new Int16Array(data,8,3*n),x=>x/7650);
  geo.setIndex(new T.BufferAttribute(new Uint16Array(data,8+10*n,m),1));
  geo.setAttribute('position',new T.BufferAttribute(p,3));
  geo.setAttribute('normal',new T.BufferAttribute(new Int8Array(data,8+6*n,3*n),3,true));
  geo.setAttribute('cavity',new T.BufferAttribute(new Uint8Array(data,8+9*n,n),1,true));
  return geo;
}
const skin=pre+`
varying vec3 n,v,p;
varying float ao;
void main(){
  vec3 N=normalize(n);
  vec3 d=normalize(v);
  vec2 q=p.xy*vec2(.21,.29)+p.z*vec2(.1,.17);
  vec4 a=texture2D(grain,.071*q);
  vec4 b=texture2D(grain,.43*q+.065*a.rr);
  float s=dot(a-.5,vec4(3.3,1.3,.65,.28))+dot(b-.5,vec4(.32,.15,.09,.027));
  float fleck=texture2D(grain,p.yz*1.21+p.x*.148).a;
  float vein=smoothstep(.033,.001,abs(s-.39))+.53*smoothstep(.024,.001,abs(s+.63));
  float gold=clamp(vein*.91+.11*(b.x-.5)+.22*pow(fleck,12.),0.,1.);
  vec3 col=patina(p,N,d,gold,ao)*vec3(.92,.91,.98);
  float glint=pow(max(0.,dot(N,normalize(vec3(-.8,.46,-.32)))),2.);
  col+=vec3(.74,.56,.38)*glint*(.47+.22*fleck);
  col+=vec3(.28,.009,.001)*pow(max(0.,dot(normalize(vec3(1.,-.72,.06)),N)),3.)*(.86+sin(clock)*.14);
  col*=.9+.16*fleck+.08*s;
  gl_FragColor=vec4(col*ao,1.);
}`;
const tips=[[3.36,-.71,.687],[2.63,-1.37,.195],[1.99,-1.4,-.08],[1.56,-1.22,-.54],[1.99,-1.27,1.23]];
function thread(scene,U,roots,anchors){
  const picks=[1,5,0,4,4,2,3,4,0,1];
  const ends=roots.map(()=>V()),starts=roots.map(()=>V());
  const strings=batch(scene,new T.PlaneGeometry(1,1,1,90),48,{...U,ends:{value:ends},starts:{value:starts}},`
  uniform vec3 ends[10],starts[10];
  varying float fire;
  void main(){
    int id=int(mod(idx,10.));float t=uv.y;
    vec3 a=starts[id],b=ends[id];
    float fray=step(9.5,idx);
    float release=smoothstep(14.2,19.,time);
    vec3 mid=mix(a,b,t);
    float phase=randoms.x*18.+clock*1.4;
    mid.y-=sin(t*PI)*(.025+.18*randoms.y+release*1.5);
    mid.xz+=sin(t*PI)*(.009+fray*.115+release*.39)*vec2(sin(phase+t*4.),cos(t*PI+phase));
    vec4 pos=modelViewMatrix*vec4(mid,1.);
    vec3 tang=mat3(modelViewMatrix)*(b-a);
    pos.xy+=normalize(vec2(-tang.y,tang.x))*(.014+.017*randoms.x)*position.x*(1.-.82*fray)*(1.-release);
    gl_Position=projectionMatrix*pos;
    fire=.67+.33*cos(phase+13.*t);
  }`,`varying float fire;
  void main(){gl_FragColor=vec4(fire,.023,.007,1.);}`);
  return ()=>{
    for(let i=0;i<10;i++){
      roots[i].getWorldPosition(starts[i]);
      anchors[picks[i]].getWorldPosition(ends[i]);
    }
  };
}
export async function marionette(scene,U,anchors){
  const shape=await carve();
  const hall=group(scene),hands=[],tipsWorld=[];
  for(let i=0;i<2;i++){
    const hand=group(hall);hands.push(hand);
    mesh(hand,shape,U,cast+`attribute float cavity;
    void main(){ao=cavity;expose(position,normal);}`,skin);
    for(const [x,y,z] of tips){
      const tip=group(hand);tip.position.set(x,y,z);tipsWorld.push(tip);
    }
    for(const [x,r,w] of [[-.078,.67,.023],[-.169,.694,.041],[-.27,.71,.014],[-.376,.725,.016]]){
      const jewel=trim(hand,U,r,w);
      jewel.rotation.y=PI*.5;jewel.scale.y=.7;jewel.position.x=x;
    }
    for(let k=-1;k<=1;k++){
      const ring=trim(hand,U,.167,k===0?.025:.009,k===0?1:2);
      ring.position.set(2.873+k*.049,-.116-k*.035,.675);
      ring.quaternion.setFromUnitVectors(V(0,0,1),V(.48,-.34,.05).normalize());
    }
  }
  const threadUpdate=thread(hall,U,tipsWorld,anchors);
  const dial=group(hall);
  for(const [r,w] of [[2.74,.022],[2.8,.009],[3.1,.034],[3.24,.011],[3.95,.008],[4.62,.017]])trim(dial,U,r,w);
  ticker(dial,U,240,2.95,.018,.65,.11);
  ticker(dial,U,72,3.94,.043,.55,.08,6);
  batch(dial,new T.SphereGeometry(.061,16,10),12,U,`
    void main(){float a=TAU*idx/12.;vec3 b=position;
    b.xy+=vec2(cos(a),sin(a))*3.46;kind=2.;ao=1.;expose(b,normal);}
  `);
  return (t,c,mobile)=>{
    hall.visible=t<23;
    if(!hall.visible)return;
    let pull=smooth(10,21,t);
    const y=smooth(14,23,t)*22;
    const y0=1.88+.27*mobile;
    for(let i=0;i<2;i++){
      let g=hands[i],sg=i?-1:1;
      g.position.set(-sg*(3.83-.35*mobile+1.25*pull+.22*sin(.4*c+2*i)),
        sg*(y0+sin(c*.56+i*2)*.118+.75*pull)+y,i?-.72:.15);
      g.rotation.set(-.46+.13*sin(c*.35+i),sg*(.07+.12*cos(.33*c+i)),(i?PI:0)+.045+.075*sin(c*.4+i*1.78));
    }
    dial.position.set(0,y,-2.66);
    dial.rotation.set(.22*sin(.21*c),.31*cos(.24*c),.084*c);
    threadUpdate();
  };
}
