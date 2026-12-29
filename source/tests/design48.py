from pathlib import Path
import os,sys,zipfile
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1]);old='--before' in sys.argv
folder=Path('out/design47' if old else 'out/design48');folder.mkdir(exist_ok=True)
with zipfile.ZipFile('MedBook-v47beta.apk' if old else 'MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,folder)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':873},has_touch=True,offline=True);ev=p.evaluate;p.set_default_timeout(3000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('''window.Phone={load:()=>'',save:()=>'',alerts:()=>true,exact:()=>true}''');p.goto((folder/'assets/local/index.html').resolve().as_uri())
 ev('''db=fresh();db.meds=['氯雷他定片','维生素 C 片','生理性海水鼻腔喷雾剂','蒙脱石散','布洛芬缓释胶囊','碳酸钙 D3 片','创可贴','碘伏','风油精','红霉素软膏'].map((name,i)=>({id:'m'+i,box:'家庭药箱',name,category:['鼻炎过敏药','保健品','鼻炎过敏药','肠胃药','止疼退烧药'][i]||'其他',count:String(12+i),low:'2',unit:['片','片','瓶','袋','粒','片','片','瓶','瓶','支'][i],expiry:shift(day,130+i*22)}));storageUI.initialize();db.plans=db.meds.slice(0,2).map((m,i)=>({id:'p'+i,name:m.name,med:m.id,dose:'1 片',take:'1',type:'服药',who:person,times:i?'19:30':'08:00',start:shift(day,-4),gap:1}));db.done[slots(day)[0].key]={name:db.meds[0].name,who:person,med:'m0',take:1,state:'已服',at:Date.now()};for(const [i,name] of ['空腹血糖','血压高压','血压低压','静息心率','体重'].entries())for(let j=0;j<6;j++)db.notes.push({id:uid(),name,type:metricType,who:person,date:shift(today(),j-5),value:String([5,110,70,65,60][i]+[1,0,2,1,3,2][j])+' '+['mmol/L','mmHg','mmHg','次/分','kg'][i]});render();window.counts=[0,0];const original=notes;notes=(...args)=>{counts[0]++;return original(...args)};new MutationObserver(r=>counts[1]+=r.length).observe($('nav'),{childList:true})''')
 def snap(name):p.screenshot(path=folder/(name+'.png'))
 snap('today');p.tap('[data-id=plans]');snap('menu');p.tap('[data-plan=daily]');snap('form');ev('goBack()')
 for i,name in [(1,'stock'),(2,'archive'),(4,'settings')]:
  p.tap(f'nav [data-id="{i}"]');snap(name)
 print('notes builds and nav child replacements',ev('counts'));print('nav repeated',ev('counts=[0,0];for(let i=0;i<10;i++)$(\'nav .selected\').click();counts[0]'),ev('counts[1]'))
 if not old:
  def drag(dx,dy):
   c=p.context.new_cdp_session(p);r=p.locator('.grip:visible').last.bounding_box()
   if dy is None:dy=873-r['y']-42
   for i in range(7):c.send('Input.dispatchTouchEvent',{'type':'touchStart' if i==0 else 'touchMove','touchPoints':[{'x':r['x']+r['width']/2+dx*i/6,'y':r['y']+12+dy*i/6}]});p.wait_for_timeout(22)
   c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach();p.wait_for_timeout(600)
  p.tap('nav [data-id="0"]');p.tap('[data-id=plans]');drag(70,10);assert p.is_visible('.planPopup');drag(0,123);assert p.is_visible('.planPopup');drag(0,None);assert not p.is_visible('#sheet')
  p.tap('[data-id=plans]');p.tap('[data-plan=daily]');p.fill('[name=name]','示例');p.tap('.medOpen');drag(0,119);assert p.is_visible('#medDrawer');drag(0,None);assert not p.locator('#medDrawer').count() and p.input_value('[name=name]')=='示例';ev('goBack()')
  p.tap('nav [data-id="1"]');ev('$("#results").scrollTop=250');p.tap('nav [data-id="2"]');ev('goBack()');assert ev('$("#results").scrollTop===250')
  p.tap('nav [data-id="0"]');p.tap('[data-a=check]');assert ev('db.meds[1].count==="12"');p.locator('[data-a=undo]').last.tap();snap('undo');ev('goBack()');assert ev('db.meds[1].count==="12" && !$("#deleteLayer")')
  for w,h in [(320,700),(360,800),(393,873),(412,915)]:
   p.set_viewport_size({'width':w,'height':h});ev('db.large=innerWidth===320;render()')
   for i in [0,1,2,4]:
    p.tap(f'nav [data-id="{i}"]');assert ev('main.scrollWidth<=main.clientWidth+1 && document.body.scrollWidth<=innerWidth'),(w,i)
 assert not errors,errors;b.close()
