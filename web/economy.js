function townServices(send){
  const $=id=>document.getElementById(id),wallet=$('wallet'),panel=$('counter'),stock=$('stock'),status=panel.querySelector('footer');
  const titles={taskNpc:'店员 · 美香',weaponShop:'赤羽武器店',vehicleShop:'海风车行',warehouse:'月见仓库',map:'街区导览'};
  const navigator=questNavigation(titles);
  const tips={map:'选择目的地后，方向随镜头转动。',taskNpc:'月见便利店 · 委托柜台',weaponShop:'购买后存入仓库，回收价为原价的一半。',vehicleShop:'购买后到月见仓库取车。',warehouse:'在库内发光平台取车，飞行器低空出库后再爬升。'};
  let inv,catalog,active,place='',pending='',confirm='',guide='',car=null,own=null;
  function close(){
    if(!panel.open)return;
    panel.close();place=confirm='';canvas.focus({preventScroll:true});
  }
  function show(id){
    if(!panel.open){panel.showModal();desktopLook.release();clearCommands();updatePrompt(null)}
    place=id;confirm='';stock.scrollTop=0;
    $('counter-title').textContent=titles[id];message(tips[id]);draw();
  }
  function message(text,error=false){status.classList.toggle('error',error);status.textContent=text}
  panel.querySelector('button').onclick=close;
  panel.oncancel=e=>{e.preventDefault();close()};
  wallet.onclick=()=>{if(!netGame.blocked)show('map')};
  addEventListener('keydown',e=>{
    if(!e.repeat&&e.code==='KeyJ'&&!netGame.blocked&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();show('map')}
  });
  function row(title,detail){
    const entry=document.createElement('div'),info=document.createElement('div'),name=document.createElement('b'),sub=document.createElement('small');
    entry.className='stock-row';name.textContent=title;sub.textContent=detail;
    info.append(name,sub);entry.append(info);stock.append(entry);return entry;
  }
  function line(text,tag='p'){
    const el=document.createElement(tag);el.textContent=text;stock.append(el);
  }
  function button(parent,text,fn,style=''){
    const b=document.createElement('button');b.textContent=text;b.disabled=!fn||!!pending;
    b.className=style;b.onclick=fn;parent.append(b);
  }
  function transact(action,item=''){
    if(pending)return;
    pending=action;confirm='';message('正在办理…');
    stock.querySelectorAll('button').forEach(b=>b.disabled=true);
    send({type:'economy',target:place,action,item});
  }
  function route(id){
    const target=id==='car'?car&&[car.X,car.Z]:district.facilities[id];
    return target&&own?Math.ceil(Math.hypot(target[0]-own.X,target[1]-own.Z))+' m':'';
  }
  function jobGuide(){const t=inv.Task;return !t.Completed&&t.Progress<t.Goal?t.Kind:''}
  function navigation(){
    const t=inv.Task;
    if(t.Kind&&!t.Completed){
      line(t.Title+' · '+t.Progress+' / '+t.Goal+' · '+t.Reward+' 金币','h3');
      line(t.Progress===t.Goal?'回便利店找美香领奖。':t.Detail);
      button(stock,'追踪委托',()=>{guide=jobGuide()||'taskNpc';close()});
    }
    for(const id of [...Object.keys(district.facilities),...(car?['car']:[])]){
      const r=row(titles[id]||'我的载具',route(id));
      button(r,id===guide?'追踪中':'指路',()=>{guide=id;close()});
    }
  }
  function dialogue(){
    const t=inv.Task;
    if(!t.Kind||t.Completed){
      line(t.Completed?'辛苦啦！这是你的 '+t.Reward+' 枚金币。还有空再帮个忙吗？':'晚上好！街坊们托我找人帮忙。接个委托吗？办好回来找我领金币。');
      button(stock,'接一份随机委托',()=>transact('accept'),'primary');return;
    }
    const done=t.Progress===t.Goal;
    line(t.Title+'  ·  '+t.Progress+' / '+t.Goal,'h3');
    line(done?'办妥啦？谢谢你，今晚真是帮了大忙！':t.Detail);
    const r=row('报酬  +'+t.Reward+' 金币',done?'已完成':'进行中');
    if(done)button(r,'领取奖励',()=>transact('claim'),'primary');
    else{
      button(r,confirm?'确认放弃':'放弃',()=>{if(confirm)transact('cancel');else{confirm='cancel';draw()}},confirm?'sell':'');
      button(r,'出发',()=>{guide=jobGuide();close()},'primary');
    }
  }
  function products(shop){
    const weapons=shop==='weaponShop',owned=(weapons?inv.Weapons:inv.Vehicles)||[],out=weapons?inv.ActiveWeapon:active;
    const storage=place==='warehouse';
    if(storage){line((weapons?'武器':'载具')+' · '+owned.length,'h3');if(!owned.length)line('暂无'+(weapons?'武器':'载具'))}
    for(const item of catalog){
      const {ID,Price,Name,Shop}=item,have=owned.includes(ID),using=out===ID;
      if(Shop!==shop||storage&&!have)continue;
      const detail=using?(weapons?'已装备':'已出库'):have?'在库':Price+' 金币';
      const r=row(Name,detail);
      if(storage){
        button(r,using?'放回':out?'请先放回':'取出',using||!out?()=>transact(using?'put':'take',ID):null,using?'':'primary');
      }else if(!have){
        button(r,inv.Coins<Price?'金币不足':'购买',inv.Coins<Price?null:()=>transact('buy',ID),'primary');
      }else if(weapons&&!using){
        button(r,(confirm===ID?'确认出售 +':'出售 +')+Math.floor(Price/2),()=>{
          if(confirm===ID)transact('sell',ID);else{confirm=ID;draw()}
        },confirm===ID?'sell':'');
      }else button(r,using&&weapons?'请先入库':'已拥有',null);
    }
  }
  function draw(){
    if(!panel.open)return;
    const scroll=stock.scrollTop;stock.replaceChildren();panel.querySelector('header b').textContent=inv.Coins;
    if(place==='map')navigation();
    else if(place==='taskNpc')dialogue();
    else if(place==='warehouse'){products('weaponShop');products('vehicleShop')}
    else products(place);
    stock.scrollTop=scroll;
  }
  function receive(data){
    const old=inv,previousVehicle=active,action=pending;pending='';
    inv=data.Inventory;active=data.ActiveVehicle;catalog=data.Catalog||catalog;
    if(data.Catalog)studio.catalog(data.Catalog);
    const t=inv.Task,prev=old?.Task;
    if(t.Kind&&prev?.Kind===t.Kind&&!prev.Completed&&
      (t.Completed||prev.Progress<t.Goal&&t.Progress===t.Goal))navigator.complete(t);
    // Only a fresh visit without a job or a vehicle starts at the clerk. A
    // finished objective leaves a reward reminder, not another automatic trip.
    if(!prev)guide=!t.Kind&&!active?'taskNpc':jobGuide();
    else if(prev.Kind!==t.Kind||prev.Progress!==t.Progress||prev.Completed!==t.Completed)guide=jobGuide();
    if(action==='take'&&active&&active!==previousVehicle)guide='car';
    if(action==='buy')guide='warehouse';
    if(guide===data.OpenFacility||guide==='car'&&!active)guide='';
    if(!guide)navigator.sync('',t);
    wallet.querySelector('b').textContent=inv.Coins;
    const drop=$('drop-key');
    drop.title=inv.ActiveWeapon?'收回武器':'丢下武器';drop.setAttribute('aria-label',drop.title);
    drop.querySelector('span').textContent=inv.ActiveWeapon?'收回':'丢下';
    if(data.OpenFacility)show(data.OpenFacility);
    else if(panel.open){
      const diff=inv.Coins-old.Coins;
      if(action)message(({buy:'购买成功，已入库',sell:'武器已出售',take:guide==='car'?'载具已交付，正在指路':'已取出',put:'已放回仓库',claim:'奖励已到账',accept:'委托已接受',cancel:'已放弃委托'})[action]+(diff?' · '+(diff>0?'+':'')+diff+' 金币':''));
      draw();
    }
  }
  function tick(w,id){
    own=w.Players.find(q=>q.ID===id);if(!own||!inv)return;
    car=active&&(w.Fleet.find(q=>q.Proprietor===id)||w.Bikes.find(q=>q.Proprietor===id));
    if(guide==='car'&&car&&(car.Owner===id||car.Seats?.includes(id)||atDeliveryBay(own,car)))guide='';
    const spot=district.facilities[place];
    if(panel.open&&(!own.HP||spot&&Math.hypot(own.X-spot[0],own.Z-spot[1])>spot[2]+.24))close();
    wallet.hidden=!own.HP;
    navigator.sync(guide,inv.Task,w,own,car);
  }
  function frame(t,dt,nearby){
    // The interaction picker also covers long vehicles and re-tracking away from the hangar.
    if(guide==='car'&&car&&nearby?.proprietor===car.Proprietor){
      guide='';navigator.sync('',inv.Task);
    }
    navigator.frame(t,dt,nearby);
  }
  return {receive,tick,frame,reserve:navigator.reserve,get open(){return panel.open},error(text){
    pending='';if(!panel.open)return false;message(text,true);draw();return true;
  },reset(){close();navigator.reset();wallet.hidden=true;pending=guide='';inv=own=car=null}};
}
