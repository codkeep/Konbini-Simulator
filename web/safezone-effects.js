// A thin luminous ribbon follows the authoritative ground-level boundary.
function safeZoneGeometry(edges, heightAt) {
  const positions=[], coords=[], indices=[];
  const halfWidth=.27, lip=.28;
  for(const [x0,z0,x1,z1] of edges){
    const length=Math.hypot(x1-x0,z1-z0);
    if(length<1e-6)continue;
    const nx=(z1-z0)/length, nz=(x0-x1)/length;
    const steps=Math.ceil(length/.4), start=positions.length/3;
    for(let i=0;i<=steps;i++){
      const t=i/steps,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;
      // Keep the luminous strip above curbs and shallow steps.
      const height=Math.max(heightAt(x,z),heightAt(x+nx*halfWidth,z+nz*halfWidth),heightAt(x-nx*halfWidth,z-nz*halfWidth))+.025;
      positions.push(x-nx*halfWidth,height,z-nz*halfWidth,x,height,z,x+nx*halfWidth,height,z+nz*halfWidth,
        x,height,z,x,height+lip,z);
      coords.push(length*t,-1,length*t,0,length*t,1,length*t,2,length*t,3);
      if(i<steps){
        const a=start+i*5,b=a+5;
        for(const j of [0,1,3])indices.push(a+j,b+j,a+j+1,b+j,b+j+1,a+j+1);
      }
    }
  }
  return {positions,coords,indices};
}

const safeZoneBorder=(()=>{
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const material=new T.ShaderMaterial({
    uniforms:{clock:movie,sunPower,reduced:{value:Number(motion.matches)}},
    transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,
    vertexShader:`varying vec2 edge;
      void main(){edge=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float clock,sunPower,reduced;
      varying vec2 edge;
      void main(){
        float t=clock*(1.-reduced);
        float breath=.86+.14*sin(t*1.8);
        float shimmer=pow(.5+.5*cos(edge.x*1.4-t*2.2),6.);
        float d=abs(edge.y);
        float core=1.-smoothstep(.06,.23,d);
        float halo=pow(1.-smoothstep(0.,1.,d),2.);
        float opacity=(.47*core+.19*halo+.09*core*shimmer)*breath;
        // A low fading lip keeps the line readable from a shallow angle.
        if(edge.y>=2.){
          float rise=edge.y-2.;
          opacity=(.14+.06*shimmer)*pow(1.-rise,2.)*breath;
        }
        vec3 color=mix(vec3(.12,.67,.51),vec3(.56,1.,.84),mix(.45,.75,core)+.12*shimmer);
        gl_FragColor=vec4(color,opacity*mix(.95,1.12,sunPower));
      }`
  });
  motion.addEventListener?.('change',()=>material.uniforms.reduced.value=Number(motion.matches));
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
