const settingsHud=(()=>{
  const root=document.getElementById('pc-hud'),buttons=[document.getElementById('settings-key'),document.getElementById('touch-settings-key')].filter(Boolean);
  const panel=document.getElementById('settings-panel'),scrim=document.getElementById('settings-scrim');
  const close=document.getElementById('settings-close'),reset=document.getElementById('settings-reset');
  const qualityButtons=[...document.querySelectorAll('#settings-quality [data-quality]')];
  const auto=document.getElementById('settings-auto'),effects=document.getElementById('settings-effects');
  const reflections=document.getElementById('settings-reflections'),rain=document.getElementById('settings-rain');
  const lookSpeed=document.getElementById('settings-look-speed'),lookSpeedValue=document.getElementById('settings-look-speed-value');
  const volume=document.getElementById('settings-volume'),volumeValue=document.getElementById('settings-volume-value');
  const muted=document.getElementById('settings-muted'),coarse=matchMedia('(pointer:coarse)');
  const storageKey='tsukimi-online:settings';
  const defaults={quality:0,auto:true,effects:true,reflections:true,rain:true,lookSpeed:Number(lookSpeed.defaultValue),volume:.64,muted:false};
  let state={...defaults},joined=false,open=false,trigger=buttons[0];
  try{state={...state,...JSON.parse(localStorage.getItem(storageKey)||'{}')}}catch{}
  function normalize(){
    state.quality=clamp(Math.round(Number(state.quality)),0,2);
    state.auto=!!state.auto;state.effects=!!state.effects;state.reflections=!!state.reflections;state.rain=!!state.rain;
    state.volume=clamp(Number(state.volume),0,1);state.muted=!!state.muted;
  }
  function save(){try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{}}
  function applyLookSpeed(){
    const value=Number.isFinite(state.lookSpeed)?state.lookSpeed:defaults.lookSpeed;
    const step=Number(lookSpeed.step);
    state.lookSpeed=clamp(Math.round(value/step)*step,Number(lookSpeed.min),Number(lookSpeed.max));
    lookSpeedScale=state.lookSpeed/100;
    lookSpeed.value=String(state.lookSpeed);
    lookSpeedValue.textContent=`${state.lookSpeed}%`;
    lookSpeed.setAttribute('aria-valuetext',lookSpeedValue.textContent);
  }
  function apply(){
    normalize();
    applyLookSpeed();
    graphicsSettings.setQuality(state.quality);graphicsSettings.setAuto(state.auto);
    graphicsSettings.setEffects(state.effects);graphicsSettings.setReflections(state.reflections);graphicsSettings.setRainDetails(state.rain);
    foley.setLevel(state.volume);foley.setMuted(state.muted);
  }
  function render(){
    const available=joined;
    root.hidden=!available;
    if(!available)open=false;
    for(const button of buttons)button.setAttribute('aria-expanded',String(open));
    panel.hidden=!available||!open;scrim.hidden=!available||!open;
    for(const option of qualityButtons)option.setAttribute('aria-pressed',String(Number(option.dataset.quality)===state.quality));
    auto.checked=state.auto;effects.checked=state.effects;reflections.checked=state.reflections;rain.checked=state.rain;muted.checked=state.muted;
    volume.value=String(Math.round(state.volume*100));volumeValue.textContent=`${volume.value}%`;
  }
  function suspendInput(){desktopLook.release();touchHUD.release();clearCommands();}
  function openPanel(){if(!joined)return;open=true;suspendInput();render();close.focus({preventScroll:true});}
  function closePanel(){if(!open)return;open=false;render();trigger?.focus({preventScroll:true});}
  for(const button of buttons)button.onclick=()=>{trigger=button;open?closePanel():openPanel()};close.onclick=closePanel;scrim.onclick=closePanel;
  for(const option of qualityButtons)option.onclick=()=>{state.quality=Number(option.dataset.quality);state.auto=false;apply();save();render()};
  auto.onchange=()=>{state.auto=auto.checked;apply();save();render()};
  effects.onchange=()=>{state.effects=effects.checked;apply();save();render()};
  reflections.onchange=()=>{state.reflections=reflections.checked;apply();save();render()};
  rain.onchange=()=>{state.rain=rain.checked;apply();save();render()};
  lookSpeed.oninput=()=>{state.lookSpeed=lookSpeed.valueAsNumber;applyLookSpeed()};
  lookSpeed.onchange=save;
  volume.oninput=()=>{state.volume=Number(volume.value)/100;foley.setLevel(state.volume);save();render()};
  muted.onchange=()=>{state.muted=muted.checked;foley.setMuted(state.muted);save();render()};
  reset.onclick=()=>{state={...defaults};apply();save();render()};
  document.addEventListener('keydown',e=>{
    if(!open)return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closePanel();}
  },true);
  coarse.addEventListener?.('change',render);
  normalize();apply();render();
  return {enter(){joined=true;render()},leave(){joined=false;open=false;render()},get opened(){return open}};
})();
