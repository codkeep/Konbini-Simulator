// Render confirmed on-foot poses slightly behind the simulation. The short
// buffer bridges packet gaps without the speed pulses of per-packet easing.
const playerPoseDelay=.06;
function advancePlayerPoseTime(previous,now,latest,dt){
  const target=now-playerPoseDelay;
  if(previous===null||target-previous>.3)return Math.min(target,latest);
  const correction=clamp((target-previous-dt)*3,-.12,.12);
  return Math.min(latest,previous+dt*(1+correction));
}
class PlayerPoseBuffer{
  constructor(){this.samples=[];}
  push(time,q,motion,reset=false){
    if(reset)this.samples.length=0;
    this.samples.push({time,x:q.X,z:q.Z,angle:q.Angle,walk:q.Walk,
      stride:motion.stride,run:motion.run,stepSize:motion.stepSize});
    // Bound history even if rendering is suspended in another tab.
    if(this.samples.length>24)this.samples.shift();
  }
  apply(time,state){
    const samples=this.samples;
    while(samples.length>1&&samples[1].time<=time)samples.shift();
    const a=samples[0],b=samples[1]||a;
    if(!a)return;
    const mix=a===b?0:clamp((time-a.time)/(b.time-a.time),0,1);
    for(const key of ['x','z','walk','stride','run','stepSize'])state[key]=a[key]+(b[key]-a[key])*mix;
    const turn=b.angle-a.angle;
    state.angle=a.angle+Math.atan2(Math.sin(turn),Math.cos(turn))*mix;
  }
}
