import {horizon} from './shore.js';
import {pre} from './casting.js';
import * as T from './three.js';
import {shared,vertex} from './common.js';

const air=pre+horizon+`
varying vec2 vUv;uniform mat4 inverseView;
float fb(vec2 p) {
  vec4 n=texture2D(grain,p);
  vec4 m=texture2D(grain,rot(.67)*p*8.1+vec2(.347,.26));
  return dot(n-0.5,vec4(.55,.32,.24,.15))+dot(m-0.5,vec4(.13,.085,.055,.036));
}
void main(){
  if(time>=76.35){
    vec4 v=inverseView*vec4(vUv*2.-1.,.5,1.);
    gl_FragColor=vec4(sky(normalize(v.xyz/v.w-eye)),1.);
    return;
  }
  float aspect=resolution.x/resolution.y;
  vec2 p=(vUv*2.-1.)*vec2(aspect,1.) + tilt*.043;
  p*=mix(1.0,1.54,1.-smoothstep(.48,1.23,aspect));
  float t=clock*.052+journey*.37;
  vec2 s=rot(.23+.18*sin(t*.23)-depth*.37)*p;
  s.x*=.78;
  s.y+=.015+.08*depth;
  s*=1.+dark*.42-lift*.47;
  float rr=max(.001,length(s));
  vec2 rad=s/rr;
  float L=log(rr);
  float w=t+.16*sin(t+rr);
  vec2 q=rot(1.66*L-w)*rad;
  vec2 u=rot(1.7*L-w*.83)*s;
  float vapor=fb(.044*u+.26+.011*t);
  vec2 dv=vec2(vapor,fb(u*.054-.315+.013*t));
  vec2 drift=rot(L*1.45-w*.86+.18*vapor)*s;
  float cloud=fb(drift*.069+dv*.027)+.46*fb(drift*.197+dv*.035);
  float curve=L+.18*q.x-.17*q.x*q.y+.115*q.y;
  float eddy=curve+.38*vapor+.13*cloud+.056*fb(drift*.54);
  float wave=fb(vec2(eddy*.13,q.x*.022+t*.009));
  float strands=fb(vec2(eddy*.42,q.y*.023+t*.01));
  float density=smoothstep(-.78,.55,eddy+.32*cloud+.24*wave+.10*strands);
  float band=1.-smoothstep(.012,.42,abs(eddy-.08+.16*q.y+.22*wave));
  float soot=sat(.85*density+.32*band+.33*smoothstep(-.6,.36,curve)*cloud);
  float light=exp(-2.45*dot(p,p));
  vec3 ice=mix(vec3(.96,.938,.871),vec3(.52,.575,.60),smoothstep(.1,1.22,rr+.23*cloud));
  vec3 fog=mix(ice,vec3(1.,.535,.144),dark*.90);
  fog+=light*vec3(.37,.32,.265)*(1.-.54*dark);
  fog+=vec3(.17,.17,.18)*(cloud+vapor*.62);
  vec3 ink=mix(vec3(.043,.049,.062),vec3(.041,.019,.026),dark);
  vec3 col=mix(fog,ink,smoothstep(.09,1.,soot));
  float foam=(.16+.46*cloud+.18*strands)*smoothstep(-.55,.03,curve)*(1.-density*.87);
  col+=foam*vec3(.76,.82,.85);
  float haze=fb(.133*rot(-t*.3)*s+.053*dv);
  col+=.069*haze;
  float line=exp(-abs(eddy+.25+wave*.16)*22.);
  col+=.18*line*vec3(.97,.91,.75);
  vec3 burning=mix(vec3(.061,.004,.012),vec3(.94,.085,.018),sat(1.24-soot*1.39+.44*wave));
  burning+=vec3(1.,.21,.04)*line*.63;
  burning+=vec3(.84,.61,.32)*light*(.6+.6*cloud);
  col=mix(col,burning,dark);
  vec3 ring=mix(vec3(.035,.065,.12),vec3(.54,.81,.91),exp(-2.*dot(p,p)));
  ring+=vec3(.21,.36,.44)*cloud;
  col=mix(col,ring,market);
  col=mix(col,vec3(.086,.016,.017)+vec3(1.,.37,.074)*(1.3+.54*cloud)*exp(-1.65*dot(p,p)),wager*.82);
  col=mix(col,vec3(.55,.025,.008)+vec3(1.,.6,.09)*light,crush*.5);
  vec3 gold=mix(vec3(.97,.53,.225),vec3(1.,.927,.74),exp(-dot(p,p)*.69));
  gold+=vec3(.17,.22,.25)*(vapor+.36*haze);
  vec3 calm=mix(vec3(.157,.21,.26),gold,smoothstep(-1.6,.32,-p.y+.25*haze));
  float sunDist=length(p-vec2(.03,.19));
  calm=mix(calm,vec3(1.18,1.11,.95),1.-smoothstep(.593,.6,sunDist));
  calm+=vec3(.23,.142,.07)*exp(-abs(sunDist-.59)*5.);
  col=mix(col,calm,lift);
  gl_FragColor=vec4(col,1.);
}`;
const finish=shared+`
uniform sampler2D image;uniform float fade;
varying vec2 vUv;
void main(){
  vec2 uv=vUv,p=(uv-.5)*2.;
  float edging=dot(p,p);
  vec2 ray=p*.00041*(.35+1.4*edging+1.8*effort);
  vec3 col=vec3(texture2D(image,uv+ray).r,texture2D(image,uv).g,texture2D(image,uv-ray).b);
  vec3 glow=vec3(0.);
  for(int i=0;i<8;i++){
    float a=float(i)*2.39996;
    vec2 d=vec2(cos(a),sin(a))*(2.+float(i)*2.36)/resolution;
    vec3 k=texture2D(image,uv+d).rgb;
    glow+=k*k;
  }
  col+=.103*(glow*.125-col*.42);
  col=(col-.46)*1.072+.46;
  col*=1.-edging*(.196-.082*lift);
  col*=1.-(.12+.14*(1.-lift))*smoothstep(.76,1.07,abs(p.y))*(1.-smoothstep(.15,.87,abs(p.x)));
  col+=vec3(.018,.016,.021);
  float grainNoise=hash21(gl_FragCoord.xy+mod(floor(clock*18.),149.));
  float dust=texture2D(grain,uv*resolution/512.).a;
  col+=((grainNoise-.5)*.052+(dust-.5)*.024)*(.6+.6*smoothstep(.025,.4,col.r));col*=fade;
  gl_FragColor=vec4(col,1.);
}`;
export function rendererPass(renderer, scene, camera, uniforms) {
  const flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const target=new T.WebGLRenderTarget(4,4,{depthBuffer:true,samples:2});
  const reflection=new T.WebGLRenderTarget(4,4);
  uniforms.mirror={value:reflection.texture};
  uniforms.level={value:0};
  uniforms.reflecting={value:false};
  const reflected=camera.clone();
  renderer.setClearColor(0,0);

  function panel(fragmentShader){
    const mat=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader,depthWrite:false,depthTest:false});
    const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);
    quad.frustumCulled=false;
    return quad;
  }
  uniforms.image={value:target.texture};
  const background=panel(air),post=panel(finish);
  background.renderOrder=-500;
  scene.add(background);
  return function(){
    const res=uniforms.resolution.value;
    if(res.x!==target.width||res.y!==target.height)target.setSize(res.x,res.y);
    if(uniforms.reflecting.value){
      reflection.setSize(Math.floor(res.x/2),Math.floor(res.y/2));
      reflected.copy(camera);
      reflected.layers.set(1);
      scene.scale.y=-1;scene.position.y=2*uniforms.level.value;
      renderer.setRenderTarget(reflection);
      renderer.render(scene,reflected);
      scene.scale.y=1;scene.position.y=0;
    }
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(post,flat);
  }
}
