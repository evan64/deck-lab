import java.io.*;import java.nio.file.*;import java.util.*;import java.util.regex.*;import java.util.zip.*;import java.security.*;import java.nio.charset.StandardCharsets;

/** One Commander deck, stored as decks/<group>/<id>.dck */
class Deck{
  String key,group,id,name,cmd="",hash,tag="";int bracket=3;boolean guess=false;
  List<String> cmds=new ArrayList<>(),side=new ArrayList<>();LinkedHashMap<String,Integer> main=new LinkedHashMap<>();
  static final Pattern LINE=Pattern.compile("^(\\d+)\\s+(.+?)(\\|.*)?$");
  static String slug(String s){s=java.text.Normalizer.normalize(s,java.text.Normalizer.Form.NFKD).replaceAll("\\p{M}","").toLowerCase().replaceAll("[^a-z0-9]+","-").replaceAll("^-|-$","");if(s.length()>48)s=s.substring(0,48);return s.isEmpty()?"deck":s;}
  String slugKey(){return slug(group+" "+id);}
  int total(){int n=cmds.size();for(int q:main.values())n+=q;return n;}
  void finish(){cmd=String.join(" + ",cmds);var l=new ArrayList<String>();main.forEach((c,q)->l.add(q+" "+c));cmds.forEach(c->l.add("C "+c));side.forEach(c->l.add("S "+c));Collections.sort(l);
    try{var d=MessageDigest.getInstance("SHA-1").digest(String.join("\n",l).getBytes(StandardCharsets.UTF_8));var b=new StringBuilder();for(int i=0;i<4;i++)b.append(String.format("%02x",d[i]));hash=b.toString();}catch(Exception e){throw new RuntimeException(e);}}
  String text(String shown){var b=new StringBuilder("[metadata]\nName="+shown+"\nBracket="+bracket+(tag.isEmpty()?"":"\nTag="+tag)+"\n[Commander]\n");for(var c:cmds)b.append("1 ").append(c).append('\n');b.append("[Main]\n");main.forEach((c,q)->b.append(q).append(' ').append(c).append('\n'));if(!side.isEmpty()){b.append("[Sideboard]\n");for(var c:side)b.append("1 ").append(c).append('\n');}return b.toString();}
  static Deck read(Path p)throws IOException{var d=new Deck();d.group=p.getParent().getFileName().toString();d.id=p.getFileName().toString().replaceAll("\\.dck$","");d.key=d.group+"/"+d.id;d.name=d.id;String s="";
    for(var l:Files.readAllLines(p,StandardCharsets.UTF_8)){l=l.trim();if(l.isEmpty())continue;if(l.startsWith("[")){s=l.toLowerCase();continue;}
      if(s.equals("[metadata]")){if(l.startsWith("Name="))d.name=l.substring(5);if(l.startsWith("Tag="))d.tag=l.substring(4);if(l.startsWith("Bracket="))try{d.bracket=Integer.parseInt(l.substring(8).trim());}catch(Exception e){}continue;}
      var m=LINE.matcher(l);if(!m.find())continue;int q=Integer.parseInt(m.group(1));String c=m.group(2);
      if(s.equals("[commander]"))d.cmds.add(c);else if(s.equals("[sideboard]"))d.side.add(c);else d.main.merge(c,q,Integer::sum);}
    d.finish();    return d;}
}
