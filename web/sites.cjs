// Site drawings in metres. +Z faces the street. The baked drawing travels in
// line.json so Go, the renderer, navigation and the packing tests use one plan.
module.exports=function plan(parcels){
  const sites=[];
  function parcel(id,u,v,reach){
    const [x,z]=parcels[id];
    const site={id,x,z,approach:[x+u,z+v,reach],solids:[],overhead:[],steps:[],bays:[]};
    sites.push(site);return site;
  }
  // solids: centre x/z, width, depth, top, optional yaw. Overhead: x/z, w/d, bottom, top.
  const a=parcel('weaponShop',1.25,-1.12,1.22);
  a.outline=[[-4,-3.125],[4,-3.125],[4,3.125],[-4,3.125]];
  a.steps=[[0,0,8,6.25,.18],[.91,3.31,3.42,.37,.14],[.91,3.68,3.68,.37,.095],[.91,4.05,3.94,.37,.05]];
  a.solids=[
    [0,-3.035,8,.18,6.4],[-3.91,0,.18,6.25,6.8],[3.91,0,.18,6.25,4.65],
    [-2.25,3.045,3.5,.16,6.7],[3.16,3.045,1.68,.16,4.75],
    [-.56,3.25,.23,.58,3.4],[2.38,3.25,.23,.58,3.4],
    [-2.21,2.63,3.16,.68,1.12],[3.12,2.63,1.34,.68,1.12],
    [-3.55,-.3,.56,4.38,2.96],[3.55,-.96,.56,3.66,2.94],
    [-1.7,-2.7,3.05,.5,3.1],[1.25,-2.04,2.26,.66,1.21],
    [-.82,.32,1.92,.9,1.62],[3.33,1.58,.83,1.25,1.05],
    [-3.23,4.49,3.38,.81,.89],[3.85,4.49,2.64,.81,.89],
    [-5.5,2.46,.97,.97,4.6],[5.44,2.46,.97,.97,4.6]
  ];
  for(const s of [-1,1])a.solids.push([s*4.17,-.5,.39,3.98,3.04]);
  a.overhead=[[-2.37,0,4.52,7.53,5.92,7.54],[2.03,0,4.96,7.2,4.46,5.38],
    [-2.23,1.94,3.52,3.09,3.03,3.32],[1.15,3.72,6.2,1.52,2.97,4.74]];

  const m=parcel('vehicleShop',0,-1.22,1.32);
  // Replace each 2x2 front corner by a six-chord quarter circle; return
  // the exact lost chord area to the depth rather than measuring the AABB.
  const f=(80+8-24*Math.sin(Math.PI/12))/26;
  m.front=f;
  m.outline=[[-6.5,-f],[6.5,-f]];
  for(const s of [1,-1])for(let j=0;j<=6;j++){
    const t=(s>0?j:6-j)*Math.PI/12;
    m.outline.push([s*(4.5+2*Math.cos(t)),f-2+2*Math.sin(t)]);
  }
  m.glass=[];
  for(const s of [-1,1]){
    const arc=m.outline.filter(([x,z])=>x*s>0&&z>0).sort((p,q)=>p[1]-q[1]);
    const pts=[[s*6.5,-f],...arc,[s*1.53,f]];
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[u,v]=pts[i];
      m.glass.push([(x+u)/2,(z+v)/2,Math.hypot(x-u,z-v),.094,3.45,Math.atan2(z-v,u-x)]);
    }
  }
  m.solids=[...m.glass,[0,-f+.09,13,.18,4.8],[-1.5,f,.18,.37,3.2],[1.5,f,.18,.37,3.2],
    [0,-2.33,2.08,.77,1.04],[-4.05,.7,4.32,2.74,2.51],[3.38,.21,3.22,4.94,2.99],
    [-4.96,-2.19,2.44,1,1.43],[-2.32,-2.19,2.43,1,1.45],[5.88,-1.76,.78,1.62,.95],
    [-4.52,-8.58,7.38,4.2,3.98],[4.48,-8.31,6.14,7.98,3.01]];
  m.overhead=[[0,-.1,14.6,7.84,3.28,5.36],[0,3.88,4.42,1.25,2.89,3.4]];
  for(const s of [-1,1])m.solids.push([s*5.76,4.97,4.42,.82,1.05],[s*7.76,2.69,1.1,1.1,4.6]);

  const h=parcel('warehouse',-3.63,3.35,1.05),side=4.8,end=90/(4*side);
  h.outline=[[-side,-end],[side,-end],[side,end],[-side,end]];
  // Two light vehicle positions share a single heavy aircraft stand. A bay
  // includes the permitted clearance radius, not just the chassis width.
  h.bays=[[-2.3,.26,2.18],[2.3,.26,2.18],[0,.26,4.36]];
  h.solids=[[0,.09-end,2*side,.18,6.97],[0,.35-end,9.4,.38,3.2]];
  for(const s of [-1,1]){
    h.solids.push([s*4.7,0,.2,2*end,4.42],[s*4.48,end-.23,.45,.46,4.5],
      [s*4.39,2.95,.42,1.45,2.36],[s*6.57,6.77,2.92,1.07,1.14],
      [s*6.62,4.12,1.02,1.02,3.9]);
  }
  h.arch=Array.from({length:33},(_,i)=>{
    const x=10.78*(i/32-.5);
    return [x,3.98+3.31*(1-(x/5.39)**2)];
  });
  for(let i=1;i<h.arch.length;i++){
    const [x,y]=h.arch[i-1],[u,v]=h.arch[i];
    h.overhead.push([(x+u)/2,.36,u-x,10.58,Math.min(y,v)-.31,Math.max(y,v)+.19]);
  }
  h.overhead.push([0,5.22,9.12,.47,4.02,5.6],[0,2.8,3.69,.19,3.63,4.36]);
  return sites;
};
