from pathlib import Path
from playwright.sync_api import sync_playwright
import os,zipfile
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for f in Path('assets/local').iterdir():z.extract(f.as_posix(),'out/test')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':375,'height':812});p.set_default_timeout(2000);p.context.set_offline(True);errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('window.Phone={load:()=>"",save:()=>"",alerts:()=>true,exact:()=>true,permission:k=>window.grant=k,choose:i=>window.chosen=i,template:()=>window.downloaded=true}')
 p.goto(Path('out/test/assets/local/index.html').resolve().as_uri());ev=p.evaluate
 ev('db.people=["张明","林晓","陈平","小雨","小安","小宁"];person=db.people[0];navigate(4);render()')
 assert p.inner_text('.familyHeading small')=='张明 · 林晓 · 陈平 · 小雨 · 小安...'
 assert p.inner_text('main article:first-of-type small')=='按表尾检测人匹配已有成员。'
 assert not p.locator('#permission, [data-a=template], [data-a=aiSettings]').count()
 p.screenshot(path='out/settings18.png');p.click('.moreSettings');assert p.inner_text('#permission')=='通知和精确闹钟权限已开';assert ev('tab===9&&document.querySelector("nav .selected").dataset.id==="4"');p.screenshot(path='out/other18.png')
 for k in ['test','exact','notify']:
  p.click('[data-a='+k+']');assert ev('window.grant')==k
 p.click('[data-a=import]');assert ev('window.chosen===2');p.click('[data-a=template]');assert ev('downloaded');p.click('[data-a=back]');assert ev('tab===4')
 p.click('.moreSettings');ev('goBack()');assert ev('tab===4');p.click('[data-a=members]');assert '小宁' in p.inner_text('#sheet');ev('goBack()')
 ev('db.people.pop();render()');assert not p.inner_text('.familyHeading small').endswith('...')
 p.set_viewport_size({'width':320,'height':700});ev('db.large=true;db.people[0]="非常长的测试成员名称";render()');assert ev('document.body.scrollWidth<=320');p.click('.moreSettings');assert ev('document.body.scrollWidth<=320');ev('goBack();Phone.alerts=()=>false;tab=0;render()');p.click('#permission button');assert ev('tab===9');p.click('[data-a=back]');assert ev('tab===0');assert not errors,errors
 print('PASS settings layout, 5/6 people, back navigation, permission shortcut, backup and 320px large mode');b.close()
