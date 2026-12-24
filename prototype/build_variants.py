#!/usr/bin/env python3
"""Builds the three setup prototypes from onboarding.html + tringg-ordering.html + setup/setup-engine.js.

  proto-a-onboarding-first.html   Reservation and Ordering are set up inside onboarding
  proto-b-module-first.html       light onboarding; each dashboard tab is its own setup page
  proto-c-overview-first.html     light onboarding; Overview is the setup page

Enquiries are already set up in onboarding (details + FAQs), so only Reservations and Ordering have steps.
The onboarding and the dashboard share global names, so each runs in its own frame inside a wrapper. The
wrapper holds the single copy of the setup state and mirrors it into both frames.
Run from the prototype folder:  python3 build_variants.py"""
import base64, json, pathlib, re

here = pathlib.Path(__file__).resolve().parent
OB_DS_CSS = 'body.h10 .btn{height:40px;padding:0 18px;border-radius:100px;border:1px solid #000;background:#6dd5d5;color:#000;font-weight:700;font-size:14px;transition:transform .16s cubic-bezier(.2,.7,.2,1),box-shadow .16s cubic-bezier(.2,.7,.2,1)}\nbody.h10 .btn:hover:not(:disabled){background:#6dd5d5;color:#000;transform:translate(-3px,-3px);box-shadow:6px 6px 0 #000}\nbody.h10 .btn:active:not(:disabled){transform:none;box-shadow:2px 2px 0 #000}\nbody.h10 .btn:disabled{background:#ececec;border-color:#d4d4d4;color:#999;opacity:1}\nbody.h10 .btn.line{background:transparent;color:#000;border:1px solid #000}\nbody.h10 .btn.line:hover:not(:disabled){background:rgba(0,0,0,.06);transform:none;box-shadow:none}\nbody.h10 .btn.sm{height:34px;padding:0 14px;font-size:13px}\n@media(prefers-reduced-motion:reduce){body.h10 .btn:hover:not(:disabled){transform:none}}\n'

def _uri(path, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')
LOGO = _uri(here / 'setup' / 'assets' / 'tringg-logo.png', 'image/png')
def _ticon():
    import io
    from PIL import Image
    import numpy as np
    im = Image.open(here / 'setup' / 'assets' / 'tringg-logo.png').convert('RGBA')
    a = np.array(im)[:, :, 3].copy()
    a[:, 50:] = 0; a[17:, 34:] = 0   # keep only the arch and stem: the T of the wordmark
    ys, xs = np.where(a > 0)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    out = np.zeros((a.shape[0], a.shape[1], 4), dtype=np.uint8)
    out[:, :, :3] = 255; out[:, :, 3] = a
    t = Image.fromarray(out).crop(box)
    t = t.resize((t.width * 4, t.height * 4), Image.LANCZOS)
    buf = io.BytesIO(); t.save(buf, 'PNG')
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode('ascii')
TICON = _ticon()
HERO = _uri(here / 'setup' / 'assets' / 'tringg-hero.webm', 'video/webm')
# real restaurant photos: drop .jpg/.png files in setup/photos and they appear in step 1 and the details step
def _photos():
    out = []
    try:
        from PIL import Image
        import io
        for f in sorted((here / 'setup' / 'photos').glob('*')):
            if f.suffix.lower() in ('.jpg', '.jpeg', '.png', '.webp'):
                im = Image.open(f).convert('RGB'); im.thumbnail((900, 900))
                b = io.BytesIO(); im.save(b, 'JPEG', quality=74)
                out.append('data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode('ascii'))
    except Exception as e:
        print('photos skipped:', e)
    return out
PHOTOS = _photos()
SD_JS = (here / 'setup' / 'settings-dialog.js').read_text(encoding='utf-8')
ENGINE = (here / 'setup' / 'setup-engine.js').read_text(encoding='utf-8').replace('__LOGO_URI__', LOGO).replace('__TICON_URI__', TICON)
OB = (here / 'onboarding.html').read_text(encoding='utf-8')
DB = (here / 'tringg-ordering.html').read_text(encoding='utf-8')


def must(text, old, new, count=1):
    n = text.count(old)
    assert n == count, f'expected {count} match(es), found {n}: {old[:90]!r}'
    return text.replace(old, new)


def cut(text, start, end, new=''):
    a = text.index(start)
    b = text.index(end, a)
    return text[:a] + new + text[b:]


def engine_tag(v, w='1', su='', sd='', dash='', enq='', flow='', jr=''):
    return f'<script>window.TS_VARIANT="{v}";window.TS_WELCOME="{w}";window.TS_SETUP="{su}";window.TS_SD="{sd}";window.TS_DASH="{dash}";window.TS_ENQ="{enq}";window.TS_FLOW="{flow}";window.TS_JOURNEY="{jr}";</script><script>{ENGINE}</script>\n'


VOICES_JS = r'''const VOICES=[{id:'allie',n:'Ava',g:'Female',t:'Female · English',d:'Warm American host, clear and friendly on the phone',pitch:1.15,rate:1},{id:'marcus',n:'Marcus',g:'Male',t:'Male · English',d:'Calm, confident American host with a steady pace',pitch:.7,rate:.95},{id:'leo',n:'Leo',g:'Male',t:'Male · English',d:'Upbeat, easygoing host for casual restaurants',pitch:.9,rate:1.1},{id:'priya',n:'Priya',g:'Female',t:'Female · Hindi',d:'Friendly bilingual host for Hindi and English callers',pitch:1.3,rate:1.08},{id:'shubh',n:'Shubh',g:'Male',t:'Male · Hindi',d:'Neutral Indian male host. Lowest pronunciation error rate',pitch:.8,rate:1}];
'''

import menu_extra
NEWO_JS = (here / 'setup' / 'newoutlet-ob.js').read_text(encoding='utf-8')
MENU_CSS = (here / 'setup' / 'menu-polish.css').read_text(encoding='utf-8')
CTX_JS = (here / 'setup' / 'voice-ctx.js').read_text(encoding='utf-8')

# ───────────────────────── onboarding ─────────────────────────
OB_CSS = r'''
/* header stepper */
.bar{display:none}
.hdr{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:22px 36px}
.stp{display:flex;align-items:center}
.stp-s{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--ink-30);font-weight:500;white-space:nowrap}
.stp-s .n{width:24px;height:24px;border-radius:50%;border:1.5px solid var(--border-s);display:grid;place-items:center;font-size:12px;font-weight:600;background:var(--panel)}
.stp-s.on{color:var(--ink)}.stp-s.on .n{background:var(--mint);border-color:var(--ink);color:#fff}
.stp-s.done{color:var(--ink-50)}.stp-s.done .n{background:var(--mint);border-color:var(--mint);color:#06231e}
.stp-l{width:32px;height:1.5px;background:var(--border-s);margin:0 10px}.stp-l.done{background:var(--mint)}
.stp-m{display:none;font-size:13px;color:var(--ink-50);font-weight:500}
@media(max-width:760px){.hdr{display:flex;justify-content:space-between;padding:18px 20px}.stp{display:none}.stp-m{display:block}}
/* back and continue are two separate buttons */
.foot{position:sticky;bottom:0;display:flex;align-items:center;gap:16px;padding:22px 0 66px;margin:28px 0 0;background:linear-gradient(to top,var(--canvas) 60%,rgba(242,241,237,0));border:0;border-radius:0;box-shadow:none}
.foot .why{margin-left:auto;font-size:13px;color:var(--ink-50);text-align:right}
.foot>.btn:last-child{margin-left:auto}.foot .why+.btn{margin-left:0}
.btn{transition:transform .15s,box-shadow .15s,background .15s,opacity .2s}
.btn:not(.line){background:var(--mint);color:#fff;font-weight:600;text-shadow:0 1px 0 rgba(6,35,30,.2);border:1.5px solid var(--ink)}
.btn:not(.line):hover:not(:disabled){background:var(--mint);color:#fff}
.btn:hover:not(:disabled){transform:translate(-2px,-2px);box-shadow:4px 5px 0 var(--ink)}
.btn.line:hover:not(:disabled){background:var(--panel);box-shadow:4px 5px 0 var(--ink)}
.btn.sm:hover:not(:disabled){box-shadow:3px 4px 0 var(--ink)}.btn.sm.line:hover:not(:disabled){box-shadow:3px 4px 0 var(--ink)}
.btn:active:not(:disabled){transform:none;box-shadow:none}
/* reading your listings: the results card, with the Tringg hero animation */
.avw2{position:relative;width:132px;height:118px;flex-shrink:0;margin:-6px 0 -6px -10px}
.avw2 video{width:100%;height:100%;object-fit:contain;display:block;mix-blend-mode:multiply}
.phs{display:grid;gap:10px;margin-top:20px}.phs img{width:100%;object-fit:cover;border-radius:14px;display:block}
.row .phs{grid-column:2/4;margin-top:0}
.faqh{margin:16px 0 8px}.faqh:first-child{margin-top:0}
.sug-or{padding:12px 18px 4px;margin-top:6px;border-top:1px solid var(--border);font-size:11.5px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-50)}
.faqe{display:flex;flex-direction:column;gap:8px;border:1.5px solid var(--border);border-radius:14px;padding:12px;margin-bottom:10px}.faqe .in{height:40px}
/* outlet ready */
.rdy-top{display:flex;align-items:center;gap:22px;margin-bottom:26px;font-weight:500;color:var(--ink-50)}
.rdy-h{font-size:clamp(40px,6vw,60px);font-weight:700;letter-spacing:-2px;line-height:1.05;margin:0 0 40px}
.rdy-l{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;position:relative}
.rdy-l li{display:flex;gap:22px;align-items:flex-start;padding:14px 0;opacity:0;animation:rdyin .55s var(--ease,ease) both}.rdy-l li:nth-child(2){animation-delay:.25s}.rdy-l li:nth-child(3){animation-delay:.5s}
@keyframes rdyin{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.rdy-l .n{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:20px;font-weight:700;flex-shrink:0;border:2px solid var(--border-s);color:var(--ink-30);background:var(--panel);margin-top:2px}
.rdy-l p{margin:0;font-size:clamp(24px,3.4vw,34px);font-weight:700;letter-spacing:-.9px;line-height:1.2}
.rdy-l small{display:block;font-size:16px;font-weight:500;letter-spacing:0;color:var(--ink-50);margin-top:8px}
.rdy-l li.d .n{background:var(--mint);border-color:var(--mint);color:#fff}.rdy-l li.d p{color:var(--ink-50)}
.rdy-l li.now .n{background:var(--ink);border-color:var(--ink);color:#fff}
.rdy-l li.nx p{color:var(--ink-30)}
.rdy-l li:not(:last-child):before{content:"";position:absolute;left:22px;width:2px;height:20px;background:var(--border-s);transform:translateY(54px)}
/* search complete */
.hint.mn{text-align:right;font-size:12.5px;margin-top:10px}
.sc{padding:0;overflow:hidden}
.sc-h{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:26px 28px 18px;background:#fff}
.sc-e{display:block;font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--mint-d)}
.sc-n{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:34px;line-height:1.15;margin-top:4px;letter-spacing:-.5px}
.sc-r{display:grid;grid-template-columns:130px 1fr auto;gap:16px;align-items:baseline;padding:16px 28px;border-top:1px solid var(--border)}
.sc-r label{font-size:12px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-50)}.sc-r span{font-size:15px}
.sc-r em{font-style:normal;font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--mint-d);background:var(--mint-50);border-radius:999px;padding:3px 10px;white-space:nowrap}
.sc-f{padding:14px 28px;border-top:1px solid var(--border);font-size:13px;color:var(--ink-50);background:var(--canvas)}
@media(max-width:640px){.sc-r{grid-template-columns:1fr auto}.sc-r label{grid-column:1/-1}}
/* locations */
.lc-h{display:flex;align-items:center;gap:12px;margin-bottom:12px}.lc-h .cap{margin:0}.lc-h b{font-size:15px;font-weight:600}
.lc-n{margin-left:auto;font-size:12px;font-weight:600;color:var(--ink-50);background:#EAE9E4;border-radius:999px;padding:3px 12px}
.lc-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-bottom:14px}.lc-g .lc{margin:0;height:100%;justify-content:space-between}.lc-g .lc-t{flex-direction:column;align-items:flex-start;gap:12px}.lc-g .lc-go{margin:0}
@media(max-width:700px){.lc-g{grid-template-columns:1fr}}
.lc{display:flex;flex-direction:column;gap:10px;width:100%;text-align:left;font:inherit;color:inherit;background:var(--panel);border:1.5px solid var(--border);border-radius:16px;padding:16px 20px;margin-bottom:10px;cursor:pointer;transition:border-color .15s,transform .15s,box-shadow .15s}
.lc:hover{border-color:var(--ink);transform:translate(-2px,-2px);box-shadow:4px 5px 0 var(--ink)}.lc.on{border-color:var(--ink);box-shadow:3px 4px 0 var(--ink)}
.lc-t{display:flex;align-items:center;gap:12px}.lc-t b{font-size:16px;font-weight:600}.lc-t small{color:var(--ink-50);font-size:13px}.lc-go{margin-left:auto;font-size:13px;font-weight:600;color:var(--ink);white-space:nowrap}
.lc-c{font-size:13px;color:var(--ink-50)}
.lc-m{display:block;width:100%;text-align:center;background:none;border:1.5px dashed var(--border-s);border-radius:16px;padding:16px;font:inherit;font-size:14px;color:var(--ink-50);cursor:pointer}.lc-m:hover{border-color:var(--ink);color:var(--ink)}
/* agent */
.ag{padding:0;overflow:hidden}
.ag-top{display:flex;gap:24px;align-items:center;padding:30px 32px;background:#fff;border-bottom:1px solid var(--border)}
.ag-ic{position:relative;width:88px;height:88px;border-radius:26px;background:#111;display:grid;place-items:center;flex-shrink:0}
.ag-ic img{height:44px;width:auto;display:block;animation:agvib 1.8s ease-in-out infinite;transform-origin:50% 60%}
.ag-ic i{position:absolute;inset:-2px;border-radius:28px;border:2px solid #111;opacity:0;animation:agring 2.4s ease-out infinite}.ag-ic i:nth-child(2){animation-delay:1.2s}
@keyframes agvib{0%,55%,100%{transform:rotate(0)}6%{transform:rotate(-14deg)}12%{transform:rotate(12deg)}18%{transform:rotate(-12deg)}24%{transform:rotate(10deg)}30%{transform:rotate(-8deg)}36%{transform:rotate(6deg)}42%{transform:rotate(0)}}
@keyframes agring{0%{transform:scale(1);opacity:.8}100%{transform:scale(1.5);opacity:0}}
.ag-top .nm{background:transparent}
.ag-b{padding:26px 32px 30px;display:flex;flex-direction:column;gap:24px}
.seg2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.seg2 button{font:inherit;font-size:14px;padding:12px 14px;border-radius:12px;border:1.5px solid var(--border);background:var(--panel);cursor:pointer;text-align:left;color:var(--ink)}
.seg2 button b{display:block;font-weight:600}.seg2 button small{color:var(--ink-50);font-size:12.5px}.seg2 button.on{border-color:var(--ink);background:#fff;box-shadow:3px 4px 0 var(--ink)}
/* voice picker */
.vp{position:relative;flex:1;min-width:0}
.vp-b{display:flex;align-items:center;gap:12px;width:100%;height:60px;padding:0 16px 0 10px;border:1.5px solid var(--border);border-radius:14px;background:var(--panel);font:inherit;cursor:pointer;text-align:left;color:var(--ink)}
.vp-b[aria-expanded=true]{border-color:var(--ink)}.vp-b>svg{margin-left:auto;transform:rotate(90deg);color:var(--ink-50)}
.vp-av{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:600;font-size:15px;flex-shrink:0}
.vp-t b,.vp-i b{display:block;font-size:15px;font-weight:600;line-height:1.2}.vp-t small,.vp-i small{display:block;font-size:11.5px;letter-spacing:.08em;color:var(--ink-50);font-weight:500;margin-top:2px}
.vp-m{position:absolute;z-index:20;left:0;right:0;top:66px;background:var(--panel);border:1.5px solid var(--ink);border-radius:16px;box-shadow:0 18px 40px -18px rgba(0,0,0,.35);padding:12px;animation:fadein .15s ease both}
.vp-f{display:flex;gap:8px;margin-bottom:10px}.vp-f button{font:inherit;font-size:13px;font-weight:500;border:1.5px solid var(--border);background:var(--panel);border-radius:999px;padding:5px 14px;cursor:pointer;color:var(--ink)}.vp-f button.on{background:var(--ink);border-color:var(--ink);color:#fff}
.vp-l{display:flex;flex-direction:column;gap:4px;max-height:300px;overflow:auto}
.vp-i{display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;font:inherit;color:var(--ink);background:none;border:1.5px solid transparent;border-radius:12px;padding:10px;cursor:pointer}.vp-i:hover{background:var(--canvas)}.vp-i.on{background:var(--mint-50);border-color:var(--mint)}
.vp-i em{display:block;font-style:normal;font-size:13px;color:var(--ink-50);margin-top:3px}
</style>'''

NEW_VIEWS = r'''
/* FAQs live in the details step, so Enquiries are already set up */
function faqSync(){TS.set(x=>{x.d.faqs=S.o.faqs.map(f=>f.slice())})}
function faqSet(i,j,v){S.o.faqs[i][j]=v;faqSync()}
function faqDel(i){S.o.faqs.splice(i,1);faqSync();render()}
function faqAdd(c){S.o.faqs.push(['','',c||'general']);faqSync();render()}
/* search complete: what we found, one card */
const _res=VIEWS.research;
VIEWS.research=()=>{if(S.rs<RS.length)return _res();const o=S.o,d=S.d,F=[['Brand name',d.brand],['Cuisine',d.cuisine],['Country',d.country],['Description',d.desc]];
 return{body:`<div class="body fade">${head('Here’s what I found.')}
 <div class="sec card sc"><div class="sc-h"><div><span class="sc-e">Search complete</span><div class="sc-n">${esc(d.brand)}</div></div><button class="lnk" onclick="go(0)">← Search again</button></div>
 ${F.map(f=>`<div class="sc-r"><label>${f[0]}</label><span>${esc(f[1])}</span><em>✓ Found</em></div>`).join('')}
 <div class="sc-f">${OUTLETS.length} locations · ${o.faqs.length} FAQs found</div></div></div>`,foot:footer({next:'Continue'})}};
/* 02 · pick the outlet you are setting up */
VIEWS.locate=()=>({body:`<div class="body fade">${head('Which outlet are you setting up?')}
 <div class="sec"><div class="lc-h"><span class="cap">Locations</span><b>Pick one</b><span class="lc-n">${OUTLETS.length} found</span></div>
 <div class="lc-g">${OUTLETS.map(o=>`<button class="lc ${S.o&&S.o.id===o.id?'on':''}" onclick="pickLoc('${o.id}')"><div class="lc-t"><div><b>${esc(o.short||o.name)} · ${esc(o.area.split(',')[0])}</b><br><small>${esc(o.addr)}</small></div></div>
  <span class="lc-go">Review outlet →</span></button>`).join('')}</div>
 <button class="lc-m" onclick="manual()">None of these. I’ll add it myself</button></div></div>`});
function pickLoc(id){S.o=OUTLETS.find(o=>o.id===id);loadOutlet();next()}
/* 04 · meet your agent */
const VGRAD=['linear-gradient(135deg,#4FC2B4,#1F6E62)','linear-gradient(135deg,#FFB84D,#FF8F7A)','linear-gradient(135deg,#8B7CF6,#5B43B5)','linear-gradient(135deg,#FF8F7A,#C2477A)','linear-gradient(135deg,#5ED3F3,#2A5C85)'];
const vAv=v=>`<span class="vp-av" style="background:${VGRAD[VOICES.indexOf(v)%VGRAD.length]}">${esc(v.n[0])}</span>`;
function onName(v){S.agent.name=v.trim()||'Emma';if(!S.agent.greet){const g=$('#gr');if(g)g.value=greet()}}
function speak(){const v=voice();S.play=true;const p=$('#pl');if(p)p.classList.add('on');
 try{if(window.speechSynthesis){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(greet());u.pitch=v.pitch;u.rate=v.rate;u.onend=()=>{S.play=false;const q=$('#pl');if(q)q.classList.remove('on')};speechSynthesis.speak(u);}}catch(e){}
 setTimeout(()=>{S.play=false;const q=$('#pl');if(q)q.classList.remove('on')},4200)}
function agSync(){TS.set(x=>{x.d.agent.name=S.agent.name;x.d.agent.voice=S.agent.voice;x.d.agent.greet=S.agent.greet})}
function onName2(v){onName(v);agSync()}
function vpPick(id){S.agent.voice=id;S.vo=false;agSync();render();speak()}
const vpHTML=()=>{const cur=VOICES.find(v=>v.id===S.agent.voice)||VOICES[0],f=S.vf||'all',list=VOICES.filter(v=>f==='all'||v.g.toLowerCase()===f);
 return`<div class="vp"><button class="vp-b" onclick="S.vo=!S.vo;render()" aria-expanded="${!!S.vo}" aria-haspopup="listbox">${vAv(cur)}<span class="vp-t"><b>${esc(cur.n)}</b><small>${esc(cur.t.toUpperCase())}</small></span>${ic('chev',16)}</button>
 ${S.vo?`<div class="vp-m" role="listbox"><div class="vp-f">${[['all','All voices'],['female','Female'],['male','Male']].map(x=>`<button class="${f===x[0]?'on':''}" onclick="S.vf='${x[0]}';render()">${x[1]}</button>`).join('')}</div><div class="vp-l">${list.map(v=>`<button class="vp-i ${v.id===S.agent.voice?'on':''}" role="option" onclick="vpPick('${v.id}')">${vAv(v)}<span><b>${esc(v.n)}</b><small>${esc(v.t.toUpperCase())}</small><em>${esc(v.d)}</em></span></button>`).join('')}</div></div>`:''}</div>`};
VIEWS.agent=()=>{const A=S.agent,n=A.name,fb=A.fb||'staff';
 return{body:`<div class="body fade">${head(`Meet ${esc(n)}, your agent.`,'You can change the name, voice and greeting.')}
 <div class="sec card ag"><div class="ag-top"><div class="ag-ic" aria-hidden="true"><i></i><i></i><img src="__TICON__" alt=""/></div><div style="flex:1;min-width:0"><span class="cap">Your agent</span><input class="nm" id="nm" value="${esc(n)}" aria-label="Agent name" oninput="onName2(this.value)"/></div></div>
  <div class="ag-b"><div class="field"><span>Voice</span><div class="vrow">${vpHTML()}<button class="play ${S.play?'on':''}" id="pl" onclick="speak()" aria-label="Play greeting">${ic('play',16)}<span class="wave"><s></s><s></s><s></s><s></s></span></button></div></div>
  <label class="field"><span>Greeting</span><textarea class="ta" id="gr" rows="3" oninput="S.agent.greet=this.value;agSync()">${esc(greet())}</textarea></label>
  <div class="field"><span>If a caller asks for a person</span><div class="seg2"><button class="${fb==='staff'?'on':''}" onclick="S.agent.fb='staff';render()"><b>Pass the call to staff</b><small>Only when you are open</small></button><button class="${fb==='msg'?'on':''}" onclick="S.agent.fb='msg';render()"><b>Take a message</b><small>Even when you are open</small></button></div></div></div></div></div>`,foot:footer({next:'Continue'})}};
/* after the services: the outlet is created, services activate the agent */
VIEWS.done=()=>{const n=TS.get().d.agent.name,o=TS.get().d.outlet||{},nm=(o.name||S.d.brand)+(o.area?' · '+o.area.split(',')[0]:'');
 return{body:`<div class="body fade rdy">
 <div class="rdy-top"><div class="ag-ic" aria-hidden="true" style="width:64px;height:64px;border-radius:20px"><i></i><img src="__TICON__" alt="" style="height:32px"/></div><span>${esc(nm)}</span></div>
 <h1 class="rdy-h">Your outlet is ready.</h1>
 <ol class="rdy-l">
  <li class="d"><span class="n">${ic('check',22)}</span><p>${esc(n)} is created and knows your restaurant.</p></li>
  <li class="now"><span class="n">2</span><p>Set up one service to go live.<small>Enquiries, Reservations or Ordering.</small></p></li>
  <li class="nx"><span class="n">3</span><p>Then go live. ${esc(n)} starts answering your calls.</p></li>
 </ol></div>`,foot:footer({next:'Go to dashboard'})}};
/* 03 · set up: Reservations and Ordering */
const agentName=()=>TS.get().d.agent.name;
/* ordering basics: the same fields Settings › Ordering opens with, pre-filled */
const ordBasics=()=>{const q=TS.get().d.svc;if(!q.ob)setTimeout(()=>TS.set(x=>{x.d.svc.ob=true}),0);
 return`<div class="sec" style="margin-top:28px"><div class="cap" style="margin-bottom:10px">Ordering basics</div><div class="card pad" style="padding:8px 24px"><div class="full"><div class="tg" style="border-top:0"><div><b>Pickup</b><span class="oi">Ready in <input class="in" type="number" min="5" step="5" value="${q.prep}" aria-label="Pickup ready in minutes" onchange="TS.set(x=>{x.d.svc.prep=Math.max(5,+this.value||20)})"/> min</span></div><button class="sw" role="switch" aria-checked="${q.pick!==false}" aria-label="Pickup" onclick="TS.set(x=>{x.d.svc.pick=x.d.svc.pick===false})"></button></div>
 <div class="tg"><div><b>Delivery</b>${q.del?`<span class="oi" style="flex-wrap:wrap">Within <input class="in" type="number" min="0.5" step="0.5" value="${q.mi}" aria-label="Delivery distance in miles" onchange="TS.set(x=>{x.d.svc.mi=Math.max(.5,+this.value||3)})"/> mi · fee $<input class="in" type="number" min="0" step="0.5" value="${q.fee}" aria-label="Delivery fee" onchange="TS.set(x=>{x.d.svc.fee=Math.max(0,+this.value||0)})"/> · minimum $<input class="in" type="number" min="0" value="${q.min}" aria-label="Minimum order" onchange="TS.set(x=>{x.d.svc.min=Math.max(0,+this.value||0)})"/></span>`:`<span>Off. Callers are offered pickup.</span>`}</div><button class="sw" role="switch" aria-checked="${!!q.del}" aria-label="Delivery" onclick="TS.set(x=>{x.d.svc.del=!x.d.svc.del})"></button></div></div>
 <p class="hint" style="margin:10px 0 6px">You will add your menu, taxes and payments next, in Settings › Ordering.</p></div></div>`};
VIEWS.services=()=>({body:`<div class="body fade">${head(`What should ${esc(agentName())} do?`)}
 <div class="ts-stk">${TS.variant==='A'?TS.list({toggle:true,go:false}):TS.pick()}</div>${/^[456789]$/.test(window.TS_JOURNEY)&&TS.sel('ord')?(window.NEWO?ordCopied():ordBasics()):''}</div>`,
 foot:footer({next:'__SVCNEXT__'})});
/* 05 · go live */
function openDash(){try{parent.postMessage({tringg:'handoff'},'*')}catch(e){}}
VIEWS.live=()=>{const N='+1 (312) 555-0147',A=TS.variant==='A';
 return{body:`<div class="body fade">${head('Go live.')}
 <div class="sec"><div class="cap" style="margin-bottom:10px">What goes live</div><div class="card pad" style="padding:20px 24px">${TS.goSummary({finish:A})}</div></div>
 <div class="sec"><div class="cap" style="margin-bottom:10px">Forward your line to this number</div>
  <div class="card num"><span class="mono">${N}</span><button class="btn line sm" onclick="TS.copy(this)">Copy</button></div>
  <p class="hint" style="margin-top:12px">This is your Tringg number. It answers every call that reaches it. Ask your network operator to forward your restaurant line to it.</p></div>
 <div class="sec">${TS.goCard()}</div>
 <div style="margin-top:28px"><button class="btn" onclick="openDash()">Open dashboard ${ic('chev',16)}</button></div></div>`}};
TS.on(()=>{const id=STEPS[S.i];if(id==='services'||id==='live')render()});
TS.hello();
'''


def build_onboarding(v, w='1', su='', sd='', dash='', enq='', flow='', voice='', jr=''):
    t = OB
    t = must(t, '<div id="app"></div>\n<script>', '<div id="app"></div>\n' + engine_tag(v, w, su, sd, dash, enq, flow, jr) + '<script>')
    t = must(t, '</style>', OB_CSS)
    t = cut(t, 'const OUTLETS=[', 'const CUISINES', '''const RFAQS=[['Do you have gluten-free crusts?','Yes, on any 12-inch pizza.','general'],['Is there parking nearby?','Yes, street parking and a garage next door.','general'],['Do you have vegan options?','Yes, a vegan cheese pizza and several pastas.','general'],['Can you host a private party?','Yes, up to 40 guests.','general'],
 ['Do you take walk-ins?','Yes, subject to availability. Booking is recommended on weekends.','res'],['How far ahead can I book?','Up to 30 days ahead.','res'],['Can I book for a large group?','Yes, up to 12 guests by phone.','res'],
 ['Do you deliver?','Yes, within 3 miles.','ord'],['How long does pickup take?','About 20 minutes.','ord'],['Is there a delivery fee or minimum?','A $3 fee and a $15 minimum.','ord'],
 ['Do you cater?','Yes. We cater events of 20 or more. Call us for a quote.','catering'],['How much notice do you need for catering?','At least 48 hours.','catering'],
 ['Do you have live music?','Yes, every Friday and Saturday from 7 PM.','music'],['Can I book the restaurant for a music event?','Yes, for private events on weekdays.','music']];
const RBASE={cuisine:'Italian',country:'United States',tz:'America/Chicago',desc:'Wood-fired Neapolitan pizza, fresh pasta and an Italian wine list.',open:'16:00',close:'23:00',site:'rossapizza.com',faqs:RFAQS};
const OUTLETS=[
 {...RBASE,id:'rossa',name:'ROSSA Pizzeria',short:'ROSSA Pizzeria',area:'West Loop, Chicago',addr:'845 W Randolph St, Chicago, IL 60607',lat:41.88414,lng:-87.64798,phone:'+1 (312) 555-0147',rating:'4.6 ★ · 2,031 reviews'},
 {...RBASE,id:'rossa-wp',name:'ROSSA Pizzeria',short:'ROSSA Pizzeria',area:'Wicker Park, Chicago',addr:'1520 N Milwaukee Ave, Chicago, IL 60622',lat:41.90887,lng:-87.67441,phone:'+1 (312) 555-0152',rating:'4.5 ★ · 1,184 reviews'},
 {...RBASE,id:'rossa-nv',name:'ROSSA Pizzeria',short:'ROSSA Pizzeria',area:'Naperville, IL',addr:'55 S Main St, Naperville, IL 60540',lat:41.77243,lng:-88.14774,phone:'+1 (630) 555-0166',rating:'4.4 ★ · 612 reviews'},
 {...RBASE,id:'rossa-au',name:'Rossa Trattoria',short:'Rossa Trattoria',area:'South Congress, Austin',addr:'1200 S Congress Ave, Austin, TX 78704',lat:30.2506,lng:-97.7495,tz:'America/Chicago',phone:'+1 (512) 555-0129',rating:'4.7 ★ · 903 reviews',site:'rossatrattoria.com'},
 {...RBASE,id:'rossa-bk',name:'Rossa Pizza & Pasta',short:'Rossa Pizza & Pasta',area:'Park Slope, Brooklyn',addr:'318 7th Ave, Brooklyn, NY 11215',lat:40.6709,lng:-73.9806,tz:'America/New_York',phone:'+1 (718) 555-0143',rating:'4.3 ★ · 457 reviews',site:'rossapizzapasta.com'}];
''')

    t = must(t, "${head('Tell Tringg your restaurant.','Type its name or paste your website. I’ll pull the rest automatically.')}", "${head('Find your restaurant.')}")
    t = must(t, '''el.innerHTML=`<p class="hint">Try <button class="lnk" onclick="try1('Aladdin')">Aladdin Broasted Chicken</button> or <button class="lnk" onclick="try1('ROSSA')">ROSSA Pizzeria</button></p>`''',
             '''el.innerHTML=`<p class="hint">Try <button class="lnk" onclick="try1('ROSSA')">ROSSA Pizzeria</button></p>`''')
    t = must(t, '<p class="hint">Can’t find it? <button class="lnk" onclick="manual()">Enter it manually</button></p>', '<p class="hint mn">Can’t find it? <button class="lnk" onclick="manual()">Enter it manually</button></p>')
    t = must(t, '<input id="q" autocomplete="off" placeholder="e.g. Your restaurant name"', '<input id="q" autocomplete="off" placeholder="Restaurant name or website"')
    # four steps, one header stepper
    t = must(t, "<b>${esc(o.viaUrl?'Read '+o.viaUrl:o.name)}</b><small>${esc(o.viaUrl?'Pull name, hours and menu from this site':o.addr)}</small></button>`).join('')+'</div>'", "<b>${esc(o.viaUrl?'Read '+o.viaUrl:o.name)}</b><small>${esc(o.viaUrl?'Pull name, hours and menu from this site':o.area+' · '+o.addr)}</small></button>`).join('')+(m[0]&&!m[0].viaUrl?`<div class=\"sug-or\">Or search by website</div><button class=\"sg\" onclick=\"pickSite()\"><b>${esc(m[0].site)}</b><small>Pull name, hours and menu from this site</small></button>`:'')+'</div>'")
    t = must(t, "function pickFirst(){", "function pickSite(){const o=OUTLETS[0];S.o={...o,viaUrl:o.site};loadOutlet();next()}\nfunction pickFirst(){")
    t = must(t, "agent:{voice:'shubh',name:'Novi',greet:''}", "agent:{voice:'allie',name:'Emma',greet:''}")
    t = cut(t, "const VOICES=[", "const NOTICE", VOICES_JS)
    t = must(t, "function rsPaint(){const done=S.rs>=RS.length,card=$('#rcard');if(!card)return;", "function rsPaint(){const done=S.rs>=RS.length,card=$('#rcard');if(!card)return;if(done){render();return}")
    t = must(t, "S.i=2;S.fresh=true;S.edit={brand:true,hours:true}", "S.i=STEPS.indexOf('verify');S.fresh=true;S.edit={brand:true,hours:true}")
    t = must(t, " S.fresh=false;\n if(fresh)typeHeading()", " S.fresh=false;if(!fresh)document.querySelectorAll('.fade').forEach(x=>x.classList.remove('fade'));\n if(fresh)typeHeading()")
    t = must(t, "const next=()=>go(S.i+1),back=()=>go(S.i-1);", "const next=()=>{if(STEPS[S.i]==='__LASTID__'){openDash();return}go(S.i+1)},back=()=>go(S.i-1);")
    t = must(t, "const GROUPS=['Discover','Verify','Services','Meet your agent','Review','Go live'];", "const GROUPS=['Find','Verify','Agent','Set up'];")
    t = must(t, "const STEPS=['find','research','verify','rules','voice','review','live'];", "const STEPS=['find','research','locate','verify','agent','services'].concat(__LAST__);")
    t = must(t, "const GI={find:0,research:0,verify:1,rules:2,voice:3,review:4,live:5};", "const GI={find:0,research:0,locate:1,verify:1,agent:2,services:3,done:4};")
    t = must(t, "const head=(t,s)=>`${chip()}<h1", "const head=(t,s)=>`<h1")
    t = must(t, " $('#bar').style.width=(id==='live'?100:(GI[id]+(id==='research'?.6:.5))/6*100)+'%';\n", "")
    t = must(t, '<header class="hdr"><div class="logo">Tringg</div></header>', '<header class="hdr"><div class="logo">Tringg</div>${stepper()}<span></span></header>')
    t = must(t, "const chip=()=>", '''const stepper=()=>{const g=GI[STEPS[S.i]];return `<nav class="stp" aria-label="Progress">${GROUPS.map((n,k)=>`${k?`<span class="stp-l ${k<=g?'done':''}"></span>`:''}<span class="stp-s ${k<g?'done':k===g?'on':''}" ${k===g?'aria-current="step"':''}><span class="n">${k<g?ic('check',13):k+1}</span>${n}</span>`).join('')}</nav><span class="stp-m">Step ${Math.min(g+1,GROUPS.length)} of ${GROUPS.length} · ${GROUPS[Math.min(g,GROUPS.length-1)]}</span>`};
const chip=()=>''')
    # reading your listings
    t = must(t, "${head(done?'Here’s what I learned.':'Teaching your host…',done?'You’ll confirm each detail next. Nothing goes live until you say so.':'Learning from public listings so your first call sounds like staff.')}", "${head(done?'Here’s what I found.':'Reading your listings…')}")
    t = must(t, '<div class="avw"><i class="ring"></i><i class="ring"></i><i class="ring"></i><div class="av">${esc((S.d.brand||\'T\')[0].toUpperCase())}</div><div class="orbit"></div></div>', '<div class="avw2"><video src="__HERO__" autoplay muted loop playsinline aria-hidden="true"></video></div>')
    t = must(t, '  <div class="tick mono" aria-hidden="true"><em>now reading</em><span id="tk"></span></div>\n', '')
    t = must(t, "foot:footer({ok:done,why:'Almost there…',next:'Review'})", "foot:footer({ok:done,next:'Continue'})")
    t = must(t, "h.dataset.t='Here’s what I learned.'", "h.dataset.t='Here’s what I found.'")
    t = must(t, "card.classList.toggle('done',done);", "card.classList.toggle('done',done);const hv=$('.avw2 video');if(hv&&done)hv.pause();")
    t = must(t, '<div class="rlist">', '<div class="rlist">', count=1)
    t = must(t, "const OUTLETS=[", "const PHOTOS=__PHOTOS__;const phStrip=()=>PHOTOS.length?`<div class=\"phs\" style=\"grid-template-columns:repeat(${Math.min(PHOTOS.length,3)},1fr)\">${PHOTOS.slice(0,3).map(u=>`<img src=\"${u}\" alt=\"\" style=\"aspect-ratio:${PHOTOS.length<3?'4/3':'1'}\"/>`).join('')}</div>`:'';\nconst OUTLETS=[")
    # details step: short heading, editable FAQs
    t = must(t, "${head('Choose the outlet you’re setting up.','Everything’s pre-filled. Just confirm it’s right.')}", "${head('Check your details.')}")
    t = must(t, "VIEWS.verify=()=>{const o=S.o,d=S.d,e=S.edit;", '''VIEWS.verify=()=>{const o=S.o,d=S.d,e=S.edit;
 const CATN=[['general','General'],['res','Reservation'],['ord','Ordering'],['catering','Catering'],['music','Music events']],byC=c=>o.faqs.map((f,i)=>[f,i]).filter(x=>(x[0][2]||'general')===c);
 const faqView=`<div class="v">${o.faqs.length?CATN.map(c=>byC(c[0]).length?`<div class="faqh"><span class="ts-cat2 c-${c[0]}">${c[1]}</span></div>`+byC(c[0]).map(x=>`<div class="faq"><b>${esc(x[0][0])}</b><span>${esc(x[0][1])}</span></div>`).join(''):'').join(''):'<small>None yet</small>'}</div>`;
 const faqEd=`<div class="full">${CATN.map(c=>`<div class="faqh"><span class="ts-cat2 c-${c[0]}">${c[1]}</span></div>`+byC(c[0]).map(x=>`<div class="faqe"><input class="in" value="${esc(x[0][0])}" aria-label="Question" onchange="faqSet(${x[1]},0,this.value)"/><textarea class="ta" rows="2" aria-label="Answer" onchange="faqSet(${x[1]},1,this.value)">${esc(x[0][1])}</textarea><button class="lnk g" style="align-self:flex-start" onclick="faqDel(${x[1]})">Remove</button></div>`).join('')+`<button class="btn line sm" style="margin-bottom:14px" onclick="faqAdd('${c[0]}')">Add a question</button>`).join('')}</div>`;''')
    t = must(t, "${e.brand?brand:''}</div>", "${e.brand?brand:''}${PHOTOS.length&&!e.brand?`<div class=\"full\" style=\"margin-top:4px\">${phStrip()}</div>`:''}</div>")
    t, n = re.subn(r'<div class="row"><label>Answers</label>.*?<span></span></div>', '''<div class="row"><label>FAQs</label>${e.faq?'<span></span>':faqView}<button class="lnk" onclick="tog('faq')">${e.faq?'Done':'Edit'}</button>${e.faq?faqEd:''}</div>''', t, count=1, flags=re.S)
    assert n == 1
    t = must(t, "function tog(k){S.edit[k]=!S.edit[k];render()}", "function tog(k){if(k==='faq'&&S.edit.faq){S.o.faqs=S.o.faqs.filter(f=>f[0].trim()&&f[1].trim());faqSync()}S.edit[k]=!S.edit[k];render()}")
    t = must(t, "days:[1,1,1,1,1,1,1]});S.rs=0}", "days:[1,1,1,1,1,1,1]});S.rs=0;TS.set(x=>{x.d.brand=o.short||o.name;x.d.outlet={name:o.short||o.name,area:o.area,addr:o.addr};x.d.faqs=(o.faqs||[]).map(f=>f.slice())})}")
    t = cut(t, '/* 03 · reservation: the real six rules */', 'function copyNum(b)', NEW_VIEWS)
    c1 = (v, w, su) in (('C', '1', ''), ('C', '3', 'golive'))
    t = t.replace('__LAST__', "['done']" if c1 else '[]').replace('__LASTID__', 'done' if c1 else 'services').replace('__SVCNEXT__', 'Continue' if c1 else 'Open dashboard')
    t = t.replace('__PHOTOS__', json.dumps(PHOTOS))
    t = t.replace('__HERO__', HERO).replace('__TICON__', TICON)
    if voice:
        t = t.replace('</body>', '<script>' + CTX_JS + '</script></body>') if '</body>' in t else t + '<script>' + CTX_JS + '</script>'
    if jr == '7':
        t = t.replace('</body>', '<script>' + NEWO_JS + '</script></body>')
    if jr in ('8', '9'):
        t = must(t, "<h1 class=\"rdy-h\">Your outlet is ready.</h1>", "<h1 class=\"rdy-h\">Your outlets are created.</h1>")
        t = must(t, "<p>${esc(n)} is created and knows your restaurant.</p>", "<p>${esc(n)} is created and knows your restaurant.<small>All your outlets are created. The others stay locked until billing is on.</small></p>")
        t = must(t, "<p>Set up one service to go live.<small>Enquiries, Reservations or Ordering.</small></p>", "<p>Set up your first outlet.<small>Then unlock the rest yourself, or invite each manager to set up their own.</small></p>")
        t = t.replace('</body>', '<style>' + (here / 'setup' / 'tringg-ds.css').read_text(encoding='utf-8') + OB_DS_CSS + '</style><script>document.body.classList.add("h10")</script></body>')
    return t


# ───────────────────────── dashboard ─────────────────────────
PROTO_PANEL = '''<div class="proto"><div class="proto-l">Prototype</div><div class="proto-seg" style="grid-template-columns:repeat(2,1fr)"><button onclick="resetDash()">Start over</button><button onclick="loadReady()">Sample data</button></div></div>
   <div class="proto"><div class="proto-l">Plan</div><div class="proto-seg" style="grid-template-columns:repeat(3,1fr)"><button class="${!TS.active()?'on':''}" onclick="TS.setPlan('none')">None</button><button class="${TS.get().trial?'on':''}" onclick="TS.setPlan('trial')">Trial</button><button class="${TS.get().sub?'on':''}" onclick="TS.setPlan('sub')">Paid</button></div></div>'''

OVERVIEW_FRESH = r'''function vOverviewFresh(){const mo=DB.mods,G=h=>`<div class="goff">${h}</div>`,T=(ic,c,l,k)=>{const h=stat(ic,c,'0',l);return k&&!mo[k]?G(h):h;};
  return `<div class="scroll"><div class="page"><div class="lbl">${S.outlet==='all'?'All outlets':esc(ON(S.outlet).name)}</div>
   <div class="stats">${T('cal','ic-mint','Today’s bookings','res')}${T('bagL','ic-mint','Orders today','ord')}${T('clock','ic-coral','Pending now')}${T('phoneL','ic-grey','Calls today')}</div>
   <div class="ov-grid"><div class="col"><div class="card"><div class="card-h"><div class="h2">Pending requests</div></div><div class="card-b"><div class="soft-empty">No pending requests</div></div></div></div>
   <div class="col"><div class="card agent"><div class="agent-h"><div class="agent-av">${BRAND.agent[0]}</div><div><div class="agent-n">${esc(BRAND.agent)}</div><div class="agent-s">${[window.TS_ENQ||'Enquiries',mo.res?'Reservation':null,mo.ord?'Ordering':null].filter(Boolean).join(' · ')}</div></div></div>
    <div class="agent-stats"><div><div class="v">0</div><div class="l">Calls today</div></div><div><div class="v">0</div><div class="l">Avg duration</div></div><div><div class="v">0%</div><div class="l">Success rate</div></div></div></div>
    <div class="card"><div class="card-h"><div class="h3">Recent calls</div></div><div class="card-b" style="padding-top:8px"><div class="muted small">No calls yet</div></div></div></div></div></div></div>`;}
'''

BOOT = r'''/* setup prototypes: one location, empty to start, driven by the shared setup state */
(function(){
 const PRIMARY='wl';const FRESH_OUT=/^[3456789]$/.test(window.TS_JOURNEY)?['wl']:['wl','wp','nv'];ROLE_OUT.owner=FRESH_OUT;SC.wl=.4;let FULL=false;let CUR=PRIMARY;const SNAP={};
 const hasSvc=st=>Object.keys(st.done||{}).some(k=>/^(res|ord)\\./.test(k)&&st.done[k]);
 TS.outletSet=id=>FULL||(id===CUR?hasSvc(TS.get()):!!SNAP[id]&&hasSvc(SNAP[id]));TS.isFull=()=>FULL;
 TS.beforeOutlet=to=>{if(FULL||to==='all'||to===CUR)return;SNAP[CUR]=JSON.parse(JSON.stringify(TS.get()));const cur=TS.get(),n=SNAP[to]||(()=>{const f=TS.blank();f.d.agent=JSON.parse(JSON.stringify(cur.d.agent));f.d.brand=cur.d.brand;f.d.faqs=JSON.parse(JSON.stringify(cur.d.faqs));f.d.outlet={name:cur.d.outlet?cur.d.outlet.name:cur.d.brand,area:ON(to).short};f.sub=cur.sub;f.trial=cur.trial;if(cur.sub)f.done['go.sub']=true;return f;})();CUR=to;S.setupCollapsed=false;TS.swap(n);};
 function initFresh(){FULL=false;S.setupCollapsed=false;ROLE_OUT.owner=FRESH_OUT;applyRole(true);loadScenario('off');applyRole();TS.cfg.outlets=1;
  DB.k='setup';SCEN.setup={t:'Setup',h:''};DB.res=[];DB.calls=[];DB.orders=[];DB.held=[];DB.taxes=[];S.res.sel=null;S.route='overview';S.outlet=PRIMARY;S.ordOutlet=PRIMARY;S.dd=false;}
 TS.nav=r=>go(r);TS.cfg.outlets=1;
 TS.host.render=()=>render();TS.host.phone=()=>{if(S.outlet==='all')S.outlet=CUR;S.set='phone';S.sdlg=true;S.ch=null;render();};TS.host.collapse=()=>{S.setupCollapsed=true;render();};TS.host.expand=()=>{S.setupCollapsed=false;S.growSetup=true;go('overview');};
 window.applyTS=function(){const s=TS.get(),d=s.d,done=k=>!!s.done[k],sv=d.svc,p=d.pay,t=d.tax;
  if(FULL){DB.subscribed=TS.active();BRAND.agent=d.agent.name;if(DB.agents[0])DB.agents[0].n=d.agent.name;syncMods();return;}
  OUTLETS_ALL.forEach(o=>{DB.om[o.id]={res:!!s.svc.res,ord:!!s.svc.ord};});
  MODS.res=!!s.svc.res;MODS.ord=!!s.svc.ord;DB.caps.res=!!s.svc.res;DB.subscribed=TS.active();
  if(!window.TS_JOURNEY)DB.menuState=done('ord.menu')?'live':'none';if(!window.TS_JOURNEY)DB.menuSource=done('ord.menu')?({google:'Google profile',square:'Square POS',pos:'Your POS',web:'Website',agg:'Delivery app',upload:'Uploaded menu',scratch:'Built in Tringg'}[d.menu.src]||'Imported'):null;
  if(!window.TS_JOURNEY)DB.taxOk=done('ord.tax');if(!window.TS_JOURNEY)DB.taxes=done('ord.tax')&&t.on?[{id:'t1',type:t.type,n:t.n,on:t.app,base:t.base,calc:t.calc,vt:t.vt,v:t.v,ch:t.ch,delfee:!!t.delfee,outs:[CUR]}]:[];
  if(!window.TS_JOURNEY)DB.payOk=done('ord.pay');if(!window.TS_JOURNEY)DB.stripe=p.conn?'active':'none';if(!window.TS_JOURNEY)DB.payPick={call:p.pick!=='store',store:p.pick!=='online'};
  if(!window.TS_JOURNEY)DB.cod=Object.assign({},DB.cod,{capOn:!!p.capOn,cap:p.cap,repeatOn:!!p.repeatOn,repeatN:p.repeatN});if(!window.TS_JOURNEY)DB.payFall={pk:!!p.fbPk&&p.pick==='both',dl:!!p.fbDl&&(!!p.capOn||!!p.repeatOn)};
  if(!window.TS_JOURNEY)OUTLETS_ALL.forEach(o=>{if(o.id===CUR&&done('ord.svc')){DB.svc[o.id]={set:true,del:!!sv.del,pick:!!sv.pick,prep:sv.pick?sv.prep:null,rad:sv.del?{mi:sv.mi,fee:sv.fee,min:sv.min,eta:sv.eta}:null};DB.deliveryMode[o.id]=sv.del?'radius':null;}
   else DB.svc[o.id]={set:false,del:false,pick:false,prep:null,rad:null};});
  if(!window.TS_JOURNEY)DB.serviceSet=done('ord.svc');DB.orderingOn=(window.TS_JOURNEY&&window.JR?JR.anyLiveAny():TS.ready('ord'))&&DB.subscribed;DB.caps.ord=DB.orderingOn;
  BRAND.agent=d.agent.name;BRAND.name=d.brand||BRAND.name;
  const ou=OUTLETS_ALL.find(o=>o.id===CUR);if(d.outlet&&ou){const a=(d.outlet.area||'').split(',')[0];ou.name=d.outlet.name+(a?' · '+a:'');ou.short=a||ou.short;}
  if(DB.agents[0]){const A=DB.agents[0];A.n=d.agent.name;A.voice=({allie:'ishita',marcus:'sunny',leo:'sunny'})[d.agent.voice]||d.agent.voice||A.voice;if(d.agent.greet)A.greet=d.agent.greet;}
  syncMods();};
 window.resetDash=()=>{TS.reset();TS.dr={open:false,seen:false};TS.drawer(false);CUR=PRIMARY;Object.keys(SNAP).forEach(k=>delete SNAP[k]);initFresh();applyTS();render();};
 /* one state with everything set up and data for reservations and orders */
 window.loadReady=()=>{FULL=true;TS.fill();ROLE_OUT.owner=null;applyRole(true);loadScenario('live');applyRole();DB.k='live';
  BRAND.agent=TS.get().d.agent.name;if(DB.agents[0])DB.agents[0].n=BRAND.agent;DB.orders.forEach(o=>{if(['#2045','#2050','#2051'].includes(o.id))o.outlet='wl';});TS.cfg.outlets=OUTLETS.length;S.outlet=PRIMARY;S.route='overview';S.dd=false;S.res.sel='R-311';S.orders.sel=null;S.orders.tab='pending';render();};
 initFresh();
 TS.on(()=>{applyTS();render();});
 window.addEventListener('message',e=>{const m=e.data;if(!m||!m.tringg)return;
  if(m.tringg==='enter'){S.route='overview';S.outlet=PRIMARY;S.dd=false;render();scrollTo(0,0);if(TS.welcome==='3'&&TS.setup!=='golive'&&!TS.welcomed&&!TS.allDone()){TS.welcomed=true;setTimeout(()=>TS.showWelcome(),350);}
   if(TS.setup==='drawer'&&!TS.dr.seen&&!TS.allDone()){TS.dr.seen=true;setTimeout(()=>TS.drawer(true),350);}}
  if(m.tringg==='ready'){S.route='overview';loadReady();}});
 applyTS();TS.hello();
 if(window.TS_FLOW&&!window.TS_JOURNEY)setTimeout(()=>TS.set(x=>{x.done['enq.faq']=true;}),0);
 if(/^[12]$/.test(window.TS_SD)&&!window.TS_FLOW)setTimeout(()=>{loadReady();S.outlet='all';S.set='ord';S.sdlg=true;S.dd=false;render();},0);
 if(window.TS_SD==='page')setTimeout(()=>{loadReady();S.outlet='all';S.set='ord';S.route='settings';S.dd=false;render();},0);
})();
render();
'''


def build_dashboard(v, w='1', su='', sd='', dash='', enq='', flow='', jr='', voice=''):
    t = DB
    t = must(t, '<script>\n', engine_tag(v, w, su, sd, dash, enq, flow, jr) + '<script>\n')
    # one setup surface, no sidebar checklist
    t = must(t, "function renderChk(){if(S.outlet==='all'||!DB.mods.ord)return '';", "function renderChk(){if(TS.variant==='C'&&(S.setupCollapsed||TS.setup==='drawer'))return TS.railWidget();return '';")
    # the phone number in the top pill picked up a phone-mockup style
    t = must(t, '.live .ph{font-family:"JetBrains Mono",monospace;font-size:13px;color:#eee}', '.live .ph{font-family:"JetBrains Mono",monospace;font-size:13px;color:#eee;width:auto;border:0;border-radius:0;background:none;box-shadow:none;overflow:visible}')
    # one global "go live" pill, on every page
    t = must(t, "${S.route==='overview'?`${DB.subscribed?`<div class=\"live\"><span class=\"d\"></span>", "${true?`${(DB.subscribed&&TS.get().done['go.fwd'])?`<div class=\"live\"><span class=\"d\"></span>")
    t, n = re.subn(r'<div class="live"><span class="d" style="background:#E9B44C"></span>\$\{BRAND\.agent\} isn’t active.*?onclick="openSub\(\)">Subscribe</button></div>', '${TS.pillHTML()}', t, count=1, flags=re.S)
    assert n == 1
    t = must(t, "function openSub(){S.modal={t:'sub'};renderOverlay();}", "function openSub(){TS.open('go','sub');}")
    t = must(t, "function capGo(){if(!DB.subscribed){openSub();return;}go('agents');openAgent(null,'tools');}", "function capGo(){TS.open('ord');}")
    t, n = re.subn(r'const subCta=what=>.*?\n', "const subCta=what=>`<div class=\"scroll\"><div class=\"page\" style=\"max-width:820px\"><div class=\"card\"><div class=\"empty\" style=\"padding:48px 24px\"><div class=\"empty-i\">${I.phoneL}</div><div class=\"empty-t\">Go live to see ${what.toLowerCase()}</div><div style=\"margin-top:12px\"><button class=\"btn btn-dark\" onclick=\"TS.open('go','sub')\">Go live</button></div></div></div></div></div>`;\n", t, count=1)
    assert n == 1
    # switching things on from other screens must respect the setup state
    t = must(t, "const on=anyO&&DB.k!=='off'&&DB.subscribed;DB.orderingOn=on;", "const on=anyO&&DB.subscribed&&TS.ready('ord');DB.orderingOn=on;")
    t = must(t, "function toggleOrd(){if(!DB.caps.ord&&!DB.subscribed){openSub();return;}", "function toggleOrd(){if(!DB.caps.ord&&!DB.subscribed){openSub();return;}if(!DB.caps.ord&&!TS.ready('ord')){TS.open('ord');return;}")
    # no question-mark tooltips: a single hint line under the label instead
    t, n = re.subn(r'const tip=t=>`<span class="ti".*?</span></span>`;', lambda m: "const tip=t=>'';const tip1=t=>String(t).split(/(?<=[.!?])\\s/)[0];", t, count=1, flags=re.S)
    assert n == 1
    t, n = re.subn(r"const orow=\(label,tp,ctl,sub\)=>.*?\n", lambda m: "const orow=(label,tp,ctl,sub)=>`<div class=\"tg\"><div class=\"tx\"><div class=\"fl\">${label}</div>${sub?`<div class=\"fh\">${sub}</div>`:tp?`<div class=\"fh fh1\">${esc(tip1(tp))}</div>`:''}</div>${ctl}</div>`;\n", t, count=1)
    assert n == 1
    t = must(t, '</style>', '.fh1{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:560px}.btn-dark{transition:transform .15s,box-shadow .15s,background .12s}.btn-dark:hover:not(:disabled){transform:translate(-2px,-2px);box-shadow:3px 4px 0 #fff,3px 4px 0 1.5px #111}</style>')
    # a single outlet shows that outlet only: no all-outlets billing, team, exceptions or other-outlet notes
    t = must(t, "const nav=roleNav(S.outlet==='all'?SETNAV_ALL:SETNAV_ONE);", "const nav0=roleNav(S.outlet==='all'?SETNAV_ALL:SETNAV_ONE),nav=(S.outlet!=='all'&&OUTLETS.length>1)?nav0.map(g=>[g[0],g[1].filter(i=>!['billing','team'].includes(i[0]))]).filter(g=>g[1].length):nav0;")
    t = must(t, '<div class="scope-note">${S.outlet===\'all\'', '<div class="scope-note" ${OUTLETS.length>1?\'\':\'hidden\'}>${S.outlet===\'all\'')
    t = must(t, "`<div class=\"sep\"></div><div class=\"fl\">Outlets that differ${tip('An outlet can do the opposite of the main setting.')}</div>`+", "(one?'':`<div class=\"sep\"></div><div class=\"fl\">Outlets that differ</div>`)+")
    t = must(t, "(exc.length?`<div class=\"tblw\">", "(one?'':exc.length?`<div class=\"tblw\">")
    t = must(t, "(rest.length?`<div class=\"frow\"", "(!one&&rest.length?`<div class=\"frow\"")
    t = must(t, "(one&&txAll.length>tx.length?", "(false?")
    t = must(t, "(one?orow('This outlet'", "(one&&OUTLETS.length>1?orow('This outlet'")
    t = must(t, "function svcShared(one){if(!one)return '';", "function svcShared(one){if(!one||OUTLETS.length<2)return '';")
    t = must(t, '/ outlet / month', "${OUTLETS.length>1?'/ outlet / month':'/ month'}")
    a = t.index(" faq:()=>sH('FAQ / Knowledge'")
    b = t.index("\n ord:()=>ordPage(),", a)
    t = t[:a] + " faq:()=>sH('FAQ / Knowledge','')+TS.faqPage()," + t[b:]
    t = must(t, "<button class=\"btn btn-dark\" onclick=\"toast('Log missed booking')\">${I.plus} Log missed booking</button>", "<button class=\"btn btn-dark\" onclick=\"toast('New booking')\">${I.plus} New booking</button>")
    t, n = re.subn(r'<div class="live"><span class="d"></span>\$\{BRAND\.agent\} is live — try it.*?\$\{I\.copy\}</button></div>', '', t, count=1, flags=re.S)
    assert n == 1
    t = must(t, "(DB.subscribed&&TS.get().done['go.fwd'])?", "DB.subscribed?")
    t = must(t, "  renderOverlay();\n  if(_keep)", "  renderOverlay();if(S.route==='overview')ovEnhance();if(window.TS&&TS.dashAnim)TS.dashAnim();if(window.TS&&TS.fwdNudge)TS.fwdNudge();\n  if(_keep)")
    t = must(t, ":!DB.subscribed?'':!DB.orderingOn?'<span class=\"bdg new\">Set up</span>'", ":!TS.ready('ord')?'<span class=\"bdg new\">Set up</span>':!DB.subscribed?'':!DB.orderingOn?'<span class=\"bdg new\">Set up</span>'")
    t = must(t, "b=!DB.mods.res?'<span class=\"bdg off\">Off</span>':!DB.subscribed?'':p?", "b=!DB.mods.res?'<span class=\"bdg off\">Off</span>':!TS.ready('res')?'<span class=\"bdg new\">Set up</span>':!DB.subscribed?'':p?")
    # the Orders header switches belong to the live view only
    t = must(t, "S.route==='orders'&&DB.orderingOn", "S.route==='orders'&&DB.orderingOn&&TS.get().done['go.fwd']", count=3)
    if sd == 'page':
        # Payment link becomes its own settings page instead of a preview inside Payments
        t = must(t, "['ord-pos','POS connection']]]", "['ord-plink','Payment link'],['ord-pos','POS connection']]]", count=2)
        t = must(t, "'ord-pos':'pos',", "'ord-pos':'pos','ord-plink':'card',")
        t = must(t, "!['ord-pay','ord-pos'].includes(k)", "!['ord-pay','ord-pos','ord-plink'].includes(k)")
        t = must(t, " 'ord-pos':()=>S.outlet!=='all'?posOne():SET._posAll(),", " 'ord-plink':()=>sH('Payment link','What callers get after an order: the text messages and the payment page the link opens. The page shows your restaurant’s name, not Tringg’s.','all')+plCard(),\n 'ord-pos':()=>S.outlet!=='all'?posOne():SET._posAll(),")
        t = must(t, "<button class=\"btn btn-line btn-sm\" onclick=\"S.plOpen=!S.plOpen;render()\">${S.plOpen?'Hide preview':'Preview'}</button>", "<button class=\"btn btn-line btn-sm\" onclick=\"S.set='ord-plink';render()\">Open</button>")
        t = must(t, " if(S.plOpen)P.pay+=plCard();\n", "\n")
    t = must(t, "function go(r){S.route=r;", "function go(r){if(/^[12]$/.test(window.TS_SD)&&r==='settings'){S.sdlg=true;S.nav=false;S.acct=false;render();return;}S.route=r;")
    t = must(t, "\n ord:()=>ordPage(),", "\n ord:()=>/^[12]$/.test(window.TS_SD)?ordRows():ordPage(),")
    t = must(t, "renderOverlay();if(S.route==='overview')ovEnhance();", "renderOverlay();if(S.route==='overview')ovEnhance();if(/^[12]$/.test(window.TS_SD))sdRender();")
    # prototype panel
    a = t.index('<div class="proto"><div class="proto-l">Prototype state</div>')
    b = t.index('Subscribed</button></div></div>', a) + len('Subscribed</button></div></div>')
    t = t[:a] + PROTO_PANEL + t[b:]
    t = must(t, "${DB.svc[x.id].set!==true?'<span class=\"odd-new\">New</span>':''}", "${TS.outletSet(x.id)?'':'<span class=\"odd-new\">Set up</span>'}")
    t = must(t, "function pickOutlet(id){", "function pickOutlet(id){TS.beforeOutlet(id);if(S.route!=='settings')S.route='overview';")
    # auto-accept: visible on the Orders page (what it is, what it does), per outlet and across outlets
    t = must(t, "&&!(ON(S.outlet).pos&&DB.posSync)?`<button class=\"pos-sw", "&&false?`<button class=\"pos-sw")
    t = must(t, "return `<div class=\"work\">${mixBanner('ord')}${tiles}${heldStrip()}", "return `<div class=\"work\">${mixBanner('ord')}${aaStrip()}${tiles}${heldStrip()}")
    t = must(t, "<span class=\"it-n\">${esc(o.name)} ${spill(o.state)} ", "<span class=\"it-n\">${esc(o.name)} ${spill(o.state)} ${autoPill(o)} ")
    t = must(t, "function renderOrders(){", AA_JS + "\nfunction renderOrders(){")
    t = must(t, "orow('Auto-accept orders','On: orders go straight to the kitchen. Off: someone accepts each one in Orders.',otog(DB.aaDefault,'Auto-accept orders','aaGlobal()',!own))+", "(one?orow('Auto-accept at '+esc(on.short),'On: orders skip approval. Off: you accept each one in Orders.',otog(!!DB.autoAccept[o],'Auto-accept at this outlet',\"aaTog('\"+o+\"')\"))+'<div class=\"sep\"></div>':'')+orow(one?'Default for all outlets':'Auto-accept orders','On: orders go straight to the kitchen. Off: someone accepts each one in Orders.',otog(DB.aaDefault,'Auto-accept orders','aaGlobal()',!own))+")
    # pickup & delivery as two clear tiles; outlets overview and taxes without the long tables
    a = t.index("  orow('Pickup','The agent quotes this prep time")
    b = t.index("  (v.del&&!deliveryPayable()?`<div class=\"banner b-amber\"", a)
    t = t[:a] + "  psTiles(o,v,mode,z,pauseCtl)+\n" + t[b:]
    t = must(t, "if(!one)h+=ordTable();", "if(!one)h+=ordTable2();")
    a = t.index("(!one&&txAll.some(t=>t.outs.length<OUTLETS_ALL.length)?")
    z = t.index("when you edit it.</div>`:'')+", a) + len("when you edit it.</div>`:'')+")
    t = t[:a] + t[z:]
    t = must(t, "(t.vt==='%'?t.v+'%':'$'+t.v)+' · '+esc(t.type)+' · '+(one?'applies here':txScope(t)))).join('<div class=\"sep\"></div>')", "(t.vt==='%'?t.v+'%':'$'+t.v)+' · '+esc(t.type)+' · '+(one?'applies here':`<button class=\"u-link\" onclick=\"S.txo=S.txo||{};S.txo['${t.id}']=!S.txo['${t.id}'];render()\">${txScope(t)} ${S.txo&&S.txo[t.id]?'▴':'▾'}</button>`))+(!one&&S.txo&&S.txo[t.id]?txChips(t):'')).join('<div class=\"sep\"></div>')")
    # settings, all outlets: every outlet row opens that outlet's Ordering settings
    t = must(t, "function ordTable(){", "function goOrd(id,sec){S.set='ord';pickOutlet(id);if(sec)setTimeout(()=>{const e=document.getElementById('ordsec-'+sec);if(e)e.scrollIntoView({block:'start',behavior:'smooth'})},80);}\nfunction ordTable(){")
    t = must(t, """return `<tr><td style="font-weight:600">${esc(x.name)}</td><td>${live?pill('p-green','Taking orders'):pill('p-amber','Setup '+(4-m.length)+' of 4')}</td><td class="small">${m.length?m.map(k=>nm[k]).join(' · '):'Nothing left'}</td></tr>`;""",
             """return `<tr class="orow-go" onclick="goOrd('${x.id}')"><td style="font-weight:600">${esc(x.name)}</td><td>${live?pill('p-green','Taking orders'):pill('p-amber','Setup '+(4-m.length)+' of 4')}</td><td class="small">${m.length?m.map(k=>`<button class="u-link" onclick="event.stopPropagation();goOrd('${x.id}','${k}')">${nm[k]}</button>`).join(' · '):'Nothing left'}</td><td style="text-align:right"><span class="u-link">Open ›</span></td></tr>`;""")
    t = must(t, "<thead><tr><th>Outlet</th><th>Status</th><th>Still to do</th></tr></thead>", "<thead><tr><th>Outlet</th><th>Status</th><th>Still to do</th><th></th></tr></thead>")
    t = must(t, """<td>${pill('p-grey','Ordering off')}</td><td class="small">${isOwner()?`<button class="u-link" onclick="setOm('${x.id}','ord')">Turn on</button>`:'Ask the owner to turn it on'}</td></tr>`""", """<td>${pill('p-grey','Ordering off')}</td><td class="small">${isOwner()?`<button class="u-link" onclick="setOm('${x.id}','ord')">Turn on</button>`:'Ask the owner to turn it on'}</td><td></td></tr>`""")
    t = must(t, '</style>', ''+AA_CSS+'.orow-go{cursor:pointer}.orow-go:hover td{background:var(--sunken)}</style>')
    t = must(t, '</style>', '.btn-dark{background:#4FC2B4;color:#06332D;font-weight:600;border:1.5px solid #111}.btn-dark:hover:not(:disabled){background:#4FC2B4;color:#06332D}.btn-dark:hover:not(:disabled){box-shadow:3px 4px 0 #111}.odd-new{background:#DDF2EE;color:#1F6E62}</style>')
    # modules: a service that is off offers to add itself; one that isn't set up shows its steps in place
    t = must(t, '''onclick="goSet('mods')">Turn on</button>''', '''onclick="TS.add('${m}')">Add ${m==='ord'?'ordering':'reservations'}</button>''')
    t = must(t, "const VIEWS={overview:vOverview,reservations:modG(gate(vReservations,'Table requests and bookings'),'res'),orders:modG(gate(vOrders,'Phone orders'),'ord'),",
             "const modT=(fn,m)=>()=>{if(!DB.mods[m])return greyed(fn(),m);if(!TS.ready(m))return TS.panel(m);if(!TS.active()||(!window.TS_FLOW&&!TS.get().done['go.fwd']))return TS.readyPage(m);return fn();};\nconst VIEWS={overview:vOverview,reservations:modT(vReservations,'res'),orders:modT(vOrders,'ord'),")
    # overview: one setup block per variant, above the numbers
    t = must(t, "function vOverview(){\n  if(!DB.subscribed)return vOverviewFresh();", "function vOverview0(){")
    t = cut(t, 'function vOverviewFresh(){', 'function vOverview0(){', OVERVIEW_FRESH + '''function vOverview(){
  const first=(me().n||'').split(' ')[0];TS.cfg.user=first||'there';
  const FULL=TS.isFull(),PRIMARY='wl';
  const un=OUTLETS.filter(o=>!TS.outletSet(o.id)),other=!FULL&&S.outlet==='all'&&un.length>0&&!/^[2345678]$/.test(window.TS_JOURNEY);
  const stripe=other?`<div class="ts-stripe"><span><b>${OUTLETS.length-un.length} of ${OUTLETS.length} outlets set up</b><br><small>Choose an outlet to set up next so it can take calls.</small></span><button class="ts-btn sm" onclick="TS.chooseOutlet(OUTLETS.filter(o=>!TS.outletSet(o.id)),'pickOutlet')">Set up an outlet</button></div>`:'';
  if(S.outlet==='all'&&!FULL&&!/^[2345678]$/.test(window.TS_JOURNEY)){const h=DB.subscribed?vOverview0():vOverviewFresh();return h.replace(/<div class="lbl">[^<]*<\\/div>/,()=>stripe);}
  if((window.TS_DASH?!TS.active():TS.totals().done===0)&&!TS.allDone())return `<div class="scroll"><div class="page">${stripe}${TS.overviewTop()}</div></div>`;
  const h=DB.subscribed?vOverview0():vOverviewFresh();return h.replace(/<div class="lbl">[^<]*<\\/div>/,()=>stripe+TS.overviewTop());}
function ovEnhance(){document.querySelectorAll('#view .ov-grid .card:not(.agent)').forEach(c=>{const h=c.querySelector('.card-h');if(!h||h.querySelector('.ov-t'))return;const k=(h.textContent||'').trim().slice(0,24);if(S.ovC&&S.ovC[k])c.classList.add('ov-c');const b=document.createElement('button');b.className='ov-t';b.setAttribute('aria-label','Collapse');b.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg>';b.onclick=e=>{e.stopPropagation();const on=c.classList.toggle('ov-c');S.ovC=S.ovC||{};S.ovC[k]=on;};h.appendChild(b);});}
''')
    t = must(t, '''onclick="goSet('mods')">Turn on ordering</button>''', '''onclick="TS.add('ord')">Turn on ordering</button>''')
    a = t.index("  else if(!DB.orderingOn){const st=setupSteps().filter(x=>!x.opt);const d=st.filter(x=>x.done).length;")
    b = t.index('  h+=`<div class="ov-grid">', a)
    t = t[:a] + t[b:]
    # no value means 0, not a dash
    t = must(t, "${live?'2:34':'1:04'}", "${live?'2:34':DB.calls.filter(inScope).length?'1:04':'0'}", count=2)
    t = must(t, "${live?'81%':'67%'}", "${live?'81%':DB.calls.filter(inScope).length?'67%':'0%'}", count=2)
    t, n = re.subn(r"stat\('([A-Za-z]+)','([a-z-]+)','—'", r"stat('\1','\2','0'", t)
    assert n >= 4, n
    t = must(t, '''font-weight:600">—</div>''', '''font-weight:600">0</div>''', count=3)
    t = must(t, "${live?'16 min':'—'}", "${live?'16 min':'0 min'}")
    t = must(t, "${live&&n?'81%':'—'}", "${live&&n?'81%':'0%'}")
    if jr:
        t = must(t, "if(n[0]==='reservations'){const p=", "if(n[0]==='menu'&&window.JR)b=JR.badge();\n    if(n[0]==='reservations'){const p=")
        t = must(t, "if(/^[12]$/.test(window.TS_SD))sdRender();", "if(/^[12]$/.test(window.TS_SD))sdRender();if(window.JR)JR.bar();")
        t = must(t, '</style>', JR_CSS + '</style>')
        t = must(t, "if(one&&v.set===false)return h+", "if(!window.TS_JOURNEY&&one&&v.set===false)return h+")
        t = must(t, "const more=['acc','pre','lg']", "window.ORD_P=P;const more=['acc','pre','lg']")
        if jr in ('3', '4', '5', '6', '7', '8', '9'):
            t = must(t, "${OUTLETS.length>1?`<button class=\"odi ${S.outlet==='all'?'on':''}\" onclick=\"pickOutlet('all')\">", "${(OUTLETS.length>1||/^[3456789]$/.test(window.TS_JOURNEY))?`<button class=\"odi ${S.outlet==='all'?'on':''}\" onclick=\"pickOutlet('all')\">")
            t = must(t, "const isBrand=()=>S.outlet==='all';", "const isBrand=()=>S.outlet==='all'||OUTLETS.length===1;")
            t = must(t, "${TS.outletSet(x.id)?'':'<span class=\"odd-new\">Set up</span>'}</button>`).join('')).join('')}</div>`;", "${TS.outletSet(x.id)?'':'<span class=\"odd-new\">Set up</span>'}</button>`).join('')).join('')}${window.JR&&JR.lockedList?JR.lockedList():''}${window.JR&&JR.canAdd()?'<button class=\"odi odi-add\" onclick=\"JR.addOutlet()\">+ Add new outlet</button>':''}</div>`;")
        if jr in ('4', '5', '6', '7', '8', '9'):
            t = must(t, "{id:'dr',n:'Drinks',d:'',type:'veg',parent:''}],", "{id:'dr',n:'Drinks',d:'',type:'veg',parent:''}," + menu_extra.CATS + "],")
            t = must(t, "pg:[{outs:OIDS().filter(x=>!['ev','hp'].includes(x)),ch:'p',p:[7]}]})],\n groups:[", "pg:[{outs:OIDS().filter(x=>!['ev','hp'].includes(x)),ch:'p',p:[7]}]})," + menu_extra.ITEMS + "],\n groups:[")
            t = must(t, "opt('o63','Balsamic',0)]}],", "opt('o63','Balsamic',0)]}," + menu_extra.GROUPS + "],")
            t = must(t, "const isBrand=()=>S.outlet==='all'||OUTLETS.length===1;", "const isBrand=()=>S.outlet==='all'||DB.menuState==='draft';")
            t = must(t, "function vMenu(){\n  if(!isBrand()&&DB.menuState!=='live')return ", "function vMenu(){\n  if(false)return ")
            t = must(t, "if(DB.menuState==='none'||S.menu.flow)return `<div class=\"scroll\"><div class=\"page\" style=\"max-width:980px\">${menuFlow()}</div></div>`;", "if(DB.menuState==='none'||S.menu.flow)return `<div class=\"scroll\"><div class=\"page\" style=\"max-width:1320px\">${JR.withArt(`${isBrand()||S.menu.flow?'':JR.menuNote('import')}${isBrand()||S.menu.flow?menuFlow():menuFlow().replace(/<button class=\"src\" onclick=\"startScratch\(\)\">[\\s\\S]*?<\\/button>/,'')}`,'enq')}</div></div>`;")
            t = must(t, "return `<div class=\"scroll\"><div class=\"page\" style=\"padding-bottom:110px\">${draft?draftBanner():''}", "return `<div class=\"scroll\"><div class=\"page\" style=\"padding-bottom:110px\">${isBrand()?'':JR.menuNote('live')}${draft?draftBanner():''}")
            t = must(t, "const pool=DB.items.filter(i=>brand||soldAt(i).includes(o)||true);", "const lo=S.menu.lo||'all',pool=DB.items.filter(i=>brand?(lo==='all'||soldAt(i).includes(lo)):soldAt(i).includes(o));")
            t = must(t, "h+=`${fbar}\n", "h+=`${fbar}${brand?JR.lens(pool.length):''}\n")
            t = must(t, "const SETNAV_ONE=[['PHONE',[['phone','Phone number']]],['OUTLET',[['info','Basic info'],['hours','Outlet hours'],['faq','FAQ / Knowledge']]],", "const SETNAV_ONE=[['PHONE',[['phone','Phone number']]],['OUTLET',[['info','Basic info'],['hours','Outlet hours'],['faq','FAQ / Knowledge']]],['RESERVATIONS',[['res-set','Booking rules']]],")
            t = must(t, "if(all&&!inAll)S.set='ord';if(!all&&inAll&&!SETNAV_ONE.flatMap(g=>g[1]).some(i=>i[0]===S.set))S.set='phone';", "const LAND=/^[89]$/.test(window.TS_JOURNEY)?'ord-svc':null;if(all&&!inAll)S.set=LAND||'ord';if(!all&&inAll&&!SETNAV_ONE.flatMap(g=>g[1]).some(i=>i[0]===S.set))S.set=LAND||'phone';")
            t = must(t, "const SETNAV_ALL=[['PHONE',[['phone-all','Phone numbers']]],", "const SETNAV_ALL=[['PHONE',[['phone-all','Phone numbers']]],['RESERVATIONS',[['res-set','Booking rules']]],")
            t = must(t, "${!DB.mods.ord&&['ord','ord-pos'].includes(i[0])?'off':''}", "${(!DB.mods.ord&&['ord','ord-svc','ord-tax','ord-pay','ord-pos'].includes(i[0]))||(!DB.mods.res&&i[0]==='res-set')?'off':''}")
            t = must(t, "return !DB.mods.ord&&['ord','ord-pos'].includes(S.set)?greyed(c,'ord'):c;", "return !DB.mods.ord&&['ord','ord-svc','ord-tax','ord-pay','ord-pos'].includes(S.set)?greyed(c,'ord'):(!DB.mods.res&&S.set==='res-set'?greyed(c,'res'):c);")
            if jr in ('8', '9'):
                t = must(t, "return (i.v.length>1?'<span class=\"tag\">Size</span> ':'')+(g.length>2", "return (g.length>2")
                t = must(t, "pop:i=>i.pop,oos:i=>soldAt(i).some(x=>i.oos[x]),notype:", "pop:i=>i.pop,sug:i=>i.sug,oos:i=>soldAt(i).some(x=>i.oos[x]),notype:")
                t = must(t, "const FL={all:'All',check:'Needs a check',info:'Missing info',oos:'Out of stock',pop:'Popular',", "const FL={all:'All',check:'Needs a check',info:'Missing info',oos:'Out of stock',pop:'Popular',sug:'Suggested',")
                t = must(t, ".filter(t=>t[0]!=='tax'||isOwner());", ".filter(t=>t[0]!=='tax'||isOwner()).filter(t=>!(DB.menuState==='draft'&&t[0]==='avail'));")
                t = must(t, '<div><div class="k">Locations with a menu</div><div class="v">10 of ${OUTLETS.length}</div></div>', '<div><div class="k">Menu for ${esc(S.outlet===\'all\'?OUTLETS[0].name:ON(S.outlet).name)}</div><div class="v">${pill(\'p-green\',\'Menu found\')}</div></div>')
                t = must(t, "${body}</div></div>${bar}`;}", "${body}${draft?JR.reviewEnd():''}</div></div>${bar}`;}")
            # Menu · Items polish
            t = must(t, "function opLabel(ids){ids=ids||[];", "function opLabel(ids){ids=(ids||[]).filter(x=>OUTLETS.some(o=>o.id===x));")
            t = must(t, "function stockTxt(x){const s=soldAt(x),out=s.filter(o=>x.oos[o]);return out.length?`<span style=\"color:var(--coral-700)\">Out at ${out.length===1?esc(ON(out[0]).short):out.length+' outlets'}</span>`:'<span class=\"muted\">Available</span>';}", "function stockTxt(x){const s=soldAt(x).filter(o=>OUTLETS.some(z=>z.id===o)),out=s.filter(o=>x.oos[o]);return out.length?`<span class=\"stk out\">Out at ${out.length===1?esc(ON(out[0]).short):out.length+' outlets'}</span>`:'<span class=\"stk ok\">Available</span>';}")
            a = t.index("  if(!draft)h+=`<div class=\"card card-p\" style=\"display:flex;gap:24px;align-items:center;flex-wrap:wrap;padding:18px 22px\">")
            z = t.index("  const fbar=`<div style=\"display:flex;gap:10px;position:relative\">", a)
            t = t[:a] + "  const nTyp=pool.filter(i=>i.type==='none').length;h+=JR.menuStatus(pool,ready,draft,F);\n" + t[z:]
            t = must(t, "notype:i=>i.type==='none'};", "notype:i=>i.type==='none',nodesc:i=>!i.desc,noprice:i=>!soldAt(i).length};")
            t = must(t, "notype:'Veg / non-veg not set'};", "notype:'Veg / non-veg not set',nodesc:'Missing description',noprice:'No price'};")
            t = must(t, "<div class=\"h3\">${searching?list.length+' matching item'+(list.length===1?'':'s'):esc(catName(S.menu.cat))}</div>", "<div class=\"h3\">${searching?list.length+' matching item'+(list.length===1?'':'s'):esc(catName(S.menu.cat))}${F!=='all'?`<button class=\"u-link mhead-clear\" onclick=\"S.menu.f='all';render()\">Clear filter</button>`:''}</div>")
            t = must(t, "'Brand menu · '+OUTLETS.length+' outlets'", "'Brand menu · '+OUTLETS.length+(OUTLETS.length===1?' outlet':' outlets')+(DB.menuSource&&!/^Built/.test(DB.menuSource)&&DB.menuState!=='none'?' · Synced '+(DB.lastSync||'4 min ago'):'')")
            t = must(t, "${isBrand()&&DB.menuSource&&!/^Built/.test(DB.menuSource)&&DB.menuState!=='none'?`<div class=\"xs muted\" style=\"text-align:right;margin:-10px 4px 0\">Last synced ${esc(DB.lastSync||'4 min ago')} from ${esc(DB.menuSource)}</div>`:''}", "")
            t = must(t, "if(n===N)return 'All '+N+' outlets';", "if(n===N)return N===1?'1 outlet':'All '+N+' outlets';")
            t = must(t, "grid-template-columns:230px minmax(0,1fr);gap:20px;align-items:start", "grid-template-columns:216px minmax(0,1fr);gap:16px;align-items:start")
            t = must(t, "<th>${brand?'Sizes & prices':'Sizes & prices here'}</th>", "${brand?'<th class=\"c-var\">Variant</th><th class=\"c-prc\">Prices</th>':'<th>Sizes & prices here</th>'}")
            t = must(t, "<td>${sizeCell(i,i.v,brand?null:o)}</td>", "${brand?JR.varPrice(i):`<td>${sizeCell(i,i.v,o)}</td>`}")
            a = t.index("${draft?'':`<th>${brand?'On menu at':'On menu here'}</th>")
            z = t.index("</th>`}<th></th></tr></thead>", a)
            t = t[:a] + "${draft?'':brand?'<th class=\"c-st\">Status</th>':'<th>On menu here</th><th>Available today</th>'}<th></th></tr></thead>" + t[z+len("</th>`}<th></th></tr></thead>"):]
            t = must(t, "${draft?'':brand?`<td class=\"small\">${esc(opLabel(sold))}</td><td class=\"small\">${stockTxt(i)}</td>`:", "${draft?'':brand?`<td class=\"c-st\">${JR.statusCell(i)}</td>`:")
            t = must(t, "</label><button class=\"btn btn-soft ${F!=='all'?'on':''}\" data-mfbtn", "</label>${brand?JR.lensSel():''}<button class=\"btn btn-soft ${F!=='all'?'on':''}\" data-mfbtn")
            t = must(t, "  h+='<nav class=\"rail-nav\" aria-label=\"Main\">'", "  h+=window.JR&&JR.lockedChip?JR.lockedChip():'';\n  h+='<nav class=\"rail-nav\" aria-label=\"Main\">'")
            t = must(t, "${brand?`<div class=\"r\"><button class=\"btn btn-dark\" onclick=\"openItem()\">${I.plus} Add item</button></div>`:''}</div>`;", "<div class=\"r\">${JR.viewToggle()}${brand?`<button class=\"btn btn-dark\" onclick=\"openItem()\">${I.plus} Add item</button>`:''}</div></div>`;")
            t = must(t, "h+=`${fbar}${brand?JR.lens(pool.length):''}\n", "h+=`${fbar}${JR.menuChips(pool,F,fl,draft)}${brand?JR.lens(pool.length):''}\n")
            t = must(t, "const list=pool.filter(i=>(searching||i.cat===S.menu.cat)&&", "const SPL=S.menu.view==='split'||(!S.menu.view&&window.TS_JOURNEY==='9'),list=pool.filter(i=>(searching||SPL||i.cat===S.menu.cat)&&")
            t = must(t, "<div class=\"mgrid\" style=\"display:grid;grid-template-columns:216px minmax(0,1fr)", "<div class=\"mgrid${SPL?' mg-split':''}\" style=\"display:grid;grid-template-columns:216px minmax(0,1fr)")
            t = must(t, "  else h+=`<div class=\"tblw\"><table class=\"tbl mtbl\">", "  else if(S.menu.view==='split'||(!S.menu.view&&window.TS_JOURNEY==='9'))h+=JR.menuSplit(list,brand,o,sel);\n  else if(S.menu.view==='grid')h+=JR.menuGrid(list,brand,o,sel);\n  else h+=`<div class=\"tblw\"><table class=\"tbl mtbl\">")
            t = must(t, "${draft?draftBanner():''}", "${draft?JR.importBadge()+draftBanner():''}")
            t = must(t, "const body={items:mItems,mods:mMods,hours:mHours,avail:mAvail,tax:mTax,sources:mSources}[S.menu.tab]();", "const body=({items:mItems,mods:mMods,hours:mHours,avail:mAvail,tax:mTax,sources:mSources}[S.menu.tab])()+(S.menu.tab==='sources'?JR.importChecks().replace('__DOCURL__','https://claude.ai/artifact/DXbPw6Vnj58i8H3wUjfj6n'):'');")
            t = must(t, '</style>', MENU_CSS + '</style>')
            t = must(t, "function renderChk(){if(TS.variant==='C'", "function renderChk(){if(window.JR)return JR.railSetup();if(TS.variant==='C'")
        t = must(t, "function render(){\n  syncMods();", "function render(){\n  if(window.JR)JR.sync();syncMods();")
        t = must(t, "Usually under a minute. Everything lands as a draft you can edit.</div></div>", "This can take a few minutes, and sometimes a few hours. You do not have to wait here. We will tell you when it is ready.</div><div><button class=\"btn btn-dark\" onclick=\"JR.go()\">Continue setup</button></div></div>")
        if jr in ('5', '6', '7', '8', '9'):
            t = must(t, "['ORDERING',[['ord','Ordering'],['ord-pos','POS connection']]]", "['ORDERING',[['ord-svc','Pickup & delivery'],['ord-tax','Taxes'],['ord-pay','Payments'],['ord','Advanced settings'],['ord-pos','POS connection']]]", 2)
            t = must(t, "const SETIC={", "const SETIC={'ord-svc':'bag','ord-tax':'doc','ord-pay':'card',")
            t = must(t, "${ic(i[0])}${i[1]}${badge(i[0])}", "${ic(i[0])}${i[1]}${(window.JR&&JR.navBadge&&JR.navBadge(i[0]))||badge(i[0])}")
        t = must(t, "buildDraft(src);render();}else if(S.route==='menu')render();},150);}", "buildDraft(src);render();}else if(S.route==='menu')render();},2200);}")
    # arriving from onboarding: no toast, no banner. The dashboard just opens on the right page.
    a = t.index('/* arriving from onboarding')
    b = t.index('</script>', a)
    t = t[:a] + BOOT.replace('\nrender();\n', '\n' + (SD_JS if sd in ('1', '2') else '') + (FLOW_JS if flow else '') + (JR_JS + '\nJR.init();\n' if jr else '') + '\nrender();\n') + t[b:]
    if voice:
        t = t + '<script>' + CTX_JS + '</script>'
    return t


AA_CSS = '.ps-g{display:grid;grid-template-columns:1fr 1fr;gap:14px}.ps{border:1.5px solid var(--border);border-radius:18px;padding:18px 20px;display:flex;flex-direction:column;gap:14px;background:var(--panel)}.ps.off{background:var(--sunken)}.ps-h{display:flex;align-items:center;gap:12px}.ps-h>div{flex:1;min-width:0}.ps-h b{display:block;font-size:16px;font-weight:600}.ps-h small{color:var(--ink-50);font-size:12.5px}.ps-ic{width:38px;height:38px;border-radius:12px;background:var(--mint-50);color:var(--mint-700);display:grid;place-items:center}.ps.off .ps-ic{background:var(--chip);color:var(--ink-50)}.ps-ic svg{width:20px;height:20px}.ps-f{display:flex;align-items:center;justify-content:space-between;gap:12px}.ps-f label{font-weight:500}.ps-n{color:var(--ink-50);font-size:13px}.ps-kv{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.ps-kv>div{background:var(--sunken);border-radius:12px;padding:10px 12px}.ps-kv span{display:block;font-size:12px;color:var(--ink-50)}.ps-kv b{font-size:15px;font-weight:600}.ps-p select{width:auto!important;min-width:160px;padding-right:34px}.ps-p{display:flex;align-items:center;justify-content:space-between;gap:10px;border-top:1px solid var(--border);padding-top:12px;font-size:13px;color:var(--ink-50)}@media(max-width:900px){.ps-g{grid-template-columns:1fr}}.ol-sum{font-size:15px}.ol-sum b{font-size:22px;font-weight:600;letter-spacing:-.5px}.ol-w{color:var(--cream-700);font-weight:500}.ol-bar{display:flex;gap:4px}.ol-bar i{flex:1;height:8px;border-radius:99px;background:var(--sage-500)}.ol-bar i.a{background:var(--cream-500)}.ol-bar i.x{background:var(--ink-15)}.ol-todo{display:flex;align-items:center;gap:14px;background:#FFF9E8;border:1.5px solid #F0D58C;border-radius:14px;padding:12px 16px}.ol-todo>div{flex:1}.ol-todo b{display:block;font-weight:600}.ol-todo span{font-size:13px;color:var(--ink-50)}.ol-grid{display:flex;flex-wrap:wrap;gap:8px}.ol-c{display:inline-flex;align-items:center;gap:8px;font:inherit;font-size:13.5px;font-weight:500;border:1.5px solid var(--border);background:var(--panel);border-radius:999px;padding:6px 14px 6px 11px;cursor:pointer;color:var(--ink)}.ol-c:hover{border-color:var(--ink)}.ol-c i{width:9px;height:9px;border-radius:50%;background:var(--sage-500)}.ol-c.a i{background:var(--cream-500)}.ol-c.x i{background:var(--ink-15)}.tx-chips{display:flex;flex-wrap:wrap;gap:8px;padding:0 0 14px}.tx-chip{font:inherit;font-size:13px;border:1.5px solid var(--border);background:var(--panel);border-radius:999px;padding:4px 13px;cursor:pointer}.tx-chip:hover{border-color:var(--ink)}.aa-s{display:flex;align-items:center;gap:16px;flex-wrap:wrap;background:var(--panel);border-radius:18px;padding:14px 20px;margin-bottom:14px;box-shadow:var(--e1);border:1.5px solid var(--border)}.aa-s.on{border-color:#BFE6E0}.aa-s.off{background:#FFF9E8;border-color:#F0D58C}.aa-i{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;flex-shrink:0;background:var(--mint-50);color:var(--mint-700)}.aa-s.off .aa-i{background:var(--cream-50);color:var(--cream-700)}.aa-i svg{width:20px;height:20px}.aa-t{flex:1;min-width:240px}.aa-t b{display:block;font-weight:600;font-size:15px}.aa-t span{display:block;font-size:13.5px;color:var(--ink-50);margin-top:2px}.aa-t span b{display:inline;color:var(--cream-700)}.aa-f{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink-50)}.aa-f span{background:var(--chip);border-radius:999px;padding:4px 12px;white-space:nowrap}.aa-f span.k{background:var(--mint-50);color:var(--mint-700);font-weight:600}.aa-s.off .aa-f span.k{background:var(--cream-50);color:var(--cream-700)}.aa-f i{font-style:normal;color:var(--ink-30)}'
FLOW_JS = r'''
SET.phone0=SET.phone;SET.phone=()=>(window.TS_FLOW&&S.outlet!=='all')?TS.phonePage():SET.phone0();
'''
JR_JS = (here / 'setup' / 'journey.js').read_text(encoding='utf-8')
JR_CSS = (here / 'setup' / 'journey.css').read_text(encoding='utf-8')
JR_CSS += (here / 'setup' / 'tringg-ds.css').read_text(encoding='utf-8')
AA_JS = r'''

function psTiles(o,v,mode,z,pauseCtl){const r=v.rad||{};
 const tile=(title,ic,on,body,off,pc,tg)=>`<div class="ps ${on?'on':'off'}"><div class="ps-h"><span class="ps-ic">${ic}</span><div><b>${title}</b><small>${on?'Offered to callers':'Not offered'}</small></div>${tg}</div>${on?body:`<div class="ps-n">${off}</div>`}${on?`<div class="ps-p"><span>Need a break?</span>${pc}</div>`:''}</div>`;
 const pk=tile('Pickup',I.bagL,v.pick,`<div class="ps-f"><label for="pkp">Ready in</label><div class="inp-suf" style="width:120px"><input id="pkp" class="inp sm" type="number" min="1" aria-label="Pickup prep minutes" value="${v.prep??''}" oninput="DB.svc['${o}'].prep=this.value?+this.value:null"><span>min</span></div></div><div class="ps-n">Callers hear this time once their order is accepted.</div>`,'Callers who ask for pickup are offered delivery.',pauseCtl('pk'),otog(v.pick,'Pickup',`DB.svc['${o}'].pick=!DB.svc['${o}'].pick;render()`));
 const dl=tile('Delivery',I.scooter,v.del,`<div class="ps-kv"><div><span>Distance</span><b>${mode==='zones'?z.length+' zone'+(z.length>1?'s':''):(r.mi?r.mi+' mi':'No area yet')}</b></div><div><span>Fee</span><b>$${(+r.fee||0).toFixed(2)}</b></div><div><span>Minimum</span><b>$${r.min||0}</b></div></div><div class="ps-n">Paid online by default. Edit the area and fees below.</div>`,'Callers who ask for delivery are offered pickup.',pauseCtl('dl'),otog(v.del,'Delivery',`if(!DB.svc['${o}'].del&&!deliveryPayable()){toast('Delivery needs online payments or a cash rule first');return;}DB.svc['${o}'].del=!DB.svc['${o}'].del;S.test=null;render()`));
 return `<div class="ps-g">${pk}${dl}</div>`;}
function ordTable2(){const nm={menu:'Menu',svc:'Pickup & delivery',tax:'Taxes',pay:'Payments'};
 const info=OUTLETS.map(x=>{const off=!svcOf(x.id,'ord'),m=off?[]:ordMissUI(x.id),live=!off&&DB.svc[x.id].set===true&&!m.filter(k=>k!=='svc').length&&!!(DB.subscribed&&DB.orderingOn);return{x,off,m,live};});
 const live=info.filter(i=>i.live),todo=info.filter(i=>!i.live&&!i.off),off=info.filter(i=>i.off);
 return `<div class="scard"><div class="scard-h"><div><div class="h2">Outlets</div><div class="fh">Tap an outlet to open its ordering settings.</div></div></div>
  <div class="ol-sum"><b>${live.length} of ${OUTLETS.length}</b> taking orders${todo.length?` <span class="ol-w">· ${todo.length} still being set up</span>`:''}${off.length?` · ${off.length} off`:''}</div>
  <div class="ol-bar">${info.map(i=>`<i class="${i.live?'g':i.off?'x':'a'}"></i>`).join('')}</div>
  ${todo.map(i=>`<div class="ol-todo"><div><b>${esc(i.x.name)}</b><span>Setup ${4-i.m.length} of 4. Still to do: ${i.m.map(k=>`<button class="u-link" onclick="goOrd('${i.x.id}','${k}')">${nm[k]}</button>`).join(' · ')}</span></div><button class="btn btn-dark btn-sm" onclick="goOrd('${i.x.id}')">Continue setup</button></div>`).join('')}
  <div class="ol-grid">${info.map(i=>`<button class="ol-c ${i.live?'g':i.off?'x':'a'}" onclick="goOrd('${i.x.id}')"><i></i>${esc(i.x.short)}</button>`).join('')}</div></div>`;}
function txChips(t){return `<div class="tx-chips">${t.outs.map(id=>`<button class="tx-chip" onclick="goOrd('${id}','tax')">${esc(ON(id).short)}</button>`).join('')}</div>`;}
function goAA(){go('settings');S.set='ord';render();setTimeout(()=>{const e=document.getElementById('ordsec-acc');if(e)e.scrollIntoView({behavior:'smooth',block:'start'})},80);}
function aaTog(id){aaSet(id,!DB.autoAccept[id]);render();toast(DB.autoAccept[id]?'Auto-accept on at '+ON(id).short:'Auto-accept off at '+ON(id).short+'. Accept orders in Needs approval.');}
function autoPill(o){return (o.auto||(DB.autoAccept[o.outlet]&&['ACCEPTED','PREPARED','DISPATCHED','DELIVERED','PICKED_UP'].includes(o.state)))?pill('p-grey','Auto-accepted'):'';}
function aaStrip(){
 if(S.outlet==='all'){const off=OUTLETS.filter(x=>!DB.autoAccept[x.id]),n=OUTLETS.length-off.length;
  return `<div class="aa-s ${off.length?'off':'on'}"><div class="aa-i">${off.length?I.clock:I.check}</div><div class="aa-t"><b>Auto-accept is on at ${n} of ${OUTLETS.length} outlets</b><span>${off.length?'Orders at these outlets wait for you in Needs approval: '+off.map(x=>`<button class="u-link" onclick="pickOutlet('${x.id}')">${esc(x.short)}</button>`).join(', ')+'.':'New orders go straight to the kitchen.'}</span></div><button class="btn btn-line btn-sm" onclick="goAA()">Change in Settings</button></div>`;}
 const id=S.outlet,on=!!DB.autoAccept[id],w=DB.orders.filter(o=>o.outlet===id&&o.state==='PLACED').length,ps=ON(id).pos&&DB.posSync?' Accepted orders are sent to '+ON(id).pos+'.':'';
 const fl=on?['Order placed','Accepted for you','Kitchen starts']:['Order placed','You accept it','Kitchen starts'];
 return `<div class="aa-s ${on?'on':'off'}"><div class="aa-i">${on?I.check:I.clock}</div><div class="aa-t"><b>Auto-accept is ${on?'on':'off'} at ${esc(ON(id).short)}</b><span>${on?'New orders skip approval and go straight to Active.':'New orders wait in Needs approval. Accept within 10 minutes or they expire.'}${!on&&w?' <b>'+w+' waiting now.</b>':''}${ps}</span></div>
  <div class="aa-f">${fl.map((x,i)=>`<span class="${i===1?'k':''}">${x}</span>`).join('<i>›</i>')}</div>
  <button class="pos-sw ${on?'on':''}" onclick="aaTog('${id}')" aria-pressed="${on}" aria-label="Auto-accept at ${esc(ON(id).short)}">Auto-accept <span class="tog ${on?'on':''}" style="width:36px;height:22px" aria-hidden="true"></span></button></div>`;}
'''
AA_CSS = '.ps-g{display:grid;grid-template-columns:1fr 1fr;gap:14px}.ps{border:1.5px solid var(--border);border-radius:18px;padding:18px 20px;display:flex;flex-direction:column;gap:14px;background:var(--panel)}.ps.off{background:var(--sunken)}.ps-h{display:flex;align-items:center;gap:12px}.ps-h>div{flex:1;min-width:0}.ps-h b{display:block;font-size:16px;font-weight:600}.ps-h small{color:var(--ink-50);font-size:12.5px}.ps-ic{width:38px;height:38px;border-radius:12px;background:var(--mint-50);color:var(--mint-700);display:grid;place-items:center}.ps.off .ps-ic{background:var(--chip);color:var(--ink-50)}.ps-ic svg{width:20px;height:20px}.ps-f{display:flex;align-items:center;justify-content:space-between;gap:12px}.ps-f label{font-weight:500}.ps-n{color:var(--ink-50);font-size:13px}.ps-kv{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.ps-kv>div{background:var(--sunken);border-radius:12px;padding:10px 12px}.ps-kv span{display:block;font-size:12px;color:var(--ink-50)}.ps-kv b{font-size:15px;font-weight:600}.ps-p select{width:auto!important;min-width:160px;padding-right:34px}.ps-p{display:flex;align-items:center;justify-content:space-between;gap:10px;border-top:1px solid var(--border);padding-top:12px;font-size:13px;color:var(--ink-50)}@media(max-width:900px){.ps-g{grid-template-columns:1fr}}.ol-sum{font-size:15px}.ol-sum b{font-size:22px;font-weight:600;letter-spacing:-.5px}.ol-w{color:var(--cream-700);font-weight:500}.ol-bar{display:flex;gap:4px}.ol-bar i{flex:1;height:8px;border-radius:99px;background:var(--sage-500)}.ol-bar i.a{background:var(--cream-500)}.ol-bar i.x{background:var(--ink-15)}.ol-todo{display:flex;align-items:center;gap:14px;background:#FFF9E8;border:1.5px solid #F0D58C;border-radius:14px;padding:12px 16px}.ol-todo>div{flex:1}.ol-todo b{display:block;font-weight:600}.ol-todo span{font-size:13px;color:var(--ink-50)}.ol-grid{display:flex;flex-wrap:wrap;gap:8px}.ol-c{display:inline-flex;align-items:center;gap:8px;font:inherit;font-size:13.5px;font-weight:500;border:1.5px solid var(--border);background:var(--panel);border-radius:999px;padding:6px 14px 6px 11px;cursor:pointer;color:var(--ink)}.ol-c:hover{border-color:var(--ink)}.ol-c i{width:9px;height:9px;border-radius:50%;background:var(--sage-500)}.ol-c.a i{background:var(--cream-500)}.ol-c.x i{background:var(--ink-15)}.tx-chips{display:flex;flex-wrap:wrap;gap:8px;padding:0 0 14px}.tx-chip{font:inherit;font-size:13px;border:1.5px solid var(--border);background:var(--panel);border-radius:999px;padding:4px 13px;cursor:pointer}.tx-chip:hover{border-color:var(--ink)}.aa-s{display:flex;align-items:center;gap:16px;flex-wrap:wrap;background:var(--panel);border-radius:18px;padding:14px 20px;margin-bottom:14px;box-shadow:var(--e1);border:1.5px solid var(--border)}.aa-s.on{border-color:#BFE6E0}.aa-s.off{background:#FFF9E8;border-color:#F0D58C}.aa-i{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;flex-shrink:0;background:var(--mint-50);color:var(--mint-700)}.aa-s.off .aa-i{background:var(--cream-50);color:var(--cream-700)}.aa-i svg{width:20px;height:20px}.aa-t{flex:1;min-width:240px}.aa-t b{display:block;font-weight:600;font-size:15px}.aa-t span{display:block;font-size:13.5px;color:var(--ink-50);margin-top:2px}.aa-t span b{display:inline;color:var(--cream-700)}.aa-f{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink-50)}.aa-f span{background:var(--chip);border-radius:999px;padding:4px 12px;white-space:nowrap}.aa-f span.k{background:var(--mint-50);color:var(--mint-700);font-weight:600}.aa-s.off .aa-f span.k{background:var(--cream-50);color:var(--cream-700)}.aa-f i{font-style:normal;color:var(--ink-30)}'

# ───────────────────────── wrapper ─────────────────────────
NAMES = {'A': ('Onboarding-first', 'proto-a-onboarding-first.html'),
         'B': ('Module-first', 'proto-b-module-first.html'),
         'C': ('Overview-first', 'proto-c-overview-first.html')}
# the current direction: overview-first, module pages like B, three welcome notes
VARIANTS = {'C1': ('C', '1', 'C1 · Welcome header', 'proto-c1-welcome-header.html'),
            'C2': ('C', '2', 'C2 · Hero banner', 'proto-c2-hero-banner.html'),
            'C3': ('C', '3', 'C3 · Welcome dialog', 'proto-c3-welcome-dialog.html'),
            'E1': ('C', '3', 'E · Go-live banner + services', 'proto-e-golive-banner.html', 'golive'),
            'E2': ('C', '3', 'E2a · Settings dialogs: apply to', 'proto-e2-settings-dialogs.html', 'golive', '1'),
            'E1S': ('C', '3', 'E1 · Settings as a page', 'proto-e1-settings-page.html', 'golive', 'page'),
            'G1': ('C', '1', 'G1 · One sentence', 'proto-g1-one-sentence.html', '', '', '1', 'Common questions'),
            'G2': ('C', '1', 'G2 · Sentence + live call', 'proto-g2-live-call.html', '', '', '2', 'Questions & answers'),
            'H1': ('C', '1', 'H · Go live flow', 'proto-h-golive-flow.html', '', '', '2', 'Questions & answers', '1'),
            'H2': ('C', '1', 'H2 · Go live flow + settings dialogs', 'proto-h2-golive-settings.html', '', '1', '2', 'Questions & answers', '1'),
            'H3': ('C', '1', 'H3 · Ordering setup journey', 'proto-h3-ordering-journey.html', '', '1', '2', 'Questions & answers', '1', '1'),
            'H4': ('C', '1', 'H4 · Ordering setup in All outlets', 'proto-h4-ordering-all-outlets.html', '', '1', '2', 'Questions & answers', '1', '2'),
            'H5': ('C', '1', 'H5 · One outlet first, new outlets inherit', 'proto-h5-one-outlet-inherit.html', '', '1', '2', 'Questions & answers', '1', '3'),
            'H6': ('C', '1', 'H6 · Services set up in Settings', 'proto-h6-setup-in-settings.html', '', '1', '2', 'Questions & answers', '1', '4'),
            'V1': ('C', '1', 'V1 · Katie voice guide', 'proto-v1-voice-guide.html', '', '1', '2', 'Questions & answers', '1', '4', '1'),
            'H7': ('C', '1', 'H7 · Ordering as settings pages', 'proto-h7-ordering-pages.html', '', '1', '2', 'Questions & answers', '1', '5'),
            'H8': ('C', '1', 'H8 · Create anywhere, override per outlet', 'proto-h8-create-override.html', '', '1', '2', 'Questions & answers', '1', '6'),
            'H9': ('C', '1', 'H9 · New outlet runs onboarding with voice', 'proto-h9-new-outlet-voice.html', '', '1', '2', 'Questions & answers', '1', '7', '1'),
            'H10': ('C', '1', 'H10 · All outlets added locked, outlet-level delivery, import checks', 'proto-h10-locked-outlets.html', '', '1', '2', 'Questions & answers', '1', '8', '1'),
            'H11': ('C', '1', 'H11 · Menu by outlet (split view)', 'proto-h11-menu-by-outlet.html', '', '1', '2', 'Questions & answers', '1', '9', '1'),
            'E2B': ('C', '3', 'E2b · Settings dialogs: outlet grid', 'proto-e2b-settings-grid.html', 'golive', '2')}


def wrapper(label, ob, dash, start=''):
    b64 = lambda x: base64.b64encode(x.encode('utf-8')).decode('ascii')
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Setup {label}</title>
<style>
html,body{{margin:0;height:100%;background:#F2F1ED;font-family:Poppins,system-ui,sans-serif}}
iframe{{position:fixed;inset:0;width:100%;height:100%;border:0;background:#F2F1ED}}
iframe[hidden]{{display:none}}
.sw .tgl{{width:30px;height:30px;padding:0;margin-right:2px;border-radius:50%;background:#2a2a2a;color:#fff;font-size:15px;line-height:1;flex-shrink:0}}.sw.c{{padding:3px}}.sw.c>:not(.tgl){{display:none}}.sw.c .tgl{{margin:0;background:#111;border:1.5px solid #4FC2B4;color:#4FC2B4}}
.sw{{position:fixed;right:14px;bottom:14px;z-index:1000;display:flex;gap:2px;padding:3px;border-radius:999px;background:#111;box-shadow:0 4px 14px rgba(0,0,0,.25);align-items:center}}
.sw span{{color:#4FC2B4;font:600 11px/1 Poppins,system-ui,sans-serif;padding:0 10px 0 12px}}
.sw button{{border:0;background:none;color:#aaa;font:600 11px/1 Poppins,system-ui,sans-serif;padding:8px 12px;border-radius:999px;cursor:pointer}}
.sw button.on{{background:#fff;color:#111}}
@media(max-width:820px){{.sw{{bottom:10px;right:10px;transform:scale(.82);transform-origin:bottom right}}}}
</style></head><body>
<iframe id="ob" title="Onboarding"></iframe>
<iframe id="db" title="Dashboard" hidden></iframe>
<div class="sw c" id="sw" role="group" aria-label="Prototype screens"><button class="tgl" id="b-tg" aria-label="Hide or show the prototype bar" title="Show the bar">\u2039</button><span>{label}</span><button id="b-ob" class="on">Onboarding</button><button id="b-db">Dashboard</button><button id="b-rd" title="Everything set up, with reservations and orders">Sample data</button><button id="b-rs" title="Clear everything and start again">Start over</button></div>
<script>
const SRC={{ob:"{b64(ob)}",db:"{b64(dash)}"}};
const dec=b=>new TextDecoder().decode(Uint8Array.from(atob(b),c=>c.charCodeAt(0)));
const ob=document.getElementById('ob'),db=document.getElementById('db');
let STATE=null;
function show(w){{ob.hidden=w!=='ob';db.hidden=w!=='db';document.getElementById('b-ob').classList.toggle('on',w==='ob');document.getElementById('b-db').classList.toggle('on',w==='db');}}
function load(){{ob.srcdoc=dec(SRC.ob);db.srcdoc=dec(SRC.db);}}
const other=src=>src===ob.contentWindow?db.contentWindow:ob.contentWindow;
window.addEventListener('message',e=>{{const m=e.data;if(!m||!m.tringg)return;
 if(m.tringg==='state'){{STATE=m.s;const o=other(e.source);if(o)o.postMessage({{tringg:'state',s:STATE}},'*');}}
 if(m.tringg==='hello'&&STATE)e.source.postMessage({{tringg:'state',s:STATE}},'*');
 if(m.tringg==='handoff'){{show('db');db.contentWindow.postMessage({{tringg:'enter',newOutlet:m.newOutlet||null}},'*');}}
 if(m.tringg==='addoutlet'){{show('ob');ob.contentWindow.postMessage({{tringg:'newoutlet'}},'*');}}}});
document.getElementById('b-tg').onclick=()=>{{const s=document.getElementById('sw'),c=s.classList.toggle('c');document.getElementById('b-tg').textContent=c?'\\u2039':'\\u203a';document.getElementById('b-tg').title=c?'Show the bar':'Hide the bar';}};
document.getElementById('b-ob').onclick=()=>show('ob');
document.getElementById('b-db').onclick=()=>show('db');
document.getElementById('b-rd').onclick=()=>{{show('db');db.contentWindow.postMessage({{tringg:'ready'}},'*');}};
document.getElementById('b-rs').onclick=()=>{{STATE=null;load();show('ob');}};
load();
{"show('db');" if start else ''}
</script></body></html>'''


def voice_block():
    import sys
    sys.path.insert(0, str(here / 'voice'))
    from lines import LINES
    clips = {k: 'data:audio/mpeg;base64,' + base64.b64encode((here / 'voice' / 'clips' / (k + '.mp3')).read_bytes()).decode('ascii') for k in LINES if (here / 'voice' / 'clips' / (k + '.mp3')).exists()}
    return '<script>' + (here / 'setup' / 'voice-wrapper.js').read_text(encoding='utf-8').replace('__CLIPS__', json.dumps(clips)).replace('__LINES__', json.dumps(LINES)) + '</script>'


if __name__ == '__main__':
    for key, (v, w, label, fn, *rest) in VARIANTS.items():
        su = rest[0] if rest else ''
        sd = rest[1] if len(rest) > 1 else ''
        dash = rest[2] if len(rest) > 2 else ''
        enq = rest[3] if len(rest) > 3 else ''
        flow = rest[4] if len(rest) > 4 else ''
        jr = rest[5] if len(rest) > 5 else ''
        voice = rest[6] if len(rest) > 6 else ''
        page = wrapper(label, build_onboarding(v, w, su, sd, dash, enq, flow, voice, jr), build_dashboard(v, w, su, sd, dash, enq, flow, jr, voice), 'db' if ((sd or dash) and not voice) else '')
        if voice:
            page = page.replace('</body></html>', voice_block() + '</body></html>')
        if key == 'H10':
            (here / 'current').mkdir(exist_ok=True)
            (here / 'current' / 'index.html').write_text(page, encoding='utf-8')
            print('wrote current/index.html', len(page) // 1024, 'KB')
        else:
            (here / 'archive').mkdir(exist_ok=True)
            (here / 'archive' / fn).write_text(page, encoding='utf-8')
            print('wrote archive/' + fn, len(page) // 1024, 'KB')

    # Orders module only: the Orders screen with sample data, no POS (handoff to engineering)
    om = build_dashboard('C', '1', '', '', '', '', '', '', '')
    om = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><script>window.TS_ORDERS_ONLY=1;</script>' + om
    om = om + '<style>' + (here / 'setup' / 'tringg-ds.css').read_text(encoding='utf-8') + '</style><script>' + (here / 'setup' / 'orders-only.js').read_text(encoding='utf-8') + '</script>'
    for s_, r_ in (('LimeTray state', ''), ('LimeTray', 'Tringg'), ('Square POS · kitchen too busy', 'Staff · kitchen too busy'), ("'Square · paid at counter'", "'Staff · paid at counter'"), ("'Square · 7:35 PM'", "'Staff · 7:35 PM'"), (",'Square')", ",'Staff')"), ("pos:'Square'", 'pos:null'), ('Connect Stripe', 'Connect payments'), ('Stripe account', 'Payment account'), ('Stripe dashboard', 'payment dashboard'), ('Stripe', 'the payment provider')):
        om = om.replace(s_, r_)
    out2 = here.parent / 'orders-module'
    out2.mkdir(exist_ok=True)
    (out2 / 'index.html').write_text(om, encoding='utf-8')
    print('wrote orders-module/index.html', len(om) // 1024, 'KB')

    # Payment link page only (shareable)
    pl = build_dashboard('C', '1', '', 'page', '', '', '', '', '')
    pl = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Payment link</title>' + pl
    pl = pl + '<style>' + (here / 'setup' / 'tringg-ds.css').read_text(encoding='utf-8') + '</style><script>' + (here / 'setup' / 'plink-only.js').read_text(encoding='utf-8') + '</script>'
    out3 = here.parent / 'payment-link'
    out3.mkdir(exist_ok=True)
    (out3 / 'index.html').write_text(pl, encoding='utf-8')
    print('wrote payment-link/index.html', len(pl) // 1024, 'KB')
