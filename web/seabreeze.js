studio.build('vehicleShop',plan=>{
  const {front:f}=plan,{panel,pane,bevel,surface,ribbon,relief,floor,light,letters,sofa,bed,badge,editions}=studio;
  const pearl='#e1edf1',blue='#164875',sea='!37dcff',birch='#daae7c',edge='#7897ab';
  function breaker(x,y,z,s){
    site(x,y,z,0,()=>{
      const wave=new T.Shape();wave.moveTo(-s*.72,-s*.21);
      wave.bezierCurveTo(-s*.04,-s*.35,-s*.21,s*.42,s*.47,s*.24);
      wave.bezierCurveTo(s*.01,s*.21,s*.17,-s*.27,s*.75,s*.01);
      wave.quadraticCurveTo(s*.47,-s*.45,s*.04,-s*.16);
      wave.quadraticCurveTo(-s*.42,-s*.41,-s*.72,-s*.21);
      relief(wave,.083,'!42caff',.014,null);
      const crest=new T.Shape();crest.moveTo(-s*.51,-s*.12);
      crest.bezierCurveTo(-s*.05,s*.1,-s*.05,s*.67,s*.55,s*.30);
      crest.quadraticCurveTo(s*.11,s*.46,-s*.51,-s*.12);relief(crest,.068,'!e1ffff',.013,null);
    });
  }
  floor([[-9.39,-12.86],[9.39,-12.86],[9.39,6.44],[-9.39,6.44]],.011,'#c5cfd7');
  floor(plan.outline,.02,'#edf2f0');
  // A ruled, twist-varying shell: unequal lobes at the front and back,
  // rounded tips in plan, with an inset wood liner and a rolled silver edge.
  const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
  function section(t,dy=0){
    return samples(64,k=>{
      const x=14.62*(k-.5),z=(t*2-1)*(3.97-1.95*(2*k-1)**8)+.18;
      const y=4.41+.48*cos(.61*x+2.93*t-2.68)+.47*sin(x*.83-1.9*t+.65)+.11*z;
      return [x,y+dy,z];
    });
  }
  const shell=samples(16,t=>section(t));
  surface(shell,'#adc3ce');surface(samples(16,t=>section(t,-.27)),birch,'wood');
  for(let i=1;i<16;i+=2)arc(shell[i],.022,edge,56,5);
  for(const row of [shell[0],shell[16]]){
    ribbon(row,-.31,.072,.17,pearl);arc(row,.041,silver,72);
    arc(row.map(([x,y,z])=>[x,y-.27,z+.1]),.036,sea,72);
  }
  for(const j of [0,64]){
    const line=shell.map(row=>row[j]);arc(line,.145,pearl,24);
    arc(line.map(([x,y,z])=>[x,y-.17,z]),.05,sea,24);
  }
  // The fascia follows the same stations as the roof. No flat sign box.
  const run=shell[16],lower=run.map(([x,,z])=>[x,3.27+.12*cos(.58*x),z]);
  surface([lower,run],blue,'wood');ribbon(lower,-.09,.08,.19,pearl);
  for(let i=1;i<64;i++){
    const [x,y,z]=run[i];if(y>3.77)bar([x,lower[i][1]+.08,z+.01],[x,y-.29,z+.01],.012,'#41668a',5);
  }
  letters(.26,4.14,4.23,3.56,.79,'海风车行','!f7ffff','#78bbdc',.16);
  card(.26,3.671,4.248,2.96,.175,label('S E A   B R E E Z E    M O T O R S',null,'#dbfcff',920,70,55));
  breaker(-2.58,4.04,4.27,1.18);
  // The rear wall is trimmed to the varying soffit.
  const back=section(.1,-.04).filter(([x])=>abs(x)<6.7).map(([x,y])=>[x,y,-f+.05]);
  surface([back.map(([x,,z])=>[x,0,z]),back],blue);
  panel(0,1.49,-f+.09,13,2.98,.16,blue);
  for(let i=-18;i<=18;i++)panel(i*.337,1.45,-f+.18,.29,2.87,.04,abs(i)<5?birch:pearl,abs(i)<5?'wood':'metal');
  panel(0,1.91,-f+.224,2.48,1.41,.06,blue);breaker(0,1.988,-f+.32,1.06);
  for(const [x,z,w,,h,a] of plan.glass)site(x,0,z,a,()=>{
    pane(0,h/2,0,w,h);
    for(const y of [.096,2.56,3.35])panel(0,y,0,w+.02,y===2.56?.043:.141,.098,edge);
    const n=Math.ceil(w/1.64);
    for(let i=0;i<=n;i++)panel(w*(i/n-.5),h/2,0,.044,h,.098,'#365778');
  });
  const portal=[[-1.54,.03,0],[-1.47,1.86,0],[-1.22,2.77,0],[-.75,2.97,0],[.75,2.97,0],[1.22,2.77,0],[1.47,1.86,0],[1.54,.03,0]];
  for(const [z,r,c] of [[f,.144,pearl],[f+.113,.05,sea],[f-.18,.085,edge]])arc(portal.map(([x,y])=>[x,y,z]),r,c,48,9);
  for(const [x,z,r,y] of [[0,.22,1.5,3.31],[-4.05,.7,1.45,3.15],[3.57,.3,1.34,3.25]]){
    for(const a of [0,2.094,4.189])bar([x+cos(a)*r,y,z+sin(a)*r],[x+cos(a)*r,y+.84,z+sin(a)*r],.012,steel);
    for(const [dy,thick,c] of [[0,.071,edge],[-.056,.042,cream]])ring(x,y+dy,z,r,thick,c,[-PI/2,0,0],52);
    light(x,.03,z,2*r,2*r,'!affdff');
  }
  // Never put display copies in motorPool, targets or physics. Only one
  // full-scale exhibit per plinth at a time, including matching price totem.
  function podium(x,z,w,d,category,list,heading,px,pz){
    site(x,0,z,0,()=>{
      shadow(0,.022,0,w*1.14,d*1.13);
      bevel(0,.104,0,w,.19,d,blue,.06);bevel(0,.209,0,w-.11,.067,d-.11,pearl,.027);
      for(const s of [-1,1]){
        slat(0,.148,s*d/2,w-.24,.028,.021,sea);slat(s*w/2,.148,0,.017,.028,d-.17,sea);
      }
      shadow(0,.246,0,w*.95,d*.97,.77);
      panel(px,.451,pz,.08,.58,.07,edge);bevel(px,.774,pz,.874,.393,.067,blue);
      card(px,.493,pz+.043,.775,.133,label(category,'#164875','#d0feff',480,80,56));
    });
    const series=list.map(id=>{
      const g=group(assembly,x,0,z),[kind,n]=id.split('-');g.name=id;
      parts(g,()=>{
        badge(id,px,.774,pz+.037,.826,.33);
        if(id==='concept'){concept();return;}
        const source=kind==='bike'?bikes[+n].cycleFrame:motorPool.all[+n].body;
        const copy=source.clone();copy.position.set(0,.244,0);copy.rotation.set(0,heading,0);
        if(kind==='motor'&&district.fleet[+n].model==='helicopter'){
          const fan=motorPool.all[+n].fans.find(t=>t.tail);
          copy.children[source.children.indexOf(fan.g)].rotation.z=PI/2;
        }
        g.add(copy);
      });return g;
    });
    editions.push(series);
  }
  function concept(){
    for(const x of [-.68,.68]){
      ring(x,.556,0,.238,.075,ink);ring(x,.556,0,.159,.026,silver);
      for(let i=0;i<6;i++)bar([x,.556,0],[x+.16*cos(i*PI/3),.556+.16*sin(i*PI/3),0],.019,edge);
      for(const s of [-1,1])bar([x,.556,s*.089],[.24,.79,s*.089],.036,steel);
    }
    for(const s of [-1,1]){
      bar([.68,.56,s*.099],[.43,1.22,s*.099],.033,'#d69f52');
      bar([-.8,.73,s*.16],[-.11,.59,s*.16],.058,edge);
    }
    oval(.12,.985,0,.29,.174,.229,'#e46a49');bevel(-.39,.94,0,.66,.13,.33,ink,.05,[0,0,-.13]);
    cyl(0,.708,0,.164,.346,steel,14,.164,[PI/2,0,0]);bar([.45,1.21,-.33],[.45,1.21,.33],.028,ink);
    oval(.56,1.044,0,.102,.108,.107,cream);
  }
  podium(-4.05,.7,4.32,2.74,'汽车展区',['motor-1','motor-7','motor-0'],1.4,1.65,1.22);
  podium(3.38,.21,3.22,4.94,'飞行器展区',['motor-4','motor-9'],0,-1.24,1.99);
  podium(-4.96,-2.19,2.44,1,'摩托车展区',['concept'],0,-.83,.431);
  podium(-2.32,-2.19,2.43,1,'自行车展区',bikes.map((_,i)=>'bike-'+i),0,.824,.436);
  podium(-4.52,-8.58,7.38,4.2,'旅行系列',['motor-11','motor-10','motor-3','motor-8','motor-2','motor-6'],PI/2,-2.91,1.96);
  podium(4.48,-8.31,6.14,7.98,'航空系列',['motor-13','motor-12','motor-5'],PI/2,-2.3,3.71);
  sofa(5.88,.02,-1.76,1.62,-PI/2,'#c6dcdf');
  bevel(0,.53,-2.33,2.08,.96,.77,birch,.07,0,'wood');bevel(0,1.024,-2.33,2.13,.072,.82,pearl);
  breaker(0,.64,-1.887,.52);
  for(const s of [-1,1]){
    bed(s*5.76,4.97,4.42,.82,pearl,['#88a7ff','#f9ecdf','#9590f2']);
    const x=s*7.76,z=2.69;
    cyl(x,.32,z,.55,.62,pearl,16,.46);bar([x,.52,z],[x+.21*s,3.59,z],.152,'#9c663d',9,.089);
    for(let i=0;i<11;i++){
      const a=i*2.4,r=1.47-.05*i;
      const leaf=(t,side)=>[x+.21*s+r*t*cos(a)-side*sin(a)*sin(t*PI),3.59+(1.4+i*.19)*t-2.19*t*t,z+r*t*sin(a)+side*cos(a)*sin(t*PI)];
      surface([-.245,0,.245].map(k=>samples(8,t=>leaf(t,k))),i%2?'#378064':'#74a343','wood');
      arc(samples(6,t=>leaf(t,0)),.017,'#939c53',8,4);
    }
    for(let i=0;i<3;i++)slat(s*(1.62+i*.16),.022,4.91,.041,.013,2.86,'#6397ba');
  }
  site(5.83,.89,5.03,-.27,()=>breaker(0,.43,0,1.64));
});
