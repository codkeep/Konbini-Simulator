const coastLine=(()=>{
  const {track,stops,bridge}=district.line,{stations,car:spec}=district.railway;
  const matcha='#147366',deep='#104841',ivory='#ffe9b3',brass='#e5af60',lamp='!fff3b5';
  const {cars,articulate}=makeCommuter(spec),gates=[],sectors=[],panels=[];
  const sample=i=>track[(i%track.length+track.length)%track.length];
  function point(d){
    const i=Math.floor(d),f=d-i,a=sample(i),b=sample(i+1);
    return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
  }
  function at(i,fn){
    const [x,z,h]=sample(i),[a,b]=sample(i-1),[u,v]=sample(i+1);
    site(x,h,z,Math.atan2(u-a,v-b),fn);
  }
  function segment(i,j,side,y,w,h,color,endY=y){
    const [x,z,a]=sample(i),[u,v,b]=sample(j),len=Math.hypot(u-x,v-z);
    const rise=b-a+endY-y;
    site((x+u)/2,(a+b+y+endY)/2,(z+v)/2,Math.atan2(u-x,v-z),()=>{
      slat(side,0,0,w,h,Math.hypot(len,rise)+.045,color,[-Math.atan2(rise,len),0,0]);
    });
  }
  const gravel=tex(256,256,g=>{
    rect(g,0,0,256,256,'#55505a');
    for(let i=0;i<1450;i++)disc(g,rnd(0,256),rnd(0,256),rnd(.9,3.7),pick(['#34394c','#7e7372','#63616b']));
    for(let k=0;k<5;k++){
      const y=k*51.2;rect(g,26,y,204,17,'#25283a');rect(g,26,y,204,13,'#907463');
      for(const x of [74,182])rect(g,x-11,y-1,22,16,'#303341');
    }
  });
  const {crossings}=district.line;
  function crossing({x,z,yaw,width,i}){
    const [a,b]=sample(i),[u,v]=sample(i+1),skew=Math.atan2(u-a,v-b)-yaw;
    const clearance=(2.36+width*.5*abs(cos(skew)))/max(.5,abs(sin(skew)));
    const pole=group(island,x,0,z);pole.rotation.y=yaw;
    parts(pole,()=>{
      slat(0,.126,0,width,.096,2*clearance,'#757c84');
      for(const side of [-1,1]){
        slat(side*(width*.5-.11),.181,0,.121,.012,2*clearance,'#ffdf8f');
        slat(0,.019,side*(clearance+1.06),width-.21,.014,.21,pale);
        const sideX=side*(width*.5+.19),sideZ=side*(clearance+.42);
        const gate=group(pole,sideX,1.04,sideZ),lights=[];
        gates.push({gate,side,lights,x,z});
        const n=Math.ceil(width/.49);
        parts(gate,()=>{for(let k=0;k<n;k++)slat(-side*(k+.5)*width/n,0,0,width/n+.002,.135,.115,k%2?ink:'#ffbd21');});
        for(const j of [-1,1]){
          const lens=group(pole,sideX+j*.235,2.72,sideZ);lights.push(lens);
          parts(lens,()=>oval(0,0,0,.148,.148,.184,'!ff4236'));
        }
        site(sideX,0,sideZ,0,()=>{
          for(let j=0;j<14;j++)cyl(0,.135+j*.27,0,.095,.271,j%2?ink:'#ffb323',8);
          box(0,.51,0,.52,.92,.56,'#d3952b');
          for(const sign of [-1,1]){
            oval(sign*.235,2.72,0,.195,.195,.157,ink);
            site(0,3.46,0,[0,0,sign*.84],()=>{for(let k=-3;k<=3;k++)slat(0,k*.207,0,.192,.208,.089,k%2?ink:'#ffbc28');});
          }
        });
      }
    });
  }
  // Concrete deck, a recessed pair of longitudinal girders, and a service walk.
  function viaduct(i,n){
    segment(i,n,0,-.153,5.24,.363,'#a4afbc');
    segment(i,n,0,-.45,4.59,.31,'#778599');
    for(const s of [-1,1]){
      segment(i,n,s*1.83,-.71,.56,.44,'#768698');
      segment(i,n,s*1.83,-.913,.78,.083,'#9bacb3');
      segment(i,n,s*2.57,.016,.226,.25,'#e0d8c7');
      segment(i,n,s*2.49,.81,.072,.067,'#637482');
      segment(i,n,s*2.49,.46,.044,.044,'#8698a4');
      at(i,()=>slat(s*2.49,.455,0,.062,.766,.07,'#526278'));
    }
  }
  for(let k=-4;k<=4;k++){
    const i=bridge+k*16,[,,h]=sample(i),top=h-1.48,base=seaside.waterLevel-.18;
    at(i,()=>{
      for(const s of [-1,1]){
        slat(s*1.82,-1.018,0,.72,.144,.72,'#454f68');
        slat(s*1.82,-1.107,0,.9,.064,.85,'#c8bca7');
      }
      slat(0,-1.28,0,4.97,.34,1.89,'#a7b5bf');
      slat(0,-1.479,0,3.66,.124,1.752,'#889aa9');
      slat(0,(top+base)/2-h,0,2.86,top-base,1.517,'#a2b0b7');
      for(const s of [-1,1]){
        slat(s*1.42,(top+base)/2-h,0,.106,top-base,1.564,'#b9bdba');
        slat(0,(top+base)/2-h,s*.764,1.82,top-base,.045,'#95a5b0');
      }
      slat(0,base+.24-h,0,3.33,.53,2.05,'#667e88');
      slat(0,base+.51-h,0,3.33,.078,2.05,'#a5b8be');
    });
  }
  // Put the messenger on a shallow sag between real supports. The straight
  // contact wire follows every sample, including vertical transition curves.
  const poles=[];
  for(let i=0;i<track.length;i+=16)if(!crossings.some(q=>abs(q.i-i)<6))poles.push(i);
  const messenger=new Float32Array(track.length+1);
  for(const [j,i] of poles.entries()){
    const end=poles[j+1]??track.length;
    for(let k=i;k<=end;k++){
      const t=(k-i)/(end-i);messenger[k]=5.65-1.85*t*(1-t);
    }
  }
  for(let start=0;start<track.length;start+=48){
    const section=group(island),[x,z]=sample(start+24);sectors.push({section,x,z,span:abs(start+24-bridge)<117});
    parts(section,()=>{
      for(let i=start;i<min(start+48,track.length);i++){
        const n=i+1;
        if(i%2===0){
          const end=min(i+2,track.length),[ax,az,ay]=sample(i),[bx,bz,by]=sample(end);
          const len=Math.hypot(ax-bx,az-bz);
          site((ax+bx)/2,(ay+by)/2,(az+bz)/2,Math.atan2(bx-ax,bz-az),()=>{
            site(0,.046,0,[-Math.atan2(by-ay,len),0,0],()=>tile(0,0,0,3.68,Math.hypot(len,by-ay)+.12,gravel,0,1,'#dedee6'));
          });
          if(abs(i-bridge)<90)viaduct(i,end);
        }
        for(const s of [-1,1]){
          segment(i,n,s*.768,.111,.115,.134,'#665550');
          segment(i,n,s*.768,.185,.117,.025,'#c7d7dc');
        }
        segment(i,n,0,4.867,.034,.034,'#34344a');
        segment(i,n,0,messenger[i],.026,.026,'#474e62',messenger[n]);
        if(i%4===0)at(i,()=>slat(0,(4.88+messenger[i])/2,0,.021,messenger[i]-4.88,.021,steel));
        if(i%16===0&&poles.includes(i))at(i,()=>{
          cyl(2.34,3.01,0,.101,6.05,'#536070',9,.071);
          slat(2.34,.23,0,.34,.46,.34,'#adb9be');
          slat(1.02,5.72,0,3.23,.088,.106,'#4b5766');
          bar([2.34,4.48,0],[.98,5.72,0],.044,steel,6);
          bar([2.34,5.08,0],[.05,4.9,0],.032,steel,6);
          for(const j of [-1,0,1])cyl(.21,5.53+j*.081,0,.115,.054,'#accfc9',8);
          cyl(.21,5.51,0,.068,.363,'#8c9ea9',7);
          bar([.21,5.36,0],[0,4.88,0],.026,steel,6);
          slat(2.34,1,0,.23,.18,.23,'#ffc236');
        });
      }
    });bake();
  }
  crossings.forEach(crossing);
  const board=label('月 見 環 状 線   •   TSUKIMI LOOP','#093f3b','#ffeaca',896,112,64);
  function signFace(x,y,z,w,h,map,yaw){
    emit(plane,x,y,z,w,h,1,'!ffffff',yaw,false,enamel(map,1,true));
  }
  const signCasing=enamel(null,1,true);
  function platformDeck({height,outline}){
    const edge=outline.map(([x,z])=>new T.Vector2(x,-z));
    const deck=new T.ExtrudeGeometry(new T.Shape(edge),{depth:height,bevelEnabled:false});
    emit(deck,0,0,0,1,1,1,'#8291a1',[-PI/2,0,0]);
    // The first half is the rail edge. Follow it with continuous safety lines.
    const near=edge.slice(0,edge.length/2),far=edge.slice(edge.length/2).reverse();
    const inset=d=>near.map((p,i)=>p.clone().lerp(far[i],d/p.distanceTo(far[i])));
    for(const [lo,hi,color] of [[.014,.106,pale],[.31,.55,'#ffd368']]){
      const strip=new T.Shape(inset(lo).concat(inset(hi).reverse()));
      emit(new T.ShapeGeometry(strip),0,height+.005,0,1,1,1,color,[-PI/2,0,0]);
    }
  }
  function platform(i,id){
    const name=stations[id][0];
    const sign=tex(768,224,g=>{
      rect(g,0,0,768,224,'#fff7dc');rect(g,0,156,768,68,'#127663');
      disc(g,77,78,58,'#13836f');say(g,'0'+(id+1),77,76,57,'#fff6da');say(g,name,428,75,96,'#182c40');
      say(g,stations[(id+3)%4][0]+'      ●      '+stations[(id+1)%4][0]+'  →',384,188,42,'#ffedbe');
    });
    platformDeck(district.line.platforms[id]);
    for(const d of [-12,0,12])at(i+d,()=>{
      for(const j of [-1,1]){
        slat(-5.26,1.58,j*3.27,.17,3.16,.18,deep);
        if(d!==0||j<0)bar([-5.26,2.22,j*3.27],[-3.82,3.13,j*3.27],.054,steel,6);
        slat(-3.99,3.09,j*2,.13,.067,3.43,lamp);
      }
      slat(-3.81,3.27,0,4.58,.22,9.45,deep,[0,0,.048]);slat(-1.52,3.38,0,.087,.12,9.44,'!82e8bd');
      emit(cube,-5.16,1.82,0,.15,1.08,3.55,ink,0,false,signCasing);
      for(const side of [-1,1])signFace(-5.16+side*.087,1.82,0,3.45,.995,sign,side*PI/2);
      for(let j=-2;j<=2;j++){slat(-4.95,.54,j*.61,.49,.112,.584,j%2?matcha:ivory);slat(-5.16,.756,j*.61,.098,.44,.58,matcha);}
      for(const j of [-1.17,1.17])slat(-4.98,.32,j,.19,.45,.11,steel);
      signFace(-1.46,3.36,0,3.87,.477,board,PI/2);
    });
    const display=tex(768,120,()=>{});
    at(i,()=>site(-3.51,2.67,3.27,0,()=>{
      // Separate outward-facing screens on an opaque, roof-mounted housing.
      emit(cube,0,0,0,3.22,.59,.14,ink,0,false,signCasing);
      for(const s of [-1,1]){
        slat(s*1.18,.426,0,.055,.31,.058,steel);
        signFace(0,0,s*.082,3.12,.49,display,s>0?0:PI);
      }
    }));
    panels.push({display,id});
  }
  stops.forEach(platform);
  const linkPoints=[[2.85,4.99],[-176.36,0]];
  for(const [id,[x,z]] of linkPoints.entries())site(x,0,z,id?PI/2:0,()=>{
    cyl(0,.12,0,.31,.23,deep,12);cyl(0,1.2,0,.051,2.3,brass,8);
    cyl(0,2.12,0,.43,.105,deep,24,.43,[PI/2,0,0]);
    const ticket=label(id?'便利店':'西堤町','#fce7b1','#174a44',384,118,92);
    const icon=tex(192,192,g=>{
      rect(g,32,22,128,124,'#fff0bc',24);rect(g,45,46,102,52,'#154f4c',9);
      for(const x of [62,130])disc(g,x,120,10,'#154f4c');
      for(const s of [-1,1])line(g,[[96+s*29,147],[96+s*52,173]],'#fff0bc',10);
    });
    for(const side of [-1,1]){
      signFace(0,2.12,side*.058,.69,.69,icon,side<0?PI:0);
      signFace(0,1.38,side*.083,1.09,.36,ticket,side<0?PI:0);
    }
    ring(0,.024,0,.72,.025,tea,[PI/2,0,0]);
  });
  bake();
  let state=null,tick=0,open=false,lastBell=-1,lastStop=null,center=0;
  function receive(w){
    state=w?.Rail;tick=w?.Tick||0;
    if(!state)lastStop=null;
    for(const m of cars){
      if(!state)m.body.visible=false;
      m.seats=state?.Cars[m.index].Seats.slice(0,spec.seats.length)||[];
    }
  }
  function update(now,dt,first=false){
    for(const {section,x,z,span} of sectors)section.visible=overview||Math.hypot(x-p.x,z-p.z)<(span?295:177);
    if(!state)return;
    const left=max(0,state.Until-now*100),age=1200-left;
    open=state.Stopped&&state.Until-tick>=55&&state.Until-tick<=1155;
    const gap=state.Stopped?clamp(min(age/45,left/55),0,1):0,k=first?1:1-Math.exp(-dt*28);
    const speed=state.Cars[0].Speed||0,estimated=state.Center+speed*clamp(now-tick*.01,0,.08);
    // Keep the odometer unwrapped across station zero. Only correct the
    // residual error, not the whole motion, when a snapshot arrives.
    const goal=estimated+Math.round((center-estimated)/track.length)*track.length;
    const advance=center+speed*dt;
    center=first||state.Stopped||abs(goal-advance)>2?goal:max(center,advance+(goal-advance)*k);
    const [cx,cz]=point(center),visible=overview||Math.hypot(cx-p.x,cz-p.z)<240;
    let bell=false;
    for(const m of cars){
      m.distance=center+((cars.length-1)/2-m.index)*9;
      const [x,z,h]=point(m.distance+2.86),[u,v,b]=point(m.distance-2.86);
      m.x=(x+u)/2;m.z=(z+v)/2;m.alt=.35+(h+b)/2;
      m.heading=Math.atan2(x-u,z-v);m.speed=speed;m.steer=-Math.atan2(h-b,5.72);
      m.body.visible=visible;m.body.position.set(m.x,m.alt,m.z);m.body.rotation.set(m.steer,m.heading,0,'YXZ');
      // Keep the ceiling and windows in an aisle view. Only remove the
      // surfaces actually between an exterior chase camera and the rider.
      const cutaway=p.rail&&abs(p.rail.Along+m.index*9)<10&&!overview&&eyeBlend<.85;
      const side=(cam.position.x-m.x)*cos(m.heading)-(cam.position.z-m.z)*sin(m.heading);
      const along=(cam.position.x-m.x)*sin(m.heading)+(cam.position.z-m.z)*cos(m.heading);
      const height=(cam.position.y-m.alt)*cos(m.steer)+along*sin(m.steer);
      m.roof.visible=!cutaway||height<2.14;
      m.sides.forEach((wall,i)=>wall.visible=!cutaway||(i?1:-1)*side<1.12);
    }
    if(visible){
      articulate(point,gap*gap*(3-2*gap));
      if(speed>0||gap>0&&gap<1)dirty=true;
    }
    for(const {gate,side,lights,x,z} of gates){
      const close=cars.some(c=>Math.hypot(c.x-x,c.z-z)<37);
      gate.rotation.z+=((close?0:-side*1.423)-gate.rotation.z)*k*.42;
      lights.forEach((l,i)=>l.visible=close&&Math.floor(now*3)%2===i);
      if(close&&Math.hypot(p.x-x,p.z-z)<18)bell=true;
    }
    if(bell&&lastBell!==Math.floor(now*2.6)){lastBell=Math.floor(now*2.6);foley.play('crossing');}
    if(lastStop&&!state.Stopped&&(p.vehicle?.id==='rail'||cars.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<21)))foley.play('rail-chime');
    lastStop=state.Stopped;
    for(const panel of panels){
      const {display,id}=panel,here=state.Stopped&&state.Station===id;
      const txt=here?'発車  '+Math.ceil(left/100)+' s':'到着  '+Math.ceil((state.Arrivals[id]-tick)/100)+' s';
      if(panel.txt===txt)continue;panel.txt=txt;
      const g=display.image.getContext('2d');rect(g,0,0,768,120,'#0b2433');
      const color=here?'#93ffc7':'#ffc457';
      say(g,'M0'+(id+1),84,60,57,color,132);
      say(g,stations[id][0],315,60,61,color,270);
      say(g,txt,615,60,58,color,268);display.needsUpdate=true;
    }
  }
  // Interpolate in train space, not between world snapshots: the carriage
  // moves several times faster than the passenger and pitches over the bridge.
  const foot=v(),other=v();
  function locate(s,b,dt){
    const r=s.rail,t=1-Math.exp(-dt*26);
    b.along+=(r.Along-b.along)*t;
    b.side+=((r.Seat?Math.sign(r.Side)*.22:r.Side)-b.side)*t;
    const i=clamp(Math.round(-b.along/9),0,cars.length-1),m=cars[i];
    const half=spec.d/2,z=b.along+i*9,end=clamp(z,-half,half);
    foot.set(b.side,.38,end).applyQuaternion(m.body.quaternion).add(m.body.position);
    const next=cars[i-Math.sign(z)];
    if(z!==end&&next){
      other.set(b.side,.38,-end).applyQuaternion(next.body.quaternion).add(next.body.position);
      foot.lerp(other,abs(z-end)/(9-2*half));
    }
    // Blend the view's tangent over a couple of steps on either side of a joint.
    const turn=next?Math.atan2(sin(next.heading-m.heading),cos(next.heading-m.heading)):0;
    b.railHeading=m.heading+turn*.5*clamp((abs(z)-3.3)/1.2,0,1);
    s.x=foot.x;s.z=foot.z;s.floor=s.ground=foot.y;
    b.sit=clamp(b.sit+(r.Seat?1:-1)*dt*3.9,0,1);
  }
  function interior(){
    const r=p.rail,m=cars[r.Car],z=r.Along+r.Car*9;
    const target={id:'rail',index:r.Car};
    if(r.Seat)return {...target,action:'railStand'};
    if(abs(abs(z)-2.87)<.59&&r.Side<=.29)return {...target,action:'exit'};
    let best=Infinity,seat=0;
    if(abs(z)<2.26)for(let i=1;i<spec.seats.length;i++){
      if(m.seats[i])continue;
      const [x,a]=spec.seats[i],dx=x-r.Side,dz=a-z,d=Math.hypot(dx,dz);
      if(d>1.29)continue;
      const score=d+.19*(dx*sin(pose.a-m.heading)+dz*cos(pose.a-m.heading))/d;
      if(score<best){best=score;seat=i;}
    }
    if(seat)return {...target,action:'railSit',seat};
    return target;
  }
  function nearby(){
    if(!state||p.deck)return null;
    for(const [index,[x,z]] of linkPoints.entries())if(Math.hypot(p.x-x,p.z-z)<1.45)return {id:'railLink',index,x,z};
    for(const [id,i] of stops.entries()){
      const [x,z]=sample(i);if(Math.hypot(p.x-x,p.z-z)>31)continue;
      let best=Infinity,dist=Infinity;
      for(let j=-18;j<=18;j++){
        const [a,b]=sample(i+j),[u,v]=sample(i+j+1),d=Math.hypot(p.x-a+3.5*(v-b),p.z-b-3.5*(u-a));
        if(d<dist){dist=d;best=j;}
      }
      if(dist>2.43)continue;
      const car=cars[clamp(Math.round((cars.length-1)/2-best/9),0,cars.length-1)];
      return {id:'rail',index:car.index,station:id,x:sample(i+best)[0],z:sample(i+best)[1]};
    }
    return null;
  }
  function describe(target){
    if(target.id==='railLink')return ['月见站接驳',target.index?'便利店前':'西堤町 · 环线站台','前往'];
    const aboard=!!p.rail,id=aboard?state.Station:target.station;
    const here=state.Stopped&&state.Station===id,name=stations[id][0],remain=Math.ceil((state.Until-tick)/100);
    const title='月见环线 · '+(target.index+1)+' 号车';
    if(aboard){
      const info=here?name+' · '+remain+' 秒后发车':'下一站 '+name+' · '+remain+' 秒';
      if(target.action==='railStand')return [title,info,'起身'];
      if(target.action==='railSit')return [(target.index+1)+' 号车 · '+target.seat+' 号座',info,'坐下'];
      if(target.action==='exit'&&here)return [title,info,open?'下车':'车门启闭',!open];
      return [title,info,here?'站台侧车门':'行驶中',true];
    }
    if(!here)return [name+' · 月见环线','距到站 '+Math.ceil((state.Arrivals[id]-tick)/100)+' 秒','候车',true];
    const n=cars[target.index].seats.slice(1).filter(Boolean).length;
    return [name+' · '+(target.index+1)+' 号车',remain+' 秒后发车 · '+(6-n)+' 空座',open?'上车':'车门启闭',!open];
  }
  return {cars,receive,update,nearby,interior,describe,locate};
})();
