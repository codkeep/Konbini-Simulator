const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const district=require('./district.json'),line=require('./line.json');
const sites=require('./sites.cjs')(district.parcels);
const facilityView=runInNewContext(readFileSync(join(__dirname,'site-view.js'),'utf8')+'\nfacilityView');

test('shop camera opens at the porch, remains wide inside and resets outside',()=>{
  const view=facilityView(sites);
  for(const {id,x,z,outline,approach,steps} of sites){
    const front=-outline[0][1],door=steps[1]?.[0]||0;
    const player={x:x+door,z:z+front+2.1,ground:0};
    view.update(player,true,.016);
    assert.equal(view.mix,0);
    player.z-=.65;
    view.update(player,true,.016);
    assert.ok(view.mix>0&&view.mix<.5);
    player.z=z+front;
    for(let i=0;i<45;i++)view.update(player,true,1/60);
    assert.equal(view.room.id,id);
    assert.equal(view.mix,1);
    Object.assign(player,{x:approach[0],z:approach[1],downUntil:300});
    view.update(player,true,.016);
    assert.equal(view.mix,1);
    player.x=x+outline[0][0]-.1;
    view.update(player,true,.016);
    assert.equal(view.room,null);
    assert.equal(view.mix,0);
  }
});

test('curved showroom corners, higher decks, overflight and lobby keep full buildings',()=>{
  const view=facilityView(sites),{x,z,front}=sites.find(s=>s.id==='vehicleShop');
  const player={x,z,ground:0};
  for(const override of [{x:x+6.33,z:z+front-.16},{deck:1},{rail:true},{ground:8}]){
    view.update(player,true,.1);
    assert.ok(view.mix>0);
    view.update({...player,...override},true,.016);
    assert.equal(view.mix,0);
  }
  view.update(player,true,.1);
  view.update(player,false,.016);
  assert.equal(view.room,null);
  assert.equal(view.mix,0);
});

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
