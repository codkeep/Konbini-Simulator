const fs = require('node:fs');
const path = require('node:path');
process.chdir(__dirname);
const text = file => fs.readFileSync(file,'utf8');
const pack = s => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64');
const three = 'node_modules/three/';
const gameVersion = process.env.VERSION?.trim() || 'dev';
if (!/^[A-Za-z0-9][A-Za-z0-9._+-]*$/.test(gameVersion)) throw new Error('Invalid VERSION');
const imports = {
  'three/capsule':pack(text(three+'examples/jsm/math/Capsule.js')),
  'three/octree':pack(text(three+'examples/jsm/math/Octree.js').replaceAll('../math/Capsule.js','three/capsule')),
  'three/core': pack(text(three+'build/three.core.min.js')),
  'three': pack(text(three+'build/three.module.min.js').replaceAll('./three.core.min.js','three/core'))
};
const online=true;
const modules=['scene','print','ground','shop','street',...(online?['fleet']:[]),'garden','weather','actor','sound','play','ride','prompt',...(online?['infected','zombies','player-motion','safezone-effects','online','touch']:[]),'viewer'];
modules.splice(modules.indexOf('weather'),0,'district','armory','weapons','ordnance','city','road-coach','motors','site-view','architecture','akabane','seabreeze','hangar');
modules.splice(modules.indexOf('online'),0,'suburbs','coast','breeze','commuter','railway','perf','scoreboard','nav-route','nav-effects','navigation','economy','lobby');
modules.push('settings','changelog');
const district=JSON.parse(text('district.json'));
district.line=require('./railpath.cjs')(district);
district.line.sites=require('./sites.cjs')(district.parcels);
district.line.collision=require('./collision.cjs')(district);
for(const {id,approach} of district.line.sites)district.facilities[id]=approach;
fs.writeFileSync('line.json',JSON.stringify(district.line)+'\n');
const stages={scene:'正在搭建便利店',district:'正在铺设街区',suburbs:'正在铺设海岸铁路',online:'正在绘制画面'};
let step=1;
const app = 'const district='+JSON.stringify(district)+';\n'+modules.map(s=>{
  const stage=stages[s]?`await gameLoading.stage(${++step},'${stages[s]}');\n`:'';
  return stage+text(s+'.js');
}).join('\n');
let lobby='',loading=text('loading.html');
if(online){
  const dir=path.resolve('node_modules/lucide');
  const icons=require(dir);
  const lobbySource=(text('lobby.html')+text('touch.html')+text('economy.html')).replaceAll('__GAME_VERSION__',gameVersion);
  const withIcons=source=>source.replace(/\{\{(\w+)\}\}/g,(_,key)=>`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[key].map(([tag,props])=>`<${tag} ${Object.entries(props).map(([k,v])=>`${k}="${v}"`).join(' ')}/>`).join('')}</svg>`);
  lobby=withIcons(lobbySource);
  loading=withIcons(loading);
  lobby+=`<!-- ${text(dir+'/LICENSE')} -->`;
}
const html = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>${online?'月见便利店 · 雨夜街角':'月見マート ・ 雨の帰り道'}</title><link rel="icon" href="data:,">
<style>*{margin:0;padding:0;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}html,body,canvas{width:100%;height:100%;overflow:hidden;touch-action:none;overscroll-behavior:none}body{background:#101630}canvas{display:block;cursor:grab;outline:0}canvas:active{cursor:grabbing}
${text('loading.css')}</style></head><body>
${loading}
<script>${text('loading.js')}</script>
<style>${text('prompt.css')}${online?text('lobby.css')+text('touch.css')+text('moon.css')+text('economy.css'):''}</style>
<!-- ${text(three+'LICENSE')} -->
<script type="importmap">${JSON.stringify({imports})}</script>
<canvas tabindex="0" aria-label="雨の夜、街角の月見マート"></canvas>
<div id="target-pin" aria-hidden="true" hidden></div>
<div id="reticle" aria-hidden="true" hidden>
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0a2034" stroke-width="4" stroke-linecap="round" shape-rendering="geometricPrecision">
    <path id="reticle-ticks" d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5"/>
    <use href="#reticle-ticks" stroke="#f6fffc" stroke-width="1.8"/>
    <circle cx="12" cy="12" r="1.6" fill="#80ffeb" stroke-width="2.2" paint-order="stroke"/>
  </svg>
</div>
<aside id="interaction" lang="zh-CN" hidden>
  <div class="interaction-main">
    <img alt="" width="38" height="38">
    <div role="status" aria-atomic="true"><strong></strong><span></span></div>
    <button type="button" aria-keyshortcuts="E"><kbd aria-hidden="true">E</kbd><span></span></button>
  </div>
  <div class="drive-keys" role="group" aria-label="驾驶操作">
    <div class="drive-key"><span class="drive-keycaps"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span class="drive-move-label"></span></div>
    <div class="drive-key"><kbd>Space</kbd><span>刹车</span></div>
    <div class="drive-key drive-horn"><kbd>B</kbd><span></span></div>
    <div class="drive-key drive-altitude"><kbd>R</kbd><span>上升</span></div>
    <div class="drive-key drive-altitude"><kbd>F</kbd><span>下降</span></div>
  </div>
</aside>
${lobby}
<script type="module">
import * as T from 'three';
import { Capsule } from 'three/capsule';
import { Octree } from 'three/octree';
${app}
</script></body></html>`;
fs.writeFileSync(path.resolve('../index.html'),html);
console.log('Packed', Buffer.byteLength(html), 'bytes');
