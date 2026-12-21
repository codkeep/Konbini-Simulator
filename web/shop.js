const beam='#42556b', trim='#96a9b4',wall='#d2ced0', tileC='#d7d5ca', teal='#087a86';
const npcX=-1.45,npcZ=-3.78;
const autoTex=label('◀  自動ドア  ▶','#1c7a83','#f5ffef',512,90,59), openTex=label('営業中','#db3f30','#fffbc3',220,85,62);
const coffeeTex=label('M O O N   C A F É','#733c37','#ffefa7',608,93,57);
const priceTex=label('お買得　¥128','#ffdb58','#ad2225',384,95,64);
const shopX=-1.6;
const entryX=-1.315,entryZ=.508;
const racks=[],checkout=group(island);
function shelf(x,z,width,n,rot=0,height=1.45,base=.18){
  const rack=group(island),dx=rot?.23:width*.5,dz=rot?width*.5:.23;
  const bounds=new T.Box3(v(x-dx-.124,base,z-dz-.124),v(x+dx+.124,base+height,z+dz+.124));
  racks.push({x,z,width,height,rot,rack,bounds,opacity:1});
  site(x,base,z,rot,()=>{
    const plinth=.13,cap=.05,bodyH=height-cap-plinth,bodyY=plinth+bodyH*.5,bodyW=width-.02;
    shadow(0,.025,0,width*1.48,.91,.51);
    box(0,.068,.011,width,.101,.435,'#946245');
    slat(0,plinth-.007,.01,bodyW,.014,.415,'#f8d598');
    parts(rack,()=>{
    // Butt the uprights against the underside of the cap. Only the cap owns the top face.
    box(0,bodyY,-.16,bodyW,bodyH,.08,'#ae7357');
    for(const k of [-1,1])slat(k*(bodyW*.5-.02),bodyY,.035,.04,bodyH,.31,'#f6deab');
    slat(0,height-cap*.5,.009,width,cap,.438,'#fff5cd');
    const sep=(height-.09)/n,qty=Math.floor(width/.139),dx=(width-.12)/qty;
    for(let j=0;j<n;j++){
      let y=.07+j*sep;
      if(j>0)slat(0,y,.052,bodyW-.08,.056,.344,'#ffefc0');
      slat(0,y+.003,.229,width,.032,.016,'#ffc556');
      let cl,second,ph;
      for(let k=0;k<qty;k++){
        if(k%3===0){cl=pick(stocks);second=pick(stocks);ph=rnd(.47,.76)*sep;}
        let px=-width*.5+.06+dx*(k+.5), py=y+.028+ph*.5;
        slat(px,py,.09,dx*.88,ph,.156,cl);
        slat(px,py+.017,.173,dx*.85,ph*.41,.012,second);
        slat(px,py+.026,.181,dx*.56,.014,.003,k%3===1?'#a63d30':'#fff1d4');
        slat(px,py-.005,.181,dx*.4,.009,.003,'#fff7ca');
        if(j%2===0)slat(px,py+ph*.47,.09,dx*.72,.014,.148,'#fff6cf');
        if(k%3===1)slat(px,y-.004,.236,.127,.04,.01,'!ffefb3');
      }
    }
    if(n>3)card(0,height*.71,.252,.44,.108,priceTex);
    });
  });
}
function interior(){
  box(-1.59,.168,-2.51,8.24,.054,5.58,'#eac28e');
  for(let i=0;i<8;i++)slat(-5+i,.198,-2.55,.018,.006,5.5,'#c3936e');
  for(let i=0;i<6;i++)slat(-1.59,.198,-4.9+i,8.22,.006,.018,'#c3936e');
  box(-1.6,1.61,-5.15,8.28,2.94,.2,wall);
  box(-5.65,1.61,-2.36,.18,2.94,5.66,wall);
  for(let j=0;j<4;j++){
    let x=-4.40+j*1.91;
    box(x,1.36,-4.71,1.85,2.34,.58,'#805147');
    card(x,1.30,-4.4,1.8,2.05,shoji);slat(x,2.42,-4.375,1.8,.146,.04,'!fff4bc');
    for(const k of [-1,0,1])slat(x+k*.904,1.303,-4.374,.038,2.14,.04,'#795549');
    for(const k of [-1,1])slat(x+k*.058,1.21,-4.337,.019,.44,.036,'#fcdeab');
  }
  for(let j=0;j<3;j++)card(-5.54,1.49,-3.9+j*1.45,1.415,2.4,shoji,PI/2);
  for(const z of [-2.97,-1.5]){
    shelf(-3.81,z,1.78,4,0,1.424);
    shelf(.28,z,1.68,4,0,1.35);
  }
  shelf(2.139,-2.37,2.89,4,-PI/2,1.32);
  shelf(-3.48,-.28,1.72,3,0,1.02);
  shelf(.86,-.20,1.47,3,0,.96);
  box(-1.456,.67,-3.02,1.306,.96,.67,'#cf7251');box(-1.456,1.17,-3.02,1.384,.076,.73,'#ffe7b4');
  card(-1.456,.756,-2.676,1.05,.325,label('月見マート','#bd5644','#ffefcd',494,140,88));
  box(-1.029,1.23,-2.86,.292,.049,.233,beam);
  slat(-1.029,1.258,-2.86,.244,.008,.173,'!9be4c3');
  parts(checkout,()=>{
    card(-1.59,1.352,-2.916,.41,.191,label('¥ 128','#105a5e','#ffea92',316,146,96),[-.19,0,0]);
    glow(-1.51,1.41,-2.818,.79,.59,'#48ffac',.54);
    glow(-1.04,1.28,-2.86,.62,.39,'#88ffff',.68);
  });checkout.visible=false;
  box(-1.59,1.35,-3.02,.48,.3,.12,dark,[-.19,0,0]);
  slat(-1.59,1.36,-2.95,.412,.232,.022,'!75e5cf',[-.19,0,0]);
  parts(canopy,()=>{
  card(-1.42,2.24,-2.88,1.75,.274,coffeeTex);
  for(const s of [-1,1])slat(-1.42+s*.68,2.616,-2.88,.014,.47,.014,beam);
  box(-1.6,2.91,-2.38,8.27,.12,5.62,'!ffdd98');
  for(let j=0;j<4;j++)for(let i=0;i<3;i++)slat(-4.55+i*2.92,2.82,-4.36+j*1.38,1.8,.066,.18,'!ffffe4');
  for(const x of [-3.21,.48])for(const k of [-1,1]){
    slat(x+k*.12,2.61,-.44,.012,.56,.01,'#917251');
    card(x+k*.13,2.25,-.44,.23,.37,poster[k===1?1:0]);
  }
  });
}
function glass(x,length,y=1.61,height=2.42,div=1){
  site(x,0,0,0,()=>{
    card(0,y,0,length,height,curtain,0,.94);
    for(let j=0;j<=div;j++){
      let xx=length*(j/div-.5);
      box(xx,y,.006,.063,height,.079,beam);
      slat(xx-.011,y,.05,.012,height,.011,silver);
    }
    for(let sign of [-1,1])box(0,y+height*.5*sign,.005,length,.068,.086,beam);
    slat(0,1.137,.059,length,.044,.009,'!2fbdb1');slat(0,1.195,.059,length,.026,.009,'!fff4c9');
  });
}
function slidingEntry(){
  site(entryX,0,entryZ-.358,0,()=>{
    for(const k of [-1,1]){
      box(k*.998,1.32,-.076,.057,2.27,.132,beam);
      parts(glassWings[(k+1)/2],()=>{
        const m=.495*k;
        card(m,1.335,0,.979,2.222,curtain,0,.93);
        for(let i of [.014,.965]){
          box(k*i,1.339,0,.036,2.238,.066,beam);
          slat(k*i,1.339,.035,.016,2.227,.006,silver);
        }
        for(let y of [.247,2.435])box(m,y,0,.98,.061,.078,beam);
        slat(m,1.137,.006,.97,.044,.016,'!25c3b6');
        slat(m,1.194,.006,.97,.019,.016,cream);
        card(m,1.279,.032,.62,.106,autoTex);
        card(m,1.279,-.034,.62,.106,autoTex,PI);
        slat(k*.102,1.047,.04,.037,.49,.058,trim);
        slat(m,.31,.009,.954,.152,.042,'#536573');
        card(k*.809,1.76,.018,.136,.19,poster[k+1]);
        if(k<0)card(-.48,1.91,.018,.428,.167,openTex);
      });
    }
    box(0,2.552,-.064,2.13,.207,.259,beam);
    box(0,2.535,.095,.34,.078,.106,ink);slat(0,2.531,.151,.09,.022,.005,'!6affbc');
    box(0,.195,-.06,2.041,.036,.207,trim);
    slat(0,.215,0,2.017,.008,.024,ink);
  });
}
function stoneSill(x,len){
  box(x,.316,0,len,.32,.167,wall);
  slat(x,.192,.09,len,.082,.046,beam);
  slat(x,.475,.022,len,.055,.2,trim);
  let N=Math.ceil(len/.38);
  for(let i=0;i<N;i++)slat(x-len*.5+i*len/N,.334,.086,.012,.197,.014,'#778090');
}
function facade(){
  parts(fronts,()=>{
  site(0,0,.358,0,()=>{
    for(const [x,w]of [[-5.12,1.24],[-2.409,.18],[-.221,.18],[2.418,.244]]){
      box(x,1.52,0,w,2.75,.189,tileC);
      for(let i=0;i<13;i++)slat(x,.206+i*.209,.1,w,.01,.008,'#93959c');
    }
    for(const [x,l] of [[-3.5,2], [1.09,2.43]]){
      stoneSill(x,l);glass(x,l,1.632,2.295,2);
    }
    slidingEntry();
    parts(island,()=>{
      box(-1.315,.164,.64,1.89,.038,.849,ink);
      tile(-1.315,.185,.64,1.846,.828,matTex);
    });
    for(const [x,y,i] of [[-3.76,1.77,2],[-3.19,1.77,0],[.32,1.76,1],[1.87,1.76,3]])card(x,y,.068,.492,.697,poster[i]);
    box(-1.6,2.803,0,8.28,.199,.23,'#ccc6b2');
    for(const [x,w]of [[-3.47,2],[1.09,2.44],[-1.32,1.96]]){
      slat(x,2.707,.12,w,.063,.046,'!fff6b6');
      glow(x,2.52,.14,w*1.8,1.19,'#ffbd5b',.31);
      glow(x,1.51,.12,w*1.64,2.51,'#ff941f',.16);
    }
  });
  });
  parts(sidewall,()=>{
  site(2.464,0,0,PI/2,()=>{
    box(4.22,1.51,0,2.08,2.73,.18,wall);
    for(let j=0;j<12;j++)slat(4.22,.29+j*.226,.094,2.072,.012,.012,'#9493a3');
    for(let i=0;i<5;i++)slat(3.39+i*.409,1.508,.093,.012,2.7,.012,'#969099');
    stoneSill(1.465,3.433);glass(1.465,3.433,1.626,2.27,3);
    card(.34,1.78,.073,.49,.695,poster[0]);card(2.7,1.75,.073,.48,.688,poster[2]);
    box(1.47,2.80,0,3.5,.197,.22,'#ccc6b2');
    slat(1.45,2.71,.091,3.426,.06,.058,'!ffefab');
    glow(1.45,2.17,.14,4.1,2.56,'#ffc453',.32);
    box(3.21,1.57,.01,.13,2.72,.223,tileC);
    box(4.25,1.79,.134,1.51,1.203,.093,'#384654');
    card(4.25,1.794,.187,1.4,1.093,noteBoard);
    box(4.25,2.441,.198,1.68,.081,.328,steel);
    slat(4.25,2.392,.25,1.38,.027,.041,'!fff5ca');
  });
  });
}
const roofZ=-2.015;
function roof(){
  box(-1.6,2.937,roofZ,8.91,.151,6.782,ink);
  box(-1.6,3.43,roofZ,8.97,.879,6.79,beam);
  for(const [x,rot] of [[2.889,PI/2],[-6.089,-PI/2]]){
    card(x,3.447,roofZ,6.788,.782,rot>0?sideTex:plainBand,rot);
    for(let j=0;j<3;j++)slat(x,3.447,roofZ-2.19+j*2.19,.017,.8,.013,'#80999b');
  }
  card(-1.6,3.447,1.388,8.971,.782,brandTex);
  for(let j of [-5.45,-4.15,-3.85,.84,2.26])slat(j,3.447,1.393,.011,.791,.016,'#a5abb1');
  for(let j of [-1,1]){
    slat(-1.6,3.45+.425*j,1.373,9.036,.058,.131,ink);
    slat(2.875,3.45+.425*j,roofZ,.117,.058,6.865,ink);
  }
  for(let i=0;i<6;i++){
    const x=-5.25+i*1.46;
    box(x,2.846,.914,.878,.054,.171,cream,0,false);
    glow(x,2.782,.954,2.01,.64,'#ffd890',.48);
  }
  for(const x of [-4.42,-1.6,1.22])glow(x,3.44,1.458,4.16,1.6,'#5fe7fd',.17);
  box(-1.6,3.913,roofZ,9.084,.098,6.891,'#657890');
  box(-1.6,3.974,roofZ,8.898,.055,6.701,'#333e59');
  const waterproof=tex(1152,896,(p,w,h)=>{
    rect(p,0,0,w,h,'#556882');
    for(let i=0;i<9;i++){
      rect(p,i*w/9,0,1.8,h,'#45516f');rect(p,i*w/9+2,0,1.5,h,'#768bab');
      for(let j=0;j<4;j++){let y=(j+(i%2)*.5)*h/3.5;rect(p,i*w/9,y,w/9,1.8,'#495977');}
    }
    for(let j=0;j<320;j++)disc(p,rnd(0,w),rnd(0,h),rnd(6,62),'#8dacc412',rnd(1,7));
    const save=seed;
    for(const [x,y,rx,ry]of [[245,597,128,44],[352,657,65,27],[862,338,104,39],[720,717,169,31],[464,139,83,29],[128,325,84,22],[827,656,70,17],[1004,589,54,19]]){
      p.save();p.translate(x,y);
      const pts=[];
      for(let i=0;i<36;i++){
        const a=TAU*i/36,r=rnd(.77,1.08)+.13*cos(a*5+2.7);
        pts.push([r*rx*cos(a),r*ry*sin(a)]);
      }
      poly(p,pts,grad(p,-ry,ry*2,['#31486393','#3b526c63','#91bfd151']));p.clip();
      line(p,pts.slice(1,16),'#abcde77a',1.7);
      for(let j=0;j<10;j++)rect(p,rnd(-rx,.67*rx),rnd(-ry,ry),rnd(6,rx*.8),rnd(1.3,3.5),'#a7cee739');
      p.restore();
    }
    for(const [x,y,r]of [[192,198,1],[412,198,1],[937,140,.72],[740,140,.72]]){
      poly(p,[[x-100*r,y-53],[x+93*r,y-52],[x+124*r,y-9],[x+124*r,y+98],[x-64*r,y+98],[x-100*r,y+48]],'#1222435f');
    }
    line(p,[[529,171],[550,185],[550,452],[570,481],[1085,481]],'#1222436b',22);
    seed=save;
    for(let i=0;i<12;i++){p.strokeStyle=`rgba(15,24,56,${.12-i*.01})`;p.lineWidth=8;p.strokeRect(4*i,4*i,w-8*i,h-8*i);}
  });
  tile(-1.6,4.003,roofZ,8.78,6.649,waterproof,0,1,'#ffffff');
  for(let s of [-1,1]){
    box(-1.6,4.065,roofZ+s*3.37,9.01,.204,.125,'#718398');
    box(-1.6,4.18,roofZ+s*3.37,9.088,.063,.18,'#91a4b6');
    box(-1.6+s*4.45,4.065,roofZ,.12,.201,6.64,'#8390a7');
    box(-1.6+s*4.45,4.18,roofZ,.184,.063,6.623,'#9caaba');
    for(let j=1;j<=8;j++)slat(-6.07+j,4.214,roofZ+s*3.37,.022,.006,.164,'#536681');
  }
}
function cooler(x,y,z,s=1,rot=0){
  site(x,y,z,rot,()=>{
    for(let side of [-1,1])box(side*.34*s,.044*s,0,.097*s,.087*s,.514*s,steel);
    shadow(0,.002,.047,1.78*s,.98*s,.84);
    box(0,.45*s,0,1.17*s,.73*s,.488*s,'#abb7c3');
    box(0,.835*s,0,1.213*s,.054*s,.539*s,'#d5d5d9');
    card(-.166*s,.449*s,.25*s,.673*s,.673*s,grilleTex,0,1,'#ffffff');
    slat(.23*s,.45*s,.246*s,.012*s,.7*s,.01*s,steel);
    slat(.412*s,.702*s,.251*s,.19*s,.055*s,.011*s,'#256c9f');
    for(let j=0;j<6;j++)slat(.389*s,.23*s+j*.043*s,.248*s,.222*s,.012*s,.015*s,steel);
    for(let i=0;i<9;i++)slat(-.39*s+i*.084*s,.456*s,-.245*s,.038*s,.584*s,.019*s,'#697c90');
  });
}
function roofGear(){
  for(let j=0;j<2;j++)cooler(-4.53+j*1.675,4.01,-3.86,1.25);
  for(let j=0;j<2;j++){
    let x=-2.038+j*.148;
    arc([[-4.57,4.24+j*.12,-4.16],[-4.47,4.15,-4.55],[x,4.12,-4.53],[x+.25,4.12,-4.3],[x+.26,4.12,-2.11],[x+.44,4.12,-1.95],[2.05,4.12,-1.94+j*.14],[2.297,4.08,-1.58],[2.297,4.03,-1.51]],.052,'#8295a8',42);
  }
  for(let i=0;i<3;i++)box(-1.3+i*1.31,4.057,-1.86,.1,.102,.42,ink);
  box(2.233,4.074,-1.468,.473,.141,.369,beam);
  box(2.233,4.16,-1.468,.502,.051,.39,steel);
  for(let j=0;j<2;j++){
    const x=-4.53+j*1.675;
    arc([[x+.61,4.46,-3.998],[x+.78,4.413,-4.129],[x+.764,4.175,-4.478],[x+.645,4.147,-4.558]],.038,trim,16);
    box(x+.745,4.063,-4.461,.106,.117,.304,dark);
  }
  for(const [x,z]of [[1.86,-4.29],[.63,-4.29]]){
    shadow(x,4.007,z,1.96,1.64,.72);box(x,4.212,z,.94,.408,.876,'#677993');
    for(let j=0;j<4;j++)box(x,4.37+j*.066,z,.91,.046,.84,steel);
    box(x,4.654,z,1.032,.113,.952,'#95a5b5');
  }
  for(let i=0;i<2;i++){
    let x=-5.39+i*.375;cyl(x,4.243,-1.16,.093,.452,steel);cyl(x,4.468,-1.16,.122,.064,silver);
    cyl(x,4.164,-1.16,.151,.275,beam,14,.087);
  }
}
function service(){
  site(-1.6,0,-5.266,PI,()=>{
    box(0,1.5,0,8.3,2.732,.105,'#a2a7b5');
    for(let j=0;j<11;j++)slat(0,.27+j*.232,.056,8.3,.017,.014,steel);
    for(let j=0;j<19;j++)slat(-4.145+j*.465,1.54,.059,.014,2.679,.01,'#748098');
    box(.69,1.185,.096,1.251,2.363,.133,beam);box(.69,1.177,.173,1.128,2.236,.052,'#84929e');
    box(.69,1.825,.21,.62,.382,.029,ink);slat(.69,1.825,.228,.52,.294,.024,'!ffca75');
    for(let j=-2;j<=2;j++)slat(.69+j*.1,1.825,.25,.023,.37,.02,steel);
    box(1.105,1.032,.26,.041,.253,.043,silver);card(.696,1.33,.213,.51,.146,label('関係者以外立入禁止','#f5e5c2','#ac4035',500,136,61));
    box(.69,2.527,.246,1.042,.147,.215,ink);slat(.69,2.491,.356,.9,.091,.034,cream);glow(.69,2.45,.434,2.36,1.186,'#ffd279',.56);
    for(let i=0;i<3;i++)box(-1.8+i*.43,1.584,.128,.37,.641,.27,'#7f91a6');
    for(let i=0;i<3;i++)cyl(-1.8+i*.43,.645,.148,.042,1.269,dark);
    cooler(-3.147,.009,.524,1.2);cooler(2.71,.012,.475,1.23);
    for(let j=-1;j<=1;j+=2){
      cyl(j*3.89,1.495,.16,.072,2.928,'#6d7d98');
      for(let y of [.249,1.56,2.456])cyl(j*3.89,y,.16,.088,.071,'#abb6c8');
    }
  });
  site(-5.75,0,-2.39,-PI/2,()=>{
    for(let i=0;i<12;i++)slat(0,.28+i*.225,.019,5.52,.014,.016,'#838da8');
    box(-.9,1.24,.074,1.721,.96,.118,'#576887');
    for(let i=0;i<3;i++)card(-1.46+i*.563,1.241,.137,.539,.807,poster[i],0,1,'#ffffff');
    for(let i=0;i<2;i++)cyl(1.6+i*.15,1.545,.094,.047,2.759,steel);
    for(let i=0;i<2;i++)bar([1.6+i*.15,2.845,.094],[1.6+i*.15,2.845,.3],.051,steel);
  });
}
interior();facade();parts(canopy,()=>{roof();roofGear();});service();
const missionNPC=group(island,npcX,.202,npcZ),clerkHead=group(missionNPC,0,1.38,.01);
parts(missionNPC,()=>{
  const uniform='#118780',skin='#ffceaa';
  shadow(0,.01,0,.76,.5,.5);
  for(const side of [-1,1]){
    const x=side*.11;
    cyl(x,.36,0,.098,.64,dark,10);
    oval(x,.076,.04,.101,.074,.16,ink);
    bar([side*.21,1.08,0],[side*.29,.89,.07],.087,'#fff3c5');
    bar([side*.29,.89,.07],[side*.19,.93,.25],.068,skin);
    oval(side*.18,.94,.25,.074,.06,.071,skin);
  }
  oval(0,.91,0,.25,.354,.167,'#fff2d1');
  cyl(0,.81,.012,.22,.44,uniform,16,.253);
  box(0,.995,.143,.34,.22,.049,uniform);
  for(const side of [-1,1])bar([side*.13,1.06,.15],[side*.13,1.18,0],.033,uniform);
  box(.08,1.042,.175,.112,.052,.015,cream);
  cyl(0,1.204,0,.093,.133,skin);
  card(0,2.01,0,1.17,.248,label('★  美香  ·  委托','#124657','#ffec98',500,105,66));
});
parts(clerkHead,()=>{
  const hair='#582f43';
  oval(0,.015,-.052,.259,.278,.226,hair);
  oval(0,0,.033,.221,.226,.214,'#ffd3b3');
  for(const s of [-1,1]){
    oval(s*.082,.005,.232,.022,.047,.013,ink);
    oval(s*.082,.021,.244,.009,.011,.006,cream);
    oval(s*.139,-.053,.197,.038,.017,.01,'#ff9687');
    oval(s*.216,-.06,.056,.051,.203,.091,hair);
    oval(s*.094,.148,.166,.126,.084,.066,hair);
  }
  arc([[-.042,-.073,.23],[0,-.089,.23],[.042,-.073,.23]],.009,hair,8);
  oval(0,.24,-.04,.267,.117,.244,'#139e93');
  oval(0,.221,.19,.26,.024,.177,'#21beaa');
  oval(0,.282,.193,.046,.046,.02,gold);
});
