const corners=[];
for(const [x,z,w,d,h] of district.blocks)bounds([x-w/2,x+w/2],[h+1.4],[z-d/2,z+d/2]);
function bounds(xs,ys,zs){for(const x of xs)for(const y of ys)for(const z of zs)corners.push(v(x,y,z));}
bounds([-half,half],[-.8,.2],[-half,half]);bounds([-13.98,13.94],[5.6],[-13.95,2.8]);
bounds([-13.54,13.35],[3.8],[13.78]);bounds([-10.5],[7.1],[-12.9]);
bounds([-6.9,-5.25],[5.56],[2.42]);bounds([3.72],[6.98],[-5.72,-4.08]);bounds([-6.5],[6.39],[-6.695,-5.04]);
bounds([3.78,5.56],[6.24],[2.14]);
let overview=false,indoorBlend=0,aimBlend=0,jumpFocus=0,jumpVelocity=0;
let firstPerson=false,eyeProgress=0,eyeBlend=0,returnView=null;
const eyePoint=v();
function isFirstPerson(){return firstPerson&&!overview&&!p.downUntil&&!!netGame?.live;}
function updatePerspective(dt){
  if(!netGame?.live){firstPerson=false;returnView=null;}
  const target=Number(isFirstPerson());
  if(eyeProgress===target)return;
  eyeProgress=overview||!netGame?.live?0:clamp(eyeProgress+(target?1:-1)*dt*4,0,1);
  eyeBlend=eyeProgress*eyeProgress*(3-2*eyeProgress);
  dirty=true;
}
function followJump(dt){
  if(p.riding||p.downUntil||!netGame?.live){jumpFocus=jumpVelocity=0;return;}
  // Critically damped camera, independent of the foot and weapon transforms.
  const target=.32*(p.jumpY||0)-.065*(p.landing||0),offset=jumpFocus-target;
  if(abs(offset)+abs(jumpVelocity)<.0002){jumpFocus=target;jumpVelocity=0;return;}
  const rate=22,decay=Math.exp(-rate*dt),impulse=jumpVelocity+rate*offset;
  jumpFocus=target+(offset+impulse*dt)*decay;
  jumpVelocity=(jumpVelocity-rate*impulse*dt)*decay;
  dirty=true;
}
const home=()=>overview?{a:.46,e:.59,z:1,x:0,y:0}:{a:0,e:.182,z:1,x:0,y:0};
let pose=home(),goal=home(),dirty=true,busy=false,stale=true;
const contact=new Map();
const maxSkyPitch=PI/2-.002;
const cameraFocus=v(),cameraOffset=v(),viewCorner=v();
const siteView=facilityView(district.line.sites);
function fit(){
  // Preserve the centimetres between the pavement and foundation at city scale.
  cam.near=overview?half:0.15;
  if(!overview){
    const k=indoorBlend,a=pose.a,riding=ride.blend,car=ride.vehicle?.spec?ride.vehicle:null,aboard=car?riding:0,air=car?.spec.rotor?aboard:0;
    const rail=car?.id==='rail'?aboard:0;
    const hall=siteView.mix*(1-riding);
    const framing=(.426*k+.32*hall*(1-T.MathUtils.smoothstep(pose.e,.18,.74)))*(1-aimBlend)+.265*riding-.13*aboard+.21*air-.13*rail;
    const pitch=clamp(pose.e+framing*clamp(1+3*pose.e,0,1)-.135*aimBlend,-maxSkyPitch,1.56);
    const orbitElevation=max(.04,pitch);
    const portrait=clamp(1.28-cam.aspect,0,.94);
    // Frame the spawn sign on narrow screens without pulling the camera
    // behind the street lamps. Fade out as the player turns or walks away.
    const narrow=clamp((1.52-cam.aspect)/1.06,0,1.12);
    const plaza=netGame?.live&&narrow ? narrow*(1-eyeBlend)*(1-aimBlend)*(1-riding)*
      T.MathUtils.smoothstep(cos(a),.35,.99)*(1-T.MathUtils.smoothstep(Math.hypot(p.x-entryX,p.z-4.18),.75,5)) : 0;
    const distance=clamp((5.29+.15*portrait-1.84*k+(.43+.98*portrait)*riding+(.94+1.53*portrait)*aboard+(4.8+6*portrait)*air-rail*(2.94+1.99*portrait))/pose.z,2.37,24);
    // Clear the centre sightline while leaving room for the avatar on narrow screens.
    const shoulder=.205-1.32*plaza+aimBlend*clamp(.36*distance*cam.aspect-.48,0,.415);
    const focus=cameraFocus.copy(traveler.position);
    const passengerAim=aimBlend>0&&canUseWeapon(p)&&p.riding;
    focus.y+=1.177-.252*k*(1-aimBlend)+.039*riding+.15*aimBlend-(p.jumpY||0)+jumpFocus-.14*(p.crouch||0);
    focus.y-=.48*p.prone;
    focus.x+=shoulder*cos(a)*(1-riding)+.285*sin(ride.heading)*riding;
    focus.z-=shoulder*sin(a)*(1-riding)-.285*cos(ride.heading)*riding;
    if(aboard&&!passengerAim&&!rail){focus.x+=(car.x-focus.x)*aboard;focus.z+=(car.z-focus.z)*aboard;focus.y-=.114*aboard;}
    focus.y-=.29*rail;
    if(netGame&&!netGame.live){
      if(cam.aspect<=1||(innerWidth<=680&&innerHeight>=510))focus.y-=.68;
      else focus.x+=min(1.38,.66*cam.aspect);
    }
    cam.position.copy(focus).addScaledVector(cameraOffset.set(sin(a)*cos(orbitElevation),sin(orbitElevation),cos(a)*cos(orbitElevation)),distance);
    if(rail){
      const c=cos(car.heading),s=sin(car.heading);
      const lateral=(cam.position.x-car.x)*c-(cam.position.z-car.z)*s;
      const center=rail*(1-clamp((abs(sin(a-car.heading))-.04)/.24,0,1));
      cam.position.x-=c*lateral*center;cam.position.z+=s*lateral*center;
      cam.position.y-=Math.tan(car.steer)*((cam.position.x-focus.x)*s+(cam.position.z-focus.z)*c)*rail;
    }
    // Keep the orbit above the floor while the view can tilt straight up.
    if(pitch<orbitElevation)focus.copy(cam.position).addScaledVector(cameraOffset.set(-sin(a)*cos(pitch),-sin(pitch),-cos(a)*cos(pitch)),distance);
    cam.fov=max(46+8.3*portrait+4*k+35*plaza+hall*(9+19*portrait),2*Math.atan(1.16/distance)*180/PI);
    if(eyeBlend){
      // Use the animated seat transform (including aircraft bank), not the
      // head joint: sprint, weapon wind-up and hit reactions must not steer aim.
      const seated=riding*riding*(3-2*riding)*(rail?ride.sit:1);
      const height=1.39-.34*(p.crouch||0)+2.1*jumpFocus-.68*(p.jumpY||0);
      traveler.localToWorld(eyePoint.set(0,height+(1.64-height)*seated,.085*seated));
      cam.position.lerp(eyePoint,eyeBlend);
      const elevation=pitch+(clamp(pose.e-.135,-maxSkyPitch,1.56)-pitch)*eyeBlend;
      focus.set(-sin(a)*cos(elevation),-sin(elevation),-cos(a)*cos(elevation)).add(cam.position);
      cam.near=.15-.10*eyeBlend;
      cam.fov+=(69+12*portrait-cam.fov)*eyeBlend;
    }else neighborhood.focus(cam,focus);
    cam.lookAt(focus);cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    return;
  }
  const {a,e,z}=pose,focus=cameraFocus.set(0,6,0),r=max(335,half*4);
  cam.position.copy(focus).add(v(sin(a)*cos(e),sin(e),cos(a)*cos(e)).multiplyScalar(r));
  cam.lookAt(focus);cam.updateMatrixWorld();
  let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
  for(const c of corners){
    const p=viewCorner.copy(c).applyMatrix4(cam.matrixWorldInverse);
    left=min(left,-p.x/p.z);right=max(right,-p.x/p.z);top=max(top,-p.y/p.z);bottom=min(bottom,-p.y/p.z);
  }
  const view=max((right-left)/cam.aspect/.909,(top-bottom)/.902)/z;
  cam.fov=Math.atan(view*.5)*360/PI;cam.updateProjectionMatrix();
  // Shift the optical center, keeping the orbit pivot independent of the framing.
  cam.projectionMatrix.elements[8]=(right+left)/view/cam.aspect-pose.x;
  cam.projectionMatrix.elements[9]=(top+bottom)/view-pose.y;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}
// Keep the projection paired with its texture between water updates. Refresh
// often enough that walking and free-look do not leave a visibly stale image.
let reflectedAt=-Infinity,reflectedFov=0,reflectionsEnabled=true;
const reflectedFrom=v(),reflectedRotation=new T.Quaternion(),reflectionIntervals=[17,24,34];
function updateMirror(now){
  if(!reflectionsEnabled)return false;
  if(now-reflectedAt<reflectionIntervals[qualityStep]&&cam.position.distanceToSquared(reflectedFrom)<.0225&&
    abs(cam.quaternion.dot(reflectedRotation))>.99992&&abs(reflectedFov-cam.fov)<.3&&
    abs(mirrorCam.projectionMatrix.elements[8]+cam.projectionMatrix.elements[8])<.008&&
    abs(mirrorCam.projectionMatrix.elements[9]-cam.projectionMatrix.elements[9])<.008)return false;
  reflectedAt=now;reflectedFov=cam.fov;reflectedFrom.copy(cam.position);reflectedRotation.copy(cam.quaternion);
  const level=2*seaside.waterLevel*summer.value;
  mirrorCam.position.copy(cam.position);mirrorCam.position.y=level-cam.position.y;
  cameraFocus.y=level-cameraFocus.y;mirrorCam.up.set(0,-1,0);mirrorCam.lookAt(cameraFocus);
  mirrorCam.projectionMatrix.copy(cam.projectionMatrix);mirrorCam.projectionMatrix.elements[8]*=-1;
  mirrorCam.projectionMatrixInverse.copy(mirrorCam.projectionMatrix).invert();mirrorCam.updateMatrixWorld();
  mirrorProj.value.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse);
  return true;
}
// Only step down after sustained pressure. A longer recovery window avoids
// repeatedly reallocating GPU buffers when FPS hovers near the threshold.
const renderScales=[1,.9,.78],renderBudgets=[2350000,1850000,1400000];
let qualityStep=0,slowWindows=0,fastWindows=0,autoQuality=true;
let effectsPreference=true,rainPreference=true;
function applyQualityBudget(){
  postEffects.value=Number(effectsPreference&&qualityStep<2);
  setRainDetails(rainPreference&&qualityStep<2);
  seaside.setReflections(reflectionsEnabled);
  reflectedAt=-Infinity;
}
function adaptResolution(fps){
  if(fps===undefined||!autoQuality)return;
  slowWindows=fps<45?slowWindows+1:0;
  fastWindows=fps>58?fastWindows+1:0;
  if(slowWindows>=4&&qualityStep<renderScales.length-1)qualityStep++;
  else if(fastWindows>=14&&qualityStep>0)qualityStep--;
  else return;
  resize();
}
function resize(){
  const w=max(1,innerWidth),h=max(1,innerHeight),d=max(1,min(devicePixelRatio,2.17,sqrt(renderBudgets[qualityStep]/(w*h))));
  const scale=d*renderScales[qualityStep],W=max(1,Math.round(w*scale)),V=max(1,Math.round(h*scale));
  renderer.setSize(W,V,false);screen.value.set(W,V);cam.aspect=w/h;
  if(buffer.samples!==0)buffer.samples=0;
  buffer.setSize(W,V);
  const reflectScale=qualityStep===2?.34:qualityStep===1?.48:.62;
  reflectRT.setSize(Math.max(1,Math.ceil(W*reflectScale)),Math.max(1,Math.ceil(V*reflectScale)));
  const glowScale=qualityStep===2?5:4;
  glowA.setSize(Math.max(1,Math.ceil(W/glowScale)),Math.max(1,Math.ceil(V/glowScale)));glowB.setSize(glowA.width,glowA.height);
  sunMist.setSize(glowA.width,glowA.height);
  applyQualityBudget();slowWindows=fastWindows=0;dirty=true;
}
function setQualityLevel(value){
  const next=clamp(Math.round(Number(value)),0,renderScales.length-1);
  if(next===qualityStep){slowWindows=fastWindows=0;dirty=true;return;}
  qualityStep=next;resize();
}
const graphicsSettings={
  get quality(){return qualityStep},
  get auto(){return autoQuality},
  setQuality(value){setQualityLevel(value)},
  setAuto(value){autoQuality=!!value;slowWindows=fastWindows=0},
  get effects(){return effectsPreference},
  setEffects(value){effectsPreference=!!value;applyQualityBudget();dirty=true},
  get reflections(){return reflectionsEnabled},
  setReflections(value){reflectionsEnabled=!!value;applyQualityBudget();dirty=true},
  get rainDetails(){return rainPreference},
  setRainDetails(value){rainPreference=!!value;applyQualityBudget();dirty=true}
};
function zoom(s,x,y){
  neighborhood.cancel();
  if(isFirstPerson())return;
  if(!overview){goal.z=clamp(goal.z*s,.388,1.85);return;}
  const z=clamp(goal.z*s,.61,24),t=z/goal.z;
  goal.x=(goal.x-(2*x/innerWidth-1))*t+2*x/innerWidth-1;
  goal.y=(goal.y-(1-2*y/innerHeight))*t+1-2*y/innerHeight;
  goal.z=z;limitPan();
}
function limitPan(){goal.x=clamp(goal.x,-.77*goal.z,.77*goal.z);goal.y=clamp(goal.y,-.77*goal.z,.77*goal.z);}
function pan(dx,dy){if(!overview)return;goal.x+=dx*2/innerWidth;goal.y-=dy*2/innerHeight;limitPan();}
let lookSpeedScale=1;
function turnView(dx,dy){
  dx*=lookSpeedScale;
  dy*=lookSpeedScale;
  if(p.riding&&!overview)ride.follow=false;
  if(document.pointerLockElement===canvas){
    goal.a-=dx*.0028;goal.e=clamp(goal.e+dy*.0024,-maxSkyPitch,1.56);return;
  }
  const scale=(overview?1.016:1.394)/max(370,min(innerHeight,innerWidth));
  goal.a-=dx*scale*3.96;goal.e=clamp(goal.e+dy*scale*2.01,overview ? .095 : -maxSkyPitch,1.56);
}
let tap=0,press=0,dist=0,nativeLook=false;
function startLook(id,point,pan=false){
  contact.set(id,{x:point.clientX,y:point.clientY,pan});
  press=performance.now();dist=contact.size>1?99:0;
}
const desktopLook=(()=>{
  let mouse=!matchMedia('(pointer:coarse)').matches,mouseId=null,intent=null;
  const fingers=new Set(),locked=()=>document.pointerLockElement===canvas;
  const available=()=>mouse&&!fingers.size&&!overview&&!document.hidden&&!(netGame?.live&&netGame.blocked);
  function syncCursor(){document.body.classList.toggle('mouse-look',locked()&&!!intent&&available());}
  function release(){
    intent=null;contact.delete(mouseId);
    netGame?.endAttack('mouse');syncCursor();
    if(locked())document.exitPointerLock();
  }
  function request(){
    // Use the submit gesture now, but ignore input until the first world arrives.
    if(!available()||intent?.pending||document.pointerLockElement||!canvas.requestPointerLock)return;
    const attempt=intent={pending:true};
    try{canvas.requestPointerLock()?.catch(()=>{if(intent===attempt)intent=null});}
    catch{intent=null;} // Drag remains available even if the browser denies lock.
  }
  document.addEventListener('pointerlockerror',()=>{if(!locked())intent=null});
  document.addEventListener('pointerlockchange',()=>{
    syncCursor();
    // An earlier exit event may arrive while a new click is requesting lock.
    if(!locked()){netGame?.endAttack('mouse');if(!intent?.pending)intent=null;return;}
    contact.delete(mouseId);
    if(!intent||!available())release(); // Late grant after cancellation.
    else intent.pending=false;
  });
  document.addEventListener('mousemove',e=>{
    if(!locked()||!intent||netGame?.blocked||overview||!(e.movementX||e.movementY))return;
    neighborhood.cancel();turnView(e.movementX,e.movementY);
  });
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&intent)release()});
  function suspend(){fingers.clear();release();}
  addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  // On hybrids the actual gesture takes precedence over the primary pointer type.
  addEventListener('pointerdown',e=>{
    mouse=e.pointerType==='mouse';
    if(!mouse){fingers.add(e.pointerId);release();}
  },true);
  addEventListener('touchstart',()=>{if(mouse){mouse=false;release()}},{capture:true,passive:true});
  for(const type of ['pointerup','pointercancel'])addEventListener(type,e=>fingers.delete(e.pointerId),true);
  // Capture before online.js closes chat, so its dismissal cannot also fire a shot.
  canvas.addEventListener('pointerdown',e=>{
    if(netGame?.blocked||nativeLook||mouse&&fingers.size)return;
    neighborhood.cancel();foley.enable();canvas.focus({preventScroll:true});
    if(mouse&&locked()){
      if(intent&&!overview&&e.button===0)netGame?.beginAttack('mouse');
      return;
    }
    if(mouse)mouseId=e.pointerId;
    startLook(e.pointerId,e,e.button!==0||e.shiftKey);
    if(!locked())capturePointer(canvas,e.pointerId);
    if(mouse&&e.button===0)request();
  },true);
  for(const type of ['pointerup','pointercancel'])addEventListener(type,e=>{if(e.pointerType==='mouse')netGame?.endAttack('mouse')},true);
  return {request,release};
})();
function moveLook(id,point,shift=false){
  const old=contact.get(id);if(!old||netGame?.blocked)return;
  const x=point.clientX,y=point.clientY,dx=x-old.x,dy=y-old.y;dist+=abs(dx)+abs(dy);
  if(contact.size===1){
    if(overview&&(old.pan||shift))pan(dx,dy);
    else turnView(dx,dy);
  }else if(contact.size===2){
    let pt=[...contact.values()].find(p=>p!==old);
    let last=Math.hypot(pt.x-old.x,pt.y-old.y),now=Math.hypot(x-pt.x,y-pt.y);
    if(last>5&&now>5)zoom(now/last,(pt.x+old.x)*.5,(pt.y+old.y)*.5);
    pan(dx*.5,dy*.5);
  }
  old.x=x;old.y=y;
}
function endLook(id,touchUp){
  if(!contact.delete(id))return;
  const now=performance.now();
  if(touchUp&&dist<8&&now-press<280){
    if(tap&&now-tap<340){reset();tap=0;}else tap=now;
  }
}
// Only a drag that started on the canvas can move it, even without pointer capture.
addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'&&document.pointerLockElement===canvas)return;
  moveLook(e.pointerId,e,e.shiftKey);
},true);
for(const type of ['pointerup','pointercancel','lostpointercapture'])addEventListener(type,e=>{
  endLook(e.pointerId,type==='pointerup'&&e.pointerType==='touch');
},true);
// Prefer a real touch stream once delivered. Its IDs must not collide with the
// parallel pointer stream, which some WebViews cancel partway through a drag.
const touchId=t=>'touch:'+t.identifier;
canvas.addEventListener('touchstart',e=>{
  if(netGame?.blocked)return;
  if(e.cancelable)e.preventDefault();
  // A fresh canvas gesture also recovers from a missing touchend. Fingers
  // holding HUD controls are not included in targetTouches.
  if(!nativeLook||e.targetTouches.length===1){
    nativeLook=true;contact.clear();
    neighborhood.cancel();foley.enable();canvas.focus({preventScroll:true});
  }
  for(const t of e.changedTouches)if(t.target===canvas)startLook(touchId(t),t);
},{passive:false,capture:true});
canvas.addEventListener('touchmove',e=>{
  if(!nativeLook)return;
  if(e.cancelable)e.preventDefault();
  for(const t of e.changedTouches)moveLook(touchId(t),t);
},{passive:false});
for(const type of ['touchend','touchcancel'])canvas.addEventListener(type,e=>{
  if(!nativeLook)return;
  for(const t of e.changedTouches)endLook(touchId(t),type==='touchend');
  if(!e.targetTouches.length)contact.clear();
  if(!contact.size)nativeLook=false;
});
canvas.addEventListener('wheel',e=>{if(netGame?.blocked)return;e.preventDefault();zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?.041:.00136),-.51,.51)),e.clientX,e.clientY);},{passive:false});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
function reset(){
  neighborhood.cancel();goal=home();ride.follow=true;
  if(p.rail)goal.a=ride.railHeading+PI;
  else if(isFirstPerson()&&p.riding)goal.a=ride.heading+PI;
  pose.a=goal.a+Math.atan2(sin(pose.a-goal.a),cos(pose.a-goal.a));
}
function togglePerspective(){
  if(netGame?.blocked)return;
  if(overview){toggleOverview();return;}
  neighborhood.cancel();firstPerson=!firstPerson;dirty=true;
}
function toggleOverview(){
  if(!overview)returnView={pose,goal};
  clearCommands();overview=!overview;dirty=true;
  if(overview){pose=home();goal=home();}
  else{
    pose=returnView.pose;goal=returnView.goal;returnView=null;
    eyeProgress=eyeBlend=Number(isFirstPerson());
  }
  document.body.classList.toggle('city-overview',overview);
  if(overview)desktopLook.release();else desktopLook.request();
}
canvas.addEventListener('dblclick',()=>{if(!netGame?.blocked&&document.pointerLockElement!==canvas)reset()});
const commands=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','KeyC','KeyE','KeyB','KeyG','KeyQ','KeyR','KeyF','Space','KeyT','KeyV','KeyM','Home','Digit0']);
addEventListener('keydown',e=>{
  if(netGame?.blocked)return;
  if(e.code==='Space'&&e.target.closest?.('#game-help, #game-help-reopen, #touch-hud'))return;
  if(!commands.has(e.code)||e.metaKey||e.altKey||e.ctrlKey)return;
  e.preventDefault();if(e.repeat)return;
  foley.enable();
  if(e.code==='KeyV')toggleOverview();
  else if(e.code==='KeyT')togglePerspective();
  else if(e.code==='KeyM')foley.toggle();
  else if(e.code==='KeyE')interact();
  else if(e.code==='KeyB')ringBike();
  else if(e.code==='KeyG')netGame?.drop();
  else if(e.code==='KeyQ')netGame?.beginAttack('keyboard');
  else if(e.code==='Space'&&e.target===useButton&&!p.riding)interact();
  else if(e.code==='Space'&&p.riding){if(!netGame&&abs(ride.speed)>.85)foley.play('stop');keys.add(e.code);}
  else if(e.code==='Space')netGame?.jump();
  else if(e.code==='Home'||e.code==='Digit0')reset();
  else keys.add(e.code);
  netGame?.input();
});
addEventListener('keyup',e=>{if(e.code==='KeyQ')netGame?.endAttack('keyboard');if(keys.delete(e.code))netGame?.input();});
function clearCommands(){keys.clear();contact.clear();nativeLook=false;tap=0;touchHUD.release();netGame?.endAttack();p.vx=p.vz=p.speed=ride.speed=ride.steer=0;netGame?.input();}
addEventListener('blur',clearCommands);
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{dirty=true;slowWindows=fastWindows=0;reflectedAt=-Infinity;last=performance.now();clearCommands();});
canvas.addEventListener('webglcontextrestored',()=>{dirty=true;reflectedAt=-Infinity;});
const lookRay=new T.Ray(), intersection=v();
// Shelves fade as a unit in revealAisle. A default Vector4 has w=1 and cuts away pixels near the origin.
const noAperture={value:new T.Vector4(0,0,0,0)};
// The handlebars are part of the rider silhouette, not foreground scenery.
const bikePaint=new Map();
for(const root of [...bikes.map(m=>m.cycleFrame),...motorPool.all.map(m=>m.body)])root.traverse(obj=>{
  if(!obj.isMesh||!obj.material.uniforms?.cover)return;
  const src=obj.material;
  if(!bikePaint.has(src)){
    const paint=src.clone();paint.uniforms={...src.uniforms,cover:noAperture};bikePaint.set(src,paint);
  }
  obj.material=bikePaint.get(src);
});
for(const r of racks){
  for(const obj of r.rack.children){
    if(!obj.isMesh)continue;
    const source=obj.material;
    obj.material=new T.ShaderMaterial({vertexShader:source.vertexShader,fragmentShader:source.fragmentShader,
      defines:source.defines,side:source.side,forceSinglePass:true,
      uniforms:{...source.uniforms,cover:noAperture,alpha:{value:1}}});
  }
}
function revealAisle(dt){
  lookRay.origin.set(p.x,p.ground+.27+(p.jumpY||0),p.z);
  const distance=cam.position.distanceTo(lookRay.origin);
  lookRay.direction.subVectors(cam.position,lookRay.origin).normalize();
  for(const r of racks){
    const blocked=!overview&&eyeBlend<.85&&p.inside&&lookRay.intersectBox(r.bounds,intersection)&&intersection.distanceTo(lookRay.origin)<distance;
    r.opacity=clamp(r.opacity+(blocked?-1:1)*dt*7,0,1);
    r.rack.visible=r.opacity>.005;
    for(const obj of r.rack.children){
      if(obj.isLineSegments){obj.visible=r.opacity>.9;continue;}
      const m=obj.material;m.transparent=r.opacity<1;m.depthWrite=!m.transparent;m.uniforms.alpha.value=r.opacity**2;
    }
  }
}
// Only the forearm and its weapon are duplicated; geometry and materials stay shared.
const firstPersonWeapon=(()=>{
  const layer=new T.Scene(),lens=new T.PerspectiveCamera(64,1,.035,3),pivot=group(layer);
  const source=gait[1],arm=source.fore.clone(true);
  const palm=arm.children[source.fore.children.indexOf(source.palm)];
  const grip=palm.children[source.palm.children.indexOf(handItem)];
  arm.rotation.set(2.14,0,.6,'ZXY');
  arm.position.copy(palm.position).add(grip.position).applyQuaternion(arm.quaternion).negate();
  pivot.add(arm,grip);grip.position.set(0,0,0);grip.visible=true;
  // Reserve a thin foreground depth band instead of clearing the scene depth
  // texture, which rain and reflections still need after the colour pass.
  const band=new T.Matrix4().makeScale(1,1,.06).setPosition(0,0,-.94);
  let aspect=0;
  function prepare(){
    const spec=weaponSpecs.get(p.weapon);if(!spec)return;
    if(aspect!==cam.aspect){
      lens.aspect=aspect=cam.aspect;lens.updateProjectionMatrix();
      lens.projectionMatrix.premultiply(band);
      lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
    }
    for(const model of grip.children)model.visible=model.name===spec.id;
    const {kind,windup,active,cooldown}=spec,age=p.attack?max(0,neighborhood.tick-p.attack):0;
    const walk=p.riding&&!p.rail?0:p.walk,width=min(1,aspect),sway=.012*walk*sin(p.stride);
    const lower=(1-eyeBlend)*2.7+.009*walk*cos(2*p.stride)+.032*(p.landing||0);
    const scale=.67+.33*width;
    pivot.scale.setScalar(scale);
    if(spec.speed){
      const rocket=kind==='rocket',kick=p.attack&&age>=windup?Math.exp(-(age-windup)/(rocket?9:kind==='smg'?4:6)):0;
      const rifle=kind==='smg',side=rocket?.36:rifle?.267:.184,depth=rocket?.81+.31*(1-width):rifle?.68:.416;
      pivot.position.set(side*width+sway,-(rocket?.368+.07*(1-width):rifle?.25:.184)-lower+.026*kick,-depth+(rocket?.092:.046)*kick);
      grip.rotation.set(-.058-kick*(rocket?.135:.105),PI+(rocket?.235:rifle?.26:.22)*width,-.062-.05*kick,'YXZ');
    }else{
      const end=windup+active,smooth=x=>x*x*(3-2*x);
      const power=smooth(clamp(age/windup,0,1))*(1-smooth(clamp((age-end)/(cooldown-end),0,1)));
      const phase=clamp((age-windup)/active,0,1),drive=sin(PI*phase)*power;
      pivot.position.set((.25+power*(.13-.57*phase))*width+sway,-.244-lower+.077*drive,-.48-.13*drive);
      grip.rotation.set(-.44+power*(.92*phase-.34),PI+width*(power*(1.73*phase-.74)-.13),kind==='pan'||kind==='wrench'?1.12:.25,'YXZ');
    }
  }
  function muzzle(out){
    grip.localToWorld(out);
    // Match the overlay's screen position through the world lens. Its custom
    // foreground depth band must not become the projectile's physical depth.
    out.x*=lens.projectionMatrix.elements[0]/cam.projectionMatrix.elements[0];
    out.y*=lens.projectionMatrix.elements[5]/cam.projectionMatrix.elements[5];
    return cam.localToWorld(out);
  }
  function draw(){
    renderer.autoClear=false;
    try{renderer.render(layer,lens);}finally{renderer.autoClear=true;}
  }
  return {prepare,muzzle,draw};
})();
let last=0,actorFrame=0;
// Both cameras see the same transforms. Only visibility and uniforms change
// between their passes, so traverse the scene graph once per world frame.
scene.matrixWorldAutoUpdate=false;
function render(now){
  requestAnimationFrame(render);
  if(document.hidden)return;
  if(netGame.live)adaptResolution(gamePerf.frame(now));
  const dt=clamp((now-last)*.001,.001,.11);last=now;movie.value=now*.001;
  updatePerspective(dt);
  const ease=1-Math.exp(-(contact.size?33:19)*dt);
  const cabin=p.riding&&isFirstPerson()&&!p.rail?p.vehicle:null,heading=cabin?.heading;
  const railHeading=p.rail?ride.railHeading:null;
  if(p.riding&&!p.rail&&ride.follow&&!overview&&!contact.size){
    const nearShop=clamp((3.85-p.z)/2.42,0,1)*clamp((3.45-p.x)/1.26,0,1)*clamp((p.z-.15)/.96,0,1);
    const parking=clamp((-p.x-1.94)/.82,0,1)*clamp((p.z-3.04)/.69,0,1);
    const offset=cabin?0:p.vehicle?.spec?(p.vehicle.spec.rotor?.12:.4):.46+.75*nearShop+1.16*parking;
    const angle=(heading??ride.heading)+PI-offset-goal.a;
    goal.a+=Math.atan2(sin(angle),cos(angle))*(1-Math.exp(-dt*(cabin?11:4.8)));
  }
  busy=false;
  for(let k in goal){
    const delta=goal[k]-pose[k];if(delta===0)continue;
    if(abs(delta)<.00025)pose[k]=goal[k];else{pose[k]+=delta*ease;busy=true;}
    dirty=true;
  }
  stepGame(now*.001,dt,pose.a);
  seaside.update(dt);
  // Free look is relative to the cabin, even after a manual look disabled follow.
  if(cabin){
    const turn=cabin.heading-heading;
    pose.a+=turn;goal.a+=turn;
  }
  if(railHeading!==null&&p.rail){
    const delta=ride.railHeading-railHeading,turn=Math.atan2(sin(delta),cos(delta));
    const view=overview?returnView:{pose,goal};
    view.pose.a+=turn;view.goal.a+=turn;
  }
  followJump(dt);
  const previousRoomMix=siteView.mix;
  siteView.update(p,netGame.live,dt);
  if(previousRoomMix!==siteView.mix)dirty=true;
  const enter=p.riding?0:p.inside?1:abs(p.x-entryX)<1.54&&p.z>entryZ?clamp((1.25-p.z)/.92,0,.73)*p.door:0;
  indoorBlend+=(enter-indoorBlend)*(1-Math.exp(-dt*8.8));
  const aiming=Number(canUseWeapon(p)&&weaponSpecs.get(p.weapon)?.speed>0);
  const nearby=overview||netGame?.blocked?null:proximity();
  aimBlend+=(aiming-aimBlend)*(1-Math.exp(-dt*12));
  if(abs(aiming-aimBlend)>.0004)dirty=true;
  dirty=dirty||p.riding||ride.blend>0||p.walk>.002||p.reach>0||p.vend>0||p.bell>0||p.till>0||now-actorFrame>83||abs(enter-indoorBlend)>.0004||p.door!==Number(p.open);
  if(dirty){
    const renderDt=clamp((now-actorFrame)*.001,.001,.12);
    actorFrame=now;fit();const reflect=updateMirror(now);
    ordnance.shake(cam);seaBreeze.update();weather.visible=false;
    const inEyes=eyeBlend>=.85;
    if(inEyes&&canUseWeapon(p))firstPersonWeapon.prepare();
    netGame.drawShots();
    netGame.navigation(now*.001,renderDt,nearby);
    studio.update(neighborhood.tick*.01);
    for(const m of motorPool.all)m.roof.visible=overview||inEyes||p.vehicle!==m||(!eyeBlend&&pose.e<.39);
    scene.updateMatrixWorld();
    if(reflect){
      studio.revealRoom(siteView,pose.a,0);
      cover.value.w=0;canopy.visible=fronts.visible=sidewall.visible=true;
      glassWings.forEach(m=>m.visible=true);
      foundation.visible=false;renderer.setClearColor(0x0c1531,1);
      renderer.setRenderTarget(reflectRT);renderer.render(scene,mirrorCam);
    }
    foundation.visible=true;renderer.setClearColor(0,0);
    const cut=!overview&&!inEyes&&(p.inside||indoorBlend>.32);
    canopy.visible=!cut;
    fronts.visible=!(p.inside&&cut&&cam.position.z>.239);
    sidewall.visible=!(p.inside&&cut&&cam.position.x>2.354);
    glassWings.forEach(m=>m.visible=fronts.visible);
    revealAisle(renderDt);
    studio.revealRoom(siteView,pose.a,overview?0:siteView.mix*(1-eyeBlend));
    cover.value.set(p.x,p.ground+.942+(p.jumpY||0)-.27*(p.crouch||0)-.65*p.prone,p.z,overview?0:(1-eyeBlend)*(p.rail?.55:1));
    roofCut.value=cut?1:0;
    renderer.setRenderTarget(buffer);
    // Remote players clone this rig. Hide it only for the local colour pass.
    const hideSelf=inEyes||eyeBlend>0&&cam.position.distanceToSquared(eyePoint)<.49;
    const bodyVisible=traveler.visible,shadowVisible=shoeShade.visible;
    if(hideSelf)traveler.visible=shoeShade.visible=false;
    try{renderer.render(scene,cam);}
    finally{traveler.visible=bodyVisible;shoeShade.visible=shadowVisible;}
    if(inEyes&&canUseWeapon(p))firstPersonWeapon.draw();
    lightBlur();dirty=false;
  }
  renderer.setRenderTarget(null);renderer.render(film,screenCam);
  rainAnchor.value.set(p.x,p.ground,p.z,overview?5:1);
  if(summer.value<.999&&!overview){renderer.autoClear=false;weather.visible=true;renderer.render(weather,cam);renderer.autoClear=true;}
  updatePrompt(nearby);touchHUD.update(nearby);updateReticle();
  netGame?.labels();
  if(stale){canvas.dataset.ready='1';stale=false;netGame?.ready();}
  gameLoading.presented();
}
resize();requestAnimationFrame(render);
