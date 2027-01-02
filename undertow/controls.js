import {min,max,exp} from './common.js';

const stop=89.72,duration=132;
const clamp=(x,a,b)=>max(a,min(b,x));
const stamp=s=>Math.floor(s/60)+':'+String(Math.floor(s)%60).padStart(2,'0');
export function controls(stage,reduced){
  const audio=stage.querySelector('audio');
  const sound=stage.querySelector('#sound');
  const play=stage.querySelector('#play');
  const action=stage.querySelector('#rise');
  const bar=stage.querySelector('#seek');
  const counter=stage.querySelector('time');
  let t=0,paused=reduced.matches,listening=false,held=null,mode='play',scrubbing=false;
  let angle=0,tilt=0,az=0,el=0,zoom=1,lens=1;
  let still=0,fadeAfter=7,rest=0,dirty=true,wheelDelay=0;
  const reveal=()=>{fadeAfter=3.4;stage.classList.remove('clean')};
  function sync(force=false){
    const live=listening&&!paused&&mode==='play'&&!scrubbing&&!document.hidden&&wheelDelay<=0;
    if(!live){audio.pause();return}
    const ready=audio.readyState===0||audio.seekable.length&&audio.seekable.end(0)>=t;
    if(ready&&(force||!audio.seeking&&Math.abs(audio.currentTime-t)>.44))audio.currentTime=t;
    if(audio.paused){
      audio.play().catch(e=>{
        if(e.name==='AbortError')return;
        listening=false;
        sound.setAttribute('aria-pressed','false');
        sound.title='Try sound again';
      });
    }
  }
  function show(){
    const prompt=mode==='wait'?'Pull the thread':mode==='end'?'Begin again':paused?'Continue':'';
    stage.dataset.state=mode;
    stage.classList.toggle('paused',paused);
    action.hidden=!prompt;action.textContent=prompt;
    play.setAttribute('aria-label',prompt||'Pause');
    sound.setAttribute('aria-pressed',listening?'true':'false');
    dirty=true;reveal();
  }
  function toggle(){
    if(mode==='end'){t=0;rest=0;angle=az=tilt=el=0;zoom=lens=1}
    paused=mode==='play'?!paused:false;
    mode='play';wheelDelay=0;
    show();sync(true);
  }
  function seek(seconds){
    t=clamp(seconds,0,duration);
    rest=0;
    mode=t>=duration?'end':'play';
    dirty=true;
    show();
  }
  function step(seconds){
    wheelDelay=.17;
    seek(t+seconds);
    sync();
  }
  function cancel(){
    held=null;stage.classList.remove('holding');
    if(scrubbing){scrubbing=false;sync(true)}
  }
  sound.addEventListener('click',event=>{
    // After a pointer click, Space belongs to the scene again.
    // Keep focus for people using Tab and Enter to operate this button.
    if(event.detail>0)sound.blur();
    listening=!listening;
    sound.title=listening?'Mute':'Sound';
    if(listening&&paused&&t===0)paused=false;
    show();sync(true);
  });
  play.addEventListener('click',toggle);
  action.addEventListener('click',toggle);
  bar.addEventListener('pointerdown',()=>{scrubbing=true;sync()});
  bar.addEventListener('input',()=>{seek(+bar.value);sync(true)});
  bar.addEventListener('change',cancel);
  window.addEventListener('pointerup',cancel);
  window.addEventListener('pointercancel',cancel);
  window.addEventListener('blur',cancel);
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||e.target.closest('button,input'))return;
    held={id:e.pointerId,x:e.clientX,y:e.clientY,a:angle,b:tilt,moved:false};
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('holding');
    reveal();
  });
  stage.addEventListener('pointermove',e=>{
    reveal();
    if(held?.id!==e.pointerId)return;
    const dx=e.clientX-held.x,dy=e.clientY-held.y;
    if(!held.moved&&Math.hypot(dx,dy)<5)return;
    held.moved=true;
    if(mode==='wait'&&dy<-24){toggle();cancel();return}
    angle=held.a-dx*5.1/innerWidth;
    tilt=clamp(held.b+dy*2.05/innerHeight,-1.14,1.14);
    still=4;
    dirty=true;
  });
  stage.addEventListener('pointerup',e=>{
    if(held?.id!==e.pointerId)return;
    if(!held.moved)toggle();
    cancel();
  });
  stage.addEventListener('contextmenu',e=>e.preventDefault());
  window.addEventListener('wheel',e=>{
    if(e.ctrlKey)return;
    e.preventDefault();
    step(clamp(e.deltaY*(e.deltaMode===1?.51:.037),-10,10));
  },{passive:false});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.target===bar&&e.code!=='Space')return;
    switch(e.code){
      case 'Space':case 'Enter':
        if(e.target.closest('button'))return;
        if(!e.repeat)toggle();break;
      case 'ArrowLeft':step(-5);break;
      case 'ArrowRight':step(5);break;
      case 'Home':seek(0);sync(true);break;
      case 'End':seek(duration);sync();break;
      case 'KeyM':sound.click();break;
      case 'KeyR':angle=tilt=0;zoom=1;break;
      case 'Equal':zoom=min(2.5,zoom+.2);break;
      case 'Minus':zoom=max(.65,zoom-.2);break;
      default:return;
    }
    dirty=true;reveal();e.preventDefault();
  });
  window.addEventListener('resize',()=>{dirty=true});
  document.addEventListener('visibilitychange',()=>{cancel();sync(true)});
  show();fadeAfter=7;
  return dt=>{
    if(wheelDelay>0){
      wheelDelay-=dt;
      if(wheelDelay<=0)sync(true);
    }
    if(!held&&!scrubbing)fadeAfter-=dt;
    const clean=fadeAfter<=0&&mode==='play'&&!paused;
    stage.classList.toggle('clean',clean);
    stage.classList.toggle('intro',t<7&&!paused);
    if(!paused&&mode==='play'&&!scrubbing&&wheelDelay<=0){
      const prev=t;
      t=min(duration,t+dt);
      if(prev<stop&&t>=stop){t=stop;mode='wait';show();sync()}
      if(t>=duration){mode='end';show();sync()}
      if(listening&&!audio.paused&&Math.abs(audio.currentTime-t)>.49)sync(true);
      dirty=true;
    }
    if(mode!=='play'&&!reduced.matches&&!scrubbing){
      rest+=dt;dirty=true;
    }
    if(!held&&!paused&&mode==='play'&&!scrubbing){
      still-=dt;
      if(still<=0){angle*=exp(-dt*1.2);tilt*=exp(-dt*1.2)}
    }
    if(Math.abs(az-angle)+Math.abs(el-tilt)+Math.abs(lens-zoom)>.0001)dirty=true;
    const k=reduced.matches?1:1-exp(-dt*14);
    az+=(angle-az)*k;el+=(tilt-el)*k;lens+=(zoom-lens)*k;
    if(!dirty)return null;
    dirty=false;
    const label=stamp(t);
    if(counter.textContent!==label)counter.textContent=label;
    if(!scrubbing)bar.value=t;
    bar.setAttribute('aria-valuetext',label+' of 2:12');
    bar.style.setProperty('--progress',(t/duration*100)+'%');
    return [t,t+rest*.54,az,el,lens];
  };
}
