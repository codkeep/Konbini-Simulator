// The shop footprints are convex, counter-clockwise in X/Z. Extend the
// transition over the entrance only, not along the outside of glass walls.
function facilityView(plans){
  const rooms=plans.map(plan=>{
    const {id,x,z,outline,steps}=plan;
    const edges=outline.map(([u,v],i)=>{
      const [a,b]=outline[(i+1)%outline.length],length=Math.hypot(a-u,b-v);
      return {u,v,nx:(v-b)/length,nz:(a-u)/length};
    });
    return {id,x,z,edges,front:Math.max(...outline.map(p=>p[1])),
      door:steps[1]?.[0]||0,span:id==='warehouse'?4.24:1.45};
  });
  const view={room:null,mix:0,update};
  function update(player,live,dt){
    let room=null,target=0;
    if(live&&!player.deck&&!player.rail&&player.ground<3.5)for(const r of rooms){
      const x=player.x-r.x,z=player.z-r.z;
      if(Math.abs(x)>8||Math.abs(z)>8)continue;
      let depth=Infinity;
      for(const e of r.edges)depth=Math.min(depth,(x-e.u)*e.nx+(z-e.v)*e.nz);
      const entry=Math.min((r.span-Math.abs(x-r.door))*3,r.front+2-z,z-r.front+2);
      const t=Math.max(0,Math.min(1,Math.max(depth/.32,entry/1.16)));
      if(t>0){room=r;target=t*t*(3-2*t);break;}
    }
    // No trail of hidden scenery after a respawn, reconnect or flight.
    if(!room||room!==view.room)view.mix=0;
    view.room=room;
    view.mix+=(target-view.mix)*(1-Math.exp(-dt*13));
    if(Math.abs(target-view.mix)<.001)view.mix=target;
  }
  return view;
}
