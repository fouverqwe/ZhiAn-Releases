package cn.local.medbook;
import java.io.*;
import java.net.*;
import java.util.regex.*;
import java.text.Normalizer;
import javax.net.ssl.HttpsURLConnection;

final class Dayi {
 static final String ROOT="https://www.dayi.org.cn";
 static final Pattern LINK=Pattern.compile("<a\\b[^>]*\\bhref=\"(/drug/[0-9]+)\"[^>]*>(.*?)</a>",Pattern.DOTALL);
 static String key(String s){return Normalizer.normalize(s,Normalizer.Form.NFKC).replaceAll("[\\s　]","");}
 static String text(String html){return html.replaceAll("(?i)</p>|<br\\s*/?>","\n").replaceAll("<[^>]*>","").replace("&nbsp;"," ").replace("&lt;","<").replace("&gt;",">").replace("&amp;","&").replaceAll("[\\r\\n]+","\n").trim();}
 static String path(String html,String name){
  Matcher m=LINK.matcher(html);String path="";
  while(m.find())if(key(text(m.group(2))).equals(key(name))){
   if(!path.isEmpty()&&!path.equals(m.group(1)))return "";
   path=m.group(1);
  }
  return path;
 }
 static String field(String html,String name,String id){
  Matcher h=Pattern.compile("<h1\\b[^>]*>(.*?)</h1>",Pattern.DOTALL).matcher(html);
  if(!h.find()||!key(text(h.group(1))).equals(key(name)))return "";
  int i=html.indexOf(" id=\""+id+"\"",h.end());if(i<0)return "";
  int next=html.indexOf("class=\"field-container\"",i),start=html.indexOf("class=\"field-content\"",i);
  if(start<0||start-i>2000||(next>=0&&start>=next))return "";
  int a=html.indexOf('>',start),b=html.indexOf("</div>",a);if(a<0||b<=a||(next>=0&&b>=next))return "";
  String value=text(html.substring(a+1,b));if(value.length()<3)return "";
  if(value.length()>1650){int cut=value.lastIndexOf('。',1610);if(cut<0)return "";value=value.substring(0,cut+1)+"\n（部分摘录，详见来源）";}
  return value;
 }
 static String get(String path)throws IOException{
  HttpsURLConnection c=(HttpsURLConnection)new URL(ROOT+path).openConnection();
  try{
   // The mobile search shell does not include drug links in its HTML.
   c.setRequestProperty("User-Agent","Zhian/1.0 (Medicine lookup; zh-CN)");
   c.setInstanceFollowRedirects(false);c.setUseCaches(false);c.setConnectTimeout(4500);c.setReadTimeout(6500);c.setRequestProperty("Accept","text/html");
   if(c.getResponseCode()!=200)throw new IOException("dayi");
   try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
    byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1){if(out.size()+n>1500000)throw new IOException();out.write(buf,0,n);}return out.toString("UTF-8");
   }
  }finally{c.disconnect();}
 }
 static String search(String name)throws IOException{return path(get("/search?keyword="+URLEncoder.encode(key(name),"UTF-8")),name);}
}
