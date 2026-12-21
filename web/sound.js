// A small procedural foley library: resonant impacts, filtered noise and decaying partials.
const foley=(()=>{
  let ctx,bus,master,room,noiseSample,rainBed,rainEq,fan,hum,muted=false,level=.64;
  let listenerX=0,listenerZ=0,listenerY=0,yaw=0,tyres,tyreEq,driveTone,driveGain,drivePan;
  const lead=.012; // Queue the attack before the audio thread reaches it.
  function tap(source,target,gain){const g=ctx.createGain();g.gain.value=gain;source.connect(g);g.connect(target);return g;}
  function field(x,z,y=listenerY,sourceAngle=null,sourcePitch=0,reach=1){
    const dx=x-listenerX,dy=y-listenerY,dz=z-listenerZ,d=Math.hypot(dx,dy,dz),range=d/reach;
    const pan=ctx.createStereoPanner();pan.pan.value=clamp((dx*cos(yaw)-dz*sin(yaw))/max(1.1,d),-.87,.87);
    const cp=cos(sourcePitch||0),direction=Number.isFinite(sourceAngle)?
      .78+.22*clamp((dx*sin(sourceAngle)*cp+dy*sin(sourcePitch||0)+dz*cos(sourceAngle)*cp)/max(1.1,d),-1,1):1;
    tap(pan,bus,direction/(1+.42*range*range));tap(pan,room,.15*direction/(1+range));
    if(reach>1&&d>5){
      const air=filter('lowpass',max(1100,12000/(1+.084*(d-5))),.62);
      air.connect(pan);return air;
    }
    return pan;
  }
  function filter(type,hz,Q=.5){const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=Q;return f;}
  function bed(type,f,q,out){
    const s=ctx.createBufferSource();s.buffer=noiseSample;s.loop=true;const eq=filter(type,f,q);s.connect(eq);
    const g=tap(eq,out,0);s.start(0,Math.random()*6);return [g.gain,eq.frequency];
  }
  function enable(){
    if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return;}
    if(!window.AudioContext)return;
    try{
      ctx=new AudioContext({latencyHint:'balanced'});bus=ctx.createGain();master=ctx.createGain();
      const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14;limiter.ratio.value=4;limiter.attack.value=.002;limiter.release.value=.18;
      bus.connect(limiter);limiter.connect(master);master.connect(ctx.destination);master.gain.value=muted?0:level;
      noiseSample=ctx.createBuffer(2,ctx.sampleRate*7,ctx.sampleRate);
      const ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*.39),ctx.sampleRate);
      for(let i=0;i<2;i++){
        const a=noiseSample.getChannelData(i),b=ir.getChannelData(i);
        for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1;
        for(let j=0;j<b.length;j++)b[j]=(Math.random()*2-1)*pow(1-j/b.length,4.6);
      }
      room=ctx.createConvolver();room.buffer=ir;room.connect(bus);
      [rainBed,rainEq]=bed('lowpass',3600,.54,bus);
      [fan]=bed('bandpass',326,.82,bus);
      [tyres,tyreEq]=bed('bandpass',860,.65,bus);
      if(tour){
        driveTone=ctx.createOscillator();driveTone.type='triangle';drivePan=ctx.createStereoPanner();drivePan.connect(bus);
        driveGain=tap(driveTone,drivePan,0).gain;driveTone.start();
      }
      const s=ctx.createOscillator();s.frequency.value=104;hum=tap(s,bus,0).gain;s.start();
      ctx.resume().catch(()=>{});
    }catch(e){ctx=null;console.warn('Audio unavailable:',e.message);}
  }
  function volume(){if(master)master.gain.setTargetAtTime(muted||document.hidden?0:level,ctx.currentTime,.029);}
  document.addEventListener('visibilitychange',volume);
  function envelope(source,out,start,dur,amp,attack){
    const gain=tap(source,out,0).gain;
    gain.setValueAtTime(0,start);
    gain.linearRampToValueAtTime(amp,start+attack);
    gain.exponentialRampToValueAtTime(.00004,start+dur);
    gain.linearRampToValueAtTime(0,start+dur+.006);
  }
  function pulse(out,hz,end,dur,amp,delay=0,type='sine',attack=.004){
    const start=ctx.currentTime+lead+delay;
    const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(hz,start);o.frequency.exponentialRampToValueAtTime(end,start+dur*.87);
    envelope(o,out,start,dur,amp,attack);
    o.start(start);o.stop(start+dur+.012);
  }
  function rustle(out,hz,end,dur,amp,delay=0,q=.9,attack=.004){
    const start=ctx.currentTime+lead+delay,s=ctx.createBufferSource();s.buffer=noiseSample;
    const f=filter('bandpass',hz,q);f.frequency.setValueAtTime(hz,start);f.frequency.exponentialRampToValueAtTime(end,start+dur);s.connect(f);
    envelope(f,out,start,dur,amp,attack);
    s.start(start,Math.random()*max(0,noiseSample.duration-dur-.02));s.stop(start+dur+.012);
  }
  function ringOut(o,f,amp,dur,delay=0){
    for(const [ratio,g,d] of [[1,1,1],[2.031,.37,.59],[3.81,.114,.31]])pulse(o,f*ratio,f*ratio*.997,dur*d,amp*g,delay);
  }
  function railHorn(out){
    const start=ctx.currentTime+lead;
    rustle(out,1200,540,.34,.105,0,.73,.036);
    for(const [hz,level,delay] of [[294,.12,0],[370,.095,.026],[588,.04,.012],[740,.031,.035],[882,.019,.009]]){
      const tone=ctx.createOscillator(),gain=tap(tone,out,0).gain,t=start+delay;
      tone.frequency.setValueAtTime(hz*.95,t);
      tone.frequency.linearRampToValueAtTime(hz,t+.075);
      tone.frequency.setValueAtTime(hz,t+.58);
      tone.frequency.linearRampToValueAtTime(hz*.966,t+.83);
      gain.setValueAtTime(0,t);
      gain.linearRampToValueAtTime(level,t+.06);
      gain.linearRampToValueAtTime(level*.85,t+.57);
      gain.exponentialRampToValueAtTime(.00004,t+.87);
      gain.linearRampToValueAtTime(0,t+.89);
      tone.start(t);tone.stop(t+.9);
    }
  }
  // A ragged glottal pulse and its subharmonic pass through moving vowel
  // resonances. Breath continues after the throat closes on a death rattle.
  const cries={
    'zombie-attack':{length:.52,pitch:[92,207,148,67],vowel:[480,920,540],level:.58,gap:.15},
    'zombie-hurt':  {length:.37,pitch:[161,275,135,89],vowel:[870,1120,570],level:.43,gap:.19},
    'zombie-death': {length:1.14,pitch:[158,182,83,39],vowel:[760,680,270],level:.51,gap:.22},
    'zombie-groan': {length:1.61,pitch:[62,109,94,53],vowel:[310,615,325],level:.38,gap:1.1}
  };
  const voiceAfter=new Map();let idleAfter=0;
  function infectedVoice(kind,x,y,z,variant){
    const call=cries[kind],t=ctx.currentTime+lead,dist=Math.hypot(x-listenerX,y-listenerY,z-listenerZ);
    const idle=kind==='zombie-groan',dying=kind==='zombie-death';
    if(!call||dist>(idle?18:32)||t<(voiceAfter.get(kind)||0)||idle&&t<idleAfter)return;
    const size=variant==='brute'?.76:variant==='runner'?1.26:1;
    const tune=size*(.86+.26*Math.random()),duration=call.length*(.87+.25*Math.random())/sqrt(size);
    voiceAfter.set(kind,t+call.gap);idleAfter=max(idleAfter,t+duration);
    const out=field(x,z,y,null,0,idle?3.9:4.4),larynx=ctx.createGain(),voice=tap(larynx,out,0);
    const onset=idle?.18:.026;
    voice.gain.setValueAtTime(0,t);voice.gain.linearRampToValueAtTime(call.level,t+onset);
    voice.gain.linearRampToValueAtTime(call.level*(dying?.38:.78),t+duration*.56);
    voice.gain.exponentialRampToValueAtTime(.0001,t+duration);
    voice.gain.linearRampToValueAtTime(0,t+duration+.006);
    const throat=ctx.createGain(),cord=ctx.createOscillator(),sub=ctx.createOscillator();
    cord.type='sawtooth';sub.type='triangle';cord.connect(throat);tap(sub,throat,.72);
    // Irregular pitch and breath breaks keep the horde from singing in unison.
    const steps=Math.ceil(duration*32);
    for(let i=0;i<=steps;i++){
      const u=i/steps,at=t+duration*u,s=u<.2?u*5:u<.58?1+(u-.2)/.38:2+(u-.58)/.42,j=min(2,Math.floor(s));
      const hz=(call.pitch[j]+(call.pitch[j+1]-call.pitch[j])*(s-j))*tune*(.94+.12*Math.random());
      cord.frequency.linearRampToValueAtTime(hz,at);sub.frequency.linearRampToValueAtTime(hz*.497,at);
      throat.gain.linearRampToValueAtTime(.48+.52*Math.random(),at);
    }
    for(const [lo,hi,end,q,g] of [[...call.vowel,3.7,1.45],[1030,1530,870,4.9,.91],[2420,3010,1960,5.8,.61]]){
      const f=filter('bandpass',lo*size,q);throat.connect(f);tap(f,larynx,g);
      f.frequency.setValueAtTime(lo*size,t);f.frequency.exponentialRampToValueAtTime(hi*size,t+duration*.34);
      f.frequency.exponentialRampToValueAtTime(end*size,t+duration);
    }
    for(const source of [cord,sub]){source.start(t);source.stop(t+duration+.01);}
    rustle(out,875*tune,245,duration,.27,0,.82,onset);
    rustle(out,idle?1530:3500,660,duration*.68,idle?.1:.23,onset,1.2,.028);
    if(dying)for(const d of [.46,.62,.79])rustle(out,640*tune,180,.32,.145,d*duration,1.6,.014);
  }
  function gunshot(o,auto,r){
    // Short pressure front, powder crack, cycling action, then street reflections.
    const power=auto?.76:1,cycle=(auto?.039:.071)*r;
    rustle(o,auto?6700:5180,1350,.055,.89*power,0,.58,.0008);
    rustle(o,1350*r,105,auto?.14:.23,.7*power,.001,.56,.002);
    pulse(o,(auto?176:142)*r,43,auto?.14:.22,.34*power,.002,'triangle',.0015);
    rustle(o,4350,1750,.036,.21,.011,1.35,.001);
    rustle(o,2700*r,590,.06,.26,cycle,.87,.001);
    pulse(o,985*r,676,.048,.066,cycle,'triangle',.001);
    const echo=.081+Math.random()*.034;
    rustle(o,1780,285,auto?.23:.39,.23*power,echo,.69,.006);
    if(!auto)rustle(o,960,176,.41,.098,echo+.075,.74,.013);
  }
  function contact(o,kind,r){
    const heavy=kind==='hit-mallet'||kind==='hit-wrench'||kind==='hit-rocket';
    const sharp=kind==='hit-pistol'||kind==='hit-smg'||kind==='hit-bite';
    // Cloth, low body resonance and short irregular wet transients share
    // the existing hit event, never a second sound from the visual burst.
    rustle(o,sharp?5200:2480,370,.061,.33,0,.63,.001);
    pulse(o,(heavy?134:198)*r,heavy?42:67,heavy?.23:.14,heavy?.24:.17,.006,'sine',.002);
    for(let i=0;i<(sharp?3:2);i++){
      const delay=.011+i*.022+Math.random()*.013,f=480+Math.random()*930;
      rustle(o,f*2.1,f*.4,.062,.17,delay,1.85,.001);
      pulse(o,f*.49,f*.22,.043,.062,delay,'triangle',.002);
    }
  }
  let nextBlastHit=0,lastImpact=null;
  function play(kind,x=listenerX,z=listenerZ,y=listenerY,angle=null,pitch=0,variant){
    if(!ctx||muted||document.hidden||ctx.state!=='running')return;
    if(kind.startsWith('zombie-'))return infectedVoice(kind,x,variant?y:floorAt(x,z)+1.2,z,variant);
    const hit=kind.startsWith('hit-'),swing=kind.startsWith('swing-');
    const reach=kind==='rail-horn'?13:kind==='explosion'?7:kind.startsWith('fire-')?4.2:kind.startsWith('impact-')?2.5:hit?2:swing?1.6:1;
    if(kind!=='moon-rise'&&Math.hypot(x-listenerX,y-listenerY,z-listenerZ)>max(22,reach*14))return;
    // A vehicle pushing against a wall can report the same impact every 120 ms.
    if(kind==='impact'){
      const t=ctx.currentTime;
      const sustained=lastImpact&&t-lastImpact.t<.26&&Math.hypot(x-lastImpact.x,z-lastImpact.z)<1.5;
      lastImpact={x,z,t};
      if(sustained)return;
    }
    // Do not stack dozens of synchronous transient layers on an area hit.
    if(kind==='hit-rocket'){
      if(ctx.currentTime<nextBlastHit)return;
      nextBlastHit=ctx.currentTime+.018;
    }
    const o=kind==='moon-rise'?field(listenerX,listenerZ):field(x,z,y,angle,pitch,reach),r=.91+.16*Math.random();
    if(hit)contact(o,kind,r);
    if(swing){
      const fast=kind==='swing-pipe'||kind==='swing-bokken',apex=(fast?.049:.078)*r;
      rustle(o,1280*r,395,.112,.15,0,.78,.011);
      rustle(o,fast?3800:1740,220*r,fast?.13:.2,.26,apex,.55,.008);
    }
    if(kind.startsWith('note')||kind==='record'){
      const hz=[392,494,587,740,659,494,440,330][Number(kind.slice(4))||0];
      ringOut(o,hz,.134,.75);pulse(o,hz/2,hz/2,.46,.069,.06,'triangle');return;
    }
    switch(kind){
      case 'rail-horn':railHorn(o);break;
      case 'rail-chime':for(const [i,f] of [659,880,988,1318].entries())ringOut(o,f,.103,.67,i*.153);break;
      case 'crossing':ringOut(o,932,.058,.38);ringOut(o,1244,.023,.29,.027);break;
      case 'hoop':pulse(o,209,57,.26,.19);rustle(o,1030,470,.19,.15);break;
      case 'win':for(const [i,f] of [659,830,988,1318].entries())ringOut(o,f,.109,.43,i*.085);break;
      case 'miss':pulse(o,319,142,.33,.148,0,'triangle');pulse(o,181,58,.22,.111,.29);break;
      case 'claw':pulse(o,275,491,.62,.062,0,'triangle');pulse(o,492,272,.58,.062,.69,'triangle');break;
      case 'capsule':for(let i=0;i<5;i++)pulse(o,400+i*25,107,.088,.14,.067*i);ringOut(o,1047,.081,.5,.48);break;
      case 'feed':for(let i=0;i<6;i++)rustle(o,3260,640,.21,.155,.153*i);break;
      case 'wish':ringOut(o,1014,.22,2.3);ringOut(o,1328,.135,2,.277);break;
      case 'ramen':rustle(o,1550,430,.658,.19);ringOut(o,986,.08,.48,.607);break;
      case 'fireworks':pulse(o,390,1422,.85,.074);break;
      case 'boom':pulse(o,138,38,.82,.31);rustle(o,1646,104,1.22,.56);break;
      case 'road':case 'mat':case 'tile':case 'stone':{
        let wet=kind==='road',hard=kind==='tile',soft=kind==='mat';
        pulse(o,(hard?236:153)*r,61,.121,soft?.056:.118);
        rustle(o,(hard?2300:soft?432:950)*r,212,.098,soft?.12:.24);
        rustle(o,733*r,381,.09,.12,.067);
        if(hard)ringOut(o,870*r,.023,.089,.009);
        if(wet)rustle(o,2850*r,810,.23,.18,.016,.64,.015);
        break;
      }
      case 'open':case 'close':{
        const on=kind==='open';
        rustle(o,720,1360,.18,.165);rustle(o,970,419,.72,.112,.033,.99,.13);
        pulse(o,on?108:235,on?242:113,.67,.048,.018,'triangle',.086);
        for(let i=0;i<7;i++)rustle(o,450+i*93,670,.178,.046,.026+i*.063);
        if(on)[659.25,880,987.77,739.99].forEach((f,i)=>ringOut(o,f,.067,.58,.178+i*.131));
        break;
      }
      case 'latch':rustle(o,1815,376,.147,.232);pulse(o,217,84,.154,.125);break;
      case 'jam':pulse(o,693,623,.141,.089);pulse(o,693,623,.141,.089,.144);break;
      case 'bike':ringOut(o,1298,.15,1.45);ringOut(o,1720,.083,.93,.094);rustle(o,1830,603,.124,.16);break;
      case 'board':pulse(o,154,64,.16,.116);rustle(o,1130,318,.178,.118);ringOut(o,823,.042,.27,.055);break;
      case 'horn':for(const d of [0,.155])for(const f of [394,494])pulse(o,f*.93,f,d?.32:.185,.101,d,'triangle',.021);break;
      case 'chain':rustle(o,3310*r,1410,.067,.052);ringOut(o,890*r,.012,.064);rustle(o,2650,869,.062,.037,.054);break;
      case 'stand':pulse(o,293,94,.152,.094);rustle(o,2130,654,.119,.15);ringOut(o,1203,.025,.19,.065);break;
      case 'impact':rustle(o,2340,165,.26,.42);pulse(o,148,41,.32,.24,0,'triangle');pulse(o,831,240,.13,.08,.03);break;
      case 'wheel':case 'cinema':case 'train':case 'beacon':case 'fountain':case 'pins':
        for(const [i,f] of (kind==='train'?[587,784,880,1175]:kind==='beacon'?[233,311]:[523,659,784,1046]).entries())pulse(o,f,f,.48,.082,i*.146,'triangle');break;
      case 'stop':rustle(o,1570,405,.23,.214);pulse(o,133,71,.143,.074,.012);break;
      case 'vend':pulse(o,890,894,.144,.099);rustle(o,306,180,.616,.14,.074,.82,.136);
        for(const d of [.253,.444,.524]){pulse(o,259,109,.131,.162,d);ringOut(o,723,.074,.212,d);rustle(o,2270,412,.157,.204,d);}
        break;
      case 'take':rustle(o,1222,782,.163,.193);ringOut(o,1417,.072,.246,.052);break;
      case 'pickup':rustle(o,980,2140,.18,.19);ringOut(o,1220,.06,.28,.08);break;
      case 'drop':rustle(o,2160,480,.12,.23);pulse(o,176,61,.2,.14,0,'triangle');ringOut(o,684,.045,.2,.018);break;
      case 'jump':rustle(o,680,2250,.17,.13,0,.72,.018);pulse(o,121,210,.09,.045);break;
      case 'land':pulse(o,118*r,55,.16,.13,0,'triangle');rustle(o,1520,310,.17,.21);rustle(o,1670,527,.09,.105,.048);break;
      case 'fire-bubble':
        pulse(o,385*r,1120,.14,.17);rustle(o,3300,540,.22,.28);pulse(o,620,165,.12,.1,.055);break;
      case 'fire-pistol':case 'fire-smg':gunshot(o,kind==='fire-smg',r);break;
      case 'fire-rocket':
        rustle(o,3890*r,275,.09,.71,0,.56,.001);pulse(o,162*r,38,.43,.37,.003,'triangle',.006);
        rustle(o,330,1420,.58,.67,.018,.54,.064);rustle(o,1960,136,1.14,.51,.084,.66,.037);
        rustle(o,4250,555,.52,.36,.081,.72,.008);break;
      case 'pop-bubble':case 'hit-bubble':
        rustle(o,2450,440,.24,.41);pulse(o,720*r,125,.15,.17);pulse(o,1140,360,.1,.08,.06);break;
      case 'hit-pistol':
        pulse(o,242*r,73,.22,.28,0,'triangle');rustle(o,3100,520,.13,.32);break;
      case 'hit-smg':
        pulse(o,188*r,48,.25,.31,0,'triangle');rustle(o,4020,630,.12,.36);pulse(o,920*r,260,.1,.1,.025);break;
      case 'hit-rocket':
        pulse(o,116*r,33,.42,.34,0,'triangle');rustle(o,1240,155,.36,.39);break;
      case 'impact-pistol':case 'impact-smg':
        rustle(o,5710*r,560,.102,.59,0,.65,.001);pulse(o,197*r,62,.19,.23,0,'triangle');
        rustle(o,2190*r,730,.19,.18,.009,8,.002);
        for(const d of [.043,.09,.156])rustle(o,3600*r,1250,.051,.12,d*Math.random()+d,1.8,.002);break;
      case 'explosion':
        rustle(o,5200,170,.17,.83,0,.55,.001);pulse(o,104*r,28,1.05,.6,0,'triangle',.008);
        rustle(o,980,62,1.23,.8,.01,.48,.02);rustle(o,3200,180,.7,.39,.035,.6,.006);
        rustle(o,490,81,1.56,.47,.13,.7,.031);
        for(let i=0;i<6;i++)rustle(o,1700+Math.random()*2400,410,.13,.18,.17+i*.085*Math.random(),1.35,.002);break;
      case 'hit-bite':
        rustle(o,1880,520,.2,.42);pulse(o,231*r,78,.21,.16,0,'triangle');rustle(o,680,160,.31,.21,.035);break;
      case 'moon-rise':
        ringOut(o,523,.1,1.7);ringOut(o,784,.075,2.25,.22);pulse(o,131,196,.9,.045,.14,'sine',.08);break;
      case 'swing-bokken':
        rustle(o,920,4700*r,.18,.48,0,1.7,.056);pulse(o,515*r,174,.15,.053,.028);break;
      case 'hit-bokken':
        pulse(o,308*r,112,.136,.26,0,'triangle');rustle(o,3800,740,.1,.44);pulse(o,840*r,492,.086,.159);break;
      case 'swing-mallet':
        rustle(o,240,1430*r,.23,.61,0,.63,.07);pulse(o,147,45,.21,.18,.024,'triangle',.05);break;
      case 'hit-mallet':
        pulse(o,125*r,37,.29,.38,0,'triangle');rustle(o,1370,156,.2,.45);pulse(o,215,83,.12,.21,.043);break;
      case 'swing-pan':
        rustle(o,560,2020,.19,.6,0,.53,.055);rustle(o,1470,190,.123,.41,.061);break;
      case 'hit-pan':
        ringOut(o,451*r,.18,.55);ringOut(o,1040*r,.094,.36);rustle(o,2070,160,.13,.4);break;
      case 'swing-bat':
        rustle(o,480*r,2650*r,.19,.54,0,.8,.052);rustle(o,1650,260,.16,.31,.057);
        pulse(o,225*r,69,.16,.096,.025,'triangle',.036);break;
      case 'swing-pipe':
        rustle(o,1180*r,4650*r,.13,.46,0,1.1,.038);rustle(o,2700,610,.1,.29,.034);
        pulse(o,720*r,260,.12,.053,0,'sine',.04);break;
      case 'swing-wrench':
        rustle(o,320*r,1780*r,.21,.58,0,.65,.054);rustle(o,1080,170,.19,.43,.065);
        pulse(o,176*r,48,.23,.14,.012,'triangle',.05);break;
      case 'hit-bat':
        rustle(o,3100,440,.115,.48);pulse(o,185*r,61,.22,.32,0,'triangle');
        for(const f of [433,702,1176])pulse(o,f*r,f*r*.84,.12,.105);break;
      case 'hit-pipe':
        rustle(o,3750,590,.093,.38);pulse(o,161,53,.16,.27,0,'triangle');
        ringOut(o,1340*r,.117,.34);ringOut(o,2261*r,.047,.21,.006);break;
      case 'hit-wrench':
        pulse(o,155*r,39,.32,.38,0,'triangle');rustle(o,2150,190,.21,.54);
        ringOut(o,637*r,.132,.28);ringOut(o,1641*r,.063,.19,.013);break;
      case 'wrap':for(let i=0;i<5;i++)rustle(o,5900,1193,.12,.087,i*.04);break;
      case 'umbrella':rustle(o,740,3720,.48,.229,0,.72,.086);pulse(o,290,93,.158,.105,.145);ringOut(o,778,.047,.247,.15);break;
      case 'till':pulse(o,1675,1675,.096,.087);ringOut(o,784,.077,.4,.135);ringOut(o,1174,.063,.48,.245);rustle(o,930,2073,.35,.072,.35);break;
      case 'bin':rustle(o,623,215,.223,.18);pulse(o,116,69,.267,.137,.031);ringOut(o,511,.039,.322,.035);break;
    }
  }
  function update(p,a,open){
    listenerX=p.x;listenerZ=p.z;listenerY=p.ground+(p.jumpY||0);yaw=a;
    if(!ctx||muted||ctx.state!=='running'||document.hidden)return;
    const t=ctx.currentTime,door=Math.hypot(p.x-entryX,p.z-entryZ);
    const inside=p.inside,under=p.awning||(p.borrowed&&!p.riding);
    const speed=p.vehicle?.spec?.rotor?0:min(1.6,abs(p.speed)/3.55),wet=p.floor===0;
    if(tour){
      let best=0,engine=null;
      for(const m of motorPool.all){
        if(!m.seats[0]&&!m.speed)continue;
        const dx=m.x-p.x,dz=m.z-p.z,v=abs(m.speed),r=Math.hypot(dx,dz,m.alt-p.ground),air=m.spec.rotor;
        const level=(air?.051:min(1,v)*.038)/(.91+.25*r*r);
        if(level>best){best=level;engine=m;}
      }
      if(engine){
        const dx=engine.x-p.x,dz=engine.z-p.z,v=abs(engine.speed),r=Math.hypot(dx,dz,engine.alt-p.ground);
        driveTone.frequency.setTargetAtTime(engine.spec.rotor?62+sin(t*54)*13+v*3:91+v*22,t,.04);
        drivePan.pan.setTargetAtTime(p.vehicle===engine?0:clamp((dx*cos(a)-dz*sin(a))/max(r,1.1),-.84,.84),t,.09);
      }
      driveGain.setTargetAtTime(best,t,.073);
    }
    tyres.setTargetAtTime(speed*(wet?.142:.078),t,.066);tyreEq.setTargetAtTime((wet?1030:413)+speed*731,t,.08);
    const outside=inside?.094+.465*open/(1+door*.94):under?.561:1;
    const rain=outside*(1-summer.value),surf=summer.value*seaside.surf*(.55+.37*sin(t*1.18)+.08*sin(t*2.36+.4));
    // Keep rain on the continuous audio clock, without frame-triggered clicks.
    rainBed.setTargetAtTime(.093*rain+.115*surf,t,.154);rainEq.setTargetAtTime(542+rain*3160+surf*1480,t,.191);
    const motor=inside?.72:.81/(1+Math.hypot(p.x+5.05,p.z-1.24)**2);
    fan.setTargetAtTime(.083*motor,t,.217);hum.setTargetAtTime(.0098*motor,t,.148);
  }
  return {enable,update,play,get muted(){return muted},get level(){return level},setLevel(value){level=clamp(Number(value),0,1);volume();},setMuted(value){muted=!!value;volume();},toggle(){muted=!muted;volume();}};
})();
