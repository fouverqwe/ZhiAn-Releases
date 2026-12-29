'use strict';
// Capture the original button before commit replaces the list. Only a successful
// save may draw a check or move the progress indicator.
function prepareDoseFeedback(key){
 const find=()=>Array.from(main.querySelectorAll('.doseCard')).find(el=>el.dataset.slot===key);
 const before=find(),button=before?.querySelector('.takeDose');
 if(!button||!before.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const old=before.getBoundingClientRect(),r=button.getBoundingClientRect(),top=main.scrollTop;
 return ()=>{
  const card=find();if(!card?.classList.contains('logged'))return;
  const height=card.getBoundingClientRect().height;
  const stamp=document.createElement('div');stamp.className='doseStamp';stamp.setAttribute('role','status');
  stamp.setAttribute('aria-label',card.querySelector('time').textContent+' 已服药');
  Object.assign(stamp.style,{left:(r.left-old.left)+'px',top:Math.max(height-7,r.top-old.top)+'px',width:r.width+'px',height:r.height+'px'});
  stamp.innerHTML=`<svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="12" fill="currentColor"/><path d="M8 14l4 4 8-8" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></svg><span>已服药</span>`;
  card.append(stamp);
  const room=Math.max(old.height,stamp.offsetTop+r.height+12);
  const settle=card.animate([{height:room+'px',backgroundColor:'#e2f5ec'},{height:room+'px',backgroundColor:'#eaf9f2',offset:.57},{height:height+'px',backgroundColor:'#fff'}],{duration:480,easing:'ease-in-out',fill:'both'});
  main.scrollTop=top;
  const progress=main.querySelector('.hero progress');
  if(progress){
   const overlay=document.createElement('i');overlay.className='progressStep';overlay.setAttribute('aria-hidden','true');
   Object.assign(overlay.style,{left:(progress.offsetLeft+progress.offsetWidth*(progress.value-1)/progress.max)+'px',top:progress.offsetTop+'px',width:progress.offsetWidth/progress.max+'px',height:progress.offsetHeight+'px'});
   progress.after(overlay);
   const fill=overlay.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:325,easing:'cubic-bezier(.23,.7,.3,1)',fill:'forwards'});
   fill.onfinish=()=>overlay.remove();
  }
  settle.onfinish=()=>{stamp.remove();settle.cancel()};
 };
}
const trendUI=(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const motion=()=>!reduce.matches&&!!main.animate&&!document.hidden;
 let press=null,blocked=null;
 function cancelPress(){
  if(press){blocked=press.card;press.card.classList.remove('pressed');press.card.querySelector('.tapWave')?.remove();press=null}

 }
 function wave(card,x,y){
  if(!motion())return;
  const r=card.getBoundingClientRect(),size=Math.hypot(r.width,r.height)*2;
  const el=document.createElement('i');el.className='tapWave';el.setAttribute('aria-hidden','true');
  el.style.cssText=`width:${size}px;height:${size}px;left:${x-r.x-size/2}px;top:${y-r.y-size/2}px`;
  card.append(el);
  const a=el.animate([{transform:'scale(.02)',opacity:.13},{transform:'scale(1)',opacity:0}],{duration:235,easing:'ease-out',fill:'forwards'});
  a.onfinish=()=>el.remove();
 }
 document.addEventListener('pointerdown',e=>{
  cancelPress();blocked=null;
  const card=e.target.closest('main .trend[data-key]');
  if(!card||e.target.closest('.pinLayer'))return;
  if(!e.isPrimary||e.button!==0||$('.pinLayer')){blocked=card;return}
  press={card,id:e.pointerId,x:e.clientX,y:e.clientY};
  wave(card,e.clientX,e.clientY);card.classList.add('pressed');
 },true);
 document.addEventListener('pointermove',e=>{
  if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>8){cancelHold();cancelPress()}
 },true);
 document.addEventListener('pointerup',e=>{
  if(!press||e.pointerId!==press.id)return;
  const {card}=press;press=null;card.classList.remove('pressed');
  if(!card.contains(e.target))blocked=card;
 },true);
 document.addEventListener('pointercancel',cancelPress,true);
 window.addEventListener('blur',cancelPress);window.addEventListener('resize',cancelPress);
 main.addEventListener('click',e=>{
  const card=e.target.closest('.trend[data-key],.metricIndexItem');
  if(!card||e.target.closest('.pinLayer'))return;
  e.stopPropagation();
  if(card.classList.contains('pinOpen')||e.detail&&blocked===card)return;
  const link=card.querySelector('.trendLink'),source=tab;
  const open=()=>{
   if(!card.isConnected||source!==tab||!sheet.hidden||$('.pinLayer')||$('#deleteLayer'))return;
   card.querySelector('.tapWave')?.remove();
   navigate(8,card.dataset.key?card:null);detailName=link.dataset.id;detailKey=card.dataset.key||'';render();
  };
  open();
 });
 function closeMenu(){
  const b=main.querySelector('.recordMore[aria-expanded=true]');if(!b)return false;
  b.setAttribute('aria-expanded','false');b.closest('article').querySelector('.recordOptions').hidden=true;return true;
 }
 document.addEventListener('click',e=>{
  const more=e.target.closest('.recordMore'),wasOpen=more?.getAttribute('aria-expanded')==='true';
  closeMenu();if(!more||wasOpen)return;
  more.setAttribute('aria-expanded','true');const options=more.closest('article').querySelector('.recordOptions');options.hidden=false;
  if(options.getBoundingClientRect().bottom>innerHeight)options.scrollIntoView({block:'nearest'});
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
 // The expanded dock reserves its full height while native scroll consumes the graph.
 // Once settled, drop the consumed space so returning to scrollTop=0 keeps the strip.
 let dock=null;
 function bind(previous){
  dock?.destroy();dock=null;main.style.removeProperty('--strip-height');main.style.removeProperty('--bar-height');
  const el=main.querySelector('.trendDock');if(!el)return;
  const graph=el.querySelector('.detailGraph'),meta=el.querySelector('.detailMeta'),bar=el.querySelector('.panelResult');
  const heading=main.firstElementChild;
  main.style.setProperty('--bar-height',heading.offsetHeight+'px');
  if(!graph.firstElementChild){main.style.setProperty('--strip-height',el.offsetHeight+'px');return}
  const key=el.firstElementChild.dataset.key;
  let range=0,graphHeight=0,metaHeight=0,folded=false,amount=0,drag=null,frame=0,idle=0,touching=false;
  const clamp=n=>Math.min(1,Math.max(0,n));
  function paint(v){
   amount=clamp(v);
   el.style.setProperty('--fold',amount);
   graph.style.height=(1-amount)*graphHeight+'px';
   meta.style.height=(1-amount)*metaHeight+'px';
   el.style.marginBottom=folded?'0px':amount*range+'px';
   const small=amount>=.55;
   if(bar.getAttribute('aria-expanded')!==String(!small)){
    bar.setAttribute('aria-expanded',String(!small));bar.setAttribute('aria-label',small?'展开趋势图':'收起趋势图');
   }
  }
  function measure(){
   main.style.setProperty('--bar-height',heading.offsetHeight+'px');
   graph.style.height=meta.style.height='auto';graphHeight=graph.offsetHeight;metaHeight=meta.offsetHeight;range=graphHeight+metaHeight;
   main.style.setProperty('--strip-height',(el.offsetHeight-range)+'px');paint(amount);
  }
  function normalize(){
   if(folded||amount<1)return;
   const y=Math.max(0,main.scrollTop-range);folded=true;paint(1);main.scrollTop=y;
  }
  function settle(to){
   cancelAnimationFrame(frame);clearTimeout(idle);
   const from=amount,start=performance.now(),duration=motion()?Math.max(110,210*Math.abs(to-from)):0;
   function tick(now){
    const t=duration?clamp((now-start)/duration):1;
    paint(from+(to-from)*(1-(1-t)**3));
    if(!folded)main.scrollTop=range*amount;
    if(t<1){frame=requestAnimationFrame(tick);return}
    frame=0;if(to)normalize();else{folded=false;paint(0);main.scrollTop=0}
   }
   tick(start);
  }
  function endScroll(){
   if(folded||frame||touching||drag||!amount)return;
   if(amount>=1)normalize();else settle(amount>.33?1:0);
  }
  function scroll(){
   if(folded||frame||drag)return;
   paint(main.scrollTop/Math.max(1,range));clearTimeout(idle);idle=setTimeout(endScroll,115);
  }
  function start(e){
   if(e.touches.length!==1){drag=null;return}
   touching=true;clearTimeout(idle);
   if(frame){cancelAnimationFrame(frame);frame=0;if(folded)paint(1)}
   normalize();drag=null;
   if(folded){const t=e.touches[0];drag={x:t.clientX,y:t.clientY,active:false,dy:0}}
  }
  function pull(e){
   if(!drag||e.touches.length!==1)return;
   const t=e.touches[0];
   if(main.scrollTop>0){drag.y=t.clientY;return}
   const dy=t.clientY-drag.y;
   if(!drag.active){
    if(Math.abs(t.clientX-drag.x)>Math.max(9,dy)){drag=null;return}
    if(dy<5)return;
    // The browser may have already started a native scroll. At its top, the
    // remaining distance still belongs to the pull gesture in the same stroke.
    drag.active=true;
   }
   if(e.cancelable)e.preventDefault();drag.dy=dy;paint(1-clamp(dy/Math.max(130,range)));
  }
  function end(e){
   touching=false;const d=drag;drag=null;
   if(d?.active){if(e.cancelable)e.preventDefault();settle(e.type==='touchend'&&d.dy>=48?0:1)}
   else if(!folded){clearTimeout(idle);idle=setTimeout(endScroll,125)}
  }
  function toggle(){if(folded||amount>.55){main.scrollTop=0;settle(0)}else settle(1)}
  function wheel(e){if(folded&&!main.scrollTop&&e.deltaY<-14&&!frame){e.preventDefault();settle(0)}}
  const ac=new AbortController();
  for(const [name,fn,passive] of [['touchstart',start,true],['touchmove',pull,false],['touchend',end,false],['touchcancel',end,true],['scroll',scroll,true],['wheel',wheel,false]])main.addEventListener(name,fn,{passive,signal:ac.signal});
  window.addEventListener('resize',measure,{signal:ac.signal});bar.onclick=toggle;
  measure();
  if(previous?.key===key){folded=previous.folded;paint(folded?1:previous.amount);el.querySelector('.series').scrollLeft=previous.left;main.scrollTop=previous.top}
  dock={snapshot:()=>({key,folded,amount,left:el.querySelector('.series').scrollLeft,top:main.scrollTop}),destroy(){ac.abort();clearTimeout(idle);cancelAnimationFrame(frame)}};
 }
 return {cancelPress,closeMenu,bind,snapshot:()=>dock?.snapshot()};
})();
