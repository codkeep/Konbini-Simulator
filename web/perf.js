// The game supplies presented frames and socket samples. No second render loop or socket hooks.
const gamePerf=(()=>{
  const panel=document.getElementById('game-perf'),[fps,latency]=panel.querySelectorAll('b');
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  let start=null,frames=0;
  function frame(now){
    if(start===null){start=now;return;}
    frames++;
    const elapsed=now-start;
    if(elapsed<500)return;
    const rate=frames*1000/elapsed;
    write(fps,String(Math.round(rate)));
    start=now;frames=0;
    return rate;
  }
  function net({state,rttMs,intervalMs,bufferedBytes}){
    if(panel.hidden)panel.hidden=false;
    const link=state==='stalled'?'down':rttMs>=200||bufferedBytes>=16384?'poor':
      rttMs===null||rttMs>=100||intervalMs>120?'waiting':'good';
    if(panel.dataset.link!==link)panel.dataset.link=link;
    write(latency,rttMs===null?'--':String(Math.round(rttMs)));
  }
  function reset(){
    start=null;frames=0;panel.hidden=true;write(fps,'--');write(latency,'--');
  }
  return {frame,net,reset};
})();
