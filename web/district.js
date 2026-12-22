const neighborhood=(()=>{
  const wood='#884737',cedar='#be7845',tileBlue='#445e82',plum='#56334d',pink='!ff64ab',lime='!6dffdb';
  const colors=['#ff6e85','#ffd051','#81eed8','#a888ff','#72baff','#fff4da'];
  const movers={},fish=[],blooms=[];
  function moving(id,x,y,z,paint){
    const part=group(island,x,y,z);parts(part,paint);movers[id]=part;return part;
  }
  function sign(x,y,z,w,h,text,bg,fg){
    box(x,y,z,w+.09,h+.09,.095,ink);
    card(x,y,z+.054,w,h,label(text,bg,fg,Math.round(160*w/h),160,123));
  }
  function lantern(x,y,z,r=.18,c='!ff8149'){
    cyl(x,y,z,r*.61,r*2.91,ink,12);
    oval(x,y,z,r,r*1.32,r,c);
    for(let j=-2;j<=2;j++)cyl(x,y+j*r*.42,z,r*(1.01-.055*j*j),.013,'#a8422a',12);
    glow(x,y,z+r,r*6,r*7,'#ff8733',.27);
  }
  const stoneTex=tex(768,768,(p,w,h)=>{
    rect(p,0,0,w,h,'#49546c');
    for(let j=0;j<10;j++)for(let k=-1;k<10;k++){
      const x=(k+(j%2)*.5)*76.8,y=j*76.8;
      rect(p,x+1,y+1,75,75,pick(['#8c94a9','#9097aa','#8192a8','#8694ae']),3);
      rect(p,x+2,y+2,73,1.3,'#bdbec6');
    }
    for(let j=0;j<2100;j++)disc(p,rnd(0,w),rnd(0,h),rnd(1,9),'#dbeaff10',rnd(1,4));
  });
  stoneTex.wrapS=stoneTex.wrapT=T.RepeatWrapping;
  function plaza(x0,x1,z0,z1){
    const w=x1-x0,d=z1-z0;
    box((x0+x1)/2,.066,(z0+z1)/2,w,.132,d,'#7888a0');
    const slab=plane.clone(),uv=slab.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/5,uv.getY(i)*d/5);
    emit(slab,(x0+x1)/2,H,(z0+z1)/2,w,d,1,'#ffffff',[-PI/2,0,0],false,enamel(stoneTex));
  }
  plaza(-14,14,-14,north);plaza(-14,2.85,south,14);plaza(6.85,14,south,14);
  plaza(-14,west,north,south);plaza(east,14,north,south);
  for(const z of [north-.096,south+.096])for(let j=0;j<23;j++){const x=west+(j+.5)*.817;if(z<0||x<2.6||x>7.1)slat(x,.08,z,.81,.16,.19,silver);}
  for(const x of [west-.096,east+.096])for(let j=0;j<22;j++)slat(x,.08,north+(j+.5)*.805,.19,.16,.799,silver);
  function windowPane(x,y,z,w,h,c='!ffca81',n=5){
    box(x,y,z,w,h,.06,ink);slat(x,y,z+.043,w-.12,h-.105,.027,c);
    for(let i=1;i<n;i++)slat(x-w/2+i*w/n,y,z+.071,.047,h,.038,dark);
    for(const dy of [-.37,.28])slat(x,y+h*dy,z+.075,w,.044,.049,dark);
    slat(x,y-h*.5,z+.05,w+.09,.086,.22,wood);
  }
  function gable(y,w,d,h,color=tileBlue){
    const len=Math.hypot(w/2,h);
    for(const k of [-1,1]){
      const a=-k*Math.atan2(h,w/2);
      site(k*w/4,y+h/2,0,[0,0,a],()=>{
        box(0,0,0,len,.17,d,color);
        for(let j=0;j<len;j+=.22)slat(j-len/2,.102,0,.061,.064,d+.028,'#6883a0');
        for(const s of [-1,1])slat(0,-.03,s*(d/2+.02),len,.16,.07,ink);
      });
    }
    bar([0,y+h+.08,-d/2],[0,y+h+.08,d/2],.145,dark,12);
    for(let i=0;i<10;i++)slat(0,y+h*i/10,0,(w-.48)*(1-i/10),h/10+.04,d-.48,wood);
  }
  function shop(id,height,wall,paint){
    const [x,z,w,d]=district.places[id],side=id==='coffee'||id==='house';
    const width=side?d:w,depth=side?w:d;
    parts(group(island),()=>site(x,H,z,side?PI/2:0,()=>{
      shadow(0,.001,0,width*1.22,depth*1.34,.8);
      box(0,height/2,0,width,height,depth,wall);
      for(const k of [-1,1]){
        slat(0,.17,k*depth*.5,width+.04,.34,.08,dark);
        for(const j of [-1,1])box(k*(width/2-.065),height/2,j*(depth/2-.026),.16,height,.145,wood);
        site(k*width/2,0,0,k*PI/2,()=>windowPane(0,height*.59,.01,depth*.65,.89,'#65839d',3));
      }
      site(0,0,depth/2,0,()=>paint(width,depth));
    }));
  }
  shop('bath',3.34,'#ced3c4',(w,d)=>{
    site(0,3.31,-d/2,0,()=>gable(0,w+.54,d+.43,1.41));
    cyl(-2.12,4.93,-2.13,.33,3.84,'#ab927e',18,.253,0,true);
    for(const y of [4.39,5.45,6.54,6.83])cyl(-2.12,y,-2.13,.321,.113,ink);
    for(const s of [-1,1])windowPane(s*2,1.51,0,1.62,1.63,'!ffdb92');
    box(0,1.24,.01,2.17,2.47,.15,wood);
    for(let i=-1;i<=1;i++){
      box(i*.61,1,.104,.598,1.93,.04,'#416295');
      card(i*.61,1.51,.128,.59,.662,label(['♨','ゆ','♨'][i+1],'#284d87',milk,196,214,164));
    }
    box(0,2.48,.26,w+.14,.12,.73,dark,[.15,0,0]);
    sign(0,2.98,.17,3.2,.59,'富 士 の 湯','#213c63','#ffe2aa');
    for(const s of [-1,1])lantern(s*1.22,2.05,.48,.208,'!ffb655');
  });
  shop('ramen',3.42,'#713637',(w,d)=>{
    site(0,3.38,-d/2,0,()=>gable(0,w+.43,d+.43,.81,dark));
    windowPane(0,1.41,.01,5.23,1.78,'!ffb95f',9);
    box(0,.453,.205,4.87,.88,.47,wood);
    for(let j=-11;j<=11;j++)slat(j*.208,.46,.445,.176,.81,.038,cedar);
    box(0,.944,.29,4.96,.104,.715,'#ecaa61');
    for(let j=-2;j<=2;j++){
      cyl(j*.872,1.083,.374,.097,.157,pale,16,.186);
      cyl(j*.872,1.166,.374,.173,.014,'#ff9932');
      for(let k of [0,.032])bar([j*.872+.04+k,1.142,.365],[j*.872+.143+k,1.384,.271],.009,cedar);
      cyl(j*.872+.29,1.09,.303,.044,.188,red,10);
      slat(j*.91,2.218,.44,.89,.535,.027,'#b83937');
    }
    box(0,2.548,.32,w+.12,.13,.86,ink,[.16,0,0]);
    sign(0,2.994,.09,4.96,.706,'夜 鳴 き そ ば','#ffde9a','#92212a');
    for(let i=-3;i<=3;i++)lantern(i*.786,2.21,.684,.159);
    glow(0,1.55,.32,5.1,2.75,'#ff8537',.24);
  });
  shop('coffee',5.48,'#cd8a6d',(w,d)=>{
    box(0,5.52,-d/2,w+.26,.23,d+.18,dark);
    for(const s of [-1,1]){
      windowPane(1.45*s,4.18,.03,2.31,1.53,s>0?'!ffcb91':'#48638b');
      windowPane(1.45*s,1.31,.04,2.56,2.21,'!f9b980',4);
      for(let j=-2;j<=2;j++)slat(1.45*s+j*.44,3.693,.39,.04,.73,.04,dark);
      box(1.45*s,4.088,.39,2.26,.05,.056,ink);
    }
    box(0,3.33,.23,w+.15,.126,.58,dark);
    for(let i=-7;i<=7;i++){
      const c=i%2?'#32a393':'#ffebbd';
      slat(i*.4,2.582,.47,.399,.093,.964,c,[.32,0,0]);
      slat(i*.4,2.34,.907,.395,.222,.06,c);
    }
    sign(0,3.047,.09,4.45,.467,'喫茶  ◇  VINYL MOON','#15535d','#ffe2aa');
    glow(0,1.65,.33,5.4,2.08,'#ffc784',.26);
  });
  shop('house',4.73,'#a7a2a2',(w,d)=>{
    site(0,4.73,-d/2,0,()=>gable(0,w+.42,d+.31,1.03));
    for(const k of [-1,1])windowPane(k*1.05,3.63,.025,1.76,1.29,k>0?'#41547a':'!ffbf74');
    windowPane(-.72,1.27,.03,2.65,1.36,'#43627a');
    box(1.33,1.08,.024,1.25,2.16,.1,wood);slat(1.04,1,.101,.052,.39,.066,gold);
    box(0,2.436,.165,w+.17,.157,.545,ink);lantern(.59,1.99,.261,.12);
  });
  const vinyl=moving('record',-11.305,1.333,.27,()=>{
    cyl(0,0,0,.303,.027,ink,32,.303,[0,0,PI/2]);
    cyl(.02,0,0,.109,.029,pink,22,.109,[0,0,PI/2]);
    for(let r of [.135,.217,.26])ring(.018,0,0,r,.005,steel,[0,PI/2,0]);
    slat(.02,.204,0,.02,.104,.042,cream);
  });
  site(-11.55,H,.27,PI/2,()=>{
    box(0,.779,-.035,.98,1.524,.534,plum);
    for(let j=-3;j<=3;j++)slat(j*.1,.38,.247,.038,.57,.04,'#e2a854');
    for(let s of [-1,1])bar([s*.432,.098,.283],[s*.432,1.18,.283],.048,lime);
    ring(0,1.18,.283,.43,.047,lime,0,30,PI);slat(0,.773,.264,.86,.064,.07,gold);
  });
  bake();
  const marquee=tex(1024,216,(p,w,h)=>{
    rect(p,0,0,w,h,'#311f57');
    for(let i=0;i<16;i++)for(let j=0;j<2;j++)disc(p,33+i*64,14+188*j,7,i%2?'#ff6fb9':'#7affff');
    say(p,'星 空  ARCADE',w/2,119,104,'#cb3a95',737);
    say(p,'星 空  ARCADE',w/2,112,104,'#ffedbc',737);
    for(const x of [78,946]){star(p,x,111,48,'#69f6fc');star(p,x+31,72,14,'#ffdd79')}
  });
  shop('arcade',4.4,'#44488a',(w,d)=>{
    box(0,4.42,-d/2,w+.23,.17,d+.23,dark);
    for(const s of [-1,1]){
      slat(s*3.05,2.16,.081,.084,4.24,.077,lime);
      for(let j=0;j<4;j++)slat(s*(2.17+.237*j),3.78,.016,.135,.729,.05,j%2?pink:lime);
      windowPane(s*1.49,1.38,.016,2.92,2.54,'#76468b',4);
    }
    box(0,3.71,.08,3.85,.84,.11,ink);card(0,3.71,.146,3.82,.81,marquee);
    for(let j=0;j<3;j++)slat(0,2.77+j*.126,.24,w+.06,.088,.52,j==1?lime:pink);
    glow(0,2.68,.78,6.2,2.07,'#ff409b',.41);
    for(let j=0;j<3;j++){
      const x=-2.48+j*.451;
      box(x,.773,.34,.448,1.55,.62,plum);
      slat(x,1.348,.661,.41,.353,.031,['!fb8bcb',lime,gold][j]);
      slat(x,.988,.708,.437,.153,.21,steel);
      oval(x-.095,1.118,.734,.045,.054,.045,red);
    }
  });
  function bunny(x,y,z,c){
    oval(x,y,z,.139,.126,.116,c);
    for(const s of [-1,1]){
      oval(x+s*.058,y+.13,z,.042,.113,.045,c,[0,0,-s*.16]);
      oval(x+s*.047,y+.017,z+.107,.014,.019,.011,ink);
      oval(x+s*.076,y-.016,z+.095,.023,.012,.012,'!ff8c86');
    }
  }
  site(5.15,H,-10.41,0,()=>{
    box(0,.42,0,1.6,.848,.9,'#eb6197');box(0,1.488,-.404,1.57,1.28,.066,'#69519f');
    for(const x of [-.739,.739])for(const z of [-.415,.415])slat(x,1.5,z,.072,1.42,.069,cream);
    box(0,2.174,0,1.61,.248,.934,pink);card(0,2.177,.472,1.52,.222,label('★ LUCKY BUNNY ★','#b62672',milk,616,96,65));
    for(let i=0;i<9;i++)bunny((i%5-2)*.29,.95+(i>=5?.11:0),i<5?.035:-.173,colors[i%6]);
    slat(0,.797,.413,1.54,.105,.358,lime);
    box(-.234,.373,.462,.838,.377,.041,ink);
    cyl(.34,.891,.54,.062,.103,gold);oval(-.387,.937,.52,.074,.092,.074,red);
    emit(plane,0,1.504,.441,1.368,1.205,1,'!aaffff',0,false,enamel(null,.08));
  });
  const claw=moving('claw',5.15,1.936,-10.18,()=>{
    bar([0,0,0],[0,.349,0],.028,ink);cyl(0,0,0,.108,.121,lime);
    for(const s of [-1,1])arc([[s*.08,-.039,0],[s*.16,-.18,0],[s*.108,-.281,0]],.019,silver,8);
  });
  const prize=moving('bunny',5.15,1.128,-10.18,()=>bunny(0,0,0,'!ffd55c'));
  site(7.28,H,-10.512,0,()=>{
    for(let k=-1;k<=1;k++){
      const c=['#f45561','#64cdeb','#f6ad42'][k+1],x=k*.574;
      box(x,.435,0,.54,.86,.648,c);box(x,1.191,-.266,.52,.666,.082,pale);
      box(x,1.542,0,.56,.151,.633,c);slat(x,.234,.33,.362,.165,.036,ink);
      for(let j=0;j<14;j++)oval(x+rnd(-.164,.164),.92+j*.037,rnd(-.079,.193),.085,.085,.085,colors[j%6]);
      cyl(x,.578,.354,.135,.062,pale,20,.135,[PI/2,0,0]);slat(x,.578,.397,.152,.057,.04,ink);
      emit(cube,x,1.161,0,.506,.609,.584,'!a6e9ff',0,false,enamel(null,.18));
    }
  });
  const egg=moving('capsule',7.28,.43,-10.07,()=>{
    oval(0,0,0,.121,.126,.121,cream);cyl(0,0,0,.128,.024,pink);
  });
  egg.visible=false;
  bake();
  shop('shrine',2.88,'#b24331',(w,d)=>{
    site(0,2.86,-d/2,0,()=>gable(0,4.45,d+.97,1.38,'#355475'));
    for(let i=-6;i<=6;i++)slat(i*.231,1.37,.06,.177,2.47,.13,i%2?wood:'#623337');
    for(const k of [-1,1]){
      box(1.52*k,1.39,.124,.176,2.78,.27,'#e35532');
      lantern(1.21*k,1.82,.315,.204,'!ffb546');
    }
    sign(0,2.56,.169,1.43,.422,'月 見 社','#331f38','#ffd592');
    box(0,.411,.283,1.87,.806,.68,wood);
    for(let i=-5;i<=5;i++)slat(i*.159,.837,.323,.096,.052,.606,cedar);
    for(const y of [.135,.691])slat(0,y,.64,1.935,.09,.064,gold);
    card(0,.407,.634,.799,.309,label('奉 納','#793c33',milk));
  });
  const chime=moving('wish',11.25,2.465,-4.98,()=>{
    oval(0,-.11,0,.201,.195,.201,gold);
    for(let i=0;i<14;i++)cyl(0,-.309-.062*i,0,.048,.065,i%2?cream:red,10);
    cyl(0,-1.246,0,.117,.242,cedar,12,.044);
  });
  site(11.25,H,-1.8,0,()=>{
    for(let k of [-1,1]){
      cyl(k*1.47,1.799,0,.153,3.57,'#f64826',14,.13);
      cyl(k*1.47,.227,0,.218,.454,ink);cyl(k*1.47,.48,0,.176,.06,gold);
    }
    box(0,2.83,0,3.92,.186,.187,'#ff542d');box(0,3.43,0,4.38,.241,.349,'#ef3c22');
    for(let i=-4;i<=4;i++)slat(i*.493,3.62+.011*i*i,0,.501,.156,.484,ink,[0,0,i*.044]);
    box(0,3.139,.151,.452,.66,.085,'#986537');card(0,3.137,.198,.382,.51,label('月',ink,'#ffcf76',150,196,131));
    arc([[-1.46,2.71,0],[0,2.47,0],[1.46,2.71,0]],.031,'#e4be7c');
    for(let j=-2;j<=2;j++)slat(j*.427,2.37+j*j*.019,.011,.104,.236,.027,pale,[0,0,.206]);
  });
  site(11.48,H,3.55,0,()=>{
    box(0,.045,0,3.28,.085,4.86,'#33677c');
    tile(0,.104,0,3.15,4.72,tex(512,768,(p,w,h)=>{
      rect(p,0,0,w,h,grad(p,0,h,['#17536c','#358698','#294f73']));
      for(let i=0;i<600;i++)disc(p,rnd(0,w),rnd(0,h),rnd(3,32),pick(['#7bfff32a','#194c7345']),rnd(1,4));
    }));
    for(let s of [-1,1]){
      for(let i=-4;i<=4;i++)box(1.572*s,.128,i*.537,.192,.253,.53,steel);
      for(let i=-2;i<=2;i++)box(i*.579,.124,2.327*s,.568,.245,.216,steel);
    }
    for(let j=0;j<21;j++){
      const x=rnd(-1.197,1.194),z=(j%2?1:-1)*rnd(1.58,2.12);
      cyl(x,.126,z,.138,.018,'#3b9465',10);if(j%3===0)oval(x,.185,z,.085,.063,.086,'!ffa6b0',0,stone);
    }
    box(-1.765,.37,0,.39,.736,.739,wood);box(-1.765,.781,0,.457,.112,.772,'#e6822c');
    card(-1.969,.574,0,.65,.309,label('鯉の餌','#1c5969',milk),-PI/2);
  });
  for(let i=0;i<8;i++)fish.push(moving('koi'+i,0,.293,0,()=>{
    oval(0,0,0,.089,.062,.244,i%3?'!ffddab':'!ffc044');oval(0,.037,.049,.085,.041,.102,'!fc4e28');
    oval(0,0,-.233,.112,.028,.106,'#ff8f48',0,bud);
  }));
  bake();
  const court=tex(1024,640,(p,w,h)=>{
    rect(p,0,0,w,h,'#2c707f');rect(p,325,224,374,416,'#b26146');
    p.strokeStyle='#f9e9c4';p.lineWidth=7;p.strokeRect(16,16,992,608);p.strokeRect(325,224,374,400);
    for(const [z,r] of [[224,131],[526,413]]){p.beginPath();p.arc(512,z,r,0,TAU);p.stroke()}
    disc(p,512,115,56,'#ffb047');say(p,'3',512,120,79,'#2c4258');
  });
  tile(-8.25,.156,11.3,8.55,5.23,court,0,1,'#ffffff');
  for(const [x,z,len,a] of [[-8.25,13.78,8.72,0],[-12.56,11.14,5.28,PI/2],[-3.94,11.14,5.28,PI/2]])site(x,H,z,a,()=>{
    for(let j=0;j<=8;j++)cyl((j/8-.5)*len,.677,0,.032,1.355,'#27717a',8);
    for(let j=0;j<7;j++)slat(0,j*.187+.18,0,len,.015,.022,j===6?tea:steel);
    for(let j=0;j<len/.18;j++)slat(.18*j-len/2,.677,0,.013,1.22,.016,steel);
  });
  site(-8.25,0,13.42,PI,()=>{
    box(0,.682,0,.382,1.121,.38,'#215986');cyl(0,1.72,0,.078,2.93,steel);
    box(0,2.91,.17,1.768,1.081,.092,ink);slat(0,2.91,.226,1.697,1.005,.032,pale);
    for(const s of [-1,1]){slat(.36*s,2.795,.251,.04,.52,.017,red);slat(0,2.795+s*.237,.251,.72,.043,.017,red)}
    ring(0,2.57,.561,.294,.029,'!ff712a',[PI/2,0,0]);
    for(let i=0;i<12;i++)for(let k of [-1,1]){
      const a=i*PI/6,b=a+k*.62;
      bar([.288*cos(a),2.55,.561+.288*sin(a)],[.199*cos(b),2.17,.561+.199*sin(b)],.008,pale,5);
    }
  });
  const ball=moving('hoop',-8.25,.354,9.62,()=>{
    oval(0,0,0,.173,.173,.173,'#ff8c32');
    for(const a of [0,PI/2])ring(0,0,0,.173,.008,ink,[0,a,0],21);
    ring(0,0,0,.173,.008,ink,[PI/2,0,0],21);
  });
  for(const [x,z,a] of [[-1.48,12.96,PI],[8.45,12.96,PI],[-11.54,5.56,PI/2],[11.45,10.57,PI]])site(x,H,z,a,()=>{
    shadow(0,.001,0,3,1.23);
    for(const s of [-1,1]){box(s*.91,.213,0,.104,.406,.432,ink);box(s*.91,.684,-.221,.071,.635,.073,ink)}
    for(let j=0;j<4;j++)box(0,.442,j*.14-.221,2.25,.069,.128,cedar);
    for(let j=0;j<3;j++)box(0,.699+j*.137,-.186,2.25,.113,.056,cedar);
  });
  for(const [x,z,r] of district.trees)parts(group(island),()=>site(x,H,z,0,()=>{
    const sakura=z>8||x>8&&z<0||z< -9&&x<0;
    shadow(0,.002,0,r*2.8,r*2.61,.83);cyl(0,.108,0,r*.56,.212,steel,12);
    cyl(0,.218,0,.534*r,.024,'#304c50',12);
    cyl(0,1.26*r,0,.166*r,2.51*r,wood,9,.088*r);
    for(let j=0;j<8;j++){
      const a=j*2.4,rad=r*(j<6?.733:.294),dx=cos(a)*rad,dz=sin(a)*rad,y=(j<6?2.68:3.3)*r+rnd(-.23,.23);
      bar([0,1.32*r,0],[dx,y,dz],.084*r,wood,7,.041*r);
      oval(dx,y,dz,.842*r,.743*r,.795*r,sakura?pick(['#ef88a5','#ffaabb','#e56c99','#f9b6ce']):pick(['#23857a','#2e7769','#518764']),[a,a,0],stone);
      for(let k=0;k<5;k++)oval(dx+rnd(-.62,.62)*r,y+.386*r,dz+rnd(-.62,.62)*r,.393*r,.336*r,.387*r,sakura?pick(['#ffd3d2','#ffadcc','#ff88ab']):'#79af69',a,bud);
    }
    for(let j=0;j<18;j++)oval(r*rnd(-1,1),.014,r*rnd(-1,1),.056,.013,.032,sakura?'#ffd7db':'#82b46e',rnd(0,6),bud);
  }));
  for(const [x,z] of district.lanterns)site(x,H,z,0,()=>{
    cyl(0,.146,0,.154,.292,dark);cyl(0,1.09,0,.057,2.162,ink);
    box(0,2.255,0,.337,.461,.337,'!ffda92');cyl(0,2.545,0,.409,.159,ink,4,.072,PI/4);
    for(const k of [-1,1])for(const s of [-1,1])slat(k*.158,2.254,s*.158,.027,.468,.027,wood);
    glow(0,2.26,.01,1.95,2.11,'#ffac53',.38);
  });
  for(const [x,z] of [[-1.48,12.96],[8.45,12.96]])cyl(x,1.966,z,.038,3.79,ink);
  arc([[-1.48,3.8,12.96],[3.48,3.36,12.96],[8.45,3.8,12.96]],.017,ink);
  for(let j=-7;j<=7;j++)lantern(3.48+j*.643,3.126+.009*j*j,12.96,.146,j%2?'!ff805c':'!ffe796');
  site(1.65,H,11.85,0,()=>{
    box(0,.186,0,.686,.367,.686,'#a52e4e');
    for(const a of [0,PI/2,PI,-PI/2])site(0,0,0,a,()=>card(0,.194,.349,.569,.251,label('花 火','#c93a43','#ffef86')));
    for(let j=-1;j<=1;j++)cyl(j*.184,.403,0,.077,.326,j?gold:tea);
  });
  for(let j=0;j<3;j++){
    const b=moving('bloom'+j,0,0,0,()=>{
      for(let i=0;i<62;i++){
        const a=i*2.4,up=2*i/61-1,h=sqrt(1-up*up),r=rnd(.65,1);
        const ray=v(h*cos(a),up,h*sin(a));
        bar(ray.clone().multiplyScalar(r*.81),ray.clone().multiplyScalar(r),.014,i%4?['!ff7cad',lime,gold][j]:cream,5,.023);
      }
    });b.visible=false;blooms.push(b);
  }
  bake();
  const aim=t=>sin(t*PI/1.2);
  let clock=0,events={},mine=0,shotView=null;
  // Short, player-local cutaways: don't change the heading used for movement.
  const views={
    train:[[0,6,-15],[0,3.6,-26],52],wheel:[[19,6,-26],[31,8,-36],64],
    cinema:[[-30,4,7],[-30,4,-1],56],beacon:[[10,6,69],[0,6,55],50],
    fountain:[[23,4,11],[31,2,2],49],pins:[[-31,7,42],[-31,0,34],52],
    hoop:[[-5.62,3.47,5.38],[-8.25,1.78,11.23],47],
    claw:[[2.84,2.39,-7.62],[5.19,1.42,-10.11],46],
    fireworks:[[1.65,3.77,21.44],[1.65,3.56,11.7],52],
    feed:[[6.25,5.46,5.02],[10.76,.45,3.56],53],
    record:[[-8.03,2.28,2.07],[-11.19,1.16,.19],43]
  };
  function focus(cam,target){
    if(!shotView)return;
    const [pos,look,fov]=views[shotView];
    cam.position.set(...pos);target.set(...look);
    cam.fov=fov+clamp(1-cam.aspect,0,.7)*(shotView==='fireworks'?48:31);
  }
  function update(t,w,id){
    const prev=events;
    clock=t;events=w?.Street||{};mine=id;
    city.update(t,w);
    if(!events[shotView]||keys.size||contact.size||touchHUD.stick||overview)shotView=null;
    if(!keys.size&&!contact.size&&!touchHUD.stick&&!overview){
      for(const [key,e] of Object.entries(events))if(views[key]&&e.ID===mine&&prev[key]?.Start!==e.Start)shotView=key;
    }
    const age=key=>events[key]?t-events[key].Start*.01:0;
    vinyl.rotation.x=events.record?age('record')*6:0;
    const bell=age('wish');chime.rotation.x=-.18*(1-cos(bell*10))*Math.exp(-bell);
    const grab=events.claw,g=age('claw');
    const lift=clamp(min((g-.21)*2.4,(1.28-g)*1.9),0,1);
    const slide=clamp((g-1.28)*2.6,0,1);
    claw.position.set(5.15+(grab?grab.Aim:aim(t))*.512*(1-slide)-.24*slide,1.936-lift*.46,-10.18);
    prize.position.set(5.15,1.128,-10.18);
    if(grab?.Pick&&g>.74){
      prize.position.copy(claw.position);prize.position.y-=.348+clamp((g-1.68)*3,0,1)*1.084;
      if(g>1.68)prize.position.z=-9.805;
    }
    egg.visible=!!events.capsule;
    if(egg.visible){egg.position.y=.44+.38*abs(sin(age('capsule')*8))*Math.exp(-age('capsule')*2);egg.rotation.z=age('capsule')*8}
    const shot=events.hoop;
    if(shot){
      const a=age('hoop'),u=min(1,a/.95),v=clamp((a-.95)/1.15,0,1);
      const x=-8.25+(shot.Pick?0:shot.Aim*1.42);
      ball.position.set(shot.X+(x-shot.X)*u+(-8.25-x)*v,1.487+1.09*u+6.32*u*(1-u)-2.22*min(1,v*2)**2+.653*abs(sin(max(0,v-.5)*PI*4))*(1-v),shot.Z+(12.86-shot.Z)*u-3.24*v);
      ball.rotation.x=a*6;
    }else ball.position.set(-8.25,.354,9.62);
    const f=age('feed'),lure=clamp(min(f*1.29,(4.8-f)*.89),0,1);
    for(const [i,koi] of fish.entries()){
      const a=t*.61+i*PI/4,s=1-lure*.61;
      koi.position.set(11.48-.741*lure+s*cos(a)*1.044,.292+.018*cos(7*t+i),3.55+s*sin(a)*(1.48+.31*sin(i)));
      koi.rotation.y=-a-.149*sin(11*t+i);
    }
    blooms.forEach((burst,j)=>{
      const a=age('fireworks')-j*1.3;
      burst.visible=!!events.fireworks&&a>=0&&a<2.59;
      if(!burst.visible)return;
      const k=min(1,a/.88),q=max(0,(a-.88)/1.71),r=.056+2.13*(1-(1-q)**3);
      burst.position.set(1.65+[0,2.28,-2.09][j]*k,.74+(4.3+j*.38)*k-2.383*q*q,11.85-k*.36);
      burst.scale.set(r,a<.88?.315:r,r);burst.rotation.y=q*.65;
      if(q>.65)burst.scale.multiplyScalar((1-q)/.35);
    });
  }
  function describe(id){
    const e=events[id],busy=!!e,me=mine===e?.ID,pick=e?.Pick;
    if(city.actions[id]){const [name,detail,verb,active]=city.actions[id];return [name,busy?active:detail,verb,busy];}
    const toys=['樱花猫','月亮兔','薄荷鲸','葡萄熊','雨滴鸟','牛奶狐'];
    const mineCount=(p.toys||0).toString(2).split('1').length-1;
    const special=busy?(me?'你':'有人')+(pick?'成功了！':'差一点！'):'';
    switch(id){
      case 'claw':return ['星空抓娃娃机 · '+(p.prizes||0)+' 只',busy?(clock-e.Start/100<1.5?'机械爪移动中':special):'对准中央的金色兔子','抓取',busy];
      case 'hoop':return ['月见球场 · 命中 '+(p.baskets||0)+' 次',busy?(clock-e.Start/100<.95?'篮球飞向篮筐':special):'瞄准绿色区域','投篮',busy];
      case 'capsule':return ['动物扭蛋 · '+mineCount+'/6',busy?(me?'你抽到了':'刚刚掉出')+toys[pick]:'雨夜限定系列','扭蛋',busy];
      case 'ramen':return ['夜鸣拉面',p.meal>clock?'脚步轻快 · 剩余 '+Math.ceil(p.meal-clock)+' 秒':'热汤面 · 步行加速 30 秒','吃面',busy];
      case 'record':return ['月见唱片机',busy?'播放中 · '+['晚风','潮汐','街灯','细雨','夏夜','晴空'][pick]:'一张旧唱片','播放',busy];
      case 'wish':return ['月见神社',busy?['大吉 · 雨过天晴','吉 · 远方来信','中吉 · 灯火可亲','小吉 · 邂逅新友','吉 · 好运常伴','大吉 · 旅途顺遂'][pick]:'檐下挂着一枚铜铃','摇铃',busy];
      case 'feed':return ['锦鲤池',busy?'锦鲤正在聚过来':'岸边有一盒鱼食','投喂',busy];
      case 'fireworks':return ['樱花广场',busy?'花火正在绽放':'三连发 · 雨夜花火','点燃',busy];
    }
  }
  return {update,describe,focus,cancel:()=>{shotView=null},get marker(){return aim(clock)},get tick(){return Math.floor(clock*100)}};
})();
