const ordnance=(()=>{
  const forward=v(0,0,1),round=new T.Group(),live=new Map(),free=[],blasts=[];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  parts(round,()=>{
    const profile=(pairs,color)=>emit(new T.LatheGeometry(pairs.map(([z,r])=>new T.Vector2(r,z)),20),0,0,0,1,1,1,color,[PI/2,0,0]);
    profile([[-.507,0],[-.507,.044],[-.469,.053],[-.444,.064],[-.28,.064],[-.252,.078],[-.123,.078],[-.088,.07],[-.019,.036],[.018,0]],'#f5feff');
    profile([[-.124,.079],[-.086,.073],[-.018,.039],[.023,0]],'#30bccc');
    for(const z of [-.418,-.316,-.22,-.155])ring(0,0,z,z<-.28?.064:.078,.006,z<-.28?'#26335a':'!6bffea',0,16);
    const fin=new T.Shape([[-.48,.055],[-.505,.128],[-.47,.128],[-.34,.061]].map(([z,y])=>new T.Vector2(z,y)));
    const foil=new T.ExtrudeGeometry(fin,{depth:.009,bevelSize:.0015,bevelThickness:.0015,bevelSegments:1});
    for(let i=0;i<4;i++)site(0,0,0,[0,0,i*PI/2],()=>emit(foil,.0045,0,0,1,1,1,'#3466a1',-PI/2));
    profile([[-.526,.038],[-.526,.054],[-.519,.058],[-.471,.043]],'#20294c');
    ring(0,0,-.524,.037,.011,'!ffdd7f',0,18);
  });bake();
  const plumeGeo=new T.ConeGeometry(1,1,12,1,true),plumeMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;void main(){float k=st.y;
      vec3 c=mix(vec3(1.,.23,.025),vec3(.68,1.,1.),1.-smoothstep(.03,.4,k));
      gl_FragColor=vec4(c,(1.-k)*(.69+.22*cos(37.699*st.x)));}`
  });
  function makeRound(){
    const root=group(scene),shell=round.clone(),fire=new T.Mesh(plumeGeo,plumeMat);
    fire.rotation.x=-PI/2;fire.renderOrder=3;root.add(shell,fire);
    const flare=new T.Sprite(new T.SpriteMaterial({map:hazeTex,color:0xffbb68,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    flare.position.z=-.54;flare.scale.setScalar(.67);root.add(flare);
    return {root,shell,fire,dir:v(),previous:v(),current:v(),tail:v(),tick:-1};
  }

  // One camera-facing instanced batch for all stylised smoke, hot cores and embers.
  const capacity=640,billboards=new T.InstancedBufferGeometry();billboards.copy(plane);
  const batch=(n)=>new T.InstancedBufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage);
  const centers=batch(4),styles=batch(4);
  billboards.setAttribute('centre',centers);billboards.setAttribute('style',styles);
  const clouds=new T.Mesh(billboards,new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 centre,style;varying vec2 q;varying vec4 mode;
      void main(){mode=style;q=position.xy*2.;vec4 p=viewMatrix*vec4(centre.xyz,1.);
        p.xy+=q*centre.w;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 q;varying vec4 mode;
      void main(){
        float life=mode.x,kind=mode.y,seed=mode.z,theta=atan(q.y,q.x)+seed+.44*life;
        float d=length(q)+.066*sin(5.*theta)+.033*sin(9.*theta+seed);
        float edge=1.-smoothstep(.78,.87+fwidth(d),d);if(edge<.002)discard;
        vec3 color;float alpha;
        if(kind<.5){
          float heat=d*.69+life*.71-.11*q.y;
          color=mix(vec3(1.,1.,.84),vec3(1.,.77,.16),smoothstep(.27,.32,heat));
          color=mix(color,vec3(1.,.31,.063),smoothstep(.51,.56,heat));
          color=mix(color,vec3(.69,.13,.09),smoothstep(.77,.82,heat));
          alpha=1.-smoothstep(.52,1.,life);
        }else if(kind<1.5){
          float depth=length(q-vec2(-.2,.27))+.07*cos(5.*theta);
          color=mix(vec3(.89,.87,.91),vec3(.48,.495,.593),smoothstep(.58,.73,depth));
          color=mix(color,vec3(.185,.20,.31),mode.w*.68);
          color+=vec3(.46,.195,.06)*max(0.,1.-life*3.1)*max(0.,-q.y)*mode.w;
          alpha=(1.-life)*(.47+.36*mode.w)*(.88-.36*d);
        }else{
          color=mix(vec3(1.,1.,.89),vec3(1.,.33,.037),life);
          alpha=1.-life*life;
        }
        gl_FragColor=vec4(color,edge*alpha);
      }`
  }));
  clouds.frustumCulled=false;clouds.visible=false;clouds.renderOrder=5;scene.add(clouds);
  const debris=new T.InstancedMesh(stone,new T.MeshBasicMaterial({color:0x514661}),88),stamp=new T.Object3D();
  debris.instanceMatrix.setUsage(T.DynamicDrawUsage);debris.frustumCulled=false;debris.visible=false;scene.add(debris);
  const particles=Array.from({length:capacity},()=>({pos:v(),vel:v(),age:1,life:0}));
  let cursor=0,frame=0,trauma=0,lastKick=0;
  const random=(lo,hi)=>lo+(hi-lo)*Math.random();
  function add(pos,kind,size,life,speed,lift,gravity,soot=0){
    const a=particles[cursor++%capacity],angle=random(0,TAU);
    a.pos.copy(pos);a.vel.set(cos(angle)*speed,lift,sin(angle)*speed);
    a.age=0;a.life=life;a.kind=kind;a.gravity=gravity;a.size=size;a.seed=random(0,TAU);a.soot=soot;
    return a;
  }
  function exhaust(pos,dir){
    add(pos,1,random(.09,.16),random(.38,.81),.2,random(.06,.55),0).vel.addScaledVector(dir,-.33);
    add(pos,2,random(.026,.068),random(.09,.22),.52,random(-.36,.5),.63).vel.addScaledVector(dir,-2.43);
  }
  const nozzle=v(),sample=v();
  function sync(shots,delta,tick){
    frame++;
    for(const b of shots||[]){
      if(b.Kind!=='rocket'||b.LaunchAt>tick)continue;
      let m=live.get(b.ID);
      if(!m){
        m=free.pop()||makeRound();live.set(b.ID,m);m.root.visible=true;m.tick=-1;
        shotPosition(b,0,m.current);
      }
      m.frame=frame;m.dir.set(b.VX,b.VY,b.VZ).normalize();
      if(m.tick!==tick){
        m.gap=m.tick<0?0:clamp((tick-m.tick)*.01,0,.05);
        m.previous.copy(m.current);shotPosition(b,0,m.current);m.tick=tick;
        if(!m.gap)m.tail.copy(m.current).addScaledVector(m.dir,-.52);
      }
      // Interpolate between accepted positions; never lead the server through a wall.
      m.root.position.copy(m.previous).lerp(m.current,m.gap?clamp(delta/m.gap,0,1):1);
      m.root.quaternion.setFromUnitVectors(forward,m.dir);m.shell.rotation.z=movie.value*10.8;
      const len=.48+.14*sin(movie.value*89+b.ID);
      m.fire.scale.set(.078,len,.078);m.fire.position.z=-.52-len*.5;
      nozzle.copy(m.root.position).addScaledVector(m.dir,-.52);
      const d=nozzle.distanceTo(m.tail),n=min(10,Math.floor(d/.17));
      for(let j=1;j<=n;j++)exhaust(sample.copy(m.tail).lerp(nozzle,j/n),m.dir);
      if(n)m.tail.copy(nozzle);
    }
    for(const [id,m] of live)if(m.frame!==frame){m.root.visible=false;free.push(m);live.delete(id);}
    if(tick===Infinity){
      for(const a of particles)a.life=0;
      for(const b of blasts)b.root.visible=false;
      clouds.visible=debris.visible=false;trauma=0;
      for(const light of flashLights.value)light.w=0;
    }
  }
  const waveGeo=new T.RingGeometry(.78,1,88,1),waveMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
    uniforms:{fade:{value:1}},vertexShader:`varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float fade;varying vec2 q;void main(){float r=length(q);
      float a=smoothstep(.78,.97,r)*(1.-smoothstep(.976,1.,r));
      gl_FragColor=vec4(mix(vec3(1.,.29,.055),vec3(1.,.94,.77),a),a*fade);}`
  });
  function wave(){
    const root=group(scene),shock=new T.Mesh(waveGeo,waveMat.clone());shock.rotation.x=-PI/2;
    const flash=new T.Sprite(new T.SpriteMaterial({map:contactMap,depthWrite:false,blending:T.AdditiveBlending,transparent:true}));
    const halo=new T.Sprite(new T.SpriteMaterial({map:hazeTex,color:0xff7e39,depthWrite:false,blending:T.AdditiveBlending,transparent:true}));
    root.add(shock,flash,halo);shock.renderOrder=4;flash.renderOrder=halo.renderOrder=6;
    const b={root,shock,flash,halo,age:0};blasts.push(b);return b;
  }
  function event(e,muzzle){
    const pt=muzzle||effectPoint(e),dir=effectDirection(e),burst=e.Kind==='explosion';
    let b=blasts.find(x=>!x.root.visible);
    if(!b)b=blasts.length<12?wave():blasts.reduce((x,y)=>x.age>y.age?x:y);
    b.age=0;b.burst=burst;b.root.visible=true;b.root.position.copy(pt);
    b.shock.visible=b.flash.visible=b.halo.visible=burst;b.flash.material.rotation=random(0,TAU);
    if(!burst){
      for(let i=0;i<9;i++)add(pt,1,random(.13,.31),random(.19,.53),random(.28,1.75),random(-.31,1.05),0).vel.addScaledVector(dir,-.82);
      for(let i=0;i<12;i++)add(pt,2,random(.025,.076),random(.08,.2),random(.3,2.2),random(-1,2),1).vel.addScaledVector(dir,random(2,5));
      return;
    }
    const incoming=live.get(e.Shot);
    if(incoming){incoming.root.visible=false;live.delete(e.Shot);free.push(incoming);}
    const distance=Math.hypot(pt.x-p.x,pt.y-p.ground-1,pt.z-p.z);
    trauma=min(1,trauma+.93*pow(clamp(1-distance/24,0,1),2));
    lastKick=movie.value;
    for(let i=0;i<24;i++)add(pt,1,random(.5,1.13),random(1.03,2.05),random(1.44,3.9),random(.48,3.91),.49,random(.38,1));
    for(let i=0;i<17;i++)add(pt,0,random(.53,1.2),random(.42,.78),random(.58,3.78),random(-.12,3.8),1);
    for(let i=0;i<26;i++)add(pt,2,random(.026,.105),random(.22,.84),random(2.5,10.5),random(.5,7.7),8.8);
    for(let i=0;i<15;i++)add(pt,3,random(.027,.095),random(.58,1.43),random(2.4,6.76),random(1.3,6.6),12.8);
    if(pt.y<1.6)for(let i=0;i<18;i++){
      const a=add(pt,1,random(.36,.58),random(.52,.97),random(5,8),random(.12,.48),0,.12);a.pos.y=.095;
    }
  }
  function step(dt){
    trauma=max(0,trauma-dt*1.79);
    const [main,fill]=flashLights.value;main.w=fill.w=0;
    let first=0,second=0,active=live.size>0||trauma>0;
    for(const b of blasts){
      if(!b.root.visible)continue;
      active=true;b.age+=dt;const t=b.age/(b.burst?.63:.18);
      if(t>=1){b.root.visible=false;continue;}
      const fade=(1-t)**2,size=b.burst?1:.23,pt=b.root.position;
      b.flash.scale.setScalar(size*(1.3+4.9*min(1,4*t)));b.flash.material.opacity=max(0,1-3.8*t);
      b.halo.scale.setScalar(size*(3.7+3.6*t));b.halo.material.opacity=fade*.91;
      b.shock.scale.setScalar(.16+5.1*(1-(1-t)**3));b.shock.material.uniforms.fade.value=fade;
      const power=(b.burst?2.64:.81)*fade,score=power/(1+.08*pt.distanceToSquared(cam.position));
      if(score>first){fill.copy(main);second=first;first=score;main.set(pt.x,pt.y+.35,pt.z,power);}
      else if(score>second){second=score;fill.set(pt.x,pt.y+.35,pt.z,power);}
    }
    let n=0,d=0;
    // Oldest first, also when the circular buffer wraps during a chain of bursts.
    for(let i=0;i<capacity;i++){
      const a=particles[(cursor+i)%capacity];
      if(a.age>=a.life)continue;
      a.age+=dt;const t=min(1,a.age/a.life);
      a.vel.y-=a.gravity*dt;a.pos.addScaledVector(a.vel,dt);
      if(a.pos.y<.034&&a.vel.y<0){a.pos.y=.034;a.vel.y*=-.31;}
      a.vel.multiplyScalar(Math.exp(-dt*(a.kind<2?1.67:.61)));
      if(a.kind===3){
        if(d>=debris.instanceMatrix.count)continue;
        stamp.position.copy(a.pos);stamp.rotation.set(a.seed+t*14,t*9,a.seed+7*t);
        const r=a.size*min(1,4*(1-t));stamp.scale.set(r,r*.61,r*1.85);stamp.updateMatrix();debris.setMatrixAt(d++,stamp.matrix);
      }else{
        const r=a.size*(a.kind===2?1-t:a.kind===1?.31+1.33*t:.32+1.12*sin(PI*t));
        centers.setXYZW(n,a.pos.x,a.pos.y,a.pos.z,r);styles.setXYZW(n++,t,a.kind,a.seed,a.soot);
      }
    }
    billboards.instanceCount=n;clouds.visible=n>0;debris.count=d;debris.visible=d>0;
    if(n)centers.needsUpdate=styles.needsUpdate=true;
    if(d)debris.instanceMatrix.needsUpdate=true;
    return active||n>0||d>0;
  }
  function shake(camera){
    if(!trauma||overview||reduce.matches)return;
    const t=movie.value-lastKick,amp=trauma*trauma;
    camera.rotateX(amp*.032*cos(75*t));camera.rotateZ(amp*.018*sin(58*t));
    camera.translateX(amp*.045*sin(87*t));camera.updateMatrixWorld();
  }
  return {sync,event,step,shake};
})();
