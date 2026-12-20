bicycle(-6.03,4.83,.35,1.7,'#46f6d0','薄荷绿自行车');
bicycle(-4.84,4.83,.35,2.3,'#ff6086','樱粉色自行车');
bicycle(-3.65,4.83,.35,-.6,'#549fff','晴空蓝自行车');

// The cart uses local +Z for travel. The body, roof, steering and tyres move separately.
tour=(()=>{
  const home={x:5.54,z:-.87,heading:0,steer:0,spin:0,speed:0,seats:[0,0,0,0]};
  const body=group(island,home.x,0,home.z),roof=group(body),tyres=[],headlamps=group(body);
  const steering=group(body,-.352,1.059,.716),wheel=group(steering);
  const ivory='#fff1c6',mint='#16c8bb',deep='#127987',tyre='#132035',tan='#ef9954';
  const route=tex(512,104,(p,w,h)=>{
    rect(p,0,0,w,h,'#11324a');rect(p,6,6,90,92,'#fa9942',9);
    say(p,'01',51,54,65,'#fff9d7',74);say(p,'月見町 巡回',304,55,66,'#fff7c7',377);
  });
  const plate=label('月  10-24','#ffed9c','#123648',336,104,83);
  const emblem=tex(192,192,p=>moon(p,96,96,94));
  const sideMark=label('TSUKIMI   •   01','#127987','#fff5d7',480,76,61);
  function rounded(x,y,z,w,h,d,r,color){
    const shape=new T.Shape(),a=w/2-r,b=d/2-r;
    shape.moveTo(-a,-d/2);shape.lineTo(a,-d/2);shape.absarc(a,-b,r,-PI/2,0);
    shape.lineTo(w/2,b);shape.absarc(a,b,r,0,PI/2);shape.lineTo(-a,d/2);
    shape.absarc(-a,b,r,PI/2,PI);shape.lineTo(-w/2,-b);shape.absarc(-a,-b,r,PI,1.5*PI);
    const g=cache('shell'+[w,h,d,r],()=>new T.ExtrudeGeometry(shape,{depth:h-.024,bevelEnabled:true,bevelSegments:2,bevelSize:.012,bevelThickness:.012,curveSegments:5}));
    emit(g,x,y-h/2+.012,z,1,1,1,color,[-PI/2,0,0]);
  }
  parts(body,()=>{
    shadow(0,.007,0,2.57,3.81,.92);
    rounded(0,.276,0,1.32,.173,2.41,.13,ink);
    rounded(0,.364,0,1.395,.072,2.43,.131,deep);
    rounded(0,.411,-.05,1.34,.036,2.17,.092,dark);
    for(const s of [-1,1]){
      for(const z of [-.84,.84]){
        const hub=group(body,s*.621,.247,z),t=group(hub);tyres.push({hub,t,front:z>0});
        parts(t,()=>{
          const ax=[0,0,PI/2];
          cyl(0,0,0,.229,.176,tyre,32,.229,ax);
          for(const u of [-1,1])ring(u*.063,0,0,.205,.042,tyre,PI/2,32);
          cyl(s*.10,0,0,.153,.022,silver,24,.153,ax);
          ring(s*.115,0,0,.119,.012,ivory,PI/2,24);
          cyl(s*.119,0,0,.065,.032,deep,16,.065,ax);
          cyl(s*.14,0,0,.04,.017,gold,16,.04,ax);
          for(let k=0;k<6;k++)bar([s*.11,.089*sin(k*PI/3),.089*cos(k*PI/3)],[s*.12,.089*sin(k*PI/3),.089*cos(k*PI/3)],.018,ink);
        });
        shadow(s*.621,.012,z,.54,.79,.9);
        ring(s*.645,.247,z,.293,.045,mint,PI/2,24,PI);
        ring(s*.676,.247,z,.276,.012,ivory,PI/2,24,PI);
      }
      box(s*.699,.26,0,.137,.063,1.072,steel);
      slat(s*.77,.27,0,.018,.019,1.024,gold);
      box(s*.681,.367,0,.058,.164,1.062,deep);
      card(s*.714,.373,0,.913,.132,sideMark,s*PI/2);
      for(const z of [-1.04,1.05]){
        const upper=z>0?.91:-1.065;
        bar([s*.631,.679,z],[s*.631,2.112,upper],.033,ink);
        bar([s*.631,1.151,z>0?1.002:-1.049],[s*.631,2.04,upper],.024,ivory);
      }
      bar([s*.631,.69,-.91],[s*.631,.69,.92],.022,deep);
      bar([s*.631,1.48,-.91],[s*.631,1.48,.92],.018,ivory);
      bar([s*.638,1.21,1.01],[s*.814,1.263,.978],.016,dark);
      box(s*.811,1.25,.986,.118,.162,.061,deep);
      slat(s*.811,1.25,.951,.095,.13,.01,'#a7dced');
    }
    for(const z of [.295,-.632]){
      rounded(0,.525,z,1.24,.196,.383,.08,deep);
      for(const s of [-1,1]){
        const x=.352*s;
        rounded(x,.655,z+.045,.617,.106,.441,.072,ivory);
        rounded(x,.705,z+.044,.612,.069,.431,.076,tan);
        box(x,.891,z-.193,.607,.42,.09,ivory,[-.115,0,0]);
        box(x,.901,z-.144,.562,.364,.067,tan,[-.115,0,0]);
        for(let n=-2;n<=2;n++)slat(x+.091*n,.904,z-.107,.009,.317,.008,'#ffd18c',[-.115,0,0]);
        arc([[s*.677,.63,z-.12],[s*.677,.885,z-.126],[s*.677,.921,z+.163],[s*.677,.76,z+.212]],.022,ink,15);
        bar([s*.677,.921,z-.086],[s*.677,.921,z+.141],.029,ivory);
      }
      bar([-.589,1.069,z-.284],[.589,1.069,z-.284],.026,silver);
    }
    rounded(0,.676,-1.024,1.352,.325,.381,.095,mint);
    rounded(0,.847,-1.025,1.39,.061,.4,.09,ivory);
    rounded(0,.66,1.028,1.376,.36,.398,.105,mint);
    rounded(0,.844,1.011,1.408,.071,.452,.1,ivory);
    rounded(0,.921,.922,1.345,.099,.27,.052,deep);
    for(const s of [-1,1]){
      for(const d of [-1,1]){
        box(s*.405,.477,d*1.206,.533,.032,.026,ivory);
        box(s*.42,.331,d*1.231,.525,.074,.063,ink);
        oval(s*.564,.788,d*1.231,.081,.026,.029,gold);
      }
      const x=s*.462;
      for(const [z,r,c] of [[1.233,.132,deep],[1.252,.116,ivory],[1.265,.096,cream]])bar([x,.638,z-.015],[x,.638,z],r,c,24);
      glow(x,.638,1.287,.89,.82,'#ffd777',.41);
      parts(headlamps,()=>glow(x,.638,1.32,1.92,1.62,'#ffdf9e',.46));
      box(x,.648,-1.223,.209,.127,.047,ink);
      slat(x,.661,-1.252,.184,.075,.017,'!ff4641');slat(x,.608,-1.252,.181,.019,.016,gold);
      glow(x,.64,-1.268,.732,.511,'#fa4728',.44);
      card(0,.396,1.274*s,.381,.118,plate,s<0?PI:0);
    }
    for(let j=0;j<4;j++)slat(0,.623+j*.037,-1.225,.412,.016,.027,deep);
    card(0,.658,1.245,.29,.29,emblem);
    bar([-.352,.848,.89],[-.352,1.059,.716],.033,dark);
    steering.rotation.x=-.67;
    parts(wheel,()=>{
      ring(0,0,0,.167,.017,ink,0,28);
      for(const k of [0,PI,-PI/2])bar([0,0,0],[cos(k)*.166,sin(k)*.166,0],.014,steel);
      oval(0,0,0,.053,.048,.028,ink);card(0,0,-.03,.065,.065,emblem,PI);
    });
    const glassTex=tex(512,384,(p,w,h)=>{
      rect(p,0,0,w,h,'#8ee7ff30');for(const x of [72,102,467])poly(p,[[x,0],[x+14,0],[x-85,h],[x-99,h]],'#e6ffff50');
    });
    card(0,1.466,.977,1.225,1.033,glassTex,[-.108,0,0],.71);
    bar([.036,.956,1.049],[.371,1.215,1.021],.01,ink);bar([.117,1.061,1.04],[.519,1.339,1.01],.014,ink);
  });
  parts(roof,()=>{
    rounded(0,2.065,0,1.522,.084,2.466,.194,deep);
    rounded(0,2.113,0,1.533,.049,2.482,.195,'!ffc36c');
    rounded(0,2.174,0,1.556,.109,2.511,.202,ivory);
    rounded(0,2.231,0,1.434,.049,2.395,.172,mint);
    for(const s of [-1,1]){
      slat(s*.566,2.011,0,.038,.015,1.743,cream);
      box(0,2.053,s*1.231,.918,.201,.09,ink);
      card(0,2.056,s*1.28,.865,.166,route,s<0?PI:0);
    }
    for(let i=-2;i<=2;i++)slat(i*.232,2.26,0,.021,.013,2.041,'#55d6c7');
  });
  headlamps.visible=false;
  return {id:'cart',reach:.91,home,...home,body,roof,tyres,wheel,headlamps};
})();
