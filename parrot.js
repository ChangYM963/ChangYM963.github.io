/* Smart v27: a two-wing open-book reading pose, and the familiar greeting. */
(() => {
  'use strict';
  const mount=document.getElementById('parrot-mount');
  if(!mount)return;
  mount.innerHTML='<style>.pixel-parrot-button{position:relative;display:block;width:100%;height:100%;padding:0;border:0;background:none;cursor:pointer;overflow:visible;-webkit-tap-highlight-color:transparent}.pixel-parrot-button:focus-visible{outline:2px solid #c95429;outline-offset:5px}.smart-pixel-canvas{position:relative;z-index:1;display:block;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;will-change:transform}.smart-ground{position:absolute;bottom:3%;left:36%;width:28%;height:2px;background:#806b47;opacity:.12;pointer-events:none}</style><button type="button" class="pixel-parrot-button" aria-label="和小鹦鹉 Smart 打招呼" title="Say hello to Smart"><span class="smart-ground" aria-hidden="true"></span><canvas class="smart-pixel-canvas" width="48" height="48" aria-hidden="true"></canvas></button>';
  const canvas=mount.querySelector('canvas'),ctx=canvas.getContext('2d'),ground=mount.querySelector('.smart-ground');
  const base=document.createElement('canvas');base.width=base.height=48;
  const baseCtx=base.getContext('2d',{willReadFrequently:true});
  let body=null,heldBook=null,waveLayers=null;
  [ctx,baseCtx].forEach(c=>c.imageSmoothingEnabled=false);
  const palette=['#542714','#ad3c12','#d85112','#ff7d1a','#ffbd52','#ffc821','#fff0ce','#29331d','#53651f','#a0ac39','#30251f','#fff9e7'];
  const rgb=palette.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
  let ready=false,eyePainter=null,monoclePainter=null,messageTimer=0;
  let lastPose={lookX:0,lookY:0,blink:0,action:'idle',lift:0,bookLift:0,wing:0,wink:false};
  function buildBase(image){
    baseCtx.drawImage(image,0,0,48,48);
    const bitmap=baseCtx.getImageData(0,0,48,48),data=bitmap.data,ivory=new Set();
    for(let p=0;p<data.length;p+=4){
      if(data[p+3]<128){data[p+3]=0;continue;}
      let winner=0,best=Infinity;
      rgb.forEach((c,index)=>{const error=(data[p]-c[0])**2+(data[p+1]-c[1])**2+(data[p+2]-c[2])**2;if(error<best){best=error;winner=index;}});
      data[p]=rgb[winner][0];data[p+1]=rgb[winner][1];data[p+2]=rgb[winner][2];data[p+3]=255;
      const i=p/4,x=i%48,y=Math.floor(i/48);
      if((winner===6||winner===11)&&x>8&&x<38&&y>13&&y<30)ivory.add(i);
    }
    baseCtx.putImageData(bitmap,0,0);
    const groups=[];
    while(ivory.size){
      const first=ivory.values().next().value,cells=[],queue=[first];ivory.delete(first);
      for(let j=0;j<queue.length;j++){const i=queue[j];cells.push(i);for(const n of [i-1,i+1,i-48,i+48])if(ivory.has(n)){ivory.delete(n);queue.push(n);}}
      if(cells.length>15)groups.push(cells);
    }
    const eyes=groups.sort((a,b)=>b.length-a.length).slice(0,2).map(cells=>({mask:new Set(cells)})).sort((a,b)=>Math.min(...a.mask)-Math.min(...b.mask));
    eyePainter=createSmartEyePainter(eyes);
    monoclePainter=createSmartMonoclePainter(eyes[1],bitmap.data);
    const layers=createSmartBookLayers(base);body=layers.body;heldBook=layers.heldBook;
    waveLayers=createSmartWaveLayers(body);
    ready=true;canvas.dataset.ready='true';canvas.dataset.eyeCount=String(eyes.length);paint(lastPose);
  }
  function paint(pose){
    lastPose=pose;if(!ready)return;
    ctx.clearRect(0,0,48,48);
    if(pose.action==='read')paintSmartReadingPose(ctx,pose,waveLayers,heldBook);
    else{
      ctx.drawImage(pose.wing || pose.adjust ? waveLayers.body : body,0,0);
      if(pose.wing)ctx.drawImage(waveLayers.wings[pose.wing],0,0);
      ctx.drawImage(heldBook,0,-pose.bookLift);
    }
    if(pose.adjust)paintSmartAdjustingWing(ctx,pose.adjust);
    const eyePose=pose.gazeSource==='greeting'?{...pose,lookX:0,lookY:0}:pose;
    const offset=eyePainter(ctx,eyePose);
    monoclePainter(ctx);
    if(pose.adjust===2){ctx.fillStyle='#fff5cb';ctx.fillRect(28,18,2,1);ctx.fillRect(25,20,1,1);}
    // Translate the whole canvas, so a hop never clips the tuft at its top edge.
    const lift=Math.round(pose.lift*mount.getBoundingClientRect().width/48);
    canvas.style.transform=lift?'translateY('+lift+'px)':'';
    ground.style.opacity=pose.lift<0?'.06':'.12';
    canvas.dataset.lookX=String(offset.dx);canvas.dataset.lookY=String(offset.dy);
    canvas.dataset.blinking=String(pose.blink>0);canvas.dataset.action=pose.action;
    canvas.dataset.lift=String(pose.lift);canvas.dataset.bookLift=String(pose.bookLift);canvas.dataset.wing=String(pose.wing);canvas.dataset.wink=String(pose.wink);
    canvas.dataset.gazeSource=pose.gazeSource||'pointer';canvas.dataset.pageTurn=String(pose.pageTurn||0);canvas.dataset.adjust=String(pose.adjust||0);
    canvas.dataset.bookPose=pose.bookPose||'side';canvas.dataset.readStage=pose.readStage||'none';
    canvas.dataset.readingHands=pose.action==='read'&&pose.bookPose==='open'?'2':'0';
    canvas.dataset.readCount=String(pose.readCount||0);canvas.dataset.adjustCount=String(pose.adjustCount||0);
  }
  const motion=createSmartMotion({mount,paint,onGreet(){
    const message=document.getElementById('parrot-message');
    if(message){message.textContent='嘿，继续探索吧！';message.dataset.greeting='true';clearTimeout(messageTimer);messageTimer=setTimeout(()=>{message.textContent='点我打个招呼';delete message.dataset.greeting;},2800);}
  }});
  window.academicParrot=motion;
  // Document-lifetime discovery: grid remounts, dialogs and greetings cannot reset it.
  const discovery=document.createElement('p');
  discovery.className='smart-discovery';
  discovery.setAttribute('role','status');
  discovery.setAttribute('aria-live','polite');
  discovery.lang='en';
  mount.parentElement.append(discovery);
  let discoveryPending=false,smartVisible=false;
  const revealDiscovery=()=>{
    if(!discoveryPending||!smartVisible||document.hidden)return;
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
  const image=new Image();if(location.protocol!=='file:')image.crossOrigin='anonymous';image.onload=()=>buildBase(image);
  image.onerror=()=>{canvas.dataset.ready='error';mount.querySelector('button').title='Smart image could not load';};
  image.src='assets/smart/smart-pixel-base-v8.png';



/**
 * Move only the book/holding wing to screen-left on the accepted 48px sprite.
 * Input is the already quantized base canvas; no source bitmap is modified.
 * Draw body at (0,0), then heldBook at (0,-bookLift), bookLift = 0,1,2.
 */
function createSmartBookLayers(baseCanvas) {
  const makeLayer = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 48;
    const context = canvas.getContext('2d');
    context.imageSmoothingEnabled = false;
    return {canvas,context};
  };
  const bodyLayer = makeLayer(), bookLayer = makeLayer();
  const body = bodyLayer.canvas, bodyCtx = bodyLayer.context;
  const heldBook = bookLayer.canvas, bookCtx = bookLayer.context;
  bodyCtx.drawImage(baseCanvas,0,0);

  // The original book starts on row 30. Restore only its side of the body
  // from the existing free-wing side; head, chain, belly center and feet stay put.
  bodyCtx.clearRect(30,30,18,11);
  bodyCtx.save();
  bodyCtx.translate(48,0);
  bodyCtx.scale(-1,1);
  bodyCtx.drawImage(baseCanvas,0,30,18,11,0,30,18,11);
  bodyCtx.restore();

  // Remove the old free left wing from behind the new holding wing, so raising
  // the book cannot expose a second hand. Preserve row 29 as its fixed shoulder.
  const freeWingSpans = [
    [30,4,9],[31,4,9],[32,3,8],[33,3,8],[34,3,8],
    [35,4,9],[36,4,9],[37,4,9],[38,5,8],[39,6,8]
  ];
  for (const [y,start,end] of freeWingSpans) bodyCtx.clearRect(start,y,end-start+1,1);
  for(let y=30;y<=38;y++) {
    const edge=y===38?9:8;
    bodyCtx.fillStyle='#542714';bodyCtx.fillRect(edge,y,1,1);
    bodyCtx.fillStyle=y<35?'#ff7d1a':'#d85112';bodyCtx.fillRect(edge+1,y,1,1);
  }

  // Exact source spans of the book plus the wing gripping it. The cream page
  // edge, green cover, gold inset and fingers move as one unscaled pixel group.
  const heldSpans = [
    [30,33,43],[31,31,43],[32,30,44],[33,30,44],[34,30,44],
    [35,30,43],[36,30,41],[37,30,41],[38,30,40],[39,30,39],
    [40,31,34]
  ];
  for(const [y,start,end] of heldSpans) {
    for(let x=start;x<=end;x++) bookCtx.drawImage(baseCanvas,x,y,1,1,47-x,y,1,1);
  }
  return {body,heldBook};
}

/** Free right wing, using stepped silhouettes below the fixed shoulder. */
function createSmartWaveLayers(restBody) {
  const makeLayer=()=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=48;
    const context=canvas.getContext('2d');context.imageSmoothingEnabled=false;
    return {canvas,context};
  };
  const cleared=makeLayer(),restWing=makeLayer();cleared.context.drawImage(restBody,0,0);
  // These are the mirrored free-wing spans used to build the accepted V11 body.
  // Remove the complete resting wing before drawing either raised silhouette.
  const spans=[[30,4,9],[31,4,9],[32,3,8],[33,3,8],[34,3,8],
    [35,4,9],[36,4,9],[37,4,9],[38,5,8],[39,6,8]];
  for(const [y,start,end] of spans){
    restWing.context.drawImage(restBody,47-end,y,end-start+1,1,47-end,y,end-start+1,1);
    cleared.context.clearRect(47-end,y,end-start+1,1);
  }
  for(let y=30;y<=38;y++){
    const edge=y===38?38:39;
    cleared.context.fillStyle='#542714';cleared.context.fillRect(edge,y,1,1);
    cleared.context.fillStyle=y<35?'#ff7d1a':'#d85112';cleared.context.fillRect(edge-1,y,1,1);
  }
  // Only existing body colors; integer cells avoid rotation blur and clipping.
  // Both poses attach at (39,30) and stay below the face and monocle chain.
  const silhouettes=[
    ['DBBB....','SOOOBD..','SOOOOBD.','.SOOOOBD','.BOOOOBD','..BSOOBD','...DBBD.','....DD..'],
    ['DBBBBBD.','SOOOOOBD','SOOOOOSD','.BSOOOBD','..DBBBD.']
  ];
  const colors={D:'#542714',B:'#ad3c12',S:'#d85112',O:'#ff7d1a'};
  const wings=[null,...silhouettes.map(rows=>{
    const wing=makeLayer();
    rows.forEach((row,y)=>[...row].forEach((key,x)=>{
      if(colors[key]){wing.context.fillStyle=colors[key];wing.context.fillRect(39+x,30+y,1,1);}
    }));
    return wing.canvas;
  })];
  return {body:cleared.canvas,wings,restWing:restWing.canvas};
}

// Fill integer cells instead of antialiased canvas paths, including on the
// moving page. All reading geometry stays below the protected eye openings.
function paintSmartPixelShape(ctx,points,color){
  ctx.fillStyle=color;
  const first=Math.min(...points.map(p=>p[1])),last=Math.max(...points.map(p=>p[1]));
  for(let y=first;y<last;y++){
    const crosses=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],scan=y+.5;
      if((a[1]<=scan&&b[1]>scan)||(b[1]<=scan&&a[1]>scan))
        crosses.push(a[0]+(scan-a[1])*(b[0]-a[0])/(b[1]-a[1]));
    }
    crosses.sort((a,b)=>a-b);
    for(let i=0;i+1<crosses.length;i+=2){
      const x=Math.ceil(crosses[i]-.5),end=Math.ceil(crosses[i+1]-.5);
      if(end>x)ctx.fillRect(x,y,end-x,1);
    }
  }
}

// A folded wing runs from its fixed shoulder to one book edge. The mirrored
// right wing has the same feather colors and thickness as the left wing.
function paintSmartHoldingWing(ctx,edge,right=false,thumb=false){
  const shape=(points,color)=>paintSmartPixelShape(ctx,points.map(([x,y])=>[right?48-x:x,y]),color);
  if(thumb){
    shape([[edge-1,34],[edge+2,34],[edge+3,36],[edge+2,39],[edge,39],[edge-1,37]],'#542714');
    shape([[edge,34],[edge+1,34],[edge+2,36],[edge+1,38],[edge,37]],'#ffbd52');
    return;
  }
  shape([[8,29],[10,30],[11,32],[edge+2,33],[edge+3,35],[edge+3,38],[edge,40],[edge-3,38],[edge-4,35],[6,33],[6,31]],'#542714');
  shape([[8,30],[10,32],[edge+1,34],[edge+2,36],[edge+2,38],[edge,39],[edge-2,37],[edge-3,35],[7,33],[7,31]],'#d85112');
  shape([[8,30],[10,32],[edge+1,34],[edge+1,36],[edge-1,37],[edge-2,35],[7,33],[7,31]],'#ff7d1a');
}

// Exactly one torso and one book are drawn. During the carry, the original
// book/left gripping wing move together; once open, neither original wing nor
// the side book is composited. The two new wings hold the new book's edges.
function paintSmartReadingPose(ctx,pose,layers,sideBook){
  ctx.drawImage(layers.body,0,0);
  if(pose.bookPose==='carry'){
    const travel=pose.bookTravel;
    if(travel<.16)ctx.drawImage(layers.restWing,0,0);
    else paintSmartHoldingWing(ctx,48-Math.round(40-15*(travel-.16)/.84),true);
    ctx.drawImage(sideBook,Math.round(7*travel),-Math.round(2*travel));
    return;
  }
  const open=pose.bookOpen,cx=21+3*open,scale=.30+.70*open;
  const px=x=>Math.round(cx+(x-24)*scale);
  const left=px(11),right=px(37);
  paintSmartHoldingWing(ctx,left);
  paintSmartHoldingWing(ctx,48-right,true);
  const shape=(points,color)=>paintSmartPixelShape(ctx,points.map(([x,y])=>[px(x),y]),color);
  // A green cover, two cream page blocks and a dark central binding remain
  // legible at the natural 144px display size, without enlarging Smart's head.
  shape([[11,30],[18,29],[24,32],[30,29],[37,30],[37,40],[30,40],[24,43],[18,40],[11,40]],'#29331d');
  shape([[12,31],[18,30],[24,33],[30,30],[36,31],[36,39],[30,39],[24,42],[18,39],[12,39]],'#53651f');
  shape([[12,30],[18,29],[23,32],[23,40],[18,38],[12,38]],'#d9bd7e');
  shape([[25,32],[30,29],[36,30],[36,38],[30,38],[25,40]],'#d9bd7e');
  shape([[13,30],[18,30],[23,33],[23,38],[18,37],[13,37]],'#fff0ce');
  shape([[25,33],[30,30],[35,30],[35,37],[30,37],[25,38]],'#fff9e7');
  shape([[23,32],[25,32],[25,40],[24,41],[23,40]],'#a78a53');
  const line=(x,y,width)=>{ctx.fillStyle='#c4aa78';ctx.fillRect(px(x),y,Math.max(1,px(x+width)-px(x)),1);};
  line(14,32,4);line(14,34,6);line(14,36,4);
  line(29,32,5);line(28,34,6);line(29,36,4);
  // The page rises, passes the spine and settles on the left; four distinct
  // silhouettes make the turn visible without covering either eye or beak.
  const pages=[null,
    [[24,32],[30,28],[33,29],[31,37],[24,40]],
    [[23,31],[25,30],[27,31],[26,37],[24,40],[23,38]],
    [[15,29],[18,28],[24,32],[24,40],[17,37]],
    [[12,31],[18,30],[24,33],[24,40],[18,38],[12,37]]
  ];
  if(pages[pose.pageTurn]){
    shape(pages[pose.pageTurn],'#b99b65');
    const inset=pages[pose.pageTurn].map(([x,y])=>[x+(x<24?1:x>24?-1:0),y+1]);
    shape(inset,'#fff9e7');
  }
  paintSmartHoldingWing(ctx,left,false,true);
  paintSmartHoldingWing(ctx,48-right,true,true);
}

// Separate carry/open/close phases preserve the identity of the side book
// before a 26-by-14-cell spread is held centrally for almost four seconds.
function createSmartReadingPose(age){
  if(age<520||age>=5080){
    const travel=Math.max(0,Math.min(1,age<520?age/520:(5600-age)/520));
    return {bookPose:'carry',readStage:age<520?'bringing-book':'putting-away',bookTravel:travel,bookOpen:0,bookLift:Math.round(2*travel),pageTurn:0};
  }
  const open=Math.max(0,Math.min(1,(age-520)/480,(5080-age)/360));
  const pageTurn=age<1700||age>=3100?0:Math.min(4,Math.floor((age-1700)/350)+1);
  return {bookPose:'open',readStage:age<1000?'opening':age>=4720?'closing':pageTurn?'turning-page':'reading',bookTravel:1,bookOpen:open,bookLift:2,pageTurn};
}

// The free wing reaches the hinge outside the eye opening. Keeping the rim and
// eye painters above this layer protects both the gaze and the familiar face.
function paintSmartAdjustingWing(ctx,stage){
  const rows=stage===2?[
    '.DDD...','DOOOD..','.DOOD..','..OOD..','..DOOD.','...OOD.','...DOOD','....OOD','....DD.'
  ]:[
    '....DD.','...DOOD','..DOOOD','.DOOOD.','.DOOD..','..OD...','..D....'
  ];
  const ox=stage===2?34:36,oy=stage===2?22:25;
  const colors={D:'#542714',O:'#ff7d1a'};
  rows.forEach((row,y)=>[...row].forEach((ink,x)=>{
    if(colors[ink]){ctx.fillStyle=colors[ink];ctx.fillRect(ox+x,oy+y,1,1);}
  }));
}

function createSmartMonoclePainter(eye,pixels){
  const frame=[];
  // Recolor the existing rim; keep its size, eyebrow, beak and eye opening.
  for(let y=18;y<=27;y++)for(let x=25;x<=33;x++){
    const i=y*48+x,p=i*4;
    if(!eye.mask.has(i)&&pixels[p+3]&&((pixels[p]===84&&pixels[p+1]===39)||(pixels[p]===173&&pixels[p+1]===60)))frame.push([x,y]);
  }
  return ctx=>{
    const dot=(x,y,color)=>{if(!eye.mask.has(y*48+x)){ctx.fillStyle=color;ctx.fillRect(x,y,1,1);}};
    frame.forEach(([x,y])=>dot(x,y,'#2f3e43'));
    [[27,18],[28,18],[29,18],[30,18],[26,19],[25,20],[25,21],[25,22],[30,27]].forEach(([x,y])=>dot(x,y,'#d6b76c'));
    [[28,18],[29,18],[25,20]].forEach(([x,y])=>dot(x,y,'#f4dfa5'));
    // The hinge and small chain establish a monocle silhouette at mobile sizes.
    for(let y=21;y<=23;y++)for(let x=34;x<=36;x++)dot(x,y,'#2f3e43');
    dot(33,22,'#2f3e43');dot(35,22,'#e5c373');
    [[35,24],[35,25],[35,26],[34,27],[34,28],[33,29],[32,29]].forEach(([x,y],i)=>{
      dot(x+1,y,'#6d5734');dot(x,y,i%2?'#d6b76c':'#f4dfa5');
    });
  };
}

function createSmartEyePainter(eyes,width=48){
  const shape=['.DDD.','DHDDD','DDDDD','DDDDD','DIIID','.DDD.'];
  const colors={D:'#30251f',I:'#6b4428',H:'#fff6de'};
  const dots=shape.flatMap((row,y)=>[...row].flatMap((kind,x)=>kind==='.'?[]:[{x,y,kind}]));
  const geometry=eyes.map(eye=>{
    const cells=[...eye.mask],xs=cells.map(i=>i%width),ys=cells.map(i=>Math.floor(i/width));
    const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    return {...eye,minX,maxX,minY,maxY,ox:Math.round((minX+maxX-4)/2),oy:minY+1};
  });
  const fits=(eye,dx,dy)=>dots.every(d=>eye.mask.has((eye.oy+d.y+dy)*width+eye.ox+d.x+dx));
  const safe=[];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if(geometry.every(eye=>fits(eye,dx,dy)&&fits(eye,-dx,dy)&&fits(eye,dx,-dy)))safe.push({dx,dy});
  }
  let previous={dx:0,dy:0};
  return function paintEyes(ctx,pose){
    const wantedX=Math.abs(pose.lookX)<.43?0:pose.lookX,wantedY=Math.abs(pose.lookY)<.43?0:pose.lookY;
    const score=p=>(p.dx-wantedX)**2+(p.dy-wantedY)**2+((p.dx===previous.dx&&p.dy===previous.dy)?-.035:0);
    const offset=(safe.length?safe:[{dx:0,dy:0}]).reduce((a,b)=>score(a)<=score(b)?a:b);
    previous=offset;
    geometry.forEach((eye,index)=>{
      const pixel=(x,y,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,1,1);};
      for(const i of eye.mask)pixel(i%width,Math.floor(i/width),'#ead4a5');
      for(const i of eye.mask)if(Math.floor(i/width)===eye.minY)pixel(i%width,eye.minY,'#dba961');
      for(const d of dots)pixel(eye.ox+d.x+offset.dx,eye.oy+d.y+offset.dy,colors[d.kind]);
      const close=pose.wink&&index===0?1:pose.blink;
      if(close>=.85){
        for(const i of eye.mask)pixel(i%width,Math.floor(i/width),'#ff7d1a');
        const cy=Math.round((eye.minY+eye.maxY)/2);
        for(let x=eye.minX+1;x<eye.maxX;x++){
          const y=(x===eye.minX+1||x===eye.maxX-1)?cy-1:cy;
          if(eye.mask.has(y*width+x))pixel(x,y,'#542714');
        }
      }else if(close>0){
        const rows=Math.round(close*(eye.maxY-eye.minY+1));
        for(const i of eye.mask)if(Math.floor(i/width)<eye.minY+rows)pixel(i%width,Math.floor(i/width),'#ff7d1a');
        const edgeY=eye.minY+rows-1;
        for(let x=eye.minX;x<=eye.maxX;x++)if(eye.mask.has(edgeY*width+x))pixel(x,edgeY,'#b85b20');
      }
    });
    return offset;
  };
}


function createSmartMotion({ mount, paint, onGreet = () => {} }) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const button = mount.matches('button') ? mount : mount.querySelector('button');
  const ACTION_MS = 1360, READ_MS = 5600, ADJUST_MS = 1500;
  let requestedMotion = true, focused = true, destroyed = false;
  let frame = 0, blinkTimer = 0, idleTimer = 0, previousTime = 0;
  let lookX = 0, lookY = 0, targetX = 0, targetY = 0;
  let blinkStart = null, blink = 0, actionStart = null, queued = false;
  let idleStart = null, idleKind = null, nextIdle = 'read', firstIdle = true;
  let pressed = false, pointerId = null, greetings = 0, lastPose = null;
  let readCount = 0, adjustCount = 0, lastPointerMove = performance.now();
  let ambient = null, ambientUntil = 0, ambientConsumed = false;
  const initialBox = mount.getBoundingClientRect();
  let inView = initialBox.bottom > 0 && initialBox.top < (window.innerHeight || 800);
  let dialogOpen = document.body.classList.contains('dialog-open');
  const enabled = () => requestedMotion && !reduced.matches;
  const active = () => !destroyed && enabled() && !document.hidden && focused && inView && !dialogOpen;

  function actionPose(now) {
    const rest = { action: 'idle', lift: 0, bookLift: 0, wing: 0, wink: false, pageTurn: 0, adjust: 0,
      bookPose: 'side', readStage: 'none', bookTravel: 0, bookOpen: 0 };
    if (actionStart === null) {
      if (pressed) return { ...rest, action: 'press', lift: 1 };
      if (idleStart !== null && idleKind === 'read') {
        const age = Math.max(0, now - idleStart);
        return { ...rest, action: 'read', ...createSmartReadingPose(age) };
      }
      if (idleStart !== null && idleKind === 'adjust') {
        const age = Math.max(0, now - idleStart);
        const adjust = age < 220 ? 1 : age < 1050 ? 2 : age < 1300 ? 1 : 0;
        return { ...rest, action: 'adjust', adjust };
      }
      return rest;
    }
    const age = Math.max(0, now - actionStart);
    if (age < 100) return { ...rest, action: 'press', lift: 1 };
    if (age < 260) {
      const t = (age - 100) / 160;
      return { ...rest, action: 'jump', lift: -Math.round(4 * (1 - (1-t)**2)), bookLift: Math.round(2 * t) };
    }
    if (age < 800) {
      const cycle=((age-260)/270)%1;
      return { ...rest, action: 'wave', lift: -4, bookLift: 2, wing: Math.round(2*Math.sin(cycle*Math.PI)) };
    }
    if (age < 960) {
      const t = (age - 800) / 160;
      return { ...rest, action: 'land', lift: -Math.round(4 * (1 - t*t)), bookLift: Math.round(2 * (1-t)) };
    }
    if (age < 1040) return { ...rest, action: 'land', lift: 1 };
    return { ...rest, action: 'wink', wink: age < 1240 };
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
    // Adjusting the monocle deliberately preserves awareness of the visitor.
    if (idleKind !== 'adjust' && ambient && now < ambientUntil && now-lastPointerMove > 2500)
      return { ...directionTo(ambient.x,ambient.y), source: 'ambient' };
    return { x: targetX, y: targetY, source: 'pointer' };
  }
  function render(now = performance.now(), force = false) {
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
    idleTimer = setTimeout(beginIdle, firstIdle ? 8000 + Math.random()*4000 : 18000 + Math.random()*14000);
  }
  function beginIdle() {
    idleTimer = 0;
    if (!active() || actionStart !== null || pressed) return;
    clearBlink(); ambient = null; ambientUntil = 0;
    idleKind = nextIdle; nextIdle = nextIdle === 'read' ? 'adjust' : 'read';
    idleStart = performance.now(); firstIdle = false;
    if (idleKind === 'read') readCount++; else adjustCount++;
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
      if (queued) { actionStart = now; queued = false; }
      else { actionStart = null; scheduleBlink(); scheduleIdle(); }
    }
    if (idleStart !== null && now - idleStart >= (idleKind === 'read' ? READ_MS : ADJUST_MS)) {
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
    actionStart = null; queued = false; pressed = false; pointerId = null;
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
    clearIdle(); pressed = true; pointerId = event.pointerId ?? null;
    clearBlink(); render(performance.now(), true);
  }
  function release(event) {
    if (!pressed || (pointerId !== null && event.pointerId !== undefined && event.pointerId !== pointerId)) return;
    pressed = false; pointerId = null;
    render(performance.now(), true); scheduleBlink(); scheduleIdle(); queue();
  }
  function greet() {
    if (destroyed) return;
    greetings++; onGreet();
    if (document.hidden) return;
    focused = true; pressed = false; pointerId = null;
    clearIdle();
    if (!active()) { render(performance.now(), true); return; }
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
    setMotion(value) { if (!destroyed) { requestedMotion = Boolean(value); refresh(); } },
    greet,
    state() {
      return { enabled: enabled(), requestedMotion, reducedMotion: reduced.matches,
        lookX, lookY, gazeSource: gazeTarget(performance.now()).source, blink, blinking: blink > 0,
        ...actionPose(performance.now()), queued, pressed, waving: actionStart !== null,
        reading: idleKind === 'read', adjusting: idleKind === 'adjust', readCount, adjustCount, greetings,
        hidden: document.hidden, focused, inView, destroyed };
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
