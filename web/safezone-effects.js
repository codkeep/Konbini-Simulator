// Cover each axis-aligned boundary with a rectangular road marking.
function safeZoneGeometry(edges, heightAt) {
  const positions=[], indices=[];
  const halfWidth=.14;
  for(const [x0,z0,x1,z1] of edges){
    // Server edges are horizontal or vertical. Extend the ends by half a
    // stripe so perpendicular rectangles meet in a square corner.
    const horizontal=z0===z1&&x0!==x1, vertical=x0===x1&&z0!==z1;
    if(!horizontal&&!vertical)continue;
    const minX=Math.min(x0,x1)-halfWidth, maxX=Math.max(x0,x1)+halfWidth;
    const minZ=Math.min(z0,z1)-halfWidth, maxZ=Math.max(z0,z1)+halfWidth;
    const xSteps=Math.ceil((maxX-minX)/.13), zSteps=Math.ceil((maxZ-minZ)/.13);
    const stride=zSteps+1, first=positions.length/3;
    for(let i=0;i<=xSteps;i++){
      const x=minX+(maxX-minX)*i/xSteps;
      for(let j=0;j<=zSteps;j++){
        const z=minZ+(maxZ-minZ)*j/zSteps;
        positions.push(x,heightAt(x,z)+.008,z);
        if(i===xSteps||j===zSteps)continue;
        const a=first+i*stride+j, b=a+stride;
        indices.push(a,a+1,b,b,a+1,b+1);
      }
    }
  }
  return {positions,indices};
}

const safeZoneBorder=(()=>{
  const material=new T.ShaderMaterial({
    ...streetSurface,
    defines:{ROAD_PAINT:1},
    uniforms:{...streetSurface.uniforms,roadPaintColor:{value:new T.Vector3(.26,.64,.34)}},
    depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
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
      geometry.setIndex(data.indices);
      if(data.positions.length)geometry.computeBoundingSphere();
      mesh.geometry=geometry;
    },
    active(value){mesh.visible=!!value&&mesh.geometry.index!==null&&mesh.geometry.index.count>0;}
  };
})();
