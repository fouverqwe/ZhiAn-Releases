'use strict';
function briefStatus(message){
 toast(message);clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,1450);
}
(()=>{
 // Touch listeners are attached only to live bottom sheets. Let the browser
 // own upward swipes, sideways gestures and scrolls starting below the top.
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const bound=new WeakSet();
 let drag=null,settle=null,visible=null,finished=null;
 function surfaceChange(panel,drawer){
  if(visible?.panel===panel||!visible&&!panel)return;
  const prior=visible;visible=null;
  if(prior){
   prior.rise?.cancel();prior.fade?.cancel();
   if(prior.panel!==finished&&!prior.panel.isConnected&&!$('#deleteLayer')&&
      (prior.kind==='drawer'&&!sheet.hidden||!panel&&sheet.hidden))routes.drop(prior.panel,prior.kind,prior.top);
   finished=null;
  }
  if(!panel)return prior;
  const layer=drawer||sheet;
  const state=visible={panel,kind:drawer?'drawer':panel.classList.contains('planPopup')?'menu':'half',top:0};
  if(bound.has(panel)||reduce.matches||!panel.animate||document.hidden||prior?.kind==='menu'&&state.kind==='menu')return;
  // When returning from a full form the old page slides away above the ready panel.
  if(!drawer&&routes.hasFull())return;
  routes.clear();
  const opts={duration:265,easing:'cubic-bezier(.22,.62,.26,1)',fill:'backwards'};
  const swap=prior&&!prior.panel.isConnected&&prior.kind!=='drawer';
  if(swap)routes.recede(prior,opts);
  state.rise=panel.animate([{transform:'translate3d(0,102%,0)'},{transform:'translate3d(0,0,0)'}],opts);
  state.fade=layer.animate([{backgroundColor:'transparent'},{backgroundColor:getComputedStyle(layer).backgroundColor}],opts);
 }
 function interrupt(){
  if(!settle)return;
  settle.animation.cancel();settle.fade.cancel();settle=null;
 }
 const shiftY=y=>`translate3d(0,${y}px,0)`;
 function tint(d,y){return `rgba(${d.rgb},${d.alpha*Math.max(0,1-y/d.height)})`}
 function finish(release){
  const d=drag;drag=null;
  if(!d?.active)return;
  const {panel,layer}=d;
  panel.classList.remove('pulling');
  panel.style.removeProperty('transform');layer.style.removeProperty('background-color');
  if(!panel.isConnected)return;
  // Do not count the panel's own entrance as a downward gesture.
  const distance=d.offset-d.base;
  const fast=d.speed>=.75&&distance>=Math.min(145,Math.max(72,d.height*.23));
  const close=release&&d.speed>-.45&&(distance>=d.height*.5||fast)&&!$('#deleteLayer')&&
   (d.drawer?d.drawer===$('#medDrawer'):!$('#medDrawer')&&panel===sheet.firstElementChild);
  function done(){
   if(!close||!panel.isConnected||$('#deleteLayer'))return;
   finished=panel;
   if(d.drawer){if(d.drawer===$('#medDrawer'))medPick.close()}
   else if(!$('#medDrawer')&&panel===sheet.firstElementChild)closeForm();
  }
  if(d.offset<=0||reduce.matches||!panel.animate){done();return}
  const to=close?d.height+3:0;
  const travel=Math.min(1,Math.abs(to-d.offset)/d.height);
  const options={duration:Math.round(Math.max(95,125+120*travel-32*Math.max(0,close?d.speed:-d.speed))),
   easing:close?'cubic-bezier(.24,.48,.42,1)':'cubic-bezier(.18,.82,.23,1)',fill:'both'};
  const animation=panel.animate([{transform:shiftY(d.offset)},{transform:shiftY(to)}],options);
  const fade=layer.animate([{backgroundColor:tint(d,d.offset)},{backgroundColor:tint(d,to)}],options);
  settle={panel,animation,fade,close};
  animation.onfinish=()=>{if(settle?.animation!==animation)return;interrupt();done()};
 }
 function cancel(){finish(false)}
 function bindPull(panel){
  if(!panel||bound.has(panel))return;
  bound.add(panel);
  panel.addEventListener('scroll',e=>{if(visible?.panel===panel)visible.top=e.target.scrollTop},true);
  panel.addEventListener('touchstart',e=>{
   if(settle?.close)return;
   if(drag||e.touches.length!==1){cancel();return}
   const t=e.touches[0],target=e.target;
   if(t.clientX<20||t.clientX>innerWidth-20||$('#deleteLayer'))return;
   const scroller=target.closest('.medChoices,.medHints,textarea');
   if(panel.scrollTop>1||scroller?.scrollTop>1)return;
   // Read the moving panel only when the user takes control of the vertical axis.
   const r=panel.getBoundingClientRect();
   const layer=panel.closest('#medDrawer')||sheet;
   const color=getComputedStyle(layer).backgroundColor.match(/[.0-9]+/g);
   drag={layer,rgb:color.slice(0,3).join(','),alpha:Number(color[3]||1),time:e.timeStamp,speed:0,velocity:strokeVelocity(t.clientY,e.timeStamp),panel,drawer:panel.closest('#medDrawer'),id:t.identifier,x:t.clientX,start:t.clientY,last:t.clientY,
    height:r.height,base:0,offset:0,scroller,active:false};
  },{passive:true});
  panel.addEventListener('touchmove',e=>{
   const d=drag;if(!d||d.panel!==panel)return;
   const t=e.touches[0];
   if(e.touches.length!==1||t.identifier!==d.id||!e.cancelable)return cancel();
   const dx=Math.abs(t.clientX-d.x),dy=t.clientY-d.start;
   if(!d.active){
    if(Math.max(dx,Math.abs(dy))<6)return;
    if(Math.abs(dy)<=dx*1.2||panel.scrollTop>1||d.scroller?.scrollTop>1)return cancel();
    const matrix=getComputedStyle(panel).transform;
    d.base=matrix==='none'?0:Math.max(0,new WebKitCSSMatrix(matrix).m42);
    if(dy<0&&d.base<1)return cancel();
    if(visible?.panel===panel){visible.rise?.cancel();visible.fade?.cancel()}
    interrupt();
    const color=getComputedStyle(d.layer).backgroundColor.match(/[.0-9]+/g);
    d.alpha=Number(color[3]||1);
    d.active=true;panel.classList.add('pulling');
   }
   e.preventDefault();
   d.speed=d.velocity(t.clientY,e.timeStamp);
   d.time=e.timeStamp;d.last=t.clientY;d.offset=Math.max(0,d.base+dy);
   panel.style.transform=shiftY(d.offset);d.layer.style.backgroundColor=tint(d,d.offset);
  },{passive:false});
  panel.addEventListener('touchend',e=>{
   const d=drag;if(!d||d.panel!==panel)return;
   const t=e.changedTouches[0];
   if(!t||t.identifier!==d.id||e.touches.length)return cancel();
   if(d.active&&e.cancelable)e.preventDefault();
   d.speed=d.velocity(t.clientY,e.timeStamp);d.last=t.clientY;finish(true);
  },{passive:false});
  panel.addEventListener('touchcancel',cancel,{passive:true});
 }
 window.addEventListener('blur',cancel);
 window.addEventListener('resize',cancel);
 document.addEventListener('visibilitychange',cancel);
 // A drag that begins inside the form can also generate a click on its parent.
 let shadeStart=null;
 sheet.addEventListener('pointerdown',e=>{
  shadeStart=e.target===sheet&&e.isPrimary&&e.button===0&&sheet.classList.contains('halfPage')?{x:e.clientX,y:e.clientY,form:sheet.firstElementChild}:null;
 },true);
 sheet.addEventListener('pointercancel',()=>{shadeStart=null},true);
 sheet.addEventListener('click',e=>{
  const start=shadeStart;shadeStart=null;
  if(e.target!==sheet||!start||start.form!==sheet.firstElementChild||!sheet.classList.contains('halfPage')||$('#medDrawer')||$('#deleteLayer'))return;
  if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>12)return;
  e.stopPropagation();goBack();
 });
 const chrome=[$('header'),main,$('nav')];
 function layers(){
  const dialog=$('#deleteLayer'),drawer=$('#medDrawer');
  const blocked=!!(dialog||drawer||!sheet.hidden);
  for(const el of chrome)if(el.hasAttribute('inert')!==blocked)el.toggleAttribute('inert',blocked);
  sheet.toggleAttribute('inert',!!(dialog||drawer));
  const form=sheet.firstElementChild;
  const half=!!form?.classList.contains('halfForm');
  sheet.classList.toggle('halfPage',half);
  const surface=drawer?.querySelector('section')||(half||form?.classList.contains('planPopup')?form:null);
  if(drag&&(drag.panel!==surface||dialog))cancel();
  if(settle&&settle.panel!==surface)interrupt();
  const prior=surfaceChange(surface,drawer);bindPull(surface);
  if(form?.tagName==='FORM'&&!half){
   if(form.id==='boxEdit'&&form.firstElementChild.tagName==='H2'){
    const row=document.createElement('div');row.className='row';
    row.append(form.firstElementChild,form.querySelector('#cancelBox'));form.prepend(row);
   }
   routes.pageBar(form.firstElementChild);
  }
  routes.layers(prior);
  if(!sheet.hidden){sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label',sheet.querySelector('h2')?.textContent||'编辑')}
 }
 const watcher=new MutationObserver(layers);
 watcher.observe(sheet,{attributes:true,attributeFilter:['hidden'],childList:true});
 watcher.observe(document.body,{childList:true});
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&($('#deleteLayer')||$('#medDrawer')||!sheet.hidden)){
   e.stopImmediatePropagation();e.preventDefault();goBack();
  }
 },true);
})();
