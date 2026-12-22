// Ground solids: [x,z,width,depth,top,yaw]. Overhead adds bottom before top.
// A plot, a painted shadow and an interaction radius are never solid geometry.
module.exports=function collision(district){
  const solids=[
    [-5.65,-2.383,.182,5.68,3.08],[2.46,-2.391,.206,5.705,3.08],[-1.6,-5.198,8.302,.253,3.08],
    [-4.02,.362,3.445,.196,2.9],[1.116,.362,2.87,.196,2.9],[-1.535,-4.731,7.69,.714,2.53],
    [-1.456,-3.02,1.384,.73,1.21],[-5.107,.889,1.239,.836,2.28,.035],[-3.895,.77,.956,.529,1.1],[-2.808,.797,.649,.372,1.27,-.094],
    [-6.08,2.333,.72,.507,5.53,.18],[-3.6,2.748,3.237,.121,.99],[3.855,.204,.121,3.493,.99],
    [-6.427,-3.437,.658,3.56,1.03],[2.94,-1.749,.658,2.39,1.03],
    [-.435,-5.787,2.112,.627,1],[-4.8,-6.193,.739,.526,.78,.05],[2.836,-5.908,.739,.526,.78,-.176],
    [1.547,-5.792,1.456,.647,1.05],[-4.31,-5.741,1.492,.663,1.08]
  ];
  const shelves=[[-3.81,-2.97,1.78,.442,1.604],[.28,-2.97,1.68,.442,1.53],
    [-3.81,-1.5,1.78,.442,1.604],[.28,-1.5,1.68,.442,1.53],
    [2.139,-2.37,.442,2.89,1.5],[-3.48,-.28,1.72,.442,1.2],[.86,-.2,1.47,.442,1.14]];
  const posts=[[-6.281,1.044,.323,1.1],[-6.636,.376,.21,.77],[2.782,1.093,.373,1.14],[2.981,.421,.255,.86],
    [3.827,2.066,.19,6.2],[3.846,-2.028,.098,2.82],[3.92,-3.73,.118,2.81],[3.72,-4.893,.171,6.95],
    [-6.482,-5.855,.173,6.35],[3.14,-4.121,.179,.84],[-5.45,2.488,.179,.84],[-1.45,-3.78,.24,1.96]];
  const overhead=[[-1.6,-2.015,9.084,6.891,2.86,4.003],[-6.08,2.333,1.49,.32,3.33,5.53,.18],
    [1.24,-4.29,2.27,.95,4,4.72],[-4.53,-3.86,1.52,.68,4,5.09],[-2.855,-3.86,1.52,.68,4,5.09]];
  const heights={bath:4.87,ramen:4.34,arcade:4.65,coffee:5.78,house:5.91,shrine:4.39,pond:.4};
  for(const [id,body] of Object.entries(district.places))solids.push([...body,heights[id]]);
  for(const site of district.line.sites||[])for(const [x,z,w,d,h,a=0] of site.solids){
    solids.push([site.x+x,site.z+z,w,d,h,a]);
  }
  for(const body of district.fixtures)solids.push(body);
  for(const [x,z,r] of district.trees)posts.push([x,z,.56*r,.15+4.1*r]);
  for(const [x,z] of district.lanterns)posts.push([x,z,.154,2.77]);
  for(const [x,z] of district.gate)posts.push([x,z,.218,3.68]);
  overhead.push([11.25,-1.8,4.38,.35,2.88,3.99]);
  for(const [x,z] of district.groves)posts.push([x,z,.34,5.5]);
  for(const id of ['train','wheel','cinema','beacon','pins','fountain']){
    const [x,z]=district.targets[id];solids.push([x,z,.72,.55,1.345]);
  }
  for(const [x,z,w,d,h] of shelves)solids.push([x,z,w,d,h]);
  for(const [x,z,w,d,h,k] of district.blocks){
    if(district.landmarks.some(m=>m.x===x&&m.z===z))continue;
    if(k===7){ // wheel platform and the vertical plane of the rotating cabins
      solids.push([x,z,w,d,.76]);overhead.push([x,z,15.82,1.46,.76,16.85]);
    }else if(k===9){
      solids.push([x,z,w,d,1]);
      overhead.push([x,z,w*.83,d*.83,1,h*.49],[x,z,w*.76,d*.76,h*.49,h*1.065]);
    }else if(k<10){
      solids.push([x,z,w,d,h+.125]);
      const pad=district.helipads.some(([u,v])=>x===u&&z===v);
      if(pad){
        for(const sign of [-1,1])overhead.push([x+sign*w/2,z,.08,d,h+.125,h+.95],[x,z+sign*d/2,w,.08,h+.125,h+.95]);
      }else if(k===0||k===4)overhead.push([x,z,w+.7,d+.7,h,h+.97]);
      else{
        overhead.push([x-w*.23,z-d*.15,w*.33,d*.47,h,h+.885]);
        if(h>8)overhead.push([x+w*.3,z,.22,.22,h,h+1.32]);
      }
    }
  }
  for(const [i,[x,z,a]] of district.line.lots.entries()){
    const top=5.48+.23*((i*5+Math.floor(i/5))%6%3);
    solids.push([x,z,7.85,6.15,top,a]);
    for(let step=0;step<4;step++)overhead.push([x,z,8.65,7.42-step*1.8,top-.15+step*.405,top+.54+step*.405,a]);
  }
  // The same local base measurements position the rendered slabs in city.js.
  // Sink solid plinths to curb height. Pools keep their rims and water volumes.
  const bases={harbor:[15.8,10.2,.44],ring:[14,10,.84],market:[16.5,11.5,.44],
    dyke:[16.5,10.8,.6],water:[17,15,.36],greenhouse:[17,13,.44]};
  const floors=[];
  for(const {x,z,kind,scale:s} of district.landmarks){
    const [w,d]=district.landmarkFootprints[kind],h=bases[kind][2],level=.21,offset=level-h*s;
    floors.push([x,z,w*s,d*s,level,offset]);
    const solid=(u,v,width,depth,top)=>solids.push([x+u*s,z+v*s,width*s,depth*s,top*s+offset]);
    const upper=(u,v,width,depth,lo,hi)=>overhead.push([x+u*s,z+v*s,width*s,depth*s,lo*s+offset,hi*s+offset]);
    switch(kind){
      case 'harbor':
        solid(0,-.35,14.9,8.8,.52);solid(0,3.4,.32,.32,6.8);upper(0,3.4,5,.24,5.33,6.65);break;
      case 'water':
        solid(0,0,15.7,13.7,.45);upper(0,5.4,6.8,.75,1.21,1.39);break;
      case 'ring':
        for(const u of [-4.6,4.6])for(const sign of [-1,1]){
          solid(u,sign*3.43,.44,.69,2.4);upper(u,sign*2.87,.44,1.55,2.4,8.8);
        }
        upper(0,0,14.96,.56,1.62,16.58);upper(0,0,2.16,1.5,8.02,10.18);break;
      case 'market':
        for(let i=-3;i<=3;i++){
          const top=2.8+Math.abs(i)*.34;
          solid(i*2.15,0,1.62,7.9,top);upper(i*2.15,0,1.9,8.2,top,top+.31);
        }
        upper(0,0,1.1,1.1,2.8,7.9);upper(0,0,4.7,1.06,7.9,8.12);break;
      case 'dyke':
        for(let i=-3;i<=3;i++)solid(i*2.12,0,1.05,7.2,3.8);
        for(const u of [-7.4,7.4]){solid(u,-4.1,.26,.26,8.2);upper(u,0,.26,8.2,8.07,8.33);}
        upper(0,0,12.8,1.05,8.43,8.67);break;
      case 'greenhouse':
        for(let i=-3;i<=3;i++)solid(i*1.65,0,.36,.36,.97);
        for(const sign of [-1,1]){
          solid(0,sign*5.3,13.96,.16,.63);
          for(let i=0;i<6;i++)upper(0,sign*(5.5-i)*5.3/6,13.9,.97,.48+i*4.1/6,.62+(i+1)*4.1/6);
        }
        break;
    }
  }
  return {solids,shelves,posts,overhead,floors,bases};
};
