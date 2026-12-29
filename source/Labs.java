package cn.local.medbook;
import java.io.*;
import java.util.zip.*;
import org.json.JSONObject;
public final class Labs {
 static String unpack(InputStream input)throws Exception {
  JSONObject files=new JSONObject(); int total=0,count=0;
  try(ZipInputStream zip=new ZipInputStream(input)){
   ZipEntry entry;byte[] buf=new byte[8192];
   while((entry=zip.getNextEntry())!=null){
    if(++count>200)throw new IOException();
    String key=entry.getName();boolean keep=key.matches("xl/(workbook|sharedStrings|worksheets/sheet1|styles)\\.xml");
    ByteArrayOutputStream xml=new ByteArrayOutputStream();int n;
    while((n=zip.read(buf))!=-1){total+=n;if(total>8000000)throw new IOException();if(keep){xml.write(buf,0,n);if(xml.size()>800000)throw new IOException();}}
    if(keep)files.put(key,xml.toString("UTF-8"));
   }
  }
  if(!files.has("xl/worksheets/sheet1.xml"))throw new IOException();return files.toString();
 }
 public static void main(String[] args)throws Exception {System.out.write(unpack(new FileInputStream(args[0])).getBytes("UTF-8"));}
}
