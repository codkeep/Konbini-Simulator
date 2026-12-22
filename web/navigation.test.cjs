const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const T=require('three');
const district={...require('./district.json'),line:require('./line.json')};
for(const {id,approach} of district.line.sites)district.facilities[id]=approach;
const source=file=>readFileSync(join(__dirname,file+'.js'),'utf8');
const entryX=-1.315,entryZ=.508;
// Run the actual collision construction without starting WebGL or the network.
const play=source('play');
const scene={T,district,cube:new T.BoxGeometry(),entryX,entryZ,npcX:-1.45,npcZ:-3.78,radius:.237,
  worldGeometry:new T.Group(),clamp:T.MathUtils.clamp,weaponSpecs:new Map(),
  racks:[...[-2.97,-1.5].flatMap(z=>[[-3.81,z,1.78],[.28,z,1.68]]),[2.139,-2.37,2.89,-Math.PI/2],[-3.48,-.28,1.72],[.86,-.2,1.47]]
    .map(([x,z,width,rot=0])=>({x,z,width,rot})),
  targets:[{id:'machine',x:-5.07,z:1.33},{id:'bin',x:-3.886,z:1.021}]};
const {navigationMap,townNavigationMap,questTrail,questDestination,questApproach,patrolWaypoint,insideShop}=runInNewContext([
  play.slice(play.indexOf('function obstacle('),play.indexOf('const collisionTree=')),
  play.slice(play.indexOf('function insideShop('),play.indexOf('function proximity(')),
  source('nav-route'),source('navigation'),
  '({navigationMap,townNavigationMap,questTrail,questDestination,questApproach,patrolWaypoint,insideShop})'
].join('\n'),scene);

function checked(map,x,z,to){
  const points=map.path(x,z,to.x,to.z);
  assert.ok(points.length>=2,`no route from ${x},${z} to ${to.key}`);
  assert.equal(points.at(-1).x,to.x);assert.equal(points.at(-1).z,to.z);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];assert.ok(map.clear(a.x,a.z,b.x,b.z,scene.radius));
  }
  return points;
}

test('thin rotated walls, narrow gaps, occlusion height and an impossible destination',()=>{
  const map=navigationMap(20);
  map.index(0,0,8,.04,Math.PI/4,1.7);
  assert.equal(map.clear(0,-3,0,3),false);
  assert.equal(map.clear(0,-3,0,3,.01,2,2),true);
  assert.ok(checked(map,0,-3,{x:0,z:3}).length>2);
  assert.equal(map.path(0,-3,0,0).length,0);
  assert.equal(map.path(0,-3,21,0).length,0);
  map.index(-2,-6,3.6,.08);map.index(2,-6,3.6,.08);
  assert.equal(map.clear(0,-7,0,-5),false);
});

test('a closed door becomes the waypoint from either side; the open route reaches the counter',()=>{
  const map=townNavigationMap(),npc=questDestination('taskNpc',{}),start={x:entryX,z:4.18,inside:false};
  map.index(entryX,entryZ,1.98,.114,0,2.47,true);
  const door=questApproach(npc,start,map);
  assert.equal(door.action,'door');assert.ok(door.z>entryZ);
  checked(map,start.x,start.z,door);
  const shop=questDestination('weaponShop',{});
  assert.ok(questApproach(shop,{inside:true},map).z<entryZ);
  map.resetMoving();
  const open=questApproach(npc,{...start,open:true,door:1},map);
  assert.equal(open.action,'taskNpc');checked(map,start.x,start.z,open);
  assert.equal(checked(map,-4,-2.22,open).length,2);
  assert.ok(checked(map,-4,-3.8,open).length>2);
});

test('walking paths reach all three plazas and both recycling stages without crossing the store',()=>{
  const map=townNavigationMap();
  for(const id of ['warehouse','weaponShop','vehicleShop','recycle']){
    const to=questDestination(id,{},null,{Can:false});
    for(const [x,z] of [[entryX,4.18],[entryX,-1.85],[6.5,-7.2]])checked(map,x,z,to);
  }
  const bin=questDestination('recycle',{},null,{Can:true});
  assert.equal(bin.action,'bin');checked(map,-5.07,1.85,bin);
});

test('moving traffic cuts the old segment and the replanned trail stays on the correct side',()=>{
  const map=navigationMap(50),trail=questTrail(map),goal={x:12,z:0,key:'shop'};
  assert.equal(trail.update(1,0,0,goal),12);
  map.index(5,0,2,4,.35,2,true);
  const length=trail.update(1.25,.1,0,goal);assert.ok(length>12);
  const point={};
  for(let s=.1;s<length;s+=.05){trail.sample(s,point);assert.ok(map.clear(point.x,point.z,point.x,point.z,.23));}
  map.resetMoving();assert.equal(trail.update(1.55,2,0,goal),10);
});

test('shopping trips reach every interior counter from the other two',()=>{
  const map=townNavigationMap();
  for(const a of district.line.sites)for(const b of district.line.sites){
    if(a!==b)checked(map,a.approach[0],a.approach[1],questDestination(b.id,{}));
  }
});

test('pickup availability, deck and disguise rules, target hysteresis and no false patrol goal',()=>{
  const own={X:0,Z:0},world={Weapons:[{X:1,Z:0,Owner:6},{X:.3,Z:0,Deck:1},{X:4,Z:0},{X:5,Z:0}],
    Zombies:[{X:1,Z:0,ID:1,HP:90},{X:3,Z:0,ID:2,HP:0,Revealed:true}]};
  const aim=(id,last)=>questDestination(id,{},world,own,null,last);
  assert.equal(aim('collect').x,4);assert.equal(aim('collect','collect:3').x,5);
  world.Weapons[3].Owner=2;assert.equal(aim('collect','collect:3').x,4);
  world.Weapons[2].Owner=1;assert.equal(aim('collect'),null);
  assert.equal(aim('kill'),null);world.FullMoon=true;assert.equal(aim('kill').key,'kill:1');
  world.FullMoon=false;world.Zombies[0].Revealed=true;assert.equal(aim('kill').kind,'patrol');
});

test('patrol suggestions follow a walkable loop and never request an interaction',()=>{
  const map=townNavigationMap(),seen=new Set();
  let from={x:entryX,z:4.18};
  for(let i=0;i<5;i++){
    const to=patrolWaypoint({X:from.x,Z:from.z},from);
    assert.equal(to.action,'');checked(map,from.x,from.z,to);seen.add(to.key);from=to;
  }
  assert.equal(seen.size,4);
});

// Drive inventory replies, snapshots and animation frames independently. Use the
// real Three.js hierarchy: a hidden pin alone doesn't mean the trail is gone.
function guideSession(){
  const nodes={},buttons=new Map(),root=new T.Scene(),cam=new T.PerspectiveCamera(55,1.6,.1,400);
  const element=()=>({dataset:{},style:{setProperty(){}},classList:{toggle(){}},hidden:true,
    querySelector:el,querySelectorAll:()=>[],append(){},replaceChildren(){buttons.clear()},
    showModal(){this.open=true},close(){this.open=false},setAttribute(){},toggleAttribute(){}});
  const el=id=>nodes[id]??=element();
  const own={ID:7,X:entryX,Z:4.18,HP:100},world={Players:[own],Fleet:[],Bikes:[]},p={};
  const api=runInNewContext([source('nav-effects'),source('navigation'),source('economy'),'townServices(()=>{})'].join('\n'),{
    ...scene,scene:root,cam,p,townNavigationMap,refreshNavigationMap(){},insideShop,
    floorAt:()=>0,overview:false,sunPower:{value:1},v:()=>new T.Vector3(),group(parent){const g=new T.Group();parent.add(g);return g},
    sin:Math.sin,cos:Math.cos,PI:Math.PI,min:Math.min,max:Math.max,abs:Math.abs,
    innerWidth:1152,innerHeight:720,matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}},
    netGame:{get blocked(){return el('counter').open}},hint:el('interaction'),addEventListener(){},
    studio:{catalog(){}},canvas:{focus(){}},desktopLook:{release(){}},clearCommands(){},updatePrompt(){},
    document:{getElementById:el,createElement(tag){
      const node=element();
      if(tag==='button')Object.defineProperty(node,'textContent',{set(label){buttons.set(label,node)}});
      return node;
    }}
  });
  function frame(t,nearby){
    p.x=own.X;p.z=own.Z;p.deck=own.Deck;p.inside=insideShop(p.x,p.z);
    cam.position.set(p.x,2,p.z+4);cam.updateMatrixWorld();
    api.tick(world,own.ID);api.frame(t,.08,nearby);
    let arrows=0;root.traverseVisible(m=>{if(m.geometry?.hasAttribute('flow'))arrows+=m.count});
    return {arrows,pin:!el('waypoint').hidden,finish:!el('quest-finish').hidden};
  }
  return {api,own,world,frame,el,click:label=>buttons.get(label).onclick()};
}

const idle={arrows:0,pin:false,finish:false};
test('goal and claim end guidance beyond the celebration, with optional manual return',()=>{
  const {api,frame,el,click}=guideSession();
  const task={Kind:'recycle',Title:'回收',Progress:0,Goal:1,Reward:100,Completed:false};
  const reply=()=>api.receive({Inventory:{Task:{...task},Coins:200}});
  reply();assert.ok(frame(1).arrows>0);
  task.Progress=1;reply();assert.deepEqual(frame(2),{...idle,finish:true});
  assert.deepEqual(frame(3.4),{...idle,finish:true});
  reply();assert.deepEqual(frame(5),idle);assert.equal(el('quest-step').textContent,'回店领奖');
  api.reset();reply();assert.deepEqual(frame(6),idle);
  el('wallet').onclick();click('追踪委托');assert.ok(frame(7).arrows>0);
  task.Completed=true;reply();assert.deepEqual(frame(8),{...idle,finish:true});
  assert.deepEqual(frame(11),idle);assert.equal(el('quest-name').textContent,'街区导览');
  api.reset();reply();assert.deepEqual(frame(12),idle);
  task.Completed=false;task.Kind='kill';task.Progress=0;task.Goal=2;reply();
  assert.ok(frame(13).arrows>0);task.Progress=1;reply();assert.ok(frame(14).arrows>0);
  api.receive({Inventory:{Task:{},Coins:300}});assert.deepEqual(frame(15),idle);
});

test('only the assigned delivery bay ends tracking and walking away does not re-arm it',()=>{
  const site=district.line.sites.find(s=>s.id==='warehouse');
  for(const [i,[x,z,r]] of site.bays.entries()){
    const {api,frame,world,own,el,click}=guideSession();
    const id=i?'motor-1':'bike-0',Inventory={Task:{},Coins:200,Vehicles:[id]};
    const car={Proprietor:own.ID,X:site.x+x,Z:site.z+z,...(i?{Seats:[0,0]}:{Owner:0})};
    [own.X,own.Z]=site.approach;
    api.receive({Inventory,OpenFacility:'warehouse',Catalog:[{ID:id,Shop:'vehicleShop'}]});
    click('取出');api.receive({Inventory,ActiveVehicle:id});el('button').onclick();
    assert.deepEqual(frame(1),idle);assert.equal(el('quest-step').textContent,'等待载具交付');
    (i?world.Fleet:world.Bikes).push(car);assert.ok(frame(2).arrows>0);
    own.X=site.x-x;own.Z=car.Z;
    if(i!==2)assert.equal(frame(3).pin,true);
    own.X=car.X;own.Z=car.Z+r-.1;own.Deck=1;assert.equal(frame(4).pin,true);
    own.Deck=0;assert.deepEqual(frame(5),idle);
    [own.X,own.Z]=site.approach;api.receive({Inventory,ActiveVehicle:id});assert.deepEqual(frame(6),idle);
    el('wallet').onclick();click('指路');assert.ok(frame(7).arrows>0);
    if(i)car.Seats[0]=own.ID;else car.Owner=own.ID;
    assert.deepEqual(frame(8),idle);
    if(i)car.Seats[0]=0;else car.Owner=0;
    assert.deepEqual(frame(9),idle);
    el('wallet').onclick();click('指路');assert.ok(frame(10,{proprietor:99}).arrows>0);
    assert.deepEqual(frame(11,{proprietor:own.ID}),idle);assert.deepEqual(frame(12),idle);
  }
});
