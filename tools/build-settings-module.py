#!/usr/bin/env python3
"""Fork the Settings module out of the full prototype wrapper (e.g. Ordering_2.html).

Usage: build-settings-module.py <wrapper.html> <out.html>
Decodes the embedded dashboard, locks it to Settings (outlet switcher kept) and writes a standalone page.
"""
import re, sys, base64
src, out = sys.argv[1], sys.argv[2]
t = open(src, encoding='utf-8').read()
m = re.search(r'const SRC=\{(.*?)\};', t, re.S)
db = dict(re.findall(r'(\w+):"([A-Za-z0-9+/=]+)"', m.group(1)))['db']
html = base64.b64decode(db).decode('utf-8')

html = re.sub(r'<title>.*?</title>', '<title>Tringg Ordering · Settings</title>', html, 1, re.S)
# original look (no liquid glass): the wrapper normally injects the glass look
html = html.replace("var v='g1';try{v=parent.__LOOK||'g1';}catch(e){}", "var v='orig';")
# the wrapper's voice guide / state sync is not needed standalone
html = re.sub(r'<script>/\* Tells the wrapper which screen.*?</script>', '', html, flags=re.S)

LOCK = r"""
<script>/* ── module fork: Settings only ──
   Same Settings screens, side menu, outlet switcher and sample data as the full prototype.
   Other modules are removed from the rail. Edit the Settings screens in the sections below. */
(function(){
 const SLICE='settings';window.SLICE=SLICE;
 NAV.length=0;NAV.push(['settings','Settings','gear']);
 const _go=window.go;window.go=function(r){return _go.call(this,r==='profile'?'profile':SLICE);};
 const boot=()=>{try{loadReady();}catch(e){console.error(e);}
  TS.set&&TS.set(x=>{x.welcomed=true;});
  S.outlet='all';S.set='ord-svc';S.route=SLICE;S.dd=false;S.acct=false;S.chk=false;S.protoOpen=false;
  try{history.replaceState(null,'','#settings');}catch(e){}
  render();};
 setTimeout(boot,60);
})();
</script>
<style>.proto-tog,.proto,.role-chip,.chk{display:none!important}</style>
"""
i = html.rfind('</body>')
html = html[:i] + LOCK + html[i:] if i != -1 else html + LOCK
open(out, 'w', encoding='utf-8').write(html)
print(out, len(html))
