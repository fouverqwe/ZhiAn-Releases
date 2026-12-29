import os,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,'out/widget-test')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':375,'height':812},has_touch=True);p.set_default_timeout(3000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('''window.Phone={load:()=>localStorage.medbook||'',save:s=>{localStorage.medbook=s;return ''},alerts:()=>true,exact:()=>true,visionStatus:()=>JSON.stringify({service:'ds',ds:false})}''')
 p.goto(Path('out/widget-test/assets/local/index.html').resolve().as_uri());ev=p.evaluate
 ev('''db=fresh();db.meds=[{id:'mm',name:'示例药品',box:'家庭药箱',category:'',count:'10',unit:'片',low:'1',expiry:''}];db.plans=[{id:'pp',name:'示例药品',who:db.people[0],start:today(),gap:1,times:'08:00,20:00',med:'mm',dose:'0.5 片',take:'0.5',type:'服药'}];localStorage.medbook=JSON.stringify(db)''');p.reload()
 def check(time,count):ev('''([time,count])=>{const d=JSON.parse(localStorage.medbook);d.done['pp|'+today()+'|'+time]={who:d.people[0],name:'示例药品',med:'mm',take:0.5,dose:'0.5 片',state:'已服',at:Date.now()};d.meds[0].count=count;localStorage.medbook=JSON.stringify(d);window.syncWidget()}''',[time,count])
 check('08:00','9.5');assert ev('Object.keys(db.done).length===1&&med("mm").count==="9.5"');p.tap('nav [data-id="1"]');p.tap('.stockDots');p.tap('.stockMenu [data-a=edit]');p.fill('[name=memo]','草稿');check('20:00','9');assert p.input_value('[name=memo]')=='草稿' and p.input_value('[name=count]')=='9';p.tap('form [type=submit]');p.reload();assert ev('Object.keys(db.done).length===2&&med("mm").count==="9"&&med("mm").memo==="草稿"');assert not errors,errors
 print('PASS resume sync, preserve draft, update count, save and reload')
 p=b.new_page(viewport={'width':394,'height':110},device_scale_factor=2)
 p.set_content('''<style>*{box-sizing:border-box}body{margin:0;background:#c2d4cf;display:flex;gap:14px;padding:16px;font:11px "Microsoft YaHei";color:#11655f}section{width:174px;height:78px;border-radius:20px;background:#f4faf7;display:flex;align-items:center;padding:4px 6px 4px 10px}div{flex:1}b{display:block;font-size:14px;color:#103f39;margin:2px 0}span{color:#506b63}strong{display:grid;place-items:center;background:#11655f;color:white;font-size:14px;width:44px;height:100%;border-radius:15px}section+section strong{background:#d8efe7;color:#11655f}</style><section><div>08:00 · 本人<b>早间服药</b><span>1 片</span></div><strong>打卡</strong></section><section><div>本人 · 今日<b>早间服药</b><span>今日已服完</span></div><strong>完成</strong></section>''');p.screenshot(path='out/widget36-preview.png');b.close()
