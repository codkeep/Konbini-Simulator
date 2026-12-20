const vmTex=label('ソーダ水','#c42e3e','#fff7db',480,110,88),canTex=label('つめた〜い','#247bbe','#ffffff',448,64,40);
const soda=group(island),rackUmbrella=group(island);
const sodaLabel=label('月','#0b828f','#fffcba',96,100,87);
function vending(x,z){
  site(x,H,z,.035,()=>{
    shadow(0,0,.08,2.29,1.31,.82);
    for(let j of [-1,1])box(.404*j,.044,0,.19,.098,.58,ink);
    box(0,1.104,0,1.23,2.05,.759,'#d12336');
    box(0,1.12,.38,1.181,1.956,.059,'#f23d47');
    box(0,1.571,.429,1.078,.984,.044,'#7b2030');
    slat(0,1.551,.454,1.027,.926,.014,'!ddfcff');
    for(let j=0;j<3;j++){
      let y=1.141+j*.292;
      slat(0,y,.483,1.05,.064,.112,'!baf3ff');
      for(let k=0;k<8;k++){
        let xx=(k-3.5)*.122;
        let shade='!'+pick(['ffa830','00b3aa','e1443b','4a79cb','85bd35','378fd2','ffffff','f59e58']);
        cyl(xx,y+.136,.493,.042,.161,shade,9,.044);
        cyl(xx,y+.136,.493,.044,.039,pick([cream,sky,'!cb4833','!3380b4']),9);
        cyl(xx,y+.225,.493,.028,.026,'!5a93bc',9);
        slat(xx,y,.54,.082,.033,.019,ink);slat(xx,y+.005,.55,.057,.01,.012,'!ff8456');
      }
    }
    card(-.205,1.029,.473,.59,.078,canTex);
    card(-.226,.815,.414,.585,.144,vmTex);
    box(.314,.836,.439,.32,.331,.086,ink);
    slat(.28,.931,.488,.135,.048,.013,'!91eb8c');
    cyl(.367,.787,.49,.068,.021,trim,15,.068,[PI/2,0,0]);
    slat(.364,.787,.504,.071,.012,.015,ink);slat(.219,.827,.49,.092,.019,.024,verm);
    box(-.084,.365,.429,.818,.242,.062,'#8f293c');box(-.084,.36,.464,.743,.155,.04,ink);
    slat(-.084,.427,.489,.716,.014,.021,steel);
    parts(soda,()=>{
      cyl(-.072,.376,.531,.067,.192,'#23b6c3',16,.066,[0,0,-PI/2]);
      for(const a of [-1,1])cyl(-.072+a*.095,.376,.531,.067,.014,pale,16,.067,[0,0,-PI/2]);
      card(-.072,.373,.6,.088,.081,sodaLabel);
      glow(-.066,.376,.67,.86,.397,'#83edff',.65);
    });soda.visible=false;
    slat(.436,.31,.438,.108,.112,.025,silver);
    for(const s of [-1,1])card(.619*s,1.411,0,.53,.571,towerTex,PI/2*s,1,'#ffffff');
    glow(0,1.584,.625,2.166,1.965,'#8ddfff',.33);
  });
}
const labels=['もえるごみ','びん・カン','ペットボトル'].map((s,i)=>label(s,['#c0493c','#22558c','#35775b'][i],milk,363,75,55));
function bin(x,z,i){
  site(x,H,z,0,()=>{
    shadow(0,0,.047,.88,.83,.79);
    box(0,.37,0,.432,.738,.474,'#c1ceca');
    box(0,.739,.004,.458,.108,.497,'#d7d8d5');
    box(0,.834,-.024,.448,.157,.434,'#cdd8d8',[.41,0,0]);
    oval(0,.895,.06,.15,.02,.125,ink,[.41,0,0]);
    card(0,.582,.244,.389,.088,labels[i]);
    slat(0,.068,.246,.324,.035,.02,dark);
  });
}
function parasols(x,z){
  site(x,H,z,-.094,()=>{
    shadow(0,0,0,1.06,.75,.8);
    box(0,.077,0,.618,.084,.352,beam);
    for(let k of [-1,1]){
      for(let s of [-1,1])cyl(k*.282,.306,s*.142,.021,.613,trim,9);
      slat(0,.582,k*.142,.606,.047,.034,silver);slat(k*.278,.582,0,.042,.044,.296,silver);
    }
    for(let j=0;j<4;j++){
      let xx=(j-1.5)*.135,zz=j%2===0?-.066:.066;
      parts(j===2?rackUmbrella:island,()=>{
      site(xx,.1,zz,[rnd(-.084,.084),rnd(-.33,.33),-.073*(j-1.5)],()=>{
        let c=['#64b5d4','#f6c142','#ed616f','#deddf5'][j],h=rnd(.727,.915);
        cyl(0,.397,0,.018,.721,c,7,.079);cyl(0,.606,0,.069,.053,ink,7);
        cyl(0,.755,0,.078,.098,c,7,.028);cyl(0,h*.512,0,.012,h,silver,8);
        arc([[0,.789,0],[0,h+.101,0],[.043,h+.152,0],[.091,h+.125,0],[.09,h+.07,0]],.017,j%2===0?ink:c,12);
      });
      });
    }
  });
}
// Local +X runs from the back wheel to the basket; the hubs and crank rotate independently.
const crankLength=.112,bikes=[];
let tour=null;
function bicycle(x,z,heading,phase,frame,name){
  const cycleFrame=group(island,x,H,z),stand=group(cycleFrame);
  const handlebars=group(cycleFrame,.332,0,0),bellTongue=group(handlebars),bikeLight=group(cycleFrame);
  const frontHub=group(cycleFrame,.577,.366,0),wheels=[],pedals=[];
  const crank=group(cycleFrame,-.12,.391,0);
  parts(cycleFrame,()=>{
    shadow(0,.004,0,2.28,.62,.7);
    const chrome='#ced7db';
    for(let j of [-1,1]){
      let cx=j*.577;
      const wheel=j>0?group(frontHub):group(cycleFrame,cx,.366,0);
      wheels.push(wheel);
      parts(wheel,()=>{
        ring(0,0,0,.334,.031,'#0d1b2c',0,42);ring(0,0,0,.298,.011,silver,0,36);
        for(let i=0;i<16;i++)bar([0,0,(i%2-.5)*.046],[.297*cos(i*PI/8),.297*sin(i*PI/8),0],.0042,chrome,4);
        slat(.235,0,0,.034,.085,.017,'!ffb84c');
      });
      bar([cx,.366,-.067],[cx,.366,.067],.034,steel);
      ring(cx,.366,0,.379,.021,frame,[0,0,j===1?.65:-.24],24,2.74);
      bar([cx,.367,.036],[cx+j*.334,.514,.036],.009,steel);
    }
    for(const [p,q,r,c]of [
      [[-.577,.365,.03],[-.121,.34,.03],.019,frame],[[-.577,.365,.029],[-.238,.792,.029],.02,frame],
      [[-.121,.34,0],[-.238,.756,0],.029,frame],[[-.119,.368,0],[.371,.775,0],.031,frame],
      [[-.222,.698,0],[.362,.818,0],.022,frame],[[.577,.366,0],[.357,.837,0],.025,frame],
      [[.35,.796,0],[.331,1.009,0],.024,chrome],[[-.238,.736,0],[-.265,.815,0],.019,chrome],
      [[-.577,.352,.056],[-.121,.304,.056],.011,ink],[[-.577,.392,.056],[-.121,.477,.056],.011,ink]
    ])bar(p,q,r,c);
    parts(stand,()=>bar([-.23,.332,-.02],[-.44,.023,-.247],.015,dark));
    parts(crank,()=>{
      ring(0,0,.057,.089,.017,steel);
      for(const k of [-1,1]){
        bar([0,0,.069*k],[k*crankLength,0,.096*k],.014,silver);
        const pedal=group(crank,k*crankLength,0,.145*k);pedals.push(pedal);
        parts(pedal,()=>{slat(0,0,0,.109,.032,.112,ink);slat(0,0,.056*k,.077,.014,.004,gold);});
      }
    });
    oval(-.263,.811,0,.167,.046,.099,ink,[0,0,-.046]);
    parts(handlebars,()=>{
      arc([[-.16,1.089,-.305],[-.036,1.099,-.213],[0,1.019,-.095],[0,1.019,.095],[-.036,1.099,.213],[-.16,1.089,.305]],.019,chrome,20);
      for(let j of [-1,1])bar([-.181,1.089,.322*j],[-.06,1.099,.242*j],.029,ink);
      cyl(-.056,1.113,.212,.053,.047,'#cadde2',14,.04);
      parts(bellTongue,()=>oval(-.056,1.134,.214,.05,.029,.051,'!ffde8b'));
    });
    bar([.683,.702,0],[.808,.702,0],.065,beam,12);
    parts(bikeLight,()=>{
      bar([.808,.702,0],[.825,.702,0],.055,cream,12);
      glow(.853,.715,0,.79,.64,'#ffda7a',.79);
    });bikeLight.visible=false;
    slat(-.581,.794,0,.464,.029,.216,frame);slat(-.805,.772,0,.045,.061,.084,'!e84732');
    for(const k of [-1,1]){
      slat(.636+k*.186,1.022,0,.023,.025,.389,frame);
      slat(.636,1.022,k*.186,.353,.025,.023,frame);
    }
    slat(.636,.781,0,.314,.043,.355,ink);
    for(let k=0;k<4;k++){
      let r=.148+k*.013,h=.788+k*.074;
      for(let j of [-1,1]){
        slat(.636+j*r,h,0,.012,.012,2*r+.02,beam);slat(.636,h,j*r,2*r+.015,.012,.013,dark);
        bar([.636+j*.144,.786,.093*(k-1.5)],[.636+j*.187,1.016,.119*(k-1.5)],.009,dark,5);
        bar([.636+.093*(k-1.5),.786,j*.144],[.636+.119*(k-1.5),1.016,j*.187],.009,dark,5);
      }
    }
    bar([.571,.395,-.062],[.64,.791,-.108],.013,trim);
  });
  const home={x,z,heading,phase,speed:0,spin:0,bank:0,steer:0,owner:0};
  bikes.push({id:'bike',index:bikes.length,name,reach:1.45,...home,home,cycleFrame,stand,handlebars,bellTongue,bikeLight,frontHub,wheels,pedals,crank});
}
vending(-5.106,.858);bin(-4.135,.778,1);bin(-3.649,.778,2);parasols(-2.804,.797);
bicycle(1.225,1.39,-.94,.43,'#ffab34','橙色自行车');
const {cycleFrame,bikeLight,bellTongue}=bikes[0];
const parkTex=label('P  ▶','#2a66ad','#f6fded',256,118,95);
function tower(){
  site(-6.08,H,2.333,.18,()=>{
    shadow(0,0,0,1.69,.797,.74);
    box(0,.148,0,.743,.26,.537,steel);
    for(const s of [-1,1]){
      box(s*.192,2.212,0,.124,4.34,.18,trim);
      box(s*.192,.274,0,.215,.127,.265,beam);
      slat(s*.225,1.65,.092,.024,2.68,.011,'#e2e3e5');
    }
    box(0,4.578,0,1.487,1.615,.298,ink);
    box(0,4.576,0,1.412,1.54,.317,'#bad6d4');
    box(0,3.449,0,1.483,.525,.31,ink);
    box(0,2.87,0,1.04,.491,.231,beam);
    for(const s of [-1,1]){
      let rot=s===1?0:PI;
      card(0,4.575,s*.164,1.393,1.513,towerTex,rot);
      card(0,3.444,s*.161,1.4,.462,hoursTex,rot);
      card(0,2.87,s*.123,.975,.421,parkTex,rot);
      glow(0,4.604,s*.192,3.5,3.48,'#8efaff',.23);
      glow(0,3.457,s*.192,2.636,1.41,'#ff3b19',.36);
    }
  });
}
function lamp(x,z){
  site(x,H,z,.098,()=>{
    shadow(0,0,0,.88,.851,.78);
    cyl(0,.169,0,.192,.332,beam,12,.147);cyl(0,.366,0,.146,.146,steel,12,.103);
    cyl(0,2.976,0,.087,5.246,dark,14,.061);
    for(let h of [.548,1.28,2.877,3.449,5.176])cyl(0,h,0,.094,.044,steel,12);
    arc([[0,5.51,0],[0,5.703,0],[.151,5.95,0],[.53,6.015,0],[1.218,6.015,0]],.067,beam,23,10);
    bar([0,5.398,0],[.618,6.009,0],.024,steel);
    box(1.296,5.99,0,.812,.113,.419,dark);
    box(1.296,5.877,0,.73,.141,.386,'!ffba5d');
    oval(1.316,5.79,0,.338,.103,.174,'!fff5bd');
    glow(1.316,5.705,.072,3.19,3.13,'#ff9226',.45);
    for(let a of [-1,1])glow(1.316,5.79,a*.246,1.64,1.15,'#ffbb49',.62);
    card(0,1.698,.095,.146,.42,tex(96,320,p=>{
      rect(p,0,0,96,320,'#196d60');for(const [i,s]of [...'南町二丁目'].entries())say(p,s,48,43+i*59,51,'#f5eee5');
    }),0,1,'#ffffff');
    box(-.062,3.463,0,.22,.21,.215,steel);
  });
}
function railing(x,z,len,n,rot=0){
  site(x,H,z,rot,()=>{
    for(let j=0;j<=n;j++){
      const xx=-len*.5+j*len/n;
      shadow(xx,.002,0,.557,.449,.68);
      cyl(xx,.402,0,.051,.81,pale,10);cyl(xx,.045,0,.086,.081,beam,10);
      cyl(xx,.808,0,.061,.065,trim,10);cyl(xx,.662,0,.052,.074,'#fbb448',10);
    }
    for(const yy of [.30,.755])bar([-len*.5,yy,0],[len*.5,yy,0],.039,'#c9dfdc',10);
    for(let j=0;j<n;j++){
      let cx=-len*.5+(j+.5)*len/n,w=len/n*.363;
      arc([[cx-w,.725,0],[cx-.68*w,.419,0],[cx,.366,0],[cx+.68*w,.419,0],[cx+w,.725,0]],.024,'#a0c4c6',19);
    }
  });
}
const stopTex=tex(380,356,(p,w,h)=>{
  poly(p,[[5,5],[375,5],[190,347]],'#f7fdff');poly(p,[[31,22],[349,22],[190,311]],'#e83b37');
  say(p,'止まれ',190,118,63,'#fff3cd',224);say(p,'STOP',190,180,33,'#ffe6ce',140);
});
const oneTex=tex(416,134,(p,w,h)=>{
  rect(p,0,0,w,h,'#f5f6d8');rect(p,6,6,w-12,h-12,'#2262b8');poly(p,[[26,44],[277,44],[277,20],[390,66],[277,115],[277,89],[26,89]],'#fff6da');
});
const traffic=tex(320,320,(p)=>{
  disc(p,160,160,159,'#ecdfda');disc(p,160,160,151,'#da3949');disc(p,160,160,125,'#19598c');
  line(p,[[61,60],[256,258]],'#df3549',29);
});
function roadSign(x,z,rot){
  site(x,H,z,rot,()=>{
    shadow(0,0,0,.54,.52);
    cyl(0,1.287,0,.041,2.572,trim,12);cyl(0,.087,0,.11,.17,steel);
    cyl(0,2.258,.011,.407,.067,trim,32,.407,[PI/2,0,0]);
    card(0,2.258,.053,.828,.828,traffic);
    box(0,1.626,.02,.884,.307,.058,steel);
    card(0,1.626,.054,.865,.287,oneTex);
  });
}
tower();lamp(3.827,2.066);railing(-3.60,2.748,3.135,3);railing(3.855,.204,3.39,3,PI/2);roadSign(3.846,-2.028,.821);
site(3.92,H,-3.73,.364,()=>{
  cyl(0,1.282,0,.039,2.564,silver,12);cyl(0,.095,0,.108,.19,steel);
  const s=new T.Shape();s.moveTo(-.42,.398);s.lineTo(.42,.398);s.lineTo(0,-.393);s.closePath();
  emit(new T.ExtrudeGeometry(s,{depth:.033,bevelEnabled:false}),0,2.265,.036,1,1,1,trim,0,true);
  card(0,2.265,.074,.852,.805,stopTex);
});
function poles(){
  const wire='!172035';
  function utility(x,z,high,xf){
    site(x,0,z,0,()=>{
      shadow(0,z<-5.47?0:H,0,.746,.743,.77);
      cyl(0,high/2,0,.126,high,'#7d8492',16,.098);
      cyl(0,.28,0,.182,.554,beam,16,.167);
      for(let j=0;j<7;j++)cyl(0,.636+j*.118,0,.133,.119,j%2===0?'#e5b04a':ink,12);
      for(let j=0;j<6;j++)cyl(0,high-.32-j*.745,0,.138,.051,dark,12);
      for(let j=0;j<2;j++){
        let y=high-.498-j*.784;
        box(0,y,0,.115,.112,1.903,beam);bar([0,y-.602,0],[0,y,.722],.026,steel);bar([0,y-.602,0],[0,y,-.722],.026,steel);
        for(let k of [-1,1]){
          cyl(0,y+.161,k*.791,.033,.304,dark,8);
          for(let a=0;a<3;a++)cyl(0,y+.12+a*.06,k*.791,.08,.039,trim,10);
        }
      }
      if(xf){
        for(let j of [-1,1]){
          let xx=j*.326;cyl(xx,high-1.938,0,.22,.813,'#8b96a6',12,.222,0,true);
          for(let k of [-1,1])cyl(xx,high-1.938+k*.39,0,.241,.069,beam,12);
          for(let k of [-1,1])cyl(xx,high-1.478,.107*k,.05,.177,ink,8);
          arc([[xx,high-1.46,.12],[xx,high-1.219,.33],[0,high-1.169,.802]],.016,wire,10);
        }
        box(0,high-2.299,0,1.26,.088,.149,dark);
        bar([-.078,.391,.087],[-.078,high-1.985,.087],.034,dark);
        box(0,2.8,.154,.359,.54,.198,'#778999');box(.196,3.671,.012,.296,.402,.319,beam);
        for(let j=0;j<7;j++)bar([0,2.57+j*.4,0],[.242*(j%2===0?1:-1),2.57+j*.4,0],.025,dark);
      }
    });
  }
  utility(3.72,-4.893,6.953,true);utility(-6.482,-5.855,6.345,false);
  function sag(a,b,k,r=.015){const mid=vec(a).lerp(vec(b),.5);mid.y-=k;arc([a,mid,b],r,wire,32,6);}
  for(let j=0;j<2;j++)for(let i of [-1,1]){
    sag([3.72,6.729-j*.784,-4.893+.791*i],[-6.482,6.121-j*.784,-5.855+.791*i],.648+(i+1)*.097+j*.075,.018);
  }
  sag([3.72,5.79,-4.11],[3.827,5.512,2.066],.542,.018);
  sag([3.72,5.654,-4.218],[3.827,5.456,2.066],.634,.012);
  sag([-6.482,5.313,-5.062],[-6.08,3.168,2.333],.733,.022);
  sag([-6.482,5.461,-5.062],[-6.08,3.219,2.333],.573,.013);
  for(let i=0;i<2;i++)sag([3.777,4.21+.07*i,-4.38],[2.84,3.467,-4.68],.275+.054*i,.021);
}
poles();
