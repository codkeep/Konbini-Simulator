const postScene=new T.Scene(), screenCam=new T.OrthographicCamera(-1,1,1,-1,0,2);
const buffer=new T.WebGLRenderTarget(512,512,{samples:0});
buffer.depthTexture=new T.DepthTexture(512,512,T.UnsignedIntType);
const screen={value:new T.Vector2(1,1)};
const glowA=new T.WebGLRenderTarget(512,512,{depthBuffer:false}),glowB=glowA.clone();
const sunFrame={value:new T.Vector4()},sunEye=v(),sunMist=glowA.clone();
const fullVert=`varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`;
function pass(fragmentShader,uniforms){
 const obj=new T.Mesh(plane,new T.ShaderMaterial({vertexShader:fullVert,fragmentShader,uniforms,depthTest:false,depthWrite:false}));
 obj.frustumCulled=false;return obj;
}
const bloom=pass(`varying vec2 st;uniform sampler2D feed,depth;uniform vec2 delta;uniform float threshold,summer;
 void main(){
   vec3 sum=vec3(0.);float total=0.,opening=0.;
   for(int i=-6;i<=6;i++){
    vec2 p=st+delta*float(i);vec4 tap=texture2D(feed,p);vec3 c=tap.rgb;
    float w=exp(-.060*float(i*i));
    float l=max(c.r,max(c.g,c.b));
    float mask=mix(smoothstep(.61,.98,l),smoothstep(.69,.975,dot(c,vec3(.32,.54,.14))),summer);
    sum+=c*mix(1.,mask,threshold)*w;total+=w;
    if(threshold<.5)opening+=tap.a*w;
   }
   // Carry sky coverage in the bloom alpha so only gaps in the silhouettes
   // scatter light. Clear depth is 1; the sky plane never writes depth.
   float visible=opening/total;
   if(threshold>.5&&summer>.001){
     visible=0.;
     for(int i=-2;i<=2;i++)visible+=.2*step(.999999,texture2D(depth,st+delta*.52*float(i)).x);
   }
   gl_FragColor=vec4(sum/total,visible);
 }`,{feed:{value:buffer.texture},depth:{value:buffer.depthTexture},delta:{value:new T.Vector2()},threshold:{value:1},summer});
const shaftScene=new T.Scene();
const shafts=pass(`varying vec2 st;uniform sampler2D glow;uniform vec4 sunFrame;uniform vec2 screen;
 void main(){
   vec2 toSun=sunFrame.xy-st;
   vec2 axis=toSun*vec2(screen.x/screen.y,1.);
   float reach=length(axis);
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   float scatter=0.,weight=0.;
   for(int i=0;i<18;i++){
     float t=(float(i)+jitter)/18.;
     vec2 sampleUV=st+toSun*(t*.91);
     vec4 light=texture2D(glow,sampleUV);
     float w=(1.-.56*t)*smoothstep(-.01,.035,min(min(sampleUV.x,1.-sampleUV.x),min(sampleUV.y,1.-sampleUV.y)));
     scatter+=w*light.a*(.44+.56*light.g);weight+=w;
   }
   float theta=atan(axis.y,axis.x);
   float breaks=.72+.15*sin(theta*21.+.67*sin(theta*8.))+.13*cos(theta*46.+sin(theta*13.));
   float rays=scatter/max(weight,.01)*breaks*exp(-2.12*reach);
   float disc=texture2D(glow,clamp(sunFrame.xy,0.,1.)).a;
   float veil=disc*exp(-reach*5.4);
   gl_FragColor=vec4(rays,veil,0.,1.);
 }`,{glow:{value:glowB.texture},sunFrame,screen});
shaftScene.add(shafts);
const moonLight={value:0},postEffects={value:1},rainDetails={value:1},rainLayers=[];
const grade=pass(`varying vec2 st;uniform sampler2D feed,bloom,shafts,depth;uniform vec4 sunFrame;uniform vec2 screen;uniform float moonLight,summer,sunPower,twilight,lampsOn,postEffects;
 void main(){
  vec4 scene=texture2D(feed,st);
   // The scene is rendered into an offscreen target, so renderer MSAA cannot
   // cover its final edge. A small FXAA pass keeps orientation changes and
   // adaptive-resolution steps from exposing hard geometry stair-stepping.
   vec2 inv=1./max(screen,vec2(1.));
   vec3 nw=texture2D(feed,st+vec2(-1.,-1.)*inv).rgb;
   vec3 ne=texture2D(feed,st+vec2(1.,-1.)*inv).rgb;
   vec3 sw=texture2D(feed,st+vec2(-1.,1.)*inv).rgb;
   vec3 se=texture2D(feed,st+vec2(1.,1.)*inv).rgb;
   float lc=dot(scene.rgb,vec3(.299,.587,.114));
   float lnw=dot(nw,vec3(.299,.587,.114)),lne=dot(ne,vec3(.299,.587,.114));
   float lsw=dot(sw,vec3(.299,.587,.114)),lse=dot(se,vec3(.299,.587,.114));
   float lmin=min(lc,min(min(lnw,lne),min(lsw,lse))),lmax=max(lc,max(max(lnw,lne),max(lsw,lse)));
   vec2 dir=vec2(-((lnw+lne)-(lsw+lse)),((lnw+lsw)-(lne+lse)));
   float reduce=max((lnw+lne+lsw+lse)*.03125,.0078125);
   dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+reduce),vec2(-8.),vec2(8.))*inv;
   vec3 aa=.5*(texture2D(feed,st+dir*(1./3.-.5)).rgb+texture2D(feed,st+dir*(2./3.-.5)).rgb);
   vec3 wide=.5*aa+.25*(texture2D(feed,st+dir*(0./3.-.5)).rgb+texture2D(feed,st+dir*(3./3.-.5)).rgb);
   vec3 anti=(dot(wide,vec3(.299,.587,.114))<lmin||dot(wide,vec3(.299,.587,.114))>lmax)?aa:wide;
  vec2 q=st-.5;q.x*=screen.x/screen.y;
  float f=clamp(1.-.68*length(q*vec2(.83,1.1)),0.,1.);
  vec3 bg=mix(vec3(.031,.049,.114),vec3(.155,.236,.358),f*f);
  bg+=vec3(.033,.021,.028)*st.y;
  bg=mix(bg,vec3(.24,.079,.145)+vec3(.24,.09,.024)*f,moonLight);
  bg-=.08*exp(-dot(q*vec2(1.67,12.)+vec2(0.,4.26),q*vec2(1.67,12.)+vec2(0.,4.26)));
   vec3 c=anti+bg*(1.-scene.a);
  c+=moonLight*vec3(.095,-.013,.012)*(.32+.68*scene.rgb);
  vec3 halo=texture2D(bloom,st).rgb*postEffects;
  c+=halo*mix(.074,.213,lampsOn)*(1.-summer);
  if(summer>.001){
    float lum=dot(c,vec3(.23,.68,.09));
    float shadow=1.-smoothstep(.04,.63,lum),light=smoothstep(.53,.99,lum);
    vec3 pale=c*vec3(.997,1.008,1.014)+shadow*vec3(.025,.026,.047);
    pale+=vec3(.035,.009,-.018)*light;
    pale=mix(pale,vec3(lum),.043*light*light);
    // Keep the narrow halo, but gently roll the highlights off on white clouds.
    pale+=halo*vec3(.177,.153,.139)*(1.-.85*light)*(1.+.45*lampsOn);
    if(sunFrame.z>.001){
      vec2 beam=texture2D(shafts,st).rg;
      float z=texture2D(depth,st).r;
      float distanceToEye=sunFrame.w/max(.00001,1.-z);
      float volume=smoothstep(.45,10.,distanceToEye);
      float radiance=(.27*beam.x*volume+.118*beam.y)*sunFrame.z;
      pale+=vec3(1.,.824,.589)*radiance*(1.-.59*light)*postEffects;
    }
    pale*=1.-.076*smoothstep(.25,1.,length(st-.5)*1.46);
    c=mix(c,pale,summer);
  }
  float l=dot(c,vec3(.213,.706,.081));
  // Tint the middle values, leaving bright shop signs and gun flashes legible.
  float tone=smoothstep(.03,.33,l)*(1.-smoothstep(.62,.96,l));
  c+=tone*(vec3(-.023,-.009,.029)*(1.-sunPower)+vec3(.067,.012,-.024)*twilight);
  c=mix(vec3(l),c,mix(1.135,1.062,summer));
  c=(c-.38)*mix(1.052,1.029,summer)+.38;
  vec3 over=max(vec3(0.),c-.795);
  c=clamp(mix(min(c,vec3(.795))+.214*(1.-exp(-4.99*over)),c,.46*summer),0.,1.);
  c+=vec3(.008,.007,.022)*(1.-c)*(.9-l);
  float n=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  c+=(n-.5)*.010;
  gl_FragColor=vec4(c,1.);
 }`,{feed:{value:buffer.texture},bloom:{value:glowB.texture},shafts:{value:sunMist.texture},depth:{value:buffer.depthTexture},sunFrame,screen,moonLight,summer,sunPower,twilight,lampsOn,postEffects});
const film=new T.Scene();film.add(grade);postScene.add(bloom);
function lightBlur(){
  if(postEffects.value<.5){sunFrame.value.z=0;return;}
  const u=bloom.material.uniforms;
  u.feed.value=buffer.texture;u.threshold.value=1;
  u.delta.value.set(1.14/glowA.width,0);renderer.setRenderTarget(glowA);renderer.render(postScene,screenCam);
  u.feed.value=glowA.texture;u.threshold.value=0;u.delta.value.set(0,1.05/glowA.height);
  renderer.setRenderTarget(glowB);renderer.render(postScene,screenCam);
  const sun=sunFrame.value;sun.z=0;
  const strength=T.MathUtils.smoothstep(sunlight.value.y,0,.17)*sunPower.value;
  if(overview||summer.value<.002||strength<.001)return;
  sunEye.copy(sunlight.value).transformDirection(cam.matrixWorldInverse);
  if(sunEye.z>=-.1)return;
  sunEye.applyMatrix4(cam.projectionMatrix);
  sun.set(.5+.5*sunEye.x,.5+.5*sunEye.y,strength*clamp((1.39-max(abs(sunEye.x),abs(sunEye.y)))/.39,0,1),cam.near);
  if(sun.z>.001){renderer.setRenderTarget(sunMist);renderer.render(shaftScene,screenCam);}
}
const roofCut={value:0};
const rainAnchor={value:new T.Vector4()};
function rainfield(ripples){
  const total=ripples?2810:5640;
  const g=new T.InstancedBufferGeometry();g.copy(plane);g.instanceCount=total;
  const a=[];
  for(let i=0;i<total;i++){
    const x=rnd(-13.92,13.92),z=rnd(-13.92,13.92);
    let y=onPavement(x,z)||x>=-7&&x<4.12&&z<3.05&&z>-5.47?.166:.018;
    if(x>9.87&&x<13.09&&z>1.2&&z<5.9)y=.268;
    if(x>-6.091&&x<2.915&&z<1.38&&z>-5.427)y=4.017;
    a.push(x,y,z,rnd());
  }
  g.setAttribute('source',new T.InstancedBufferAttribute(new Float32Array(a),4));
  const m=new T.ShaderMaterial({
    uniforms:{time:movie,screen,depth:{value:buffer.depthTexture},roofCut,rainAnchor,summer},defines:ripples?{RINGS:1}:{},
    transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`attribute vec4 source;uniform float time,roofCut,summer;uniform vec2 screen;uniform vec4 rainAnchor;
      varying vec2 st;varying float opacity;varying vec3 tint;
      void main(){
       st=uv;vec3 p=source.xyz;float s=source.w;
       if(rainAnchor.w>1.)p.xz*=${(half/14).toFixed(4)};else p.xz+=28.*floor((rainAnchor.xz-p.xz)/28.+.5);
       if(max(abs(p.x),abs(p.z))>${half.toFixed(1)}){gl_Position=vec4(2.,2.,2.,1.);return;}
       if(max(abs(p.x),abs(p.z))>14.||rainAnchor.w>1.)p.y=.018;
       float shift=fract(s*413.14);
       #ifdef RINGS
        float t=fract(s+time*(.58+.52*shift))*2.36;
        float r=(.059+.107*fract(s*87.))*min(1.,t+.1);
        p.xz+=position.xy*r*2.;
        opacity=max(0.,1.-t)*.65;
        if(p.y>4.)opacity*=.6;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
       #else
        float t=fract(s-time*(.77+.51*shift));
        float h=t*(8.8-p.y);p+=vec3(h*-.116,h,h*.064);
        float lift=rainAnchor.w>1.?0.:max(0.,rainAnchor.y-1.);p.y+=lift;
        float l=.11+.207*fract(s*431.);
        p+=position.y*vec3(-.116,1.,.064)*l;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_Position.x+=position.x*gl_Position.w*max(1.8,min(screen.x,screen.y)*.00230)/screen.x;
        opacity=(.15+.44*shift)*(1.-smoothstep(5.6,8.65,p.y-lift))*smoothstep(.002,.14,h);
       #endif
       float lit=1.-smoothstep(.0,1.9,length(p.xz-vec2(4.68,2.25)));
       tint=mix(vec3(.57,.79,1.),vec3(1.,.84,.52),lit);
       opacity*=(.68+1.42*lit)*(1.-summer);
       if(source.y>4.&&roofCut>.5)opacity=0.;
       ${district.line.sites.map(({x,z,outline})=>{
         const [u,v]=outline[0];
         return `if(all(lessThan(abs(p.xz-vec2(${x},${z})),vec2(${-u},${-v})))&&p.y<7.5)opacity=0.;`;
       }).join('\n')}
      }`,
    fragmentShader:`uniform sampler2D depth;uniform vec2 screen;varying vec2 st;
      varying float opacity;varying vec3 tint;
      void main(){
       if(opacity<=.001||gl_FragCoord.z>texture2D(depth,gl_FragCoord.xy/screen).r+.000001)discard;
       #ifdef RINGS
        float r=length(st-.5);float k=fwidth(r);
        float a=1.-smoothstep(.012,.024+k,abs(r-.382));
        a*=min(1.,.075/k);
       #else
        float a=smoothstep(0.,.41,st.y)*(1.-smoothstep(.76,1.,st.y))*(1.-abs(st.x-.5)*1.64);
       #endif
       gl_FragColor=vec4(tint,a*opacity);
      }`
  });
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;weather.add(mesh);rainLayers.push({mesh,ripples});
}
rainfield(false);rainfield(true);
function setRainDetails(enabled){
  rainDetails.value=Number(!!enabled);
  for(const layer of rainLayers)if(layer.ripples)layer.mesh.visible=rainDetails.value>.5;
}
