// Optional snapshot fields keep this renderer compatible with older servers.
const hordeView=(()=>{
  const root=new T.Group();scene.add(root);
  const moonMap=tex(512,512,(ctx,w,h)=>{
    ctx.translate(w/2,h/2);
    const corona=ctx.createRadialGradient(0,0,123,0,0,254);
    corona.addColorStop(0,'#ff724f9c');corona.addColorStop(.42,'#ff665433');corona.addColorStop(1,'#eb583800');
    ctx.fillStyle=corona;ctx.fillRect(-256,-256,512,512);
    disc(ctx,0,0,125,'#ffe4b8');disc(ctx,-3,2,122,'#ffb181');
    for(const [x,y,r] of [[35,-47,47],[67,-8,27],[-27,60,42],[-65,33,19],[-59,-46,23],[19,85,12],[32,11,14]])disc(ctx,x,y,r,'#d0695940');
  });
  const moon=new T.Sprite(new T.SpriteMaterial({map:moonMap,transparent:true,depthWrite:false,fog:false}));
  moon.visible=false;moon.scale.setScalar(178);scene.add(moon);
  const actors=new Map(),cubeGeometry=new T.BoxGeometry(1,1,1);
  const headGeometry=new T.SphereGeometry(1,10,7);
  const hud=document.createElement('div');hud.id='moon-status';hud.hidden=true;
  hud.setAttribute('role','timer');hud.setAttribute('aria-label','月圆倒计时');
  const phase=document.createElement('strong'),clock=document.createElement('span');
  hud.append(phase,clock);document.body.append(hud);
  const tuning={walker:{hp:60,color:0x768974,shirt:0x425864,scale:1},runner:{hp:40,color:0x9b9571,shirt:0x88505c,scale:.91},brute:{hp:140,color:0x788568,shirt:0x534d65,scale:1.35}};
  function create(q){
    const config=tuning[q.Kind]||tuning.walker,node=new T.Group();root.add(node);
    const skin=new T.MeshBasicMaterial({color:config.color}),shirt=new T.MeshBasicMaterial({color:config.shirt}),pants=new T.MeshBasicMaterial({color:0x283345});
    function block(parent,x,y,z,w,h,d,material){const mesh=new T.Mesh(cubeGeometry,material);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;}
    const body=new T.Group();node.add(body);
    block(body,0,.92,0,.44,.55,.26,shirt);
    const head=new T.Mesh(headGeometry,skin);head.position.set(0,1.37,.04);head.scale.set(.2,.23,.19);body.add(head);
    const eyes=new T.MeshBasicMaterial({color:0xf2ce81});
    for(const x of [-.075,.075])block(head,x/.2,.03/.23,.183/.19,.048/.2,.026/.23,.022/.19,eyes);
    const arms=[],legs=[];
    for(const side of [-1,1]){
      const arm=new T.Group();arm.position.set(side*.29,1.12,0);body.add(arm);block(arm,0,-.24,0,.135,.48,.14,skin);arms.push(arm);
      const leg=new T.Group();leg.position.set(side*.13,.65,0);body.add(leg);block(leg,0,-.28,0,.17,.57,.19,pants);legs.push(leg);
    }
    const hp=new T.Group();hp.position.y=1.85;node.add(hp);
    block(hp,0,0,0,.62,.065,.018,new T.MeshBasicMaterial({color:0x14202d,depthTest:false}));
    const fill=block(hp,0,0,.014,.56,.035,.018,new T.MeshBasicMaterial({color:0xe3a365,depthTest:false}));
    hp.visible=false;
    const actor={node,body,arms,legs,hp,fill,skin,shirt,pants,eyes,config,x:q.X,z:q.Z,angle:q.Angle||0};actors.set(q.ID,actor);return actor;
  }
  function clear(){
    for(const a of actors.values()){root.remove(a.node);for(const m of new Set([a.skin,a.shirt,a.pants,a.eyes,a.fill.material,...a.hp.children.map(c=>c.material)]))m.dispose();}
    actors.clear();hud.hidden=true;moon.visible=false;moonLight.value=0;document.body.classList.remove('full-moon');
  }
  function update(w,now,dt){
    if(!w){clear();return;}
    const ticks=Number.isFinite(w.Tick)?w.Tick:0,time=Number.isFinite(now)?now:ticks*.01;
    const blend=1-Math.exp(-18*Math.max(0,Math.min(dt||.016,.1))),seen=new Set();
    moonLight.value+=(Number(!!w.FullMoon)-moonLight.value)*(1-Math.exp(-dt*1.6));
    moon.visible=!overview&&moonLight.value>.002;
    moon.material.opacity=moonLight.value;moon.position.set(p.x+132,152,p.z-530);
    for(const q of w.Zombies||[]){
      if(!q||!Number.isFinite(q.X)||!Number.isFinite(q.Z))continue;
      seen.add(q.ID);const a=actors.get(q.ID)||create(q);
      const moved=Math.hypot(q.X-a.x,q.Z-a.z)>.002;
      a.x+=(q.X-a.x)*blend;a.z+=(q.Z-a.z)*blend;
      const target=q.Angle||0;a.angle+=Math.atan2(Math.sin(target-a.angle),Math.cos(target-a.angle))*blend;
      a.node.position.set(a.x,typeof floorAt==='function'?floorAt(a.x,a.z):0,a.z);a.node.rotation.y=a.angle;
      const dead=(q.HP??1)<=0,fall=dead?Math.min(1,Math.max(0,(ticks-(q.Hit||ticks))/65)):0;
      a.node.scale.setScalar(a.config.scale);a.body.rotation.x=fall*1.5+(1-fall)*(q.Kind==='runner'?.26:.085);
      a.body.position.y=dead?.15*fall:Math.sin(time*5+q.ID)*.018;
      const stride=Math.sin(time*(q.Kind==='runner'?11:5)+q.ID)*(moved&&!dead?.5:0);
      a.legs[0].rotation.x=stride;a.legs[1].rotation.x=-stride;
      const attack=q.Attack&&ticks-q.Attack<35?Math.sin((ticks-q.Attack)/35*Math.PI)*.65:0;
      a.arms[0].rotation.x=-.9+stride*.3-attack;a.arms[1].rotation.x=-1.05-stride*.3-attack;
      const flash=!!q.Hit&&ticks-q.Hit<14;a.skin.color.setHex(flash?0xffd5b0:a.config.color);a.shirt.color.setHex(w.FullMoon?0x7c465b:a.config.shirt);
      const fraction=Math.max(0,Math.min(1,(q.HP??a.config.hp)/(q.MaxHP||a.config.hp)));
      a.hp.visible=!dead&&fraction<1;a.hp.quaternion.copy(a.node.quaternion).invert().multiply(cam.quaternion);
      a.fill.scale.x=.56*fraction;a.fill.position.x=-.28*(1-fraction);
    }
    for(const [id,a]of actors)if(!seen.has(id)){root.remove(a.node);for(const m of new Set([a.skin,a.shirt,a.pants,a.eyes,a.fill.material,...a.hp.children.map(c=>c.material)]))m.dispose();actors.delete(id);}
    hud.hidden=!Number.isFinite(w.MoonAt)||w.MoonAt<=0;
    if(!hud.hidden){const remaining=Math.max(0,Math.ceil((w.MoonAt-ticks)/100));phase.textContent=w.FullMoon?'◉ 月圆 · 尸潮狂暴':'◔ 月圆将至';clock.textContent=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');}
    document.body.classList.toggle('full-moon',!!w.FullMoon);
    if(seen.size)dirty=true;
  }
  return {update,clear};
})();
function updateHorde(w,now,dt){hordeView.update(w,now,dt);}
