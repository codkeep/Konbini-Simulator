// Embedded browsers can expose capture but reject it for a live touch.
function capturePointer(target,id){
  try{target.setPointerCapture?.(id)}catch{} // Fall back to implicit touch capture.
}
// A captured thumb belongs to its control, never to the camera's pinch gesture.
const touchHUD=(()=>{
  const el=id=>document.getElementById(id),root=el('touch-hud'),body=document.body;
  const pad=el('move-pad'),thumb=pad.querySelector('.thumb'),brake=el('brake-key'),bell=el('bell-key');
  const view=el('view-key'),sound=el('sound-key'),drive=el('drive-actions'),idle=el('idle-hand'),attack=el('attack-key'),drop=el('drop-key');
  const overviewKey=el('overview-key'),overviewLabel=overviewKey.querySelector('span');
  const sprint=el('sprint-key'),sprintLabel=sprint.querySelector('span');
  const crouch=el('crouch-key'),jump=el('jump-key');
  let sprintLocked=false,crouched=false,attackId=null;
  const icons=new Map([...el('action-icons').children].map(n=>[n.dataset.action,n.firstElementChild]));
  const coarse=matchMedia('(pointer:coarse)');
  const flight=el('flight-actions');let lift=0,liftId=null;
  for(const [key,bit] of [['lift-key',32],['lower-key',64]]){
    const btn=el(key);btn.onpointerdown=e=>{
      if(liftId!==null||flight.hidden||drive.hidden||netGame.blocked)return;
      e.preventDefault();liftId=e.pointerId;lift=bit;capturePointer(btn,liftId);btn.classList.add('held');netGame.input();
    };
    for(const type of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(type,release);
  }
  let enabled=coarse.matches,moveId=null,brakeId=null,stick=null,cx,cy,range,mode='',glyph='';
  function setTouch(active){
    enabled=active;body.classList.toggle('touch',active);
    if(!active)release();
  }
  setTouch(enabled);
  coarse.addEventListener?.('change',()=>setTouch(coarse.matches));
  addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!enabled)setTouch(true)},true);
  addEventListener('touchstart',()=>{if(!enabled)setTouch(true)},{capture:true,passive:true});
  // Leave the native editing menu available in the nickname and chat fields.
  for(const type of ['selectstart','contextmenu','dragstart'])document.addEventListener(type,e=>{
    if(enabled&&!e.target.closest?.('input,textarea,[contenteditable=true]'))e.preventDefault();
  },true);
  function move(e){
    if(e.pointerId!==moveId)return;
    const dx=(e.clientX-cx)/range,dy=(e.clientY-cy)/range,d=Math.hypot(dx,dy),k=1/max(1,d);
    const x=dx*k,y=dy*k;
    thumb.style.transform=`translate3d(${x*range}px,${y*range}px,0)`;
    const axis=q=>Math.sign(q)*Math.round(100*clamp((abs(q)-.135)/.84,0,1))/100;
    const sx=axis(x),sy=axis(y);
    stick=sx||sy?{x:sx,y:sy}:null;
    netGame.input();
  }
  pad.onpointerdown=e=>{
    if(moveId!==null||netGame.blocked||overview||e.button!==0)return;
    e.preventDefault();foley.enable();moveId=e.pointerId;capturePointer(pad,moveId);
    const rect=pad.getBoundingClientRect();cx=rect.left+rect.width/2;cy=rect.top+rect.height/2;range=rect.width*.337;
    pad.classList.add('held');move(e);
  };
  pad.onpointermove=move;
  brake.onpointerdown=e=>{
    if(brakeId!==null||netGame.blocked||drive.hidden||e.button!==0)return;
    e.preventDefault();brakeId=e.pointerId;capturePointer(brake,brakeId);
    brake.classList.add('held');netGame.input();
  };
  function release(e){
    let changed=false;
    if(!e||e.pointerId===attackId){attackId=null;attack.classList.remove('held');netGame.endAttack('touch');}
    if(!e&&crouched){setCrouched(false);changed=true;}
    if(liftId!==null&&(!e||e.pointerId===liftId)){
      liftId=null;lift=0;changed=true;for(const btn of flight.children)btn.classList.remove('held');
    }
    if(moveId!==null&&(!e||e.pointerId===moveId)){
      moveId=null;stick=null;changed=true;pad.classList.remove('held');thumb.style.transform='';
    }
    if(brakeId!==null&&(!e||e.pointerId===brakeId)){
      brakeId=null;changed=true;brake.classList.remove('held');
    }
    if(changed)netGame.input();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    pad.addEventListener(event,release);brake.addEventListener(event,release);
  }
  addEventListener('resize',()=>release());
  root.addEventListener('pointerdown',()=>foley.enable());
  // Keep the long-press shortcut alongside the dedicated overview button.
  let viewPointer=null,viewTimer=0;
  function cancelView(){clearTimeout(viewTimer);viewPointer=null;}
  view.onpointerdown=e=>{
    if(e.button!==0||viewPointer!==null||netGame.blocked)return;
    viewPointer=e.pointerId;capturePointer(view,viewPointer);
    viewTimer=setTimeout(()=>{
      cancelView();
      if(!netGame.blocked)toggleOverview();
    },480);
  };
  view.onpointerup=e=>{
    if(e.pointerId!==viewPointer)return;
    cancelView();
    if(view.contains(document.elementFromPoint(e.clientX,e.clientY)))togglePerspective();
  };
  view.onpointercancel=view.onlostpointercapture=e=>{if(e.pointerId===viewPointer)cancelView()};
  view.onclick=e=>{if(e.detail===0)togglePerspective()};
  addEventListener('blur',cancelView);
  el('center-key').onclick=reset;
  bell.onclick=ringBike;sound.onclick=()=>{foley.toggle();updateSound()};
  const fullscreen=el('fullscreen-key'),screenRoot=document.documentElement;
  const inFullscreen=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
  function syncFullscreen(){
    const active=inFullscreen();
    fullscreen.setAttribute('aria-pressed',String(active));
    iconButton(fullscreen,active,active?'退出全屏':'进入全屏');
  }
  fullscreen.onclick=async()=>{
    release();netGame.endAttack();
    try{
      if(inFullscreen())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else if(screenRoot.requestFullscreen)await screenRoot.requestFullscreen({navigationUI:'hide'});
      else if(screenRoot.webkitRequestFullscreen)screenRoot.webkitRequestFullscreen();
      else netGame.toast('当前浏览器不支持网页全屏');
    }catch{netGame.toast('浏览器未允许切换全屏')}
  };
  document.addEventListener('fullscreenchange',syncFullscreen);
  document.addEventListener('webkitfullscreenchange',syncFullscreen);
  syncFullscreen();
  attack.onpointerdown=e=>{
    if(e.button!==0||attackId!==null||netGame.blocked||overview||!canUseWeapon(p))return;
    e.preventDefault();foley.enable();attackId=e.pointerId;capturePointer(attack,attackId);
    attack.classList.add('held');netGame.beginAttack('touch');
  };
  for(const event of ['pointerup','pointercancel','lostpointercapture'])attack.addEventListener(event,release);
  attack.onclick=e=>{if(e.detail===0){foley.enable();netGame.attack()}};
  function discard(){foley.enable();netGame.drop()}
  drop.onpointerdown=e=>{if(e.button===0)discard()};
  drop.onclick=e=>{if(e.detail===0)discard()};
  function setCrouched(value){
    crouched=value;
    crouch.setAttribute('aria-pressed',String(value));
    iconButton(crouch,value,value?'站起':'蹲下');
    crouch.querySelector('span').textContent=crouch.title;
    if(value)setSprintLocked(false);
  }
  function toggleCrouch(){
    if(!enabled||crouch.hidden||netGame.blocked)return;
    setCrouched(!crouched);netGame.input();
  }
  function leap(){foley.enable();netGame.jump()}
  jump.onpointerdown=e=>{if(e.button===0)leap()};
  jump.onclick=e=>{if(e.detail===0)leap()};
  function setSprintLocked(locked){
    sprintLocked=locked;
    sprint.setAttribute('aria-pressed',String(locked));
    sprintLabel.textContent=locked?'已锁定':'奔跑';
  }
  function toggleSprint(){
    if(!enabled||sprint.hidden||netGame.blocked||overview||p.riding)return;
    if(crouched)setCrouched(false);
    setSprintLocked(!sprintLocked);
    netGame.input();
  }
  // Handle the tap even when the primary finger is holding the joystick.
  function toggleCity(){
    if(!enabled||netGame.blocked)return;
    cancelView();toggleOverview();
  }
  for(const [button,toggle] of [[sprint,toggleSprint],[crouch,toggleCrouch],[overviewKey,toggleCity]]){
    let pointer=null;
    button.onpointerdown=e=>{
      if(e.button!==0||pointer!==null)return;
      pointer=e.pointerId;capturePointer(button,pointer);
    };
    button.onpointerup=e=>{
      if(e.pointerId!==pointer)return;
      pointer=null;
      if(button.contains(document.elementFromPoint(e.clientX,e.clientY)))toggle();
    };
    button.onpointercancel=button.onlostpointercapture=e=>{if(e.pointerId===pointer)pointer=null};
    button.onclick=e=>{if(e.detail===0)toggle()};
  }
  function updateSound(){iconButton(sound,foley.muted,foley.muted?'恢复声音':'静音')}
  function iconButton(button,on,label){
    if(button.title===label)return;
    button.title=label;button.setAttribute('aria-label',label);button.classList.toggle('alternate',on);
  }
  function update(target){
    const hidden=!enabled||netGame.blocked;
    if(hidden!==root.hidden)root.hidden=hidden;
    if(hidden)return;
    const driver=!!p.vehicle?.spec&&p.seat===0,passenger=!!p.vehicle?.spec&&!driver;
    flight.hidden=!(driver&&p.vehicle.spec.rotor);
    const walking=p.rail&&!p.rail.Seat;
    const next=overview?'overview':walking?'train':passenger?'passenger':driver?'driver':p.riding?'bike':'foot';
    if(next!==mode){
      mode=next;body.dataset.control=mode;
      iconButton(overviewKey,overview,overview?'返回角色视角':'全景视角');
      overviewKey.setAttribute('aria-pressed',String(overview));
      overviewLabel.textContent=overview?'返回':'全景';
      pad.hidden=overview||passenger&&!walking;drive.hidden=overview||!p.riding||passenger;
      pad.setAttribute('aria-label',p.riding&&!walking?'方向与油门':'移动摇杆');
      iconButton(bell,driver,driver?'鸣笛':'车铃');
    }
    iconButton(view,overview||firstPerson,overview?'返回角色':firstPerson?'切换第三人称，长按查看全景':'切换第一人称，长按查看全景');
    updateSound();
    const onFoot=mode==='foot'&&!p.downUntil;
    if(!onFoot&&crouched)setCrouched(false);
    sprint.hidden=crouch.hidden=jump.hidden=!onFoot;
    const hideHand=!!target||overview||!!p.downUntil;
    if(idle.hidden!==hideHand)idle.hidden=hideHand;
    attack.hidden=overview||!canUseWeapon(p);
    drop.hidden=overview||!p.weapon||p.riding||!!p.downUntil;
    if(attack.hidden&&attackId!==null)release();
    if(!attack.hidden){
      const firing=!!weaponSpecs.get(p.weapon)?.speed;
      iconButton(attack,firing,firing?'发射':'攻击');
      const label=attack.querySelector('span');if(label.textContent!==attack.title)label.textContent=attack.title;
    }
    const action=p.rail?(target?.seat?'sit':target?.action==='railStand'?'stand':target?.action==='exit'?'leave':'train'):
      p.riding?'leave':target?.id==='rail'||target?.id==='railLink'||target?.seats?.[0]?'sit':target?.spec?.rotor?'flight':target?.id;
    if(action&&action!==glyph){
      icons.get(glyph)?.remove();useButton.prepend(icons.get(action));glyph=action;
    }
  }
  // Keep the composer just above the on-screen keyboard on browsers that only
  // resize the visual viewport. Do not push the 3D camera or the scene around.
  function keyboard(){
    const vv=window.visualViewport;
    if(!vv||!enabled)return;
    body.style.setProperty('--keyboard',max(0,innerHeight-vv.height-vv.offsetTop)+'px');
  }
  window.visualViewport?.addEventListener('resize',keyboard);
  window.visualViewport?.addEventListener('scroll',keyboard);
  return {get stick(){return stick},get lift(){return lift},get braking(){return brakeId!==null},
    get crouched(){return enabled&&crouched},get sprintLocked(){return enabled&&sprintLocked},setSprintLocked,release,update};
})();
