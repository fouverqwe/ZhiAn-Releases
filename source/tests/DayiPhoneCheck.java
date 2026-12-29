package cn.local.medbook;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
public class DayiPhoneCheck {
 public static void main(String[] args)throws Exception{
  String name="阿莫西林克拉维酸钾片",path=Dayi.search(name);
  if(!path.equals("/drug/1148087"))throw new AssertionError(path);
  String page=Dayi.get(path),spec=Dayi.field(page,name,"medicFormat"),a=Dayi.field(page,name,"indication"),b=Dayi.field(page,name,"notice");
  if(!spec.contains("0.375g")||a.isEmpty()||b.isEmpty())throw new AssertionError(spec);
  Files.write(Paths.get("out/dayi-phone-i.txt"),a.getBytes(StandardCharsets.UTF_8));
  Files.write(Paths.get("out/dayi-phone-c.txt"),b.getBytes(StandardCharsets.UTF_8));
  System.out.println(path+" indication="+a.length()+" notice="+b.length());
 }
}
