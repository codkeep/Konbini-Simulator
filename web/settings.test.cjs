const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {test}=require('node:test');
const {runInNewContext}=require('node:vm');

const source=file=>readFileSync(join(__dirname,file),'utf8');
const settings=source('settings.js'),viewer=source('viewer.js');
const turnView=viewer.slice(viewer.indexOf('let lookSpeedScale='),viewer.indexOf('let tap='));
const markup=source('touch.html').match(/<input id="settings-look-speed"[^>]+>/)[0];
const sliderAttribute=name=>markup.match(new RegExp(`\\b${name}="([^"]+)"`))[1];
const storageKey='tsukimi-online:settings';

function setup(storage=new Map()){
  const elements=new Map();
  const element=id=>{
    if(!elements.has(id))elements.set(id,{attributes:{},focus(){},setAttribute(key,value){this.attributes[key]=value}});
    return elements.get(id);
  };
  const slider=Object.assign(element('settings-look-speed'),{
    min:sliderAttribute('min'),max:sliderAttribute('max'),step:sliderAttribute('step'),defaultValue:sliderAttribute('value')
  });
  Object.defineProperty(slider,'valueAsNumber',{get(){return Number(this.value)}});
  const document={getElementById:element,querySelectorAll:()=>[],addEventListener(){},pointerLockElement:null};
  const canvas={},goal={a:0,e:0};
  const noop=()=>{};
  const graphicsSettings=Object.fromEntries(['setQuality','setAuto','setEffects','setReflections','setRainDetails'].map(method=>[method,noop]));
  const api=runInNewContext(`${turnView}\n${settings}\n({turnView,settingsHud})`,{
    document,canvas,goal,clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),max:Math.max,min:Math.min,
    p:{riding:false},overview:false,maxSkyPitch:1.5,innerWidth:390,innerHeight:720,
    matchMedia:()=>({}),localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},
    graphicsSettings,foley:{setLevel:noop,setMuted:noop},desktopLook:{release:noop},touchHUD:{release:noop},clearCommands:noop
  });
  return {element,slider,hud:api.settingsHud,turn(locked){
    document.pointerLockElement=locked?canvas:null;
    goal.a=goal.e=0;
    api.turnView(12,8);
    return {...goal};
  }};
}

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);

test('moving the settings slider scales both locked mouse and drag camera deltas immediately',()=>{
  const oldSettings=new Map([[storageKey,'{"volume":0.35}']]);
  const ui=setup(oldSettings);
  assert.equal(sliderAttribute('type'),'range');
  assert.equal(ui.slider.value,'100');
  const mouse=ui.turn(true),drag=ui.turn(false);
  near(mouse.a,-12*.0028);
  near(drag.e,8*1.394/390*2.01);
  ui.hud.enter();
  for(const button of ['settings-key','touch-settings-key']){
    ui.element(button).onclick();
    assert.equal(ui.hud.opened,true);
    ui.element('settings-close').onclick();
    assert.equal(ui.hud.opened,false);
  }
  ui.slider.value='150';
  ui.slider.oninput();
  assert.equal(ui.element('settings-look-speed-value').textContent,'150%');
  assert.equal(ui.slider.attributes['aria-valuetext'],'150%');
  near(ui.turn(true).a,mouse.a*1.5);
  near(ui.turn(false).e,drag.e*1.5);
  ui.slider.onchange();
  ui.hud.leave();
  ui.hud.enter();
  assert.equal(ui.slider.value,'150');
  const reloaded=setup(oldSettings);
  assert.equal(reloaded.slider.value,'150');
  assert.equal(reloaded.element('settings-volume').value,'35');
  reloaded.element('settings-reset').onclick();
  assert.equal(reloaded.slider.value,'100');
  near(reloaded.turn(false).a,drag.a);
  assert.equal(JSON.parse(oldSettings.get(storageKey)).lookSpeed,100);
});

test('stored camera speed is validated and constrained to the slider steps',()=>{
  for(const [value,expected] of [[null,'100'],['invalid','100'],[-10,'25'],[800,'200'],[142,'140']]){
    const storage=new Map([[storageKey,JSON.stringify({lookSpeed:value})]]);
    assert.equal(setup(storage).slider.value,expected);
  }
});
