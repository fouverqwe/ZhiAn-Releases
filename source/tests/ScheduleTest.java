package cn.local.medbook;
import org.json.*;
import java.text.*;
import java.util.*;
public class ScheduleTest {
 static SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd HH:mm",Locale.US);
 static void expect(JSONObject db,String now,String want,String msg)throws Exception {
  JSONObject result=Alarm.next(db,f.parse(now).getTime());String got=result.getLong("at")==Long.MAX_VALUE?"none":f.format(new Date(result.getLong("at")));
  if(!got.equals(want)||!result.getString("msg").contains(msg))throw new AssertionError(result+" wanted "+want);
 }
 public static void main(String[] args)throws Exception {
  for(String zone:new String[]{"Asia/Shanghai","America/New_York"}){
   TimeZone.setDefault(TimeZone.getTimeZone(zone));f.setTimeZone(TimeZone.getDefault());
   JSONObject plan=new JSONObject().put("name","A").put("id","a").put("who","test").put("times","08:00,20:00").put("start","2026-03-07").put("gap",2);
   JSONObject db=new JSONObject().put("plans",new JSONArray().put(plan)).put("done",new JSONObject());
   expect(db,"2026-03-06 10:00","2026-03-07 08:00","A");
   expect(db,"2026-03-07 08:00","2026-03-07 20:00","A");
   db.getJSONObject("done").put("a|2026-03-07|20:00",true);
   expect(db,"2026-03-07 08:01","2026-03-09 08:00","A");
   expect(db,"2026-03-08 21:00","2026-03-09 08:00","A");
   plan.put("end","2026-03-09");expect(db,"2026-03-09 20:01","none","");
   plan.put("paused",true);expect(db,"2026-03-07 07:00","none","");
   plan.put("paused",false);db.getJSONArray("plans").put(new JSONObject(plan.toString()).put("name","B").put("id","b"));
   expect(db,"2026-03-07 07:59","2026-03-07 08:00","A \ntest · B");
   plan.put("type","饮水");db.getJSONArray("plans").remove(1);
   expect(db,"2026-03-07 07:59","none","");
   System.out.println("PASS "+zone+" 8 cases");
  }
 }
}
