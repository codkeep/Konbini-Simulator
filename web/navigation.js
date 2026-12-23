// Two small bays overlap the large stand. Only the bay where our vehicle
// was delivered counts, not the whole hangar or a different player's slot.
function atDeliveryBay(own,car){
  if(!own.HP||own.Deck||car.Deck||car.Alt)return false;
  const site=district.line.sites.find(s=>s.id==='warehouse');
  return site.bays.some(([x,z,r])=>Math.hypot(car.X-site.x-x,car.Z-site.z-z)<.25&&
    Math.hypot(own.X-site.x-x,own.Z-site.z-z)<=r);
}

// World positions are interaction approaches, not the centres of solid props.
function questDestination(id,titles,world,own,car,last){
  let kind='shop',name=titles[id],key=id,action=id,height=2.15,deck=0,range=.55;
  let [x,z]=district.facilities[id]||[];
  if(id==='taskNpc'){
    kind='talk';z+=.51;height=2.2;
  }else if(id==='warehouse'||id==='weaponShop'||id==='vehicleShop'){
    // These are walkable approaches to the interior counters.
    if(id==='warehouse')kind='stock';
  }else if(id==='recycle'){
    kind='item';key=action=own.Can?'bin':'machine';
    const spot=targets.find(q=>q.id===action);
    x=spot.x;z=spot.z+.52;height=own.Can?1.29:1.96;
    name=own.Can?'分类回收箱':'自动贩卖机';
  }else if(id==='car'&&car){
    x=car.X;z=car.Z;deck=car.Deck||0;height=2.48+(car.Alt||0);
    name='我的载具';kind='car';action=car.Seats?'cart':'bike';
    range=action==='cart'?3.8:1.35;
  }else if(id==='collect'||id==='kill'){
    const item=id==='collect',list=(item?world.Weapons:world.Zombies)||[];
    let best=Infinity,chosen;
    for(let i=0;i<list.length;i++){
      const q=list[i];
      if(!q||q.Deck||!Number.isFinite(q.X)||!Number.isFinite(q.Z))continue;
      // A disguise must not be disclosed by the mission UI.
      if(item?q.Owner:q.HP<=0||!(q.Revealed||world.FullMoon))continue;
      const k=id+':'+(item?i:q.ID);
      const score=Math.hypot(q.X-own.X,q.Z-own.Z)-(last===k?1.65:0);
      if(score<best){best=score;chosen=q;key=k;}
    }
    if(!chosen)return null;
    x=chosen.X;z=chosen.Z;action=item?'weapon':'';kind=item?'item':'patrol';
    name=item?weaponSpecs.get(chosen.ID)?.name||'遗落的武器':'巡逻目标';
    height=item?1.04:2.19;range=item?.89:1.1;
  }else return null;
  return {x,z,deck,key,action,name,kind,height,range,proprietor:kind==='car'?car.Proprietor:undefined};
}

function questApproach(target,player,map){
  if(!player.deck&&!target.deck&&insideShop(target.x,target.z)!==player.inside&&(!player.open||player.door<.52)){
    return {key:'door',kind:target.kind,name:player.inside?'便利店出口':'便利店入口',action:'door',
      x:entryX,z:entryZ+(player.inside?-.72:.72),height:2.13,deck:0,range:.36};
  }
  if(map.clear(target.x,target.z,target.x,target.z))return target;
  // A vehicle, a curbside pickup or an occupied landing can have a solid centre.
  const angle=Math.atan2(player.x-target.x,player.z-target.z);
  for(let d=.25;d<=target.range;d+=.2)for(let i=0;i<16;i++){
    const a=angle+Math.PI/8*(i%2?-(i+1)/2:i/2);
    const x=target.x+d*Math.sin(a),z=target.z+d*Math.cos(a);
    if(map.clear(x,z,x,z))return {...target,x,z};
  }
  return target;
}

// Suggested street corners are not kills and never emit an interaction.
function patrolWaypoint(own,last){
  const [west,east,north,south]=district.roads;
  const corners=[[west+2,south-2],[east-2,south-2],[east-2,north+2],[west+2,north+2]];
  const distance=i=>Math.hypot(own.X-corners[i][0],own.Z-corners[i][1]);
  let i=last?.corner;
  if(i===undefined){i=0;for(let j=1;j<4;j++)if(distance(j)<distance(i))i=j;}
  if(distance(i)<1.85)i=(i+1)%4;
  const [x,z]=corners[i];
  return {x,z,deck:0,corner:i,key:'patrol:'+i,kind:'patrol',name:'巡逻路口',height:1.77,action:'',range:1};
}

function questTrail(map){
  let points=[],key='',next=0,sx=0,sz=0,tx=0,tz=0;
  function update(t,x,z,to){
    if(key!==to.key){key=to.key;next=0;points=[];}
    if(t>=next){
      let blocked=points.length<2;
      for(let i=1;i<points.length&&!blocked;i++){
        const a=points[i-1],b=points[i];
        blocked=!map.clear(a.x,a.z,b.x,b.z,i===1?radius:.32);
      }
      if(blocked||Math.hypot(sx-x,sz-z)>1.2||Math.hypot(tx-to.x,tz-to.z)>.56){
        sx=x;sz=z;tx=to.x;tz=to.z;points=map.path(x,z,tx,tz);
      }
      next=t+(points.length?.14:.65);
    }
    if(!points.length)return 0;
    while(points.length>2&&map.clear(x,z,points[2].x,points[2].z))points.splice(1,1);
    const b=points[1];
    if(!map.clear(x,z,b.x,b.z,radius)){points=[];return 0;}
    points[0].x=x;points[0].z=z;points[0].s=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];b.s=a.s+Math.hypot(b.x-a.x,b.z-a.z);
    }
    return points[points.length-1].s;
  }
  function sample(distance,out){
    let i=1;
    while(i<points.length-1&&distance>points[i].s)i++;
    const a=points[i-1],b=points[i],k=clamp((distance-a.s)/Math.max(.001,b.s-a.s),0,1);
    out.x=a.x+(b.x-a.x)*k;out.z=a.z+(b.z-a.z)*k;
  }
  return {update,sample,reset(){points=[];key='';next=0}};
}

function questNavigation(titles){
  const map=townNavigationMap(),trail=questTrail(map),fx=questEffects(map,trail);
  const $=id=>document.getElementById(id),pin=$('waypoint'),caption=$('way-name'),meters=$('way-distance');
  const wallet=$('wallet'),taskName=$('quest-name'),progress=$('quest-progress'),sub=$('quest-step');
  const finish=$('quest-finish'),mark=v(),screenPos=v();
  const bounds={},help=$('game-help');
  let helpBox=null;
  new ResizeObserver(()=>{helpBox=help.offsetWidth?help.getBoundingClientRect():null}).observe(help);
  let target=null,approach=null,stamp=0,fade=0,visibility=1,finishAt=0,celebration=null,tracked='';
  let occluded=false,edge=false;
  const text=(el,s)=>{if(el.textContent!==s)el.textContent=s};
  function sync(guide,task,world,own,car){
    const prev=target;
    target=guide?questDestination(guide,titles,world,own,car,prev?.key):null;
    if(!target&&guide==='kill')target=patrolWaypoint(own,prev);
    if(prev&&!target)clearRoute();
    const active=task.Kind&&!task.Completed,returning=active&&task.Goal===task.Progress;
    text(taskName,active?task.Title:guide==='car'?'我的载具':titles[guide]||titles.map);
    text(progress,active?task.Progress+' / '+task.Goal:'');
    let step=target?.name;
    if(returning&&(!guide||guide==='taskNpc'))step='回店领奖';
    else if(!guide)step=active?'委托进行中':'选择目的地';
    else if(!active&&guide==='taskNpc')step='便利店委托';
    else if(!target)step=guide==='collect'?'寻找掉落物':'等待载具交付';
    text(sub,step===taskName.textContent?'街区导览':step);
    wallet.classList.toggle('returning',!!returning);
    if(tracked!==guide){tracked=guide;stamp=0;}
  }
  function complete(task){
    const claimed=task.Completed;
    const from=approach&&Math.hypot(p.x-approach.x,p.z-approach.z)<4?approach:p;
    celebration={x:from.x,z:from.z,deck:from.deck,claimed,title:task.Title,reward:task.Reward};finishAt=0;
  }
  function project(to,d,dt,occluded){
    const w=innerWidth,h=innerHeight,compact=w<640||h<520;
    screenPos.copy(mark).applyMatrix4(cam.matrixWorldInverse);
    const behind=screenPos.z>=-cam.near;
    let dx=screenPos.x,dy=-screenPos.y;
    if(behind){dy=Math.max(.01,screenPos.z);}
    else{
      screenPos.applyMatrix4(cam.projectionMatrix);
      dx=screenPos.x*w*.5;dy=-screenPos.y*h*.5;
    }
    const side=compact?41:53,top=min(h*.33,compact?(h<520?109:187):114),bottom=min(h*.29,compact?174:122);
    // Hysteresis applies to the viewport, not the larger HUD-safe inset.
    const pad=edge?36:15;
    edge=behind||abs(dx)>w/2-pad||abs(dy)>h/2-pad;
    const a=Math.atan2(dx,-dy);
    if(edge){
      const k=min((w/2-side)/max(.001,abs(dx)),(h/2-(dy>0?bottom:top))/max(.001,abs(dy)));
      dx*=k;dy*=k;
      pin.style.setProperty('--bearing',a+'rad');
    }else{
      dx=clamp(dx,side-w/2,w/2-side);
      dy=clamp(dy,top-h/2,h/2-bottom);
    }
    if(helpBox&&w>540&&dx+w*.5>helpBox.left-78&&dy+h*.5>helpBox.top-54&&dy+h*.5<helpBox.bottom+54){
      dx=helpBox.left-w*.5-78;
    }
    if(!edge&&!overview){
      const nearHead=(1-T.MathUtils.smoothstep(abs(dx),48,118))*(1-T.MathUtils.smoothstep(abs(dy),h*.18,h*.31));
      dy+=(max(top-h/2,-min(162,h*.245))-dy)*nearHead;
    }
    const scale=(compact?.9:1)*clamp(1.14-cam.position.distanceTo(mark)*.014,.79,1.05);
    const dim=occluded&&!edge&&!overview;
    visibility+=((dim?.53:1)-visibility)*(1-Math.exp(-dt*8));
    pin.classList.toggle('edge',edge);pin.classList.toggle('veiled',dim);
    const condensed=edge||overview||abs(dx)>w*.5-82,low=edge||dy+h*.5<(compact?145:109);
    pin.classList.toggle('condensed',condensed);
    pin.classList.toggle('low-caption',low);
    if(pin.dataset.kind!==to.kind)pin.dataset.kind=to.kind;
    text(caption,to.name);text(meters,(d<10?d.toFixed(1):Math.round(d))+' m');
    pin.style.transform=`translate3d(${w*.5+dx}px,${h*.5+dy}px,0) scale(${scale})`;
    pin.style.opacity=fade*visibility;pin.hidden=false;
    const halfWidth=(condensed?35:79)*scale;
    bounds.left=w*.5+dx-halfWidth;bounds.right=w*.5+dx+halfWidth;
    bounds.top=h*.5+dy-(low?28:52)*scale;bounds.bottom=h*.5+dy+(low?54:30)*scale;
  }
  function hideRoute(){pin.hidden=true;fx.hide();delete hint.dataset.quest;}
  function clearRoute(){
    hideRoute();fx.reset();trail.reset();target=approach=null;fade=stamp=0;edge=false;
  }
  function frame(t,dt,nearby){
    if(wallet.hidden||netGame.blocked){hideRoute();finish.hidden=true;return;}
    fx.hide();
    if(celebration){
      if(!finishAt)finishAt=t;
      const age=t-finishAt,c=celebration;
      if(age<2.35){
        finish.hidden=false;
        text(finish.querySelector('strong'),c.claimed?'委托完成':'目标达成');
        text(finish.querySelector('span'),c.title+(c.claimed?'  ·  +'+c.reward+' 金币':'  ·  回店领奖'));
        if(age<1.15){pin.hidden=true;delete hint.dataset.quest;fx.finish(c,age);return;}
      }else {celebration=null;finish.hidden=true;}
    }
    if(!target)return;
    const check=t>=stamp||!approach||approach.kind!==target.kind;
    if(check){refreshNavigationMap(map);stamp=t+.11;}
    const to=questApproach(target,p,map);
    if(approach?.key!==to.key){
      approach={...to};trail.reset();fx.reset();fade=0;stamp=0;edge=false;
    }else{
      const k=1-Math.exp(-dt*18);
      approach.x+=(to.x-approach.x)*k;approach.z+=(to.z-approach.z)*k;
      approach.height=to.height;approach.deck=to.deck;
    }
    fade+=(1-fade)*(1-Math.exp(-dt*9));
    const {x,z,height,deck}=approach,d=Math.hypot(x-p.x,z-p.z);
    const interact=nearby&&nearby.id===to.action&&!p.riding&&Math.hypot(nearby.x-x,nearby.z-z)<max(1.2,to.range+.1)&&
      (to.kind!=='car'||nearby.proprietor&&nearby.proprietor===to.proprietor);
    hint.toggleAttribute('data-quest',!!interact);
    if(to.key==='taskNpc')mark.set(npcX,2.43,npcZ);
    else mark.set(x,floorAt(x,z,deck)+height,z);
    if(check)occluded=!map.clear(cam.position.x,cam.position.z,mark.x,mark.z,.015,cam.position.y,mark.y);
    if(!interact||d>2)project(approach,d,dt,occluded);else pin.hidden=true;
    const ground=!overview&&!p.riding&&!p.deck&&!deck;
    if(!ground||d>=42){trail.reset();return;}
    const length=interact?0:trail.update(t,p.x,p.z,to);
    fx.draw(t,dt,approach,d,length,fade);
  }
  function reset(){
    clearRoute();finish.hidden=true;finishAt=0;tracked='';celebration=null;
  }
  function reserve(list){
    if(!pin.hidden)list.push(bounds);
    if(!finish.hidden)list.push(finish.getBoundingClientRect(),wallet.getBoundingClientRect());
  }
  return {sync,complete,frame,reset,reserve};
}
