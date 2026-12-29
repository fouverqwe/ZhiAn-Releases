"""Exercise 0.59 interactions using real browser input, offline, with simulated Android storage."""
import os, sys, zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
out=Path('out/interactions59');out.mkdir(exist_ok=True,parents=True)
root=Path('.') if '--src' in sys.argv else out
if root==out:
 with zipfile.ZipFile('MedBook-local.apk') as apk:
  for name in apk.namelist():
   if name.startswith('assets/local/'):apk.extract(name,out)
seed='''db=fresh();person=db.people[0]='小林';db.people.push('家人');kind='';day=today();
for(const [name,unit,min,max,data] of [['尿酸','μmol/L',208,428,[412,456,318,323,351,335,721]],['钾','mmol/L',3.5,5.3,[4.5,4.1,4.4,4,3.9,4.3,3.8,3.4]],['收缩压（高压）','mmHg',90,120,[108,105,116,109,113,109,116,117,111]]])data.forEach((v,i)=>db.notes.push({id:uid(),name,type:metricType,who:person,min:String(min),max:String(max),date:shift(day,(i-data.length+1)*7),value:v+' '+unit}));
db.notes.push({...db.notes[0],id:uid(),who:'家人',value:'999 μmol/L'});
db.trash=Array.from({length:3},(_,i)=>({id:uid(),label:'测试记录 '+i,at:Date.now()-i*86400000}));
trail.length=0;tab=2;commit();main.scrollTop=0;'''
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},is_mobile=True,has_touch=True,offline=True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(3200);ev=p.evaluate
 p.add_init_script('''window.fail=false;window.saves=0;window.Phone={load:()=>localStorage.medbook||'',save:s=>{saves++;if(fail)return '写入失败';localStorage.medbook=s;return ''},exact:()=>true,alerts:()=>true};
 window.played=[];const animate=Element.prototype.animate;Element.prototype.animate=function(frames,o){const a=animate.call(this,frames,o);played.push({a,node:this.getAttribute('class')||''});return a};''')
 p.goto((root/'assets/local/index.html').resolve().as_uri());c=p.context.new_cdp_session(p)
 def snap(name):p.screenshot(path=out/(name+'.png'))
 def settle():p.wait_for_selector('.routeViewport:not(.entering):not(.returning)');p.wait_for_timeout(205)
 def gesture(y,dy,dx=0,mode='End',count=11):
  for i in range(count+1):
   c.send('Input.dispatchTouchEvent',{'type':'touchMove' if i else 'touchStart','touchPoints':[{'x':160+dx*i/count,'y':y+dy*i/count}]});p.wait_for_timeout(16)
  p.wait_for_timeout(90);c.send('Input.dispatchTouchEvent',{'type':'touch'+mode,'touchPoints':[]});p.wait_for_timeout(435)
 ev(seed);p.wait_for_timeout(150);snap('archive')
 assert ev('$(".trendLink").textContent===""&&$(".trendLink").ariaLabel.includes("尿酸")')
 assert ev('["rgba(0, 0, 0, 0)","transparent"].includes(getComputedStyle($(".trend")).webkitTapHighlightColor)&&["rgba(0, 0, 0, 0)","transparent"].includes(getComputedStyle($(".trend .latest")).webkitTapHighlightColor)')
 # Release on the body of the card, not just the diagonal arrow.
 ev('played.length=0');p.mouse.move(100,263);p.mouse.down();assert ev('$(".trend.pressed .tapWave")&&Math.abs(new DOMMatrix(getComputedStyle($(".trend")).transform).a-.99)<.001');p.mouse.up()
 assert ev('tab===8&&!played.some(x=>x.a.effect.getTiming().duration===155)');p.wait_for_selector('.detailScreen .metricRecord');settle()
 assert ev('''tab===8&&played.some(x=>x.a.effect.getTiming().duration===450&&x.node.includes('trend'))&&$('.pageBar h1').textContent==='尿酸'&&$('.detailGraph').offsetHeight>168&&$('.detailGraph').querySelectorAll('circle').length===7&&$('.detailMeta').textContent.includes('7 次记录')&&!main.innerText.includes('999')'''),errors
 snap('expanded');bars=ev('$(".pageBar").offsetHeight');ev('main.scrollTop=70');p.wait_for_timeout(50);assert ev('0<trendUI.snapshot().amount&&trendUI.snapshot().amount<1');ev('main.scrollTop=0');p.wait_for_timeout(260)
 gesture(606,-250);assert ev('trendUI.snapshot().folded&&$(".detailGraph").offsetHeight===0'),ev('trendUI.snapshot()');ev('main.scrollTop=0');snap('collapsed')
 gesture(206,24);assert ev('trendUI.snapshot().folded');gesture(213,90,mode='Cancel');assert ev('trendUI.snapshot().folded');gesture(213,110);assert ev('!trendUI.snapshot().folded&&$(".detailGraph").offsetHeight>100')
 p.tap('.panelResult');p.wait_for_timeout(330);assert ev('trendUI.snapshot().folded');p.locator('.recordMore').first.tap();assert p.is_visible('.recordOptions');ev('goBack()');assert ev('tab===8&&$(".recordOptions").hidden');p.tap('.barPlus');p.wait_for_timeout(215);assert p.input_value('[name=name]')=='尿酸' and p.input_value('[name=unit]')=='μmol/L';ev('goBack()');settle();assert ev('trendUI.snapshot().folded');p.tap('.barBack');settle();assert ev('tab===2')
 print('PASS press, immediate release, graph lift, full-card tap, pull, cancel, close menu, member and preset')
 ev('''db.notes=db.notes.filter(n=>n.name==='尿酸');for(let i=0;i<28;i++)db.notes.push({...db.notes[0],id:uid(),date:shift(day,-60-i)});db.notes.unshift({...db.notes[0],id:uid(),value:'5.2 mg/dL',min:'',max:''});render()''');ev('$(".trend.high .series").scrollLeft=-105');p.locator('.trend.high').first.tap();p.wait_for_selector('.detailScreen');settle()
 assert ev('''$('.detailPanel .latest em').textContent==='μmol/L'&&$('.detailPanel .series').scrollLeft===-105&&document.querySelectorAll('.metricRecord').length===36&&document.querySelectorAll('.detailGraph circle').length===35''')
 ev('main.scrollTop=660');p.wait_for_timeout(250);assert ev('trendUI.snapshot().folded&&main.scrollTop>250&&$(".trendDock").getBoundingClientRect().top')==bars
 ev('main.scrollTop=115');p.wait_for_timeout(80);gesture(230,340);assert ev('!trendUI.snapshot().folded'),ev('trendUI.snapshot()');ev('goBack()');settle();assert ev('$(".trend.high .series").scrollLeft===-105')
 ev('db.notes=[db.notes[0]];render()');p.tap('.trendLink');p.wait_for_selector('.detailScreen');settle();gesture(400,-200);assert ev('trendUI.snapshot().folded&&$(".detailGraph").offsetHeight===0');gesture(200,90);assert ev('!trendUI.snapshot().folded');ev('goBack()');settle()
 print('PASS unit separation, multi-unit history, single-record fold, continuous pull, sticky summary and chart restoration')
 ev(seed+'navigate(4);render();navigate(9);render()');settle();snap('settings');assert ev('''!$('header').offsetHeight&&!$('nav').offsetHeight&&$('#trashOpen small').textContent==='3 条'&&document.querySelectorAll('.permissionLinks button').length===3&&$('.amsCard').offsetTop<$('#trashOpen').offsetTop&&$('#trashOpen').offsetTop<$('.startupRow').offsetTop''')
 ev('fail=true');p.locator('.amsSwitch').first.tap();assert ev('automation.config().meds&&$(".amsSwitch").checked');ev('fail=false');p.emulate_media(reduced_motion='reduce')
 for w in (320,360,375,393,430,720):
  p.set_viewport_size({'width':w,'height':720});ev('db.large=innerWidth<=360;render()');assert ev('main.scrollWidth===main.clientWidth&&Array.from(document.querySelectorAll(".prefs button")).every(b=>b.offsetHeight>=44&&b.scrollWidth<=b.offsetWidth+1)'),w
  ev('tab=2;render();played.length=0;$(".trendLink").click()');assert ev('tab===8&&!played.length&&main.scrollWidth===main.clientWidth&&$(".barPlus").offsetWidth>=44');ev('$(".panelResult").click()');assert ev('trendUI.snapshot().folded');ev('tab=9;render()')
 print('PASS settings order, trash count, four switches, failed setting save, six sizes and reduced motion')
 p.set_viewport_size({'width':393,'height':843});p.emulate_media(reduced_motion='no-preference');ev('''db=fresh();person=db.people[0];tab=0;day=today();db.meds=[{id:'med1',name:'维生素 C 片',unit:'片',count:'12',low:'1'}];db.plans=[{id:'dose1',med:'med1',name:'维生素 C 片',who:person,type:'服药',dose:'1 片',take:'1',times:'08:00,19:30',start:day,gap:1},{id:'visit',name:'门诊复查',who:person,type:'复诊',dose:'',times:'15:00',start:day,gap:1}];commit();main.scrollTop=0;fail=true;saves=0;played.length=0''');p.wait_for_timeout(200)
 p.locator('.takeDose').first.tap();assert ev('!$(".doseStamp")&&!$(".progressStep")&&db.meds[0].count==="12"&&!Object.keys(db.done).length&&$("#toast").textContent.includes("写入失败")&&saves===1')
 ev('fail=false;db.meds[0].count="0";render()');p.locator('.takeDose').first.tap();assert ev('saves===1&&!$(".doseStamp")&&$("#toast").textContent.includes("库存不足")')
 ev('db.meds[0].count="12";render();window.key=slots(day)[0].key');p.locator('.takeDose').first.tap();ev('mark(key,false)');assert ev('saves===2&&$(".doseStamp")&&$(".progressStep")&&db.meds[0].count==="11"&&$("progress").value===1');p.wait_for_timeout(265);snap('check');p.wait_for_timeout(480);assert ev('!$(".doseStamp")&&!$(".progressStep")&&JSON.parse(localStorage.medbook).done[key].state==="已服"');snap('done')
 p.locator('[data-a=check]').first.tap();assert ev('!$(".doseStamp")');p.tap('[data-a=skip]');assert ev('!$(".doseStamp")&&db.meds[0].count==="11"');p.emulate_media(reduced_motion='reduce');ev('delete db.done[key];render()');p.tap('.takeDose');assert ev('!$(".doseStamp")&&db.done[key].state==="已服"');assert not errors,errors
 print('PASS check-in animation after save only, stock checks, exactly once, cleanup, skip, non-drug, reduced motion');b.close()
