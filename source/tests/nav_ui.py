from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
import os
os.chdir(Path(__file__).resolve().parents[1])
icons=['today','medicine','records','settings']
with ZipFile('MedBook-local.apk') as apk:
 for name in apk.namelist():
  if name.startswith('assets/local/'):apk.extract(name,'out/nav-test')
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='msedge');p=browser.new_page(viewport={'width':375,'height':812});p.context.set_offline(True);p.set_default_timeout(3000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('out/nav-test/assets/local/index.html').resolve().as_uri())
 for w in (375,320):
  p.set_viewport_size({'width':w,'height':812});p.evaluate('db.large='+str(w==320).lower()+';render()')
  for i in (0,1,2,3,0):
   p.locator('nav button').nth(i).click();p.evaluate('Promise.all([...document.querySelectorAll("nav img")].map(im=>im.decode()))')
   assert p.locator('nav button').all_inner_texts()==['今日','药箱','档案','设置']
   assert p.evaluate('''()=>[...document.querySelectorAll('nav img')].map(im=>im.getAttribute('src'))''')==[n+('_active' if j==i else '')+'.svg' for j,n in enumerate(icons)]
   assert p.evaluate('''()=>[...document.querySelectorAll('nav img')].every(im=>{const a=im.getBoundingClientRect(),b=im.closest('button').getBoundingClientRect();return im.naturalWidth===24 && a.width===24 && a.height===24 && Math.abs(a.left+a.width/2-b.left-b.width/2)<0.1 && getComputedStyle(im).filter==='none'})''')
   if w==375:p.locator('nav').screenshot(path='out/nav-'+icons[i]+'.png')
 assert not errors,errors;browser.close();print('PASS 4 tabs, 8 SVG states, centered 24px, standard and large type')
