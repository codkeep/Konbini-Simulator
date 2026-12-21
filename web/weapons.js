const weaponSpecs=new Map(district.weapons.map(s=>[s.id,s]));
const reticle=document.getElementById('reticle');
function updateReticle(){
  const mayUse=canUseWeapon(p);
  const show=netGame?.live&&!netGame.blocked&&!document.hidden&&!overview&&
    mayUse&&!p.downUntil&&weaponSpecs.get(p.weapon)?.speed>0;
  reticle.toggleAttribute('hidden',!show);
}

// Grip centre is the origin and the striking end is +Z. One baked mesh per tool,
// shared between the pavement, the player's palm and all remote rigs.
function forgeWeapon(kind){
  const brass='#ffbf58',chrome='#e4f5ff',rubber='#23314b',vermilion='#e2503c';
  function turnProfile(points,c){
    const profile=points.map(([z,r])=>new T.Vector2(r,z));
    emit(new T.LatheGeometry(profile,24),0,0,0,1,1,1,c,[PI/2,0,0]);
  }
  const band=(z,r,len,c,n=20)=>cyl(0,0,z,r,len,c,n,r,[PI/2,0,0]);
  if(kind==='bat'){
    turnProfile([[-.166,0],[-.166,.039],[-.154,.052],[-.13,.05],[-.116,.032],
      [.14,.028],[.28,.036],[.49,.057],[.63,.071],[.84,.076],[.893,.072],[.913,.059],[.918,0]],'#e69b49');
    band(-.142,.053,.013,brass);band(.018,.033,.26,'#5a2835');
    for(let i=0;i<9;i++)cyl(0,0,-.09+i*.027,.034,.019,'#973d36',16,.034,[PI/2+.21,0,0]);
    band(.159,.035,.026,rubber);band(.178,.035,.012,brass);
    for(let j=0;j<9;j++){
      const a=j*TAU/9;
      arc([[.32,.04],[.48,.056],[.64,.071],[.81,.075]].map(([z,r],i)=>
        [r*sin(a+.075*sin(j+i)),r*cos(a+.075*sin(j+i)),z]),.0026,j%2?'#c37434':'#ffcc76',8,4);
    }
    band(.59,.071,.017,'#873236');band(.63,.074,.04,'#aa3832');
    band(.662,.074,.012,'#ffe8b0');band(.839,.078,.035,'#aa3832');band(.865,.077,.014,brass);
    for(const side of [-1,1])site(0,side*.075,.748,[side*PI/2,0,.42],()=>{
      ring(0,0,0,.037,.008,'#fff2ca',0,24,PI*1.52);oval(.016,-.018,0,.009,.01,.009,'#fff2ca');
    });
  }else if(kind==='pipe'){
    turnProfile([[-.156,0],[-.156,.039],[-.15,.046],[-.119,.046],[-.11,.038],[.205,.038],
      [.219,.052],[.249,.052],[.26,.042],[.435,.042],[.446,.046],[.493,.046],[.51,.034],
      [.708,.034],[.719,.045],[.758,.045],[.763,.029],[.702,.029],[.702,0]],'#a4bccf');
    band(.032,.04,.312,rubber);band(-.133,.048,.021,'#50eadb');
    for(let i=0;i<8;i++)band(-.095+i*.036,.042,.018,'#37516a');
    for(const z of [.198,.237,.458,.487,.727])band(z,z<.25?.053:.048,.017,z===.237||z===.487?'#4ef2dd':rubber);
    band(.706,.0295,.011,'#10192b');ring(0,0,.757,.037,.008,chrome,0,24);
    for(const s of [-1,1]){
      slat(s*.041,0,.352,.004,.017,.153,chrome);slat(s*.033,0,.607,.004,.012,.175,chrome);
      cyl(0,s*.042,.303,.022,.018,rubber,12);cyl(0,s*.053,.303,.015,.009,brass,12);
    }
  }else if(kind==='bokken'){
    band(-.012,.034,.285,'#402d50');band(-.154,.038,.032,brass);
    for(let i=0;i<9;i++)cyl(0,0,-.124+i*.029,.036,.016,'#a37ac0',12,.036,[PI/2+.31,0,0]);
    band(.137,.047,.039,brass);band(.157,.096,.023,'#3b2a44',12);ring(0,0,.16,.094,.006,brass);
    band(.193,.045,.05,'#ffc469',8);
    const blade=new T.Shape();blade.moveTo(-.036,.21);blade.quadraticCurveTo(-.044,.69,.026,1.005);
    blade.lineTo(.084,1.073);blade.quadraticCurveTo(.026,.605,.035,.21);blade.closePath();
    const g=new T.ExtrudeGeometry(blade,{depth:.03,bevelThickness:.008,bevelSize:.006,bevelSegments:2});
    emit(g,0,.015,0,1,1,1,'#e7a767',[PI/2,0,0]);
    for(const y of [-.024,.024])arc([[.015,y,.238],[.016,y,.55],[.033,y,.8],[.06,y,1.025]],.006,'#a55837',14,5);
  }else if(kind==='mallet'){
    band(.156,.036,.551,'#feb43a');band(.005,.041,.232,rubber);band(-.114,.045,.028,'#fa6843');
    for(let j=0;j<6;j++)band(-.083+j*.036,.043,.016,'#44536c');
    band(.391,.052,.076,rubber);band(.359,.054,.023,brass);
    site(0,0,.512,PI/2,()=>{
      band(0,.112,.235,'#ef7639',12);
      for(const s of [-1,1]){
        band(s*.128,.116,.026,brass);band(s*.18,.122,.094,'#263047');band(s*.227,.112,.019,'#434f64');
        cyl(0,s*.112,0,.043,.009,'#573955',6);cyl(0,s*.119,0,.021,.009,brass,6);
      }
    });
  }else if(kind==='pan'){
    band(0,.038,.247,'#984933');band(.126,.042,.036,brass);
    ring(0,0,-.16,.033,.012,brass,[PI/2,0,0]);
    slat(0,0,.193,.07,.037,.132,rubber);
    site(0,0,.413,[-PI/2,0,0],()=>{
      turnProfile([[-.058,0],[-.058,.153],[-.052,.177],[-.031,.197],[.034,.228],[.04,.219],[-.014,.182],[-.028,.154],[-.028,0]],'#344663');
      ring(0,0,.035,.223,.009,'#bcc9d5');band(-.026,.16,.006,'#202941',32);
      band(-.061,.135,.012,'#b26241',32);ring(0,0,-.068,.108,.006,brass);
      for(const x of [-.04,.04])oval(x,.17,-.016,.014,.014,.012,chrome);
    });
  }else if(kind==='bubble'){
    const aqua='#1bdacb',ocean='#2067a4',orange='#ff8945';
    cyl(0,0,0,.041,.204,ocean,12,.045,[-.17,0,0]);
    cyl(0,-.097,.016,.047,.03,orange,12);
    site(0,.095,.085,0,()=>{
      band(.048,.081,.367,'#f4f1cd');band(.203,.088,.065,aqua);band(.26,.062,.062,ocean);
      band(.302,.076,.057,orange);band(.332,.043,.008,rubber);ring(0,0,.337,.04,.008,brass);
      oval(0,0,-.121,.084,.082,.082,aqua);band(-.073,.091,.023,ocean);
      for(const s of [-1,1]){
        cyl(s*.081,0,.012,.055,.012,ocean,20,.055,[0,0,PI/2]);
        cyl(s*.09,0,.012,.032,.014,brass,16,.032,[0,0,PI/2]);
      }
      site(0,.11,.023,0,()=>{
        band(0,.071,.201,'#54dffb');for(const s of [-1,1])oval(0,0,s*.1,.071,.071,.052,'#54dffb');
        band(-.09,.073,.031,orange);band(.085,.073,.029,aqua);slat(0,.071,.004,.024,.005,.11,chrome);
      });
    });
  }else if(kind==='pistol'||kind==='smg'||kind==='rocket'){
    sculptArm(kind);
  }else if(kind==='wrench'){
    function casting(points,depth,c,bevel){
      const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,z)));
      const g=new T.ExtrudeGeometry(shape,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2});
      emit(g,0,depth/2,0,1,1,1,c,[PI/2,0,0]);
    }
    casting([[-.04,-.113],[.04,-.113],[.031,.34],[.052,.504],[-.052,.504],[-.031,.34]],.04,'#8096ae',.009);
    ring(0,0,-.161,.047,.019,'#b8d0dc',[PI/2,0,0],20);
    casting([[-.037,-.097],[.037,-.097],[.035,.195],[.025,.218],[-.025,.218],[-.035,.195]],.052,vermilion,.01);
    for(const z of [-.078,.121,.156,.192])slat(0,0,z,.092,.076,.014,'#782c38');
    for(const s of [-1,1]){
      slat(0,s*.03,.327,.038,.005,.157,'#425e78');
      cyl(0,s*.038,.086,.018,.006,brass,6);
    }
    site(0,0,.545,.23,()=>{
      casting([[-.058,-.107],[-.123,-.055],[-.147,.022],[-.125,.101],[-.082,.135],
        [-.078,.017],[-.014,-.022],[.067,.012],[.072,.14],[.128,.092],[.149,.022],
        [.12,-.059],[.056,-.105],[.034,-.126],[-.035,-.126]],.073,'#c8dae3',.012);
      for(const s of [-1,1]){
        cyl(0,s*.05,-.065,.037,.007,'#6e829c',6);cyl(0,s*.055,-.065,.021,.01,chrome,6);
        slat(s*.072,0,.076,.008,.077,.102,'#607a92');
      }
    });
  }
}
const weaponTemplates=district.weapons.map(spec=>{
  const root=new T.Group();
  const [centre,height,tilt,color]=({
    bat:[.377,.063,-.027,'!ffbf55'],pipe:[.3,.052,0,'!4dedda'],wrench:[.234,.044,-.019,'!ffa183'],
    bokken:[.448,.08,.076,'!dbadff'],mallet:[.25,.095,-.114,'!ffb34e'],pan:[.216,.056,-.04,'!ffa694'],bubble:[.156,.094,0,'!65edff'],
    pistol:[.12,.058,0,'!ff91c5'],smg:[.14,.069,0,'!c498ff'],rocket:[.14,.168,0,'!78fff0']
  }[spec.kind]||[.2,.06,0,'!fff6ca']);
  const model=group(root,0,height+centre*tilt,-centre);
  model.rotation.x=tilt;
  if(spec.speed)model.rotation.z=PI/2;
  parts(model,()=>forgeWeapon(spec.kind));
  parts(root,()=>{
    shadow(0,.008,0,.44,1.47,.94);
    for(let i=0;i<4;i++)site(0,.014,0,i*PI/2+.18,()=>ring(0,0,0,.49,.009,color,[PI/2,0,0],16,.46));
  });
  return {root,model,spec};
});
bake();
const weaponModels=Array.from({length:district.weapons.length*district.weaponsPerKind},(_,index)=>{
  const root=group(island);root.visible=false;
  return {id:'weapon',index,reach:1.08,root,owner:0};
});
function mountWeapons(palm){
  const grip=group(palm,-.008,-.039,.014);
  for(const {model,spec} of weaponTemplates){
    const held=model.clone();held.name=spec.id;held.position.set(0,0,0);held.rotation.set(0,0,0);grip.add(held);
  }
  grip.visible=false;return grip;
}
function syncWeapons(list){
  for(const item of weaponModels){
    const state=list?.[item.index],root=item.root;
    if(!state||state.Owner||(!overview&&Math.hypot(state.X-p.x,state.Z-p.z)>55)){
      root.visible=false;continue;
    }
    if(item.spec?.id!==state.ID){
      const source=weaponTemplates.find(m=>m.spec.id===state.ID);
      if(!source){root.visible=false;continue;}
      root.clear().add(source.root.clone());item.spec=source.spec;item.name=source.spec.name;
    }
    const deck=state.Deck||0;
    if(item.x!==state.X||item.z!==state.Z||item.deck!==deck){
      item.x=state.X;item.z=state.Z;item.deck=deck;
      item.inside=!deck&&insideShop(item.x,item.z);
      root.position.set(item.x,floorAt(item.x,item.z,deck),item.z);
      root.rotation.y=1.18+.43*sin(item.x*11+item.z*5);
    }
    root.visible=true;
  }
}

// Bore centres at the front lips of the profiles in sculptArm / forgeWeapon.
const barrelTips={pistol:v(0,.091,.319),smg:v(0,.088,.678),rocket:v(0,.145,.711),bubble:v(0,.095,.43)};
function gunMuzzle(rig,kind,out){
  out.copy(barrelTips[kind]);
  if(rig===localRig&&eyeBlend>=.85)return firstPersonWeapon.muzzle(out);
  return rig.handItem.localToWorld(out);
}
const flights=new Map(),bubblePool=[];
const foamMaterial=new T.MeshBasicMaterial({color:0xa5ffff,transparent:true,opacity:.88,depthWrite:false});
const gunShotPool=[];
const tracerGeometry=new T.CylinderGeometry(1,1,1,8);
function numeric(value,fallback=null){
  const n=Number(value);return Number.isFinite(n)?n:fallback;
}
function shotPosition(b,delta,out=v()){
  const x=numeric(b.X,0)+numeric(b.VX,0)*delta,z=numeric(b.Z,0)+numeric(b.VZ,0)*delta;
  const base=deckLevels[numeric(b.Deck,0)-1]??floorAt(x,z)+1.04;
  out.set(x,numeric(b.Y,base)+numeric(b.VY,0)*delta,z);
  const f=flights.get(b.ID);
  if(!f)return out;
  // Blend away pose/latency error at the point of convergence. Keep the
  // server's flight (including rocket drop) unmodified beyond that point.
  const travel=out.distanceTo(f.origin);
  if(delta>0&&travel>f.range&&f.origin.distanceTo(v(b.X,b.Y,b.Z))<=f.range)return out.copy(f.target);
  return out.addScaledVector(f.offset,max(0,1-travel/f.range));
}
function makeGunShot(){
  const root=group(scene);root.visible=false;root.renderOrder=4;
  const core=new T.Mesh(tracerGeometry,new T.MeshBasicMaterial({color:0xffe7a8,transparent:true,opacity:.95,depthWrite:false}));
  const halo=new T.Mesh(tracerGeometry,new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  root.add(core,halo);return {root,core,halo};
}
const tracerAxis=v();
function traceRound(index,kind,from,to,fade){
  const obj=gunShotPool[index]??(gunShotPool[index]=makeGunShot());
  const length=tracerAxis.subVectors(to,from).length();
  obj.root.visible=length>.001;
  if(!obj.root.visible)return;
  obj.root.position.copy(from).lerp(to,.5);
  obj.root.quaternion.setFromUnitVectors(yAxis,tracerAxis.normalize());
  const width=clamp(.0018*cam.position.distanceTo(from),.0028,.014);
  obj.core.scale.set(width,length,width);obj.halo.scale.set(width*2.8,length,width*2.8);
  obj.core.material.color.set(kind==='smg'?0xffedff:0xfff3ce);obj.core.material.opacity=.94*fade;
  obj.halo.material.color.set(kind==='smg'?0xd685ff:0xff8b52);obj.halo.material.opacity=.29*fade;
}
function drawProjectiles(shots=[],delta=0,tick=Infinity){
  if(tick===Infinity){
    flights.clear();
    for(const f of [...gunFlashPool,...gunBurstPool])f.root.visible=false;
  }
  for(const f of flights.values()){
    f.live=false;
    if(!f.drawn||f.flash?.root.visible){
      const rig=f.actor?.rig;
      if(rig?.handItem.visible&&weaponSpecs.get(f.actor.state.weapon)?.kind===f.kind){
        gunMuzzle(rig,f.kind,f.start);
      }else f.start.copy(f.origin);
      f.offset.subVectors(f.start,f.origin);
      if(f.flash)placeGunFlash(f);
      if(!f.drawn&&f.kind==='rocket')ordnance.event(f.event,f.start);
    }
    f.drawn=true;
  }
  ordnance.sync(shots,delta,tick);
  let bi=0,gi=0;
  for(const b of shots||[]){
    if(b.LaunchAt>tick)continue;
    const f=flights.get(b.ID);
    if(f)f.live=true;
    if(b.Kind==='rocket')continue;
    const firearm=b.Kind&&b.Kind!=='bubble';
    if(firearm){
      const pos=shotPosition(b,delta),tail=pos.clone().addScaledVector(v(b.VX,b.VY,b.VZ).normalize(),-.67);
      if(f)tail.lerp(f.start,clamp((.072-f.age)/.038,0,1));
      traceRound(gi++,b.Kind,tail,pos,1);
      continue;
    }
    const bObj=bubblePool[bi++];
    let obj=bObj;
    if(!obj){
      obj=group(scene);bubblePool.push(obj);
      for(const [z,r] of [[0,.10],[-.16,.049],[-.27,.026]]){
        const bead=new T.Mesh(sphere,foamMaterial);bead.scale.setScalar(r);bead.position.z=z;obj.add(bead);
      }
      const rim=new T.Sprite(new T.SpriteMaterial({map:hazeTex,color:0x3deeff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
      rim.scale.setScalar(.58);obj.add(rim);
    }
    obj.visible=true;obj.rotation.y=Math.atan2(numeric(b.VX,0),numeric(b.VZ,1));obj.position.copy(shotPosition(b,delta));
  }
  // At close range a round can hit between two 40 ms snapshots. Still draw
  // its full initial streak, bounded by the impact rather than a guessed step.
  for(const [id,f] of flights){
    if(f.live)continue;
    if(f.age<.072&&(f.kind==='pistol'||f.kind==='smg')){
      traceRound(gi++,f.kind,f.start,f.target,1-f.age/.072);
    }
    if(f.age>=.072&&!f.flash?.root.visible)flights.delete(id);
  }
  for(let i=bi;i<bubblePool.length;i++)bubblePool[i].visible=false;
  for(let i=gi;i<gunShotPool.length;i++)gunShotPool[i].root.visible=false;
}

const contactMap=tex(256,256,p=>{
  p.translate(128,128);p.rotate(.31);
  for(let j=0;j<10;j++){
    p.rotate(TAU/10);
    poly(p,[[0,31],[-6,53],[0,j%2?116:84],[5,50]],j%2?'#fff9ce':'#ffb443');
  }
  star(p,0,0,63,'#ff9336');star(p,0,0,48,'#fffdd1');disc(p,0,0,13,'#fff');
});
const contactPaint=new T.SpriteMaterial({map:contactMap,transparent:true,depthWrite:false});
const gunFlashPool=[],gunBurstPool=[];
function makeGunFlash(){
  const root=group(scene);root.visible=false;root.renderOrder=5;
  const sprite=new T.Sprite(new T.SpriteMaterial({map:hazeTex,color:0xffc16a,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
  const cone=new T.Mesh(new T.ConeGeometry(1,1,16,1,true),new T.MeshBasicMaterial({color:0xffc572,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true}));
  const flame=new T.Sprite(new T.SpriteMaterial({map:contactMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  cone.renderOrder=4;root.add(sprite,cone,flame);return {root,sprite,cone,flame};
}
function makeGunBurst(){
  const root=group(scene);root.visible=false;root.renderOrder=5;
  const spark=new T.Sprite(contactPaint.clone());spark.material.opacity=0;
  root.add(spark);return {root,spark,age:1,life:.115};
}
function effectPoint(e){
  const x=numeric(e.X,0),z=numeric(e.Z,0),y=numeric(e.Y,null);
  return v(x,y===null?(floorAt(x,z)+1.04):y,z);
}
function effectDirection(e){
  const angle=numeric(e.Angle,0),pitch=numeric(e.Pitch,0),cp=cos(pitch);
  return v(sin(angle)*cp,sin(pitch),cos(angle)*cp).normalize();
}
function beginFlight(e,kind,actor){
  const origin=effectPoint(e),range=e.Focus||weaponSpecs.get(kind).reach;
  const target=origin.clone().addScaledVector(effectDirection(e),range);
  const f={origin,target,range,kind,actor,event:e,start:v(),offset:v(),age:0,drawn:false};
  flights.set(e.Shot,f);
  if(kind==='bubble')return;
  const fx=f.flash=gunFlashPool.find(x=>!x.root.visible)||gunFlashPool[gunFlashPool.push(makeGunFlash())-1];
  fx.root.visible=true;fx.flame.material.rotation=Math.random()*TAU;
  fx.sprite.material.color.set(kind==='rocket'?0xff8732:0xffb354);
  f.life=kind==='rocket'?.105:kind==='smg'?.055:.075;
}
const flashAxis=v();
function placeGunFlash(f){
  const {root,sprite,cone,flame}=f.flash,fade=1-f.age/f.life;
  const size=(f.kind==='rocket'?.47:f.kind==='smg'?.205:.145)*(.65+.35*fade);
  root.position.copy(f.start);
  const length=min(size*1.38,flashAxis.subVectors(f.target,f.start).length());
  flashAxis.normalize();
  // The cone's base, flare and glow all share the animated bore centre.
  cone.quaternion.setFromUnitVectors(yAxis,flashAxis);cone.position.copy(flashAxis).multiplyScalar(length*.5);
  cone.scale.set(size*.24,length,size*.24);cone.material.opacity=.82*fade;
  sprite.scale.setScalar(size*2.1);sprite.material.opacity=.88*fade;
  flame.scale.setScalar(size);flame.material.opacity=.93*fade;
}
function spawnGunBurst(e){
  const b=gunBurstPool.find(x=>!x.root.visible)||gunBurstPool[gunBurstPool.push(makeGunBurst())-1];
  b.root.position.copy(effectPoint(e));b.age=0;b.root.visible=true;
  b.spark.material.color.set(0xfff4c6);
}
// Hit sounds have no victim ID. Use only authoritative HP transitions for
// flesh effects, including when multiple contacts share a server tick.
const wounds=(()=>{
  const capacity=384,drops=[],labels=[],stamp=new T.Object3D(),direction=v(),side=v();
  const colors=[0x8d0924,0xc20c29,0xf32138,0xff4a49].map(c=>new T.Color(c));
  const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),capacity);
  spray.frustumCulled=false;spray.visible=false;spray.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(spray);
  const stain=tex(128,128,c=>{
    c.translate(64,64);
    for(let i=0;i<21;i++){
      c.rotate(2.4);
      const len=24+31*abs(sin(i*4.3)),width=2+6*abs(cos(i*1.4));
      poly(c,[[-width,0],[0,len],[width,0]],i%2?'#af041f':'#ee1430');
      disc(c,0,len+4,width*.48,'#ff2036');
    }
    disc(c,0,0,17,'#bf0824');
  });
  stain.colorSpace=T.SRGBColorSpace;
  const edge=document.createElement('div');edge.setAttribute('aria-hidden','true');
  edge.style.cssText='position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 46%,#db0d281c 69%,#c40124a3);z-index:1';
  document.body.append(edge);
  let cursor=0,flash=0;
  function damage(q,previous,now){
    if(!previous||!q.Hit||q.Hit<=(previous.Hit||0)||now-q.Hit>35||document.hidden||overview)return 0;
    return max(0,previous.HP-q.HP);
  }
  function playerHit(actor,q,tick){
    const loss=damage(q,actor.q,tick);
    if(!loss||(q.X-p.x)**2+(q.Z-p.z)**2>96**2)return;
    if(actor.mine)flash=.32;
    const base=floorAt(q.X,q.Z,q.Deck);
    burst(q.X,base+1.06+(q.JumpY||0)-(q.Crouching?.39:0),q.Z,loss);
  }
  function newLabel(){
    const map=tex(192,96,()=>{});map.colorSpace=T.SRGBColorSpace;
    const text=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));
    const splash=new T.Sprite(new T.SpriteMaterial({map:stain,depthWrite:false}));
    text.renderOrder=7;splash.renderOrder=4;scene.add(text,splash);
    const label={text,splash,point:v()};labels.push(label);return label;
  }
  function burst(x,y,z,loss){
    const power=clamp(loss/45,.18,1),angle=Math.random()*TAU;
    const b=labels.find(l=>!l.text.visible)||(labels.length<24?newLabel():labels.reduce((a,b)=>a.age>b.age?a:b));
    b.point.set(x,y,z);direction.subVectors(cam.position,b.point);
    if(direction.lengthSq()>.36)b.point.addScaledVector(direction.normalize(),.27);
    b.age=0;b.power=power;b.sign=Math.random()<.5?-1:1;
    b.text.visible=b.splash.visible=true;b.splash.position.copy(b.point);b.splash.material.rotation=angle;
    if(b.loss!==loss){
      const map=b.text.material.map,c=map.image.getContext('2d');b.loss=loss;
      c.clearRect(0,0,192,96);c.font='italic 900 65px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.lineWidth=15;c.strokeStyle='#360f21';c.strokeText('-'+loss,96,51);
      c.lineWidth=8;c.strokeStyle='#e01837';c.strokeText('-'+loss,96,49);
      c.fillStyle=loss>=30?'#ffcc83':'#fff4ee';c.fillText('-'+loss,96,49);map.needsUpdate=true;
    }
    // One draw call for all droplets, even during a full-moon explosion.
    for(let i=0;i<12+12*power;i++){
      const d=drops[cursor]??={pos:v(),vel:v()};cursor=(cursor+1)%capacity;
      const a=angle+(Math.random()-.5)*(i%3?TAU:1.15),speed=(1.2+Math.random()*3)*(1+.33*power);
      d.pos.copy(b.point);d.vel.set(sin(a)*speed,Math.random()*4.5-1,cos(a)*speed);
      d.radius=.015+Math.random()*.031;d.life=.29+Math.random()*.27;d.age=0;d.color=colors[i%4];
    }
  }
  function step(dt){
    if(!dt)return false;
    let active=flash>0;
    if(flash>0){flash=max(0,flash-dt);edge.style.opacity=(flash/.32)**2;}
    let n=0;
    for(const d of drops){
      if(d.age>=d.life)continue;
      d.age+=dt;d.vel.y-=13*dt;d.pos.addScaledVector(d.vel,dt);d.vel.multiplyScalar(Math.exp(-2.5*dt));
      const r=d.radius*max(0,1-(d.age/d.life)**2);
      stamp.position.copy(d.pos);stamp.scale.set(r,r*(1+.75*d.vel.length()),r);
      stamp.quaternion.setFromUnitVectors(yAxis,direction.copy(d.vel).normalize());stamp.updateMatrix();
      spray.setMatrixAt(n,stamp.matrix);spray.setColorAt(n++,d.color);
    }
    spray.count=n;spray.visible=n>0;
    if(n)spray.instanceMatrix.needsUpdate=spray.instanceColor.needsUpdate=true;
    side.set(1,0,0).applyQuaternion(cam.quaternion);
    for(const b of labels){
      if(!b.text.visible)continue;
      active=true;b.age+=dt;
      const k=b.age/.78,s=b.age/.23;
      b.splash.visible=s<1;b.splash.scale.setScalar((.53+.32*b.power)*(1+s));b.splash.material.opacity=max(0,1-s*s);
      b.text.visible=k<1;
      const unit=cam.position.distanceTo(b.point)*2*Math.tan(cam.fov*PI/360)/max(1,innerHeight);
      const size=unit*(32+7*b.power)*(1+.29*sin(PI*min(1,k*4)));
      b.text.position.copy(b.point).addScaledVector(side,b.sign*(.19+size*(.56+.33*k)));
      b.text.position.y+=.22+(.45+size*.55)*(1-(1-k)**3);
      b.text.scale.set(2*size,size,1);b.text.material.opacity=clamp((1-k)*3,0,1);
    }
    return active||n>0;
  }
  function clear(){
    flash=cursor=drops.length=0;edge.style.opacity=0;spray.visible=false;
    for(const b of labels)b.text.visible=b.splash.visible=false;
  }
  return {damage,playerHit,burst,step,clear};
})();
function updateGunEffects(sounds,dt=0,actors){
  if(Array.isArray(sounds))for(const e of sounds){
    if(!e?.Kind)continue;
    const kind=e.Kind;
    if(kind.startsWith('fire-')&&barrelTips[kind.slice(5)])beginFlight(e,kind.slice(5),actors?.get(e.Shooter));
    else if(kind.startsWith('impact-')||kind==='explosion'){
      const f=flights.get(e.Shot);
      if(f)f.target.copy(effectPoint(e));
      if(kind==='explosion')ordnance.event(e);else spawnGunBurst(e);
    }
  }
  const step=clamp(numeric(dt,0),0,.12);let active=false;
  for(const f of flights.values()){
    active=true;
    if(f.drawn)f.age+=step;
    if(f.flash&&f.age>=f.life){f.flash.root.visible=false;f.flash=null;}
  }
  for(const b of gunBurstPool){
    if(!b.root.visible)continue;b.age+=step;const k=b.age/b.life;
    if(k>=1){b.root.visible=false;continue;}active=true;
    b.spark.scale.setScalar(.09+.14*(1-k));b.spark.material.opacity=.68*(1-k);
  }
  const burning=ordnance.step(step);
  return wounds.step(step)||active||burning;
}
const streakPaint=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;void main(){
    float rim=smoothstep(.68,.94,st.y)*(1.-smoothstep(.94,1.,st.y));
    float a=(.33*st.y+.53*rim)*st.x*smoothstep(0.,.07,1.-st.y);
    gl_FragColor=vec4(mix(vec3(1.,.56,.19),vec3(1.,.98,.78),st.y),a);
  }`
});
// The ribbon records the real palm transform, not a second simulated swing.
function meleeEffects(){
  const count=16,points=Array.from({length:count},()=>({outer:v(),inner:v(),time:-1}));
  const ribbon=new T.Mesh(new T.PlaneGeometry(1,1,count-1,1),streakPaint);
  ribbon.frustumCulled=false;ribbon.visible=false;
  ribbon.renderOrder=2;scene.add(ribbon);
  const {position,uv}=ribbon.geometry.attributes;
  let lastAttack=0;
  function update(s,grip,now){
    const spec=s.attack&&weaponSpecs.get(s.weapon);
    ribbon.visible=false;
    if(!spec||spec.speed||!grip.visible)return;
    const frame=now*100-s.attack-spec.windup;
    if(frame< -2||frame>spec.active+11)return;
    if(lastAttack!==s.attack){for(const pt of points)pt.time=-1;lastAttack=s.attack;}
    if(frame<=spec.active+1&&now-points[count-1].time>=.006){
      const pt=points.shift(),tip={bat:.91,pipe:.76,wrench:.68,bokken:1.06,mallet:.63,pan:.63}[spec.kind];
      grip.updateWorldMatrix(true,false);
      pt.outer.set(0,0,tip).applyMatrix4(grip.matrixWorld);
      pt.inner.set(0,0,tip-.24).applyMatrix4(grip.matrixWorld);
      pt.time=now;points.push(pt);
    }
    const first=points.findIndex(pt=>pt.time>=now-.105);
    if(first<0||first===count-1)return;
    for(let i=0;i<count;i++){
      const pt=points[max(i,first)],fade=clamp(1-(now-pt.time)/.105,0,1);
      position.setXYZ(i,pt.outer.x,pt.outer.y,pt.outer.z);uv.setX(i,fade);
      position.setXYZ(i+count,pt.inner.x,pt.inner.y,pt.inner.z);uv.setX(i+count,fade);
    }
    position.needsUpdate=uv.needsUpdate=true;ribbon.visible=true;
  }
  return {update,dispose(){scene.remove(ribbon);ribbon.geometry.dispose()}};
}
