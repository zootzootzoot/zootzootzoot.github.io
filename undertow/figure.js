import * as T from './three.js';
import {V,sin,cos,TAU,PI,abs,pow,lerp,smooth,shared,seed} from './common.js';

// Local coordinates are metres. +X is forward and the right side faces +Z.
const vert=`
varying vec3 n,v,p;
void main(){
  p=position;
  vec4 mv=modelViewMatrix*vec4(position,1.);
  n=normalMatrix*normal;
  v=-mv.xyz;
  gl_Position=projectionMatrix*mv;
}`;
const frag=shared+`
uniform vec3 dye;
uniform float sheen,sea,market;
varying vec3 n,v,p;
void main(){
  vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
  vec3 V=normalize(v);
  vec3 L=normalize(vec3(.54,.72,-.88));
  float edge=pow(1.-abs(dot(V,N)),3.);
  float key=max(0.,dot(N,L));
  float grainy=texture2D(grain,vec2(p.x*.73+p.z,p.y*1.4)).a;
  float diffuse=.29+.26*N.y+.2*N.x+key*.73;
  vec3 base=dye*max(.18,diffuse)*(.83+.27*grainy);
  vec3 fire=mix(vec3(1.,.928,.786),vec3(1.,.126,.029),dark);
  vec3 cool=mix(vec3(.51,.66,.76),vec3(.45,.041,.018),dark);
  float glossy=pow(max(0.,dot(normalize(L+V),N)),14.);
  vec3 rim=fire*(key*key*.36+glossy*.36+.52*edge*key)
    +cool*(edge*.28+.1*pow(max(0.,-N.x),4.));
  base=mix(base,base*vec3(1.5,.29,.13),dark*.8);
  rim+=vec3(.38,.8,.94)*(market+.83*sea)*(.96*edge+.17*key);
  gl_FragColor=vec4(base+rim*sheen*(.82+.3*grainy),1.);
}`;

function part(parent,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
function solid(parent,geo,mat){
  const mesh=new T.Mesh(geo,mat);parent.add(mesh);return mesh;
}
const oval=new T.SphereGeometry(1,18,14);
function ellipsoid(parent,mat,x,y,z,a,b,c){
  const m=solid(parent,oval,mat);m.position.set(x,y,z);m.scale.set(a,b,c);return m;
}
// Each cross section sets the rear edge, front edge and half-width. Extra
// cross sections carry fabric folds over the shoulder, knee and cuff.
function form(parent,mat,profile,fold=0,phase=0,segments=36,detail=3){
  let vertices=[],idx=[];
  const ring=(profile.length-1)*detail+1;
  for(let i=0;i<ring;i++){
    const k=Math.min(profile.length-2,Math.floor(i/detail)),f=i/detail-k;
    const [y,back,front,width,offset,tip]=[0,1,2,3,4,5].map(j=>lerp(profile[k][j]||0,profile[k+1][j]||0,f));
    for(let a=0;a<segments;a++) {
      const ang=TAU*a/segments;
      const b=sin(ang),c=cos(ang);
      const w=fold*(.41*sin(7*ang+y*17)+.27*cos(10*ang-y*24+phase)+.22*sin(18*ang-17*y)
        +.69*sin(91*y+phase+sin(3*ang+y*11)*1.85)+.24*sin(162*y+8*ang+phase));
      vertices.push((front+back)*.5+c*((front-back)*.5+w)+tip*pow(Math.max(0,c),18),y+fold*.56*cos(ang*3+8*y),offset+b*(width+w));
      if(i){
        const a0=(i-1)*segments+a,b0=(i-1)*segments+(a+1)%segments;
        idx.push(a0,a0+segments,b0,b0,a0+segments,b0+segments);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(idx);geo.computeVertexNormals();return solid(parent,geo,mat);
}

export function figure(root,U){
  const random=seed(63947);
  const material=(rgb,k)=>new T.ShaderMaterial({
    vertexShader:vert,fragmentShader:frag,side:T.DoubleSide,
    uniforms:{...U,dye:{value:V(...rgb)},sheen:{value:k}}
  });
  const skin=material([.195,.151,.139],.96),hair=material([.05,.043,.05],.58);
  const fabric=material([.132,.146,.16],.8), pants=material([.098,.104,.123],.78);
  const shoe=material([.086,.071,.074],.98),sole=material([.16,.147,.13],.69);
  const body=part(root),spine=part(body),torso=part(spine,0,.19);
  ellipsoid(spine,pants,0,-.004,0,.136,.14,.163);
  form(spine,fabric,[[-.07,-.112,.105,.155],[-.052,-.15,.133,.19],[-.032,-.145,.13,.19],[.01,-.153,.145,.193],[.026,-.14,.125,.187],[.062,-.138,.138,.189],[.088,-.153,.145,.199],[.133,-.176,.149,.211],[.191,-.183,.153,.2],[.225,-.17,.15,.194],[.25,-.165,.14,.189]],.008,0,44,4);
  form(torso,fabric,[[-.05,-.167,.135,.194],[-.012,-.18,.146,.199],[.048,-.187,.159,.203],[.13,-.166,.162,.204],[.21,-.161,.163,.216],[.28,-.147,.154,.226],[.316,-.124,.134,.23],[.361,-.098,.111,.202],[.377,-.085,.092,.159],[.404,-.077,.084,.096],[.405,-.042,.056,.063]],.005,2,48,6);
  const neck=part(torso,0,.374);
  ellipsoid(neck,skin,.018,.058,0,.077,.139,.069).rotation.z=-.2;
  const head=part(neck,.045,.172);
  form(head,skin,[
    [-.115,.052,.091,.029],[-.104,.001,.106,.044],[-.079,-.036,.109,.059],[-.074,-.057,.11,.063],
    [-.068,-.069,.118,.066],[-.062,-.072,.116,.068],[-.056,-.078,.12,.07],[-.048,-.088,.115,.073],
    [-.042,-.095,.111,.077,0,.006],[-.035,-.10,.106,.081,0,.028],[-.029,-.103,.104,.082,0,.032],
    [-.004,-.111,.099,.084,0,.016],[.007,-.113,.097,.086,0,.01],[.018,-.113,.108,.088,0,.001],
    [.036,-.11,.106,.087],[.08,-.092,.096,.079],[.116,-.052,.063,.058],[.125,-.01,.025,.025]
  ],0,0,52,1);
  for(const side of [-1,1]){
    ellipsoid(head,skin,-.014,-.017,.084*side,.018,.032,.011).rotation.z=-.28;
    ellipsoid(head,hair,.093,.01,.035*side,.009,.005,.026);
  }
  ellipsoid(head,hair,-.026,.055,0,.123,.109,.114);
  ellipsoid(head,hair,-.087,.003,0,.065,.099,.089);
  for(let i=0;i<97;i++){
    const a=TAU*random(),b=random()*1.73;
    const cx=.101*cos(a)*sin(b)-.025,cy=.055+.092*cos(b),cz=.10*sin(a)*sin(b);
    const m=ellipsoid(head,hair,cx,cy,cz,.021+random()*.025,.031+random()*.044,.022+random()*.013);
    m.rotation.z=.46+random()*1.02;m.rotation.x=cz*7;
  }
  // Loose locks drape away from the scalp.
  const locks=[];
  for(let i=0;i<75;i++){
    const a=random()*TAU,b=.45+random()*1.4;
    const x=.108*cos(a)*sin(b)-.035,y=.075+.095*cos(b),z=.101*sin(a)*sin(b);
    const h=.037+random()*.057;
    const m=form(head,hair,[[0,-.011,.011,.012],[h*.36,-.01,.01,.007],[h*.7,-.004,.006,.004],[h,.006,.007,.0008]],0,0,5,1);
    m.position.set(x,y,z);m.rotation.x=z*8;
    locks.push([m,.46+random()*.86]);
  }

  function leg(side){
    const hip=part(body,0,-.01,.09*side);
    const knee=part(hip,0,-.443);
    const ankle=part(knee,0,-.429);
    form(hip,pants,[[-.488,-.038,.046,.038],[-.46,-.061,.077,.066],[-.425,-.065,.092,.073],[-.395,-.081,.091,.071],[-.377,-.079,.087,.073],[-.34,-.088,.096,.081],[-.25,-.097,.11,.089],[-.166,-.104,.119,.096],[-.095,-.11,.125,.101],[-.02,-.13,.12,.1],[.046,-.104,.09,.082],[.094,-.043,.05,.047]],.0047,side,32,5);
    form(knee,pants,[[-.429,-.043,.041,.043],[-.408,-.062,.054,.055],[-.39,-.061,.053,.06],[-.375,-.056,.049,.058],[-.347,-.066,.065,.069],[-.32,-.054,.066,.063],[-.283,-.07,.06,.065],[-.205,-.084,.061,.074],[-.135,-.098,.062,.08],[-.066,-.088,.068,.074],[-.033,-.075,.069,.074],[.002,-.063,.084,.068],[.034,-.048,.052,.043]],.0053,side*2,32,4);
    form(ankle,shoe,[[-.081,-.087,.189,.062],[-.057,-.088,.196,.062],[-.038,-.091,.187,.063],[-.021,-.088,.163,.062],[-.007,-.085,.109,.061],[.028,-.077,.07,.061],[.049,-.067,.049,.055],[.055,-.056,.039,.048]],.002,side,32,2);
    form(ankle,sole,[[-.103,-.074,.174,.059],[-.097,-.087,.2,.064],[-.082,-.092,.203,.067],[-.071,-.09,.194,.064]],.0008,1,32,2);
    ellipsoid(ankle,sole,.053,-.102,0,.13,.006,.057);
    for(let i=0;i<4;i++)ellipsoid(ankle,sole,.072+.015*i,.023-.011*i,0,.006,.005,.049);
    return {hip,knee,ankle};
  }
  function arm(side){
    const upper=part(torso,0,.312,.209*side),lower=part(upper,0,-.313),hand=part(lower,0,-.267);
    form(upper,fabric,[[-.358,-.044,.039,.052],[-.328,-.078,.069,.073],[-.294,-.072,.079,.072],[-.279,-.066,.07,.079],[-.218,-.077,.088,.083],[-.176,-.081,.086,.081],[-.092,-.086,.086,.085],[-.022,-.092,.093,.09],[.023,-.087,.083,.085],[.048,-.069,.061,.069],[.063,-.047,.043,.047],[.071,-.008,.008,.009]],.005,side,32,4);
    form(lower,fabric,[[-.233,-.053,.049,.052],[-.203,-.058,.051,.054],[-.187,-.06,.049,.053],[-.178,-.065,.062,.063],[-.164,-.058,.068,.069],[-.127,-.069,.067,.069],[-.083,-.074,.075,.075],[-.045,-.079,.077,.078],[-.014,-.073,.07,.069],[.013,-.061,.059,.059],[.042,-.045,.043,.041]],.0055,side*.5,32,4);
    ellipsoid(lower,skin,0,-.238,0,.034,.078,.032);
    form(hand,skin,[[-.105,-.044,.037,.014],[-.088,-.048,.048,.022],[-.055,-.041,.046,.027],[-.019,-.033,.035,.023],[.026,-.032,.031,.023]],0,0,16,2);
    for(let i=0;i<4;i++){
      const l=[.068,.082,.091,.081][i],x=(i-1.5)*.023;
      const finger=form(hand,skin,[[0,-.01,.01,.01],[l*.42,-.009,.009,.009],[l*.75,-.007,.007,.007,side*.008],[l*.96,-.006,.006,.006,side*.017],[l,-.002,.002,.002,side*.018]],0,0,8,1);
      finger.position.set(x,-.088+(i===0?.013:0),0);
      finger.rotation.z=PI+x*6;
      finger.rotation.x=side*(.045*i+.13);
    }
    const thumb=ellipsoid(hand,skin,.052,-.063,-side*.017,.013,.044,.014);
    thumb.rotation.z=.62;
    return {upper,lower,hand};
  }
  const near=leg(1),far=leg(-1),a=arm(1),b=arm(-1);
  root.userData.waist=spine;
  root.userData.anchors=[a.hand,b.hand,near.ankle,far.ankle,spine,torso];
  return function pose(t,deep,free,effort){
    const drag=deep,reach=effort*(1-.6*free);
    const idle=sin(.67*t),pulse=sin(.94*t+1.55);
    body.position.set(.026*idle,.042*pulse-.025*drag,.04*idle);
    body.rotation.order='ZXY';
    body.rotation.set(.08+.19*pulse,-.30+sin(.39*t)*.17-.04*drag-1.15*free,
      .30+.085*idle-.34*reach+1.04*drag-.97*free);
    const unfurl=smooth(.22,1,free);
    body.rotation.y=lerp(body.rotation.y,1.36+.12*idle,unfurl);
    body.rotation.z=lerp(body.rotation.z,-.15+.09*idle,unfurl);
    body.rotation.x=lerp(body.rotation.x,.16+.08*pulse,unfurl);
    spine.rotation.z=.11-.17*drag-.12*reach;
    torso.rotation.z=-.035-.31*drag-.15*free;
    neck.rotation.z=.31+.084*pulse-.74*drag+.09*reach;
    head.rotation.y=.13+.16*idle;
    for(let i=0;i<locks.length;i++) locks[i][0].rotation.z=locks[i][1]+.17*sin(3*t+i);
    near.hip.rotation.set(-.16,.085,-.04+.13*idle+.53*drag+.24*reach);
    near.knee.rotation.z=-.64+.11*pulse-.33*drag;
    near.ankle.rotation.z=-.48+.07*pulse;
    far.hip.rotation.set(.20,-.07,1.04+.13*pulse+.49*drag-.38*reach-.35*free);
    far.knee.rotation.z=-1.09+.11*idle-.22*drag;
    far.ankle.rotation.z=-.54-.07*idle;
    a.upper.rotation.set(-.52+.12*pulse-.3*free,0,-1.14+.17*idle+.8*drag-.22*free);
    a.lower.rotation.z=.17+.09*pulse+.25*drag;
    a.hand.rotation.set(-.12,-.43,.26+.19*idle);
    b.upper.rotation.set(.59+.18*idle-.36*reach,0,.62+.13*pulse+1.3*reach+.52*drag+.82*free);
    b.lower.rotation.z=.44+.10*idle+.36*drag-.21*reach;
    b.hand.rotation.set(.4,.46,-.20+.23*pulse);
    for(const [arm,side] of [[a,1],[b,-1]]){
      arm.upper.rotation.x=lerp(arm.upper.rotation.x,-side*(1.04+.17*pulse),unfurl);
      arm.upper.rotation.z=lerp(arm.upper.rotation.z,-.36+.15*idle,unfurl);
      arm.lower.rotation.z=lerp(arm.lower.rotation.z,.24,unfurl);
      arm.lower.rotation.x=side*.17*unfurl;
    }
    const time=U.time.value;
    const tension=smooth(4,16,time)*(1-smooth(64,76,time));
    const panic=smooth(17,30,time)*(1-smooth(65,75,time));
    a.upper.rotation.z+=tension*(.51*sin(t*.91)-.31);
    b.upper.rotation.z+=tension*(.46+.58*cos(t*.87));
    a.lower.rotation.z+=tension*(.34+.42*sin(1.27*t));
    near.knee.rotation.z+=panic*.43*sin(t*1.42);
    far.hip.rotation.z-=panic*.59*(.62+.58*sin(t*1.59));
    neck.rotation.z-=panic*.26*sin(t*.98);
    if(time>76.35){
      const sink=1-smooth(90,98,time);
      const pull=smooth(89.7,92,time)*(1-smooth(96,103,time));
      const stand=smooth(108,120,time);
      body.rotation.z=lerp(body.rotation.z,1.53+.036*pulse,sink);
      body.rotation.x=lerp(body.rotation.x,-.41,sink);
      near.hip.rotation.z=lerp(near.hip.rotation.z,.38,sink);
      far.hip.rotation.z=lerp(far.hip.rotation.z,.65,sink);
      b.upper.rotation.z=lerp(b.upper.rotation.z,1.29,sink);
      a.upper.rotation.z=lerp(a.upper.rotation.z,.12,sink);
      b.upper.rotation.z=lerp(b.upper.rotation.z,2.55-body.rotation.z,pull);
      b.lower.rotation.z=lerp(b.lower.rotation.z,.27,pull);
      body.position.y=lerp(body.position.y,0.,stand);
      body.position.x*=1.-stand;body.position.z*=1.-stand;
      body.rotation.x=lerp(body.rotation.x,0,stand);
      body.rotation.y=lerp(body.rotation.y,1.57,stand);
      body.rotation.z*=1.-stand;
      spine.rotation.z=lerp(spine.rotation.z,.016*pulse,stand);
      torso.rotation.z*=1.-stand;
      neck.rotation.z=lerp(neck.rotation.z,.04+.078*idle,stand);
      for(const leg of [near,far]){
        leg.hip.rotation.z=lerp(leg.hip.rotation.z,leg===near?.065:.21,stand);
        leg.knee.rotation.z=lerp(leg.knee.rotation.z,leg===near?-.13:-.25,stand);
        leg.ankle.rotation.z=lerp(leg.ankle.rotation.z,.03,stand);
        leg.hip.rotation.x=lerp(leg.hip.rotation.x,leg===near?-.084:.084,stand);
      }
      for(const arm of [a,b]){
        arm.upper.rotation.z=lerp(arm.upper.rotation.z,-.16+.05*pulse,stand);
        arm.lower.rotation.z=lerp(arm.lower.rotation.z,.25,stand);
        arm.upper.rotation.x=lerp(arm.upper.rotation.x,(arm===a?-1:1)*(.16+.09*idle),stand);
      }
    }
  }
}
