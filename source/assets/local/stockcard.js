'use strict';
// Count scheduled doses from today, including only pending slots today.
function stockHorizon(m,plans,now=today()){
 const expiry=m.expiry||'',dateLabel=d=>d.startsWith(now.slice(0,4)+'-')?d.slice(5):d;
 if(expiry&&expiry<now)return '已过期 '+expiry;
 if(!plans.length)return expiry?'有效期至 '+expiry:'有效期未填写';
 if(m.count==='')return '未计库存，暂无法估算';
 const stock=Math.round(+m.count*1e6);
 if(!stock)return '库存已用完';
 const stops=expiry?diff(expiry,now):diff('9999-12-31',now);
 const schedule=[];
 for(const p of plans){
  const gap=+p.gap,offset=diff(p.start,now),first=offset>=0?offset:(gap+offset%gap)%gap;
  const last=Math.min(stops,p.end?diff(p.end,now):stops);
  if(first>last)continue;
  const times=p.times.split(','),pending=first===0?times.filter(t=>!db.done[[p.id,now,t].join('|')]):times;
  if(!pending.length&&first+gap>last)continue;
  const dose=Math.round(stockDose(p,m)*1e6);
  if(!(dose>0))return '单次用量待核对';
  schedule.push({first,last,gap,dose,times,pending});
 }
 if(!schedule.length)return expiry&&plans.some(p=>!p.end||p.end>expiry)?'有效期内无待服安排':'计划内无待服安排';
 function total(dayIndex){
  let sum=0;
  for(const s of schedule){
   if(dayIndex<s.first)continue;
   const repeats=Math.floor((Math.min(dayIndex,s.last)-s.first)/s.gap);
   sum+=s.dose*(s.pending.length+repeats*s.times.length);
   if(sum>stock)break;
  }return sum;
 }
 // Find the first day with insufficient stock; check that day by time.
 let lo=0,hi=stops+1;
 while(lo<hi){const mid=Math.floor((lo+hi)/2);if(total(mid)>stock)hi=mid;else lo=mid+1}
 let remaining=stock-total(lo-1),lastDay=-1,lastTime='';const events=new Map();
 for(const s of schedule){
  const prior=s.first+Math.floor((Math.min(lo-1,s.last)-s.first)/s.gap)*s.gap;
  if(prior>s.first||prior===s.first&&s.pending.length)lastDay=Math.max(lastDay,prior);
  if(lo>=s.first&&lo<=s.last&&(lo-s.first)%s.gap===0){
   for(const t of lo===s.first?s.pending:s.times)events.set(t,(events.get(t)||0)+s.dose);
  }
 }
 for(const t of [...events.keys()].sort()){
  if(remaining<events.get(t))break;
  remaining-=events.get(t);lastDay=lo;lastTime=t;
 }
 if(lastDay<0)return '不足下次用量';
 if(!expiry&&lo>stops&&plans.some(p=>!p.end))return '预计可服至 9999 年末';
 return '可服至 '+dateLabel(shift(now,lastDay))+(lastTime?' '+lastTime:'');
}
function stockCard(m,plans){
 const note=warnings(m),linked=plans.length>0;
 const status=stockHorizon(m,plans);
 return `<article class="stockCard${linked?' linkedMed':''}"><div class="stockInfo">
 <h3>${esc(m.name)}</h3><div class="stockLeft">余量 <b>${m.count===''?'未计数':esc(m.count)}</b> ${m.count===''?'':esc(m.unit)}</div>
 <small class="stockUntil${status.startsWith('已过期')?' expired':''}">${esc(status)}</small>${note&&!status.startsWith('已过期')?`<small class="stockWarning">${esc(note)}</small>`:''}</div>
 <button type="button" class="stockDots" aria-label="${esc(m.name)}的操作" aria-expanded="false"><svg width="22" height="6" viewBox="0 0 22 6" aria-hidden="true" fill="currentColor"><circle cx="3" cy="3" r="2.5"/><circle cx="11" cy="3" r="2.5"/><circle cx="19" cy="3" r="2.5"/></svg></button>
 <div class="stockMenu" role="group" aria-label="药品操作">${btn('link','设提醒',m.id,'primary')}${btn('edit','编辑','meds:'+m.id)}${btn('remove','删除','meds:'+m.id,'danger')}</div></article>`;
}
function fitStockFab(){
 const fab=$('.addStock');if(!fab)return;
 const action=$('.showMenu .stockMenu .danger');let shift=0;
 if(action){
  const r=action.getBoundingClientRect(),f=fab.getBoundingClientRect();
  const top=f.top+Number(fab.dataset.lift||0);
  if(r.right+10>f.left&&r.left<f.right+10&&r.bottom+10>top&&r.top<top+f.height+10)shift=Math.ceil(top+f.height+12-r.top);
 }
 if(shift!==Number(fab.dataset.lift||0)){
  fab.dataset.lift=shift;fab.style.transform=shift?`translateY(-${shift}px)`:'';
 }
}
window.addEventListener('resize',fitStockFab);
document.addEventListener('scroll',e=>{if(e.target.id==='results'||e.target.id==='drugAnswer')fitStockFab()},true);
function closeStockMenu(){
 const card=$('.stockCard.showMenu');if(!card)return false;
 card.classList.remove('showMenu');card.querySelector('.stockDots').setAttribute('aria-expanded','false');fitStockFab();return true;
}
document.addEventListener('click',event=>{
 if(event.target.closest('.stockMenu [data-a=link],.stockMenu [data-a=edit]'))return;
 const dots=event.target.closest('.stockDots'),wasOpen=dots?.getAttribute('aria-expanded')==='true';closeStockMenu();if(wasOpen)return;
 if(dots){dots.closest('.stockCard').classList.add('showMenu');dots.setAttribute('aria-expanded','true');fitStockFab()}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeStockMenu()});
