// Optional snapshot fields keep this renderer compatible with older servers.
const hordeView=(()=>{
  const root=new T.Group();scene.add(root);
  const moonMap=tex(512,512,(ctx,w,h)=>{
    ctx.translate(w/2,h/2);
    const corona=ctx.createRadialGradient(0,0,123,0,0,254);
    corona.addColorStop(0,'#fff8ef9c');corona.addColorStop(.42,'#f4f7ff33');corona.addColorStop(1,'#e7eeff00');
    ctx.fillStyle=corona;ctx.fillRect(-256,-256,512,512);
    disc(ctx,0,0,125,'#ffffff');disc(ctx,-3,2,122,'#fbf6eb');
    for(const [x,y,r] of [[35,-47,47],[67,-8,27],[-27,60,42],[-65,33,19],[-59,-46,23],[19,85,12],[32,11,14]])disc(ctx,x,y,r,'#6a789840');
  });
  const moon=new T.Sprite(new T.SpriteMaterial({map:moonMap,transparent:true,depthWrite:false,fog:false}));
  moon.visible=false;scene.add(moon);
  const actors=new Map(),rigs=new Map(),draws=[];
  let nextGroan=0;
  const hud=document.createElement('div');hud.id='moon-status';hud.hidden=true;
  const phase=document.createElement('strong'),clock=document.createElement('span');
  clock.setAttribute('role','timer');clock.setAttribute('aria-label','月圆倒计时');
  hud.append(phase,clock);document.body.append(hud);
  // A full wave shares one draw per joint and material, even during hit flashes.
  const materials=new Map(),tint=new T.Color(),stamp=new T.Object3D();
  function surface(src){
    if(!materials.has(src))materials.set(src,new T.ShaderMaterial({
      defines:src.defines,side:src.side,uniforms:{decal:src.uniforms.decal,moonLight,...daylightUniforms},
      vertexShader:`attribute vec4 dye;
        varying vec3 n,wp;varying vec4 paint;varying vec2 st;varying float hit;
        void main(){
          mat4 m=modelMatrix*instanceMatrix;
          wp=(m*vec4(position,1.)).xyz;n=mat3(m)*normal;
          paint=dye;st=uv;hit=instanceColor.r;
          gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
        }`,
      fragmentShader:`uniform sampler2D decal;uniform float moonLight;
        ${daylightShader}
        varying vec3 n,wp;varying vec4 paint;varying vec2 st;varying float hit;
        void main(){
          vec3 norm=normalize(n),view=normalize(cameraPosition-wp);
          float lit=dot(norm,normalize(vec3(-.54,.77,.42)));
          float rim=1.-smoothstep(.04,.32,abs(dot(norm,view)));
          vec3 color=paint.rgb;
          #ifdef PRINT
            vec4 t=texture2D(decal,st);if(t.a<.4)discard;
            color*=t.rgb*(.91+.1*smoothstep(-.58,.24,lit));
          #else
            vec3 shade=mix(vec3(.59,.61,.77),vec3(.96,.96,1.),smoothstep(-.29,-.24,lit));
            color*=mix(shade,vec3(1.),paint.a);
          #endif
          color+=rim*mix(vec3(.086,.17,.19),vec3(.43,.09,.075),moonLight)*max(.0,norm.y+.45);
          if(sunPower>.001)color=mix(color,summerPaint(color,wp,norm,view),sunPower*mix(.42,.63,summer));
          color=skyWash(color,wp);
          color*=mix(vec3(1.),vec3(1.23,.82,.85),moonLight);
          gl_FragColor=vec4(mix(color,vec3(1.,.84,.72),hit*.76),1.);
        }`
    }));
    return materials.get(src);
  }
  function batch(geometry,material){
    // Leave room for fallen actors which briefly coexist with the next wave.
    const mesh=new T.InstancedMesh(geometry,material,192);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
    mesh.count=0;mesh.visible=false;root.add(mesh);draws.push(mesh);return mesh;
  }
  const shade=batch(plane,new T.MeshBasicMaterial({map:aoTex,transparent:true,opacity:.74,depthWrite:false}));
  const barBack=batch(plane,new T.MeshBasicMaterial({color:0x14202d,depthWrite:false}));
  const barFill=batch(plane,new T.MeshBasicMaterial({color:0xf4a265,depthWrite:false}));
  shade.renderOrder=1;barBack.renderOrder=2;barFill.renderOrder=3;
  function rigFor(kind){
    if(!rigs.has(kind)){
      const rig=infectedRig(kind);rig.parts=[];
      rig.node.traverse(joint=>{
        if(!joint.isMesh)return;
        const mesh=batch(joint.geometry,surface(joint.material));
        mesh.setColorAt(0,tint);mesh.instanceColor.setUsage(T.DynamicDrawUsage);
        rig.parts.push({joint,mesh});
      });
      rigs.set(kind,rig);
    }
    return rigs.get(kind);
  }
  function humanRig(){
    const node=traveler.clone(true),copy=new Map();
    function pair(a,b){copy.set(a,b);a.children.forEach((child,i)=>pair(child,b.children[i]));}
    pair(traveler,node);
    const joint=obj=>copy.get(obj)||obj,shadow=localRig.shoeShade.clone();
    shadow.material=localRig.shoeShade.material.clone();
    return {traveler:node,hips:joint(localRig.hips),chest:joint(localRig.chest),head:joint(localRig.head),
      satchel:joint(localRig.satchel),parasol:joint(localRig.parasol),sleeved:joint(localRig.sleeved),
      parcel:joint(localRig.parcel),bottle:joint(localRig.bottle),handItem:joint(localRig.handItem),
      gait:localRig.gait.map(j=>Object.fromEntries(Object.entries(j).map(([k,v])=>[k,joint(v)]))),
      tresses:localRig.tresses.map(joint),shoeShade:shadow};
  }
  function hideHuman(a){
    if(!a.human)return;
    a.human.traveler.visible=false;a.human.shoeShade.visible=false;
  }
  function poseHuman(a,q,time,dt){
    if(!a.human){a.human=humanRig();root.add(a.human.traveler,a.human.shoeShade);}
    a.human.traveler.visible=true;a.human.shoeShade.visible=true;
    const ground=floorAt(a.x,a.z);
    animatePlayer({x:a.x,z:a.z,angle:a.angle,ground,floor:ground,jumpY:0,crouch:0,walk:a.walk,stride:a.phase,
      run:q.Kind==='runner'?1:0,stepSize:1,reach:0,riding:false,downUntil:0,landing:0,hit:q.Hit||0,can:false,basket:false,
      inside:false,awning:false,borrowed:false,weapon:''},time,dt,a.human);
  }
  function removeHuman(a){
    if(!a?.human)return;
    root.remove(a.human.traveler,a.human.shoeShade);a.human.shoeShade.material.dispose();a.human=null;
  }
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
  function poseInfected(a,q,time){
    hideHuman(a);
    const {node,hips,torso,head,limbs,fast,heavy,parts,scale}=rigFor(q.Kind);
    const dead=q.HP<=0,age=q.Hit?max(0,time-.01*q.Hit):99;
    const fall=dead?smooth((age-.045)/.55):0,live=1-fall;
    const attackAge=q.Attack?max(0,time-.01*q.Attack):99;
    const attack=dead?0:sin(PI*clamp(attackAge/(heavy?.56:fast?.29:.4),0,1));
    const recoil=sin(PI*clamp(age/.245,0,1)),stride=a.phase,walk=a.walk*live;
    const rush=moonLight.value*walk;
    const sway=cos(stride)*walk,idle=sin(time*(fast?4.6:2.8)+q.ID),side=q.ID%2?1:-1;
    const base=floorAt(a.x,a.z),size=scale*(1+.028*sin(q.ID*97));
    const reveal=smooth(clamp((time-(a.revealAt||time))/.62,0,1));
    node.position.set(a.x,base,a.z);node.rotation.y=a.angle;node.scale.setScalar(size*(.72+.28*reveal));
    const crouch=(fast?.059:heavy?.029:.017)+.046*attack+.024*abs(sway);
    hips.position.set(.025*sway,(.658-crouch+.009*idle)*live+.236*fall,.102*attack+.036*fall);
    hips.rotation.set(-1.51*fall,0,.043*side*fall);
    torso.rotation.set(((fast?.43:heavy?.21:.165)+.14*rush+.042*idle+.36*attack-.39*recoil)*live,
      -.17*sway+.22*side*attack,(fast?.036:.071)*sway+side*(heavy?.014:.072)*live+.12*recoil);
    head.rotation.set((fast?-.34:-.125)-.04*idle+.21*recoil-.13*attack,.17*sway+.071*idle,
      side*(fast?.04:heavy?.07:.175)+.066*sin(time*3.7+q.ID));
    for(const {s,arm,fore,thigh,shin,foot} of limbs){
      const swing=s*sway,lift=max(0,s*sin(stride))*walk,drag=!fast&&!heavy&&s===side;
      const reach=((fast?.242:drag?.095:.153)+.074*rush)*swing;
      const stepHeight=lift*((fast?.174:drag?.021:.077)+.063*rush);
      bend(thigh,shin,.29,.286,reach+.08*attack,.658-crouch+.009*idle-.105-stepHeight,1,1);
      thigh.rotation.x=thigh.rotation.x*live+(-.26-.12*s)*fall;
      shin.rotation.x=shin.rotation.x*live+(.32+.14*s)*fall;
      foot.rotation.x=(-thigh.rotation.x-shin.rotation.x+.51*lift)*live+.31*fall;
      const pitch=fast?-.36+.88*swing:heavy?-.64+.43*swing:-1.17+.19*swing+s*.18;
      arm.rotation.set((pitch-.15*idle-(fast?1.45:heavy?1.03:.61)*attack+.44*recoil)*live+.21*fall,
        -.11*s,s*((heavy?.35:.21)+.054*idle+.23*recoil+.47*fall));
      fore.rotation.x=(fast?-.98:heavy?-.58:-.26)+.18*swing+.29*attack+.16*fall;
    }
    node.updateMatrixWorld(true);
    tint.setRGB(max(0,1-age/.135),0,0);
    for(const {joint,mesh} of parts){
      mesh.setMatrixAt(mesh.count,joint.matrixWorld);mesh.setColorAt(mesh.count++,tint);
    }
    stamp.position.set(a.x,base+.012,a.z);stamp.rotation.set(-PI/2,0,a.angle);
    const displaySize=size*(.72+.28*reveal);
    stamp.scale.set(displaySize*(heavy?1.22:.93),displaySize*(.73+fall*1.4),1);
    stamp.updateMatrix();shade.setMatrixAt(shade.count++,stamp.matrix);
    if(!dead&&q.HP<q.MaxHP){
      const hp=clamp(q.HP/q.MaxHP,0,1);
      stamp.position.set(a.x,base+displaySize*1.865,a.z);stamp.quaternion.copy(cam.quaternion);
      stamp.scale.set(.62,.065,1);stamp.updateMatrix();barBack.setMatrixAt(barBack.count++,stamp.matrix);
      stamp.translateX(-.28*(1-hp));stamp.translateZ(.004);stamp.scale.set(.56*hp,.035,1);
      stamp.updateMatrix();barFill.setMatrixAt(barFill.count++,stamp.matrix);
    }
  }
  let lastPhase=null,lastSecond=-1;
  function clear(){
    lastPhase=null;lastSecond=-1;
    updateDaylight(0);
    for(const mesh of draws){mesh.count=0;mesh.visible=false;}
    nextGroan=0;
    for(const a of actors.values())removeHuman(a);
    actors.clear();hud.hidden=true;moon.visible=false;moonLight.value=0;document.body.classList.remove('full-moon');
  }
  function update(w,now,dt){
    if(!w){clear();return;}
    const ticks=Number.isFinite(w.Tick)?w.Tick:0,time=Number.isFinite(now)?now:ticks*.01;
    const blend=1-Math.exp(-18*Math.max(0,Math.min(dt||.016,.1)));
    let caller=null,nearest=17**2;
    moonLight.value+=(Number(!!w.FullMoon)-moonLight.value)*(1-Math.exp(-dt*1.6));
    // `time` is the same interpolated server Tick used by the train and actors.
    updateDaylight(time);
    const blood=moonLight.value;
    moon.material.opacity=T.MathUtils.smoothstep(-sunlight.value.y,.025,.19);
    moon.visible=!overview&&moon.material.opacity>.002;
    moon.material.color.setRGB(.88+.12*blood,.96-.25*blood,1-.49*blood);
    moon.scale.setScalar(88+90*blood);
    moon.position.set(p.x,p.ground+1.5,p.z).addScaledVector(sunlight.value,-560);
    for(const mesh of draws)mesh.count=0;
    for(const q of w.Zombies||[]){
      if(!q||!Number.isFinite(q.X)||!Number.isFinite(q.Z))continue;
      let a=actors.get(q.ID);
      if(!a){
        a={x:q.X,z:q.Z,angle:q.Angle||0,phase:q.ID*2.4,walk:0,nextCall:time+.6+Math.random()*2};
        actors.set(q.ID,a);
      }
      const meters=Math.hypot(q.X-a.x,q.Z-a.z)*blend;
      const step=q.Kind==='runner'?1:q.Kind==='brute'?.65:walkStep;
      a.phase+=min(.36,meters)*PI/(step+.29*moonLight.value);
      a.walk+=(min(1,meters/max(.001,dt*.37))-a.walk)*blend;
      a.x+=(q.X-a.x)*blend;a.z+=(q.Z-a.z)*blend;
      const target=q.Angle||0;a.angle+=Math.atan2(Math.sin(target-a.angle),Math.cos(target-a.angle))*blend;
      const distance=(a.x-p.x)**2+(a.z-p.z)**2;
      const loss=a.snapshot===q?0:wounds.damage(q,a.snapshot,ticks);
      a.snapshot=q;a.tick=ticks;
      const exposed=!!w.FullMoon||!!q.Revealed||q.HP<=0;
      if(!overview&&distance>96**2){hideHuman(a);continue;}
      if(exposed&&!a.exposed&&q.HP>0&&!document.hidden){
        foley.play('zombie-groan',a.x,a.z,floorAt(a.x,a.z)+1.2,null,0,q.Kind);
      }
      if(exposed&&!a.exposed)a.revealAt=time;
      a.exposed=exposed;
      // Attacks and deaths already have server sounds. Only add a surviving
      // victim's pain cry, and hold off idle calls after combat.
      if(loss){
        const rig=rigFor(q.Kind),y=floorAt(a.x,a.z)+rig.scale*(rig.fast?.91:1.04);
        wounds.burst(a.x,y,a.z,loss);
        if(q.HP>0&&distance<24**2&&(!q.Attack||ticks-q.Attack>24)&&time>=(a.nextCry||0)){
          foley.play('zombie-hurt',a.x,a.z,y,null,0,q.Kind);a.nextCry=time+.48;
        }
      }
      if(q.HP>0&&!overview&&!document.hidden&&time>=nextGroan&&time>=a.nextCall&&distance<nearest&&
         ticks-max(q.Attack||0,q.Hit||0)>145){
        nearest=distance;caller=a;
      }
      if(exposed)poseInfected(a,q,time);
      else poseHuman(a,q,time,dt);
    }
    if(caller){
      foley.play('zombie-groan',caller.x,caller.z,floorAt(caller.x,caller.z)+1.2,null,0,caller.snapshot.Kind);
      caller.nextCall=time+4.5+Math.random()*4;
      nextGroan=time+(w.FullMoon?1.15:1.8)+Math.random()*.8;
    }
    for(const [id,a] of actors)if(a.tick!==ticks){removeHuman(a);actors.delete(id);}
    for(const mesh of draws){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      // Upload just the populated prefix, not all 192 reserved instances.
      const matrices=mesh.instanceMatrix,colors=mesh.instanceColor;
      matrices.clearUpdateRanges();matrices.addUpdateRange(0,mesh.count*16);matrices.needsUpdate=true;
      if(colors){colors.clearUpdateRanges();colors.addUpdateRange(0,mesh.count*3);colors.needsUpdate=true;}
    }
    const status=w.FullMoon?'moon':p.safeZone?'safe':'normal';
    if(lastPhase!==status){
      lastPhase=status;
      phase.textContent=w.FullMoon?'◉ 月圆 · 尸潮狂暴':p.safeZone?'◔ 安全区':'◔ 月圆将至';
      hud.classList.toggle('safe-zone',status==='safe');
      document.body.classList.toggle('full-moon',!!w.FullMoon);
    }
    const remaining=Number.isFinite(w.MoonAt)&&w.MoonAt>0?max(0,Math.ceil((w.MoonAt-ticks)/100)):-1;
    if(remaining!==lastSecond){
      lastSecond=remaining;hud.hidden=remaining<0;
      if(!hud.hidden)clock.textContent=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
    }
    if(shade.count)dirty=true;
  }
  return {update,clear};
})();
function updateHorde(w,now,dt){hordeView.update(w,now,dt);}
