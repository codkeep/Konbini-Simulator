const gameHelp=(()=>{
  const root=document.getElementById('game-help'),body=document.getElementById('game-help-body'),toggle=document.getElementById('game-help-toggle'),close=document.getElementById('game-help-close'),reopen=document.getElementById('game-help-reopen'),coarse=matchMedia('(pointer:coarse)');
  let joined=false,closed=false,collapsed=false;
  function render(){
    const unavailable=coarse.matches||!joined;
    root.hidden=unavailable||closed;reopen.hidden=unavailable||!closed;body.hidden=collapsed;
    toggle.textContent=collapsed?'展开':'收起';toggle.setAttribute('aria-expanded',String(!collapsed));
  }
  toggle.onclick=()=>{collapsed=!collapsed;render()};
  close.onclick=()=>{closed=true;render()};
  reopen.onclick=()=>{closed=false;collapsed=false;render()};
  addEventListener('resize',render);
  return {enter(){joined=true;closed=false;collapsed=false;render()},leave(){joined=false;render()}};
})();
const netGame=(()=>{
  const $=id=>document.getElementById(id);
  const lobby=playerLobby(lobbyRequest,()=>resetLobby(''));
  const chat=$('chat'),line=$('line'),notice=$('notice'),tags=$('names');
  const respawn=$('respawn-status'),changelog=$('game-changelog');
  const reconnect=$('reconnecting'),retryStatus=$('reconnect-status'),upgradeKey='tsukimi-online:upgrade';
  const chatHistory=document.createElement('section');
  chatHistory.id='chat-history';chatHistory.hidden=true;chatHistory.setAttribute('aria-live','polite');chatHistory.setAttribute('aria-label','最近聊天记录');
  $('quest-hud').append(chatHistory);
  const actors=new Map(),anchor=v(),buttons=['KeyW','KeyS','KeyA','KeyD','Space','KeyR','KeyF'];
  let socket=null,me=0,world=null,timeout,tip,receipt=0,lastInput=0,lastKeys=0,lastYaw=0,composing=false;
  let chatHistorySeq=null,chatHistoryTimer;
  let pendingReload=null,playerPoseTime=null;
  let account='',resumeKey='',serverVersion='',retry=null;
  const live=()=>!!world,blocked=()=>!!retry||!world||!chat.hidden||settingsHud.opened||business.open||changelog.open;
  function toast(text){
    clearTimeout(tip);notice.hidden=false;notice.textContent=text;tip=setTimeout(()=>notice.hidden=true,2050);
  }
  function formatChatTime(value){
    if(value===null||value===undefined||value==='')return '';
    const date=new Date(Number(value));
    if(Number.isNaN(date.getTime()))return String(value);
    return [date.getHours(),date.getMinutes(),date.getSeconds()].map(n=>String(n).padStart(2,'0')).join(':');
  }
  function chatKey(item){return item?.ID??`${item?.Time||''}|${item?.Name||''}|${item?.Text||''}`;}
  function hideChatHistory(){
    clearTimeout(chatHistoryTimer);
    chatHistory.hidden=true;
  }
  function clearChatHistory(){
    hideChatHistory();
    chatHistorySeq=null;
    chatHistory.replaceChildren();
  }
  function showChatHistory(temporary=false){
    clearTimeout(chatHistoryTimer);
    chatHistory.hidden=!chatHistory.childElementCount;
    if(temporary&&!chatHistory.hidden)chatHistoryTimer=setTimeout(hideChatHistory,5000);
  }
  function updateChatHistory(items,initial){
    const list=Array.isArray(items)?items.slice(-5):[],latest=list[list.length-1];
    if(!latest){
      if(chatHistorySeq!==null)clearChatHistory();
      return;
    }
    const key=chatKey(latest);
    if(key===chatHistorySeq)return;
    chatHistorySeq=key;
    chatHistory.replaceChildren();
    for(const item of list){
      const row=document.createElement('div'),time=document.createElement('time'),name=document.createElement('b'),text=document.createElement('span');
      row.className='chat-history-row';time.textContent=formatChatTime(item.Time);name.textContent=item.Name||'玩家';text.textContent=item.Text||'';
      row.append(time,name,text);chatHistory.append(row);
    }
    // Join and reconnect snapshots can replay history from before this session.
    if(!chat.hidden)showChatHistory();
    else if(!initial)showChatHistory(true);
  }
  const business=townServices(send);
  function send(obj){if(socket?.readyState===1&&socket.bufferedAmount<16384)socket.send(JSON.stringify(obj));}
  // Keep one echo in flight. The 25 Hz room update interval is not ping.
  let probe=0,sentAt=0,nextProbe=0,rttMs=null,intervalMs=null;
  function resetLink(){
    sentAt=nextProbe=0;rttMs=intervalMs=null;
    gamePerf.reset();
  }
  function sampleLink(now){
    if(document.hidden||socket?.readyState!==1)return;
    const bufferedBytes=socket.bufferedAmount,age=now-receipt;
    if(sentAt&&now-sentAt>=4000){sentAt=0;rttMs=null;}
    if(!sentAt&&now>=nextProbe&&bufferedBytes<16384){
      sentAt=now;nextProbe=now+2000;
      send({type:'ping',tick:++probe});
    }
    gamePerf.net({state:age>1000?'stalled':'online',intervalMs,bufferedBytes,rttMs:age>1000?null:rttMs});
  }
  document.addEventListener('visibilitychange',()=>{
    resetLink();
    if(world&&!retry&&!document.hidden)sampleLink(performance.now());
  });
  const sprintBit=1<<7,crouchBit=1<<8;
  const attackHolds=new Set();let lastAttackInput=-Infinity;
  let lastStick=null;
  function input(){
    if(!world||retry)return;
    const inactive=blocked();
    const onFoot=!overview&&!p.riding&&!p.downUntil;
    const sight=!overview&&!inactive&&canUseWeapon(p)&&weaponSpecs.get(p.weapon);
    const crouching=onFoot&&(keys.has('KeyC')||touchHUD.crouched);
    const sprinting=onFoot&&!crouching&&(sprintHeld()||touchHUD.sprintLocked);
    const touchBits=(touchHUD.braking?16:0)|touchHUD.lift;
    const suspended=inactive||overview||!!p.downUntil;
    const bits=suspended?0:buttons.reduce((mask,k,i)=>mask|(keys.has(k)?1<<i:0),touchBits|(sprinting?sprintBit:0)|(crouching?crouchBit:0));
    const stick=suspended?null:touchHUD.stick,now=performance.now(),elapsed=now-lastInput;
    // Deliver releases immediately. Coalesce high-frequency touch moves, not key changes.
    if(bits===lastKeys&&!!stick===!!lastStick&&elapsed<160){
      const changed=stick&&(lastStick.x!==stick.x||lastStick.y!==stick.y);
      if(elapsed<34||(!changed&&(!(bits||stick||sight?.speed)||p.riding&&!p.rail&&!sight?.speed||abs(lastYaw-pose.a)<.005)))return;
    }
    lastInput=now;lastKeys=bits;lastYaw=pose.a;lastStick=stick;
    send({type:'input',keys:bits,yaw:pose.a%TAU,stick:stick||undefined,aim:sight?.speed?rangedAim(sight).aim:undefined});
  }
  function use(id,target=proximity()){
    if(blocked()||!target)return;
    if(id==='bell'&&target.id==='cart'){if(!p.riding||p.seat!==0)return;id='horn';}
    if(id==='bell'&&target.id!=='bike')return;
    if((id==='rail'||id==='railLink')&&coastLine.describe(target)[3])return;
    if(target.action==='railSit'||target.action==='railStand'){
      input();send({type:'use',target:target.action,vehicle:target.index*8+(target.seat||0)});return;
    }
    input();send({type:'use',target:id,vehicle:target.index||0,tick:neighborhood.tick});
  }
  function jump(){
    if(blocked()||overview||p.riding||p.downUntil)return;
    input();send({type:'jump'});
  }
  function rangedAim(spec,firing=false){
    // Converge shoulder camera and muzzle on the sightline. The server still
    // resolves cover, range and damage from the actual firing position.
    const ray=cam.getWorldDirection(v()),eye=cam.position;
    const standing=p.rail&&!p.rail.Seat;
    const hand=v(p.x,p.ground+1.04+(p.riding&&!standing?.23+(p.vehicle?.spec?.seatLift||0):0)+(p.jumpY||0)-.44*(p.crouch||0),p.z);
    const near=max(0,hand.clone().sub(eye).dot(ray));
    let sight;
    if(firing){
      const start=eye.clone().addScaledVector(ray,near).sub(hand);
      const tip=gunMuzzle(localRig,spec.kind,v()).sub(hand);
      sight={x:start.x,y:start.y,z:start.z,dx:ray.x,dy:ray.y,dz:ray.z,mx:tip.x,my:tip.y,mz:tip.z};
    }
    let depth=near+spec.reach;
    if(ray.y<-.001)depth=clamp(-eye.y/ray.y,near,depth);
    function intersect(x,y,z,height,radius){
      const t=(x-eye.x)*ray.x+(y+height*.54-eye.y)*ray.y+(z-eye.z)*ray.z;
      if(t<near||t>=depth)return;
      const h=eye.y+t*ray.y-y;
      if(h>0&&h<height&&Math.hypot(eye.x+t*ray.x-x,eye.z+t*ray.z-z)<radius)depth=t;
    }
    for(const q of world.Zombies||[])if(q.HP>0)intersect(q.X,0,q.Z,q.Kind==='brute'?1.95:1.65,q.Kind==='brute'?.48:.32);
    for(const {state:s,mine,rig} of actors.values()){
      if(mine||s.downUntil)continue;
      if(s.riding){
        const {x,y,z}=rig.traveler.position;
        intersect(x,y,z,1.65,.30);
      }else{
        intersect(s.x,s.ground+(s.jumpY||0),s.z,1.65-.44*(s.crouch||0),.30);
      }
    }
    const d=ray.multiplyScalar(depth).add(eye).sub(hand);
    return {aim:Math.atan2(d.x,d.z),pitch:Math.atan2(d.y,Math.hypot(d.x,d.z)),sight};
  }
  function attack(){
    if(blocked()||overview||!canUseWeapon(p))return;
    const spec=weaponSpecs.get(p.weapon);
    lastAttackInput=performance.now();
    const firstPerson=isFirstPerson();
    const direction=spec?.speed?rangedAim(spec,true):p.riding||firstPerson?{aim:weaponAim(),firstPerson}:{};
    input();send({type:'attack',...direction});
  }
  function weaponAim(){
    if(!canUseWeapon(p))return null;
    const spec=weaponSpecs.get(p.weapon);
    return spec?.speed?rangedAim(spec).aim:Math.atan2(-sin(pose.a),-cos(pose.a));
  }
  function beginAttack(source){
    if(attackHolds.has(source))return;
    attackHolds.add(source);attack();
  }
  function endAttack(source){if(source===undefined)attackHolds.clear();else attackHolds.delete(source);}
  function repeatAttack(){
    if(!attackHolds.size)return;
    if(blocked()||overview||!canUseWeapon(p)){endAttack();return;}
    const spec=weaponSpecs.get(p.weapon);
    if(spec?.speed&&performance.now()-lastAttackInput>=max(50,(spec.cooldown||15)*10))attack();
  }
  function drop(){
    if(blocked()||!p.weapon||p.riding||p.downUntil)return;
    input();send({type:'drop'});
  }
  function closeChat(){
    line.value='';chat.hidden=true;composing=false;hideChatHistory();canvas.focus({preventScroll:true});
    desktopLook.request();
  }
  function openChat(){
    if(blocked())return;
    endAttack();
    desktopLook.release();clearCommands();chat.hidden=false;showChatHistory();line.oninput();line.focus({preventScroll:true});updatePrompt(null);
  }
  $('end-chat').onclick=closeChat;
  $('say-key').onclick=openChat;
  function submit(){
    const text=line.value.trim();
    if(Array.from(text).length>32){toast('每条消息最多 32 个字');return;}
    if(text)send({type:'chat',text});closeChat();
  }
  line.addEventListener('compositionstart',()=>composing=true);
  line.addEventListener('compositionend',()=>composing=false);
  line.oninput=()=>chat.querySelector('button').disabled=!line.value.trim();
  chat.onsubmit=e=>{e.preventDefault();if(!composing)submit()};
  // Let the camera see the blocked state before dismissing chat. A touch
  // pointer can precede touchstart; use its release as the pointer-only fallback.
  canvas.addEventListener('pointerdown',e=>{if(!chat.hidden&&e.pointerType!=='touch')closeChat()});
  canvas.addEventListener('pointerup',e=>{if(!chat.hidden&&e.pointerType==='touch')closeChat()});
  canvas.addEventListener('touchstart',e=>{
    if(chat.hidden)return;
    if(e.cancelable)e.preventDefault();
    closeChat();
  },{passive:false});
  addEventListener('keydown',e=>{
    if(!world||retry||business.open||e.isComposing||composing||e.keyCode===229)return;
    if(e.key==='Escape'&&!chat.hidden){e.preventDefault();closeChat();return;}
    if(e.key!=='Enter'||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('#game-help, #game-help-reopen, #touch-hud, #pc-hud, #game-changelog'))return;
    e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
    if(!chat.hidden){submit();return;}
    openChat();
  },true);

  // Keep geometry and face maps shared. Only the local transforms and shadow are per rig.
  const coats=['#ffbb32','#50d6ce','#ff8794','#7aa9ff','#abdd72','#e99843','#eb9fea','#53c5ff','#ff785c','#83deb0','#fff3dd','#a6a4ff'];
  const originals=new Map(),tints=new Map();
  traveler.traverse(o=>{if(o.isMesh)originals.set(o,o.material)});
  function coat(src,id){
    const hex=coats[(id-1)%coats.length];
    if(hex===yellow||src===toonOutline||src.fragmentShader!==heroShade||src.defines?.PRINT)return src;
    const key=src.uuid+hex;
    if(!tints.has(key)){
      const m=src.clone();m.uniforms={...src.uniforms,coatDye:{value:new T.Vector3(...rgb(hex).slice(0,3))}};
      m.fragmentShader='uniform vec3 coatDye;\n'+heroShade.replace('vec3 c=paint.rgb;',`vec3 c=paint.rgb;
        if(distance(c,vec3(255.,187.,50.)/255.)<.008)c=coatDye;
        if(distance(c,vec3(220.,116.,36.)/255.)<.008)c=coatDye*.69;`);
      tints.set(key,m);
    }
    return tints.get(key);
  }
  function rigFor(id){
    const mine=id===me,root=mine?traveler:traveler.clone(true),copy=new Map();
    function pair(a,b){copy.set(a,b);if(a.isMesh)b.material=coat(originals.get(a),id);a.children.forEach((child,i)=>pair(child,b.children[i]))}
    pair(traveler,root);if(mine)return localRig;
    const shadow=shoeShade.clone();shadow.material=shoeShade.material.clone();scene.add(root,shadow);
    const joint=obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,copy.get(v)??v]));
    return {...joint(localRig),gait:gait.map(joint),tresses:tresses.map(o=>copy.get(o)),shoeShade:shadow};
  }
  function add(q,riding){
    const mine=q.ID===me,rig=rigFor(q.ID),state=mine?p:{};
    const tag=document.createElement('div'),name=document.createElement('b'),bubble=document.createElement('div');
    tag.className='tag'+(mine?' mine':'');name.textContent=q.Name;name.dir='auto';
    bubble.className='say';bubble.hidden=true;bubble.dir='auto';bubble.setAttribute('role','status');
    const health=document.createElement('span');health.className='vital';health.hidden=true;
    health.setAttribute('role','meter');health.setAttribute('aria-label',q.Name+' 生命值');
    health.setAttribute('aria-valuemin','0');health.setAttribute('aria-valuemax','100');
    health.append(document.createElement('i'));tag.append(bubble,name,health);tags.append(tag);tag.hidden=true;
    Object.assign(state,{x:q.X,z:q.Z,angle:q.Angle,walk:q.Walk,stride:q.Stride,ground:floorAt(q.X,q.Z,q.Deck),deck:q.Deck||0,riding,
      crouch:q.Crouching?1:0,jumpY:q.JumpY||0,landing:0,run:0,stepSize:1,hp:undefined});
    const b=mine?ride:{step:v()};b.blend=riding?1:0;b.step.set(q.X,state.ground,q.Z);b.startYaw=q.Angle;
    const motion={stride:q.Stride,run:0,stepSize:1};
    const actor={rig,state,b,tag,bubble,health,mine,motion,poses:new PlayerPoseBuffer(),steps:0,water:0,label:{tag}};actors.set(q.ID,actor);return actor;
  }
  function updateHealth(actor,hp){
    hp=clamp(Number.isFinite(hp)?hp:100,0,100);
    if(actor.state.hp===hp)return;
    const bar=actor.health;
    bar.hidden=hp>=100;bar.setAttribute('aria-valuenow',hp);
    if(actor.mine)actor.tag.dataset.hp=hp;
    bar.classList.toggle('worn',hp<=50);bar.classList.toggle('low',hp<=25);
    bar.style.setProperty('--hp',hp/100);
    if(actor.state.hp>hp)bar.animate([{filter:'brightness(2)'},{filter:'brightness(1)'}],190);
    actor.state.hp=hp;
  }
  function remove(id,a){
    a.effects?.dispose();
    if(!a.mine){scene.remove(a.rig.traveler,a.rig.shoeShade);a.rig.shoeShade.material.dispose()}
    a.tag.remove();actors.delete(id);
  }
  function receive(w){
    if(!me||world&&w.Tick<=world.Tick)return;
    w.Weapons??=world?.Weapons;
    const first=!world,elapsed=first?0:(w.Tick-world.Tick)*.01,now=performance.now();
    if(!first&&!document.hidden)intervalMs=intervalMs===null?now-receipt:intervalMs*.85+(now-receipt)*.15;
    world=w;receipt=now;dirty=true;safeZoneBorder.active(!w.FullMoon);updateChatHistory(w.ChatHistory,first);syncPersonalFleet(w);
    business.tick(w,me);
    if(first){
      if(retry){finishRetry();clearCommands();toast('已重新连接')}
      sampleLink(now);
      gameHelp.enter();settingsHud.enter();clearTimeout(timeout);lobby.hide();canvas.focus({preventScroll:true});
      lastInput=lastKeys=0;ride.follow=true;
    }
    killBoard(w.Podium||[],w.Players.find(q=>q.ID===me));
    syncWeapons(w.Weapons);
    coastLine.receive(w);
    if(first)coastLine.update(w.Tick*.01,.04,true);
    for(const m of motorPool.all)m.seats=(m===tour?w.Cart:w.Fleet[m.index-1]).Seats.slice(0,m.spec.seats.length);
    for(const m of bikes)m.owner=w.Bikes[m.index].Owner;
    if(first)vehicles(w,1,1);
    for(const [id,a]of actors)if(!w.Players.some(q=>q.ID===id))remove(id,a);
    for(const q of w.Players){
      const rail=w.Rail.Riders?.[q.ID];
      const car=rail?coastLine.cars[rail.Car]:motorPool.all.find(m=>m.seats.includes(q.ID));
      const seat=rail?rail.Seat||-1:car?car.seats.indexOf(q.ID):-1,vehicle=car||bikes.find(m=>m.owner===q.ID);
      const riding=!!vehicle,a=actors.get(q.ID)||add(q,riding),s=a.state,b=a.b;
      const died=!!q.DownUntil&&!s.downUntil;
      const teleported=died||a.q&&Math.hypot(q.X-a.q.X,q.Z-a.q.Z)>65;
      const changedRide=s.riding!==riding||s.vehicle&&vehicle&&s.vehicle!==vehicle&&!(s.rail&&rail);
      const transition=changedRide||max(0,s.deck)!==max(0,q.Deck||0)||!!s.downUntil!==!!q.DownUntil;
      if(teleported){
        s.x=q.X;s.z=q.Z;s.angle=q.Angle;s.ground=floorAt(s.x,s.z,q.Deck);b.blend=0;
        if(a.mine){clearCommands();goal.a=pose.a=q.Angle+PI;goal.e=pose.e=.21;}
      }else if(a.q&&!transition){
        // Server stride records distance at the original walking step length.
        const meters=max(0,q.Stride-a.q.Stride)*walkStep/PI;
        advanceGait(a.motion,meters,elapsed,(!riding||rail&&!rail.Seat)&&!q.DownUntil&&!q.JumpEnd);
      }else if(a.q){
        a.motion.run=0;a.motion.stepSize=1;
        s.stride=a.motion.stride;s.run=0;s.stepSize=1;
      }
      // Keep the root, facing and gait phase on the same confirmed timeline.
      a.poses.push(w.Tick*.01,q,a.motion,!a.q||teleported||transition||riding);
      if(riding||q.DownUntil){
        a.jump=null;s.jumpY=s.landing=0;
      }else if(q.JumpEnd&&q.JumpEnd!==a.q?.JumpEnd){
        const age=(w.Tick-q.JumpEnd)*.01;
        a.jump={end:q.JumpEnd*.01,age,first:true,compression:s.landing};
        if(a.q&&!document.hidden)foley.play('jump',q.X,q.Z);
      }
      wounds.playerHit(a,q,w.Tick);
      a.q=q;
      if(a.mine)Object.assign(p,{toys:q.Toys,prizes:q.Prizes,baskets:q.Baskets,meal:q.Meal/100,safeZone:!!q.SafeZone});
      updateHealth(a,q.HP??100);
      const seconds=q.DownUntil?max(0,Math.ceil((q.DownUntil-w.Tick)/100)):0;
      if(seconds!==a.seconds){
        a.seconds=seconds;
        if(seconds)a.tag.dataset.revive=`${seconds} 秒后复活`;
        else delete a.tag.dataset.revive;
      }
      if(a.mine)updateRespawn(seconds);
      if(s.guardUntil!==(q.GuardUntil||0))a.tag.classList.toggle('guarded',!!q.GuardUntil);
      if(changedRide){
        if(a.mine&&!teleported)touchHUD.release();
        b.step.set(s.x,s.ground,s.z);b.startYaw=s.angle;b.follow=true;s.riding=riding;
        s.x=q.X;s.z=q.Z;s.angle=q.Angle;s.ground=floorAt(s.x,s.z,q.Deck);a.steps=a.water=0;
      }
      if(rail){
        if(!s.rail){
          b.along=rail.Along;b.side=rail.Seat?Math.sign(rail.Side)*.22:rail.Side;
          b.railHeading=car.heading;b.sit=rail.Seat?1:0;b.follow=false;
          if(a.mine){
            const yaw=q.Angle+PI;
            goal.a=pose.a+Math.atan2(sin(yaw-pose.a),cos(yaw-pose.a));goal.e=.18;
          }
        }
        if(rail.Seat){
          b.bench=rail.Seat;
          if(a.mine&&!s.rail?.Seat){
            touchHUD.release();
            if(isFirstPerson()){
              const yaw=car.heading+PI-Math.sign(rail.Side)*PI/2;
              goal.a=pose.a+Math.atan2(sin(yaw-pose.a),cos(yaw-pose.a));
            }
          }
        }
      }
      s.rail=rail;
      if(vehicle){b.vehicle=vehicle;b.seat=seat;}
      s.vehicle=vehicle;s.seat=seat;s.deck=q.Deck||0;
      Object.assign(s,{borrowed:w.Umbrella===q.ID,can:q.Can,basket:q.Basket,paid:q.Paid,reach:q.Reach,lock:q.Lock,
        weapon:q.Weapon||'',attack:q.Attack||0,hit:q.Hit||0,downUntil:q.DownUntil||0,guardUntil:q.GuardUntil||0});
      if(a.bubble.textContent!==(q.Chat||'')){
        a.bubble.textContent=q.Chat||'';a.bubble.hidden=!q.Chat;
      }
    }
    updateGunEffects(w.Sounds,0,actors);
    for(const e of w.Sounds||[])if(!document.hidden)foley.play(e.Kind,e.X,e.Z,e.Y,e.Angle,e.Pitch,e.Voice);
    rackUmbrella.visible=!w.Umbrella;
    p.open=w.Open;p.ready=w.Ready;p.vend=w.Vend;p.bell=0;p.till=w.Till;
    soda.visible=p.ready||p.vend>0&&p.vend<.22;soda.position.y=.002+.182*min(1,p.vend/.22)**2;
    checkout.visible=p.till>0;
    if(first){p.door=w.Door;gameLoading.frame();}
  }
  function resetLobby(msg,keepConnection=false){
    finishRetry();account=resumeKey=serverVersion='';
    resetLink();
    gameLoading.cancel();
    endAttack();
    desktopLook.release();
    clearTimeout(timeout);
    if(!keepConnection){const old=socket;socket=null;old?.close()}
    for(const [id,a]of actors)remove(id,a);
    killBoard([]);
    me=0;world=null;safeZoneBorder.active(false);business.reset();syncPersonalFleet(null);playerPoseTime=null;updateHorde(null);wounds.clear();gameHelp.leave();settingsHud.leave();touchHUD.setSprintLocked(false);clearCommands();chat.hidden=true;notice.hidden=respawn.hidden=true;
    if(changelog.open)changelog.close();
    clearChatHistory();
    lobby.reset(msg,!!pendingReload);composing=false;
    Object.assign(p,{x:entryX,z:4.18,angle:.35,walk:0,ground:0,floor:0,deck:0,inside:false,awning:false,reach:0,riding:false,weapon:'',attack:0,hit:0,can:false,basket:false,borrowed:false,speed:0,open:false,door:0,vend:0,ready:false,bell:0,till:0});
    p.downUntil=p.guardUntil=p.crouch=p.jumpY=p.landing=p.run=0;syncWeapons();drawProjectiles();
    p.seat=-1;p.vehicle=null;p.rail=null;Object.assign(ride,{heading:-.94,blend:0,bank:0,speed:0,steer:0,phase:.43,spin:0,vehicle:null});
    coastLine.receive(null);
    for(const m of bikes){Object.assign(m,m.home);positionBike(1,false,m,m);m.bellTongue.position.x=0;}
    for(const m of motorPool.all){Object.assign(m,m.home);motorPool.place(m,0);}
    rigFor(1);shoeShade.visible=rackUmbrella.visible=true;soda.visible=checkout.visible=bikeLight.visible=false;
    doorPosition();overview=false;indoorBlend=0;pose=home();goal=home();dirty=true;
    document.body.classList.remove('city-overview');
  }
  function finishRetry(){
    if(!retry)return;
    clearTimeout(retry.timer);retry=null;reconnect.close();
  }
  function cancelRetry(){
    if(!retry)return;
    send({type:'leave'});resetLobby('');
  }
  reconnect.oncancel=e=>{e.preventDefault();cancelRetry()};
  reconnect.querySelector('button').onclick=cancelRetry;
  function recover(){
    const command=lobby.relogin(account);
    if(!command){resetLobby('请重新登录以继续游戏');return}
    retryStatus.textContent='正在读取角色存档…';
    connect(command);
  }
  async function serverHealth(){
    const controller=new AbortController(),limit=setTimeout(()=>controller.abort(),4000);
    try{
      const res=await fetch('/healthz',{signal:controller.signal,cache:'no-store'});
      if(res.ok)return await res.json();
    }catch{}finally{clearTimeout(limit)}
  }
  function reloadGame(){
    const url=new URL(location.href);url.searchParams.set('reload',Date.now());
    location.replace(url.href);
  }
  function retryGame(){
    clearTimeout(timeout);const old=socket;socket=null;old?.close();
    if(!retry){
      retry={attempt:0,timer:0};
      gameLoading.cancel();resetLink();desktopLook.release();clearCommands();business.reset();safeZoneBorder.active(false);dirty=true;
      chat.hidden=true;composing=false;clearChatHistory();notice.hidden=true;
      reconnect.showModal();
    }
    const pending=retry,attempt=++pending.attempt;
    retryStatus.textContent=attempt===1?'连接中断，正在重连…':`正在重连 · 第 ${attempt} 次`;
    clearTimeout(pending.timer);
    pending.timer=setTimeout(async()=>{
      const health=await serverHealth();
      if(retry!==pending)return;
      if(health?.status!=='ok'){retryGame();return}
      if(serverVersion&&health.version&&health.version!==serverVersion){
        // A new deployment needs its matching bundle. Only carry a one-use
        // account hint across the reload, never a password or session key.
        try{sessionStorage.setItem(upgradeKey,JSON.stringify({account,at:Date.now()}))}catch{}
        reloadGame();return;
      }
      if(resumeKey)connect({type:'resume',username:account,resume:resumeKey});
      else recover();
    },Math.min(5000,600*2**Math.min(attempt-1,4)));
  }
  function ready(){
    lobby.ready();
    let hint;
    try{hint=JSON.parse(sessionStorage.getItem(upgradeKey));sessionStorage.removeItem(upgradeKey)}catch{}
    if(hint?.account&&Date.now()-hint.at<120000&&lobby.relogin(hint.account)){
      account=hint.account;retryGame();
    }
  }
  function refreshAfterDisconnect(message){
    if(retry||me){retryGame();return}
    if(pendingReload)return;
    const pending={timer:0};pendingReload=pending;
    resetLobby(message);
    async function refresh(){
      const health=await serverHealth();
      if(pendingReload!==pending)return;
      if(health?.status!=='ok'){
        lobby.message('连接已断开，等待服务器恢复后自动刷新…');
        pending.timer=setTimeout(refresh,1500);
        return;
      }
      reloadGame();
    }
    pending.timer=setTimeout(refresh,900);
  }
  function lobbyRequest(command){
    if(pendingReload||world||retry)return;
    if(command.type!=='login'){
      if(socket?.readyState!==1){resetLobby('连接已断开，请重新登录');return;}
      clearTimeout(timeout);
      timeout=setTimeout(()=>refreshAfterDisconnect('连接超时，正在刷新页面…'),14000);
      if(command.type==='join'){foley.enable();gameLoading.join();gameLoading.connected()}
      send(command);return;
    }
    connect(command);
  }
  function connect(command){
    const resuming=command.type==='resume';
    clearTimeout(timeout);
    timeout=setTimeout(()=>refreshAfterDisconnect('连接超时，正在刷新页面…'),retry?7000:14000);
    const ws=socket=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/ws');
    let authenticated=false,restoredAccount=null;
    ws.onopen=()=>{if(ws===socket)send(command);command=null};
    ws.onmessage=e=>{
      if(socket!==ws)return;const data=JSON.parse(e.data);
      if(data.Pong!==undefined){
        if(sentAt&&data.Pong===probe){rttMs=performance.now()-sentAt;sentAt=0;}
        return;
      }
      if(data.Error){
        if(retry&&!authenticated){
          socket=null;ws.close();clearTimeout(timeout);
          if(resuming){resumeKey='';recover()}
          else resetLobby(data.Error);
        }else if(retry&&restoredAccount){
          // A nickname may have been taken while the server was offline.
          resetLobby('',true);account=restoredAccount.Username;
          lobby.showAccount(restoredAccount,false);lobby.error(data.Error);restoredAccount=null;
        }else if(!me){
          clearTimeout(timeout);gameLoading.cancel();
          if(!authenticated){socket=null;ws.close()}
          lobby.error(data.Error);
        }else if(!business.error(data.Error))toast(data.Error);
        return;
      }
      if(data.Account){
        authenticated=true;account=data.Account.Username;
        if(retry){restoredAccount=data.Account;send({type:'join'});return}
        clearTimeout(timeout);lobby.showAccount(data.Account);return;
      }
      if(data.You){
        authenticated=true;restoredAccount=null;
        if(retry){
          for(const [id,a] of actors)remove(id,a);
          world=null;playerPoseTime=null;wounds.clear();updateHorde(null);syncPersonalFleet(null);updateRespawn(0);
          p.rail=p.vehicle=null;p.riding=false;
        }
        me=data.You;resumeKey=data.Resume;serverVersion=data.Version;safeZoneBorder.receive(data.SafeZoneEdges);gameLoading.sync();
      }
      if(data.Inventory)business.receive(data);
      if(data.Players)receive(data);
    };
    ws.onclose=()=>{if(ws===socket)refreshAfterDisconnect(authenticated?'连接中断，正在刷新页面…':'连接失败，正在刷新页面…')};
  }
  addEventListener('pagehide',()=>{
    if(me&&!retry)send({type:'leave'});
    if(pendingReload){clearTimeout(pendingReload.timer);pendingReload=null;resetLobby('');}
    else if(socket||retry)resetLobby('');
  });
  setInterval(()=>{
    if(!world||retry)return;
    const now=performance.now();
    if(now-receipt>12000){refreshAfterDisconnect('连接已超时，正在刷新页面…');return;}
    input();sampleLink(now);
  },150);

  const lerp=(old,to,k)=>old+(to-old)*k;
  const angle=(old,to,k)=>old+Math.atan2(sin(to-old),cos(to-old))*k;
  const fleet=[...bikes,...motorPool.all];
  const personal=new Map();
  function syncPersonalFleet(w){
    const live=new Set();
    function collect(rows,models,base,offset){
      models.length=base;
      for(let i=base-offset;i<(rows?.length||0);i++){
        const q=rows[i],variant=q.Variant||0,key=q.Proprietor+':'+offset+':'+variant;
        live.add(key);
        let m=personal.get(key);
        if(!m){
          m=cloneVehicle(models[variant]);
          Object.assign(m,m.home,{proprietor:q.Proprietor,beamSlot:-1,x:q.X,z:q.Z,heading:q.Angle,ground:q.Ground||0,alt:q.Alt||0});
          personal.set(key,m);targets.push(m);fleet.push(m);
        }
        m.index=i+offset;models.push(m);
      }
    }
    collect(w?.Bikes,bikes,4,0);collect(w?.Fleet,motorPool.all,district.fleet.length,1);
    for(const [key,m] of personal)if(!live.has(key)){
      (m.body||m.cycleFrame).removeFromParent();m.shade?.removeFromParent();
      for(const list of [targets,fleet])list.splice(list.indexOf(m),1);
      personal.delete(key);
    }
  }
  function vehicles(w,dt,k){
    for(const m of fleet){
      const src=m===tour?w.Cart:m.spec?w.Fleet[m.index-1]:w.Bikes[m.index];
      m.x=lerp(m.x,src.X,k);m.z=lerp(m.z,src.Z,k);m.heading=angle(m.heading,src.Angle,k);
      m.speed=lerp(m.speed,src.Speed,k);m.steer=lerp(m.steer,src.Steer,k);m.spin=lerp(m.spin,src.Spin,k);
      m.deck=src.Deck||0;
      if(m.spec){
        m.airborne=!!src.Alt&&!m.deck;
        m.alt=lerp(m.alt,src.Alt||0,k);
        m.ground=lerp(m.ground,src.Ground||0,k);
        if(!m.airborne&&!m.deck&&abs(m.ground-(src.Ground||0))<.002)m.ground=src.Ground||0;
        if(!m.airborne&&abs(m.alt-(src.Alt||0))<.005)m.alt=src.Alt||0;
        m.lift=src.Lift||0;motorPool.place(m,dt);continue;
      }
      m.phase=lerp(m.phase,src.Phase,k);m.bank=lerp(m.bank,src.Bank,k);
      m.bellTongue.position.x=src.Bell?.022*src.Bell*sin(src.Bell*45):0;
      positionBike(dt,!!m.owner,m,m);
    }
  }
  // Run the server's 600 ms arc on a monotone display clock. Packets only
  // correct drift, so a late grounded snapshot cannot snap the boots down.
  function jumpPose(a,now,dt){
    const j=a.jump,s=a.state;
    if(!j)return;
    const prev=j.age,delta=now-j.end;
    if(!j.first)j.age+=dt+clamp((delta-prev-dt)*.15,-dt*.2,dt*.2);
    j.first=false;
    if(delta-j.age>.3)j.age=delta;
    const age=j.age,u=clamp(.6+age,0,.6);
    const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
    s.jumpY=max(0,u*(4.8-8*u));
    if(age<0){
      s.landing=j.compression*(1-smooth(u/.115));
    }else{
      if(prev<0&&!document.hidden&&age<.2){
        foley.play('land',s.x,s.z);
        if(!s.deck&&!s.floor)kickWater(s.x,s.z);
      }
      // Plant the feet before absorbing the impact, then unwind more slowly.
      s.landing=.39*sin(PI*.5*min(1,age/.085))*(1-smooth((age-.085)/.195));
      if(age>=.28){a.jump=null;s.landing=s.jumpY=0;}
    }
    dirty=true;
  }
  let shotDelta=0;
  function drawShots(){
    if(world)drawProjectiles(world.Shots,shotDelta,world.Tick);
  }
  function updateRespawn(seconds){
    const text=seconds?`已返回便利店 · ${seconds} 秒后复活`:'';
    if(respawn.textContent!==text)respawn.textContent=text;
    respawn.hidden=!seconds;
  }
  function step(t,dt,yaw){
    if(retry)return;
    if(!world){neighborhood.update(t,null,0);animatePlayer(p,t,dt);updateGunEffects(null,dt);foley.update(p,yaw,p.door);return;}
    input();repeatAttack();
    const w=world,k=1-Math.exp(-dt*33),now=w.Tick*.01+clamp((performance.now()-receipt)/1000,0,.08);
    playerPoseTime=advancePlayerPoseTime(playerPoseTime,now,w.Tick*.01,dt);
    neighborhood.update(now,w,me);
    coastLine.update(now,dt);suburbs.update(now);
    updateHorde(w,now,dt);
    p.door=lerp(p.door,w.Door,k);if(abs(p.door-w.Door)<.001)p.door=w.Door;doorPosition();
    vehicles(w,dt,k);
    shotDelta=clamp(now-w.Tick*.01,0,.04);
    if(updateGunEffects(null,dt)||w.Shots?.length)dirty=true;
    for(const a of actors.values()){
      const {q,state:s,b,rig,motion}=a;
      const x=s.x,z=s.z,previous=s.stride;
      s.speed=s.vehicle?.speed||0;
      if(s.riding){
        s.x=lerp(x,q.X,k);s.z=lerp(z,q.Z,k);s.angle=angle(s.angle,q.Angle,k);
        s.walk=lerp(s.walk,q.Walk,k);
        s.stride=lerp(s.stride,motion.stride,k);s.run=lerp(s.run,motion.run,k);s.stepSize=lerp(s.stepSize,motion.stepSize,k);
      }else a.poses.apply(playerPoseTime,s);
      const car=s.vehicle?.spec?s.vehicle:null;
      s.floor=car?(car.alt+(car.deck>0?0:car.ground||0)):floorAt(s.x,s.z,s.deck);
      s.ground=car?s.floor:lerp(s.ground,s.floor,k);
      if(s.rail)coastLine.locate(s,b,dt);
      const crouch=q.Crouching?1:0;
      if(s.crouch!==crouch)dirty=true;
      s.crouch=s.riding||s.downUntil||abs(s.crouch-crouch)<.002?crouch:lerp(s.crouch,crouch,1-Math.exp(-19*dt));
      jumpPose(a,now,dt);
      s.inside=!car&&!s.deck&&insideShop(s.x,s.z);
      s.awning=car?car.spec.model!=='convertible':!s.deck&&s.x> -6.102&&s.x<2.88&&s.z<1.41&&s.z> -5.41;
      const ds=Math.hypot(x-s.x,z-s.z);
      if(!s.riding||s.rail&&!s.rail.Seat)footfall(s,previous);
      else{
        a.steps+=ds;a.water+=ds;
        if(a.steps>=.609&&!car){a.steps%=.609;foley.play('chain',s.x,s.z);}
        if(a.water>=.28){a.water%=.28;if(!s.floor){
          if(!car)kickWater(s.x,s.z);
          else if(s.seat===0&&!car.spec.rotor)for(const side of [-.63,.63]){ridePos.set(side,0,-.88).applyQuaternion(car.body.quaternion).add(car.body.position);kickWater(ridePos.x,ridePos.z);}
        }}
      }
      animatePlayer(s,now,dt,rig);
      const seconds=s.downUntil?max(0,Math.ceil(s.downUntil*.01-now)):0;
      if(seconds!==a.seconds){
        a.seconds=seconds;
        if(seconds)a.tag.dataset.revive=`${seconds} 秒后复活`;
        else delete a.tag.dataset.revive;
      }
      if(a.mine)updateRespawn(seconds);
      b.blend=clamp(b.blend+(s.riding?1:-1)*dt*3.45,0,1);
      if(b.blend>0&&b.vehicle){
        const m=b.vehicle;b.heading=m.heading;b.speed=m.speed;b.phase=m.phase;b.steer=m.steer;
        if(m.id==='rail'){
          const {traveler,shoeShade}=rig;
          shoeShade.visible=false;
          if(s.rail&&b.sit>0)posePassenger(rig,s,b,now);
          if(s.rail){s.x=traveler.position.x;s.z=traveler.position.z;}
          const u=b.blend*b.blend*(3-2*b.blend);
          traveler.position.lerp(b.step,s.rail?1-u:u);traveler.position.y+=.105*sin(PI*u);
        }else if(m.spec)posePassenger(rig,s,b,now);else poseRider(rig,s,b,now,m);
      }else {rig.shoeShade.visible=true;b.vehicle=null;}
      if(s.attack&&!weaponSpecs.get(s.weapon)?.speed)a.effects??=meleeEffects();
      a.effects?.update(s,rig.handItem,now);
      if(ds>.0001||s.stride!==previous||s.walk>.0001||s.reach>0||s.attack||s.downUntil||s.hit&&now-s.hit*.01<.32||b.blend>0&&b.blend<1)dirty=true;
    }
    foley.update(p,yaw,p.door);
  }
  const placed=[],visible=[];
  function labels(){
    if(!world)return;
    placed.length=visible.length=0;
    business.reserve(placed);
    const width=innerWidth,height=innerHeight;
    for(const {tag,rig,state:s,bubble,mine,label} of actors.values()){
      if(mine){
        const eye=isFirstPerson();
        tag.classList.toggle('eye-vital',eye);
        if(eye){
          if(tag.hidden!==(s.hp>=100))tag.hidden=s.hp>=100;
          if(tag.style.transform!=='none')tag.style.transform='none';
          label.tx=null;
          continue;
        }
      }
      anchor.copy(rig.traveler.position);anchor.y+=s.rail?1.82+.16*Number(!!s.rail.Seat):s.vehicle?.spec?(s.vehicle.spec.rotor?2.85:s.vehicle.spec.seatLift?3.15:2.27):s.riding?2.08:(rig.parasol.visible?2.2:1.87)+rig.hips.position.y-.666-.61*s.prone;
      anchor.project(cam);
      const hidden=abs(anchor.z)>1||abs(anchor.x)>1.04||anchor.y< -1.08||anchor.y>1.4;
      if(tag.hidden!==hidden)tag.hidden=hidden;
      if(hidden)continue;
      label.x=(1+anchor.x)*width*.5;label.y=(1-anchor.y)*height*.5;label.talking=!bubble.hidden;
      visible.push(label);
    }
    visible.sort((a,b)=>b.y-a.y);
    // Finish layout reads before changing transforms or hiding crowded tags.
    for(const r of visible){r.w=r.tag.offsetWidth;r.h=r.tag.offsetHeight;}
    for(const label of visible){
      const {tag,x,y,talking,w,h}=label,left=clamp(x-w/2,6,width-w-6);
      let top=clamp(y-h,6,height-h-6);
      for(const r of placed)if(left<r.right+5&&left+w>r.left-5&&top+h>r.top-4&&top<r.bottom+4)top=r.top-h-5;
      if(top<4&&!talking){tag.hidden=true;continue;}
      top=max(4,top);label.left=left;label.top=top;label.right=left+w;label.bottom=top+h;placed.push(label);
      const tx=Math.round(left),ty=Math.round(top);
      if(tx!==label.tx||ty!==label.ty){
        label.tx=tx;label.ty=ty;tag.style.transform=`translate(${tx}px,${ty}px)`;
      }
      if(talking!==label.front){label.front=talking;tag.style.zIndex=talking?'2':'1';}
    }
  }
  return {get live(){return live()},get blocked(){return blocked()},get noUmbrella(){return !!world?.Umbrella&&!p.borrowed},get threshold(){return world?.Threshold},navigation:business.frame,ready,step,drawShots,labels,use,attack,beginAttack,endAttack,weaponAim,drop,jump,input,toast};
})();
