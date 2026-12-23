const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {test}=require('node:test');
const {runInNewContext}=require('node:vm');
const source=readFileSync(join(__dirname,'safezone-effects.js'),'utf8');
const geometry=runInNewContext(source.slice(0,source.indexOf('const safeZoneBorder'))+'\nsafeZoneGeometry');

test('the luminous ribbon follows the exact edge and samples raised pavement',()=>{
  const {positions,coords,indices}=geometry([[2,3,4,3],[4,3,4,4]],(x,z)=>x>=3?.16:0);
  assert.equal(positions.length/3,coords.length/2);
  assert.ok(indices.every(index=>index>=0&&index<positions.length/3));
  assert.ok(positions.every(Number.isFinite));
  for(let i=0;i<6;i++){
    const vertex=i*15;
    assert.equal(positions[vertex+3],2+i*.4);
    assert.equal(positions[vertex+5],3);
    assert.ok(Math.abs(positions[vertex+13]-positions[vertex+4]-.28)<1e-10);
    if(i>=3)assert.ok(positions[vertex+4]>=.185);
  }
});

test('zone glow visibility follows room state and replacing geometry disposes resources',async()=>{
  const T=await import('three');
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(),movie={value:0},sunPower={value:0};
  const api=runInNewContext(source+'\nsafeZoneBorder',{T,scene,cam,movie,sunPower,
    matchMedia:()=>({matches:false,addEventListener(){}}),floorAt:()=>0});
  const mesh=scene.children[0];
  assert.equal(mesh.visible,false);
  api.receive([[0,0,2,0]]);
  api.active(true);
  assert.equal(mesh.visible,true);
  assert.equal(mesh.material.transparent,true);
  assert.equal(mesh.material.depthWrite,false);
  assert.equal(mesh.layers.test(cam.layers),true);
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
