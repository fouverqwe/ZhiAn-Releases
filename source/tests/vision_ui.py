from pathlib import Path
import os,zipfile,re,xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for f in Path('assets/local').iterdir():
  assert f.read_bytes()==z.read(f.as_posix());z.extract(f.as_posix(),'out/test')
with zipfile.ZipFile('assets/local/labs.xlsx') as old,zipfile.ZipFile('out/document/filled.xlsx') as new:
 for n in old.namelist():
  if n!='xl/worksheets/sheet1.xml':assert old.read(n)==new.read(n);continue
  def cells(z):return {c.attrib['r']:ET.tostring(c) for c in ET.fromstring(z.read(n)).findall('.//{*}c')}
  a,b=cells(old),cells(new);assert {k for k in a if a[k]!=b[k]}=={'B12','B57','B58'} and b'&lt;6.100' in b['B12']
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':375,'height':812});p.set_default_timeout(2200);p.context.set_offline(True);errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('''window.cfg={ds:true,qw:false,service:'ds',prefer:true,fallback:true};window.calls=[];window.Phone={load:()=>localStorage.book||'',save:s=>{localStorage.book=s;return ''},alerts:()=>true,exact:()=>true,scan:(camera,t)=>window.token=t,freePage:()=>{},clearPages:()=>{},visionStatus:()=>JSON.stringify(cfg),configureAI:(s,k,a,f,r)=>{cfg.service=s;cfg[s]=!r;cfg.prefer=a;cfg.fallback=f;return ''},askAI:(t,s,k,page)=>calls.push({token:t,s,page}),stopAI:()=>{},fillSheet:(d,n)=>window.filled=[JSON.parse(d),n]}''')
 p.goto(Path('out/test/assets/local/index.html').resolve().as_uri());ev=p.evaluate
 ev('''db=fresh();db.people=['陈平','林晓'];person='林晓';db.notes=[['血糖','mmol/L','3.9','6.1'],['尿酸','μmol/L','208','428'],['尿葡萄糖','','','','正常'],['肌酐（酶法）','μmol/L','53','106'],['钾','mmol/L','3.5','5.3']].map(([name,unit,min,max,reference])=>({name,unit,min,max,reference,who:'林晓',id:uid(),type:metricType,value:reference||'4 '+unit,date:'2025-01-01'}));db.notes.push({...db.notes[0],id:uid(),who:'陈平',unit:'mg/dL',value:'100 mg/dL'});tab=4;commit()''')
 def tap(a):p.locator('[data-scan="'+a+'"]').first.click()
 def respond(report):ev('report=>receive("vision",JSON.stringify({...calls.at(-1),ok:!!report,report,error:report?"":"请求超时"}))',report);assert not errors,errors
 def page(idx):ev('id=>receive("scanPage",JSON.stringify({token:window.token,id,words:[]}))',idx)
 def item(name,value,unit,spec='血清',uncertain=False):return dict(name=name,value=value,unit=unit,specimen=spec,uncertain=uncertain)
 def field(n):return p.locator('[aria-label="'+n+'"]').input_value()
 p.click('.moreSettings');p.click('[data-a=aiSettings]');p.screenshot(path='out/settings17.png');p.select_option('#provider','qw');p.fill('#apiKey','sample-fixture-key');p.click('#testAI');assert ev('calls.length===1&&calls[0].s==="qw"&&!calls[0].page');respond({'test':1});p.select_option('#provider','ds');assert not p.input_value('#apiKey');p.click('#saveAI');assert 'sample-fixture' not in ev('localStorage.book')
 p.click('[data-a=back]');p.click('[data-a=scan]')
 tap('album')
 page('p1')
 page('p2')
 page('p3')
 ev('receive("scanEnd",window.token+"|")')
 assert ev('calls.length===1')
 tap('upload')
 assert ev('calls.length===2&&calls[1].page==="p1"&&calls[1].s==="ds"')
 a=dict(name='林晓',date='2026-04-18',time='08:25',items=[item('GLU','108↑','mg/dL'),item('UA','350','μmol/L'),item('K','8','mg/dL'),item('GLU','阴性','','尿液'),item('未知','11','')])
 respond(a)
 respond(dict(a,items=[item('UA','340','μmol/L'),item('CREA','<1.000','mg/dL')]))
 respond(dict(a,name='陈平',date='2026-05-19',items=[item('GLU','91.00','mg/dL')]))
 assert ev('calls.length===4&&db.notes.length===6')
 assert not field('钾') and not field('尿酸') and field('尿葡萄糖')=='阴性' and field('肌酐（酶法）')=='<88.4' and abs(float(field('血糖'))-5.995)<.01,p.inner_text('#sheet')
 p.get_by_text('未匹配 1 项',exact=True).click()
 assert '未知' in p.inner_text('#sheet')
 tap('export')
 assert ev('filled[1]==="2026-04-18-林晓-体检指标.xlsx"&&filled[0].B37==="阴性"&&filled[0].B15==="<88.4"&&!filled[0].B16')
 tap('save')
 assert ev('!sheet.hidden && db.notes.length===9 && db.notes[0].memo.includes("108 mg/dL")')
 assert field('血糖')=='91.00'
 tap('save')
 assert ev('sheet.hidden&&db.notes.length===10&&db.notes[0].who==="陈平"')
 p.click('[data-a=scan]')
 tap('album')
 page('p4')
 ev('receive("scanEnd",window.token+"|")')
 tap('upload')
 respond(None)
 assert '沿用本地' in p.inner_text('#sheet')
 tap('cancel')
 assert not errors,errors
 print('PASS provider settings, consent, multiple reports, grouping, urine/blood, conflicts, conversion, Excel, fallback')
 b.close()
