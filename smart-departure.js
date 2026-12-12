/* The profile link is a short journey. Repository links keep their normal behavior. */
(() => {
  'use strict';
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ease=n=>{n=clamp(n);return n*n*(3-2*n);};
  function profileURL(href){
    try{
      const u=new URL(href,location.href);
      return u.protocol==='https:'&&u.hostname==='github.com'&&/^\/[\w-]+\/?$/.test(u.pathname)&&!u.search&&!u.hash?u:null;
    }catch{return null;}
  }
  function timeline(age,distance){
    const anticipation=clamp((age-560)/200),jump=clamp((age-760)/520);
    const land=clamp((age-1280)/440),rise=clamp((age-1720)/1150);
    const perched=age>=1280;
    // The load compresses the ropes, rebounds once and settles at rest.
    const bounce=Math.sin(land*Math.PI*2)*(1-land)**1.7;
    const drift=Math.sin(rise*Math.PI*2)*(1-rise)**2;
    return {
      stage:age<560?'rope':age<760?'prepare':age<1280?'jump':age<1720?'landing':age<2870?'ascending':'gone',
      drop:ease(age/560),anticipation,jump,land,rise,perched,
      lift:distance*rise*rise,
      depression:2.9*bounce,
      angle:.027*bounce+.014*drift,
      sway:1.2*drift,
      done:age>=2950
    };
  }
  function sceneGeometry(p,box,viewportWidth){
    const scale=box.width/48;
    // Land on the open side of Smart. Clamp the whole perch inside the screen,
    // including narrow layouts where the mascot is next to the right margin.
    // Leave a few clear pixels between the falling knot and the folded wing.
    const hop=50,halfBar=30,inPlace=viewportWidth<=640;
    const margin=inPlace?4:12;
    const direction=box.left+(24+hop+halfBar)*scale<=viewportWidth-margin?1:-1;
    const minX=(margin-box.left)/scale+halfBar,maxX=(viewportWidth-margin-box.left)/scale-halfBar;
    // On narrow screens the perch lowers behind the owl for an in-place hop, keeping
    // the animation out of the neighboring name and introduction column.
    const targetX=Math.max(minX,Math.min(maxX,24+(inPlace?0:direction*hop)));
    const startY=-box.top/scale-8;
    const perch={x:targetX+direction*p.sway,y:startY+(40-startY)*p.drop+p.depression-p.lift};
    const angle=direction*p.angle;
    const bird=p.perched?{x:perch.x-24,y:perch.y-46,angle}: {
      // Most of the horizontal impulse happens at takeoff. The height is
      // ballistic, with the landing six cells above the starting position.
      x:(targetX-24)*(.8*p.jump+.2*ease(p.jump)),
      y:-6*p.jump-(inPlace?48:72)*p.jump*(1-p.jump),
      angle:inPlace?0:direction*(-.028*Math.sin(p.anticipation*Math.PI)+.065*Math.sin(p.jump*Math.PI))
    };
    return {
      scale,direction,lookX:Math.sign(targetX-24),perch,bird,angle,
      ropes:[-25,25].map(dx=>({x:perch.x+dx*Math.cos(angle),y:perch.y+dx*Math.sin(angle)}))
    };
  }
  function departurePose(p,rig){
    // Follow the descending beam, then look at the landing point just ahead
    // of the feet. On a phone the target remains centered behind Smart.
    const dx=rig.perch.x-rig.bird.x-24,dy=rig.perch.y-rig.bird.y-21;
    const lookX=p.perched?0:Math.max(-1,Math.min(1,dx/24));
    const lookY=p.perched?1-ease((p.land-.18)/.42)-ease(p.rise/.22):Math.max(-1,Math.min(1,dy/24));
    let wing=0,squash=0,tuft=0,bookLift=0,blink=0;
    if(p.stage==='prepare'){
      // Fold the knees without sliding either foot.
      squash=Math.round(2*ease(p.anticipation/.62)*(1-ease((p.anticipation-.62)/.38)));
      if(p.anticipation>.54)tuft=1;
      if(p.anticipation>.78)wing=1;
    }else if(p.stage==='jump'){
      wing=p.jump<.12?2:p.jump<.32?3:p.jump<.66?2:1;
      bookLift=Math.round(1.4*Math.sin(Math.PI*p.jump));
      tuft=p.jump<.32?-1:p.jump>.65?1:0;
    }else if(p.stage==='landing'){
      wing=p.land<.39?1:0;
      squash=Math.round(2*ease(p.land/.14)*(1-ease((p.land-.14)/.3)));
      tuft=p.land<.13?1:p.land<.4?-1:p.land<.56?1:0;
      blink=ease(p.land/.12)*(1-ease((p.land-.16)/.20));
    }else if(p.stage==='ascending'){
      // A short farewell with the free wing before looking up the ropes.
      wing=p.rise<.08?1:p.rise<.23?2:p.rise<.31?1:0;
      if(p.rise>.22)tuft=-1;
    }
    return {action:'depart',gazeSource:'perch',lookX,lookY,blink,wing,bookLift,squash,tuft,
      bookPose:'side',lift:0,grip:0,wink:false};
  }
  // Pixel drawing helpers. The original bird renderer supplies every wing,
  // book and facial pose; only the perch and small curling toes are added here.
  const colors={edge:'#69351f',wood:'#db8742',light:'#f9bb66',shade:'#ac5626',grain:'#c86a30',
    rope:'#9a5d36',ropeLight:'#efba72',twine:'#cd874c',glint:'#ffe197',foot:'#ffc52c',footEdge:'#693219'};
  function dot(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);}
  function paintPerch(ctx){
    // Rasterize once. Keep the part supporting the toes perfectly level.
    dot(ctx,-29,0,58,6,colors.edge);
    dot(ctx,-30,1,60,4,colors.edge);
    dot(ctx,-29,1,58,4,colors.wood);
    dot(ctx,-28,1,56,1,colors.light);
    dot(ctx,-28,4,56,1,colors.shade);
    // Cut ends, broken highlights and a single grain knot offset from the feet.
    for(const x of [-29,28]){
      dot(ctx,x,2,1,3,colors.shade);
      dot(ctx,x,1,1,1,colors.glint);
    }
    for(const [x,w] of [[-21,7],[-12,3],[-4,5],[9,4],[17,4]])dot(ctx,x,1,w,1,colors.glint);
    for(const [x,y,w] of [[-22,3,5],[-17,2,4],[-5,3,8],[3,2,4],[17,3,5]])dot(ctx,x,y,w,1,colors.grain);
    dot(ctx,11,3,6,1,colors.shade);dot(ctx,13,2,3,1,colors.light);dot(ctx,14,2,1,1,colors.shade);
    // Each rope wraps around the timber. Two offset turns make the loop
    // readable at phone size without a separate icon or floating hardware.
    for(const x of [-25,25]){
      dot(ctx,x-2,-2,4,9,colors.edge);
      dot(ctx,x-3,-1,6,7,colors.edge);
      dot(ctx,x-2,-1,4,7,colors.rope);
      dot(ctx,x-2,-1,4,1,colors.ropeLight);
      dot(ctx,x-2,0,4,1,colors.shade);
      for(let j=0;j<4;j++){
        const y=1+(j>>1);
        dot(ctx,x-2+j,y,1,2,colors.twine);
        dot(ctx,x-2+j,y,1,1,colors.ropeLight);
        dot(ctx,x-2+j,y+3,1,1,colors.ropeLight);
      }
      dot(ctx,x-2,1,2,1,colors.glint);
      dot(ctx,x-1,4,1,1,colors.glint);
    }
  }
  function paintRope(ctx,x,startY,endY){
    const bottom=Math.floor(endY+1);
    for(let y=Math.floor(startY);y<=bottom;y++){
      dot(ctx,x-1,y,2,1,colors.rope);
      // The grain follows the rope as it travels, anchored at its lower end.
      const phase=(bottom-y)%5;
      if(phase<4)dot(ctx,x-1+(phase>>1),y,1,1,phase===1||phase===2?colors.ropeLight:colors.twine);
    }
  }
  function paintClaws(ctx){
    for(const x of [-7,7]){
      dot(ctx,x-3,-2,6,3,colors.footEdge);dot(ctx,x-2,-2,4,2,colors.foot);
      for(const dx of [-2,1]){
        dot(ctx,x+dx-1,0,3,2,colors.footEdge);
        dot(ctx,x+dx,2,1,1,colors.footEdge);
        dot(ctx,x+dx,0,1,2,colors.foot);
        dot(ctx,x+dx,-1,1,1,colors.glint);
      }
    }
  }
  window.createSmartDeparture=function({mount,canvas,ground,paint,motion,isReady,onRestore=()=>{}}){
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const localPreview=['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).has('smart-departure-preview');
    const button=mount.querySelector('button'),corner=mount.parentElement;
    const status=document.createElement('span');
    status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    status.style.cssText='position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);';
    document.body.append(status);
    const bird=document.createElement('canvas');bird.width=bird.height=48;
    const birdContext=bird.getContext('2d');birdContext.imageSmoothingEnabled=false;
    const perchSprite=document.createElement('canvas');perchSprite.width=64;perchSprite.height=10;
    const perchContext=perchSprite.getContext('2d');perchContext.translate(32,2);paintPerch(perchContext);
    let run=null,raf=0,failsafe=0,restoreTimer=0,overlay=null,context=null,box=null;
    let oldCanvasVisibility='',oldGroundVisibility='',oldButtonDisabled=false,oldScrollBehavior='';
    const allowed=()=>isReady()&&!reduced.matches&&!document.body.classList.contains('motion-off')&&!document.body.classList.contains('dialog-open');
    function restore(){
      cancelAnimationFrame(raf);clearTimeout(failsafe);clearTimeout(restoreTimer);
      raf=failsafe=restoreTimer=0;run=null;
      overlay?.remove();overlay=context=null;
      canvas.style.visibility=oldCanvasVisibility;ground.style.visibility=oldGroundVisibility;
      button.disabled=oldButtonDisabled;document.documentElement.style.scrollBehavior=oldScrollBehavior;
      corner.classList.remove('smart-is-departing');delete mount.dataset.departure;
      delete mount.dataset.suspensionAngle;delete mount.dataset.suspensionLoad;
      motion.setSuspended(false);status.textContent='';onRestore();
    }
    function finish(){
      if(!run||run.finished)return;
      run.finished=true;cancelAnimationFrame(raf);raf=0;
      if(run.preview){
        mount.dataset.departure='complete';status.textContent='Smart 已出发，预览结束。';
        clearTimeout(failsafe);restoreTimer=setTimeout(restore,650);return;
      }
      const url=run.url;clearTimeout(failsafe);
      // Same-tab navigation preserves the visual handoff; modified clicks are never intercepted.
      location.assign(url);
      // Restore if navigation is prevented, and when returning with the browser's Back button.
      restoreTimer=setTimeout(restore,1500);
    }
    function prepareScene(){
      box=mount.getBoundingClientRect();
      overlay=document.createElement('canvas');overlay.setAttribute('aria-hidden','true');
      overlay.className='smart-rope-overlay';
      // Use the same viewport box as the fixed overlay, excluding scrollbars.
      overlay.width=document.documentElement.clientWidth||window.innerWidth;
      overlay.height=document.documentElement.clientHeight||window.innerHeight;
      overlay.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:90;image-rendering:pixelated;';
      document.body.append(overlay);context=overlay.getContext('2d');context.imageSmoothingEnabled=false;
      canvas.style.visibility='hidden';ground.style.visibility='hidden';
    }
    function draw(age){
      const s=box.width/48,p=timeline(age,box.top/s+49);
      const rig=sceneGeometry(p,box,overlay.width);
      mount.dataset.departure=p.stage;
      mount.dataset.suspensionAngle=String(Math.round(rig.angle*180/Math.PI));
      mount.dataset.suspensionLoad=String(p.perched?1:0);
      paint({...departurePose(p,rig),...run.tuckBook?.(age)});
      birdContext.clearRect(0,0,48,48);birdContext.drawImage(canvas,0,0);
      if(p.perched){birdContext.clearRect(12,45,10,3);birdContext.clearRect(27,45,10,3);}
      context.clearRect(0,0,overlay.width,overlay.height);
      context.save();context.translate(box.left,box.top);context.scale(s,s);
      // Each rope is vertical in world space. Only the perch and bird tilt;
      // the two rope ends follow the independently transformed attachment points.
      for(const rope of rig.ropes)paintRope(context,rope.x,-box.top/s,rope.y);
      if(p.stage!=='gone'){
        context.save();context.translate(rig.perch.x,rig.perch.y);context.rotate(rig.angle);
        // Rotate an already rasterized sprite, rather than antialiased shapes.
        context.drawImage(perchSprite,-32,-2,64,10);
        if(p.perched){context.drawImage(bird,-24,-46,48,48);paintClaws(context);}
        context.restore();
        if(!p.perched){
          // Rotate about the feet while anticipating and jumping; never stretch
          // the body or turn the short balancing wing into a human arm.
          context.save();context.translate(rig.bird.x+24,rig.bird.y+46);context.rotate(rig.bird.angle);
          context.drawImage(bird,-24,-46,48,48);context.restore();
        }
      }
      context.restore();
      return p;
    }
    function tick(now){
      if(!run)return;
      if(!allowed()){finish();return;}
      if(run.scrollMs&&now-run.start<run.scrollMs){
        window.scrollTo({top:run.scrollY*(1-ease((now-run.start)/run.scrollMs)),behavior:'instant'});
      }else{
        if(!overlay){
          if(run.scrollMs)window.scrollTo({top:0,behavior:'instant'});
          prepareScene();run.sceneStart=now;
        }
        const age=run.holdAt??(now-run.sceneStart);
        const pose=draw(age);
        if(run.holdAt!==null)return;
        if(pose.done){finish();return;}
      }
      raf=requestAnimationFrame(tick);
    }
    function start(url,{preview=false,holdAt=null}={}){
      if(run)return false;
      if(!allowed())return false;
      const rect=mount.getBoundingClientRect();
      oldCanvasVisibility=canvas.style.visibility;oldGroundVisibility=ground.style.visibility;
      oldButtonDisabled=button.disabled;oldScrollBehavior=document.documentElement.style.scrollBehavior;
      const tuckBook=motion.bookHandoff?.();
      motion.setSuspended(true);button.disabled=true;corner.classList.add('smart-is-departing');
      document.documentElement.style.scrollBehavior='auto';
      const needsScroll=rect.top<32||rect.bottom>window.innerHeight-24;
      run={url,preview,holdAt,tuckBook,start:performance.now(),scrollY:window.scrollY,scrollMs:needsScroll?480:0};
      mount.dataset.departure=needsScroll?'returning':'rope';status.textContent='Smart 带你前往 GitHub。';
      if(holdAt===null)failsafe=setTimeout(finish,5000);
      raf=requestAnimationFrame(tick);return true;
    }
    function matchingLink(event){
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return null;
      const link=event.target.closest?.('a[href]');
      if(!link||link.hasAttribute('download'))return null;
      const url=profileURL(link.href);
      // The editor owns the profile address; no account is hard-coded here.
      const configured=[...document.querySelectorAll('.profile-resources a[href],.contact-list a[href]')]
        .map(a=>profileURL(a.href)).filter(Boolean);
      return url&&configured.some(u=>u.pathname.replace(/\/$/,'').toLowerCase()===url.pathname.replace(/\/$/,'').toLowerCase())?url.href:null;
    }
    function click(event){
      const url=matchingLink(event);if(!url)return;
      if(run){event.preventDefault();return;}
      if(!allowed())return;
      if(start(url,{preview:localPreview}))event.preventDefault();
    }
    function cancelOnKey(event){if(run&&event.key==='Escape'){event.preventDefault();restore();}}
    function cancelOnInput(){if(run)restore();}
    function onPageShow(){if(run)restore();}
    document.addEventListener('click',click);
    document.addEventListener('keydown',cancelOnKey);
    window.addEventListener('wheel',cancelOnInput,{passive:true});
    window.addEventListener('touchmove',cancelOnInput,{passive:true});
    window.addEventListener('resize',cancelOnInput);
    window.addEventListener('pageshow',onPageShow);
    const style=document.createElement('style');
    style.textContent='.smart-is-departing #parrot-message,.smart-is-departing .smart-discovery,.smart-is-departing .pet-name{visibility:hidden}';
    document.head.append(style);
    return {
      cancel(){if(run)restore();},
      // Used by the local review page: real profile links there preview without leaving.
      preview({at=null,fromBottom=false}={}){
        if(!localPreview)return false;
        if(run)restore();
        window.scrollTo({top:fromBottom?document.documentElement.scrollHeight:0,behavior:'instant'});
        return start('',{preview:true,holdAt:at});
      },
      state:()=>({active:Boolean(run),stage:mount.dataset.departure||'idle',preview:localPreview}),
      destroy(){
        if(run)restore();status.remove();style.remove();
        document.removeEventListener('click',click);document.removeEventListener('keydown',cancelOnKey);
        window.removeEventListener('wheel',cancelOnInput);window.removeEventListener('touchmove',cancelOnInput);
        window.removeEventListener('resize',cancelOnInput);window.removeEventListener('pageshow',onPageShow);
      }
    };
  };
})();
