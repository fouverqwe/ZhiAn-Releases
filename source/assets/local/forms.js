let linkForm=false;
function closeForm() {
    medPick.close();
    planEntry.reset();
    archive.cancel();drugAI.close();cloud.cancel();scans.clear();
    linkForm=false;
    sheet.hidden = true;
    sheet.innerHTML = '';
    document.body.style.overflow = ''
}

const trail=[];
const tabScroll=new Map();
function switchSection(next){
 if([0,1,2,4].includes(tab))tabScroll.set(tab,{top:main.scrollTop,left:$('#catScroll')?.scrollTop,right:$('#results')?.scrollTop,offsets:Array.from(main.querySelectorAll('.series'),s=>s.scrollLeft)});
 const saved=tabScroll.get(next);
 navigate(next);render();
 if(!saved)return;
 if(next===1){$('#catScroll')?.scrollTo(0,saved.left||0);$('#results')?.scrollTo(0,saved.right||0)}
 else main.scrollTo(0,saved.top);
 if(next===2)main.querySelectorAll('.series').forEach((s,i)=>s.scrollLeft=saved.offsets?.[i]||0);
}
function previousTab(){return trail[trail.length-1]?.tab??(tab===9?4:tab>=7?2:0)}
function navigate(next,source){
    routes.push(next,source);
    if(next!==tab)trail.push({tab,panes:tab===1?[$('#catScroll')?.scrollTop,$('#results')?.scrollTop]:null,top:main.scrollTop,kind,detailName,detailKey,offsets:Array.from(document.querySelectorAll('.series'),s=>s.scrollLeft)});
    if(trail.length>40)trail.shift();
    tab=next;main.scrollTo(0,0);
}
function goBack(){
    if(dismissDelete()||recycle.back())return true;
    if(window.releaseSearchFocus()){phone?.dismissSearchKeyboard?.();return true}
    if(medPick.close())return true;
    if(sheet.querySelector('.pageBar [data-a=members]')){editMembers();return true}
    if($('#cancelBox')){$('#cancelBox').click();return true}
    if(planEntry.back())return true;
    if(scans.back()||(closeStockMenu()&&sheet.hidden))return true;
    if(hidePin())return true;
    if(!sheet.hidden){closeForm();return true}
    if(trendUI.closeMenu())return true
    if(!trail.length&&!tab)return false;
    const from=trail.pop()||{tab:previousTab(),top:0,kind:'',offsets:[]};
    routes.before(from.tab);tab=from.tab;kind=from.kind;detailName=from.detailName||'';detailKey=from.detailKey||'';render();
    document.querySelectorAll('.series').forEach((s,i)=>s.scrollLeft=from.offsets[i]||0);
    if(tab===1&&from.panes){['#catScroll','#results'].forEach((s,i)=>{if($(s))$(s).scrollTop=from.panes[i]||0})}
    main.scrollTo(0,from.top);return true;
}

function form(g, id = '', prefill = {}) {
    group = g;
    editId = id;
    let item = (db[g] || []).find(x => x.id === id) || prefill;

    if(g==='notes')item=labView(item);
    function field(k, l, t = 'text', def = '', extra = '') {
        let v = item[k] ?? def,
            attr = `name="${k}" ${extra}`;
        return `<label>${l}${Array.isArray(t)?`<select ${attr}>${opts(t,v)}</select>`:t==='area'?`<textarea maxlength="5000" ${attr}>${esc(v)}</textarea>`:`<input type="${t}" ${attr} maxlength="120" value="${esc(v)}">`}</label>`
    }
    const required = 'required',
        num = 'min="0" max="999999" step="0.000001"',
        memo = field('memo', '备注 / 详情', 'area') + btn('ocr', '从图片识别文字'),
        name = l => field('name', l, 'text', '', required);
    let fields = '',
        title = '';
    if (g === 'meds') {
        drugAI.close();title = '药品';
        fields = name('药品名称') + field('box', '药箱 / 存放位置', storageUI.list().map(x=>x.name)) + field('category', '分类', []) + field('spec', '规格') + field('count', '剩余库存（留空不计数）', 'number', '', num) + field('unit', '库存单位', 'text', '片', required) + field('low', '库存预警值', 'number', '0', num) + field('expiry', '有效期至', 'date') + field('memo','备注 / 详情','area') + btn('drugText','拍照识别文字') + '<div id=drugReview></div>'
    }
    if (g === 'plans') {
        title = '提醒计划';
        item={...item,times:(item.times||'').replace(/:/g,'')};
        const opened=new Date(),when=date(opened)+'T'+pad(opened.getHours())+':'+pad(opened.getMinutes());
        fields = `<input type="hidden" name="type" value="${esc(item.type||'服药')}">` + `<label>关联药箱<select id="planBox"></select></label><label hidden>药品名称<select name="med"></select></label>` + name('<span id="planTitle">药品名称</span>') + `<label hidden>服用时间<input name="takenAt" type="datetime-local" required disabled value="${when}"></label><label><span id="doseLabel"></span><span class="doseWrap"><input name="dose" maxlength="120" value="${esc(item.dose)}"><span id="doseUnit"></span></span><small id="doseNote"></small></label>` + '<div id=repeatFields>' + field('times', '时间 · 24 小时制', 'text', '', 'required inputmode="numeric" placeholder="0830"') + `<small>0830 表示 08:30，多次可用逗号分隔。</small>` + btn('moreTime','＋ 添加时间') + field('gap', '每隔几天（1 为每天）', 'number', 1, 'required min="1" max="3650"') + field('start', '开始日期', 'date', day, required) + field('end', '截止日期（含当天，留空长期）', 'date') + memo + '</div>'
    }
    if (g === 'notes') {
        title = '档案';
        fields = noteFields(item,field,memo);
    }
    if (g === 'person') {
        title = '家庭成员';
        fields = name('成员称呼')
    }
    sheet.innerHTML = `<form><div class="row"><h2>${g==='person'||(['meds','notes'].includes(g)&&!id)?'添加':id?'编辑':'设置'}${title}</h2>${btn(g==='person'?'members':'close','取消')}</div>${g==='meds'?btn('drugPhoto','拍照识别药品','','drugPhoto'):'<small>'+esc(person)+'</small>'}${fields}<div class="actions"><button class="primary" type="submit">保存</button></div></form>`;
    sheet.hidden = false;
    sheet.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    $('form').onsubmit = saveForm;
    if(g==='meds')storageUI.bind(item);
    if(g==='notes') bindNote(item);
    if(g==='plans')planPicker(item);
}

function timesOf(v) {
    let ts = v.trim().replace(/：/g, ':').split(/[,，、;；\s]+/).map(x => x.replace(/^(\d\d)(\d\d)$/, '$1:$2').replace(/^(\d):/, '0$1:'));
    if (ts.length > 48 || ts.some(x => !/^([01]\d|2[0-3]):[0-5]\d$/.test(x))) return '';
    return [...new Set(ts)].sort().join(',')
}

function fieldIssue(name,message){
    const input=sheet.querySelector(`[name="${name}"]`);
    if(!input?.getClientRects().length)return toast(message);
    const clear=()=>{
        input.removeAttribute('aria-invalid');input.removeAttribute('aria-errormessage');
        hint.remove();input.removeEventListener('input',clear);input.removeEventListener('change',clear);
    };
    sheet.querySelector('.fieldIssue')?.clearIssue();
    const hint=document.createElement('small');hint.className='fieldIssue';hint.id='fieldIssue';hint.clearIssue=clear;
    const anchor=input.closest('label')||input.closest('.row')||input;
    anchor.after(hint);hint.textContent=message;
    input.setAttribute('aria-invalid','true');input.setAttribute('aria-errormessage',hint.id);
    input.addEventListener('input',clear);input.addEventListener('change',clear);
    hint.setAttribute('role','alert');
    input.focus({preventScroll:true});input.scrollIntoView({block:'center'});
}
function saveForm(e) {
    e.preventDefault();
    let x = Object.fromEntries(new FormData(e.target));
    for (let k in x) x[k] = x[k].trim();
    if(group==='plans')x.take='';
    if(group==='plans'&&x.med&&['服药','临时用药'].includes(x.type)){
        const chosen=med(x.med);if(!chosen)return toast('请选择药品');
        const qty=doseNumber(x.dose,chosen.unit);
        if(!qty)return fieldIssue('dose','请按药箱单位填写大于 0 的剂量，如 0.5');
        x.name=chosen.name;x.dose=qty+' '+chosen.unit;
        if(chosen.count!=='')x.take=qty;
    }
    if(group==='notes'&&['病历','过往病史'].includes(x.type)){
        const old=db.notes.find(o=>o.id===editId);x.name=old?.type===x.type?old.name:x.type;
        if(x.type==='过往病史'){x.date=old?.type===x.type?old.date:today();x.value=''}
        if(!x.memo)return fieldIssue('memo','请填写概述');
    }
    if ('name' in x && !x.name) return fieldIssue('name','请填写名称');
    if(group==='plans'&&x.type==='临时用药'&&!editId)return recordOnce(x);
    if (group === 'person') {
        if (db.people.includes(x.name) || db.people.length >= 50) return toast('成员重名或超过 50 人');
        db.people.push(x.name);
        person = x.name
    } else {
        if(group==='notes' && !prepareNote(x))return;
        if (group === 'plans') {
            x.times = timesOf(x.times);
            if (!x.times) return fieldIssue('times','请用 24 小时制，例如 0830,2000');
            if (x.end && x.end < x.start) return fieldIssue('end','截止日期早于开始日期');
            if (+x.take && (!med(x.med) || med(x.med).count === '')) return toast('请先关联有库存的药品');
            const old=db.plans.find(p=>p.id===editId);
            if(old?.courseId){
                if(!x.end||db.plans.some(p=>p.courseId===old.courseId&&p.id!==editId&&(p.stage<old.stage?p.end>=x.start:p.start<=x.end)))return toast('请填写截止日期，并按阶段顺序设置不重叠的日期');
            }
            x.gap = +x.gap;
            x.paused = false
        }
        if (group === 'meds' && editId) {
            let old = med(editId);
            if (old.unit !== x.unit && (db.plans.some(p => p.med === editId) || Object.values(db.done).some(o => o.med === editId))) return toast('该药品已有计划或记录，请另建新单位药品')
        }
        if (group === 'meds' && !x.unit) return fieldIssue('unit','请填写库存单位');
        if (group !== 'meds') x.who = person;else db.boxes=storageUI.list();
        if (editId) {
            let old = db[group].find(o => o.id === editId);
            if (group === 'plans') x.paused = old.paused;
            if(group==='notes'&&old.lab){
                const view=labView(old);
                if(view.original&&x.type===metricType&&!x.reference&&x.unit===view.unit){
                    x.original={...view.original};
                    if(view.value!==x.value)x.original.lab=reading(x)[0];
                    for(const k of ['min','max'])if(view[k]!==x[k])x.original[k]=x[k];
                    Object.assign(x,labView({...x,lab:x.original.lab,value:[x.original.lab,x.unit].filter(Boolean).join(' ')}));
                }else{delete old.lab;delete old.original}
            }
            if(group==='notes'&&old.period){old.pendingAI=false;if(old.type==='用药记录')old.editedMed=true;}
            if(group==='notes'&&old.merged){
                old.editedAfterMerge=recycle.editedMerge(old)||old.type!==x.type||old.memo!==x.memo;
            }
            Object.assign(old, x)
        } else db[group].unshift({
            ...x,
            id: uid()
        });
        if (group === 'meds') storageUI.saved(x);
        if (group === 'notes') kind = '';
        if(group==='notes' && tab===8){if(x.type==='健康指标'){detailName=metricName(x.name);detailKey=seriesKey(detailName,x)}else tab=trail.pop()?.tab??2}
    }
    const toToday=linkForm&&group==='plans';
    if(!commit())return;
    if(toToday){navigate(0);render()}
    if($('#toast').hidden&&group!=='notes')briefStatus(({plans:'计划已保存',meds:'药品已保存',person:'成员已添加'})[group]||'已保存');
    if(group==='plans'&&phone&&!phone.alerts())phone.permission('notify')
}

function recordOnce(x,expiryChecked=false,duplicateChecked=false){
    const [d,t]=(x.takenAt||'').split('T'),at=new Date(x.takenAt);
    if(!validDate(d)||!t||timesOf(t)!==t||!Number.isFinite(at.getTime())||date(at)!==d||pad(at.getHours())+':'+pad(at.getMinutes())!==t)return toast('请填写有效的服用时间');
    if(at.getTime()>Date.now())return fieldIssue('takenAt','临时用药只记录已服用的药品，请核对时间');
    if(!x.name||!x.dose)return toast('请填写药品名称和服用剂量');
    const m=med(x.med),take=Number(x.take||0);
    if(take&&(!m||m.count===''||+m.count<take))return toast('库存不足，请核对药品和剂量');
    const who=person,form=$('#sheet form');
    const resume=(expiry,duplicate)=>()=>{if(person===who&&form?.isConnected)recordOnce(x,expiry,duplicate)};
    if(!expiryChecked&&m?.expiry&&m.expiry<d)return showRecordDialog('药品已过期',x.name,[d,t],'服用日期已超过药品有效期。确认仅补记已发生的用药？',resume(true,duplicateChecked),false,'确认补记',false,{warning:true});
    const stamp='|'+d+'|'+t;
    if(!duplicateChecked&&Object.entries(db.done).some(([k,v])=>mine(v)&&k.endsWith(stamp)&&v.state==='已服'&&((x.med&&v.med===x.med)||v.name===x.name)))return showRecordDialog('重复用药记录',x.name,[d,t],'该时刻已有同种药品的服用记录，仍要再记一次吗？',resume(expiryChecked,true),false,'再次记录',false,{warning:true});
    if(take)m.count=String(amount(+m.count-take));
    db.done['once'+uid()+stamp]={who:person,planType:'临时用药',name:x.name,dose:x.dose,med:x.med||'',take,state:'已服',at:Date.now()};
    if(commit())toast('已保存临时用药，可在打卡记录中查看');
}

function mark(key, skip, expiryChecked=false) {
    let slot = slots(day).find(x => x.key === key);
    if (!slot || day > today() || db.done[key]) return;
    let p = slot.p,
        m = med(p.med),
        take = skip ? 0 : stockDose(p,m);
    if (!expiryChecked && !skip && m?.expiry && m.expiry < today()) return showRecordDialog('药品已过期',p.name,[day,slot.t],'药箱显示已过期，请核对。仅记录已经发生的事实？',()=>mark(key,false,true),false,'确认记录',false,{warning:true});
    if (take && (!m || m.count === '' || Number(m.count) < take)) return toast('可用库存不足，请核实药箱或修改计划');
    if (take) m.count = String(amount(Number(m.count) - take));
    db.done[key] = {
        who: person,
        planType:p.type, name: p.name,
        dose: p.dose,
        med: p.med,
        take,
        state: skip ? '跳过' : p.type === '服药' ? '已服' : '已完成',
        at: Date.now()
    };
    const savedEffect=!skip&&p.type==='服药'&&tab===0?prepareDoseFeedback(key):null;
    if(!commit())return;
    if(savedEffect)savedEffect();
    else if($('#toast').hidden)briefStatus(skip?'已跳过本次':db.done[key].state+' · '+slot.t);
}

function undoLock(key,x){
 if(x.planType!=='临时用药'&&!db.plans.some(p=>p.id===key.split('|')[0]&&p.who===x.who))return '计划已删除 · 仅供查看';
 if(+x.take>0&&!med(x.med))return '药品已删除 · 仅供查看';
 return '';
}
function undoControl(key,x,label){
 const lock=undoLock(key,x);
 return lock?`<small>${esc(x.state)} · ${lock}</small>`:btn('undo',label,key);
}
function undo(key){
 const x=db.done[key];if(!x||!mine(x)||undoLock(key,x))return;
 const m=med(x.med),qty=Number(x.take||0),[,date,time]=key.split('|');
 if(qty&&m.count==='')return toast('请先恢复药品库存');
 const message=qty?`撤销后将为「${m.name}」恢复 ${qty} ${m.unit}，库存由 ${m.count} 变为 ${amount(+m.count+qty)} ${m.unit}。`:'撤销后将移除这条打卡记录，库存保持不变。';
 showRecordDialog('撤销本次打卡？',x.name,[x.who,date,time,x.state],message,()=>{
  if(db.done[key]!==x||!mine(x)||undoLock(key,x))return;
  if(qty){const drug=med(x.med);if(!drug||drug.count==='')return;drug.count=String(amount(+drug.count+qty))}
  recycle.put('撤销打卡 · '+x.name,{undo:true,done:{[key]:x}});delete db.done[key];if(commit()&&$('#toast').hidden)briefStatus('已撤销打卡');
 },true);
}

function validDate(d) {
    return typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && shift(d, 0) === d
}

function validate(b) {
    let check = v => {
            if (!v) throw Error('备份格式或数据不正确')
        },
        obj = x => x && typeof x === 'object' && !Array.isArray(x),
        num = x => x === '' || Number.isFinite(+x) && +x >= 0;
    check(b.format === 'medbook-1' && Array.isArray(b.people) && b.people.length && b.people.every(x => typeof x === 'string' && x.trim()) && obj(b.done) && obj(b.goals) && Object.values(b.goals).every(num));
    if(b.automation!=null)check(obj(b.automation)&&Object.values(b.automation).every(v=>typeof v==='boolean'));
    if(b.trash!=null){
     check(Array.isArray(b.trash)&&b.trash.every(r=>obj(r)&&typeof r.label==='string'&&typeof r.id==='string'&&/^[a-z0-9]+$/.test(r.id)&&Number.isSafeInteger(r.at)&&['plans','notes','meds','cycles','pins','drinks'].every(k=>r[k]==null||Array.isArray(r[k])&&r[k].every(obj))&&(r.done==null||obj(r.done)&&Object.values(r.done).every(obj))));
     b.trash=b.trash.filter(r=>r.at>Date.now()-2592000000);
     check(new Set(b.trash.map(r=>r.id)).size===b.trash.length);
    }
    if(b.cycles!=null)check(Array.isArray(b.cycles)&&b.cycles.every(c=>obj(c)&&b.people.includes(c.who)&&(!c.anchor||validDate(c.anchor))&&Array.isArray(c.created)&&c.created.every(v=>typeof v==='string')));
    if(b.pins!=null)check(Array.isArray(b.pins)&&b.pins.every(p=>obj(p)&&b.people.includes(p.who)&&typeof p.key==='string'));
    const namesOk=xs=>xs.every(v=>typeof v==='string'&&v.trim()===v&&v)&&new Set(xs).size===xs.length;
    if(b.boxes!=null)check(Array.isArray(b.boxes)&&b.boxes.every(x=>obj(x)&&Array.isArray(x.categories)&&namesOk(x.categories))&&namesOk(b.boxes.map(x=>x.name)));
    let ids = new Set();
    for (let g of ['meds', 'notes', 'plans', 'drinks']) {
        check(Array.isArray(b[g]));
        for (let x of b[g]) {
            check(obj(x) && typeof x.id === 'string' && /^[a-z0-9]+$/.test(x.id) && !ids.has(x.id));
            ids.add(x.id);
            if (g !== 'meds') check(b.people.includes(x.who));
            if (g !== 'drinks') check(typeof x.name === 'string' && x.name.trim());
            if (g === 'meds') check(num(x.count) && num(x.low) && (!x.expiry || validDate(x.expiry)));
            if (g === 'plans' && x.pauseRanges!=null) check(Array.isArray(x.pauseRanges)&&x.pauseRanges.every(r=>obj(r)&&validDate(r.from)&&(!r.until||validDate(r.until))));
            if (g === 'plans') check(validDate(x.start) && (!x.end || validDate(x.end) && x.end >= x.start) && Number.isInteger(x.gap) && x.gap >= 1 && x.gap <= 3650 && x.times && timesOf(x.times) === x.times && num(x.take) && (!x.med || b.meds.some(m => m.id === x.med)));
            if (g === 'notes') check(['min','max'].every(k=>x[k]==null||x[k]===''||Number.isFinite(+x[k])));
            if (g === 'notes' || g === 'drinks') check(validDate(x.date));
            if (g === 'drinks') check(num(x.ml) && +x.ml > 0);
        }
    }
    for (let [k, x] of Object.entries(b.done)) check(/^[a-z0-9]+\|\d{4}-\d\d-\d\d\|\d\d:\d\d$/.test(k) && b.people.includes(x.who) && num(x.take) && (!x.take || (typeof x.med==='string' && /^[a-z0-9]+$/.test(x.med))));
    return b
}

function receive(type, data) {
    if(type==='drugAI'&&planEntry.receive(data))return;
    if(archive.receive(type,data))return;
    if(type==='drugAI'||type==='scanEnd'||type==='scanPage'){if(drugAI.receive(type,data))return}
    if(type==='vision')return cloud.receive(data);
    if(type==='scanPage'||type==='scanEnd')return scans.receive(type,data);
    if(type==='labs')return previewLabs(data);
    if (type === 'restore') {
        try {
            let b = validate(JSON.parse(data));
            showRecordDialog('恢复备份？',`${b.people.length} 位成员、${b.meds.length} 种药、${b.plans.length} 项计划`,[],'将覆盖本机全部记录。',()=>{
                db = b;storageUI.initialize();storageUI.reset();trail.length=0;kind='';
                person = db.people[0];
                tab = 0;
                day = today();
                if (commit()){toast('已恢复');if(phone?.openStartup)setTimeout(archive.run,300)}
            },false,'确认恢复',false,{warning:true,anchor:$('[data-a=import]')});
        } catch (e) {
            toast('备份损坏或版本不符，未恢复')
        }
        return
    }
    if (type === 'barcode') {
        if (!sheet.hidden && $('[name=code]')) $('[name=code]').value = data;
        else {
            navigate(1);
            search = data;
            render()
        }
        return
    }
    if (type === 'text' && !sheet.hidden && $('[name=memo]')) {
        $('[name=memo]').value += '\n' + data;
        toast('已填入备注，请逐项核对');
        return
    }
    toast(data)
}

function exportData(csv) {
    let data = JSON.stringify(db);
    if (csv) {
        const cell = v => '"' + String(v ?? '').replace(/^[\s]*[=+@-]/, "'$&").replace(/"/g, '""') + '"';
        data = '\ufeff成员,计划日期,时间,名称,剂量,状态,记录时间\r\n' + Object.entries(db.done).filter(([k, x]) => mine(x)).map(([k, x]) => [x.who, ...k.split('|').slice(1), x.name, x.dose, x.state, new Date(x.at).toLocaleString()].map(cell).join(',')).join('\r\n')
    }
    if (phone) phone.exportFile(data, csv);
    else {
        let a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([data]));
        a.download = 'medbook.' + (csv ? 'csv' : 'json');
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    }
}
document.addEventListener('click', e => {
    let b = e.target.closest('[data-a]');
    if (!b) return;
    let a = b.dataset.a,
        id = b.dataset.id,
        [g, k] = id.split(':');
    switch (a) {
        case 'tab':
        case 'history':
            if(b.closest('nav'))routes.clear();
            if(b.closest('nav')&&+id===tab){if(tab===1){$('#results')?.scrollTo(0,0);$('#drugAnswer')?.scrollTo(0,0)}else main.scrollTo(0,0);return}
            if(tab===9&&+id===4&&previousTab()===4){const viaNav=b.closest('nav');const result=goBack();if(viaNav)routes.clear();return result}
            if(!b.closest('nav')&&+id===0&&(tab===5||tab===6))return goBack();
            if(b.closest('nav'))return switchSection(+id);
            navigate(a==='history'?5:+id);
            break;
        case 'moreTime':{
            let t=$('[name=times]');if(!timesOf(t.value)){toast('请先输入有效时间，例如 0830');t.focus();return}
            t.value+=',';t.focus();t.setSelectionRange(t.value.length,t.value.length);return
        }
        case 'back':return goBack();
        case 'details':navigate(8);detailName=id;detailKey='';break;
        case 'metric':return form('notes','',{type:'健康指标',...metricDefault(id)});
        case 'selectday':day=id;break;
        case 'month':{
            let d=new Date(day.slice(0,7)+'-01T12:00:00');d.setMonth(d.getMonth()+Number(id));day=date(d);break;
        }
        case 'prev':
            day = shift(day, -1);
            break;
        case 'next':
            day = shift(day, 1);
            break;
        case 'today':
            day = today();
            break;
        case 'casePhoto':return archive.capture();
        case 'add':
            return id==='plans'?planEntry.open():form(id);
        case 'edit':
            return form(g, k);
        case 'close':
            return goBack();
        case 'manageBoxes':return storageUI.manage();
        case 'seeAlert':return storageUI.seeAlert(b);
        case 'muteAlert':return storageUI.muteAlert(b);
        case 'chooseCat':return storageUI.pickCat(b);
        case 'members':return editMembers();
        case 'renameMember':return changeMember(+id,false);
        case 'deleteMember':return changeMember(+id,true);
        case 'confirmDelete':return saveMember(+id,db.people[+id],null);
        case 'person':
            return form(a);
        case 'link':
            // Keep the original cabinet and its two scroll positions visible under the form.
            linkForm=true;
            return form('plans', '', {
                med: id,
                name: med(id).name
            });
        case 'locatePending':{
            const card=Array.from(main.querySelectorAll('.doseCard:not(.logged)')).find(c=>c.dataset.slot===id);
            if(!card||tab!==0)return;
            const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
            card.tabIndex=-1;card.focus({preventScroll:true});
            card.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'});
            if(!reduce&&card.animate)card.animate([{backgroundColor:'#d3f2e6'},{backgroundColor:'#d3f2e6',offset:.45},{backgroundColor:'#fff'}],{duration:780,easing:'ease-out'});
            return;
        }
        case 'check':
        case 'skip':
            return mark(id, a === 'skip');
        case 'undo':
            return undo(id);
        case 'remove':
            return askDelete(g, k);
        case 'pause': {
            let p = db.plans.find(x => x.id === id);
            const now=today(),ranges=p.pauseRanges||(p.pauseRanges=[]);
            if(!p.paused)ranges.push({from:now});
            else{
                const last=ranges[ranges.length-1];
                if(last&&!last.until)last.until=now;
                else if(p.start<now)ranges.push({from:p.start,until:now});
            }
            p.paused = !p.paused;
            return commit()
        }
        case 'large':
            db.large = !db.large;
            return commit();
        case 'csv':
        case 'export':
            return exportData(a === 'csv');
        case 'notify':
        case 'test':
        case 'exact':
            if (phone) phone.permission(a);
            return;
        case 'aiSettings':return cloud.settings();
        case 'drugPhoto':return drugAI.capture(true);
        case 'drugText':return drugAI.capture(false);
        case 'drugSwitch':return drugAI.toggle();
        case 'scan':return scans.open();
        case 'labs':labOwner=person;return phone?phone.choose(5):toast('请在安卓应用中选择 Excel');
        case 'template':return phone?phone.template():toast('请在安卓应用中保存模板');
        case 'applyLabs':return applyLabs();
        case 'lookup':
        case 'barcode':
        case 'ocr':
        case 'import':
            if (phone) phone.choose(a === 'import' ? 2 : a === 'ocr' ? 4 : 3);
            else toast('请在安装版中使用');
            return;
    }
    render()
});
document.addEventListener('change', e => {
    let t = e.target;
    if(t.id==='boxFilter')return storageUI.pickBox(t.value);
    if (t.id === 'who'){tabScroll.clear();drugAI.exit();person=t.value;if(tab===8)tab=previousTab();trail.length=0;kind=''}
    else if (t.id === 'day' && validDate(t.value)) day = t.value;
    else if (t.id === 'kind') kind = t.value;
    else return;
    render()
});
document.addEventListener('input', e => {
    if (e.target.id === 'search') {
        if(drugAI.typing(e.target.value))return;
        search = e.target.value;
        storageUI.refresh()
    }
});
let last = today();
setInterval(() => {
    let now = today();
    if (now !== last && sheet.hidden) {
        if (day === last) day = now;
        last = now;
        render()
    }
}, 30000);
render();
