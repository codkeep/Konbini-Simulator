// Original lacquer prints. All inks and the portrait share one UV sheet per finish.
function weaponPrint(theme){
  const [dark,shadow,hair,shine,iris,foil,base,accent,name]=[
    ['#4b2948','#993556','#ed7197','#ffd5db','#5cabb8','#f6c47a','#fff1ef','#e95182','花吹雪  /  HANA'],
    ['#201837','#443e75','#bab8e6','#fcf4ff','#ffb443','#f7bf57','#5c43a3','#c199ff','星詠  /  VEGA'],
    ['#143951','#206691','#54ccdf','#ccfff6','#446bc2','#befff1','#c7f1fc','#09a59c','雪凪  /  YUKI']
  ][theme];
  const map=tex(1536,768,(g,w,h)=>{
    g.scale(1.5,1.5);
    const oval=(x,y,a,b,c,angle=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,angle,0,TAU);g.fill();};
    const path=(d,fill,stroke=dark,width=4)=>{const p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p);}if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke(p);}};
    const linear=(a,b,c,d,colors)=>{const ramp=g.createLinearGradient(a,b,c,d);colors.forEach((color,i)=>ramp.addColorStop(i/(colors.length-1),color));return ramp;};
    rect(g,0,0,1024,512,linear(50,480,880,12,[shadow,base,accent,base]));
    for(let j=-3;j<14;j++){
      const x=j*97;poly(g,[[x,512],[x+348,0],[x+374,0],[x+62,512]],j%3?'#ffffff1c':'#14174923');
    }
    for(let i=0;i<67;i++)for(let j=0;j<32;j++)disc(g,i*16+(j%2)*8,j*16,1+(j%14)*.18,'#ffffff35');
    function crest(x,y,r,rot=0){
      g.save();g.translate(x,y);g.rotate(rot);g.scale(r/30,r/30);
      for(let i=0;i<[5,4,6][theme];i++){
        if(!theme)path('M0 0 Q-17 -19 -5 -31 L0 -27 L5 -31 Q17 -19 0 0','#fff3f5',accent,1.1);
        if(theme===1)path('M0 0 L-6 -6 L0 -35 L6 -6 Z',foil,null);
        if(theme===2){line(g,[[0,0],[0,-32]],'#f8ffff',3);line(g,[[-9,-24],[0,-16],[9,-24]],'#f8ffff',2.8);}
        g.rotate(TAU/[5,4,6][theme]);
      }
      disc(g,0,0,4.3,foil);g.restore();
    }
    for(let i=0;i<28;i++)crest((i*281+88)%1024,(i*121+77)%512,7+((i*41)%25),i*.66);
    for(const r of [184,197,236,247]){g.strokeStyle=foil;g.lineWidth=r===236?5:1.6;g.beginPath();g.arc(518,237,r,0,TAU);g.stroke();}
    path('M-20 451 Q480 424 1060 67 L1057 95 Q679 372 -10 474Z','#fffffb88',null);
    // Hair, uniform, ribbons and accessory silhouettes differ between the three portraits.
    g.save();g.translate(506,226);g.rotate([-.13,.11,-.07][theme]);g.scale(1.09,1.09);
    const silk=linear(-85,-159,30,164,[shine,hair,hair,shadow]);
    if(!theme)for(const side of [-1,1]){
      g.save();g.scale(side,1);path('M83 -80 C169 -165 270 -81 215 42 Q206 82 269 107 Q206 126 180 84 Q194 144 257 166 Q148 183 145 83 Q112 156 82 142Z',silk);
      path('M172 -69 Q258 -36 193 37 Q221 -16 172 -69',shine,null);g.restore();
    }
    if(theme===1){
      path('M53 -61 Q51 -183 229 -162 L194 -137 L252 -139 C321 -77 236 5 371 31 Q274 74 214 0 Q233 82 358 106 Q247 161 161 52 L107 118Z',silk);
      path('M156 -121 C307 -133 216 -5 349 29 Q254 32 226 -40 Q203 -99 156 -121',shine,null);
      path('M90 -97 L80 -192 L146 -140 L200 -193 L177 -70Z',dark,foil,5);
    }
    if(theme===2)for(const s of [-1,1]){g.save();g.scale(s,1);path('M74 -30 Q77 -151 167 -175 L149 -115 L199 -153 L157 -71 L208 -94 L145 12 L94 17Z',shine,shadow);g.restore();}
    path('M-112 69 C-186 -109 -68 -175 33 -152 Q151 -136 133 25 L165 112 L112 93 L127 144 L68 124 L-95 131 L-147 150Z',silk);
    path('M-51 68 L-43 121 L-125 168 L-171 288 L150 290 L130 153 L47 118 L40 67Z','#ffdecf');
    path('M-48 86 Q17 136 49 80 L48 108 L-43 126Z','#e99d9d',null);
    path('M-139 151 L-79 106 L-12 187 L72 107 L145 146 L225 275 L-218 288Z',dark);
    path('M-137 160 L-69 111 L-16 184 L-72 163 L-147 206 M139 154 L77 112 L-12 185 L69 160 L162 203',base,foil,4);
    path('M-21 181 L-106 166 L-78 228 L-12 201 L76 237 L82 168Z',accent);crest(-12,190,24);
    path('M-104 -34 C-121 37 -81 81 -14 108 Q9 116 63 70 Q108 28 96 -64 Q-31 -161 -104 -34Z',linear(-60,-81,48,100,['#efaaa9','#ffe3d7','#fff5e8']));
    for(const side of [-1,1]){
      g.save();g.translate(side*49-7,11+side*2);g.scale(side,1);g.rotate(.045);
      oval(0,37,23,8,'#f7a39d88');
      for(let i=0;i<4;i++)line(g,[[i*6-13,34],[i*6-17,41]],'#ed9996',1.6);
      path('M-32 -5 Q4 -38 32 -12 C25 33 -17 35 -32 -5Z','#fff9f7',null);
      oval(-3,1,20,24,dark);oval(-3,3,16,20,linear(0,-14,0,20,[dark,iris,shine]));oval(-4,-3,7,14,dark);
      oval(-11,-10,7,6,'#ffffff');oval(6,6,3.7,3.7,'#fffff7');oval(-6,16,7,2.7,'#ffffe6');
      path('M-33 0 Q-14 -36 26 -21 L41 -27 L34 -18 L46 -20 L28 -8 Q-5 -29 -33 0',dark,dark,2);
      path('M-26 -32 Q0 -46 24 -36',null,shadow,4);g.restore();
    }
    path('M-11 39 l-4 4 l6 1',null,'#d89181',2);
    path(theme===1?'M-24 65 Q-11 70 4 59':'M-23 62 Q-10 66 5 60 Q-6 82 -23 62',theme===1?null:'#ef929a',shadow,2.8);
    path('M-120 76 C-144 -57 -118 -147 -19 -153 Q112 -153 123 -71 Q157 13 83 100 L88 -2 Q62 -10 39 -81 Q45 -48 50 -20 Q18 -43 1 -81 Q12 -32 -23 -12 Q-17 -32 -35 -56 Q-52 -14 -91 -7 L-82 -41 L-92 32 L-77 83 L-107 61 L-117 114Z',silk);
    path('M-119 -57 Q-72 -139 27 -114 L2 -105 L66 -105 L92 -79 Q20 -105 -28 -82 L-24 -96 L-72 -79 L-54 -93Z',shine,null);
    path('M-93 -11 Q-45 -42 -48 -93 M-22 -13 Q4 -59 -17 -117 M88 -4 Q53 -44 49 -92 M111 -71 Q106 14 88 64',null,shadow,2.3);
    if(!theme){crest(-93,-83,37,.5);crest(-117,-47,20);crest(90,-67,25);}
    if(theme===1){path('M68 -66 L108 -118 L141 -81 L126 -22 L84 -20Z',dark,foil,3);crest(107,-65,29,.22);path('M-67 -60 l-19 -21 M-55 -69 l-19 -21',null,foil,5);}
    if(theme===2){for(const side of [-1,1]){oval(side*114,2,26,44,shadow);oval(side*118,2,21,37,iris);crest(side*116,2,18);}
      path('M-115 95 Q-72 151 83 80 L135 128 Q36 193 -101 153Z',hair,shine,5);crest(63,125,25);}
    g.restore();
    for(const s of [-1,1]){g.save();g.translate(s===1?926:86,238);g.rotate(s*.16);crest(0,0,58,.2);g.restore();}
    for(let i=0;i<7;i++)line(g,[[774+i*19,417],[809+i*19,378]],foil,7);
    say(g,name,839,336,30,dark,263,900);say(g,'TSUKIMI    /    0'+(theme+1),158,313,22,'#ffffff',216,800);
    for(let i=0;i<16;i++)line(g,[[77+i*11,340],[77+i*11,365-(i%3)*4]],foil,i%3?2:5);
  });
  return map;
}

// Work in local side elevations (forward, up); the palm is the origin.
function sculptArm(kind){
  const theme=['pistol','smg','rocket'].indexOf(kind);
  const [shell,shade,metal,glow,edge,porcelain]=[
    ['#ff99bb','#933958','#e9a570','!ffe7f4','#46283e','#fff5f2'],
    ['#9364e9','#47357b','#fac061','!d2a4ff','#19182c','#e1e6fe'],
    ['#68d5ff','#198a9d','#78f4d4','!a1fff4','#193459','#f1fbff']
  ][theme];
  const silver='#a2b2ce',map=weaponPrint(theme);
  const paint=new T.ShaderMaterial({vertexShader:celVert,uniforms:{decal:{value:map}},
    fragmentShader:`varying vec3 wn,wp;varying vec2 st;varying vec4 paint;uniform sampler2D decal;
    void main(){
      vec3 n=normalize(wn),eye=normalize(cameraPosition-wp);
      vec3 l=normalize(vec3(-.38,.79,.43));float f=abs(dot(n,eye));
      vec3 base=paint.rgb;
      if(st.y>=0.)base*=texture2D(decal,st).rgb;
      float rim=pow(1.-f,3.);
      float sheen=dot(reflect(-eye,n),l);
      float fleck=fract(sin(dot(floor(st*vec2(1310.,648.)),vec2(23.7,71.73)))*4307.);
      vec3 lacquer=base*(.732+.165*smoothstep(-.31,.43,dot(n,l))+.025*n.y);
      lacquer+=vec3(.126,.15,.184)*rim+vec3(.195,.16,.144)*smoothstep(.86,.99,sheen);
      lacquer+=.032*smoothstep(.58,.72,sheen)+.033*smoothstep(.92,1.,fleck)*step(0.,st.y);
      lacquer+=base*.042*step(0.,st.y);
      gl_FragColor=vec4(mix(lacquer,base*1.09,paint.w),1.);
    }`});
  paint.userData.lacquer=true;
  const P=pts=>pts.map(([z,y])=>new T.Vector2(z,y));
  const slot=(z,y,w,h,rake=6)=>[[z,y],[z+w-rake,y],[z+w,y+h],[z+rake,y+h]];
  function cast(points,width,color,bev=2,x=0,holes=[],uvFrame=null){
    const outline=new T.Shape();
    // Round the broad fairings in profile as well as across the thickness.
    const radius=bev>=2?min(14,bev*3.5):bev*.74;
    const verts=P(points);
    for(const [i,pt] of verts.entries()){
      const approach=neighbor=>pt.clone().lerp(neighbor,min(.28,radius/max(.001,pt.distanceTo(neighbor))));
      const a=approach(verts[(i+verts.length-1)%verts.length]),b=approach(verts[(i+1)%verts.length]);
      if(!i)outline.moveTo(a.x,a.y);else outline.lineTo(a.x,a.y);
      outline.quadraticCurveTo(pt.x,pt.y,b.x,b.y);
    }
    outline.closePath();
    for(const loop of holes)outline.holes.push(new T.Path(P(loop)));
    const geo=new T.ExtrudeGeometry(outline,{depth:width,bevelEnabled:bev>0,bevelSize:bev,bevelThickness:bev,bevelSegments:bev>1?2:1,curveSegments:bev>=2?3:1});
    const {position:p,uv,normal:n}=geo.attributes;
    for(let i=0;i<p.count;i++){
      if(uvFrame&&abs(n.getZ(i))>.78){
        const [z,y,w,h]=uvFrame,u=(p.getX(i)-z)/w;
        uv.setXY(i,n.getZ(i)>0?u:1-u,(p.getY(i)-y)/h);
      }else uv.setXY(i,0,-1);
    }
    emit(geo,(x+width/2)*.001,0,0,.001,.001,.001,color,-PI/2,false,paint);
  }
  function panels(points,x,w,c,bevel=1,holes=[],uv=null){for(const side of [-1,1])cast(points,w,c,bevel,side*x,holes,uv);}
  function spin(y,profile,color){
    const geo=new T.LatheGeometry(profile.map(([z,r])=>new T.Vector2(r,z)),28);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,0,-1);
    emit(geo,0,y*.001,0,.001,.001,.001,color,[PI/2,0,0],false,paint);
  }
  function pin(x,y,z,r=5){for(const side of [-1,1]){
    cyl(side*x*.001,y*.001,z*.001,r*.001,.003,edge,12,r*.001,[0,0,PI/2]);
    cyl(side*(x+2)*.001,y*.001,z*.001,r*.0007,.002,metal,6,r*.0007,[0,0,PI/2]);
  }}
  function optic(z,y,sz){
    site(0,y*.001,z*.001,0,()=>{
      const loop=[[-31,0],[-31,36],[-21,53],[19,53],[31,39],[31,0]];
      const window=[[-21,10],[-21,34],[-15,44],[15,44],[21,34],[21,10]];
      const shape=new T.Shape(P(loop));shape.holes.push(new T.Path(P(window)));
      const arch=new T.ExtrudeGeometry(shape,{depth:26,bevelThickness:1.4,bevelSize:1.4,bevelSegments:2});
      emit(arch,0,0,-.013*sz,.001*sz,.001*sz,.001*sz,edge);
      emit(new T.ShapeGeometry(new T.Shape(P(window))),0,0,0,.001*sz,.001*sz,.001*sz,'#79efff',0,false,enamel(null,.29));
      ring(0,.026*sz,-.005*sz,.006*sz,.001*sz,glow,0,12);
      oval(0,.026*sz,-.005*sz,.0016,.0016,.0016,glow,0,stone);
    });
  }
  const grip=[[-76,-105],[-49,-13],[-53,24],[-30,57],[45,48],[42,16],[20,0],[1,-87],[14,-110],[5,-123],[-71,-123]];
  cast(grip,58,edge,4);
  panels([[-69,-99],[-32,11],[28,10],[-2,-102],[-16,-113],[-59,-112]],31,5,shell,2);
  panels([[-59,-91],[-31,2],[13,2],[-10,-97],[-45,-106]],35,3,shade,1);
  for(let i=0;i<7;i++)panels(slot(-52+i*3,-89+i*12,35,3,3),37,1,i===6?metal:edge,.48);
  cast([[-74,-111],[5,-111],[13,-126],[-75,-126]],66,metal,1.3);
  pin(37,-9,-12);pin(37,-101,-28,3);
  cast([[25,32],[150,40],[141,-23],[124,-42],[20,-42]],21,metal,1.6,0,
    [[[37,23],[135,24],[129,-18],[119,-32],[28,-32]]]);
  cast([[55,37],[75,31],[66,2],[72,-15],[58,-9],[53,4]],13,edge,1.6);
  if(theme===0){
    cast([[-78,42],[-64,63],[283,63],[295,39],[269,23],[151,16],[119,28],[47,24],[-15,5],[-35,33]],71,shade,3);
    cast([[-78,59],[-81,99],[-66,123],[-31,129],[219,128],[288,119],[303,101],[297,63],[255,48],[-46,49]],78,porcelain,4);
    const vents=Array.from({length:3},(_,i)=>slot(184+i*32,81,23,19,7));
    panels([[173,73],[279,75],[279,106],[177,106]],43,2,shade,.66);
    panels([[-79,85],[-62,125],[175,126],[208,116],[285,118],[297,102],[283,76],[214,66],[129,53],[-47,54]],42,8,shell,1.7,vents);
    panels([[-62,69],[-42,123],[139,126],[171,110],[136,62],[-18,51]],48,3,porcelain,1.2,[],[-44,48,188,87]);
    panels([[145,57],[253,62],[288,73],[260,55],[165,47]],46,4,metal,.9);
    panels(slot(147,113,100,4,7),48,2,glow,.5);
    for(let i=0;i<3;i++)panels(slot(188+i*32,86,13,3,3),45,1,glow,.4);
    for(const s of [-1,1]){
      arc([[.026*s,.13,-.038],[.025*s,.133,.033],[.023*s,.131,.175],[.019*s,.128,.227]],.0026,shade,9,5);
      arc([[.024*s,.133,.013],[.023*s,.134,.081],[.021*s,.133,.158]],.0013,glow,8,4);
    }
    cast([[6,129],[121,128],[133,132],[110,136],[15,136]],25,shade,1.3);
    for(let i=0;i<5;i++)cast(slot(18+i*17,136,9,3,2),21,i===0?glow:shell,.43);
    for(let i=0;i<4;i++)panels(slot(-67+i*10,71,7,32,12),51,2,shade,.6);
    spin(91,[[276,18],[276,28],[297,29],[310,23],[317,22],[319,15],[307,14],[307,0]],edge);
    spin(91,[[298,29],[300,31],[306,29],[307,24]],metal);
    cast([[-65,129],[-53,142],[-22,142],[-11,129]],47,edge,1.4);
    cast([[257,123],[264,137],[278,137],[281,122]],13,metal,1.2);
    pin(50,68,135,4);pin(44,35,250,4);
    panels([[139,24],[155,39],[276,38],[265,30],[166,20]],37,5,porcelain,1.3);
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const a=i*TAU/5;
      oval(.043*side,.033+.009*sin(a),.003+.009*cos(a),.002,.007,.004,'#ffdbe5',[a,0,0],stone);
    }
    return;
  }
  if(theme===1){
    const cut=[[-326,14],[-291,67],[-199,53],[-152,30],[-202,10],[-282,23],[-303,-41]];
    cast([[-397,-103],[-392,86],[-376,119],[-219,127],[-167,106],[-63,112],[-24,36],[-104,7],[-177,-8],[-268,-4],[-304,-103]],78,edge,4,0,[cut]);
    panels([[-388,47],[-371,111],[-232,125],[-160,103],[-92,99],[-130,61],[-300,77],[-341,-13]],42,8,shell,2);
    panels([[-361,84],[-313,109],[-231,108],[-182,93],[-309,90]],48,3,porcelain,1);
    panels([[-348,59],[-309,81],[-221,86],[-182,74],[-262,74],[-310,69]],50,3,metal,.8);
    panels([[-386,57],[-377,103],[-355,112],[-329,113],[-352,89]],48,3,edge,.8);
    panels([[-332,14],[-301,65],[-287,69],[-315,13],[-317,-28]],46,6,metal,.9);
    panels([[-378,-90],[-371,11],[-341,29],[-318,-88]],43,9,shade,2);
    for(let i=0;i<6;i++)panels(slot(-374,-78+i*14,45,4,4),49,2,i===2?glow:edge,.65);
    cast([[-166,38],[-154,112],[-125,142],[220,143],[266,105],[230,20],[77,26],[-41,-4],[-120,5]],91,shade,3);
    cast([[146,51],[195,139],[525,135],[570,115],[579,74],[550,34],[350,18],[272,29]],76,edge,3);
    const slots=Array.from({length:5},(_,i)=>slot(289+i*49,83,40,21,12));
    panels([[186,132],[531,130],[564,110],[551,78],[481,62],[283,52],[227,66]],43,13,porcelain,1.8,slots);
    panels([[252,59],[543,65],[489,39],[258,34],[218,44]],46,10,shell,1.25);
    panels(slot(278,48,176,5,10),52,2,glow,.7);
    panels([[274,114],[293,120],[512,118],[536,109],[491,113]],52,2,shade,.66);
    for(let j=0;j<5;j++)panels(slot(303+j*49,87,14,4,3),42,2,glow,.53);
    for(let j=0;j<7;j++)panels(slot(438+j*14,65,7,10,3),52,2,shade,.58);
    cast([[346,22],[374,10],[546,22],[552,34],[485,31]],57,shade,2);
    for(let j=0;j<9;j++)cast(slot(370+j*17,8+j,12,9,2),63,j===1?metal:edge,.6);
    panels([[-148,73],[-121,131],[172,138],[245,106],[217,50],[124,42],[32,7],[-102,17]],50,10,shell,2.4);
    panels([[-141,74],[-115,130],[123,135],[160,112],[128,48],[28,9],[-64,12]],57,4,porcelain,1.3,[],[-122,5,264,137]);
    panels([[100,20],[150,37],[240,63],[212,37],[138,14]],58,2,metal,1);
    panels([[-173,78],[-164,84],[-69,115],[-78,104]],60,2,glow,.72);
    for(let i=0;i<3;i++)panels(slot(157+i*17,72,13,32,10),58,4,edge,.9);
    cast([[144,34],[241,40],[253,-17],[222,-67],[173,-157],[98,-141],[133,-59]],62,edge,3);
    panels([[156,21],[224,15],[221,-29],[167,-142],[110,-132],[154,-43]],34,6,porcelain,1.7);
    panels([[171,10],[202,9],[196,-28],[146,-131],[125,-127],[169,-35]],38,3,shell,1);
    cast([[94,-138],[174,-157],[168,-173],[85,-155]],76,shade,2);
    for(let i=0;i<4;i++)panels(slot(144+i*10,-112+i*21,16,8,3),41,2,metal,.7);
    cast([[-121,140],[468,135],[458,151],[-112,157]],48,edge,2);
    for(let i=0;i<24;i++)cast(slot(-103+i*23,156-i*.22,13,7,2),54,i%6?shade:metal,.72);
    optic(-38,163,1.14);
    cast([[425,150],[448,179],[465,179],[474,147]],20,shade,1.5);
    spin(88,[[522,0],[522,28],[575,30],[585,24],[619,24],[625,32],[671,32],[678,25],[678,17],[657,17],[657,0]],edge);
    spin(88,[[611,24],[612,27],[620,28],[621,24]],metal);
    for(let i=0;i<3;i++)spin(88,[[628+i*13,31],[631+i*13,34],[635+i*13,34],[636+i*13,31]],i===1?shell:silver);
    for(const [z,y] of [[-143,74],[128,59],[246,86],[534,111],[-356,62]])pin(z>240?52:57,y,z);
    return;
  }
  const axis=145;
  spin(axis,[[-428,80],[-428,135],[-409,150],[-354,142],[-305,110],[423,110],[552,128],[608,114],[653,143],[684,144],[706,126],[706,92],[670,86],[531,84],[531,0]],edge);
  spin(axis,[[-417,143],[-405,155],[-365,153],[-329,139],[-306,117],[-251,114]],porcelain);
  spin(axis,[[-376,155],[-371,157],[-362,155],[-355,151]],metal);
  spin(axis,[[-305,112],[-258,133],[309,133],[464,123],[487,110]],shell);
  spin(axis,[[448,120],[475,136],[535,137],[578,118],[581,112]],porcelain);
  spin(axis,[[601,119],[646,153],[677,154],[696,144],[711,124],[710,111]],shell);
  for(const [z,r] of [[-295,125],[-251,135],[310,134],[465,135],[523,139],[662,155]]){
    spin(axis,[[z-6,r-5],[z-3,r+2],[z+5,r+2],[z+7,r-5]],metal);
  }
  // UV follows the arc, so a portrait never floats off the cylinder at grazing angles.
  for(const s of [-1,1]){
    const strip=new T.PlaneGeometry(1,1,18,24),{position:pos,uv}=strip.attributes;
    for(let i=0;i<pos.count;i++){
      const u=uv.getX(i),a=(uv.getY(i)-.5)*1.71;
      pos.setXYZ(i,s*135*cos(a),axis+135*sin(a),18-s*(u-.5)*466);
    }
    strip.computeVertexNormals();emit(strip,0,0,0,.001,.001,.001,'#ffffff',0,false,paint);
  }
  for(let j=0;j<6;j++)site(0,axis*.001,0,[0,0,j*PI/3],()=>{
    cast([[320,122],[373,156],[529,157],[577,125],[550,120],[463,136],[378,131]],52,porcelain,2);
    cast([[371,154],[399,164],[500,164],[518,156]],22,shade,1);
    cast(slot(396,163,92,3,4),10,glow,.62);
    cast([[-402,146],[-369,158],[-245,129],[-223,125],[-302,116]],46,shade,2);
  });
  for(const side of [-1,1])site(0,axis*.001,0,[0,0,side*.48],()=>{
    cast([[-249,117],[-218,142],[212,143],[326,123],[301,115]],38,porcelain,2);
    cast(slot(-180,143,317,4,7),15,glow,.6);
  });
  panels([[252,65],[304,100],[351,190],[384,195],[344,74],[297,36]],128,23,shade,2.2,[slot(297,86,31,48,21)]);
  cast([[-95,51],[211,56],[265,6],[231,-52],[191,-59],[169,-14],[85,18],[-43,22]],84,shade,3);
  cast([[183,16],[248,22],[273,-100],[245,-125],[211,-116]],54,edge,3);
  panels([[209,7],[238,-4],[256,-96],[224,-103]],30,5,shell,1.7);
  cast([[-112,273],[-70,301],[78,300],[119,275]],65,edge,2.5);
  optic(-31,301,1.32);
  for(const z of [-228,290,470,690])pin(140,axis,z,7);
  for(const s of [-1,1]){
    arc([[s*.104,.222,-.242],[s*.101,.236,-.016],[s*.102,.229,.238]],.0042,porcelain,12,6);
    arc([[s*.092,.247,-.242],[s*.093,.248,-.012],[s*.091,.249,.22]],.0028,glow,10,5);
  }
}
