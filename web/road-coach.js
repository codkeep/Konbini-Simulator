// The bus uses +Z forward, +Y up. Coachwork is lofted from cross sections;
// doors, glazing and rubber channels share an actual opening in the wall.
const buildRoadCoach=(()=>{
  const halfTurn=PI/2, up=[-halfTurn,0,0], across=[0,halfTurn,0];
  const sides=[-1,1], rubber='#252937',lead='#464d61',iron='#687589',rim='#b9c2c7';
  const glint='#eee9df',brass='#c68d55',amber='!ffb753',lamp='!fff8d4';
  const flatInk='#232534';
  const finish=new T.ShaderMaterial({
    uniforms:{...daylightUniforms,flashLights},
    vertexShader:`attribute vec4 dye;
      varying vec4 pigment;varying vec3 N,P,L;
      void main(){
        pigment=dye;L=position;P=(modelMatrix*vec4(position,1.)).xyz;
        N=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`varying vec4 pigment;varying vec3 N,P,L;
      ${daylightShader}
      ${flashShader}
      void main(){
        vec3 n=normalize(N),eye=normalize(cameraPosition-P);
        vec3 key=normalize(mix(vec3(-.52,.78,.37),sunlight,sunPower*mix(.5,.72,summer)));
        float sun=dot(n,key),f=abs(dot(n,eye));
        float lit=.12*smoothstep(-.45,-.34,sun)+.135*smoothstep(.04,.15,sun)+.08*smoothstep(.62,.68,sun);
        vec3 shade=vec3(.70,.728,.80)+lit*vec3(1.,.92,.70)+.062*n.y;
        shade*=mix(vec3(.64,.71,.89),vec3(1.),sunPower);
        vec3 paint=pigment.rgb*shade;
        float gloss=dot(reflect(-key,n),eye);
        paint+=vec3(.088,.077,.051)*smoothstep(.958,.978,gloss);
        paint+=.054*vec3(1.,.96,.84)*smoothstep(.13,.24,f)*(1.-smoothstep(.24,.36,f))*max(0.,n.y+.35);
        // Local dry-brush flecks stay on the panel as the vehicle moves.
        vec2 p=vec2(L.x+L.z*.89,L.y+.23*L.z+.15*L.x);
        float speck=fract(52.982*fract(dot(floor(p*vec2(62.,283.)),vec2(.06711056,.00583715))));
        paint+=(speck-.5)*.032*(1.-smoothstep(.002,.012,length(fwidth(p))));
        paint*=.73+.27*smoothstep(.02,.59,P.y);
        paint=mix(vec3(.105,.111,.16),paint,smoothstep(.026,.139,f));
        paint=mix(paint,pigment.rgb*mix(.83,1.,lampsOn),pigment.w);
        gl_FragColor=vec4(skyWash(paint,P)+flashAt(P,n),1.);
      }`
  });
  const outline=new T.ShaderMaterial({side:T.BackSide,uniforms:{summer},
    vertexShader:`void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      p.xyz+=normalMatrix*normal*clamp(-p.z*.0015,.003,.009);
      gl_Position=projectionMatrix*p;
    }`,fragmentShader:`uniform float summer;void main(){gl_FragColor=vec4(.105,.111,.162,1.);}`});
  const glass=tex(512,256,(g,w,h)=>{
    rect(g,0,0,w,h,grad(g,0,h,['#7298bde8','#96c6d690','#b0e1df61','#5195b26e']));
    for(const [x,a] of [[93,48],[156,9],[446,25]])poly(g,[[x,0],[x+a,0],[x+a-110,h],[x-110,h]],'#f7ffff54');
    line(g,[[16,16],[w-14,16]],'#f5fffdb0',3);
  });

  // Counterclockwise contours in XY. Identical point counts let the skin roll
  // around corners, through return flanges and back down the interior wall.
  function contour(w,h,r,z,n=5,flare=0){
    const pts=[];r=clamp(r,.0001,min(w,h)*.5-.00001);
    for(let k=0;k<4;k++)for(let i=0;i<=n;i++){
      const a=(k+i/n)*halfTurn,s=k===0||k===3?1:-1;
      const y=(k<2?1:-1)*(h*.5-r)+sin(a)*r;
      pts.push([s*(w*.5-r-flare*y/h)+cos(a)*r,y,z]);
    }
    return pts;
  }
  function loft(rows,closed=false,caps=false){
    const n=rows[0].length,last=rows.length-1,pos=rows.flat(2),idx=[];
    for(let j=0;j<last+Number(closed);j++)for(let i=0;i<n;i++){
      const a=j*n+i,b=j*n+(i+1)%n,k=((j+1)%rows.length-j)*n;
      idx.push(a,b,b+k,a,b+k,a+k);
    }
    if(caps)for(const j of [0,last]){
      const o=pos.length/3;pos.push(...rows[j].flat());
      for(let i=1;i<n-1;i++)if(j)idx.push(o,o+i,o+i+1);else idx.push(o,o+i+1,o+i);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(idx);geo.computeVertexNormals();return geo;
  }
  function skin(geo,x,y,z,c,rot=0){emit(geo,x,y,z,1,1,1,c,rot);}
  function panel(x,y,z,w,h,d,r,col,rot=0,bevel=.012,flare=0){
    const b=min(bevel,d*.48,r*.72),n=r>.065?5:3;
    const geo=cache('bus'+[w,h,d,r,b,flare],()=>{
      const rows=[];
      for(const s of sides)for(const q of s<0?[1,.3,0]:[0,.3,1]){
        const k=q*b;
        rows.push(contour(w-2*k,h-2*k,r-k,s*(d/2-b+(q===1?1:q?.71:0)*b),n,flare));
      }
      return loft(rows,false,true);
    });
    skin(geo,x,y,z,col,rot);
  }
  function gasket(x,y,z,w,h,r,width,d,c){
    const b=min(.008,width*.31,d*.28);
    const loops=[[0,-d/2],[0,d/2-b],[b,d/2],[width-b,d/2],[width,d/2-b],[width,-d/2]];
    skin(loft(loops.map(([k,t])=>contour(w-2*k,h-2*k,r-k,t)),true),x,y,z,c);
  }
  function pane(x,y,z,w,h,r){
    const points=contour(w,h,r,0,7),g=new T.BufferGeometry(),ids=[];
    for(let i=1;i<points.length-1;i++)ids.push(0,i,i+1);
    g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    g.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(([u,v])=>[u/w+.5,v/h+.5]),2));
    g.setIndex(ids);g.computeVertexNormals();
    emit(g,x,y,z,1,1,1,'!ffffff',0,false,enamel(glass,.55));
  }
  function bolt(x,y,z,r=.014,c=rim){
    cyl(x,y,z,r*1.22,.007,flatInk,8,r*1.15,[halfTurn,0,0]);
    cyl(x,y,z+.006,r,.011,c,6,r*.78,[halfTurn,0,0]);
  }
  function slot(x,y,z,w,h){
    panel(x,y,z,w,h,.014,h*.47,flatInk,0,.004);
    slat(x,y-h*.4,z+.006,w-h,.006,.006,iron);
  }
  function windowBay(x,y,z,w,h,frame,c,r=.117){
    const a=w-2*frame,b=h-2*frame,seal=min(.048,a*.13);
    // Flat outer panel to rounded aperture, then a fully lined reveal.
    skin(loft([contour(w,h,.004,-.075),contour(w,h,.004,.001),
      contour(a,b,r,.001),contour(a,b,r,-.075)],true),x,y,z,c);
    gasket(x,y,z-.02,a+.018,b+.018,r+.009,seal,.092,rubber);
    gasket(x,y,z+.014,a-.014,b-.014,r-.007,.012,.026,lead);
    pane(x,y,z-.012,a-seal,b-seal,r-seal*.5);
  }

  // Revolve the tyre cross section and the pressed dish about local Z.
  // Positive Z points out from the bus on both sides of the chassis.
  function wheelFace(paint,ivory){
    function turn(profile,c){
      const geo=cache('coach lathe '+profile,()=>loft(profile.map(([r,d])=>
        Array.from({length:48},(_,i)=>[r*cos(TAU*i/48),r*sin(TAU*i/48),d])),true));
      skin(geo,0,0,0,c);
    }
    const disk=(z,r,d,c,n=32)=>cyl(0,0,z,r,d,c,n,r,[halfTurn,0,0]);
    turn([[.232,-.142],[.337,-.159],[.383,-.155],[.413,-.143],[.432,-.117],
      [.44,-.072],[.44,.072],[.432,.117],[.413,.143],[.383,.155],[.337,.159],[.232,.142]],rubber);
    // Chevron blocks run across the tread crown with a drainage groove at the centre.
    for(let i=0;i<36;i++)site(0,0,0,[0,0,i*TAU/36],()=>{
      for(const q of sides){
        slat(0,.438,.061*q,.052,.023,.113,'#303544',[q*-.065,q*.215,0]);
        slat(.013,.419,.124*q,.046,.018,.041,lead,[q*.78,0,0]);
      }
    });
    ring(0,0,.154,.377,.005,'#42495a',0,40);
    ring(0,0,.159,.328,.006,flatInk,0,40);
    turn([[.275,.148],[.311,.152],[.313,.157],[.305,.163],[.273,.16]],ivory);
    disk(0,.256,.301,flatInk,40);
    turn([[.219,.113],[.252,.142],[.266,.156],[.266,.17],[.253,.18],[.239,.172],[.211,.139]],rim);
    turn([[.093,.141],[.203,.125],[.231,.135],[.224,.155],[.195,.163],[.137,.179],[.092,.207]],paint);
    ring(0,0,.173,.249,.006,glint,0,40);
    ring(0,0,.182,.134,.008,lead,0,32);
    for(let i=0;i<8;i++)site(0,0,0,[0,0,i*TAU/8],()=>{
      panel(0,.188,.165,.069,.034,.017,.016,rubber,[.16,0,0],.006);
      bolt(.043,.107,.192,.013,glint);
    });
    disk(.191,.103,.041,iron,24);
    disk(.21,.087,.031,glint,24);
    oval(0,0,.225,.074,.074,.026,rim);
    disk(.251,.033,.01,brass,12);
    disk(.257,.017,.006,glint,6);
  }

  // Sweep a rolled edge around a wheel opening. On the long coach the two
  // quarter circles of the rear wing are connected by a straight crown.
  function wing(span,paint,ivory){
    const arcRow=(r,z)=>{
      const row=[];
      for(const q of sides)for(let i=0;i<=14;i++){
        if(!span&&q>0&&i===0)continue;
        const t=halfTurn*(i/14+(q>0?1:0));
        row.push([r*cos(t)-q*span/2,r*sin(t),z]);
      }
      return row;
    };
    function band(inner,outer,back,front,c){
      const loop=(z,k)=>[...arcRow(outer-k,z),...arcRow(inner+k,z).reverse()];
      const b=min((outer-inner)*.24,.012,(front-back)*.28);
      // Cap the U-shaped arch with paired strips rather than a convex fan.
      const rows=[loop(back,b),loop(back+b,0),loop(front-b,0),loop(front,b)];
      const arch=loft(rows),indices=Array.from(arch.index.array),n=rows[0].length;
      for(let i=0;i<n/2-1;i++){
        const j=n-1-i,k=n*3;
        indices.push(i,j,i+1,j,j-1,i+1,k+i,k+i+1,k+j,k+j,k+i+1,k+j-1);
      }
      arch.setIndex(indices);arch.computeVertexNormals();skin(arch,0,0,0,c);
    }
    band(.493,.58,-.268,.133,rubber);
    band(.512,.596,-.035,.155,paint);
    band(.519,.541,.154,.164,ivory);
    for(const q of sides)for(const a of [.18,.88,1.36])bolt(q*(span/2+.568*cos(a)),.568*sin(a),.157,.012);
  }

  function roadGear(m,W,F,paint,ivory,long){
    const radius=.45,front=F-(long?1.51:1.38),rear=-F+(long?.845:.937);
    const tandem=long?1.032:0;
    const axles=long?[front,rear+tandem,rear]:[front,rear];
    const inset=W-.116;
    for(const z of axles){
      const steerable=z===front;
      parts(m.body,()=>{
        bar([-inset,radius,z],[inset,radius,z],.071,iron,12);
        oval(0,radius,z,.202,.149,.164,lead);
        for(const s of sides){
          const x=s*(W-.468);
          arc([[x,.68,z-.431],[x,.578,z-.23],[x,.543,z],[x,.578,z+.23],[x,.68,z+.431]],.033,iron,10);
          bar([x,radius,z],[x,.809,z+.161],.047,rubber);
          bar([x,.599,z+.068],[x,.794,z+.158],.058,brass);
        }
      });
      for(const s of sides){
        const g=group(m.body,s*inset,radius,z);
        g.name=(steerable?'Steering':'Rear')+' wheel '+s;
        parts(g,()=>site(0,0,0,s*halfTurn,()=>wheelFace(paint,ivory)));
        m.tyres.push({g,front:steerable,radius});
      }
    }
    parts(m.body,()=>{
      bar([0,.457,rear],[0,.457,front],.057,lead,10);
      for(const s of sides){
        for(const [z,span] of [[front,0],[rear+tandem/2,tandem]]){
          site(s*W,radius,z,s*halfTurn,()=>wing(span,paint,ivory));
          const flap=z-span/2-.547;
          panel(s*inset,.36,flap,.358,.343,.035,.031,rubber,[-.11,0,0]);
          for(const q of sides)bolt(s*inset+q*.114,.461,flap+.012,.012);
        }
        const from=rear+tandem+.618,to=front-.618;
        site(s*W,0,(from+to)/2,s*halfTurn,()=>{
          const w=to-from;
          panel(0,.748,-.066,w,.46,.126,.059,lead);
          panel(0,.752,.005,w-.038,.403,.083,.053,ivory);
          for(const q of sides){
            for(const y of [.608,.901])bolt(q*(w*.5-.088),y,.052,.015,iron);
            panel(q*w*.228,.895,.052,.104,.052,.034,.013,iron);
          }
          slot(0,.747,.05,.214,.047);
          for(const q of sides)bar([q*w*.386,.644,.042],[q*w*.386,.55,.122],.019,iron);
          panel(0,.544,.114,w-.088,.062,.156,.025,lead);
          panel(0,.555,.187,w-.12,.032,.018,.015,rim);
        });
      }
    });
  }

  function interior(m,W,F,paint,ivory,long){
    const {seatLift,seats}=m.spec,cloth=long?'#38656b':'#526784',welt=long?'#a4dbc5':'#ffbd87';
    panel(0,.966,0,2*W-.06,2*F-.06,.09,.206,'#645856',up,.025);
    for(let k=-4;k<=4;k++)slat(k*.211,1.013,0,.006,.005,F*2-.25,lead);
    for(const [i,[x,z]] of seats.entries()){
      const seat=group(m.body,x,seatLift,z);seat.name=i?'Passenger '+i:'Driver';
      parts(seat,()=>{
        panel(0,.515,0,.41,.392,.064,.065,lead,up);
        cyl(0,.581,0,.124,.162,iron,12);
        panel(0,.678,0,.562,.534,.12,.09,lead,up,.04);
        panel(0,.721,.013,.551,.51,.11,.074,cloth,up,.04);
        panel(0,.77,.019,.455,.473,.035,.065,welt,up,.016);
        site(0,1.019,-.274,[-.117,0,0],()=>{
          panel(0,0,-.027,.554,.618,.133,.105,lead,0,.045);
          panel(0,.005,.012,.539,.606,.122,.098,cloth,0,.044);
          panel(0,.025,.074,.428,.468,.038,.071,welt);
          for(const q of sides){
            bar([q*.093,.265,0],[q*.093,.386,0],.015,rim);
            bar([q*.146,.016,-.11],[q*.146,.156,-.11],.014,iron);
          }
          for(let k=-1;k<=1;k++)slat(k*.096,.036,.094,.007,.36,.003,cloth);
          bar([-.146,.156,-.11],[.146,.156,-.11],.017,rim);
          panel(0,.407,0,.377,.183,.158,.067,cloth,0,.041);
          panel(0,.406,.076,.318,.116,.028,.054,ivory);
        });
        for(const q of sides){
          bar([q*.285,.714,-.146],[q*.285,.934,-.146],.023,iron);
          panel(q*.285,.938,.004,.351,.069,.076,.031,lead,across);
          panel(q*.285,.968,.004,.337,.033,.075,.015,welt,across);
        }
      });
    }
    const [x,z]=seats[0],dash=z+.601;
    panel(0,1.512,(F+dash)/2-.026,2*W-.234,.268,F-dash-.019,.087,lead,0,.042);
    panel(0,1.639,(F+dash)/2-.05,2*W-.211,.088,F-dash+.033,.042,rubber,0,.028);
    const gauge=tex(192,192,g=>{
      disc(g,96,96,96,'#1e2a3c');
      for(let i=0;i<=24;i++){
        const a=.75*PI+i*PI/16,r=i%4===0?61:72;
        line(g,[[96+cos(a)*r,96+sin(a)*r],[96+cos(a)*82,96+sin(a)*82]],i>20?'#ff8061':'#fdf4d7',4);
      }
      say(g,'km/h',96,134,25,'#fbdda6');line(g,[[96,96],[53,51]],'#ff6841',7);disc(g,96,96,10,'#e8cd90');
    });
    site(x,1.631,dash-.06,[.19,PI,0],()=>{
      panel(0,0,0,.69,.236,.127,.091,rubber);
      for(const k of [-1,0,1]){
        const r=k?.065:.092;
        ring(k*.202,0,.065,r,.009,rim,0,24);
        card(k*.202,0,.068,r*2,r*2,gauge,0,.999);
      }
      for(const q of sides){
        for(let i=0;i<4;i++)panel(q*(.44+i*.078),-.09,.027,.055,.081,.045,.012,[amber,tea,ivory,red][i]);
        for(let i=0;i<3;i++)slot(q*.827,-.106+i*.033,.011,.213,.025);
      }
    });
    for(const q of sides){
      bar([x+q*.102,1.293,dash],[x+q*.102,1.068,dash-.134],.02,iron);
      panel(x+q*.102,1.076,dash-.13,.105,.133,.038,.021,rubber,[-.6,0,0]);
    }
    bar([x,1.45,dash],[x,seatLift+1.12,z+.39],.044,iron);
    m.wheel=group(m.body,x,seatLift+1.12,z+.39);m.wheel.rotation.x=.48;
    parts(m.wheel,()=>{
      ring(0,0,0,.18,.023,rubber,0,36);
      ring(0,0,-.014,.18,.007,'#99664c',0,32);
      for(let i=0;i<3;i++)bar([0,0,0],[.171*cos(.4+i*TAU/3),.171*sin(.4+i*TAU/3),0],.024,rim,7,.014);
      cyl(0,0,0,.058,.081,lead,16,.06,[halfTurn,0,0]);
      cyl(0,0,-.044,.034,.008,paint,16,.034,[halfTurn,0,0]);
    });
    bar([x-.365,1.052,z+.19],[x-.418,1.422,z+.113],.021,rim);
    oval(x-.418,1.442,z+.113,.052,.064,.052,rubber);
    for(const s of sides){
      const rail=s*(W-.173);
      bar([rail,1.02,z-.471],[rail,2.621,z-.471],.022,brass);
      bar([rail,2.513,-F+.325],[rail,2.513,z-.471],.023,rim);
      for(let i=0;i<(long?4:3);i++){
        const at=z-.788-i*.85;
        bar([rail,2.513,at],[rail,2.383,at],.014,brass);
        ring(rail,2.33,at,.056,.012,ivory,across,14);
      }
    }
  }

  function nose(W,F,R,paint,ivory,long){
    const x=W-R,w=x*2;
    const route=tex(768,116,(g,a,b)=>{
      rect(g,0,0,a,b,'#272833',20);
      rect(g,107,9,552,98,'#3d3b40',11);
      for(let i=12;i<760;i+=7)line(g,[[i,8],[i,108]],'#25273350',2);
      say(g,long?'08   潮 風 港':'06   月 見 峠',385,62,78,'#ffc478',504);
      moon(g,57,59,46);rect(g,678,16,72,84,'#477697',13);
      poly(g,[[690,63],[707,38],[718,53],[730,35],[741,71],[691,71]],'#fff3d0');
    });
    site(0,0,F,0,()=>{
      panel(0,1.355,-.037,w+.006,.759,.08,.013,paint);
      windowBay(0,2.166,0,w+.004,.872,.032,ivory,.124);
      panel(0,1.368,.018,w+.037,.484,.077,.076,paint,0,.027);
      panel(0,1.675,.013,w-.017,.112,.034,.024,paint);
      for(const s of sides){
        const k=s*(x-.226),arm=s*(W+.146);
        // Stamped lamp recesses, chrome lips, fluted glass and corner markers.
        panel(k,1.384,.056,.417,.329,.089,.091,flatInk,0,.039);
        panel(k,1.384,.101,.342,.247,.044,.065,brass);
        panel(k,1.384,.121,.309,.209,.049,.058,lamp);
        for(let i=-3;i<=3;i++)bar([k+i*.033,1.316,.148],[k+i*.033,1.446,.148],.006,'#f5d699',6);
        panel(s*(x+.103),1.389,-.019,.095,.177,.071,.041,rubber,s*.51);
        panel(s*(x+.123),1.389,.008,.068,.129,.043,.031,amber,s*.51);
        for(const y of [1.636,1.705])bolt(s*(x-.055),y,.032,.011,brass);
        bar([s*.221,1.787,.031],[s*.555,1.921,.041],.012,rubber);
        bar([s*.322,1.885,.045],[s*.802,1.956,.046],.016,rubber);
        cyl(s*.221,1.787,.036,.031,.025,iron,10,.03,[halfTurn,0,0]);
        arc([[s*(x+.125),1.736,-.075],[s*(W+.01),1.753,-.026],[arm,1.856,.016],[arm,1.979,.022]],.031,rubber,10);
        panel(arm,2.058,.022,.172,.389,.1,.061,flatInk,s*.24,.027);
        panel(arm-s*.016,2.058,-.029,.137,.335,.019,.046,'#99c4cc',s*.24);
        panel(arm+s*.012,2.058,.072,.128,.348,.024,.04,lead,s*.24);
      }
      for(let i=-1;i<=1;i++)slot(0,1.335+i*.064,.063,long?.686:.49,.037);
      panel(0,1.504,.065,.225,.067,.021,.03,rubber);
      card(0,1.504,.077,.205,.051,label('TSUKIMI',null,'#ffeac5',288,72,56),0,.999);
      panel(0,1.065,.043,2*W+.054,.174,.226,.079,rubber,0,.055);
      panel(0,1.078,.139,2*W-.029,.101,.052,.046,iron);
      panel(0,.79,-.192,1.387,.408,.499,.096,lead,0,.045,.154);
      for(const s of sides){
        for(const q of [.08,.255])bolt(s*(W-q),1.08,.167,.022);
        for(let i=0;i<3;i++)slot(s*(.382+.068*i),.852,.063,.037,.121);
      }
      arc([[-.652,.661,.024],[-.681,.647,.129],[-.584,.699,.198],[-.364,.887,.21],[0,.899,.21],[.364,.887,.21],[.584,.699,.198],[.681,.647,.129],[.652,.661,.024]],.041,rim,32,10);
      panel(0,.674,.193,.512,.191,.034,.026,rubber);
      card(0,.674,.212,.476,.156,label(long?'08-68':'06-36','#ffcb67','#282835',384,128,100));
    });
    panel(0,2.713,F+.008,w-.045,.289,.102,.088,flatInk,0,.031);
    panel(0,2.716,F+.051,w-.096,.253,.038,.068,lead);
    card(0,2.713,F+.073,w-.161,.225,route,0,.999);
  }

  function tail(W,F,R,paint,ivory,long){
    const span=2*(W-R);
    site(0,0,-F,PI,()=>{
      panel(0,1.355,-.037,span+.005,.76,.08,.013,paint);
      windowBay(0,2.166,0,span+.004,.872,.072,ivory);
      panel(0,1.042,.023,2*W-.016,.173,.176,.071,rubber,0,.035);
      panel(0,1.049,.107,2*W-.18,.075,.031,.034,iron);
      panel(0,1.398,.01,1.059,.467,.052,.067,flatInk);
      panel(0,1.398,.033,1.026,.431,.053,.055,paint);
      for(let i=0;i<5;i++)slot(0,1.274+i*.057,.063,.82,.032);
      for(const s of sides){
        const x=s*(W-.37);
        panel(x,1.503,.049,.187,.385,.114,.068,lead,0,.043);
        for(let i=-1;i<=1;i++){
          cyl(x,1.503+i*.111,.103,.061,.041,flatInk,14,.055,[halfTurn,0,0]);
          oval(x,1.503+i*.111,.124,.047,.046,.022,[lamp,'!ff4549',amber][i+1]);
        }
        for(const y of [.644,.958]){
          const end=s*(W-.237);
          bar([end-.23,y,0],[end+.23,y,0],.145,'#629193',20);
          for(const k of sides){
            bar([end+k*.133,y,0],[end+k*.164,y,0],.153,lead,18);
            bar([end+k*.23,y,0],[end+k*.25,y,0],.131,iron,18);
            bar([end+k*.246,y,0],[end+k*.262,y,0],.057,rim,14);
          }
        }
      }
      card(0,1.057,.126,.47,.148,label(long?'08-68':'06-36','#ffcb67','#282835',384,128,100));
    });
  }

  function flanks(m,W,F,R,paint,ivory,long){
    const end=F-R,num=long?'08':'06';
    const emblem=tex(420,152,g=>{
      rect(g,0,0,420,152,'#fff4da',18);moon(g,81,76,67);say(g,'B-'+num,277,87,117,'#2c3344',237);
    });
    function hatch(size){
      for(const s of sides){
        const w=size/2-.014;
        site(s*size/4,0,.009,0,()=>{
          panel(0,1.364,-.023,w,.742,.09,.031,paint);
          windowBay(0,2.166,.022,w,.872,.038,ivory,.079);
          gasket(0,1.792,.022,w-.001,1.599,.037,.012,.022,lead);
          for(const y of [1.171,1.669]){
            const x=s*(w*.5-.042);
            panel(x,y,.041,.082,.105,.035,.012,lead);
            cyl(x+s*.034,y,.062,.019,.119,iron,8);
            bolt(x-s*.014,y,.064,.011);
          }
          panel(-s*(w*.5-.063),1.574,.037,.048,.148,.032,.021,flatInk);
          bar([-s*(w*.5-.063),1.535,.063],[-s*(w*.5-.063),1.615,.063],.011,rim);
        });
      }
      for(const x of [-size/2,0,size/2])slat(x,1.79,-.023,.016,1.619,.077,flatInk);
      for(const y of [.995,1.037])panel(0,y,.054,size+.008,.038,.148,.017,y<1?rubber:rim);
    }
    for(const s of sides){
      // Z stations are measured from the nose. Mirror the local X axis, not
      // the lettering, with the same longitudinal stations on both sides.
      const bays=long?[.79,1.49,.72,1.26,2*end-4.26]:[.76,1.269,1.147,2*end-3.176];
      let z=end;
      for(const [i,w] of bays.entries()){
        const centre=z-w/2;z-=w;
        const isDoor=i===0||(long&&i===2);
        if(isDoor){
          const leaf=group(m.body,s*W,0,centre);leaf.name=(i?'Mid':'Cab')+' door '+s;
          leaf.rotation.y=s*halfTurn;parts(leaf,()=>hatch(w));continue;
        }
        site(s*W,0,centre,s*halfTurn,()=>{
          panel(0,1.355,-.037,w+.003,.759,.08,.011,paint);
          windowBay(0,2.166,0,w+.002,.872,.052,ivory,.106);
          slat(s*(w/2-.006),1.796,.005,.009,1.598,.006,lead);
          for(const x of [-w/2+.049,w/2-.049])for(const y of [1.053,1.366,1.677,2.566])bolt(x,y,.009,.01,y>2?rim:brass);
          if(i===(long?3:2)){
            card(0,1.548,.016,.701,.233,emblem,0,.999);
            panel(0,1.202,.027,.698,.281,.072,.051,lead);
            panel(0,1.202,.063,.632,.226,.024,.035,iron);
            slot(0,1.263,.078,.192,.044);
          }
        });
      }
      site(s*W,0,-end+.238,s*halfTurn,()=>{
        panel(0,1.36,.068,.452,.463,.162,.067,lead,0,.036);
        for(let i=-1;i<=1;i++)slot(0,1.384+i*.068,.152,.294,.041);
      });
      site(s*W,0,end-.219,s*halfTurn,()=>{
        for(const k of sides)bar([k*.205,1.012,0],[k*.205,.574,.061],.021,iron);
        for(const y of [.597,.798]){
          panel(0,y,.057,.467,.043,.17,.02,lead);
          panel(0,y,.138,.44,.032,.028,.015,rim);
        }
      });
    }
  }

  function coach(m,W,F,R,paint,ivory,long){
    const {body}=m;
    parts(body,()=>{
      // Roll the four solid pillars around the corner between adjoining bays.
      for(let i=0;i<4;i++)for(const [y0,y1,c] of [[.976,1.731,paint],[1.731,2.605,ivory]]){
        const band=(r,y)=>{
          const row=[];
          for(let j=0;j<=9;j++){
            const a=(i+j/9)*halfTurn;
            row.push([(i===0||i===3?1:-1)*(W-R)+cos(a)*r,(i<2?1:-1)*(F-R)+sin(a)*r,y]);
          }
          return row;
        };
        const post=y=>[...band(R,y),...band(R-.077,y).reverse()];
        skin(loft([post(y0),post(y1)]),0,0,0,c,up);
      }
      panel(0,.717,0,2*W-.98,2*F-.364,.44,.213,lead,up,.091,.055);
      panel(0,.946,0,W*1.88,2*F-.13,.055,.127,rubber,up,.019);
      for(const s of sides)panel(s*(W-.507),.743,0,2*F-.314,.222,.111,.061,lead,across);
      interior(m,W,F,paint,ivory,long);
      nose(W,F,R,paint,ivory,long);
      tail(W,F,R,paint,ivory,long);
      flanks(m,W,F,R,paint,ivory,long);
    });
  }

  function canopy(m,W,F,R,paint,ivory,long){
    const engine=-F+1.13;
    parts(m.roof,()=>{
      const crown=[[2.594,.005],[2.62,0],[2.685,0],[2.763,.012],[2.836,.05],[2.887,.117],[2.921,.221],[2.944,.434],[2.951,.656]];
      skin(loft(crown.map(([y,b])=>contour(2*(W-b),2*(F-b),R+b*.22,y,9)),false,true),0,0,0,ivory,up);
      panel(0,2.647,0,2*W+.023,2*F+.023,.021,R,lead,up,.008);
      panel(0,2.673,0,2*W+.048,2*F+.048,.043,R,ivory,up,.014);
      for(const s of sides){
        site(s*W,0,0,s*halfTurn,()=>{
          const n=long?16:13;
          for(let i=0;i<n;i++)bolt((F-R-.04)*(2*i/(n-1)-1),2.617,.004,.009,iron);
          for(const k of sides)panel(k*(F-.445),2.717,.004,.182,.059,.027,.025,amber);
        });
        panel(s*.58,2.939,.721,.068,2*F-2.21,.039,.022,'#d7cbb8',up);
      }
      // A raised escape hatch with pressed ribs and two locking dogs.
      const hatch=F-.806;
      panel(0,2.95,hatch,1.003,.798,.076,.118,lead,up,.025);
      panel(0,2.996,hatch,.948,.751,.091,.112,ivory,up,.039);
      for(let i=-2;i<=2;i++)panel(i*.141,3.041,hatch,.047,.487,.034,.019,glint,up);
      for(const s of sides)bar([s*.459,3.009,hatch-.134],[s*.459,3.009,hatch+.134],.027,iron);
      // External generator and heat-shielded, swept pipes.
      panel(0,2.972,engine,W*1.65,1.762,.147,.135,rubber,up,.044);
      panel(0,3.129,engine,W*1.563,1.623,.341,.166,lead,up,.106);
      panel(0,3.299,engine-.354,1.318,.552,.057,.08,iron,up,.019);
      for(let k=-4;k<=4;k++){
        panel(.134*k,3.326,engine-.355,.084,.421,.029,.034,flatInk,up);
        bar([k*.134-.023,3.344,engine-.51],[k*.134-.023,3.344,engine-.21],.011,lead);
      }
      for(const s of sides){
        const x=s*(W+.094),z=engine+.385;
        bar([s*(W*.78-.046),3.128,z],[s*(W*.78+.052),3.128,z],.116,flatInk,12);
        bar([s*(W*.78+.047),3.128,z],[s*(W*.78+.082),3.128,z],.096,brass,12);
        arc([[s*W*.78,3.128,z],[s*(W-.01),3.128,z],[x,3.029,z-.087],[x,2.752,z-.243],[x,2.662,z-.443],[x,2.653,z-.631]],.057,iron,22,10);
        bar([x,2.653,z-.543],[x,2.653,z-1.156],.095,lead,16);
        for(const t of [.577,1.113]){
          bar([x,2.653,z-t-.019],[x,2.653,z-t+.019],.106,brass,16);
          bar([x,2.681,z-t],[s*(W-.073),2.868,z-t],.018,iron);
        }
        bar([x,2.653,z-1.15],[x,2.653,-F-.071],.062,iron,14);
        bar([x,2.653,-F-.078],[x,2.653,-F-.122],.069,rim,16);
        bar([x,2.653,-F-.122],[x,2.653,-F-.125],.053,flatInk,16);
        site(x,2.65,z-.849,s*halfTurn,()=>{
          for(let i=-2;i<=2;i++)bolt(i*.087,-.022,.094,.009,iron);
        });
        const pod=s*(W*.78-.169);
        bar([pod,3.113,engine-.787],[pod,3.113,engine-.967],.137,paint,18);
        bar([pod,3.113,engine-.968],[pod,3.113,engine-.976],.083,rubber,18);
      }
      // Twin optical heads on a swivel with a curved half-shell and sun visor.
      site(0,3.31,engine+.345,[0,long?.2:-.22,0],()=>{
        cyl(0,.009,0,.395,.072,rubber,32);cyl(0,.055,0,.352,.054,iron,32);
        oval(0,.078,0,.29,.301,.285,ivory,0,cache('busDome',()=>new T.SphereGeometry(1,24,14,0,TAU,0,halfTurn)));
        for(const s of sides){
          bar([s*.205,.209,.017],[s*.298,.209,.017],.081,lead,14);
          bar([s*.299,.209,.017],[s*.313,.209,.017],.044,brass,12);
        }
        site(0,.215,.144,[-.2,0,0],()=>{
          panel(0,0,.112,.533,.225,.223,.087,lead,0,.044);
          panel(0,.108,.2,.566,.061,.34,.028,paint,0,.02);
          for(const s of sides){
            bar([s*.125,0,.154],[s*.125,0,.409],.091,rubber,16);
            bar([s*.125,0,.258],[s*.125,0,.394],.082,iron,16);
            ring(s*.125,0,.403,.082,.015,rim,0,16);
            oval(s*.125,0,.411,.069,.069,.021,lamp);
          }
        });
      });
      if(long){
        panel(0,2.974,.131,1.34,1.127,.106,.159,ivory,up,.034);
        for(const s of sides){
          const x=s*.316;
          cyl(x,3.026,.13,.272,.034,lead,24);
          ring(x,3.049,.13,.257,.018,iron,up,24);
          for(let i=0;i<5;i++)site(x,3.052,.13,i*TAU/5,()=>panel(.116,0,0,.193,.081,.02,.036,iron,up));
          cyl(x,3.069,.13,.065,.04,paint,12);
        }
      }
    });
  }

  return function buildRoadCoach(m,paint,ivory){
    const {w,d,model}=m.spec,W=w/2-.177,F=d/2-.21,R=.207,long=model==='coach8';
    m.body.name=model;
    roadGear(m,W,F,paint,ivory,long);
    coach(m,W,F,R,paint,ivory,long);
    canopy(m,W,F,R,paint,ivory,long);
    bake();
    const opaque=[];
    m.body.traverse(obj=>{if(obj.isMesh&&obj.material===enamel())opaque.push(obj);});
    for(const obj of opaque){
      obj.material=finish;
      if(obj.parent===m.body||obj.parent===m.roof)obj.parent.add(new T.Mesh(obj.geometry,outline));
    }
  };
})();
