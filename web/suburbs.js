const suburbs=(()=>{
  const {lots}=district.line,homes=[],types=new Map(),petals=[];
  const colors=['#4388b0','#c45255','#3c6f93','#42817d','#59629a','#ac6655'];
  const plaster=['#eddfc6','#c6cada','#ffdbb8','#90a9c2','#eed1cd','#b2d8d7'];
  const trades=['汐 風 ベーカリー','さくら花店','日和書房','海猫写真館','ゆうなぎ食堂','坂の上珈琲'];
  const apricot='!ffcf7e',linen='#fff2d3',frame='#344663';
  const storefronts=trades.map((text,k)=>tex(768,512,g=>{
    rect(g,0,0,768,512,'#2a3951');rect(g,4,4,760,104,['#aa5037','#a8456a','#166d6f','#285992','#a8343b','#58473e'][k]);
    say(g,text,384,52,65,'#fff6d7');
    for(let j=0;j<6;j++){
      const x=j*127+8;
      rect(g,x,130,116,342,grad(g,130,342,['#f9cd84','#fff0b7','#d99364']));
      for(let y=227;y<465;y+=83){
        for(let i=0;i<6;i++){
          const h=rnd(16,57);rect(g,x+i*18+6,y-h,15,h,pick(['#8c4741','#456479','#eab951','#ba6548','#618970']),2);
          rect(g,x+i*18+7,y-h+5,13,7,'#fff7ce');
        }
        rect(g,x,y,116,12,'#655050');
      }
      rect(g,x,131,115,14,'#fffbe3');rect(g,x,138,117,19,'#e9985c53');
      poly(g,[[x,138],[x+61,138],[x+3,388]],'#ffffff35');
    }
    rect(g,299,114,170,398,'#25364f');rect(g,310,139,148,341,'#60535c');
    rect(g,317,149,134,251,'#ffce90');rect(g,323,251,122,59,'#fff9df');say(g,'OPEN',384,280,37,'#925642');
    rect(g,436,322,8,85,'#33466b');
  }));
  const condensers=tex(192,128,g=>{
    rect(g,0,0,192,128,'#bcc3cb');disc(g,69,64,52,'#425777');
    for(let r=11;r<54;r+=8){g.strokeStyle='#c1c4d3';g.lineWidth=3;g.beginPath();g.arc(69,64,r,0,TAU);g.stroke();}
    for(let j=0;j<9;j++)rect(g,130,21+j*10,49,5,'#52647e');
  });
  function foliage(x,y,z,size,pink){
    const palette=pink?['#fb9fbb','#ffc1ce','#eb82aa','#d46691']:['#44855b','#629945','#99b94b','#377467'];
    for(let j=0;j<11;j++){
      const a=j*2.37,r=j<8?.65:.24;
      oval(x+size*r*cos(a),y+size*(j*.071-.29),z+size*r*sin(a),size*.69,size*.61,size*.67,pick(palette),0,stone);
    }
  }
  function sapling(x,z,pink){
    cyl(x,1.16,z,.167,2.32,'#674c47',7,.087);
    for(let j=0;j<4;j++)bar([x,1.32,z],[x+.67*sin(j*1.58),2.51,z+.68*cos(j*1.58)],.072,'#805646',6,.039);
    foliage(x,2.84,z,1.24,pink);
    shadow(x,.023,z,3.66,3.07,.55);
  }
  function house(k,shop,detail){
    const key=[k,shop,detail].join(':');if(types.has(key))return types.get(key);
    const model=new T.Group(),tileColor=colors[k],wall=plaster[k],top=5.48+.23*(k%3),rise=1.62,span=3.61;
    parts(model,()=>{
      slat(0,top/2,0,7.85,top,6.15,wall);slat(0,.225,0,7.93,.45,6.21,'#818996');
      slat(0,2.97,0,8.07,.17,6.28,'#efeee6');
      const incline=Math.atan2(rise,span);
      for(const s of [-1,1]){
        slat(0,top+rise*.5,s*span*.5,8.62,.19,Math.hypot(rise,span)+.12,tileColor,[s*incline,0,0]);
        slat(0,top-.061,s*span,8.65,.154,.2,frame);
        if(detail)for(let j=-9;j<=9;j++)slat(j*.441,top+rise*.5+.103,s*span*.5,.052,.05,3.98,tileColor,[s*incline,0,0]);
        const tri=new T.Shape();tri.moveTo(-span,0);tri.lineTo(span,0);tri.lineTo(0,rise);tri.closePath();
        emit(new T.ShapeGeometry(tri),s*3.92,top,0,1,1,1,wall,s*PI/2);
      }
      slat(0,top+rise,0,8.76,.223,.325,tileColor);
      for(let j=0;j<4;j++)site(0,0,0,j*PI/2,()=>{
        const front=j===0,edge=j%2?3.95:3.091;
        for(const x of [-1.81,1.81])for(const y of [1.57,4.29]){
          if(front&&y<2)continue;
          const w=j%2?1.39:2.46,lit=(j*2+(x>0?2:1)+k+(y>2?1:0))%4;
          slat(x,y,edge,w+.17,1.57,.127,frame);
          slat(x,y,edge+.083,w,1.39,.044,lit===0?'#547097':lit===1?'!ffb985':'!ffe2ab');
          if(detail){
            slat(x,y,edge+.128,.054,1.398,.057,frame);slat(x,y+.442,edge+.114,w,.064,.072,frame);
            slat(x,y+.872,edge+.138,w+.42,.093,.413,tileColor);
            for(const side of [-1,1])slat(x+side*(w*.5-.136),y-.098,edge+.122,.251,1.154,.038,lit?'#d58676':'#607891');
          }
        }
      });
      if(shop){
        card(0,1.536,3.11,7.39,2.733,storefronts[k]);
        if(detail)for(let j=0;j<18;j++){
          const tone=j%2?linen:tileColor,x=(j-8.5)*.425;
          slat(x,2.374,3.489,.427,.086,.925,tone,[.28,0,0]);slat(x,2.143,3.911,.427,.202,.078,tone);
        }
      }else{
        slat(-1.88,1.473,3.094,2.86,1.52,.095,frame);slat(-1.88,1.473,3.157,2.67,1.38,.055,'!ffdc9d');
        slat(-1.88,1.473,3.2,.08,1.41,.062,frame);slat(1.49,1.228,3.105,1.41,2.412,.21,'#694437');
        slat(1.07,1.492,3.23,.212,1.41,.066,apricot);slat(1.59,2.64,3.566,3.623,.166,1.051,tileColor,[.095,0,0]);
        slat(1.54,.087,3.4,2.356,.176,.756,'#989aa4');
      }
      if(!detail)return;
      shadow(0,.006,0,13.11,11.42,.81);
      slat(0,3.26,3.52,6.79,.149,1.03,frame);slat(0,4.012,3.989,6.778,.066,.074,frame);
      for(let j=-12;j<=12;j++)slat(j*.277,3.657,3.989,.041,.717,.04,frame);
      for(let j=0;j<3;j++)slat(-2.6+j*.61,3.785,4.042,.557,.556,.063,[linen,'#72bfc9','#e59991'][(k+j)%3]);
      site(3.178,3.639,3.504,0,()=>{slat(0,0,0,.983,.649,.542,silver);card(0,0,.279,.958,.631,condensers);});
      for(let j=0;j<3;j++){
        const x=2.68+j*.44;cyl(x,.198,3.67,.133,.396,'#af6146',8,.19);
        oval(x,.46,3.67,.225,.237,.206,'#609962',0,stone);
        for(let h=0;h<3;h++)oval(x+.119*cos(h*2),.659,3.67+.127*sin(h*2),.069,.096,.083,pick(['#fb8b85','#ffce70','#f9b9e1']),0,bud);
      }
      if(shop){
        for(const side of [-1,1]){
          bar([side*3.47,2.42,3.15],[side*3.47,2.42,4.11],.04,ink,6);
          oval(side*3.47,2.01,4.06,.193,.329,.193,'!ff754e');
          for(const y of [1.725,2.292])cyl(side*3.47,y,4.06,.14,.088,ink,8);
        }
      }else{
        slat(-2.35,.399,4.42,3.54,.791,.245,'#bcb7a9');slat(-2.35,.82,4.42,3.63,.096,.292,frame);
        for(let i=0;i<7;i++)oval(-3.8+i*.49,1.022,4.27,.478,.409,.432,i%2?'#68944b':'#477455',0,stone);
        slat(-.312,.806,4.42,.39,1.61,.395,wall);slat(-.312,1.691,4.42,.346,.171,.346,apricot);
        slat(.023,1.07,4.421,.443,.278,.302,'#de4943');
      }
      if(k%2||shop)sapling(-3.57,4.039,k!==5);
      if(k===2||k===4){
        cyl(4.28,3.38,3.96,.119,6.76,'#777d8b',8,.097);
        slat(4.28,6.162,3.96,.136,.138,1.872,frame);cyl(4.28,5.59,4.31,.261,.718,steel,8);
        for(const z of [3.3,4.54])arc([[-3.76,5.28,z],[.42,5.46,z],[4.28,6.24,z]],.021,ink,9,4);
        bar([4.28,4.41,3.96],[4.28,4.956,5.24],.052,frame,6);slat(4.28,4.923,5.28,.26,.107,.692,apricot);
        cyl(4.28,1.38,4.39,.051,2.76,'#ea6b37',7);
        cyl(4.28,2.742,4.39,.354,.105,'#f57835',18,.354,[PI/2,0,0]);
        oval(4.28,2.742,4.45,.316,.316,.067,'#a3d3e8');
      }
    });bake();types.set(key,model);return model;
  }
  for(const [i,[x,z,yaw,kind]] of lots.entries()){
    const k=(i*5+Math.floor(i/5))%6,shop=kind===2;
    const root=group(island,x,0,z);root.rotation.y=yaw;
    const near=house(k,shop,true).clone(),far=house(k,shop,false).clone();root.add(near,far);near.visible=false;
    homes.push({root,near,far,x,z});
  }
  // Coastal water extends beyond the playable island, with a low breakwater
  // so the train windows keep an unobstructed line of sight to the horizon.
  const sea=new T.Mesh(plane,new T.ShaderMaterial({uniforms:{time:movie},
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;uniform float time;void main(){
      vec2 q=st*vec2(1200.,550.);
      float a=sin(q.y*3.1+.73*time+sin(q.x*.46))*.5+sin(q.y*7.2-time+sin(q.x*1.24))*.25;
      vec3 c=mix(vec3(.048,.25,.36),vec3(.24,.52,.62),st.y);
      c+=vec3(.32,.56,.57)*smoothstep(.55,.74,a)*(.5+.45*sin(q.x*.32+time));
      gl_FragColor=vec4(c,1.);}` }));
  sea.rotation.x=-PI/2;sea.position.set(0,-.189,472.99);sea.scale.set(1200,550,1);island.add(sea);
  for(let x=-195;x<=195;x+=6){
    slat(x,.283,197.4,5.97,.566,.492,'#94a4ad');slat(x,.922,197.41,6.02,.075,.084,steel);
    for(const j of [-2,0,2])cyl(x+j,.694,197.4,.042,.466,steel,6);
    if(x%18===3)cyl(x,1.041,197.4,.072,.152,apricot,7);
  }
  for(let j=0;j<12;j++)site(-200+j*38,0,228+rnd(5,67),rnd(-.75,.75),()=>{
    slat(0,.48,0,9.25,1.369,3.58,'#405b6e');slat(0,1.978,0,3.29,1.63,2.448,linen);
    slat(0,2.194,-1.277,2.869,.502,.135,apricot);cyl(0,3.623,0,.068,4.007,steel,6);
    oval(0,5.673,0,.172,.171,.172,'!ff654d',0,bud);
  });
  for(let i=0;i<42;i++){
    const a=-PI/2+i*PI/41,r=rnd(278,361);
    oval(sin(a)*r,-11,-cos(a)*r,rnd(51,89),rnd(44,95),rnd(41,73),pick(['#27505b','#264457','#304861']),0,stone);
  }
  // A small pool follows the cherry trees nearest to the viewer.
  for(let j=0;j<45;j++){
    const flake=new T.Mesh(plane,new T.MeshBasicMaterial({color:j%2?0xffc5d7:0xffaaca,side:T.DoubleSide}));
    flake.scale.set(.083,.041,1);flake.visible=false;island.add(flake);petals.push(flake);
  }
  bake();
  function update(t){
    let tree=null,dist=26;
    for(const {root,near,far,x,z} of homes){
      const d=Math.hypot(x-p.x,z-p.z);
      root.visible=overview||d<150;near.visible=!overview&&d<51;far.visible=!near.visible;
      if(d<dist&&near.children.length&&z< -70){dist=d;tree=root;}
    }
    for(const [j,flake] of petals.entries()){
      flake.visible=!!tree&&!overview;if(!flake.visible)continue;
      const phase=(t*.211+j*.137)%1;
      flake.position.set(-3.57+phase*6+sin(j*3.2+t)*1.61,4.3*(1-phase),4.04+cos(j*5.4+t)*1.34+phase*3);
      flake.position.applyQuaternion(tree.quaternion).add(tree.position);flake.rotation.set(j+t*2,t+j,j*3+t);
    }
  }
  return {update};
})();
