// Rigid parts share the same ink-and-cel rendering as the model, but have joint-local coordinates.
const traveler=group(scene),hips=group(traveler,0,.666,0),chest=group(hips),head=group(chest,0,.718,.008);
const gait=[],tresses=[],parasol=group(traveler),satchel=group(chest,0,.321,-.147);
const yellow='#ffbb32',saffron='#dc7424',ruby='#d84239',hair='#332f4d',strand='#28243e',blueblack='#202742',skin='#ffe1c3';
const softBall=new T.SphereGeometry(1,24,16);
function puff(x,y,z,w,h,d,c,rot=0){oval(x,y,z,w,h,d,c,rot,softBall);}
function shell(rows,c,n=24,mat=enamel(),pleats=0,face=false){
  const pos=[],uv=[],index=[];
  for(let j=0;j<rows.length;j++){
    const [y,w,d,x=0,z=0,roll=0]=rows[j];
    for(let k=0;k<=n;k++){
      let a=k*TAU/n, r=1+pleats*cos(12*a),X=sin(a)*w*r,Z=cos(a)*d*r;
      pos.push(x+X*cos(roll)-Z*sin(roll),y,z+X*sin(roll)+Z*cos(roll));
      uv.push(...(face?[.5+X/.478,.5+y/.484]:[k/n,j/(rows.length-1)]));
      if(k<n&&j>0){const i=(j-1)*(n+1)+k;index.push(i,i+1,i+n+2,i,i+n+2,i+n+1);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
  emit(g,0,0,0,1,1,1,c,0,false,mat);
}
function animeFace(blink){
  return tex(768,768,(p,w,h)=>{
    p.scale(1.5,1.5);
    rect(p,0,0,512,512,grad(p,77,372,['#eaa27f','#ffdec3','#ffe7cc','#ffd4b6']));
    for(let s of [-1,1]){
      p.save();p.translate(256,0);p.scale(s,1);
      const f=p.createRadialGradient(139,337,6,139,337,54);f.addColorStop(0,'#f4918a9e');f.addColorStop(1,'#f5948100');
      disc(p,139,337,56,f,34);
      for(let j=0;j<3;j++)line(p,[[118+j*13,335],[124+j*13,325]],'#ea9086',2);
      p.strokeStyle='#743b43';p.lineWidth=6;p.beginPath();p.moveTo(52,218);p.quadraticCurveTo(97,193,137,211);p.stroke();
      if(blink){
        p.strokeStyle='#3a2635';p.lineWidth=9;p.beginPath();p.moveTo(43,293);p.quadraticCurveTo(89,318,139,283);p.stroke();
      }else{
        disc(p,91,277,47,'#fffdf2',46);
        disc(p,86,275,37,'#2c1d35',48);
        disc(p,86,277,32,grad(p,239,82,['#191d36','#40334c','#bb623d','#ffc362']),42);
        disc(p,86,268,17,'#201930',30);
        disc(p,77,301,12,'#f9bd63',5);disc(p,75,251,12,'#fffdeb');disc(p,102,284,5,'#fffefa');
        p.strokeStyle='#2b1b32';p.lineWidth=11;p.beginPath();p.moveTo(44,265);p.bezierCurveTo(55,226,112,213,137,252);p.lineTo(149,242);p.stroke();
        line(p,[[118,235],[132,221]],'#321e35',6);line(p,[[116,315],[130,307]],'#83444d',3);
      }
      p.restore();
    }
    disc(p,258,337,4,'#e39b87',3);
    p.strokeStyle='#ac5452';p.lineWidth=4;p.beginPath();p.moveTo(237,375);p.quadraticCurveTo(256,387,275,374);p.stroke();
  });
}
const eyeMaps=[animeFace(false),animeFace(true)],facePrint=enamel(eyeMaps[0]);
const badge=tex(256,256,p=>{moon(p,128,128,125);});
function lock(rows,col=hair){shell(rows,col,12);}
function buildHead(){
  parts(head,()=>{
    shell([[-.214,.005,.005,0,.085],[-.201,.065,.091,0,.069],[-.158,.151,.158,0,.041],[-.082,.206,.195,0,.018],[.026,.226,.219],[.116,.219,.213],[.20,.162,.176],[.229,.005,.005]],'#ffffff',48,facePrint,0,true);
    puff(0,.052,-.066,.263,.254,.253,hair);
    for(let i=-4;i<=4;i++){
      const a=i*.325,X=sin(a),Z=-cos(a),l=.263+.054*cos(i*1.8);
      lock([[-l,.003,.004,.242*X,Z*.229-.034],[-.171,.068,.055,.22*X,Z*.208-.044],[-.031,.084,.072,.209*X,Z*.208-.047],[.093,.08,.071,.19*X,Z*.194-.047],[.183,.022,.02,.144*X,Z*.15-.042]],i%3===0?strand:hair);
    }
    for(let s of [-1,1]){
      puff(s*.212,-.087,-.008,.04,.053,.048,skin);
      bar([s*.216,-.112,.037],[s*.225,-.186,.045],.005,'#ffbf4b');
      puff(s*.226,-.173,.045,.019,.025,.019,'#ffbb4d');
      let t=group(head,s*.208,.11,.092);tresses.push(t);
      parts(t,()=>{
        lock([[-.395,.004,.003,s*.049,.04],[-.315,.031,.028,s*.024,.032],[-.194,.045,.048,s*.009,.024],[-.098,.048,.057,s*.004,.029],[.036,.051,.059,-s*.008,.011],[.09,.025,.021,-s*.038,-.026]],hair);
        lock([[-.276,.001,.001,-s*.02,.049],[-.148,.014,.012,-s*.021,.064],[-.068,.018,.014,-s*.023,.067],[.021,.005,.006,-s*.029,.033]],'#595575');
      });
    }
    // Separate tapered fringe locks maintain a clear eye line from the side.
    for(const [x,bottom,at,width,z] of [[-.16,-.026,-.194,.06,.161],[-.104,.013,-.145,.071,.213],[-.034,.031,-.059,.072,.231],[.044,.004,.006,.059,.231],[.099,.047,.127,.065,.211],[.164,-.022,.195,.059,.167]]){
      lock([[bottom,.002,.002,at,z-.008],[bottom+.051,width*.59,.019,.52*(at+x),z],[.124,width,.036,x,z-.019],[.2,width*.79,.035,x*.84,z-.055],[.25,.009,.006,x*.43,.079]],hair);
      lock([[.085,.002,.001,x-.013,z+.018],[.103,width*.376,.004,x-.004,z+.024],[.116,width*.4,.004,x,z+.019],[.12,.002,.001,x+.009,z+.015]],'#646080');
    }
    for(let j=0;j<2;j++)bar([-.225,.054-j*.027,.156],[-.152,.079-j*.027,.212],.009,'#ffcc64',8);
    site(0,.193,-.05,[.034,.066,-.124],()=>{
      shell([[-.052,.223,.224],[-.046,.265,.244],[-.016,.268,.252],[.008,.265,.245]],'#822d42',40);
      shell([[-.023,.251,.23],[.006,.302,.279,-.015],[.049,.296,.265,-.028],[.098,.237,.202,-.04],[.134,.131,.108,-.04],[.144,.001,.001,-.049]],ruby,40);
      puff(-.049,.147,0,.034,.027,.034,'#9f3041');
      for(let i=0;i<6;i++){
        const a=i*PI/3+.31;
        arc([[-.05,.144,0],[-.04+.168*sin(a),.121,.141*cos(a)],[-.027+.268*sin(a),.081,.233*cos(a)],[-.018+.30*sin(a),.015,.273*cos(a)]],.0038,'#b73242',12,5);
      }
      const a=-.476;
      site(-.158,.038,.242,a,()=>{
        cyl(0,0,0,.044,.015,'#fbc266',24,.044,[PI/2,0,0]);card(0,0,.011,.071,.071,badge);
      });
    });
  });
}
function clothes(){
  parts(hips,()=>{
    shell([[-.133,.221,.16],[-.104,.217,.156],[.018,.174,.133],[.089,.156,.123]],blueblack,48,enamel(),.037);
    shell([[-.116,.221,.16],[-.107,.22,.161]],'#ca6851',48,enamel(),.037);
  });
  parts(chest,()=>{
    shell([[-.066,.217,.155],[-.041,.22,.158],[.048,.197,.141],[.171,.172,.128],[.321,.18,.137],[.425,.196,.133],[.475,.149,.121],[.503,.086,.072]],yellow,32);
    shell([[-.064,.216,.158],[-.043,.22,.16]],saffron,32);
    cyl(0,.509,0,.086,.148,skin,18);
    puff(0,.423,-.058,.226,.112,.19,saffron);
    ring(0,.45,0,.143,.049,yellow,[PI/2,0,0]);
    ring(0,.48,.008,.115,.049,'#167d88',[PI/2,0,0]);
    arc([[0,-.063,.156],[0,.035,.147],[0,.153,.133],[0,.344,.142],[0,.451,.158]],.007,'#a4522d',15);
    for(let j=0;j<4;j++)puff(.022,.012+j*.104,.147-(j===1?.016:0),.012,.012,.007,'#ffe69b');
    for(const s of [-1,1]){
      arc([[.184*s,.329,-.133],[.148*s,.465,-.082],[.134*s,.464,.077],[.139*s,.323,.097],[.163*s,.214,.046],[.166*s,.181,-.083]],.022,'#22455c',20);
      bar([.081*s,.444,.146],[.078*s,.327,.16],.005,'#f9edd0');
      puff(.078*s,.322,.16,.01,.018,.01,blueblack);
      bar([.091*s,.078,.131],[.165*s,.129,.083],.012,saffron);
    }
  });
  parts(satchel,()=>{
    puff(0,-.038,-.023,.185,.182,.092,'#103a52');
    shell([[-.203,.135,.057,0,-.027],[-.181,.177,.084,0,-.027],[.049,.173,.082,0,-.024],[.093,.121,.066,0,-.026],[.122,.005,.008,0,-.024]],'#198088',28);
    arc([[-.048,.084,0],[-.041,.145,0],[.043,.145,0],[.048,.084,0]],.013,'#15374c',12);
    puff(0,-.112,-.108,.139,.084,.046,'#1f5767');
    arc([[-.126,-.078,-.115],[0,-.076,-.149],[.126,-.078,-.115]],.008,'#efaa5b');
    puff(0,.022,-.11,.067,.065,.017,'#ffebad');
    card(0,.022,-.129,.113,.113,badge,PI);
    for(let s of [-1,1]){
      bar([.121*s,.048,-.09],[.122*s,-.063,-.102],.013,'#925039');
      slat(.12*s,-.046,-.111,.035,.031,.017,'#ffcd78');
    }
    ring(.129,-.093,-.149,.021,.005,'#e8aa64');
    puff(.139,-.14,-.151,.023,.032,.018,'#ef674a');
  });
}
function limbs(){
  for(const s of [-1,1]){
    const thigh=group(hips,s*.095,0,0),shin=group(thigh,0,-.277,0),boot=group(shin,0,-.285,0);
    const arm=group(chest,.191*s,.395,0),fore=group(arm,0,-.21,0),palm=group(fore,0,-.208,.005);
    gait.push({s,thigh,shin,boot,arm,fore,palm});
    parts(thigh,()=>{
      cyl(0,-.137,0,.061,.282,'#3e3d59',16,.079);puff(0,-.276,0,.062,.064,.062,'#3e3d59');
    });
    parts(shin,()=>{
      shell([[-.29,.041,.044],[-.176,.055,.055],[-.098,.064,.069],[-.028,.059,.061],[0,.06,.061]],'#3b3853',20);
      cyl(0,-.106,0,.072,.056,'#ffe6c8');cyl(0,-.093,0,.074,.011,'#b34744');
      cyl(0,-.215,0,.064,.166,'#ae3740',20,.081);cyl(0,-.145,0,.082,.032,ruby,20);
      bar([.059*s,-.18,.035],[.056*s,-.255,.029],.01,'#f59f5a');
    });
    parts(boot,()=>{
      shell([[-.099,.068,.118,0,.04],[-.081,.078,.128,0,.04],[-.064,.078,.127,0,.04]],'#232438',24);
      puff(0,-.039,.042,.076,.059,.126,ruby);puff(0,.009,-.001,.068,.069,.073,'#ae3740');
      bar([-.051,.008,.074],[.051,.008,.074],.01,'#ffbd7d');
    });
    parts(arm,()=>{
      puff(0,-.012,0,.077,.077,.078,yellow);
      cyl(0,-.111,0,.062,.201,yellow,16,.077);puff(0,-.202,0,.066,.069,.068,yellow);
      cyl(0,-.112,0,.073,.028,'#ffeda4');
    });
    parts(fore,()=>{
      cyl(0,-.091,0,.07,.182,yellow,16,.062);cyl(0,-.18,0,.066,.035,saffron);cyl(0,-.198,0,.061,.021,'#285467');
    });
    parts(palm,()=>{puff(0,-.037,.002,.045,.065,.043,skin);puff(-.027*s,-.025,.026,.026,.037,.025,skin);});
  }
}
buildHead();clothes();limbs();
const parcel=group(gait[0].palm),sleeved=group(satchel),bottle=group(gait[0].palm);
const handItem=mountWeapons(gait[1].palm);
parts(parcel,()=>{
  box(0,-.084,.035,.128,.184,.097,'#ffd378');card(0,-.079,.085,.114,.158,poster[2]);
});
parts(bottle,()=>{
  cyl(0,-.014,.051,.052,.156,'#45bac2',16);cyl(0,.068,.051,.049,.014,pale,16);
  card(0,-.017,.104,.067,.075,sodaLabel);
});
parts(sleeved,()=>{
  cyl(-.178,.013,-.048,.028,.471,'#d24754',10,.062);
  cyl(-.178,.017,-.048,.052,.049,ink,10);cyl(-.178,.279,-.048,.012,.109,pale);
  arc([[-.178,.29,-.049],[-.178,.368,-.048],[-.185,.392,-.093],[-.189,.348,-.128]],.014,ruby,11);
});
const brollyCanopy=group(parasol);
parts(parasol,()=>{
  cyl(0,.549,0,.012,1.435,silver,10);
  arc([[0,-.15,0],[0,-.194,0],[.047,-.225,0],[.081,-.202,0],[.08,-.157,0]],.014,'#9e473c',14);
  cyl(0,-.038,0,.021,.242,'#723340');puff(0,1.241,0,.028,.036,.028,'#a9354e');
});
brollyCanopy.position.y=.25;
parts(brollyCanopy,()=>{
  const panel=['#ec5160','#f07971','#ef6168','#ef6362'];
  for(let j=0;j<12;j++){
    const p=[],indices=[],a=j*PI/6;
    for(let i=0;i<=6;i++)for(let k=0;k<=4;k++){
      const t=i/6,b=a+k*PI/24,h=.977-.225*t*t-.038*t+.034*sin(k*PI/4)*t*t*t*t,r=.719*t;
      p.push(r*sin(b),h,r*cos(b));
      if(i<6&&k<4){const n=i*5+k;indices.push(n,n+5,n+1,n+1,n+5,n+6);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(indices);g.computeVertexNormals();
    emit(g,0,0,0,1,1,1,panel[j%4]);
    arc([[0,.974,0],[.35*sin(a),.893,.35*cos(a)],[.72*sin(a),.713,.72*cos(a)]],.005,'#ad344b',11,4);
    bar([0,.607,0],[.39*sin(a),.864,.39*cos(a)],.006,beam,5);
    puff(.72*sin(a),.709,.72*cos(a),.011,.012,.011,cream);
  }
});
bake();
const toonOutline=new T.ShaderMaterial({side:T.BackSide,uniforms:{edge:{value:.0039},sunlight,summer,sunPower},
  vertexShader:`uniform float edge;uniform vec3 sunlight;varying float lit;
    void main(){lit=dot(normalize(mat3(modelMatrix)*normal),sunlight);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position+edge*normalize(normal),1.);}`,
  fragmentShader:`varying float lit;uniform float summer,sunPower;
    void main(){gl_FragColor=vec4(mix(vec3(.087,.079,.157),vec3(1.,.81,.54),sunPower*mix(.35,1.,summer)*smoothstep(.21,.78,lit)),1.);}`});
const heroShade=`
 varying vec4 paint;varying vec3 wn,wp;varying vec2 st;uniform sampler2D decal;
 ${daylightShader}
 void main(){
  vec3 c=paint.rgb;
  #ifdef PRINT
   vec4 texel=texture2D(decal,st);if(texel.a<.4)discard;c*=texel.rgb;
  #endif
  vec3 n=normalize(wn);
  float lit=dot(n,normalize(vec3(-.54,.77,.42)));
  float shade=smoothstep(-.29,-.26,lit);
  float inside=step(-5.58,wp.x)*step(wp.x,2.54)*step(-5.25,wp.z)*step(wp.z,.41);
  float shop=exp(-pow(abs(wp.z-.44)/2.4,2.))*step(-5.6,wp.x)*step(wp.x,2.69);
  vec3 mul=mix(vec3(.682,.648,.80),vec3(.964,.946,1.01),shade);
  mul+=vec3(.13,.041,-.024)*shop+vec3(.095,.056,-.062)*inside;
  float rim=1.-smoothstep(.08,.26,abs(dot(n,normalize(cameraPosition-wp))));
  vec3 outC=c*mul+vec3(.012,.016,.031)+vec3(.099,.151,.20)*rim*max(.0,n.y+.36);
  #ifdef PRINT
    outC=c*(.93+.077*smoothstep(-.58,.24,lit));
  #endif
  if(sunPower>.001){
    vec3 daylight=summerPaint(c,wp,n,normalize(cameraPosition-wp));
    outC=mix(outC,daylight,sunPower*mix(.62,.86,summer)*(1.-inside));
  }
  gl_FragColor=vec4(skyWash(outC,wp),1.);
 }`;
const painted=new Map();
traveler.traverse(obj=>{
  if(!obj.isMesh||obj.material===toonOutline||obj.material.userData.lacquer)return;
  const src=obj.material;
  if(!painted.has(src))painted.set(src,new T.ShaderMaterial({vertexShader:celVert,fragmentShader:heroShade,
    uniforms:src.uniforms,defines:src.defines,side:src.side}));
  obj.material=painted.get(src);
  if(!src.uniforms.decal.value&&obj.parent!==brollyCanopy)obj.add(new T.Mesh(obj.geometry,toonOutline));
  if(obj.parent===brollyCanopy){obj.material=obj.material.clone();Object.assign(obj.material.uniforms,daylightUniforms);obj.material.side=T.DoubleSide;}
});
const shoeShade=new T.Mesh(plane,new T.MeshBasicMaterial({map:aoTex,transparent:true,opacity:.81,depthWrite:false}));
shoeShade.rotation.x=-PI/2;shoeShade.scale.set(.83,.607,1);shoeShade.renderOrder=1;scene.add(shoeShade);
const splashes=Array.from({length:6},()=>{
  const m=new T.Mesh(new T.RingGeometry(.88,1,32),new T.MeshBasicMaterial({color:0x81bdda,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
  m.rotation.x=-PI/2;m.visible=false;scene.add(m);return m;
});
function kickWater(x,z){
  if(summer.value>.62)return;
  const m=splashes.find(s=>!s.visible)||splashes[0];m.position.set(x,.017,z);m.visible=true;m.userData.age=0;
}
const localRig={traveler,hips,chest,head,satchel,parasol,sleeved,parcel,bottle,handItem,gait,tresses,shoeShade};
const gripRotation=new T.Quaternion(),gripAim=new T.Euler(0,0,0,'YXZ'),gripSight=v();
function poseWeapon(rig,spec,age,amount,stride,reach,aimYaw=0){
  const {chest,head,gait,handItem,hips}=rig;
  const firearm=spec.kind==='pistol'||spec.kind==='smg'||spec.kind==='rocket';
  // The shoulder camera looks over the avatar's -X arm (local forward is +Z).
  const {arm,fore,palm}=gait[firearm?0:1];
  if(handItem.parent!==palm)palm.add(handItem);
  const heavy=spec.kind==='wrench'||spec.kind==='mallet',quick=spec.kind==='pipe'||spec.kind==='bokken';
  const {windup,active,cooldown}=spec,end=windup+active;
  const smooth=x=>x*x*(3-2*x);
  if(spec.speed){
    if(firearm){
      const prep=age>0?smooth(clamp(age/max(1,windup),0,1)):1;
      const kick=age>=windup?Math.exp(-(age-windup)/(spec.kind==='rocket'?9:spec.kind==='smg'?4.5:6)):0;
      const shoulder=spec.kind==='rocket',twoHand=spec.kind==='smg'||shoulder;
      chest.rotation.y+=shoulder?.14:.09;head.rotation.y-=shoulder?.13:.1;
      chest.rotation.x+=shoulder?.065:.025;
      arm.rotation.set(
        -(.69+(shoulder?.13:.06)*prep)+(shoulder?.26:.12)*kick,
        shoulder?.04:.08,
        -.27+(shoulder?.055:.025)*prep,'YXZ');
      fore.rotation.x=-(.96-(shoulder?.12:.08)*prep)-(shoulder?.34:.2)*kick;
      const off=gait[1];
      if(twoHand){
        off.arm.rotation.x=-.58+(shoulder?.1:.04)*prep-(shoulder?.22:.08)*kick;
        off.arm.rotation.z=.25+(shoulder?.08:.03)*prep;
        off.fore.rotation.x=-1.18-(shoulder?.18:.04)*kick;
      }else{
        off.arm.rotation.x=-.18-.16*prep+.12*kick;off.arm.rotation.z=.1;
        off.fore.rotation.x=-.42-.12*prep;
      }
      const pitch=rig===localRig&&!overview?clamp(-Math.asin(cam.getWorldDirection(gripSight).y),-.95,.9):0;
      gripAim.set(pitch-.085*kick,aimYaw+.05,-.09+.05*kick,'YXZ');
      gripRotation.copy(chest.quaternion).multiply(arm.quaternion).multiply(fore.quaternion).multiply(palm.quaternion).invert();
      handItem.quaternion.setFromEuler(gripAim).premultiply(gripRotation);
      return;
    }
    const ready=smooth(clamp(age/windup,0,1))*(1-smooth(clamp((age-windup-8)/(cooldown-windup-8),0,1)));
    const recoil=age>=windup?Math.exp(-(age-windup)*.22):0;
    chest.rotation.y-=.28*ready;head.rotation.y+=.21*ready;
    arm.rotation.set(-.61-.62*ready+.13*recoil,-.22,.19-.1*ready,'YXZ');
    fore.rotation.x=-.89+.52*ready-.32*recoil;
    gripAim.set(.37*(1-ready)-.19*recoil,.29*(1-ready)+aimYaw,0,'YXZ');
    gripRotation.copy(chest.quaternion).multiply(arm.quaternion).multiply(fore.quaternion).multiply(palm.quaternion).invert();
    handItem.quaternion.setFromEuler(gripAim).premultiply(gripRotation);
    return;
  }
  const load=smooth(clamp(age/windup,0,1)),recover=smooth(clamp((age-end)/(cooldown-end),0,1));
  const k=load*(1-recover),phase=clamp((age-windup)/active,0,1),sweep=1-2*phase;
  const drive=sin(PI*phase),twist=(heavy?.29:.56)*sweep*k;
  chest.rotation.y+=twist;head.rotation.y-=twist*.76;
  chest.rotation.x+=k*((heavy?.27:.13)*phase-.064*sweep);
  chest.rotation.z-=k*.08*sweep;hips.position.y-=k*(heavy?.093:.045)*phase;
  const off=gait[0];off.arm.rotation.z-=.25*k;off.arm.rotation.x-=.53*sweep*k;
  off.fore.rotation.x-=.37*k;
  arm.rotation.set(-.38+.1*amount*cos(stride)-.42*reach-k*(.56+.48*drive+(heavy?.56:.18)*sweep),
    k*(.57*sweep-.43),.28+.12*k,'YXZ');
  fore.rotation.x=-.79+.49*drive*k-.33*reach-(heavy?.55:.27)*k*max(0,sweep);
  // The weapon stays in the fist. Cancel inherited rotations to aim relative to player forward.
  const yaw=spec.arc*PI/360*sweep-.14-.16*phase;
  const pitch=heavy?-.84+1.42*phase:quick?-.45+.78*phase:-.12+.16*phase;
  gripAim.set(-.32*(1-k)+k*pitch+.035*amount*cos(stride),.66*(1-k)+yaw*k+aimYaw,
    (heavy||spec.kind==='pan'?1.12:.18)*(1-k)+.36*k*sweep,'YXZ');
  gripRotation.copy(chest.quaternion).multiply(arm.quaternion).multiply(fore.quaternion).multiply(palm.quaternion).invert();
  handItem.quaternion.setFromEuler(gripAim).premultiply(gripRotation);
}
function knockdownPose(rig,age){
  const {hips,chest,head,gait}=rig;
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  const fall=smooth((age-.06)/.43),down=fall;
  const brace=sin(PI*down),bounce=sin(PI*clamp((age-.49)/.17,0,1));
  // Rotate around the pelvis, then solve each heel in ground space as the knees buckle.
  hips.rotation.x=-PI*.5*down;
  hips.position.y=.666-.451*down-.117*brace+.037*bounce;
  hips.position.z=-.15*brace+.1*down;
  chest.rotation.x+=.123*down+.24*brace+.08*bounce;
  chest.rotation.z+=.1*brace;
  head.rotation.y+=.28*down;
  head.rotation.x+=.15*down+.22*brace;
  for(const j of gait){
    const side=j.s;
    j.thigh.position.x+=side*.048*down;
    bend(j.thigh,j.shin,.277,.285,(side>0?.53:.39)*down+.11*brace,hips.position.y-.106,1,1);
    j.thigh.rotation.x-=hips.rotation.x;
    j.boot.rotation.x=-hips.rotation.x-j.thigh.rotation.x-j.shin.rotation.x-1.36*down;
    j.arm.rotation.z+=side*((side>0?.57:.35)*down+.74*brace);
    j.arm.rotation.x+=.46*down-.33*brace;
    j.fore.rotation.x+=.07*down-.45*brace;
  }
  return down;
}
// One half-turn per footfall. Only the animation consumes distance; the game
// still owns the speed, including indoor movement and the meal boost.
const walkStep=.609,runContact=.201;
function advanceGait(motion,meters,dt,grounded){
  const speed=meters/dt;
  const effort=grounded?clamp((speed-2.11)/.34,0,1):0;
  const k=1-Math.exp(-dt*14);
  motion.run+=(effort*effort*(3-2*effort)-motion.run)*k;
  if(motion.run<.001)motion.run=0;
  motion.stepSize+=(clamp(.54+.146*speed,.88,1.17)-motion.stepSize)*k;
  if(grounded)motion.stride+=meters*PI/(walkStep+(motion.stepSize-walkStep)*motion.run);
}
function footfall(s,previous){
  const step=Math.floor(s.stride/PI);
  if(step<=Math.floor(previous/PI)||s.downUntil||s.jumpY||s.landing)return;
  const side=step%2?-1:1,forward=runContact*s.stepSize*s.run;
  const x=s.x+side*.092*cos(s.angle)+forward*sin(s.angle);
  const z=s.z-side*.092*sin(s.angle)+forward*cos(s.angle);
  const kind=s.inside?'tile':s.floor===0?'road':s.floor>.18?'mat':'stone';
  foley.play(kind,x,z);
  if(kind==='road')kickWater(x,z);
}
// Foot path: phase (two steps per loop), forward reach, clearance, toe pitch.
// Keep a little knee flex even at 1.17x reach. Repeat the boundary keys for a smooth loop.
const runKeys=[
  [-.12, .261,.041,-.16], [0,runContact,0,-.065], [.14, .061,0,0],
  [.32,-.119,0,.075], [.46,-.246,0,.45], [.55,-.296,0,.72],
  [.68,-.346,.064,1.03], [.86,-.353,.206,1.19], [1.04,-.257,.235,1.06],
  [1.24,-.09,.153,.82], [1.44,.137,.101,.52], [1.61,.254,.072,.22],
  [1.76,.272,.061,-.045], [1.88,.261,.041,-.16], [2,runContact,0,-.065], [2.14,.061,0,0]
];
const runPath=new T.CubicInterpolant(runKeys.map(k=>k[0]),runKeys.flatMap(k=>k.slice(1)),3);
function runLeg(j,phase,hipY,stepSize,blend){
  const [reach,lift,pitch]=runPath.evaluate(phase);
  // Roll off the toe without pushing the sole below the street.
  const ankle=.102*cos(pitch)+(pitch>0?.168:-.088)*sin(pitch)+max(0,lift);
  bend(j.thigh,j.shin,.277,.285,reach*stepSize,hipY-ankle,1,blend);
  j.boot.rotation.x=-j.thigh.rotation.x-j.shin.rotation.x+pitch*blend;
}
function animatePlayer(p,t,dt,rig=localRig){
  const {traveler,hips,chest,head,satchel,parasol,sleeved,parcel,bottle,handItem,gait,tresses,shoeShade}=rig;
  const height=p.jumpY||0,tuck=clamp(height/.54,0,1),air=tuck*tuck*(3-2*tuck),crouch=(p.crouch||0)*(1-air);
  const squat=max(crouch,p.landing||0),stride=p.stride,amount=p.walk*(1-air),reach=sin(clamp(p.reach/.49,0,1)*PI),breath=sin(2.75*t);
  const run=p.riding||p.downUntil?0:p.run*amount*(1-squat)*(1-min(1,2.6*(p.landing||0)));
  // Spread the weight transfer over the whole step, with no velocity break at touchdown.
  const drive=cos(stride+.62),bounce=sin(2*stride+.18),walkBob=cos(2*stride);
  traveler.position.set(p.x,p.ground+height,p.z);traveler.rotation.set(0,p.angle,0);
  hips.position.x=.012*run*cos(stride-.61);
  hips.position.y=.666-.0155*amount*(1+walkBob)-.273*squat;
  hips.position.y+=(.611-.010*bounce-hips.position.y)*run;
  hips.position.z=-.073*squat;
  hips.rotation.x=0;
  chest.rotation.y=.087*sin(stride)*amount*(1-run)+.17*drive*run-.108*reach;
  chest.rotation.z=.025*amount*cos(stride)+.009*breath+.033*run*sin(stride);
  chest.rotation.x=.055*amount+.062*reach+.36*squat+.105*air+run*(.17+.012*bounce);
  const hitAge=p.hit?t-p.hit*.01:99,flinch=hitAge>=0?max(0,1-hitAge/.27):0;
  chest.rotation.x-=.29*flinch;chest.rotation.z+=.14*flinch;
  satchel.visible=true;satchel.rotation.x=.048*amount*sin(2*stride)+run*(.067-.09*cos(2*stride));
  head.rotation.y=.084*sin(1.07*t)*(1-amount)-.045*amount*sin(stride)*(1-run)-.145*run*drive;
  head.rotation.z=-.027*sin(1.31*t)*(1-amount);
  head.rotation.x=-.076+.024*breath-.047*amount-.15*flinch-.3*squat-.09*air-run*(.145+.010*bounce);
  head.position.y=.718+.005*breath+.007*amount*(1-run)*walkBob+.004*run*bounce;
  facePrint.uniforms.decal.value=eyeMaps[+(t%3.79<.116||t%9.3>9.208)];
  for(const node of tresses)node.rotation.x=.062*sin(3.08*t)+.086*amount*sin(stride)+run*(.2+.095*sin(2*stride-.85));
  const spec=canUseWeapon(p)&&weaponSpecs.get(p.weapon);
  const opened=p.borrowed&&!p.inside&&!p.awning&&!p.riding&&!spec&&!p.downUntil;
  for(const j of gait){
    j.thigh.position.x=j.s*(.095+.04*squat);j.arm.rotation.y=0;
    const walk=cos(stride)*j.s*amount,lift=max(0,sin(stride)*j.s)*amount;
    j.thigh.rotation.x=-.414*walk-.366*lift;
    j.shin.rotation.x=.727*lift+.044*amount;
    // Solve the bent legs against the floor, keeping the supporting boot planted.
    if(squat>.001)bend(j.thigh,j.shin,.277,.285,.073*squat+.138*walk+.034*j.s*squat,hips.position.y-.104-.08*lift,1,min(1,squat*4));
    if(air>0){
      j.thigh.rotation.x+=air*((j.s>0?-1.04:-.22)-j.thigh.rotation.x);
      j.shin.rotation.x+=air*((j.s>0?1.24:1.03)-j.shin.rotation.x);
    }
    j.boot.rotation.x=-j.thigh.rotation.x-j.shin.rotation.x+.18*lift+.26*air;
    j.arm.rotation.z=j.s*(.155+.058*amount+.051*reach+.105*squat+.58*air);
    j.arm.rotation.x=.35*walk+.04*sin(2.75*t)+.038-.34*squat+j.s*.33*air;
    j.fore.rotation.x=-.215-.226*amount-.66*squat-.23*air;
    if(run>.001){
      runLeg(j,(stride/PI+(j.s<0?1:0))%2,hips.position.y,p.stepSize,run);
      const swing=drive*j.s;
      j.arm.rotation.x+=(.13+.8*swing-j.arm.rotation.x)*run;
      j.fore.rotation.x+=(-1.32+.19*swing-j.fore.rotation.x)*run;
    }
    if(j.s>0){
      j.arm.rotation.x-=1.245*reach;j.fore.rotation.x-=.298*reach;
      if(opened){j.arm.rotation.x=-.208;j.fore.rotation.x=-1.642;}
    }else if(p.can||p.basket){j.arm.rotation.x=.032;j.fore.rotation.x=-1.38;}
    j.arm.rotation.z+=j.s*.49*flinch;
  }
  const downAge=p.downUntil?t-(p.downUntil*.01-10):0;
  p.prone=p.downUntil?knockdownPose(rig,downAge):0;
  parcel.visible=p.basket&&!p.riding&&!p.downUntil;bottle.visible=p.can&&!p.basket&&!p.riding&&!p.downUntil;
  handItem.visible=!!spec;
  if(spec){
    for(const model of handItem.children)model.visible=model.name===p.weapon;
    if(!p.riding||p.rail&&!p.rail.Seat)poseWeapon(rig,spec,p.attack?t*100-p.attack:0,amount,stride,reach);
  }
  parasol.visible=opened;sleeved.visible=p.borrowed&&!opened&&!p.downUntil;
  if(opened){
    parasol.position.set(.267,.916,.241);parasol.rotation.set(-.157,.1,.159);
    parasol.position.y+=.019*amount*(1-run)*walkBob-run*(.05+.010*bounce);
  }
  shoeShade.position.set(p.x,p.floor+.012,p.z);shoeShade.material.opacity=(p.inside?.52:.73)/(1+height*2.5);
  shoeShade.rotation.z=p.angle;shoeShade.scale.y=.607+1.55*p.prone;
  if(rig===localRig)for(const m of splashes)if(m.visible){const t=(m.userData.age+=dt)/.47;m.scale.setScalar(.066+.221*t);m.material.opacity=.49*max(0,1-t);if(t>=1)m.visible=false;}
}
