const assert=require('node:assert/strict');
const fs=require('node:fs');

const district=JSON.parse(fs.readFileSync('web/district.json','utf8'));
const weather=fs.readFileSync('web/weather.js','utf8');
const ground=fs.readFileSync('web/ground.js','utf8');
const viewer=fs.readFileSync('web/viewer.js','utf8');
const touch=fs.readFileSync('web/touch.html','utf8');
const touchCss=fs.readFileSync('web/touch.css','utf8');
const settings=fs.readFileSync('web/settings.js','utf8');

assert.deepEqual(district.fleet.map(({model})=>model),[
  'tour','tour','coach6','coach8','helicopter','quadrotor'
]);
assert.match(weather,/FXAA/);
assert.match(weather,/samples:0/);
assert.match(viewer,/renderBudgets=\[2350000,1850000,1400000\]/);
assert.match(viewer,/qualityStep<2/);
assert.match(viewer,/buffer\.samples!==0/);
assert.match(viewer,/reflectionIntervals=\[17,24,34\]/);
assert.match(viewer,/seaside\.setReflections\(reflectionsEnabled\)/);
assert.match(viewer,/qualityStep===2\?\.34/);
assert.match(ground,/generateMipmaps:false,minFilter:T\.LinearFilter/);
assert.match(touch,/id="touch-settings-key"/);
assert.match(touchCss,/body\.touch #settings-key\{display:none\}/);
assert.match(settings,/const available=joined;/);
assert.match(settings,/touchHUD\.release\(\)/);

console.log('render-quality checks passed');
