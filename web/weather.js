const postScene=new T.Scene(), screenCam=new T.OrthographicCamera(-1,1,1,-1,0,2);
const buffer=new T.WebGLRenderTarget(512,512,{samples:4});
buffer.depthTexture=new T.DepthTexture(512,512,T.UnsignedIntType);
const screen={value:new T.Vector2(1,1)};
const glowA=new T.WebGLRenderTarget(512,512,{depthBuffer:false}),glowB=glowA.clone();
const fullVert=`varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`;
function pass(fragmentShader,uniforms){
 const obj=new T.Mesh(plane,new T.ShaderMaterial({vertexShader:fullVert,fragmentShader,uniforms,depthTest:false,depthWrite:false}));
 obj.frustumCulled=false;return obj;
}
const bloom=pass(`varying vec2 st;uniform sampler2D feed;uniform vec2 delta;uniform float threshold;
 void main(){
   vec3 sum=vec3(0.);float total=0.;
   for(int i=-6;i<=6;i++){
    vec3 c=texture2D(feed,st+delta*float(i)).rgb;
    float w=exp(-.060*float(i*i));
    float l=max(c.r,max(c.g,c.b));
    sum+=c*mix(1.,smoothstep(.61,.98,l),threshold)*w;total+=w;
   }
   gl_FragColor=vec4(sum/total,1.);
 }`,{feed:{value:buffer.texture},delta:{value:new T.Vector2()},threshold:{value:1}});
const moonLight={value:0};
const grade=pass(`varying vec2 st;uniform sampler2D feed;uniform sampler2D bloom;uniform vec2 screen;uniform float moonLight;
 void main(){
  vec4 scene=texture2D(feed,st);
  vec2 q=st-.5;q.x*=screen.x/screen.y;
  float f=clamp(1.-.68*length(q*vec2(.83,1.1)),0.,1.);
  vec3 bg=mix(vec3(.031,.049,.114),vec3(.155,.236,.358),f*f);
  bg+=vec3(.033,.021,.028)*st.y;
  bg=mix(bg,vec3(.24,.079,.145)+vec3(.24,.09,.024)*f,moonLight);
  bg-=.08*exp(-dot(q*vec2(1.67,12.)+vec2(0.,4.26),q*vec2(1.67,12.)+vec2(0.,4.26)));
  vec3 c=scene.rgb+bg*(1.-scene.a);
  c+=moonLight*vec3(.095,-.013,.012)*(.32+.68*scene.rgb);
  c+=texture2D(bloom,st).rgb*.213;
  float l=dot(c,vec3(.213,.706,.081));
  c=mix(vec3(l),c,1.135);
  c=(c-.38)*1.052+.38;
  vec3 over=max(vec3(0.),c-.795);
  c=clamp(min(c,vec3(.795))+.214*(1.-exp(-4.99*over)),0.,1.);
  c+=vec3(.008,.007,.022)*(1.-c)*(.9-l);
  float n=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  c+=(n-.5)*.010;
  gl_FragColor=vec4(c,1.);
 }`,{feed:{value:buffer.texture},bloom:{value:glowB.texture},screen,moonLight});
const film=new T.Scene();film.add(grade);postScene.add(bloom);
function lightBlur(){
  const u=bloom.material.uniforms;
  u.feed.value=buffer.texture;u.threshold.value=1;
  u.delta.value.set(1.14/glowA.width,0);renderer.setRenderTarget(glowA);renderer.render(postScene,screenCam);
  u.feed.value=glowA.texture;u.threshold.value=0;u.delta.value.set(0,1.05/glowA.height);
  renderer.setRenderTarget(glowB);renderer.render(postScene,screenCam);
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
    uniforms:{time:movie,screen,depth:{value:buffer.depthTexture},roofCut,rainAnchor},defines:ripples?{RINGS:1}:{},
    transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`attribute vec4 source;uniform float time,roofCut;uniform vec2 screen;uniform vec4 rainAnchor;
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
       opacity*=.68+1.42*lit;
       if(source.y>4.&&roofCut>.5)opacity=0.;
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
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;weather.add(mesh);
}
rainfield(false);rainfield(true);
