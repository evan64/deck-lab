import com.sun.net.httpserver.*;import java.io.*;import java.net.*;import java.nio.charset.StandardCharsets;import java.nio.file.*;import java.util.*;import java.util.concurrent.*;import java.util.concurrent.atomic.*;import java.util.stream.*;
/** The public match server: takes 2 to 4 decklists, plays them in Forge and sends back the recording. Keeps nothing. */
public class Web{
  static final Path FORGE=Path.of(System.getProperty("forge","/app/forge")),REC=Path.of(System.getProperty("recorder","/app/recorder.jar"));
  static int env(String k,int d){try{return Integer.parseInt(System.getenv(k));}catch(Exception e){return d;}}
  static final int WORKERS=env("WORKERS",2),LINE=env("MAX_LINE",12),PER_HOUR=env("PER_HOUR",12),PER_DAY=env("PER_DAY",60),MONTH=env("MONTH_SECONDS",75000),CLOCK=env("CLOCK",240);
  static final Semaphore slots=new Semaphore(WORKERS,true);static final AtomicInteger waiting=new AtomicInteger();static final Map<String,Deque<Long>> hits=new HashMap<>();static final Set<String> active=ConcurrentHashMap.newKeySet();static long day=0,busySince=0;static int today=0,open=0;static double used=0;static String month="";static final Path USAGE=Path.of(System.getenv().getOrDefault("USAGE_FILE","/tmp/usage.json"));
  static class Stop extends RuntimeException{final int slot;Stop(int s,String m){super(m);slot=s;}}

  static String thisMonth(){return java.time.LocalDate.now(java.time.ZoneOffset.UTC).toString().substring(0,7);}
  /** Usage lives in a small file on a storage bucket, so limits survive the server going to sleep. */
  static synchronized void load(){try{if(Files.exists(USAGE)){var u=map(Json.in(Files.readString(USAGE)));month=(String)u.get("month");used=((Number)u.get("seconds")).doubleValue();day=((Number)u.get("day")).longValue();today=((Number)u.get("today")).intValue();}}catch(Exception e){System.out.println("Couldn't read usage: "+e);}}
  static synchronized void store(){try{Files.writeString(USAGE,Json.out(m("month",month,"seconds",used,"day",day,"today",today)));}catch(Exception e){System.out.println("Couldn't save usage: "+e);}}
  /** Hosting is billed while any match is open, so only that time counts. */
  static synchronized void begin(){if(open++==0)busySince=System.currentTimeMillis();}
  static synchronized void end(){if(--open==0)used+=(System.currentTimeMillis()-busySince)/1000.0+5;store();}
  /** Limits: one match at a time per visitor, a few per hour, and a daily total so hosting stays free. */
  static synchronized void allow(String ip,int cost){long now=System.currentTimeMillis(),d=now/86400000;if(d!=day){day=d;today=0;hits.clear();}if(!thisMonth().equals(month)){month=thisMonth();used=0;}
    if(used+(open>0?(now-busySince)/1000.0:0)>=MONTH)throw new Stop(-1,"The arena has used up its free hosting for this month. The saved films still work.");
    if(today>=PER_DAY)throw new Stop(-1,"The arena has hit its limit for today. Come back tomorrow, or watch one of the saved films.");if(waiting.get()>=LINE)throw new Stop(-1,"The line is full right now. Try again in a few minutes.");
    var q=hits.computeIfAbsent(ip,k->new ArrayDeque<>());while(!q.isEmpty()&&now-q.peekFirst()>3600000)q.pollFirst();if(q.size()>=PER_HOUR)throw new Stop(-1,"That's a lot of matches! Take a short break and try again within the hour.");if(!active.add(ip))throw new Stop(-1,"You already have a match running. Let it finish first.");q.addLast(now);today+=cost;begin();}
  static String visitor(HttpExchange x){var f=x.getRequestHeaders().getFirst("X-Forwarded-For");if(f==null)return x.getRemoteAddress().getAddress().getHostAddress();var a=f.split(",");return a[a.length-1].trim();} // the last address is added by Google, so it can't be faked

  static void match(HttpExchange x)throws IOException{x.getResponseHeaders().set("Content-Type","application/x-ndjson; charset=utf-8");x.sendResponseHeaders(200,0);var o=x.getResponseBody();String ip=visitor(x);boolean in=false,run=false;Path dir=null;Process[] pr={null};
    try{byte[] body=x.getRequestBody().readNBytes(120_001);if(body.length>120_000)throw new Stop(-1,"Those decklists are too long.");Map<String,Object> q;List<Object> list;try{q=map(Json.in(new String(body,StandardCharsets.UTF_8)));list=list(q.get("decks"));for(var o2:list)map(o2).size();}catch(RuntimeException e){throw new Stop(-1,"That request couldn't be read.");}
      if(list.size()<2||list.size()>4)throw new Stop(-1,"Pick 2 to 4 decks.");var ds=new ArrayList<Deck>();
      for(int i=0;i<list.size();i++){var d=map(list.get(i));String t=str(d.get("text"),30_000);if(t.isBlank())throw new Stop(i,"Pick a saved deck or paste a list.");try{var k=Cards.parse("Web",str(d.get("name"),60),d.get("bracket") instanceof Number n?Math.max(1,Math.min(5,n.intValue())):3,null,t);k.tag=str(d.get("tag"),80);ds.add(k);}catch(IllegalArgumentException e){throw new Stop(i,e.getMessage().replace("Type its name in the Commander box.","Add a line that says Commander, with the card under it."));}}
      int takes=q.get("takes") instanceof Number n&&n.intValue()>1?2:1;allow(ip,takes);in=true;
      line(o,"players",ds.stream().map(d->m("name",d.name,"cmd",d.cmd)).collect(Collectors.toList()));
      waiting.incrementAndGet();try{int told=-1;while(!slots.tryAcquire(2,TimeUnit.SECONDS)){int w=waiting.get();if(w!=told)line(o,"msg","Waiting for a table. "+w+(w==1?" match is":" matches are")+" in line.");else line(o,"ping",1);told=w;}run=true;}finally{waiting.decrementAndGet();}
      dir=Files.createTempDirectory("clash");Files.createDirectories(dir.resolve("home"));for(int i=0;i<ds.size();i++)Files.writeString(dir.resolve("p"+i+".dck"),ds.get(i).text("P"+i));
      List<Object> best=null;double top=-1e9;long bs=0;
      for(int t=0;t<takes;t++){line(o,"msg",takes==1?"Forge is playing the match…":"Playing match "+(t+1)+" of "+takes+"…");long seed=ThreadLocalRandom.current().nextLong(0x7fffffffL);Path out=dir.resolve("rec"+t+".jsonl");
        var cmd=new ArrayList<String>(List.of(Path.of(System.getProperty("java.home"),"bin","java").toString(),"-Xmx1100m","-XX:+UseSerialGC","-Duser.home="+dir.resolve("home"),"-Djava.awt.headless=true","-Dfile.encoding=UTF-8","-cp",REC+File.pathSeparator+"forge.jar","Recorder",out.toString(),""+seed,""+CLOCK));for(int i=0;i<ds.size();i++)cmd.add(dir.resolve("p"+i+".dck").toString());
        var pb=new ProcessBuilder(cmd).directory(FORGE.toFile()).redirectErrorStream(true).redirectOutput(dir.resolve("log"+t+".txt").toFile());pb.environment().remove("JAVA_TOOL_OPTIONS");pb.environment().remove("_JAVA_OPTIONS");pr[0]=pb.start();pr[0].getOutputStream().close();
        long end=System.currentTimeMillis()+(CLOCK+60)*1000L;while(!pr[0].waitFor(3,TimeUnit.SECONDS)){line(o,"ping",1);if(System.currentTimeMillis()>end){pr[0].destroyForcibly();break;}}
        var ev=new ArrayList<Object>();if(Files.exists(out))for(var l:Files.readAllLines(out))if(l.endsWith("}"))ev.add(Json.in(l));if(ev.isEmpty()||!"end".equals(map(ev.get(ev.size()-1)).get("t"))){var lg=Files.readString(dir.resolve("log"+t+".txt"));System.out.println("Match failed: "+lg.substring(Math.max(0,lg.length()-1500)));continue;}double s=Drama.score(ev,ds.size());if(s>top){top=s;best=ev;bs=seed;}}
      if(best==null)throw new Stop(-1,"Forge couldn't finish that match. Please try again.");
      var ps=new ArrayList<Object>();for(int i=0;i<ds.size();i++){var d=ds.get(i);ps.add(m("name",d.name,"cmd",d.cmds.get(0),"owner",null,"bracket",map(list.get(i)).get("bracket") instanceof Number?d.bracket:null,"tag",d.tag,"colors",Cards.colors(d.cmds.get(0)),"stats",Cards.stats(d)));}
      line(o,"film",m("players",ps,"seed",bs,"win",((Number)map(best.get(best.size()-1)).get("win")).intValue(),"events",best));System.out.println("Match done: "+ds.stream().map(d->d.cmd).collect(Collectors.joining(" vs ")));
    }catch(Stop e){try{line(o,"error",m("slot",e.slot,"msg",e.getMessage()));}catch(IOException i){}}
    catch(IOException e){/* the visitor left */}catch(Exception e){e.printStackTrace();try{line(o,"error",m("slot",-1,"msg","Something went wrong on the server. Please try again."));}catch(IOException i){}}
    finally{if(pr[0]!=null&&pr[0].isAlive())pr[0].destroyForcibly();if(run)slots.release();if(in){active.remove(ip);end();}if(dir!=null)try(var s=Files.walk(dir)){s.sorted(Comparator.reverseOrder()).forEach(f->f.toFile().delete());}catch(IOException e){}try{o.close();}catch(IOException e){}}}
  static void line(OutputStream o,String k,Object v)throws IOException{o.write((Json.out(m(k,v))+"\n").getBytes(StandardCharsets.UTF_8));o.flush();}
  static String str(Object o,int max){String s=o instanceof String t?t:"";return s.length()>max?s.substring(0,max):s;}
  @SuppressWarnings("unchecked") static Map<String,Object> map(Object o){return (Map<String,Object>)o;}@SuppressWarnings("unchecked") static List<Object> list(Object o){return o==null?List.of():(List<Object>)o;}
  static Map<String,Object> m(Object... a){var r=new LinkedHashMap<String,Object>();for(int i=0;i<a.length;i+=2)r.put((String)a[i],a[i+1]);return r;}
  public static void main(String[] a)throws Exception{load();Cards.load(FORGE.resolve("res/cardsfolder/cardsfolder.zip"));int port=env("PORT",8080);var s=HttpServer.create(new InetSocketAddress(port),50);s.setExecutor(Executors.newFixedThreadPool(LINE+WORKERS+8));
    s.createContext("/",x->{try{var h=x.getResponseHeaders();h.set("Access-Control-Allow-Origin","*");h.set("Cache-Control","no-store");h.set("X-Content-Type-Options","nosniff");String p=x.getRequestURI().getPath(),mt=x.getRequestMethod();if(mt.equals("OPTIONS")){h.set("Access-Control-Allow-Headers","Content-Type");h.set("Access-Control-Allow-Methods","GET, POST");x.sendResponseHeaders(204,-1);x.close();}
      else if(p.equals("/match")&&mt.equals("POST"))match(x);else if(p.equals("/")){byte[] b=Json.out(m("ok",true,"waiting",waiting.get())).getBytes();h.set("Content-Type","application/json");x.sendResponseHeaders(200,b.length);x.getResponseBody().write(b);x.close();}else{x.sendResponseHeaders(404,-1);x.close();}}catch(Throwable t){t.printStackTrace();x.close();}});
    s.start();System.out.println("Match server ready on port "+port);}
}
