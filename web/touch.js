// A captured thumb belongs to its control, never to the camera's pinch gesture.
const touchHUD=(()=>{
  const el=id=>document.getElementById(id),root=el('touch-hud'),body=document.body;
  const pad=el('move-pad'),thumb=pad.querySelector('.thumb'),brake=el('brake-key'),bell=el('bell-key');
  const view=el('view-key'),sound=el('sound-key'),drive=el('drive-actions'),idle=el('idle-hand'),attack=el('attack-key'),drop=el('drop-key');
  const sprint=el('sprint-key'),sprintLabel=sprint.querySelector('span');
  let sprintLocked=false;
  const icons=new Map([...el('action-icons').children].map(n=>[n.dataset.action,n.firstElementChild]));
  const coarse=matchMedia('(pointer:coarse)');
  const flight=el('flight-actions');let lift=0,liftId=null;
  for(const [key,bit] of [['lift-key',32],['lower-key',64]]){
    const btn=el(key);btn.onpointerdown=e=>{
      if(liftId!==null||flight.hidden||drive.hidden||netGame.blocked)return;
      e.preventDefault();liftId=e.pointerId;lift=bit;btn.setPointerCapture(liftId);btn.classList.add('held');netGame.input();
    };
    for(const type of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(type,release);
  }
  let enabled=coarse.matches,moveId=null,brakeId=null,stick=null,cx,cy,range,mode='',glyph='';
  function setTouch(active){
    enabled=active;body.classList.toggle('touch',active);
    if(!active)release();
  }
  setTouch(enabled);
  coarse.addEventListener('change',()=>setTouch(coarse.matches));
  addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!enabled)setTouch(true)},true);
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
    e.preventDefault();foley.enable();moveId=e.pointerId;pad.setPointerCapture(moveId);
    const rect=pad.getBoundingClientRect();cx=rect.left+rect.width/2;cy=rect.top+rect.height/2;range=rect.width*.337;
    pad.classList.add('held');move(e);
  };
  pad.onpointermove=move;
  brake.onpointerdown=e=>{
    if(brakeId!==null||netGame.blocked||drive.hidden||e.button!==0)return;
    e.preventDefault();brakeId=e.pointerId;brake.setPointerCapture(brakeId);
    brake.classList.add('held');netGame.input();
  };
  function release(e){
    let changed=false;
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
  root.oncontextmenu=e=>e.preventDefault();
  root.addEventListener('pointerdown',()=>foley.enable());
  view.onclick=toggleOverview;el('center-key').onclick=reset;
  bell.onclick=ringBike;sound.onclick=()=>{foley.toggle();updateSound()};
  function strike(){foley.enable();netGame.attack()}
  attack.onpointerdown=e=>{if(e.button===0)strike()};
  attack.onclick=e=>{if(e.detail===0)strike()};
  function discard(){foley.enable();netGame.drop()}
  drop.onpointerdown=e=>{if(e.button===0)discard()};
  drop.onclick=e=>{if(e.detail===0)discard()};
  function setSprintLocked(locked){
    sprintLocked=locked;
    sprint.setAttribute('aria-pressed',String(locked));
    sprintLabel.textContent=locked?'已锁定':'奔跑';
  }
  function toggleSprint(){
    if(!enabled||sprint.hidden||netGame.blocked||overview||p.riding)return;
    setSprintLocked(!sprintLocked);
    netGame.input();
  }
  // Handle the tap even when the primary finger is holding the joystick.
  let sprintPointer=null;
  sprint.onpointerdown=e=>{
    if(e.button!==0||sprintPointer!==null)return;
    sprintPointer=e.pointerId;
    sprint.setPointerCapture(e.pointerId);
  };
  sprint.onpointerup=e=>{
    if(e.pointerId!==sprintPointer)return;
    sprintPointer=null;
    if(sprint.contains(document.elementFromPoint(e.clientX,e.clientY)))toggleSprint();
  };
  sprint.onlostpointercapture=e=>{if(e.pointerId===sprintPointer)sprintPointer=null};
  sprint.onclick=e=>{if(e.detail===0)toggleSprint()};
  sprint.onkeydown=e=>{if(e.code==='Space')e.stopPropagation()};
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
    const next=overview?'overview':passenger?'passenger':driver?'driver':p.riding?'bike':'foot';
    if(next!==mode){
      mode=next;body.dataset.control=mode;
      sprint.hidden=mode!=='foot';
      pad.hidden=overview||passenger;drive.hidden=overview||!p.riding||passenger;
      pad.setAttribute('aria-label',p.riding?'方向与油门':'移动摇杆');
      iconButton(bell,driver,driver?'鸣笛':'车铃');
      iconButton(view,overview,overview?'返回角色':'模型全景');
    }
    updateSound();
    const hideHand=!!target||overview;
    if(idle.hidden!==hideHand)idle.hidden=hideHand;
    drop.hidden=attack.hidden=overview||!p.weapon||p.riding;
    if(!attack.hidden){
      const firing=!!weaponSpecs.get(p.weapon)?.speed;
      iconButton(attack,firing,firing?'发射':'攻击');
      const label=attack.querySelector('span');if(label.textContent!==attack.title)label.textContent=attack.title;
    }
    const action=p.riding?'leave':target?.seats?.[0]?'sit':target?.spec?.rotor?'flight':target?.id;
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
    get sprintLocked(){return enabled&&sprintLocked},setSprintLocked,release,update};
})();
