// Fabrication tools for the district. Geometry is baked per site, not per panel.
const studio=(()=>{
  const roots=[],editions=[],plates=new Map(),up=[-PI/2,0,0];
  const finishes=new Map();
  function finish(mode){
    if(finishes.has(mode))return finishes.get(mode);
    const glass=mode==='glass';
    const mat=new T.ShaderMaterial({uniforms:{...daylightUniforms,cover,flashLights},
      transparent:glass,depthWrite:!glass,side:T.DoubleSide,forceSinglePass:true,
      vertexShader:celVert,fragmentShader:`${daylightShader}${aperture}${flashShader}
      varying vec4 paint;varying vec3 wp,wn;
      void main(){
        if(wp.y>1.04)reveal(wp);
        vec3 eye=normalize(cameraPosition-wp),n=normalize(wn);
        n*=gl_FrontFacing?1.:-1.;
        vec3 r=reflect(-eye,n);
        float horizon=smoothstep(-.38,.62,r.y),edge=pow(1.-abs(dot(n,eye)),3.);
        float day=.38+.62*sunPower;
        float shine=pow(max(0.,dot(r,sunlight)),48.)*sunPower;
        vec3 sky=mix(vec3(.20,.32,.49),vec3(.64,.85,1.),horizon)*day;
        float u=wp.x+wp.z*.87;
        vec3 c=paint.rgb*(.45+.4*sunPower+.09*n.y+.2*max(0.,dot(sunlight,n)));
        float alpha=1.;
        ${glass?`
          float streak=smoothstep(.975,1.,cos(13.*r.x+8.*r.z+5.*r.y));
          float city=step(r.y,.18+.13*sin(43.*r.x+25.*r.z));
          c=sky*(1.-.36*city)+vec3(.1,.19,.26)+.16*streak+shine;
          alpha=.145+.43*edge+.12*streak+.12*city;`:
          mode==='wood'?`
          float grain=sin(65.*u+1.5*sin(8.*u+wp.y*2.)+sin(u*27.+wp.y));
          c*=1.+.09*grain+.04*cos(180.*u+.7*grain)+.03*sin(140.*wp.y);`:
          mode==='stone'?`
          vec2 uv=wp.xz*1.23;
          vec2 grid=abs(fract(uv)-.5);
          c*=1.-.14*smoothstep(.484,.50,max(grid.x,grid.y));
          c+=.024*cos(17.*u+sin(uv.y*9.))+.068*sky+.17*shine;`:`
          float glint=pow(abs(sin(6.*r.y+1.4*r.z)),12.);
          c+=sky*(.08+.25*edge)+.09*glint+.26*shine+.014*sin(260.*wp.y)/(1.+fwidth(wp.y)*125.);`}
        c*=.82+.18*smoothstep(0.,.6,wp.y);
        gl_FragColor=vec4(skyWash(c+flashAt(wp,n),wp),alpha);
      }`});
    finishes.set(mode,mat);return mat;
  }
  function build(id,draw){
    const plan=district.line.sites.find(s=>s.id===id),root=group(island,plan.x,0,plan.z);
    root.name=id;roots.push(root);
    const oldSeed=seed;parts(root,()=>draw(plan,root));bake();seed=oldSeed;
    // Only these copies participate. The street vehicles, held weapons,
    // players and labels can share source materials with the exhibits.
    const section={value:new T.Vector4(0,0,0,0)},materials=new Map();
    const [left,back]=plan.outline[0];
    const footprint={value:new T.Vector4(plan.x,plan.z,-left,-back)};
    // Include the gun racks and recesses mounted on the armory walls, but
    // keep the free-standing displays, counter and outside gardens intact.
    const lining={value:id==='weaponShop'?.78:id==='warehouse'?.57:.27};
    root.userData.section=section;
    root.traverse(obj=>{
      const src=obj.material;
      if(!src?.isShaderMaterial||!(src.vertexShader===celVert||src.uniforms.cover))return;
      if(!materials.has(src)){
        const m=src.clone();
        m.uniforms={...src.uniforms,section,footprint,lining};
        m.fragmentShader=`#define main paintSite
          ${src.fragmentShader}
          #undef main
          uniform vec4 section,footprint;
          uniform float lining;
          void main(){
            if(section.w>0. && wp.y>.23){
              vec2 local=wp.xz-footprint.xy,edge=abs(local)-footprint.zw;
              if(max(edge.x,edge.y)<1.25){
                vec2 facing=sign(local)*section.xy*step(vec2(-lining),edge);
                float nearSide=smoothstep(.055,.33,max(facing.x,facing.y));
                float sill=mix(2.98,.23,nearSide);
                if(wp.y>sill+8.*(1.-section.w))discard;
              }
            }
            paintSite();
          }`;
        materials.set(src,m);
      }
      obj.material=materials.get(src);
    });
  }
  function revealRoom(view,yaw,amount){
    const dx=sin(yaw),dz=cos(yaw);
    for(const root of roots){
      const section=root.userData.section.value;
      if(root.name===view.room?.id&&amount>0){
        section.set(dx,dz,0,amount);
      }else section.w=0;
    }
  }
  function panel(x,y,z,w,h,d,color,mode='metal',rot=0){
    emit(cube,x,y,z,w,h,d,color,rot,false,finish(mode));
  }
  function pane(x,y,z,w,h,rot=0){emit(plane,x,y,z,w,h,1,pale,rot,false,finish('glass'));}
  function relief(points,depth,color,r=.012,mode='metal'){
    const shape=points instanceof T.Shape?points:new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:r>0,bevelSize:r,bevelThickness:r,bevelSegments:2,curveSegments:12});
    emit(geo,0,0,-depth/2,1,1,1,color,0,false,mode?finish(mode):enamel());
  }
  function bevel(x,y,z,w,h,d,c,r=.028,rot=0,mode='metal'){
    r=min(r,w*.24,h*.24,d*.24);
    const u=w/2-r,v=h/2-r;
    site(x,y,z,rot,()=>relief([[-u+r,-v],[u-r,-v],[u,-v+r],[u,v-r],[u-r,v],[-u+r,v],[-u,v-r],[-u,-v+r]],d-2*r,c,r,mode));
  }
  function surface(rows,color,mode='metal'){
    const g=new T.BufferGeometry(),indices=[],n=rows[0].length;
    g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));
    for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
      const k=j*n+i;indices.push(k-n-1,k-n,k,k-n-1,k,k-1);
    }
    g.setIndex(indices);g.computeVertexNormals();
    emit(g,0,0,0,1,1,1,color,0,false,finish(mode));
  }
  // Shared joints between adjacent shell strips give continuous normals.
  function ribbon(path,lo,hi,depth,color,mode='metal'){
    const strip=(y,z)=>path.map(([x,a,b])=>[x,a+y,b+z]);
    for(const z of [-depth/2,depth/2])surface([strip(lo,z),strip(hi,z)],color,mode);
    for(const y of [lo,hi])surface([strip(y,-depth/2),strip(y,depth/2)],color,mode);
  }
  function floor(points,y,c){
    const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
    emit(new T.ShapeGeometry(shape),0,y,0,1,1,1,c,up,false,finish('stone'));
  }
  function light(x,y,z,w,d,hex,power=.62){
    tile(x,y,z,w,d,hazeTex,0,power,hex);
  }
  // Trace the ink boundary into side faces, keeping counters (holes) open.
  // The high-resolution face is separate so thin CJK strokes stay readable.
  function letters(x,y,z,w,h,text,color,edge,italic=0){
    const W=192*text.length,H=216;
    const map=tex(W,H,(p)=>{
      p.transform(1,0,-italic,1,italic*H/2,0);
      say(p,text,W/2,H*.52,179,'white',W*.98,900,'"Microsoft YaHei"');
      p.strokeStyle='white';p.lineWidth=3;p.strokeText(text,W/2,H*.52,W*.98);
    });
    const im=map.image.getContext('2d').getImageData(0,0,W,H).data;
    const inkAt=(i,j)=>i>=0&&j>=0&&i<W&&j<H&&im[(i+j*W)*4+3]>118;
    const sides=[];
    for(let j=0;j<H;j+=3)for(let i=0;i<W;i+=3){
      if(!inkAt(i,j))continue;
      const a=i*w/W-w/2,b=h/2-j*h/H,dx=3*w/W,dy=3*h/H;
      function wall(u,v,s,t){sides.push(u,v,0,s,t,0,s,t,.087,u,v,0,s,t,.087,u,v,.087);}
      if(!inkAt(i-3,j))wall(a,b,a,b-dy);
      if(!inkAt(i+3,j))wall(a+dx,b-dy,a+dx,b);
      if(!inkAt(i,j-3))wall(a+dx,b,a,b);
      if(!inkAt(i,j+3))wall(a,b-dy,a+dx,b-dy);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(sides,3));geo.computeVertexNormals();
    emit(geo,x,y,z,1,1,1,edge,0,false,finish('metal'));
    card(x,y,z+.09,w,h,map,0,1,color);
  }
  function sofa(x,y,z,w,yaw,c){
    site(x,y,z,yaw,()=>{
      shadow(0,.009,0,w*1.32,1.3);
      bevel(0,.19,0,w,.26,.69,ink,.052);
      for(const s of [-1,1]){
        bevel(s*(w/2-.075),.4,0,.15,.47,.75,c,.067,0,null);
        bevel(s*(w-.28)*.25,.39,.06,(w-.3)/2,.18,.59,c,.06,0,null);
        bevel(s*(w-.28)*.25,.61,-.27,(w-.3)/2,.55,.17,c,.064,[-.14,0,0],null);
      }
    });
  }
  function bed(x,z,w,d,c,flowers){
    shadow(x,.009,z,w*1.35,d*1.75,.66);
    bevel(x,.23,z,w,.44,d,c,.043);slat(x,.457,z,w-.12,.035,d-.11,'#375343');
    slat(x,.102,z+d/2,w-.21,.026,.021,cream);
    for(let i=0;i<w*9;i++){
      const a=x+rnd(-.44,.44)*w,b=z+rnd(-.28,.28)*d,k=rnd(.54,.69);
      oval(a,k,b,.19,.22,.18,pick(['#467459','#638847','#83ab62']),0,stone);
      if(i%2)for(let j=0;j<4;j++)oval(a+.076*cos(j*1.6),k+.18,b+.076*sin(j*1.6),.068,.066,.068,pick(flowers),0,bud);
    }
  }
  function weapon(i,x,y,z,yaw=PI/2,angle=0,scale=1){
    const mount=group(assembly);mount.position.copy(gp(x,y,z));mount.quaternion.setFromRotationMatrix(basis);
    const g=weaponTemplates[i].model.clone();g.position.set(0,0,0);g.rotation.set(0,yaw,angle,'ZXY');
    g.scale.setScalar(scale);g.updateMatrixWorld(true);
    g.position.sub(new T.Box3().setFromObject(g,true).getCenter(v()));mount.add(g);
  }
  function badge(id,x,y,z,w,h,rot=0){
    const img=tex(384,152,()=>{}),ctx=img.image.getContext('2d');
    const paint=(title,value)=>{
      rect(ctx,0,0,384,152,'#182537');rect(ctx,12,13,6,126,'#efbd77');
      say(ctx,title,201,42,40,'#fff6df',339);say(ctx,value,201,106,56,'#ffc674',340);img.needsUpdate=true;
    };
    if(!plates.has(id))plates.set(id,[]);plates.get(id).push(paint);
    if(id==='concept')paint('海风概念摩托','非卖展品');
    card(x,y,z,w,h,img,rot);
  }
  function catalog(items){for(const item of items)for(const paint of plates.get(item.ID)||[])paint(item.Name,`${item.Price} G`);}
  function update(t){
    for(const root of roots){
      const near=Math.hypot(cam.position.x-root.position.x,cam.position.z-root.position.z)<78;
      root.visible=overview||near||cam.position.y>35;
    }
    for(const series of editions)series.forEach((g,i)=>g.visible=i===Math.floor(t/18)%series.length);
  }
  return {build,finish,panel,pane,relief,bevel,surface,ribbon,floor,light,letters,sofa,bed,weapon,badge,editions,catalog,update,revealRoom};
})();
