"""Browser checks for plan-based medication summaries in the packaged local assets."""
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import os,sys
os.chdir(Path(__file__).resolve().parents[1])
root=Path('out/medstats64')
if '--src' in sys.argv:
 root=Path('.')
else:
 with ZipFile('MedBook-local.apk') as apk:
  for n in apk.namelist():
   if n.startswith('assets/local/'):apk.extract(n,root)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},is_mobile=True,has_touch=True,offline=True);ev=p.evaluate
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
 p.add_init_script('''window.jobs=[];window.Phone={load:()=>localStorage.medbook||'',save:s=>{localStorage.medbook=s;return ''},exact:()=>true,alerts:()=>true,visionStatus:()=>JSON.stringify({service:'ds',ds:true}),clearPages:()=>{},stopAI:()=>{},digestAI:(token,s,prompt)=>jobs.push({token,prompt}),pageTone:()=>{},barFrame:()=>{}}''')
 p.goto((root/'assets/local/index.html').resolve().as_uri())

 # 1. Scheduled days, both daily times, skipped/unrecorded doses, member isolation.
 result=ev('''()=>{
  db=fresh();person=db.people[0];db.people=[person,'家人'];
  const s=shift(today(),-60),e=shift(s,29);
  const mk=(id,who,name,times,start,end,gap)=>({id,who,type:'服药',name,times,start,end,gap,dose:'1 片',take:1});
  db.plans=[mk('p1',person,'示例药A','08:00,20:00',s,e,1),mk('p2',person,'漏服药','08:00',s,e,1),mk('pf','家人','家人药','08:00',shift(s,1),e,1)];
  db.done={};
  db.done['p1|'+s+'|08:00']={who:person,name:'示例药A',dose:'1 片',state:'已服',planType:'服药',take:1};
  db.done['p1|'+shift(s,12)+'|08:00']={who:person,name:'示例药A',dose:'1 片',state:'跳过',planType:'服药',take:1};
  db.done['pf|'+shift(s,1)+'|08:00']={who:'家人',name:'家人药',dose:'1 片',state:'已服',planType:'服药',take:1};
  commit();archive.run();
  return {s,e,fam:shift(s,1),notes:db.notes.map(n=>({who:n.who,period:n.period,memo:n.memo,pendingAI:n.pendingAI,auto:n.auto})),jobs:jobs.length};
 }''')
 s,e=result['s'],result['e'];notes=result['notes']
 med=next(n for n in notes if n['who']=='本人' and n['period']=='用药记录'+s)
 assert not med['pendingAI'] and med['auto'] and result['jobs']==0,(med,result['jobs'])
 assert ('统计周期：'+s+' 至 '+e) in med['memo'] and '起始日期：' not in med['memo'],med['memo']
 assert '示例药A：已服 1 次，漏服 59 次' in med['memo'],med['memo']
 assert '漏服药：已服 0 次，漏服 30 次' in med['memo'],med['memo']
 other=next(n for n in notes if n['who']=='家人' and n['period']=='用药记录'+result['fam'])
 assert '示例药A' not in other['memo'] and '家人药：已服 1 次，漏服 28 次' in other['memo'],other['memo']
 count=len(notes);ev('archive.run()');assert ev('db.notes.length')==count and ev('jobs.length')==0,(ev('db.notes'),ev('jobs'))

 # 2. Pause ranges, every-two-day schedules, legacy paused plans, and grouping by drug name.
 result=ev('''()=>{
  db=fresh();person=db.people[0];
  const s=shift(today(),-60),e=shift(s,29),last6=shift(s,5);
  const mk=(id,name,times,start,end,gap=1)=>person&&({id,who:person,type:'服药',name,times,start,end,gap,dose:'1 片',take:1});
  const paused=mk('p1','暂停药','08:00',s,e);paused.pauseRanges=[{from:shift(s,10),until:shift(s,16)}];
  const legacy=mk('p3','旧暂停药','08:00',s,e);legacy.paused=true;
  db.plans=[paused,mk('p2','隔日药','08:00,20:00',s,e,2),legacy,mk('p4','合并药','08:00',s,last6),mk('p5','合并药','20:00',s,last6)];
  db.done={};
  db.done['p2|'+s+'|08:00']={who:person,name:'隔日药',dose:'1 片',state:'已服',planType:'服药',take:1};
  db.done['p3|'+s+'|08:00']={who:person,name:'旧暂停药',dose:'1 片',state:'已服',planType:'服药',take:1};
  db.done['p3|'+shift(s,1)+'|08:00']={who:person,name:'旧暂停药',dose:'1 片',state:'跳过',planType:'服药',take:1};
  db.done['p4|'+s+'|08:00']={who:person,name:'合并药',dose:'1 片',state:'已服',planType:'服药',take:1};
  commit();archive.run();
  return {s,notes:db.notes.map(n=>({period:n.period,memo:n.memo})),jobs:jobs.length};
 }''')
 med=next(n for n in result['notes'] if n['period']=='用药记录'+result['s'])
 memo=med['memo']
 assert result['jobs']==0,result['jobs']
 assert '暂停药：已服 0 次，漏服 24 次' in memo,memo
 assert '隔日药：已服 1 次，漏服 29 次' in memo,memo
 assert '旧暂停药：已服 1 次，漏服 1 次' in memo,memo
 assert '合并药：已服 1 次，漏服 11 次' in memo and memo.count('合并药：')==1,memo

 # 3. Old pending medication notes are converted locally without sending an AI request.
 result=ev('''()=>{
  db=fresh();person=db.people[0];const s=shift(today(),-60),e=shift(s,29);
  db.plans=[{id:'p1',who:person,type:'服药',name:'迁移药',times:'08:00',start:s,end:e,gap:1,dose:'1 片',take:1}];
  db.done={};db.done['p1|'+s+'|08:00']={who:person,name:'迁移药',dose:'1 片',state:'已服',planType:'服药',take:1};
  db.notes=[{id:'oldmed',who:person,type:'用药记录',name:'30 天用药汇总',value:'',date:e,start:s,period:'用药记录'+s,memo:'起始日期：'+s+'\\n旧格式',pendingAI:true,auto:true}];
  db.cycles=[];commit();archive.run();
  return {s,notes:db.notes,jobs:jobs.length};
 }''')
 assert len(result['notes'])==1 and result['jobs']==0,result
 old=result['notes'][0]
 assert old['auto'] and not old['pendingAI'] and '迁移药：已服 1 次，漏服 29 次' in old['memo'],old
 assert not errors,errors
 print('PASS plan summaries, pause ranges, legacy paused, grouping, local migration, member isolation')
 b.close()
