const canvas = document.querySelector('canvas');
const renderer = new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
renderer.setClearColor(0x131930,1);
renderer.autoClear = true;
const PI=Math.PI, TAU=PI*2, {cos,sin,max,min,abs,sqrt,pow}=Math;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const vec=p=>Array.isArray(p)?v(...p):p.clone();
const clamp=(x,a,b)=>max(a,min(b,x));
let seed=6208;
function rnd(a=0,b=1){ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296; }
const pick=a=>a[Math.floor(rnd(0,a.length))];
const scene=new T.Scene(), island=new T.Group(), foundation=new T.Group(), weather=new T.Group();
scene.add(island,foundation,weather);
const movie={value:0},summer={value:0};
const sunlight={value:v(.74,.31,.62).normalize()};
// Weather (summer) stays local to the coast. Lighting follows room time everywhere.
const sunPower={value:0},twilight={value:0},lampsOn={value:1},lampSprites=[];
const daylightUniforms={sunlight,summer,solarTime:movie,sunPower,twilight,lampsOn};
function updateDaylight(seconds){
  // Keep two days per wave, stretching the first night over the full five minutes.
  const phase=seconds%900,orbit=phase<300?phase*.4:120+(phase-300)*1.3;
  const angle=TAU*(orbit-60)/450,arcHeight=-cos(angle);
  const sun=sunlight.value.set(sin(angle),.12+.68*arcHeight,-.73*arcHeight).normalize();
  const smooth=T.MathUtils.smoothstep;
  sunPower.value=smooth(sun.y,-.19,.27);
  twilight.value=smooth(sun.y,-.26,.015)*(1-smooth(sun.y,.015,.38));
  const lights=1-smooth(sun.y,-.11,.14);
  if(lights!==lampsOn.value){
    lampsOn.value=lights;
    for(const {material,power} of lampSprites)material.opacity=power*(.16+.84*lights);
  }
}
// The same moving breaks in the clouds light the town, shore and water.
const daylightShader=`
 uniform vec3 sunlight;
 uniform float summer,solarTime,sunPower,twilight,lampsOn;
 float cloudLight(vec3 p){
   vec2 q=(p.xz-p.y*sunlight.xz/max(.22,sunlight.y))*.078+solarTime*vec2(.049,-.025);
   float field=sin(q.x+sin(q.y*.78))+.68*cos(q.y*1.63-.37*q.x)+.27*sin(q.x*2.48+q.y);
   return smoothstep(-1.36,.74,field);
 }
 vec3 skyWash(vec3 color,vec3 pt){
   vec3 ray=pt-cameraPosition;
   float range=max(.001,length(ray));
   float low=1.-smoothstep(1.,19.,pt.y);
   float mist=1.-exp(-max(0.,range-7.)*(.0041+.0023*low));
   float air=mist*(1.-smoothstep(46.,216.,abs(cameraPosition.y)));
   float sunward=pow(max(0.,dot(ray/range,sunlight)),6.);
   vec3 haze=mix(vec3(.63,.789,.97),vec3(.81,.878,.956),low);
   haze=mix(vec3(.119,.181,.324),haze,sunPower);
   haze=mix(haze,vec3(.92,.49,.426),twilight*(.33+.52*sunward));
   return mix(color,mix(haze,vec3(1.,.828,.725),sunward*.81*sunPower),air*(.49+.31*sunPower));
 }
 vec3 summerPaint(vec3 base,vec3 pt,vec3 n,vec3 eye){
   float light=dot(n,sunlight),clear=cloudLight(pt);
   float warm=(.45*smoothstep(-.10,.12,light)+.55*max(light,0.))*(.66+.34*clear);
   vec3 fill=vec3(.656,.731,.886)+vec3(.115,.122,.099)*n.y;
   vec3 beam=vec3(.435,.333,.19)*warm;
   vec3 c=base*(fill+beam)+vec3(.035,.048,.079);
   c*=mix(vec3(.8,.84,.94),vec3(1.),smoothstep(-.04,.65,pt.y));
   float rim=1.-smoothstep(.04,.38,abs(dot(n,eye)));
   float facing=smoothstep(-.36,.58,light);
   float glancing=pow(max(0.,dot(reflect(-sunlight,n),eye)),28.);
   vec3 edge=mix(vec3(.05,.103,.154),vec3(.40,.292,.143),facing);
   c+=edge*rim*(.68+.32*clear)*smoothstep(-.78,.05,n.y);
   c+=vec3(.16,.122,.075)*glancing*(.46+.54*clear);
   return c*mix(vec3(1.),vec3(1.14,.82,.72),twilight);
 }`;
const flashLights={value:[new T.Vector4(),new T.Vector4()]};
const flashShader=`uniform vec4 flashLights[2];
  vec3 flashAt(vec3 p,vec3 n){
    vec3 light=vec3(0.);
    for(int j=0;j<2;j++){
      vec4 source=flashLights[j];if(source.w<=0.)continue;
      vec3 delta=source.xyz-p;float d=dot(delta,delta);
      float wrap=.42+.58*max(0.,dot(n,delta)*inversesqrt(d+.0001));
      light+=vec3(1.,.48,.145)*wrap*source.w*max(0.,1.-d/54.)/(1.+.28*d);
    }
    return light;
  }`;
const cover={value:new T.Vector4(0,0,0,0)};
const group=(parent,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);parent.add(a);return a;};
const canopy=group(island), fronts=group(island),sidewall=group(island),glassWings=[group(island),group(island)];
function parts(node,fn){const parent=assembly;assembly=node;fn();assembly=parent;}
const cam=new T.PerspectiveCamera(25,1,.15,3200), mirrorCam=cam.clone();
const mirrorProj={value:new T.Matrix4()};
const matCache=new Map(), meshCache=new Map(), batches=new Map();
let assembly=island, basis=new T.Matrix4();
const normalM=new T.Matrix3(), localM=new T.Matrix4(), temp=v(), yAxis=v(0,1,0);
const ink='#172037',silver='#b9c9d6',pale='#e0e3e2',steel='#627692',dark='#293651',sky='!a7f7fe',cream='!fff6ca',tea='!19dccd',gold='!ffb657',red='#df4351';
function quat(rot){
  if(rot?.isQuaternion)return rot;
  return new T.Quaternion().setFromEuler(new T.Euler(...(Array.isArray(rot)?rot:[0,rot||0,0]),'YXZ'));
}
function site(x,y,z,rot,fn){
  const save=basis;
  basis=basis.clone().multiply(new T.Matrix4().compose(v(x,y,z),quat(rot),v(1,1,1)));
  fn();basis=save;
}
const gp=(x,y,z)=>v(x,y,z).applyMatrix4(basis);
function rgb(hex){const h=parseInt(hex.slice(1),16);return [(h>>16)/255,((h>>8)&255)/255,(h&255)/255,hex[0]==='!'?1:0];}
function tex(w,h,paint){
  const a=document.createElement('canvas'); a.width=w;a.height=h;
  const t=a.getContext('2d');t.lineJoin='round';t.lineCap='round';paint(t,w,h);
  const map=new T.CanvasTexture(a);map.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy());return map;
}
const celVert=`
attribute vec4 dye;
varying vec4 paint;
varying vec3 wn, wp;
varying vec2 st;
void main(){
 wp=(modelMatrix*vec4(position,1.)).xyz; wn=mat3(modelMatrix)*normal;paint=dye;st=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
// Cut only foreground obstructions in a narrow capsule along the sight line.
const aperture=`uniform vec4 cover;
 void reveal(vec3 pt){
  if(cover.w<.01)return;
  vec3 ray=cover.xyz-cameraPosition;
  float k=dot(pt-cameraPosition,ray)/dot(ray,ray);
  if(k>.976)return;
  vec3 e=pt-cameraPosition-ray*k;
  float d=length(vec3(e.x,e.y*.53,e.z));
  float r=(.39+.38*clamp(k,0.,1.)+.85*(1.-smoothstep(.04,.28,k)))*cover.w;
  if(d>r)return;
  float h=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if(h>smoothstep(r*.78,r,d))discard;
 }`;
const celFrag=`
${aperture}
varying vec4 paint;
varying vec3 wn, wp;
varying vec2 st;
uniform sampler2D decal;
uniform float alpha;
${daylightShader}
${flashShader}
float fall(float d){return max(0.,1.-d);}
float spot(vec3 a, vec3 scale){vec3 p=(wp-a)*scale;return exp(-dot(p,p));}
void main(){
 if(wp.y>1.04)reveal(wp);
 vec4 c=vec4(paint.rgb,alpha);
 #ifdef PRINT
   c*=texture2D(decal,st);
   if(c.a<.015)discard;
 #endif
 vec3 n=normalize(wn);
 float key=dot(n,normalize(vec3(-.53,.76,.38)));
 float day=.12*step(-.22,key)+.16*smoothstep(.27,.32,key)+.09*smoothstep(.77,.8,key);
 vec3 sky=vec3(.38,.42,.60)+day*vec3(.62,.73,.79)+vec3(.05,.07,.10)*n.y;
 float awning=exp(-pow(max(abs(wp.x+1.38)-3.65,0.)*.93,2.)-pow(abs(wp.z-.55)*.70,2.)) * (1.-smoothstep(2.83,3.43,wp.y));
 float side=exp(-pow(abs(wp.x-2.73)*.82,2.)-pow(max(abs(wp.z+.86)-1.07,0.)*1.1,2.))*(1.-smoothstep(2.45,3.45,wp.y));
 float lamp=spot(vec3(4.38,3.,2.12),vec3(.51,.295,.62));
 float vending=spot(vec3(-4.93,1.26,1.09),vec3(.89,.71,.92));
 float back=spot(vec3(-2.3,2.,-5.8),vec3(.63,.51,.8));
 float blue=spot(vec3(-6.,2.,2.6),vec3(.58,.55,.65));
 vec3 lampC=vec3(.67,.31,.08)*lamp+vec3(.4,.21,.045)*back+vec3(.08,.31,.41)*blue;
 vec3 wash=vec3(.45,.227,.078)*awning+vec3(.31,.164,.044)*side+vec3(.087,.192,.28)*vending;
 wash+=spot(vec3(5.15,1.6,-10.31),vec3(.302,.46,.59))*vec3(.54,.19,.46)
     +spot(vec3(-2.,1.87,-10.6),vec3(.32,.45,.54))*vec3(.71,.36,.11)
     +spot(vec3(-11.6,1.58,0.),vec3(.65,.49,.32))*vec3(.31,.43,.31)
     +spot(vec3(11.,1.7,-4.1),vec3(.45,.37,.41))*vec3(.49,.22,.076)
     +spot(vec3(1.65,2.,11.6),vec3(.21,.52,.44))*vec3(.35,.26,.135);
 float indoor=step(-5.13,wp.z)*step(wp.z,.31)*step(-5.649,wp.x)*step(wp.x,2.411)*step(wp.y,3.01);
 vec3 cLit=c.rgb*(sky+wash+lampC)+.037*(wash+lampC);
 vec3 warm=c.rgb*vec3(.94,.842,.70)*(.855+.16*n.y+.078*n.z+.068*n.x)+vec3(.059,.036,.017);
 warm*=1.-.185*smoothstep(.0,3.9,-wp.z)*smoothstep(.0,2.2,2.2-wp.x);
 cLit=mix(cLit,warm,indoor);
 vec3 eye=normalize(cameraPosition-wp);
 float edge=1.-smoothstep(.035,.27,abs(dot(n,eye)));
 cLit+=edge*vec3(.045,.085,.113)*smoothstep(-.04,.41,n.y+.2);
 cLit*=.78+.22*smoothstep(0.,.46,wp.y);
 if(wp.y<.17&&n.y>.9){
   float walk=exp(-pow(abs(wp.z-.85)*.71,2.))*smoothstep(-6.1,-3.1,wp.x)*(1.-smoothstep(1.9,3.2,wp.x));
   cLit+=vec3(.275,.137,.039)*walk;
   cLit+=vec3(.04,.108,.157)*spot(vec3(-5.12,.15,1.64),vec3(1.05,.8,1.3));
   cLit+=vec3(.12,.19,.208)*spot(vec3(-1.3,.15,1.96),vec3(1.51,1.,2.17));
   cLit+=vec3(.31,.133,.028)*spot(vec3(3.8,.15,1.96),vec3(1.18,1.,1.1));
 }
 float direct=sunPower*mix(.79,1.,summer)*(1.-indoor);
 if(direct>.001)cLit=mix(cLit,summerPaint(c.rgb,wp,n,eye)+.18*(wash+lampC),direct);
 vec3 color=mix(cLit,c.rgb*mix(.83,1.,max(lampsOn,indoor)),paint.w);
 color=skyWash(color,wp);
 gl_FragColor=vec4(color+flashAt(wp,n),c.a);
}`;
// Printed panels have separate faces and must not dither through their casing.
const solidPanelCover={value:new T.Vector4(0,0,0,0)};
function enamel(map,alpha=1,solidPanel=false){
  const key=(map?.uuid||'-')+':'+alpha+':'+solidPanel;
  if(!matCache.has(key))matCache.set(key,new T.ShaderMaterial({
    vertexShader:celVert,fragmentShader:celFrag,defines:map?{PRINT:1}:{},
    uniforms:{decal:{value:map},alpha:{value:alpha},cover:solidPanel?solidPanelCover:cover,...daylightUniforms,flashLights},transparent:alpha<1,depthWrite:alpha===1,
    side:map&&!solidPanel?T.DoubleSide:T.FrontSide,forceSinglePass:true
  }));
  return matCache.get(key);
}
function emit(g,x,y,z,w,h,d,col,rot=0,edges=false,mat=enamel()){
  const key=mat.uuid+assembly.id;
  if(!batches.has(key))batches.set(key,{mat,parent:assembly,pos:[],nor:[],uv:[],dye:[],idx:[],edge:[]});
  const a=batches.get(key),{position,normal,uv}=g.attributes,o=a.pos.length/3,c=rgb(col);
  localM.compose(v(x,y,z),quat(rot),v(w,h,d)).premultiply(basis);
  normalM.getNormalMatrix(localM);
  for(let i=0;i<position.count;i++){
    temp.fromBufferAttribute(position,i).applyMatrix4(localM);a.pos.push(temp.x,temp.y,temp.z);
    temp.fromBufferAttribute(normal,i).applyMatrix3(normalM).normalize();a.nor.push(temp.x,temp.y,temp.z);
    a.uv.push(uv?.getX(i)||0,uv?.getY(i)||0);a.dye.push(...c);
  }
  if(g.index){for(let i=0;i<g.index.count;i++)a.idx.push(o+g.index.getX(i));}
  else for(let i=0;i<position.count;i++)a.idx.push(o+i);
  if(edges){
    g.userData.rim??=new T.EdgesGeometry(g,32).attributes.position;
    const p=g.userData.rim;for(let i=0;i<p.count;i++){
      temp.fromBufferAttribute(p,i).applyMatrix4(localM);a.edge.push(temp.x,temp.y,temp.z);
    }
  }
}
function bake(){
  const lineInk=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{cover,summer},
    vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);gl_Position.z-=.000006*gl_Position.w;}`,
    fragmentShader:`varying vec3 wp;uniform float summer;${aperture}void main(){
      if(wp.y>1.04)reveal(wp);
      float farInk=summer*smoothstep(12.,140.,distance(wp,cameraPosition));
      gl_FragColor=vec4(mix(vec3(.045,.07,.152),vec3(.23,.34,.50),farInk),.60-.38*farInk);}`});
  for(const a of batches.values()){
    const g=new T.BufferGeometry();
    for(const [key,data,n] of [['position',a.pos,3],['normal',a.nor,3],['dye',a.dye,4],['uv',a.uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,n));
    g.setIndex(a.idx);const mesh=new T.Mesh(g,a.mat);a.parent.add(mesh);
    mesh.renderOrder=a.mat.transparent?1:0;
    if(a.edge.length){
      const l=new T.BufferGeometry();l.setAttribute('position',new T.Float32BufferAttribute(a.edge,3));
      a.parent.add(new T.LineSegments(l,lineInk));
    }
  }
  batches.clear();
}
function cache(key,make){if(!meshCache.has(key))meshCache.set(key,make());return meshCache.get(key);}
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),sphere=new T.SphereGeometry(1,12,8),bud=new T.IcosahedronGeometry(1,0),stone=new T.IcosahedronGeometry(1,1);
const box=(x,y,z,w,h,d,c,rot=0,e=true)=>emit(cube,x,y,z,w,h,d,c,rot,e);
const slat=(x,y,z,w,h,d,c,rot=0)=>box(x,y,z,w,h,d,c,rot,false);
const oval=(x,y,z,w,h,d,c,rot=0,g=sphere)=>emit(g,x,y,z,w,h,d,c,rot);
function cyl(x,y,z,r,h,c,n=16,top=r,rot=0,e=false){
  const ratio=top/r,g=cache('C'+n+':'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n));
  emit(g,x,y,z,r,h,r,c,rot,e);
}
function bar(p1,p2,r,c,n=8,rt=r){
  const a=vec(p1),b=vec(p2),u=b.clone().sub(a),len=u.length();if(len<.00001)return;
  a.lerp(b,.5);cyl(a.x,a.y,a.z,r,len,c,n,rt,new T.Quaternion().setFromUnitVectors(yAxis,u.normalize()));
}
function arc(pts,r,c,n=16,sides=7,closed=false){
  const curve=new T.CatmullRomCurve3(pts.map(vec),closed);
  emit(new T.TubeGeometry(curve,n,r,sides,closed),0,0,0,1,1,1,c);
}
function ring(x,y,z,r,t,c,rot=0,n=32,angle=TAU){
  emit(cache('R'+[r,t,n,angle],()=>new T.TorusGeometry(r,t,7,n,angle)),x,y,z,1,1,1,c,rot);
}
function card(x,y,z,w,h,tex,rot=0,alpha=1,c='!ffffff'){
  emit(plane,x,y,z,w,h,1,c,rot,false,enamel(tex,alpha));
}
const tile=(x,y,z,w,d,t,rot=0,a=1,c='!ffffff')=>card(x,y,z,w,d,t,[-PI/2,rot,0],a,c);
function softInk(color,amts){return tex(128,128,(p,w,h)=>{
  const g=p.createRadialGradient(64,64,0,64,64,64);for(const [i,a] of amts)g.addColorStop(i,`rgba(${color},${a})`);p.fillStyle=g;p.fillRect(0,0,w,h);
});}
const aoTex=softInk('7,9,33',[[0,.98],[.44,.76],[.77,.24],[1,0]]);
const shadow=(x,y,z,w,d,a=.62,rot=0)=>tile(x,y+.004,z,w,d,aoTex,rot,a);
const hazeTex=softInk('255,255,255',[[0,.95],[.09,.64],[.28,.30],[.56,.095],[.8,.026],[1,0]]);
function glow(x,y,z,w,h,color,power=.35){
  const obj=new T.Sprite(new T.SpriteMaterial({map:hazeTex,blending:T.AdditiveBlending,color:new T.Color(color).convertLinearToSRGB(),opacity:power,transparent:true,depthWrite:false}));
  lampSprites.push({material:obj.material,power});
  obj.position.copy(gp(x,y,z));obj.scale.set(w,h,1);obj.renderOrder=4;assembly.add(obj);
}
