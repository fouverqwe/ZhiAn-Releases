package cn.local.medbook;
import java.nio.file.*;
public class DayiCheck {
 static String read(String n)throws Exception{return new String(Files.readAllBytes(Paths.get("out",n+".html")),"UTF-8");}
 public static void main(String[] args)throws Exception{
  boolean live=args.length>0;
  for(String n:new String[]{"非布司他片","氯雷他定片","连花清瘟胶囊"}){
   String path=live?Dayi.search(n):Dayi.path(read(n+"搜索"),n);
   if(path.isEmpty())throw new AssertionError(n);
   String html=live?Dayi.get(path):read(n+"正文");
   String a=Dayi.field(html,n,"indication"),b=Dayi.field(html,n,"notice");
   System.out.println(n+" "+path+" "+a.length()+" / "+b.length());
   if(a.isEmpty()||b.isEmpty()||!Dayi.field(html,"复方"+n,"indication").isEmpty())throw new AssertionError(n);
   if(n.equals("非布司他片")&&!a.contains("不推荐用于无临床症状"))throw new AssertionError(a);
  }
 }
}
