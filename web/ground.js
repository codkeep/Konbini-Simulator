const H=.145,half=7,curbX=4.12,curbZ=3.05;
const asphalt=tex(2048,2048,(p,w,h)=>{
  p.translate(w*.5,h*.5);p.scale(w/14,h/14);
  rect(p,-7,-7,14,14,'#303e60');
  for(let j=0;j<1100;j++){
    const x=rnd(-7,7),z=rnd(-7,7);disc(p,x,z,rnd(.05,.82),pick(['#b6ccff09','#0c132f0b']),rnd(.01,.21));
  }
  const white='#cedded';
  rect(p,-7,3.48,6.86,.076,'#8aaccb');rect(p,4.52,-7,.072,8.32,'#8ba1bc');
  rect(p,4.55,2.87,2.45,.145,white);
  for(let i=0;i<6;i++)rect(p,.32,3.41+i*.635,2.45,.33,white);
  rect(p,-.38,3.86,.14,3.14,white);
  rect(p,-6.62,3.89,4.24,.074,white);rect(p,-6.62,5.94,4.24,.074,white);
  for(const x of [-6.62,-2.47])for(const z of [3.9,5.52])rect(p,x,z,.09,.48,white);
  rect(p,-5.23,4.28,1.29,1.28,'#2464a4',.065);say(p,'P',-4.59,4.99,1.17,white,1.18);
  for(let i=0;i<4;i++)rect(p,-6.9+i*1.69,6.58,.89,.067,'#d18e62');
  for(let i=0;i<4;i++)rect(p,6.7,-6.86+i*2.45,.07,1.12,'#9ba7c2');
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
const reflectRT=new T.WebGLRenderTarget(900,720,{depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
const cycleBeam={value:Array.from({length:6},()=>new T.Vector4(0,0,0,0))};
const streetMat=new T.ShaderMaterial({
  uniforms:{map:{value:asphalt},grain:{value:noise},ref:{value:reflectRT.texture},texMat:mirrorProj,time:movie,cycleBeam},
  vertexShader:`varying vec3 wp;varying vec2 st;varying vec4 clipCoord;uniform mat4 texMat;
    void main(){st=uv;wp=position;clipCoord=texMat*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 wp;varying vec2 st;varying vec4 clipCoord;
    uniform sampler2D map,grain,ref;uniform float time;uniform vec4 cycleBeam[6];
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
     vec3 base=texture2D(map,st+wave*.008).rgb;
     vec3 refl=texture2D(ref,q+wave,mix(2.0,.22,pool)).rgb;
     float fres=pow(1.-normalize(cameraPosition-wp).y,2.);
     float lum=dot(refl,vec3(.24,.64,.12));
     vec3 light=wash(p,vec2(-1.,2.97),vec2(3.7,1.92))*vec3(.18,.095,.03)
       +wash(p,vec2(4.,3.63),vec2(1.66,2.3))*vec3(.35,.16,.052)
       +wash(p,vec2(-6.32,3.46),vec2(1.7,1.95))*vec3(.025,.19,.27)
       +wash(p,vec2(4.32,-.69),vec2(1.47,1.95))*vec3(.1,.079,.045);
     float paint=smoothstep(.47,.65,base.g);
     vec3 c=base*(vec3(.62,.68,.81)+light*(1.-.72*paint))*(1.-.27*pool)+light*.53;
     c+=refl*(.184+.21*fres+.215*pool+.12*lum)*(1.+.39*hi.r)*(1.-.57*paint);
     c+=.019*broad+.018*fine+.024*hi;
     c+=vec3(.135,.18,.241)*(1.-smoothstep(.0,.008,abs(wet-.56)))*smoothstep(-.07,.05,fine.z);
     for(int i=0;i<6;i++){
     vec2 rel=p-cycleBeam[i].xy,dir=cycleBeam[i].zw;
     if(dot(dir,dir)<.5)continue;
     float ahead=dot(rel,dir),crossing=dot(rel,vec2(dir.y,-dir.x));
     float beam=wash(vec2(ahead,crossing),vec2(1.75,0.),vec2(.88,.17+.117*max(0.,ahead)));
     c+=vec3(.32,.248,.134)*beam*smoothstep(.85,1.4,ahead)*(.86+pool*.23+hi.x*.13);
     }
     c*=.62+.38*smoothstep(0.,.36,max(max(p.x-4.12,p.y-3.05),-5.47-p.y));
     gl_FragColor=vec4(c,1.);
    }`
});
assembly=foundation;
box(0,-.327,0,13.87,.48,13.87,'#293755');
box(0,-.522,0,13.93,.09,13.93,'#202941');
slat(0,-.16,0,13.948,.043,13.948,'#508298');
box(0,-.059,0,14,.115,14,'#435674');
emit(plane,0,0,0,14,14,1,pale,[-PI/2,0,0],false,streetMat);
assembly=island;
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
