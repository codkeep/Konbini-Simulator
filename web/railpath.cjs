// Bake one arc-length table for the Go simulation and the Three.js scene.
const T=require('three');
module.exports=function layout({railway,blocks,groves,outerRoads}){
  const curve=new T.CatmullRomCurve3(railway.points.map(([x,z])=>new T.Vector3(x,0,z)),true);
  curve.arcLengthDivisions=4096;
  const size=Math.round(curve.getLength()),samples=curve.getSpacedPoints(size).slice(0,-1);
  const nearest=(x,z)=>samples.reduce((best,p,i)=>Math.hypot(x-p.x,z-p.z)<Math.hypot(x-samples[best].x,z-samples[best].z)?i:best,0);
  const stops=railway.stations.map(([,x,z])=>nearest(x,z));
  const bridge=stops[2]+123;
  const round=x=>+x.toFixed(4);
  const track=samples.map(({x,z},i)=>{
    const u=Math.min(1,Math.max(0,(89-Math.abs(i-bridge))/49));
    return [round(x),round(z),round(5.6*u*u*(3-2*u))];
  });
  // Keep frontages in pairs facing the street. Avoid existing structures,
  // crossings, right of way, and the planted shoulders of the roads.
  const lots=[];
  function segmentDistance(x,z,[a,b],[c,d]){
    const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    return Math.hypot(x-a-u*t,z-b-v*t);
  }
  function add(x,z,yaw,type){
    if(Math.max(Math.abs(x),Math.abs(z))>186||Math.max(Math.abs(x),Math.abs(z))<78)return;
    if(blocks.some(([a,b,w,d])=>Math.hypot(Math.max(0,Math.abs(a-x)-w/2),Math.max(0,Math.abs(b-z)-d/2))<6.45))return;
    if(lots.some(([a,b])=>Math.hypot(x-a,z-b)<10.5)||groves.some(([a,b])=>Math.hypot(x-a,z-b)<6.3))return;
    if(outerRoads.some(r=>r.points.slice(1).some((p,i)=>segmentDistance(x,z,r.points[i],p)<r.width/2+4.6)))return;
    if(samples[nearest(x,z)].distanceTo(new T.Vector3(x,0,z))<11.6)return;
    lots.push([round(x),round(z),round(yaw),type]);
  }
  for(const [i,p] of samples.entries()){
    if(i%12||Math.abs(i-bridge)<55)continue;
    const a=curve.getTangentAt(i/size),yaw=Math.atan2(a.x,a.z);
    add(p.x-16*a.z,p.z+16*a.x,yaw+Math.PI/2,i%48===0?2:1);
  }
  for(const {points,width} of outerRoads.slice().reverse())for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-z),yaw=Math.atan2(u-x,v-z);
    for(let t=6;t<len;t+=11.6)for(const side of [-1,1]){
      const d=side*(width/2+6.45);
      add(x+(t*(u-x)+d*(v-z))/len,z+(t*(v-z)-d*(u-x))/len,yaw-side*Math.PI/2,lots.length%4===0?2:1);
    }
  }
  return {track,stops,bridge,lots};
};
