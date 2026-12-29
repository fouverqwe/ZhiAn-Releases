package cn.local.medbook;
import org.json.*;

abstract class ArchiveCycle {
  private static final long RETENTION=30L*86400000L;
  volatile boolean stopped;
  abstract String read();
  abstract boolean write(String base,JSONObject db)throws Exception;
  abstract String status();
  abstract String summarize(String service,String prompt)throws Exception;
  boolean enabled(JSONObject db,JSONObject n){
   JSONObject settings=db.optJSONObject("automation");
   String key=n.optBoolean("merged")?"merge":"用药记录".equals(n.optString("type"))?"meds":"past";
   return n.optBoolean("pendingAI")&&n.has("period")&&(settings==null||settings.optBoolean(key,true));
  }
  void perform()throws Exception{
   String base=read();if(base.isEmpty()||stopped)return;
   JSONObject db=new JSONObject(base);JSONArray bin=db.optJSONArray("trash");boolean dirty=false;
   if(bin!=null)for(int i=bin.length()-1;i>=0;i--){JSONObject row=bin.optJSONObject(i);if(row==null||row.optLong("at")<=System.currentTimeMillis()-RETENTION){bin.remove(i);dirty=true;}}
   if(dirty){if(!write(base,db))return;base=db.toString();}
   if(Digests.run(db,new java.text.SimpleDateFormat("yyyy-MM-dd",java.util.Locale.US).format(new java.util.Date()))){
    if(!write(base,db))return;base=db.toString();
   }
   // The local records are committed before any optional network traffic.
   JSONObject config=new JSONObject(status());String service=config.optString("service");
   if(!("ds".equals(service)||"qw".equals(service))||!config.optBoolean(service))return;
   long until=(System.nanoTime()/1000000L)+210000;
   JSONArray notes=db.getJSONArray("notes");int remaining=8;
   for(int i=0;i<notes.length()&&!stopped&&remaining>0&&(System.nanoTime()/1000000L)<until;i++){
    JSONObject note=notes.getJSONObject(i);if(!enabled(db,note))continue;
    String prompt=Digests.prompt(db,note);if(prompt==null||prompt.isEmpty()||prompt.length()>90000)continue;
    String snapshot=read();if(stopped||!snapshot.equals(base))return;
    remaining--;String summary=summarize(service,prompt);
    if(stopped||summary.isEmpty())return;
    // Re-check owner, switch, snapshot and source after the model returns.
    String current=read();JSONObject latest=new JSONObject(current);JSONArray list=latest.getJSONArray("notes");
    for(int j=0;j<list.length();j++){
     JSONObject target=list.getJSONObject(j);
     if(note.getString("id").equals(target.optString("id"))&&note.toString().equals(target.toString())&&enabled(latest,target)&&prompt.equals(Digests.prompt(latest,target))){
      if(Digests.finish(target,summary)){if(!write(current,latest))return;base=latest.toString();}
      break;
     }
    }
    // The compare-and-swap in write() already protects against concurrent edits.
    // Re-read fresh state on the next pass so multiple pending notes can finish.
    base=current;db=latest;notes=list;
   }
  }
}
