#!/usr/bin/env python3
"""Rebuild the single-file prototype from the editable sources.
   1. fb.js / fb.css (feedback layer) go into db.html between markers.
      Looks: glass.css = Liquid glass 1, glass2.css = Liquid glass 2 (stacked on glass 1), both toggled at runtime.
      "Original" = neither sheet enabled. The same three looks exist for onboarding (ob-glass*.css, injected into ob.html).
   2. ob.html (onboarding) + db.html (dashboard) are base64-embedded into wrapper.html.
   Usage: python3 prototype/setup/build.py  ->  prototype/ordering-setup.html"""
import base64, pathlib, re
d = pathlib.Path(__file__).parent
rd = lambda f: (d / f).read_text(encoding='utf-8')
LOOK_JS = rd('look.js')
def looks(g1, g2):
    return '<style id="look-g1">%s</style><style id="look-g2">%s</style><script id="look-js">%s</script>' % (rd(g1), rd(g2), LOOK_JS)

# dashboard
db = rd('db.html')
block = '<!--FB-BEGIN--><style id="fb-css">%s</style>%s<script id="fb-js">%s</script><!--FB-END-->' % (
    rd('fb.css'), looks('glass.css', 'glass2.css'), rd('fb.js'))
if '<!--FB-BEGIN-->' in db:
    db = re.sub(r'<!--FB-BEGIN-->.*<!--FB-END-->', lambda m: block, db, flags=re.S)
else:
    anchor = '<script>/* Tells the wrapper which screen'
    assert anchor in db
    db = db.replace(anchor, block + anchor, 1)
(d / 'db.html').write_text(db, encoding='utf-8')

# onboarding
ob = rd('ob.html')
oblock = '<!--LK-BEGIN-->%s<!--LK-END-->' % looks('ob-glass.css', 'ob-glass2.css')
if '<!--LK-BEGIN-->' in ob:
    ob = re.sub(r'<!--LK-BEGIN-->.*<!--LK-END-->', lambda m: oblock, ob, flags=re.S)
else:
    i = ob.rfind('</body>'); assert i > 0
    ob = ob[:i] + oblock + ob[i:]
(d / 'ob.html').write_text(ob, encoding='utf-8')

enc = lambda f: base64.b64encode((d / f).read_bytes()).decode()
w = rd('wrapper.html')
out = w.replace('/*__SRC__*/', 'const SRC={ob:"%s",db:"%s"};' % (enc('ob.html'), enc('db.html')))
(d.parent / 'ordering-setup.html').write_text(out, encoding='utf-8')
print('built', d.parent / 'ordering-setup.html', len(out))
