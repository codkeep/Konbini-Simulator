const ride={heading:-.94,speed:0,steer:0,phase:.43,spin:0,blend:0,bank:0,water:0,chain:0,
  step:v(),startYaw:0,blocked:0,bellDelay:0,follow:true};
p.riding=false;p.speed=0;
const testBody=new Capsule(v(),v(),.2);
function streetClear(x,z,r){
  if(max(abs(x),abs(z))+r>half-.035)return false;
  // The doorway is walkable, but the bike stays outside even with the panels open.
  if(x>-5.77-r&&x<2.57+r&&z> -5.37-r&&z<.47+r)return false;
  testBody.radius=r;testBody.start.set(x,.47,z);testBody.end.set(x,1.59,z);
  return !collisionTree.capsuleIntersect(testBody);
}
// Overlapping circles cover both tyres, the rider and the basket, including during a pivot.
const footprint=[[-.77,.177],[-.43,.21],[-.06,.244],[.295,.30],[.63,.233],[.789,.162]];
function canRide(x,z,a){
  const dx=sin(a),dz=cos(a);
  for(const [along,r] of footprint)if(!streetClear(x+dx*along,z+dz*along,r))return false;
  return true;
}
function canRidePath(x0,z0,a0,x1,z1,a1){
  const turnAmount=Math.atan2(sin(a1-a0),cos(a1-a0));
  const distance=Math.max(Math.hypot(x1-x0,z1-z0),Math.abs(turnAmount));
  const steps=Math.max(1,Math.ceil(distance/.05));
  for(let i=1;i<=steps;i++){
    const k=i/steps;
    if(!canRide(x0+(x1-x0)*k,z0+(z1-z0)*k,a0+turnAmount*k))return false;
  }
  return true;
}
function parkedContact(x,z){
  const fx=sin(ride.heading),fz=cos(ride.heading);
  const along=clamp((x-bikeTarget.x)*fx+(z-bikeTarget.z)*fz,-.78,.76);
  const dx=x-bikeTarget.x-fx*along,dz=z-bikeTarget.z-fz*along,d=Math.hypot(dx,dz);
  const overlap=radius+(along>.17?.236:.165)-d;
  if(overlap<=1e-6)return null;
  if(d<1e-6)return {x:fz*overlap,z:-fx*overlap};
  return {x:dx*overlap/d,z:dz*overlap/d};
}
function parkingSpot(){
  const fx=sin(ride.heading),fz=cos(ride.heading);
  for(const offset of [-.2,.12,-.54,.54,-.81,.81])for(const side of [-1,1]){
    const x=bikeTarget.x+fx*offset+fz*.58*side,z=bikeTarget.z+fz*offset-fx*.58*side;
    if(streetClear(x,z,radius+.015)&&!parkedContact(x,z))return {x,z};
  }
  return null;
}
function ringBike(){
  if(netGame){netGame.use('bell');return;}
  if(ride.bellDelay>0||proximity()?.id!=='bike')return;
  ride.bellDelay=.33;p.bell=1.1;foley.play('bike',bikeTarget.x,bikeTarget.z);
}
function toggleBike(){
  if(p.riding){
    if(abs(ride.speed)>.85)foley.play('stop');
    ride.speed=p.speed=0;
    const spot=parkingSpot();
    if(!spot){ride.blocked=1.6;foley.play('jam');return;}
    p.x=spot.x;p.z=spot.z;p.ground=p.floor=floorAt(p.x,p.z);
    p.riding=false;ride.steer=ride.bank=0;bikeLight.visible=false;foley.play('stand');
  }else{
    ride.step.set(p.x,p.ground,p.z);ride.startYaw=p.angle;
    p.riding=true;p.x=bikeTarget.x;p.z=bikeTarget.z;ride.follow=true;
    bikeLight.visible=true;ringBike();
  }
  p.angle=p.facing=ride.heading;p.reach=p.walk=p.vx=p.vz=p.run=0;
  p.lock=.35;ride.blocked=0;ride.chain=ride.water=0;dirty=true;
}
function rideStep(dt){
  const b=ride;
  const steer=Number(keys.has('KeyA'))-Number(keys.has('KeyD'));
  const throttle=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
  const brake=keys.has('Space'),target=brake||b.blend<.56?0:throttle>0?3.55:throttle*1.43;
  const acc=brake?14:b.speed*target<0?9:throttle?4.65:3.25;
  b.speed+=clamp(target-b.speed,-acc*dt,acc*dt);
  b.steer+=(steer-b.steer)*(1-Math.exp(-dt*13));
  if(abs(b.steer)<.001)b.steer=0;
  const turn=b.steer*(1.85+.22*abs(b.speed))*(b.speed<-.05?-1:1)*dt;
  const a=b.heading+turn;
  if(turn&&canRidePath(p.x,p.z,b.heading,p.x,p.z,a))b.heading=a;
  const ds=b.speed*dt,fx=sin(b.heading),fz=cos(b.heading);
  const x=p.x+fx*ds,z=p.z+fz*ds;
  if(ds&&canRidePath(p.x,p.z,b.heading,x,z,b.heading)){
    p.x=bikeTarget.x=x;p.z=bikeTarget.z=z;
    b.spin-=ds/.365;b.phase-=ds*TAU/2.44;
    b.chain+=abs(ds);b.water+=abs(ds);
    if(b.chain>.61){b.chain-=.61;foley.play('chain',x,z);}
    if(b.water>.28){
      b.water-=.28;
      for(const d of [-.577,.577])if(floorAt(x+d*fx,z+d*fz)===0)kickWater(x+d*fx,z+d*fz);
    }
  }else if(ds){
    if(abs(b.speed)>1.1)foley.play('stop');
    b.speed=0;
  }
  p.speed=b.speed;p.angle=p.facing=b.heading;p.floor=floorAt(p.x,p.z);
  p.ground+=(p.floor-p.ground)*(1-Math.exp(-dt*21));
  p.awning=p.x> -6.102&&p.x<2.88&&p.z<1.41&&p.z> -5.41;
  b.bank+=(-b.steer*abs(b.speed)*.042-b.bank)*(1-Math.exp(-dt*7));
}

function positionBike(dt,active=p.riding,model=bikeTarget,b=ride){
  const {x,z,cycleFrame,handlebars,frontHub,wheels,crank,pedals,stand,bikeLight}=model,fx=sin(b.heading),fz=cos(b.heading);
  if(!model.proprietor)cycleBeam.value[model.index].set(x,z,active?fx:0,active?fz:0);
  bikeLight.visible=active;
  const front=floorAt(x+fx*.577,z+fz*.577,model.deck),back=floorAt(x-fx*.577,z-fz*.577,model.deck);
  const k=1-Math.exp(-dt*30);
  cycleFrame.position.set(x,cycleFrame.position.y+((front+back)*.5-cycleFrame.position.y)*k,z);
  const pitch=cycleFrame.rotation.z+(Math.atan2(front-back,1.154)-cycleFrame.rotation.z)*k;
  cycleFrame.rotation.set(b.bank,b.heading-PI/2,pitch,'YZX');
  frontHub.rotation.y=b.steer*.41;handlebars.rotation.y=b.steer*.27;
  for(const w of wheels)w.rotation.z=b.spin;
  crank.rotation.z=b.phase;
  for(const foot of pedals)foot.rotation.z=-b.phase;
  stand.visible=!active;
}
for(const model of bikes)positionBike(1,false,model,model);

function positionCart(model=tour){
  const {body,tyres,seats,heading,x,z,wheel,spin,steer,headlamps}=model;
  body.position.set(x,model.ground,z);body.rotation.set(model.pitch||0,heading,model.bank||0,'YXZ');headlamps.visible=!!seats[0];
  for(const {hub,t,front} of tyres){if(front)hub.rotation.y=steer*.42;t.rotation.x=spin;}
  wheel.rotation.z=-steer*1.115;
  if(model.proprietor)return;
  const s=sin(heading),c=cos(heading);
  for(let i=0;i<2;i++){
    const u=i?.462:-.462;
    cycleBeam.value[4+i].set(x+u*c+.49*s,z-u*s+.49*c,seats[0]?s:0,seats[0]?c:0);
  }
}

// Two-link joint angles for an ankle on a pedal or a wrist on the turned bar.
function bend(upper,lower,a,b,forward,down,side,mix){
  const d=clamp(Math.hypot(forward,down),.02,a+b);
  const angle=Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1))*side;
  const pitch=-Math.atan2(forward,down)-Math.atan2(b*sin(angle),a+b*cos(angle));
  upper.rotation.x+=(pitch-upper.rotation.x)*mix;
  lower.rotation.x+=(angle-lower.rotation.x)*mix;
}
const ridePos=v(),rideRot=new T.Quaternion(),alongBike=quat(PI/2);
function animateRide(t,dt){
  const b=ride;
  b.bellDelay=max(0,b.bellDelay-dt);b.blocked=max(0,b.blocked-dt);
  b.blend=clamp(b.blend+(p.riding?1:-1)*dt*3.45,0,1);
  positionBike(dt);
  poseRider(localRig,p,b,t);
}
function poseRider(rig,p,b,t,model=bikeTarget){
  const {cycleFrame,handlebars}=model;
  const {shoeShade,traveler,hips,chest,head,satchel,tresses,gait}=rig;
  shoeShade.visible=b.blend<.05;
  if(!b.blend)return;
  const mix=b.blend*b.blend*(3-2*b.blend),effort=abs(b.speed)/3.55;
  if(p.riding){traveler.position.copy(b.step);traveler.rotation.y=b.startYaw;}
  ridePos.set(-.225,0,0).applyQuaternion(cycleFrame.quaternion).add(cycleFrame.position);
  traveler.position.lerp(ridePos,mix);traveler.position.y+=.09*sin(mix*PI);
  traveler.quaternion.slerp(rideRot.copy(cycleFrame.quaternion).multiply(alongBike),mix);
  const lean=.273+.058*effort+.009*sin(t*3),hipY=.915+.005*cos(2*b.phase)*effort;
  hips.position.y+=(hipY-hips.position.y)*mix;
  chest.rotation.set(lean*mix,0,.023*effort*sin(b.phase)*mix);
  head.rotation.x-=lean*.89*mix;head.rotation.y+=.18*b.steer*mix;
  satchel.rotation.x=-.046*effort*mix;
  for(const h of tresses)h.rotation.x+=effort*(.163+.044*sin(t*10));
  const turn=handlebars.rotation.y;
  for(const j of gait){
    const k=-j.s;
    j.thigh.position.x=j.s*(.095+.05*mix);
    const forward=.225-.12-.041+k*crankLength*cos(b.phase),down=hipY-.391-.115-k*crankLength*sin(b.phase);
    bend(j.thigh,j.shin,.277,.285,forward,down,1,mix);
    j.boot.rotation.x=-(j.thigh.rotation.x+j.shin.rotation.x);
    const handleX=.332-.135*cos(turn)+k*.29*sin(turn),handleZ=.135*sin(turn)+k*.29*cos(turn);
    const reachZ=(handleX+.225)*cos(lean)-(1.093-hipY)*sin(lean),reachX=-handleZ-j.s*.191;
    const drop=.395-(handleX+.225)*sin(lean)-(1.093-hipY)*cos(lean);
    j.arm.rotation.order='YXZ';j.arm.rotation.z*=1-mix;
    j.arm.rotation.y=Math.atan2(reachX,reachZ)*mix;
    bend(j.arm,j.fore,.21,.245,Math.hypot(reachX,reachZ),drop,-1,mix);
  }
}

function posePassenger(rig,s,b,t){
  const {traveler,hips,chest,head,gait,shoeShade,satchel,sleeved}=rig;
  const blend=s.rail?b.sit:b.blend,mix=blend*blend*(3-2*blend),driver=b.seat===0;
  shoeShade.visible=!s.rail&&mix<.05;satchel.visible=sleeved.visible=false;
  if(s.riding&&!s.rail){traveler.position.copy(b.step);traveler.rotation.y=b.startYaw;}
  const m=b.vehicle,seat=m.spec.seats[s.rail?b.bench:b.seat];
  if(!seat)return;
  const [sx,sz]=seat;
  ridePos.set(sx,m.spec.seatLift||0,sz).applyQuaternion(m.body.quaternion).add(m.body.position);
  traveler.position.lerp(ridePos,mix);traveler.position.y+=.115*sin(mix*PI);
  const inward=m.id==='rail'?-Math.sign(sx)*PI/2:0;
  rideRot.copy(m.body.quaternion);
  if(inward)rideRot.multiply(quat(inward));
  traveler.quaternion.slerp(rideRot,mix);
  hips.position.y+=(.806-hips.position.y)*mix;
  chest.rotation.x=(driver?.064:-.026)*mix;chest.rotation.z=-.014*b.steer*mix;
  head.rotation.y+=mix*(driver?.24*b.steer:.15*sin(t*.76+b.seat));
  for(const j of gait){
    bend(j.thigh,j.shin,.277,.285,.307,.275,1,mix);
    j.boot.rotation.x=-(j.thigh.rotation.x+j.shin.rotation.x);
    j.arm.rotation.order='YXZ';j.arm.rotation.z*=1-mix;
    const a=m.wheel.rotation.z,dx=j.s*(driver?.16*cos(a)-.191:-.087);
    const dz=driver?.398-j.s*.10*sin(a):.244;
    j.arm.rotation.y=Math.atan2(dx,dz)*mix;
    bend(j.arm,j.fore,.21,.245,Math.hypot(dx,dz),driver?.122-j.s*.13*sin(a):.303,-1,mix);
  }
  const spec=canUseWeapon(s)&&weaponSpecs.get(s.weapon);
  if(spec){
    // Seat placement owns the lower body; weapon animation owns the arms.
    const aim=s===p?netGame.weaponAim():null;
    const facing=Number.isFinite(aim)?aim:s.angle;
    const turn=Math.atan2(sin(facing-m.heading-inward),cos(facing-m.heading-inward));
    chest.rotation.y=clamp(turn,-1.35,1.35)*mix;
    head.rotation.y=clamp(turn-chest.rotation.y,-.55,.55);
    poseWeapon(rig,spec,s.attack?t*100-s.attack:0,0,s.stride,0,turn);
  }
}
