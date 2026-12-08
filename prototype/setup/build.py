#!/usr/bin/env python3
"""Rebuild the single-file prototype from the editable sources.
   1. fb.js / fb.css (the Dec 2026 feedback layer) are injected into db.html between markers.
   2. ob.html (onboarding) + db.html (dashboard) are base64-embedded into wrapper.html.
   Usage: python3 prototype/setup/build.py  ->  prototype/ordering-setup.html"""
import base64, pathlib, re
d = pathlib.Path(__file__).parent
db = (d / 'db.html').read_text(encoding='utf-8')
block = '<!--FB-BEGIN--><style id="fb-css">%s</style><script id="fb-js">%s</script><!--FB-END-->' % (
    (d / 'fb.css').read_text(encoding='utf-8'), (d / 'fb.js').read_text(encoding='utf-8'))
if '<!--FB-BEGIN-->' in db:
    db = re.sub(r'<!--FB-BEGIN-->.*<!--FB-END-->', lambda m: block, db, flags=re.S)
else:
    anchor = '<script>/* Tells the wrapper which screen'
    assert anchor in db
    db = db.replace(anchor, block + anchor, 1)
(d / 'db.html').write_text(db, encoding='utf-8')
enc = lambda f: base64.b64encode((d / f).read_bytes()).decode()
w = (d / 'wrapper.html').read_text(encoding='utf-8')
out = w.replace('/*__SRC__*/', 'const SRC={ob:"%s",db:"%s"};' % (enc('ob.html'), enc('db.html')))
(d.parent / 'ordering-setup.html').write_text(out, encoding='utf-8')
print('built', d.parent / 'ordering-setup.html', len(out))
