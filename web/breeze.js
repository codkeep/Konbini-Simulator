// One cutout draw for the sunlit fringe of the cherry trees. The solid boughs
// underneath keep their silhouette when the flower detail recedes.
function blossomLight(motion){
  const saved=seed,tufts=[],facing=[];
  seed=18523;
  const flowers=tex(192,192,g=>{
    for(let i=0;i<95;i++){
      const a=rnd(0,TAU),r=78*sqrt(rnd()),x=96+r*cos(a),y=96+r*sin(a),s=rnd(4,11);
      g.fillStyle=pick(['#ffcada','#ffdeea','#f9adc8','#ffc2d3','#fff2ea']);
      for(let j=0;j<5;j++){
        const t=a+TAU*j/5;
        g.beginPath();g.ellipse(x+.64*s*cos(t),y+.64*s*sin(t),.73*s,.49*s,t,0,TAU);g.fill();
      }
      disc(g,x,y,s*.27,'#f992ac');disc(g,x-1,y-1,s*.13,'#ffe3ac');
    }
  });
  for(const b of blossomBoughs){
    const start=rnd(0,TAU);
    for(let i=0;i<39;i++){
      const a=start+i*2.4,h=(i+.5)/19.5-1,r=sqrt(1-h*h),dx=r*cos(a),dz=r*sin(a);
      tufts.push(b.x+1.04*dx,b.y+.68*h,b.z+dz,rnd(.64,1.16));
      facing.push(dx,h,dz,rnd(0,TAU));
    }
  }
  seed=saved;
  const geo=new T.InstancedBufferGeometry().copy(plane);
  geo.instanceCount=tufts.length/4;
  geo.setAttribute('tuft',new T.InstancedBufferAttribute(new Float32Array(tufts),4));
  geo.setAttribute('facing',new T.InstancedBufferAttribute(new Float32Array(facing),4));
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{flowers:{value:flowers},motion,cover,...daylightUniforms},alphaToCoverage:true,
    vertexShader:`attribute vec4 tuft,facing;uniform float motion;
      varying vec2 st;varying vec3 wp,tint;${daylightShader}
      void main(){
        wp=tuft.xyz;st=uv;
        float fade=1.-smoothstep(35.,63.,distance(wp,cameraPosition));
        if(fade<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
        float a=facing.w+.08*motion*sin(1.8*solarTime+wp.x+.72*wp.z);
        vec2 offset=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
        wp+=vec3(offset*tuft.w*fade,0.)*mat3(viewMatrix);
        float sun=dot(facing.xyz,sunlight),light=cloudLight(tuft.xyz);
        float high=smoothstep(-.6,.87,.62*sun+.67*facing.y+.25*(tuft.y-3.55));
        vec3 pink=mix(vec3(.73,.56,.83),vec3(1.15,1.04,.98),high);
        float edge=1.-smoothstep(.0,.52,abs(dot(normalize(cameraPosition-wp),facing.xyz)));
        pink+=vec3(.21,.19,.086)*edge*smoothstep(-.46,.48,sun);
        tint=skyWash(pink*mix(vec3(.48,.46,.71),vec3(.88+.12*light),sunPower*mix(.72,1.,summer)),wp);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`uniform sampler2D flowers;varying vec2 st;varying vec3 wp,tint;${aperture}
      void main(){
        vec4 petal=texture2D(flowers,st);if(petal.a<.22)discard;
        reveal(wp);gl_FragColor=vec4(petal.rgb*tint,smoothstep(.22,.67,petal.a));
      }`
  }));
  mesh.frustumCulled=false;island.add(mesh);
}

// One depth-tested draw for the entire breeze. The near field wraps in world
// space, so moving the camera reveals new particles instead of dragging them.
const seaBreeze=(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),oldSeed=seed;
  seed=40531;
  const origins=[],params=[];
  function add(kind,x,y,z){
    origins.push(x,y,z,kind);params.push(rnd(),rnd(),rnd(),rnd());
  }
  for(const [kind,count] of [[0,390],[1,54],[2,36]]){
    for(let j=0;j<count;j++)add(kind,rnd(-10,10),rnd(-4,4),rnd(-10,10));
  }
  for(const site of blossomSites){
    for(let i=0;i<26;i++)add(3,site.x+rnd(-1,1),site.y+rnd(-.59,.38),site.z+rnd(-1,1));
  }
  // Restrict specular stars to the surf and open water. Inner channels get
  // smaller, sparser highlights to keep the pier reflections legible.
  const coast=district.coast;
  for(const [j,[x,z]] of coast.entries()){
    const [a,b]=coast[(j+1)%coast.length],dx=a-x,dz=b-z,len=Math.hypot(dx,dz);
    const outer=abs(x+a)===2*half||abs(z+b)===2*half;
    for(let k=0;k<len*(outer?1.1:.46);k++){
      const along=rnd(.02,.98),away=(outer?rnd(12.5,49):rnd(2,9))/len;
      add(4,x+dx*along+dz*away,seaside.waterLevel+.034,z+dz*along-dx*away);
    }
  }
  seed=oldSeed;
  const geo=new T.InstancedBufferGeometry().copy(plane);
  geo.instanceCount=origins.length/4;
  geo.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(origins),4));
  geo.setAttribute('params',new T.InstancedBufferAttribute(new Float32Array(params),4));
  const seaAir={value:0},cabin={value:0},motion={value:1};
  blossomLight(motion);
  const mat=new T.ShaderMaterial({
    uniforms:{summer,solarTime:movie,sunlight,sunPower,seaAir,cabin,motion,screen},
    transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
    vertexShader:`attribute vec4 origin,params;
      uniform float solarTime,summer,sunPower,seaAir,cabin,motion;uniform vec3 sunlight;uniform vec2 screen;
      varying vec2 coord;varying vec3 tint;varying float family,alpha;
      void main(){
        vec3 p=origin.xyz;float kind=origin.w;
        float t=solarTime,seed=params.x*6.283185,spin=t*(.76+params.y*.87)+seed;
        float gust=sin(.74*t+seed+origin.x*.18);
        vec2 q=position.xy*2.;float size=1.,angle=0.,opacity=1.,farLimit=17.;
        vec2 extent=vec2(1.);
        if(kind<2.5){
          vec3 drift=vec3(-.89,.07,.32)*t*(.39+.55*params.z);
          if(kind>.5)drift+=vec3(-.81,-.31,.23)*t;
          if(kind>1.5)drift=vec3(-2.74,.02,1.45)*t;
          p+=drift+vec3(.42*gust,.21*sin(spin),.5*cos(.82*spin));
          vec3 cell=vec3(20.,8.,20.);
          p+=cell*floor((cameraPosition-p)/cell+.5);
          vec3 edge=abs(cameraPosition-p)/cell;
          opacity=1.-smoothstep(.32,.5,max(edge.y,max(edge.x,edge.z)));
          float porch=kind<.5?.58*(1.-smoothstep(2.,6.,length(p-vec3(-.8,2.54,1.63)))):0.;
          opacity*=smoothstep(.01,.29,p.y)*(1.-cabin)*mix(porch,1.,summer);
        }else if(kind<3.5){
          float age=fract(params.z+t*(.099+.057*params.y));
          p+=vec3(-age*5.73+gust*.71,.14*sin(2.*spin)-origin.y*age,age*2.87+.68*cos(spin));
          opacity=smoothstep(.0,.12,age)*(1.-smoothstep(.83,1.,age))*(.24+.76*summer);
          farLimit=32.;
        }else{
          p.xz+=vec2(.12*gust,.065*sin(spin));farLimit=78.;
        }
        vec3 rel=p-cameraPosition;
        float dist=length(rel);
        // Let drifting particles fade into clear sky, keeping tree petals and sea glints.
        if(kind<2.5)opacity*=1.-smoothstep(.025,.29,rel.y/max(dist,.001));
        opacity*=smoothstep(.55,1.73,dist)*(1.-smoothstep(farLimit*.6,farLimit,dist));
        if(dist<2.6&&kind>2.5)opacity*=1.-cabin;
        vec4 eye=viewMatrix*vec4(p,1.);
        if(eye.z>-.1||opacity<.005){gl_Position=vec4(2.,2.,2.,1.);return;}
        float back=max(0.,dot(rel/dist,sunlight));
        float pixel=2.*abs(eye.z)/(projectionMatrix[1].y*screen.y);
        if(kind<.5){
          size=clamp(.011+.024*params.w,1.55*pixel,5.3*pixel);
          tint=mix(vec3(1.,.818,.582),vec3(1.,.992,.922),params.y);
          opacity*=(.4+.6*back)*(.56+.44*sin(spin*1.58))*.94;
        }else if(kind<1.5||kind>2.5&&kind<3.5){
          angle=spin+gust;size=.029+.047*params.w;
          extent=vec2(.36+.42*abs(cos(1.43*spin)),1.);
          tint=mix(vec3(1.,.483,.651),vec3(1.,.838,.888),.5+.5*sin(2.*spin));
          opacity*=.86;
        }else if(kind<2.5){
          vec3 wind=mat3(viewMatrix)*vec3(-.91,.06,.40);
          angle=atan(wind.y,wind.x)+.07*gust;
          size=.24+.86*params.z;extent=vec2(length(wind.xy),max(.042,2.5*pixel/size));
          tint=vec3(.89,.98,1.);opacity*=seaAir*(.18+.17*gust);
        }else{
          float pulse=pow(max(0.,sin(t*(1.32+1.16*params.y)+seed*3.)),8.);
          size=clamp(.071+.16*params.w,3.5*pixel,13.*pixel)*(.48+.52*pulse);
          extent=vec2(1.42,1.);angle=.13+.09*gust;
          tint=vec3(1.,.985,.897);opacity*=pulse*summer*(.54+.46*back);
        }
        eye.xy+=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(q*extent*size);
        gl_Position=projectionMatrix*eye;
        tint*=mix(vec3(.56,.69,.92),vec3(1.),sunPower);
        coord=q;family=kind;alpha=opacity*motion;
      }`,
    fragmentShader:`varying vec2 coord;varying vec3 tint;varying float family,alpha;
      void main(){
        vec2 q=coord;vec3 color=tint;float coverage;
        if(family<.5){
          coverage=.7*exp(-9.*dot(q,q))+.3*exp(-3.8*dot(q,q));
        }else if(family<1.5||family>2.5&&family<3.5){
          q.x+=.2*(q.y*q.y-.47);
          float notch=.28*(1.-smoothstep(.0,.31,abs(q.x)))*smoothstep(.37,.72,q.y);
          float edge=length(vec2(q.x*(1.25-.32*q.y),q.y+notch));
          coverage=1.-smoothstep(.78,.86+min(.28,fwidth(edge)),edge);
          color=mix(color,vec3(1.,.941,.902),.44*smoothstep(-.47,.63,q.x+.24*q.y));
        }else if(family<2.5){
          float stroke=abs(q.y+.33*q.x*q.x);
          coverage=(1.-smoothstep(.035,.23+fwidth(stroke),stroke))*(1.-q.x*q.x);
        }else{
          vec2 u=abs(q);float r=length(q);
          coverage=(1.-smoothstep(.05,.61,17.*u.x*u.y+.53*r))*(1.-smoothstep(.47,1.,r));
          coverage=max(coverage,exp(-12.*r*r));
        }
        gl_FragColor=vec4(color,alpha*coverage);
      }`
  });
  const field=new T.Mesh(geo,mat);field.renderOrder=2;field.frustumCulled=false;
  // As part of the main pass only, particles never feed back through the sea.
  foundation.add(field);
  function update(){
    field.visible=!overview&&!p.inside&&moonLight.value<.99&&!reduced.matches;
    motion.value=reduced.matches?0:1-moonLight.value;
    seaAir.value=seaside.surf;
    cabin.value=p.rail?1:p.vehicle?.spec&&p.vehicle.spec.model!=='convertible'?eyeBlend:0;
  }
  return {update};
})();
