function playerLobby(request,logout){
  const $=id=>document.getElementById(id);
  const root=$('lobby'),form=$('join'),login=$('login'),register=$('register');
  const username=$('username'),password=$('password'),nick=$('nick'),roll=$('roll');
  const issue=$('issue'),enter=$('enter'),save=$('save-nickname'),exit=$('logout');
  const credentialsKey='tsukimi-online:credentials',nicknameKey='tsukimi-online:nickname';
  const maxNicknameLength=12,rand=a=>a[Math.floor(Math.random()*a.length)];
  let screen='login',savedName='',busy='',composing=false;
  form.querySelector('img').src=badge.image.toDataURL();

  function credentials(){
    try{
      const value=JSON.parse(localStorage.getItem(credentialsKey)||'null');
      if(typeof value?.username==='string'&&typeof value.password==='string')return value;
    }catch{} // Storage may be disabled.
  }
  function restoreLogin(){
    const saved=credentials();
    username.value=saved?.username||'';password.value=saved?.password||'';
  }
  function saveDraft(){
    const name=nick.value.trim();
    if(screen!=='register'||!name||Array.from(name).length>maxNicknameLength)return;
    try{localStorage.setItem(nicknameKey,name)}catch{}
  }
  function reroll(){
    let name;
    do{name=rand(['小雨','夜行','柚子','晚风','月光','星野','半夏','云间','橘子','薄荷','浅草','凌晨','桃子','落日','晴天','海盐','花见','青空','雾岛','初雪'])+rand(['汽水','饭团','团子','布丁','列车','邮差','拿铁','面包','风铃','苏打','灯塔','电台','旅人','奶糖','乌龙','小丸','麻薯','可颂','草莓','泡芙'])+String(Math.floor(Math.random()*90+10));}while(name===nick.value);
    nick.value=name;
  }
  function message(text,success=false){
    issue.classList.toggle('success',success);issue.textContent=text;
  }
  function render(){
    const account=screen==='account',creating=screen==='register';
    form.dataset.screen=screen;
    $('auth-modes').hidden=$('credentials').hidden=account;
    $('account').hidden=save.hidden=!account;
    $('nickname-field').hidden=screen==='login';
    login.setAttribute('aria-pressed',String(!creating));
    register.setAttribute('aria-pressed',String(creating));
    login.disabled=register.disabled=exit.disabled=!!busy;
    username.disabled=password.disabled=!!busy||account;
    nick.disabled=roll.disabled=!!busy||screen==='login';
    const count=Array.from(nick.value.trim()).length,changed=nick.value.trim()!==savedName;
    $('count').textContent=count+' / '+maxNicknameLength;
    const invalidNick=!count||count>maxNicknameLength;
    const missing=Array.from(username.value.trim()).length<3||Array.from(password.value.trim()).length<8;
    save.disabled=!!busy||!account||!changed||invalidNick;
    enter.disabled=!!busy||(!account&&missing)||(screen!=='login'&&invalidNick);
    enter.querySelector('span').textContent=busy||(account?(changed?'保存并进入':'进入游戏'):creating?'创建账号':'登录');
  }
  function showAuth(mode){
    screen=mode;busy=savedName='';composing=false;nick.value='';message('');
    for(const field of $('account').querySelectorAll('b,dd'))field.textContent='';
    password.autocomplete=mode==='login'?'current-password':'new-password';
    password.enterKeyHint=mode==='login'?'go':'next';
    if(mode==='login')restoreLogin();
    else{
      username.value=password.value='';
      try{nick.value=localStorage.getItem(nicknameKey)?.trim()||''}catch{}
      if(!nick.value||Array.from(nick.value).length>maxNicknameLength)reroll();
    }
    render();
  }
  function showAccount(info,remember=true){
    const renamed=screen==='account';
    if(!renamed&&remember){
      try{localStorage.setItem(credentialsKey,JSON.stringify({username:username.value.trim(),password:password.value}))}catch{}
      username.value=password.value='';
    }
    screen='account';busy='';
    $('account-name').textContent=info.Username;
    $('account-coins').textContent=info.Coins;
    $('account-weapons').textContent=info.Weapons;
    $('account-vehicles').textContent=info.Vehicles;
    nick.value=savedName=info.Nickname;
    message(renamed?'昵称已保存':'',true);render();
    if(!matchMedia('(pointer:coarse)').matches)enter.focus();
  }
  function submit(saveOnly){
    if(busy||composing||(saveOnly?save:enter).disabled)return;
    if(!/^https?:$/.test(location.protocol)){message('请通过游戏服务器地址进入');return;}
    const name=nick.value.trim();
    let command;
    if(screen==='account'){
      command={type:saveOnly?'rename':'join',name:name!==savedName?name:undefined};
      busy=saveOnly?'正在保存…':'正在加入…';
    }else{
      const creating=screen==='register';
      if(creating)saveDraft();
      command={type:'login',register:creating,username:username.value.trim(),password:password.value,name:creating?name:undefined};
      busy=creating?'正在注册…':'正在登录…';
    }
    message('');render();request(command);
  }
  login.onclick=()=>{if(screen==='register')showAuth('login')};
  register.onclick=()=>{if(screen==='login')showAuth('register')};
  exit.onclick=()=>{
    try{localStorage.removeItem(credentialsKey)}catch{}
    logout();
  };
  form.onsubmit=e=>{e.preventDefault();submit(false)};
  save.onclick=()=>submit(true);
  roll.onclick=()=>{
    reroll();saveDraft();message('');render();
    roll.animate([{transform:'rotate(-15deg)'},{transform:'rotate(12deg)'},{transform:'none'}],{duration:225});
  };
  for(const field of [username,password,nick]){
    field.addEventListener('compositionstart',()=>composing=true);
    field.addEventListener('compositionend',()=>{composing=false;if(field===nick)saveDraft();render()});
    field.oninput=e=>{
      if(field===nick&&!e.isComposing&&!composing)saveDraft();
      message('');render();
    };
  }
  showAuth('login');
  return {
    ready(){
      root.inert=false;
      if(!matchMedia('(pointer:coarse)').matches)(username.value?password:username).focus();
    },
    showAccount,
    relogin(account){
      const saved=credentials();
      if(saved?.username.trim().toLowerCase()===account)return {type:'login',username:saved.username,password:saved.password};
    },
    error(text){busy='';message(text);render()},
    reset(text,waiting){
      root.hidden=false;showAuth('login');
      if(waiting)busy='等待服务器…';
      message(text);render();
    },
    hide(){root.hidden=true},
    message
  };
}
