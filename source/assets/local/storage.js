'use strict';
const storageUI=(()=>{
 const boxOf=m=>String(m.box||'').trim()||'家庭药箱';
 const catOf=m=>String(m.category||'').trim();
 let location='',category=null;
 function list(){
  const boxes=new Map((db.boxes||[]).map(x=>[x.name,new Set(x.categories)]));
  for(const m of db.meds){const box=boxOf(m);if(!boxes.has(box))boxes.set(box,new Set());if(catOf(m))boxes.get(box).add(catOf(m))}
  if(!boxes.size)boxes.set('家庭药箱',new Set());
  if(!db.drugPresetsAdded)for(const set of boxes.values())for(const name of drugPresets)set.add(name);
  return Array.from(boxes,([name,set])=>({name,categories:[...set]}));
 }
 function initialize(){db.boxes=list();db.drugPresetsAdded=true}
 function inBox(m){return !location||boxOf(m)===location}
 function reset(){drugAI.exit();location='';category=null;search=''}
 function matches(m){return (!location||boxOf(m)===location)&&[m.name,m.box,m.category,m.code].join(' ').toLowerCase().includes(search.toLowerCase())}
 function accepts(m){return matches(m)&&(category===null||catOf(m)===category)}
 function side(){
  const boxes=list().filter(x=>!location||x.name===location);
  const cats=[...new Set(boxes.flatMap(x=>x.categories))];
  const counts=new Map();let total=0;
  for(const m of db.meds)if(matches(m)){total++;counts.set(catOf(m),(counts.get(catOf(m))||0)+1)}
  const entry=c=>`<button type="button" data-a="chooseCat" data-id="${esc(c)}" data-all="${c===null}" aria-pressed="${category===c}"><span>${esc(c===null?'全部':c||'未分类')}</span><em>${c===null?total:counts.get(c)||0}</em></button>`;
  return entry(null)+'<div id="catScroll">'+[...cats,''].map(entry).join('')+'</div>'+btn('manageBoxes','管理','', 'manageLink');
 }
 function alertRows(){
  const now=today(),rows=[];
  for(const m of db.meds){
   if(!inBox(m))continue;
   const left=m.expiry?diff(m.expiry,now):Infinity,why=[],mute=m.alertMute||{};
   if(left>=0&&left<=15&&left%3===0&&(mute.expiry!==m.expiry||mute.near!==now))why.push(left?`${left} 天后到期`:'今天到期');
   if(left<0&&(mute.expiry!==m.expiry||!(mute.expired>now)))why.push('已过期');
   if(m.count!==''&&+m.count<=+m.low&&!(mute.low>now))why.push('库存不足');
   if(why.length)rows.push({m,why});
  }
  return rows;
 }
 function alertBar(){
  const rows=alertRows();if(!rows.length)return '';
  return `<section class="warn stockAlert"><div><span>药箱有 ${rows.length} 项临期、过期或库存不足</span>${btn('seeAlert','查看')}<button type="button" data-a="muteAlert" data-id="" aria-label="隐藏本次药箱提醒"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div><div class="alertRows" hidden>${rows.map(({m,why})=>`<div><b>${esc(m.name)}</b> · ${esc(boxOf(m))}<br>${why.join(' · ')}${m.expiry?'　'+esc(m.expiry):''}　${m.count!==''?'剩 '+esc(m.count)+esc(m.unit):''}</div>`).join('')}</div></section>`;
 }
 function seeAlert(b){const el=$('.alertRows');el.hidden=!el.hidden;b.textContent=el.hidden?'查看':'收起';b.setAttribute('aria-expanded',String(!el.hidden))}
 function muteAlert(b){
  const now=today(),until=shift(now,3),bar=b.closest('.stockAlert');
  for(const {m,why} of alertRows()){
   const state=m.alertMute={...m.alertMute,expiry:m.expiry};
   if(why.includes('库存不足'))state.low=until;
   if(why.includes('已过期'))state.expired=until;
   if(why.some(w=>w.includes('到期')))state.near=now;
  }
  if(!commit(true))return;
  b.disabled=true;b.querySelector('svg').innerHTML='<path d="M2 10Q12 22 22 10M5 13l-2 3m6-1-1 4m7-4 1 4m3-6 2 3"/>';
  setTimeout(()=>bar.remove(),320);
 }
 function cabinet(preview=false){
  const boxes=list();if(!boxes.some(x=>x.name===location))location='';
  if(category&&!boxes.some(x=>(!location||location===x.name)&&x.categories.includes(category)))category=null;
  if(!preview)$('#who').insertAdjacentHTML('beforebegin',`<select id="boxFilter" aria-label="药箱 / 存放位置">${opts([['','全部位置'],...boxes.map(x=>x.name)],location)}</select>`);
  return `<button type="button" data-a="add" data-id="meds" aria-label="添加药品" class="addStock">＋</button>
  ${drugAI.bar()}
  <div class="stockGrid" ${drugAI.hasAnswer()?'hidden':''}><aside id="categories" aria-label="药品分类">${side()}</aside><div id="results">${medList()}</div></div>`;
 }
 function pickBox(value){drugAI.exit();location=value;category=null;search='';window.scrollTo(0,0);render()}
 function refresh(){const rail=$('#categories'),y=$('#catScroll').scrollTop;rail.innerHTML=side();$('#catScroll').scrollTop=y;$('#results').innerHTML=medList();$('#results').scrollTop=0}
 function pickCat(b){
  const results=$('#results'),next=b.dataset.all==='true'?null:b.dataset.id;
  if(next!==category){
   category=next;$('#categories [aria-pressed=true]')?.setAttribute('aria-pressed','false');b.setAttribute('aria-pressed','true');
   results.innerHTML=medList();
  }
  results.scrollTop=0;
 }
 function bind(item){
  const boxes=list(),box=$('[name=box]'),cat=$('[name=category]');
  box.value=item.id?boxOf(item):location||boxes[0].name;
  function update(value){const cats=boxes.find(x=>x.name===box.value).categories;cat.innerHTML=opts([['','未分类'],...cats],value||'')}
  update(item.id?catOf(item):category);box.onchange=()=>update('');
 }
 function saved(x){drugAI.exit();if(location)location=x.box;if(category!==null)category=x.category;search=''}
 function settings(){const rows=list();return `<article class="settingCard"><div class="familyHeading"><h3>药箱 / 存放位置</h3><small>${rows.length} 个位置</small></div><small>按存放位置管理药品，每个药箱可单独设置分类。</small>${btn('manageBoxes','管理药箱与分类','','stockManage')}</article>`}
 function bindDrag(panel,save){
  panel.oncontextmenu=e=>e.preventDefault();
  panel.onpointerdown=e=>{
   const handle=e.target.closest('.dragCat');if(!handle||!e.isPrimary||e.button!==0||panel.onpointermove)return;
   e.preventDefault();const node=handle.parentElement,original=[...panel.children],from=original.indexOf(node),rest=original.filter(n=>n!==node);
   const id=e.pointerId,sx=e.clientX,sy=e.clientY,startScroll=sheet.scrollTop,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
   const start=node.getBoundingClientRect(),grabX=sx-start.left,grabY=sy-start.top;
   let x=sx,y=sy,at=from,ghost,frame,finished=false,last=0,centers,scrolling=false;
   const animations=new Map();handle.classList.add('pressing');panel.setPointerCapture(id);
   function place(index){
    if(index===at)return;
    const old=rest.map(n=>n.getBoundingClientRect().top);
    animations.forEach(a=>a.cancel());animations.clear();
    panel.insertBefore(node,rest[index]||null);at=index;
    if(!reduce&&node.animate){
     const delta=rest.map((n,i)=>old[i]-n.getBoundingClientRect().top);
     rest.forEach((n,i)=>{if(Math.abs(delta[i])>1)animations.set(n,n.animate([{transform:`translateY(${delta[i]}px)`},{transform:'translateY(0)'}],{duration:175,easing:'cubic-bezier(.2,.8,.3,1)'}))});
    }
   }
   function update(time){
    if(!panel.isConnected||sheet.hidden)return end(false);
    let r=panel.getBoundingClientRect();const area=sheet.getBoundingClientRect();
    if(time){
     const edge=Math.min(80,area.height*.16),speed=Math.max(0,1-(area.bottom-y)/edge)-Math.max(0,1-(y-area.top)/edge);
     if(speed){
      const room=speed>0?r.bottom-y:y-r.top;
      const step=Math.ceil(speed*speed*Math.min(32,time-last)*.65);
      sheet.scrollTop+=Math.sign(speed)*Math.min(step,Math.max(0,Math.floor(room)-3));r=panel.getBoundingClientRect();
     }
    }
    last=time||performance.now();
    let target=at;
    if(y<=r.top)return place(0);
    if(y>=r.bottom)return place(rest.length);
    const pos=y-grabY+start.height/2-r.top;
     while(target<rest.length&&pos>centers[target]+4)target++;
     while(target>0&&pos<centers[target-1]-4)target--;
     place(target);
   }
   function follow(){
    ghost.style.transform=`translate3d(${x-grabX}px,${y-grabY}px,0)`;
   }
   function tick(t){update(t);if(!finished)frame=requestAnimationFrame(tick)}
   const timer=setTimeout(()=>{
    if(!panel.isConnected||sheet.hidden)return end(false);
    if(!rest.length){toast('只有一个分类，无需排序');return end(false)}
    const r=panel.getBoundingClientRect();
    centers=rest.map(n=>{const b=n.getBoundingClientRect();return b.top-r.top+b.height/2});
    ghost=node.cloneNode(true);ghost.className='row catRow catLift';ghost.setAttribute('aria-hidden','true');
    ghost.style.width=start.width+'px';ghost.style.height=start.height+'px';
    ghost.querySelectorAll('button').forEach(b=>{b.tabIndex=-1;b.removeAttribute('data-a')});follow();
    document.body.append(ghost);node.classList.add('catSlot');panel.classList.add('dragging');update();frame=requestAnimationFrame(tick);
   },360);
   function cancel(){end(false)}
   function end(drop){
    if(finished)return;finished=true;clearTimeout(timer);cancelAnimationFrame(frame);window.removeEventListener('blur',cancel);document.removeEventListener('visibilitychange',cancel);
    handle.classList.remove('pressing');panel.onpointermove=panel.onpointerup=panel.onpointercancel=panel.onlostpointercapture=null;
    if(panel.hasPointerCapture(id))panel.releasePointerCapture(id);
    if(!ghost)return;
    const keep=drop&&panel.isConnected&&!sheet.hidden;
    if(!keep){place(from);sheet.scrollTop=startScroll}
    const rect=node.getBoundingClientRect(),lift=ghost.getBoundingClientRect();
    node.classList.remove('catSlot');panel.classList.remove('dragging');
    if(!panel.isConnected||sheet.hidden){ghost.remove();return}
    let row=node;
    if(keep&&at!==from){
     const ok=save([...panel.children].map(n=>original.indexOf(n)));
     if(!ok){ghost.remove();return}
     row=$('#sortCats').children[at];toast('排序已保存');
    }else toast(keep?'位置未变':'已取消，顺序未变');
    row.classList.add(keep?'catLanded':'catReturned');
    if(reduce||!ghost.animate)ghost.remove();else{
     const a=ghost.animate([{transform:ghost.style.transform,opacity:1},{transform:`translate3d(${rect.left}px,${rect.top+(rect.height-lift.height)/2}px,0) scale(.98)`,opacity:0}],{duration:190,easing:'ease-out',fill:'forwards'});
     a.onfinish=a.oncancel=()=>ghost.remove();
    }
   }
   window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',cancel);
   panel.onpointermove=t=>{if(t.pointerId!==id)return;x=t.clientX;y=t.clientY;
    if(ghost){follow();return}
    if(scrolling||Math.hypot(x-sx,y-sy)>10){clearTimeout(timer);scrolling=true;handle.classList.remove('pressing');sheet.scrollTop=startScroll+sy-y}
   };
   panel.onpointerup=t=>{if(t.pointerId!==id)return;if(ghost){x=t.clientX;y=t.clientY;follow();update()}end(true)};
   panel.onpointercancel=panel.onlostpointercapture=t=>{if(t.pointerId===id)cancel()};
  };
 }
 function manage(selected=location){
  const rows=list(),box=rows.find(x=>x.name===selected)||rows[0],meds=db.meds.filter(m=>boxOf(m)===box.name);
  sheet.hidden=false;sheet.scrollTop=0;document.body.style.overflow='hidden';
  sheet.innerHTML=`<form id="boxManager"><div class="row"><h2>药箱 / 存放位置</h2>${btn('close','完成')}</div>
   <select id="manageLocation" aria-label="管理位置">${opts(rows.map(x=>x.name),box.name)}</select>
   ${actions(btn('newBox','新增位置','','primary'),btn('renameBox','改名'),btn('dropBox','删除','','danger'))}
   <div class="row catTitle"><h3>内部分类</h3>${btn('newCat','＋ 分类')}</div>
   <small>长按 ☰ 拖动排序，松手保存。</small><div id="sortCats">
   ${box.categories.map((name,i)=>`<div class="row catRow"><span class="dragCat" aria-label="长按拖动排序">☰</span><div>${esc(name)}<small>${meds.filter(m=>catOf(m)===name).length} 种药品</small></div>${btn('renameCat','改名',i)}${btn('dropCat','删除',i,'danger')}</div>`).join('')}
   </div><small>未分类 · ${meds.filter(m=>!catOf(m)).length} 种药品</small></form>`;
  bindDrag($('#sortCats'),order=>{
   const top=sheet.scrollTop;box.categories=order.map(i=>box.categories[i]);db.boxes=rows;const ok=commit();manage(box.name);sheet.scrollTop=top;return ok;
  });
  $('#boxManager').onsubmit=e=>e.preventDefault();
  $('#manageLocation').onchange=e=>manage(e.target.value);
  $('#boxManager').onclick=e=>{
   const b=e.target.closest('button');if(!b||b.dataset.a==='close')return;
   const a=b.dataset.a,isBox=a.endsWith('Box'),drop=a.startsWith('drop'),add=a.startsWith('new'),idx=+b.dataset.id;
   const old=add?'':isBox?box.name:box.categories[idx],names=isBox?rows.map(x=>x.name):box.categories;
   if(drop&&isBox&&rows.length===1)return toast('至少保留一个药箱位置');
   if(drop&&isBox&&meds.length)return toast('请先编辑药品，将本位置的药品移到其他位置');
   const title=(drop?'删除':add?'新增':'重命名')+(isBox?'位置':'分类');
   sheet.innerHTML=`<form id="boxEdit"><h2>${title}</h2>${drop?`<p>确定删除「${esc(old)}」？${isBox?'该位置的空分类也会删除。':'该分类下的药品将移入未分类。'}</p>`:`<label>${isBox?'位置':'分类'}名称<input id="boxName" maxlength="120" required value="${esc(old)}"></label>`}<div class="actions"><button id="cancelBox" type="button">取消</button><button class="${drop?'danger':'primary'}" type="submit">${drop?'确认删除':'保存'}</button></div></form>`;
   $('#cancelBox').onclick=()=>manage(box.name);$('#boxName')?.focus();
   $('#boxEdit').onsubmit=event=>{
    event.preventDefault();const next=drop?'':$('#boxName').value.trim();
    if(!drop){
     if(!next||['全部','全部位置','未分类'].includes(next))return toast('请填写其他名称');
     if(next===old)return manage(box.name);
     if(names.includes(next))return toast('名称已存在');
    }
    const prev=box.name;let target=prev;
    if(drop){
     if(isBox)recycle.put('药箱位置 · '+prev,{box});
     else recycle.put('药品分类 · '+old,{category:old,location:prev,index:idx,ids:meds.filter(m=>catOf(m)===old).map(m=>m.id)});
    }else if(!add)recycle.renameBox(prev,isBox?'':old,next);
    if(isBox){
     if(add){rows.push({name:next,categories:[...drugPresets]});target=next}
     else if(drop){rows.splice(rows.indexOf(box),1);target=rows[0].name}
     else{box.name=target=next;for(const m of meds)m.box=next}
    }else if(add)box.categories.push(next);
    else{
     if(drop)box.categories.splice(idx,1);else box.categories[idx]=next;
     for(const m of meds)if(catOf(m)===old)m.category=next;
    }
    db.boxes=rows;
    const before=[location,category];
    if(isBox&&!add&&location===prev)location=next;
    if(!add&&(!location||location===target||location===prev))category=null;
    if(commit())manage(target);else{[location,category]=before;manage(prev)}
   };
  };
 }
 initialize();
 return {alertBar,seeAlert,muteAlert,initialize,inBox,cabinet,settings,accepts,bind,saved,manage,pickBox,pickCat,refresh,reset,list};
})();
