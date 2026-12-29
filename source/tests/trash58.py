"""Mobile trash regression, including scroll, dependency ordering, conflicts and recovery."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,zipfile
os.chdir(Path(__file__).resolve().parents[1])
d=Path('out/trash58'); d.mkdir(parents=True,exist_ok=True)
root=Path('.') if '--src' in sys.argv else d
if root==d:
 with zipfile.ZipFile('MedBook-local.apk') as z:
  for n in z.namelist():
   if n.startswith('assets/local/'): z.extract(n,d)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 p=b.new_page(viewport={'width':393,'height':843},has_touch=True,is_mobile=True,offline=True)
 p.set_default_timeout(4000);ev=p.evaluate;errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('''window.fail=false;window.writes=0;window.Phone={load:()=>localStorage.medbook||'',save:s=>{writes++;if(fail)return '模拟写入失败';localStorage.medbook=s;return ''},alerts:()=>true,exact:()=>true,stopAI:()=>{},openStartup:()=>{},clearPages:()=>{}}''')
 p.goto((root/'assets/local/index.html').resolve().as_uri())
 def settle():
  ev('Promise.allSettled(document.getAnimations().map(a=>a.finished))');p.wait_for_timeout(50)
 def snap(name):p.screenshot(path=d/(name+'.png'))
 def reset(fixture):
  ev('''closeForm();db=fresh();person=db.people[0];storageUI.initialize();trail.length=0;tab=9;
  window.note=(id,who=person)=>({id,who,name:'血糖',type:metricType,date:today(),value:'5.1 mmol/L'});
  window.row=(id,data,i=0)=>({id,at:Date.now()-i*86400000,label:'指标记录 · 血糖',...data});'''+fixture+''';validate(db);commit(true);render();$('#toast').hidden=true;writes=0''');settle();p.tap('#trashOpen');settle()
  ev('''()=>{window.formNode=$('#trashList');window.openedAgain=0;
   if(!sheet.origAnimate){sheet.origAnimate=sheet.animate.bind(sheet);sheet.animate=(...args)=>{openedAgain++;return sheet.origAnimate(...args)}}}''')
 def all_rows():p.tap('#trashMode');p.tap('#trashAll')
 def finish(purge=False):p.tap('#deleteLayer '+('.erase' if purge else '.restoreCheck'));settle()
 def same():assert ev('formNode.isConnected&&formNode===$("#trashList")&&!sheet.hidden&&!openedAgain'),(ev('openedAgain'),errors)
 many='''db.trash=Array.from({length:21},(_,i)=>row('r'+i,{notes:[note('n'+i)],label:'指标记录 · '+['血糖','血钙','高密度脂蛋白胆固醇','血红蛋白'][i%4]},i));'''
 reset(many);snap('single');ev('sheet.scrollTop=480');settle()
 # Tap and confirm in the middle of the scroller. Inspect the actual Web Animation start and end.
 for i,op,confirm in [(5,'restore','restoreCheck'),(7,'purge','erase')]:
  sel=f'[data-bin-id=r{i}]';nextsel=f'[data-bin-id=r{i+1}]'
  ev('s=>{window.below=$(s);window.y=below.getBoundingClientRect().top}',nextsel)
  expected=ev('s=>$(s).getBoundingClientRect().top',sel)
  p.tap(sel+' [data-'+op+']');ev('''s=>{document.querySelector(s).click();const a=below.getAnimations().find(a=>a.effect.getKeyframes()[0].transform);if(a){a.pause();a.currentTime=0}}''','#deleteLayer .'+confirm)
  assert ev('below.isConnected&&Math.abs(below.getBoundingClientRect().top-y)<1&&below.getAnimations().length>0&&sheet.scrollTop===480'),(op,errors)
  ev('below.getAnimations().forEach(a=>a.finish())');settle();same()
  assert abs(ev('below.getBoundingClientRect().top')-expected)<1
 assert ev('writes===2&&db.trash.length===19&&db.notes.length===1&&db.notes[0].id==="n5"');print('PASS single restore/delete, scrollTop 480, surviving row identity and animation')
 # Selection toggles, Android back, cancel, partial selection, stable bottom toolbar and last row.
 p.tap('#trashMode');assert p.is_disabled('#trashPurge') and p.is_disabled('#trashRestore')
 p.tap('[data-bin-id=r6] .binPick');p.tap('[data-bin-id=r8] .binPick');assert p.inner_text('#trashList h2')=='已选 2 项'
 p.tap('#trashAll');assert p.locator('.picked').count()==19 and p.inner_text('#trashAll')=='取消全选';p.tap('#trashAll');assert p.is_disabled('#trashPurge')
 ev('goBack()');same();assert p.is_hidden('#trashAll')
 ev('sheet.scrollTop=0');p.tap('#trashMode');p.tap('[data-bin-id=r1] .binPick');p.tap('[data-bin-id=r3] .binPick');settle();snap('select')
 p.tap('#trashPurge');assert '2 项' in p.inner_text('#deleteTitle') and '永久删除' in p.inner_text('#deleteNote');ev('goBack()');assert p.locator('.picked').count()==2 and ev('writes===2')
 p.tap('#trashRestore');snap('restore-confirm');finish();same();assert ev('writes===3&&db.notes.length===3&&db.trash.length===17&&!$(".choosing")')
 p.set_viewport_size({'width':320,'height':640});ev('db.large=true;render();sheet.scrollTop=sheet.scrollHeight');all_rows();settle();ev('sheet.scrollTop=sheet.scrollHeight');settle();snap('all-bottom')
 assert ev('''sheet.scrollWidth<=innerWidth&&$('.binCard:last-child').getBoundingClientRect().bottom<=$('.binBar').getBoundingClientRect().top&&Math.abs($('.binBar').getBoundingClientRect().bottom-innerHeight)<1&&[...document.querySelectorAll('.binBar button')].every(n=>n.scrollWidth<=n.clientWidth)''')
 p.tap('#trashPurge');finish(True);same();assert ev('writes===4&&!db.trash.length&&db.notes.length===3&&$("#trashMode").hidden&&$(".binBar").hidden&&$("#trashList .empty").offsetHeight>0');print('PASS select, all, clear, cancel, back, 320px large type, bottom, one save per batch, empty state')
 p.set_viewport_size({'width':393,'height':843})
 # Deliberately scramble the trash entries. A member has its own plan, pins, goal and notes.
 reset('''const plan={id:'p1',name:'示例药',type:'服药',med:'m1',who:'长辈',dose:'1 片',take:'1',times:'08:00',start:today(),gap:1};
 db.trash=[row('n',{ownerDeleted:'u',notes:[note('n1','长辈')]}),row('p',{ownerDeleted:'u',plans:[{...plan,id:'p2',times:'20:00'}]}),
 row('u',{member:'长辈',plans:[plan],goal:1500,pins:[{who:'长辈',key:'血糖'}],cycles:[{who:'长辈',created:[]}],notes:[note('n2','长辈')]}),
 row('m',{meds:[{id:'m1',name:'示例药',box:'客厅',count:'8',low:'1',unit:'片',category:'常备'}]}),
 row('c',{location:'客厅',category:'常备',index:0,ids:[]}),row('b',{box:{name:'客厅',categories:[]}})];''')
 all_rows();p.tap('#trashRestore');finish();same()
 assert ev('''writes===1&&db.notes.length===2&&db.plans.length===2&&db.meds[0].category==='常备'&&db.boxes.at(-1).categories[0]==='常备'&&db.people.includes('长辈')&&db.pins.length===1&&db.goals['长辈']===1500&&!validate(db).trash.length'''),(errors,ev('db'))
 p.reload();assert ev('db.notes.length===2&&db.plans.length===2&&!db.trash.length');print('PASS out-of-order member, box, category, medicine, plan, pins, goals, archive and reload')
 reset('''db.meds=[{id:'m1',name:'示例药',count:'3',low:'0',unit:'片',box:'家庭药箱'}];
 const dose={name:'示例药',med:'m1',who:person,state:'已服',take:2,at:Date.now()};
 const markAt=h=>`p1|${today()}|${h}:00`;db.done[markAt('08')]={...dose,take:0,state:'跳过'};
 db.trash=[row('ok',{notes:[note('fresh')]}),row('duplicate',{member:person}),row('dose1',{undo:true,done:{[markAt('09')]:dose}},1),row('dose2',{undo:true,done:{[markAt('10')]:dose}},2),row('stamp',{undo:true,done:{[markAt('08')]:dose}}),row('orphan',{ownerDeleted:'lost',notes:[note('missing')]})];''')
 all_rows();p.tap('#trashRestore');assert '库存' in p.inner_text('#deleteNote');finish();same();snap('conflicts')
 assert ev('''writes===1&&db.trash.length===4&&document.querySelectorAll('.binError:not([hidden])').length===4&&db.meds[0].count==='1'&&db.notes.length===1&&Object.keys(db.done).length===2&&Object.values(db.done)[0].state==='跳过'&&db.people.length===1'''),(ev('db'),errors)
 assert all(t in p.inner_text('#trashList') for t in ('同名','核对库存','原家庭成员','新打卡'))
 print('PASS mixed restore, stock deducted exactly once, no overwritten check-in, inline error reasons')
 reset("db.trash=[row('old',{notes:[note('n1')]}),row('other',{notes:[note('n2')]})]")
 all_rows();p.tap('#trashRestore');ev('fail=true');finish();same();assert ev('db.trash.length===2&&!db.notes.length&&document.querySelectorAll(".picked").length===2&&$("#toast").textContent.includes("失败")')
 ev('fail=false');p.tap('#trashPurge');ev('''const update=JSON.parse(localStorage.medbook);update.trash.unshift(row('new',{notes:[note('n3')]}));localStorage.medbook=JSON.stringify(update);syncWidget()''');finish(True);same()
 assert ev('db.trash.length===1&&db.trash[0].id==="new"&&document.querySelectorAll(".binCard").length===1&&writes===2');print('PASS failed writes roll back, fresh background item excluded from pending confirmation')
 # Restoring original half-year notes must not erase a more recent manual revision.
 reset('''db.notes=[{id:'mrg',who:person,name:'两年过往病史汇总',type:'过往病史',date:today(),period:'两年整合2024-01-01',merged:true,auto:true,memo:'整合内容'}];
 db.trash=[row('orig',{mergedId:'mrg',notes:[{...note('src'),name:'过往病史汇总',type:'过往病史',memo:'原病史'}]}),row('safe',{notes:[note('other')]})]''')
 ev('goBack()');settle();ev('form("notes","mrg")');p.fill('#sheet [name=memo]','补充就诊信息');p.tap('#sheet [type=submit]');settle();p.tap('#trashOpen');settle();all_rows();p.tap('#trashRestore');finish()
 assert ev('''db.notes.length===2&&db.notes.some(n=>n.id==='mrg'&&n.memo==='补充就诊信息')&&db.trash.length===1&&db.trash[0].id==='orig'&&$('.binError').textContent.includes('已修改')''')
 print('PASS batch recovery protects manually edited two-year history')
 p.emulate_media(reduced_motion='reduce');reset(many);all_rows();p.tap('#trashPurge');p.tap('.dismiss');p.tap('#trashMode');ev('$("[data-restore]").click();$(".restoreCheck").click()');same()
 assert ev('db.trash.length===20&&!sheet.getAnimations({subtree:true}).length');assert not errors,errors
 print('PASS reduced motion and keyboard/back behavior');b.close()
