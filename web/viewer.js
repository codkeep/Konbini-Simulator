const corners=[];
for(const [x,z,w,d,h] of district.blocks)bounds([x-w/2,x+w/2],[h+1.4],[z-d/2,z+d/2]);
function bounds(xs,ys,zs){for(const x of xs)for(const y of ys)for(const z of zs)corners.push(v(x,y,z));}
bounds([-half,half],[-.8,.2],[-half,half]);bounds([-13.98,13.94],[5.6],[-13.95,2.8]);
bounds([-13.54,13.35],[3.8],[13.78]);bounds([-10.5],[7.1],[-12.9]);
bounds([-6.9,-5.25],[5.56],[2.42]);bounds([3.72],[6.98],[-5.72,-4.08]);bounds([-6.5],[6.39],[-6.695,-5.04]);
bounds([3.78,5.56],[6.24],[2.14]);
let overview=false,indoorBlend=0,aimBlend=0;
const home=()=>overview?{a:.46,e:.59,z:1,x:0,y:0}:{a:0,e:.182,z:1,x:0,y:0};
let pose=home(),goal=home(),dirty=true,busy=false,stale=true;
const contact=new Map();
const maxSkyPitch=PI/2-.002;
function fit(){
  // Preserve the centimetres between the pavement and foundation at city scale.
  cam.near=overview?half:0.15;
  if(!overview){
    const k=indoorBlend,a=pose.a,riding=ride.blend,car=ride.vehicle?.spec?ride.vehicle:null,aboard=car?riding:0,air=car?.spec.rotor?aboard:0;
    const framing=.426*k*(1-aimBlend)+.265*riding-.13*aboard+.21*air;
    const pitch=clamp(pose.e+framing*clamp(1+3*pose.e,0,1)-.135*aimBlend,-maxSkyPitch,1.56);
    const orbitElevation=max(.04,pitch);
    const portrait=clamp(1.28-cam.aspect,0,.94);
    const distance=clamp((5.29+.15*portrait-1.84*k+(.43+.98*portrait)*riding+(.94+1.53*portrait)*aboard+(4.8+6*portrait)*air)/pose.z,2.37,24);
    // Clear the centre sightline while leaving room for the avatar on narrow screens.
    const shoulder=.205+aimBlend*clamp(.36*distance*cam.aspect-.48,0,.415);
    const focus=traveler.position.clone();
    const passengerAim=aimBlend>0&&canUseWeapon(p)&&p.riding;
    focus.y+=1.177-.252*k*(1-aimBlend)+.039*riding+.15*aimBlend-.65*(p.jumpY||0)-.14*(p.crouch||0);
    focus.y-=.48*p.prone;
    focus.x+=shoulder*cos(a)*(1-riding)+.285*sin(ride.heading)*riding;
    focus.z-=shoulder*sin(a)*(1-riding)-.285*cos(ride.heading)*riding;
    if(aboard&&!passengerAim){focus.x+=(car.x-focus.x)*aboard;focus.z+=(car.z-focus.z)*aboard;focus.y-=.114*aboard;}
    if(netGame&&!netGame.live){
      if(cam.aspect<=1||(innerWidth<=680&&innerHeight>=510))focus.y-=.68;
      else focus.x+=min(1.38,.66*cam.aspect);
    }
    cam.position.copy(focus).add(v(sin(a)*cos(orbitElevation),sin(orbitElevation),cos(a)*cos(orbitElevation)).multiplyScalar(distance));
    // Keep the orbit above the floor while the view can tilt straight up.
    if(pitch<orbitElevation)focus.copy(cam.position).addScaledVector(v(-sin(a)*cos(pitch),-sin(pitch),-cos(a)*cos(pitch)),distance);
    cam.fov=max(46+8.3*portrait+4*k,2*Math.atan(1.16/distance)*180/PI);
    neighborhood.focus(cam,focus);
    cam.lookAt(focus);cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    mirrored(focus);return;
  }
  const {a,e,z}=pose,focus=v(0,6,0),r=max(335,half*4);
  cam.position.copy(focus).add(v(sin(a)*cos(e),sin(e),cos(a)*cos(e)).multiplyScalar(r));
  cam.lookAt(focus);cam.updateMatrixWorld();
  let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
  for(const c of corners){
    const p=c.clone().applyMatrix4(cam.matrixWorldInverse);
    left=min(left,-p.x/p.z);right=max(right,-p.x/p.z);top=max(top,-p.y/p.z);bottom=min(bottom,-p.y/p.z);
  }
  const view=max((right-left)/cam.aspect/.909,(top-bottom)/.902)/z;
  cam.fov=Math.atan(view*.5)*360/PI;cam.updateProjectionMatrix();
  // Shift the optical center, keeping the orbit pivot independent of the framing.
  cam.projectionMatrix.elements[8]=(right+left)/view/cam.aspect-pose.x;
  cam.projectionMatrix.elements[9]=(top+bottom)/view-pose.y;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  mirrored(focus);
}
function mirrored(focus){
  const pos=cam.position.clone();pos.y*=-1;focus.y*=-1;mirrorCam.position.copy(pos);mirrorCam.up.set(0,-1,0);mirrorCam.lookAt(focus);
  mirrorCam.projectionMatrix.copy(cam.projectionMatrix);mirrorCam.projectionMatrix.elements[8]*=-1;
  mirrorCam.projectionMatrixInverse.copy(mirrorCam.projectionMatrix).invert();mirrorCam.updateMatrixWorld();
  mirrorProj.value.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse);
}
function resize(){
  const w=max(1,innerWidth),h=max(1,innerHeight),d=min(max(1.06,devicePixelRatio),2.17,sqrt(2820000/(w*h)));
  const W=Math.round(w*d),V=Math.round(h*d);
  renderer.setSize(W,V,false);screen.value.set(W,V);cam.aspect=w/h;
  buffer.setSize(W,V);reflectRT.setSize(Math.ceil(W*.65),Math.ceil(V*.65));
  glowA.setSize(Math.ceil(W/4),Math.ceil(V/4));glowB.setSize(glowA.width,glowA.height);
  dirty=true;
}
function zoom(s,x,y){
  neighborhood.cancel();
  if(!overview){goal.z=clamp(goal.z*s,.388,1.85);return;}
  const z=clamp(goal.z*s,.61,24),t=z/goal.z;
  goal.x=(goal.x-(2*x/innerWidth-1))*t+2*x/innerWidth-1;
  goal.y=(goal.y-(1-2*y/innerHeight))*t+1-2*y/innerHeight;
  goal.z=z;limitPan();
}
function limitPan(){goal.x=clamp(goal.x,-.77*goal.z,.77*goal.z);goal.y=clamp(goal.y,-.77*goal.z,.77*goal.z);}
function pan(dx,dy){if(!overview)return;goal.x+=dx*2/innerWidth;goal.y-=dy*2/innerHeight;limitPan();}
function turnView(dx,dy){
  if(p.riding&&!overview)ride.follow=false;
  if(document.pointerLockElement===canvas){
    goal.a-=dx*.0028;goal.e=clamp(goal.e+dy*.0024,-maxSkyPitch,1.56);return;
  }
  const scale=(overview?1.016:1.394)/max(370,min(innerHeight,innerWidth));
  goal.a-=dx*scale*3.96;goal.e=clamp(goal.e+dy*scale*2.01,overview ? .095 : -maxSkyPitch,1.56);
}
let tap=0,press=0,dist=0;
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
  for(const type of ['pointerup','pointercancel'])addEventListener(type,e=>fingers.delete(e.pointerId),true);
  // Capture before online.js closes chat, so its dismissal cannot also fire a shot.
  canvas.addEventListener('pointerdown',e=>{
    if(netGame?.blocked||mouse&&fingers.size)return;
    neighborhood.cancel();foley.enable();canvas.focus({preventScroll:true});
    if(mouse&&locked()){
      if(intent&&!overview&&e.button===0)netGame?.beginAttack('mouse');
      return;
    }
    if(mouse)mouseId=e.pointerId;
    contact.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button!==0||e.shiftKey});
    if(!locked())canvas.setPointerCapture(e.pointerId);
    press=performance.now();dist=contact.size>1?99:0;
    if(mouse&&e.button===0)request();
  },true);
  for(const type of ['pointerup','pointercancel'])addEventListener(type,e=>{if(e.pointerType==='mouse')netGame?.endAttack('mouse')},true);
  return {request,release};
})();
canvas.addEventListener('pointermove',e=>{
  if(netGame?.blocked||e.pointerType==='mouse'&&document.pointerLockElement===canvas)return;
  let old=contact.get(e.pointerId);if(!old)return;
  const x=e.clientX,y=e.clientY,dx=x-old.x,dy=y-old.y;dist+=abs(dx)+abs(dy);
  if(contact.size===1){
    if(overview&&(old.pan||e.shiftKey))pan(dx,dy);
    else turnView(dx,dy);
  }else if(contact.size===2){
    let pt=[...contact.values()].find(p=>p!==old);
    let last=Math.hypot(pt.x-old.x,pt.y-old.y),now=Math.hypot(x-pt.x,y-pt.y);
    if(last>5&&now>5)zoom(now/last,(pt.x+old.x)*.5,(pt.y+old.y)*.5);
    pan(dx*.5,dy*.5);
  }
  old.x=x;old.y=y;
});
function release(e){
  if(!contact.has(e.pointerId))return;
  const now=performance.now();
  if(e.type==='pointerup'&&e.pointerType==='touch'&&dist<8&&now-press<280){
    if(tap&&now-tap<340){reset();tap=0;}else tap=now;
  }
  contact.delete(e.pointerId);
}
for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,release);
canvas.addEventListener('wheel',e=>{if(netGame?.blocked)return;e.preventDefault();zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?.041:.00136),-.51,.51)),e.clientX,e.clientY);},{passive:false});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
function reset(){neighborhood.cancel();goal=home();ride.follow=true;pose.a=goal.a+Math.atan2(sin(pose.a-goal.a),cos(pose.a-goal.a));}
function toggleOverview(){
  clearCommands();overview=!overview;pose=home();goal=home();dirty=true;
  document.body.classList.toggle('city-overview',overview);
  if(overview)desktopLook.release();else desktopLook.request();
}
canvas.addEventListener('dblclick',()=>{if(!netGame?.blocked&&document.pointerLockElement!==canvas)reset()});
const commands=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','KeyC','KeyE','KeyB','KeyG','KeyQ','KeyR','KeyF','Space','KeyV','KeyM','Home','Digit0']);
addEventListener('keydown',e=>{
  if(netGame?.blocked)return;
  if(e.code==='Space'&&e.target.closest?.('#game-help, #game-help-reopen, #touch-hud'))return;
  if(!commands.has(e.code)||e.metaKey||e.altKey||e.ctrlKey)return;
  e.preventDefault();if(e.repeat)return;
  foley.enable();
  if(e.code==='KeyV')toggleOverview();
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
function clearCommands(){keys.clear();contact.clear();touchHUD.release();netGame?.endAttack();p.vx=p.vz=p.speed=ride.speed=ride.steer=0;netGame?.input();}
addEventListener('blur',clearCommands);
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{dirty=true;last=performance.now();clearCommands();});
canvas.addEventListener('webglcontextrestored',()=>{dirty=true;});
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
    const blocked=!overview&&p.inside&&lookRay.intersectBox(r.bounds,intersection)&&intersection.distanceTo(lookRay.origin)<distance;
    r.opacity=clamp(r.opacity+(blocked?-1:1)*dt*7,0,1);
    r.rack.visible=r.opacity>.005;
    for(const obj of r.rack.children){
      if(obj.isLineSegments){obj.visible=r.opacity>.9;continue;}
      const m=obj.material;m.transparent=r.opacity<1;m.depthWrite=!m.transparent;m.uniforms.alpha.value=r.opacity**2;
    }
  }
}
let last=0,actorFrame=0;
function render(now){
  requestAnimationFrame(render);
  if(document.hidden)return;
  const dt=clamp((now-last)*.001,.001,.11);last=now;movie.value=now*.001;
  const ease=1-Math.exp(-(contact.size?33:19)*dt);
  if(p.riding&&ride.follow&&!overview&&!contact.size){
    const nearShop=clamp((3.85-p.z)/2.42,0,1)*clamp((3.45-p.x)/1.26,0,1)*clamp((p.z-.15)/.96,0,1);
    const parking=clamp((-p.x-1.94)/.82,0,1)*clamp((p.z-3.04)/.69,0,1);
    const angle=ride.heading+PI-(p.vehicle?.spec?(p.vehicle.spec.rotor?.12:.4):.46+.75*nearShop+1.16*parking)-goal.a;
    goal.a+=Math.atan2(sin(angle),cos(angle))*(1-Math.exp(-dt*4.8));
  }
  busy=false;
  for(let k in goal){
    const delta=goal[k]-pose[k];if(delta===0)continue;
    if(abs(delta)<.00025)pose[k]=goal[k];else{pose[k]+=delta*ease;busy=true;}
    dirty=true;
  }
  stepGame(now*.001,dt,pose.a);
  const enter=p.riding?0:p.inside?1:abs(p.x-entryX)<1.54&&p.z>entryZ?clamp((1.25-p.z)/.92,0,.73)*p.door:0;
  indoorBlend+=(enter-indoorBlend)*(1-Math.exp(-dt*8.8));
  const aiming=Number(canUseWeapon(p)&&weaponSpecs.get(p.weapon)?.speed>0);
  aimBlend+=(aiming-aimBlend)*(1-Math.exp(-dt*12));
  if(abs(aiming-aimBlend)>.0004)dirty=true;
  dirty=dirty||p.riding||ride.blend>0||p.walk>.002||p.reach>0||p.vend>0||p.bell>0||p.till>0||now-actorFrame>83||abs(enter-indoorBlend)>.0004||p.door!==Number(p.open);
  if(dirty){
    const renderDt=clamp((now-actorFrame)*.001,.001,.12);
    actorFrame=now;fit();weather.visible=false;foundation.visible=false;renderer.setClearColor(0x0c1531,1);
    cover.value.w=0;canopy.visible=fronts.visible=sidewall.visible=true;
    for(const m of motorPool.all)m.roof.visible=overview||p.vehicle!==m||pose.e<.39;
    glassWings.forEach(m=>m.visible=true);
    renderer.setRenderTarget(reflectRT);renderer.render(scene,mirrorCam);
    foundation.visible=true;renderer.setClearColor(0,0);
    const cut=!overview&&(p.inside||indoorBlend>.32);
    canopy.visible=!cut;
    fronts.visible=!(p.inside&&!overview&&cam.position.z>.239);
    sidewall.visible=!(p.inside&&!overview&&cam.position.x>2.354);
    glassWings.forEach(m=>m.visible=fronts.visible);
    revealAisle(renderDt);
    cover.value.set(p.x,p.ground+.942+(p.jumpY||0)-.27*(p.crouch||0)-.65*p.prone,p.z,overview?0:1);
    roofCut.value=cut?1:0;
    renderer.setRenderTarget(buffer);renderer.render(scene,cam);
    lightBlur();dirty=false;
  }
  renderer.setRenderTarget(null);renderer.render(film,screenCam);
  rainAnchor.value.set(p.x,p.ground,p.z,overview?5:1);
  renderer.autoClear=false;weather.visible=true;renderer.render(weather,cam);renderer.autoClear=true;
  const nearby=overview||netGame?.blocked?null:proximity();
  updatePrompt(nearby);touchHUD.update(nearby);updateReticle();
  netGame?.labels();
  if(stale){canvas.dataset.ready='1';stale=false;}
}
resize();requestAnimationFrame(render);
