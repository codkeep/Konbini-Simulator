// A captured thumb belongs to its control, never to the camera's pinch gesture.
const touchHUD=(()=>{
  const el=id=>document.getElementById(id),root=el('touch-hud'),body=document.body,help=el('drive-help'),helpText=el('drive-help-text');
  const pad=el('move-pad'),thumb=pad.querySelector('.thumb'),brake=el('brake-key'),bell=el('bell-key');
  const view=el('view-key'),sound=el('sound-key'),drive=el('drive-actions'),idle=el('idle-hand'),attack=el('attack-key');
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
  bell.onclick=ringBike;attack.onclick=()=>{foley.enable();netGame.attack()};sound.onclick=()=>{foley.toggle();updateSound()};
  function updateSound(){iconButton(sound,foley.muted,foley.muted?'恢复声音':'静音')}
  function iconButton(button,on,label){
    if(button.title===label)return;
    button.title=label;button.setAttribute('aria-label',label);button.classList.toggle('alternate',on);
  }
  function update(target){
    const riding=!!p.riding,flightMode=!!p.vehicle?.spec?.rotor;
    help.hidden=coarse.matches||!riding;
    if(riding)helpText.textContent=flightMode?'WASD 飞行 · R 上升 · F 下降 · Space 刹车 · E 下机':'WASD 油门/转向 · Space 刹车 · B 鸣笛 · E 下车';
    const hidden=!enabled||netGame.blocked;
    if(hidden!==root.hidden)root.hidden=hidden;
    if(hidden)return;
    const driver=!!p.vehicle?.spec&&p.seat===0,passenger=!!p.vehicle?.spec&&!driver;
    flight.hidden=!(driver&&p.vehicle.spec.rotor);
    const next=overview?'overview':passenger?'passenger':driver?'driver':p.riding?'bike':'foot';
    if(next!==mode){
      mode=next;body.dataset.control=mode;
      pad.hidden=overview||passenger;drive.hidden=overview||!p.riding||passenger;
      pad.setAttribute('aria-label',p.riding?'方向与油门':'移动摇杆');
      iconButton(bell,driver,driver?'鸣笛':'车铃');
      iconButton(view,overview,overview?'返回角色':'模型全景');
    }
    updateSound();
    const hideHand=!!target||overview;
    if(idle.hidden!==hideHand)idle.hidden=hideHand;
    attack.hidden=overview||!p.weapon||p.riding;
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
  return {get stick(){return stick},get lift(){return lift},get braking(){return brakeId!==null},release,update};
})();
