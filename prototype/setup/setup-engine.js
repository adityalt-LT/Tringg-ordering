/* Tringg setup engine.
   One model of "what is left to set up", shared by the onboarding frame and the dashboard frame.
   Enquiries are already set up in onboarding (details + frequently asked questions), so only
   Reservations and Ordering have steps. Every step opens in a sheet on top of the current screen.
   Step fields mirror the real Settings screens. State lives in the wrapper and is mirrored into both
   frames with postMessage. */
(function(){
'use strict';
var TS=window.TS={};
TS.variant=window.TS_VARIANT||'A';
TS.nav=function(){};

var CSS=`
:root{--tk-ink:#111;--tk-mint:#4FC2B4;--tk-mint-d:#1F6E62;--tk-mint-50:#DDF2EE;--tk-bd:#E6E4DE;--tk-bd2:#D6D4CD;--tk-50:#6B6B6B;--tk-30:#A3A3A0;--tk-sun:#F5F4EF;--tk-amb:#9A6A12;--tk-amb-bg:#FFF1CF;--tk-red:#A12E2E}
.ts-ov{position:fixed;inset:0;z-index:900;background:rgba(17,17,17,.46);display:flex;align-items:center;justify-content:center;padding:24px;animation:tsfade .18s ease both}
@keyframes tsfade{from{opacity:0}to{opacity:1}}@keyframes tsup{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.ts-sheet{width:100%;max-width:700px;max-height:calc(100vh - 48px);background:#fff;border-radius:22px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 30px 80px -20px rgba(0,0,0,.5);animation:tsup .24s cubic-bezier(.2,.7,.2,1) both;font-family:"Poppins",system-ui,sans-serif;color:var(--tk-ink);font-size:14px;line-height:1.5}
.ts-hd{display:flex;align-items:center;gap:14px;padding:20px 24px 0 32px}.ts-hd>div{flex:1;min-width:0}
.ts-eyebrow{font-size:12px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--tk-50)}
.ts-dots{display:flex;gap:6px;align-items:center;margin-top:8px}.ts-dots button{width:30px;height:5px;border-radius:5px;border:0;background:#E3E1DB;cursor:pointer;padding:0}
.ts-dots button:disabled{cursor:default}.ts-dots button.done{background:var(--tk-mint)}.ts-dots button.on{background:var(--tk-ink)}.ts-dots span{font-size:12px;color:var(--tk-50);margin-left:6px}
.ts-xb{width:34px;height:34px;border-radius:10px;border:0;background:none;cursor:pointer;display:grid;place-items:center;color:var(--tk-50);align-self:flex-start}.ts-xb:hover{background:var(--tk-sun);color:var(--tk-ink)}
.ts-body{flex:1;overflow:auto;padding:18px 32px 24px}
.ts-h{font-size:26px;font-weight:600;letter-spacing:-.8px;line-height:1.2;margin:0 0 14px}.ts-h+.ts-d{margin-top:0}
.ts-foot{display:flex;align-items:center;gap:12px;padding:18px 32px 24px}
.ts-foot .sp{flex:1}.ts-err{color:var(--tk-red);font-size:13px;font-weight:500}
.ts-btn{height:44px;padding:0 22px;border-radius:12px;border:1.5px solid var(--tk-ink);background:var(--tk-mint);color:#06332D;text-shadow:none;font:inherit;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;text-decoration:none;transition:transform .15s,box-shadow .15s}
.ts-btn:hover:not(:disabled){transform:translate(-2px,-2px);box-shadow:4px 5px 0 var(--tk-ink)}
.ts-btn.line:hover:not(:disabled){box-shadow:4px 5px 0 var(--tk-ink)}
.ts-btn.line{background:#fff;color:var(--tk-ink);text-shadow:none;font-weight:500}.ts-btn.sm{height:34px;padding:0 14px;font-size:13px;border-radius:10px}.ts-btn.sm:hover:not(:disabled){box-shadow:3px 4px 0 var(--tk-ink)}.ts-btn.sm.line:hover:not(:disabled){box-shadow:3px 4px 0 var(--tk-ink)}
.ts-btn.ghost{border-color:transparent;background:none;color:var(--tk-50)}.ts-btn.ghost:hover:not(:disabled){transform:none;box-shadow:none;background:var(--tk-sun);color:var(--tk-ink)}
.ts-btn:disabled{opacity:.35;cursor:not-allowed}
.ts-g2{display:grid;grid-template-columns:1fr 1fr;gap:18px 16px}
.ts-f{display:flex;flex-direction:column;gap:7px}.ts-f>span{font-size:13.5px;font-weight:500}
.ts-in,.ts-sel,.ts-ta{width:100%;border:1.5px solid var(--tk-bd);background:#fff;border-radius:12px;padding:0 14px;height:46px;font:inherit;color:inherit;outline:0}
.ts-ta{height:auto;padding:12px 14px;resize:none;line-height:1.55}.ts-in:focus,.ts-sel:focus,.ts-ta:focus{border-color:var(--tk-ink)}
.ts-in.s{width:84px;height:40px;padding:0 10px}.ts-in.m{width:110px;height:40px;padding:0 10px}
.ts-sel{appearance:none;-webkit-appearance:none;padding-right:38px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236B6B6B' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 14px center}
.ts-seg{display:inline-flex;background:var(--tk-sun);border-radius:12px;padding:3px;gap:2px;flex-wrap:wrap}.ts-seg button{border:0;background:none;font:inherit;font-size:13px;font-weight:500;padding:7px 14px;border-radius:9px;cursor:pointer;color:var(--tk-50)}
.ts-seg button.on{background:#fff;color:var(--tk-ink);box-shadow:0 1px 2px rgba(0,0,0,.08)}.ts-seg button:disabled{opacity:.4;cursor:not-allowed}
.ts-opt{display:flex;gap:14px;align-items:flex-start;width:100%;text-align:left;padding:14px 18px;margin-bottom:10px;background:#fff;border:1.5px solid var(--tk-bd);border-radius:16px;cursor:pointer;font:inherit;color:inherit;transition:transform .15s,box-shadow .15s,border-color .15s}
.ts-opt:hover{border-color:var(--tk-ink);transform:translate(-2px,-2px);box-shadow:4px 5px 0 var(--tk-ink)}.ts-opt.on{border-color:var(--tk-ink);box-shadow:4px 5px 0 var(--tk-ink);transform:translate(-2px,-2px)}
.ts-opt b{display:block;font-weight:600}.ts-opt .d{color:var(--tk-50);font-size:13px;display:block}
.ts-rad{width:20px;height:20px;border-radius:50%;border:1.5px solid var(--tk-30);flex-shrink:0;margin-top:2px;display:grid;place-items:center}.ts-opt.on .ts-rad{border-color:var(--tk-ink)}.ts-opt.on .ts-rad::after{content:"";width:10px;height:10px;border-radius:50%;background:var(--tk-ink)}
.ts-tag{font-size:11px;font-weight:600;color:var(--tk-mint-d);background:var(--tk-mint-50);border-radius:999px;padding:2px 9px;margin-left:8px;vertical-align:middle}
.ts-tg{display:flex;align-items:center;gap:20px;padding:15px 0;border-top:1px solid var(--tk-bd)}.ts-tg:first-child{border-top:0;padding-top:0}
.ts-tg>div:first-child{flex:1;min-width:0}.ts-tg b{font-weight:600;display:block}.ts-tg .d{color:var(--tk-50);font-size:13px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:3px}
.ts-tg .r{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end}
.ts-sw{position:relative;width:46px;height:26px;border-radius:999px;background:var(--tk-bd2);flex-shrink:0;border:0;cursor:pointer;transition:background .2s}
.ts-sw::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:transform .2s}
.ts-sw[aria-checked=true]{background:var(--tk-mint)}.ts-sw[aria-checked=true]::after{transform:translateX(20px)}.ts-sw:disabled{opacity:.4;cursor:not-allowed}
.ts-sub{margin-top:14px;padding-top:16px;border-top:1px solid var(--tk-bd)}
.ts-suf{display:inline-flex;align-items:center;gap:6px;color:var(--tk-50);font-size:13px}.ts-suf .ts-in{color:var(--tk-ink)}.ts-suf .ts-in:disabled{color:var(--tk-30)}
.ts-faq{display:flex;flex-direction:column;gap:8px;border:1.5px solid var(--tk-bd);border-radius:14px;padding:12px 14px;margin-bottom:10px}.ts-faq .ts-in{height:40px;font-weight:500}.ts-faq .ts-ta{padding:9px 14px}
.ts-more{margin-top:14px}
.ts-sl{padding:4px 28px}.ts-sr{padding:20px 0;border-top:1px solid var(--tk-bd)}.ts-sr:first-child{border-top:0}
.ts-sr-top{display:flex;align-items:center;gap:14px;min-height:36px}.ts-sr-t{flex:1;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:17px}.ts-sr-t b{font-weight:600}
.ts-sr-a{display:flex;align-items:center;gap:14px}.ts-sr-d{color:var(--tk-50);font-size:13.5px;margin-top:2px}.ts-sr.off .ts-sr-d{opacity:.7}
.ts-chs{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.ts-chp{display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 14px 0 7px;border-radius:999px;border:1.5px solid var(--tk-bd);background:#fff;font:inherit;font-size:13px;font-weight:500;cursor:pointer;color:var(--tk-ink)}
.ts-chp .n{width:20px;height:20px;border-radius:50%;background:var(--tk-sun);display:grid;place-items:center;font-size:11px;font-weight:600;color:var(--tk-50)}
.ts-chp.done{background:var(--tk-mint-50);border-color:transparent;color:var(--tk-mint-d)}.ts-chp.done .n{background:var(--tk-mint);color:#06231e}.ts-chp:hover{border-color:var(--tk-ink)}
.ts-row .ts-nb{margin-left:10px}
.ts-nb{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;background:var(--tk-ink);color:#fff;border-radius:999px;padding:2px 9px;animation:tsbounce 1.6s ease-in-out infinite}
@keyframes tsbounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
.ts-pulse{animation:tspulse 1.8s ease-out infinite}.ts-pulse:hover{animation:none}
@keyframes tspulse{0%{box-shadow:0 0 0 0 rgba(79,194,180,.7)}70%{box-shadow:0 0 0 12px rgba(79,194,180,0)}100%{box-shadow:0 0 0 0 rgba(79,194,180,0)}}
.ts-gobtn{background:var(--tk-ink);color:#fff!important;border-radius:999px;padding:5px 14px}
.ts-row.next{background:var(--tk-mint-50)}.ts-row.next:hover{background:var(--tk-mint-50)}
.ts-gs{margin-top:4px}.ts-gsh{font-size:14.5px;margin:0 0 6px;color:var(--tk-ink)}
.ts-wh{margin:2px 0 20px}.ts-wh h1{font-size:30px;font-weight:600;letter-spacing:-.9px;margin:0;line-height:1.2}.ts-wh p{color:var(--tk-50);margin:4px 0 0;font-size:15px}
.ts-hero{position:relative;overflow:hidden;border-radius:24px;padding:30px 34px;margin-bottom:18px;color:#111;display:flex;gap:24px;align-items:center;border:1.5px solid #9BD8CF;background:linear-gradient(110deg,#DDF2EE 0%,#EEF8F5 55%,#FFF6DD 100%);font-family:"Poppins",system-ui,sans-serif}
.ts-hero:before{content:"";position:absolute;right:-60px;top:-90px;width:260px;height:260px;border-radius:50%;background:#4FC2B4;opacity:.22}.ts-hero:after{content:"";position:absolute;right:150px;bottom:-34px;width:84px;height:84px;border-radius:50%;background:#D7F26B;opacity:.7}
.ts-hero>*{position:relative;z-index:1}
.ts-hero-e{font-size:12px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--tk-mint-d);margin-bottom:6px}.ts-hero h2{font-size:28px;font-weight:600;letter-spacing:-.8px;margin:0;line-height:1.2}.ts-hero p{margin:6px 0 0;color:#4a4a4a;font-size:14.5px;max-width:520px}
.ts-hero-c{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}.ts-hero-c span{font-size:12.5px;border:1.5px solid #CFEAE5;background:#fff;border-radius:999px;padding:3px 12px;color:#111}
.ts-hero-b{flex-shrink:0}
.ts-gs2{overflow:hidden;background:#fff;border:1.5px solid #9BD8CF;box-shadow:0 10px 30px -18px rgba(31,110,98,.45);border-radius:22px;margin-bottom:20px;font-family:"Poppins",system-ui,sans-serif;color:var(--tk-ink);font-size:14px;line-height:1.5}
.ts-gs2-h{display:flex;align-items:center;gap:16px;padding:22px 28px}.ts-gs2-t{flex:1;min-width:0}.ts-gs2-t h2{font-size:20px;font-weight:600;letter-spacing:-.4px;margin:0}
.ts-gs2-p{display:flex;align-items:center;gap:12px;margin-top:8px;max-width:420px}.ts-gs2-p .ts-bar{flex:1}.ts-gs2-p span{font-size:12.5px;color:var(--tk-50);white-space:nowrap}
.ts-gs2-n{display:none}.ts-gs2.closed .ts-gs2-n{display:inline-flex}.ts-gs2 #ts-gs2-x svg{transition:transform .3s}.ts-gs2.closed #ts-gs2-x svg{transform:rotate(180deg)}
.ts-gs2-b{display:grid;grid-template-rows:1fr;transition:grid-template-rows .35s ease}.ts-gs2-b>div{overflow:hidden;min-height:0}.ts-gs2.closed .ts-gs2-b{grid-template-rows:0fr}
.ts-cols{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid #CFEAE5}
.ts-col{padding:22px 24px 18px;border-left:1px solid #CFEAE5;display:flex;flex-direction:column;gap:6px;min-width:0}.ts-col:first-child{border-left:0}
.ts-col-t{font-size:17px;font-weight:600;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ts-col-t .num{color:var(--tk-50);font-weight:500}
.ts-col p{color:var(--tk-50);font-size:13.5px;margin:0;min-height:40px}.ts-col-a{display:flex;align-items:center;gap:10px;margin-top:8px;min-height:34px;flex-wrap:wrap}
.ts-done2{display:inline-flex;align-items:center;gap:7px;background:var(--tk-mint-50);color:var(--tk-mint-d);font-weight:600;font-size:13px;border-radius:10px;padding:7px 14px}
.ts-cnt{font-size:12.5px;color:var(--tk-50)}.ts-col-m{margin-top:auto;padding-top:10px;align-self:flex-start;border:0;background:none;font:inherit;font-size:12.5px;font-weight:600;color:var(--tk-50);cursor:pointer;display:inline-flex;gap:4px;align-items:center}.ts-col-m:hover{color:var(--tk-ink)}
.ts-col.sel{background:var(--tk-mint-50)}.ts-col.next{background:linear-gradient(180deg,rgba(221,242,238,.55),#fff 70%)}.ts-col.sel .ts-col-m svg{transform:rotate(180deg)}
.ts-det{background:#F4FAF8;border-top:1px solid #CFEAE5;padding:20px 28px 24px;animation:tsup .25s ease both;border-radius:0 0 20px 20px}.ts-det-h{display:flex;align-items:center;gap:14px;margin-bottom:12px}.ts-det-h b{flex:1;font-size:15px}.ts-det-sw{display:inline-flex;align-items:center;gap:10px;font-size:13px;color:var(--tk-50)}
@media(max-width:1100px){.ts-cols{grid-template-columns:repeat(2,minmax(0,1fr))}.ts-col:nth-child(3){border-left:0}.ts-col:nth-child(n+3){border-top:1px solid var(--tk-bd)}}
@media(max-width:640px){.ts-cols{grid-template-columns:1fr}.ts-col{border-left:0!important;border-top:1px solid var(--tk-bd)}.ts-col:first-child{border-top:0}.ts-hero{flex-direction:column;align-items:flex-start}}
.ts-wl-ov{position:fixed;inset:0;z-index:950;background:rgba(17,17,17,.5);display:grid;place-items:center;padding:24px;animation:tsfade .2s ease both}
.ts-wl{width:min(520px,100%);background:#fff;border-radius:28px;padding:64px 36px 30px;text-align:center;box-shadow:0 30px 80px -20px rgba(0,0,0,.5);animation:tsup .3s cubic-bezier(.2,.8,.2,1) both;font-family:"Poppins",system-ui,sans-serif;color:var(--tk-ink);font-size:14px;line-height:1.5}
.ts-wl h2{font-size:26px;font-weight:600;letter-spacing:-.8px;margin:0}.ts-wl-s{color:var(--tk-50);margin:4px 0 22px}
.ts-rd{position:relative;width:88px;height:88px;margin:8px auto 34px}.ts-rd i{position:absolute;inset:0;border-radius:28%;border:2px solid #111;opacity:0;animation:tsrad 2.6s ease-out infinite}.ts-rd i:nth-child(2){animation-delay:.85s}.ts-rd i:nth-child(3){animation-delay:1.7s}
.ts-rd b img{height:30px;display:block;animation:tsvib 1.8s ease-in-out infinite;transform-origin:50% 60%}@keyframes tsvib{0%,55%,100%{transform:rotate(0)}6%{transform:rotate(-14deg)}12%{transform:rotate(12deg)}18%{transform:rotate(-12deg)}24%{transform:rotate(10deg)}30%{transform:rotate(-8deg)}36%{transform:rotate(6deg)}42%{transform:rotate(0)}}
.ts-rd b{position:absolute;inset:10px;border-radius:24%;background:#111;color:#fff;display:grid;place-items:center;font-size:32px;font-weight:700;box-shadow:none}
@keyframes tsrad{0%{transform:scale(.8);opacity:.7}100%{transform:scale(1.9);opacity:0}}
.ts-wl-g{display:grid;grid-template-columns:1fr 1fr;gap:20px;text-align:left;margin-bottom:24px}.ts-wl-g:has(>div:only-child){grid-template-columns:1fr}
.ts-wl-l{font-size:11.5px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--tk-50);margin-bottom:8px}.ts-wl ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.ts-wl li{display:flex;gap:10px;align-items:center;font-size:14px}.ts-wl li span{width:20px;height:20px;border-radius:50%;border:1.5px solid var(--tk-bd2);display:grid;place-items:center;flex-shrink:0}.ts-wl li.ok span{background:var(--tk-mint);border-color:var(--tk-mint);color:#06231e}
.ts-stripe{display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:#FFF6DD;border:1.5px solid #F0D58C;border-radius:16px;padding:12px 16px;margin-bottom:16px;font-family:"Poppins",system-ui,sans-serif;font-size:14px;color:#111}.ts-stripe span{flex:1;min-width:200px}.ts-stripe small{color:#6B6B6B}
.ts-gate{background:#FFF6DD;border:1.5px solid #F0D58C;border-radius:14px;padding:14px 16px;margin:0 0 18px;font-size:14px}.ts-gate b{display:block;margin-bottom:4px}.ts-gate .r{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
.ts-gs2.ts-fly{transform-origin:0 100%}
@media(max-width:560px){.ts-wl-g{grid-template-columns:1fr}}
.ov-t{margin-left:auto;border:0;background:none;color:var(--tk-50);cursor:pointer;width:30px;height:30px;border-radius:9px;display:grid;place-items:center}.ov-t:hover{background:var(--tk-sun);color:var(--tk-ink)}.ov-t svg{transition:transform .25s}
.card.ov-c .ov-t svg{transform:rotate(180deg)}.card.ov-c .card-b{display:none}
.ts-cpage{min-height:calc(100vh - 150px);display:flex;align-items:center;justify-content:center;position:relative;margin:0 auto;max-width:760px}
.ts-cpage .ts-skel{position:absolute;inset:0;margin:0}
.ts-cat2{display:inline-block;font-size:12px;font-weight:600;border-radius:999px;padding:4px 12px;background:#EAE9E4;color:#555}
.ts-cat2.c-general{background:#E3EEF7;color:#2A5C85}.ts-cat2.c-res{background:#ECE6FB;color:#5B43B5}.ts-cat2.c-ord{background:#FFF1CF;color:#8A5A0B}.ts-cat2.c-catering{background:#FBE3E1;color:#A12E2E}.ts-cat2.c-music{background:#DDF2EE;color:#1F6E62}
.ts-d{color:var(--tk-50);margin:-8px 0 18px;font-size:14px}.ts-fn{margin-top:22px;padding-top:14px;border-top:1px solid var(--tk-bd);font-size:12.5px;color:var(--tk-50)}
.ts-link{border:0;background:none;color:var(--tk-mint-d);font:inherit;font-weight:500;cursor:pointer;padding:0}.ts-link:hover{opacity:.7}
.ts-bar{height:5px;border-radius:5px;background:#EAE9E4;overflow:hidden}.ts-bar i{display:block;height:100%;background:var(--tk-mint);border-radius:5px;transition:width .5s}
.ts-busy{padding:40px 0;text-align:center}.ts-busy .ts-bar{max-width:280px;margin:16px auto 0}
.ts-cat{display:flex;justify-content:space-between;padding:11px 0;border-top:1px solid var(--tk-bd);font-size:14px}.ts-cat:first-child{border-top:0}.ts-cat span:last-child{color:var(--tk-50)}
.ts-ok{text-align:center;padding:36px 20px 24px}.ts-okc{width:60px;height:60px;border-radius:50%;background:var(--tk-mint);display:grid;place-items:center;margin:0 auto 18px;color:#06231e}
.ts-ok h3{font-size:24px;font-weight:600;letter-spacing:-.6px;margin:0 0 20px}
.ts-num{display:flex;align-items:center;gap:14px;padding:14px 18px;border:1.5px solid var(--tk-bd);border-radius:14px;margin-bottom:16px}.ts-num .m{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:20px}.ts-num .ts-btn{margin-left:auto}
.ts-price{font-size:34px;font-weight:600;letter-spacing:-1px}.ts-price small{font-size:14px;font-weight:400;color:var(--tk-50);letter-spacing:0}
.ts-res{background:var(--tk-sun);border-radius:12px;padding:10px 14px;font-size:13px;margin-top:6px}
/* the Tringg wordmark, and what happens when you click it */
html .logo{display:inline-block;width:98px;height:35px;font-size:0;line-height:0;color:transparent;cursor:pointer;user-select:none;-webkit-user-select:none;background:url(__LOGO_URI__) no-repeat left center/contain;transform:none;filter:none;-webkit-text-fill-color:transparent;-webkit-text-stroke:0;text-shadow:none;letter-spacing:0;transition:transform .2s cubic-bezier(.3,1.6,.5,1)}
html .logo:hover{transform:scale(1.06) rotate(-2deg)}html .logo:active{transform:scale(.95)}
html .rail-top .logo{filter:invert(1)}
#ts-fx{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2000}
/* cards, strips and panels placed in the host pages */
.ts-card{background:#fff;border:1.5px solid var(--tk-bd);border-radius:20px;padding:22px 24px;font-family:"Poppins",system-ui,sans-serif;color:var(--tk-ink);font-size:14px;line-height:1.5;text-align:left}
.ts-card.off{background:transparent;border-style:dashed}
.ts-ch{display:flex;align-items:flex-start;gap:16px}.ts-ch>div:first-child{flex:1;min-width:0}
.ts-ct{font-size:17px;font-weight:600;display:flex;align-items:center;gap:10px;flex-wrap:wrap}.ts-cd{color:var(--tk-50);font-size:13.5px;margin-top:2px}
.ts-pl{font-size:11.5px;font-weight:600;border-radius:999px;padding:3px 10px;background:#EAE9E4;color:var(--tk-50);white-space:nowrap}
.ts-pl.g{background:var(--tk-mint-50);color:var(--tk-mint-d)}.ts-pl.a{background:var(--tk-amb-bg);color:var(--tk-amb)}
.ts-prog{margin:16px 0 4px}.ts-rows{display:flex;flex-direction:column;margin-top:6px}
.ts-n{width:22px;height:22px;border-radius:50%;border:1.5px solid var(--tk-bd2);display:grid;place-items:center;font-size:11.5px;font-weight:600;flex-shrink:0;color:var(--tk-50);background:#fff}
.ts-row{display:flex;gap:12px;align-items:center;width:100%;text-align:left;padding:11px 8px;margin:0 -8px;border:0;border-radius:12px;background:none;cursor:pointer;font:inherit;color:inherit}
.ts-row:hover{background:var(--tk-sun)}.ts-row .t{flex:1;min-width:0;font-weight:500}.ts-row .go{font-size:12.5px;font-weight:600;color:var(--tk-50)}
.ts-row.done .t{color:var(--tk-50)}.ts-row.done .ts-n{background:var(--tk-mint);border-color:var(--tk-mint);color:#06231e}
.ts-cf{margin-top:16px}
.ts-strip{display:flex;flex-direction:column;gap:8px;margin-bottom:18px;font-family:"Poppins",system-ui,sans-serif}
.ts-srow{display:flex;align-items:center;gap:14px;background:#fff;border:1.5px solid var(--tk-bd);border-radius:16px;padding:12px 16px;font-size:14px}
.ts-srow .dot{width:9px;height:9px;border-radius:50%;background:#E9B44C;flex-shrink:0}.ts-srow .m{flex:1;min-width:0;color:var(--tk-50);font-size:13.5px}.ts-srow .m b{color:var(--tk-ink);font-weight:600}
.ts-center{margin-bottom:22px;font-family:"Poppins",system-ui,sans-serif}.ts-chd{display:flex;align-items:center;gap:18px;margin-bottom:14px}
.ts-chd h2{font-size:22px;font-weight:600;letter-spacing:-.5px;margin:0}.ts-chd p{color:var(--tk-50);margin:2px 0 0;font-size:14px}.ts-chd>div:first-child{flex:1}
.ts-ring{width:54px;height:54px;flex-shrink:0}
.ts-cg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}
.ts-pan{background:#fff;border:1.5px solid var(--tk-bd);border-radius:22px;padding:28px 30px;margin-bottom:20px;font-family:"Poppins",system-ui,sans-serif}
.ts-pan h2{font-size:26px;font-weight:600;letter-spacing:-.8px;margin:0}
.ts-sc{display:flex;gap:16px;align-items:center;padding:14px 18px;border:1.5px solid var(--tk-bd);border-radius:16px;margin-top:12px}.ts-sc.done{background:var(--tk-sun);border-color:transparent}
.ts-sc .ts-n{width:28px;height:28px;font-size:13px}.ts-sc.done .ts-n{background:var(--tk-mint);border-color:var(--tk-mint);color:#06231e}.ts-sc .t{flex:1;min-width:0;font-weight:600}
.ts-ready{text-align:center;width:min(560px,calc(100% - 24px));background:#fff;border:1.5px solid var(--tk-bd);border-radius:24px;padding:46px 32px;font-family:"Poppins",system-ui,sans-serif}.ts-ready h2{font-size:24px;font-weight:600;letter-spacing:-.7px;margin:0 0 10px;line-height:1.25}.ts-rp{color:var(--tk-50);margin:18px 0 0}
.ts-agent{display:flex;flex-direction:column;gap:12px;align-items:center}.ts-av{width:56px;height:56px;border-radius:50%;background:var(--tk-mint);color:#06231e;font-weight:700;font-size:24px;display:grid;place-items:center;flex-shrink:0}
.ts-chips{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.ts-chip{font-size:12.5px;background:var(--tk-sun);border-radius:999px;padding:4px 12px;color:var(--tk-50)}
.ts-fly{transition:transform .44s cubic-bezier(.55,0,.85,.4),opacity .44s;transform-origin:0 100%;transform:translate(-18%,70vh) scale(.08);opacity:0;pointer-events:none}
.ts-grow{animation:tsgrow .5s cubic-bezier(.2,.8,.2,1) backwards;transform-origin:0 100%}@keyframes tsgrow{from{transform:translate(-18%,70vh) scale(.08);opacity:0}to{transform:none;opacity:1}}
.ts-pop{animation:tspop .45s cubic-bezier(.3,1.6,.5,1) both}@keyframes tspop{from{transform:scale(.5);opacity:0}to{transform:none;opacity:1}}
.ts-rail{display:flex;align-items:center;gap:12px;width:calc(100% - 24px);margin:0 12px 10px;padding:10px 12px;border-radius:16px;border:1px solid rgba(79,194,180,.55);background:rgba(79,194,180,.1);color:#fff;font-family:"Poppins",system-ui,sans-serif;cursor:pointer;text-align:left}.ts-rail:hover{background:rgba(79,194,180,.18)}.ts-rail .ts-ring{width:40px;height:40px}.ts-rail b{display:block;font-size:14px;font-weight:600}.ts-rail small{color:rgba(255,255,255,.65);font-size:12px}
.ts-dlg{position:relative;text-align:center;width:min(480px,calc(100% - 24px));background:#fff;border-radius:22px;padding:26px 28px;box-shadow:0 30px 70px -24px rgba(0,0,0,.4),0 0 0 1.5px var(--tk-bd);font-family:"Poppins",system-ui,sans-serif;color:var(--tk-ink);z-index:5}.ts-dlg .ts-ring{margin:0 auto 10px;display:block;width:60px;height:60px}.ts-dlg h2{font-size:22px;font-weight:600;letter-spacing:-.5px;margin:0}.ts-dlg p{color:var(--tk-50);margin:2px 0 0;font-size:14px}
.ts-skel{opacity:.5;margin-top:22px}.ts-skel .r{height:46px;border-radius:12px;background:#EFEEE9;margin-bottom:10px}.ts-skel .t{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px}.ts-skel .t i{height:70px;border-radius:16px;background:#EFEEE9}
.ts-pick{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:28px}
.ts-pk{display:flex;flex-direction:column;gap:6px;text-align:left;padding:22px;background:#fff;border:1.5px solid var(--tk-bd);border-radius:18px;position:relative;font:inherit;color:inherit;cursor:pointer;transition:transform .2s,box-shadow .2s,border-color .2s}
.ts-pk:hover{border-color:var(--tk-ink)}.ts-pk.on{border-color:var(--tk-ink);box-shadow:4px 5px 0 var(--tk-ink);transform:translate(-2px,-2px)}
.ts-pk b{font-size:17px;font-weight:600}.ts-pk .d{color:var(--tk-50);font-size:13.5px}.ts-pk .l{color:var(--tk-50);font-size:12.5px;margin-top:8px}
.ts-pk .bx{position:absolute;top:16px;right:16px;width:24px;height:24px;border-radius:7px;border:1.5px solid var(--tk-30);display:grid;place-items:center;color:#fff}.ts-pk.on .bx{background:var(--tk-ink);border-color:var(--tk-ink)}
.ts-stk{display:flex;flex-direction:column;gap:14px;margin-top:28px}
.ts-done{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:var(--tk-mint-d);background:var(--tk-mint-50);border-radius:999px;padding:5px 12px 5px 10px;margin-top:22px}
@media(max-width:900px){.ts-cg{grid-template-columns:1fr}}
@media(max-width:760px){.ts-pick{grid-template-columns:1fr}}
@media(max-width:640px){.ts-ov{padding:0;align-items:flex-end}.ts-sheet{max-width:none;border-radius:22px 22px 0 0;max-height:94vh}.ts-body,.ts-foot{padding-left:20px;padding-right:20px}.ts-hd{padding-left:20px}.ts-g2,.ts-pick{grid-template-columns:1fr}}
.ts-pk.on.always{background:var(--tk-mint-50);border-color:var(--tk-mint);box-shadow:none;transform:none}.ts-pk.on.always .l{display:inline-flex;align-self:flex-start;background:var(--tk-mint);color:#fff;font-weight:600;font-size:12px;border-radius:999px;padding:3px 12px;margin-top:6px}
.ts-hero-p{display:flex;align-items:center;gap:12px;margin-top:16px;max-width:340px}.ts-hero-p .ts-bar{flex:1;background:#fff}.ts-hero-p span{font-size:12.5px;font-weight:600;white-space:nowrap}
.ts-hero-a{display:flex;flex-direction:column;gap:10px;align-items:stretch;flex-shrink:0}
.ts-st{display:flex;align-items:stretch;gap:14px;background:#fff;border:1.5px solid #CFEAE5;border-radius:20px;padding:18px 20px;margin-bottom:8px;font-family:"Poppins",system-ui,sans-serif;color:var(--tk-ink);font-size:14px;line-height:1.4}
.ts-st-l{flex:1;min-width:0}.ts-st-h{font-size:11.5px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--tk-50);margin-bottom:10px}.ts-st-n{display:flex;gap:10px}
.ts-st-ar{display:grid;place-items:center;color:var(--tk-30)}.ts-st-c{font-family:"Poppins",system-ui,sans-serif;color:var(--tk-50);font-size:13px;margin:0 0 18px 4px}
.ts-nd{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;padding:12px 14px;border-radius:14px;border:1.5px solid var(--tk-bd);background:#fff;position:relative}
.ts-nd b{font-weight:600;font-size:14.5px}.ts-nd small{color:var(--tk-50);font-size:12.5px}
.ts-ndi{width:22px;height:22px;border-radius:50%;border:1.5px solid var(--tk-bd2);display:grid;place-items:center;margin-bottom:8px;color:var(--tk-50)}
.ts-nd.ok .ts-ndi{background:var(--tk-mint);border-color:var(--tk-mint);color:#fff}.ts-nd.ok small{color:var(--tk-mint-d);font-weight:600}.ts-nd.part .ts-ndi{border-color:var(--tk-mint)}
.ts-nd.go{flex:0 0 150px;border-style:dashed}.ts-nd.go.lock{background:var(--tk-sun)}.ts-nd.go.open{border-style:solid;border-color:var(--tk-mint);background:var(--tk-mint-50)}.ts-nd.go.open .ts-ndi{background:var(--tk-mint);border-color:var(--tk-mint);color:#fff}.ts-nd.go.open small{color:var(--tk-mint-d);font-weight:600}
@media(max-width:700px){.ts-st{flex-direction:column}.ts-st-n{flex-direction:column}.ts-st-ar{transform:rotate(90deg)}.ts-nd.go{flex:1}}
.ts-dr-bk{position:fixed;inset:0;z-index:800;background:rgba(17,17,17,.28);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);display:flex;justify-content:flex-end;animation:tsfade .2s ease both}
.ts-dr{width:min(430px,100%);height:100%;background:#fff;box-shadow:-24px 0 60px -30px rgba(0,0,0,.4);padding:26px 28px;overflow:auto;animation:tsslide .3s cubic-bezier(.2,.8,.2,1) both;font-family:"Poppins",system-ui,sans-serif;color:var(--tk-ink);font-size:14px;line-height:1.5}
@keyframes tsslide{from{transform:translateX(40px);opacity:0}to{transform:none;opacity:1}}
.ts-dr-h{display:flex;align-items:center;gap:14px;margin-bottom:8px}.ts-dr-h>div{flex:1}.ts-dr-h h2{font-size:22px;font-weight:600;letter-spacing:-.5px;margin:0}.ts-dr-h p{color:var(--tk-50);margin:2px 0 0;font-size:13.5px}.ts-dr-h .ts-ring{width:46px;height:46px}.ts-dr-h .ts-xb{align-self:center}
.ts-dr-s{font-size:11.5px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--tk-50);margin:22px 0 8px}
.ts-dr-r{display:flex;align-items:center;gap:14px;padding:13px 0;border-top:1px solid var(--tk-bd)}.ts-dr-s+.ts-dr-r{border-top:0}.ts-dr-r>div{flex:1;min-width:0}.ts-dr-r b{font-weight:600;display:block}.ts-dr-r small{color:var(--tk-50);font-size:12.5px}
.ts-dr-i{width:24px;height:24px;border-radius:50%;border:1.5px solid var(--tk-bd2);display:grid;place-items:center;flex-shrink:0;color:var(--tk-50)}.ts-dr-i.ok{background:var(--tk-mint);border-color:var(--tk-mint);color:#fff}.ts-dr-i.open{border-color:var(--tk-mint);color:var(--tk-mint-d)}.ts-dr-r.lock b{color:var(--tk-50)}
.ts-sqL{width:34px;height:34px;border-radius:9px;background:#111;display:grid;place-items:center;flex-shrink:0}.ts-sqL i{width:16px;height:16px;border:2.5px solid #fff;border-radius:4px;display:block;position:relative}.ts-sqL i:after{content:"";position:absolute;inset:3px;background:#fff;border-radius:1px}
.ts-sqc{display:flex;gap:14px;align-items:center;border:1.5px solid var(--tk-bd);border-radius:16px;padding:14px 18px;margin-bottom:14px}.ts-sqc b{display:block;font-weight:600}.ts-sqc span{color:var(--tk-50);font-size:13px}
.ts-sql{list-style:none;margin:0 0 18px;padding:0;display:flex;flex-direction:column;gap:10px}.ts-sql li{display:flex;gap:10px;align-items:flex-start}.ts-sql li span{width:20px;height:20px;border-radius:50%;background:var(--tk-mint-50);color:var(--tk-mint-d);display:grid;place-items:center;flex-shrink:0;margin-top:1px}
.ts-sqa{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:8px}
.ts-btn.sqb{background:#111;color:#fff;text-shadow:none}.ts-btn.sqb:hover:not(:disabled){box-shadow:4px 5px 0 #fff,4px 5px 0 1.5px #111}
.ts-sqf{border:1.5px solid var(--tk-bd);border-radius:18px;padding:22px;display:flex;flex-direction:column;gap:14px}.ts-sqf label{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:500}
.ts-sqh{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.ts-sqh b{font-size:17px}.ts-sqh small{width:100%;color:var(--tk-50);font-size:12.5px}.ts-sqx{display:flex;justify-content:space-between;font-size:13px;color:var(--tk-50);gap:10px;flex-wrap:wrap}
.ts-sqok{display:flex;gap:12px;align-items:center;border:1.5px solid var(--tk-bd);border-radius:14px;padding:12px 16px;margin-bottom:14px;font-size:14px}.ts-sqok small{display:block;color:var(--tk-50);font-size:12.5px}
.ts-svs2{margin-bottom:20px}.ts-svs{margin-bottom:20px;font-family:"Poppins",system-ui,sans-serif;color:var(--tk-ink);font-size:14px;line-height:1.5}
.ts-svs-h{display:flex;align-items:baseline;gap:12px;margin:6px 2px 12px}.ts-svs-h h3{font-size:18px;font-weight:600;letter-spacing:-.3px;margin:0}.ts-svs-h span{color:var(--tk-50);font-size:13px}
.ts-svs-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.ts-sv{display:flex;flex-direction:column;gap:8px;text-align:left;font:inherit;color:inherit;background:#fff;border:1.5px solid var(--tk-bd);border-radius:18px;padding:20px 22px;cursor:pointer;transition:transform .15s,box-shadow .15s,border-color .15s}
.ts-sv:hover{border-color:var(--tk-ink);transform:translate(-2px,-2px);box-shadow:4px 5px 0 var(--tk-ink)}.ts-sv.nx{border-color:var(--tk-mint);box-shadow:0 0 0 4px rgba(79,194,180,.18)}.ts-sv.nx:hover{box-shadow:4px 5px 0 var(--tk-ink)}
.ts-sv-t{display:flex;align-items:center;justify-content:space-between;gap:10px}.ts-sv-t b{font-size:17px;font-weight:600}.ts-sv-s{font-size:12.5px;color:var(--tk-50);white-space:nowrap}.ts-sv-d{color:var(--tk-50);font-size:13.5px}
@media(max-width:820px){.ts-svs-g{grid-template-columns:1fr}}

.dh{font-family:"Poppins",system-ui,sans-serif;color:#111;margin:6px 0 28px}
.dh1{padding:34px 4px 18px;max-width:920px}
.dh-ic{width:58px;height:58px;border-radius:18px;background:#111;display:grid;place-items:center;margin-bottom:26px}.dh-ic img{height:28px;animation:tsvib 1.8s ease-in-out infinite;transform-origin:50% 60%}
.dh-h{font-size:clamp(32px,4.4vw,54px);font-weight:700;letter-spacing:-1.8px;line-height:1.08;margin:0;min-height:2.16em}
.dh-s{font-size:18px;color:#6B6B6B;margin:16px 0 0;max-width:540px;line-height:1.5}
.dh-a{display:flex;align-items:center;gap:18px;margin-top:28px;flex-wrap:wrap}.dh-b{height:52px;padding:0 30px;font-size:16px;border-radius:14px}.dh-m{color:#6B6B6B;font-size:14px}
.dh-later{margin-top:26px;color:#6B6B6B;font-size:14px}.dh-later button{border:0;background:none;font:inherit;font-weight:600;color:var(--tk-mint-d);cursor:pointer;text-decoration:underline;text-underline-offset:3px;padding:0}
.dh-c{display:inline-block;width:3px;height:.9em;background:#4FC2B4;margin-left:3px;vertical-align:-.08em;animation:dhc .8s steps(1) infinite}@keyframes dhc{50%{opacity:0}}
.dh-fresh .dh-s,.dh-fresh .dh-a,.dh-fresh .dh-later,.dh-fresh .dh-prev,.dh-fresh .dh-ic{animation:dhin .6s both}.dh-fresh .dh-s{animation-delay:.9s}.dh-fresh .dh-a{animation-delay:1.2s}.dh-fresh .dh-later{animation-delay:1.5s}.dh-fresh .dh-prev{animation-delay:.6s}
@keyframes dhin{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.dh2{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:48px;align-items:center;padding:30px 4px 18px}
.dh-prev{background:#fff;border:1.5px solid #CFEAE5;border-radius:24px;padding:18px 20px 22px;box-shadow:0 20px 50px -30px rgba(31,110,98,.5);min-height:300px;display:flex;flex-direction:column}
.dh-pv-h{display:flex;align-items:center;gap:10px;margin-bottom:18px;font-size:14px}.dh-pv-h i{width:9px;height:9px;border-radius:50%;background:#4FC2B4;animation:dhd 1.4s infinite}.dh-pv-h small{margin-left:auto;color:#6B6B6B}
.dh-pv-b{display:flex;flex-direction:column;gap:12px;flex:1}
.dh-bub{max-width:88%;padding:12px 16px;border-radius:18px;font-size:15px;line-height:1.4;animation:dhin .35s both}.dh-bub.c{background:#EAE9E4;border-bottom-left-radius:6px;align-self:flex-start}.dh-bub.e{background:#DDF2EE;color:#0f4f45;border-bottom-right-radius:6px;align-self:flex-end}
.dots{display:inline-flex;gap:4px}.dots i{width:6px;height:6px;border-radius:50%;background:#999;animation:dhd 1s infinite}.dots i:nth-child(2){animation-delay:.15s}.dots i:nth-child(3){animation-delay:.3s}@keyframes dhd{0%,60%,100%{opacity:.3}30%{opacity:1}}
@media(max-width:900px){.dh2{grid-template-columns:1fr}}
.fq-src{display:flex;align-items:center;gap:8px;color:var(--tk-mint-d);font-weight:600;font-size:13.5px;margin-bottom:6px}.fq-src span{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--tk-mint-50)}
.fq-cat{font-size:12px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--tk-50);margin:22px 0 4px}.fq-cat.gap{margin-top:30px;padding-top:20px;border-top:1.5px dashed var(--tk-bd2);text-transform:none;letter-spacing:0;font-size:15px;color:var(--tk-ink)}
.fq-r{display:flex;gap:16px;align-items:flex-start;padding:14px 0;border-bottom:1px solid var(--tk-bd)}.fq-r>div{flex:1;min-width:0}.fq-r b{display:block;font-weight:600;font-size:14.5px}.fq-r span{display:block;color:var(--tk-50);font-size:14px;margin-top:3px}
.fq-e{border:0;background:none;font:inherit;font-size:13px;font-weight:600;color:var(--tk-50);cursor:pointer;opacity:.5;transition:opacity .15s;padding:2px 6px}.fq-r:hover .fq-e,.fq-e:focus{opacity:1}.fq-e:hover{color:var(--tk-ink)}
.fq-r.ed{flex-direction:column;gap:8px}.fq-ea{display:flex;gap:14px;align-items:center}.fq-r.sug{align-items:flex-end}.fq-r.sug .ts-in{margin-top:8px}.fq-add{margin-top:18px;font-size:14px}.fq-you{font-style:normal;font-weight:600;font-size:11px;letter-spacing:.04em;color:var(--tk-mint-d);background:var(--tk-mint-50);border-radius:999px;padding:2px 8px;margin-left:6px;vertical-align:1px}.dh2 .dh-h{font-size:clamp(30px,3.5vw,46px)}

.dh2{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(340px,430px);gap:56px;align-items:center;min-height:calc(100vh - 150px);padding:8px 10px}.dh2.compact{min-height:0;padding-top:22px}
.dh2-bg{position:absolute;inset:0;pointer-events:none;z-index:0}.dh2-bg i{position:absolute;border-radius:50%}.dh2-bg i:nth-child(1){width:480px;height:480px;right:0;top:-30px;background:radial-gradient(circle,rgba(79,194,180,.26) 0%,rgba(79,194,180,0) 68%)}.dh2-bg i:nth-child(2){width:420px;height:420px;left:22%;bottom:-60px;background:radial-gradient(circle,rgba(215,242,107,.32) 0%,rgba(215,242,107,0) 70%)}
.dh2>:not(.dh2-bg){position:relative;z-index:1}
.dh-pill{display:inline-flex;align-items:center;gap:9px;background:#fff;border:1.5px solid #CFEAE5;border-radius:999px;padding:6px 16px 6px 7px;font-size:13.5px;font-weight:500;margin-bottom:24px;box-shadow:0 6px 20px -12px rgba(31,110,98,.5)}.dh-pill em{font-style:normal;width:22px;height:22px;border-radius:50%;background:#4FC2B4;color:#fff;display:grid;place-items:center;font-size:12px;font-weight:700}
.dh-mk{background:linear-gradient(transparent 60%,#B7E8DF 60%);color:inherit;padding:0 3px;margin:0 -3px;border-radius:4px}
.dh-steps{display:flex;gap:12px;list-style:none;padding:0;margin:40px 0 0;font-size:13.5px;color:#6B6B6B;flex-wrap:wrap}.dh-steps li{display:flex;align-items:center;gap:8px}.dh-steps li:not(:last-child):after{content:"";width:30px;height:1.5px;background:#D6D4CD;margin-left:4px}
.dh-steps .n{width:24px;height:24px;border-radius:50%;border:1.5px solid #D6D4CD;display:grid;place-items:center;font-size:11.5px;font-weight:600;background:#fff}.dh-steps .on{color:#111;font-weight:600}.dh-steps .on .n{background:#111;border-color:#111;color:#fff}.dh-steps .done{color:#1F6E62}.dh-steps .done .n{background:#4FC2B4;border-color:#4FC2B4;color:#fff}
.dh-phone{background:#111;color:#fff;border-radius:36px;padding:22px 20px 18px;min-height:470px;display:flex;flex-direction:column;box-shadow:0 44px 80px -34px rgba(17,17,17,.6),0 0 0 9px rgba(255,255,255,.6);position:relative;overflow:hidden}
.dh-phone:before{content:"";position:absolute;left:50%;top:9px;width:70px;height:5px;margin-left:-35px;border-radius:5px;background:#2b2b2b}
.ph-top{display:flex;align-items:center;gap:12px;margin-top:10px}.ph-top>div{flex:1}.ph-top b{display:block;font-size:16px;font-weight:600}.ph-top small{color:#9a9a96;font-size:12.5px}
.ph-av{width:42px;height:42px;border-radius:50%;background:#222;border:1.5px solid #4FC2B4;display:grid;place-items:center;animation:dhring 2s ease-out infinite}.ph-av img{height:20px;animation:tsvib 1.8s ease-in-out infinite;transform-origin:50% 60%}
@keyframes dhring{0%{box-shadow:0 0 0 0 rgba(79,194,180,.55)}100%{box-shadow:0 0 0 14px rgba(79,194,180,0)}}
.ph-live{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#4FC2B4}.ph-live i{width:8px;height:8px;border-radius:50%;background:#4FC2B4;animation:dhd 1.2s infinite}
.ph-wave{display:flex;align-items:center;justify-content:center;gap:3px;height:34px;margin:22px 0 18px}.ph-wave i{width:3px;height:var(--h);border-radius:3px;background:#4FC2B4;opacity:.85;animation:dhw 1.1s ease-in-out var(--d) infinite}
@keyframes dhw{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1.25)}}
.dh-phone .dh-pv-b{justify-content:flex-end;gap:14px}.dh-phone .dh-bub{max-width:90%;font-size:15.5px;padding:13px 17px}.dh-phone .dh-bub.c{background:#2a2a2a;color:#eee}.dh-phone .dh-bub.e{background:#4FC2B4;color:#06231e;font-weight:500}.dh-phone .dots i{background:#bbb}.dh-phone .dh-bub.e .dots i{background:#06231e}
.ph-foot{margin-top:18px;text-align:center;color:#8d8d89;font-size:12.5px}
.dh2 .dh-h{font-size:clamp(32px,3.5vw,47px);min-height:0}.dh2 .dh-s{font-size:18px;max-width:500px}.dh2 .dh-b{height:54px;padding:0 34px;font-size:16.5px}
.dh-fresh .dh-pill,.dh-fresh .dh-steps,.dh-fresh .dh-phone{animation:dhin .7s both}.dh-fresh .dh-pill{animation-delay:.1s}.dh-fresh .dh-steps{animation-delay:1.6s}.dh-fresh .dh-phone{animation-delay:.5s}
@media(max-width:1000px){.dh2{grid-template-columns:1fr;gap:36px;min-height:0}.dh-phone{min-height:400px}}

.fw-n{margin:0 0 6px}.fw-n small{display:block;color:var(--tk-50);font-size:12px;letter-spacing:.06em;text-transform:uppercase;margin-bottom:2px}
.fw-s{display:flex;align-items:center;gap:10px;font-weight:600;font-size:14.5px;margin:22px 0 8px}.fw-s span{width:24px;height:24px;border-radius:50%;background:var(--tk-ink);color:#fff;display:grid;place-items:center;font-size:12px}
.fw-h{color:var(--tk-50);font-size:13px;margin-top:6px}.fw-o{background:var(--tk-sun);border-radius:14px;padding:14px 16px;font-size:14px}
.fw-c{display:flex;align-items:center;gap:14px;background:var(--tk-sun);border-radius:14px;padding:12px 16px;margin-bottom:8px}.fw-c>div{flex:1;min-width:0}.fw-c b{display:block;font-weight:600;font-size:14px}.fw-c span{display:block;color:var(--tk-50);font-size:12.5px}.fw-c code{font-family:"JetBrains Mono",monospace;font-size:14px;background:#fff;border:1.5px solid var(--tk-bd);border-radius:10px;padding:6px 10px}
select.ts-in{appearance:auto;height:46px}
.fw-tick{display:flex;align-items:center;gap:12px;width:100%;margin-top:22px;padding:14px 16px;border:1.5px solid var(--tk-bd2);border-radius:14px;background:#fff;font:inherit;font-weight:600;cursor:pointer;text-align:left;transition:all .15s}.fw-tick i{width:24px;height:24px;border-radius:7px;border:1.5px solid var(--tk-bd2);display:grid;place-items:center;color:transparent}.fw-tick.on{border-color:var(--tk-mint);background:var(--tk-mint-50)}.fw-tick.on i{background:var(--tk-mint);border-color:var(--tk-mint);color:#fff}
#fwdn{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:11px 26px;background:#FFF6DD;border-bottom:1.5px solid #F0D58C;font-family:"Poppins",system-ui,sans-serif;font-size:14px}.fwdn-t{flex:1;min-width:260px}.fwdn-t b{display:block;font-weight:600}.fwdn-t span{color:#6B6B6B;font-size:13px}.fwdn-t code{font-family:"JetBrains Mono",monospace;font-size:12.5px;color:#111}
#ts-co{position:fixed;inset:0;z-index:1000;background:#fff;overflow:auto;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1a1a1a;animation:tsfade .2s ease both}
.co{max-width:1040px;margin:0 auto;padding:0 28px 60px}.co-bar{display:flex;align-items:center;justify-content:space-between;height:68px}.co-back{border:0;background:none;font:inherit;font-size:14px;color:#555;cursor:pointer}.co-proto{font-size:12.5px;color:#8a6a12;background:#FFF1CF;border-radius:999px;padding:4px 12px}
.co-g{display:grid;grid-template-columns:1fr 1fr;gap:80px;margin-top:20px}.co-sub{color:#666;font-size:15px}.co-price{font-size:38px;font-weight:600;margin:6px 0 30px}.co-price small{font-size:15px;color:#777;font-weight:400}
.co-item{display:flex;align-items:center;gap:14px;padding:14px 0;border-top:1px solid #e6e6e6}.co-item>div{flex:1}.co-item b{display:block;font-weight:600;font-size:15px}.co-item span{color:#777;font-size:13.5px}.co-item em{font-style:normal;font-weight:500}.co-ic{width:44px;height:44px;border-radius:10px;background:#111;display:grid;place-items:center}.co-ic img{height:22px}
.co-tot{display:flex;justify-content:space-between;padding:9px 0;color:#555;font-size:14.5px;border-top:1px solid #f0f0f0}.co-tot.b{color:#1a1a1a;font-weight:600;border-top:1px solid #e6e6e6;margin-top:6px;padding-top:14px}
.co-r h2{font-size:18px;font-weight:600;margin:6px 0 18px}.co-r label{display:block;font-size:13.5px;color:#555;margin-bottom:16px}.co-r input,.co-r select{display:block;width:100%;box-sizing:border-box;margin-top:6px;height:44px;border:1px solid #d0d0d0;border-radius:8px;padding:0 12px;font:inherit;font-size:15px;color:#1a1a1a;background:#fff}
.co-card{margin-top:6px}.co-card>input{border-radius:8px 8px 0 0;margin:0}.co-2{display:grid;grid-template-columns:1fr 1fr}.co-2 input{margin:0;border-radius:0 0 0 8px;border-top:0}.co-2 input+input{border-radius:0 0 8px 0;border-left:0}
.co-pay{width:100%;height:50px;border:0;border-radius:8px;background:#1a1a1a;color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer;margin-top:6px;display:flex;align-items:center;justify-content:center;gap:10px}.co-pay:disabled{opacity:.8;cursor:default}.co-fine{text-align:center;color:#888;font-size:12.5px;margin-top:12px}
.co-sp{width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;animation:cosp .7s linear infinite}@keyframes cosp{to{transform:rotate(360deg)}}
.co-ok{text-align:center;padding:60px 10px}.co-okc{width:64px;height:64px;border-radius:50%;background:#2e9e6a;color:#fff;display:grid;place-items:center;margin:0 auto 18px}.co-ok h2{margin:0 0 6px}.co-ok p{color:#777;margin:0}
@media(max-width:820px){.co-g{grid-template-columns:1fr;gap:30px}}

.fp-hero{position:relative;background:#111;color:#fff;border-radius:22px;padding:24px 28px 26px;overflow:hidden}.fp-hero:after{content:"";position:absolute;right:-60px;top:-80px;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,rgba(79,194,180,.35),rgba(79,194,180,0) 70%)}
.fp-top{display:flex;gap:12px;align-items:center;font-size:12px;letter-spacing:.1em;color:#9a9a96;margin-bottom:12px}.fp-act{border:1px solid #2f5f58;background:#173a35;color:#7FE8D8;border-radius:999px;padding:3px 12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase}.fp-act.no{border-color:#555;background:#222;color:#bbb}
.fp-num{font-family:"JetBrains Mono",monospace;font-size:40px;letter-spacing:-.5px;font-weight:500}.fp-sub{color:#bdbdb8;margin-top:8px;font-size:14px}.fp-copy{position:absolute;right:24px;top:22px;z-index:1}
.fp-row{display:grid;grid-template-columns:1fr 1fr;gap:20px}.fp-ag{display:flex;align-items:center;gap:12px;border:1.5px solid var(--border);border-radius:14px;padding:12px 14px;background:var(--panel)}.fp-ag span{width:36px;height:36px;border-radius:50%;background:var(--mint-50);color:var(--mint-700);display:grid;place-items:center;font-weight:600}.fp-ag b{display:block;font-size:15px}.fp-ag small{color:var(--ink-50);font-size:12.5px}
.fp-ok{display:flex;align-items:center;gap:10px;margin-top:18px;background:var(--mint-50);color:var(--mint-700);border-radius:12px;padding:12px 16px;font-weight:500}.fp-ok i{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--mint-500);color:#fff}
@media(max-width:820px){.fp-row{grid-template-columns:1fr}.fp-num{font-size:28px}}

.dh-art{position:relative;min-height:470px;border-radius:30px;overflow:hidden;background:#fff;border:1.5px solid #E6E4DE;box-shadow:0 30px 70px -40px rgba(17,17,17,.45)}
.dh-art [data-s]{opacity:0;transform:translateY(8px);transition:opacity .45s ease,transform .45s ease}.dh-art [data-s].in{opacity:1;transform:none}
.dh-art.enq{background:linear-gradient(180deg,#fff 0%,#FFF6F3 100%)}
.enq .a-rg{position:absolute;left:50%;top:42%;border-radius:50%;transform:translate(-50%,-50%)}.enq .a-rg1{width:200px;height:200px;background:rgba(127,216,216,.22);border:1.5px solid rgba(79,194,180,.4);animation:artp 3.4s ease-in-out infinite}.enq .a-rg2{width:330px;height:330px;background:rgba(255,160,150,.1);border:1.5px solid rgba(255,140,130,.28)}.enq .a-rg3{width:470px;height:470px;border:1.5px solid rgba(255,140,130,.16)}
@keyframes artp{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.07)}}@keyframes artspin{to{transform:rotate(360deg)}}
.enq .a-dt{position:absolute;border-radius:50%;background:#9a9a9a}.enq .a-d1{width:14px;height:14px;left:14%;top:26%}.enq .a-d2{width:22px;height:22px;right:9%;top:50%;background:#8b8b8b}.enq .a-d3{width:10px;height:10px;left:30%;top:60%}
.enq .a-orb{position:absolute;left:50%;top:42%;width:0;height:0;animation:artspin 30s linear infinite}.enq .a-orb b{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:#111;color:#fff;display:grid;place-items:center;transform:rotate(var(--a)) translateY(-138px) rotate(calc(var(--a) * -1))}.enq .a-orb b>i{display:grid;place-items:center;animation:artspin 30s linear infinite reverse}
.enq .a-core{position:absolute;left:50%;top:42%;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;background:#7FD8D8;border:3px solid #111;display:grid;place-items:center;box-shadow:0 0 0 12px rgba(127,216,216,.25);color:#111}
.enq .a-core span{grid-area:1/1;font-size:62px;font-weight:700;line-height:1;transition:opacity .35s,transform .35s;display:grid;place-items:center}.enq .a-core .a-a{opacity:0;transform:scale(.4)}.dh-art.ans .a-core .a-q{opacity:0;transform:scale(.4)}.dh-art.ans .a-core .a-a{opacity:1;transform:none}
.enq .a-qa{position:absolute;left:18px;right:18px;bottom:16px;height:118px}.enq .a-qa>div{position:absolute;inset:0;display:flex;flex-direction:column;gap:9px;opacity:0;transform:translateY(10px);transition:opacity .4s,transform .4s}.enq .a-qa>div.in{opacity:1;transform:none}
.enq .a-qb{align-self:flex-start;background:#fff;border:1.5px solid #E6E4DE;border-radius:16px 16px 16px 4px;padding:10px 14px;font-size:14.5px;max-width:86%}.enq .a-ab{align-self:flex-end;background:#111;color:#fff;border-radius:16px 16px 4px 16px;padding:10px 14px;font-size:14.5px;max-width:90%;opacity:0;transform:translateY(6px);transition:opacity .4s .1s,transform .4s .1s}.enq .a-qa>div.ans .a-ab{opacity:1;transform:none}
.dh-art.agent,.dh-art.calls{background:#fff}
.agent .a-rg,.calls .a-rg{position:absolute;left:50%;top:44%;border-radius:50%;border:1.5px solid #FFA6A6;transform:translate(-50%,-50%);animation:agr 4.6s ease-out infinite;opacity:0}
.agent .a-rg2,.calls .a-rg2{animation-delay:1.5s}.agent .a-rg3,.calls .a-rg3{animation-delay:3s}.calls .a-rg1{animation-delay:0s}
.agent .a-rg,.calls .a-rg{width:120px;height:120px}
@keyframes agr{0%{width:90px;height:90px;opacity:.7}100%{width:420px;height:420px;opacity:0}}
.agent .a-card{position:absolute;left:24px;right:24px;top:48px;background:#fff;border:1.5px solid #000;border-radius:14px;padding:18px;z-index:2}
.agent .a-hd,.calls .a-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.agent .a-hd b{font-size:16px;display:block}.agent .a-hd small{font-size:12.5px;color:#666}.agent .a-ok{font-style:normal;font-size:11.5px;font-weight:700;background:#6dd5d5;border-radius:999px;padding:2px 10px}
.a-wave{display:flex;align-items:center;gap:3px;height:40px;margin:14px 0 10px}.a-wave i{display:block;flex:1;min-width:2px;background:#000;border-radius:2px;height:8px;animation:awv 1.1s ease-in-out infinite}.a-wave i:nth-child(3n){animation-delay:.2s}.a-wave i:nth-child(3n+1){animation-delay:.45s}.a-wave i:nth-child(5n){animation-delay:.7s;background:#6dd5d5}
@keyframes awv{0%,100%{height:6px}50%{height:34px}}
.a-msgs{display:flex;flex-direction:column;gap:8px}.a-m{font-size:13.5px;padding:8px 12px;border-radius:12px;max-width:88%}.a-m.c{background:#f2f2f2;align-self:flex-start}.a-m.e{background:#e4f7f7;align-self:flex-end}
.calls .a-ph{position:absolute;left:50%;top:28%;transform:translateX(-50%);width:84px;height:84px;border-radius:50%;background:#6dd5d5;border:1.5px solid #000;display:grid;place-items:center;z-index:2;animation:aph 1.6s ease-in-out infinite}
@keyframes aph{0%,100%{transform:translateX(-50%) rotate(0)}10%{transform:translateX(-50%) rotate(-12deg)}20%{transform:translateX(-50%) rotate(12deg)}30%{transform:translateX(-50%) rotate(-8deg)}40%{transform:translateX(-50%) rotate(0)}}
.calls .a-cl{position:absolute;left:24px;right:24px;bottom:28px;display:flex;flex-direction:column;gap:8px;z-index:2}.calls .a-row{background:#fff;border:1px solid #d9d9d9;border-radius:10px;padding:9px 14px;display:flex;justify-content:space-between;gap:10px}.calls .a-row b{font-size:13.5px}.calls .a-row small{font-size:12px;color:#666}.calls .a-row.ok{background:#e4f7f7;border-color:#6dd5d5}
@media(prefers-reduced-motion:reduce){.agent .a-rg,.calls .a-rg,.a-wave i,.calls .a-ph{animation:none}}
.dh-art.res{padding:26px 22px;background:#fff}.res .a-tabs{display:flex;gap:10px;margin-bottom:18px;opacity:.55}.res .a-tabs span{border:1.5px solid #E6E4DE;border-radius:14px;padding:11px 15px;font-size:13.5px;color:#9a9a96;white-space:nowrap}
.res .a-card{background:#0d0d0d;border:3px solid #7FD8D8;border-radius:22px;padding:18px 20px 20px;color:#fff}.res .a-hd{display:flex;align-items:center;gap:10px}.res .a-hd b{font-size:17px}.res .a-hd small{display:block;color:#9a9a96;font-size:12.5px;margin-top:1px}.res .a-ok{margin-left:auto;font-style:normal;background:#7FD8D8;color:#06231e;font-weight:600;font-size:13px;border-radius:9px;padding:6px 13px}
.res .a-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0}.res .a-f{background:#1b1b1b;border-radius:13px;padding:12px 14px}.res .a-f.a-wide{grid-column:1/-1}.res .a-f small{display:block;color:#9a9a96;font-size:11.5px;margin-bottom:2px}.res .a-f b{font-size:15.5px;font-weight:600}
.res .a-tl{border-top:1px solid #2a2a2a;padding-top:14px;display:flex;flex-direction:column;gap:10px}.res .a-t{display:flex;gap:10px;align-items:center;font-size:13.5px;color:#cfcfca}.res .a-t i{width:18px;height:18px;border-radius:50%;background:#7FD8D8;display:grid;place-items:center;color:#06231e;font-size:10.5px;font-style:normal;font-weight:700}
.dh-art.ord{background:#fff}.ord .a-bk{position:absolute;left:50%;transform:translateX(-50%);border-radius:22px 22px 0 0;display:block}.ord .a-b1{top:34px;width:62%;height:90px;background:#d9d9d6}.ord .a-b2{top:52px;width:78%;height:90px;background:#a3a3a0}
.ord .a-card{position:absolute;left:20px;right:20px;top:86px;bottom:0;background:#0d0d0d;border-radius:24px 24px 0 0;padding:20px 22px;color:#fff}.ord .a-hd{display:flex;align-items:center;gap:10px}.ord .a-hd b{font-size:19px;font-weight:600}.ord .a-hd small{display:block;color:#a9a9a5;font-size:12.5px}.ord .a-ok{margin-left:auto;font-style:normal;background:#7FD8D8;color:#06231e;font-weight:600;font-size:13px;border-radius:9px;padding:6px 13px}
.ord .a-items{margin:16px 0 4px;display:flex;flex-direction:column;gap:9px}.ord .a-items>div{display:flex;justify-content:space-between;font-size:14.5px}.ord .a-items b{font-weight:600}.ord .a-items .a-mod{color:#7FD8D8;font-size:13px}.ord .a-tot{display:flex;justify-content:space-between;border-top:1px solid #2a2a2a;margin-top:12px;padding-top:12px;font-size:16px;font-weight:600}
.ord .a-meta{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px}.ord .a-meta>div{background:#1b1b1b;border-radius:12px;padding:10px 12px}.ord .a-meta small{display:block;color:#9a9a96;font-size:11.5px}.ord .a-meta b{font-size:14px}

.dh-next{margin:6px 0 26px;font-family:"Poppins",system-ui,sans-serif;color:#111}.dh-nx-h{display:flex;align-items:baseline;gap:12px;margin:0 2px 12px}.dh-nx-h h3{font-size:18px;font-weight:600;margin:0}.dh-nx-h span{color:#6B6B6B;font-size:13px}
.dh-nx-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px}
.dh-nx{display:flex;gap:18px;align-items:center;background:#fff;border:1.5px solid #E6E4DE;border-radius:22px;padding:14px;cursor:pointer;transition:transform .15s,box-shadow .15s,border-color .15s}.dh-nx:hover{transform:translate(-2px,-2px);box-shadow:4px 5px 0 #111;border-color:#111}
.dh-nx-art{width:176px;height:196px;border-radius:16px;overflow:hidden;flex-shrink:0;position:relative;background:#fff;border:1px solid #EEEDE8}.dh-nx-art .dh-art{position:absolute;left:0;top:0;width:430px;min-height:470px;transform:scale(.41);transform-origin:0 0;border:0;box-shadow:none;pointer-events:none}
.dh-nx-t b{display:block;font-size:16.5px;font-weight:600}.dh-nx-t span{display:block;color:#6B6B6B;font-size:13.5px;margin:4px 0 12px}
@media(max-width:700px){.dh-nx-g{grid-template-columns:1fr}}
.dh-tip{display:flex;align-items:center;gap:14px;background:#fff;border:1.5px solid #CFEAE5;border-radius:16px;padding:12px 16px;margin:0 0 18px;font-family:"Poppins",system-ui,sans-serif;font-size:14px}.dh-tip>div{flex:1}.dh-tip b{display:block;font-weight:600}.dh-tip span{color:#6B6B6B;font-size:13px}
.ts-still{animation:none!important}
@media(prefers-reduced-motion:reduce){.ts-sheet,.ts-ov{animation:none}}
`;
var sty=document.createElement('style');sty.textContent=CSS;(document.head||document.documentElement).appendChild(sty);

/* ── model ── */
var ENQ=window.TS_ENQ||'Enquiries';
var SVC={kb:{n:'FAQs'},enq:{n:ENQ,d:'Answers questions, like hours and menu'},res:{n:'Reservations',d:'Books tables'},ord:{n:'Ordering',d:'Takes pickup and delivery orders'},go:{n:'Go live',d:'Subscribe and forward your line'}};
var STEPS={
 res:[['rules','Booking rules'],['faq','FAQs']],
 kb:[['all','FAQs']],
 enq:[['faq','FAQs']],
 ord:[['menu','Menu'],['svc','Pickup & delivery'],['tax','Taxes'],['pay','Payments'],['faq','FAQs']],
 go:[['sub','Subscribe'],['fwd','Forward your line']]};
var NUM='+1 (312) 555-0147';
TS.cfg={outlets:1,price:350};

function fresh(){return{
 svc:{res:true,ord:true},
 d:{brand:'ROSSA Pizzeria',faqs:[['Do you have gluten-free crusts?','Yes, on any 12-inch pizza.','general'],['Is there parking nearby?','Yes, street parking and a garage next door.','general'],['Do you have vegan options?','Yes, a vegan cheese pizza and several pastas.','general'],['Can you host a private party?','Yes, up to 40 guests.','general'],
  ['Do you take walk-ins?','Yes, subject to availability. Booking is recommended on weekends.','res'],['How far ahead can I book?','Up to 30 days ahead.','res'],['Can I book for a large group?','Yes, up to 12 guests by phone.','res'],
  ['Do you deliver?','Yes, within 3 miles.','ord'],['How long does pickup take?','About 20 minutes.','ord'],['Is there a delivery fee or minimum?','A $3 fee and a $15 minimum.','ord'],
  ['Do you cater?','Yes. We cater events of 20 or more. Call us for a quote.','catering'],['How much notice do you need for catering?','At least 48 hours.','catering'],
  ['Do you have live music?','Yes, every Friday and Saturday from 7 PM.','music'],['Can I book the restaurant for a music event?','Yes, for private events on weekdays.','music']],agent:{name:'Emma',voice:'allie',greet:''},outlet:null,
  res:{perDay:50,win:30,minP:1,maxP:12,dur:90,notice:60},
  menu:{src:null,n:0},
  svc:{pick:true,prep:20,del:false,mi:3,eta:35,fee:3,min:15},
  tax:{on:true,type:'Tax',n:'Sales tax',app:'Item',base:'Subtotal − discount',calc:'Additive',vt:'%',v:10.25,delfee:false,ch:'both'},
  pay:{conn:false,pick:'store',capOn:true,cap:30,repeatOn:true,repeatN:1,fbPk:false,fbDl:false},
  fwd:'busy'},
 done:{},sub:false,trial:false};}
var s=fresh(),L=[];
var UI={open:false,svc:null,step:null,stage:'form',mp:null,err:'',more:false};

TS.get=function(){return s;};
TS.on=function(f){L.push(f);};
function emit(){L.forEach(function(f){try{f(s);}catch(e){console.error(e);}});draw();}
function bcast(){if(window.parent!==window){try{window.parent.postMessage({tringg:'state',s:JSON.parse(JSON.stringify(s))},'*');}catch(e){}}}
TS.set=function(fn){fn(s);emit();bcast();};
window.addEventListener('message',function(e){var m=e.data;if(!m||!m.tringg)return;
 if(m.tringg==='state'&&m.s){s=m.s;emit();}
 if(m.tringg==='reset'){s=fresh();UI.open=false;emit();}});
TS.hello=function(){if(window.parent!==window){try{window.parent.postMessage({tringg:'hello'},'*');}catch(e){}}};

function act(){return !!(s.sub||s.trial);}
TS.active=act;
TS.gateNote=function(){return '';if(TS.canSub()||act())return '';return '<div class="ts-gate"><b>Set up one service first</b>Enquiries are ready. To go live, set up Reservations or Ordering at least once.<div class="r"><button class="ts-btn sm" onclick="TS.nav(\'reservations\')">Set up reservations</button><button class="ts-btn sm line" onclick="TS.nav(\'orders\')">Set up ordering</button></div></div>';};
TS.blank=function(){return fresh();};
TS.swap=function(n){TS.set(function(x){Object.keys(x).forEach(function(k){delete x[k];});Object.assign(x,n);});TS.ov={open:true,sel:null,collapsed:false};TS.welcomed=false;};
TS.canSub=function(){return Object.keys(s.done).some(function(k){return /^(enq|res|ord)\./.test(k)&&s.done[k];});};
TS.setPlan=function(p){TS.set(function(x){x.sub=p==='sub';x.trial=p==='trial';if(p==='none')delete x.done['go.sub'];else x.done['go.sub']=true;});};
TS.sel=function(k){return k==='go'||k==='enq'||!!s.svc[k];};
TS.stat=function(k){var a=STEPS[k],d=a.filter(function(x){return s.done[k+'.'+x[0]];}).length;return{done:d,total:a.length,left:a.length-d,complete:d===a.length};};
TS.nextStep=function(k){var x=STEPS[k].filter(function(x){return !s.done[k+'.'+x[0]];})[0];return x?x[0]:null;};
TS.ready=function(k){return TS.sel(k)&&TS.stat(k).complete;};
TS.live=function(k){return TS.ready(k)&&act();};
TS.allDone=function(){return ['enq','res','ord'].every(function(k){return !TS.sel(k)||TS.stat(k).complete;})&&act();};
TS.totals=function(){var d=0,t=0;['enq','res','ord'].forEach(function(k){if(!TS.sel(k))return;var x=TS.stat(k);d+=x.done;t+=x.total;});t+=1;if(act())d+=1;return{done:d,total:t};};
TS.toggle=function(k){TS.set(function(x){x.svc[k]=!x.svc[k];});};
TS.add=function(k){if(!s.svc[k])TS.set(function(x){x.svc[k]=true;});TS.open(k);};
TS.reset=function(){TS.set(function(x){var f=fresh();Object.keys(x).forEach(function(k){delete x[k];});Object.assign(x,f);});UI.open=false;TS.ov={open:true,sel:null,collapsed:false};TS.welcomed=false;TS.closeWelcome&&TS.closeWelcome();draw();};
TS.fill=function(){TS.set(function(x){x.svc.res=true;x.svc.ord=true;['enq','res','ord','go'].forEach(function(k){STEPS[k].forEach(function(t){x.done[k+'.'+t[0]]=true;});});x.sub=true;x.d.menu={src:'google',n:31};x.d.pay.conn=true;x.d.pay.pick='both';});};

/* ── helpers ── */
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function faqErr(c){return s.d.faqs.some(function(f){return (!c||(f[2]||'general')===c)&&(!String(f[0]).trim()||!String(f[1]).trim());})?'Fill in or remove the empty question':'';}
var CHK='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
var XI='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
function get(p){return p.split('.').reduce(function(o,k){return o[k];},s.d);}
TS.v=function(p,val,kind){var a=p.split('.'),k=a.pop(),o=a.reduce(function(o,k){return o[k];},s.d);if(kind==='n'){val=Number(val);if(isNaN(val))val=0;}o[k]=val;UI.err='';bcast();};
TS.vr=function(p,val,kind){TS.v(p,val,kind);draw();};
var q=function(v){return typeof v==='string'?"'"+v.replace(/'/g,"\\'")+"'":String(v);};
var fld=function(p,l,o){o=o||{};return '<label class="ts-f"><span>'+l+'</span><input class="ts-in" type="'+(o.t||'number')+'" '+(o.min!=null?'min="'+o.min+'" ':'')+(o.max!=null?'max="'+o.max+'" ':'')+(o.step?'step="'+o.step+'" ':'')+'value="'+esc(get(p))+'" onchange="TS.v(\''+p+'\',this.value,\''+(o.t==='text'?'s':'n')+'\')"></label>';};
var selF=function(p,l,opts){var v=get(p);return '<label class="ts-f"><span>'+l+'</span><select class="ts-sel" onchange="TS.v(\''+p+'\',this.value,\'n\')">'+opts.map(function(o){return '<option value="'+o[0]+'" '+(+o[0]===+v?'selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label>';};
var selS=function(p,l,opts){var v=get(p);return '<label class="ts-f"><span>'+l+'</span><select class="ts-sel" onchange="TS.v(\''+p+'\',this.value,\'s\')">'+opts.map(function(o){return '<option value="'+o[0]+'" '+(o[0]===v?'selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label>';};
var seg=function(p,opts,dis){var v=get(p);return '<div class="ts-seg">'+opts.map(function(o){return '<button '+(v===o[0]?'class="on" ':'')+((dis&&dis.indexOf(o[0])>=0)?'disabled ':'')+'onclick="TS.vr(\''+p+'\','+q(o[0])+')">'+o[1]+'</button>';}).join('')+'</div>';};
var sw=function(on,click,label,dis){return '<button class="ts-sw" role="switch" '+(dis?'disabled ':'')+'aria-checked="'+!!on+'" aria-label="'+label+'" onclick="'+click+'"></button>';};
var tg=function(l,d,r){return '<div class="ts-tg"><div><b>'+l+'</b>'+(d?'<span class="d">'+d+'</span>':'')+'</div><div class="r">'+(r||'')+'</div></div>';};
var inpS=function(p,suf,o){o=o||{};return '<span class="ts-suf"><input class="ts-in '+(o.w||'s')+'" type="number" min="'+(o.min==null?0:o.min)+'" '+(o.step?'step="'+o.step+'" ':'')+(o.dis?'disabled ':'')+'value="'+esc(get(p))+'" aria-label="'+suf+'" onchange="TS.v(\''+p+'\',this.value,\'n\')"> '+suf+'</span>';};

/* ── step bodies, same fields as Settings ── */
var BODY={};
BODY['res.rules']=function(){return {t:'Booking rules',d:'Set how many bookings Emma takes.',n:'You can change this later in Settings.',h:
 '<div class="ts-g2">'+fld('res.perDay','Max reservations a day',{min:1,max:500})+selF('res.win','Advance booking window',[[7,'7 days'],[14,'14 days'],[30,'30 days'],[60,'60 days'],[90,'90 days']])+fld('res.minP','Min party size',{min:1,max:50})+fld('res.maxP','Max party size',{min:1,max:100})+selF('res.dur','Booking length',[[60,'1 hour'],[90,'1.5 hours'],[120,'2 hours'],[150,'2.5 hours']])+selF('res.notice','Notice needed',[[0,'No notice'],[30,'30 min'],[60,'1 hour'],[120,'2 hours'],[240,'4 hours'],[1440,'1 day']])+'</div>'};};
var SRCS=[['google','Your Google profile menu','31 items found',31,'Quickest'],['square','Square POS','Gets your menu. Sends orders to Square.',42,'Connect'],['pos','Another POS','Toast, Clover and more',42],['web','Your restaurant website','Paste your menu page',26],['agg','From a delivery app','DoorDash, Uber Eats, Grubhub',34],['upload','Upload photos or a PDF','We read and build it',28],['scratch','Start from scratch','Add items yourself',0]];
BODY['ord.menu']=function(){var m=s.d.menu;
 if(UI.mp&&String(UI.mp).indexOf('sq')===0)return sqBody();
 if(UI.mp==='busy')return {t:'Reading your menu',d:'',h:'<div class="ts-busy"><b>Importing…</b><div class="ts-bar"><i id="ts-pb" style="width:8%"></i></div></div>'};
 if(UI.mp==='review'){var nm=(SRCS.filter(function(x){return x[0]===m.src;})[0]||[])[1]||'Menu';return {t:(m.n?m.n+' items':'Empty menu'),d:'Imported as a draft. Publish it, or fine-tune it in Menu.',n:'You can edit your menu later in Menu.',h:
  (m.src==='square'?'<div class="ts-sqok">'+SQLOGO+'<div><b>Connected to Square · '+esc(m.loc||'')+'</b><small>'+(m.sync?'Menu kept up to date':'Menu not synced')+' · '+(m.orders?'Orders go to Square':'Orders stay in Tringg')+'</small></div></div>':'')+(m.n?[['Pizza',9],['Pasta',6],['Starters',7],['Salads',4],['Desserts',3],['Drinks',2]].map(function(c){return '<div class="ts-cat"><span>'+c[0]+'</span><span>'+c[1]+'</span></div>';}).join(''):'<div class="ts-cat"><span>Add items in Menu after you finish</span><span></span></div>')+'<div class="ts-sub" style="color:var(--tk-50);font-size:13px">'+esc(nm)+' · <button class="ts-link" onclick="TS.menuAgain()">Change</button></div>'};}
 return {t:'Add your menu',d:'Emma uses your menu to take orders.',n:'You can edit your menu later in Menu.',h:SRCS.map(function(o){return '<button class="ts-opt" onclick="'+(o[0]==='square'?"TS.sq(\'sq1\')":"TS.menuPick(\'"+o[0]+"\')")+'"><span class="ts-rad"></span><span><b>'+o[1]+(o[4]?'<span class="ts-tag">'+o[4]+'</span>':'')+'</b><span class="d">'+o[2]+'</span></span></button>';}).join('')};};
TS.menuPick=function(k){UI.mp='busy';draw();var n=(SRCS.filter(function(x){return x[0]===k;})[0]||[])[3]||0,p=8,t=setInterval(function(){p+=26;var b=document.getElementById('ts-pb');if(b)b.style.width=Math.min(p,100)+'%';if(p>=100){clearInterval(t);if(UI.mp==='busy'&&UI.open){s.d.menu=k==='square'?{src:k,n:n,loc:SQL[UI.sq.loc][0],sync:UI.sq.sync,orders:UI.sq.orders}:{src:k,n:n};UI.mp='review';bcast();draw();}}},k==='scratch'?60:280);};
TS.more=function(){UI.more=!UI.more;draw();};
TS.menuAgain=function(){UI.mp='choose';draw();};
BODY['ord.svc']=function(){var q=s.d.svc;
 return {t:'Pickup & delivery',d:'Choose how customers get their order.',n:'You can change this later in Settings.',h:
 tg('Pickup','',inpS('svc.prep','min',{min:1,step:5,dis:!q.pick})+sw(q.pick,"TS.vr('svc.pick',"+!q.pick+")",'Pickup'))+
 tg('Delivery','',sw(q.del,"TS.vr('svc.del',"+!q.del+")",'Delivery'))+
 (q.del?'<div class="ts-sub"><div class="ts-g2">'+fld('svc.mi','Delivery radius (mi)',{min:0.5,step:0.5})+fld('svc.eta','Delivery time (min)',{min:5,step:5})+fld('svc.fee','Delivery fee ($)',{min:0,step:0.5})+fld('svc.min','Minimum order ($)',{min:0})+'</div></div>':'')};};
var CH={both:'Delivery + Pickup',d:'Delivery only',p:'Pickup only'};
BODY['ord.tax']=function(){var t=s.d.tax;
 var more='<div class="ts-sub" style="display:flex;flex-direction:column;gap:16px"><div class="ts-g2"><div class="ts-f"><span>Applied on</span>'+seg('tax.app',[['Item','Each item'],['Order','Whole order']])+'</div>'+selS('tax.base','Calculated on',[['Subtotal','Subtotal'],['Subtotal \u2212 discount','Subtotal \u2212 discount']])+'</div>'+
  '<div class="ts-f"><span>Calculation</span>'+seg('tax.calc',[['Additive','Added on top'],['Inclusive','Already in the price']])+'</div>'+
  tg('Also charge on the delivery fee','',sw(t.delfee,"TS.vr('tax.delfee',"+!t.delfee+")",'Charge on delivery fee'))+selS('tax.ch','Channel',[['both',CH.both],['d',CH.d],['p',CH.p]])+'</div>';
 return {t:'Taxes',d:'Add tax to orders. Turn it off if you charge none.',n:'You can change this later in Settings.',h:
 tg('I charge tax','',sw(t.on,"TS.vr('tax.on',"+!t.on+")",'Charge tax'))+
 (t.on?'<div class="ts-sub" style="display:flex;flex-direction:column;gap:16px"><div class="ts-f"><span>Type</span>'+seg('tax.type',[['Tax','Tax the guest pays'],['Charge','Charge you add']])+'</div>'+fld('tax.n','Name',{t:'text'})+
  '<div class="ts-g2"><div class="ts-f"><span>Value</span>'+seg('tax.vt',[['%','Percentage'],['flat','Flat amount']])+'</div>'+fld('tax.v',t.vt==='%'?'Percent':'Amount ($)',{min:0,step:0.25})+'</div></div>'+
  '<button class="ts-link ts-more" onclick="TS.more()">'+(UI.more?'Hide options':'More options')+'</button>'+(UI.more?more:''):'')};};
BODY['ord.pay']=function(){var p=s.d.pay,qual=p.capOn||p.repeatOn,
 rs=!qual?'Delivery is paid online only.':p.capOn&&p.repeatOn?'Cash only if $'+p.cap+' or less and a repeat customer. Otherwise online.':p.capOn?'Cash if $'+p.cap+' or less. Otherwise online.':'Cash for repeat customers. Otherwise online.';
 return {t:'Payments',d:'How customers pay. Choose at least one.',n:'You can change this later in Settings.',h:
 tg('Stripe account','',p.conn?'<span class="ts-tag" style="margin:0">Connected</span>':'<span class="ts-pl">Not connected</span><button class="ts-btn sm" onclick="TS.conn()">Connect payments</button>')+
 tg('Pickup payment','',seg('pay.pick',[['online','Online'],['store','At pickup'],['both','Both']],p.conn?null:['online','both']))+
 tg('Cash on delivery: order limit','',inpS('pay.cap','$ or less',{w:'m',min:1,dis:!p.capOn})+sw(p.capOn,"TS.vr('pay.capOn',"+!p.capOn+")",'Cash order limit'))+
 tg('Cash on delivery: repeat customers','',inpS('pay.repeatN','orders',{min:1,dis:!p.repeatOn})+sw(p.repeatOn,"TS.vr('pay.repeatOn',"+!p.repeatOn+")",'Cash for repeat customers'))+
 '<div class="ts-res"><b>Result:</b> '+rs+'</div>'+
 '<button class="ts-link ts-more" onclick="TS.more()">'+(UI.more?'Hide options':'More options')+'</button>'+
 (UI.more?'<div class="ts-sub">'+tg('Unpaid pickup: pay at pickup','',sw(p.fbPk&&p.pick==='both',"TS.vr('pay.fbPk',"+!p.fbPk+")",'Unpaid pickup',p.pick!=='both'))+
 tg('Unpaid delivery: switch to cash','',sw(p.fbDl&&qual,"TS.vr('pay.fbDl',"+!p.fbDl+")",'Unpaid delivery',!qual))+'</div>':'')};};
TS.conn=function(){s.d.pay.conn=true;if(s.d.pay.pick==='store')s.d.pay.pick='both';bcast();draw();};
BODY['go.sub']=function(){var N=TS.cfg.outlets,P=TS.cfg.price;var gate=(!s.sub&&!TS.canSub())?'<div class="ts-gate"><b>Set up one service to go live</b>Choose '+ENQ+', Reservations or Ordering and set it up. Then you can go live.<div class="r"><button class="ts-btn sm" onclick="TS.open(\'enq\')">Set up enquiries</button><button class="ts-btn sm line" onclick="TS.close();TS.nav(\'reservations\')">Reservations</button><button class="ts-btn sm line" onclick="TS.close();TS.nav(\'orders\')">Ordering</button></div></div>':'';return {t:s.sub?'You are live':'Go live',d:'Emma starts answering your calls.',n:'You can change your plan later in Settings.',h:gate+
 '<div class="ts-price">$'+(N*P).toLocaleString()+' <small>/ month · '+N+' location'+(N>1?'s':'')+'</small></div><div style="color:var(--tk-50);margin:6px 0 20px">Cancel any time.</div>'+TS.goSummary({finish:true})};};
BODY['go.fwd']=function(){return {t:'Forward your calls to this number',d:'Emma answers every call sent to this number.',n:'You can find this number later in Settings.',h:
 '<div class="ts-num"><span class="m">'+NUM+'</span><button class="ts-btn line sm" onclick="TS.copy(this)">Copy</button></div>'+
 '<div style="color:var(--tk-50);margin-top:2px">Ask your phone company to forward your restaurant line to this number.</div>'};};
TS.copy=function(b){try{navigator.clipboard.writeText('+13125550147').catch(function(){});}catch(e){}b.textContent='Copied';setTimeout(function(){if(b.isConnected)b.textContent='Copy';},1400);};
var CATS=[['general','General'],['res','Reservation'],['ord','Ordering'],['catering','Catering'],['music','Music events']];
function faqBlock(cat,title){var rows=s.d.faqs.map(function(f,i){return [f,i];}).filter(function(x){return (x[0][2]||'general')===cat;});
 return (title?'<div style="margin:22px 0 10px"><span class="ts-cat2 c-'+cat+'">'+title+'</span></div>':'')+rows.map(function(x){var f=x[0],i=x[1];return '<div class="ts-faq"><input class="ts-in" value="'+esc(f[0])+'" aria-label="Question" onchange="TS.faq('+i+',0,this.value)"><textarea class="ts-ta" rows="2" aria-label="Answer" onchange="TS.faq('+i+',1,this.value)">'+esc(f[1])+'</textarea><button class="ts-link" style="color:var(--tk-50);font-size:12.5px;align-self:flex-start" onclick="TS.faqDel('+i+')">Remove</button></div>';}).join('')+'<button class="ts-btn line sm" onclick="TS.faqAdd(\''+cat+'\')">Add a question</button>';}
TS.faq=function(i,j,v){s.d.faqs[i][j]=v;bcast();};TS.faqDel=function(i){s.d.faqs.splice(i,1);bcast();draw();};TS.faqAdd=function(c){s.d.faqs.push(['','',c]);bcast();draw();};
BODY['res.faq']=function(){return {t:'Reservation FAQs',d:'Questions customers ask about booking. Emma answers from these.',n:'You can edit FAQs later in Settings.',h:faqBlock('res')};};
BODY['ord.faq']=function(){return {t:'Ordering FAQs',d:'Questions customers ask about ordering.',n:'You can edit FAQs later in Settings.',h:faqBlock('ord')};};
BODY['kb.all']=function(){return {t:'FAQs',d:'Everything Emma can answer about your restaurant.',n:'You can edit FAQs later in Settings.',h:CATS.map(function(c){return faqBlock(c[0],c[1]);}).join('')};};
BODY['enq.faq']=BODY['kb.all'];
TS.faqPage=function(){var g=CATS.map(function(c){var r=s.d.faqs.filter(function(f){return (f[2]||'general')===c[0];});return r.length?'<div style="margin:0 0 12px"><span class="ts-cat2 c-'+c[0]+'">'+c[1]+'</span></div>'+r.map(function(f){return '<div><div class="fl">'+esc(f[0])+'</div><div class="fh">'+esc(f[1])+'</div></div>';}).join('<div class="sep"></div>'):'';}).filter(Boolean).join('<div class="sep"></div>');
 return '<div class="scard">'+g+'<div class="sep"></div><button class="btn btn-line btn-sm" style="align-self:flex-start" onclick="TS.open(\'kb\')">Edit FAQs</button></div>';};
var VAL={
 'res.faq':function(){return faqErr('res');},'enq.faq':function(){return faqErr();},'ord.faq':function(){return faqErr('ord');},'kb.all':function(){return faqErr();},
 'ord.menu':function(){return UI.mp==='review'?'':'Add your menu first';},
 'ord.svc':function(){var q=s.d.svc;return !q.pick&&!q.del?'Turn on pickup, delivery or both':(q.pick&&!(q.prep>0))?'Add a pickup prep time':(q.del&&!(q.mi>0))?'Add a delivery radius':'';},
 'ord.tax':function(){var t=s.d.tax;return t.on&&!String(t.n).trim()?'Add a name':'';},
 'ord.pay':function(){var p=s.d.pay;return (p.pick!=='store'&&!p.conn)?'Connect payments for online pickup':(s.d.svc.del&&!(p.conn||p.capOn||p.repeatOn))?'Delivery needs online payments or a cash rule':'';},
 'res.rules':function(){var r=s.d.res;return r.minP>r.maxP?'Min party size is above the max':'';}};

/* ── sheet ── */
function root(){var r=document.getElementById('ts-root');if(!r){r=document.createElement('div');r.id='ts-root';document.body.appendChild(r);}return r;}
function cur(){return STEPS[UI.svc];}
function idx(){return cur().map(function(x){return x[0];}).indexOf(UI.step);}
function draw(){
 var r=root();if(!UI.open){r.innerHTML='';return;}
 var k=UI.svc,st=cur(),i=idx(),last=i===st.length-1,key=k+'.'+UI.step,main;
 var dots=st.length>1?'<div class="ts-dots">'+st.map(function(x,j){var open=st.slice(0,j).every(function(y){return s.done[k+'.'+y[0]];});return '<button class="'+(s.done[k+'.'+x[0]]?'done ':'')+(j===i&&UI.stage==='form'?'on':'')+'" aria-label="'+x[1]+'" title="'+x[1]+'" '+(open?'':'disabled ')+'onclick="TS.goto(\''+x[0]+'\')"></button>';}).join('')+'<span>'+(UI.stage==='form'?'Step '+(i+1)+' of '+st.length:'')+'</span></div>':'';
 var head='<div class="ts-hd"><div><div class="ts-eyebrow">'+SVC[k].n+'</div>'+dots+'</div><button class="ts-xb" aria-label="Close" onclick="TS.close()">'+XI+'</button></div>';
 if(UI.stage==='done'){
  var t={enq:ENQ+' are set up',res:'Reservations are set up',ord:'Ordering is set up',go:'You’re live'}[k]||'Saved';
  main=head+'<div class="ts-body"><div class="ts-ok"><div class="ts-okc">'+CHK.replace('width="14" height="14"','width="28" height="28"')+'</div><h3>'+t+'</h3>'+(k==='go'?TS.liveList():'')+'<div style="display:flex;justify-content:center"><button class="ts-btn" onclick="TS.close()">Done</button></div></div></div>';
 }else{
  var b=BODY[key]();
  var cta=key==='go.sub'?(s.sub?'Continue':(TS.flow?'Continue to checkout':'Go live · $'+(TS.cfg.outlets*TS.cfg.price).toLocaleString())):key==='go.fwd'?(TS.flow?(s.d.fwt?'Done':'Save and close'):'Done'):key==='ord.menu'&&UI.mp==='review'?'Publish':key==='enq.faq'&&TS.dash?'Looks good':last?'Save':'Continue';
  var dis=((key==='ord.menu'&&UI.mp!=='review')||(key==='go.sub'&&!s.sub&&!TS.canSub()))?'disabled':'';
  main=head+'<div class="ts-body"><h2 class="ts-h">'+b.t+'</h2>'+(b.d?'<p class="ts-d">'+b.d+'</p>':'')+b.h+(b.n?'<div class="ts-fn">'+b.n+'</div>':'')+'</div><div class="ts-foot">'+(i>0&&!(TS.flow&&key==='go.fwd')?'<button class="ts-btn line" onclick="TS.goto(\''+st[i-1][0]+'\')">Back</button>':'')+'<span class="sp"></span><span class="ts-err" role="alert">'+esc(UI.err)+'</span>'+'<button class="ts-btn" '+dis+' onclick="TS.save()">'+cta+'</button></div>';
 }
 var had=!!r.querySelector('.ts-sheet');r.innerHTML='<div class="ts-ov'+(had?' ts-still':'')+'" onmousedown="if(event.target===this)TS.close()"><div class="ts-sheet'+(had?' ts-still':'')+'" role="dialog" aria-modal="true" aria-label="'+esc(SVC[k].n)+'">'+main+'</div></div>';
}
TS.open=function(k,id){
 if(TS.flow&&k==='go'&&id==='fwd'&&TS.host.phone){UI.open=false;draw();TS.host.phone();return;}
 if(k!=='go'&&k!=='kb'&&k!=='enq'&&!s.svc[k]){s.svc[k]=true;bcast();L.forEach(function(f){f(s);});}
 UI={open:true,svc:k,step:id||TS.nextStep(k)||STEPS[k][0][0],stage:'form',mp:null,err:'',more:false};setMp();draw();};
function setMp(){UI.more=false;if(UI.svc==='ord'&&UI.step==='menu')UI.mp=s.d.menu.src?'review':'choose';else UI.mp=null;}
TS.close=function(){UI.open=false;draw();};
TS.goto=function(id){UI.step=id;UI.stage='form';UI.err='';UI.more=false;setMp();draw();};
TS.skip=function(){var i=idx();if(i<cur().length-1){UI.step=cur()[i+1][0];UI.err='';setMp();draw();}else TS.close();};
TS.save=function(){if(TS.flow&&UI.svc==='go'&&UI.step==='sub'&&!s.sub){TS.close();TS.checkout();return;}if(TS.flow&&UI.svc==='go'&&UI.step==='fwd'&&!s.d.fwt){TS.close();return;}var key=UI.svc+'.'+UI.step,e=VAL[key]?VAL[key]():'';if(e){UI.err=e;draw();return;}
 var k=UI.svc;
 if(k==='kb'){bcast();TS.close();return;}
 TS.set(function(x){x.done[key]=true;if(key==='go.sub')x.sub=true;});
 var nx=TS.nextStep(k);
 if(nx){UI.step=nx;UI.err='';setMp();}else UI.stage='done';
 draw();};
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&UI.open)TS.close();});
/* paint explosion from the logo: blobs, streaks and drips that fall with gravity and leave splats */
var FX={cv:null,ctx:null,ps:[],sp:[],run:false};
var PAL=['#4FC2B4','#D7F26B','#FF6B6B','#FFB84D','#8B7CF6','#111111','#5ED3F3'];
function fxStep(){var c=FX.ctx,w=FX.cv.width,h=FX.cv.height;c.clearRect(0,0,w,h);var now=performance.now();
 FX.sp=FX.sp.filter(function(q){return now-q.t<2600;});FX.sp.forEach(function(q){var a=Math.max(0,1-(now-q.t)/2600);c.globalAlpha=a*.9;c.fillStyle=q.c;c.beginPath();c.ellipse(q.x,q.y,q.r*1.5,q.r*.8,q.a,0,6.283);c.fill();if(q.d){c.fillRect(q.x-1.5,q.y,3,q.d*(1-a*.3));}});
 FX.ps=FX.ps.filter(function(p){return p.l>0&&p.y<h+40;});FX.ps.forEach(function(p){p.vy+=.55;p.vx*=.992;p.x+=p.vx;p.y+=p.vy;p.l-=1;p.rot+=p.vr;
  c.globalAlpha=Math.min(1,p.l/30);c.fillStyle=p.c;c.save();c.translate(p.x,p.y);c.rotate(p.rot);
  if(p.k===0){c.beginPath();c.arc(0,0,p.r,0,6.283);c.fill();}else if(p.k===1){c.fillRect(-p.r*1.8,-1.6,p.r*3.6,3.2);}else{c.beginPath();for(var i=0;i<10;i++){var a=i*.628,rr=i%2?p.r*.45:p.r;c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}c.closePath();c.fill();}
  c.restore();
  if(p.k===0&&p.y>h-30&&Math.random()<.5&&p.stick){FX.sp.push({x:p.x,y:h-8-Math.random()*20,r:p.r*1.4,c:p.c,t:now,a:Math.random()*3,d:Math.random()<.5?10+Math.random()*30:0});p.l=0;}});
 c.globalAlpha=1;if(FX.ps.length||FX.sp.length)requestAnimationFrame(fxStep);else{FX.run=false;c.clearRect(0,0,w,h);}}
TS.splat=function(x,y){if(!FX.cv){FX.cv=document.createElement('canvas');FX.cv.id='ts-fx';document.body.appendChild(FX.cv);FX.ctx=FX.cv.getContext('2d');}
 FX.cv.width=window.innerWidth;FX.cv.height=window.innerHeight;
 for(var i=0;i<90;i++){var a=Math.random()*6.283,sp=4+Math.random()*13;FX.ps.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-5,r:2.5+Math.random()*7,c:PAL[Math.floor(Math.random()*PAL.length)],l:70+Math.random()*80,k:i%7===0?2:i%4===0?1:0,rot:Math.random()*6,vr:(Math.random()-.5)*.4,stick:Math.random()<.7});}
 for(var j=0;j<6;j++)FX.sp.push({x:x+(Math.random()-.5)*40,y:y+(Math.random()-.5)*20,r:10+Math.random()*16,c:PAL[j%4],t:performance.now(),a:Math.random()*3,d:0});
 if(!FX.run){FX.run=true;requestAnimationFrame(fxStep);}};
document.addEventListener('click',function(e){var l=e.target.closest&&e.target.closest('.logo');if(l){var r=l.getBoundingClientRect();TS.splat(r.left+r.width/2,r.top+r.height/2);}});

/* ── blocks placed in host pages ── */
var pill=function(k){var x=TS.stat(k);
 if(!TS.sel(k))return '<span class="ts-pl">Off</span>';
 if(!x.complete)return '<span class="ts-pl a">'+(x.done?x.done+' of '+x.total:'Not started')+'</span>';
 return act()?'<span class="ts-pl g">Live</span>':'<span class="ts-pl g">Ready</span>';};
function ring(d,t,dk){var C=2*Math.PI*21,p=t?d/t:0;return '<svg class="ts-ring" viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="21" fill="none" stroke="'+(dk?'#333':'#EAE9E4')+'" stroke-width="6"/><circle cx="27" cy="27" r="21" fill="none" stroke="#4FC2B4" stroke-width="6" stroke-linecap="round" stroke-dasharray="'+(C*p).toFixed(1)+' '+C.toFixed(1)+'" transform="rotate(-90 27 27)"/><text x="27" y="31.5" text-anchor="middle" font-size="13" font-weight="700" fill="'+(dk?'#fff':'#111')+'" font-family="Poppins,sans-serif">'+d+'/'+t+'</text></svg>';}
function rowsOf(k){return STEPS[k].map(function(x,j){var dn=s.done[k+'.'+x[0]];return '<button class="ts-row '+(dn?'done':'')+'" onclick="TS.open(\''+k+'\',\''+x[0]+'\')"><span class="ts-n">'+(dn?CHK:j+1)+'</span><span class="t">'+x[1]+'</span><span class="go">'+(dn?'Edit':'Start')+'</span></button>';}).join('');}
TS.nextKey=function(){var ks=['enq','res','ord'];for(var i=0;i<ks.length;i++){if(TS.sel(ks[i])&&!TS.stat(ks[i]).complete)return ks[i];}return act()?null:'go';};
function chips(k){var nx=TS.nextStep(k);return STEPS[k].map(function(st,j){var dn=s.done[k+'.'+st[0]];return '<button class="ts-chp '+(dn?'done':'')+'" onclick="TS.open(\''+k+'\',\''+st[0]+'\')"><span class="n">'+(dn?CHK.replace('width="14" height="14"','width="11" height="11"'):j+1)+'</span>'+st[1]+'</button>';}).join('');}
TS.list=function(o){o=o||{};var nk=TS.nextKey(),ks=['enq','res','ord'].concat(o.go===false?[]:['go']);
 return '<div class="ts-card ts-sl">'+ks.map(function(k){var on=TS.sel(k),x=TS.stat(k),nx=k===nk;
  var lbl=k==='go'?(act()?'Review':'Go live'):x.complete?'Review':x.done?'Continue':'Start',
   tog=(o.toggle&&(k==='res'||k==='ord'))?sw(on,"TS.toggle('"+k+"')",SVC[k].n):'',
   go=k==='go'?"TS.open('go','"+(act()?'fwd':'sub')+"')":"TS.open('"+k+"')",
   pl=k==='go'?(act()?'<span class="ts-pl g">Active</span>':'<span class="ts-pl a">Not started</span>'):pill(k);
  return '<div class="ts-sr'+(on?'':' off')+(nx?' next':'')+'"><div class="ts-sr-top"><div class="ts-sr-t"><b>'+SVC[k].n+'</b>'+pl+(nx?'<span class="ts-nb">Next</span>':'')+'</div><div class="ts-sr-a">'+tog+(on?'<button class="ts-btn sm '+(nx?'ts-pulse':'line')+'" onclick="'+go+'">'+lbl+'</button>':'')+'</div></div><div class="ts-sr-d">'+(on?SVC[k].d:'Not included')+'</div>'+(on?'<div class="ts-chs">'+(k==='go'?['sub','fwd'].map(function(id,j){var dn=s.done['go.'+id];return '<button class="ts-chp '+(dn?'done':'')+'" onclick="TS.open(\'go\',\''+id+'\')"><span class="n">'+(dn?CHK.replace('width="14" height="14"','width="11" height="11"'):j+1)+'</span>'+STEPS.go[j][1]+'</button>';}).join(''):chips(k))+'</div>':'')+'</div>';}).join('')+'</div>';};
TS.card=function(k,o){return TS.list(o);};
TS.pick=function(){return '<div class="ts-pick">'+['enq','res','ord'].map(function(k){var on=TS.sel(k),n=STEPS[k].length;if(k==='enq')return '<div class="ts-pk on always" style="cursor:default"><span class="bx" style="background:var(--tk-mint);border-color:var(--tk-mint);color:#06231e">'+CHK+'</span><b>'+SVC[k].n+'</b><span class="d">'+SVC[k].d+'</span><span class="l">Always on</span></div>';return '<button class="ts-pk '+(on?'on':'')+'" onclick="TS.toggle(\''+k+'\')" aria-pressed="'+on+'"><span class="bx">'+CHK+'</span><b>'+SVC[k].n+'</b><span class="d">'+SVC[k].d+'</span></button>';}).join('')+'</div>';};
TS.items=function(){var a=[];['enq','res','ord'].forEach(function(k){if(TS.sel(k)){var x=TS.stat(k);if(!x.complete)a.push({k:k,t:'Finish '+SVC[k].n.toLowerCase(),m:x.left+' step'+(x.left>1?'s':'')+' left',c:'Continue',f:"TS.open('"+k+"')"});}});
 if(!act())a.push({k:'go',t:'Go live',m:a.length?'':'Everything is ready',c:'Go live',f:"TS.open('go','sub')"});

 return a;};
TS.strip=function(only){var a=TS.items().filter(function(i){return !only||i.k===only;});if(!a.length)return '';
 return '<div class="ts-strip">'+a.map(function(i){return '<div class="ts-srow"><span class="dot"></span><span class="m"><b>'+i.t+'</b>'+(i.m?' · '+i.m:'')+'</span><button class="ts-btn sm'+(a.indexOf(i)===0?' ts-pulse':' line')+'" onclick="'+i.f+'">'+i.c+'</button></div>';}).join('')+'</div>';};
TS.pillHTML=function(){return '';};
/* variant C: the overview is the setup page */
TS.center=function(o){o=o||{};if(TS.allDone())return '';var t=TS.totals(),left=t.total-t.done;
 return '<section class="ts-center'+(o.grow?' ts-grow':'')+'"><div class="ts-chd"><div><h2>Set up</h2><p>'+left+' step'+(left===1?'':'s')+' left</p></div>'+ring(t.done,t.total)+(t.done>0?'<button class="ts-xb" style="align-self:center" aria-label="Collapse setup" title="Collapse" onclick="TS.collapse()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg></button>':'')+'</div>'+TS.list({toggle:true})+'</section>';};
TS.host={collapse:function(){},expand:function(){}};
TS.collapse=function(){var el=document.querySelector('.ts-gs2');var go=function(){TS.ov.collapsed=true;TS.host.collapse();};if(el){el.classList.add('ts-fly');setTimeout(go,440);}else go();};
TS.expand=function(){TS.ov.collapsed=false;TS.ov.grow=true;TS.host.expand();};
TS.railWidget=function(){if(TS.allDone())return '';var t=TS.totals(),left=t.total-t.done;
 return '<button class="ts-rail ts-pop" onclick="TS.railClick()" aria-label="Open setup, '+TS.pct()+'% complete">'+ring(t.done,t.total,true)+'<span><b>Set up · '+TS.pct()+'%</b><small>'+left+' step'+(left===1?'':'s')+' left</small></span></button>';};
TS.goCard=function(){var x=TS.stat('go');return '<div class="ts-card"><div class="ts-ch"><div><div class="ts-ct">Go live '+(x.complete?'<span class="ts-pl g">Live</span>':'<span class="ts-pl a">'+(x.done?x.done+' of 2':'Not started')+'</span>')+'</div></div></div><div class="ts-rows">'+rowsOf('go')+'</div></div>';};
/* variant B: a short status list on the overview; each row leads to the tab that owns the steps */
TS.status=function(){if(TS.allDone())return '';var nk=TS.nextKey();
 var rows=[['enq',ENQ,"TS.open('enq')"],['res','Reservations',"TS.nav('reservations')"],['ord','Ordering',"TS.nav('orders')"]].filter(function(r){return TS.sel(r[0]);}).map(function(r){var x=TS.stat(r[0]),nx=r[0]===nk;return '<button class="ts-row '+(x.complete?'done':'')+(nx?' next':'')+'" onclick="'+r[2]+'"><span class="ts-n">'+(x.complete?CHK:'\u2022')+'</span><span class="t">'+r[1]+(x.complete?'':' <span style="color:var(--tk-50);font-weight:400">\u00b7 '+x.left+' left</span>')+(nx?'<span class="ts-nb">Next</span>':'')+'</span><span class="go'+(nx?' ts-gobtn ts-pulse':'')+'">'+(x.complete?'Open':'Continue')+'</span></button>';}).join('');
 var g=!act()?'<button class="ts-row'+(nk==='go'?' next':'')+'" onclick="TS.open(\'go\',\'sub\')"><span class="ts-n">\u2022</span><span class="t">Go live'+(nk==='go'?'<span class="ts-nb">Next</span>':'')+'</span><span class="go'+(nk==='go'?' ts-gobtn ts-pulse':'')+'">Go live</span></button>':'';
 return '<div class="ts-card" style="margin-bottom:20px"><div class="ts-ct">Finish setting up</div><div class="ts-cd">Pick up where onboarding left off.</div><div class="ts-rows">'+rows+g+'</div></div>';};
/* variant B: a module page that is the setup */
TS.panel=function(k){var x=TS.stat(k),n=SVC[k].n,nx=TS.nextStep(k);
 var steps=STEPS[k].map(function(t,j){var dn=s.done[k+'.'+t[0]];return '<div class="ts-sc '+(dn?'done':'')+'"><span class="ts-n">'+(dn?CHK:j+1)+'</span><span class="t">'+t[1]+'</span><button class="ts-btn sm '+(dn?'line':t[0]===nx?'ts-pulse':'line')+'" onclick="TS.open(\''+k+'\',\''+t[0]+'\')">'+(dn?'Edit':t[0]===nx?'Start':'Open')+'</button></div>';}).join('');
 var tail='';
 return '<div class="scroll"><div class="page" style="max-width:860px"><div class="ts-pan"><div style="display:flex;gap:20px;align-items:center"><h2 style="flex:1">'+(x.complete?n+' is set up':'Set up '+n.toLowerCase())+'</h2>'+ring(x.done,x.total)+'</div>'+steps+tail+'</div>'+TS.skel(k)+'</div></div>';};
TS.liveList=function(){return '<div style="max-width:320px;margin:0 auto 22px;text-align:left">'+['res','ord'].filter(function(k){return TS.sel(k);}).map(function(k){var r=TS.ready(k);return '<div class="ts-cat"><span>'+SVC[k].n+'</span><span>'+(r?'<span class="ts-pl g">Live</span>':'<span class="ts-pl a">Finish setup</span>')+'</span></div>';}).join('')+'</div>';};
TS.readyPage=function(k){var d=s.d,name=d.agent.name,fwd=!!s.done['go.fwd'],ac=act(),what={res:'reservations',ord:'orders'}[k];
 var other=k==='res'?'ord':'res',otherPending=TS.sel(other)&&!TS.stat(other).complete,info;
 if(k==='res'){var r=d.res;info=[r.minP+'\u2013'+r.maxP+' guests','Up to '+r.perDay+' a day',r.win+' days ahead'];}
 else{var q=d.svc;info=[q.pick?'Pickup \u00b7 '+q.prep+' min':null,q.del?'Delivery \u00b7 '+q.mi+' mi':null,d.menu.n+' menu items'].filter(Boolean);}
 var num='<div class="ts-num" style="margin:14px auto 10px;max-width:420px;text-align:left"><span class="m">'+NUM+'</span><button class="ts-btn line sm" onclick="TS.copy(this)">Copy</button></div>';
 var body=!ac?'<p class="ts-rp">Subscribe, then forward your line to this number.</p>'+num
  :'<p class="ts-rp"><b>Forward your line to this number.</b> We forward all your calls. Ask your network operator to forward your restaurant line to it.</p>'+num;
 var main=!ac?'<button class="ts-btn ts-pulse" onclick="TS.open(\'go\',\'sub\')">Go live</button>':'<button class="ts-btn ts-pulse" onclick="TS.open(\'go\',\'fwd\')">Forward your line</button>';
 var alt=otherPending?'<button class="ts-btn line" onclick="'+(TS.variant==='B'?"TS.nav('"+(other==='res'?'reservations':'orders')+"')":"TS.open('"+other+"')")+'">Set up '+SVC[other].n.toLowerCase()+'</button>':'<button class="ts-btn line" onclick="TS.open(\''+k+'\')">Edit setup</button>';
 return '<div class="scroll"><div class="page ts-cpage"><div class="ts-ready"><div class="ts-agent"><span class="ts-av">'+esc(name[0]||'N')+'</span><h2>'+esc(name)+' is ready to take '+what+'</h2><div class="ts-chips">'+info.map(function(x){return '<span class="ts-chip">'+x+'</span>';}).join('')+'</div></div>'+body+'<div style="display:flex;gap:12px;margin-top:22px;flex-wrap:wrap;justify-content:center">'+main+alt+'</div></div></div></div>';};
TS.skel=function(){return '<div class="ts-skel" aria-hidden="true"><div class="t"><i></i><i></i><i></i><i></i></div><div class="r"></div><div class="r"></div><div class="r"></div></div>';};
/* variants A and C: the module page is dimmed behind one slim row */
TS.bar=function(k){var x=TS.stat(k),n=SVC[k].n,nx=TS.nextStep(k);
 var steps=STEPS[k].map(function(st,j){var dn=s.done[k+'.'+st[0]];return '<button class="ts-row '+(dn?'done':'')+'" onclick="TS.open(\''+k+'\',\''+st[0]+'\')"><span class="ts-n">'+(dn?CHK:j+1)+'</span><span class="t">'+st[1]+'</span><span class="go">'+(dn?'Edit':st[0]===nx?'Start':'Open')+'</span></button>';}).join('');
 return '<div class="scroll"><div class="page ts-cpage">'+TS.skel(k)+'<div class="ts-dlg" role="dialog" aria-label="Set up '+n.toLowerCase()+'">'+ring(x.done,x.total)+'<h2>Finish '+n.toLowerCase()+' setup</h2><p>'+x.left+' step'+(x.left>1?'s':'')+' left</p><div class="ts-rows" style="margin-top:14px;text-align:left">'+steps+'</div><div style="margin-top:22px"><button class="ts-btn ts-pulse" style="width:100%" onclick="TS.open(\''+k+'\')">'+(x.done?'Continue setup':'Start setup')+'</button></div></div></div></div>';};
/* what goes live, from what is finished */
TS.goSummary=function(o){o=o||{};var rows=[['enq','Answers questions about your restaurant','Review your FAQs and the agent answers from them'],['res','Takes table bookings','Finish setup and the agent takes bookings too'],['ord','Takes pickup and delivery orders','Finish setup and the agent takes orders too']].filter(function(r){return TS.sel(r[0]);});
 var okN=[],waitN=[];rows.forEach(function(r){(TS.stat(r[0]).complete?okN:waitN).push(SVC[r[0]].n.toLowerCase());});
 var head=!waitN.length?'Everything is set up.':!okN.length?'Emma answers using your restaurant details.':'Emma goes live for '+okN.join(' and ')+'. '+waitN.join(' and ').replace(/^./,function(c){return c.toUpperCase();})+' starts when you finish setup.';
 return '<div class="ts-gs"><p class="ts-gsh">'+head+'</p>'+rows.map(function(r){var ok=TS.stat(r[0]).complete;return '<div class="ts-cat"><span>'+SVC[r[0]].n+'</span><span>'+(ok?'<span class="ts-pl g">Active</span>':(o.finish?'<button class="ts-link" onclick="TS.open(\''+r[0]+'\')">Finish setup</button>':'<span class="ts-pl a">Finish setup</span>'))+'</span></div>';}).join('')+'</div>';};

/* ───────── Overview (C): welcome note + "Let's get you started" in a row of cards ───────── */
TS.ov={open:true,sel:null,collapsed:false};TS.welcome=window.TS_WELCOME||'1';TS.welcomed=false;TS.cfg.user='there';
TS.host.render=function(){};
var COLS=[['enq','Enquiries','Answers questions about your restaurant',"TS.open('enq')"],['res','Reservations','Takes table bookings by phone',"TS.nav('reservations')"],['ord','Ordering','Takes pickup and delivery orders',"TS.nav('orders')"],['go','Go live','Subscribe so the agent answers your calls',"TS.open('go','sub')"]];
var CHK11=CHK.replace('width="14" height="14"','width="11" height="11"');
function goChips(){return [['sub','Subscribe']].map(function(x,j){var dn=act();return '<button class="ts-chp '+(dn?'done':'')+'" onclick="TS.open(\'go\',\'sub\')"><span class="n">'+(dn?CHK11:j+1)+'</span>'+x[1]+'</button>';}).join('');}
function colInfo(k){var on=TS.sel(k),x=k==='go'?{done:act()?1:0,total:1,complete:act(),left:act()?0:1}:TS.stat(k);return {on:on,x:x};}
TS.nextFn=function(){var k=TS.nextKey();if(!k)return '';var c=COLS.filter(function(c){return c[0]===k;})[0];return c?c[3]:'';};
var NEXTT={enq:['Review your FAQs','answers from your details. Check the FAQs so they are exact.'],res:['Set up reservations','takes bookings by phone once you add your booking rules.'],ord:['Set up ordering','takes orders once you add your menu, delivery, taxes and payments.'],go:['Go live','answers your calls as soon as you subscribe.']};
function oneLine(){var n=s.d.agent.name,ok=[],left=0;['enq','res','ord'].forEach(function(k){if(!TS.sel(k))return;if(TS.stat(k).complete)ok.push(SVC[k].n.toLowerCase());});var tt=TS.totals();left=tt.total-tt.done;
 if(TS.allDone())return n+' is live and answering your calls.';
 if(!ok.length)return n+' is created. Finish setup and '+n+' starts answering your calls.';
 return n+' is ready for '+ok.join(' and ')+'. '+left+' step'+(left===1?'':'s')+' left to go live.';}
TS.welcomeHead=function(){return '<div class="ts-wh"><h1>Welcome, '+esc(TS.cfg.user)+'!</h1><p>'+esc(oneLine())+'</p></div>';};
TS.hero=function(){var k=TS.nextKey();if(!k)return TS.welcomeHead();var n=s.d.agent.name,tt=TS.totals(),left=tt.total-tt.done,h=NEXTT[k];
 return '<div class="ts-hero"><div style="flex:1;min-width:0"><div class="ts-hero-e">Welcome, '+esc(TS.cfg.user)+'</div><h2>'+h[0]+'</h2><p>'+esc(n)+' '+h[1]+'</p><div class="ts-hero-c"><span>'+tt.done+' of '+tt.total+' done</span><span>'+left+' step'+(left===1?'':'s')+' left</span></div></div><button class="ts-btn ts-hero-b ts-pulse" onclick="'+TS.nextFn()+'">'+(k==='go'?'Go live':'Continue')+'</button></div>';};
TS.started=function(){if(TS.allDone()||TS.ov.collapsed)return '';var tt=TS.totals(),nk=TS.nextKey(),sel=TS.ov.sel,open=true,grow=TS.ov.grow;TS.ov.grow=false;
 var cols=COLS.map(function(c,i){var k=c[0],ci=colInfo(k),nx=k===nk,x=ci.x,
  act2=!ci.on?'<span class="ts-pl">Off</span><button class="ts-btn sm line" onclick="TS.add(\''+k+'\')">Add</button>':ci.x.complete?'<span class="ts-done2">'+CHK11+' Completed</span>':'<button class="ts-btn sm '+(nx?'ts-pulse':'line')+'" onclick="'+c[3]+'">'+(k==='go'?'Go live':x.done?'Continue':'Set up')+'</button>'+(x.done&&k!=='go'?'<span class="ts-cnt">'+x.done+' of '+x.total+'</span>':'');
  return '<div class="ts-col'+(nx?' next':'')+(sel===k?' sel':'')+'"><div class="ts-col-t"><span class="num">'+(i+1)+'.</span>'+c[1]+(nx?'<span class="ts-nb">Next</span>':'')+'</div><p>'+c[2]+'</p><div class="ts-col-a">'+act2+'</div><button class="ts-col-m" onclick="TS.ovSel(\''+k+'\')" aria-expanded="'+(sel===k)+'">Steps<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button></div>';}).join('');
 var det='';if(sel){var ci=colInfo(sel),c=COLS.filter(function(c){return c[0]===sel;})[0];
  det='<div class="ts-det"><div class="ts-det-h"><b>'+c[1]+' steps</b>'+((sel==='res'||sel==='ord')?'<span class="ts-det-sw">Include'+sw(ci.on,"TS.toggle('"+sel+"')",c[1])+'</span>':'')+'</div>'+(ci.on?(sel==='go'?'<div class="ts-chs" style="margin-top:0">'+goChips()+'</div>'+TS.goSummary({finish:true})+'<div class="ts-num" style="margin:16px 0 0"><span class="m">'+NUM+'</span><button class="ts-btn line sm" onclick="TS.copy(this)">Copy</button></div><div style="color:var(--tk-50);font-size:13px;margin-top:8px">Your Tringg number. Ask your network operator to forward your restaurant line to it.</div>':'<div class="ts-chs" style="margin-top:0">'+chips(sel)+'</div>'):'<div style="color:var(--tk-50)">Not included. Switch it on to set it up.</div>')+'</div>';}
 var nk2=nk?COLS.filter(function(c){return c[0]===nk;})[0]:null;
 return '<section class="ts-gs2'+(grow?' ts-grow':'')+'"><div class="ts-gs2-h"><div class="ts-gs2-t"><h2>Let’s get you started</h2><div class="ts-gs2-p"><div class="ts-bar"><i style="width:'+(tt.total?tt.done/tt.total*100:0)+'%"></i></div><span>'+tt.done+' of '+tt.total+' steps done</span></div></div>'+(nk2?'<button class="ts-btn sm ts-gs2-n" onclick="event.stopPropagation();'+TS.nextFn()+'">Next: '+nk2[1]+'</button>':'')+''+(tt.done>0?'<button class="ts-xb" aria-label="Collapse to sidebar" title="Collapse to sidebar" onclick="TS.collapse()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg></button>':'')+'</div><div class="ts-gs2-b"><div>'+(tt.done>0?'<div style="padding:0 28px">'+TS.gateNote()+'</div>':'')+'<div class="ts-cols">'+cols+'</div>'+det+'</div></div></section>';};
TS.ovToggle=function(e){var el=document.querySelector('.ts-gs2');if(!el)return;el.classList.toggle('closed');TS.ov.open=!el.classList.contains('closed');};
TS.ovSel=function(k){TS.ov.sel=TS.ov.sel===k?null:k;TS.host.render();};
TS.overviewTop=function(){if(TS.dash)return TS.dashTop();if(TS.setup==='golive')return TS.hero3()+TS.svcs3();if(TS.setup)return TS.hero2()+(TS.setup==='strip'?TS.strip2():'');var top=TS.welcome==='2'&&!TS.allDone()?TS.hero():TS.welcomeHead();return top+TS.started();};
/* a dialog for the first visit: what is done, what is left, one button */
TS.showWelcome=function(){if(document.getElementById('ts-wl'))return;var n=s.d.agent.name,done=['Restaurant saved',n+' created'],todo=[];
 if(TS.stat('enq').complete)done.push(ENQ);else todo.push('Set up '+ENQ);
 [['res','Reservations'],['ord','Ordering']].forEach(function(r){if(!TS.sel(r[0]))return;if(TS.stat(r[0]).complete)done.push(r[1]);else todo.push('Set up '+r[1]);});
 if(act())done.push('Go live');else todo.push('Go live');
 var li=function(a,ok){return a.map(function(x){return '<li class="'+(ok?'ok':'')+'"><span>'+(ok?CHK11:'')+'</span>'+esc(x)+'</li>';}).join('');};
 var d=document.createElement('div');d.id='ts-wl';
 d.innerHTML='<div class="ts-wl-ov"><div class="ts-wl" role="dialog" aria-label="Welcome"><div class="ts-rd"><i></i><i></i><i></i><b><img src="__TICON_URI__" alt=""/></b></div><h2>Welcome, '+esc(TS.cfg.user)+'!</h2><p class="ts-wl-s">'+esc(n)+' is ready. Here is what is left.</p><div class="ts-wl-g"><div><div class="ts-wl-l">Done</div><ul>'+li(done,true)+'</ul></div>'+(todo.length?'<div><div class="ts-wl-l">To do</div><ul>'+li(todo,false)+'</ul></div>':'')+'</div>'+TS.gateNote().replace(/<div class="r">.*?<\/div>/,'').replace('margin:0 0 18px','')+'<button class="ts-btn ts-pulse" style="width:100%" onclick="TS.closeWelcome()">Let’s go</button></div></div>';
 document.body.appendChild(d);};
TS.chooseOutlet=function(list,pick){var d=document.createElement('div');d.id='ts-wl';d.innerHTML='<div class="ts-wl-ov" onmousedown="if(event.target===this)TS.closeWelcome()"><div class="ts-wl" role="dialog" aria-label="Choose an outlet" style="padding-top:36px"><h2>Which outlet are you setting up?</h2><p class="ts-wl-s">Each outlet has its own setup.</p><div style="display:flex;flex-direction:column;gap:10px;margin-bottom:6px">'+list.map(function(o){return '<button class="ts-btn line" style="justify-content:space-between;height:52px" onclick="TS.closeWelcome();'+pick+'(\''+o.id+'\')"><span>'+esc(o.name)+'</span><span style="color:var(--tk-mint-d)">Set up →</span></button>';}).join('')+'</div></div></div>';document.body.appendChild(d);};
TS.closeWelcome=function(){var d=document.getElementById('ts-wl');if(d)d.remove();};
/* ───────── Square POS: connect, authorize, pick the location, import ───────── */
var SQL=[['West Loop','845 W Randolph St, Chicago'],['Wicker Park','1520 N Milwaukee Ave, Chicago'],['Naperville','55 S Main St, Naperville']];
var SQLOGO='<span class="ts-sqL" aria-hidden="true"><i></i></span>';
TS.sq=function(step){if(!UI.sq){var a=((s.d.outlet&&s.d.outlet.area)||'').split(',')[0],i=0;SQL.forEach(function(l,j){if(l[0]===a)i=j;});UI.sq={email:'priya@rossapizza.com',loc:i,sync:true,orders:true};}UI.mp=step;UI.err='';draw();};
TS.sqLoc=function(i){UI.sq.loc=i;draw();};
TS.sqTog=function(k){UI.sq[k]=!UI.sq[k];draw();};
function sqBody(){var st=UI.mp,q=UI.sq||{},LI=function(t){return '<li><span>'+CHK+'</span>'+t+'</li>';};
 if(st==='sq1')return {t:'Connect Square',d:'Connect Square to get your menu and send orders to it.',n:'You can disconnect Square later in Settings.',h:
  '<div class="ts-sqc">'+SQLOGO+'<div><b>Square POS</b><span>Menu, prices and modifiers</span></div></div><ul class="ts-sql">'+LI('Gets your menu and prices')+LI('Sends phone orders to Square')+LI('Keeps prices up to date')+'</ul>'+
  '<div class="ts-sqa"><button class="ts-btn sqb" onclick="TS.sq(\'sq2\')">Continue with Square</button><button class="ts-link" onclick="TS.menuAgain()">Use another source</button></div>'};
 if(st==='sq2')return {t:'Sign in to Square',d:'Tringg never sees your password.',n:'',h:
  '<div class="ts-sqf"><div class="ts-sqh">'+SQLOGO+'<b>Square</b></div><label>Email<input class="ts-in" value="'+esc(q.email)+'" aria-label="Square email" oninput="UI.sq.email=this.value"/></label><label>Password<input class="ts-in" type="password" value="password123" aria-label="Square password"/></label>'+
  '<button class="ts-btn sqb" style="width:100%" onclick="TS.sq(\'sq3\')">Sign in</button><div class="ts-sqx"><button class="ts-link" onclick="TS.sq(\'sq3\')">Forgot password?</button><span>No Square account? <button class="ts-link" onclick="TS.sq(\'sq3\')">Create one</button></span></div></div>'};
 if(st==='sq3')return {t:'Allow Tringg to use Square?',d:'',n:'',h:
  '<div class="ts-sqf"><div class="ts-sqh">'+SQLOGO+'<b>Square</b><small>Signed in as '+esc(q.email)+'</small></div><ul class="ts-sql">'+LI('See your menu and prices')+LI('Create and update orders')+LI('See your locations')+'</ul>'+
  '<div class="ts-sqa"><button class="ts-btn sqb" onclick="TS.sq(\'sq4\')">Allow</button><button class="ts-btn line" onclick="TS.menuAgain()">Cancel</button></div></div>'};
 if(st==='sq4')return {t:'Which Square location is this?',d:'',n:'You can change this later in Settings.',h:
  SQL.map(function(l,i){return '<button class="ts-opt'+(q.loc===i?' on':'')+'" onclick="TS.sqLoc('+i+')"><span class="ts-rad"></span><span><b>'+l[0]+'</b><span class="d">'+l[1]+'</span></span></button>';}).join('')+
  '<div class="ts-tg"><div><b>Keep the menu up to date</b><span class="d">Changes in Square show up here</span></div>'+sw(q.sync,"TS.sqTog('sync')",'Keep the menu in sync')+'</div><div class="ts-tg"><div><b>Send phone orders to Square</b><span class="d">Orders appear in your POS</span></div>'+sw(q.orders,"TS.sqTog('orders')",'Send phone orders to Square')+'</div>'+
  '<div class="ts-sqa"><button class="ts-btn" onclick="TS.menuPick(\'square\')">Import menu</button></div>'};
 return null;}

/* ───────── banner-first overview: one call to action, a status strip or a side drawer ───────── */
TS.setup=window.TS_SETUP||'';
TS.pct=function(){var t=TS.totals();return t.total?Math.round(t.done/t.total*100):0;};
var LOCK='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
var ARR='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
TS.hero2=function(){var k=TS.nextKey();if(!k)return TS.welcomeHead();var n=s.d.agent.name,h=NEXTT[k],p=TS.pct(),go=TS.canSub()&&!act()&&k!=='go';
 var cta=TS.setup==='drawer'?'TS.drawer(true)':TS.nextFn();
 return '<div class="ts-hero"><div style="flex:1;min-width:0"><div class="ts-hero-e">Welcome, '+esc(TS.cfg.user)+'</div><h2>'+h[0]+'</h2><p>'+esc(n)+' '+h[1]+(go?' Go live is unlocked, so anything left can wait.':'')+'</p><div class="ts-hero-p"><div class="ts-bar"><i style="width:'+p+'%"></i></div><span>'+p+'% set up</span></div></div><div class="ts-hero-a"><button class="ts-btn ts-hero-b ts-pulse" onclick="'+cta+'">'+(k==='go'?'Go live':TS.setup==='drawer'?'Continue setup':'Continue')+'</button>'+(go?'<button class="ts-btn line" onclick="TS.open(\'go\',\'sub\')">Go live now</button>':'')+'</div></div>';};
TS.strip2=function(){var ks=['enq','res','ord'].filter(function(k){return TS.sel(k);}),can=TS.canSub(),live=act();
 var nodes=ks.map(function(k){var x=TS.stat(k),ok=x.complete,part=!ok&&x.done>0;return '<div class="ts-nd'+(ok?' ok':part?' part':'')+'"><span class="ts-ndi">'+(ok?CHK:'')+'</span><b>'+SVC[k].n+'</b><small>'+(ok?'Ready':part?x.done+' of '+x.total:'To do')+'</small></div>';}).join('');
 var go='<div class="ts-nd go '+(live?'ok':can?'open':'lock')+'"><span class="ts-ndi">'+(live?CHK:can?ARR:LOCK)+'</span><b>Go live</b><small>'+(live?'Live':can?'Unlocked':'Locked')+'</small></div>';
 return '<section class="ts-st" aria-label="Setup status"><div class="ts-st-l"><div class="ts-st-h">Set up any one</div><div class="ts-st-n">'+nodes+'</div></div><div class="ts-st-ar">'+ARR+'</div>'+go+'</section><p class="ts-st-c">'+(live?'Your agent is live. Finish the rest whenever you like.':can?'Go live is unlocked. Finish the rest whenever you like.':'Finish any one setup to unlock Go live. The others can wait.')+'</p>';};
/* the drawer: setup lives on the side, the dashboard stays behind it */
TS.dr={open:false,seen:false};
TS.drawer=function(on){TS.dr.open=!!on;drDraw();};
function drRow(k){var x=TS.stat(k),ok=x.complete,on=TS.sel(k);
 var btn=!on?'<button class="ts-btn sm line" onclick="TS.add(\''+k+'\')">Add</button>':ok?'<span class="ts-done2">'+CHK+' Ready</span>':'<button class="ts-btn sm '+(TS.nextKey()===k?'':'line')+'" onclick="TS.open(\''+k+'\')">'+(x.done?'Continue':'Set up')+'</button>';
 return '<div class="ts-dr-r"><span class="ts-dr-i'+(ok?' ok':'')+'">'+(ok?CHK:'')+'</span><div><b>'+SVC[k].n+'</b><small>'+(!on?'Off':ok?'Set up':x.done+' of '+x.total+' steps')+'</small></div>'+btn+'</div>';}
function drDraw(){var r=document.getElementById('ts-dr');if(!r){r=document.createElement('div');r.id='ts-dr';document.body.appendChild(r);}
 if(!TS.dr.open){r.innerHTML='';return;}
 var n=s.d.agent.name,p=TS.pct(),t=TS.totals(),can=TS.canSub(),live=act(),fwd=!!s.done['go.fwd'];
 var gor=live?'<div class="ts-dr-r"><span class="ts-dr-i ok">'+CHK+'</span><div><b>Go live</b><small>'+(fwd?'Live':'Subscribed. Forward your line')+'</small></div>'+(fwd?'':'<button class="ts-btn sm" onclick="TS.open(\'go\',\'fwd\')">Forward line</button>')+'</div>':
  '<div class="ts-dr-r'+(can?'':' lock')+'"><span class="ts-dr-i'+(can?' open':'')+'">'+(can?ARR:LOCK)+'</span><div><b>Go live</b><small>'+(can?'Unlocked. Go live whenever you are ready':'Unlocks after your first setup')+'</small></div>'+(can?'<button class="ts-btn sm" onclick="TS.open(\'go\',\'sub\')">Go live</button>':'')+'</div>';
 r.innerHTML='<div class="ts-dr-bk" onmousedown="if(event.target===this)TS.drawer(false)"><aside class="ts-dr" role="dialog" aria-label="Set up '+esc(n)+'"><div class="ts-dr-h"><div><h2>Set up '+esc(n)+'</h2><p>'+p+'% complete</p></div>'+ring(t.done,t.total)+'<button class="ts-xb" aria-label="Close" onclick="TS.drawer(false)">'+XI+'</button></div>'+
  '<div class="ts-dr-s">Done</div><div class="ts-dr-r"><span class="ts-dr-i ok">'+CHK+'</span><div><b>Restaurant details</b></div></div><div class="ts-dr-r"><span class="ts-dr-i ok">'+CHK+'</span><div><b>Agent '+esc(n)+'</b></div></div>'+
  '<div class="ts-dr-s">Set up any one to go live</div>'+['enq','res','ord'].map(drRow).join('')+'<div class="ts-dr-s">Then</div>'+gor+'</aside></div>';}
TS.on(function(){if(TS.dr.open)drDraw();});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&TS.dr.open&&!UI.open)TS.drawer(false);});
TS.railClick=function(){if(TS.setup==='drawer')TS.drawer(true);else TS.expand();};

/* ───────── go-live banner + a separate "Set up services" section ───────── */
TS.hero3=function(){if(TS.allDone())return TS.welcomeHead();var n=s.d.agent.name,can=TS.canSub(),live=act(),p=TS.pct(),h,t,b,dis='';
 if(live){h='Last step: forward your calls';t='Send your restaurant calls to your Tringg number. '+n+' answers them.';b='<button class="ts-btn ts-hero-b ts-pulse" onclick="TS.open(\'go\',\'fwd\')">Forward calls</button>';}
 else if(can){h=n+' is ready';t='Go live now. You can add more later.';b='<button class="ts-btn ts-hero-b ts-pulse" onclick="TS.open(\'go\',\'sub\')">Go live</button>';}
 else{h='Start taking calls';t='Set up one service below to go live.';b='<button class="ts-btn ts-hero-b" disabled style="opacity:.55;cursor:not-allowed">'+LOCK+' Go live</button>';}
 return '<div class="ts-hero"><div style="flex:1;min-width:0"><div class="ts-hero-e">Welcome, '+esc(TS.cfg.user)+'</div><h2>'+h+'</h2><p>'+t+'</p><div class="ts-hero-p"><div class="ts-bar"><i style="width:'+p+'%"></i></div><span>'+p+'% done</span></div></div><div class="ts-hero-a">'+b+'</div></div>';};
TS.svcs3=function(){if(TS.ov.collapsed)return '';var grow=TS.ov.grow;TS.ov.grow=false;var tt=TS.totals(),nk=TS.nextKey();if(nk==='go')nk=null;
 var cards=['enq','res','ord'].map(function(k){var on=TS.sel(k),x=TS.stat(k),ok=on&&x.complete,st=!on?'Off':ok?'Done':x.done?x.done+' of '+x.total+' done':'To do';
  var d=SVC[k].d;
  return '<button class="ts-sv'+(ok?' ok':'')+(nk===k&&!ok?' nx':'')+'" onclick="'+(on?"TS.open('"+k+"')":"TS.add('"+k+"')")+'"><span class="ts-sv-t"><b>'+SVC[k].n+'</b>'+(ok?'<span class="ts-done2">'+CHK+' Done</span>':'<span class="ts-sv-s">'+(on?st:'Off · Add')+'</span>')+'</span><span class="ts-sv-d">'+d+'</span></button>';}).join('');
 return '<section class="ts-gs2 ts-svs2'+(grow?' ts-grow':'')+'"><div class="ts-gs2-h"><div class="ts-gs2-t"><h2>Set up Emma</h2><div class="ts-gs2-p"><div class="ts-bar"><i style="width:'+(tt.total?tt.done/tt.total*100:0)+'%"></i></div><span>'+TS.pct()+'% done</span></div></div><button class="ts-xb" aria-label="Collapse to sidebar" title="Collapse to sidebar" onclick="TS.collapse()"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg></button></div><div style="padding:0 22px 22px"><div class="ts-svs-g">'+cards+'</div></div></section>';};

/* ───────── a livelier first page, and a calmer review of the answers ───────── */
TS.dash=window.TS_DASH||'';
var SUG=[['Do you have outdoor seating?','general'],['Is the restaurant wheelchair accessible?','general'],['Do you allow pets?','general'],['Do you have a kids menu or high chairs?','general'],['Do you have vegetarian or halal options?','general'],['What payment methods do you accept?','general'],['Do you have Wi-Fi?','general'],['Is there a dress code?','general']];
function sugLeft(){var have=s.d.faqs.map(function(f){return String(f[0]).toLowerCase();});return (UI.fqc&&SUGC[UI.fqc]||SUG).filter(function(q){return have.indexOf(q[0].toLowerCase())<0;}).slice(0,5);}
function faqReview(only){UI.fqc=only||null;
 var rows=function(c){return s.d.faqs.map(function(f,i){return [f,i];}).filter(function(x){return (x[0][2]||'general')===c;});};
 var body='<div class="fq-src"><span>'+CHK+'</span>'+s.d.faqs.filter(function(f){return !f[3]&&(!only||(f[2]||'general')===only);}).length+' answers found on your website</div>';
 CATS.forEach(function(c){if(only&&c[0]!==only)return;var r=rows(c[0]);if(!r.length)return;
  body+='<div class="fq-cat">'+c[1]+'</div>'+r.map(function(x){var f=x[0],i=x[1];
   if(UI.fqe===i)return '<div class="fq-r ed"><input class="ts-in" value="'+esc(f[0])+'" placeholder="Question" aria-label="Question" onchange="TS.faq('+i+',0,this.value)"><textarea class="ts-ta" rows="2" placeholder="Answer" aria-label="Answer" onchange="TS.faq('+i+',1,this.value)">'+esc(f[1])+'</textarea><div class="fq-ea"><button class="ts-btn sm" onclick="TS.fqEdit(null)">Done</button><button class="ts-link" style="color:var(--tk-50)" onclick="TS.faqDel('+i+');UI.fqe=null">Remove</button></div></div>';
   return '<div class="fq-r"><div><b>'+esc(f[0])+(f[3]?' <em class="fq-you">Added by you</em>':'')+'</b><span>'+esc(f[1])+'</span></div><button class="fq-e" onclick="TS.fqEdit('+i+')" aria-label="Edit '+esc(f[0])+'">Edit</button></div>';}).join('');});
 var sg=sugLeft();
 if(sg.length)body+='<div class="fq-cat gap">Callers often ask these. We did not find them.</div>'+sg.map(function(q,k){return '<div class="fq-r sug"><div><b>'+q[0]+'</b><input class="ts-in" id="fqs-'+k+'" placeholder="Type your answer" aria-label="Answer to '+esc(q[0])+'" onkeydown="if(event.key===\'Enter\')TS.fqAddSug('+k+')"></div><button class="ts-btn sm line" onclick="TS.fqAddSug('+k+')">Add</button></div>';}).join('');
 body+='<button class="ts-link fq-add" onclick="TS.faqAdd(\''+(only||'general')+'\');UI.fqe=s.d.faqs.length-1;draw()">+ Add your own question</button>';
 return {t:only==='res'?'Reservation answers':only==='ord'?'Ordering answers':'Review your answers',d:'Callers will hear these answers from '+s.d.agent.name+'. Check them and fix anything that is wrong.',n:'You can edit these later in Settings.',h:body};}
TS.fqEdit=function(i){UI.fqe=i;draw();};
TS.fqAddSug=function(k){var q=sugLeft()[k],e=document.getElementById('fqs-'+k),v=e?e.value.trim():'';if(!q)return;if(!v){UI.err='Type an answer first.';draw();return;}
 UI.err='';s.d.faqs.push([q[0],v,q[1],'you']);bcast();draw();};
if(TS.dash){BODY['enq.faq']=faqReview;}
/* the first page: one bold sentence that types itself, one button */
TS.dashTop=function(){var n=s.d.agent.name,enq=TS.stat('enq').complete,live=act(),fwd=!!s.done['go.fwd'],st,h,sub,cta,later='';
 if(!enq){st='review';h='Review your answers so '+n+' can speak for you.';sub=n+' will answer callers using what we found on your website. It takes about 2 minutes.';
  cta='<button class="ts-btn ts-pulse dh-b" onclick="TS.open(\'enq\')">Review answers</button><span class="dh-m">'+s.d.faqs.filter(function(f){return !f[3];}).length+' answers found</span>';}
 else if(!live){st='golive';h=n+' is ready to answer your calls.';sub='Go live and '+n+' starts picking up the phone.';
  cta='<button class="ts-btn ts-pulse dh-b" onclick="TS.open(\'go\',\'sub\')">Go live</button>';
  later='<div class="dh-later">Also set up <button onclick="TS.nav(\'reservations\')">Reservations</button> or <button onclick="TS.nav(\'orders\')">Ordering</button> when you are ready.</div>';}
 else if(!fwd){st='fwd';h='Last step: forward your calls.';sub='Send your restaurant calls to your Tringg number. '+n+' answers them.';
  cta='<button class="ts-btn ts-pulse dh-b" onclick="TS.open(\'go\',\'fwd\')">Forward calls</button>';}
 else return TS.welcomeHead();
 TS.seen=TS.seen||{};var fresh=TS.seen[h]?'':' dh-fresh';
 function fmtH(x){return x.split('*').map(function(p,i){return i%2?'<mark class="dh-mk">'+esc(p)+'</mark>':esc(p);}).join('');}
 var left='<div class="dh-l"><div class="dh-ic" aria-hidden="true"><img src="__TICON_URI__" alt=""></div><h1 class="dh-h" data-t="'+esc(h)+'">'+esc(h)+'</h1><p class="dh-s">'+sub+'</p><div class="dh-a">'+cta+'</div>'+later+'</div>';
 if(TS.dash==='2'){
  var hm=st==='review'?h.replace('speak for you','*speak for you*'):st==='golive'?h.replace(n,'*'+n+'*'):h.replace('forward your calls','*forward your calls*');
  var f2=TS.seen[hm]?'':' dh-fresh',pill=st==='review'?s.d.faqs.filter(function(f){return !f[3];}).length+' answers found on your website':st==='golive'?'Answers reviewed':'You are subscribed',
   stp=function(k,l){var cur={review:0,golive:1,fwd:2}[st];return '<li class="'+(k<cur?'done':k===cur?'on':'')+'"><span class="n">'+(k<cur?'✓':k+1)+'</span>'+l+'</li>';},
   bars='';for(var q=0;q<30;q++)bars+='<i style="--d:'+((q*37)%100)/100+'s;--h:'+(6+((q*53)%22))+'px"></i>';
  return '<section class="dh dh2'+(st==='review'?'':' compact')+f2+'" data-st="'+st+'"><div class="dh2-bg" aria-hidden="true"><i></i><i></i></div>'+
   '<div class="dh-l"><span class="dh-pill"><em>✓</em>'+pill+'</span><h1 class="dh-h" data-t="'+esc(hm)+'">'+fmtH(hm)+'</h1><p class="dh-s">'+sub+'</p><div class="dh-a">'+cta.replace(/<span class="dh-m">.*?<\/span>/,'')+'</div>'+
   '<ol class="dh-steps">'+stp(0,'Review answers')+stp(1,'Go live')+stp(2,'Forward calls')+'</ol>'+later+'</div>'+
   '<div class="dh-phone" aria-label="What a call will sound like"><div class="ph-top"><span class="ph-av"><img src="__TICON_URI__" alt=""></span><div><b>'+esc(n)+'</b><small>Answering a call</small></div><span class="ph-live"><i></i>Live</span></div><div class="ph-wave" aria-hidden="true">'+bars+'</div><div class="dh-pv-b" id="dhpv"></div><div class="ph-foot">Callers hear the answers you approve.</div></div></section>';}
 return '<section class="dh dh1'+fresh+'" data-st="'+st+'">'+left+'</section>';};
TS.dashAnim=function(){if(!TS.dash)return;
 var h=document.querySelector('.dh-h');
 if(h){var t=h.dataset.t;TS.seen=TS.seen||{};
  if(!TS.seen[t]){TS.seen[t]=1;
   if(!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)){var i=0,step=function(){if(!h.isConnected)return;i++;h.innerHTML=t.slice(0,i).split('*').map(function(p,j){return j%2?'<mark class="dh-mk">'+esc(p)+'</mark>':esc(p);}).join('')+(i<t.length?'<span class="dh-c"></span>':'');if(i<t.length)setTimeout(step,24);};h.innerHTML='<span class="dh-c"></span>';setTimeout(step,250);}}}
 var pv=document.getElementById('dhpv');TS.pvTok=(TS.pvTok||0)+1;
 if(pv){var tok=TS.pvTok,qa=(pv.dataset.script&&SCRIPTS[pv.dataset.script])||s.d.faqs.filter(function(f){return f[0]&&f[1];}).slice(0,6),k=0,n=s.d.agent.name;
  var alive=function(){return pv.isConnected&&tok===TS.pvTok;};
  var run=function(){if(!alive()||!qa.length)return;var f=qa[k%qa.length];k++;pv.innerHTML='';
   var a=document.createElement('div');a.className='dh-bub c';a.innerHTML='<span class="dots"><i></i><i></i><i></i></span>';pv.appendChild(a);
   setTimeout(function(){if(!alive())return;a.textContent=f[0];var b=document.createElement('div');b.className='dh-bub e';b.innerHTML='<span class="dots"><i></i><i></i><i></i></span>';pv.appendChild(b);
    setTimeout(function(){if(!alive())return;b.textContent=f[1];setTimeout(run,4200);},1100);},1000);};
  setTimeout(run,TS.seen&&Object.keys(TS.seen).length>1?200:1400);}};

/* ───────── go live: checkout, "you are subscribed" popup, forwarding steps and a reminder ───────── */
TS.flow=window.TS_FLOW||'';
var CAR=[['AT&T','*21*{n}#','#21#'],['Verizon','*72{n}','*73'],['T-Mobile','**21*{n}#','##21#'],['Other or office phone system','','']];
function nDigits(){return NUM.replace(/\D/g,'');}
TS.setRest=function(v){s.d.rest=v;bcast();};
TS.setCar=function(v){s.d.carrier=v;bcast();draw();};
TS.copyTxt=function(b,t){try{navigator.clipboard.writeText(t).catch(function(){});}catch(e){}var o=b.textContent;b.textContent='Copied';setTimeout(function(){if(b.isConnected)b.textContent=o;},1400);};
TS.fwTick=function(){s.d.fwt=!s.d.fwt;UI.err='';bcast();draw();};
TS.fwQuick=function(){if(String(s.d.rest||'').replace(/\D/g,'').length>=10){TS.set(function(x){x.d.fwt=true;x.done['go.fwd']=true;});}else{TS.open('go','fwd');}};
function fwBody(){var name=s.d.agent.name,car=s.d.carrier||CAR[0][0],row=CAR.filter(function(c){return c[0]===car;})[0]||CAR[0];
 var on=row[1].replace('{n}',nDigits()),off=row[2];
 var codes=row[1]?'<div class="fw-c"><div><b>Turn forwarding on</b><span>Dial this from your restaurant phone</span></div><code>'+on+'</code><button class="ts-btn line sm" onclick="TS.copyTxt(this,\''+on+'\')">Copy</button></div><div class="fw-c"><div><b>Turn it off any time</b><span>Calls ring your phone again</span></div><code>'+off+'</code><button class="ts-btn line sm" onclick="TS.copyTxt(this,\''+off+'\')">Copy</button></div>'
  :'<div class="fw-o">This phone does not use dial codes. Ask your phone provider, or open its online portal, and set <b>call forwarding</b> to <b>'+NUM+'</b>.</div>';
 return {t:'Forward your line to '+esc(name),d:'Customers keep calling your restaurant number. It will ring '+esc(name)+' instead.',n:'You can find these steps again in Settings.',h:
  '<div class="ts-num fw-n"><div><small>Your Tringg number</small><span class="m">'+NUM+'</span></div><button class="ts-btn line sm" onclick="TS.copy(this)">Copy</button></div>'+
  '<div class="fw-s"><span>1</span>Your restaurant number</div><input class="ts-in" id="fw-num" type="tel" placeholder="(555) 000-0000" value="'+esc(s.d.rest||'')+'" oninput="TS.setRest(this.value)" aria-label="Restaurant number"><div class="fw-h">The number your customers already call.</div>'+
  '<div class="fw-s"><span>2</span>Your phone provider</div><select class="ts-in" onchange="TS.setCar(this.value)" aria-label="Phone provider">'+CAR.map(function(c){return '<option '+(c[0]===car?'selected':'')+'>'+esc(c[0])+'</option>';}).join('')+'</select>'+
  '<div class="fw-s"><span>3</span>Dial this on your restaurant phone</div>'+codes+
  '<div class="fw-s"><span>4</span>Check it works</div><div class="fw-h">Call your restaurant number from another phone. If '+esc(name)+' answers, forwarding is on.</div>'+
  '<button class="fw-tick'+(s.d.fwt?' on':'')+'" onclick="TS.fwTick()" aria-pressed="'+!!s.d.fwt+'"><i>'+CHK+'</i> I have forwarded my line</button>'+
  '<button class="ts-link" style="display:block;margin-top:12px;color:var(--tk-50)" onclick="TS.close()">Do this later</button>'};}
if(TS.flow){BODY['go.fwd']=fwBody;VAL['go.fwd']=function(){return String(s.d.rest||'').replace(/\D/g,'').length<10?'Enter your restaurant number first.':'';};}
/* a plain checkout page (a stand-in for the hosted payment page) */
TS.checkout=function(){var old=document.getElementById('ts-co');if(old)old.remove();var price=(TS.cfg.outlets*TS.cfg.price).toLocaleString()+'.00',d=document.createElement('div');d.id='ts-co';
 d.innerHTML='<div class="co"><div class="co-bar"><button class="co-back" onclick="TS.coClose()">← Back to Tringg</button><span class="co-proto">Prototype checkout. Nothing is charged.</span></div>'+
  '<div class="co-g"><div class="co-l"><div class="co-sub">Subscribe to Tringg</div><div class="co-price">$'+price+' <small>per month</small></div>'+
  '<div class="co-item"><span class="co-ic"><img src="__TICON_URI__" alt=""></span><div><b>Tringg phone agent</b><span>'+TS.cfg.outlets+' location · billed monthly</span></div><em>$'+price+'</em></div>'+
  '<div class="co-tot"><span>Subtotal</span><span>$'+price+'</span></div><div class="co-tot"><span>Tax</span><span>$0.00</span></div><div class="co-tot b"><span>Total due today</span><span>$'+price+'</span></div></div>'+
  '<div class="co-r" id="co-r"><h2>Pay with card</h2><label>Email<input value="priya@rossapizza.com" aria-label="Email"></label>'+
  '<label>Card information<div class="co-card"><input value="4242 4242 4242 4242" aria-label="Card number"><div class="co-2"><input value="12 / 29" aria-label="Expiry"><input value="123" aria-label="Security code"></div></div></label>'+
  '<label>Name on card<input value="Priya Raman" aria-label="Name on card"></label><label>Country<select aria-label="Country"><option>United States</option></select></label>'+
  '<button class="co-pay" onclick="TS.coPay(this)">Pay $'+price+'</button><p class="co-fine">A test card is filled in for you.</p></div></div></div>';
 document.body.appendChild(d);};
TS.coClose=function(){var d=document.getElementById('ts-co');if(d)d.remove();};
TS.coPay=function(b){b.disabled=true;b.innerHTML='<span class="co-sp"></span> Processing…';
 setTimeout(function(){var r=document.getElementById('co-r');if(r)r.innerHTML='<div class="co-ok"><div class="co-okc">'+CHK.replace('width="14" height="14"','width="30" height="30"')+'</div><h2>Payment successful</h2><p>Taking you back to Tringg…</p></div>';
  setTimeout(function(){TS.coClose();TS.set(function(x){x.sub=true;x.done['go.sub']=true;});setTimeout(TS.paidDialog,350);},1300);},1500);};
TS.paidDialog=function(){var n=s.d.agent.name,d=document.createElement('div');d.id='ts-wl';
 d.innerHTML='<div class="ts-wl-ov"><div class="ts-wl" role="dialog" aria-label="Subscription active"><div class="ts-rd"><i></i><i></i><i></i><b>'+CHK.replace('width="14" height="14"','width="28" height="28"')+'</b></div><h2>Your subscription is active</h2><p class="ts-wl-s">Last step: forward your line to your Tringg number so '+esc(n)+' can answer your calls.</p>'+
  '<div class="ts-num" style="margin:0 0 18px"><span class="m">'+NUM+'</span><button class="ts-btn line sm" onclick="TS.copy(this)">Copy</button></div>'+
  '<button class="ts-btn" style="width:100%" onclick="TS.closeWelcome();TS.open(\'go\',\'fwd\')">Forward my line</button><button class="ts-link" style="display:block;margin:14px auto 0;color:var(--tk-50)" onclick="TS.closeWelcome()">Explore the dashboard first</button>'+
  '<p style="color:var(--tk-50);font-size:12.5px;margin:14px 0 0">We will keep a reminder at the top of every page until you forward your line.</p></div></div>';
 document.body.appendChild(d);};
/* the reminder: on every page until the merchant says it is done */
TS.fwdNudge=function(){if(!TS.flow)return;var el=document.getElementById('fwdn'),show=act()&&!s.done['go.fwd'];
 if(!show){if(el)el.remove();return;}
 var html='<div class="fwdn-t"><b>Forward your line so '+esc(s.d.agent.name)+' can answer your calls</b><span>Your Tringg number is <code>'+NUM+'</code></span></div><button class="ts-btn sm" onclick="TS.open(\'go\',\'fwd\')">How to forward</button><button class="ts-btn sm line" onclick="TS.fwQuick()">I have forwarded my line</button>';
 if(!el){var top=document.getElementById('top');if(!top)return;el=document.createElement('div');el.id='fwdn';top.insertAdjacentElement('afterend',el);}
 if(el.dataset.h!==html){el.innerHTML=html;el.dataset.h=html;}};

/* ───────── Reservations and Ordering get the same first page; forwarding lives in Settings › Phone number ───────── */
var SUGC={res:[['Do you take bookings for large groups?','res'],['Do you need a deposit for big parties?','res'],['Do you hold my table if I am late?','res'],['Can I cancel or change my booking?','res'],['Can I book a table for a birthday?','res']],
 ord:[['How long does delivery take?','ord'],['Can I order for later today?','ord'],['Do you accept cash on delivery?','ord'],['Can I add notes to my order?','ord'],['Can I change my order after I place it?','ord']]};
var SCRIPTS={res:[['Table for 4 on Friday at 7?','Friday at 7 PM for 4 is open. What name should I put it under?'],['Can I bring a birthday cake?','Yes, you can. We will keep it in the kitchen until dessert.'],['Do you have a table tonight?','We have 8:15 PM for two. Shall I book it?']],
 ord:[['One large pepperoni for pickup, please.','One large pepperoni for pickup. Ready in 20 minutes, $18.40. Anything else?'],['Can you add garlic knots?','Added garlic knots. Your total is $23.90. Card or pay at pickup?'],['Do you deliver to 55 Main Street?','Yes, we do. The delivery fee is $3 and it takes about 35 minutes.']]};
function fmtH2(x){return x.split('*').map(function(p,i){return i%2?'<mark class="dh-mk">'+esc(p)+'</mark>':esc(p);}).join('');}
function dhPage(o){TS.seen=TS.seen||{};var f=TS.seen[o.h]?'':' dh-fresh',bars='',n=s.d.agent.name;for(var q=0;q<30;q++)bars+='<i style="--d:'+((q*37)%100)/100+'s;--h:'+(6+((q*53)%22))+'px"></i>';
 var stp=o.steps.map(function(x,i){return '<li class="'+x[0]+'"'+(x[2]?' onclick="TS.open(\''+o.k+'\',\''+x[2]+'\')" style="cursor:pointer"':'')+'><span class="n">'+(x[0]==='done'?'✓':i+1)+'</span>'+x[1]+'</li>';}).join('');
 return '<section class="dh dh2'+f+'" data-st="mod"><div class="dh2-bg" aria-hidden="true"><i></i><i></i></div><div class="dh-l"><span class="dh-pill"><em>'+(o.tick?'✓':'•')+'</em>'+o.pill+'</span><h1 class="dh-h" data-t="'+esc(o.h)+'">'+fmtH2(o.h)+'</h1><p class="dh-s">'+o.sub+'</p><div class="dh-a">'+o.cta+'</div><ol class="dh-steps">'+stp+'</ol></div>'+
  '<div class="dh-phone" aria-label="What a call will sound like"><div class="ph-top"><span class="ph-av"><img src="__TICON_URI__" alt=""></span><div><b>'+esc(n)+'</b><small>Answering a call</small></div><span class="ph-live"><i></i>Live</span></div><div class="ph-wave" aria-hidden="true">'+bars+'</div><div class="dh-pv-b" id="dhpv" data-script="'+o.k+'"></div><div class="ph-foot">An example of what callers will hear.</div></div></section>';}
TS.modPage=function(k){var n=s.d.agent.name,x=TS.stat(k),nx=TS.nextStep(k),
 T={res:['Set up bookings so '+n+' can *take tables* for you.','Tell '+n+' how many guests you seat and how far ahead people can book.','Set up reservations'],ord:['Set up ordering so '+n+' can *take orders* for you.','Add your menu, delivery, taxes and payments. Then '+n+' takes pickup and delivery orders.','Set up ordering']}[k];
 var steps=STEPS[k].map(function(t){var dn=!!s.done[k+'.'+t[0]];return [dn?'done':t[0]===nx?'on':'',t[1],t[0]];});
 return '<div class="scroll"><div class="page" style="max-width:1120px">'+dhPage({k:k,pill:x.done+' of '+x.total+' steps done',tick:x.done>0,h:T[0],sub:T[1],steps:steps,cta:'<button class="ts-btn ts-pulse dh-b" onclick="TS.open(\''+k+'\')">'+(x.done?'Continue setup':T[2])+'</button>'})+'</div></div>';};
TS.modReady=function(k){var n=s.d.agent.name,what={res:'bookings',ord:'orders'}[k],steps=STEPS[k].map(function(t){return ['done',t[1],t[0]];});
 return '<div class="scroll"><div class="page" style="max-width:1120px">'+dhPage({k:k,pill:'Setup complete',tick:true,h:SVC[k].n+' are ready. Go live to *start taking '+what+'*.',sub:'Subscribe and '+n+' starts picking up the phone.',steps:steps,cta:'<button class="ts-btn ts-pulse dh-b" onclick="TS.open(\'go\',\'sub\')">Go live</button><button class="ts-btn line" onclick="TS.open(\''+k+'\')">Edit setup</button>'})+'</div></div>';};
var _panel=TS.panel,_ready=TS.readyPage;
TS.panel=function(k){return TS.dash?TS.modPage(k):_panel(k);};
TS.readyPage=function(k){return TS.dash?TS.modReady(k):_ready(k);};
/* the review sheet also serves Reservations and Ordering answers */
if(TS.dash){BODY['res.faq']=function(){return faqReview('res');};BODY['ord.faq']=function(){return faqReview('ord');};}
/* forwarding: send the merchant to the outlet's Phone number setting, so they learn where it lives */
TS.host.phone=function(){};
TS.setCar=function(v){s.d.carrier=v;bcast();if(UI.open)draw();if(TS.host.render)TS.host.render();};
TS.fwConfirm=function(){if(String(s.d.rest||'').replace(/\D/g,'').length<10){s.d.fwerr='Enter your restaurant number first.';bcast();if(TS.host.render)TS.host.render();return;}
 TS.set(function(x){x.d.fwt=true;x.d.fwerr='';x.done['go.fwd']=true;});};
TS.fwUndo=function(){TS.set(function(x){x.d.fwt=false;delete x.done['go.fwd'];});};
TS.phonePage=function(){var n=s.d.agent.name,car=s.d.carrier||CAR[0][0],row=CAR.filter(function(c){return c[0]===car;})[0]||CAR[0],on=row[1].replace('{n}',nDigits()),off=row[2],dn=!!s.done['go.fwd'],ac=act(),o={};try{o=ON(S.outlet)||{};}catch(err){}
 var codes=row[1]?'<div class="fw-c"><div><b>Turn forwarding on</b><span>Dial this from your restaurant phone</span></div><code>'+on+'</code><button class="ts-btn line sm" onclick="TS.copyTxt(this,\''+on+'\')">Copy</button></div><div class="fw-c"><div><b>Turn it off any time</b><span>Calls ring your phone again</span></div><code>'+off+'</code><button class="ts-btn line sm" onclick="TS.copyTxt(this,\''+off+'\')">Copy</button></div>'
  :'<div class="fw-o">This phone does not use dial codes. Ask your phone provider, or open its online portal, and set <b>call forwarding</b> to <b>'+NUM+'</b>.</div>';
 return '<div class="spage-h"><div><div class="h1-lg">Phone number</div><p class="desc" style="margin-top:6px">Callers keep dialling your usual number. It forwards to '+esc(n)+', who answers.</p></div><div class="scope">Outlet · '+esc(o.short||'')+'</div></div>'+
 '<div class="fp-hero"><div class="fp-top"><span class="fp-act'+(ac?'':' no')+'">'+(ac?'Active':'Not live yet')+'</span><span>TRINGG NUMBER FOR THIS OUTLET</span></div><div class="fp-num">'+NUM+'</div><div class="fp-sub">Forward your restaurant line to this number.</div><button class="ts-btn line sm fp-copy" onclick="TS.copy(this)">Copy</button></div>'+
 '<div class="scard"><div class="scard-h"><div><div class="h2">Your restaurant number</div><div class="fh">The number on Google, your menus and your signs.</div></div></div><div class="fp-row"><div><label class="fl" for="fp-num">Restaurant number</label><input id="fp-num" class="inp" type="tel" placeholder="(555) 000-0000" value="'+esc(s.d.rest||'')+'" oninput="TS.setRest(this.value)"></div><div><div class="fl">Linked agent</div><div class="fp-ag"><span>'+esc(n[0]||'E')+'</span><div><b>'+esc(n)+'</b><small>'+(ac?'Live. Answers calls for this outlet.':'Ready. Starts when you go live.')+'</small></div></div></div></div></div>'+
 '<div class="scard" id="fp-fwd"><div class="scard-h"><div><div class="h2">Forward your line to '+esc(n)+'</div><div class="fh">Do this once from your restaurant phone.</div></div><div class="r">'+(dn?'<span class="pill p-green"><span class="d"></span>Forwarding confirmed</span>':'<span class="pill p-amber"><span class="d"></span>Not confirmed yet</span>')+'</div></div>'+
 '<div class="fw-s"><span>1</span>Your phone provider</div><select class="inp" onchange="TS.setCar(this.value)" aria-label="Phone provider" style="max-width:360px">'+CAR.map(function(c){return '<option '+(c[0]===car?'selected':'')+'>'+esc(c[0])+'</option>';}).join('')+'</select>'+
 '<div class="fw-s"><span>2</span>Dial this on your restaurant phone</div>'+codes+
 '<div class="fw-s"><span>3</span>Check it works</div><div class="fh">Call your restaurant number from another phone. If '+esc(n)+' answers, forwarding is on.</div>'+
 (dn?'<div class="fp-ok"><i>'+CHK+'</i> You have confirmed your line is forwarded. <button class="ts-link" onclick="TS.fwUndo()">Undo</button></div>':'<div style="display:flex;align-items:center;gap:14px;margin-top:18px;flex-wrap:wrap"><button class="ts-btn" onclick="TS.fwConfirm()">I have forwarded my line</button>'+(s.d.fwerr?'<span class="ts-err" role="alert">'+esc(s.d.fwerr)+'</span>':'<span class="fh">Tick this off when you are done. The reminder at the top of the page will go away.</span>')+'</div>')+'</div>';};

/* ───────── one animation per use case, and a first page that follows what is actually set up ───────── */
var ICO={clock:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
 pin:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
 leaf:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14z"/><path d="M5 19l7-7"/></svg>',
 chat:'<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-5 4V5a1 1 0 0 1 0-1z"/></svg>',
 p:'<b style="font-size:18px;font-weight:700">P</b>'};
TS.dhArt=function(k){return dhArt(k);};
function dhArt(kind){
 if(kind==='enq'){var qa=s.d.faqs.filter(function(f){return f[0]&&f[1];}).slice(0,3),ang=[0,72,144,216,288],ic=['clock','pin','p','leaf','chat'];
  return '<div class="dh-art enq" data-art="enq" aria-label="Emma answering questions"><i class="a-rg a-rg3"></i><i class="a-rg a-rg2"></i><i class="a-rg a-rg1"></i><i class="a-dt a-d1"></i><i class="a-dt a-d2"></i><i class="a-dt a-d3"></i>'+
   '<div class="a-orb">'+ang.map(function(a,i){return '<b style="--a:'+a+'deg"><i>'+ICO[ic[i]]+'</i></b>';}).join('')+'</div>'+
   '<div class="a-core"><span class="a-q">?</span><span class="a-a">'+CHK.replace('width="14" height="14"','width="46" height="46"').replace('stroke-width="3"','stroke-width="3.4"')+'</span></div>'+
   '<div class="a-qa">'+qa.map(function(f){return '<div><span class="a-qb">'+esc(f[0])+'</span><span class="a-ab">'+esc(f[1])+'</span></div>';}).join('')+'</div></div>';}
 if(kind==='res')return '<div class="dh-art res" data-art="res" aria-label="A booking being taken"><div class="a-tabs"><span>Fri 7 Mar</span><span>First visit</span><span>Confirmed</span></div>'+
   '<div class="a-card"><div class="a-hd"><div><b>Voice booking</b><small>(212) 555-3562</small></div><em class="a-ok" data-s="7">Confirmed</em></div>'+
   '<div class="a-grid"><div class="a-f" data-s="1"><small>Time</small><b>20:00 · Fri</b></div><div class="a-f" data-s="2"><small>Party size</small><b>4 guests</b></div><div class="a-f a-wide" data-s="3"><small>Special request</small><b>Birthday dinner, window table</b></div></div>'+
   '<div class="a-tl"><div class="a-t" data-s="4"><i>✓</i>Booking started by '+esc(s.d.agent.name)+' · 7:36 PM</div><div class="a-t" data-s="5"><i>✓</i>Table held for 4</div><div class="a-t" data-s="6"><i>✓</i>Text confirmation sent</div></div></div></div>';
 if(kind==='agent')return '<div class="dh-art agent" data-art="agent" aria-label="The agent answering a call"><i class="a-rg a-rg3"></i><i class="a-rg a-rg2"></i><div class="a-card"><div class="a-hd"><div><b>'+esc(s.d.agent.name)+'</b><small>Answering your calls</small></div><em class="a-ok" data-s="6">Live</em></div><div class="a-wave" data-s="1" aria-hidden="true">'+new Array(26).join('<i></i>')+'</div><div class="a-msgs"><div class="a-m c" data-s="2">Hi, are you open late tonight?</div><div class="a-m e" data-s="3">Yes, until 11 PM. Would you like to order?</div><div class="a-m c" data-s="4">A large pepperoni for pickup.</div><div class="a-m e" data-s="5">Done. It will be ready in 20 minutes.</div></div></div></div>';
 if(kind==='calls')return '<div class="dh-art calls" data-art="calls" aria-label="A call being answered"><i class="a-rg a-rg3"></i><i class="a-rg a-rg2"></i><i class="a-rg a-rg1"></i><div class="a-ph" data-s="1"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg></div><div class="a-cl"><div class="a-row" data-s="2"><b>Incoming call</b><small>+1 (312) 555-0142</small></div><div class="a-row" data-s="3"><b>Answered by '+esc(s.d.agent.name)+'</b><small>0:04</small></div><div class="a-row" data-s="4"><b>Order taken</b><small>2 items · $29.90</small></div><div class="a-row ok" data-s="5"><b>Call summary saved</b><small>Recording and transcript</small></div></div></div>';
 return '<div class="dh-art ord" data-art="ord" aria-label="An order being taken"><i class="a-bk a-b1"></i><i class="a-bk a-b2"></i><div class="a-card"><div class="a-hd"><div><b>Emily Carter</b><small>Phone order · pickup</small></div><em class="a-ok" data-s="8">Sent to kitchen</em></div>'+
  '<div class="a-items"><div data-s="1"><span>1× Large pepperoni</span><b>$18.40</b></div><div data-s="2"><span>1× Garlic knots</span><b>$5.50</b></div><div data-s="3"><span>2× Lemonade</span><b>$6.00</b></div><div class="a-mod" data-s="4"><span>No onions · extra crispy</span></div></div>'+
  '<div class="a-tot" data-s="5"><span>Total</span><b>$29.90</b></div><div class="a-meta"><div data-s="6"><small>Ready in</small><b>20 min</b></div><div data-s="6"><small>Payment</small><b>Card</b></div><div data-s="7"><small>Sent by</small><b>Print · text</b></div></div></div></div>';}
function dhPage(o){TS.seen=TS.seen||{};var f=TS.seen[o.h]?'':' dh-fresh';
 var stp=o.steps.map(function(x,i){return '<li class="'+x[0]+'"'+(x[2]?' onclick="TS.open(\''+o.k+'\',\''+x[2]+'\')" style="cursor:pointer"':'')+'><span class="n">'+(x[0]==='done'?'✓':i+1)+'</span>'+x[1]+'</li>';}).join('');
 return '<section class="dh dh2'+f+'" data-st="mod"><div class="dh2-bg" aria-hidden="true"><i></i><i></i></div><div class="dh-l"><span class="dh-pill"><em>'+(o.tick?'✓':'•')+'</em>'+o.pill+'</span><h1 class="dh-h" data-t="'+esc(o.h)+'">'+fmtH2(o.h)+'</h1><p class="dh-s">'+o.sub+'</p><div class="dh-a">'+o.cta+'</div><ol class="dh-steps">'+stp+'</ol></div>'+dhArt(o.k)+'</section>';}
/* the first page follows what is set up, whichever service came first */
function joinList(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];}
TS.dashTop=function(){var n=s.d.agent.name,live=act(),fwd=!!s.done['go.fwd'],enq=TS.stat('enq').complete,st,h,sub,cta,later='',
  rdy=['enq','res','ord'].filter(function(k){return TS.sel(k)&&TS.stat(k).complete;}),nice={enq:'your answers',res:'reservations',ord:'ordering'},
  more=['enq','res','ord'].filter(function(k){return TS.sel(k)&&!TS.stat(k).complete;}).map(function(k){return k==='enq'?'<button onclick="TS.open(\'enq\')">Review your answers</button>':'<button onclick="TS.nav(\''+(k==='res'?'reservations':'orders')+'\')">Set up '+(k==='res'?'Reservations':'Ordering')+'</button>';}),
  moreTxt=more.length?'<div class="dh-later">Also: '+more.join(' · ')+'</div>':'';
 if(!live&&!rdy.length){st='review';h='Review your answers so '+n+' can speak for you.';sub=n+' will answer callers using what we found on your website. It takes about 2 minutes.';
  cta='<button class="ts-btn ts-pulse dh-b" onclick="TS.open(\'enq\')">Review answers</button><span class="dh-m">'+s.d.faqs.filter(function(f){return !f[3];}).length+' answers found</span>';}
 else if(!live){st='golive';h=n+' is ready to answer your calls.';sub=n+' is set up for '+joinList(rdy.map(function(k){return nice[k];}))+'. Go live and she starts picking up the phone.';
  cta='<button class="ts-btn ts-pulse dh-b" onclick="TS.open(\'go\',\'sub\')">Go live</button>';later='';}
 else if(!fwd){st='fwd';h='Last step: forward your calls.';sub='Send your restaurant calls to your Tringg number. '+n+' answers them.';
  cta='<button class="ts-btn ts-pulse dh-b" onclick="TS.open(\'go\',\'fwd\')">Forward calls</button>';later='';}
 else return TS.welcomeHead()+TS.dhNext();
 TS.seen=TS.seen||{};var fresh=TS.seen[h]?'':' dh-fresh';
 var left='<div class="dh-l"><div class="dh-ic" aria-hidden="true"><img src="__TICON_URI__" alt=""></div><h1 class="dh-h" data-t="'+esc(h)+'">'+esc(h)+'</h1><p class="dh-s">'+sub+'</p><div class="dh-a">'+cta+'</div>'+later+'</div>';
 if(TS.dash==='2'){
  var hm=st==='review'?h.replace('speak for you','*speak for you*'):st==='golive'?h.replace(n,'*'+n+'*'):h.replace('forward your calls','*forward your calls*');
  var f2=TS.seen[hm]?'':' dh-fresh',pill=st==='review'?s.d.faqs.filter(function(f){return !f[3];}).length+' answers found on your website':st==='golive'?(enq?'Answers reviewed':'Setup complete for '+joinList(rdy.map(function(k){return nice[k];}))):'You are subscribed',
   first=st==='review'?'Review answers':enq?'Review answers':'Set up',
   stp=function(k,l){var cur={review:0,golive:1,fwd:2}[st];return '<li class="'+(k<cur?'done':k===cur?'on':'')+'"><span class="n">'+(k<cur?'✓':k+1)+'</span>'+l+'</li>';},bars='';for(var q=0;q<30;q++)bars+='<i style="--d:'+((q*37)%100)/100+'s;--h:'+(6+((q*53)%22))+'px"></i>';
  var phone='<div class="dh-phone" aria-label="What a call will sound like"><div class="ph-top"><span class="ph-av"><img src="__TICON_URI__" alt=""></span><div><b>'+esc(n)+'</b><small>Answering a call</small></div><span class="ph-live"><i></i>Live</span></div><div class="ph-wave" aria-hidden="true">'+bars+'</div><div class="dh-pv-b" id="dhpv"></div><div class="ph-foot">Callers hear the answers you approve.</div></div>';
  return '<section class="dh dh2'+(st==='review'?'':' compact')+f2+'" data-st="'+st+'"><div class="dh2-bg" aria-hidden="true"><i></i><i></i></div>'+
   '<div class="dh-l"><span class="dh-pill"><em>✓</em>'+pill+'</span><h1 class="dh-h" data-t="'+esc(hm)+'">'+fmtH2(hm)+'</h1><p class="dh-s">'+sub+'</p><div class="dh-a">'+cta.replace(/<span class="dh-m">.*?<\/span>/,'')+'</div>'+
   '<ol class="dh-steps">'+stp(0,first)+stp(1,'Go live')+stp(2,'Forward calls')+'</ol>'+later+'</div>'+(st==='review'?dhArt('enq'):phone)+'</section>'+(st==='review'?'':TS.dhNext());}
 return '<section class="dh dh1'+fresh+'" data-st="'+st+'">'+left+'</section>'+(st==='review'?'':TS.dhNext());};

TS.dhNext=function(){var n=s.d.agent.name,items=[['enq','Review your answers','Check what '+n+' tells callers.',"TS.open('enq')",'Review'],['res','Set up reservations','Let '+n+' take table bookings.',"TS.nav('reservations')",'Set up'],['ord','Set up ordering','Let '+n+' take pickup and delivery orders.',"TS.nav('orders')",'Set up']].filter(function(x){return TS.sel(x[0])&&!TS.stat(x[0]).complete;});
 if(!items.length)return '';
 return '<section class="dh-next"><div class="dh-nx-h"><h3>Still to do</h3><span>'+items.length+' left</span></div><div class="dh-nx-g">'+items.map(function(x){var st=TS.stat(x[0]);return '<div class="dh-nx" onclick="'+x[3]+'" role="button" tabindex="0"><div class="dh-nx-art">'+dhArt(x[0])+'</div><div class="dh-nx-t"><b>'+x[1]+'</b><span>'+x[2]+(x[0]!=='enq'&&st.done?' '+st.done+' of '+st.total+' steps done.':'')+'</span><button class="ts-btn sm line" onclick="event.stopPropagation();'+x[3]+'">'+(st.done?'Continue':x[4])+'</button></div></div>';}).join('')+'</div></section>';};
/* run the animation inside the card: fields and lines appear one after another, then it starts over */
var _da=TS.dashAnim;
TS.dashAnim=function(){_da();[].slice.call(document.querySelectorAll('.dh-art')).forEach(function(art){
 var tok=TS.pvTok,kind=art.dataset.art,alive=function(){return art.isConnected&&tok===TS.pvTok;};
 if(kind==='enq'){var pairs=[].slice.call(art.querySelectorAll('.a-qa>div')),k=0;
  var run=function(){if(!alive()||!pairs.length)return;pairs.forEach(function(p){p.classList.remove('in','ans');});art.classList.remove('ans');var p=pairs[k%pairs.length];k++;
   setTimeout(function(){if(!alive())return;p.classList.add('in');},250);
   setTimeout(function(){if(!alive())return;p.classList.add('ans');art.classList.add('ans');},1500);
   setTimeout(run,5200);};run();return;}
 var els=[].slice.call(art.querySelectorAll('[data-s]')),max=Math.max.apply(null,els.map(function(e){return +e.dataset.s;}));
 var cycle=function(){if(!alive())return;els.forEach(function(e){e.classList.remove('in');});var i=0;
  var step=function(){if(!alive())return;i++;els.forEach(function(e){if(+e.dataset.s===i)e.classList.add('in');});if(i<max)setTimeout(step,i===1?600:760);else setTimeout(cycle,4200);};setTimeout(step,500);};
 cycle();});};

/* H3: ordering has four shared steps. Outlet steps live in the journey. */
if(window.TS_JOURNEY){STEPS.ord=[['menu','Menu'],['svc','Pickup & delivery'],['tax','Taxes'],['pay','Payments']];TS.dhPage=dhPage;
 var _jo=TS.open;TS.open=function(k,id){if(k==='ord'&&window.JR){JR.go(id&&id!=='faq'?id:undefined);return;}
 if(/^[456789]$/.test(window.TS_JOURNEY)&&window.JR&&(k==='enq'||k==='res')){JR.goSvc(k,id);return;}return _jo.apply(this,arguments);};}
})();
