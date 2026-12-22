studio.build('warehouse',plan=>{
  const {panel,pane,bevel,surface,ribbon,relief,floor,light,letters,bed,weapon}=studio;
  const navy='#172844',satin='#c0cddd',brass='#dbac67',moon='!ffda85',ice='!5cffff';
  const [side,end]=plan.outline[2];
  function crescent(x,y,z,r){
    const shape=new T.Shape();shape.moveTo(0,r);
    shape.bezierCurveTo(-1.64*r,.94*r,-1.06*r,-1.65*r,.87*r,-.46*r);
    shape.bezierCurveTo(-.02*r,-.71*r,-.62*r,.27*r,0,r);
    site(x,y,z,0,()=>{
      relief(shape,.092,moon,.012,null);
      for(const [u,t,k] of [[.22,.46,.14],[.61,.17,.087]])site(u*r,t*r,0,0,()=>{
        const a=k*r;relief([[0,a*1.6],[a*.28,a*.3],[a,0],[a*.28,-a*.3],[0,-a*1.6],[-a*.28,-a*.3],[-a,0],[-a*.28,a*.3]],.05,moon,.004,null);
      });
      const orbit=Array.from({length:33},(_,i)=>[1.36*r*cos(i*PI/16),r*(.225*sin(i*PI/16)+.23*cos(i*PI/16)-.25),.14*sin(i*PI/16)]);
      arc(orbit,.03,satin,40);
    });
  }
  floor([[-8,-4.78],[8,-4.78],[8,10.23],[-8,10.23]],.01,'#aebfc9');
  floor(plan.outline,.016,'#657994');
  const arch=(z,dy=0)=>plan.arch.map(([x,y])=>[x,y+dy,z]);
  // Continuous barrel roof, two full-length skylights and seven open trusses.
  for(const [l,r,mode] of [[0,9,'metal'],[9,13,'glass'],[13,19,'metal'],[19,23,'glass'],[23,32,'metal']]){
    const cut=z=>arch(z).slice(l,r+1);
    surface([cut(-4.86),cut(5.52)],mode==='glass'?sky:'#7895b6',mode);
    if(mode==='metal')surface([arch(-4.86,-.085).slice(l,r+1),arch(5.52,-.085).slice(l,r+1)],'#637998');
  }
  for(let i=1;i<32;i+=2){
    const [x,y]=plan.arch[i];bar([x,y,-4.9],[x,y,5.56],.052,satin);
  }
  for(const z of [-4.76,-3,-1.2,.6,2.4,4.2,5.51]){
    const front=z===5.51;
    ribbon(arch(z),-.21,front?.17:.082,front?.32:.16,satin);
    ribbon(arch(z),-.29,-.19,.19,navy);
    if(front){
      arc(arch(z+.175,.033),.041,moon,56);
      ribbon(arch(z-.2),-.88,-.74,.18,satin);
      for(let i=1;i<32;i++){
        const [x,y]=plan.arch[i],[u,v]=plan.arch[i-1];
        bar([x,y-(i%2?.78:.23),z-.19],[u,v-(i%2?.23:.78),z-.19],.051,satin);
      }
    }
  }
  for(const s of [-1,1])site(s*(side-.1),0,0,s*PI/2,()=>{
    panel(0,1.32,0,2*end,2.64,.196,navy);
    pane(0,3.45,0,2*end,1.77);
    for(let j=-2;j<=2;j++){
      panel(j*2.2,2.23,0,.175,4.46,.29,navy);
      slat(j*2.13,2.1,.153,.07,3.85,.032,moon);
    }
    for(const y of [.22,2.47,4.32])panel(0,y,0,2*end,.16,.249,satin);
    for(let i=-31;i<=31;i++)slat(i*.14,1.39,.13,.042,1.94,.071,'#455579');
  });
  for(const s of [-1,1]){
    bevel(s*4.48,2.22,end-.23,.45,4.44,.46,navy,.046);
    for(const y of [.73,3.78])slat(s*4.48,y,end+.011,.134,.98,.031,moon);
    for(const y of [.18,4.22])panel(s*4.48,y,end-.23,.49,.17,.5,satin);
    bar([s*4.48,3.1,end-.23],[s*4.48,4.03,5.41],.107,satin,8);
    bed(s*6.57,6.77,2.92,1.07,navy,['#fff3cd','#8aafff','#ffffed']);
    cyl(s*6.62,.38,4.12,.51,.72,navy,12,.42);
    for(let i=0;i<5;i++)oval(s*6.62,.98+i*.55,4.12,.71-i*.108,.72,.71-i*.108,i%2?'#437c57':'#62824b',0,stone);
    slat(s*4.67,.018,7.74,.083,.01,4.89,'#f7d189');
    for(let i=0;i<8;i++)slat(s*4.19,.024,5.56+i*.56,.69,.009,.22,i%2?navy:brass,-s*.41);
  }
  // The open arch carries a suspended nameboard, never a door or a facade.
  site(0,0,5.19,0,()=>{
    const crown=plan.arch.slice(3,-3).map(([x,y])=>[x,y-.59]);
    relief([[-4.62,4.13],...crown,[4.62,4.13]],.24,navy,.025);
    for(let j=-21;j<=21;j++){
      const x=j*.19,h=2.39-.112*x*x;
      panel(x,4.18+h/2,.126,.029,h,.025,'#425573');
    }
    panel(0,4.147,.11,9.38,.192,.33,satin);
    for(const s of [-1,1])slat(s*2.84,4.28,.197,2.36,.049,.04,moon);
    crescent(-2.12,5.117,.364,.815);
    letters(.741,5.193,.32,3.81,1.122,'月见仓库','!ffdf92','#99662a');
    card(.761,4.549,.359,3.45,.227,label('T S U K I M I    W A R E H O U S E',null,'#fff8df',930,80,62));
  });
  site(0,0,.09-end,0,()=>{
    relief([[-side,0],...plan.arch.slice(2,-2).map(([x,y])=>[x,y-.21]),[side,0]],.173,navy);
    for(let i=-23;i<=23;i++)slat(i*.2,2.31,.096,.036,4.56,.048,'#405574');
    crescent(0,4.58,.22,.992);
    for(let j=-3;j<=3;j++){
      const x=j*1.34;
      if(abs(j)===2){
        panel(x,1.61,.21,1.32,3.18,.307,navy);
        for(let k=0;k<3;k++){
          panel(x,.55+k*.93,.26,1.24,.042,.35,brass);
          weapon([7,8,3][k],x,1.01+k*.93,.33,PI/2,.28);
        }
        pane(x,1.79,.47,1.28,2.69);
      }else for(let k=0;k<3;k++){
        bevel(x,.53+k*1.025,.238,1.29,.983,.317,k%2?'#71849e':'#8294aa');
        panel(x,.69+k*1.025,.412,.37,.071,.045,navy);slat(x+.48,.59+k*1.025,.42,.041,.28,.022,moon);
      }
      panel(x,3.18,.26,1.33,.093,.43,brass);
    }
  });
  for(const s of [-1,1])site(s*4.39,0,2.95,-s*PI/2,()=>{
    bevel(0,1.18,0,1.45,2.33,.42,navy);panel(0,1.31,.224,1.21,1.65,.09,satin);
    card(0,1.52,.276,1.13,.75,label(s<0?'出入库':'车位管理','#183c61','#fff2d9',448,220,80));
    for(let j=0;j<4;j++)slat(0,.63+j*.11,.29,.93,.046,.041,j===3?ice:steel);
  });
  // All marks are flush with the slab. No podium edges under wheels or skids.
  const [,z,r]=plan.bays[2];
  cyl(0,.016,z,r,.012,'#456080',80);
  for(const [radius,c] of [[r,moon],[r-.13,ice],[r-.26,navy]])ring(0,.025,z,radius,.023,c,[-PI/2,0,0],80);
  for(const [x,z] of plan.bays.slice(0,2)){
    for(const s of [-1,1])for(let j=0;j<7;j++)if(j!==3)slat(x+s*1.24,.029,z-2.24+j*.73,.054,.011,.45,ice);
    tile(x,.039,z+1.6,1.65,.48,label(x<0?'A   轻型区':'B   汽车区','#23445e','#ffdc8f',460,125,70));
  }
  tile(0,.039,z,3.62,.66,label('载具交付区',null,'#d6fffa',846,146,120));
  for(const z of [5.48,7.04,8.6])for(const s of [-1,1])slat(s*.49,.023,z,1.16,.012,.137,'#ffdda3',s*.47);
  for(const x of [-2.4,2.4])for(const z of [-1.49,1.87]){
    bar([x,4.91,z],[x,6.54,z],.028,steel);cyl(x,4.87,z,.234,.33,navy,8,.131);
    cyl(x,4.69,z,.19,.041,cream,8);ring(x,4.76,z,.58,.033,moon,[-PI/2,0,0],8);
    light(x,.044,z,3.51,4.23,'!baf6ff',.75);
  }
  for(const x of [-1.38,1.38])bar([x,4.13,2.8],[x,6.87,2.8],.031,steel);
  bevel(0,3.995,2.8,3.69,.73,.19,brass);card(0,3.995,2.902,3.58,.627,label('﹀   载具交付区   ﹀','#152a44','#ffe895',876,150,109));
});
