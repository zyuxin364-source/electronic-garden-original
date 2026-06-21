import { startCamera } from './core/camera.js';
import { Vision } from './core/vision.js';
import { GestureRouter } from './core/gestures.js';
import { SceneManager } from './core/sceneManager.js';
import { renderHUD } from './core/hud.js';
import { cover, TAU } from './core/utils.js';
import { createFirstGarden } from './scenes/firstGarden.js';
import { createZenGarden } from './scenes/zenGarden.js';
import { createCelestial } from './scenes/celestial.js';
import { createNodeWeb } from './scenes/nodeWeb.js';
import { createSpiritHand } from './scenes/spiritHand.js';

const canvas=document.querySelector('#stage'),ctx=canvas.getContext('2d'),video=document.querySelector('#camera');
const hud=document.querySelector('#hud'),boot=document.querySelector('#boot'),nav=document.querySelector('#scene-nav');
const vision=new Vision(),router=new GestureRouter();
let camera=null,simulate=false,last=performance.now(),fps=60,sceneId='first',events={hands:[]},paused=false;
let demo=false,demoStarted=performance.now();
const env={ctx,canvas,video,get w(){return canvas.width},get h(){return canvas.height},get events(){return events}};
const scenes={first:createFirstGarden(env),zen:createZenGarden(env),celestial:createCelestial(env),node:createNodeWeb(env),spirit:createSpiritHand(env)};
const manager=new SceneManager(env,scenes);

function resize(){canvas.width=innerWidth;canvas.height=innerHeight;manager.resize();}
function simFrame(t){
  const w=canvas.width,h=canvas.height,s=t/1000,x1=w*(.38+.12*Math.sin(s*.7)),x2=w*(.67+.12*Math.sin(s*.5+2));
  const hand=(x,handedness,phase)=>{const y=h*(.5+.12*Math.sin(s*.8+phase)),pinching=Math.sin(s*.72+phase)>.55,open=Math.sin(s*.54+phase)>-.2;
    const tips=Array.from({length:5},(_,i)=>({x:x+(i-2)*13,y:y-55-Math.abs(i-2)*5}));
    return{handedness,palm:{x,y},tips,indexTip:tips[1],thumbTip:tips[0],pinching,pinch:pinching?.9:.1,pinchPoint:{x:x-7,y:y-52},open,fist:!open&&Math.sin(s*.3)>0,vx:Math.cos(s*.7+phase)*w*.08,vy:Math.cos(s*.8+phase)*h*.08,speed:w*.28};};
  return{w,h,hands:[hand(x1,'Left',0),hand(x2,'Right',2)],face:{blink:Math.sin(s*1.7)>.94,mouthOpen:(Math.sin(s*.42)+1)/2,anchors:{leftEye:{x:w*.47,y:h*.34},rightEye:{x:w*.55,y:h*.34},mouth:{x:w*.51,y:h*.46},leftEar:{x:w*.41,y:h*.38},rightEar:{x:w*.61,y:h*.38}}},pose:{center:{x:w*(.5+.04*Math.sin(s*.65)),y:h*.45}}};
}
function setScene(id){
  sceneId=id;manager.set(id);nav.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.scene===id));
  refreshHUD();
}
function refreshHUD(){
  renderHUD(hud,sceneId,{fps,simulate,minimal:scenes.node.minimal,onMinimal:()=>{
    scenes.node.toggleMinimal();
    refreshHUD();
  }});
}
nav.onclick=(e)=>{const id=e.target.dataset.scene;if(id)setScene(id);};
canvas.addEventListener('pointerdown',(event)=>manager.current?.pointer?.(event.clientX,event.clientY));
addEventListener('keydown',(e)=>{
  const ids=['first','zen','celestial','node','spirit'];
  if(ids[Number(e.key)-1])setScene(ids[Number(e.key)-1]);
  if(e.key.toLowerCase()==='h')document.body.classList.toggle('hide-controls');
  if(e.key.toLowerCase()==='d'){demo=!demo;demoStarted=performance.now();}
});
addEventListener('resize',resize);resize();setScene('first');

async function bootApp(){
  try{camera=await startCamera(video);await Promise.race([vision.init(),new Promise((_,r)=>setTimeout(()=>r(Error('timeout')),18000))]);}
  catch{simulate=true;}
  boot.hidden=true;setScene(sceneId);requestAnimationFrame(loop);
}
function loop(t){
  const dt=Math.min(.05,(t-last)/1000);fps=fps*.92+(1/Math.max(dt,.001))*.08;last=t;
  let frame;if(!simulate&&vision.ready){vision.detect(video,t);frame=vision.frame(canvas.width,canvas.height);}else frame=simFrame(t);
  if(demo){
    const order=['first','zen','celestial','node','spirit'];
    const next=order[Math.floor((t-demoStarted)/9000)%order.length];
    if(next!==sceneId)setScene(next);
  }
  events=router.update(frame,dt);
  if(!paused)manager.update(dt,events);
  manager.render();
  if((t|0)%800<17)refreshHUD();
  requestAnimationFrame(loop);
}
bootApp();
window.__original={manager,scenes,setScene,refreshHUD,get events(){return events},get scene(){return sceneId},simulate:()=>simulate,setPaused:(value)=>{paused=Boolean(value);}};
