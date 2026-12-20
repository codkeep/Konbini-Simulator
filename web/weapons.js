const weaponModels=district.weapons.map((spec,index)=>{
  const root=group(island,spec.x,H,spec.z);
  parts(root,()=>{
    shadow(0,.006,0,1.12,.52,.72);
    if(spec.kind==='bat'){
      box(0,.095,0,.13,.13,1.22,'#a9603d');
      box(0,.095,.54,.16,.145,.19,'#d88b51');
      ring(0,.17,-.38,.105,.018,'#f2c16d',[PI/2,0,0],14);
    }else if(spec.kind==='pipe'){
      cyl(0,.095,0,.074,1.18,'#8aa2b5',14,.074,[PI/2,0,0]);
      cyl(0,.095,.48,.088,.12,'#d6e4e9',14,.088,[PI/2,0,0]);
      ring(0,.095,-.49,.077,.016,'#35495e',[PI/2,0,0],14);
    }else{
      box(0,.095,0,.12,.13,.95,'#718ca1');
      box(0,.105,.47,.34,.12,.13,'#9cb5c3');
      box(-.09,.105,.47,.12,.16,.16,'#9cb5c3');
      box(.09,.105,.47,.12,.16,.16,'#9cb5c3');
      ring(0,.177,-.43,.088,.016,'#d7e7ea',[PI/2,0,0],14);
    }
  });
  return {id:'weapon',index,name:spec.name,spec,x:spec.x,z:spec.z,reach:1.1,root,owner:0};
});
function syncWeapons(list){
  if(!list)return;
  for(const model of weaponModels){
    const state=list[model.index];
    model.owner=state?.Owner||0;
    model.root.visible=!model.owner;
  }
}
syncWeapons();
bake();
