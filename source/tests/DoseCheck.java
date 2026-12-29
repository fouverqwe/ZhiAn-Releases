package cn.local.medbook;
import org.json.*;
public class DoseCheck {
 public static void main(String[] args)throws Exception{
  String d="2026-12-20";
  JSONObject med=new JSONObject().put("id","m").put("unit","片").put("count","1.25");
  JSONObject p=new JSONObject().put("who","家人").put("name","示例计划").put("dose","0.5 片").put("id","p").put("med","m").put("start",d).put("times","08:00,20:00").put("type","服药").put("gap",2);
  JSONObject db=new JSONObject().put("meds",new JSONArray().put(med)).put("plans",new JSONArray().put(p)).put("done",new JSONObject());
  DoseSlot a=new DoseSlot(db,"p",d);assert a.key.equals("p|2026-12-20|08:00");assert a.mark(db,a.key,123);assert !a.mark(db,a.key,124);assert med.getString("count").equals("0.75");assert db.getJSONObject("done").getJSONObject(a.key).getString("who").equals("家人");
  DoseSlot b=new DoseSlot(db,"p",d);assert b.time.equals("20:00");assert !b.mark(db,a.key,125);assert b.mark(db,b.key,126);assert med.getString("count").equals("0.25");assert new DoseSlot(db,"p",d).button.equals("完成");
  assert new DoseSlot(db,"p","2026-12-21").detail.equals("今天无安排");assert new DoseSlot(db,"p","2026-12-22").problem.equals("库存不足");
  med.put("expiry","2026-12-19");assert new DoseSlot(db,"p","2026-12-22").problem.equals("药品已过期");
  med.put("expiry","").put("count","");assert new DoseSlot(db,"p","2026-12-22").take.signum()==0;
  p.put("paused",true);assert !DoseSlot.active(p,d);p.put("paused",false).put("end","2026-12-19");assert !DoseSlot.active(p,d);p.put("end","").put("type","复诊");assert !DoseSlot.active(p,d);p.put("type","服药").put("start","2026-12-22");assert !DoseSlot.active(p,d);
  p.put("start",d).put("med","");assert new DoseSlot(db,"p","2026-12-22").take.signum()==0;assert new DoseSlot(db,"gone",d).key.isEmpty();
  System.out.println("PASS dose widget: member, stock, double tap, times, expiry, insufficient, untracked, interval, paused, end, future, visit, deleted");
 }
}
