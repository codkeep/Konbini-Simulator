studio.build('weaponShop',plan=>{
  const {panel,pane,bevel,relief,floor,light,letters,sofa,bed,weapon,badge}=studio;
  const iron='#242334',coal='#151a27',wine='#832439',scarlet='!ff3345',oak='#a85f3c',warm='!ffcc92';
  function feather(x,y,z,s){
    site(x,y,z,0,()=>{
      const pt=(u,v)=>[u*s,v*s];
      const blade=new T.Shape();blade.moveTo(...pt(-.46,-.46));
      blade.bezierCurveTo(...pt(-.39,.14),...pt(.05,.15),...pt(.53,.56));
      blade.bezierCurveTo(...pt(.45,.04),...pt(.24,.19),...pt(-.46,-.46));
      relief(blade,.055,scarlet,.009,null);
      for(let i=0;i<2;i++){
        const a=new T.Shape();a.moveTo(...pt(-.32,-.34-i*.07));
        a.quadraticCurveTo(...pt(.03,-.04-i*.16),...pt(.46-i*.19,.14-i*.27));
        a.quadraticCurveTo(...pt(.24,-.21-i*.21),...pt(-.32,-.34-i*.07));relief(a,.054,scarlet,.007,null);
      }
      bar([-.52*s,-.56*s,0],[-.3*s,-.27*s,0],.032*s,scarlet);
    });
  }
  floor([[-6.3,-3.65],[6.3,-3.65],[6.3,6.46],[-6.3,6.46]],.013,'#bbb3af');
  for(const [x,z,w,d,h] of plan.steps){
    panel(x,h/2,z,w,h,d,iron);panel(x,h-.012,z,w,.024,d,h===.18?'#897873':'#c4b5ac','stone');
    if(h<.18)slat(x,h-.016,z+d/2,w-.13,.014,.009,warm);
  }
  for(const s of [-1,1]){
    slat(.91+s*1.87,.018,5.43,.034,.01,2.03,'#f4c895');
    bed(s*5.5,2.46,.97,.97,iron,['#f68b8e','#ffbca0']);
    site(s*5.5,0,2.46,0,()=>{
      bar([0,.4,0],[.11,2.51,0],.14,'#553336',8,.082);
      for(let j=0;j<9;j++){
        const a=2.4*j,r=.8-.056*j,x=r*cos(a),z=r*sin(a),y=2.86+j*.15;
        bar([.07,1.8+j*.09,0],[x,y,z],.073,'#743f40',7,.027);
        oval(x,y,z,.72,.53,.69,pick(['#f597a7','#ffbabe','#e5778a']),0,stone);
      }
    });
  }
  bed(-3.23,4.49,3.38,.81,iron,['#e94242','#ffa393']);bed(3.85,4.49,2.64,.81,iron,['#f45151','#ffbf86']);
  // Two folded, opposing roof planes meet above a setback clerestory.
  panel(0,2.37,-3.035,8,4.74,.18,iron);
  site(-2.13,0,-3.035,0,()=>relief([[-1.87,4.68],[1.87,4.68],[1.87,6.25],[-1.87,7.12]],.17,iron));
  panel(-.22,5.35,0,.16,1.96,6.22,oak,'wood');
  for(const [x,y,w,d,a] of [[-2.35,6.79,4.6,7.42,-.224],[2.01,4.87,4.98,7.12,.109]]){
    site(x,y,0,[0,0,a],()=>{
      panel(0,-.144,0,w,.16,d,oak,'wood');panel(0,0,0,w+.1,.22,d+.1,iron);
      for(let j=-5;j<=5;j++)slat(w*j/12,.12,0,.037,.042,d,'#424253');
      for(const s of [-1,1]){
        panel(0,.03,s*d/2,w+.12,.32,.113,coal);slat(0,-.07,s*(d/2+.06),w-.38,.042,.022,scarlet);
        panel(s*w/2,0,0,.092,.31,d,iron);
      }
      for(let j=-2;j<=2;j++)cyl(j*.8,-.23,d*.44,.064,.025,cream);
    });
  }
  for(const s of [-1,1])site(s*3.91,0,0,s*PI/2,()=>{
    const top=s<0?6.95:4.84;
    panel(0,top/2,0,6.25,top,.17,coal);
    panel(-s*.5,1.75,.107,3.86,2.38,.08,oak,'wood');
    for(let j=-1;j<=1;j++)weapon(7+j,-s*.5+j*1.23,1.74,.252,PI/2,.4);
    pane(-s*.5,1.75,.43,3.86,2.38);
    for(const j of [-1,1])panel(-s*.5+j*1.95,1.75,.237,.08,2.48,.45,iron);
    for(const j of [-1,1])panel(-s*.5,1.75+j*1.2,.237,4,.09,.45,iron);
    for(let j=0;j<8;j++)panel(s*(1.66+j*.16),top/2,.18,.072,top-.14,.22,'#55515a');
    for(const j of [-1,1])slat(j*2.96,top/2,.15,.063,top-.48,.089,scarlet);
  });
  // The cantilever carries a glazed second-storey collection gallery.
  bevel(-2.26,3.17,1.92,3.67,.28,3.25,iron);
  panel(-2.21,4.69,.45,3.38,3.27,.13,oak,'wood');
  for(let j=0;j<19;j++)slat(-3.79+j*.17,4.75,.534,.032,3.18,.03,'#5b3633');
  for(const x of [-3.94,-1.77,-.6]){
    const h=6.02-.226*(x+.6);
    panel(x,h/2,3.09,.115,h,.16,iron);
  }
  for(const x of [-3.32,-2.31,-1.3]){
    weapon(x< -3?9:x< -2?8:3,x,4.7,2.65,PI/2,1.17,1.48);
    cyl(x,3.43,2.65,.41,.25,iron);cyl(x,3.572,2.65,.356,.028,warm);
    for(const d of [-.11,.11])bar([x+d,3.57,2.65],[x+d,4.6,2.65],.018,silver);
  }
  pane(-2.25,4.64,3.09,3.39,2.85);
  site(0,0,3.09,0,()=>relief([[-4,5.97],[-.54,5.97],[-.54,6.14],[-4,6.96]],.13,iron));
  for(const [x,w,i] of [[-2.21,3.16,8],[3.12,1.34,3]]){
    panel(x,.62,2.63,w,.91,.68,coal);panel(x,1.094,2.63,w,.045,.68,oak,'wood');
    panel(x,1.84,2.33,w,1.48,.054,iron);pane(x,1.96,3.06,w,2.01);
    for(const k of [-1,1])slat(x+k*w/2,1.63,3.07,.065,2.93,.12,coal);
    slat(x,1.03,3.074,w,.035,.042,warm);slat(x,2.89,3.07,w,.065,.1,iron);
    weapon(i,x,1.83,2.68,PI/2,i===3?1.13:.14,i===3?1.17:1.63);
    badge(district.weapons[i].id,x,1.232,2.96,.58,.23);
  }
  for(const x of [-.56,2.38]){
    panel(x,1.57,3.25,.23,3.14,.58,iron);slat(x,1.6,3.55,.037,2.63,.031,scarlet);
  }
  panel(1.82,3.74,3.067,4.34,1.78,.22,oak,'wood');
  // Continuous folded lintel and a raised feather, separate from the letters.
  site(0,0,3.55,0,()=>{
    relief([[-1.72,3.14],[-.2,4.41],[4.21,4.84],[4.21,3.14]],.48,iron,.043);
    relief([[-4.19,2.85],[-2.18,2.85],[-1.51,3.34],[4.36,3.34],[4.36,3.05],[-1.41,3.05],[-2.02,2.64],[-4.19,2.64]],.86,coal,.024);
    for(const [a,b] of [[[-4,2.747],[-2.11,2.747]],[[-2.11,2.747],[-1.47,3.19]],[[-1.47,3.19],[4.14,3.19]]])bar([...a,.45],[...b,.45],.029,scarlet);
    letters(1.91,3.97,.28,3.57,.825,'赤羽武器店','!fff3dc','#b7805c',.16);
    card(1.89,3.478,.3,2.98,.154,label('A K A B A N E    /    A R M O R Y',null,'#ffd3b0',880,64,51));
    feather(-.38,3.83,.315,.91);
  });
  for(const y of [3.38,5.98])bar([-3.96,y,2.65],[-4.89,y,2.65],.044,iron);
  bevel(-4.65,4.68,2.66,.7,2.56,.139,wine);feather(-4.65,5.54,2.78,.4);
  for(const [i,t] of [...'赤羽'].entries())card(-4.65,4.93-i*.62,2.74,.52,.57,label(t,null,'#fff3d0',192,192,166));
  // Three return walls with perforated backboards and individual cradles.
  const peg=tex(384,384,(p)=>{
    rect(p,0,0,384,384,'#413946');for(let i=0;i<24;i++)for(let j=0;j<24;j++)disc(p,i*16+8,j*16+8,3,'#171623');
  });
  for(const [x,z,yaw,w,items] of [[-3.55,-.3,PI/2,4.38,[0,1,2,3]],[3.55,-.96,-PI/2,3.66,[4,5,6]],[-1.7,-2.7,0,3.05,[7,8]]]){
    site(x,0,z,yaw,()=>{
      panel(0,.59,0,w,.83,.51,oak,'wood');card(0,1.94,-.159,w,2.02,peg,0,1,'#c3a998');
      for(const y of [1,2.96]){slat(0,y,0,w,.092,.54,coal);slat(0,y-.04,.263,w,.022,.021,warm);}
      items.forEach((i,j)=>{
        const u=(j+.5-items.length/2)*w/items.length;
        panel(u-w/items.length/2,1.95,0,.042,2,.46,iron);
        weapon(i,u,2,0,PI/2,i<6?1.26:.3);
        for(const k of [-1,1])bar([u+k*.09,1.88,-.15],[u+k*.09,1.88,.05],.017,silver);
        badge(district.weapons[i].id,u,1.25,.223,.59,.235);
      });
    });
  }
  site(-.82,.18,.32,0,()=>{
    shadow(0,.008,0,3.4,1.77);
    for(let i=0;i<3;i++)bevel(0,.13+.24*i,0,1.92-i*.11,.24,.89-i*.066,i===1?wine:iron);
    for(const s of [-1,1]){
      pane(0,1.07,s*.36,1.7,.7);pane(s*.85,1.07,0,.72,.7,PI/2);
      for(const k of [-1,1])bar([k*.85,.72,s*.36],[k*.85,1.42,s*.36],.015,silver);
    }
    pane(0,1.42,0,1.71,.73,[-PI/2,0,0]);weapon(9,0,1.077,0);badge('rocket',0,.52,.423,.79,.31);
    for(const x of [-.36,.36])bar([x,.72,0],[x,1.02,0],.027,silver);
  });
  sofa(3.33,.18,1.58,1.25,-PI/2,'#824338');
  bevel(1.25,.671,-2.04,2.21,.962,.614,oak,.06,0,'wood');bevel(1.25,1.17,-2.04,2.26,.082,.66,iron);
  feather(1.25,.705,-1.693,.47);feather(1.41,2.54,-2.872,1.25);
  for(const x of [-2.63,1.66]){
    slat(x,4.17,-.74,.066,.09,3.82,ink);
    for(const z of [-2.18,-1,.11,.93]){
      cyl(x,4.03,z,.104,.259,iron,12,.076);cyl(x,3.895,z,.09,.018,cream);
      light(x,.193,z,3,2.2,'!ff9664',.58);
    }
  }
  for(const [x,y,z,r] of [[-2.37,5.88,1.97,1.02],[.87,2.99,3.36,.58]])ring(x,y,z,r,.032,warm,[-PI/2,0,0],48);
  glow(1.24,2.78,2.96,4,1.94,'#ff6038',.34);
});
