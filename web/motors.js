const deckLevels=district.helipads.map(([x,z])=>district.blocks.find(([bx,bz])=>bx===x&&bz===z)[4]+.125);
// Reuse baked geometry and materials, but remap every animated joint to this instance.
function cloneVehicle(source){
  const nodes=new Map();
  for(const root of [source.body||source.cycleFrame,source.shade]){
    if(!root)continue;
    const clone=root.clone(true),order=[];
    root.traverse(node=>order.push(node));
    let i=0;clone.traverse(node=>nodes.set(order[i++],node));
    island.add(clone);
  }
  function copy(value){
    if(nodes.has(value))return nodes.get(value);
    if(Array.isArray(value))return value.map(copy);
    if(value?.constructor===Object)return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,copy(v)]));
    return value;
  }
  return copy(source);
}
const motorPool=(()=>{
  Object.assign(tour,{index:0,spec:district.fleet[0],alt:0,ground:0});
  const finishes={
    convertible:['#f35c66',cream],
    'tuk-tuk':['#ffbe36',tea],
    minibus:['#58bec7',gold],
    helicopter:['#f4523d',cream],
    quadrotor:['#e2ebf1',tea],
    estate6:['#d68562','#ffe0a7'],
    tram8:['#6598c8','#ffcf73'],
    skybus6:['#e4935d','#fff1b2'],
    skybus8:['#6d8fcc','#8debd9'],
    coach6:['#ef7656','#fff1d8'],
    coach8:['#8dd4b2','#f7ead2']
  };
  let nextBeamSlot=firstMotorBeam;
  function create(spec,index){
    if(spec.model==='tour'){
      const m=cloneVehicle(tour),home={x:spec.x,z:spec.z,heading:0,spin:0,steer:0,speed:0,seats:spec.seats.map(()=>0)};
      Object.assign(m,{home,...home,id:'cart',name:spec.name,spec,index,beamSlot:-1});
      m.body.scale.set(spec.w/tour.spec.w,1,spec.d/tour.spec.d);
      return m;
    }
    const {x,z,w,d,rotor,model}=spec,body=group(island,x,0,z),roof=group(body),tyres=[],fans=[];
    const [basePaint,stripe]=finishes[model],paint=spec.paint??basePaint,u=w/2,l=d/2;
    const coach=model==='coach6'||model==='coach8';
    const home={x,z,heading:0,spin:0,steer:0,speed:0,alt:0,ground:0,lift:0,deck:0,airborne:false,seats:spec.seats.map(()=>0)};
    const beamSlot=rotor?-1:nextBeamSlot++;
    const m={home,...home,id:'cart',name:spec.name,reach:.91,spec,index,beamSlot,body,roof,tyres,fans};
    function tyre(x,z,front){
      const g=group(body,x,.31,z);tyres.push({g,front});parts(g,()=>{
        cyl(0,0,0,.31,.21,ink,20,.31,[0,0,PI/2],true);
        cyl(0,0,0,.19,.222,silver,12,.19,[0,0,PI/2]);
        for(let i=0;i<5;i++)slat(0,0,0,.235,.054,.336,dark,[i*PI/5,0,0]);
        cyl(0,0,0,.084,.245,paint,12,.084,[0,0,PI/2]);
      });
    }
    function fan(x,y,z,r,tail=false){
      const g=group(body,x,y,z);fans.push({g,tail,dir:x*z>0?-1:1});
      parts(g,()=>{
        const blades=r>2?3:4;
        for(let i=0;i<blades;i++)site(0,0,0,i*TAU/blades,()=>{
          slat(r*.48,0,0,r*.94,.043,r*.079,ink);slat(r*.926,.003,0,r*.13,.048,r*.081,cream);
        });
        cyl(0,0,0,r*.09,.13,paint,10);
      });
    }
    if(coach)buildRoadCoach(m,paint,stripe);
    else parts(body,()=>{
      box(0,.38,0,w-.24,.34,d-.33,ink);
      box(0,.59,0,w-.06,.35,d-.07,paint);
      for(const sign of [-1,1]){
        box(sign*(u-.077),.67,0,.135,.13,d-.35,paint);
        box(sign*(u-.077),1.01,0,.135,.09,d-.35,paint);
        for(const z of [-l+.27,l-.27])box(sign*(u-.077),.84,z,.135,.34,.11,paint);
        slat(sign*(u-.005),.66,0,.037,.085,d-.44,stripe);
        box(sign*(u-.29),.65,l-.029,.32,.16,.12,cream);box(sign*(u-.27),.68,-l+.029,.34,.14,.12,'!ff3640');
        slat(sign*(u-.35),.49,-l+.02,.39,.058,.08,ink);
      }
      for(const [sx,sz] of spec.seats){
        box(sx,.706,sz,.558,.166,.555,'#364055');
        box(sx,.998,sz-.313,.532,.638,.116,'#42526a',[-.13,0,0]);
        box(sx,1.334,sz-.361,.38,.202,.128,'#b99065');
      }
      const [x0,z0]=spec.seats[0];m.wheel=group(body,x0,1.12,z0+.37);
      parts(m.wheel,()=>{ring(0,0,0,.169,.029,ink);slat(0,0,0,.34,.05,.047,steel);});
      box(0,.89,z0+.613,w-.19,.21,.22,dark);
      if(!rotor){
        for(const s of [-1,1]){
          tyre(s*(u-.083),-l+.556,false);if(model!=='tuk-tuk')tyre(s*(u-.083),l-.536,true);
          bar([s*(u-.08),.87,z0+.69],[s*(u-.18),model==='convertible'?1.51:2.01,z0+.476],.044,silver);
          box(s*(u+.046),1.14,z0+.61,.18,.13,.16,paint);
        }
        if(model==='tuk-tuk'){tyre(0,l-.22,true);box(0,.87,l-.32,.71,.43,.51,paint);cyl(0,.91,l-.049,.164,.115,cream,16,.164,[PI/2,0,0]);}
        if(model==='convertible'){
          box(0,.814,1.076,w-.18,.23,1.043,paint);box(0,.81,-1.239,w-.11,.22,.684,paint);
          for(const x of [-.14,.14])slat(x,.938,1.071,.162,.018,1.021,pale);
          slat(0,1.51,z0+.476,w-.31,.066,.09,ink);slat(0,.56,l,.78,.194,.052,ink);
          slat(0,.461,-l,w-.13,.094,.065,silver);
        }else if(model==='estate6'){
          for(const side of [-1,1]){
            slat(side*(u-.08),1.21,0,.034,.06,d-.62,stripe);
            for(const z of [-1.46,-.49,.49,1.46])bar([side*(u-.071),1.1,z-.16],[side*(u-.071),1.55,z+.1],.022,ink);
          }
          box(0,.914,-l+.086,w-.07,.42,.16,paint);
          parts(roof,()=>{
            box(0,2.093,-.1,w+.095,.189,d-.21,pale);
            box(0,2.194,-.1,w-.17,.092,d-.42,paint);
            card(0,2.059,l-.186,1.36,.3,label('星橋  06','#182238','#ffe0a7',420,96,78));
            box(0,2.32,-.36,.78,.2,.92,steel);
          });
        }else if(model==='tram8'){
          slat(0,1.19,0,w-.22,.064,.07,stripe);
          for(const side of [-1,1])for(const z of [-2.05,-.68,.68,2.05])bar([side*(u-.071),1.1,z-.18],[side*(u-.071),1.58,z+.16],.022,ink);
          box(0,.914,-l+.086,w-.07,.42,.16,steel);
          parts(roof,()=>{
            box(0,2.093,-.1,w+.095,.189,d-.21,pale);
            box(0,2.194,-.1,w-.17,.092,d-.42,paint);
            card(0,2.059,l-.186,1.58,.3,label('月港  08','#182238','#ffcf73',420,96,78));
            box(0,2.32,-.36,1.24,.2,1.18,steel);
          });
        }else{
          for(const s of [-1,1])for(const k of [-1,1])cyl(s*(u-.075),1.41,k*(l-.34),.054,1.29,paint,8);
          box(0,.914,-l+.086,w-.07,.42,.16,paint);
          parts(roof,()=>{
            box(0,2.093,-.1,w+.095,.189,d-.21,model==='tuk-tuk'?'#1c777a':pale);
            box(0,2.194,-.1,w-.17,.092,d-.42,paint);
            if(model==='minibus'){card(0,2.059,l-.186,1.58,.34,label('月見  03  南口','#182238','#ffdb72',512,100,80));box(0,2.32,-.36,1.06,.22,1.12,steel);}
            else box(0,2.3,0,.49,.16,.25,cream);
          });
        }
      }else{
        for(const side of [-1,1]){
          for(const sign of [-1,1])bar([side*.54,.52,sign*.81],[side*.91,.077,sign*.99],.055,silver);
          bar([side*.91,.078,-l+.27],[side*.91,.078,l-.24],.073,ink);
          bar([side*.91,.078,l-.24],[side*.91,.23,l],.072,ink);
          bar([side*(u-.12),.88,l-.12],[side*(u-.34),2.01,l-.55],.061,paint);
          box(side*(u-.094),1.389,-l+.56,.133,1.124,.82,paint);
        }
        box(0,.813,l-.246,w-.18,.261,.42,paint);box(0,1.287,-l+.24,w-.28,1.13,.427,paint);
        parts(roof,()=>{box(0,2.025,-.12,w-.12,.192,d-.62,paint);box(0,2.19,-.37,w*.63,.29,1.32,steel)});
        if(model==='helicopter'){
          cyl(0,2.418,0,.096,.48,ink);fan(0,2.68,0,2.91);
          bar([0,1.05,-.91],[0,1.47,-2.76],.344,paint,10,.098);
          box(0,1.621,-2.64,.153,.781,.344,paint,[.24,0,0]);fan(.15,1.563,-2.63,.43,true);
        }else if(model==='skybus6'){
          for(const side of [-1,1]){
            const x=side*(u+1.12);
            for(const z of [-.8,.8])bar([side*(u-.28),1.97,z],[x,2.2,0],.105,steel);
            box(x,2.22,0,.39,.28,1.08,paint);cyl(x,2.37,0,.18,.29,dark);
            fan(x,2.56,0,1.52);
          }
          parts(roof,()=>box(0,2.24,0,w*.58,.18,d-.72,cream));
        }else if(model==='skybus8'){
          for(const x of [-1.56,1.56])for(const z of [-1.92,1.92]){
            bar([x*.34,1.93,z*.5],[x,2.2,z],.12,steel);cyl(x,2.25,z,.19,.24,dark);
            ring(x,2.4,z,1.08,.064,paint,[PI/2,0,0]);fan(x,2.4,z,1.01);
            cyl(x,2.42,z,.078,.15,x>0?tea:'!ff5260');
          }
          parts(roof,()=>box(0,2.28,0,w*.68,.22,d-.58,cream));
          bar([0,2.28,-l+.28],[0,2.68,-l-.48],.09,paint);
        }else{
          for(const x of [-1.56,1.56])for(const z of [-1.6,1.6]){
            bar([x*.36,1.93,z*.54],[x,2.18,z],.121,steel);cyl(x,2.245,z,.18,.236,dark);
            ring(x,2.39,z,1.09,.064,paint,[PI/2,0,0]);fan(x,2.39,z,1.015);
            cyl(x,2.412,z,.076,.15,x>0?tea:'!ff5260');
          }
        }
      }
    });
    m.shade=group(island,x,.009,z);parts(m.shade,()=>shadow(0,0,0,w*1.56,d*1.4,.9));
    return m;
  }
  const all=[tour,...district.fleet.slice(1).map((s,i)=>create(s,i+1))];bake();
  function place(m,dt){
    let pitch=0,bank=0;
    if(m.deck===bridgeDeck){
      const s=sin(m.heading),c=cos(m.heading),l=m.spec.d*.38,w=m.spec.w*.42;
      const grade=(dx,dz,r)=>Math.atan2(spanHeight(m.x+dx,m.z+dz)-spanHeight(m.x-dx,m.z-dz),2*r);
      pitch=-grade(s*l,c*l,l);bank=grade(c*w,-s*w,w);
    }
    const k=1-Math.exp(-dt*36);
    m.pitch=(m.pitch||0)*(1-k)+pitch*k;m.bank=(m.bank||0)*(1-k)+bank*k;
    if(m.spec.model==='tour'){positionCart(m);return;}
    const {body,x,z,alt,heading,steer,spin,shade}=m;
    body.position.set(x,alt,z);
    body.rotation.set(m.airborne?m.speed*.005:m.pitch,heading,m.airborne?-steer*.1:m.bank,'YXZ');
    const deckSurface=deckLevels[m.deck-1]??0;
    const surface=m.deck>0?deckSurface:(m.airborne?0:m.ground||0);
    const bodyY=m.deck>0?alt:alt+surface;
    body.position.y=bodyY;
    shade.position.set(x,surface+.012,z);shade.rotation.set(m.pitch,heading,m.bank,'YXZ');shade.scale.setScalar(1/(1+max(0,alt-surface)*.044));
    m.wheel.rotation.z=steer*1.1;
    // The server sends travel as the rotation of a .29 m reference wheel.
    for(const {g,front,radius} of m.tyres)g.rotation.set(radius?spin*.29/radius:spin,front?steer*.42:0,0,'YXZ');
    for(const {g,tail,dir} of m.fans){if(tail)g.rotation.z=PI/2;g.rotation.order='ZXY';g.rotation.y+=dt*dir*(m.airborne?29:m.seats[0]?9:0);}
    if(m.beamSlot>=0)cycleBeam.value[m.beamSlot].set(x,z,m.seats[0]?sin(heading):0,m.seats[0]?cos(heading):0);
  }
  return {all,place};
})();
