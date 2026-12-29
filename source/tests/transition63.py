"""Sample the actual APK animation timeline and native status-bar requests."""
from pathlib import Path
from zipfile import ZipFile
import os,sys
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
out=Path('out/transition63');out.mkdir(exist_ok=True,parents=True)
with ZipFile('MedBook-local.apk') as apk:
 for n in apk.namelist():
  if n.startswith('assets/local/'):apk.extract(n,out)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},has_touch=True,is_mobile=True,offline=True);ev=p.evaluate
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('''window.tones=[];window.Phone={pageTone:x=>tones.push(x),load:()=>'',save:()=>'',exact:()=>true,alerts:()=>true};
 window.clips=[];const orig=Element.prototype.animate;Element.prototype.animate=function(k,o){const a=orig.call(this,k,o);if(window.freeze){clips.push(a);a.pause();a.currentTime=0}return a};''')
 p.goto((out/'assets/local/index.html').resolve().as_uri())
 ev('''db=fresh();person=db.people[0]='小林';kind='';tab=2;
 for(const [name,unit,min,max,data] of [['尿酸','μmol/L',208,428,[412,456,318,323,351,335,721]],['钾','mmol/L',3.5,5.3,[4.5,4.1,4.4,4,3.9,4.3,3.8,3.4]],['收缩压（高压）','mmHg',90,120,[108,105,116,109,113,109,116,117,111]]])data.forEach((v,i)=>db.notes.push({id:uid(),name,type:metricType,who:person,min:String(min),max:String(max),date:shift(today(),(i-data.length+1)*7),value:v+' '+unit}));commit();''')
 p.wait_for_timeout(240)
 start=ev('''window.freeze=true;const src=$('.trend');const bounds=src.getBoundingClientRect();src.click();window.flight=clips.find(a=>a.effect.target.matches('.trend'));[bounds.y,bounds.height,$('.detailPanel').getBoundingClientRect().top]''')
 def sample(t):return ev('''t=>{clips.forEach(a=>a.currentTime=t);const r=flight.effect.target.getBoundingClientRect(),bar=$('.pageBar'),meta=$('.detailMeta'),op=x=>+getComputedStyle(x).opacity;return [r.top,r.height,op(bar),op(meta),...Array.from(document.querySelectorAll('.metricRecord'),op)]}''',t)
 a=sample(100);c=sample(210);d=sample(370);e=sample(550);f=sample(590)
 print(start,a,c,d,e,f)
 assert start[0]>a[0]>start[2] and abs(a[1]-start[1])<.1 and abs(c[1]-start[1])<.1 and abs(c[0]-start[2])<.1
 assert abs(d[0]-c[0])<.1 and d[1]>c[1] and c[2]==c[3]==0 and .48<d[2]==d[3]<.52 and d[4]==0
 assert e[2]==e[3]==1 and e[4]>0==e[5] and f[4]>f[5]>0==f[6]
 assert ev('''clips.filter(a=>a.effect.target.matches('.metricRecord')).every((a,i)=>a.effect.getTiming().delay===530+i*40&&a.effect.getKeyframes()[0].transform==='translateY(26px)')''')
 def bar(selector):assert ev('''s=>{const el=$(s),line=getComputedStyle(el,'::after');return tones.at(-1)===1&&getComputedStyle(el).backgroundColor===getComputedStyle(el.parentElement).backgroundColor&&line.left==='14px'&&line.right==='14px'&&getComputedStyle(el).borderBottomWidth==='0px'}''',selector),ev('tones')
 bar('main .pageBar')
 if '--frames' in sys.argv:
  for t in range(0,961,20):
   sample(t)
   if t==460:ev('flight.onfinish()')
   p.screenshot(path=out/f'{t:04}.png')
 ev('window.freeze=false;main.dispatchEvent(new Event("pointerdown"))');assert ev('!$(".entering")&&getComputedStyle($(".detailPanel")).visibility==="visible"')
 ev('goBack()');p.wait_for_timeout(210);assert ev('tones.at(-1)===0')
 ev('''clips.length=0;window.freeze=true;document.querySelectorAll('.trend')[2].click();window.flight=clips.find(a=>a.effect.target.matches('.trend'))''')
 def pace(t):
  y,h=sample(t)[:2];opacity=ev('Number(getComputedStyle(main).opacity)');assert ev('getComputedStyle(flight.effect.target).opacity==="1"&&getComputedStyle(main).transform==="none"');return y,h,1-opacity
 lift=[pace(t) for t in range(0,211,42)];stretch=[pace(t) for t in range(210,451,48)]
 print('third card (top, height, surrounding opacity)',lift,stretch)
 for values in ([r[0] for r in lift],[r[1] for r in stretch]):
  distances=[abs(x-y) for x,y in zip(values,values[1:])];assert all(x>y>0 for x,y in zip(distances,distances[1:])),distances
 assert all(x[2]>y[2] for x,y in zip(lift,lift[1:])) and lift[-1][2]==0
 assert max(r[0] for r in stretch)-min(r[0] for r in stretch)<.1
 error=ev('''()=>{const sel='.graph line,.graph circle,.graph text,.graph polyline',dest=$('.detailPanel').querySelectorAll(sel);const mid=e=>{if(e.tagName==='text')return new DOMPoint(0,+e.getAttribute('y')).matrixTransform(e.getScreenCTM()).y;const r=e.getBoundingClientRect();return r.top+r.height/2};return Array.from(flight.effect.target.querySelectorAll(sel),(e,i)=>[e.tagName,mid(e)-mid(dest[i])])}''');print('Final plot handoff error',error);assert all(abs(y)<0.2 for tag,y in error)
 if '--third' in sys.argv:
  for t in range(0,981,20):
   sample(t)
   if t==460:ev('flight.onfinish()')
   p.screenshot(path=out/f'third{t:04}.png')
 ev('window.freeze=false;goBack()');p.wait_for_timeout(220);assert ev('tab===2&&tones.at(-1)===0&&!$(".entering")')
 ev('$(".archiveTools button").click()');bar('main .pageBar');ev('$(".barPlus").click()');p.wait_for_timeout(210);bar('#sheet .pageBar');ev('goBack()');p.wait_for_timeout(200);assert ev('tones.at(-1)===1');ev('goBack()');p.wait_for_timeout(210)
 ev('navigate(9);render()');bar('main .pageBar');ev('goBack()');p.wait_for_timeout(210);assert ev('tones.at(-1)===0');assert not errors,errors
 print('PASS fixed upper edge, synced opacity, 40ms stagger, interruption, inset divider and status bar requests');b.close()
