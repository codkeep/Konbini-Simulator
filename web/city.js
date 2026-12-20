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
    if(k===7||k===9)continue;
    const pad=district.helipads.some(([hx,hz])=>hx===x&&hz===z);
    site(x,0,z,0,()=>{shadow(0,.008,0,w*1.41,d*1.51,.88);facade(w,d,h,k,pad)});
  }
  for(const [x,z] of district.groves)site(x,0,z,0,()=>{
    cyl(0,1.37,0,.32,2.74,'#765141',8,.16);shadow(0,.01,0,3.8,3.8);
    const pink=rnd()<.43;
    for(let j=0;j<7;j++)oval(.72*cos(j*2.4),2.57+j*.274,.71*sin(j*2.4),1.19,1.04,1.09,pink?pick(['#d27092','#ef96ac','#ffa7be']):pick(['#387258','#308375','#5d995c']),0,stone);
    cyl(0,.45,0,.36,.13,gold,10);
  });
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
  const barrels=district.pucks.map(([x,z],i)=>make(x,0,z,()=>{
    cyl(0,.45,0,.36,.9,i<9?'#e55830':'#27adc0',14,.34,0,true);
    for(const y of [.1,.78])cyl(0,y,0,.366,.084,ink,14);
    cyl(0,.46,0,.364,.22,cream,14);slat(.1,.909,0,.12,.023,.45,dark);shadow(0,.009,0,1.12,1.12);
  }));
  bake();
  function update(t,w){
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
