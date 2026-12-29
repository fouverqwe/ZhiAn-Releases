package cn.local.medbook;
import java.io.*;
import java.util.regex.*;
import java.util.zip.*;
import org.json.*;
public final class SheetWriter {
 static void write(InputStream template,OutputStream destination,String json)throws Exception{
  JSONObject values=new JSONObject(json);
  try(ZipInputStream in=new ZipInputStream(template);ZipOutputStream out=new ZipOutputStream(destination)){
   ZipEntry e;byte[] b=new byte[8192];int count=0;
   while((e=in.getNextEntry())!=null){
    out.putNextEntry(new ZipEntry(e.getName()));int n;
    if(e.getName().equals("xl/worksheets/sheet1.xml")){
     ByteArrayOutputStream bytes=new ByteArrayOutputStream();while((n=in.read(b))!=-1)bytes.write(b,0,n);
     String xml=bytes.toString("UTF-8");
     for(int i=2;i<=58;i++){
      String v=values.optString("B"+i,"");if(v.length()==0)continue;
      if(v.length()>512||v.matches("(?s).*\\p{Cntrl}.*"))throw new IOException();
      Matcher m=Pattern.compile("(<c r=\"B"+i+"\" s=\"[0-9]+\" )t=\"n\"></c>").matcher(xml);
      if(!m.find())throw new IOException();
      String safe=v.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;");
      xml=xml.substring(0,m.start())+m.group(1)+"t=\"inlineStr\"><is><t>"+safe+"</t></is></c>"+xml.substring(m.end());count++;
     }
     out.write(xml.getBytes("UTF-8"));
    }else while((n=in.read(b))!=-1)out.write(b,0,n);
    out.closeEntry();
   }
   if(count<3||count!=values.length())throw new IOException();
  }
 }
}
