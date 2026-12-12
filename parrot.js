/* Smart — 48px quiff, interactive gaze, storybook and two-rope perch. */
(() => {
  'use strict';
  const mount=document.getElementById('parrot-mount');
  if(!mount)return;
  mount.innerHTML='<style>.pixel-parrot-button{position:relative;display:block;width:100%;height:100%;padding:0;border:0;background:none;cursor:pointer;overflow:visible;-webkit-tap-highlight-color:transparent}.pixel-parrot-button:focus-visible{outline:2px solid #c95429;outline-offset:5px}.smart-pixel-canvas{position:relative;z-index:1;display:block;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;will-change:transform}.smart-ground{position:absolute;bottom:3%;left:36%;width:28%;height:2px;background:#806b47;opacity:.12;pointer-events:none}</style><button type="button" class="pixel-parrot-button" aria-label="和 Smart 打招呼" title="Say hello to Smart"><span class="smart-ground" aria-hidden="true"></span><canvas class="smart-pixel-canvas" width="48" height="48" aria-hidden="true"></canvas></button>';
  const canvas=mount.querySelector('canvas'),ctx=canvas.getContext('2d'),ground=mount.querySelector('.smart-ground');
  ctx.imageSmoothingEnabled=false;
  let messageTimer=0;
  canvas.dataset.ready='true';
  canvas.dataset.eyeCount='2';
  let lastKey='',offset;
  function paint(pose){
    // The controller interpolates continuously. Repaint only on a different cell pose.
    const step=n=>n>.44?1:n<-.44?-1:0;
    const key=[pose.action,step(pose.lookX),step(pose.lookY),pose.gazeSource,
      pose.readX,pose.blink,pose.sleeping,pose.squash,pose.lean,pose.tuft,pose.fluff,
      pose.wing,pose.wink,pose.adjust,pose.glint,pose.bookPose,pose.bookLift,
      Math.round((pose.bookTravel||0)*10),Math.round((pose.bookOpen||0)*9),pose.pageFrame].join('|');
    if(key!==lastKey){offset=paintSmartSprite(ctx,pose);lastKey=key;}
    const lift=pose.lift||0;
    canvas.style.transform=lift?'translateY('+Math.round(lift*mount.getBoundingClientRect().width/48)+'px)':'';
    ground.style.opacity=lift<0?'.06':'.12';
    ground.style.transform=lift<0?'scaleX(.72)':'';
    canvas.dataset.lookX=String(offset.dx);canvas.dataset.lookY=String(offset.dy);
    canvas.dataset.blinking=String(pose.blink>0);canvas.dataset.action=pose.action;
    canvas.dataset.gazeSource=pose.gazeSource||'pointer';
    canvas.dataset.bookPose=pose.bookPose||'side';canvas.dataset.readStage=pose.readStage||'none';
    canvas.dataset.readingHands=pose.bookPose==='open'?'2':'0';
    for(const key of ['lift','bookLift','wing','pageTurn','adjust','readCount','adjustCount','squash','tuft']){
      canvas.dataset[key]=String(pose[key]||0);
    }
    canvas.dataset.wink=String(Boolean(pose.wink));
  }
  const motion=createSmartMotion({mount,paint,onGreet(){
    const message=document.getElementById('parrot-message');
    if(message){message.textContent='嘿，继续探索吧！';message.dataset.greeting='true';clearTimeout(messageTimer);messageTimer=setTimeout(()=>{message.textContent='点我打个招呼';delete message.dataset.greeting;},2800);}
  }});
  window.academicParrot=motion;
  window.academicParrotDeparture=window.createSmartDeparture?.({mount,canvas,ground,paint,motion,isReady:()=>true,onRestore:()=>revealDiscovery()});
  // Document-lifetime discovery: grid remounts, dialogs and greetings cannot reset it.
  const discovery=document.createElement('p');
  discovery.className='smart-discovery';
  discovery.setAttribute('role','status');
  discovery.setAttribute('aria-live','polite');
  discovery.lang='en';
  mount.parentElement.append(discovery);
  let discoveryPending=false,smartVisible=false;
  const revealDiscovery=()=>{
    if(!discoveryPending||!smartVisible||document.hidden||motion.state().suspended)return;
    discoveryPending=false;
    discovery.textContent='Whoa! You found it!';
    discovery.classList.add('is-visible');
    discoveryObserver.disconnect();
    document.removeEventListener('visibilitychange',revealDiscovery);
    setTimeout(()=>{
      discovery.classList.remove('is-visible');
      setTimeout(()=>{discovery.textContent='';},220);
    },3000);
  };
  const discoveryObserver=new IntersectionObserver(entries=>{
    smartVisible=entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>=0.75);
    revealDiscovery();
  },{threshold:[0,0.75]});
  discoveryObserver.observe(mount);
  document.addEventListener('visibilitychange',revealDiscovery);
  window.addEventListener('academic:star-exploded',()=>{
    discoveryPending=true;
    revealDiscovery();
  },{once:true});
  motion.setMotion(!document.body.classList.contains('motion-off'));

// Smart sprite — the approved A+ quiff, entirely on a 48 × 48 pixel grid.
// Feet stay on row 46: compression is absorbed by breast feathers, never the face.
function paintSmartSprite(ctx,p={}){
  ctx.clearRect(0,0,48,48);
  const colors={
    k:'#552617',r:'#a33916',s:'#d75115',m:'#f56817',o:'#ff801c',
    t:'#ff9b2d',p:'#ffc45a',u:'#ffdc88',y:'#ffc32c',z:'#ee8415',f:'#fff6ce',
    c:'#532619',d:'#211b1d',i:'#49281e',a:'#90502c',w:'#fff8df',e:'#ffdf9d',
    j:'#202730',b:'#33404a',l:'#657376',h:'#98ada9',g:'#a66223',
    v:'#29351e',q:'#516223',n:'#839836',x:'#c0bd58'
  };
  function tools(ctx) {
    const squash=p.squash||0,lean=p.lean||0;
    const dot=(x,y,ink,w=1,h=1)=>{
      ctx.fillStyle=colors[ink];
      const slide=(y<30?lean:0)+(y<=4?p.tuft||0:0);
      const drop=y<30?squash:y<39?Math.max(0,squash-1):0;
      ctx.fillRect(x+slide,y+drop,w,h);
    };
    const rows=(x,y,map,flip=false)=>{
      for(let j=0;j<map.length;j++)for(let i=0;i<map[j].length;){
        const ink=map[j][i];let end=i+1;
        while(map[j][end]===ink)end++;
        if(ink!=='.')dot(flip?47-x-end+1:x+i,y+j,ink,end-i);
        i=end;
      }
    };
    return {dot,rows};
  }

  function freeWing(t,p){
    const {rows}=t;
    if(p.adjust===2)return;
    if(p.adjust||p.wing===1)rows(38,26,[
      '.....kkk..','....kpttk.','...ktoook.','..ktooook.',
      '.ktoooomk.','ooooooosk.','ooooomsk..','moomssk...','.sskkk....','..k.......'
    ]);
    else if(p.wing===2)rows(38,22,[
      '.....kk..','....kptk.','...ktoook','..ktooook','..koomook',
      '.ktoooosk','.koooomk.','ooooomsk.','oooomsk..','mmmskk...','sskk.....'
    ]);
    else if(p.wing===3)rows(37,20,[
      '.....kkk..','....kpttk.','...ktoook.','...ktoook.','...ktoomk.',
      '...ktoook.','..ktooomk.','..kooomsk.','.koooomk..','ooooomsk..',
      'oooomsk...','mmmssk....','sskkk.....'
    ]);
  }
  function openBook(t,p){
    const {dot}=t;
    const half=Math.round(4+9*p.bookOpen), start=24-half;
    cradle(t,start);
    for(let x=start;x<=23;x++){
      const j=x-start, rise=Math.round(3*(j/half)**2);
      for(const h of [x,47-x]){
        dot(h,30+rise,'v',1,11);
        dot(h,30+rise,'q',1,10);
        dot(h,30+rise,'u',1,9);
        dot(h,30+rise,x<23?'w':'p',1,8);
        if(j>=2&&x<22&&j!==half-4){
          dot(h,32+rise,'e');dot(h,34+rise,'e');
          if(x<=20)dot(h,36+rise,'e');
        }
      }
    }
    dot(start-1,31,'v',1,10);dot(48-start,31,'v',1,10);
    // The leaf bends as its free edge goes up, crosses the seam and settles.
    // Keep the two grips in front, and the paper clear of the monocle.
    if(p.pageFrame){
      const t0=p.pageFrame/16, angle=Math.PI*t0;
      const reach=Math.round(10*Math.cos(angle)), width=Math.abs(reach);
      const curl=Math.sin(angle);
      for(let x=0;x<=width;x++){
        const u=x/Math.max(1,width), h=reach<0?23-x:24+x;
        const y=32-Math.round(2*u+3*curl*u+curl*Math.sin(Math.PI*u));
        dot(h,y,'a',1,9);
        dot(h,y+1,x===width?'p':reach>=0?'f':'w',1,7);
        if(x===width&&width>2)dot(h+(reach<0?-1:1),y+1,'g',1,8);
        if(x>1&&x<width-1){dot(h,y+3,'e');dot(h,y+5,'e');}
      }
      if(width<3){dot(23,28,'g',3,11);dot(24,27,'f',1,11);}
    }
    grasp(t,start,false);
    // The free wing nudges the page at the start, then lets it turn.
    grasp(t,start,true,p.pageFrame&&p.pageFrame<6?1:0);
  }
  function down(t){
    const {dot,rows}=t;
    for(const x of [13,27])rows(x,43,['..kkkk..','.kzppzk.','kzykyypk','.kkkkkk.']);
    // Outline of the torso under both wings, from y=6 to y=44.
    const profile=[
      21,18,16,14,13,12,11,10,9,9,8,8,7,7,
      7,8,7,6,6,5,5,5,5,5,5,5,6,6,
      7,7,7,8,8,9,10,11,13,16,19
    ];
    // Each sweep follows the curvature of the breast down to the feet.
    const orange=[0,0,0,0,0,0,24,25,26,27,27,29,30,31,31,30,31,33,34,33,32,34,35,36,35,33,32,33,34,32,31,30,31,32,30,28,27,26,24,24,23,22];
    const sienna=[0,0,0,0,0,0,0,30,31,32,33,34,35,35,36,37,36,37,38,39,39,38,37,39,40,40,39,38,37,38,38,37,36,35,36,35,33,32,31,30,29,28];
    for(let i=0;i<profile.length;i++){
      const y=i+6, x=profile[i];
      dot(x,y,'k',48-2*x);
      const l=Math.max(x+1,profile[i-1]??24,profile[i+1]??24);
      for(let j=l;j<48-l;j++){
        const edge=Math.min(j,47-j);
        let ink='o';
        if(y>=43-Math.max(0,17-edge)*.8-(j>18&&j<22||j>27&&j<31?1:0))ink='r';
        else if(y>=sienna[j])ink='s';
        else if(y>=orange[j]||j>=46-l&&y>13)ink='m';
        else if(j===l&&y<27||y<11&&j<26)ink='t';
        dot(j,y,ink);
      }
    }
    // Small round side plumes roll into the crown, behind the central quiff.
    rows(10,5,[
      '....kkk....','..kkpttkk..','.ktooooookk','.ktoommmoot.',
      '.kmrrsoooooo','.ksmoooooooo','..ktoooooooo','..oooooooooo'
    ]);
    rows(9,6,[
      '....kkk....','..kktttk...','.ktoooookk.','.kmoommooot.',
      '.ksrsooooooo','..kmoooooooo','..kmoooooooo'
    ],true);
    // Only the tip changes. The root and all pixels below it are shared.
    rows(18,1,[
      '.........kkk.....','.......kkpttk....','......kttookk....',
      '.....ktoomk......','..kkktooomk.kk...','.kptttoomkkttk...',
      '..ktoooomooomk...'
    ]);
    rows(18,8,['..omtooomoommoo..','.tooomooooomooo..','..otootoooootoo..','...oooooottooo...']);
    // Deliberately uneven tufts and warm cheek lights.
    rows(7,15,['...ttt..','..t.....','..t.....','..t.....']);
    rows(5,21,['..kk...','.ktt...','ktt....','kto....']);
    rows(5,21,['..kk...','.kom...','kmo....','kmo....'],true);
    rows(10,23,['..tttt....','.tttttttt.','tttppptttt','.tttttttt.','...tt..t..']);
    rows(18,27,['.tt....ttt..','...tttttttt.','....ttt..t..','.....t......']);
  }
  // The wrist stays within the silhouette even when the book is closed.
  function grasp(t,edge,mirror,nudge=0){
    t.rows(edge-3+nudge,32-nudge,[
      '..kk..','.tookk','otoook','oooomk','momsk.','sssk..','rkk...'
    ],mirror);
  }
  function cradle(t,edge){
    const {rows,dot}=t;
    for(const mirror of [false,true]){
      rows(3,27,[
        '..ktooo..','.ktooooo.','.koooooo.','ktoooooo.','ktoooooo.',
        'kooooooo.','kooooooo.','kmoooooo.','.kmooooo.','.ksmoooo.',
        '..ksmmoo.','...kksss.','.....kkk.'
      ],mirror);
      for(let x=7;x<edge;x++){
        const col=mirror?47-x:x;
        const arc=Math.round(2*(1-((x-7)/(edge-7))**2));
        dot(col,31,'o',1,5+arc);
        dot(col,36+arc,'m');
        dot(col,37+arc,'s');
        dot(col,38+arc,'r');
      }
    }
  }
  function pocketBook(t,lift=0,move=0){
    const {rows}=t;
    rows(10+move,29-lift,[
      'vvvv....','vfffvvv.','vqeufffv','vnqvveev','vnxxnqv.',
      'vnqqqnv.','vnqqxnv.','vnnxqnv.','vqqqnv..','vvvvv...','..rrr...'
    ]);
    if(move){
      grasp(t,10+move,false);
      grasp(t,10+move,true);
      return;
    }
    // Keep the shoulder planted when Smart brings the book forward.
    rows(3,26,[
      '...ktooo..','..ktooo...','.ktoooo...','.koooo....','ktoooo....',
      'ktoooo....','kooooo....','koooom....','kmooom....','.kmoos....',
      '.ksmsr....','..ksrk....','...kkk....'
    ]);
    rows(7+move,29-lift,[
      '.o.....','omm....','ooom...','oooom..','ooomsk.',
      'moomsk.','smmsk..','srkk...','..k....'
    ]);
  }
  function tuckedWing(t,p){
    if(p.adjust||p.wing){freeWing(t,p);return;}
    t.rows(3,25,[
      '...kmo....','..kmooo...','..koooo...','.kmoooo...','.kooooos..',
      'kmoooooms.','kmoooooms.','kmoooooms.','kmooooomr.','.koomoomr.',
      '.kmomomsk.','..ksmmsk..','...kmsk...','....kkk...'
    ],true);
  }
  function expression(t,p){
    const {rows,dot}=t;
    const reading=p.gazeSource==='book', greeting=p.gazeSource==='greeting';
    const step=v=>v>.44?1:v<-.44?-1:0;
    const dx=reading?(p.readX||0):greeting?0:step(p.lookX||0);
    const dy=reading?1:greeting?0:step(p.lookY||0);
    function eye(x,y,right){
      const blink=!right&&p.wink?1:p.blink||0;
      if(blink>=.83){
        rows(x,y+2,p.sleeping?['k.....k','.kkkkk.']:['..kkk..','.k...k.','k.....k']);
        return;
      }
      rows(x-1,y-1,[
        '...ttt...','.tpppppt.','.peeeeep.','tpeeeeept','peeeeeeep',
        'peeeeeeep','.peeeeep.','.tpeeept.','...ttt...'
      ]);
      rows(x+dx,y+dy,[
        '..jjj..','.bwwbj.','jbwjjjd','jjjjjjd','ddddddd','.idddi.','..iai..'
      ]);
      if(!right&&dx===1)dot(x+7,y+dy+4,'p');
      if(blink>.12){
        const h=Math.round(7*blink);
        dot(x-1,y-1,'o',9,h+1);dot(x,y-1+h,'k',7);
      }
    }
    eye(14,18,false);eye(28,18,true);
    if(!p.wink&&!greeting){
      rows(11,13,[
        '.tt.........','..pttttt....','..tttooooot.',
        '..smooooooo.','...rrsmmmoo.','......rkkrs.'
      ]);
    }else rows(13,14,['..ttttt..','.srrrs...','sr....s..']);
    rows(29,12,['....ttt.','...rkkk.','..rk....','.r......']);
    rows(21,22,['.rrr.','rfpyg','kyyzk','.yyk.','.kzk.','..k..']);
    // The lens has a lit upper bevel, a single dark lower edge and a brass hinge.
    rows(26,16,[
      '....jjjj....','..jjllbbjj..','.jh......bj.','.l........j.',
      'bo........oj','jo........oj','jo........oj','jo........oj',
      '.j........b.','.jb......bj.','..jjbbbljj..','....jjjj....'
    ]);
    if(dy>0)dot(30+dx,25,'t',3);
    rows(34,21,[
      '...jkg..','...juyk.','....kg..','....uyk.','....kg..',
      '...uyk..','gg.kg...','uykpyk..','.kgkg...'
    ]);
    return {dx,dy};
  }

  const t=tools(ctx);
  down(t);
  if(p.bookPose==='open')openBook(t,p);
  else if(p.bookPose==='carry'&&p.bookTravel>.05){
    const move=Math.max(1,Math.round(p.bookTravel*10));
    cradle(t,10+move);
    pocketBook(t,Math.round(2*Math.sin(Math.PI*p.bookTravel)-p.bookTravel),move);
  }else{
    pocketBook(t,p.bookLift||0);
    tuckedWing(t,p);
  }
  if(p.fluff){
    for(const mirror of [false,true]){
      t.rows(4,23,['.kmo.','ktooo','kmooo','.kmo.'],mirror);
      t.rows(2,32,['.kmo.','ktooo','kmooo','.kmo.','..kk.'],mirror);
    }
    t.rows(17,33,['tm..to....ot.','.t..om..to.t.','....t....t...']);
  }
  const result=expression(t,p);
  if(p.adjust===2){
    t.rows(36,21,[
      '..kk......','.kptkk....','ktoootkk..','kmoooootk.',
      '.kmoooootk','.ksmooootk','..kssmmook','...rsmmoak',
      '...omomsk.','....omsk..','....osk...'
    ]);
    const point=[[27,19],[28,18],[30,17],[32,17],[34,18]][p.glint||0];
    t.dot(point[0],point[1],'f',2);
    if(p.glint===2){t.dot(30,16,'f');t.dot(31,18,'w');}
  }
  return result;
}

function createSmartReadingPose(age){
  const smooth=t=>t*t*(3-2*t);
  if(age<520||age>=5080){
    const t=Math.max(0,Math.min(1,age<520?age/520:(5600-age)/520));
    return {bookPose:'carry',readStage:age<520?'bringing-book':'putting-away',
      bookTravel:smooth(t),bookOpen:0,bookLift:Math.round(2*t),pageTurn:0,readX:t<.6?-1:0};
  }
  const open=smooth(Math.max(0,Math.min(1,(age-520)/480,(5080-age)/360)));
  const pageTurn=age<1700||age>=3100?0:Math.min(4,Math.floor((age-1700)/350)+1);
  const pageFrame=pageTurn?1+Math.floor((age-1700)*15/1400):0;
  // Scan the spread, follow the loose corner across, then find the next line.
  const readX=age<940?0:age<1340?-1:age<1480?0:age<2190?1:
    age<2450?0:age<3370?-1:age<3670?0:age<4060?1:age<4420?-1:0;
  return {bookPose:'open',readStage:age<1000?'opening':age>=4720?'closing':pageTurn?'turning-page':'reading',
    bookTravel:1,bookOpen:open,bookLift:2,pageTurn,pageFrame,readX,
    squash:age>=980&&age<1680||age>=3160&&age<4630?1:0,tuft:age>=2190&&age<2450?-1:0};
}

function smartGreeting(age){
  // One small ballistic hop with the first wave. The second wave and wink
  // happen after touchdown, with the feet planted on the same baseline.
  if(age<125)return {action:'press',squash:age<55?1:2,tuft:-1};
  const flight=(age-125)/455, airborne=flight<1;
  const lift=airborne?-Math.round(4*4*flight*(1-flight)):0;
  const wing=age<170?0:age<255?1:age<325?2:age<445?3:age<520?2:
    age<650?1:age<735?2:age<900?3:age<990?2:age<1070?1:0;
  const squash=airborne?0:age<660?2:age<725?1:0;
  const tuft=age<270?-1:age<470?1:age<580?0:age<700?-1:age<850?1:0;
  const bookLift=age<220?0:age<310?1:age<470?2:age<570?1:0;
  return {action:age<255?'jump':age>=580&&age<700?'land':wing?'wave':'wink',
    lift,wing,squash,tuft,bookLift,wink:age>=820&&age<1010};
}

function smartIdlePose(kind,age,side){
  if(kind==='read')return {action:kind,...createSmartReadingPose(age)};
  if(kind==='adjust')return {action:kind,adjust:age<220?1:age<1050?2:age<1300?1:0,
    glint:Math.max(0,Math.min(4,Math.floor((age-400)/100))),tuft:age>300&&age<510?1:0};
  if(kind==='curious'){
    // A short double take. The eyes move before the feathers follow.
    return {action:kind,lean:age>280&&age<1660?side:0,
      tuft:age<280?0:age<480?-side:age<1270?side:age<1530?-side:0,
      squash:age>1510&&age<1790?1:0,blink:age>=1570&&age<1690?1:0};
  }
  if(kind==='ruffle'){
    const beat=Math.floor((age-230)/100);
    const shake=beat>=0&&beat<6;
    return {action:kind,tuft:shake?(beat%2?1:-1):0,fluff:shake&&beat%2===0,
      squash:age<230||age>=830&&age<980?1:0,
      bookLift:shake&&beat%2?1:0,blink:age>=170&&age<600?1:0};
  }
  if(kind==='doze'){
    const dip=age<350?0:age<760?1:age<1210?2:age<1460?1:age<2110?2:age<2240?1:0;
    return {action:kind,sleeping:true,squash:dip,tuft:dip?-1:age<2460&&age>=2240?1:0,
      blink:age<210?0:age<560?.48:age<2090?1:age<2190?.5:age>2450&&age<2580?1:0};
  }
  return {};
}

function createSmartMotion({ mount, paint, onGreet = () => {} }) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const button = mount.matches('button') ? mount : mount.querySelector('button');
  const ACTION_MS=1360;
  const durations={read:5600,adjust:1500,curious:2400,ruffle:1350,doze:2850};
  // Space out the longer animations with short, quiet gestures.
  const sequence=['read','curious','adjust','ruffle','read','doze','adjust','curious','read','ruffle','adjust','doze'];
  let next=0,side=1,interrupted=null;
  let requestedMotion = true, focused = true, destroyed = false, suspended = false;
  let frame = 0, blinkTimer = 0, idleTimer = 0, previousTime = 0;
  let lookX = 0, lookY = 0, targetX = 0, targetY = 0;
  let blinkStart = null, blink = 0, actionStart = null, queued = false;
  let idleStart = null, idleKind = null, firstIdle = true;
  let pressed = false, pointerId = null, greetings = 0, lastPose = null;
  let readCount = 0, adjustCount = 0, lastPointerMove = performance.now();
  let ambient = null, ambientUntil = 0, ambientConsumed = false;
  const initialBox = mount.getBoundingClientRect();
  let inView = initialBox.bottom > 0 && initialBox.top < (window.innerHeight || 800);
  let dialogOpen = document.body.classList.contains('dialog-open');
  const enabled = () => requestedMotion && !reduced.matches;
  const active = () => !destroyed && !suspended && enabled() && !document.hidden && focused && inView && !dialogOpen;

  function foldBook(book,t){
    if(!book||t>=1)return {};
    const fold=Math.max(0,book.bookOpen-t*2);
    const travel=Math.min(1,book.bookTravel-Math.max(0,t*2-book.bookOpen));
    if(fold>0)return {bookPose:'open',bookOpen:fold,bookTravel:1};
    return travel>0?{bookPose:'carry',bookTravel:travel}:{};
  }
  function actionPose(now) {
    const rest={action:'idle',lift:0,bookLift:0,wing:0,wink:false,pageTurn:0,adjust:0,
      squash:0,tuft:0,lean:0,fluff:false,bookPose:'side',readStage:'none',bookTravel:0,bookOpen:0};
    if(actionStart!==null||pressed){
      const age=actionStart===null?0:Math.max(0,now-actionStart);
      const pose={...rest,...smartGreeting(age)};
      // A visitor can interrupt a page turn. Keep the same book in the wings
      // and tuck it away during anticipation, before Smart leaves the ground.
      Object.assign(pose,foldBook(interrupted,age/145));
      return pose;
    }
    if(idleStart!==null)return {...rest,...smartIdlePose(idleKind,Math.max(0,now-idleStart),side)};
    return rest;
  }
  function directionTo(x, y) {
    const box = mount.getBoundingClientRect();
    const dx = x - (box.left + box.width * .5), dy = y - (box.top + box.height * .44);
    const distance = Math.hypot(dx, dy), strength = Math.min(1, distance / Math.max(100, box.width));
    return { x: distance ? dx / distance * strength : 0, y: distance ? dy / distance * strength : 0 };
  }
  function gazeTarget(now) {
    if (actionStart !== null || pressed) return { x: 0, y: 0, source: 'greeting' };
    if (idleKind === 'read') return { x: 0, y: 1, source: 'book' };
    if(idleKind==='curious'&&now-idleStart<1670)return {x:side,y:-.8,source:'curious'};
    if(idleKind==='doze')return {x:0,y:now-idleStart<2110?1:0,source:'doze'};
    // Adjusting the monocle deliberately preserves awareness of the visitor.
    if (idleKind === null && ambient && now < ambientUntil && now-lastPointerMove > 2500)
      return { ...directionTo(ambient.x,ambient.y), source: 'ambient' };
    return { x: targetX, y: targetY, source: 'pointer' };
  }
  function render(now = performance.now(), force = false) {
    if(suspended)return;
    const pose = { lookX, lookY, gazeSource: gazeTarget(now).source,
      blink: actionStart === null && idleStart === null && !pressed ? blink : 0,
      ...actionPose(now), readCount, adjustCount };
    if (force || !lastPose || Object.keys(pose).some(key => pose[key] !== lastPose[key])) {
      paint(pose); lastPose = pose;
    }
  }
  function queue() { if (!frame && active()) frame = requestAnimationFrame(tick); }
  function clearBlink() {
    clearTimeout(blinkTimer); blinkTimer = 0; blinkStart = null; blink = 0;
  }
  function clearIdle() {
    clearTimeout(idleTimer); idleTimer = 0; idleStart = null; idleKind = null;
    ambient = null; ambientUntil = 0;
  }
  function scheduleBlink() {
    clearTimeout(blinkTimer); blinkTimer = 0;
    if (active() && actionStart === null && idleStart === null && !pressed && blinkStart === null)
      blinkTimer = setTimeout(beginBlink, 3900 + Math.random() * 2400);
  }
  function scheduleIdle() {
    if (idleTimer || !active() || actionStart !== null || idleStart !== null || pressed) return;
    idleTimer = setTimeout(()=>beginIdle(), firstIdle ? 8000 + Math.random()*4000 : 8300 + Math.random()*6000);
  }
  function beginIdle(requested) {
    idleTimer = 0;
    if (!active() || actionStart !== null || pressed) return;
    clearBlink(); ambient = null; ambientUntil = 0; interrupted=null;
    idleKind=requested||sequence[next];
    if(!requested)next=(next+1)%sequence.length;
    if(idleKind==='curious')side=-side;
    idleStart = performance.now(); firstIdle = false;
    if (idleKind === 'read') readCount++;
    if (idleKind === 'adjust') adjustCount++;
    render(idleStart, true); queue();
  }
  function beginBlink() {
    blinkTimer = 0;
    if (!active() || actionStart !== null || idleStart !== null || pressed) return;
    blinkStart = performance.now(); blink = 0; queue();
  }
  function tick(now) {
    frame = 0;
    if (!active()) return;
    const dt = previousTime ? Math.min(64, Math.max(1, now - previousTime)) : 16;
    previousTime = now;
    if (actionStart !== null && now - actionStart >= ACTION_MS) {
      interrupted=null;
      if (queued) { actionStart = now; queued = false; }
      else { actionStart = null; scheduleBlink(); scheduleIdle(); }
    }
    if (idleStart !== null && now - idleStart >= durations[idleKind]) {
      idleStart = null; idleKind = null; scheduleBlink(); scheduleIdle();
    }
    if (ambient && now >= ambientUntil) { ambient = null; ambientUntil = 0; }
    const target = gazeTarget(now), ease = 1 - Math.exp(-dt / 115);
    lookX += (target.x - lookX) * ease; lookY += (target.y - lookY) * ease;
    if (Math.abs(target.x - lookX) < .002) lookX = target.x;
    if (Math.abs(target.y - lookY) < .002) lookY = target.y;
    if (blinkStart !== null) {
      const age = now - blinkStart;
      if (age < 70) blink = age / 70;
      else if (age < 110) blink = 1;
      else if (age < 220) blink = 1 - (age - 110) / 110;
      else { blinkStart = null; blink = 0; scheduleBlink(); }
    }
    render(now);
    if (lookX !== target.x || lookY !== target.y || actionStart !== null || idleStart !== null || blinkStart !== null || ambient) queue();
    else previousTime = 0;
  }
  function reset() {
    cancelAnimationFrame(frame); frame = 0; clearBlink(); clearIdle(); previousTime = 0;
    lookX = lookY = targetX = targetY = 0;
    actionStart = null; queued = false; pressed = false; pointerId = null; interrupted=null;
    render(performance.now(), true);
  }
  function refresh() { reset(); scheduleBlink(); scheduleIdle(); }
  function move(event) {
    if (!active() || event.pointerType === 'touch') return;
    const target = directionTo(event.clientX,event.clientY);
    targetX = target.x; targetY = target.y; lastPointerMove = performance.now();
    ambient = null; ambientUntil = 0; queue();
  }
  function leave() { targetX = targetY = 0; ambient = null; ambientUntil = 0; queue(); }
  function blur() { focused = false; reset(); }
  function focus() { focused = true; scheduleBlink(); scheduleIdle(); queue(); }
  function visibility() {
    if (document.hidden) reset();
    else { focused = true; refresh(); }
  }
  function press(event) {
    if (destroyed || document.hidden || (event.button !== undefined && event.button !== 0)) return;
    // A direct interaction repairs stale focus state in embedded browsers.
    focused = true;
    if (!active()) return;
    interrupted=idleKind==='read'?lastPose:null;
    clearIdle(); pressed = true; pointerId = event.pointerId ?? null;
    clearBlink(); render(performance.now(), true);
  }
  function release(event) {
    if (!pressed || (pointerId !== null && event.pointerId !== undefined && event.pointerId !== pointerId)) return;
    pressed = false; pointerId = null;
    if(event.type==='pointercancel'||(event.target&&button&&!button.contains?.(event.target)))interrupted=null;
    render(performance.now(), true); scheduleBlink(); scheduleIdle(); queue();
  }
  function greet() {
    if (destroyed || suspended) return;
    if(idleKind==='read')interrupted=lastPose;
    greetings++; onGreet();
    if (document.hidden) return;
    focused = true; pressed = false; pointerId = null;
    clearIdle();
    if (!active()) { interrupted=null;render(performance.now(), true); return; }
    clearBlink();
    if (actionStart !== null) queued = true;
    else { actionStart = performance.now(); render(actionStart, true); }
    queue();
  }
  function noticeAmbient(event) {
    const item = event.detail || {}, now = performance.now();
    if (!item.active) { ambientConsumed = false; return; }
    if (!Number.isFinite(item.x) || !Number.isFinite(item.y)) return;
    if (ambient) { ambient = item; return; }
    if (!ambientConsumed && active() && actionStart === null && idleStart === null && !pressed && now-lastPointerMove > 2500) {
      ambientConsumed = true; ambient = item; ambientUntil = now + 1600; queue();
    }
  }
  const viewportObserver = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    const visible = entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .55);
    if (visible === inView) return;
    inView = visible;
    if (inView) refresh(); else reset();
  }, { threshold: [0,.55] }) : null;
  viewportObserver?.observe(mount);
  const bodyObserver = typeof MutationObserver === 'function' ? new MutationObserver(() => {
    const next = document.body.classList.contains('dialog-open');
    if (next === dialogOpen) return;
    dialogOpen = next; refresh();
  }) : null;
  bodyObserver?.observe(document.body,{attributes:true,attributeFilter:['class']});
  button?.addEventListener('pointerdown', press);
  button?.addEventListener('click', greet);
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('academic:ambient-object', noticeAmbient);
  document.addEventListener('pointerleave', leave);
  window.addEventListener('blur', blur);
  window.addEventListener('focus', focus);
  document.addEventListener('visibilitychange', visibility);
  reduced.addEventListener('change', refresh);
  render(performance.now(), true); scheduleBlink(); scheduleIdle();
  return {
    bookHandoff(){
      if(idleKind!=='read')return null;
      const book=lastPose;
      return age=>foldBook(book,age/400);
    },
    // Only the separate local motion sheet opts into direct playback.
    ...(window.location&&['localhost','127.0.0.1'].includes(window.location.hostname)&&
        new URLSearchParams(window.location.search).has('smart-departure-preview')?{
      preview(kind){
        if(suspended||destroyed||!Object.hasOwn(durations,kind))return;
        focused=true;reset();beginIdle(kind);
      }
    }:{}),
    setMotion(value) { if (!destroyed) { requestedMotion = Boolean(value); refresh(); } },
    setSuspended(value) { if (!destroyed) { suspended = Boolean(value); refresh(); } },
    greet,
    state() {
      return { enabled: enabled(), requestedMotion, reducedMotion: reduced.matches,
        lookX, lookY, gazeSource: gazeTarget(performance.now()).source, blink, blinking: blink > 0,
        ...actionPose(performance.now()), queued, pressed, waving: actionStart !== null,
        reading: idleKind === 'read', adjusting: idleKind === 'adjust', readCount, adjustCount, greetings,
        hidden: document.hidden, focused, inView, destroyed, suspended };
    },
    destroy() {
      if (destroyed) return;
      reset(); destroyed = true; viewportObserver?.disconnect(); bodyObserver?.disconnect();
      button?.removeEventListener('pointerdown', press);
      button?.removeEventListener('click', greet);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('academic:ambient-object', noticeAmbient);
      document.removeEventListener('pointerleave', leave);
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
      document.removeEventListener('visibilitychange', visibility);
      reduced.removeEventListener('change', refresh);
    }
  };
}

})();
