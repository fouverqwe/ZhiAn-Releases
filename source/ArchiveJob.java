package cn.local.medbook;

import android.app.job.*;
import android.content.*;
import android.os.*;
import org.json.*;
import java.util.*;

/** Independent of the Activity, WebView and exact medication alarms. */
public final class ArchiveJob extends JobService {
 private static final int PERIODIC=5701, CATCH_UP=5702;

 private static final Object SERIAL=new Object();
 static boolean schedule(Context context,boolean catchUp){
  try{
   JobScheduler scheduler=context.getSystemService(JobScheduler.class);
   ComponentName component=new ComponentName(context,ArchiveJob.class);
   if(scheduler.getPendingJob(PERIODIC)==null){
    JobInfo periodic=new JobInfo.Builder(PERIODIC,component).setPersisted(true).setPeriodic(6*3600000L).build();
    if(scheduler.schedule(periodic)!=JobScheduler.RESULT_SUCCESS)return false;
    catchUp=true;
   }
   if(catchUp&&scheduler.getPendingJob(CATCH_UP)==null){
    JobInfo once=new JobInfo.Builder(CATCH_UP,component).setMinimumLatency(3000).setOverrideDeadline(90000).build();
    return scheduler.schedule(once)==JobScheduler.RESULT_SUCCESS;
   }
   return true;
  }catch(RuntimeException e){return false;}
 }
 private final Map<Integer,Work> running=new HashMap<>();
 public boolean onStartJob(JobParameters params){
  Work work=new Work(params);running.put(params.getJobId(),work);new Thread(work,"ArchiveWorker").start();return true;
 }
 public boolean onStopJob(JobParameters params){
  Work work=running.remove(params.getJobId());if(work!=null){work.stopped=true;work.ai.cancel();}return true;
 }
 private final class Work extends ArchiveCycle implements Runnable {
  final JobParameters params;
  final Vision ai=new Vision(getSharedPreferences("vision17",0));
  final SharedPreferences prefs=Alarm.prefs(ArchiveJob.this);

  Work(JobParameters p){params=p;}
  String read(){return prefs.getString("data","");}
  boolean write(String base,JSONObject db)throws Exception{
   String updated=db.toString();if(updated==null||updated.length()>3900000)return false;
   synchronized(Alarm.class){
    if(stopped||!base.equals(read())||!prefs.edit().putString("data",updated).commit())return false;
   }
   Main.refreshArchive();return true;
  }
  String status(){return ai.status();}
  String summarize(String service,String prompt)throws Exception{return ai.summarize(service,prompt);}
  public void run(){
   try{synchronized(SERIAL){if(!stopped)perform();}}
   catch(Exception e){android.util.Log.w("ArchiveJob","Deferred until next check: "+e.getClass().getSimpleName());}
   finally{new Handler(Looper.getMainLooper()).post(()->{if(running.get(params.getJobId())==this){running.remove(params.getJobId());jobFinished(params,false);}});}
  }
 }
}
