import java.io.*;import java.nio.file.*;import java.util.*;import java.util.zip.*;import java.nio.charset.StandardCharsets;
import java.util.regex.*;
/** Card names Forge knows, plus decklist text import. */
class Cards{
  static Map<String,String> names;static Set<String> leaders;static Map<String,String[]> info=new HashMap<>();
  static String norm(String s){return java.text.Normalizer.normalize(s,java.text.Normalizer.Form.NFKD).replaceAll("\\p{M}","").replace('\u2019','\'').toLowerCase().trim();}
  static synchronized void load(Path zip)throws IOException{if(names!=null)return;var n=new HashMap<String,String>(40000);var L=new HashSet<String>();
    try(var z=new ZipFile(zip.toFile())){var en=z.entries();while(en.hasMoreElements()){var e=en.nextElement();if(!e.getName().endsWith(".txt"))continue;
      var t=new String(z.getInputStream(e).readAllBytes(),StandardCharsets.UTF_8);String first=null,second=null,type="",cost="";boolean split=t.contains("AlternateMode:Split");
      for(var l:t.split("\r?\n")){if(l.startsWith("Name:")){if(first==null)first=l.substring(5).trim();else if(second==null)second=l.substring(5).trim();}if(l.startsWith("Types:")&&type.isEmpty())type=l.substring(6);if(l.startsWith("ManaCost:")&&cost.isEmpty())cost=l.substring(9);if(l.startsWith("Colors:")&&second==null)cost+=" ["+l.substring(7)+"]";}
      if(first==null)continue;String full=split&&second!=null?first+" // "+second:first;n.put(norm(full),full);info.put(full,new String[]{type,cost});n.putIfAbsent(norm(first),full);if(second!=null)n.putIfAbsent(norm(first+" // "+second),full);
      if((type.contains("Legendary")&&(type.contains("Creature")||type.contains("Vehicle")||type.contains("Background")))||t.toLowerCase().contains("can be your commander"))L.add(full);}}
    leaders=L;names=n;}
  static String find(String s){String r=names.get(norm(s));if(r==null)r=names.get(norm(s.replaceAll("\\s*/+\\s*"," // ")));if(r==null&&s.contains("/"))r=names.get(norm(s.split("/")[0]));return r;}
  /** One or two possible commanders set apart from the rest by a blank line. */
  static boolean solo(List<Object[]> l){return l.size()>=1&&l.size()<=2&&l.stream().allMatch(o->(Integer)o[1]==1&&leaders.contains(o[0]));}
  static final Pattern L=Pattern.compile("^(?:SB:\\s*)?(\\d+)\\s*x?\\s+(.+?)$");
  /** Reads a pasted or exported decklist (Moxfield, Archidekt, ManaBox, Arena or plain text). */
  static Deck parse(String group,String name,int bracket,String cmdHint,String text){
    var d=new Deck();d.group=group;d.name=name.trim();d.bracket=bracket;String sec="";var order=new ArrayList<Object[]>();var bad=new ArrayList<String>();var gaps=new ArrayList<Integer>();var after=new ArrayList<String>();
    for(var raw:text.replace("\uFEFF","").split("\r?\n")){var l=raw.trim();if(l.isEmpty()){if(!order.isEmpty()&&(gaps.isEmpty()||gaps.get(gaps.size()-1)!=order.size()))gaps.add(order.size());continue;}if(l.startsWith("//")||l.startsWith("#"))l=l.replaceAll("^[/#]+\\s*","");
      var h=l.toLowerCase().replaceAll("[\\[\\]:]","").replaceAll("\\s*\\(\\d+\\)$","").trim();
      if(h.matches("commanders?|companion|deck|main|mainboard|main deck|sideboard|maybeboard|considering|tokens|stickers|attractions")){sec=h;continue;}
      if(h.matches("about|name .*")&&!h.matches("^\\d.*"))continue;
      var m=L.matcher(l);int q=1;String c=l;if(m.find()){q=Integer.parseInt(m.group(1));c=m.group(2);}else if(!sec.startsWith("commander")&&Cards.find(l)==null)continue;
      boolean sb=l.startsWith("SB:"),tagC=c.toLowerCase().contains("*cmdr*")||c.toLowerCase().contains("!commander")||c.toLowerCase().contains("[commander");
      c=c.replaceAll("\\s*\\*[^*]*\\*","").replaceAll("\\s*\\[[^\\]]*\\]","").replaceAll("\\s*\\^[^^]*\\^","").replaceAll("\\s+\\([A-Za-z0-9]{2,6}\\)(\\s+\\S+)?\\s*$","").replaceAll("\\s+#.*$","").replaceAll("\\|.*$","").trim();
      if(sec.matches("maybeboard|considering|tokens|stickers|attractions"))continue;
      var f=find(c);if(f==null){bad.add(c);continue;}
      if(sec.startsWith("commander")||tagC)d.cmds.add(f);else if(sec.equals("companion"))d.side.add(f);
      else if(sb||sec.equals("sideboard")){for(int i=0;i<q;i++)after.add(f);}else{order.add(new Object[]{f,q});}}
    if(!bad.isEmpty())throw new IllegalArgumentException("Forge doesn't know: "+String.join(", ",bad.subList(0,Math.min(6,bad.size())))+(bad.size()>6?" and "+(bad.size()-6)+" more":""));
    for(var o:order)d.main.merge((String)o[0],(Integer)o[1],Integer::sum);
    if(cmdHint!=null&&!cmdHint.isBlank()){d.cmds.clear();for(var c:cmdHint.split("\\s*\\+\\s*")){var f=find(c);if(f==null)throw new IllegalArgumentException("Commander not found: "+c);d.cmds.add(f);}}
    if(d.cmds.isEmpty()){ // some exports list the commander after a "Sideboard" line, others first
      int have=0;for(int q:d.main.values())have+=q;
      if(after.size()>=1&&after.size()<=2&&have+after.size()==100&&after.stream().allMatch(leaders::contains)){d.cmds.addAll(after);after.clear();}
      else{gaps.removeIf(g->g>=order.size());int n=order.size();List<Object[]> head=gaps.isEmpty()?List.of():order.subList(0,gaps.get(0)),tail=gaps.isEmpty()?List.of():order.subList(gaps.get(gaps.size()-1),n);
        if(solo(head))for(var o:head)d.cmds.add((String)o[0]);else if(solo(tail))for(var o:tail)d.cmds.add((String)o[0]);
        else if(n>0&&leaders.contains(order.get(0)[0])){d.cmds.add((String)order.get(0)[0]);d.guess=true;}else if(n>0&&leaders.contains(order.get(n-1)[0])){d.cmds.add((String)order.get(n-1)[0]);d.guess=true;}}
      if(d.cmds.isEmpty())throw new IllegalArgumentException("Couldn't tell which card is the commander. Type its name in the Commander box.");}
    for(var c:d.cmds)d.main.computeIfPresent(c,(k,v)->v>1?v-1:null);
    if(d.total()!=100)throw new IllegalArgumentException("This list has "+d.total()+" cards including the commander. Commander decks need 100.");
    if(d.name.isEmpty())d.name=String.join(" + ",d.cmds);d.id=Deck.slug(d.name);d.key=group+"/"+d.id;d.finish();return d;}
  /** Colors of a card, in WUBRG order. */
  static String colors(String n){var x=info.get(n);if(x==null)return "";String c=x[1].toLowerCase();var b=new StringBuilder();String[] w={"white","blue","black","red","green"};int br=c.indexOf('[');String mana=br<0?c:c.substring(0,br);for(int i=0;i<5;i++)if(mana.indexOf("wubrg".charAt(i))>=0||(br>=0&&c.indexOf(w[i],br)>=0))b.append("WUBRG".charAt(i));return b.toString();}
  static int mv(String cost){int t=0,br=cost.indexOf('[');if(br>=0)cost=cost.substring(0,br);for(var p:cost.trim().split("\\s+")){if(p.isEmpty()||p.equals("no")||p.equals("cost")||p.startsWith("X"))continue;try{t+=Integer.parseInt(p);}catch(Exception e){t++;}}return t;}
  static Map<String,Object> stats(Deck d){int cr=0,sp=0,n=0;double mv=0;for(var e:d.main.entrySet()){var x=info.get(e.getKey());if(x==null)continue;int q=e.getValue();if(x[0].contains("Creature"))cr+=q;else if(x[0].contains("Instant")||x[0].contains("Sorcery"))sp+=q;if(!x[0].contains("Land")){n+=q;mv+=q*mv(x[1]);}}return Web.m("creatures",cr,"spells",sp,"avg",n==0?"0":String.format(Locale.ROOT,"%.1f",mv/n));}
}
