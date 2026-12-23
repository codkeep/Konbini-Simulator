const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {test}=require('node:test');
const {runInNewContext}=require('node:vm');

const online=readFileSync(join(__dirname,'online.js'),'utf8');
const section=(from,to)=>online.slice(online.indexOf(from),online.indexOf(to));
const element=()=>({hidden:true,children:[],append(...items){this.children.push(...items)},
  replaceChildren(){this.children.length=0},get childElementCount(){return this.children.length}});
const msg=id=>({ID:id,Name:'Player',Text:'Message '+id,Time:1700000000000});

function setup(t){
  t.mock.timers.enable({apis:['setTimeout']});
  const chat=element(),chatHistory=element();
  const api=runInNewContext([
    section('  let chatHistorySeq','  let pendingReload'),
    section('  function formatChatTime','  const business='),
    section('  function closeChat',"  $('end-chat')"),
    '({updateChatHistory,clearChatHistory,openChat,closeChat})'
  ].join('\n'),{
    chat,chatHistory,document:{createElement:element},setTimeout,clearTimeout,
    line:{focus(){},oninput(){}},canvas:{focus(){}},desktopLook:{release(){},request(){}},
    blocked:()=>!chat.hidden,endAttack(){},clearCommands(){},updatePrompt(){},composing:false
  });
  return {...api,panel:chatHistory,tick:ms=>t.mock.timers.tick(ms)};
}

test('chat hides five seconds after a new message despite repeated room snapshots',t=>{
  const {updateChatHistory,panel,tick}=setup(t);
  updateChatHistory([msg(1)],true);
  assert.equal(panel.hidden,true);
  updateChatHistory([msg(1),msg(2)],false);
  assert.equal(panel.hidden,false);
  tick(4999);
  updateChatHistory([msg(1),msg(2)],false);
  assert.equal(panel.hidden,false);
  tick(1);
  assert.equal(panel.hidden,true);
  updateChatHistory([msg(1),msg(2)],false);
  assert.equal(panel.hidden,true);
  updateChatHistory([msg(2),msg(3)],false);
  assert.equal(panel.hidden,false);
  tick(4000);
  updateChatHistory([msg(3),msg(4)],false);
  tick(1000);
  assert.equal(panel.hidden,false);
  tick(4000);
  assert.equal(panel.hidden,true);
});

test('opening the composer keeps up to five messages visible until it closes',t=>{
  const {updateChatHistory,panel,tick,openChat,closeChat}=setup(t);
  updateChatHistory([1,2,3,4,5,6].map(msg),true);
  openChat();
  assert.equal(panel.hidden,false);
  assert.equal(panel.childElementCount,5);
  assert.equal(panel.children[0].children[2].textContent,'Message 2');
  tick(5000);
  assert.equal(panel.hidden,false);
  updateChatHistory([3,4,5,6,7].map(msg),false);
  tick(5000);
  assert.equal(panel.hidden,false);
  assert.equal(panel.children[4].children[2].textContent,'Message 7');
  closeChat();
  updateChatHistory([3,4,5,6,7].map(msg),false);
  assert.equal(panel.hidden,true);
});

test('clearing the room cancels pending timers and reconnect history stays quiet',t=>{
  const {updateChatHistory,panel,tick,clearChatHistory,openChat}=setup(t);
  updateChatHistory([msg(1)],false);
  tick(2000);
  clearChatHistory();
  assert.equal(panel.hidden,true);
  assert.equal(panel.childElementCount,0);
  updateChatHistory([msg(1)],true);
  updateChatHistory([msg(1)],false);
  assert.equal(panel.hidden,true);
  openChat();
  tick(3000);
  assert.equal(panel.hidden,false);
  assert.equal(panel.childElementCount,1);
});
