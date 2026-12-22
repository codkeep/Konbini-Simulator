// Read-only footprint index. A segment is swept in each obstacle's local frame,
// including diagonal steps, sightline shortcuts and the ends of the arrow mesh.
function navigationMap(limit){
  const bins=new Map(),moving=[],cell=5;
  let serial=0;
  function index(x,z,w,d,a=0,height=2.7,dynamic=false){
    const c=Math.cos(a),s=Math.sin(a),u=d?w/2:w,v=d?d/2:w;
    const item={x,z,u,v,c,s,height,round:!d,last:0};
    if(dynamic){moving.push(item);return;}
    const rx=Math.abs(c)*u+Math.abs(s)*v,rz=Math.abs(s)*u+Math.abs(c)*v;
    for(let i=Math.floor((x-rx)/cell);i<=Math.floor((x+rx)/cell);i++){
      for(let j=Math.floor((z-rz)/cell);j<=Math.floor((z+rz)/cell);j++){
        const key=i*1024+j;
        if(!bins.has(key))bins.set(key,[]);
        bins.get(key).push(item);
      }
    }
  }
  function hits(b,x,z,dx,dz,r,y,dy){
    if(b.last===serial)return false;
    b.last=serial;
    const ox=x-b.x,oz=z-b.z,w=b.u+r,h=b.v+r;
    let near=0,far=1;
    if(b.round){
      const t=Math.max(0,Math.min(1,-(ox*dx+oz*dz)/(dx*dx+dz*dz||1)));
      return (ox+dx*t)**2+(oz+dz*t)**2<w*w&&y+t*dy<b.height;
    }
    const u=ox*b.c-oz*b.s,v=ox*b.s+oz*b.c,du=dx*b.c-dz*b.s,dv=dx*b.s+dz*b.c;
    if(Math.abs(du)<1e-8){if(Math.abs(u)>w)return false;}
    else{
      const a=(-w-u)/du,b=(w-u)/du;
      near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
      if(near>far)return false;
    }
    if(Math.abs(dv)<1e-8){if(Math.abs(v)>h)return false;}
    else{
      const a=(-h-v)/dv,b=(h-v)/dv;
      near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
    }
    return near<=far&&y+(dy<0?far:near)*dy<b.height;
  }
  function clear(x,z,tx,tz,r=.32,y=0,ty=0){
    if(Math.max(Math.abs(x),Math.abs(z),Math.abs(tx),Math.abs(tz))+r>limit)return false;
    const dx=tx-x,dz=tz-z,dy=ty-y;
    serial++;
    for(let i=Math.floor((Math.min(x,tx)-r)/cell);i<=Math.floor((Math.max(x,tx)+r)/cell);i++){
      for(let j=Math.floor((Math.min(z,tz)-r)/cell);j<=Math.floor((Math.max(z,tz)+r)/cell);j++){
        const list=bins.get(i*1024+j);if(!list)continue;
        for(const b of list)if(hits(b,x,z,dx,dz,r,y,dy))return false;
      }
    }
    for(const b of moving)if(hits(b,x,z,dx,dz,r,y,dy))return false;
    return true;
  }
  // Centre the bounded search on the trip, not the player. At 40 cm the
  // grid covers the full shop-to-hangar route plus room to go around it.
  const stride=289,center=144,step=.4,n=stride*stride;
  const cost=new Float32Array(n),rank=new Float32Array(n),parent=new Int32Array(n);
  const heap=new Int32Array(n),slot=new Int32Array(n);
  let size=0;
  function queue(i){
    let k=slot[i]||++size;
    while(k>1&&rank[heap[k>>1]]>rank[i]){
      heap[k]=heap[k>>1];slot[heap[k]]=k;k>>=1;
    }
    heap[k]=i;slot[i]=k;
  }
  function pop(){
    const i=heap[1],tail=heap[size--];
    let k=1;
    while(k*2<=size){
      let child=k*2;
      if(child<size&&rank[heap[child+1]]<rank[heap[child]])child++;
      if(rank[tail]<=rank[heap[child]])break;
      heap[k]=heap[child];slot[heap[k]]=k;k=child;
    }
    heap[k]=tail;slot[tail]=k;slot[i]=-1;return i;
  }
  function path(x,z,tx,tz){
    if(clear(x,z,tx,tz))return [{x,z},{x:tx,z:tz}];
    if(!clear(tx,tz,tx,tz)||!clear(x,z,x,z,radius))return [];
    const col=center-Math.round((tx-x)/(2*step)),row=center-Math.round((tz-z)/(2*step));
    if(Math.min(col,row)<1||Math.max(col,row)>=stride-1)return [];
    const origin=row*stride+col;
    const px=i=>x+((i%stride)-col)*step,pz=i=>z+(Math.floor(i/stride)-row)*step;
    size=0;slot.fill(0);cost[origin]=rank[origin]=0;queue(origin);
    for(let budget=12000;size&&budget>0;budget--){
      const i=pop(),ax=px(i),az=pz(i);
      if(Math.abs(tx-ax)<.8&&Math.abs(tz-az)<.8&&clear(ax,az,tx,tz)){
        const points=[{x:tx,z:tz}];
        // Pull the string backwards. Never smooth across an untested corner.
        let end=points[0];
        for(let k=i;k!==origin;k=parent[k]){
          const j=parent[k];
          if(!clear(px(j),pz(j),end.x,end.z,j===origin?radius:.32)){
            end={x:px(k),z:pz(k)};points.push(end);
          }
        }
        points.push({x,z});return points.reverse();
      }
      if(i<stride||i>=n-stride||i%stride===0||i%stride===stride-1)continue;
      for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
        const j=i+dz*stride+dx;
        if(slot[j]<0)continue;
        const g=cost[i]+(dx&&dz?Math.SQRT2:1)*step;
        if(slot[j]&&g>=cost[j]-.00001)continue;
        const bx=px(j),bz=pz(j);
        if(!clear(ax,az,bx,bz,i===origin?radius:.32))continue;
        cost[j]=g;rank[j]=g+1.13*Math.hypot(tx-bx,tz-bz);parent[j]=i;queue(j);
      }
    }
    return [];
  }
  return {index,clear,path,resetMoving(){moving.length=0}};
}

function townNavigationMap(){
  const map=navigationMap(district.half-.035);
  for(const {position,geometry,rotation,scale,userData} of worldGeometry.children){
    const {x,z}=position;
    if(geometry===cube)map.index(x,z,scale.x,scale.z,rotation.y,userData.top);
    else map.index(x,z,geometry.parameters.radiusTop,0,0,x===npcX&&z===npcZ?1.96:2.7);
  }
  // Use the same baked solids as local movement and the server. Layout
  // envelopes for landmarks are intentionally absent from this list.
  for(const [x,z,w,d,h,a=0] of district.line.collision.solids)map.index(x,z,w,d,a,h);
  for(const [x,z] of district.groves)map.index(x,z,.34,0);
  for(const [x,z,a] of district.line.lots)map.index(x,z,7.85,6.15,a,6);
  for(const body of district.line.water)map.index(...body,.01);
  for(const key of ['train','wheel','cinema','beacon','pins','fountain']){
    const [x,z]=district.targets[key];map.index(x,z,.72,.55);
  }
  return map;
}

function refreshNavigationMap(map){
  map.resetMoving();
  for(const b of doorBoxes)map.index((b.min.x+b.max.x)/2,entryZ,.99,.114,0,2.47,true);
  for(const m of motorPool.all)if(!m.airborne&&!m.deck&&m!==p.vehicle){
    map.index(m.x,m.z,m.spec.w,m.spec.d,m.heading,1.9,true);
  }
  for(const b of bikes)if(!b.deck&&b!==p.vehicle)map.index(b.x,b.z,.56,1.93,b.heading,1.2,true);
}
