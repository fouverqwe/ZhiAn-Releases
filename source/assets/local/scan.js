// All photo drafts are transient. Only save() writes notes.
const scans=(()=>{
 const synonyms=`丙氨酸氨基转移酶 谷丙转氨酶 丙氨酸转氨酶 ALT GPT
天门冬氨酸氨基转移酶 谷草转氨酶 天冬氨酸氨基转移酶 AST GOT
总蛋白 TP
白蛋白 白蛋白(溴甲酚绿法) ALB
球蛋白 GLOB GLB
白蛋白/球蛋白 白球比 A/G
总胆红素 TBIL T-BIL
直接胆红素 DBIL D-BIL
碱性磷酸酶 ALP
谷氨酰基转移酶 γ-谷氨酰转移酶 谷氨酰转肽酶 GGT γ-GT
总胆汁酸 TBA
血糖 葡萄糖 空腹血糖 GLU FPG FBG
尿素 UREA
肌酐 肌酐(酶法) 血肌酐 CREA SCR CRE
尿酸 UA URIC
二氧化碳结合力 CO2CP
血钙 总钙 钙 CA
磷 无机磷 P
总胆固醇 TC CHOL TCHO
甘油三酯 TG
高密度脂蛋白胆固醇 HDL-C HDLC
低密度脂蛋白胆固醇 LDL-C LDLC
乳酸脱氢酶 LDH
前白蛋白 PA
胆碱酯酶 CHE
钾 K K+
钠 NA NA+
氯 CL CL-
胱抑素C CYSC CYS-C
估算肾小球滤过率 估计肾小球滤过率 EGFR
尿比重 SG USG
尿酸碱度 尿液pH 尿pH PH
尿白细胞 白细胞酯酶 LEU
尿亚硝酸盐 NIT
尿蛋白质 尿蛋白 PRO
尿葡萄糖 尿糖 U-GLU
尿酮体 酮体 KET
尿胆原 URO
尿胆红素 BIL
尿隐血 尿潜血 BLD
血红蛋白 HGB HB
白细胞计数 WBC
红细胞计数 RBC
血小板计数 PLT
糖化血红蛋白 HBA1C`.split('\n').map(x=>x.split(' '));
 const norm=s=>String(s).normalize('NFKC').replace(/[−－]/g,'-').replace(/\s/g,'').toUpperCase();
 const unitKey=s=>norm(s).replace(/Μ/g,'U').replace(/^[×X*]/,'').replace(/\^/g,'').replace(/^IU\//,'U/');
 const unique=a=>Array.from(new Set(a.filter(Boolean)));
 const one=a=>unique(a).length===1?unique(a)[0]:'';
 const number=/^(?:[<>]=?|[≤≥])?[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;
 function layout(words){
  const lines=[];
  for(const [s,x,y,h,right] of words.slice().sort((a,b)=>a[2]-b[2])){
   if(!s.trim())continue;
   let row=lines[lines.length-1];
   if(!row||Math.abs(row.y-y)>.52*Math.min(row.h,h)){row={y,h,parts:[]};lines.push(row)}
   row.parts.push({s:s.normalize('NFKC').trim(),x,right,h});
   row.y+=(y-row.y)/row.parts.length;
  }
  // Use column locations when a recognisable table header is present.
  let columns=[];
  return lines.flatMap(row=>{
   const cells=[];let end=-Infinity;
   for(const t of row.parts.sort((a,b)=>a.x-b.x)){
    if(t.x-end<t.h*.26)cells[cells.length-1].s+=t.s;else cells.push({...t});end=t.right;
   }
   const text=cells.map(t=>t.s).join(' ');
   const heads=cells.map(t=>({...t,key:/^(?:检测|检验|测定|本次)?结果(?:值)?$/.test(t.s)?'result':/^(?:检验|检测|检查|中文|测定)?项目(?:名称)?$|^名称$/.test(t.s)?'name':/^(?:参考|正常|区间)/.test(t.s)?'ref':/^单位/.test(t.s)?'unit':'other'}));
   if(heads.some(t=>t.key==='result')&&heads.some(t=>t.key==='name')){columns=heads;return [text]}
   if(!columns.length||/姓名|日期|时间|采集|患者/.test(text))return [text];
   const panels=[];
   for(const col of columns){
    if(col.key==='name')panels.push({name:[],result:[],unit:[]});
    const current=panels[panels.length-1];if(!current||!current[col.key])continue;
    if(col.key==='name')current.start=col.x-col.h;
    if(col.key==='result')current.resultX=col.x;

   }
   if(!panels.length||panels.some(p=>p.resultX==null))return [text];
   return panels.flatMap((p,i)=>{
    const group=cells.filter(t=>t.x>=p.start&&(!panels[i+1]||t.x<panels[i+1].start));
    if(!group.length)return [];
    for(const t of group){
     const nearest=columns.reduce((a,b)=>Math.abs(t.x-a.x)<=Math.abs(t.x-b.x)?a:b);
     if(t.x<p.resultX-t.h*1.2&&nearest.key!=='ref'&&nearest.key!=='unit')p.name.push(t.s);
     else if(nearest.key==='result')p.result.push(t.s);
     else if(nearest.key==='unit')p.unit.push(t.s);
    }
    if(!p.result.length||!p.name.length)return [];
    return [[p.name.join(' '),p.result.join(' '),p.unit.join(' ')].join(' ').trim()];
   });
  });
 }
 function header(lines){
  let dates=[],names=[];
  for(const line of lines){
   const s=line.replace(/(\d)\s+(?=\d{1,2}:)/g,'$1T').replace(/\s/g,'');
   for(const m of s.matchAll(/(?:患者姓名|受检者姓名|受检人|姓名|检测人|患者|Name):?([\u3400-\u9fff·]{1,16}?)(?=性别|年龄|科室|性[别:]|病区|门诊|住院|床号|标本|样本|采样|条码|编号|[^\u3400-\u9fff·]|$)/gi))names.push(m[1]);
   for(const m of s.matchAll(/(采样|采集|检测|检验|检查|送检|报告|审核|打印|出生)(?:日期|时间|日)?[:：]?((?:19|20)\d\d[-/.年]\d{1,2}[-/.月]\d{1,2}日?|(?:19|20)\d{6})(?:T?([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?)?/g)){
    const rank=['采样','采集','检测','检验','检查','送检'].indexOf(m[1]);if(rank<0)continue;
    try{dates.push({rank,date:labDate(m[2]),time:m[3]?[pad(m[3]),m[4],m[5]].filter(Boolean).join(':'):''})}catch(e){}
   }
  }
  const best=dates.filter(d=>d.rank===Math.min(...dates.map(t=>t.rank)));
  return {name:one(names),date:one(best.map(d=>d.date)),time:one(best.map(d=>d.time)),ambiguous:unique(names).length>1||unique(best.map(d=>d.date)).length>1};
 }
 function catalog(who){
  const map=new Map();
  for(const x of db.notes.filter(x=>x.who===who&&x.type===metricType).sort((a,b)=>b.date.localeCompare(a.date))){
   const key=metricName(x.name);if(map.has(key))continue;
   const unit=x.unit||reading(x)[1],raw=x.original||x;
   map.set(key,{key,name:x.name,unit,reference:x.reference||'',min:raw.min??'',max:raw.max??'',strict:!!x.strict});
  }
  return [...map.values()];
 }
 function dictionary(rows){
  const dict=new Map();
  for(const r of rows){
   const k=norm(r.key),group=synonyms.find(a=>a.map(norm).includes(k))||[];
   for(const s of [r.name,r.key,...group,...Array.from(aliases).filter(a=>a[1]===r.key).map(a=>a[0])]){
    const n=norm(s);if(!n)continue;
    if(dict.has(n)&&dict.get(n)!==r)dict.set(n,null);else dict.set(n,r);
   }
  }
  for(const r of rows)if(rows.filter(t=>norm(t.key)===norm(r.key)).length===1)dict.set(norm(r.key),r);
  return [...dict].filter(a=>a[1]).sort((a,b)=>b[0].length-a[0].length);
 }
 function parse(line,dict){
  let s=line.normalize('NFKC').replace(/−/g,'-').replace(/^\s*(?:\d{1,3}[、.\s]+)?[*★#△\s]*/,'').replace(/\s*([.<>≤≥])\s*(?=\d)/g,'$1');
  const compact=norm(s),match=dict.find(([k,r])=>{
   if(!compact.startsWith(k))return false;
   const rest=compact.slice(k.length);
   if(!/^[A-Z\u3400-\u9fff]/.test(rest)||/^(?:阴性|阳性|弱阳性|正常|未检出|可疑|微量|NEG|POS|[HL]\d)/.test(rest))return true;
   return dict.some(([alias,other])=>r===other&&/^[A-Z]/.test(alias)&&rest.startsWith(alias)&&!/[A-Z]/.test(rest[alias.length]||''));
  });
  if(!match)return;
  const [key,row]=match;
  let i=0;while(i<s.length&&norm(s.slice(0,i)).length<key.length)i++;
  s=s.slice(i).trim().replace(/^[:：]/,'').trim();
  for(const [alias,r] of dict)if(r===row&&/^[A-Z]/.test(alias)&&norm(s).startsWith(alias)&&!/[A-Z]/.test(norm(s)[alias.length]||'')){s=s.slice(alias.length).trim();break}
  s=s.replace(/^\([A-Za-zγ\d/+\-]+\)\s*/,'').replace(/^(?:[↑↓↗↘]|[HL](?=\s|\d))\s*/i,'');
  const m=s.match(/^(弱阳性|阳性|阴性|正常|未检出|未见|微量|可疑|NEG(?:ATIVE)?|POS(?:ITIVE)?|±|\+{1,4}(?!\d)|\d\+{1,4}|(?:[<>]=?|[≤≥])?[+-]?(?:\d+(?:\.\d+)?|\.\d+)|-(?!\d))/i);
  if(!m)return;
  let value=m[1],tail=s.slice(value.length);
  
  if(/^(?:\s*[-~～至—–]\s*\d|[.,]\d|[eE][+-]?\d)/.test(tail))return;
  if(row.reference){const suffix=tail.match(/^\s*(\([+±-]+\))/);if(suffix){value+=suffix[1];tail=tail.slice(suffix[0].length)}}
  tail=tail.replace(/^\s*(?:[↑↓↗↘]+|[HL](?![A-Za-z/]))\s*/i,'').trim();
  const u=tail.match(/(?:[×x*]?10\^?\d+|[a-zA-Zμµ]+)\/(?:min\/1\.73m2|[a-zA-Zμµ]+|24h)|\/(?:[μµu]L|HP|LP)|%|mmHg|mS\/cm/i);
  const unit=u?.[0]||'';
  const uncertain=(row.reference&&number.test(value))||(!row.reference&&!number.test(value))||/^\s*\d+(?:\.\d+)?(?:\s|$)/.test(tail)||/^[?？]/.test(tail)||(!unit&&/^[a-zA-Z]/.test(tail));
  return {key:row.key,value,unit,uncertain,line};
 }
 function convert(hit,row){
  const from=unitKey(hit.unit),to=unitKey(row.unit);
  if(!from||from===to||row.reference||hit.uncertain||!number.test(hit.value))return hit;
  const factors={'血糖':18.0156,'总胆固醇':38.67,'低密度脂蛋白胆固醇':38.67,'高密度脂蛋白胆固醇':38.67,'甘油三酯':88.57,'肌酐':1/88.4,'肌酐（酶法）':1/88.4,'尿酸':1/59.48};
  const target=['尿酸','肌酐','肌酐（酶法）'].includes(row.key)?'UMOL/L':'MMOL/L';
  let ratio=0;
  if(from==='MG/DL'&&to===target)ratio=1/factors[row.key];
  if(from===target&&to==='MG/DL')ratio=factors[row.key];
  const scales={'G/L':1,'G/DL':10,'MG/L':.001,'MG/DL':.01,'UG/L':.000001};
  if(scales[from]&&scales[to])ratio=scales[from]/scales[to];
  if(!Number.isFinite(ratio)||ratio<=0)return hit;
  const match=hit.value.match(/^[<>≤≥]=?/),sign=match?.[0]||'',raw=Number(hit.value.slice(sign.length))*ratio;
  if(!Number.isFinite(raw))return hit;
  const value=sign+Number(raw.toPrecision(6)).toString();if(!number.test(value))return hit;
  return {...hit,value,unit:row.unit,converted:`${hit.value} ${hit.unit} → ${labDecimal(value)} ${row.unit}`};
 }
 function aiHits(page,dict,rows){
  const hits=[];page.unmatched=[];
  for(const item of page.cloud.items){
   if(!item||typeof item.name!=='string')continue;
   const original=item.name.trim().slice(0,100),spec=String(item.specimen||page.cloud.specimen||'').slice(0,30);
   const urine=/尿|urine/i.test(spec),blood=/血|blood|plasma|serum/i.test(spec);
   const clean=original.replace(/^[★*\s]+/,'').replace(/\s*[（(][A-Za-z0-9+\-/]+[）)]$/,'');
   let name=norm(clean),unit=typeof item.unit==='string'?item.unit.trim().slice(0,40):'';
   const u=unitKey(unit),ambiguous=['GLU','葡萄糖','WBC','RBC','白细胞','红细胞','BIL','PRO','HGB','蛋白质','隐血','PH','CREA','肌酐','UA'];
   let unclear=(urine&&blood)||(!urine&&!blood&&ambiguous.includes(name));
   if(urine){
    if(['GLU','葡萄糖'].includes(name))name='尿葡萄糖';
    if(['RBC','红细胞','WBC','白细胞'].includes(name)){
     const cell=['RBC','红细胞'].includes(name)?'红细胞':'白细胞';
     if(u==='/HP'||u==='/HPF')name='相当于'+cell;
     else if(u==='/UL')name=cell;
     else if(cell==='白细胞'&&/阴性|阳性|NEG|POS|±|\+/i.test(item.value))name='尿白细胞';
     else unclear=true;
    }
   }
   if(blood&&['红细胞','白细胞'].includes(name))name+='计数';
   const r=dict.find(([k])=>k===name)?.[1];
   const value=typeof item.value==='string'?item.value.trim().replace(/^[★*↑↓\s]+|[★*↑↓\s]+$/g,'').replace(/^([HL])\s*(?=[<>≤≥+\-\d])/i,'').replace(/(\d)\s*[HL]$/i,'$1').replace(/[＜＞]/g,c=>c==='＜'?'<':'>'):'';
   if(!r){page.unmatched.push(original);continue}
   const urineOnly=/^(尿(?!酸$|素$)|相当于|24 小时尿|非溶解|管型|结晶|上皮细胞|细菌|酵母样细胞|小圆上皮细胞|电导率)/.test(r.key)||['/UL','/HP','/LP'].includes(unitKey(r.unit));
   if((blood&&/^(?:BIL|PRO|LEU|NIT|KET|URO|BLD|SG|PH)$/.test(name))||(blood&&urineOnly)||(urine&&!urineOnly&&!/^(红细胞|白细胞)$/.test(r.key)))unclear=true;
   if((!unit&&r.unit&&!r.reference)||!value||value.length>120||item.uncertain!==false||(!r.reference&&!number.test(value))||(r.reference&&(/^(?:-|—|N\/A|null|0)$/i.test(value)||number.test(value))))unclear=true;
   if(/^(?:其他|脑脊液|胸水|腹水|唾液)/.test(spec))unclear=true;
   hits.push({key:r.key,value,unit,uncertain:unclear,line:[original,spec,value,unit].filter(Boolean).join(' · ')});
  }
  return hits;
 }
 function assign(d){d.who=one(d.pages.map(p=>p.name));if(!db.people.includes(d.who))d.who='';d.date=one(d.pages.map(p=>p.date));d.time=one(d.pages.map(p=>p.time));d.edits=new Map()}
 function split(d){
  const groups=new Map();for(const p of d.pages){const key=p.name&&p.date?JSON.stringify([p.name,p.date]):p.id;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p)}
  const parts=[...groups.values()].map(pages=>{const part={pages};assign(part);return part});
  if(parts.length===1){
   if(d.chosenWho)parts[0].who=d.who;
   if(d.chosenDate)parts[0].date=d.date;
   if(d.chosenTime)parts[0].time=d.time;
  }else{d.chosenWho=d.chosenDate=d.chosenTime=false}
  Object.assign(d,parts.shift());d.others.push(...parts);sheet.scrollTop=0;draw();
 }
 function current(d){return {pages:d.pages,who:d.who,date:d.date,time:d.time,edits:d.edits}}
 function switchGroup(d,index){d.chosenWho=d.chosenDate=d.chosenTime=false;const next=d.others.splice(index,1,current(d))[0];Object.assign(d,next);d.message='';sheet.scrollTop=0;draw()}
 function exportRows(d){
  if(!d.date||!d.who||($('#scanCheck')&&!$('#scanCheck').checked))return toast('请先核对检测人和日期');
  const values={B57:d.date,B58:d.who},skips=[];
  for(const row of d.rows){if(!row.value)continue;
   if(!row.reference&&!number.test(row.value))return toast('请核对 '+row.key);
   const i=sheetKeys.findIndex(([name,unit])=>metricName(name)===row.key&&unitKey(unit)===unitKey(row.unit));
   if(i<0){skips.push(row.key);continue}values['B'+(i+2)]=row.value;
  }
  const count=Object.keys(values).length-2;
  if(!count)return toast('没有与原模板名称及单位一致的结果');
  $('#exportNote').textContent=`导出 ${count} 项`+(skips.length?'，模板无同名同单位项目，跳过 '+skips.join('、'):'');
  phone.fillSheet(JSON.stringify(values),d.date+'-'+d.who.replace(/[\\/:*?"<>|]/g,'_')+'-体检指标.xlsx');
 }
 let draft=null;
 const button=(action,label,id='',cls='')=>`<button type="button" class="${cls}" data-scan="${action}" data-key="${esc(id)}">${esc(label)}</button>`;
 function open(){
  const cfg=cloud.status();draft={cfg,ai:cfg.prefer&&cfg[cfg.service],others:[],token:uid(),pages:[],who:'',date:'',time:'',edits:new Map(),rows:[],busy:false,message:''};
  sheet.hidden=false;sheet.scrollTop=0;document.body.style.overflow='hidden';draw();
 }
 function clear(){if(draft){draft=null;phone?.clearPages?.()}}
 function back(){const viewer=$('#scanViewer');if(viewer){viewer.remove();return true}return false}
 function receive(type,data){
  const d=draft;if(!d||!d.busy)return;
  if(type==='scanEnd'){
   const [token,msg]=data.split('|');if(token!==d.token)return;d.busy=false;d.message=[d.message,msg].filter(Boolean).join(' ');draw();return;
  }
  const p=JSON.parse(data);if(p.token!==d.token)return;
  p.lines=layout(p.words);p.local={...header(p.lines),error:p.error};Object.assign(p,p.local);d.pages.push(p);
  if(!d.chosenWho&&!d.who&&db.people.includes(p.name))d.who=p.name;
  if(!d.chosenDate&&!d.date&&p.date){d.date=p.date;d.time=p.time}
  if(!d.chosenTime&&!d.time&&p.date===d.date&&p.name===d.who)d.time=p.time;
  // Any new hit on an edited item must be reviewed again if it disagrees.
  const rows=catalog(d.who),dict=dictionary(rows);
  for(const line of p.lines){const hit=parse(line,dict);if(hit&&d.edits.has(hit.key)&&hit.value!==d.edits.get(hit.key))d.message='追加图片中有不同读数，请核对已编辑的项目' }
  draw();
 }
 function collect(d){
  const rows=catalog(d.who),dict=dictionary(rows);
  if(d.pages.some(p=>p.cloud)){
   const order=sheetKeys.map(([key])=>metricName(key));const rank=r=>order.includes(r.key)?order.indexOf(r.key):Infinity;
   rows.sort((a,b)=>rank(a)-rank(b));
  }
  for(const r of rows)r.matches=[];
  d.pages.forEach((page,i)=>{
   if(page.blocked)return;
    const hits=page.cloud?aiHits(page,dict,rows):page.lines.map(line=>parse(line,dict)).filter(Boolean);
    for(const hit of hits){const r=rows.find(r=>r.key===hit.key);r.matches.push({...convert(hit,r),page:i+1})}
  });
  for(const r of rows){
   const a=r.matches,values=unique(a.map(t=>t.value));
   const diff=a.some(t=>t.unit&&unitKey(t.unit)!==unitKey(r.unit));
   r.warning=[d.edits.get(r.key)&&values.length&&!values.includes(d.edits.get(r.key))?'已手改，请复核':'',values.length>1?'结果冲突':'',diff?'单位不一致，请按档案单位手填':'',a.some(t=>t.uncertain)?'识别不清':''].filter(Boolean).join(' · ');
   r.value=d.edits.get(r.key)??(r.warning?'':one(values));
   r.existing=db.notes.filter(x=>x.who===d.who&&x.type===metricType&&x.date===d.date&&metricName(x.name)===r.key);
  }
  return rows;
 }
 function card(r,i){
  const range=r.reference?'参考 '+esc(r.reference)+' '+esc(r.unit):rangeText({...r,value:['0',r.unit].filter(Boolean).join(' '),lab:'0'})||esc(r.unit)||'未设参考范围';
  return `<div class="scanItem"><div class="row"><div><b>${esc(r.key)}</b><small>${range}</small></div><input aria-label="${esc(r.key)}" data-reading="${i}" maxlength="120" placeholder="留空跳过" value="${esc(r.value)}"></div>
  ${r.matches.filter(t=>t.converted).map(t=>`<small>已换算 · ${esc(t.converted)}</small>`).join('')}
  ${r.existing.length?`<small class="scanAlert">当日已有 ${r.existing.map(x=>esc(x.value)).join('、')}，不会覆盖</small>`:''}
  ${r.warning?`<small class="scanAlert">${esc(r.warning)} · 留空则跳过</small>`:''}
  ${r.matches.length?`<details ${r.warning?'open':''}><summary>图 ${unique(r.matches.map(t=>t.page)).join('、')} · 核对识别原文</summary>${r.matches.map((t,j)=>`<small>图 ${t.page}　${esc(t.line)} ${r.warning&&!t.uncertain&&(!t.unit||unitKey(t.unit)===unitKey(r.unit))?button('use','选用 '+t.value,i+':'+j):''}</small>`).join('')}</details>`:''}</div>`;
 }
 function draw(){
  const d=draft,n=d.pages.length;d.rows=collect(d);
  const mismatch=d.pages.some(p=>!p.name||!p.date||p.ambiguous||p.name!==d.who||p.date!==d.date||(p.time&&p.time!==d.time));
  const rows=d.rows.map((r,i)=>({r,html:card(r,i)}));
  const unmatched=unique(d.pages.flatMap(p=>p.unmatched||[]));
  const visible=rows.filter(t=>t.r.matches.length||t.r.value),emptyRows=rows.filter(t=>!t.r.matches.length&&!t.r.value);
  sheet.innerHTML=`<form id="scanForm"><div class="row"><h2>${n?'核对体检结果':'拍照识别'}</h2>${button('cancel','取消')}</div>
  <small>${n?'逐项核对原图与单位，清空结果即可跳过。':'请拍全姓名、采样时间、项目和结果列。同人同日合并核对，最多 8 张。'}</small>
  ${!d.busy&&d.others.length?`<small>其他报告 · 分组核对后分别保存</small>${actions(...d.others.map((t,i)=>button('group',(t.who||'待核对')+' '+(t.date||'日期待填'),i)))}`:''}
  ${cloud.panel(d,button)}
  ${d.busy?`<div class="scanBusy">${esc(d.progress||'正在本机识别 · 已读取 '+n+' 张')}</div>`:n+d.others.reduce((sum,t)=>sum+t.pages.length,0)<8?actions(button('camera',n?'继续拍照':'直接拍照','','primary'),button('album',n?'添加图片':'相册多选')):''}
  ${d.message?`<p class="warn">${esc(d.message)}</p>`:''}
  ${d.pages.map((p,i)=>`<div class="scanSource"><div class="row">${button('view','图 '+(i+1),i)}<div><small>${esc(p.name||'姓名待填')} · ${p.date||'日期待填'} ${p.time}</small></div>${button('remove','移除',i,'danger')}</div>${p.cloud?'<small>AI 识别 · '+esc(d.cfg.service==='ds'?'DeepSeek':'千问')+'</small>':''}${p.failure?`<small class="scanAlert">${esc(p.failure)}</small>`:''}${!p.cloud&&(p.error||!p.lines.length)?'<small class="scanAlert">未读到文字，请重拍或对照图片手填</small>':''}</div>`).join('')}
  ${n&&!d.busy?`<label>检测人<select id="scanWho"><option value="">请选择已有成员</option>${db.people.map(w=>`<option ${w===d.who?'selected':''} value="${esc(w)}">${esc(w)}</option>`).join('')}</select></label>
  <div class="scanDates"><label>检测日期<input id="scanDate" type="date" value="${d.date}"></label><label>时间（选填）<input id="scanTime" step="1" type="time" value="${d.time}"></label></div>
  ${mismatch?'<div class="warn">姓名或时间缺失、与所选信息不符。请移除其他人的报告或更正信息。<label><input type="checkbox" id="scanCheck"> 已核对全部图片属于所选成员和日期</label></div>':''}
  ${d.who?d.rows.length?`<div class="scanBusy">匹配 ${visible.length} / ${rows.length} 项 · 待核对 ${d.rows.filter(r=>r.warning).length} 项 · 换算 ${d.rows.filter(r=>r.matches.some(t=>t.converted)).length} 项</div>${unmatched.length?`<details><summary>未匹配 ${unmatched.length} 项</summary><small>${esc(unmatched.join('、'))}</small></details>`:''}${visible.map(t=>t.html).join('')}${emptyRows.length?`<details id="scanEmpty"><summary>补填未匹配的已有指标（${emptyRows.length}）</summary>${emptyRows.map(t=>t.html).join('')}</details>`:''}<small id="exportNote"></small><div class="scanSave">${button('export','导出 Excel')}${button('save','确认导入','','primary')}</div>`:'<div class="empty">该成员还没有指标。请先手动记录或导入 Excel，再来识别。</div>':''}`:''}</form>`;
  const f=$('#scanForm');f.onsubmit=e=>e.preventDefault();f.onclick=handle;
  if($('#scanWho')){
   $('#scanWho').onchange=e=>{d.chosenWho=true;d.who=e.target.value;d.edits.clear();draw()};
   $('#scanDate').onchange=e=>{d.chosenDate=true;d.date=e.target.value;draw()};
   $('#scanTime').oninput=e=>{d.chosenTime=true;d.time=e.target.value;const c=$('#scanCheck');if(c)c.checked=false};
   f.oninput=e=>{const idx=e.target.dataset.reading;if(idx!=null){const r=d.rows[+idx];r.value=e.target.value.trim();d.edits.set(r.key,r.value);count()}};count();
  }
 }
 function count(){const save=$('[data-scan=save]');if(save)save.textContent='确认导入 '+draft.rows.filter(r=>r.value).length+' 项'}
 function handle(e){
  const b=e.target.closest('[data-scan]');if(!b)return;
  const a=b.dataset.scan,k=b.dataset.key,d=draft;
  if(a==='cancel')return closeForm();if(d.busy&&a!=='view')return;
  if(a==='group')return switchGroup(d,+k);
  if(a==='export')return exportRows(d);
  if(a==='mode'){
   d.ai=!d.ai;
   if(!d.ai&&d.pages.some(p=>p.cloud||p.blocked)){for(const p of d.pages){Object.assign(p,p.local,{cloud:null,unmatched:[],blocked:false,failure:''})}assign(d)}return draw();
  }
  if(a==='upload')return cloud.upload(d,draw,()=>split(d));
  if(a==='camera'||a==='album'){
   if(!phone?.scan)return toast('请在安装版中选择图片');d.busy=true;d.message='';draw();phone.scan(a==='camera',d.token);return;
  }
  if(a==='remove'){
   d.chosenWho=d.chosenDate=d.chosenTime=false;
   phone.freePage(d.pages[k].id);d.pages.splice(+k,1);if(!d.pages.length&&d.others.length){Object.assign(d,d.others.shift());return draw()}d.edits.clear();d.message='';
   d.who=one(d.pages.map(p=>p.name));if(!db.people.includes(d.who))d.who='';d.date=one(d.pages.map(p=>p.date));d.time=one(d.pages.map(p=>p.time));return draw();
  }
  if(a==='view'){
   const data=phone.pageImage(d.pages[k].id);if(!data)return toast('图片已失效，请重新选择');
   const box=document.createElement('div');box.id='scanViewer';box.innerHTML=`<div class="row"><h2>图 ${+k+1}</h2>${button('done','返回核对')}${button('zoom','放大')}</div><div><img alt="报告原图"></div>`;
   routes.pageBar(box.firstElementChild);
   const img=box.querySelector('img');img.src='data:image/jpeg;base64,'+data;box.onclick=e=>{if(e.target.dataset.scan==='done')back();else if(e.target===img||e.target.dataset.scan==='zoom'){img.classList.toggle('zoomed');box.querySelector('[data-scan=zoom]').textContent=img.classList.contains('zoomed')?'缩小':'放大'}};document.body.appendChild(box);return;
  }
  if(a==='use'){const [i,j]=k.split(':');const input=$(`[data-reading="${i}"]`);input.value=d.rows[i].matches[j].value;input.dispatchEvent(new Event('input',{bubbles:true}));return}
  if(a==='save')save(d);
 }
 function save(d){
  if(!db.people.includes(d.who)||!d.date)return toast('请选择检测人并填写检测日期');
  try{if(labDate(d.date)!==d.date)throw Error()}catch(e){return toast('请核对检测日期')}
  if($('#scanCheck')&&!$('#scanCheck').checked){$('#scanCheck').scrollIntoView({block:'center'});return toast('请核对各张图片的姓名和日期')}
  const batch=[];let skipped=0;
  for(const r of d.rows){
   const v=r.value.trim();if(!v)continue;
   const stop=msg=>{const input=$(`[data-reading="${d.rows.indexOf(r)}"]`);input.scrollIntoView({block:'center'});input.focus();toast(r.key+' · '+msg)};
   if(!r.reference&&(!number.test(v)||!Number.isFinite(+v.replace(/^[<>≤≥]=?/,''))))return stop('请填写单个数值，可带大小于符号');
   if(r.existing.length){
    if(r.existing.some(x=>String(x.original?.lab??reading(x)[0])===v&&reading(x)[1]===r.unit)){skipped++;continue}
    return stop('当天已有不同记录，请清空本项或到详情核对');
   }
   const x={id:uid(),who:d.who,date:d.date,type:metricType,name:r.name,unit:r.unit,min:r.min,max:r.max,strict:r.strict,memo:d.time?'检测时间 '+d.time:'',value:v};
   if(r.reference)x.reference=r.reference;else{x.lab=v;x.value=[v,x.unit].filter(Boolean).join(' ')}
   const conversion=r.matches.find(t=>t.converted&&t.value===v);if(conversion)x.memo+=(x.memo?' · ':'')+'换算 '+conversion.converted;
   batch.push(labView(x));
  }
  if(!batch.length)return toast(skipped?'所填记录均已存在':'请核对并填写至少一项结果');
  db.notes.unshift(...batch);const more=d.others.length>0;if(more)draft=null;
  if(commit()){
   for(const p of d.pages)phone?.freePage?.(p.id);
   if(more){draft=d;d.chosenWho=d.chosenDate=d.chosenTime=false;Object.assign(d,d.others.shift());d.message='';sheet.hidden=false;sheet.scrollTop=0;document.body.style.overflow='hidden';draw()}
   kind='';toast(`已为「${batch[0].who}」导入 ${batch.length} 项`+(skipped?`，跳过 ${skipped} 项重复`:''))}else draft=d
 }
 return {open,clear,back,receive,layout};
})();
