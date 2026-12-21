const hint=document.querySelector('#interaction'),pin=document.querySelector('#target-pin');
const titleText=hint.querySelector('strong'),detailText=hint.querySelector('[role=status] span');
const useButton=hint.querySelector('button'),verbText=useButton.querySelector('span');
const driveMoveText=hint.querySelector('.drive-move-label'),driveHornText=hint.querySelector('.drive-horn span');
hint.querySelector('img').src=badge.image.toDataURL();

function describe(target){
  const {id,name,owner,seats,spec,speed,alt,airborne,deck}=target;
  if(id==='rail'||id==='railLink')return coastLine.describe(target);
  if(district.targets[id])return neighborhood.describe(id);
  switch(id){
    case 'door':
      if(p.open&&(inThreshold()||netGame?.threshold))return ['玻璃自动门','门口有人，暂时无法关门','关门',true];
      return ['玻璃自动门',p.open?'门已敞开，雨声透进店里':'月见便利店 · 24 小时营业',p.open?'关门':'开门'];
    case 'umbrella':
      if(netGame?.noUmbrella)return ['共享雨伞架','红伞已经借出','已借出',true];
      return ['共享雨伞架',p.borrowed?'红伞上还挂着雨珠':'架上有一把可借的红伞',p.borrowed?'还伞':'借伞'];
    case 'machine':
      if(p.vend>0)return ['自动贩卖机','汽水正滚向取货口','出货中',true];
      if(p.ready)return ['自动贩卖机','取货口有一罐冰汽水','取出'];
      return ['自动贩卖机',p.can?'刚买的月见汽水还冰着':'冰镇月见汽水有货','投币'];
    case 'weapon':
      if(owner)return [name,'这件武器已被其他玩家拿走','暂不可用',true];
      return [name,spec.description,p.weapon?'换装':'拾取',!!p.attack];
    case 'bike':
      if(!p.riding&&owner)return [name,'有人正在骑行','使用中',true];
      if(!p.riding)return [name,'车篮上挂着一盏小灯','骑车'];
      return [name,ride.blocked?'这里没有落脚的空地':p.speed<-.05?'正在倒车':abs(p.speed)>.05?'骑行中 · '+(abs(p.speed)*3.6).toFixed(0)+' km/h':'已停稳，前灯亮着','下车'];
    case 'cart':{
      const n=seats.filter(Boolean).length,title=spec.name+' · '+n+'/'+seats.length,moving=abs(speed)>.08;
      if(p.riding){
        if(spec.rotor){
          if(!airborne)return [title,deck?'楼顶停机坪 · 已停稳':'地面 · 已停稳','下机'];
          return [title,`${p.seat?'乘客':'驾驶席'} · ${alt.toFixed(1)} m · ${(abs(speed)*3.6).toFixed(0)} km/h`,'飞行中',true];
        }
        if(p.seat===0)return [title,moving?(speed<0?'倒车':'驾驶')+' · '+(abs(speed)*3.6).toFixed(0)+' km/h':'驾驶席 · 已停稳','下车'];
        return [title,'乘客 '+p.seat+(moving?' · 等待停车':seats[0]?' · 已停稳':' · 等待司机'),'下车',moving];
      }
      if(n===seats.length)return [title,'座位都有人了','满座',true];
      if(spec.rotor)return [title,deck?'楼顶停机坪 · 已停稳':'已停稳','登机'];
      if(moving)return [title,'等待车辆停稳','乘坐',true];
      return [title,seats[0]?'还有 '+(seats.length-n)+' 个空座':'驾驶席空着',seats[0]?'乘坐':'驾驶'];
    }
    case 'bin':
      return ['分类回收箱',p.can?'蓝色投口回收汽水罐':'左边收瓶罐，右边收塑料瓶',p.can?'回收':'轻敲'];
    case 'rack':
      return ['食品货架',p.basket?'手里拿着一份手卷饭团':'手卷饭团 · 每份 128 日元',p.basket?'放回':'拿取'];
    case 'till':
      if(p.basket)return ['收银台','手卷饭团 · 共 128 日元','结账'];
      if(p.till>0)return ['收银台',p.paid?'已结账 · 128 日元':'手卷饭团 · 128 日元','查价'];
      return ['收银台','今日特价 · 手卷饭团','查价'];
    case 'taskNpc': return ['店员 · 美香','便利店委托与金币奖励','对话'];
    case 'weaponShop': return ['赤羽武器店','武器买卖 · 半价回收','交易'];
    case 'vehicleShop': return ['海风车行','单车、汽车与飞行器','选购'];
    case 'warehouse': return ['月见仓库','存取武器与私人载具','打开'];
  }
}

// Mark the object, not the moving character. The caption stays still while the camera turns.
const hotspots={
  door:[[entryX,2.56,.52],[entryX+.93,2.29,.53],[entryX-.93,2.29,.53]],
  umbrella:[[-2.56,1.32,.89],[-3.06,1.31,.86]],
  machine:[[-4.73,1.95,1.36],[-5.48,1.95,1.36]],
  bin:[[-4.22,1.14,.83],[-3.54,1.14,.83]],
  bike:[[0,0,0],[0,0,0]],
  cart:[[0,0,0],[0,0,0]],
  rail:[[0,0,0]],railLink:[[0,0,0]],
  till:[[-1.03,1.38,-2.86],[-1.93,1.32,-2.76]],
  weapon:[[0,0,0]]
};
for(const [id,[x,z,,y]] of Object.entries(district.targets))hotspots[id]=[[x,y,z],[x+.29,y,z]];
for(const [id,[x,z]] of Object.entries(facilitySpots))hotspots[id]=[[x,2.25,z],[x-.35,1.65,z]];
hotspots.taskNpc=[[npcX,2.39,npcZ],[npcX,1.84,npcZ]];
const meter=document.createElement('div');meter.id='timing';meter.hidden=true;detailText.after(meter);
for(const rack of racks){
  rack.pins=[-.36,.36,0].map(s=>[rack.x+s*rack.width*cos(rack.rot),rack.bounds.max.y+.06,rack.z-s*rack.width*sin(rack.rot)]);
}
const screenPoint=v(),headPoint=v(),footPoint=v();
function markTarget({id,rack,cycleFrame,body,root,x,z,seat,action}){
  if(p.rail&&(seat||action==='exit'&&!useButton.disabled)){
    const car=p.vehicle,loc=seat?car.spec.seats[seat]:[-1.24,Math.sign(p.rail.Along+car.index*9)*2.87];
    screenPoint.set(loc[0],seat?.83:1.32,loc[1]).applyQuaternion(car.body.quaternion).add(car.body.position).toArray(hotspots.rail[0]);
  }else if(p.riding)return false;
  else if(id==='rail'||id==='railLink')hotspots[id][0]=[x,2.32,z];
  if(id==='weapon'&&root){
    root.updateMatrixWorld();
    screenPoint.set(0,.28,0).applyMatrix4(root.matrixWorld).toArray(hotspots.weapon[0]);
  }
  if(id==='cart')for(const [i,z] of [1.19,-1.19].entries())screenPoint.set(0,2.33,z).applyQuaternion(body.quaternion).add(body.position).toArray(hotspots.cart[i]);
  if(id==='bike'){
    for(const [i,offset] of [.64,-.27].entries()){
      screenPoint.set(offset,i?1:1.15,0).applyQuaternion(cycleFrame.quaternion).add(cycleFrame.position).toArray(hotspots.bike[i]);
    }
  }
  if((id==='door'&&!fronts.visible)||(rack&&rack.opacity<.9))return false;
  headPoint.set(p.x,p.ground+1.73,p.z).project(cam);
  footPoint.set(p.x,p.ground,p.z).project(cam);
  const headX=(1+headPoint.x)*innerWidth*.5,headY=(1-headPoint.y)*innerHeight*.5;
  const scale=innerHeight/(2*Math.tan(cam.fov*PI/360)*cam.position.distanceTo(traveler.position));
  for(const spot of rack?rack.pins:hotspots[id]){
    screenPoint.set(...spot).project(cam);
    const x=(1+screenPoint.x)*innerWidth*.5,y=(1-screenPoint.y)*innerHeight*.5;
    if(abs(screenPoint.z)>1||x<13||x>innerWidth-13||y<13||y>innerHeight-15)continue;
    if(abs(x-headX)<scale*.36+10&&y>headY-12&&y<(1-footPoint.y)*innerHeight*.5+10)continue;
    if(abs(x-innerWidth*.5)<182&&y>innerHeight*.944-80)continue;
    pin.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;
    return true;
  }
  return false;
}

function updatePrompt(target){
  if(!target){
    if(!hint.hidden){hint.hidden=pin.hidden=true;delete hint.dataset.target;}
    return;
  }
  const [name,detail,verb,disabled=false]=describe(target);
  meter.hidden=disabled||!['claw','hoop'].includes(target.id);
  if(!meter.hidden)meter.style.setProperty('--cursor',(50+neighborhood.marker*50)+'%');
  if(hint.dataset.target!==target.id)hint.dataset.target=target.id;
  let driveMode;
  if(p.riding&&target.id==='bike')driveMode='bike';
  if(p.riding&&target.id==='cart'&&p.seat===0)driveMode=target.spec.rotor?'flight':'car';
  if(hint.dataset.drive!==driveMode){
    if(driveMode){
      driveMoveText.textContent=driveMode==='flight'?'飞行／转向':driveMode==='bike'?'骑行／转向':'油门／转向';
      driveHornText.textContent=driveMode==='bike'?'车铃':'鸣笛';
      hint.dataset.drive=driveMode;
    }else delete hint.dataset.drive;
  }
  if(titleText.textContent!==name)titleText.textContent=name;
  if(detailText.textContent!==detail)detailText.textContent=detail;
  if(verbText.textContent!==verb)verbText.textContent=verb;
  if(useButton.disabled!==disabled)useButton.disabled=disabled;
  useButton.classList.toggle('pressed',p.lock>.064);
  if(hint.hidden)hint.hidden=false;
  const visible=markTarget(target);
  if(pin.hidden===visible)pin.hidden=!visible;
}
useButton.addEventListener('click',()=>{
  if(overview||hint.hidden||proximity()?.id!==hint.dataset.target)return;
  foley.enable();interact();canvas.focus({preventScroll:true});
});
