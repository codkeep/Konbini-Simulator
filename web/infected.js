// Joint-local, metre-scale models. The horde renderer poses each rig once per
// visible actor and copies the joint matrices into shared instance buffers.
function infectedRig(kind){
  const heavy=kind==='brute',fast=kind==='runner',clerk=kind==='walker';
  const skin=heavy?'#a4ad87':fast?'#a3c5c3':'#abc7a5',bruise=heavy?'#748473':'#668789';
  const cloth=heavy?'#df6834':fast?'#b6425a':'#248a8b',trim=heavy?'#ffdc73':fast?'#ff957b':'#8ee6ce';
  const seam=heavy?'#833f31':fast?'#662e4b':'#185262',denim=fast?'#2c2547':'#303c54';
  const hair=fast?'#493054':'#283649',tip=fast?'#935073':'#3c5564',bone='#ffedc1';
  const iris=heavy?'#ffb139':fast?'#ff4465':'#a5ff7c';
  const node=new T.Group(),hips=group(node,0,.64,0),torso=group(hips),head=group(torso,0,.692,.061),limbs=[];
  const width=heavy?1.31:fast?.91:1,scale=heavy?1.17:fast?.94:1;
  const face=tex(512,512,g=>{
    rect(g,0,0,512,512,grad(g,126,335,[bruise,skin,skin,bruise]));
    // Recessed eye sockets, fractured skin and a different bite on each face.
    for(const s of [-1,1]){
      g.save();g.translate(256,0);g.scale(s,1);
      const y=heavy?268:272+s*5,shut=clerk&&s===1;
      disc(g,89,y+12,74,'#31425950',60);
      poly(g,[[54,y+33],[81,y+79],[89,y+48],[119,y+65],[146,y+9]],'#33425575');
      g.save();g.translate(90,y);g.rotate(heavy?-.29:fast?-.42:-.12);
      disc(g,0,0,59,'#263345',shut?26:49);
      disc(g,1,0,50,'#171829',shut?19:42);
      if(shut){
        line(g,[[-36,-6],[3,5],[39,-8]],'#ffaf9a',6);
        for(let i=-1;i<=1;i++)line(g,[[23*i-6,-14],[23*i+4,13]],bone,5);
      }else{
        const halo=g.createRadialGradient(-6,1,3,-6,1,43);
        halo.addColorStop(0,iris);halo.addColorStop(.48,iris+'aa');halo.addColorStop(1,iris+'00');
        disc(g,-6,1,44,halo);disc(g,-6,1,fast?11:18,iris,fast?24:20);
        disc(g,-6,0,6,'#ffffdc',13);disc(g,8,-13,5,'#fff6ec');
      }
      g.restore();
      line(g,[[34,y-27],[73,y-(heavy?40:54)],[128,y-55],[148,y-47]],hair,heavy?19:10);
      line(g,[[96,y+55],[128,y+43],[147,y+18]],bruise,6);
      for(let k=0;k<3;k++)disc(g,130+k*12,340-k*8,3+k,bruise);
      g.restore();
    }
    line(g,[[264,306],[247,327],[261,330]],bruise,5);
    line(g,[[125,124],[154,168],[139,193],[175,227]],'#3e5562',6);
    line(g,[[140,192],[107,187],[87,203]],'#3e5562',4);
    line(g,[[350,311],[380,327],[362,352],[401,372]],'#465263',5);
    g.save();g.translate(256,378);g.rotate(clerk?-.13:fast?.09:0);
    g.scale(heavy?1.14:1,fast?1.16:clerk?.78:1);
    poly(g,[[-91,-13],[-50,-29],[-23,-26],[6,-32],[65,-22],[94,-35],[78,0],[39,36],[-15,41],[-65,21]],'#42263e');
    poly(g,[[-79,-11],[-24,-23],[78,-21],[36,31],[-28,30]],'#201e31');
    disc(g,1,26,32,'#ae5362',9);
    for(const [x,len] of [[-60,23],[-36,12],[-14,17],[25,14],[49,fast?32:19]]){
      poly(g,[[x-10,-19],[x+10,-21],[x+7,-19+len],[x-5,-20+len]],bone);
    }
    for(const x of [-33,24,44])poly(g,[[x-8,26],[x,6],[x+7,24]],bone);
    g.restore();
  });
  parts(head,()=>{
    shell([[-.214,.014,.019,0,.065],[-.19,.115,.128,0,.052],[-.14,.17,.17,0,.032],[-.075,.202,.197,0,.019],[.035,.22,.217],[.132,.204,.19],[.207,.135,.13],[.223,.003,.003]],'#ffffff',28,enamel(face),0,true);
    oval(0,.045,-.068,.249,.246,.226,hair);
    for(const s of [-1,1]){
      oval(.211*s,-.061,-.013,.046,.067,.039,skin);oval(.227*s,-.062,.017,.022,.038,.009,bruise);
      for(let i=0;i<3;i++){
        const z=.099-i*.09;
        shell([[-.164+.048*i,.002,.003,.238*s,z-.044],[-.024,.044,.046,.208*s,z],[.114,.061,.071,.177*s,z],[.182,.013,.013,.139*s,z]],i===0?tip:hair,8);
      }
    }
    for(let i=-2;i<=2;i++){
      const x=i*.074,z=.227-.014*i*i,bottom=(fast?-.032:.005)+.036*sin(i*1.6+.6);
      shell([[bottom,.002,.002,x-.04,z],[bottom+.06,.042,.024,x-.017,z],[.144,.075,.04,x,z-.038],[.208,.034,.025,.81*x,z-.116]],i===1?tip:hair,9);
    }
    if(clerk){
      site(-.014,.163,-.024,[.05,-.17,.135],()=>{
        shell([[-.044,.245,.239],[-.03,.263,.248],[.016,.257,.24],[.095,.208,.2],[.142,.116,.11],[.15,.006,.006]],cloth,20);
        shell([[-.039,.265,.25],[-.011,.264,.249]],seam,20);
        oval(0,-.025,.174,.244,.021,.184,seam);oval(0,-.015,.176,.24,.016,.183,trim);
        cyl(0,.15,0,.032,.025,trim,10);card(0,.055,.237,.093,.093,badge,[.28,0,0]);
      });
      ring(.233,-.128,.013,.031,.006,'#ffcf69',0,10);
    }else if(fast){
      // Rolled hood with a deep inset lining. The opening faces local +Z.
      oval(0,.048,-.107,.297,.306,.274,seam);
      ring(0,.04,.015,.255,.051,cloth,0,24);
      ring(0,.04,.068,.238,.018,trim,0,24);
      for(const s of [-1,1]){
        bar([s*.223,.143,.063],[s*.171,.251,.125],.015,trim,6);
        bar([s*.253,.035,.063],[s*.246,-.081,.064],.014,seam,6);
      }
      shell([[.209,.205,.189,0,-.064],[.297,.141,.133,0,-.107],[.352,.059,.086,0,-.17],[.371,.006,.006,0,-.217]],cloth,16);
    }else{
      site(0,.132,-.019,[-.035,.04,-.082],()=>{
        shell([[-.054,.264,.247],[-.039,.281,.263],[.02,.279,.265],[.115,.248,.228],[.182,.17,.159],[.199,.01,.01]],'#ec9937',24);
        shell([[-.043,.285,.272],[-.005,.284,.272]],trim,24);
        oval(0,-.041,.047,.304,.023,.31,'#ffb53f');
        arc([[0,.035,.265],[0,.178,.162],[0,.203,0],[0,.181,-.156],[0,.027,-.259]],.027,trim,12,6);
        cyl(0,.055,.259,.077,.073,denim,12,.077,[PI/2,0,0]);
        cyl(0,.055,.301,.056,.018,'!fff4ac',12,.056,[PI/2,0,0]);
        for(const s of [-1,1])oval(.264*s,-.068,-.018,.054,.102,.089,denim);
      });
    }
  });
  parts(hips,()=>oval(0,-.014,0,.198*width,.135,.148,denim));
  parts(torso,()=>{
    cyl(0,.506,.042,.089,.21,bruise,12,.1,[-.31,0,0]);
    shell([[-.078,.186*width,.137],[.018,.214*width,.16],[.145,.17*width,.137],[.332,.211*width,.157],[.417,.221*width,.135],[.478,.137*width,.104],[.493,.084,.079]],cloth,18);
    shell([[-.065,.194*width,.143],[-.027,.209*width,.157]],seam,18);
    // Irregular frayed tabs at the hem break up the smooth jacket silhouette.
    for(let i=0;i<11;i++){
      const x=sin(TAU*i/11)*width,z=cos(TAU*i/11);
      shell([[-.082-.071*(.5+.5*sin(i*9)),.002,.002,.222*x,.166*z],[-.018,.047,.033,.177*x,.133*z],[.033,.042,.023,.176*x,.131*z]],i%3?cloth:seam,6);
    }
    if(clerk){
      shell([[.295,.211,.158],[.373,.22,.153]],'#f4e7c6',18);
      for(const s of [-1,1])slat(.063*s,.416,.135,.077,.13,.029,'#f3ead2',[0,0,-.51*s]);
      slat(.009,.269,.167,.048,.279,.022,'#ba3b4e',[0,0,.095]);
      slat(-.004,.392,.169,.064,.061,.022,'#e84f51',[0,0,.7]);
      slat(-.125,.281,.14,.118,.077,.016,'#ffd87e',[0,-.45,.14]);
      slat(-.12,.286,.15,.074,.014,.01,seam,[0,-.45,.14]);
      for(let i=0;i<3;i++)bar([.092,.208-i*.027,.122],[.163,.264-i*.027,.106],.009,seam,5);
    }else if(fast){
      ring(0,.463,.021,.151,.062,seam,[PI/2,0,0],16);
      ring(0,.491,.033,.146,.043,cloth,[PI/2,0,0],16);
      for(const s of [-1,1]){
        const y=.238+s*.041;
        bar([.065*s,.457,.175],[.082*s,y,.154],.008,bone,6);
        cyl(.082*s,y,.154,.016,.045,trim,6);
        bar([0,.164,.155],[.151*s,.245,.098],.012,trim,6);
      }
      for(const s of [-1,1])slat(.106*s,.383,-.288,.083,.028,.429,s>0?trim:cloth,[s*.22,-s*.42,0]);
    }else{
      slat(0,.221,.154,.089,.409,.028,denim);slat(0,.206,.173,.017,.366,.012,silver);
      for(const s of [-1,1]){
        bar([.151*s,.034,.135],[.171*s,.426,.119],.046,seam,8);
        bar([.151*s,.064,.157],[.171*s,.424,.144],.036,trim,8);
        slat(.177*s,.066,.153,.151,.118,.077,denim,[0,.32*s,0]);
        slat(.183*s,.086,.189,.116,.021,.015,silver,[0,.32*s,0]);
      }
      shell([[.12,.239,.151],[.171,.24,.153]],trim,18);
    }
  });
  for(const s of [-1,1]){
    const arm=group(torso,s*.212*width,.392,0),fore=group(arm,0,-.253,0);
    const thigh=group(hips,s*.101*width,0,0),shin=group(thigh,0,-.29,0),foot=group(shin,0,-.286,0);
    limbs.push({s,arm,fore,thigh,shin,foot});
    parts(arm,()=>{
      const r=heavy?.117:.082;
      oval(0,-.141,0,r*.89,.161,r*.9,skin);
      shell([[-.188,r*.96,r],[-.148,r*1.14,r*1.14],[-.036,r*1.19,r*1.17],[.04,r*.98,r],[.078,.015,.017]],cloth,12);
      cyl(0,-.159,0,r*1.115,.029,trim,12);
      if(heavy){
        oval(.039*s,.005,0,.161,.124,.158,denim);
        for(let i=0;i<3;i++)bar([.078*s,.077-i*.044,.131],[.167*s,.046-i*.041,.074],.013,i===1?trim:steel,6);
      }
    });
    parts(fore,()=>{
      const r=heavy?.095:.064;
      oval(0,0,0,r,r,r,bruise);
      shell([[-.234,r*.69,r*.76],[-.153,r*.8,r*.91],[-.061,r*1.04,r*1.04],[.012,r*.93,r*.86]],skin,10);
      if(s===1||heavy){
        cyl(0,-.147,0,r*1.06,.079,heavy?denim:bone,10);
        cyl(0,-.174,0,r*1.08,.017,heavy?trim:bruise,10,r*1.08,[.16,0,0]);
      }
      oval(0,-.251,0,r*1.03,.084,r*.81,heavy?denim:skin);
      bar([-.038*s,-.248,.024],[-.091*s,-.293,.051],.023,skin,7,.014);
      for(let i=0;i<4;i++){
        const x=(i-1.5)*r*.47,y=-.347+.012*abs(i-1),z=(i-1)*.008;
        bar([x,-.279,z],[x*1.37,y,z-.01],r*.244,skin,6,r*.2);
        bar([x*1.37,y,z-.01],[x*1.4,y-.028,z+.014],r*.2,bruise,6,.006);
      }
    });
    parts(thigh,()=>{
      shell([[-.295,.071*width,.074],[-.139,.092*width,.102],[-.022,.098*width,.109],[.053,.082*width,.081]],denim,12);
      if(fast)bar([s*.084,-.023,.03],[s*.067,-.267,.031],.014,trim,6);
      if(heavy)slat(s*.104,-.151,.019,.084,.144,.154,steel);
    });
    parts(shin,()=>{
      oval(0,0,0,.078*width,.081,.08,clerk&&s<0?bruise:denim);
      cyl(0,-.135,0,.062*width,.264,denim,10,.077*width);
      if(heavy)oval(0,-.024,.067,.089,.099,.048,steel);
      cyl(0,-.227,0,.081*width,.133,fast?cloth:ink,10,.086*width);
      cyl(0,-.17,0,.088*width,.027,heavy||fast?trim:steel,10);
    });
    parts(foot,()=>{
      const w=.089*width;
      shell([[-.105,w*.87,.133,0,.047],[-.094,w,.152,0,.053],[-.066,w,.152,0,.053]],fast?bone:ink,12);
      shell([[-.068,w,.152,0,.053],[-.026,w*.98,.143,0,.045],[.018,w*.89,.097,0,.012],[.048,w*.68,.071]],fast?cloth:'#3c4659',12);
      for(const y of [-.02,.007])slat(0,y,.143-y,.105,.012,.021,fast?bone:steel,[-.5,0,0]);
    });
  }
  bake();
  return {node,hips,torso,head,limbs,scale,fast,heavy};
}
