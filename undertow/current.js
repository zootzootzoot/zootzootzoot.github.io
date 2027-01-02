import * as T from './three.js';
import {shared,seed,TAU,PI,cos,sin,sqrt,abs,pow} from './common.js';

// The tunnel is a family of folded streams, each carried on a slightly
// different current. Distance is logarithmic so the inner streams wind faster.
const flow=shared+`
uniform float lens, pixel,cards,time;
const float TAU=6.283185307;
vec3 spiral(float radius,float angle,float z,float seed){
  float r=radius*(1.-dark*.17+lift*lift*2.25);
  float phi=angle-1.61*log(radius)+.061*clock+.38*journey;
  phi+=.22*sin(angle*2.+clock*.13+z*.34)+.12*sin(3.*radius-clock*.22+seed*.2);
  r*=1.+.057*sin(6.*phi+clock*.32+z*.19)+.088*cos(angle*3.-clock*.14);
  vec2 center=vec2(cos(phi),sin(phi))*r;
  center.x*=1.26;
  center=rot(-.28+depth*.37)*center;
  center+=.055*vec2(cos(phi*3.1+clock*.35+z*.57),sin(phi*4.7+clock*.36));
  center+=tilt*(.21+.058*z);
  return vec3(center*(1.-z/lens),z-lens);
}
`;
export function dust(scene,U,small){
  const random=seed(3399),count=small?46000:98000;
  const marks=[],dims=[];
  const gauss=()=>random()+random()+random()+random()-2;
  for(let i=0;i<count;i++){
    const stream=i%37, b=stream*.69;
    const roll=random(),kind=roll<.14?0:roll<.72?1:2;
    const r0=(kind===0?.32:kind===1?.87:1.57);
    const width=kind===0?1:kind===1?.16:.04;
    const radius=r0+random()*(kind===0?5.9:4.3)+gauss()*.145;
    const base=stream%3*2.094+.33*sin(b)+gauss()*width;
    const z=sin(b*5.8)*1.26+gauss()*(kind===2?.14:1.7);
    marks.push(radius,base,z,b);
    dims.push(random(),random(),random(),kind);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('shape',new T.Float32BufferAttribute(dims,4));
  // Three reserves position.xyz. Pack the fourth coordinate separately.
  const pos=[],strands=[];
  for(let i=0;i<count;i++){
    pos.push(marks[4*i],marks[4*i+1],marks[4*i+2]);
    strands.push(marks[4*i+3]);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('strand',new T.Float32BufferAttribute(strands,1));
  const shader=new T.ShaderMaterial({
    uniforms:U,transparent:true,depthWrite:false,
    vertexShader:flow+`
    attribute float strand;
    attribute vec4 shape;
    varying vec4 tint;
    varying float soft;
    void main(){
      float a=position.y;
      float x=position.x;
      float seed=shape.x*TAU;
      float fine=shape.w;
      float c=clock*.051+journey*.48;
      float phase=fract((x-.1)/5.-c*(.37+.13*sin(strand)));
      float r=.79+phase*5.0;
      float spread=sin(1.3*strand+clock*.06+phase*TAU)*.17+sin(2.3*strand+phase*17.)*.044;
      float z=position.z+.67*cos(phase*TAU*2.+strand);
      a+=spread;
      vec3 p=spiral(r,a,z,strand);
      float k=(shape.w==0.?1.:.1)*(.15+.17*shape.x);
      p.xy+=vec2(cos(seed+clock*.46),sin(seed+clock*.51))*k;
      p.xy+=vec2(sin(6.*p.y+clock*.37+strand),cos(5.*p.x+clock*.26))*.028;
      gl_Position=projectionMatrix*vec4(p,1.);
      float boundary=smoothstep(0.,.16,phase)*(1.-smoothstep(.81,1.,phase));
      float sparkle=pow(shape.z,17.);
      float bright=step(.69,shape.y);
      float flicker=.4+.6*smoothstep(.2,.9,sin(seed*15.+clock*2.6));
      vec3 light=mix(vec3(.97,.95,.858),vec3(1.,.195,.031),dark);
      vec3 color=mix(vec3(.012,.012,.016),light*flicker,bright);
      if(shape.y<.038) color=vec3(.88,.065,.009);
      float diameter=(1.08+sparkle*3.+shape.y*.5)*pixel*7./max(-p.z,1.);
      soft=smoothstep(3.,9.,diameter);
      gl_PointSize=clamp(diameter,1.,14.);
      tint=vec4(color,(.3+.57*shape.x)*boundary*min(1.,diameter)*(1.-smoothstep(.48,1.,lift)));
    }`,
    fragmentShader:`
    varying vec4 tint;
    varying float soft;
    void main(){
      float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.13,.65,r))*(1.-.73*soft));
    }`
  });
  const points=new T.Points(geo,shader);points.frustumCulled=false;points.renderOrder=3;scene.add(points);
}

function field(geometry,count,rand){
  const geo=new T.InstancedBufferGeometry();
  geo.index=geometry.index;geo.attributes=geometry.attributes;geo.instanceCount=count;
  const samples=[],axis=[];
  for(let i=0;i<count;i++){
    samples.push(rand(),rand(),rand(),rand());
    axis.push(rand(),rand(),rand(),i);
  }
  geo.setAttribute('samples',new T.InstancedBufferAttribute(new Float32Array(samples),4));
  geo.setAttribute('axis',new T.InstancedBufferAttribute(new Float32Array(axis),4));
  return geo;
}
function spawn(scene,geo,U,vs,fs,transparent=false){
  const material=new T.ShaderMaterial({uniforms:U,vertexShader:flow+'\nattribute vec4 samples,axis;\n'+vs,fragmentShader:shared+fs,transparent,side:T.DoubleSide,depthWrite:!transparent});
  const thing=new T.Mesh(geo,material);
  thing.frustumCulled=false;scene.add(thing);return thing;
}

export function flakes(scene,U,small){
  const ground=new T.PlaneGeometry(1,1,1,1);
  spawn(scene,field(ground,small?1950:4100,seed(1305)),U,`
  varying vec3 pigment;
  void main(){
    float t=clock*.055*(1.+.28*samples.x)+journey*.23;
    float phase=fract(axis.x-t*.51);
    float r=.98+phase*5.2;
    float a=samples.y*TAU+sin(phase*8.+axis.y)*.31;
    float z=mix(-4.,2.83,axis.z)+sin(phase*6.2+samples.x);
    vec3 p=spiral(r,a,z,samples.x);
    float scale=pow(axis.y,5.)*.073+.009;
    scale*=smoothstep(0.,.19,phase)*(1.-smoothstep(.82,1.,phase));
    scale*=1.-smoothstep(.15,.81,lift);
    vec3 flake=vec3(position.x*(.23+.48*samples.w),position.y,0.);
    flake.xy+=vec2(.13,.16)*sign(position.x*position.y)*samples.z;
    flake.yz=rot(axis.y*TAU+clock*(.6+samples.w))*flake.yz;
    flake.xy=rot(a+cos(clock*1.4+TAU*samples.w)*2.)*flake.xy;
    p+=cards*scale*flake;
    float value=samples.z<.86?.017+.071*samples.z: .34+.43*sin(samples.z*31.+clock*1.72);
    pigment=mix(vec3(value),vec3(value*.92,value*.126,value*.021),dark);
    if(samples.z<.07) pigment=vec3(.78,.05,.014)*(.3+.7*axis.y);
    gl_Position=projectionMatrix*vec4(p,1.);
  }`,`
  varying vec3 pigment;
  void main(){gl_FragColor=vec4(pigment,1.);}`);
}

// Print the nine temptations onto a single atlas. No DOM labels or cards:
// the words and pictures live on the two faces of each flying sheet.
async function printingPress(texture){
  const load=src=>{const image=new Image();image.src=src;return image.decode().then(()=>image)};
  const font=new FontFace('Press','url(fonts/anton-latin-400-normal.woff2)');
  const [one,two]=await Promise.all([load('media/pulls.webp'),load('media/pulls-2.webp'),font.load()]);
  document.fonts.add(font);
  const c=document.createElement('canvas'); c.width=1536;c.height=2304;
  const ctx=c.getContext('2d');
  const lines=['FOR YOU','INHALE','PLAY AGAIN','GET HIGH','ONE MORE','XXX','MORE','BUY NOW','OR NOTHING'];
  const chants=['KEEP SCROLLING','VAPOUR','NEXT LEVEL','TUNE OUT','HAPPY HOUR','18+','CRAVE','FOLLOW ME','DOUBLE'];
  const rand=seed(89);
  for(let i=0;i<9;i++){
    ctx.save();
    ctx.translate((i%3)*512,Math.floor(i/3)*768);
    const img=i<4?one:two,size=img.width/2;
    ctx.fillStyle='#181618';ctx.fillRect(0,0,512,768);
    if(i===8){
      ctx.save();ctx.translate(0,68);
      ctx.fillStyle='#fff7e6';ctx.fillRect(0,0,512,512);
      ctx.fillStyle='#ff3219';ctx.beginPath();ctx.arc(256,256,233,0,TAU);ctx.fill();
      for(const [x,y,a,value] of [[167,173,-.26,5],[344,338,.38,6]]){
        ctx.save();ctx.translate(x,y);ctx.rotate(a);
        ctx.fillStyle='#171519';ctx.beginPath();ctx.roundRect(-112,-112,224,224,24);ctx.fill();
        ctx.lineWidth=9;ctx.strokeStyle='#fff7e6';ctx.stroke();ctx.fillStyle='#fff7e6';
        for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
          if(value===6?j===0:Math.abs(j)!==Math.abs(k))continue;
          ctx.beginPath();ctx.arc(j*65,k*65,19,0,TAU);ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    } else ctx.drawImage(img,(i%2)*size+4,((i%4)>>1)*size+4,size-8,size-8,0,68,512,512);
    ctx.fillStyle='#fff7e6';ctx.font=i===8?'bold 56px monospace':'bold 33px monospace';ctx.textAlign='center';
    ctx.fillText(chants[i],256,i===8?54:44,458);
    ctx.font='152px Press'; ctx.save();ctx.scale(468/ctx.measureText(lines[i]).width,1);
    ctx.fillText(lines[i],256*ctx.measureText(lines[i]).width/468,737);ctx.restore();
    ctx.fillStyle='#171417';
    for(let j=0;j<15;j++)ctx.fillRect(rand()*512,rand()*768,1+rand()*3,rand()*118);
    ctx.restore();
  }
  texture.image=c;texture.needsUpdate=true;
}
export function paper(scene,U){
  const map=new T.Texture();
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4;
  U.pages={value:map};U.cards={value:0};
  printingPress(map).catch(()=>{});
  const geo=field(new T.PlaneGeometry(1,1,10,13),126,seed(38527));
  spawn(scene,geo,U,`
  varying vec2 st;
  varying float id,shade,highlight,seed;
  void main(){
    float i=axis.w;
    float hero=1.-step(12.,i);
    float a=samples.x*TAU;
    float T=clock*.24+journey*.99;
    float phi=fract(samples.y+T*.087);
    float z=-4.+phi*6.77;
    float r=1.65+samples.z*3.;
    float spin=sin(T*1.42+TAU*samples.x);
    float pitch=sin(2.*T+TAU*samples.y);
    float size=.36+axis.z*.25;
    float roll=i+T*1.55;
    if(hero>.5){
      float path=i*.523599+T*.42;
      float aspect=resolution.x/resolution.y;
      z=-.3+2.38*sin(path*3.+i*1.81+T*.36);
      r=2.41+.54*sin(2.*path+T*.28)+.28*axis.z;
      r*=mix(.82,1.,smoothstep(.5,1.3,aspect));
      a=path+1.6*log(r)-.038*clock-.23*journey;
      size=.88+.18*samples.w;
      roll=.34*sin(2.*path+i)+.21*cos(T*1.6+i)+.6*cos(path);
      spin*=.87;
      pitch*=.62;
      phi=.5;
    }
    vec3 origin=spiral(r,a,z,i);
    float width=position.x*.7;
    float curl=width*width*(.42+.48*sin(T*2.+i))+position.y*position.y*.24;
    vec3 leaf=vec3(width,position.y,curl+.048*sin(T*4.+position.y*6.+i+position.x*3.));
    leaf.xz=rot(spin*1.34)*leaf.xz;
    leaf.yz=rot(pitch*1.23)*leaf.yz;
    leaf.xy=rot(roll)*leaf.xy;
    float f=smoothstep(0.,.24,phi)*(1.-smoothstep(.77,1.,phi));
    float pull=smoothstep(.43,.89,depth);
    size*=cards*f*(.66+.25*pull)*(1.-smoothstep(.11,.59,lift));
    vec3 p=origin+size*leaf;
    gl_Position=projectionMatrix*vec4(p,1.);
    st=uv;id=mod(i,9.);seed=samples.w;
    shade=(.63+.15*cos(spin*3.)+.06*z+.11*sin(11.*uv.y+T*2.2+uv.x*4.+i))*.87;
    highlight=hero;
  }`,`
  uniform sampler2D pages;
  varying vec2 st;
  varying float id,shade,highlight,seed;
  void main(){
    vec2 uv=st;
    vec2 rough=texture2D(grain,.34*st+seed).ra;
    float g=hash21(gl_FragCoord.xy);
    vec2 uvEdge=min(uv,1.-uv);
    if(uvEdge.y<rough.x*.052+rough.y*.015||uvEdge.x<rough.x*.012+rough.y*.017)discard;
    if(!gl_FrontFacing)uv.x=1.-uv.x;
    vec2 loc=vec2(mod(id,3.),2.-floor(id/3.));
    vec3 ink=texture2D(pages,(loc+uv)/vec2(3.,3.)).rgb;
    float spot=smoothstep(.24,.7,ink.r-ink.g);
    float luma=sat((ink.g-.5)*1.38+.5);
    vec3 col=mix(vec3(.009,.008,.012),vec3(.89,.84,.77),luma);
    col=mix(col,vec3(.98,.039,.015),spot);
    col*=mix(vec3(.78,.835,.88),vec3(1.,.18,.066),dark);
    col*=shade*(.46+highlight*.76);
    col+=vec3(.053,.05,.06)*(.6+.4*g);
    gl_FragColor=vec4(col,1.);
  }`);
}

// At the surface the same paper stock unfolds into wings. The taper, little
// fan of tail feathers and delayed wrist beat keep the silhouettes legible.
export function flight(scene,U,small) {
  const bird=new T.BufferGeometry(),points=[],triangles=[];
  function triangle(a,b,c){
    let j=points.length/3;points.push(...a,...b,...c);triangles.push(j,j+1,j+2);
  }
  for(const side of [-1,1]){
    const root=[0,.02,.025],neck=[0,.156,.005],hip=[0,-.146,-.008];
    const elbow=[side*.176,.124,.034],wrist=[side*.289,.119,.012],tip=[side*.548,-.015,-.02];
    const shoulder=[side*.043,.072,0],flank=[side*.036,-.092,0],rear=[side*.24,-.058,0];
    triangle(neck,shoulder,hip);
    triangle(shoulder,elbow,flank);
    triangle(elbow,rear,flank);
    triangle(elbow,wrist,rear);
    triangle(wrist,tip,rear);
    triangle(root,flank,hip);
    triangle([0,-.06,0],[side*.059,-.245,.02],[0,-.21,.002]);
    for(let i=0;i<4;i++){
      triangle([side*(.19+i*.042),.09,.012],[side*(.246+i*.04),.076,.016],[side*(.37+i*.047),-.098+i*.017,-.01]);
    }
  }
  bird.setAttribute('position',new T.Float32BufferAttribute(points,3));bird.setIndex(triangles);
  const flock=field(bird,small?1100:2100,seed(8562));
  const obj=spawn(scene,flock,U,`
  varying vec3 shade;
  void main(){
    float side=mod(axis.w,2.)*2.-1.;
    float t=clock*.68;
    float distant=step(.76,samples.z);
    float stage=smoothstep(.22,.93,lift);
    float q=fract(samples.x+t*(.025+.014*axis.z));
    float phase=q*TAU;
    float u=.055+q*1.21;
    float spread=sin(3.14*q);
    float tip=sin(u*1.68);
    float height=(1.35+.25*sin(t*.62+side*.38))*tip*tip;
    float h=.26+height+(axis.y+axis.x+samples.w-1.5)*1.04*spread;
    h+=.14*sin(7.*u+side*t*.41)+.19*pow(u,3.);
    h-=pow(samples.y,7.)*1.6*q;
    float x=u*3.83+.26*sin(t+samples.y*9.)*spread;
    x*=mix(.53,1.,smoothstep(.45,1.33,resolution.x/resolution.y));
    float z=-.54-(.25+1.64*samples.y)*q+1.65*spread*(axis.z-.5);
    vec3 p=vec3(x*side,h,z);
    vec3 drift=vec3((samples.y-.5)*12.,(axis.z-.5)*7.+sin(t+samples.w*7.)*.65,-1.9-4.*axis.y);
    drift.x+=1.63*sin(t*.37+samples.w*TAU);
    p=mix(p,drift,distant);
    p.xy=rot(-.11+.09*sin(t*.41))*p.xy;
    p.xy+=(.5+.2*p.z)*tilt.xy;
    p.xy=rot(side*.89*(1.-stage))*p.xy;
    p.y-=(1.-stage)*(2.4+axis.y*3.);
    vec3 wing=position;
    float shape=abs(position.x);
    float beat=t*(5.3+2.*samples.w)+axis.y*41.;
    float flap=sin(beat-1.55*shape);
    wing.y+=shape*(.27+.75*flap);
    wing.x*=1.-.24*flap*flap;
    wing.yz=rot(.88+.55*sin(phase+t*.62+axis.x*9.))*wing.yz;
    wing.xz=rot(side*.68+.63*cos(phase+t*.6+samples.z*27.))*wing.xz;
    wing.xy=rot(side*.19+sin(t*.49+samples.w*13.)*.47)*wing.xy;
    float size=(.047+.096*samples.w+.28*pow(axis.z,8.))*(.76+.49*q);
    size*=smoothstep(.0,.08,q)*(1.-smoothstep(.83,1.,q))*stage;
    size*=mix(1.,.49,distant);
    vec3 pos=p+wing*size*(1.-smoothstep(114.+axis.y*5.,126.,time));
    float away=smoothstep(108.,123.,time);
    pos.y+=2.6*away;
    pos.z-=lens+away*19.;
    pos.x*=1.+2.*away;
    pos.y+=away*axis.x*1.5;
    pos.xy+=away*wing.xy*.24*(1.-smoothstep(114.+axis.y*5.,126.,time));
    pos.xy+=away*vec2(sin(axis.z*15.),cos(axis.z*15.))*3.;

    float light=samples.w*.094+.019+shape*.13+pow(axis.x,8.)*.51;
    shade=vec3(light,light*.7,light*.49)+vec3(.028,.023,.025)+.12*distant;
    gl_Position=projectionMatrix*vec4(pos,1.);
  }`,`varying vec3 shade;
  void main(){gl_FragColor=vec4(shade,1.);}`);
  return obj;
}

// Rounded dice tumble through the same flow. Each opposite pair totals seven.
export function dice(scene,U){
  const pts=[],values=[],faces=[],normals=[],indices=[];
  const n=10;
  for(let f=0;f<6;f++){
    const normal=Math.floor(f/2);
    for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
      const k=pts.length/3,xyz=[0,0,0];
      const s=i/n-.5,t=j/n-.5;
      xyz[normal]=f%2?.5:-.5;
      xyz[(normal+1)%3]=s;xyz[(normal+2)%3]=t;
      const center=xyz.map(v=>Math.max(-.412,Math.min(.412,v)));
      const delta=xyz.map((v,k)=>v-center[k]);
      const len=Math.hypot(...delta);
      for(let m=0;m<3;m++){pts.push(center[m]+.088*delta[m]/len);normals.push(delta[m]/len)}
      faces.push(s,t);
      values.push([1,6,4,3,2,5][f]);
      if(i<n&&j<n)indices.push(k,k+1,k+n+1,k+1,k+n+1,k+n+2);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(faces,2));
  geo.setAttribute('value',new T.Float32BufferAttribute(values,1));geo.setIndex(indices);
  spawn(scene,field(geo,4,seed(91328)),U,`
  attribute float value;
  varying vec2 st;
  varying vec3 N;
  varying float pips;
  void main(){
    float i=axis.w;
    float time=clock*.22+journey;
    float j=floor(i*.5)*3.+.19;
    float angle=j*1.0472+.39*time-.13*clock;
    float r=2.38+.53*cos(j*2.12+time*.42);
    float z=.45+1.44*sin(j*2.71+time);
    vec3 center=spiral(r,angle,z,j);
    float size=(.105+.113*sq(cos(j*3.7+time*.39)))*(1.0+.45*dark)*(1.-smoothstep(.08,.51,lift));
    size*=smoothstep(35.,40.,time)*(1.-smoothstep(56.,62.,time));
    float side=mod(i,2.)*2.-1.;
    center.xy+=side*size*rot(j+time)*vec2(.56,.67);
    mat2 a=rot(3.41*time+21.*samples.x),b=rot(2.83*time+17.*samples.y),c=rot(time*2.+j);
    vec3 point=position;N=normal;
    point.xy=a*point.xy;point.xz=b*point.xz;point.yz=c*point.yz;
    N.xy=a*N.xy;N.xz=b*N.xz;N.yz=c*N.yz;
    st=uv;pips=value;
    gl_Position=projectionMatrix*vec4(center+point*size,1.);
  }`,`
  varying vec2 st;
  varying float pips;
  varying vec3 N;
  void main(){
    vec3 n=normalize(N);
    vec2 p=abs(st);
    float d=1.;
    if(pips==1.||pips==3.||pips==5.)d=length(p);
    if(pips==2.||pips==3.)d=min(d,min(length(st-.263),length(st+.263)));
    if(pips>=4.)d=min(d,length(p-.263));
    if(pips==6.)d=min(d,length(p-vec2(.263,0.)));
    vec3 face=mix(vec3(.71,.033,.01),vec3(1.,.902,.788),1.-smoothstep(.069,.097,d));
    float sheen=.69+.21*n.y-.24*n.x;
    float shine=pow(max(0.,dot(n,normalize(vec3(.5,.66,.8)))),21.);
    gl_FragColor=vec4(face*sheen+vec3(.76,.63,.52)*shine,1.);
  }`);
}
