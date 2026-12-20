const weaponSpecs=new Map(district.weapons.map(s=>[s.id,s]));
const reticle=document.getElementById('reticle');
function updateReticle(){
  const show=netGame?.live&&!netGame.blocked&&!document.hidden&&!overview&&
    !p.riding&&!p.downUntil&&weaponSpecs.get(p.weapon)?.speed>0;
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
  const [centre,height,tilt,color]={
    bat:[.377,.063,-.027,'!ffbf55'],pipe:[.3,.052,0,'!4dedda'],wrench:[.234,.044,-.019,'!ffa183'],
    bokken:[.448,.08,.076,'!dbadff'],mallet:[.25,.095,-.114,'!ffb34e'],pan:[.216,.056,-.04,'!ffa694'],bubble:[.156,.094,0,'!65edff']
  }[spec.kind];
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
const weaponModels=district.weaponZones.map((_,index)=>{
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
    if(!state){root.visible=false;continue;}
    if(item.spec?.id!==state.ID){
      const source=weaponTemplates.find(m=>m.spec.id===state.ID);
      if(!source){root.visible=false;continue;}
      root.clear().add(source.root.clone());item.spec=source.spec;item.name=source.spec.name;
    }
    const deck=state.Deck||0;
    if(item.x!==state.X||item.z!==state.Z||item.deck!==deck){
      item.x=state.X;item.z=state.Z;item.deck=deck;
      item.inside=!deck&&insideShop(item.x,item.z);
      root.position.set(item.x,deckLevels[deck-1]??floorAt(item.x,item.z),item.z);
      root.rotation.y=1.18+.43*sin(item.x*11+item.z*5);
    }
    item.owner=state.Owner||0;root.visible=!item.owner;
  }
}

const bubblePool=[];
const foamMaterial=new T.MeshBasicMaterial({color:0xa5ffff,transparent:true,opacity:.88,depthWrite:false});
function drawBubbles(shots=[],delta=0){
  for(let i=0;i<shots.length;i++){
    const b=shots[i];let obj=bubblePool[i];
    if(!obj){
      obj=group(scene);bubblePool.push(obj);
      for(const [z,r] of [[0,.10],[-.16,.049],[-.27,.026]]){
        const bead=new T.Mesh(sphere,foamMaterial);bead.scale.setScalar(r);bead.position.z=z;obj.add(bead);
      }
      const rim=new T.Sprite(new T.SpriteMaterial({map:hazeTex,color:0x3deeff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
      rim.scale.setScalar(.58);obj.add(rim);
    }
    obj.visible=true;obj.rotation.y=Math.atan2(b.VX,b.VZ);
    obj.position.set(b.X+b.VX*delta,(deckLevels[b.Deck-1]??floorAt(b.X,b.Z))+1.04,b.Z+b.VZ*delta);
  }
  for(let i=shots.length;i<bubblePool.length;i++)bubblePool[i].visible=false;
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
  const ribbon=new T.Mesh(new T.PlaneGeometry(1,1,count-1,1),streakPaint),burst=new T.Sprite(contactPaint);
  ribbon.frustumCulled=false;ribbon.visible=burst.visible=false;
  ribbon.renderOrder=2;burst.renderOrder=3;scene.add(ribbon,burst);
  const {position,uv}=ribbon.geometry.attributes;
  let lastAttack=0;
  function update(s,grip,now){
    const hit=s.hit?(now-s.hit*.01)/.19:1;
    burst.visible=hit>=0&&hit<1;
    if(burst.visible){
      burst.position.set(s.x,s.ground+1+s.jumpY-.25*s.crouch,s.z).lerp(cam.position,.055);
      burst.scale.setScalar(.67*(1-hit*hit));
    }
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
  return {update,dispose(){scene.remove(ribbon,burst);ribbon.geometry.dispose()}};
}
