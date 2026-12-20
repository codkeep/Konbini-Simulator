const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const {PlayerPoseBuffer,advancePlayerPoseTime}=runInNewContext(
  readFileSync(require('node:path').join(__dirname,'player-motion.js'),'utf8')+'\n;({PlayerPoseBuffer,advancePlayerPoseTime})',
  {clamp:(x,a,b)=>Math.max(a,Math.min(b,x))}
);
const near=(a,b,tolerance=1e-9)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} != ${b}`);
const pose=(x,angle=0)=>({X:x,Z:x/2,Angle:angle,Walk:1});
const gait=x=>({stride:x*2,run:1,stepSize:1});

test('confirmed poses keep distance, gait phase and shortest-path facing aligned',()=>{
  const buffer=new PlayerPoseBuffer(),state={};
  buffer.push(1,pose(0,Math.PI-.1),gait(0));
  buffer.push(1.04,pose(.12,-Math.PI+.1),gait(.12));
  buffer.apply(1.02,state);
  near(state.x,.06);near(state.z,.03);near(state.stride,.12);near(state.angle,Math.PI);
  buffer.apply(2,state);
  near(state.x,.12);near(state.stride,.24); // Never predict through a collision.
  buffer.push(2.04,pose(100),gait(0),true);
  buffer.apply(1.5,state);
  near(state.x,100);near(state.stride,0); // Do not interpolate a teleport.
});

test('running stays nearly constant between snapshots with variable network delay',()=>{
  for(const fps of [30,60,144]){
    const buffer=new PlayerPoseBuffer(),state={};
    let next=0,latest=0,received=0,clock=null,previous=0,peak=0,low=Infinity;
    const speed=2.099*1.8,dt=1/fps;
    const jitter=[0,.009,-.008,.004,-.005,.011,-.007];
    for(let frame=0;frame<fps*5;frame++){
      const wall=frame*dt;
      while(next*.04+.02+jitter[next%jitter.length]<=wall){
        latest=next*.04;received=latest+.02+jitter[next%jitter.length];
        buffer.push(latest,pose(latest*speed),gait(latest*speed));next++;
      }
      if(!next)continue;
      const newClock=advancePlayerPoseTime(clock,latest+Math.min(.08,wall-received),latest,dt);
      if(clock!==null)assert.ok(newClock>=clock-1e-9,'playback moved backward');
      clock=newClock;buffer.apply(clock,state);near(state.stride,state.x*2);
      if(wall>1){
        const velocity=(state.x-previous)/dt;
        peak=Math.max(peak,velocity);low=Math.min(low,velocity);
      }
      previous=state.x;
    }
    assert.ok(low>speed*.88,`${fps} Hz minimum ${low}`);
    assert.ok(peak<speed*1.12,`${fps} Hz maximum ${peak}`);
  }
});

test('a stalled connection cannot push the visual player past the last server pose',()=>{
  let clock=1;
  for(let i=0;i<120;i++)clock=advancePlayerPoseTime(clock,1.08,1.04,1/60);
  near(clock,1.04);
  const recovered=advancePlayerPoseTime(clock,2,2,1/60);
  near(recovered,1.94);
});
