const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const {runInNewContext} = require('node:vm');

const source = readFileSync(join(__dirname, 'changelog.js'), 'utf8');
const element = (textContent = '') => ({
  textContent, hidden: false, children: [],
  get childElementCount() { return this.children.length; },
  append(...items) {
    for (const item of items) {
      if (item.fragment) this.children.push(...item.children);
      else this.children.push(item);
    }
  },
  replaceChildren() { this.children.length = 0; },
  addEventListener(type, callback) { this[type] = callback; }
});
const release = (tag_name, body, draft = false) => ({tag_name, body, draft});

function setup(fetch) {
  const buttons = [element('版本 v1.0.51'), element('版本 v1.0.51')];
  const history = element(), status = element(), version = element(), close = element(), scroll = {scrollTop: 10};
  const dialog = {open: false, showModal() { this.open = true; }, close() { this.open = false; },
    querySelector(selector) { return selector === 'button' ? close : scroll; }};
  const nodes = {'game-changelog': dialog, 'game-changelog-version': version,
    'game-changelog-history': history, 'game-changelog-status': status};
  runInNewContext(source, {
    document: {
      getElementById: id => nodes[id], querySelectorAll: () => buttons,
      createElement: () => element(), createDocumentFragment: () => ({...element(), fragment: true, children: []})
    },
    desktopLook: {release() {}}, clearCommands() {}, fetch, AbortController, setTimeout, clearTimeout
  });
  return {buttons, history, status, version, close, dialog, scroll};
}
const settle = () => new Promise(resolve => setImmediate(resolve));

test('both version buttons fetch published release tags and complete notes from GitHub', async () => {
  const first = Array.from({length: 100}, (_, i) => release('v2.0.' + (100-i), '更新内容\n- 修复问题'));
  first[0].body = '<img src=x onerror=alert(1)>\n- 中文更新';
  const last = [release('v1.0.9/old', null), release('draft', 'private', true)];
  const calls = [];
  const ui = setup(async url => {
    calls.push(url);
    return {ok: true, json: async () => url.endsWith('page=1') ? first : last};
  });
  ui.buttons[0].click();
  assert.equal(ui.dialog.open, true);
  assert.match(ui.status.textContent, /正在获取/);
  await settle();
  assert.equal(calls.length, 2);
  assert.equal(ui.history.childElementCount, 101);
  assert.equal(ui.history.children[0].children[0].textContent, 'v2.0.100');
  assert.equal(ui.history.children[0].children[1].textContent, first[0].body);
  assert.match(ui.history.children.at(-1).children[0].href, /v1\.0\.9%2Fold$/);
  assert.match(ui.history.children.at(-1).children[1].textContent, /暂无发布说明/);
  assert.equal(ui.status.hidden, true);
  assert.equal(ui.version.textContent, '当前版本 v1.0.51');
  assert.equal(ui.scroll.scrollTop, 0);
  ui.close.click();
  first[0] = release('v2.0.101', '新增版本');
  ui.buttons[1].click();
  await settle();
  assert.equal(calls.length, 4);
  assert.equal(ui.history.children[0].children[0].textContent, 'v2.0.101');
  assert.equal(ui.history.childElementCount, 101);
});

test('the dialog displays a network failure and retries when reopened', async () => {
  let requests = 0;
  const ui = setup(async () => ++requests === 1
    ? {ok: false, status: 403}
    : {ok: true, json: async () => []});
  ui.buttons[0].click();
  await settle();
  assert.equal(ui.history.childElementCount, 0);
  assert.equal(ui.status.hidden, false);
  assert.match(ui.status.textContent, /获取版本记录失败/);
  ui.close.click();
  ui.buttons[1].click();
  await settle();
  assert.equal(requests, 2);
  assert.match(ui.status.textContent, /暂无已发布版本/);
});
