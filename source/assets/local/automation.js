'use strict';
const automation=(()=>{
 const keys=['meds','past','merge','consult'];
 const defs=[
  ['meds','每 30 天自动生成用药记录','跳过和到期未打卡计入漏服。开启时会自动补齐缺失的周期。'],
  ['past','每半年自动生成过往病史汇总'],
  ['merge','每 2 年合并自动生成的病史','合并半年病史，原记录移入垃圾箱。'],
  ['consult','AI 问诊结合过往病史']
 ];
 function config(){
  const current=db.automation&&typeof db.automation==='object'?db.automation:{};
  return Object.fromEntries(keys.map(k=>[k,current[k]!==false]));
 }
 function settings(){
  const c=config(),ai=cloud.status();
  return `<article class="amsCard"><h3>自动整理</h3>
   ${defs.map(([key,title,desc])=>`<label class="amsRow"><span class="amsText"><b>${title}</b>${desc?`<small>${desc}</small>`:''}</span><span class="amsToggle"><input class="amsSwitch" type="checkbox" role="switch" data-auto="${key}" aria-label="${title}" ${c[key]?'checked':''}><span class="amsTrack" aria-hidden="true"><span class="amsKnob"></span></span></span></label>`).join('')}
   <small id="autoCloud" ${ai[ai.service]?'':'hidden'}>已配置 AI。开启病史汇总或结合病史问诊会向所选服务商发送相关健康信息，可能产生费用。</small>
  </article>`;
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=x=>Math.max(0,Math.min(1,x));
 const tint=t=>`rgb(${185-168*t},${195-94*t},${192-97*t})`;
 // 20px of travel. Keep the stretched knob inside both rounded ends.
 function shape(t,stretch=0){
  const margin=Math.max(0,13*stretch);
  const x=Math.min(20-margin,Math.max(margin,20*t));
  return `translateX(${x}px) scale(${1+stretch},${1-stretch*.32})`;
 }
 function sample(input){
  const track=input.nextElementSibling,knob=track.firstElementChild;
  const transform=getComputedStyle(knob).transform;
  return {track,knob,transform,color:getComputedStyle(track).backgroundColor,
   pos:transform==='none'?0:clamp(new DOMMatrixReadOnly(transform).m41/20)};
 }
 function reset({track,knob}){
  for(const el of [track,knob])for(const a of el.getAnimations())a.cancel();
  track.style.backgroundColor='';knob.style.transform='';
 }
 function settle(input,from){
  reset(from);if(reduced.matches)return;
  const end=+input.checked,delta=end-from.pos,dist=Math.abs(delta);
  const duration=170+150*dist,at=f=>from.pos+delta*f;
  const opts={duration,easing:'linear'};
  from.knob.animate([
   {transform:from.transform,offset:0,easing:'ease-out'},
   {transform:shape(at(.44),.05+.3*dist),offset:.32,easing:'cubic-bezier(.32,.1,.26,1)'},
   {transform:shape(end,-.075*dist),offset:.65,easing:'ease-out'},
   {transform:shape(at(.96),.035*dist),offset:.81,easing:'ease-in-out'},
   {transform:shape(end),offset:1}],opts);
  from.track.animate([{backgroundColor:from.color},{backgroundColor:tint(end)}],{duration:duration*.68,easing:'ease-in-out'});
 }
 let drag=null;
 document.addEventListener('change',e=>{
  const input=e.target.closest('.amsSwitch');if(!input)return;
  const key=input.dataset.auto;if(!keys.includes(key))return;
  const prior=config()[key],from=sample(input);
  // Native checkbox activation has already changed the resting CSS.
  if(!from.knob.getAnimations().length&&!from.knob.style.transform){
   from.pos=+prior;from.transform=shape(from.pos);from.color=tint(from.pos);
  }
  db.automation={...config(),[key]:input.checked};
  const saved=commit(true);
  if(!saved)input.checked=config()[key];
  settle(input,from);
  if(saved&&prior!==input.checked){
   phone?.switchTick?.();
   if(key==='meds'&&input.checked&&phone?.openStartup)archive.run();
  }
 });
 document.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  const row=e.target.closest('.amsRow');if(row)row._dragged=false;
  const input=e.target.closest('.amsSwitch');if(!input)return;
  const from=sample(input);reset(from);
  drag={input,from,id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,velocity:0,moved:false};
  input.setPointerCapture(e.pointerId);
  if(!reduced.matches){
   from.knob.animate([{transform:from.transform},{transform:shape(from.pos,.14)}],{duration:75,fill:'forwards',easing:'ease-out'});
   from.track.style.backgroundColor=from.color;
  }
 });
 function cancel(){
  if(!drag)return;
  const {input}=drag;drag=null;
  input.closest('.amsRow')._dragged=true;
  settle(input,sample(input));
 }
 document.addEventListener('pointermove',e=>{
  const d=drag;if(!d||d.id!==e.pointerId)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.moved&&Math.abs(dy)>5&&Math.abs(dy)>Math.abs(dx)){d.input.closest('.amsRow')._dragged=true;cancel();return}
  if(!d.moved&&Math.abs(dx)<4)return;
  if(!d.moved){reset(d.from);d.moved=true}
  const v=(e.clientX-d.last)/Math.max(8,e.timeStamp-d.time);
  const reverse=v*d.velocity<0;
  d.velocity=v;d.last=e.clientX;d.time=e.timeStamp;
  const t=clamp(d.from.pos+dx/20);
  const stretch=reverse?0:.08+Math.min(.25,Math.abs(v)*.36);
  d.from.knob.style.transform=shape(t,reduced.matches?0:stretch);
  d.from.track.style.backgroundColor=tint(t);
 });
 document.addEventListener('pointerup',e=>{
  const d=drag;if(!d||d.id!==e.pointerId)return;drag=null;
  const {input}=d,dx=e.clientX-d.x;
  if(!d.moved&&Math.abs(dx)<4){settle(input,sample(input));return}
  input.closest('.amsRow')._dragged=true;
  const velocity=e.timeStamp-d.time<70?d.velocity:0;
  const t=clamp(d.from.pos+dx/20);
  const next=t>.15&&t<.85&&Math.abs(velocity)>.45?velocity>0:t>=.5;
  if(input.checked===next)return settle(input,sample(input));
  input.checked=next;input.dispatchEvent(new Event('change',{bubbles:true}));
 });
 for(const type of ['pointercancel','lostpointercapture'])document.addEventListener(type,e=>{if(drag?.id===e.pointerId)cancel()});
 window.addEventListener('blur',cancel);
 document.addEventListener('click',e=>{
  const row=e.target.closest('.amsRow');
  if(row?._dragged&&e.detail){e.preventDefault();e.stopPropagation();row._dragged=false;}
 },true);
 document.addEventListener('click',e=>{
  if(e.target.closest('#startupOpen')){
   if(phone?.openStartup)phone.openStartup();
   else toast('请在手机设置中允许知安后台自启动');
  }
 });
 function sweep(){
  if(!db.trash?.length)return;
  if(!sheet.hidden){setTimeout(sweep,5000);return;}
  const length=db.trash.length;
  db.trash=db.trash.filter(r=>r.at>Date.now()-30*86400000);
  if(db.trash.length!==length)commit(true);
 }
 setTimeout(sweep,1400);
 return {config,settings,sweep};
})();
