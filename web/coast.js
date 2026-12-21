const seaside=(()=>{
  const waterLevel=-.62,shore=district.coast,reflectionLevel={value:1};
  const previousSeed=seed;
  seed=84213;

  // Paint the sky once in angular coordinates. The lobe shadows are inset from
  // the sunlit edges; a second, much smaller brush breaks up the silhouettes.
  const clouds=tex(4096,1024,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,982);
    for(const [t,c] of [[0,'#204fa9'],[.34,'#276ecc'],[.64,'#369ddf'],[.84,'#7ecdf2'],[.96,'#eae6eb'],[1,'#ffdfce']])sky.addColorStop(t,c);
    rect(g,0,0,w,h,sky);
    function brush(x,y,rx,ry,color,angle=0){
      g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,angle,0,TAU);g.fill();
    }
    function streamer(x,y,r,color){
      g.fillStyle=color;g.beginPath();g.moveTo(x-r,y+7);
      g.quadraticCurveTo(x-.17*r,y-8,x+r,y-10);
      g.bezierCurveTo(x+r*.52,y-9,x+.17*r,y+6,x-r,y+7);g.fill();
    }
    for(let j=0;j<55;j++){
      const x=rnd(160,w-160),y=rnd(275,925),r=rnd(18,146);
      streamer(x,y,r,'#effaff36');streamer(x-.25*r,y+9,r*.62,'#ffffff28');
    }
    function cloud(x,y,size,tall,opacity){
      g.save();g.translate(x,y);g.scale(size,size*tall);g.globalAlpha=opacity;
      const lobes=[];
      for(let k=-5;k<=5;k++){
        const a=k*.17,r=(1-.68*abs(a))*rnd(.235,.386);
        const b=-.09-rnd(.15,.6)*Math.exp(-((a-.17)**2)*6);
        lobes.push([a,b,r],[a*.93,b*.56,r*.95],[a*.99,-.07,r*.77]);
        for(let j=0;j<7;j++){
          const t=PI+j*PI/6+rnd(-.17,.17);
          lobes.push([a+r*.85*cos(t),b+r*.83*sin(t),r*rnd(.18,.47)]);
        }
      }
      const shade=g.createLinearGradient(0,-.93,0,.13);
      for(const [t,c] of [[0,'#fff9e7'],[.27,'#fff6ee'],[.56,'#d9e9fd'],[.78,'#a8c7ec'],[.91,'#89a9de'],[1,'#abc9ec']])shade.addColorStop(t,c);
      for(const [a,b,r] of lobes)brush(a,b,r*1.04,r,'#fffbe9');
      for(const [a,b,r] of lobes)brush(a+.019,b+.024,r*1.02,r,shade);
      // A row of overlapping folds in the lower half of each cloud bank.
      for(let i=0;i<19;i++){
        const a=rnd(-.89,.89),r=rnd(.064,.21)*(1-.43*abs(a));
        const b=-rnd(.03,.38)*(1-abs(a));
        const lit=g.createLinearGradient(a-r,b-r,a+r*.42,b+r*.57);
        lit.addColorStop(0,'#fffdeb');lit.addColorStop(.21,'#f4fbff');lit.addColorStop(.26,'#d4ebfb');lit.addColorStop(1,'#92bde4');
        brush(a,b,r*1.27,r,lit,-.15);
        for(let j=0;j<4;j++)brush(a+r*(j*.43-.81),b-r*rnd(.25,.78),r*.42,r*.39,lit);
      }
      for(let i=0;i<16;i++)brush(rnd(-.98,.98),rnd(.042,.156),rnd(.08,.43),rnd(.007,.031),pick(['#b9dcf1','#e8f5fc','#a6cde7']),-.042);
      for(let i=0;i<28;i++)brush(rnd(-.9,.9),rnd(-.12,.085),rnd(.012,.083),rnd(.003,.011),'#fffeef54',-.08);
      g.restore();
    }
    for(const [i,y] of [919,842,745].entries()){
      const n=[22,10,7][i],span=w/n;
      for(let j=0;j<n;j++){
        const x=(j+.46)*span+rnd(-.09,.09)*span,r=span*rnd(.24,.45);
        const cy=y+rnd(-1,1)*[13,63,116][i],tall=rnd(.66,1.36),opacity=[.61,.82,.98][i];
        const start=seed;
        cloud(x,cy,r,tall,opacity);
        // Continue the same brush strokes on the opposite edge of the panorama.
        if(min(x,w-x)<1.45*r){
          seed=start;
          cloud(x+(x<w/2?w:-w),cy,r,tall,opacity);
        }
      }
    }
  });
  clouds.wrapS=T.RepeatWrapping;

  // Long, partially submerged headlands leave open sea between them. Draw on
  // a separate layer so the horizon stays fixed as the clouds drift past.
  const capes=tex(4096,256,(g,w,h)=>{
    for(let i=0;i<3;i++){
      const ridge=[];
      for(let x=0;x<=w;x++){
        const a=TAU*x/w,phase=i*1.51;
        const chain=.44+.35*sin(3*a+1.1)+.31*cos(5*a-.84)+.13*sin(9*a+phase)-.125*i;
        let relief=.72+.19*sin(16*a+phase)+.16*cos(29*a-phase);
        for(let k=0;k<4;k++)relief+=.09*pow(.51,k)*sin((45<<k)*a+k*8+phase);
        ridge.push(h-(139-24*i)*max(0,chain)*relief);
      }
      const tone=g.createLinearGradient(0,60,0,h);
      tone.addColorStop(0,['#98b7df','#7499c9','#557fa3'][i]);tone.addColorStop(1,['#f5dcd6','#a3c8dd','#6197ae'][i]);
      g.fillStyle=tone;g.beginPath();g.moveTo(0,h);
      for(const [x,y] of ridge.entries())g.lineTo(x,y);
      g.lineTo(w,h);g.closePath();g.fill();
      if(i!==2)continue;
      for(let x=0;x<w;x++){
        const high=h-ridge[x];if(high<2)continue;
        rect(g,x,ridge[x]-rnd(.1,1.25),1,2,'#527f9580');
        if(high>7&&rnd()<.36){
          const top=h-rnd(2,min(13,high));
          rect(g,x,top,rnd(2,5),h-top,pick(['#cee1e4','#e1dbd3','#b7cbdd','#96bed3']));
          rect(g,x,top,3,1,'#648198');
        }
      }
    }
  });
  capes.wrapS=T.RepeatWrapping;
  capes.premultiplyAlpha=true;
  const horizon=new T.Mesh(plane,new T.ShaderMaterial({
    depthWrite:false,depthTest:false,
    uniforms:{clouds:{value:clouds},capes:{value:capes},grain:{value:noise},time:movie,summer,sunlight,sunPower,twilight,moonLight},
    vertexShader:`varying vec3 ray;
      void main(){vec2 p=position.xy*2.;gl_Position=vec4(p,1.,1.);
        ray=vec3((p+projectionMatrix[2].xy)/vec2(projectionMatrix[0].x,projectionMatrix[1].y),-1.)*mat3(viewMatrix);}`,
    fragmentShader:`varying vec3 ray;uniform sampler2D clouds,capes,grain;uniform float time,summer,sunPower,twilight,moonLight;uniform vec3 sunlight;
      // Across atan's wrap, use the short angular distance for mip selection.
      vec4 panorama(sampler2D image,vec2 uv){
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
        return textureGrad(image,uv,dx,dy);
      }
      // Project onto a disc so stars do not drift with clouds or split at the panorama seam.
      float stars(vec3 d){
        vec2 cell=d.xz*(81./(1.+max(0.,d.y)));
        vec3 seed=textureLod(grain,(floor(cell)+.5)/512.,0.).rgb;
        float r=length(fract(cell)-(.17+.66*seed.xy));
        float aa=max(.012,fwidth(r));
        return smoothstep(.936,1.,seed.z)*(1.-smoothstep(.013,.033+aa,r))*min(1.,.069/aa);
      }
      void main(){
        vec3 d=normalize(ray);float u=atan(d.x,d.z)*.15915494+.5;
        float y=asin(clamp(d.y,-1.,1.));vec2 uv=vec2(u+fract(time*.00031),.044+y*.728);
        vec2 n=panorama(grain,uv*vec2(1.,.13)).rg-.5;
        uv+=n*vec2(.00062,.0024);
        vec3 c=panorama(clouds,uv).rgb;
        c=mix(c,vec3(.135,.36,.69),smoothstep(1.05,1.48,y));
        float cloud=smoothstep(.37,.97,c.r),height=smoothstep(-.06,.74,d.y);
        vec3 night=mix(vec3(.167,.243,.406),vec3(.027,.049,.143),height);
        night+=cloud*vec3(.091,.107,.155)*(.32+.68*height);
        night=mix(night,night*vec3(1.36,.48,.54)+vec3(.105,.012,.024),moonLight);
        night+=vec3(.71,.84,1.)*stars(d)*smoothstep(.05,.28,d.y)*(1.-cloud)*(.42+.58*summer);
        night+=vec3(.14,.21,.31)*pow(max(0.,dot(d,-sunlight)),28.)*(1.-moonLight);
        float sun=clamp(dot(d,sunlight),0.,1.);
        float facing=dot(vec2(d.z,-d.x),sunlight.xz);
        vec3 sunward=panorama(clouds,uv+vec2(.0014*facing,.0045*(sunlight.y-d.y))).rgb;
        float lining=max(0.,c.r-sunward.r)*smoothstep(.48,.91,c.r);
        c+=lining*vec3(.61,.32,.126);
        c=mix(c,vec3(1.,.749,.675),pow(sun,6.)*.32*(1.-.56*c.r));
        c=mix(c,vec3(1.,.876,.689),pow(sun,64.)*.54);
        float radius=length(d-sunlight);
        float core=1.-smoothstep(.030,.031+fwidth(radius),radius);
        c+=vec3(.157,.097,.045)*exp(-radius*11.);
        c=mix(vec3(.52,.63,.76)+c*.25,c,.36+.64*summer);
        c=mix(night,c,sunPower);
        float amber=twilight*(.36+.64*pow(sun,3.));
        vec3 dusk=mix(vec3(1.,.50,.31),vec3(.38,.31,.61),height);
        c=mix(c,dusk+cloud*vec3(.18,.145,.13),amber*(1.-.72*height));
        c=mix(c,vec3(1.,.991,.876),core*smoothstep(-.035,.055,sunlight.y)*(.41+.59*summer));
        float elevation=y+cameraPosition.y/760.;
        vec4 coast=panorama(capes,vec2(u,clamp(elevation*2.95,0.,1.)));
        vec3 veiled=mix(coast.rgb/max(coast.a,.001),vec3(.816,.845,.967),.09+.28*exp(-max(0.,elevation)*28.));
        veiled=mix(veiled,vec3(1.,.756,.678),.28*pow(sun,9.));
        veiled*=mix(vec3(.15,.22,.36),vec3(1.),sunPower);
        veiled+=amber*vec3(.16,.054,.019);
        c=mix(c,veiled,coast.a*step(0.,elevation)*(1.-smoothstep(45.,140.,abs(cameraPosition.y))));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  horizon.frustumCulled=false;horizon.renderOrder=-100;scene.add(horizon);
  const edges=shore.map(([x,z],i)=>{
    const [a,b]=shore[(i+1)%shore.length];
    return new T.Vector4(x,z,a-x,b-z);
  });
  // Project the elevated stretch into the water in the same light as the
  // ground atlas. A quadratic fitted to three rail samples follows the bend.
  const {bridge,track}=district.line;
  function spanPoint(i){
    const [x,z,y]=track[bridge+i],h=y-waterLevel;
    return new T.Vector2(x-h*sunlight.value.x,z-h*sunlight.value.z);
  }
  const center=spanPoint(0),left=spanPoint(-38),right=spanPoint(38);
  const axis=right.clone().sub(left).normalize(),across=new T.Vector2(axis.y,-axis.x);
  const bend=left.lerp(right,.5).sub(center).dot(across)/(38*38);
  // The sea is in the ground pass, never in its own reflection target.
  const sea=new T.Mesh(plane,new T.ShaderMaterial({
    uniforms:{grain:{value:noise},time:movie,ref:{value:reflectRT.texture},texMat:mirrorProj,reflectionLevel,
      span:{value:new T.Vector4(center.x,center.y,axis.x,axis.y)},bend:{value:bend},
      ...daylightUniforms,moonLight,edges:{value:edges},extent:{value:half}},
    vertexShader:`varying vec3 wp;varying vec4 clipCoord;uniform mat4 texMat;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);wp=world.xyz;clipCoord=texMat*world;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`varying vec4 clipCoord;varying vec3 wp;
      uniform sampler2D grain,ref;uniform float time,extent,bend,moonLight,reflectionLevel;uniform vec4 span;
      ${daylightShader}
      uniform vec4 edges[${edges.length}];
      vec3 brush(vec2 p){return texture2D(grain,p/512.).rgb-.5;}
      float coastDistance(vec2 p){
        float dsq=1.e8;
        for(int i=0;i<${edges.length};i++){
          vec2 a=p-edges[i].xy,b=edges[i].zw;
          vec2 d=a-b*clamp(dot(a,b)/dot(b,b),0.,1.);dsq=min(dsq,dot(d,d));
        }
        return sqrt(dsq);
      }
      float breaker(float distanceToWater,float offset,float width,float crest,float chop){
        float x=distanceToWater-offset-crest;
        float aa=min(1.5,fwidth(x));
        float edge=1.-smoothstep(.04,.115+aa,abs(x));
        float wet=smoothstep(-.09-aa,.13+aa,x)*(1.-smoothstep(.09,width+aa,x));
        return edge*.8+wet*smoothstep(-.27,.13,chop+.19-x/width*.47);
      }
      void main(){
        vec2 p=wp.xz;vec3 view=normalize(wp-cameraPosition);
        float dist=coastDistance(p),swell=time*1.18;
        float outer=smoothstep(-3.,.1,max(abs(p.x),abs(p.y))-extent);
        vec3 dunes=brush(p*.069),sand=brush(p*24.7),shelf=brush(p*.34);
        vec3 a=brush(p*vec2(.59,1.11)+time*vec2(.096,-.26));
        vec3 b=brush(p*vec2(1.78,4.4)+a.xy*.74+time*vec2(.21,.47));
        vec3 c=brush(p*vec2(5.,12.)+time*vec2(-.16,.86)+b.xy*.58);
        float wind=dot(p,vec2(.39,.31))+.92*a.r;
        float tide=sin(swell+.67*sin(wind))+sin(.63*swell+wind*.27)*.41;
        float beach=outer*(8.1+2.33*sin(.094*p.x+.077*p.y)+2.77*dunes.r+.54*shelf.g);
        float d=dist-beach;
        float front=d-.63*tide*outer-.39*a.x-.146*b.y;
        float aa=clamp(fwidth(d),.04,1.1);
        vec3 shore=mix(vec3(.947,.846,.732),vec3(.807,.715,.63),smoothstep(-1.97,.21,d));
        shore+=.072*dunes.g+.04*shelf.b+.079*sand.b+.03*brush(p*2.79).g;
        shore-=.13*(1.-smoothstep(.02,.64,dist));
        shore+=vec3(.12,.113,.076)*smoothstep(.33,.4,sand.r);
        vec3 depth=mix(vec3(.49,.862,.831),vec3(.058,.682,.748),smoothstep(-1.,12.,d+2.43*dunes.g));
        depth=mix(depth,vec3(.071,.388,.666),smoothstep(9.,72.,d+8.*dunes.g));
        depth=mix(depth,vec3(.117,.475,.672),.51*(1.-outer));
        depth+=vec3(.058,.107,.073)*(dunes.y+shelf.r*.36+a.b*.45);
        vec2 distort=vec2(b.r*.006+a.r*.003,.013*b.g+.007*a.b+.004*c.b);
        vec2 uv=clipCoord.xy/clipCoord.w*.5+.5;
        vec3 reflection=texture2D(ref,clamp(uv+distort,.002,.998),.6).rgb;
        float fresnel=pow(1.-clamp(-view.y,0.,1.),3.);
        float nearBay=(1.-outer)*smoothstep(0.,3.6,d);
        float refl=(.105+.18*fresnel+.36*nearBay)*smoothstep(-.24,1.3,d);
        refl*=reflectionLevel;
        vec3 water=mix(depth,reflection,refl);
        vec2 sight=view.xz/max(.001,length(view.xz));
        float bearing=dot(sight,normalize(sunlight.xz));
        float sun=pow(max(0.,bearing),21.)*sunPower;
        float moon=pow(max(0.,-bearing),32.)*smoothstep(.015,.18,-sunlight.y);
        float exposure=cloudLight(wp);
        // The water underneath the viaduct holds its cool shadow even in full sun.
        float bridgeU=dot(p-span.xy,vec2(span.w,-span.z));
        float bridgeV=dot(p-span.xy,span.zw);
        float shelter=(1.-smoothstep(2.31,4.56,abs(bridgeU-bend*bridgeV*bridgeV)))
          *(1.-smoothstep(45.,64.,abs(bridgeV)));
        exposure*=1.-shelter;
        water*=mix(vec3(.78,.82,.934),vec3(1.03,1.012,1.),exposure);
        shore*=mix(vec3(.84,.884,.972),vec3(1.02,1.,.982),exposure);
        float ribbon=sun*exp(-5.5*abs(view.y+sunlight.y));
        water+=vec3(.22,.12,.068)*ribbon*(.35+.65*exposure);
        float stroke=b.g*.49+.28*a.r+.45*c.x;
        float glint=smoothstep(.238-.097*ribbon,.324-.079*ribbon,stroke)*(.48+.5*sun);
        float facet=sin(8.1*p.y+3.8*a.x+time*1.03)+sin(4.9*p.x+1.3*p.y-time*1.34);
        float flash=smoothstep(1.63,1.86,facet)*smoothstep(.03,.29,b.b+.19*a.g);
        glint+=(.33+.94*ribbon)*flash*(1.-smoothstep(.28,1.33,fwidth(facet)));
        glint*=(.39+.61*exposure)*(1.-shelter*.66);
        float caustic=abs(sin(3.4*p.x+.49*time+5.*a.x)+sin(3.8*p.y+3.*a.y+.67*time));
        water+=vec3(.089,.083,.063)*(1.-smoothstep(.01,.124+fwidth(caustic),caustic))*(1.-smoothstep(1.,12.,d));
        water+=vec3(.13,.19,.19)*stroke+vec3(1.,.932,.794)*glint;
        float chop=c.r+b.g*.68+a.b*.21;
        float foam=breaker(front,0.,1.24,0.,chop);
        foam+=breaker(d,2.22,1.67,.58*sin(swell+2.2+wind*.28)+a.y+.22*b.z,chop+.08)*.85;
        foam+=breaker(d,5.18,1.32,.82*sin(swell+4.+wind*.22)+1.25*a.b+.33*b.y,chop-.04)*.68;
        foam+=breaker(d,9.18,1.46,1.13*sin(swell+wind*.33)+a.r+.49*b.z,chop-.114)*.43;
        foam*=mix(.23,1.,outer);
        vec3 color=mix(shore,water,smoothstep(-aa,.48+aa,front)+(1.-outer)*(1.-smoothstep(-aa,.48+aa,front)));
        color=mix(color,vec3(.97,1.,.974),clamp(foam,0.,1.));
        float horizon=smoothstep(100.,930.,dist);
        color=mix(color,mix(vec3(.413,.687,.861),vec3(.937,.773,.728),sun*.45),horizon*.8);
        color=mix(color,vec3(.86,.855,.837),smoothstep(1120.,2290.,dist));
        // Let the moon trace a cool, broken path over the waves without dimming reflected windows.
        vec3 night=color*vec3(.17,.263,.44)+reflection*refl*.49;
        float silver=moon*exp(-3.6*abs(view.y-sunlight.y))*(1.-shelter);
        vec3 moonTint=mix(vec3(.46,.68,.94),vec3(1.,.42,.23),moonLight);
        night+=moonTint*silver*(.13+.87*glint)*smoothstep(0.,3.,d);
        color=mix(night,color,sunPower);
        color+=vec3(.42,.134,.035)*twilight*(.22+sun)*(.24+.65*fresnel+glint);
        gl_FragColor=vec4(color,1.);
      }`
  }));
  sea.rotation.x=-PI/2;sea.position.y=waterLevel;sea.scale.set(6300,6300,1);sea.renderOrder=.5;foundation.add(sea);

  // Construct each run in the edge frame, with local -X pointing inland.
  // Group the repeated rail hardware by stretch for frustum culling.
  const railings=[];
  for(const {x,y:z,z:dx,w:dz} of edges){
    const length=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz),count=Math.ceil(length/2.55),pitch=length/count;
    for(let j=0;j<count;j+=18){
      const n=min(18,count-j),run=n*pitch,t=(j+n*.5)/count;
      const root=group(island,x+dx*t,0,z+dz*t);root.rotation.y=yaw;
      const fittings=group(root);railings.push({root,fittings});
      parts(root,()=>{
        slat(-.108,-.51,0,.23,1.014,run+.01,'#8294a5');
        slat(-.142,.046,0,.346,.105,run+.01,'#e6dfcf');
        slat(-.11,-.18,0,.244,.07,run,'#abbfc7');
        for(const [height,r] of [[.37,.023],[.68,.025],[1.022,.047]])bar([-.138,height,-run/2],[-.138,height,run/2],r,'#faf9f1',8);
        for(let k=0;k<n;k++){
          const z=k*pitch-run/2;
          cyl(-.138,.55,z,.054,.98,'#f5f6ef',8);
          parts(fittings,()=>{
            slat(-.138,.108,z,.208,.038,.2,'#a2b2bd');
            cyl(-.138,.163,z,.082,.099,'#f3f5ed',8);
            cyl(-.138,1.025,z,.068,.108,'#e5f2f6',8,.057);
            for(const y of [.37,.68])cyl(-.138,y,z,.065,.065,'#c0d0d8',8);
            if((j+k)%5===2){
              slat(-.206,.825,z,.031,.113,.156,'#efeeeb');
              slat(-.225,.825,z,.012,.075,.117,'#ffa441');
            }
            slat(-.131,-.278,z,.28,.509,.024,'#6d8497');
          });
        }
      });bake();
    }
  }
  seed=previousSeed;
  let surf=0;
  function update(dt){
    const radius=max(abs(p.x),abs(p.z)),u=clamp((radius-31)/79,0,1);
    const target=(overview?1:u*u*(3-2*u))*(1-moonLight.value);
    const was=summer.value;
    summer.value=overview||abs(was-target)<.001?target:was+(target-was)*(1-Math.exp(-dt*4));
    if(was!==summer.value)dirty=true;
    horizon.visible=netGame.live||summer.value>.001;
    let dist=Infinity;
    for(const {x,y:z,z:dx,w:dz} of edges){
      const f=clamp(((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz),0,1);
      dist=min(dist,Math.hypot(p.x-x-dx*f,p.z-z-dz*f));
    }
    surf=clamp(1-dist/46,0,1);
    if(dist<49||p.vehicle?.id==='rail')dirty=true;
    for(const {root,fittings} of railings){
      const d=Math.hypot(p.x-root.position.x,p.z-root.position.z);
      root.visible=overview||d<224;fittings.visible=!overview&&d<64;
    }
  }
  return {waterLevel,update,setReflections(value){reflectionLevel.value=Number(!!value);},get surf(){return surf;}};
})();
