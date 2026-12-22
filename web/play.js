const p={x:entryX,z:4.18,angle:.35,facing:.35,ground:0,floor:0,walk:0,stride:0,run:0,stepSize:1,inside:false,awning:false,reach:0,weapon:'',attack:0,hit:0,
  borrowed:false,basket:false,can:false,vx:0,vz:0,door:0,open:false,vend:0,ready:false,bell:0,till:0,paid:false,lock:0};
const radius=.237,bodyCapsule=new Capsule(v(),v(),radius),worldGeometry=new T.Group();
function obstacle(x,z,w,d,rot=0){
  const m=new T.Mesh(cube);m.scale.set(w,2.7,d);m.position.set(x,1.13,z);m.rotation.y=rot;worldGeometry.add(m);
}
function post(x,z,r){
  const m=new T.Mesh(new T.CylinderGeometry(r,r,2.69,10));m.position.set(x,1.13,z);worldGeometry.add(m);
}
// Walkable gaps are measured from the solid bases. No contact volumes for signs, cables or shadows.
for(const [x,z,w,d,a]of [
  [-5.65,-2.383,.182,5.68],[2.46,-2.391,.206,5.705],[-1.6,-5.198,8.302,.253],
  [-4.02,.362,3.445,.196],[1.116,.362,2.87,.196],[-1.535,-4.731,7.69,.714],
  [-1.456,-3.02,1.384,.73],[-5.107,.889,1.239,.836,.035],[-3.895,.77,.956,.529],[-2.808,.797,.649,.372,-.094],
  [-6.08,2.333,.72,.507,.18],[-3.6,2.748,3.237,.121],[3.855,.204,.121,3.493],
  [-6.427,-3.437,.658,3.56],[2.94,-1.749,.658,2.39],
  [-.435,-5.787,2.112,.627],[-4.80,-6.193,.739,.526,.05],[2.836,-5.908,.739,.526,-.176],
  [1.547,-5.792,1.408,.599],[-4.31,-5.741,1.442,.604]
])obstacle(x,z,w,d,a);
function facilityWall(cx,cz,rot,lx,lz,w,d){
  const c=Math.cos(rot),s=Math.sin(rot);
  obstacle(cx+c*lx+s*lz,cz-s*lx+c*lz,w,d,rot);
}
for(const [x,z,w,d,,kind] of district.blocks)if(kind>=10){
  const rot=x>0?-Math.PI/2:Math.PI/2,wall=.19;
  // Keep the plaza-facing bay open while retaining the back and side walls.
  facilityWall(x,z,rot,0,-w/2+wall/2,d,wall);
  facilityWall(x,z,rot,-d/2+wall/2,0,wall,w);
  facilityWall(x,z,rot,d/2-wall/2,0,wall,w);
}
post(npcX,npcZ,.24);
for(const r of racks)obstacle(r.x,r.z,r.width,.442,r.rot);
for(const args of [[-6.281,1.044,.323],[-6.636,.376,.21],[2.782,1.093,.373],[2.981,.421,.255],[3.827,2.066,.19],[3.846,-2.028,.098],
  [3.92,-3.73,.118],[3.72,-4.893,.171],[-6.482,-5.855,.173],[3.14,-4.121,.179],[-5.45,2.488,.179]])post(...args);
for(const item of [...Object.values(district.places),...district.fixtures])obstacle(...item);
for(const [x,z,r] of district.trees)post(x,z,.57*r);
for(const [x,z] of district.lanterns)post(x,z,.15);
for(const [x,z] of district.gate)post(x,z,.22);
const collisionTree=new Octree().fromGraphNode(worldGeometry);
const doorBoxes=[new T.Box3(),new T.Box3()],nearest=v();
function doorPosition(){
  for(let i=0;i<2;i++){
    const dir=i?1:-1,slide=dir*.952*p.door;
    glassWings[i].position.x=slide;
    const x=entryX+slide+dir*.491;
    doorBoxes[i].min.set(x-.495,.17,entryZ-.057);doorBoxes[i].max.set(x+.495,2.47,entryZ+.057);
  }
}
doorPosition();
const keys=new Set();
const sprintHeld=()=>keys.has('ShiftLeft')||keys.has('ShiftRight');
// Shared by input, the reticle, touch controls and every avatar rig.
function canUseWeapon(s){
  if(!s.weapon||s.downUntil)return false;
  return !s.riding||!!s.rail||!!(s.vehicle?.spec&&Number.isInteger(s.seat)&&s.seat>0&&s.seat<s.vehicle.spec.seats.length);
}
const bikeTarget=bikes[0];
const facilitySpots=district.facilities;
const targets=[
  ...Object.entries(district.targets).map(([id,[x,z,reach]])=>({id,x,z,reach})),
  {id:'door',x:entryX,z:entryZ,reach:1.52},
  {id:'umbrella',x:-2.79,z:.98,reach:1.08},
  {id:'machine',x:-5.07,z:1.33,reach:1.2},
  ...bikes,...motorPool.all,...weaponModels,
  {id:'bin',x:-3.886,z:1.021,reach:.939},
  {id:'till',x:-1.453,z:-2.711,reach:1.161,inside:true},
  ...Object.entries(facilitySpots).map(([id,[x,z,reach]])=>({id,x,z,reach,inside:id==='taskNpc'})),
  ...racks.map(s=>({id:'rack',x:s.x,z:s.z,reach:.983,inside:true,rack:s}))
];
function insideShop(x,z){return x> -5.67&&x<2.47&&z<entryZ&&z> -5.231;}
function proximity(){
  if(p.downUntil)return null;
  if(p.rail)return coastLine.interior();
  if(p.riding)return p.vehicle||bikeTarget;
  let winner=null,score=Infinity;
  const facingX=sin(p.angle),facingZ=cos(p.angle);
  for(const it of targets){
    if(it.reserved||it.id==='taskNpc'&&(p.z< -2.5||p.basket))continue;
    if(it.id!=='door'&&!!it.inside!==p.inside)continue;
    if(it.id==='weapon'){
      if(!it.root.visible||it.deck!==(p.deck||0))continue;
    }else if(it.id==='bike'){
      if((it.deck||0)!==(p.deck||0))continue;
    }else if(p.deck&&it.id!=='cart')continue;
    let x=it.x,z=it.z;
    if(it.id==='cart'){
      if(it.airborne||(it.deck||0)!==(p.deck||0))continue;
      const s=sin(it.heading),c=cos(it.heading),dx=p.x-x,dz=p.z-z;
      const side=clamp(dx*c-dz*s,-it.spec.w/2,it.spec.w/2),ahead=clamp(dx*s+dz*c,-it.spec.d/2,it.spec.d/2);
      x+=side*c+ahead*s;z+=ahead*c-side*s;
    }
    if(it.rack){
      const span=it.rack.width*.5-.065;
      if(it.rack.rot===0)x+=clamp(p.x-x,-span,span);else z+=clamp(p.z-z,-span,span);
    }
    const dx=x-p.x,dz=z-p.z,d2=dx*dx+dz*dz;
    if(d2>it.reach*it.reach)continue;
    const d=sqrt(d2),look=(facingX*dx+facingZ*dz)/max(.01,d);
    let rank=d-.168*look;
    if(it.id==='door'&&abs(p.x-entryX)<.767)rank-=.43;
    if(it.id==='till'&&abs(p.x-it.x)<.677)rank-=.335;
    if(it.id==='taskNpc'&&abs(p.x-it.x)<.77)rank-=.86;
    if(it.owner||it.seats?.every(Boolean))rank+=.32;
    if(rank<score){score=rank;winner=it.id==='bike'||it.id==='cart'||it.id==='weapon'?it:{id:it.id,x,z,rack:it.rack};}
  }
  return winner||coastLine.nearby();
}
function inThreshold(){return abs(p.z-entryZ)<radius+.111&&abs(p.x-entryX)<1.142;}
function interact(){
  if(p.lock>0)return;
  const target=proximity();if(!target)return;
  const {id,x,z}=target;
  if(netGame){netGame.use(id,target);return;}
  if(id==='bike'){toggleBike();return;}
  p.facing=Math.atan2(x-p.x,z-p.z);p.lock=.228;p.reach=.49;
  const play=k=>foley.play(k,x,z);
  if(id==='door'){
    if(p.open&&inThreshold()){play('jam');return;}
    p.open=!p.open;play(p.open?'open':'close');
  }else if(id==='umbrella'){
    p.borrowed=!p.borrowed;rackUmbrella.visible=!p.borrowed;play('umbrella');
  }else if(id==='machine'){
    if(p.ready){p.can=true;p.ready=false;soda.visible=false;play('take');}
    else if(p.vend<=0){p.vend=.571;play('vend');}
  }else if(id==='bin'){
    p.can=false;play('bin');
  }else if(id==='rack'){
    p.basket=!p.basket;play('wrap');
  }else if(id==='till'){
    p.paid=p.basket;p.basket=false;p.till=1.14;play('till');
  }
}
// Same contour and edge convention as the server's platformFloor.
function platformFloor(x,z){
  for(const {bounds:b,outline,height} of district.line.platforms){
    if(x<b[0]||z<b[1]||x>b[2]||z>b[3])continue;
    let inside=false;
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const u=outline[i],v=outline[j];
      if((u[1]>z)!==(v[1]>z)&&x<u[0]+(v[0]-u[0])*(z-u[1])/(v[1]-u[1]))inside=!inside;
    }
    if(inside)return height;
  }
  return 0;
}
// The bridge and the land beneath it share X/Z. Only sample these rail
// segments after the server has assigned the actor to the upper surface.
const bridgeDeck=-2;
function spanHeight(x,z){
  const {track,bridge}=district.line;
  let best=Infinity,h=0;
  for(let i=bridge-89;i<bridge+89;i+=2){
    const a=track[i],b=track[i+2],dx=x-a[0],dz=z-a[1];
    if(abs(dx)>8||abs(dz)>8)continue;
    const u=b[0]-a[0],v=b[1]-a[1],t=clamp((dx*u+dz*v)/(u*u+v*v),0,1);
    const d=(dx-u*t)**2+(dz-v*t)**2;
    if(d<best){best=d;h=a[2]+(b[2]-a[2])*t;}
  }
  return h;
}
function floorAt(x,z,deck=0){
  if(deck===bridgeDeck)return spanHeight(x,z)+.06;
  if(deck>0)return deckLevels[deck-1];
  if(onPavement(x,z))return z>8.68&&z<13.91&&x< -3.975&&x> -12.525?.168:H+.012;
  if(x< -7||x>=curbX||z>=curbZ||z< -5.47)return platformFloor(x,z);
  if(x>-5.73&&x<2.538&&z>=-5.272&&z<.404)return .202;
  if(abs(x-entryX)<1.018&&z<.56&&z>=.403)return .217;
  if(abs(x-entryX)<.947&&z>.548&&z<1.423)return .185;
  return H+.012;
}
function resolveWalk(dx,dz){
  const limit=half-radius-.026;
  let x=clamp(p.x+dx,-limit,limit),z=clamp(p.z+dz,-limit,limit);
  for(let k=0;k<3;k++){
    bodyCapsule.start.set(x,.453,z);bodyCapsule.end.set(x,1.433,z);
    const hit=collisionTree.capsuleIntersect(bodyCapsule);
    if(hit&&hit.depth>1e-7){x+=hit.normal.x*hit.depth;z+=hit.normal.z*hit.depth;}
    let touched=false;
    for(const panel of doorBoxes){
      const mid=bodyCapsule.start.set(x,.8,z);
      panel.clampPoint(mid,nearest);
      const dist=mid.distanceTo(nearest);
      if(dist>1e-7&&dist<radius){
        mid.sub(nearest).multiplyScalar((radius-dist)/dist);x+=mid.x;z+=mid.z;touched=true;
      }
    }
    const push=parkedContact(x,z);
    if(push){x+=push.x;z+=push.z;}
    if(!hit&&!touched&&!push)break;
  }
  const dist=Math.hypot(x-p.x,z-p.z);p.x=x;p.z=z;
  return dist;
}
function simulate(dt,yaw){
  if(!p.open&&p.door>0&&inThreshold()){
    p.open=true;foley.play('jam',entryX,entryZ);
  }
  const next=clamp(p.door+(p.open?1:-1)*dt*1.856,0,1);
  if(next!==p.door){p.door=next;doorPosition();if(next===0||next===1)foley.play('latch',entryX,entryZ);}
  p.lock=max(0,p.lock-dt);p.reach=max(0,p.reach-dt);
  if(p.vend>0){
    p.vend=max(0,p.vend-dt);soda.visible=p.vend<.22;soda.position.y=.002+.182*min(1,p.vend/.22)**2;
    if(p.vend===0)p.ready=true;
  }
  p.till=max(0,p.till-dt);checkout.visible=p.till>0;
  p.bell=max(0,p.bell-dt);bellTongue.position.x=.022*p.bell*sin(p.bell*45);
  if(p.riding){rideStep(dt);return;}
  let strafe=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
  let back=Number(keys.has('KeyS'))-Number(keys.has('KeyW'));
  const mag=Math.hypot(strafe,back),speed=(p.inside?1.64:2.099)*(sprintHeld()?1.8:1)/max(1,mag);
  const dx=(strafe*cos(yaw)+back*sin(yaw))*speed,dz=(back*cos(yaw)-strafe*sin(yaw))*speed;
  if(mag>.01)p.facing=Math.atan2(dx,dz);
  p.angle+=Math.atan2(sin(p.facing-p.angle),cos(p.facing-p.angle))*(1-Math.exp(-dt*15));
  const smooth=1-Math.exp(-dt*(mag?18:29));
  p.vx+=(dx-p.vx)*smooth;p.vz+=(dz-p.vz)*smooth;
  const distance=abs(p.vx)+abs(p.vz)>.003?resolveWalk(p.vx*dt,p.vz*dt):0;
  p.inside=insideShop(p.x,p.z);
  p.awning=p.x> -6.102&&p.x<2.88&&p.z<1.41&&p.z> -5.41;
  p.floor=floorAt(p.x,p.z);p.ground+=(p.floor-p.ground)*(1-Math.exp(-dt*41));
  p.walk+=(min(1,distance/dt/1.54)-p.walk)*(1-Math.exp(-dt*19));
  const previous=p.stride;
  advanceGait(p,distance,dt,true);footfall(p,previous);
}
function stepGame(t,dt,yaw){
  if(netGame){netGame.step(t,dt,yaw);return;}
  const slices=Math.ceil(dt*96);
  for(let j=0;j<slices;j++)simulate(dt/slices,yaw);
  animatePlayer(p,t,dt);animateRide(t,dt);foley.update(p,yaw,p.door);
}
