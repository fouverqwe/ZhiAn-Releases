package cn.local.medbook;
import org.json.*;
import java.util.*;
import java.math.BigDecimal;
import java.text.SimpleDateFormat;

final class DoseSlot {
 String key="",name="选择计划",line="知安 · 服药",detail="点此设置",button="设置",problem="",time="";
 JSONObject plan,med;
 BigDecimal take=BigDecimal.ZERO;
 static long day(String s)throws Exception{SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd",Locale.US);f.setTimeZone(TimeZone.getTimeZone("UTC"));f.setLenient(false);return f.parse(s).getTime()/86400000L;}
 static boolean active(JSONObject p,String date){return p!=null&&"服药".equals(p.optString("type"))&&!p.optBoolean("paused")&&p.optString("start").compareTo(date)<=0&&(p.optString("end").isEmpty()||p.optString("end").compareTo(date)>=0);}
 static JSONObject find(JSONArray a,String id)throws Exception{if(id.isEmpty()||a==null)return null;for(int i=0;i<a.length();i++)if(id.equals(a.getJSONObject(i).optString("id")))return a.getJSONObject(i);return null;}
 DoseSlot(JSONObject db,String id,String date)throws Exception{
  plan=find(db.optJSONArray("plans"),id);
  if(!active(plan,date)){if(!id.isEmpty()){name="计划已失效";detail="点此重新选择";}return;}
  name=plan.getString("name");String who=plan.getString("who");line=who+" · 今日";detail=plan.optString("dose");button="查看";
  if((day(date)-day(plan.getString("start")))%Math.max(1,plan.optInt("gap",1))!=0){detail="今天无安排";return;}
  JSONObject done=db.getJSONObject("done");String[] times=plan.getString("times").split(",");Arrays.sort(times);int used=0;
  for(String t:times){String k=id+"|"+date+"|"+t;if(done.has(k)){if("已服".equals(done.getJSONObject(k).optString("state")))used++;}else if(key.isEmpty()){key=k;time=t;}}
  if(key.isEmpty()){detail=used==times.length?"今日已服完":"已服 "+used+" · 跳过 "+(times.length-used);button="完成";return;}
  line=time+" · "+who;button="打卡";
  String mid=plan.optString("med");med=find(db.optJSONArray("meds"),mid);
  if(!mid.isEmpty()&&med==null)problem="药品已移除";
  if(med!=null){
   String expiry=med.optString("expiry"),count=med.optString("count"),qty=plan.optString("take"),unit=med.optString("unit");
   if(!expiry.isEmpty()&&expiry.compareTo(date)<0)problem="药品已过期";
   else {
    if((qty.isEmpty()||qty.equals("0"))&&!count.isEmpty()){
     qty=detail.trim();if(!unit.isEmpty()&&qty.endsWith(unit))qty=qty.substring(0,qty.length()-unit.length()).trim();
    }
    if(!qty.isEmpty()&&!qty.equals("0")){
     if(!qty.matches("(?:[0-9]+(?:\\.[0-9]{1,6})?|\\.[0-9]{1,6})")||new BigDecimal(qty).signum()<=0)problem="请核对剂量";
     else {take=new BigDecimal(qty);if(count.isEmpty()||new BigDecimal(count).compareTo(take)<0)problem="库存不足";}
    }
   }
  }
  if(!problem.isEmpty()){button="查看";detail=problem;key="";}
 }
 String stamp(){return key+"\n"+plan+"\n"+(med==null?"":med.optString("unit")+"/"+med.optString("name"));}
 boolean mark(JSONObject db,String expected,long now)throws Exception{
  JSONObject done=db.getJSONObject("done");if(key.isEmpty()||!key.equals(expected)||done.has(key))return false;
  if(take.signum()>0)med.put("count",new BigDecimal(med.getString("count")).subtract(take).stripTrailingZeros().toPlainString());
  done.put(key,new JSONObject().put("who",plan.getString("who")).put("name",name).put("dose",plan.optString("dose")).put("med",plan.optString("med")).put("take",take.doubleValue()).put("state","已服").put("at",now));return true;
 }
}
