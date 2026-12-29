'use strict';
const $ = s => document.querySelector(s),
    phone = window.Phone,
    sheet = $('#sheet'),
    main = $('main');
window.applyTopInset = pixels => {
    document.documentElement.style.setProperty('--status-top',Math.max(0,pixels)/(window.devicePixelRatio||1)+'px');
};
if(phone?.statusInset)applyTopInset(phone.statusInset());
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
} [c]));
const pad = n => String(n).padStart(2, '0'),
    date = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`,
    today = () => date(new Date()),
    shift = (d, n) => {
        let a = new Date(d + 'T12:00:00');
        a.setDate(a.getDate() + n);
        return date(a)
    },
    diff = (a, b) => (Date.parse(a) - Date.parse(b)) / 86400000;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9),
    amount = x => Math.round(x * 1e6) / 1e6;
const fresh = () => ({
    format: 'medbook-1',
    people: ['本人'],
    plans: [],
    meds: [],
    notes: [],
    drinks: [],
    done: {},
    goals: {},
    large: false
});
let stored = phone ? phone.load() : localStorage.getItem('medbook'),
    db = stored ? JSON.parse(stored) : fresh(),
    person = db.people[0],
    day = today(),
    tab = 0,
    search = '',
    kind = '',
    timer, editId = '',
    group = '';

function toast(msg) {
    clearTimeout(timer);
    $('#toast').textContent = msg;
    $('#toast').hidden = false;
    timer = setTimeout(() => $('#toast').hidden = true, 3200)
}

function syncWidget(){
    if(!phone)return;
    const raw=phone.load();if(!raw||raw===stored)return;
    const latest=JSON.parse(raw),previous=stored?JSON.parse(stored):{};
    const counts=new Map(latest.meds.map(m=>[m.id,m.count]));
    if(!sheet.hidden&&previous.plans&&JSON.stringify(previous.plans)===JSON.stringify(latest.plans)&&JSON.stringify(previous.people)===JSON.stringify(latest.people)){
        for(const m of db.meds){
            if(!counts.has(m.id)||m.count===counts.get(m.id))continue;
            m.count=counts.get(m.id);
            if(group==='meds'&&editId===m.id&&$('#sheet [name=count]')){
                $('#sheet [name=count]').value=m.count;
                toast('已同步桌面打卡，请核对剩余库存');
            }
        }
        db.done=latest.done;db.notes=latest.notes;db.cycles=latest.cycles;db.trash=latest.trash;stored=raw;
        if(group==='notes'&&editId&&previous.notes?.some(n=>n.id===editId)&&!db.notes.some(n=>n.id===editId)){
            closeForm();toast('原病史已整合，请从垃圾箱恢复后再编辑');
        }
        render();recycle.refresh();return;
    }
    stored=raw;db=latest;
    if(!db.people.includes(person))person=db.people[0];
    if(!sheet.hidden){closeForm();toast('资料已更新，请重新打开编辑')}
    render();
}
function commit(quiet=false) {
    let raw = JSON.stringify(db),
        err = '';
    try {
        if (raw.length > 3900000) throw Error('空间不足，请先导出备份');
        if (phone) {
            err = phone.save(raw);
            if (err && phone.load() !== raw) { syncWidget();throw Error(err) }
        } else localStorage.setItem('medbook', raw);
        stored = raw;
        if(quiet){if(tab===2&&sheet.hidden)render();if(err)toast(err);return true}
        $('#toast').hidden=true;
        closeForm();
        render();
        if (err) toast(err);
        return true
    } catch (e) {
        db = stored ? JSON.parse(stored) : fresh();
        person = db.people.includes(person) ? person : db.people[0];
        toast(e.message);
        return false
    }
}
const btn = (a, label, id = '', cls = '') => `<button type="button" class="${cls}" data-a="${a}" data-id="${esc(id)}">${esc(label)}</button>`,
    actions = (...x) => `<div class="actions">${x.join('')}</div>`,
    empty = x => `<div class="empty">${x}</div>`,
    opts = (arr, v) => arr.map(x => {
        let [k, n] = Array.isArray(x) ? x : [x, x];
        return `<option value="${esc(k)}" ${k===v?'selected':''}>${esc(n)}</option>`
    }).join('');
const mine = x => x.who === person,
    med = id => db.meds.find(x => x.id === id),
    types = ['病历', '复诊', '健康指标', '随手记', '用药记录', '过往病史'],
    tabs = ['今日', '药箱', '档案', null, '设置'];

function calendar() {
    return `<div class="row dayControls">${btn('prev','‹').replace('<button','<button aria-label="前一天"')}<input aria-label="查看日期" type="date" id="day" value="${day}">${btn('today','今天')}${btn('next','›').replace('<button','<button aria-label="后一天"')}</div>`
}

function due(p, d) {
    return p.type !== '饮水' && !p.paused && p.start <= d && (!p.end || d <= p.end) && diff(d, p.start) % p.gap === 0
}

function slots(d) {
    return db.plans.filter(p => mine(p) && due(p, d)).flatMap(p => p.times.split(',').map(t => ({
        p,
        t,
        key: [p.id, d, t].join('|')
    }))).sort((a, b) => a.t.localeCompare(b.t))
}

function warnings(m) {
    let a = [];
    if (m.expiry) {
        let left = diff(m.expiry, today());
        if (left <= 15) a.push(left < 0 ? '已过期' : left === 0 ? '今天到期' : `${left} 天后到期`)
    }
    if (m.count !== '' && +m.count <= +m.low) a.push('库存不足');
    return a.join(' · ')
}

function home() {
    let list = slots(day),
        n = list.filter(x => db.done[x.key]?.state === '已服' || db.done[x.key]?.state === '已完成').length,
        plans = db.plans.filter(p=>mine(p)&&p.type!=='饮水');
    const pending=list.filter(x=>!db.done[x.key]);
    const status=pending.length?`待完成 ${pending.length} 项` : !list.length?'暂无安排':n===list.length?'全部完成':'已处理';
    return calendar() + `<div class="hero"><div class="row"><div><small>${esc(person)} · ${day===today()?'今日':day}进度</small><div class="big">${n} <span>/ ${list.length}</span></div></div><aside class="pill" aria-hidden="true"></aside></div><progress aria-label="完成进度" max="${list.length||1}" value="${n}"></progress><div class="row progressInfo"><small>${status}</small>${pending.length?`<button type="button" class="nextPending" data-a="locatePending" data-id="${esc(pending[0].key)}" aria-label="定位最早待办 ${pending[0].t} ${esc(pending[0].p.name)}">最早待办 ${pending[0].t}<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>`:`<small>${list.length>n?'跳过 '+(list.length-n)+' 项':''}</small>`}</div></div><div id="permission"></div>` + actions(btn('add', '＋ 新建计划', 'plans', 'primary'), btn('history', '打卡记录'), btn('tab','日历周报','6')) +
        list.map(({
            p,
            t,
            key
        }) => {
            let log = db.done[key],
                m = med(p.med);
            return `<article class="doseCard ${log?'logged':''}" data-slot="${esc(key)}"><div class="row"><div class="doseLine"><time>${t}</time><div><b>${esc(p.name)}</b><small>${esc([p.dose,p.memo].filter(Boolean).join(' · '))}</small></div></div>${log?undoControl(key,log,log.state+' · 撤销'):''}</div>${m&&warnings(m)?`<div class="warn">${warnings(m)}</div>`:''}${!log&&day<=today()?actions(btn('check',p.type==='服药'?'已服药':'已完成',key,p.type==='服药'?'primary takeDose':'primary'),btn('skip','跳过',key)):''}</article>`
        }).join('') + `<h2>全部计划 · ${plans.length}</h2>` + (plans.map(p => `<article class="planCard">${p.courseId?`<small class="courseTag">${esc(p.courseName)} · 第 ${esc(p.stage)} 阶段</small>`:''}<b>${esc(p.name)}　${esc(p.dose)}</b><small class="planMeta"><span class="planSchedule"><span>${esc(p.type)} · ${p.gap==1?'每天':'每 '+p.gap+' 天'} ${esc(p.times.split(',')[0])}</span>${p.times.split(',').slice(1).map(t=>` <span>${esc(t)}</span>`).join('')}</span><span class="planPeriod">${esc(p.start)} 至 ${esc(p.end||'长期')}</span></small>${p.paused?'<small>已暂停</small>':p.end&&p.end<today()?'<small>已结束</small>':''}${actions(btn('pause',p.paused?'继续':'暂停',p.id),btn('edit','编辑','plans:'+p.id),btn('remove','删除','plans:'+p.id,'danger'))}</article>`).join('') || empty('添加日常或多阶段用药提醒<br>通知将在本机安排'))
}

function history() {
    let logs = Object.entries(db.done).filter(([k, x]) => mine(x)).sort((a, b) => b[0].slice(b[0].indexOf('|')).localeCompare(a[0].slice(a[0].indexOf('|'))));
    return actions(btn('tab', '返回今日', '0'), btn('csv', '导出 CSV')) + (logs.map(([k, x]) => `<article><small>${esc(k.split('|').slice(1).join(' '))} · ${esc(x.state)}${x.planType==='临时用药'?' · 临时用药':''}</small><b>${esc(x.name)} ${esc(x.dose)}</b><small>记录于 ${esc(new Date(x.at).toLocaleString())}</small>${actions(undoControl(k,x,'撤销记录'))}</article>`).join('') || empty('暂无记录'))
}

function cabinet(){return storageUI.cabinet()}

function medList() {
    const active=new Map(),now=today();
    for(const plan of db.plans){
        if(!plan.med||plan.type!=='服药'||plan.paused||(plan.end&&plan.end<now))continue;
        if(!active.has(plan.med))active.set(plan.med,[]);
        active.get(plan.med).push(plan);
    }
    const ranked=[[],[],[],[]];
    for(const m of db.meds){
        if(!storageUI.accepts(m))continue;
        ranked[(active.has(m.id)?0:2)+(warnings(m)?0:1)].push(m);
    }
    return ranked.flat().map(m=>stockCard(m,active.get(m.id)||[])).join('') || empty(search ? '本机药箱中没有匹配的药品' : '这里还没有药品')
}

function settings() {
    const names=db.people.slice(0,5).map(esc).join(' · ')+(db.people.length>5?'...':'');
    return `<h1>本机设置</h1>
    <article class="settingCard"><h3>体检指标 · Excel</h3><small>按表尾检测人匹配已有成员。</small>
    ${actions(btn('labs','快速导入','','primary'),btn('scan','拍照识别'))}</article>
    <article class="settingCard"><div class="familyHeading"><h3>家庭成员</h3><small>${names}</small></div>
    <small>顶部切换成员，药箱共用，其他记录分开。</small>
    ${actions(btn('members','编辑成员'),btn('large',db.large?'标准字号':'大字模式'))}</article>
    ${storageUI.settings()}
    <button type="button" class="moreSettings" data-a="tab" data-id="9">其他设置<span aria-hidden="true">›</span></button>`
}
function otherSettings(){
    const count=(db.trash||[]).filter(row=>row.at>Date.now()-30*86400000).length;
    const chevron='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
    return `<div class="row subSettings"><h1>其他设置</h1>${btn('back','返回')}</div>
    <section class="prefs">
     ${automation.settings()}
     <button type="button" id="trashOpen" class="prefLink">垃圾箱<small>${count} 条</small>${chevron}</button>
     <article class="startupRow"><h3>后台运行</h3><button type="button" id="startupOpen" class="primary">自启动管理</button></article>
     <article class="permissionCard"><div class="permissionLinks">${btn('notify','通知权限')}${btn('exact','闹钟权限')}${btn('test','测试通知')}</div><small id="permission" role="status"></small></article>
     <article class="backupCard"><h3>数据与备份</h3><small>档案保存在本设备，卸载前请先导出。明文备份含全部成员的健康信息，请妥善保管。</small>
      ${actions(btn('export','导出备份'),btn('import','导入备份'),btn('template','下载识别模板'))}</article>
     <button type="button" class="prefLink" data-a="aiSettings" data-id="">AI 识别设置${chevron}</button>
     <small class="version">知安 0.68-beta</small>
    </section>`
}

function statusCheck() {
    let el = $('#permission');
    if (!el) return;
    let msg = !phone ? '网页测试环境，未接入系统通知' : !phone.alerts() ? '通知未开启' : !phone.exact() ? '精确闹钟未开启，提醒可能延迟' : '';
    el.classList.toggle('granted',tab===9&&!msg);
    el.innerHTML = msg ? `<div class="warn">${msg} ${tab===0?btn('tab','检查','9'):''}</div>` : tab === 9 ? '通知和精确闹钟权限已开' : ''
}

function render() {
    document.body.classList.toggle('cabinetPage',tab===1);
    const priorDock=trendUI.snapshot();
    document.body.classList.toggle('metricPage',routes.fullPage(tab));
    main.classList.toggle('detailScreen',tab===8);
    if(tab!==1)drugAI.exit();
    document.body.classList.toggle('large', !!db.large);
    $('#boxFilter')?.remove();
    $('#kind')?.remove();
    if(tab===2)$('#who').insertAdjacentHTML('beforebegin',`<select id="kind" aria-label="记录类型">${opts([['','所有记录'],...types],kind)}</select>`);
    const who=$('#who'),choices=opts(db.people,person);
    if(who._choices!==choices){who.innerHTML=choices;who._choices=choices}if(who.value!==person)who.value=person;
    const selectedTab = tab===9 ? 4 : tab>=7 ? 2 : tab>=5 ? 0 : tab;
    const navIcons = {0:'today',1:'medicine',2:'records',4:'settings'};
    const nav=$('nav');
    if(!nav.childElementCount)nav.innerHTML = tabs.map((label, i) => {
        if (!label) return '';
        const selected = selectedTab === i;
        const icon = navIcons[i] + (selected ? '_active' : '') + '.svg';
        return `<button data-a="tab" data-id="${i}" class="${selected?'selected':''}"><b><img src="${icon}" width="24" height="24" alt="" draggable="false"></b>${label}</button>`;
    }).join('');
    if(nav._index!==selectedTab){
        for(const b of nav.children){
            const i=+b.dataset.id,on=i===selectedTab;
            if(b.classList.contains('selected')!==on){
                b.classList.toggle('selected',on);b.querySelector('img').src=navIcons[i]+(on?'_active':'')+'.svg';
            }
            if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
        }
        nav._index=selectedTab;
    }
    const metrics=tab===2?(!kind||kind===metricType?groups():new Map()):null;
    main.innerHTML = tab===2?notes(metrics):[home, cabinet, null, null, settings, history, report, metricIndex, metricDetails, otherSettings][tab]();
    if(tab===2&&$('.trend')){
        const firstThree=()=>Array.from(main.querySelectorAll('.trend')).slice(0,3);
        const bottom=$('nav').getBoundingClientRect().top;
        let cards=firstThree();
        const top=cards[0].getBoundingClientRect().top+main.scrollTop;
        const fixed=cards.reduce((sum,c)=>sum+c.getBoundingClientRect().height-(c.querySelector('.graph')?.getBoundingClientRect().height||0),0)/cards.length;
        // Use actual card positions, including wrapped headers and collapsed margins.
        let fit=Math.max(48,Math.ceil((bottom-top-21)/3-fixed));
        for(let pass=0;pass<3;pass++){
            if(chartHeight!==fit){chartHeight=fit;
                const marker=$('.trendTitle');
                main.querySelectorAll('.trend').forEach(el=>el.remove());
                marker.insertAdjacentHTML('afterend',trends(metrics));cards=firstThree()}
            if(cards.length<3)break;
            const spare=bottom-cards[2].getBoundingClientRect().bottom-main.scrollTop-6;
            if(Math.abs(spare)<1)break;
            const graphs=cards.filter(c=>c.querySelector('.graph')&&(spare>0||c.querySelector('.graph').getBoundingClientRect().height<=chartHeight+1));
            if(!graphs.length)break;
            fit=Math.max(48,chartHeight+Math.round(spare/graphs.length));
            if(fit===chartHeight)break;
        }
        if(cards.length===3){
            const gap=bottom-cards[2].getBoundingClientRect().bottom-main.scrollTop;
            cards[2].style.marginBottom=Math.max(7,Math.ceil(gap)+2)+'px';
        }
    }
    statusCheck();routes.rendered();trendUI.bind(priorDock)
}
window.addEventListener('resize',()=>{if(tab===2&&sheet.hidden)render()});
