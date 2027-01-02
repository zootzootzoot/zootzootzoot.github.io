import * as T from './three.js';
import {figure} from './figure.js';
import {rendererPass} from './storm.js';
import {silk,draglines} from './silk.js';
import {dust,flakes,paper,flight,dice} from './current.js';
import {noiseMap,smooth,lerp,saturate,sin,cos,exp,min,max} from './common.js';

const stage=document.querySelector('main'), canvas=document.querySelector('canvas');
const audio=document.querySelector('audio'), sound=document.querySelector('#sound');
const rise=document.querySelector('#rise');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let pressure, air, ctx;

function listen(depth) {
  if(!air) return;
  const now=ctx.currentTime;
  air.frequency.setTargetAtTime(370+6800*(1-depth)**2,now,.24);
  pressure.gain.setTargetAtTime(1.2+depth*4,now,.28);
  audio.playbackRate=1.14-depth*.45;
}
sound.addEventListener('click',async () => {
  if(!audio.paused){audio.pause();return}
  if(!ctx && window.AudioContext){
    try {
      ctx=new AudioContext();
      const source=ctx.createMediaElementSource(audio);
      air=ctx.createBiquadFilter();
      air.type='lowpass';
      const undertone=ctx.createBiquadFilter();
      undertone.type='bandpass';
      undertone.frequency.value=68;
      undertone.Q.value=2.1;
      pressure=ctx.createGain();
      source.connect(air).connect(ctx.destination);
      source.connect(undertone).connect(pressure).connect(ctx.destination);
      audio.preservesPitch=false;
    } catch { air=null; }
  }
  try {
    await ctx?.resume();
    await audio.play();
  } catch {sound.title='Try sound again'}
});
audio.addEventListener('play',()=>sound.setAttribute('aria-pressed','true'));
audio.addEventListener('pause',()=>sound.setAttribute('aria-pressed','false'));

let depth=.428,clock=0,journey=0,effort=0,velocity=0,held=false;
let touch=null, coast=5,boost=0;
const pointer=new T.Vector2();
function engage(isHeld){
  held=isHeld;
  stage.classList.toggle('holding',held);
  if(held) {
    boost=max(boost,.28);
    velocity=min(velocity,-.039);
  } else {
    coast=2.3;
  }
}
function release(){
  touch=null;
  if(held)engage(false);
}
stage.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||sound.contains(e.target))return;
  touch=e.pointerId;
  stage.setPointerCapture(touch);
  engage(true);
});
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  stage.addEventListener(event,e=>{if(e.pointerId===touch)release()});
}
stage.addEventListener('pointermove',e=>{
  if(!reduced.matches)pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
});
stage.addEventListener('pointerleave',()=>pointer.set(0,0));
stage.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
  if(e.target===sound && ['Enter','Space'].includes(e.code))return;
  if(['Space','ArrowUp','Enter'].includes(e.code)){
    e.preventDefault();
    if(!e.repeat)engage(true);
  }
});
window.addEventListener('keyup',e=>{if(['Space','ArrowUp','Enter'].includes(e.code))release()});
rise.addEventListener('click',e=>{if(e.detail===0)boost=3.8});
window.addEventListener('wheel',e=>{
  if(e.ctrlKey)return;
  boost=min(.9,boost+Math.abs(e.deltaY)*.003);
},{passive:true});
window.addEventListener('blur',release);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){release();audio.pause()}
});
function immerse(){
  const gl=canvas.getContext('webgl2',{powerPreference:'high-performance',alpha:false,antialias:false});
  if(!gl){rise.hidden=true;return;}
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.06,100);
  const U={};
  for(const name of ['clock','depth','lift','dark','journey','effort','lens','pixel'])U[name]={value:0};
  U.resolution={value:new T.Vector2()};
  U.tilt={value:new T.Vector2()};
  U.grain={value:noiseMap()};
  const render=rendererPass(renderer,scene,camera,U);
  const person=new T.Group();
  scene.add(person);
  const pose=figure(person,U);
  silk(scene,U,person.userData.waist);
  const bind=draglines(scene,U,person.userData.anchors);
  const mobile=innerWidth<650;
  const flock=flight(scene,U,mobile);
  dust(scene,U,mobile);
  flakes(scene,U,mobile);
  paper(scene,U);
  dice(scene,U);

  let budget=mobile?1280000:2400000;
  function resize(){
    const scale=min(devicePixelRatio,2,Math.sqrt(budget/(innerWidth*innerHeight)));
    const x=Math.floor(innerWidth*scale),y=Math.floor(innerHeight*scale);
    U.resolution.value.set(x,y);
    U.pixel.value=y/880;
    renderer.setSize(x,y,false);
    camera.aspect=x/y;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize',resize);
  resize();
  let prev=0,total=0,count=0,listenTime=0;
  function update(dt){
    const active=held||boost>0;
    boost=max(boost-dt,0);
    coast=active?2.3:max(0,coast-dt);
    const drag=.018+.033*depth*depth;
    const falling=coast>0?0:drag;
    const target=active?-.117:(reduced.matches?.012:falling);
    velocity=lerp(velocity,target,1-exp(-dt*(active?4.2:1.72)));
    depth=saturate(depth+velocity*dt);
    if(depth===1||depth===0)velocity=0;
    effort=lerp(effort,active?1:0,1-exp(-3*dt));
    journey=(depth-.428)*1.75;
    stage.classList.toggle('quiet',depth<.12||boost>.1);
  }
  function frame(ms) {
    requestAnimationFrame(frame);
    if(document.hidden||gl.isContextLost())return;
    if(reduced.matches && ms-prev<65)return;
    const dt=min(.083,(ms-prev)*.001);
    prev=ms;
    update(dt);
    clock+=dt*(reduced.matches?.09:.76+.26*effort);
    const deep=smooth(.53,1,depth),free=smooth(.34,0,depth);
    const tilt=U.tilt.value;
    tilt.lerp(pointer,1-exp(-3.2*dt));
    for(const [name,value] of Object.entries({clock,journey,depth,dark:deep,lift:free,effort}))U[name].value=value;
    const zoom=1+.54*(1-smooth(.48,1.23,camera.aspect));
    const d=(6.95-.72*deep+2.44*free-.51*sin(free*3.14))*zoom;
    U.lens.value=d;
    const yaw=tilt.x*.21+.13*sin(clock*.37)+.38*deep-.22*free;
    const pitch=tilt.y*.12-.049*cos(clock*.4)+.27*deep;
    camera.position.set(d*sin(yaw)*cos(pitch),d*sin(pitch),d*cos(yaw)*cos(pitch));
    camera.lookAt(0,0,0);
    camera.rotateZ(.045*sin(clock*.43)+deep*.38-free*.22);
    flock.visible=free>.21;
    pose(clock,deep,free,effort);
    bind(deep);
    render();
    if(!stage.classList.contains('live'))stage.classList.add('live');
    if(ms-listenTime>160){if(!audio.paused)listen(depth);listenTime=ms}
    // Trim the fill rate on slower GPUs, leaving the simulation untouched.
    if(!reduced.matches && budget>585000 && clock>1){
      total+=dt; count++;
      if(count>=80){
        if(total/count>.030){budget=min(budget,renderer.domElement.width*renderer.domElement.height)*.70; resize()}
        total=0; count=0;
      }
    }
  }
  canvas.addEventListener('webglcontextlost',()=>stage.classList.remove('live'));
  requestAnimationFrame(frame);
}
immerse();
