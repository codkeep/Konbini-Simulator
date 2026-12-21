// Both sides of the spawn railing share a live print. Only a change to the
// podium uploads a texture; movement snapshots don't redraw it.
const killBoard=(()=>{
  const face=tex(1152,648,()=>{}),g=face.image.getContext('2d');
  const cyan='#68fff4',pink='#ff67bb',medals=['#ffda76','#bceaff','#ff9767'];
  function paint(rows){
    rect(g,0,0,1152,648,grad(g,0,648,['#182247','#0a1126','#211634']));
    for(let x=12;x<1152;x+=24)for(let y=12;y<648;y+=24)disc(g,x,y,1.6,'#95caff25');
    g.save();g.shadowBlur=24;g.shadowColor='#22eaff';
    line(g,[[20,282],[20,62],[62,20],[748,20]],cyan,7);
    line(g,[[40,125],[40,75],[75,40],[165,40]],'#b6ffff',4);
    disc(g,122,106,48,'#fff7b9');disc(g,143,87,45,'#182247');
    star(g,145,90,30,cyan);star(g,178,64,12,'#fff5c1');
    say(g,'击杀榜',369,104,104,'#efffff',348,900,'"Microsoft YaHei UI"');
    g.shadowColor='#ff2594';
    line(g,[[1132,353],[1132,585],[1089,628],[405,628]],pink,7);
    line(g,[[772,20],[1090,20],[1132,62],[1132,258]],pink,7);
    for(let i=0;i<3;i++){
      const x=675+42*i;
      poly(g,[[x,137],[x+33,72],[x+56,72],[x+23,137]],['#733564','#cc4d98',pink][i]);
    }
    say(g,'TOP 3',949,108,75,'#ffd0e9',245,'italic 900');
    g.restore();
    line(g,[[20,312],[20,585],[63,628],[378,628]],cyan,6);
    for(let i=0;i<3;i++){
      const q=rows[i],y=243+i*146,color=medals[i];
      const band=g.createLinearGradient(53,0,1099,0);
      band.addColorStop(0,color+'48');band.addColorStop(.46,color+'0d');band.addColorStop(1,color+'24');
      rect(g,52,y-64,1048,128,band,14);
      rect(g,52,y-52,8,104,color,4);
      poly(g,[[82,y-39],[170,y-39],[170,y+22],[126,y+49],[82,y+22]],color);
      say(g,String(i+1),126,y,66,'#19192d');
      rect(g,872,y-39,4,78,color+'66');
      if(!q){
        rect(g,207,y-4,66,8,'#7d91af',4);rect(g,997,y-4,64,8,'#7d91af',4);
        continue;
      }
      g.save();g.textBaseline='middle';g.textAlign='left';g.fillStyle=i?'#f4fbff':'#fff3bc';
      g.font='bold 86px "Microsoft YaHei UI","PingFang SC",sans-serif';
      g.fillText(q.Name,205,y+3,640);
      g.textAlign='right';g.fillStyle=color;g.shadowColor=color;g.shadowBlur=14;
      g.font='900 106px Consolas,monospace';g.fillText(String(q.Score),1064,y+6,168);
      g.restore();
    }
    face.needsUpdate=true;
  }
  // Reuse the footprint of the existing street barrier, clear of the door.
  site(-3.6,H,2.748,0,()=>{
    for(const s of [-1,1]){
      const x=s*1.25;
      box(x,.66,0,.094,1.22,.112,dark);
      box(x,.824,0,.168,.208,.16,steel);
      slat(x,.824,.083,.12,.064,.01,s<0?'!52ffeb':'!ff5da4');
      shadow(x,0,0,.52,.38);
    }
    site(0,1.88,0,0,()=>{
      box(0,0,0,3.035,1.782,.134,'#273752');
      box(0,0,0,2.993,1.738,.172,ink);
      for(const s of [-1,1]){
        card(0,0,s*.089,2.928,1.647,face,s>0?0:PI);
        const tube=s<0?'!5effee':'!ff4ca8';
        slat(s*1.517,0,0,.036,1.42,.151,tube);
        for(const top of [-1,1]){
          slat(s*.755,top*.887,0,1.38,.025,.14,tube);
          box(s*1.502,top*.783,0,.089,.217,.196,steel);
          glow(s*1.473,top*.84,.112,.68,.72,s<0?'#12eeee':'#ff368b',.34);
        }
      }
    });
  });
  bake();
  const status=document.createElement('span');status.id='kill-score';status.hidden=true;
  status.setAttribute('role','status');document.getElementById('moon-status').append(status);
  let podium=[],mine;
  paint(podium);
  return function update(players,me){
    const next=[];let self;
    for(const q of players){
      if(q.Rank>=1&&q.Rank<=3)next[q.Rank-1]=q;
      if(q.ID===me)self=q;
    }
    if(next.length!==podium.length||next.some((q,i)=>q.ID!==podium[i]?.ID||q.Score!==podium[i]?.Score)){
      podium=next;paint(podium);
    }
    if(self?.Rank!==mine?.Rank||self?.Score!==mine?.Score){
      status.hidden=!self?.Rank;
      if(self){
        status.textContent=self.Score+' 分 · 第 '+self.Rank+' 名';
        if(self.Score>mine?.Score)status.animate([{color:'#fff',textShadow:'0 0 12px #ffb535'},{}],650);
      }
      mine=self;
    }
  };
})();
