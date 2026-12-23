// A ground decal centered on the server's safe-zone perimeter.
function safeZoneGeometry(edges, heightAt) {
  const positions=[], coords=[], indices=[];
  const halfWidth=.16, rows=4, stride=rows+1;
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
  // Miter ordinary right-angle bends so the painted line stays continuous.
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
        // Use the same road grain as the asphalt, at aggregate and wear scales.
        vec3 grit=texture2D(grain,wp.xz*.23).rgb;
        vec3 wear=texture2D(grain,wp.xz*.034).rgb;
        float aa=clamp(.5*fwidth(edge.y),.016,.24);
        float edgeDistance=abs(edge.y)+(wear.r-.5)*.11;
        float coverage=1.-smoothstep(.89-aa,.89+aa,edgeDistance);
        float pitting=smoothstep(.60,.82,mix(wear.g,grit.r,.54));
        vec3 green=vec3(.37,.72,.28);
        vec3 paint=green*mix(.67,1.,sunPower)*(.87+.17*grit.g+.09*wear.b);
        gl_FragColor=vec4(skyWash(paint,wp),coverage*(.96-.72*pitting));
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
