# Run the activity's actual result handler with in-memory Android document picker doubles.
from pathlib import Path
import subprocess,os,zipfile
root=Path('out/document');root.mkdir(parents=True,exist_ok=True)
s=Path('Main.java').read_text('utf8');handler=s[s.index('protected void onActivityResult'):s.index('void recognize(Bitmap')]
with zipfile.ZipFile('MedBook-local.apk') as apk:
 (root/'template.xlsx').write_bytes(apk.read('assets/local/labs.xlsx'))
script='''package cn.local.medbook;
import java.io.*;import java.nio.file.*;import java.util.Arrays;import java.util.concurrent.*;
class Base {protected void onActivityResult(int code,int result,Intent data){}}
class Intent {Uri getData(){return new Uri();}} class Uri{}
class BitmapFactory {static class Options{boolean inJustDecodeBounds;int inSampleSize,outHeight,outWidth;}
 static Object decodeStream(Object... args){throw new AssertionError("unexpected bitmap decode");}}
public class DocumentTest extends Base {
 DocumentTest reports=this;int routed;void result(int code,int status,Intent data){routed=code;}
 int RESULT_OK=-1;String output="",sheetData="";byte[] input;ByteArrayOutputStream sink=new ByteArrayOutputStream();
 DocumentTest getContentResolver(){return this;} DocumentTest getAssets(){return this;}
 InputStream open(String n)throws Exception{if(!n.equals("local/labs.xlsx"))throw new IOException();return Files.newInputStream(Paths.get("out/document/template.xlsx"));}
 InputStream openInputStream(Uri u){return new ByteArrayInputStream(input);}OutputStream openOutputStream(Uri u,String m){return sink;}
 void recognize(Object o,boolean b){throw new AssertionError();}
 BlockingQueue<String> events=new LinkedBlockingQueue<>();void event(String type,String data){events.add(type+":"+data);}
 String pick(int code)throws Exception{onActivityResult(code,-1,new Intent());String value=events.poll(5,TimeUnit.SECONDS);if(value==null)throw new AssertionError("no event");return value;}
 '''+handler+'''
 public static void main(String[] args)throws Exception{
 DocumentTest t=new DocumentTest();t.onActivityResult(7,-1,null);assert t.routed==7;t.onActivityResult(8,-1,new Intent());assert t.routed==8;String saved=t.pick(6);assert saved.contains("已保存")&&Arrays.equals(t.sink.toByteArray(),Files.readAllBytes(Paths.get("out/document/template.xlsx"))):saved;
 t.sink.reset();t.sheetData="{\\\"B12\\\":\\\"<6.100\\\",\\\"B57\\\":\\\"2026-09-08\\\",\\\"B58\\\":\\\"林晓\\\"}";assert t.pick(9).contains("核对结果");Files.write(Paths.get("out/document/filled.xlsx"),t.sink.toByteArray());
  t.input=new byte[12];assert t.pick(5).contains("Excel 读取失败");
 for(String f:new String[]{"lab-test","all-test"}){
 t.input=Files.readAllBytes(Paths.get("out/"+f+".xlsx"));String event=t.pick(5);assert event.startsWith("labs:")&&event.contains("xl/worksheets/sheet1.xml"):event;
 Files.write(Paths.get("out/document/"+f+".json"),event.substring(5).getBytes("UTF-8"));}
 System.out.println("PASS Android callback with mock content resolver: template, invalid input, XLSX 3 and 55 rows");}
}'''
p=root/'DocumentTest.java';p.write_text(script,encoding='utf8');cp=os.pathsep.join([str(root),'out/classes','out/json.jar'])
subprocess.run(['javac','-encoding','UTF-8','-cp',cp,'-d',root,p],check=True)
subprocess.run(['java','-ea','-cp',cp,'cn.local.medbook.DocumentTest'],check=True)
