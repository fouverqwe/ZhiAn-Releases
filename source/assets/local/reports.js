// Reports derive from recorded events. Editing a plan must not rewrite history.
function report(){
 const first=day.slice(0,7)+'-01',start=new Date(first+'T12:00:00'),offset=(start.getDay()+6)%7;
 const counts=new Map(),row=d=>{if(!counts.has(d))counts.set(d,{done:0,skip:0,notes:0});return counts.get(d)};
 for(const [k,x] of Object.entries(db.done))if(mine(x))row(k.split('|')[1])[x.state==='跳过'?'skip':'done']++;
 db.notes.filter(mine).forEach(x=>row(x.date).notes++);
 let sum={done:0,skip:0,notes:0};for(let i=0;i<7;i++){let r=row(shift(day,-i));for(let k in sum)sum[k]+=r[k]}
 let grid=[...'一二三四五六日'].map(v=>`<small>${v}</small>`).join('')+'<div></div>'.repeat(offset);
 for(let i=0;i<31;i++){
  const d=shift(first,i);if(d.slice(0,7)!==first.slice(0,7))break;
  let r=row(d),marks=(r.done?'●':'')+(r.skip?'○':'')+(r.notes?'＋':'');
  grid+=`<button data-a="selectday" data-id="${d}" class="${d===day?'selected':''}">${i+1}<span>${marks||'　'}</span></button>`
 }
 const summary=(title,range,data,cls)=>`<article class="summaryBox ${cls}"><div><b>${title}</b><small>${range}</small></div><strong>${data.done} 次完成</strong><div><div class="row"><span>跳过</span><b>${data.skip} 次</b></div><div class="row"><span>档案</span><b>${data.notes} 条</b></div></div></article>`;
 let r=row(day);
 return `<div class="row">${btn('month','‹','-1')}<b>${day.slice(0,7)}　健康日历</b>${btn('month','›','1')}</div><article><div class="grid">${grid}</div><small>● 完成　○ 跳过　＋ 档案</small></article>${btn('tab','查看当天计划','0','dayPlans')}<div class="summaryPair">
   ${summary('当日总结',day,r,'')}
   ${summary('近七日周报',shift(day,-6).slice(5)+' 至 '+day.slice(5),sum,'weekSummary')}
  </div>`
}
