// A ground decal centered on the server's safe-zone perimeter.
function safeZoneGeometry(edges, heightAt) {
  const positions=[], coords=[], indices=[];
  const halfWidth=.46, rows=6, stride=rows+1;
  const joints=new Map(), segments=[];
  for(const [x0,z0,x1,z1] of edges){
    const length=Math.hypot(x1-x0,z1-z0);
    if(length<1e-6)continue;
    const dx=(x1-x0)/length, dz=(z1-z0)/length;
    const start={dx,dz,length}, end={dx:-dx,dz:-dz,length};
    segments.push({x0,z0,dx,dz,length,start,end});
    for(const [x,z,tip] of [[x0,z0,start],[x1,z1,end]]){
      const key=`${x},${z}`;
      if(!joints.has(key))joints.set(key,[]);
      joints.get(key).push(tip);
    }
  }
  // Miter ordinary right-angle bends so the two painted outlines meet.
  // Taper very short corners to keep the two miter cuts from crossing.
  for(const tips of joints.values()){
    if(tips.length!==2)continue;
    const [a,b]=tips;
    if(Math.abs(a.dx*b.dx+a.dz*b.dz)>.001)continue;
    a.neighbor=b;
    b.neighbor=a;
  }
  for(const {x0,z0,dx,dz,length,start,end} of segments){
    const nx=dz, nz=-dx;
    const cornerWidth=tip=>tip.neighbor?Math.min(halfWidth,tip.length*.4,tip.neighbor.length*.4):halfWidth;
    const width0=cornerWidth(start), width1=cornerWidth(end);
    const shift0=start.neighbor?(start.neighbor.dx*nx+start.neighbor.dz*nz)*width0:0;
    const shift1=end.neighbor?-(end.neighbor.dx*nx+end.neighbor.dz*nz)*width1:0;
    const steps=Math.ceil(length/.24), first=positions.length/3;
    for(let i=0;i<=steps;i++){
      const t=i/steps, along=length*t;
      const width=Math.min(halfWidth,width0+along*.6,width1+(length-along)*.6);
      for(let j=0;j<=rows;j++){
        const across=j/rows*2-1;
        const s=along+across*(shift0+(shift1-shift0)*t);
        const x=x0+dx*s+nx*across*width, z=z0+dz*s+nz*across*width;
        positions.push(x,heightAt(x,z)+.008,z);
        coords.push(along,across);
      }
      if(i===steps)continue;
      for(let j=0;j<rows;j++){
        const a=first+i*stride+j, b=a+stride;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  return {positions,coords,indices};
}

const safeZoneBorder=(()=>{
  const material=new T.ShaderMaterial({
    uniforms:{...daylightUniforms,grain:{value:noise}},
    transparent:true,depthWrite:false,depthTest:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`varying vec2 edge;varying vec3 wp;
      void main(){
        edge=uv;wp=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`${daylightShader}
      uniform sampler2D grain;
      varying vec2 edge;varying vec3 wp;
      void main(){
        vec3 grit=texture2D(grain,wp.xz*.23).rgb;
        float d=abs(edge.y);
        float aa=max(.012,.5*fwidth(edge.y));
        float phase=edge.x/.86+abs(edge.y)*.70;
        float stripeWidth=fwidth(phase);
        float stripe=1.-smoothstep(.19,.19+clamp(stripeWidth*.55,.012,.22),abs(fract(phase)-.5));
        stripe=mix(stripe,.40,smoothstep(.24,.75,stripeWidth));
        float field=1.-smoothstep(.54-aa,.54+aa,d);
        float trim=max(0.,smoothstep(.65-aa,.65+aa,d)-smoothstep(.85-aa,.85+aa,d));
        float edgeFade=1.-smoothstep(.92-aa,.99,d+(grit.r-.5)*.065);
        float chips=smoothstep(.77,.96,grit.b);
        vec3 teal=mix(vec3(.048,.36,.32),vec3(.36,.77,.60),stripe);
        vec3 paint=mix(vec3(.035,.19,.18),teal,field);
        paint=mix(paint,vec3(.84,.86,.71),trim);
        paint*=mix(.64,1.,sunPower)*mix(.80,1.06,grit.g);
        gl_FragColor=vec4(skyWash(paint,wp),edgeFade*(.95-.49*chips));
      }`
  });
  const mesh=new T.Mesh(new T.BufferGeometry(),material);
  mesh.layers.set(2);cam.layers.enable(2);mesh.visible=false;mesh.renderOrder=4;
  scene.add(mesh);
  return {
    receive(edges){
      mesh.visible=false;
      mesh.geometry.dispose();
      const data=safeZoneGeometry(Array.isArray(edges)?edges:[],floorAt);
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));
      geometry.setAttribute('uv',new T.Float32BufferAttribute(data.coords,2));
      geometry.setIndex(data.indices);
      if(data.positions.length)geometry.computeBoundingSphere();
      mesh.geometry=geometry;
    },
    active(value){mesh.visible=!!value&&mesh.geometry.index!==null&&mesh.geometry.index.count>0;}
  };
})();
