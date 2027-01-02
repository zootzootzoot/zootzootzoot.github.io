import * as T from './three.js';
import {figure} from './figure.js';
import {rendererPass} from './storm.js';
import {silk,draglines} from './silk.js';
import {dust,flakes,paper,flight,dice} from './current.js';
import {noiseMap,smooth,lerp,sin,cos,min,max,TAU,V} from './common.js';
import {marionette} from './marionette.js';
import {motes,group} from './casting.js';
import {machine} from './machine.js';
import {shore} from './shore.js';
import {controls} from './controls.js?v=3';

const canvas=document.querySelector('canvas');
const stage=document.querySelector('main');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const mobile=innerWidth<650;
// time is the score position. clock drives secondary motion, including the wait.
async function build(){
  const gl=canvas.getContext('webgl2',{powerPreference:'high-performance',alpha:false,antialias:false});
  if(!gl)return null;
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.055,240);
  const U={};
  for(const name of ['clock','depth','lift','dark','journey','effort','lens','pixel','time','wait','sea','market','wager','crush','field','wide','fade','distanceToBody'])U[name]={value:0};
  U.resolution={value:new T.Vector2()};
  U.tilt={value:new T.Vector2()};
  U.grain={value:noiseMap()};
  U.sun={value:V()};U.eye={value:camera.position};
  U.axle={value:V()};U.inverseView={value:new T.Matrix4()};
  const render=rendererPass(renderer,scene,camera,U);
  const person=group(scene);
  const pose=figure(person,U);
  const cloth=group(scene);
  silk(cloth,U,person.userData.waist);
  person.traverse(x=>x.layers.enable(1));cloth.traverse(x=>x.layers.enable(1));
  const bind=draglines(scene,U,person.userData.anchors);
  const flock=flight(scene,U,mobile);
  const scraps=group(scene),ash=group(scene),cubes=group(scene);
  dust(ash,U,mobile);flakes(scraps,U,mobile);paper(scraps,U);dice(cubes,U);
  motes(scene,U,mobile?5700:12800);
  const puppets=await marionette(scene,U,person.userData.anchors);
  const trap=machine(scene,U,mobile);
  const home=shore(scene,U,mobile,person);
  function size(w,h){
    U.resolution.value.set(w,h);U.pixel.value=h/880;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  // Continuous trucking, crane and orbit moves. The eye and the body travel independently.
  function draw(t,c=t,az=0,el=0,magnify=1){
    const s=(a,b)=>smooth(a,b,t);
    const windowed=(a,b,d,e)=>s(a,b)*(1-s(d,e));
    const portrait=1-smooth(.5,1.45,camera.aspect);
    const market=windowed(14,21,37,42),wager=windowed(36,43,55,61);
    const crush=windowed(53,64,74,78),sea=s(74.8,78),field=s(107,122);
    const deep=s(22,74)*(1-s(78,97));
    const free=s(93,108),effort=s(89,101);
    const depth=.434+.566*deep-.434*free;
    const journey=(depth-.428)*1.75;
    const fade=1-windowed(75.83,76.44,77,79.14);
    const clock=.67*c;
    U.tilt.value.set(.18*sin(clock*.31),.16*cos(clock*.21));
    for(const [name,value] of Object.entries({clock,time:t,journey,depth,dark:deep,lift:free,effort,sea,market,wager,crush,field,fade,wide:1-portrait}))U[name].value=value;

    let yaw=-.09+.42*sin(t*.34)+.11*sin(t*.69)+.54*s(9,16);
    let pitch=.08+.18*sin(t*.53)-.49*s(10,18);
    let roll=.04+.093*sin(t*.42)-.37*s(11,20);
    let d=8.7-4.49*s(.8,8.6)+6.7*s(8.6,17);
    let height=-.06+.06*cos(t*.5);
    const cue=(k,a,b,r,l,h=0)=>{
      yaw=lerp(yaw,a,k);pitch=lerp(pitch,b,k);roll=lerp(roll,r,k);
      d=lerp(d,l,k);height=lerp(height,h,k);
    };
    cue(s(14,20),1.24+(t-20)*.263,-.22+.86*sin((t-19)*.29),-.42+.62*sin(t*.52),7.48-3.45*s(20,26)+2.5*s(27,34),.14*cos(t*.4));
    cue(s(35,43),6.6+.13*(t-42),.15+1.29*s(39,48)-1.17*s(49,57),.18-.49*sin(t*.43),7.5+7.3*s(40,48)-9.64*s(49,56));
    cue(s(54,60),8.35+.72*sin((t-57)*.48),.23+.41*cos(t*.65),.12+2.96*s(59,72)+2.42*s(70,77),6.4+8.1*s(58,66)-11.38*s(66,76));
    cue(s(76.47,77.0),(.46-.044*(t-78))*(1-.53*portrait),.13-.098*s(79,86),.01,16.-(11.7-.62*portrait)*s(79,90),.15);
    cue(s(90,99),(-.076+.63*sin((t-94)*.264))*(1-.53*portrait),.077-.32*s(94,103),-.19*s(92,103),4.3+.62*portrait+5.57*s(90,100)+5.*s(100,107));
    cue(s(104,114),(-.47+.71*s(111,130))*(1-.68*portrait),.022+.095*sin((t-114)*.24),0,10.6-5.93*s(109,121)+5.98*s(121,132),-.18+.39*s(118,131));
    const extra=1+portrait*(.53-.29*market-.25*crush-.16*sea);
    d=d*extra;
    U.lens.value=d;U.distanceToBody.value=d;
    U.axle.value.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
    const stop=(-.14-height)/d;
    pitch=max(t>=76.37&&t<98?stop:t>111?-.054:-1.46,min(1.49,pitch+el));
    yaw+=az;
    camera.zoom=magnify;camera.updateProjectionMatrix();
    camera.position.set(d*sin(yaw)*cos(pitch),height+d*sin(pitch),d*cos(yaw)*cos(pitch));
    camera.lookAt(0,height,0);camera.rotateZ(roll);
    camera.updateMatrixWorld();
    U.inverseView.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    U.sun.value.set((-.06+.26*field)*(1-.74*portrait),.125+.02*free-.068*field,-1).normalize();
    const cards=windowed(13.2,18.8,36.2,41.2);
    U.cards.value=cards;
    scraps.visible=cards>.005;
    ash.visible=t<77;
    cubes.visible=t>35&&t<62;
    flock.visible=t>97&&t<126;
    cloth.visible=t<76.43||t>92.8&&free<.98;
    const fall=s(14,26);
    pose(clock,deep,free,effort);
    person.position.set(0,0,0);
    const spin=windowed(16,24,53,65);
    const tumble=TAU*s(23,37)-TAU*s(55,68);
    person.rotation.set(.13*spin,spin*(.36*sin(t*.39)+.42),(-.24+.24*fall+.065*sin(clock))*(1-sea)+tumble);
    cloth.scale.setScalar(t>76.43?s(92.8,95.3):1);
    person.scale.setScalar(1);
    puppets(t,clock,portrait);
    trap(t,clock,portrait);
    home(t,clock,portrait);
    bind(t<76.43?deep:0);
    render();
  }
  return {draw,size,gl,U};
}
async function start(){
  const gallery=await build();
  if(!gallery){showFilm();return}
  const {draw,size,gl}=gallery;
  let budget=mobile?1280000:2400000;
  function resize(){
    const scale=min(devicePixelRatio,2,Math.sqrt(budget/(innerWidth*innerHeight)));
    size(Math.floor(innerWidth*scale),Math.floor(innerHeight*scale));
  }
  resize();window.addEventListener('resize',resize);
  const play=controls(stage,reduced);
  let prev=0,total=0,count=0;
  function frame(ms){
    if(stage.classList.contains("unavailable"))return;
    requestAnimationFrame(frame);
    if(document.hidden||gl.isContextLost()){prev=0;return}
    const dt=prev?min(.2,(ms-prev)*.001):0;
    prev=ms;
    const state=play(dt);
    if(!state)return;
    draw(...state);
    stage.classList.add('live');
    if(budget>590000&&dt>0){
      total+=dt;count++;
      if(count>=64){
        if(total/count>.031){budget=min(budget,canvas.width*canvas.height)*.73;resize()}
        total=0;count=0;
      }
    }
  }
  canvas.addEventListener('webglcontextlost',showFilm,{once:true});
  requestAnimationFrame(frame);
}
function showFilm(){
  if(stage.classList.contains('unavailable'))return;
  const audio=stage.querySelector('audio');
  audio.pause();
  stage.classList.remove('live');
  stage.classList.add('unavailable');
  const player=document.createElement('video');
  player.controls=true;
  player.autoplay=!reduced.matches;
  player.playsInline=true;
  player.muted=true;
  player.poster='media/cover.jpg';
  player.src='media/film.mp4';
  player.setAttribute('aria-label','Undertow, the film');
  document.body.append(player);
}
start().catch(err=>{console.warn(err);showFilm()});
