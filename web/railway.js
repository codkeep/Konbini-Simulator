const coastLine=(()=>{
  const {track,stops,bridge}=district.line,{stations,car:spec}=district.railway;
  const matcha='#147366',deep='#104841',ivory='#ffe9b3',brass='#e5af60',lamp='!fff3b5';
  const cars=[],gates=[],sectors=[],panels=[];
  const sample=i=>track[(i%track.length+track.length)%track.length];
  function at(i,fn){
    const [x,z,h]=sample(i),[a,b]=sample(i-1),[u,v]=sample(i+1);
    site(x,h,z,Math.atan2(u-a,v-b),fn);
  }
  function segment(i,j,side,y,w,h,color){
    const [x,z,a]=sample(i),[u,v,b]=sample(j),len=Math.hypot(u-x,v-z);
    site((x+u)/2,(a+b)/2,(z+v)/2,Math.atan2(u-x,v-z),()=>{
      slat(side,y,0,w,h,Math.hypot(len,b-a)+.045,color,[-Math.atan2(b-a,len),0,0]);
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
  const crossings=[36,68,-68].map(x=>track.reduce((best,[a,b],i)=>Math.hypot(a-x,b-188)<Math.hypot(track[best][0]-x,track[best][1]-188)?i:best,0));
  function crossing(i){
    const [x,z]=sample(i),[a,b]=sample(i+1),rot=Math.atan2(a-x,b-z);
    site(x,0,z,rot,()=>{
      slat(0,.128,0,5.8,.096,6.65,'#535763');
      for(const side of [-1,1]){
        slat(side*2.36,.186,0,.17,.01,6.6,'#ffdf8f');
        for(let k=-3;k<=3;k++)slat(side*5.66,.027,k*.83,1.62,.016,.39,'#c7d8df');
        const pole=group(island,x,0,z);pole.rotation.y=rot;
        const gate=group(pole,side*3.1,1.04,side*3.35),lights=[];
        gates.push({gate,side,lights,x,z});
        const saved=basis;basis=new T.Matrix4();
        parts(gate,()=>{for(let k=0;k<13;k++)slat(0,0,-side*(k+.5)*.48,.115,.135,.482,k%2?ink:'#ffbd21');});
        for(const j of [-1,1]){
          const lens=group(pole,side*3.1,2.72,side*3.35+j*.235);lights.push(lens);
          parts(lens,()=>oval(0,0,0,.184,.148,.148,'!ff4236'));
        }
        basis=saved;
        site(side*3.1,0,side*3.35,0,()=>{
          for(let j=0;j<14;j++)cyl(0,.135+j*.27,0,.095,.271,j%2?ink:'#ffb323',8);
          box(0,.51,0,.52,.92,.56,'#d3952b');
          for(const sign of [-1,1]){
            oval(0,2.72,sign*.235,.157,.195,.195,ink);
            site(0,3.46,0,[sign*.84,0,0],()=>{for(let k=-3;k<=3;k++)slat(0,k*.207,0,.089,.208,.192,k%2?ink:'#ffbc28');});
          }
        });
      }
    });
  }
  for(let start=0;start<track.length;start+=48){
    const section=group(island),[x,z]=sample(start+24);sectors.push({section,x,z});
    parts(section,()=>{
      for(let i=start;i<min(start+48,track.length);i+=2){
        const n=min(i+2,track.length),[ax,az,ay]=sample(i),[bx,bz,by]=sample(n);
        const len=Math.hypot(ax-bx,az-bz);
        site((ax+bx)/2,(ay+by)/2,(az+bz)/2,[0,Math.atan2(bx-ax,bz-az),0],()=>{
          site(0,.046,0,[-Math.atan2(by-ay,len),0,0],()=>tile(0,0,0,3.68,Math.hypot(len,by-ay)+.12,gravel,0,1,'#dedee6'));
        });
        for(const s of [-1,1]){
          segment(i,n,s*.768,.111,.115,.134,'#665550');
          segment(i,n,s*.768,.185,.117,.025,'#c7d7dc');
        }
        segment(i,n,0,4.85,.039,.036,'#282b3c');
        if(abs(i-bridge)<90){
          segment(i,n,0,-.315,5.27,.68,'#737b82');
          for(const s of [-1,1]){
            segment(i,n,s*2.57,.02,.24,.33,pale);
            segment(i,n,s*2.58,.79,.088,.086,steel);
            at(i,()=>slat(s*2.58,.37,0,.069,.82,.075,steel));
          }
        }
        if(i%16===0&&!crossings.some(k=>abs(i-k)<5))at(i,()=>{
          cyl(2.34,2.87,0,.106,5.86,steel,8,.072);
          slat(1.08,5.22,0,3.16,.105,.125,steel);bar([2.34,4.3,0],[.86,5.2,0],.048,steel,6);
          cyl(0,5.04,0,.085,.34,ivory,7);slat(2.34,1,0,.23,.18,.23,'#ffc236');
        });
      }
    });bake();
  }
  for(const i of crossings)crossing(i);
  // Paired suspension towers, a climbing span, and curtains of trailing ivy.
  for(const d of [-34,34])at(bridge+d,()=>{
    for(const s of [-1,1]){
      slat(3.14*s,5.84,0,1.18,23.64,1.76,'#bbbbb0');slat(3.14*s,1,0,1.55,3.53,2.17,steel);
      slat(3.14*s,17.8,0,.32,.41,.34,'!ff5437');
      for(let j=0;j<23;j++)oval(3.72*s,16-j*.76,sin(j)*.57,.49,.83,.59,pick(['#548646','#789f49','#306045']),0,bud);
    }
    for(const y of [16.37,10.02,-1.43])slat(0,y,0,7.3,1.27,1.74,'#d7d5ba');
    for(const s of [-1,1])bar([s*2.86,13.5,0],[s*.88,16.35,0],.38,'#c0c3b0',8);
  });
  for(const s of [-1,1]){
    let last;
    for(let d=-76;d<=76;d+=2)at(bridge+d,()=>{
      const h=abs(d)<34?6.95+10*(d/34)**2:16.95-(abs(d)-34)*.37;
      const pt=gp(3.03*s,h,0);
      if(last){const saved=basis;basis=new T.Matrix4();bar(last,pt,.116,'#dad4b3',8);basis=saved;}last=pt;
      if(d%4===0)bar([s*2.57,.31,0],[s*3.03,h,0],.039,ivory,6);
      for(let j=0;j<4;j++)oval(s*2.72,-.2-j*.32+.31*sin(d),j*.26,.5,.67,.77,pick(['#6d9149','#478456','#30594b']),0,bud);
      if(d%8===0)oval(s*2.52,.88,0,.097,.097,.097,lamp,0,bud);
    });
  }
  for(let d=-64;d<=64;d+=16)at(bridge+d,()=>{
    slat(0,-3.47,0,3.6,5.61,1.7,'#849294');slat(0,-.89,0,5.13,.77,2.35,pale);
  });
  const board=label('月 見 環 状 線   •   TSUKIMI LOOP','#093f3b','#ffeaca',896,112,64);
  function platform(i,id){
    const name=stations[id][0];
    const sign=tex(768,224,g=>{
      rect(g,0,0,768,224,'#fff7dc');rect(g,0,156,768,68,'#127663');
      disc(g,77,78,58,'#13836f');say(g,'0'+(id+1),77,76,57,'#fff6da');say(g,name,428,75,96,'#182c40');
      say(g,stations[(id+3)%4][0]+'      ●      '+stations[(id+1)%4][0]+'  →',384,188,42,'#ffedbe');
    });
    for(let j=-27;j<=27;j++)at(i+j,()=>{
      slat(-3.69,.064,0,4.18,.128,1.08,'#8291a1');slat(-2.03,.135,0,.24,.016,1.03,'#ffd368');
      slat(-1.66,.135,0,.092,.018,1.03,pale);
    });
    for(const d of [-18,0,18])at(i+d,()=>{
      for(const j of [-1,1]){
        slat(-5.26,1.58,j*3.27,.17,3.16,.18,deep);bar([-5.26,2.22,j*3.27],[-3.82,3.13,j*3.27],.054,steel,6);
        slat(-3.99,3.09,j*2,.13,.067,3.43,lamp);
      }
      slat(-3.81,3.27,0,4.58,.22,9.45,deep,[0,0,.048]);slat(-1.52,3.38,0,.087,.12,9.44,'!82e8bd');
      slat(-5.16,1.82,0,.15,1.08,3.55,ink);
      for(const side of [-1,1])card(-5.16+side*.083,1.82,0,3.45,.995,sign,side*PI/2);
      for(let j=-2;j<=2;j++){slat(-4.95,.54,j*.61,.49,.112,.584,j%2?matcha:ivory);slat(-5.16,.756,j*.61,.098,.44,.58,matcha);}
      for(const j of [-1.17,1.17])slat(-4.98,.32,j,.19,.45,.11,steel);
      card(-1.47,3.36,0,3.87,.477,board,PI/2);
    });
    const display=tex(768,120,()=>{});
    at(i,()=>{for(const s of [-1,1])card(-4.36,2.67,3.21,.001+3.52,.55,display,s>0?0:PI);});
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
      card(0,2.12,side*.058,.69,.69,icon,side<0?PI:0);
      card(0,1.38,side*.083,1.09,.36,ticket,side<0?PI:0);
    }
    ring(0,.024,0,.72,.025,tea,[PI/2,0,0]);
  });
  bake();
  const destination=label('環 状   •   月 見','#122633','#ffec9b',512,106,76);
  function carriage(index){
    const body=group(island),roof=group(body),doors=[],sides=[],cab=index===0?1:index===5?-1:0;
    const code=label('M '+(1021+index),null,'#ffe8ad',192,64,49);
    parts(body,()=>{
      slat(0,.321,0,2.59,.214,8.51,deep);slat(0,.444,0,2.54,.052,8.39,'#946b4d');
      slat(0,.07,0,2.14,.29,6.54,ink);
      for(const j of [-1,1]){
        slat(0,.012,j*2.86,2.31,.26,1.71,dark);
        for(const side of [-1,1])for(const r of [-.452,.452]){
          cyl(1.02*side,.116,j*2.86+r,.29,.27,ink,14,.29,[0,0,PI/2]);
          cyl(1.173*side,.116,j*2.86+r,.16,.067,steel,12,.16,[0,0,PI/2]);
        }
        if(j===cab)site(0,0,j*4.165,j<0?PI:0,()=>{
          slat(0,.846,0,2.61,1.19,.184,matcha);slat(0,1.832,0,2.62,1.317,.18,ivory);
          slat(0,1.163,.104,2.59,.061,.047,brass);slat(0,.364,.116,2.29,.157,.164,dark);
          for(const s of [-1,0,1]){
            slat(s*.804,1.732,.101,.722,.891,.07,deep);slat(s*.804,1.741,.146,.64,.773,.035,'#31536a');
            slat(s*.804,2.05,.17,.63,.061,.02,'!badde5');
            bar([s*.804-.19,1.38,.18],[s*.804+.141,1.73,.18],.016,ink,5);
            if(s){cyl(s*.937,.821,.127,.162,.084,ink,14,.162,[PI/2,0,0]);cyl(s*.937,.821,.184,.117,.064,j===1?lamp:'!ff4f41',14,.117,[PI/2,0,0]);}
          }
          card(0,2.336,.146,1.14,.24,destination);card(0,.826,.127,.56,.186,code);
          slat(0,.25,.217,.52,.21,.18,ink);
        });else{
          slat(0,1.34,j*4.14,2.39,2.05,.165,deep);
          for(let k=0;k<3;k++)slat(0,1.36,j*(4.23+k*.11),1.58-k*.057,1.93,.128,k%2?dark:ink);
        }
      }
      for(const [x,z] of spec.seats.slice(1)){
        slat(x,.684,z,.733,.144,.556,'#256e73');slat(x,.994,z-.28,.74,.611,.131,'#23868a',[-.11,0,0]);
        slat(x,1.27,z-.31,.716,.103,.14,ivory);slat(x,.564,z,.49,.184,.3,steel);
      }
    });
    for(const s of [-1,1]){
      const side=group(body);sides.push(side);
      parts(side,()=>{
        for(const [z,d] of [[0,4.48],[-3.89,.73],[3.89,.73]]){
          slat(s*1.262,.78,z,.123,.915,d,matcha);slat(s*1.266,1.238,z,.129,.17,d,ivory);
          slat(s*1.329,1.125,z,.023,.043,d,brass);slat(s*1.266,2.308,z,.125,.35,d,ivory);
        }
        for(const z of [-3.89,-2.19,-1.39,0,1.39,2.19,3.89])slat(s*1.267,1.729,z,.128,.863,abs(z)>3.7?.708:.102,ivory);
        for(const z of [-1.78,-.71,.71,1.78]){
          const d=abs(z)>1?.668:1.26;
          slat(s*1.262,1.366,z,.144,.072,d,deep);slat(s*1.262,2.088,z,.144,.062,d,deep);
          slat(s*1.274,1.929,z,.114,.039,d,brass);
        }
        card(s*1.337,.82,0,.59,.197,code,s*PI/2);
        slat(s*1.259,2.455,0,.15,.123,8.54,deep);
        for(const end of [-1,1])for(const k of [-1,1]){
          const door=group(side,s*1.296,0,end*2.893+k*.321);
          if(s<0)doors.push({door,k,z:door.position.z});
          parts(door,()=>{
            slat(0,.805,0,.083,.807,.636,matcha);slat(0,1.793,0,.09,1.188,.636,ivory);
            slat(s*.052,1.762,0,.027,.764,.477,deep);slat(s*.073,1.76,0,.023,.67,.392,'#416278');
            slat(s*.077,1.11,0,.021,.044,.634,brass);slat(s*.063,1.384,-k*.267,.049,.284,.028,steel);
          });
        }
      });
    }
    parts(roof,()=>{
      slat(0,2.534,0,2.74,.162,8.56,deep);slat(0,2.668,0,2.46,.143,8.39,'#66777b');
      for(const s of [-1,1]){
        slat(s*.716,2.417,0,.159,.045,7.39,lamp);
        slat(0,2.836,s*2.66,1.59,.21,1.47,steel);
        for(let i=-2;i<=2;i++)slat(0,2.954,s*2.66+i*.219,1.24,.039,.115,ink);
        for(let k=-3;k<=3;k++)ring(s*.514,2.201,k*.93,.091,.018,ivory,PI/2,10);
      }
      if(index%2===0){
        for(const s of [-1,1])for(const sign of [-1,1]){
          bar([.43*s,2.76,0],[.43*s,3.62,sign*.94],.034,ink,6);
          bar([.43*s,3.62,sign*.94],[.43*s,4.417,0],.034,ink,6);
        }
        slat(0,4.454,0,1.89,.061,.119,steel);
      }
    });bake();body.visible=false;
    return {id:'rail',index,spec,body,roof,doors,sides,seats:[],wheel:{rotation:{z:0}},x:0,z:0,heading:0,speed:0,alt:0,steer:0};
  }
  for(let i=0;i<6;i++)cars.push(carriage(i));
  let state=null,tick=0,open=false,lastBell=-1,lastStop=null;
  function receive(w){
    state=w?.Rail;tick=w?.Tick||0;
    for(const m of cars){m.body.visible=!!state;m.seats=state?.Cars[m.index].Seats.slice(0,spec.seats.length)||[];}
  }
  function update(now,dt,first=false){
    for(const {section,x,z} of sectors)section.visible=overview||Math.hypot(x-p.x,z-p.z)<140;
    if(!state)return;
    const left=state.Until-tick,age=1200-left;
    open=state.Stopped&&left>=55&&age>=45;
    const gap=state.Stopped?clamp(min(age/45,left/55),0,1):0,k=first?1:1-Math.exp(-dt*28);
    let bell=false;
    for(const m of cars){
      const src=state.Cars[m.index];
      m.x+=(src.X-m.x)*k;m.z+=(src.Z-m.z)*k;m.alt+=((src.Alt||0)-m.alt)*k;
      m.heading+=Math.atan2(sin(src.Angle-m.heading),cos(src.Angle-m.heading))*k;
      m.speed=src.Speed;m.body.position.set(m.x,m.alt,m.z);m.body.rotation.set(src.Steer,m.heading,0,'YXZ');
      for(const {door,z,k:sign} of m.doors)door.position.z=z+sign*.621*gap;
      // The cutaway is for the chase camera only. At eye level the windows frame the view.
      const cutaway=p.vehicle===m&&!overview&&eyeBlend<.85;
      m.roof.visible=!cutaway;const dx=sin(m.heading-pose.a);
      m.sides.forEach((side,i)=>side.visible=!cutaway||(i?1:-1)*dx>0);
    }
    for(const {gate,side,lights,x,z} of gates){
      const close=cars.some(c=>Math.hypot(c.x-x,c.z-z)<37);
      gate.rotation.x+=((close?0:side*1.423)-gate.rotation.x)*k*.42;
      lights.forEach((l,i)=>l.visible=close&&Math.floor(now*3)%2===i);
      if(close&&Math.hypot(p.x-x,p.z-z)<18)bell=true;
    }
    if(bell&&lastBell!==Math.floor(now*2.6)){lastBell=Math.floor(now*2.6);foley.play('crossing');}
    if(lastStop!==null&&state.Stopped!==lastStop&&(p.vehicle?.id==='rail'||cars.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<21)))foley.play('rail-chime');
    lastStop=state.Stopped;
    for(const panel of panels){
      const {display,id}=panel,here=state.Stopped&&state.Station===id;
      const txt=here?'発車  '+Math.ceil(left/100)+' s':'到着  '+Math.ceil((state.Arrivals[id]-tick)/100)+' s';
      if(panel.txt===txt)continue;panel.txt=txt;
      const g=display.image.getContext('2d');rect(g,0,0,768,120,'#0b2433');
      say(g,'M0'+(id+1)+'    '+stations[id][0]+'     '+txt,384,60,61,here?'#93ffc7':'#ffc457');display.needsUpdate=true;
    }
  }
  function nearby(){
    if(!state||p.deck)return null;
    for(const [index,[x,z]] of linkPoints.entries())if(Math.hypot(p.x-x,p.z-z)<1.45)return {id:'railLink',index,x,z};
    for(const [id,i] of stops.entries()){
      const [x,z]=sample(i);if(Math.hypot(p.x-x,p.z-z)>31)continue;
      let best=Infinity,dist=Infinity;
      for(let j=-27;j<=27;j++){
        const [a,b]=sample(i+j),[u,v]=sample(i+j+1),d=Math.hypot(p.x-a+3.5*(v-b),p.z-b-3.5*(u-a));
        if(d<dist){dist=d;best=j;}
      }
      if(dist>2.43)continue;
      const car=cars[clamp(Math.round(2.5-best/9),0,5)];
      return {id:'rail',index:car.index,station:id,x:sample(i+best)[0],z:sample(i+best)[1]};
    }
    return null;
  }
  function describe(target){
    if(target.id==='railLink')return ['月见站接驳',target.index?'便利店前':'西堤町 · 环线站台','前往'];
    const aboard=p.vehicle?.id==='rail',id=aboard?state.Station:target.station;
    const here=state.Stopped&&state.Station===id,name=stations[id][0],remain=Math.ceil((state.Until-tick)/100);
    if(!here)return aboard?['月见环线 · '+(target.index+1)+' 号车','下一站 '+name+' · '+remain+' 秒','行驶中',true]:
      [name+' · 月见环线','距到站 '+Math.ceil((state.Arrivals[id]-tick)/100)+' 秒','候车',true];
    const n=cars[target.index].seats.slice(1).filter(Boolean).length;
    return [name+' · '+(target.index+1)+' 号车',remain+' 秒后发车 · '+n+'/6',!open?'车门启闭':aboard?'下车':n===6?'满座':'上车',!open||(!aboard&&n===6)];
  }
  return {cars,receive,update,nearby,describe};
})();
