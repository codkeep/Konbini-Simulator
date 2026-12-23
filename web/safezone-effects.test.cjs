const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {test}=require('node:test');
const {runInNewContext}=require('node:vm');
const source=readFileSync(join(__dirname,'safezone-effects.js'),'utf8');
const geometry=runInNewContext(source.slice(0,source.indexOf('const safeZoneBorder'))+'\nsafeZoneGeometry');

function vertices({positions,coords}){
  return Array.from({length:coords.length/2},(_,i)=>({
    x:positions[i*3],y:positions[i*3+1],z:positions[i*3+2],along:coords[i*2],across:coords[i*2+1]
  }));
}

test('paint stays centered on the surveyed edge and samples terrain across its width',()=>{
  const heightAt=(x,z)=>z>3.1?.16:0;
  const data=geometry([[2,3,4,3],[4,3,4,3]],heightAt);
  const points=vertices(data);
  assert.equal(data.positions.length/3,points.length);
  assert.ok(data.indices.every(index=>index>=0&&index<points.length));
  assert.ok(data.positions.every(Number.isFinite));
  assert.ok(points.some(p=>p.y>.16)&&points.some(p=>p.y<.01));
  for(const p of points){
    assert.equal(p.x,2+p.along);
    assert.equal(p.y,heightAt(p.x,p.z)+.008);
    if(p.across===0)assert.equal(p.z,3);
  }
});

test('paint outlines meet at both inner and outer bends without folding short segments',()=>{
  const data=geometry([[0,0,2,0],[2,0,2,.35],[2,.35,4,.35]],()=>0);
  const points=vertices(data);
  const firstJoint=points.filter(p=>p.along===2&&p.x<3);
  const secondLeg=points.filter(p=>p.along===0&&p.x>1&&p.x<2.2&&p.z<.2);
  assert.ok(firstJoint.length>0);
  for(const a of firstJoint){
    assert.ok(secondLeg.some(b=>Math.hypot(a.x-b.x,a.z-b.z)<1e-9),`gap at ${a.x}, ${a.z}`);
  }
  for(let i=0;i<data.indices.length;i+=3){
    const [a,b,c]=data.indices.slice(i,i+3).map(j=>points[j]);
    assert.ok((b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>0,'paint must face up');
  }
});

test('zone paint follows room state and replacing geometry disposes resources',async()=>{
  const T=await import('three');
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(),mirrorCam=cam.clone();
  const noise=new T.Texture();
  const api=runInNewContext(source+'\nsafeZoneBorder',{T,scene,cam,noise,
    daylightUniforms:{},daylightShader:'',floorAt:()=>0});
  const mesh=scene.children[0];
  assert.equal(mesh.visible,false);
  api.receive([[0,0,2,0]]);
  api.active(true);
  assert.equal(mesh.visible,true);
  assert.equal(mesh.material.transparent,true);
  assert.equal(mesh.material.depthWrite,false);
  assert.equal(mesh.material.depthTest,true);
  assert.equal(mesh.material.polygonOffset,true);
  assert.equal(mesh.material.uniforms.grain.value,noise);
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
