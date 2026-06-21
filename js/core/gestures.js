import { Edge, dist } from './utils.js';
export class GestureRouter {
  constructor(){this.prev=[];this.blink=new Edge();this.fist=new Edge();this.clap=new Edge();this.lastGap=null;this.lastPose=null;}
  update(frame,dt){
    const now=performance.now();
    for(const h of frame.hands){
      const old=this.prev.find((p)=>p.hand===h.handedness)||this.prev[0];
      if(old){const e=Math.max(.016,(now-old.t)/1000);h.vx=(h.palm.x-old.x)/e;h.vy=(h.palm.y-old.y)/e;h.speed=Math.hypot(h.vx,h.vy);}
    }
    this.prev=frame.hands.map(h=>({hand:h.handedness,x:h.palm.x,y:h.palm.y,t:now}));
    const routed=routeHands(frame.hands,frame.w);
    const left=routed.left;
    const right=routed.right;
    const gap=left&&right?dist(left.palm,right.palm)/frame.w:null;
    const clap=gap!==null&&this.lastGap!==null&&gap<.15&&this.lastGap-gap>.04; this.lastGap=gap;
    let sway=0;
    if(frame.pose?.center&&this.lastPose){sway=(frame.pose.center.x-this.lastPose.x)/Math.max(dt,.016);}
    if(frame.pose?.center)this.lastPose=frame.pose.center;
    return { ...frame,left,right,gap,gather:gap!==null&&gap<.2,clap:this.clap.rose(clap),
      blink:this.blink.rose((frame.face?.blink||0)>.52),mouthOpen:(frame.face?.mouthOpen||0)>.42,
      fist:this.fist.rose(frame.hands.some(h=>h.fist)),sway,waving:frame.hands.some(h=>h.open&&h.speed>frame.w*.38),
      pinching:frame.hands.some(h=>h.pinching),openPalm:frame.hands.some(h=>h.open)};
  }
}

function routeHands(hands,w){
  if(!hands?.length)return{left:null,right:null};
  for(const h of hands){h.role=null;h.screenSide=h.palm?.x<w*.5?'Left':'Right';}
  if(hands.length===1){
    const h=hands[0];
    const role=h.screenSide || h.handedness || 'Left';
    h.role=role;
    return role==='Right'?{left:null,right:h}:{left:h,right:null};
  }
  const sorted=[...hands].filter(h=>h?.palm).sort((a,b)=>a.palm.x-b.palm.x);
  if(sorted.length>=2){
    const left=sorted[0],right=sorted[sorted.length-1];
    left.role='Left';right.role='Right';
    return{left,right};
  }
  const exactLeft=hands.find(h=>h.handedness==='Left')||null;
  const exactRight=hands.find(h=>h.handedness==='Right')||null;
  if(exactLeft)exactLeft.role='Left';
  if(exactRight)exactRight.role='Right';
  return{left:exactLeft,right:exactRight};
}
