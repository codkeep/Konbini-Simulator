// +Z is the leading end. Local origin is 35 cm above the track datum.
function makeCommuter(spec){
  const signs=[-1,1], half=8.54/2, spacing=9, truckZ=2.86, axleZ=.51;
  const gauge=.768, railTop=.1975, radius=.2375, wire=4.85, floor=.38;
  const green='#157563',pine='#103e3b',mint='#38a48a',vanilla='#ffe6ae',goldLeaf='#eab969';
  const teak='#965934',oak='#ce9056',wine='#9c3942',velvet='#c65550',rubber='#202637';
  const metal='#7e909c',chrome='#ccd6cf',roofing='#aab5ba',bulb='!fff0bf',tail='!ff493d';
  const alongZ=[PI/2,0,0],alongX=[0,0,PI/2],glass=enamel(null,.32);
  const cars=[];

  // One print sheet for the roll signs, enamel number plates and interior maps.
  const sheet=tex(1024,512,g=>{
    rect(g,0,0,1024,192,'#142f32');rect(g,12,13,211,166,'#bd4934',13);
    say(g,'普通',117,94,79,'#fff9dc');say(g,'月 見 環 状 線',619,73,101,'#fff1b3',715);
    say(g,'T S U K I M I    L O O P',619,154,35,'#ffcf89');
    rect(g,0,192,1024,160,'#fff2cc');rect(g,0,192,150,160,'#176554');
    say(g,'月見',75,251,48,'#fff2cc');say(g,'環状線',75,302,31,'#fff2cc');
    rect(g,150,235,874,13,'#188777');
    ['西堤町','桜坂北口','星環東街','南汐海岸'].forEach((name,i)=>{
      const x=260+i*216;disc(g,x,241,25,'#125547');disc(g,x,241,17,'#ffe296');
      say(g,name,x,306,41,'#243f41',194);
    });
    for(let i=0;i<4;i++){
      const x=i*256;rect(g,x,352,256,160,'#103e3b');
      say(g,1021+i,x+128,400,82,'#ffeab4');say(g,(i+1)+' 号 車',x+128,475,41,'#ffc573');
    }
  });
  const print=enamel(sheet),cuts=new Map();
  function plate(x,y,z,w,h,id,rot=0){
    if(!cuts.has(id)){
      const [u,t,a,b]=id===-2?[0,0,1024,192]:id===-1?[0,192,1024,160]:[id*256,352,256,160];
      const geo=plane.clone(),uv=geo.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,(u+1+uv.getX(i)*(a-2))/1024,1-(t+1+(1-uv.getY(i))*(b-2))/512);
      cuts.set(id,geo);
    }
    emit(cuts.get(id),x,y,z,w,h,1,'!ffffff',rot,false,print);
  }

  // Cut glazing out of the coachwork, including the rubber seal and metal reveal.
  function rounded(path,w,h,r){
    const a=w/2,b=h/2;
    path.moveTo(-a+r,-b);path.lineTo(a-r,-b);path.quadraticCurveTo(a,-b,a,-b+r);
    path.lineTo(a,b-r);path.quadraticCurveTo(a,b,a-r,b);
    path.lineTo(-a+r,b);path.quadraticCurveTo(-a,b,-a,b-r);
    path.lineTo(-a,-b+r);path.quadraticCurveTo(-a,-b,-a+r,-b);
    return path;
  }
  function surround(x,y,z,w,h,d,r,iw,ih,ir,color){
    const geo=cache('coach:'+ [w,h,r,iw,ih,ir],()=>{
      const shape=rounded(new T.Shape(),w,h,r);
      shape.holes.push(rounded(new T.Path(),iw,ih,ir));
      return new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:4});
    });
    emit(geo,x,y,z-d/2,1,1,d,color);
  }
  // All elevations are drawn facing local +Z, with the glass between two sashes.
  function windowBay(x,y,w,h,opening,height,depth=.12,split=true){
    surround(x,y,0,w,h,depth,0,opening,height,.102,vanilla);
    surround(x,y,0,opening+.016,height+.016,depth+.016,.11,opening-.055,height-.055,.08,pine);
    surround(x,y,0,opening-.055,height-.055,depth*.68,.08,opening-.099,height-.099,.06,chrome);
    for(const s of signs)emit(plane,x,y,0,opening-.08,height-.08,1,s>0?'!ffcf71':'!87bdc9',s<0?PI:0,false,glass);
    const upper=y+height/2;
    if(split){
      slat(x,upper-.235,0,opening-.085,.037,depth*.76,metal);
      slat(x,upper-.223,.022,opening-.085,.009,.022,chrome);
      slat(x,upper-.22,-depth*.45,.106,.047,.021,goldLeaf);
    }
    slat(x,upper-.079,0,opening-.16,.036,.011,'!ffe9a7');
  }
  function waist(width){
    slat(0,.72,0,width,.91,.12,green);
    slat(0,.375,.063,width,.103,.017,pine);
    slat(0,.449,.064,width,.018,.019,mint);
    slat(0,1.103,.063,width,.051,.019,goldLeaf);
    slat(0,1.155,.063,width,.023,.019,pine);
    slat(0,.787,-.064,width,.793,.016,teak);
    slat(0,1.137,-.083,width,.058,.062,oak);
  }
  function doorLeaf(k){
    slat(0,.773,0,.621,.774,.056,green);
    slat(0,.773,-.03,.619,.767,.009,oak);
    slat(0,.468,.03,.621,.12,.008,metal);
    slat(0,1.103,.031,.621,.051,.009,goldLeaf);
    windowBay(0,1.725,.621,1.135,.45,.827,.056,false);
    slat(-k*.306,1.339,0,.018,1.905,.074,rubber);
    for(const s of signs){
      slat(-k*.257,1.197,s*.035,.043,.267,.013,pine);
      slat(-k*.257,1.197,s*.045,.019,.212,.01,chrome);
      slat(0,1.405,s*.01,.28,.038,.008,'!ffbe5b');
    }
  }
  function sideWall(m,s){
    const node=group(m.body);m.sides.push(node);
    parts(node,()=>{
      site(s*1.27,0,0,s*PI/2,()=>{
        waist(4.48);
        slat(0,2.393,0,8.22,.194,.12,vanilla);
        slat(0,2.465,.064,8.22,.052,.018,green);
        for(const k of signs){
          site(k*3.805,0,0,0,()=>waist(.61));
          windowBay(k*3.805,1.735,.61,1.122,.444,.905);
          for(const j of [0,1]){
            const x=k*(.56+1.12*j);
            windowBay(x,1.735,1.12,1.122,1.005,.957);
            slat(x,1.235,.067,1.034,.027,.031,chrome);
            slat(x,2.245,-.084,1.028,.08,.056,teak);
            slat(x,2.209,-.09,.944,.041,.042,'#e1bb86');
          }
          const x=k*2.87;
          slat(x,2.31,.037,1.29,.044,.158,pine);
          slat(x,2.343,.102,1.36,.029,.098,chrome);
          slat(x,2.388,.08,.166,.053,.04,'!ffbd58');
          plate(x,2.376,-.064,1.06,.16,-1,PI);
          slat(x,.354,.038,1.302,.048,.264,metal);
          slat(x,.38,.095,1.29,.009,.046,'!ffcd62');
          for(const j of signs){
            slat(x+j*.633,1.332,0,.032,1.93,.132,pine);
            if(s>0)site(x+j*.312,0,.12,0,()=>doorLeaf(j));
          }
        }
        slat(0,.792,.069,.468,.292,.018,goldLeaf);
        plate(0,.792,.08,.442,.268,m.index);
        plate(-1.69,2.386,.065,.928,.156,-2);
      });
    });
    if(s<0)for(const end of signs)for(const k of signs){
      const z=end*2.87+k*.312,door=group(node,-1.39,0,z);
      door.rotation.y=-PI/2;parts(door,()=>doorLeaf(k));
      m.doors.push({door,z,k});
    }
  }

  function cabin(){
    slat(0,.352,0,2.61,.031,8.52,pine);
    for(let i=-7;i<=7;i++)slat(i*.166,floor-.009,0,.163,.018,8.535,i%2?'#bb8258':'#ae754e');
    for(const s of signs){
      slat(s*.523,floor+.002,0,.022,.005,8.5,goldLeaf);
      slat(s*.952,.47,0,.475,.18,4.19,teak);
      slat(s*.704,.494,0,.033,.117,4.19,oak);
      for(const mid of [-1.5,0,1.5]){
        const width=mid===0?1.68:1.3;
        slat(s*.94,.602,mid,.539,.096,width,wine);
        slat(s*.94,.66,mid,.532,.04,width-.016,velvet);
        cyl(s*.677,.644,mid,.036,width,velvet,10,.036,alongZ);
        slat(s*.658,.61,mid,.015,.014,width,goldLeaf);
        slat(s*1.128,.939,mid,.118,.553,width,wine,[0,0,-s*.103]);
        slat(s*1.069,.953,mid,.031,.455,width-.024,velvet,[0,0,-s*.103]);
        slat(s*1.132,1.194,mid,.141,.064,width,vanilla);
        for(const k of [-1,0,1]){
          slat(s*1.047,.958,mid+k*.37,.009,.376,.013,wine,[0,0,-s*.103]);
          slat(s*.695,.477,mid+k*.107,.018,.023,.077,rubber);
        }
      }
      for(const end of signs){
        const z=end*2.18;
        slat(s*.929,.748,z,.552,.724,.045,oak);
        slat(s*.929,.883,z,.414,.31,.052,teak);
        bar([s*.638,.391,z],[s*.638,2.463,z],.022,chrome);
        bar([s*.638,1.128,z],[s*1.195,1.128,z],.027,goldLeaf);
        for(const y of [.432,1.128,2.17])cyl(s*.638,y,z,.039,.081,goldLeaf,10);
      }
    }
  }

  function cabFace(m,lead){
    waist(2.47);
    slat(0,2.393,0,2.475,.194,.12,vanilla);
    for(const j of [-1,0,1]){
      const x=j*.817,w=j ? .836 : .798;
      windowBay(x,1.735,w,1.122,w-.095,.968,.12,false);
      slat(x,2.242,.083,w-.046,.031,.136,green,[-.19,0,0]);
      bar([x-.247,1.235,.098],[x+.113,1.718,.104],.014,rubber,6);
      bar([x-.123,1.516,.106],[x+.268,1.81,.106],.018,pine,6);
      cyl(x-.247,1.235,.083,.038,.052,metal,10,.038,alongZ);
    }
    slat(0,2.356,.083,1.31,.283,.062,pine);
    plate(0,2.355,.116,1.244,.232,-2);
    slat(0,.76,.08,.49,.31,.025,goldLeaf);plate(0,.76,.095,.46,.281,m.index);
    for(const s of signs){
      const x=s*.921;
      for(const [z,r,c] of [[.073,.181,pine],[.098,.149,chrome],[.119,.119,lead?bulb:'#43505a']])
        cyl(x,.833,z,r,.035,c,24,r,alongZ);
      cyl(s*1.112,.567,.079,.08,.045,rubber,16,.08,alongZ);
      cyl(s*1.112,.567,.108,.055,.025,lead?'#932731':tail,16,.055,alongZ);
      if(lead)glow(x,.833,.155,1.32,1.06,0xffdb91,.52);
      else glow(s*1.112,.567,.139,.67,.64,0xff3c22,.44);
      for(let i=0;i<5;i++)slat(s*.46,.654+i*.052,.069,.201,.027,.029,pine);
      bar([s*.682,.631,.084],[s*.682,1.05,.084],.017,chrome);
      slat(s*.716,.239,0,.858,.161,.178,dark);
      bar([s*.52,.21,.061],[s*.326,.031,.133],.036,rubber);
      bar([s*.326,.031,.133],[s*.286,.189,.204],.031,metal);
    }
    slat(0,.38,.04,2.57,.111,.197,pine);
    slat(0,.175,.153,.432,.212,.328,rubber);
    slat(0,.177,.331,.268,.105,.06,metal);
    // Brass brake handle, glazed gauges and a low partition behind the cab desk.
    slat(-.708,.698,-.315,.904,.634,.454,pine);
    slat(-.708,1.024,-.315,.997,.056,.521,teak);
    slat(-.727,1.122,-.19,.684,.166,.17,rubber,[.282,0,0]);
    for(const x of [-.93,-.73,-.53]){
      cyl(x,1.125,-.098,.066,.031,vanilla,16,.066,alongZ);
      bar([x,1.125,-.079],[x-.025,1.161,-.079],.006,red,5);
    }
    cyl(-.414,1.108,-.399,.046,.124,goldLeaf);
    bar([-.414,1.163,-.399],[-.265,1.163,-.476],.024,rubber);
    slat(0,.754,-.628,2.418,.748,.066,teak);
    slat(0,1.142,-.628,2.418,.042,.087,oak);
    plate(0,.876,-.665,1.597,.246,-1,PI);
  }
  function endWall(m,end){
    site(0,0,end*(half-.1),end<0?PI:0,()=>{
      for(const s of signs){
        // Rounded corners join the side skin at z = 4.11 to the end face.
        cyl(s*1.171,.72,-.06,.159,.91,green,24);
        cyl(s*1.171,1.103,-.06,.169,.051,goldLeaf,24);
        cyl(s*1.171,1.833,-.06,.159,1.316,vanilla,24);
      }
      if((end>0&&m.index===0)||(end<0&&m.index===3))return cabFace(m,end>0);
      for(const s of signs){
        slat(s*.892,1.392,0,.687,2.196,.14,green);
        slat(s*.892,1.412,-.078,.687,2.065,.024,vanilla);
        slat(s*.892,.774,-.099,.688,.775,.028,teak);
        slat(s*.574,1.339,.06,.12,1.962,.08,rubber);
        slat(s*.556,1.34,-.084,.057,1.92,.071,goldLeaf);
        bar([s*.679,.932,-.144],[s*.679,1.729,-.144],.022,chrome);
        for(const y of [.932,1.729])bar([s*.679,y,-.144],[s*.679,y,-.078],.024,metal);
      }
      slat(0,2.387,0,1.15,.206,.139,pine);
      slat(0,2.289,.06,1.264,.117,.08,rubber);
      slat(0,.349,.017,1.27,.061,.165,metal);
      plate(0,2.385,-.074,.971,.149,-1,PI);
    });
  }

  function underframe(){
    for(const s of signs){
      slat(s*1.204,.259,0,.139,.155,8.492,pine);
      slat(s*1.222,.19,0,.158,.03,8.411,metal);
      for(const z of [-2.87,2.87]){
        slat(s*1.303,.195,z,.227,.062,1.323,dark);
        slat(s*1.413,.212,z,.02,.044,1.304,goldLeaf);
      }
      slat(s*.45,.21,0,.155,.209,7.891,rubber);
      slat(s*.822,.114,-.769,.484,.384,1.629,rubber);
      slat(s*1.081,.112,-.769,.061,.308,1.477,metal);
      for(let i=0;i<13;i++)slat(s*1.119,.11,-1.404+i*.106,.021,.224,.039,dark);
      cyl(s*.819,.09,.945,.169,1.382,dark,16,.169,alongZ);
      for(const z of [.439,1.451])cyl(s*.819,.09,z,.177,.067,metal,16,.177,alongZ);
      bar([s*1.087,.012,.042],[s*1.087,.012,1.678],.024,goldLeaf);
    }
    for(const z of [-1.74,0,1.74])slat(0,.253,z,2.327,.133,.135,dark);
  }
  // The wheelset spins about its own Z. A fixed 90-degree yaw puts it across the rails.
  function wheelset(frame,offset){
    const axle=group(frame,0,0,offset);
    axle.rotation.set(0,PI/2,0,'YXZ');
    parts(axle,()=>{
      cyl(0,0,0,.057,2.092,metal,12,.057,alongZ);
      for(const s of signs){
        const discAt=(x,r,width,col,n=24)=>cyl(0,0,s*x,r,width,col,n,r,alongZ);
        discAt(gauge-.081,radius+.026,.032,dark);
        discAt(gauge,radius,.135,chrome,32);
        discAt(gauge+.065,radius-.012,.05,rubber);
        discAt(gauge+.093,.181,.019,metal);
        discAt(gauge+.105,.138,.009,dark);
        discAt(gauge+.125,.087,.061,steel,12);
        for(let i=0;i<6;i++){
          const a=TAU*i/6;
          cyl(.145*cos(a),.145*sin(a),s*(gauge+.111),.023,.022,rubber,7,.023,alongZ);
        }
        slat(.178,0,s*(gauge+.118),.074,.018,.011,vanilla);
      }
    });
    return axle;
  }
  function bogie(body,z){
    const frame=group(body,0,railTop+radius-.35,z);
    parts(frame,()=>{
      slat(0,.027,0,2.093,.139,.395,rubber);
      cyl(0,.156,0,.322,.16,metal,16);
      for(const s of signs){
        slat(s*.986,.038,0,.134,.124,1.429,dark);
        slat(s*1.059,.064,0,.024,.034,1.377,metal);
        for(const k of signs){
          const a=k*axleZ;
          slat(s*.989,.025,a,.181,.193,.235,metal);
          cyl(s*1.098,0,a,.089,.059,rubber,10,.089,alongX);
          cyl(s*1.129,0,a,.055,.017,steel,8,.055,alongX);
          slat(s*.869,-.036,k*.773,.081,.18,.052,metal,[k*.12,0,0]);
          slat(s*1.036,-.077,k*.186,.154,.046,.195,metal);
          for(let i=0;i<4;i++)cyl(s*1.036,-.034+i*.039,k*.186,.076,.023,i%2?steel:chrome,10);
          bar([s*1.083,-.05,a],[s*1.083,.12,k*.281],.024,dark,6);
        }
      }
    });
    return {frame,z,axles:signs.map(k=>wheelset(frame,k*axleZ))};
  }

  // Track samples, like body.position, live in the island frame. Do not depend on
  // matrixWorld here: the renderer has not visited this frame's transforms yet.
  const inverse=new T.Quaternion(),trackQ=new T.Quaternion(),angles=new T.Euler(0,0,0,'YXZ');
  const contacts=[v(),v()],center=v(),tangent=v(),up=v();
  function sample(point,d,y,out){
    const [x,z,h]=point(d);
    return out.set(x,h+y,z);
  }
  function toBody(out,body){return out.sub(body.position).applyQuaternion(inverse);}
  function trackRotation(a,b){
    const u=tangent.subVectors(b,a);
    angles.x=-Math.atan2(u.y,Math.hypot(u.x,u.z));angles.y=Math.atan2(u.x,u.z);
    return trackQ.setFromEuler(angles);
  }
  function placeBogie(m,truck,point,spin){
    const {frame,z,axles}=truck,d=m.distance+z;
    sample(point,d-axleZ,railTop,contacts[0]);sample(point,d+axleZ,railTop,contacts[1]);
    sample(point,d,railTop,center);
    trackRotation(contacts[0],contacts[1]);
    up.set(0,radius,0).applyQuaternion(trackQ);
    toBody(frame.position.copy(center).add(up),m.body);
    frame.quaternion.multiplyQuaternions(inverse,trackQ);
    trackQ.invert();
    for(let i=0;i<2;i++){
      axles[i].position.subVectors(contacts[i],center).applyQuaternion(trackQ);
      axles[i].rotation.z=spin;
    }
  }

  function coachRoof(){
    const arch=cache('coach:arch',()=>{
      const profile=new T.Shape();
      profile.moveTo(-1.345,2.474);profile.lineTo(1.345,2.474);
      profile.quadraticCurveTo(1.325,2.709,.873,2.731);
      profile.quadraticCurveTo(0,2.806,-.873,2.731);
      profile.quadraticCurveTo(-1.325,2.709,-1.345,2.474);
      return new T.ExtrudeGeometry(profile,{depth:8.48,bevelEnabled:false,curveSegments:8});
    });
    emit(arch,0,0,-4.24,1,1,1,roofing);
    slat(0,2.465,0,2.42,.037,8.24,vanilla);
    for(const s of signs){
      slat(s*1.334,2.503,0,.071,.067,8.495,pine);
      slat(s*1.359,2.539,0,.026,.024,8.434,metal);
      slat(s*.826,2.743,0,.062,.036,8.223,metal);
      slat(s*.602,2.419,0,.203,.072,7.732,oak);
      for(let i=-2;i<=2;i++){
        slat(s*.602,2.376,i*1.522,.15,.045,1.389,bulb);
        slat(s*.602,2.355,i*1.522,.061,.012,1.344,'!fffde3');
      }
      // Brass parcel racks and porcelain hand straps hang from the removable ceiling.
      for(let i=0;i<4;i++)bar([s*(.791+i*.114),2.144,-2.17],[s*(.791+i*.114),2.144,2.17],.014,goldLeaf);
      bar([s*.524,2.302,-3.513],[s*.524,2.302,3.513],.022,chrome);
      for(const z of [-2.12,0,2.12]){
        bar([s*1.185,2.142,z],[s*.768,2.142,z],.019,goldLeaf);
        bar([s*.768,2.142,z],[s*.768,2.45,z],.019,goldLeaf);
        bar([s*.524,2.302,z],[s*.524,2.45,z],.021,metal);
      }
      for(let i=-4;i<=4;i++){
        const z=i*.767;
        slat(s*.524,2.22,z,.019,.165,.042,teak);
        ring(s*.524,2.069,z,.077,.014,vanilla,PI/2,16);
      }
      const z=s*2.624;
      slat(0,2.808,z,1.432,.162,1.67,dark);
      slat(0,2.903,z,1.548,.125,1.79,metal);
      for(const k of signs){
        const a=z+k*.426;
        cyl(0,2.974,a,.358,.026,rubber,24);
        for(let i=0;i<6;i++)slat(0,2.992,a,.607,.023,.067,roofing,i*PI/6);
        cyl(0,3.014,a,.092,.038,chrome,12);
        for(const r of [.174,.28,.346])ring(0,3.012,a,r,.011,metal,alongZ,20);
        for(let i=-5;i<=5;i++)slat(k*.727,2.821,z+i*.133,.036,.103,.067,roofing);
      }
      cyl(0,2.81,s*3.829,.201,.134,dark,16);
      cyl(0,2.887,s*3.829,.257,.095,metal,20,.198);
    }
    for(const z of [-2.95,-1.45,0,1.45,2.95]){
      cyl(0,2.399,z,.194,.101,oak,20);
      cyl(0,2.343,z,.166,.027,bulb,20);
    }
  }

  const baseY=3.016,linkLength=1.031,shoeRise=.108;
  function pantograph(roof){
    const base=group(roof,0,baseY,0),shoe=group(base,0,wire-.35-baseY-shoeRise,0);
    parts(base,()=>{
      for(const s of signs){
        for(const k of signs){
          cyl(s*.354,-.149,k*.493,.059,.229,pine,10);
          for(let i=0;i<3;i++)cyl(s*.354,-.207+i*.061,k*.493,.088,.031,vanilla,12,.069);
        }
        slat(s*.354,-.041,0,.117,.079,1.261,dark);
        bar([s*.354,-.023,-.585],[-s*.354,-.023,.585],.023,metal);
      }
      cyl(0,0,0,.056,.959,metal,12,.056,alongX);
    });
    parts(shoe,()=>{
      slat(0,0,0,1.064,.061,.074,metal);
      for(const s of signs){
        slat(s*.394,.04,0,.061,.069,.259,rubber);
        slat(0,.074,s*.099,1.702,.044,.051,metal);
        slat(0,shoeRise-.007,s*.099,1.592,.014,.039,'#ba7347');
        for(const k of signs)bar([k*.834,.079,s*.099],[k*1.002,-.048,s*.099],.022,metal);
      }
    });
    function arm(upper){
      const node=group(base);
      parts(node,()=>{
        for(const s of signs){
          const x=s*.354;
          cyl(x,linkLength/2,0,upper ? .022 : .029,linkLength,rubber,8);
          bar([x,upper ? .71 : .25,0],[-x,upper ? .94 : .07,0],.014,metal,6);
        }
        if(!upper){
          cyl(0,linkLength,0,.043,.825,metal,10,.043,alongX);
          for(const s of signs)cyl(s*.412,linkLength,0,.065,.035,goldLeaf,10,.065,alongX);
        }
      });
      return node;
    }
    return {base,shoe,arms:signs.map(s=>({s,lower:arm(false),upper:arm(true)}))};
  }
  const reach=v(),elbow=v(),perp=v();
  function aimLink(node,delta){
    node.scale.y=delta.length()/linkLength;
    node.quaternion.setFromUnitVectors(yAxis,delta.normalize());
  }
  function raiseCollector(m,point){
    const {base,shoe,arms}=m.collector,d=m.distance;
    sample(point,d-.1,wire,contacts[0]);sample(point,d+.1,wire,contacts[1]);
    shoe.quaternion.multiplyQuaternions(inverse,trackRotation(contacts[0],contacts[1]));
    toBody(sample(point,d,wire,shoe.position),m.body).sub(base.position);
    shoe.position.sub(up.set(0,shoeRise,0).applyQuaternion(shoe.quaternion));
    // Intersect the two equal-length links in the longitudinal plane.
    const h=shoe.position;
    perp.set(0,-h.z,h.y).normalize().multiplyScalar(sqrt(max(0,linkLength**2-h.lengthSq()/4)));
    for(const {s,lower,upper} of arms){
      elbow.copy(h).multiplyScalar(.5).addScaledVector(perp,s);
      upper.position.copy(elbow);
      aimLink(lower,reach.copy(elbow));aimLink(upper,reach.subVectors(h,elbow));
    }
  }

  const span=spacing-2*half,links=[],relative=new T.Quaternion(),offset=v(),endPoint=v();
  function gangway(a,b){
    // Rest shape starts on the trailing car's +Z end and finishes at the next -Z end.
    const joint=group(a.body,0,0,half),panels=[];
    function panel(draw,cut){
      const node=group(joint);
      parts(node,draw);panels.push({node,cut});
    }
    const step=span/10,rise=.083,angle=Math.atan2(rise,step),length=Math.hypot(rise,step);
    for(const s of signs)panel(()=>{
      slat(s*.545,1.314,span/2,.048,1.91,span+.012,dark);
      for(let i=0;i<10;i++){
        const z=(i+.5)*step,k=i%2?-1:1;
        slat(s*.609,1.319,z,.022,1.916,length+.008,k>0?rubber:'#424953',s*k*angle);
        if(k>0)slat(s*.652,1.319,z+step/2,.022,1.927,.017,metal);
      }
    },s<0?0:1);
    panel(()=>{
      slat(0,2.255,span/2,1.108,.043,span+.009,dark);
      for(let i=0;i<10;i++){
        const k=i%2?-1:1;
        slat(0,2.305,(i+.5)*step,1.307,.021,length+.009,k>0?rubber:dark,[-k*angle,0,0]);
      }
    },2);
    panel(()=>{
      slat(0,.338,span/2,1.283,.084,span+.014,rubber);
      slat(0,.376,span/2,1.048,.017,span+.012,metal);
      for(let i=1;i<6;i++)slat(0,.387,span*i/6,.984,.006,.018,chrome);
      slat(0,.169,span/2,.29,.155,span+.152,dark);
      slat(0,.169,span/2,.418,.223,.108,rubber);
      for(const s of signs)slat(s*.384,.189,span/2,.046,.049,span+.119,pine);
    },-1);
    links.push({a,b,joint,panels});
  }
  function stretch({a,b,joint,panels}){
    joint.visible=b.body.visible;
    inverse.copy(a.body.quaternion).invert();
    relative.multiplyQuaternions(inverse,b.body.quaternion);
    toBody(offset.copy(b.body.position),a.body).z-=half;
    for(const {node,cut,geo,rest} of panels){
      if(cut===2)node.visible=a.roof.visible&&b.roof.visible;
      else if(cut>=0)node.visible=a.sides[cut].visible&&b.sides[cut].visible;
      if(!node.visible)continue;
      // Each longitudinal rib terminates on BOTH moving frames. On curves the
      // inside pleats close up independently of the outside ones.
      const pos=geo.attributes.position;
      for(let i=0;i<rest.length;i+=3){
        const x=rest[i],y=rest[i+1],t=rest[i+2]/span;
        endPoint.set(x,y,-half).applyQuaternion(relative).add(offset);
        pos.setXYZ(i/3,x+(endPoint.x-x)*t,y+(endPoint.y-y)*t,endPoint.z*t);
      }
      pos.needsUpdate=true;geo.computeVertexNormals();
    }
  }

  function carriage(index){
    const body=group(island),roof=group(body);
    const m={id:'rail',index,spec,body,roof,doors:[],sides:[],seats:[],
      x:0,z:0,heading:0,alt:0,steer:0,speed:0,distance:-index*spacing};
    body.rotation.order='YXZ';body.visible=false;
    parts(body,()=>{
      underframe();cabin();
      for(const end of signs)endWall(m,end);
    });
    for(const s of signs)sideWall(m,s);
    parts(roof,coachRoof);
    m.collector=index%2===0?pantograph(roof):null;
    m.bogies=signs.map(s=>bogie(body,s*truckZ));
    m.wheel=m.bogies[0].axles[0];
    if(index)gangway(m,cars[index-1]);
    bake();
    return m;
  }
  for(let index=0;index<4;index++)cars.push(carriage(index));
  // One opaque scene.js batch per flexible panel. Keep the immutable rest positions
  // so no deformation accumulates, even when a cutaway is restored mid-curve.
  for(const link of links)for(const panel of link.panels){
    const mesh=panel.node.children.find(child=>child.isMesh);
    mesh.frustumCulled=false;
    panel.geo=mesh.geometry;
    const {position,normal}=panel.geo.attributes;
    panel.rest=position.array.slice();
    position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
  }

  function articulate(point,gap=0){
    const slide=.628*clamp(gap,0,1);
    for(const m of cars){
      for(const {door,z,k} of m.doors)door.position.z=z+k*slide;
      inverse.copy(m.body.quaternion).invert();
      const spin=m.distance/radius;
      for(const truck of m.bogies)placeBogie(m,truck,point,spin);
      if(m.collector)raiseCollector(m,point);
    }
    for(const link of links)stretch(link);
  }
  return {cars,articulate};
}
