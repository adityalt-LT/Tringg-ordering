#!/usr/bin/env python3
"""Rebuild the single-file prototype from the editable sources.
   1. fb.js / fb.css (feedback layer) go into db.html between markers.
      Looks: glass.css = Liquid glass (dashboard), ob-glass.css = Liquid glass (onboarding), toggled at runtime.
      "Original" = sheet disabled.
   2. ob.html (onboarding) + db.html (dashboard) are base64-embedded into wrapper.html.
   Usage: python3 prototype/setup/build.py  ->  prototype/ordering-setup.html"""
import base64, pathlib, re
d = pathlib.Path(__file__).parent
rd = lambda f: (d / f).read_text(encoding='utf-8')
LOOK_JS = rd('look.js')
def looks(g1):
    return '<style id="look-g1">%s</style><script id="look-js">%s</script>' % (rd(g1), LOOK_JS)

PR_BLOCK = '<!--PR-BEGIN--><style id="pr-css">%s</style><script id="pr-js">%s</script><!--PR-END-->' % (rd('pricing.css'), rd('pricing.js'))
def inject_pr(h):
    if '<!--PR-BEGIN-->' in h:
        return re.sub(r'<!--PR-BEGIN-->.*<!--PR-END-->', lambda m: PR_BLOCK, h, flags=re.S)
    i = h.find('</head>'); i = i if i >= 0 else h.index('</title>') + 8; return h[:i] + PR_BLOCK + h[i:]

# dashboard
db = rd('db.html')
block = '<!--FB-BEGIN--><style id="fb-css">%s</style>%s<script id="fb-js">%s</script><!--FB-END-->' % (
    rd('fb.css'), looks('glass.css'), rd('fb.js'))
if '<!--FB-BEGIN-->' in db:
    db = re.sub(r'<!--FB-BEGIN-->.*<!--FB-END-->', lambda m: block, db, flags=re.S)
else:
    anchor = '<script>/* Tells the wrapper which screen'
    assert anchor in db
    db = db.replace(anchor, block + anchor, 1)
db = inject_pr(db)
(d / 'db.html').write_text(db, encoding='utf-8')

# onboarding
ob = rd('ob.html')
oblock = '<!--LK-BEGIN-->%s<!--LK-END-->' % looks('ob-glass.css')
if '<!--LK-BEGIN-->' in ob:
    ob = re.sub(r'<!--LK-BEGIN-->.*<!--LK-END-->', lambda m: oblock, ob, flags=re.S)
else:
    i = ob.rfind('</body>'); assert i > 0
    ob = ob[:i] + oblock + ob[i:]
ob = inject_pr(ob)
(d / 'ob.html').write_text(ob, encoding='utf-8')

enc = lambda f: base64.b64encode((d / f).read_bytes()).decode()
w = rd('wrapper.html')
out = w.replace('/*__SRC__*/', 'const SRC={ob:"%s",db:"%s"};' % (enc('ob.html'), enc('db.html')))
# the combined file (switcher; default option A) and three files that open on one option
(d.parent / 'ordering-setup.html').write_text(out.replace('/*__PRDEF__*/', 'A'), encoding='utf-8')
for k, n in (('A', 'A-tiers'), ('B', 'B-metered'), ('C', 'C-per-outcome')):
    (d.parent / ('prototype-pricing-%s.html' % n)).write_text(out.replace('/*__PRDEF__*/', k), encoding='utf-8')
print('built', d.parent / 'ordering-setup.html', len(out))
