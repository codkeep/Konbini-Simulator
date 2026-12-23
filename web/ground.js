const H=.145,half=district.half,curbX=4.12,curbZ=3.05;
const [west,east,north,south]=district.roads;
const onPavement=(x,z)=>max(abs(x),abs(z))<14&&(x<=west||x>=east||z<=north||z>=south&&(x<2.85||x>6.85));
const parkingBays=district.fleet.filter(spec=>spec.bay);
function paintParkingBay(p,{x,z,bay:[w,d]}){
  rect(p,x-w/2,z-d/2,w,d,'#445e7a');
  for(const side of [-1,1]){
    rect(p,x+side*(w/2-.08)-.04,z-d/2+.06,.08,d-.12,'#eddfbe');
  }
}
const asphalt=tex(2560,2560,(p,w,h)=>{
  p.translate(w*.5,h*.5);p.scale(w/28,h/28);
  rect(p,-14,-14,28,28,'#303e60');
  for(let j=0;j<3200;j++){
    const x=rnd(-14,14),z=rnd(-14,14);disc(p,x,z,rnd(.05,.82),pick(['#b6ccff09','#0c132f0b']),rnd(.01,.21));
  }
  const white='#cedded';
  rect(p,-7,3.48,6.86,.076,'#8aaccb');rect(p,4.52,-7,.072,8.32,'#8ba1bc');
  rect(p,4.55,2.87,3.36,.145,white);
  for(let i=0;i<7;i++)rect(p,.32,3.41+i*.635,2.45,.33,white);
  rect(p,-.38,3.86,.14,3.93,white);
  p.strokeStyle='#94adc9';p.lineWidth=.064;p.beginPath();p.roundRect(west+.32,north+.32,east-west-.64,south-north-.64,1.86);p.stroke();
  for(let i=0;i<6;i++)rect(p,4.37+i*.626,-5.12,.328,1.96,white);
  for(let i=0;i<5;i++)rect(p,-10.22+i*.635,.66,.32,1.97,white);
  for(let i=0;i<6;i++)rect(p,-3.9,-9.25+i*.64,1.86,.32,white);
  for(let i=0;i<5;i++)rect(p,-8.84,-6.45+i*1.29,.06,.6,'#e9a76a');
  for(let i=0;i<7;i++)rect(p,-6.69+i*1.61,-7.74,.84,.063,'#ccc2a1');
  for(const [x,z,a] of [[6.9,1,0],[-8.77,-3,PI],[-.5,-8.38,PI/2],[4.76,6.76,-PI/2]]){
    p.save();p.translate(x,z);p.rotate(-a);poly(p,[[-.27,0],[0,.55],[.27,0],[.064,.18],[.064,-.48],[-.064,-.48],[-.064,.18]],'#acbad4');p.restore();
  }
  rect(p,-6.62,3.89,4.24,.074,white);rect(p,-6.62,5.94,4.24,.074,white);
  for(const x of [-6.62,-2.47])for(const z of [3.9,5.52])rect(p,x,z,.09,.48,white);
  rect(p,-5.23,4.28,1.29,1.28,'#2464a4',.065);say(p,'P',-4.59,4.99,1.17,white,1.18);
  for(let i=0;i<4;i++)rect(p,-6.9+i*1.69,6.58,.89,.067,'#d18e62');
  for(const bay of parkingBays){
    if(max(abs(bay.x),abs(bay.z))<14)paintParkingBay(p,bay);
  }
  p.save();p.translate(5.61,-.32);
  for(const [j,t] of [...'止まれ'].entries())say(p,t,0,-1.24+j*1.35,1.05,'#b7cde0',1.11,900,'"Yu Gothic"');p.restore();
  for(let i=0;i<180;i++){
    let x=rnd(-7,7),z=rnd(-7,7);const pts=[[x,z]];
    for(let j=0;j<5;j++)pts.push([x+=rnd(-.1,.12),z+=rnd(.01,.12)]);
    line(p,pts,'#1e26465a',rnd(.004,.019));
  }
  for(const [x,z,r] of [[-1.36,5.46,.42],[5.47,4.79,.36],[5.32,-4.6,.325],[-3.7,-6.36,.23]]){
    p.save();p.translate(x,z);disc(p,0,0,r,'#112037');disc(p,0,0,r*.93,'#697b99');disc(p,0,0,r*.87,'#1b273e');
    for(let j=0;j<4;j++){
      p.rotate(PI*.5);for(let k=0;k<8;k++){
        const a=k*PI/16;line(p,[[cos(a)*r*.5,sin(a)*r*.5],[cos(a+.11)*r*.8,sin(a+.11)*r*.8]],'#3c5370',.024);
      }
      disc(p,0,r*.41,r*.07,'#77869c');
    }disc(p,0,0,r*.29,'#556786');disc(p,0,0,r*.21,'#253854');p.restore();
  }
  const a=p.getImageData(0,0,w,h);
  for(let i=0;i<a.data.length;i+=4){const f=(rnd()+rnd()-1)*24;for(let j=0;j<3;j++)a.data[i+j]+=f;}
  p.putImageData(a,0,0);
});
const noise=tex(512,512,(p,w,h)=>{
  const a=p.createImageData(w,h);for(let i=0;i<a.data.length;i+=4){a.data[i]=rnd(0,255);a.data[i+1]=rnd(0,255);a.data[i+2]=rnd(0,255);a.data[i+3]=255;}p.putImageData(a,0,0);
});noise.wrapS=noise.wrapT=T.RepeatWrapping;
const reflectRT=new T.WebGLRenderTarget(900,720,{depthBuffer:true,generateMipmaps:false,minFilter:T.LinearFilter});
const avenues=tex(3072,3072,(p,w,h)=>{
  p.translate(w*.5,h*.5);p.scale(w/(half*2),h/(half*2));rect(p,-half,-half,half*2,half*2,'#485e71');
  const {streets,junctions,crossings}=district.line;
  const oldSeed=seed;
  // Beyond the old town the paving breaks up into lawns, a stone promenade
  // and a narrower footpath connecting the greenhouse to both sea fronts.
  p.save();
  p.beginPath();p.rect(-half,-half,half*2,half*2);p.roundRect(-102,-100,204,199,38);p.clip('evenodd');
  rect(p,-half,-half,2*half,2*half,'#719663');
  for(let i=0;i<3700;i++){
    const x=rnd(-half,half),z=rnd(-half,half),r=rnd(1,9);
    disc(p,x,z,r,pick(['#c9d87329','#5598714a','#38877728','#c8ce6729']),r*.58);
  }
  p.restore();
  const trail=new Path2D();trail.moveTo(195,77);
  trail.bezierCurveTo(179,95,189,139,150,153);trail.bezierCurveTo(127,162,149,184,113,196);
  trail.moveTo(158,149);trail.lineTo(136,144);trail.lineTo(124,148);
  trail.moveTo(148,154);trail.bezierCurveTo(188,166,180,185,195,185);
  const promenade=new Path2D();
  for(const [x,z] of district.coast)promenade.lineTo(x,z);
  promenade.closePath();
  for(const [extra,color] of [[.66,'#526e64'],[.46,'#a8b09c'],[0,'#bcad92']]){
    p.strokeStyle=color;p.lineWidth=6.6+extra;p.stroke(promenade);
    p.lineWidth=2.45+extra;p.stroke(trail);
  }
  for(const [x,z,w,d] of district.blocks){
    if(max(abs(x),abs(z))<89)continue;
    rect(p,x-w/2-1.37,z-d/2-1.37,w+2.74,d+2.74,'#a3a399',1.06);
  }
  for(const [x,z,yaw] of district.line.lots){
    p.save();p.translate(x,z);p.rotate(-yaw);
    rect(p,-4.72,-3.78,9.44,8.7,'#94a29b',.51);rect(p,-1,4,2,3.9,'#afac9a');p.restore();
  }
  seed=oldSeed;
  const paths=streets.map(({points,width})=>{
    const path=new Path2D();path.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)path.lineTo(...points[i]);
    return {path,width};
  });
  // Finish each band across the whole network before the next one. The
  // asphalt opens every joining arm without painting over the far kerb.
  p.save();p.lineCap='butt';p.lineJoin='round';
  for(const [extra,color] of [[1.5,'#3c4d62'],[.28,'#8199a8'],[0,'#25324b'],[-.54,'#a1b5c8'],[-.84,'#25324b']]){
    p.strokeStyle=color;
    for(const {path,width} of paths){p.lineWidth=width+extra;p.stroke(path);}
  }
  const walk=({x,z,arms})=>abs(x)<=70&&abs(z)<=69&&arms.length>=3;
  p.beginPath();p.rect(-half,-half,2*half,2*half);
  function gap(x,z,r){p.moveTo(x+r,z);p.arc(x,z,r,0,TAU);}
  for(const node of junctions)gap(node.x,node.z,node.width/2+(walk(node)?2.9:1.05));
  for(const {x,z} of crossings)gap(x,z,7.5);
  p.clip('evenodd');p.lineWidth=.17;p.strokeStyle='#efc37d';
  for(const {path,width} of paths){
    if(width<5.6)continue;
    p.setLineDash(width>=6.4?[2.45,2.95]:[1.65,2.15]);p.stroke(path);
  }
  p.restore();
  for(const node of junctions){
    if(!walk(node))continue;
    for(const [yaw,width] of node.arms){
      if(width<5.6)continue;
      const d=node.width/2+.55,n=Math.floor((width-1)/.58);
      p.save();p.translate(node.x,node.z);p.rotate(-yaw);
      for(let j=0;j<n;j++)rect(p,(j-(n-1)/2)*.58-.17,d,.34,1.23,'#c1cfda');
      rect(p,-width/2+.48,d+1.63,width/2-.65,.2,'#d4dfdf');
      p.restore();
    }
  }
  rect(p,-14,14,41,6,'#374c66');
  for(let i=0;i<2600;i++)disc(p,rnd(-half,half),rnd(-half,half),rnd(.2,2.4),'#14213823',rnd(.1,.44));
  for(const bay of parkingBays){
    if(max(abs(bay.x),abs(bay.z))>=14)paintParkingBay(p,bay);
  }
  const pads=district.fleet.filter(spec=>spec.pad);
  for(const [i,{x,z,pad,model}] of pads.entries()){
    disc(p,x,z,pad,'#243650');
    disc(p,x,z,pad-.32,'#e6bd68');
    disc(p,x,z,pad-.48,'#30445a');
    say(p,'H',x,z,pad+.2,'#d4e8de',pad);
    const code=String(i+1).padStart(2,'0'),label=model==='helicopter'?'H E L I':'A I R';
    say(p,code+'   '+label,x,z+pad+.75,.73,'#ffdb91',6);
  }
  for(const x of [-31,31]){const z=x<0?35:8;rect(p,x-5,z-4,10,8,'#536b7b');for(let j=-4;j<=4;j++)rect(p,x+j,z-3.8,.07,7.6,'#8793a9');}
  for(let k=0;k<3;k++)rect(p,3.08+k*1.1,14,.6,2.3,'#dbedf6');
  // Project the daytime roof lines into the atlas, including the train-side
  // houses. A second offset wash keeps the shadow edges soft at street level.
  function shade(x,z,w,d,height,yaw){
    const sx=-height*sunlight.value.x,sz=-height*sunlight.value.z;
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+(i*w*cos(yaw)+j*d*sin(yaw))*.5,z+(j*d*cos(yaw)-i*w*sin(yaw))*.5]);
    for(const s of [.92,1,1.055]){
      const face=new Path2D();
      for(let k=0;k<4;k++){
        const [a,b]=corners[k],[u,v]=corners[(k+1)%4];
        if((u-a)*sz-(v-b)*sx>=0)continue;
        face.moveTo(a,b);face.lineTo(u,v);face.lineTo(u+s*sx,v+s*sz);face.lineTo(a+s*sx,b+s*sz);face.closePath();
      }
      p.fillStyle='#27385e2c';p.fill(face);
    }
  }
  for(const [x,z,w,d,h] of district.blocks)shade(x,z,w,d,h,0);
  for(const [x,z,yaw] of district.line.lots)shade(x,z,8.13,6.37,5.9,yaw);
  // Broken shade beneath the crowns, with small gaps for patches of sun.
  const groveSeed=seed;
  for(const [x,z] of district.groves){
    const dx=x-2.56*sunlight.value.x,dz=z-2.56*sunlight.value.z;
    disc(p,dx,dz,2.19,'#26335223',1.84);
    for(let k=0;k<92;k++){
      const t=rnd(0,TAU),r=sqrt(rnd());
      disc(p,dx+2.11*r*cos(t),dz+1.82*r*sin(t),rnd(.13,.54),'#28315b2b',rnd(.09,.35));
    }
  }
  seed=groveSeed;
});
// Four bicycle beams and two touring cart beams precede the other motor vehicles.
const firstMotorBeam=6;
const beamCount=firstMotorBeam+district.fleet.slice(1).filter(spec=>!spec.rotor).length;
const cycleBeam={value:Array.from({length:beamCount},()=>new T.Vector4(0,0,0,0))};
const streetSurface={
  uniforms:{cityMap:{value:avenues},map:{value:asphalt},grain:{value:noise},ref:{value:reflectRT.texture},texMat:mirrorProj,time:movie,cycleBeam,...daylightUniforms,flashLights},
  vertexShader:`varying vec3 wp;varying vec2 st;varying vec4 clipCoord;uniform mat4 texMat;
    void main(){st=uv;wp=position;clipCoord=texMat*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 wp;varying vec2 st;varying vec4 clipCoord;
    uniform sampler2D map,grain,ref,cityMap;uniform float time;uniform vec4 cycleBeam[${beamCount}];
    #ifdef ROAD_PAINT
    uniform vec3 roadPaintColor;
    #endif
    ${daylightShader}
    ${flashShader}
    vec3 tex(vec2 p){return texture2D(grain,p).rgb-.5;}
    float wash(vec2 p,vec2 pt,vec2 wh){vec2 q=(p-pt)/wh;return exp(-dot(q,q));}
    void main(){
     vec2 q=clipCoord.xy/clipCoord.w*.5+.5;
     vec2 p=wp.xz;vec3 broad=tex(p*vec2(.0024,.0038));
     vec3 hi=tex(p*.063),fine=tex(p*vec2(.013,.051)+time*.001);
     float wet=.52+broad.x*.69+.34*tex(p*.007).r+.20*tex(p*.019).b+hi.y*.064;
     float pool=smoothstep(.545,.575,wet);
     vec2 wave=(fine.xy+hi.xz*.41+tex(p*vec2(.007,.021)-time*.0003).yz*.63);
     wave*=vec2(.0065,.019)*mix(1.25,.53,pool);
     #ifdef ROAD_PAINT
     vec3 base=roadPaintColor;
     #else
     vec3 base=max(abs(p.x),abs(p.y))<14.?texture2D(map,vec2(.5)+p*vec2(1.,-1.)/28.+wave*.008).rgb:texture2D(cityMap,st+wave*.002).rgb;
     #endif
     vec3 refl=texture2D(ref,q+wave,mix(2.0,.22,pool)).rgb;
     float fres=pow(1.-normalize(cameraPosition-wp).y,2.);
     float lum=dot(refl,vec3(.24,.64,.12));
     vec3 light=wash(p,vec2(-1.,2.97),vec2(3.7,1.92))*vec3(.18,.095,.03)
       +wash(p,vec2(4.,3.63),vec2(1.66,2.3))*vec3(.35,.16,.052)
       +wash(p,vec2(-6.32,3.46),vec2(1.7,1.95))*vec3(.025,.19,.27)
       +wash(p,vec2(4.32,-.69),vec2(1.47,1.95))*vec3(.1,.079,.045)
       +wash(p,vec2(4.9,-9.5),vec2(3.3,2.4))*vec3(.37,.055,.33)
       +wash(p,vec2(-2.,-9.6),vec2(3.5,2.4))*vec3(.48,.16,.034)
       +wash(p,vec2(-10.4,0.),vec2(2.2,3.4))*vec3(.16,.26,.22)
       +wash(p,vec2(8.6,-2.9),vec2(1.6,2.7))*vec3(.38,.105,.05)
       +wash(p,vec2(2.,8.5),vec2(3.6,1.8))*vec3(.24,.14,.09);
     light*=mix(.19,1.,lampsOn);
     float paint=smoothstep(.47,.65,base.g);
     vec3 c=base*(vec3(.62,.68,.81)+light*(1.-.72*paint))*(1.-.27*pool)+light*.53;
     c+=refl*(.184+.21*fres+.215*pool+.12*lum)*(1.+.39*hi.r)*(1.-.57*paint);
     c+=.019*broad+.018*fine+.024*hi;
     c+=vec3(.135,.18,.241)*(1.-smoothstep(.0,.008,abs(wet-.56)))*smoothstep(-.07,.05,fine.z);
     float headlights=0.;
     for(int i=0;i<${beamCount};i++){
     vec2 rel=p-cycleBeam[i].xy,dir=cycleBeam[i].zw;
     if(dot(dir,dir)<.5)continue;
     float ahead=dot(rel,dir),crossing=dot(rel,vec2(dir.y,-dir.x));
     float beam=wash(vec2(ahead,crossing),vec2(1.75,0.),vec2(.88,.17+.117*max(0.,ahead)));
     headlights+=beam*smoothstep(.85,1.4,ahead)*(.86+pool*.23+hi.x*.13);
     }
     c*=.62+.38*smoothstep(0.,.36,max(max(p.x-4.12,p.y-3.05),-5.47-p.y));
     vec3 dry=base*vec3(.96,.93,.91)+vec3(.193,.193,.167)+broad*.047+hi*.027+fine*.024;
     dry*=mix(vec3(.779,.839,.978),vec3(1.06,1.026,.985),cloudLight(wp));
     dry*=mix(vec3(.32,.40,.58),vec3(1.),sunPower);
     dry*=mix(vec3(1.),vec3(1.09,.84,.76),twilight);
     // Keep the city wet even in daylight and carry moving headlights onto dry roads.
     c=mix(c,dry,summer+(1.-summer)*.55*sunPower);
     c+=vec3(.32,.248,.134)*headlights*mix(.14,1.,lampsOn);
     c=skyWash(c,wp);
     gl_FragColor=vec4(c+flashAt(wp,vec3(0.,1.,0.)),1.);
    }`
};
const streetMat=new T.ShaderMaterial(streetSurface);
parts(foundation,()=>{
  const shore=new T.Shape(district.coast.map(([x,z])=>new T.Vector2(x,-z)));
  const land=new T.ShapeGeometry(shore),{position,uv}=land.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(2*half),.5+position.getY(i)/(2*half));
  emit(land,0,0,0,1,1,1,pale,[-PI/2,0,0],false,streetMat);
});
function sidewalk(){
  const floorTex=tex(1536,1152,(p,w,h)=>{
    rect(p,0,0,w,h,'#59677d');const dw=w/23,dh=h/18;
    for(let j=0;j<18;j++)for(let k=0;k<23;k++){
      const x=dw*k,y=dh*j;rect(p,x+.75,y+.65,dw-1.5,dh-1.45,pick(['#8995a8','#929eab','#8494a5','#94a0af','#8d9ca9']),1.8);
      rect(p,x+1,y+1,dw-2,1,'#afbcca');
    }
    for(let j=0;j<5800;j++)disc(p,rnd(0,w),rnd(0,h),rnd(1,13),pick(['#28395a09','#dbeaff0d']),rnd(1,3));
  });
  box(-1.44,.064,-1.21,11.12,.128,8.52,'#687b91');
  tile(-1.53,H,-1.30,10.94,8.34,floorTex,0,1,'#ffffff');
  const kerb=['#939fae','#94a1b9','#8b9eb0','#8d9fb4'];
  for(let i=0;i<14;i++)box(-6.605+i*.794,.074,2.96,.79,.148,.18,pick(kerb),0,false);
  for(let i=0;i<11;i++)box(4.03,.074,2.485-i*.757,.18,.148,.75,pick(kerb),0,false);
  for(let i=0;i<14;i++)box(-6.605+i*.794,.075,-5.38,.788,.15,.18,pick(kerb),0,false);
  function gutter(n){
    for(let i=0;i<n;i++){
      let x=.4+i*.8;
      if(i%4!==1)box(x,.009,0,.79,.016,.235,'#64758a',0,false);
      else{
        box(x,.014,0,.795,.021,.24,ink);
        for(let j=-6;j<=6;j++)slat(x+j*.061,.029,0,.025,.015,.234,'#758296');
        for(let j of [-1,1])slat(x,.03,j*.11,.79,.019,.024,silver);
      }
    }
  }
  site(-6.98,0,3.18,0,()=>gutter(14));site(4.248,0,3.04,PI/2,()=>gutter(12));
  function tactile(x,z,rot=0,stop=false){
    site(x,H+.008,z,rot,()=>{
      slat(0,0,0,.344,.014,.344,'#f7ba3d');
      for(let k=-1;k<=1;k++){
        if(stop){for(let m=-1;m<=1;m++)cyl(.097*k,.012,m*.097,.027,.019,'#ffd771',7);}
        else slat(k*.091,.012,0,.036,.015,.28,'#ffd478');
      }
    });
  }
  for(let i=0;i<8;i++)tactile(-1.32+i*.356,2.29,PI/2,i===0||i===7);
  for(let i=1;i<=2;i++)tactile(-1.32,2.29-i*.356);
  for(let i=-1;i<=1;i++)tactile(1.172+i*.356,2.647,0,true);
}
sidewalk();
