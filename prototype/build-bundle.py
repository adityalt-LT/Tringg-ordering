#!/usr/bin/env python3
"""Rebuild the all-in-one prototype from the editable dashboard.

  python3 build-bundle.py Ordering_1.html ordering-dashboard.html Ordering_1.html

Arguments: the current bundle (it carries onboarding and the voice clips), the dashboard source to
embed, and the output file. Edit ordering-dashboard.html, run this, open the output.
"""
import base64, re, sys
bundle, dash, out = sys.argv[1:4]
s = open(bundle, encoding='utf-8').read()
new = base64.b64encode(open(dash, 'rb').read()).decode()
m = re.search(r'(const SRC=\{ob:"[^"]*",\s*db:")([^"]*)(")', s)
if not m:
    sys.exit('Could not find the embedded dashboard in the bundle')
open(out, 'w', encoding='utf-8').write(s[:m.start(2)] + new + s[m.end(2):])
print('wrote', out)
