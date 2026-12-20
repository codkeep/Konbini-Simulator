const navy='#153866',jade='#00afaf',verm='#ef5341',milk='#fff5d7';
function rect(p,x,y,w,h,c,r=0){p.fillStyle=c;if(!r)p.fillRect(x,y,w,h);else{p.beginPath();p.roundRect(x,y,w,h,r);p.fill();}}
function disc(p,x,y,r,c,ry=r){p.fillStyle=c;p.beginPath();p.ellipse(x,y,r,ry,0,0,TAU);p.fill();}
function line(p,pts,c,w=1){p.strokeStyle=c;p.lineWidth=w;p.beginPath();for(const [x,y]of pts)p.lineTo(x,y);p.stroke();}
function poly(p,pts,c){p.fillStyle=c;p.beginPath();for(const [x,y]of pts)p.lineTo(x,y);p.fill();}
function say(p,str,x,y,sz,c,w=4096,weight=900,face='Arial'){
  p.font=`${weight} ${sz}px ${face},"Yu Gothic","Hiragino Kaku Gothic ProN","Noto Sans CJK JP","Microsoft YaHei",sans-serif`;
  p.textAlign='center';p.textBaseline='middle';p.fillStyle=c;p.fillText(str,x,y,w);
}
function grad(p,y,h,stops){const g=p.createLinearGradient(0,y,0,y+h);stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));return g;}
function star(p,x,y,r,c){poly(p,[[x,y-r],[x+.2*r,y-.2*r],[x+r*.8,y],[x+.2*r,y+.2*r],[x,y+r],[x-.2*r,y+.2*r],[x-r*.8,y],[x-.2*r,y-.2*r]],c);}
function moon(p,x,y,r){
  p.save();p.translate(x,y);p.scale(r/100,r/100);
  disc(p,0,0,100,navy);disc(p,-8,-3,77,'#ffb631');disc(p,18,-26,72,navy);
  star(p,16,-44,22,'#ffe879');star(p,-17,-20,9,milk);star(p,56,-20,10,milk);
  poly(p,[[-25,31],[-19,-5],[4,13],[30,10],[55,-6],[62,28]],milk);
  disc(p,18,35,44,milk,30);disc(p,-1,32,4.2,navy,6);disc(p,37,32,4.2,navy,6);
  disc(p,-12,42,6,'#ff9581',3);disc(p,48,42,6,'#ff9581',3);line(p,[[12,41],[18,37],[24,41]],navy,3);
  p.restore();
}
function stripe(p,w){
  rect(p,0,0,w,256,grad(p,0,256,['#bbe4e6','#fffef2','#ffeacc']));
  rect(p,0,0,w,40,'#08c7c1');rect(p,0,43,w,9,'#126e99');
  rect(p,0,206,w,10,'#f38341');rect(p,0,221,w,35,'#00b9b1');
}
function brand(width,side=false){return tex(width,256,(p,w)=>{
  stripe(p,w);p.save();p.translate(w*.5,128);p.scale(side?.85:1,1);
  moon(p,-416,0,98);say(p,'月見マート',-22,10,133,navy,562,950,'"Yu Gothic"');
  p.strokeStyle=navy;p.lineWidth=3.3;p.strokeText('月見マート',-22,10,562);
  rect(p,292,-55,5,110,'#9dc9c5');say(p,'OPEN',390,-28,37,navy,132);say(p,'24',390,28,80,verm,128);
  p.restore();
});}
const brandTex=brand(2304),sideTex=brand(1536,true),plainBand=tex(256,256,stripe);
const towerTex=tex(512,552,(p,w,h)=>{
  rect(p,0,0,w,h,'#fff8d9');rect(p,0,0,w,36,jade);moon(p,256,194,142);say(p,'月見マート',256,398,83,navy,470,950,'"Yu Gothic"');
  p.strokeStyle=navy;p.lineWidth=3.05;p.strokeText('月見マート',256,398,470);
  rect(p,0,459,w,93,jade);say(p,'T S U K I M I   M A R T',256,506,35,'#fff',470);
});
const hoursTex=tex(512,172,(p,w,h)=>{rect(p,0,0,w,h,'#f34b39');say(p,'24',149,97,154,'#ffffdb',208);say(p,'OPEN',365,96,72,'#fffce8',196);});
function label(str,bg,fc,w=384,h=128,size=88){return tex(w,h,(p)=>{if(bg)rect(p,0,0,w,h,bg);say(p,str,w/2,h*.53,size,fc,w*.92);});}
const poster=[];
for(let i=0;i<4;i++)poster.push(tex(320,458,(p,w,h)=>{
  const bg=['#e95539','#056e87','#ffb441','#edf3dc'][i],fc=[milk,milk,'#7a271f',navy][i];
  rect(p,0,0,w,h,milk);rect(p,7,7,w-14,h-14,bg);rect(p,17,16,w-34,27,'#fff6df');
  say(p,'T S U K I M I    S E L E C T',160,31,17,navy,264);
  say(p,['淹れたて','夏のご褒美','おにぎり','新 発 売'][i],160,96,56,fc,280);
  say(p,['月見珈琲','ソフトクリーム','手巻き仕立て','いちご牛乳'][i],160,150,36,fc,268);
  p.save();p.translate(162,256);p.rotate(i%2?.15:-.12);
  disc(p,0,6,91,['#ffb151','#0da5bc','#ffe088','#ff9d99'][i]);
  if(i===0){
    poly(p,[[-59,-60],[59,-60],[44,76],[-44,76]],milk);rect(p,-65,-66,130,17,'#5d2d30',6);rect(p,-58,-75,116,14,'#5d2d30',6);moon(p,0,6,38);
  }else if(i===1){
    poly(p,[[-42,18],[42,18],[0,101]],'#eb933e');for(let j=0;j<4;j++)disc(p,0,12-j*22,60-9*j,milk,21);disc(p,9,-75,18,milk,17);
  }else if(i===2){
    p.lineWidth=37;p.strokeStyle=milk;p.beginPath();p.moveTo(0,-52);p.lineTo(-61,48);p.lineTo(61,48);p.closePath();p.stroke();p.fillStyle=milk;p.fill();rect(p,-26,-4,52,72,'#203347',4);disc(p,0,-27,13,verm);
  }else{rect(p,-43,-51,86,138,'#fffdea',10);rect(p,-42,-12,84,73,'#ed576a');rect(p,-31,-76,62,28,'#125e8b');say(p,'苺',0,25,48,milk,78);}
  p.restore();star(p,50,196,18,fc);star(p,269,302,21,fc);
  rect(p,19,365,282,74,fc,8);say(p,['100円','198円','2個 250円','150円'][i],160,407,60,bg,245);
}));
const matTex=tex(512,232,(p,w,h)=>{
  rect(p,0,0,w,h,'#163e50');rect(p,9,9,w-18,h-18,'#247874');
  for(let j=0;j<w;j+=6)rect(p,j,8,2,216,'#15485a70');
  moon(p,101,116,61);say(p,'月見マート',317,107,51,'#ffe7b8',273);say(p,'W E L C O M E',317,158,19,milk,222);
});
const curtain=tex(256,512,(p,w,h)=>{
  rect(p,0,0,w,h,'#5ba1c721');rect(p,0,0,w,h,grad(p,0,h,['#f6fff539','#f0fafa0a','#467f9e32']));
  for(const [x,w]of [[33,48],[95,14],[122,4],[283,29]])poly(p,[[x,0],[x+w,0],[x+w-178,512],[x-178,512]],'#e5ffff29');
  for(let j=0;j<88;j++)disc(p,rnd(0,w),rnd(0,h),rnd(.3,1.3),'#c8faff8a',rnd(.4,2.5));
});
const stocks=['#e85d46','#fcab48','#fae7b5','#fcdb6a','#ff8a78','#9cca82','#efebb2','#6cc7c3','#e8efed','#629fc6','#cf5153'];
const shoji=tex(768,512,(p,w,h)=>{
  rect(p,0,0,w,h,'#ffa558');for(let j=0;j<6;j++){
    let y=(j+1)*85;rect(p,0,y-84,w,82,grad(p,y-84,82,['#fff6ae','#e9ad62','#955047']));
    for(let k=0;k<23;k++){
      let x=k*33+3,H=rnd(32,55);rect(p,x,y-H-7,27,H,pick(stocks),5);rect(p,x+2,y-H-4,23,6,'#fff4d1');
      disc(p,x+13,y-H*.55,8,pick(stocks));rect(p,x+3,y-15,19,3,'#f9f6df');
    }rect(p,0,y-9,w,5,'#ffe8a5');rect(p,0,y-4,w,4,'#813e36');
  }
});
const noteBoard=tex(512,400,(p,w,h)=>{
  rect(p,0,0,w,h,'#995d46');rect(p,6,6,500,388,'#d89568');rect(p,7,8,498,61,'#175a63');say(p,'町 内 掲 示 板',256,39,33,milk,456);
  for(let j=0;j<2;j++)for(let k=0;k<4;k++){
    p.save();p.translate(74+k*121,154+j*151);p.rotate(rnd(-.07,.07));rect(p,-50,-70,100,139,pick(['#fff5e0','#d1ebee','#ffd887','#fce9cb']));
    say(p,pick(['夏祭り','お知らせ','町内会','花火大会','防 災']),0,-42,18,pick([navy,verm]),96);disc(p,0,-61,4,'#974441');
    for(let i=0;i<6;i++)rect(p,-40,-24+i*14,rnd(48,83),4,'#6b6164');p.restore();
  }
});
const grilleTex=tex(256,256,(p,w,h)=>{
  rect(p,0,0,w,h,'#adb7c0');disc(p,128,128,121,'#515c71');disc(p,128,128,110,'#222f4a');
  p.translate(128,128);
  for(let j=0;j<4;j++){p.rotate(PI/2);p.fillStyle='#495775';p.beginPath();p.ellipse(52,0,52,30,-.2,0,TAU);p.fill();}
  for(let i=12;i<119;i+=9){p.strokeStyle='#818fa0';p.lineWidth=3;p.beginPath();p.arc(0,0,i,0,TAU);p.stroke();}
  for(let i=0;i<12;i++){p.rotate(PI/6);rect(p,0,0,118,3,'#96a7b7');}disc(p,0,0,20,'#788395');
});
