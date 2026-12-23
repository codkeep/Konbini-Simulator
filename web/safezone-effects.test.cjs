const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {test}=require('node:test');
const {runInNewContext}=require('node:vm');
const source=readFileSync(join(__dirname,'safezone-effects.js'),'utf8');
const geometry=runInNewContext(source.slice(0,source.indexOf('const safeZoneBorder'))+'\nsafeZoneGeometry');

function vertices({positions}){
  return Array.from({length:positions.length/3},(_,i)=>positions.slice(3*i,3*i+3));
}

function bounds(data){
  const points=vertices(data);
  return [0,2].map(axis=>{
    const values=points.map(p=>p[axis]);
    return [Math.min(...values),Math.max(...values)].map(v=>Number(v.toFixed(7)));
  });
}

test('paint stays rectangular while individual vertices follow the ground',()=>{
  const heightAt=(x,z)=>z>3.06?.16:0;
  const data=geometry([[2,3,4,3],[4,3,4,3],[4,3,5,4]],heightAt);
  const points=vertices(data);
  assert.deepEqual(bounds(data),[[1.86,4.14],[2.86,3.14]]);
  assert.ok(data.indices.every(index=>index>=0&&index<points.length));
  assert.ok(points.some(p=>p[1]>.16)&&points.some(p=>p[1]<.01));
  for(const [x,y,z] of points)assert.equal(y,heightAt(x,z)+.008);
});

test('even short sections stay rectangular and overlap precisely at right angles',()=>{
  const edges=[[2,0,0,0],[2,0,2,.08],[2,.08,4,.08]];
  const expected=[[[-.14,2.14],[-.14,.14]],[[1.86,2.14],[-.14,.22]],[[1.86,4.14],[-.06,.22]]];
  for(const [i,edge] of edges.entries())assert.deepEqual(bounds(geometry([edge],()=>0)),expected[i]);
  const data=geometry(edges,()=>0);
  const points=vertices(data);
  for(let i=0;i<data.indices.length;i+=3){
    const [a,b,c]=data.indices.slice(i,i+3).map(j=>points[j]);
    assert.ok((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0,'paint must face up');
  }
});

test('zone marking shares the street shader and follows room visibility',async()=>{
  const T=await import('three');
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(),mirrorCam=cam.clone();
  const streetSurface={vertexShader:'street vertex',fragmentShader:'street fragment',
    uniforms:{grain:{value:new T.Texture()}}};
  const api=runInNewContext(source+'\nsafeZoneBorder',{T,scene,cam,streetSurface,floorAt:()=>0});
  const mesh=scene.children[0];
  assert.equal(mesh.visible,false);
  api.receive([[0,0,2,0]]);
  api.active(true);
  assert.equal(mesh.visible,true);
  assert.equal(mesh.material.transparent,false);
  assert.equal(mesh.material.depthWrite,false);
  assert.equal(mesh.material.depthTest,true);
  assert.equal(mesh.material.polygonOffset,true);
  assert.equal(mesh.material.fragmentShader,streetSurface.fragmentShader);
  assert.equal(mesh.material.uniforms.grain,streetSurface.uniforms.grain);
  const color=mesh.material.uniforms.roadPaintColor.value;
  assert.ok(color.y>color.x&&color.y>color.z);
  assert.equal(mesh.layers.test(cam.layers),true);
  assert.equal(mesh.layers.test(mirrorCam.layers),false);
  api.active(false);
  assert.equal(mesh.visible,false);
  api.active(true);
  assert.equal(mesh.visible,true);
  let disposed=false;
  mesh.geometry.addEventListener('dispose',()=>disposed=true);
  api.receive([]);
  api.active(true);
  assert.equal(disposed,true);
  assert.equal(mesh.visible,false);
});
