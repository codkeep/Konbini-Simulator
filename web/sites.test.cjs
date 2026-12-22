const test=require('node:test');
const assert=require('node:assert/strict');
const district=require('./district.json'),line=require('./line.json');
const sites=require('./sites.cjs')(district.parcels);

test('baked site plans match source and exact occupied polygon areas',()=>{
  assert.deepEqual(JSON.parse(JSON.stringify(sites)),line.sites);
  for(const {id,outline} of sites){
    const area=outline.reduce((acc,[x,z],i)=>{
      const [a,b]=outline[(i+1)%outline.length];return acc+(x*b-z*a)/2;
    },0);
    assert.ok(Math.abs(area-20*({weaponShop:2.5,vehicleShop:4,warehouse:4.5})[id])<1e-8,id);
  }
});

test('the entire delivery ring including its rim and the swept rotor fit inside',()=>{
  const {outline,bays}=sites.find(s=>s.id==='warehouse');
  const [w,d]=outline[2];
  for(const [x,z,r] of bays){
    assert.ok(Math.abs(x)+r+.023<w&&Math.abs(z)+r+.023<d);
  }
  for(const {w,d,rotor=0} of district.fleet){
    assert.ok(bays.some(([,,r])=>r>=Math.max(Math.hypot(w,d)/2,rotor)+.18));
  }
});

// Entire development envelopes, including courtyards, displays and roof lips.
const lots={weaponShop:[23,-31.5,37.2,-21],vehicleShop:[-40.37,-40.44,-20.91,-21],warehouse:[-39.2,49.45,-21.8,64.8]};
test('no building, drive or projection crosses any painted roadway or sidewalk',()=>{
  for(const {id,x,z,solids,overhead,steps} of sites){
    const [l,n,r,s]=lots[id];
    for(const [a,b,w,d,,yaw=0] of solids){
      const dx=(Math.abs(Math.cos(yaw))*w+Math.abs(Math.sin(yaw))*d)/2;
      const dz=(Math.abs(Math.cos(yaw))*d+Math.abs(Math.sin(yaw))*w)/2;
      assert.ok(x+a-dx>=l&&x+a+dx<=r&&z+b-dz>=n&&z+b+dz<=s,id);
    }
    for(const [a,b,w,d] of [...overhead,...steps])assert.ok(x+a-w/2>=l&&x+a+w/2<=r&&z+b-d/2>=n&&z+b+d/2<=s,id);
    for(const {points,width} of line.streets)for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i],clear=width/2+.75;
      assert.ok(Math.min(ax,bx)>r+clear||Math.max(ax,bx)<l-clear||Math.min(az,bz)>s+clear||Math.max(az,bz)<n-clear,id);
    }
    for(const [a,b,w,d] of district.blocks)assert.ok(a+w/2<l||a-w/2>r||b+d/2<n||b-d/2>s,id);
  }
});
