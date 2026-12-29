from pathlib import Path
import os,zipfile
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,'out/keyboard-test')
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='msedge');p=browser.new_page(viewport={'width':375,'height':812},has_touch=True);p.context.set_offline(True);p.set_default_timeout(2500);ev=p.evaluate
 p.add_init_script('''window.modes=[];window.dismissals=0;window.hits=0;document.addEventListener('focusin',e=>{if(e.target.id==='search')hits++});window.Phone={load:()=>'',alerts:()=>true,exact:()=>true,visionStatus:()=>JSON.stringify({service:'ds',ds:true}),drugAI:()=>{},cabinetKeyboard:x=>modes.push(x),dismissSearchKeyboard:()=>dismissals++}''')
 p.goto(Path('out/keyboard-test/assets/local/index.html').resolve().as_uri());p.tap('nav [data-id="1"]');assert ev('modes.at(-1)===true')
 def bounds():return ev('''['header','#search','#categories','#results','nav','.addStock'].map(s=>{let r=$(s).getBoundingClientRect();return [r.top,r.height]})''')
 for i in range(2):
  p.tap('.aiRound');assert ev('hits===0&&document.activeElement.id!=="search"')
 for i in range(2):
  initial=bounds();p.tap('#search');assert ev('document.activeElement.id==="search"');p.set_viewport_size({'width':375,'height':436});p.wait_for_timeout(100);assert bounds()==initial,(initial,bounds());p.set_viewport_size({'width':375,'height':812});p.locator('#search:not(:focus)').wait_for(state='visible');p.tap('.aiRound');assert ev('document.activeElement.id!=="search"&&hits==='+str(i+1))
 assert ev('dismissals===4');p.fill('#search','氯雷他');assert ev('releaseSearchFocus() && document.activeElement.id!=="search" && $("#search").value==="氯雷他"');p.tap('#search');assert ev('goBack() && tab===1 && document.activeElement.id!=="search" && dismissals===5');p.tap('.addStock');assert ev('modes.at(-1)===false');ev('goBack()');assert ev('modes.at(-1)===true');p.tap('.manageLink');assert ev('modes.at(-1)===false');ev('goBack()');p.tap('nav [data-id="4"]');assert ev('modes.at(-1)===false');print('PASS AI on/off without focus, manual focus, 812 to 436 stable geometry, sheet and tab restore');browser.close()
