const blossomSites=[],blossomBoughs=[];
const city=(()=>{
  const actions={
    train:['月见高架站','海岸线 · 末班列车','发车','列车进站中'],wheel:['星环乐园','点亮十二节观景舱','启动','摩天轮转动中'],
    cinema:['潮汐影院','露天放映 · 星海夜航','放映','影片播放中'],beacon:['南岬灯塔','为入港船只引航','点亮','灯光扫过海岸'],
    pins:['碰撞练习场','恢复场内所有练习桶','复位','练习桶已归位'],fountain:['水音广场','喷泉灯光秀','开启','水幕演出中']
  };
  const neon=['!ff8a70','!75f5eb','!ffbc54','!85cbff','!ff80bf','!ffe9a3'];
  const signs=['花見食堂','月見ホテル','青空百貨店','みなと銀行','パン工房','整備工場','月見駅','星の遊園地','潮風シネマ','南岬灯台'];
  const boards=signs.map((s,i)=>label(s,['#a83340','#165879','#146d68','#2f4483','#ac4b37','#255168'][i%6],'#fff6d5',512,114,78));
  const windows=Array.from({length:6},(_,i)=>tex(384,512,(p,w,h)=>{
    rect(p,0,0,w,h,['#51475c','#294369','#555168','#203349','#6d5353','#243752'][i]);
    for(let j=0;j<8;j++)for(let k=0;k<6;k++){
      const x=k*64+6,y=j*64+9,lit=rnd()<.52;
      rect(p,x-3,y-3,57,46,'#15223a');rect(p,x,y,51,39,lit?pick(['#ffe5a4','#f8ad73','#81c7e7','#ebccad']):'#37547a');
      rect(p,x,y,51,8,'#17234255');rect(p,x+24,y,3,39,'#21314d');rect(p,x,y+28,51,3,'#223553');
    }
  }));
  function make(x,y,z,paint){const g=group(island,x,y,z);parts(g,paint);return g;}
  function facade(w,d,h,k,pad){
    const trim=neon[k%6],high=h>8,shop=k===0||k===4;
    box(0,h/2,0,w,h,d,['#ce9679','#74849a','#b8b6c0','#4d6183','#e3b68c','#809aad'][k]||steel);
    box(0,h,0,w+.33,.25,d+.33,dark);
    for(let j=0;j<4;j++)site(0,0,0,j*PI/2,()=>{
      const width=j%2?d:w,z=(j%2?w:d)/2;
      if(h>5)card(0,h*.5+1.33,z+.035,width-.5,h-3.24,windows[k%6]);
      slat(0,h-.21,z+.04,width,.09,.1,trim);
      slat(0,1.33,z+.028,width-.23,2.39,.11,ink);
      const n=Math.floor(width/1.4);
      for(let i=0;i<n;i++){
        const x=(i+.5-n/2)*(width-.35)/n;
        slat(x,1.39,z+.1,(width-.35)/n-.075,1.93,.058,i%5?shop?'!ffbd72':high?'#5485a6':'!85c4dd':dark);
        slat(x,1.74,z+.146,(width-.35)/n-.075,.066,.04,ink);
      }
      if(j===0||j===2){
        box(0,2.62,z+.3,width+.28,.18,.76,shop?'#a33b43':dark);
        slat(0,2.58,z+.7,width,.095,.051,trim);
        if(k!==8&&k!==6)card(0,3.3,z+.18,min(5,width-.4),1.03,boards[k]);
        if(shop)for(let i=0;i<n;i++)slat((i+.5-n/2)*width/n,2.38,z+.63,width/n-.04,.37,.1,i%2?'#ffdfb2':'#ba3b41');
      }
    });
    if(pad){
      const level=h+.128,mark="#bad9df";
      for(const side of [-1,1]){
        slat(side*2.6,level,0,.08,.005,5.2,mark);
        slat(0,level,side*2.6,5.2,.005,.08,mark);
        slat(side*.54,level,0,.22,.005,1.68,mark);
      }
      slat(0,level,0,.87,.005,.22,mark);
    }else if(shop){
      for(let j=0;j<5;j++)box(0,h+.14+j*.18,0,w+.7-j*.48,.22,d+.7-j*.45,j%2?'#415276':'#283b5b');
    }else{
      box(-w*.23,h+.48,-d*.15,w*.33,.81,d*.47,steel);
      for(let i=-1;i<=1;i++)slat(-w*.23,h+.51+i*.16,d*.09,w*.29,.074,.084,ink);
      if(high){cyl(w*.3,h+.61,0,.05,1.14,silver,6);oval(w*.3,h+1.2,0,.11,.12,.11,'!ff445b');}
    }
  }
  for(const [x,z,w,d,h,k] of district.blocks){
    if(k===7||k===9||k>=10)continue;
    const pad=district.helipads.some(([hx,hz])=>hx===x&&hz===z);
    site(x,0,z,0,()=>{shadow(0,.008,0,w*1.41,d*1.51,.88);facade(w,d,h,k,pad)});
  }
  const groveSeed=seed;
  const fallen=tex(384,384,g=>{
    for(let k=0;k<320;k++){
      const a=rnd(0,TAU),r=rnd(.13,1)**1.35;
      g.fillStyle=pick(['#ffd5d9','#fff1e7','#f39caf','#f4bad5']);
      g.beginPath();g.ellipse(192+183*r*cos(a),192+173*r*sin(a),rnd(1.3,3.8),rnd(.8,1.6),rnd(0,PI),0,TAU);g.fill();
    }
  });
  seed=groveSeed;
  for(const [x,z] of district.groves)site(x,0,z,0,()=>{
    if(rnd()>=.43){
      cyl(0,1.37,0,.32,2.74,'#765141',8,.16);shadow(0,.01,0,3.8,3.8);
      for(let j=0;j<7;j++)oval(.72*cos(j*2.4),2.57+j*.274,.71*sin(j*2.4),1.19,1.04,1.09,pick(['#387258','#308375','#5d995c']),0,stone);
      cyl(0,.45,0,.36,.13,gold,10);return;
    }
    blossomSites.push(gp(0,3.72,0));
    const fork=[.14,1.46,-.09],bark='#64434c';
    bar([0,0,0],fork,.295,bark,9,.175);
    shadow(0,.01,0,2.66,2.44,.5);tile(-.62,.024,.24,6.8,5.87,fallen,0,.88,'#ffffff');
    for(let j=0;j<7;j++){
      const a=j*2.4+x*.33,r=1.36-.176*j,u=r*cos(a),w=r*sin(a),y=2.84+j*.276;
      const knee=[u*.67,1.85+j*.128,w*.67];
      bar(fork,knee,.119,bark,7,.075);bar(knee,[u,y,w],.077,bark,6,.036);
      bar(knee,[1.4*u+.32*sin(a),y-.13,1.4*w-.32*cos(a)],.047,bark,6,.015);
      oval(u,y,w,1.01,.61,.95,pick(['#d87699','#f697af','#ffa7be']),0,stone);
      blossomBoughs.push(gp(u,y,w));
    }
  });
  function routeSign(x,z,text,rot=0,color='#194b66'){
    site(x,0,z,rot,()=>{
      box(0,1.2,0,.18,2.4,.18,steel);box(0,2.55,0,5.25,1.12,.14,ink);
      card(0,2.55,.081,4.98,.84,label(text,color,'#ffefc2',700,118,58));
      slat(-2.08,2.55,.098,.12,.86,.06,'#ffd06c');slat(2.08,2.55,.098,.12,.86,.06,'#ffd06c');
    });
  }
  for(const [x,z,text,rot] of district.outerSigns||[])routeSign(x,z,text,rot);
  function outerLandmark({x,z,kind,scale:s=1,name}){
    const g=make(x,0,z,()=>{
      if(kind==='harbor'){
        box(0,.22,0,15.8,.44,10.2,'#40566d');box(0,.46,-.35,14.9,.12,8.8,'#2d7990');
        for(let i=-5;i<=5;i++)slat(i*1.31,.58,-4.18,1.05,.11,.34,'#d2a86d');
        for(const x0 of [-5.8,5.8]){bar([x0,.62,-3.9],[x0,.62,3.75],.11,'#a87652',7);bar([x0,.62,3.75],[0,.62,4.75],.11,'#a87652',7);}
        box(0,.74,3.5,3.8,.16,.62,'#d6b776');
        bar([0,.8,3.4],[0,6.8,3.4],.16,ink,10);bar([0,6.55,3.4],[-2.5,5.42,3.4],.09,'#f4d38b',7);bar([0,6.55,3.4],[2.5,5.42,3.4],.09,'#f4d38b',7);
        card(0,4.9,3.72,4.8,.82,label(name,'#175a70','#fff0bd',580,108,55));
        glow(0,6.8,3.4,3.2,3.2,'#ffd36f',.3);
      }else if(kind==='ring'){
        box(0,.42,0,14,.84,10,'#32445e');
        for(const side of [-1,1])for(const x0 of [-4.6,4.6])bar([x0,.74,side*3.55],[x0,8.8,side*2.1],.22,steel,8);
        ring(0,9.1,0,7.2,.28,'!75f5eb',0,64);ring(0,9.1,.06,5.85,.13,'#df78b2',0,64);
        for(let i=0;i<12;i++){const a=i*TAU/12;bar([0,9.1,.1],[cos(a)*6.65,9.1+sin(a)*6.65,.1],.055,neon[i%6],6);}
        cyl(0,9.1,0,1.08,1.5,'#ffd889',18,1.08,[PI/2,0,0]);
        card(0,2.3,3.72,5.2,.86,label(name,'#24386a','#ffefbd',620,108,55));glow(0,9.1,0,15,6,'#6ef5ed',.18);
      }else if(kind==='market'){
        box(0,.22,0,16.5,.44,11.5,'#55485b');
        for(let i=-3;i<=3;i++){const h=2.8+abs(i)*.34;box(i*2.15,h/2,0,1.62,h,7.9,i%2?'#bb6c56':'#d79b62');box(i*2.15,h+.18,0,1.9,.26,8.2,'#31445f');}
        for(let i=-2;i<=2;i++)bar([i*3.1,4.15,-4.4],[i*3.1,4.15,4.4],.07,'#ffd17a',6);
        cyl(0,5.35,0,.55,5.1,'#d34750',10,.48);box(0,8.03,0,4.7,.18,1.06,'#f4c86d');
        card(0,6.5,4.48,5.6,.84,label(name,'#9d3e3d','#ffeab0',660,108,55));
      }else if(kind==='dyke'){
        box(0,.3,0,16.5,.6,10.8,'#3b5066');
        for(let i=-3;i<=3;i++)box(i*2.12,2.05,0,1.05,3.5,7.2,i%2?'#69879a':'#b5a482');
        for(const x0 of [-7.4,7.4]){bar([x0,.64,-4.1],[x0,8.2,-4.1],.13,'#bdced4',7);bar([x0,8.2,-4.1],[x0,8.2,4.1],.13,'#bdced4',7);}
        for(const x0 of [-7.4,7.4])bar([x0,8.2,-4.1],[x0,8.2,4.1],.1,'#f0bd64',7);
        box(0,8.55,0,12.8,.23,1.05,'#df5c4e');card(0,8.75,.58,5.3,.74,label(name,'#284b5f','#ffeab7',620,100,52));
      }else if(kind==='water'){
        box(0,.18,0,17,.36,15,'#33475d');box(0,.41,0,15.7,.08,13.7,'#266f86');
        for(const r of [3.2,5.7,8.2])ring(0,.49,0,r,.05,'#8bd5ce',[-PI/2,0,0],48);
        bar([-6,.55,-5.1],[6,.55,-5.1],.18,'#d3af71',8);for(let i=-5;i<=5;i++)slat(i*1.06,.67,-5.1,.78,.09,.25,'#8a6249');
        box(0,1.3,5.4,6.8,.18,.75,'#e2b86c');card(0,2.15,5.82,5.2,.72,label(name,'#23687c','#fff1bc',620,100,52));
      }else if(kind==='greenhouse'){
        box(0,.22,0,17,.44,13,'#435568');
        for(let i=-4;i<=4;i++){const x0=i*1.72;bar([x0,.55,-5.3],[x0,4.65,0],.065,'#96d7d0',6);bar([x0,4.65,0],[x0,.55,5.3],.065,'#96d7d0',6);}
        for(const z0 of [-5.3,0,5.3])bar([-6.9,.55,z0],[6.9,.55,z0],.08,'#e0b770',6);
        for(let i=-3;i<=3;i++)cyl(i*1.65,.76,0,.18,.42,pick(['#56a978','#7ec47c','#d89b61']),8);
        card(0,5.15,5.42,5.4,.78,label(name,'#32706d','#fff2bf',640,102,52));
      }
      shadow(0,.008,0,18*s,15*s,.76);
    });
    g.scale.setScalar(s);return g;
  }
  for(const landmark of district.landmarks||[])outerLandmark(landmark);
  // One elevated local train and its illuminated station clock.
  box(0,2.74,-25.5,22,.39,5.43,dark);
  slat(0,2.68,-22.77,21.95,.13,.1,tea);card(0,1.69,-22.8,4.6,.94,boards[6]);
  for(const x of [-9.6,9.6])box(x,4.35,-22.96,1.29,3.1,.37,steel);
  const train=make(0,4.16,-22.77,()=>{
    for(let i=-1;i<=1;i++)site(i*6.39,0,0,0,()=>{
      box(0,0,0,6.24,2.18,.52,pale);slat(0,-.64,.27,6.24,.25,.05,'#149a99');
      for(let k=-2;k<=2;k++){box(k*1.19,.17,.286,1.05,.94,.06,ink);slat(k*1.19,.17,.33,.94,.81,.035,k%2?cream:'!9cdaed');}
      for(const x of [-2.2,2.2])cyl(x,-1.11,0,.23,.45,ink,10,.23,[PI/2,0,0]);
    });
  });
  // Ferris wheel: cabin rotation compensates the rim, so seats stay upright.
  const cabins=[];
  box(31,.38,-32,17,.76,5,dark);
  for(const side of [-1,1])for(const foot of [-1,1])bar([31+foot*3,0,-32+side*1.72],[31,8.91,-32+side*.85],.26,'#df727d');
  const wheel=make(31,8.91,-32,()=>{
    for(const z of [-.65,.65])for(const r of [6.86,7.28])ring(0,0,z,r,.074,z<0?tea:'!ff91c1',0,72);
    for(let i=0;i<12;i++){
      const a=i*TAU/12,x=cos(a)*7.12,y=sin(a)*7.12;
      for(const z of [-.65,.65])bar([0,0,0],[x,y,z],.055,neon[i%6]);
      const g=group(assembly,x,y,0);cabins.push(g);parts(g,()=>{
        box(0,-.57,0,1.45,1.07,1.23,ink);box(0,-.94,0,1.54,.44,1.29,neon[i%6]);
        box(0,-.37,0,1.39,.56,1.26,cream);box(0,.01,0,1.57,.14,1.42,neon[i%6]);
      });
    }
    cyl(0,0,0,1.16,2.06,'!ffd697',18,1.16,[PI/2,0,0]);
  });
  card(31,1.49,-29.4,5,1.08,boards[7]);
  // The cinema projects a small procedural moonrise and a passing airship.
  box(-30,5.7,-.83,12.82,5.82,.25,ink);slat(-30,5.7,-.68,12.45,5.45,.08,'!254373');
  card(-30,2.21,-.53,4.38,.96,boards[8]);
  const filmMoon=make(-30,5.5,-.55,()=>{
    cyl(0,0,0,1.24,.09,'!fff1b5',32,1.24,[PI/2,0,0]);
    for(let i=-4;i<=4;i++)slat(i*.46,-1.44-abs(i)*.066,0,.41,.045,.035,gold);
  });
  const ship=make(-33,5.91,-.32,()=>{
    oval(0,0,0,1.48,.51,.11,'#ed8060');box(0,-.52,0,1.15,.31,.12,gold);box(-1.35,0,0,.36,.83,.13,tea);
  });
  for(const [x,z,r,h] of [[0,55,3,12],[56,-4,6,18]])site(x,0,z,0,()=>{
    box(0,.5,0,r*2,1,r*2,steel);cyl(0,h*.43,0,r*.88,h*.84,pale,16,r*.46);
    for(let i=0;i<3;i++)cyl(0,h*(.2+i*.25),0,r*(.83-i*.124),h*.101,'#d84747',16,r*(.78-i*.124));
    cyl(0,h*.82,0,r*.76,.35,dark);cyl(0,h*.9,0,r*.45,h*.14,cream,12);cyl(0,h,0,r*.66,h*.13,'#d54f47',12,.07);
    for(let i=0;i<8;i++)cyl(r*.46*cos(i*PI/4),h*.9,r*.46*sin(i*PI/4),.075,h*.15,ink,6);
    glow(0,h*.9,0,r*4,r*4,'#ffd577',.4);
  });
  const light=make(0,10.8,55,()=>{
    for(const d of [-1,1]){bar([0,0,0],[d*11,-1,0],.12,cream,8,.26);glow(d*7,-.7,0,13,4,'#ffe297',.49);}
  });
  const jets=[];
  for(let i=0;i<16;i++){
    const a=i*TAU/16;const g=make(31+cos(a)*.47,.14,2+sin(a)*.47,()=>{
      arc([[0,0,0],[.84,3.31,0],[1.95,3.04,0],[2.96,.02,0]],.054,i%2?tea:'!ff84bd',12,5);
    });g.rotation.y=-a;jets.push(g);
  }
  const stationNames=['発 車','星 輪','映 画','灯 台','整 列','噴 水'];
  Object.keys(actions).forEach((id,i)=>{
    const [x,z]=district.targets[id];
    site(x,0,z,0,()=>{
      box(0,.6,0,.72,1.2,.55,dark);box(0,1.13,0,.78,.18,.6,neon[i]);cyl(0,1.27,0,.16,.15,red,12);
      const plate=label(stationNames[i],'#162d47','#fff6c4',256,128,80);
      for(const j of [-1,1])card(0,.73,j*.29,.68,.34,plate,j===1?0:PI);
      ring(0,.019,0,1.22,.03,neon[i],[-PI/2,0,0]);glow(0,1.33,0,2.2,2.2,'#ffbc62',.31);
    });
  });
  const storefronts=[
    ['赤羽武器店','ARMORY','#8b3741','!ff925b'],
    ['海风车行','MOTORS','#116479','!6cfff4'],
    ['月见仓库','STORAGE','#50465c','!ffcb58']
  ];
  for(const [x,z,w,d,h,k] of district.blocks){
    if(k<10)continue;
    const [title,subtitle,paint,accent]=storefronts[k-10];
    const fascia=label(title,'#132944',accent.replace('!','#'),600,122,86);
    site(x,0,z,x>0?-PI/2:PI/2,()=>{
      shadow(0,.009,0,d*1.6,w*1.4,.8);
      box(0,h/2,0,d,h,w,paint);
      box(0,.18,0,d+.04,.36,w+.04,steel);
      box(0,h-.14,0,d+.15,.28,w+.15,ink);
      box(0,h-.29,0,d+.16,.053,w+.16,accent);
      for(const side of [-1,1]){
        box(side*1.85,1.45,2.51,.23,2.9,.14,dark);
        slat(side*1.85,1.5,2.59,.05,2.38,.03,accent);
        card(side*2.016,3.24,0,3.9,.79,fascia,side*PI/2);
        for(let i=-2;i<=2;i++){
          box(side*2.012,1.66,i*.93,.04,1.76,.84,ink);
          for(let j=0;j<3;j++)box(side*2.04,1.13+j*.52,i*.93,.025,.46,.72,k===12?steel:j===2?accent:'#5a8995');
        }
      }
      card(0,3.32,2.52,3.77,.76,fascia);
      box(0,2.72,2.81,3.63,.16,.79,dark);
      slat(0,2.63,3.18,3.64,.048,.04,accent);
      box(0,1.29,2.528,3.34,2.58,.061,ink);
      if(k===12){
        for(let i=0;i<12;i++)box(0,.11+i*.196,2.59,3.09,.182,.06,i===4?accent:steel);
      }else{
        for(const n of [-1,1]){
          box(n*.8,1.27,2.57,1.52,2.41,.04,'#245265');
          slat(n*.8,1.46,2.603,1.52,.086,.025,accent);
          box(n*.14,1.08,2.628,.044,.49,.047,silver);
        }
      }
      card(0,1.85,2.65,1.78,.42,label(subtitle,'#163346','#fff1bd',432,102,69));
      ring(0,.032,3.29,.73,.04,accent,[-PI/2,0,0]);
      glow(0,2.54,2.99,3.15,1.6,accent.replace('!','#'),.38);
    });
  }
  district.deliveryBays.forEach(([x,z],i)=>site(x,0,z,0,()=>{
    ring(0,.022,0,3.98,.042,gold,[-PI/2,0,0],48);
    for(const side of [-1,1])slat(side*1.87,.018,0,.084,.025,6.74,cream);
    card(0,.038,-2.42,2.7,.63,label('交付区  0'+(i+1),'#264354','#ffdc86',480,112,69),[-PI/2,0,0]);
  }));
  const barrels=district.pucks.map(([x,z],i)=>make(x,0,z,()=>{
    cyl(0,.45,0,.36,.9,i<9?'#e55830':'#27adc0',14,.34,0,true);
    for(const y of [.1,.78])cyl(0,y,0,.366,.084,ink,14);
    cyl(0,.46,0,.364,.22,cream,14);slat(.1,.909,0,.12,.023,.45,dark);shadow(0,.009,0,1.12,1.12);
  }));
  bake();
  function update(t,w){
    clerkHead.rotation.y=.16*sin(t*1.35);
    clerkHead.rotation.x=.042*cos(2.1*t);
    const events=w?.Street||{},age=k=>events[k]?max(0,t-events[k].Start*.01):0;
    const a=age('wheel')*TAU/16;wheel.rotation.z=a;for(const g of cabins)g.rotation.z=-a;
    train.position.x=sin(age('train')*TAU/9)*1.03;
    light.visible=!!events.beacon;light.rotation.y=age('beacon')*1.9;
    const f=age('cinema')*TAU/12;filmMoon.position.x=-30+2.7*sin(f);filmMoon.position.y=5.81-.84*cos(f);
    ship.position.x=-30-4.32*cos(f);ship.position.y=6.12+.95*sin(f*2);
    jets.forEach((g,i)=>{g.visible=!!events.fountain;g.scale.y=.73+.55*sin(i*.79+age('fountain')*5)});
    barrels.forEach((g,i)=>{const b=w?.Props[i],[x,z]=district.pucks[i];g.position.x+=((b?.X??x)-g.position.x)*.48;g.position.z+=((b?.Z??z)-g.position.z)*.48;g.rotation.y=b?.Angle||0;});
  }
  return {update,actions};
})();
