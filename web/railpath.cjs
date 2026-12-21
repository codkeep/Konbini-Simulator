// Bake one arc-length table for the Go simulation and the Three.js scene.
const T=require('three');
const round=x=>+x.toFixed(4);
const distance=([x,z],[a,b])=>Math.hypot(a-x,b-z);
const segments=({points,width})=>points.slice(1).map((b,i)=>({a:points[i],b,width}));

function intersection([x,z],[x1,z1],[a,b],[a1,b1]){
  const dx=x1-x,dz=z1-z,u=a1-a,v=b1-b,det=dx*v-dz*u;
  if(Math.abs(det)<1e-9)return;
  const t=((a-x)*v-(b-z)*u)/det,s=((a-x)*dz-(b-z)*dx)/det;
  if(t>=0&&t<=1&&s>=0&&s<=1)return [x+t*dx,z+t*dz];
}

function streetPlan(outerRoads){
  const roads=outerRoads.slice();
  // Terminate on the perimeter centreline. The SE block is a motor pool
  // and helipad apron, not a continuation of either 17 m street.
  for(const x of [-44.25,-17,44.25])roads.push({width:6,points:[[x,-68],[x,69]]});
  for(const z of [-44.25,-17,45])roads.push({width:6,points:[[-70,z],[70,z]]});
  roads.push({width:6,points:[[17,-68],[17,-17]]},{width:6,points:[[17,45],[17,69]]},
    {width:6,points:[[-70,17],[-17,17]]},{width:6,points:[[44.25,17],[69,17]]});

  const nodes=new Map(),runs=roads.map(segments);
  for(let i=0;i<runs.length;i++)for(let j=0;j<i;j++){
    for(const r of runs[i])for(const s of runs[j]){
      const pt=intersection(r.a,r.b,s.a,s.b);
      if(!pt)continue;
      const [x,z]=pt.map(round),key=`${x},${z}`;
      if(!nodes.has(key))nodes.set(key,{x,z,width:0,arms:[]});
      const node=nodes.get(key);
      node.width=Math.max(node.width,r.width,s.width);
      for(const road of [r,s])for(const end of [road.a,road.b]){
        if(distance(pt,end)<node.width/2+2.9)continue;
        const yaw=round(Math.atan2(end[0]-x,end[1]-z));
        if(!node.arms.some(([a])=>a===yaw))node.arms.push([yaw,road.width]);
      }
    }
  }
  // Only round free bends. Bake the short fillet once so paint, crossings
  // and setbacks all use the same centreline, even on long straights.
  function bend(p,i,points){
    const a=points[i-1],b=points[i+1];
    if(!a||!b||nodes.has(p.join(',')))return [p];
    const l=distance(a,p),r=distance(b,p),cut=Math.min(5,l*.32,r*.32);
    return Array.from({length:9},(_,k)=>{
      const t=k/8;
      return p.map((v,j)=>round(v+cut*((1-t)**2*(a[j]-v)/l+t*t*(b[j]-v)/r)));
    });
  }
  const streets=roads.map(({points,width})=>({points:points.flatMap(bend),width}));
  return {streets,junctions:[...nodes.values()]};
}

module.exports=function layout({railway,blocks,groves,outerRoads,outerSigns=[],coast}){
  const curve=new T.CatmullRomCurve3(railway.points.map(([x,z])=>new T.Vector3(x,0,z)),true);
  curve.arcLengthDivisions=4096;
  const size=Math.round(curve.getLength()),samples=curve.getSpacedPoints(size).slice(0,-1);
  const nearest=(x,z)=>samples.reduce((best,p,i)=>Math.hypot(x-p.x,z-p.z)<Math.hypot(x-samples[best].x,z-samples[best].z)?i:best,0);
  const stops=railway.stations.map(([,x,z])=>nearest(x,z));
  const bridge=stops[2]+123;
  const track=samples.map(({x,z},i)=>{
    const u=Math.min(1,Math.max(0,(89-Math.abs(i-bridge))/49));
    return [round(x),round(z),round(5.6*u*u*(3-2*u))];
  });
  // One city-side contour per stop, shared by the mesh and all ground probes.
  // Sample between sleepers, wrapping both ends of the first station.
  const platforms=stops.map(stop=>{
    const near=[],far=[];
    for(let j=-19;j<=18;j++){
      const i=(stop+j+size)%size,[x,z]=track[i],[a,b]=track[(i+1)%size];
      const length=Math.hypot(a-x,b-z);
      const edge=d=>[round((x+a)/2-d*(b-z)/length),round((z+b)/2+d*(a-x)/length)];
      near.push(edge(1.60));far.push(edge(5.78));
    }
    const outline=near.concat(far.reverse()),xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1]);
    return {height:.14,bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],outline};
  });
  const {streets,junctions}=streetPlan(outerRoads),runs=streets.flatMap(segments);
  const crossings=[];
  for(const {a,b,width} of runs)for(let j=0;j<size;j++){
    const p=track[j],q=track[(j+1)%size];
    if(p[2]||q[2])continue;
    const hit=intersection(a,b,p,q);
    if(!hit)continue;
    const [x,z]=hit,i=nearest(x,z);
    // Reserve the bridge approaches and the full city-side platforms.
    if(Math.abs(i-bridge)<90||stops.some(k=>Math.min(Math.abs(i-k),size-Math.abs(i-k))<28+width/2))continue;
    if(crossings.some(c=>Math.hypot(c.x-x,c.z-z)<.01))continue;
    crossings.push({i,x,z,yaw:Math.atan2(b[0]-a[0],b[1]-a[1]),width});
  }
  crossings.sort((a,b)=>a.i-b.i);

  // Follow the coast from the east lip to the west lip. The two water
  // boxes overlap at the elbow; local +Z runs down each channel.
  const [eastLip,eastBend,eastTip,westTip,westBend,westLip]=coast.slice(3,9);
  const water=[
    [(eastTip[0]+westBend[0])/2,(eastTip[1]+westBend[1])/2,distance(eastTip,westTip),
      distance(eastBend,eastTip),Math.atan2(westBend[0]-westTip[0],westBend[1]-westTip[1])],
    [(eastLip[0]+westLip[0])/2,(westBend[1]+westLip[1])/2,distance(eastLip,westLip),distance(westBend,westLip),0]
  ];

  // Keep frontages in pairs facing the street. Avoid existing structures,
  // crossings, right of way, and the planted shoulders of the roads.
  const lots=[],setback=7.6; // eaves, projecting lamps and a clear kerb
  function segmentDistance(x,z,[a,b],[c,d]){
    const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    return Math.hypot(x-a-u*t,z-b-v*t);
  }
  function onLand(x,z){
    let inside=false;
    for(let i=0;i<coast.length;i++){
      const a=coast[i],b=coast[(i+1)%coast.length];
      if(segmentDistance(x,z,a,b)<setback)return false;
      if((a[1]>z)!==(b[1]>z)&&x<a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]))inside=!inside;
    }
    return inside;
  }
  function add(x,z,yaw,type){
    if(Math.max(Math.abs(x),Math.abs(z))<78||!onLand(x,z))return;
    if(blocks.some(([a,b,w,d])=>Math.hypot(Math.max(0,Math.abs(a-x)-w/2),Math.max(0,Math.abs(b-z)-d/2))<6.45))return;
    if(lots.some(([a,b])=>Math.hypot(x-a,z-b)<11.5)||groves.some(([a,b])=>Math.hypot(x-a,z-b)<7))return;
    if(outerSigns.some(([a,b])=>Math.hypot(x-a,z-b)<9))return;
    if(runs.some(({a,b,width})=>segmentDistance(x,z,a,b)<width/2+setback))return;
    if(crossings.some(c=>Math.hypot(x-c.x,z-c.z)<15))return;
    const p=samples[nearest(x,z)];
    if(Math.hypot(x-p.x,z-p.z)<14)return;
    lots.push([round(x),round(z),round(yaw),type]);
  }
  for(const [i,p] of samples.entries()){
    if(i%12||Math.abs(i-bridge)<55)continue;
    const a=curve.getTangentAt(i/size),yaw=Math.atan2(a.x,a.z);
    add(p.x-16*a.z,p.z+16*a.x,yaw+Math.PI/2,i%48===0?2:1);
  }
  for(const {a:[x,z],b:[u,v],width} of runs.slice().reverse()){
    const len=Math.hypot(u-x,v-z),yaw=Math.atan2(u-x,v-z);
    for(let t=6;t<=len-5;t+=11.6)for(const side of [-1,1]){
      const d=side*(width/2+setback+.2);
      add(x+(t*(u-x)+d*(v-z))/len,z+(t*(v-z)-d*(u-x))/len,yaw-side*Math.PI/2,lots.length%4===0?2:1);
    }
  }
  return {track,stops,platforms,bridge,lots,crossings,water,streets,junctions};
};
