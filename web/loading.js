// Run before the large inline import map so the journey starts during download.
const gameLoading=(()=>{
  const root=document.getElementById('journey'),status=document.getElementById('journey-status');
  const count=document.getElementById('journey-count'),retry=document.getElementById('journey-retry');
  let phase='boot';
  function progress(step,total,text){
    status.textContent=text;
    count.textContent=`0${step} / 0${total}`;
    root.style.setProperty('--distance',step/total);
  }
  function fail(){
    if(phase==='idle')return;
    phase=root.dataset.phase='error';
    status.textContent='游戏加载失败，请重新载入';
    retry.hidden=false;
    document.exitPointerLock?.();
  }
  retry.onclick=()=>location.reload();
  function hide(){
    phase=root.dataset.phase='idle';
    root.setAttribute('aria-hidden','true');
    removeEventListener('error',fail);
    removeEventListener('unhandledrejection',fail);
  }
  addEventListener('error',fail);
  addEventListener('unhandledrejection',fail);
  return {
    // Yield between the synchronous geometry batches, never add a minimum wait.
    stage(step,text){
      progress(step,5,text);
      return new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
    },
    join(){
      phase=root.dataset.phase='joining';
      root.removeAttribute('aria-hidden');
      progress(1,4,'正在连接服务器');
    },
    connected(){progress(2,4,'正在加入街区')},
    sync(){progress(3,4,'正在同步场景')},
    frame(){phase='entering';progress(4,4,'正在进入游戏')},
    presented(){if(phase==='boot'||phase==='entering')hide()},
    cancel(){if(phase==='joining'||phase==='entering')hide()}
  };
})();
