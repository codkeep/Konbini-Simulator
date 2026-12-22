// Local +Z is the direction of travel. Rounded shoulders and a bevel keep the
// chevron legible from a shallow chase camera as well as from above.
function questChevron(){
  const s=new T.Shape();
  s.moveTo(-.042,.334);s.quadraticCurveTo(0,.38,.042,.334);
  s.lineTo(.374,-.098);s.quadraticCurveTo(.397,-.125,.377,-.166);
  s.lineTo(.31,-.274);s.quadraticCurveTo(.286,-.31,.248,-.277);
  s.lineTo(.036,-.091);s.quadraticCurveTo(0,-.063,-.036,-.091);
  s.lineTo(-.248,-.277);s.quadraticCurveTo(-.286,-.31,-.31,-.274);
  s.lineTo(-.377,-.166);s.quadraticCurveTo(-.397,-.125,-.374,-.098);s.closePath();
  const geo=new T.ExtrudeGeometry(s,{depth:.048,bevelSegments:2,bevelThickness:.023,bevelSize:.018,curveSegments:3});
  geo.rotateX(-Math.PI/2);geo.rotateY(Math.PI);return geo;
}

function questEffects(map,trail){
  // Only the gameplay camera sees the guide, not the wet-road reflection pass.
  const root=group(scene),beacon=group(root),capacity=16;
  cam.layers.enable(2);root.visible=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),touch=matchMedia('(pointer: coarse)');
  const clock={value:0},power={value:0},end={value:-1};
  const common=`uniform float clock,sunPower,power,ending;
    const vec3 pearl=vec3(1.,.965,.816),gold=vec3(1.,.79,.396),mint=vec3(.384,.989,.872);
    vec3 tone(vec3 c){return c*mix(.93,1.05,sunPower);}`;
  function surface(geometry,vert,frag,count=0){
    const mat=new T.ShaderMaterial({uniforms:{clock,sunPower,power,ending:end},
      vertexShader:common+vert,fragmentShader:common+frag,transparent:true,depthTest:true,depthWrite:false});
    const m=count?new T.InstancedMesh(geometry,mat,count):new T.Mesh(geometry,mat);
    m.layers.set(2);m.frustumCulled=false;m.renderOrder=5;beacon.add(m);return m;
  }
  const tileVert=`varying vec2 st;
    void main(){st=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const arrows=surface(questChevron(),`
    attribute vec2 flow; varying vec4 mark;
    void main(){
      mark=vec4(position.z,normal.y,flow);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`, `varying vec4 mark;
    void main(){
      float head=smoothstep(-.33,.36,mark.x);
      float phase=fract(clock*.56-(mark.z+mark.x)*.145);
      float wave=pow(.5+.5*cos(phase*6.283),4.);
      float streak=1.-smoothstep(.0,.061,abs(phase-.13));
      float rim=1.-smoothstep(.71,1.,mark.y);
      vec3 body=mix(vec3(.084,.667,.682),mint,.34+.47*head+.19*wave);
      body=mix(body,pearl,.48*wave+.4*streak);
      body=mix(body,mix(vec3(.218,.776,.742),pearl,smoothstep(.04,.51,mark.y)),rim);
      float fade=1.-.29*smoothstep(.25,.57,phase)*(1.-smoothstep(.57,.9,phase));
      gl_FragColor=vec4(tone(body),mark.w*min(.97,(.61+.14*head+.26*wave)*fade+.36*rim+.15*streak));
    }`,capacity);
  root.add(arrows);arrows.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const flow=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage);
  arrows.geometry.setAttribute('flow',flow);
  const halo=surface(new T.PlaneGeometry(2,2),tileVert,`varying vec2 st;
    float ring(float d,float width,float aa){return 1.-smoothstep(width,width+aa,abs(d));}
    void main(){
      float r=length(st),angle=atan(st.y,st.x)+clock*.43;
      float aa=clamp(fwidth(r),.002,.035),breath=.5+.5*sin(clock*2.8);
      float ripple=fract(clock*.58),arc=abs(fract(angle*.63662)-.5);
      float ticks=ring(r-.786,.024,aa)*smoothstep(.81,.97,cos(angle*40.));
      float compass=ring(r-.79,.058,aa)*smoothstep(.983,.999,cos(angle*4.));
      float rim=ring(r-.703,.013,aa)+ring(r-.637,.004,aa)*(.42+.36*breath);
      float band=ring(r-.858,.006,aa)*smoothstep(.06,.12,arc);
      float wave=ring(r-.38-.59*ripple,.009,aa)*.55*(1.-ripple);
      float bloom=exp(-abs(r-.694)*18.)*.32+max(0.,.65-r)*.16;
      float a=clamp(rim+wave+bloom+ticks+compass+band,0.,1.)*(.79+.18*breath);
      vec3 col=mix(mint,pearl,min(1.,rim*.65+ticks+band));
      col=mix(col,gold,ending>=0.?1.:clamp(compass+band*.85,0.,1.));
      gl_FragColor=vec4(tone(col),power*a);
    }`);
  halo.rotation.x=-PI/2;
  const beam=surface(new T.PlaneGeometry(1.4,1),tileVert,`varying vec2 st;
    void main(){
      float y=.5+.5*st.y,x=abs(st.x),soft=1.-smoothstep(.0,.94,x);
      float ray=exp(-x*24.)*.28+soft*soft*.29+exp(-abs(x-.44)*52.)*.09;
      vec3 c=ending<0.?mix(mint,pearl,y):gold;
      gl_FragColor=vec4(tone(c),power*ray*pow(1.-y,1.7)*(.87+.13*sin(clock*3.)));
    }`);
  beam.renderOrder=6;
  const stars=surface(new T.PlaneGeometry(1,1),`varying vec2 st;varying float light;
    void main(){
      float id=float(gl_InstanceID),angle=id*2.39996+clock*.22;
      float t=fract(clock*.46+id*.618),r=.25+.43*fract(id*.381);
      if(ending>=0.){t=clamp(ending*(.88+.26*fract(id*.44)),0.,1.);r*=.47+1.64*t;}
      light=sin(3.14159*t);float size=(.049+.082*fract(id*.217))*light;
      float height=ending>=0.?t*(1.13+1.44*fract(id*.72))-.73*t*t:t*1.48;
      vec4 pos=modelViewMatrix*vec4(sin(angle)*r,height+.057,cos(angle)*r,1.);
      pos.xy+=position.xy*size;st=2.*uv-1.;gl_Position=projectionMatrix*pos;
    }`,`varying vec2 st;varying float light;
    void main(){
      vec2 p=abs(st);float k=1.-smoothstep(.32,1.,p.x+p.y+6.*p.x*p.y);
      gl_FragColor=vec4(tone(mix(gold,pearl,.56*k)),light*k*(ending<0.?power:1.));
    }`,32);
  stars.renderOrder=7;
  const stamp=new T.Object3D(),a={},b={},q={};
  const pool=Array.from({length:capacity},()=>({visible:false,x:0,z:0,yaw:0,y:0}));
  const smooth=T.MathUtils.smoothstep;
  function trace(t,dt,length,gain,small){
    const spacing=small?1.38:1.17,limit=small?10:capacity,rate=1-Math.exp(-dt*18);
    let n=0;
    for(let i=0;i<limit;i++){
      const state=pool[i],s=.89+i*spacing+.095*sin(t*3.5-i*.91);
      if(s>length-.43||gain<.01){state.visible=false;continue;}
      trail.sample(s,q);trail.sample(s-.28,a);trail.sample(s+.42,b);
      const yaw=Math.atan2(b.x-a.x,b.z-a.z),old=state.visible&&Math.hypot(q.x-state.x,q.z-state.z)<.84;
      const k=old?rate:1;
      let x=state.x+(q.x-state.x)*k,z=state.z+(q.z-state.z)*k;
      const turn=yaw-state.yaw;
      state.yaw=old?state.yaw+Math.atan2(sin(turn),cos(turn))*k:yaw;
      let scale=clamp(.9+.021*Math.hypot(x-cam.position.x,z-cam.position.z),.86,1.15);
      if(!map.clear(x,z,x,z,.51*scale)){
        x=q.x;z=q.z;scale=.64;
        if(!map.clear(x,z,x,z,.32)){state.visible=false;continue;}
      }
      // Cull a folded-back hairpin instead of drawing two chevrons on top of each other.
      let overlap=false;
      for(let j=0;j<i;j++)if(pool[j].visible&&(x-pool[j].x)**2+(z-pool[j].z)**2<(.46*(scale+pool[j].scale))**2){overlap=true;break;}
      if(overlap){state.visible=false;continue;}
      const y=floorAt(x,z)+.19+.043*sin(t*3.7-s*1.18);
      state.x=x;state.z=z;state.y=max(y-.048,state.y+(y-state.y)*k);state.visible=true;state.scale=scale;
      stamp.position.set(x,state.y,z);stamp.rotation.y=state.yaw;stamp.scale.setScalar(scale);
      stamp.updateMatrix();arrows.setMatrixAt(n,stamp.matrix);
      flow.setXY(n++,s,gain*smooth(length-s,.42,1.09)*(1-smooth(i,limit-4,limit)));
    }
    arrows.count=n;arrows.visible=n>0;
    if(n){arrows.instanceMatrix.needsUpdate=true;flow.needsUpdate=true;}
  }
  function light(to,alpha,age,small){
    power.value=alpha;end.value=age;beacon.visible=alpha>.005||age>=0;
    if(!beacon.visible)return;
    const size=to.action==='door'?.71:to.kind==='item'?.68:.98;
    const r=size*(age<0?1:1-smooth(age,.04,.76));
    beacon.position.set(to.x,floorAt(to.x,to.z,to.deck)+.046,to.z);
    beam.rotation.y=Math.atan2(cam.position.x-to.x,cam.position.z-to.z);
    beam.scale.set(r,(to.height||2.2)*r,1);beam.position.y=beam.scale.y*.5;
    halo.scale.setScalar(r);halo.visible=beam.visible=r>.005;
    stars.count=age>=0?(small?18:32):(small?6:11);
  }
  function draw(t,dt,to,d,length,gain){
    const small=innerWidth<720||touch.matches;
    root.visible=true;clock.value=reduced.matches?0:t;
    trace(clock.value,dt,length,gain*smooth(length,1.2,2.58)*(1-smooth(d,33,42)),small);
    light(to,gain*(1-smooth(d,4.8,10)),-1,small);
  }
  function finish(to,age){
    root.visible=true;arrows.visible=false;clock.value=age;
    light(to,1-smooth(age,.4,.95),age,innerWidth<720);
  }
  return {draw,finish,hide(){root.visible=false},reset(){for(const item of pool)item.visible=false}};
}
