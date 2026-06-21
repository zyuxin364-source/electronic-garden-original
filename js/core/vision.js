import { clamp, dist } from './utils.js';
const CDN='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10/vision_bundle.mjs';
const WASM='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10/wasm';
const MODELS={
  hand:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
  face:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
  pose:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
};
export class Vision {
  constructor(){ this.ready=false; this.hand=this.face=this.pose=null; this.last=-1; this.raw={}; this.count=0; }
  async init(){
    const {FilesetResolver,HandLandmarker,FaceLandmarker,PoseLandmarker}=await import(CDN);
    const fs=await FilesetResolver.forVisionTasks(WASM);
    const create=(C,o)=>C.createFromOptions(fs,{...o,baseOptions:{...o.baseOptions,delegate:'GPU'}})
      .catch(()=>C.createFromOptions(fs,{...o,baseOptions:{...o.baseOptions,delegate:'CPU'}}));
    const r=await Promise.allSettled([
      create(HandLandmarker,{baseOptions:{modelAssetPath:MODELS.hand},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.42,minTrackingConfidence:.42}),
      create(FaceLandmarker,{baseOptions:{modelAssetPath:MODELS.face},runningMode:'VIDEO',numFaces:1,outputFaceBlendshapes:true}),
      create(PoseLandmarker,{baseOptions:{modelAssetPath:MODELS.pose},runningMode:'VIDEO',numPoses:1}),
    ]);
    this.hand=r[0].value||null; this.face=r[1].value||null; this.pose=r[2].value||null;
    this.ready=Boolean(this.hand||this.face||this.pose);
  }
  detect(video,t){
    if(!this.ready||video.currentTime===this.last)return;
    this.last=video.currentTime; this.count++;
    try {
      if(this.hand)this.raw.hand=this.hand.detectForVideo(video,t);
      if(this.count%2===0){
        if(this.face)this.raw.face=this.face.detectForVideo(video,t);
        if(this.pose)this.raw.pose=this.pose.detectForVideo(video,t);
      }
    } catch {}
  }
  frame(w,h){
    const pt=(p)=>({x:(1-p.x)*w,y:p.y*h,z:p.z||0});
    const hands=(this.raw.hand?.landmarks||[]).map((lm,i)=>buildHand(lm.map(pt),this.raw.hand?.handedness?.[i]?.[0]?.categoryName||'Right'));
    let face=null;
    if(this.raw.face?.faceLandmarks?.[0]){
      const p=this.raw.face.faceLandmarks[0].map(pt), bs={};
      for(const b of this.raw.face.faceBlendshapes?.[0]?.categories||[])bs[b.categoryName]=b.score;
      face={pts:p,blink:((bs.eyeBlinkLeft||0)+(bs.eyeBlinkRight||0))/2,mouthOpen:bs.jawOpen||0,bs,
        anchors:{forehead:p[10],mouth:p[13],leftEye:p[263],rightEye:p[33],leftEar:p[454],rightEar:p[234],nose:p[1]}};
    }
    let pose=null;
    if(this.raw.pose?.landmarks?.[0]){
      const p=this.raw.pose.landmarks[0].map(pt);
      pose={pts:p,center:{x:(p[11].x+p[12].x)/2,y:(p[11].y+p[12].y)/2}};
    }
    return {w,h,hands,face,pose};
  }
}
function buildHand(p,handedness){
  const palm={x:(p[0].x+p[5].x+p[9].x+p[13].x+p[17].x)/5,y:(p[0].y+p[5].y+p[9].y+p[13].y+p[17].y)/5};
  const scale=dist(p[0],p[9])||1, pd=dist(p[4],p[8]);
  let extended=0; for(const [tip,pip] of [[8,6],[12,10],[16,14],[20,18]]) if(dist(p[tip],p[0])>dist(p[pip],p[0])*1.04)extended++;
  return {pts:p,handedness,palm,indexTip:p[8],thumbTip:p[4],tips:[p[4],p[8],p[12],p[16],p[20]],
    pinch:clamp(1-pd/(scale*.9)),pinching:pd<scale*.34,open:extended>=3,fist:extended===0,pinchPoint:{x:(p[4].x+p[8].x)/2,y:(p[4].y+p[8].y)/2},vx:0,vy:0,speed:0};
}
