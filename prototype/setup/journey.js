/* H3: ordering setup on top of the real Menu module and the real Settings dialogs.
   Shared steps (menu, pickup, delivery, taxes, payments) are created in All outlets.
   An outlet that delivers also needs its delivery area. Everything else already exists in the dashboard. */
window.JR=(function(){
const money=n=>'$'+(Math.round(n*100)%100?(+n).toFixed(2):Math.round(n));
const nm=id=>id==='all'?(OUTLETS[0]||{}).short:((ON(id)||{}).short||id);
const SO=()=>/^[56789]$/.test(window.TS_JOURNEY)?false:OUTLETS.length<2;
const jr=d=>d.jr||(d.jr={started:false,outl:{}});
const J=()=>jr(TS.get().d);
const mut=fn=>TS.set(x=>fn(jr(x.d),x));
const O=id=>J().outl[id]||{area:false,live:false};
const ensure=(j,id)=>j.outl[id]||(j.outl[id]={area:false,live:false});
const ids=()=>S.outlet==='all'?OUTLETS.map(o=>o.id):[S.outlet];
const act=()=>TS.active();
/* what is done comes from the dashboard's own data */
const menuDone=()=>DB.menuState==='live';
const svcSet=id=>(DB.svc[id]||{}).set===true;
const delOn=id=>svcSet(id)&&!!DB.svc[id].del;
const svcDone=()=>ids().every(svcSet);
const taxDone=()=>!!DB.taxOk;
const payDone=()=>!!DB.payOk;
const needArea=()=>ids().filter(id=>delOn(id)&&!O(id).area);
const hasDel=()=>ids().some(delOn);
const sharedDone=()=>menuDone()&&svcDone()&&taxDone()&&payDone();
const ready=id=>menuDone()&&svcSet(id)&&taxDone()&&payDone()&&(!delOn(id)||!!O(id).area);
const anyLive=()=>ids().some(id=>O(id).live);
function sync(){const d=TS.get().done,set=(k,v)=>{if(v)d[k]=true;else delete d[k];};
 set('ord.menu',menuDone());set('ord.svc',svcDone());set('ord.tax',taxDone());set('ord.pay',payDone());}
function nextStep(){const f=S.menu&&S.menu.flow==='extracting',dr=DB.menuState==='draft';
 if(!menuDone()&&!f&&!dr&&!J().started)return 'menu';
 if(!svcDone())return 'svc';if(H10()&&needArea().length&&S.outlet!=='all')return 'area';if(!taxDone())return 'tax';if(!payDone())return 'pay';
 if(!menuDone())return 'menu';
 if(H8()&&S.outlet==='all')return OUTLETS.some(o=>ready(o.id)&&!O(o.id).live)?'live':'wait';
 if(H7()&&!H8()&&S.outlet==='all')return OUTLETS.some(o=>delOn(o.id)&&!O(o.id).area)?'outlet':'live';
 if(needArea().length)return 'area';return 'live';}

/* ───── moving around ───── */
function toAll(){if(!SO()&&S.outlet!=='all')S.outlet='all';}
function openSettings(){S.set='ord';S.sdlg=true;S.ch=null;S.nav=false;render();}
function open(k){toAll();openSettings();setTimeout(()=>chOpen(k),60);}
function area(id){if(id==='all')id=null;id=id||needArea()[0]||ids().filter(delOn)[0];if(!id)return;S.zoneOutlet=id;S.sdlg=false;S.ch=null;render();openZed();}
function go(id){id=id||nextStep();mut(j=>{j.started=true;});
 if(H7()){
  if(id==='menu'){S.sdlg=false;S.ch=null;S.xfer=null;window.go('menu');return;}
  if(id==='svc'||id==='tax'||id==='pay'){if(!H8()&&S.outlet!=='all'){S.xfer={k:id};render();return;}S.set='ord-'+id;S.sdlg=true;S.ch=null;S.nav=false;S.osv=null;render();return;}
  if(id==='outlet'){const t=S.origin&&OUTLETS.some(o=>o.id===S.origin)?S.origin:(OUTLETS.find(o=>delOn(o.id)&&!O(o.id).area)||OUTLETS[0]).id;S.origin=null;S.outlet=t;S.sdlg=false;S.ch=null;S.route='orders';render();return;}
  if(id==='area'){S.set='ord-svc';S.sdlg=true;S.ch=null;S.nav=false;render();setTimeout(()=>{const e=document.getElementById('os-area');if(e)e.scrollIntoView({block:'center'});},120);return;}
  if(id==='wait'){toast('Draw each outlet\'s delivery area from that outlet.');return;}
  if(id==='live'){start();return;}}
 if(id==='menu'){toAll();S.sdlg=false;S.ch=null;window.go('menu');return;}
 if(id==='svc'||id==='tax'||id==='pay'){if(H6()){toAll();S.osOpen=id;S.osv=null;openSettings();return;}open(id==='svc'?'pick':id==='pay'?'payx':id);return;}
 if(id==='area'){area();return;}
 if(id==='live')start();}
const H4=()=>window.TS_JOURNEY==='2';
function start(only){const t=(only?[only]:ids()).filter(id=>ready(id)&&!O(id).live);if(!t.length){go(nextStep());return;}
 if(!act()){S.sdlg=false;S.ch=null;TS.open('go','sub');return;}
 mut(j=>{t.forEach(id=>{ensure(j,id).live=true;});});toast(t.length===1?nm(t[0])+' is taking orders.':t.length+' outlets are taking orders.');S.sdlg=false;S.ch=null;window.go('orders');}
function confirmPay(){DB.payOk=true;S.ch=null;toast('Payments saved.');render();}
function confirmTax(){DB.taxOk=true;S.ch=null;toast(DB.taxes.length?'Taxes confirmed.':'No tax will be added.');render();}

/* ───── Orders page while ordering is being set up ───── */
function outletCards(){const shared=OUTLETS.every(o=>svcSet(o.id))&&menuDone()&&taxDone()&&payDone();
 return '<div class="jr-oh"><h3>Your outlets</h3><span>'+(shared?'Each outlet inherits the menu, pickup and delivery, taxes and payments.':'Each outlet inherits the shared steps once they are done.')+'</span></div><div class="jr-oc2g">'+OUTLETS.map(o=>{const id=o.id,live=O(id).live,rd=ready(id),needA=shared&&delOn(id)&&!O(id).area;
  const st=live?['d','Taking orders']:rd?['a','Ready']:needA?['w','Needs delivery area']:['','Waiting'];
  const note=live?'Emma is taking orders here.':rd?'Everything is set for this outlet.':needA?'Draw how far this outlet delivers.':'Waiting for the shared steps above.';
  const btn=live?'':rd?'<button class="ts-btn sm" onclick="JR.start(\''+id+'\')">'+(act()?'Start taking orders':'Go live')+'</button>':needA?'<button class="btn btn-soft sm" onclick="JR.area(\''+id+'\')">Draw area</button>':'';
  return '<div class="jr-oc2"><div class="jr-oc2-h"><b>'+esc(o.short||o.name)+'</b>'+chip(st[0],st[1])+'</div><span>'+note+'</span>'+(shared?'<div class="jr-inh"><i>✓</i> Menu · Pickup & delivery · Taxes · Payments</div>':'')+btn+'</div>';}).join('')+'</div>';}
function ordersPage(fn){if(anyLive()&&!(H4()&&S.outlet==='all'&&!SO()&&OUTLETS.some(o=>!O(o.id).live)))return fn();
 const ns=nextStep(),m=S.menu&&S.menu.flow==='extracting'?' · importing':DB.menuState==='draft'?' · ready to review':'';
 const list=[['menu','Menu'+m,menuDone()],['svc','Pickup & delivery',svcDone()],['tax','Taxes',taxDone()],['pay','Payments',payDone()]];
 if(hasDel()&&!(H7()&&S.outlet==='all')){if(H10()){if(S.outlet!=='all')list.splice(2,0,['area','Delivery area',needArea().length===0]);}else list.push(['area','Delivery area',needArea().length===0]);}
 if(H7()&&!H8()&&S.outlet==='all'&&OUTLETS.some(o=>delOn(o.id)))list.push(['outlet','Delivery area',!OUTLETS.some(o=>delOn(o.id)&&!O(o.id).area)]);
 const steps=list.map(s=>[s[2]?'done':(s[0]===ns?'on':''),s[1],s[0]]),n=list.filter(s=>s[2]).length,r=ns==='live';
 const where=S.outlet==='all'||SO()?'':' at '+esc(nm(S.outlet));
 const inh=S.outlet!=='all'&&!SO()&&O(S.outlet).inherited&&!O(S.outlet).live,srcN=inh?nm(O(S.outlet).inherited):'';
 const h=r?'Ordering is ready'+where+'. *Start taking orders*.':ns==='outlet'?'The shared steps are done. *Finish '+esc(nm(S.origin||(OUTLETS.find(o=>delOn(o.id)&&!O(o.id).area)||OUTLETS[0]).id))+'* next.':inh?nm(S.outlet)+' inherited your *ordering setup*.':'Set up ordering so Emma can *take orders* for you.';
 const sub=ns==='outlet'?'Draw its delivery area, then start taking orders.':H8()&&!sharedDone()?'Add your menu, then set pickup and delivery, taxes and payments'+(S.outlet==='all'?'.':' for '+esc(nm(S.outlet))+'.'):H7()&&!H8()&&S.outlet!=='all'&&!sharedDone()?'The menu, pickup and delivery, taxes and payments are set once, for all outlets.':inh&&!r?'It uses the menu, pickup and delivery, taxes and payments from '+esc(srcN)+'. Only its delivery area is left.':r?(act()?'Everything is set. Press start and Emma takes orders.':'Everything is set. Go live, then start taking orders.'):(S.outlet!=='all'&&!SO()&&!sharedDone()?'The menu and settings are created once, in All outlets.':'Add your menu, then set pickup, delivery, taxes and payments.');
 const cta=r?(act()?'Start taking orders':'Go live'):ns==='outlet'?'Continue in '+esc(nm(S.origin||(OUTLETS.find(o=>delOn(o.id)&&!O(o.id).area)||OUTLETS[0]).id)):(!J().started?(S.outlet!=='all'&&!SO()&&!H7()?'Set up in all outlets':'Set up ordering'):'Continue setup');
 return '<div class="scroll"><div class="page" style="max-width:1120px">'+(H10()?setupPanel:TS.dhPage)({k:'ord',pill:n+' of '+list.length+' steps done',tick:n>0,h:h,sub:sub,steps:steps,cta:'<button class="ts-btn ts-pulse dh-b" onclick="JR.go()">'+cta+'</button>'})+(H4()&&S.outlet==='all'&&!SO()?outletCards():'')+'</div></div>';}

/* ───── Settings › Ordering ───── */
const chip=(cls,t)=>'<span class="jr-st '+cls+'">'+t+'</span>';
const done=d=>chip(d?'d':'',d?'Done':'To do');
const H5=()=>/^[3456789]$/.test(window.TS_JOURNEY);
const doneS=d=>(H4()||H5())&&S.outlet!=='all'&&!SO()&&d?chip('d','Same as all outlets'):done(d);
const top=labels=>{const m=new Map();labels.forEach(l=>m.set(l,(m.get(l)||0)+1));const a=[...m.entries()];
 if(a.length===1)return labels.length===1||labels.length<OUTLETS.length?a[0][0]:a[0][0]+' at all outlets';return a.map(e=>e[0]+' at '+e[1]+' outlet'+(e[1]>1?'s':'')).join(' · ');};
function page(){const one=S.outlet!=='all'&&!SO(),I_=ids(),set=I_.filter(svcSet),unset=I_.length-set.length;
 const row=(t,desc,chp,btn,onc,extra)=>'<div class="sr"><div class="sr-t"><b>'+t+(chp?' '+chp:'')+'</b><span>'+desc+'</span>'+(extra||'')+'</div>'+(btn?'<button class="btn btn-soft sr-b" onclick="'+onc+'">'+btn+'</button>':'')+'</div>';
 const need=(d,dialog,doneBtn)=>one&&!d?['Set up in all outlets',"JR.open('"+dialog+"')"]:[d?doneBtn||'Change':'Set up',"chOpen('"+dialog+"')"];
 const sfx=unset&&set.length?' Not set up at '+unset+' outlet'+(unset>1?'s':'')+'.':'';
 const pk=set.length?top(set.map(id=>DB.svc[id].pick?'Ready in '+DB.svc[id].prep+' min':'Pickup off')):'';
 const dv=set.length?top(set.map(id=>DB.svc[id].del?'Within '+DB.svc[id].rad.mi+' mi, '+money(DB.svc[id].rad.fee)+' fee, '+money(DB.svc[id].rad.min)+' minimum':'Off')):'';
 const mflow=S.menu&&S.menu.flow==='extracting',ms=DB.menuState;
 const menuRow=row('Menu',mflow?'Importing from '+esc(S.menu.src)+'. We will tell you when it is ready.':ms==='draft'?'Imported. Review it, then publish.':ms==='live'?'Published. One menu for all outlets.':'Add your menu once, for all outlets.',
  chip(menuDone()?'d':(mflow?'w':(ms==='draft'?'a':'')),menuDone()?'Done':mflow?'Importing':ms==='draft'?'Ready to review':'To do'),menuDone()?'Open menu':mflow?'See progress':ms==='draft'?'Review menu':'Add menu',"JR.go('menu')");
 const p=need(svcDone(),'pick'),d=need(svcDone(),'del');
 let areaRow='';
 if(hasDel()){const dl=I_.filter(delOn);
  const oneA=one||SO();areaRow=row('Delivery area',oneA?(O(S.outlet).area?'Drawn. Callers outside it are offered pickup.':'Draw how far '+esc(nm(S.outlet))+' delivers.'):'Each outlet draws its own delivery area.',done(dl.every(id=>O(id).area)),oneA?(O(S.outlet).area?'Change area':'Draw area'):'',"JR.area('"+S.outlet+"')",
   oneA?'':'<div class="jr-chips">'+dl.map(id=>'<button class="jr-oc '+(O(id).area?'d':'')+'" onclick="JR.area(\''+id+'\')"><b>'+esc(nm(id))+'</b><span>'+(O(id).area?'Drawn':'Draw area')+'</span></button>').join('')+'</div>');}
 const tx=one?(DB.taxes.filter(t=>t.outs.includes(S.outlet)).map(t=>esc(t.n)+' '+(t.vt==='%'?t.v+'%':money(t.v))).join(' · ')||'No taxes or fees yet.'):(DB.taxes.length?DB.taxes.length+' tax'+(DB.taxes.length>1?'es':'')+' and fees added. Some can be for only some outlets.':taxDone()?'No tax is added to orders.':(SO()?'No taxes or fees yet. Add the tax your restaurant charges.':'No taxes or fees yet. Add them for all outlets, or only some.'));
 const pky=DB.payPick,pay=payDone()?((pky.call&&pky.store?'Customers can pay by card or cash.':pky.call?'Customers pay by card, using a text link.':'Customers pay with cash.')+(DB.stripe==='active'?' Stripe is connected.':'')):'Choose how customers pay. This is the same for all outlets.';
 const A=S.outlet==='all',aaT=A?'Choose if orders are accepted automatically at your outlets.':(DB.autoAccept[S.outlet]?'Orders are accepted automatically.':'You accept each order yourself.');
 const preT=A?'Choose if customers can order for later at your outlets.':((DB.pre[S.outlet]||{}).on?'Customers can order for later.':'Pre-orders are off.');
 const tb=need(taxDone(),'tax',one?'View taxes':'Change'),pb=need(payDone(),'payx');
 return sH('Ordering','',one?'':'all')+'<div class="jr-g">Needed to take orders</div><div class="scard sr-c">'+menuRow+
  row('Pickup',set.length?pk+(one?'':'.')+sfx:'Not set up yet.',doneS(svcDone()),p[0],p[1])+
  row('Delivery',set.length?dv+(one?'':'.')+sfx:'Not set up yet.',doneS(svcDone()),d[0],d[1])+areaRow+
  row('Taxes and fees',tx,doneS(taxDone()),tb[0],tb[1])+
  row('Payments',pay,doneS(payDone()),pb[0],pb[1])+'</div>'+
  '<div class="jr-g">More settings</div><div class="scard sr-c">'+row('Accepting orders',aaT,'','Change',"chOpen('accx')")+row('Pre-orders',preT,'','Change',"chOpen('pre')")+(one&&svcSet(S.outlet)?row('Large orders and menu link','Hand big orders to your team, and share a link to your menu.','','Change',"chOpen('lgx')"):'')+'</div>';}

/* sidebar */
function badge(){if(S.menu&&S.menu.flow==='extracting')return '<span class="bdg imp" title="Menu import in progress"><i></i></span>';return DB.menuState==='draft'?'<span class="bdg new">Review</span>':'';}
const chipX=0;
const canAdd=()=>H5()&&!H10()&&typeof isOwner==='function'&&isOwner();
function renderAdd(){let el=document.getElementById('jradd');if(!S.addO){if(el)el.remove();return;}
 if(!el){el=document.createElement('div');el.id='jradd';el.style.cssText='position:relative;z-index:150';document.body.appendChild(el);}
 const src=OUTLETS[0],has=svcSet(src.id)&&menuDone();
 el.innerHTML='<div class="ch-bk" onmousedown="if(event.target===this)JR.addClose()"><div class="ch jr" role="dialog" aria-modal="true" aria-label="Add an outlet"><div class="ch-h"><div><small>New outlet</small><h3>Add an outlet</h3></div><button class="sd-x2" aria-label="Close" onclick="JR.addClose()">✕</button></div><div class="ch-b">'+
  '<div class="ch-f"><div><b>Outlet name</b></div><input id="jra-n" class="inp sm" style="width:260px;flex:0 0 260px" value="'+esc(S.addO.name)+'"></div><div class="ch-f"><div><b>Area</b><span>Shown in the outlet list.</span></div><input id="jra-a" class="inp sm" style="width:260px;flex:0 0 260px" placeholder="e.g. Naperville" value="'+esc(S.addO.area)+'"></div></div>'+
  '<div class="ch-sc"><div>'+(has?'<b>It inherits from '+esc(src.short)+'</b><br>Menu, pickup and delivery, taxes, payments and accepting orders. You only add its delivery area, then start taking orders.':'<b>Nothing to inherit yet</b><br>Finish the ordering setup first and new outlets will copy it.')+'</div></div><div class="ch-ft"><button class="btn btn-line" onclick="JR.addClose()">Cancel</button><button class="btn btn-dark" onclick="JR.addCreate()">Add outlet</button></div></div></div>';}
function addOutlet(){S.dd=false;renderRail();if(H9()){parent.postMessage({tringg:'addoutlet'},'*');return;}S.addO={name:'ROSSA ',area:''};renderAdd();}
function addClose(){S.addO=null;renderAdd();}
function addCreate(){const n=(document.getElementById('jra-n').value||'').trim(),a=(document.getElementById('jra-a').value||'').trim();if(!n){toast('Add a name');return;}S.addO=null;renderAdd();makeOutlet(n,a);}
function makeOutlet(n,a,idHint){
 const sp=idHint?OUTLETS_ALL.find(o=>o.id===idHint):OUTLETS_ALL.find(o=>!OUTLETS.some(x=>x.id===o.id)&&!o.isNew&&!LOCKED.some(l=>l.id===o.id));if(!sp){toast('No more outlets in this demo');return;}
 const src=OUTLETS[0].id,id=sp.id,cl=x=>JSON.parse(JSON.stringify(x));
 sp.name=n;sp.short=a||n.replace(/^ROSSA\s+/i,'');OUTLETS.push(sp);ROLE_OUT.owner=[...(ROLE_OUT.owner||[]),id];
 if(svcSet(src)){DB.svc[id]=cl(DB.svc[src]);DB.svc[id].own=false;DB.deliveryMode[id]=null;DB.zones[id]=[];if(H8()){const v=DB.svc[src],jj=jr(TS.get().d);if(!jj.def)jj.def={pick:v.pick,del:v.del,prep:v.prep,mi:v.rad?v.rad.mi:3,fee:v.rad?v.rad.fee:3,min:v.rad?v.rad.min:15};const dd=jj.def,s2=DB.svc[id];s2.pick=dd.pick;s2.prep=dd.prep;s2.del=dd.del;s2.rad=dd.del?{mi:dd.mi,fee:dd.fee,min:dd.min}:null;}}
 DB.items.forEach(i=>i.pg.forEach(g=>{if(g.outs.includes(src)&&!g.outs.includes(id))g.outs.push(id);}));
 (DB.wins||[]).forEach(w=>{if(w.outs&&w.outs.includes(src)&&!w.outs.includes(id))w.outs.push(id);});
 DB.taxes.forEach(t=>{if(t.outs.includes(src)&&!t.outs.includes(id))t.outs.push(id);});
 DB.autoAccept[id]=DB.autoAccept[src];if(DB.pre[src])DB.pre[id]=cl(DB.pre[src]);
 const inherited=svcSet(src)&&menuDone();
 mut(j=>{const o=ensure(j,id);o.area=false;if(inherited)o.inherited=src;});
 S.outlet=id;S.dd=false;S.route=H6()?'overview':'orders';render();toast(sp.short+' added.'+(inherited?' It inherits the setup from '+nm(src)+'.':''));}

/* ───── H6: reservations and answers are set up in Settings ───── */
const H6=()=>/^[456789]$/.test(window.TS_JOURNEY);
const CATS_=[['general','General'],['res','Reservation'],['ord','Ordering'],['catering','Catering'],['music','Music events']];
const cats=()=>CATS_.concat(TS.get().d.fcats||[]);
const stF=()=>{const j=J();return j.st||(j.st={});};
function outletNow(){return S.outlet!=='all'?S.outlet:(OUTLETS[0]||{}).id;}
function openSet(page,cat){S.outlet=outletNow();S.set=page;if(cat)S.faqCat=cat;S.sdlg=true;S.ch=null;S.nav=false;S.dd=false;S.rsOpen=false;render();}
function goSvc(k,step){mut(j=>{(j.st||(j.st={}))[k]=1;});
 if(k==='enq'){openSet('faq','general');return;}
 const st=step||(TS.get().done['res.rules']?'faq':'rules');if(st==='faq')openSet('faq','res');else openSet('res-set');}
function faqOk(cat){const key=cat==='res'?'res.faq':'enq.faq';mut((j,x)=>{x.done[key]=true;});toast(cat==='res'?'Reservation answers confirmed.':'Answers confirmed.');render();}
function faqPage(){const s=TS.get(),cat=S.faqCat||'general',d=s.d,list=d.faqs.map((f,i)=>[f,i]).filter(x=>(x[0][2]||'general')===cat);
 const rk=cat==='res'?'res.faq':cat==='general'?'enq.faq':null,svc=cat==='res'?'res':'enq',pend=rk&&TS.sel(svc)&&!s.done[rk]&&stF()[svc];
 const chips='<div class="jr-tabs">'+cats().map(c=>'<button class="'+(c[0]===cat?'on':'')+'" onclick="S.faqCat=\''+c[0]+'\';render()">'+c[1]+'<i>'+d.faqs.filter(f=>(f[2]||'general')===c[0]).length+'</i></button>').join('')+'<button class="jr-newcat" onclick="JR.faqEdit(-1,true)">+ New category</button></div>';
 const banner=pend?'<div class="jr-rev"><div><b>'+(cat==='res'?'Review your reservation answers':'Review your answers')+'</b><span>Emma says these to callers. Fix anything that is wrong, then confirm.</span></div><button class="ts-btn ts-pulse" onclick="JR.faqOk(\''+cat+'\')">Looks good</button></div>':'';
 const rows=list.length?list.map(x=>'<div class="sr"><div class="sr-t"><b>'+esc(x[0][0]||'New question')+'</b><span>'+esc(x[0][1]||'No answer yet')+'</span></div><button class="btn btn-soft sr-b" onclick="JR.faqEdit('+x[1]+')">Edit</button></div>').join(''):'<div class="sr"><div class="sr-t"><span>No answers in this category yet.</span></div></div>';
 return sH('FAQ / Knowledge','Answers the agent can use on calls.')+chips+banner+'<div class="scard sr-c">'+rows+'</div><div style="margin-top:14px"><button class="btn btn-line" onclick="JR.faqEdit(-1)">+ Add an answer</button></div>';}
function faqEdit(i,nc){const f=i>=0?TS.get().d.faqs[i]:['','',S.faqCat||'general'];S.ch={k:'faqe',jr:1,i,vals:{q:f[0],a:f[1],c:nc?'__new':(f[2]||'general'),nc:''}};render();}
function catSel(v){const e=document.getElementById('jr-ncr');if(e)e.style.display=v==='__new'?'flex':'none';}
const NOTICE_={0:'no',30:'30 min',60:'1 hour',120:'2 hours',240:'4 hours',1440:'1 day'};
const resOv=()=>DB.resOv||(DB.resOv={});
function resOf(id){return Object.assign({},TS.get().d.res,resOv()[id]||{});}
const resTxt=r=>r.perDay+' a day · '+r.minP+' to '+r.maxP+' guests · '+r.dur+' min tables · '+r.win+' days ahead · '+(NOTICE_[r.notice]||r.notice+' min')+(r.notice?' notice':' notice needed');
function resPage(){const all=S.outlet==='all',multi=OUTLETS.length>1,id=outletNow(),r=all?TS.get().d.res:resOf(id),own=!all&&multi&&!!resOv()[id];
 const fld=(l,c)=>'<div class="rr-f"><label>'+l+c+'</label></div>';
 const num=(i,v)=>'<input id="rr-'+i+'" class="inp" type="number" min="1" value="'+(v==null?'':v)+'">';
 const sel=(i,o,v)=>'<select id="rr-'+i+'" class="inp">'+o.map(a=>'<option value="'+a[0]+'" '+(String(a[0])===String(v)?'selected':'')+'>'+a[1]+'</option>').join('')+'</select>';
 const chip=(!all&&multi)?'<div class="os-state">'+(own?'<span class="stk part">Own setting</span><span>Different from all outlets. It stays when you change all outlets.</span>':'<span class="stk ok">Same as all outlets</span><span>Saving here makes it this outlet\'s own setting.</span>')+'</div>':'';
 let h=sH('Booking rules',all?'Booking rules for every outlet that has not set its own.':(multi?'How the agent takes table bookings at '+esc(nm(id))+'. Changes here apply to '+esc(nm(id))+' only.':'How the agent takes table bookings.'),all?'all':'')+
 '<div class="scard rr-c">'+chip+'<div class="rr-g">'+
  fld('Max reservations / day',num('perDay',r.perDay))+fld('Advance booking window',sel('win',[[7,'7 days'],[14,'14 days'],[30,'30 days'],[60,'60 days'],[90,'90 days']],r.win))+
  fld('Min party size',num('minP',r.minP))+fld('Max party size',num('maxP',r.maxP))+
  fld('Reservation duration',sel('dur',[[60,'60 min'],[90,'90 min'],[120,'120 min'],[150,'150 min']],r.dur))+fld('Minimum notice',sel('notice',[[0,'No notice'],[30,'30 min'],[60,'1 hour'],[120,'2 hours'],[240,'4 hours'],[1440,'1 day']],r.notice))+
  '</div><div class="os-f"><button class="ts-btn" onclick="JR.saveResPage()">Save</button></div></div>';
 if(all&&multi){const d=TS.get().d.res,diff=(x,k)=>x[k]!==d[k]?' class="rr-d"':'';
  h+='<div class="scard rr-o"><div class="h2">Booking rules by outlet</div><div class="fh">What each outlet follows today. Outlets with their own setting keep it when you save above.</div>'+
   OUTLETS.map(o=>{const x=resOf(o.id),ow=!!resOv()[o.id];return '<div class="rr-row"><div class="rr-n"><b>'+esc(o.short)+'</b>'+(ow?'<span class="stk part">Own setting</span>':'<span class="stk ok">Same as all outlets</span>')+'</div><div class="rr-v"><span'+diff(x,'perDay')+'>'+x.perDay+' a day</span><span'+diff(x,'minP')+'>'+x.minP+' to '+x.maxP+' guests</span><span'+diff(x,'dur')+'>'+x.dur+' min tables</span><span'+diff(x,'win')+'>'+x.win+' days ahead</span><span'+diff(x,'notice')+'>'+(x.notice?(NOTICE_[x.notice]||x.notice+' min')+' notice':'no notice')+'</span></div><div class="rr-a">'+(ow?'<button class="btn btn-line btn-sm" onclick="JR.resReset(\''+o.id+'\')">Use all outlets</button>':'')+'</div></div>';}).join('')+'</div>';}
 return h;}
function resReset(id){delete resOv()[id];toast(nm(id)+' now follows all outlets.');render();}
function saveResPage(){const g=i=>{const e=document.querySelector('#sdlg #rr-'+i)||document.getElementById('rr-'+i);return e?e.value:'';};
 const v={perDay:+g('perDay')||1,win:+g('win'),minP:+g('minP')||1,maxP:+g('maxP')||1,dur:+g('dur'),notice:+g('notice')};
 if(v.minP>v.maxP){toast('Min party size is above the max');return;}
 const one=S.outlet!=='all'&&OUTLETS.length>1;
 if(one)resOv()[S.outlet]=v;else mut((j,x)=>{Object.assign(x.d.res,v);});
 mut((j,x)=>{x.done['res.rules']=true;});
 toast(one?'Saved for '+nm(S.outlet)+' only.':(Object.keys(resOv()).length&&OUTLETS.length>1?'Saved. Outlets with their own setting keep it.':'Booking rules saved.'));render();}
function resEdit(){const r=TS.get().d.res;S.ch={k:'resr',jr:1,vals:Object.assign({},r)};render();}
function dlg(){const c=S.ch,V=c.vals,k=c.k,where=nm(outletNow());
 const f=(l,ctl,n)=>'<div class="ch-f"><div><b>'+l+'</b>'+(n?'<span>'+n+'</span>':'')+'</div>'+ctl+'</div>';
 const num=(id,u,mn,mx)=>'<div class="inp-suf" style="width:132px"><input id="chf-'+id+'" class="inp sm" type="number" min="'+mn+'" max="'+mx+'" value="'+(V[id]==null?'':V[id])+'">'+(u?'<span>'+u+'</span>':'')+'</div>';
 const sel=(id,o)=>'<select id="chf-'+id+'" class="inp sm" style="width:190px">'+o.map(a=>'<option value="'+a[0]+'" '+(String(a[0])===String(V[id])?'selected':'')+'>'+a[1]+'</option>').join('')+'</select>';
 let t,b,foot;
 if(k==='resr'){t='Booking rules';b=f('Max reservations a day',num('perDay','',1,500))+f('Advance booking window',sel('win',[[7,'7 days'],[14,'14 days'],[30,'30 days'],[60,'60 days'],[90,'90 days']]))+f('Min party size',num('minP','guests',1,50))+f('Max party size',num('maxP','guests',1,100))+f('Booking length',sel('dur',[[60,'1 hour'],[90,'1.5 hours'],[120,'2 hours'],[150,'2.5 hours']]))+f('Notice needed',sel('notice',[[0,'No notice'],[30,'30 min'],[60,'1 hour'],[120,'2 hours'],[240,'4 hours'],[1440,'1 day']]));foot='<button class="btn btn-line" onclick="chClose()">Cancel</button><button class="btn btn-dark" onclick="JR.saveRes()">Save and continue</button>';}
 else{t=c.i>=0?'Edit answer':'Add an answer';b=f('Question','<input id="chf-q" class="inp sm" style="width:300px;flex:0 0 300px" value="'+esc(V.q||'')+'">')+f('Answer','<textarea id="chf-a" class="inp" rows="3" style="width:300px;flex:0 0 300px">'+esc(V.a||'')+'</textarea>')+f('Category','<select id="chf-c" class="inp sm" style="width:190px" onchange="JR.catSel(this.value)">'+cats().map(a=>'<option value="'+a[0]+'" '+(a[0]===V.c?'selected':'')+'>'+esc(a[1])+'</option>').join('')+'<option value="__new" '+(V.c==='__new'?'selected':'')+'>+ New category…</option></select>')+'<div class="ch-f" id="jr-ncr" style="display:'+(V.c==='__new'?'flex':'none')+'"><div><b>New category name</b><span>For example Private events or Catering.</span></div><input id="chf-nc" class="inp sm" style="width:220px;flex:0 0 220px" placeholder="Private events"></div>';foot=(c.i>=0?'<button class="btn btn-line" style="margin-right:auto" onclick="JR.faqDel()">Delete</button>':'')+'<button class="btn btn-line" onclick="chClose()">Cancel</button><button class="btn btn-dark" onclick="JR.saveFaq()">Save</button>';}
 return '<div class="ch-bk" onmousedown="if(event.target===this)chClose()"><div class="ch jr" role="dialog" aria-modal="true" aria-label="'+t+'"><div class="ch-h"><div><small>'+(k==='resr'?'Reservations':'FAQ / Knowledge')+' · '+esc(where)+'</small><h3>'+t+'</h3></div><button class="sd-x2" aria-label="Close" onclick="chClose()">✕</button></div><div class="ch-b">'+b+'</div><div class="ch-ft">'+foot+'</div></div></div>';}
const gv_=id=>{const e=document.getElementById('chf-'+id);return e?e.value:'';};
function saveRes(){const v={perDay:+gv_('perDay')||1,win:+gv_('win'),minP:+gv_('minP')||1,maxP:+gv_('maxP')||1,dur:+gv_('dur'),notice:+gv_('notice')};
 if(v.minP>v.maxP){toast('Min party size is above the max');return;}
 mut((j,x)=>{Object.assign(x.d.res,v);x.done['res.rules']=true;});S.ch=null;S.faqCat='res';S.set='faq';render();toast('Booking rules saved. Now review your reservation answers.');}
function saveFaq(){let c=gv_('c')||'general';const q=gv_('q').trim(),a=gv_('a').trim();if(!q||!a){toast('Add a question and an answer');return;}const i=S.ch.i;
 if(c==='__new'){const n=gv_('nc').trim();if(!n){toast('Name the new category');return;}const id=n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'cat'+Date.now();const ex=cats().find(x=>x[0]===id||x[1].toLowerCase()===n.toLowerCase());c=ex?ex[0]:id;if(!ex)mut((j,x)=>{(x.d.fcats||(x.d.fcats=[])).push([id,n]);});}
 mut((j,x)=>{if(i>=0){const f=x.d.faqs[i];f[0]=q;f[1]=a;f[2]=c;}else x.d.faqs.push([q,a,c]);});S.faqCat=c;S.ch=null;render();toast('Saved.');}
function faqDel(){const i=S.ch.i;mut((j,x)=>{x.d.faqs.splice(i,1);});S.ch=null;render();toast('Removed.');}
/* the sidebar: what is left, one card for every journey that was started and not finished */
function ordLeft(){const l=[menuDone(),svcDone(),taxDone(),payDone()];if(hasDel()&&!(H7()&&S.outlet==='all'))l.push(needArea().length===0);else if(H7()&&!H8()&&OUTLETS.some(o=>delOn(o.id)&&!O(o.id).area))l.push(false);return {done:l.filter(Boolean).length,total:l.length};}
function lefts(){const o=[],s=TS.get();
 if(window.TS_ORDER_ONLY){if(TS.sel('ord')&&J().started&&!anyLive()){const x=ordLeft();if(x.done<x.total)o.push({k:'ord',n:'Ordering',done:x.done,total:x.total});}return o;}
 if(DB.mods.res&&TS.sel('res')&&stF().res&&!TS.stat('res').complete){const x=TS.stat('res');o.push({k:'res',n:'Reservations',done:x.done,total:x.total});}
 if(TS.sel('enq')&&stF().enq&&!TS.stat('enq').complete){const x=TS.stat('enq');o.push({k:'enq',n:'Review answers',done:x.done,total:x.total});}
 if(DB.mods.ord&&TS.sel('ord')&&J().started&&!anyLive()){const x=ordLeft();if(x.done<x.total)o.push({k:'ord',n:'Ordering',done:x.done,total:x.total});}
 return o;}
const STEPN={menu:'Add your menu',svc:'Pickup & delivery',tax:'Taxes',pay:'Payments',area:'Delivery area',outlet:'Go live',wait:'Delivery area'};
function resume(k){S.rsOpen=false;
 if(k==='ord'&&H10()){const id=nextStep();
  if(id==='menu'&&S.route==='menu'&&!S.sdlg){const b=document.querySelector('.ma-r .btn')||document.querySelector('.pubbar .btn,.row-h .btn-dark');
   if(b){b.scrollIntoView({block:'center',behavior:'smooth'});b.focus({preventScroll:true});b.classList.add('rs-nudge');setTimeout(()=>b.classList.remove('rs-nudge'),1800);}
   toast(DB.menuState==='none'?'Pick how to add your menu. Google is the quickest.':'Review the draft menu, then publish it.');return;}}
 if(k==='ord')go();else goSvc(k);}
function railSetup(){const L=lefts();if(!L.length)return '';const left=L.reduce((a,x)=>a+x.total-x.done,0),dn=L.reduce((a,x)=>a+x.done,0),tt=L.reduce((a,x)=>a+x.total,0),pct=Math.round(dn/tt*100);
 const ring=H10()?'<span class="rs-ring" style="--p:'+pct+'"><i>'+left+'</i></span>':'<span class="rs-ring" style="--p:'+pct+'"><i>'+left+'</i></span>';
 if(L.length===1){const x=L[0];return '<div class="rs"><button class="rs-card" onclick="JR.resume(\''+x.k+'\')">'+(H10()?'':ring)+'<span class="rs-t"><b>'+x.n+'</b>'+(H10()?progress(x.done,x.total,'steps done'):'')+'<small>'+(x.total-x.done)+' step'+(x.total-x.done>1?'s':'')+' left'+(x.k==='ord'&&H10()&&STEPN[nextStep()]?' · next: '+STEPN[nextStep()]:'')+'</small></span><span class="rs-go">Continue ›</span></button></div>';}
 const pop=S.rsOpen?'<div class="rs-pop">'+L.map(x=>'<button class="rs-row" onclick="JR.resume(\''+x.k+'\')"><span class="rs-t"><b>'+x.n+'</b><small>'+x.done+' of '+x.total+' done</small><i class="rs-bar"><u style="width:'+Math.round(x.done/x.total*100)+'%"></u></i></span><span class="rs-go">›</span></button>').join('')+'</div>':'';
 return '<div class="rs">'+pop+'<button class="rs-card" aria-expanded="'+!!S.rsOpen+'" onclick="S.rsOpen=!S.rsOpen;renderRail()">'+(H10()?'':ring)+'<span class="rs-t"><b>Finish setup</b>'+(H10()?progress(dn,tt,'steps done'):'')+'<small>'+left+' steps left in '+L.length+' services</small></span><span class="rs-go">'+(S.rsOpen?'⌄':'⌃')+'</span></button></div>';}

function menuNote(kind){const o=nm(S.outlet);
 if(H10()&&kind==='import')return '';
 if(kind==='import')return '<div class="jr-scope"><div><b>Import your menu here, then manage it in All outlets</b><span>Import from Google, a POS, your website, a delivery app or a file. After that, adding and editing items happens in All outlets.</span></div></div>';
 return '<div class="jr-scope"><div><b>You are viewing the menu for '+esc(o)+'</b><span>Here you choose what '+esc(o)+' serves. To add, edit or organise items, switch to All outlets.</span></div><button class="ts-btn" onclick="JR.menuAll()">Switch to All outlets</button></div>';}
function menuAdd(){const brand=S.outlet==='all'||OUTLETS.length===1;
 const row=(ic,cls,t,d,b,fn,pill)=>'<div class="ma-r"><span class="ic '+cls+'">'+ic+'</span><div class="ma-t"><b>'+t+(pill?' <span class="pill p-green">'+pill+'</span>':'')+'</b><span>'+d+'</span></div><button class="btn btn-dark" onclick="'+fn+'">'+b+'</button></div>';
 return '<div class="ma"><div><div class="h1-lg">Add your menu</div><p class="desc" style="margin-top:6px;max-width:60ch">'+(brand?'Import it or build it here. Whatever we import lands as a draft you can edit before it goes live.':'Import it here, then manage it in All outlets. It lands as a draft you can edit before it goes live.')+'</p></div>'+
 '<div class="scard ma-c">'+
 row(icoS('store',20),'ic-mint','Google profile','31 items found on the profile you connected.','Import',"S.menu.flow='gbp';render()",'Quickest')+
 (window.TS_ORDER_ONLY?'':row(I.pos,'ic-mint','POS','Toast, Square, Clover and more. Stays in sync.','Connect','openPos()'))+
 row(I.link,'ic-dust','Website','rossapizza.com/menu','Import',"S.menu.flow='web';render()")+
 row(I.bag,'ic-coral','Delivery app','DoorDash, Uber Eats or Grubhub. Drop the store page as a PDF.','Upload',"S.menu.flow='agg';render()")+
 row(I.cam,'ic-cream','Photos or PDF','A picture of your printed menu.','Upload',"S.menu.flow='upload';render()")+
 (brand?row(I.pen,'ic-grey','Start from scratch','Add categories and items yourself.','Start','startScratch()'):'')+
 '</div></div>';}
function menuAll(){S.outlet='all';S.menu.tab='items';render();}
function lensSel(){if(OUTLETS.length<2)return '';const lo=S.menu.lo||'all';
 return '<label class="lens-w"><span>Outlet</span><select class="lens-sel" aria-label="Show items sold at outlet" onchange="S.menu.lo=this.value;S.menu.sel=[];render()"><option value="all">All outlets</option>'+OUTLETS.map(o=>'<option value="'+o.id+'" '+(lo===o.id?'selected':'')+'>'+esc(o.short)+'</option>').join('')+'</select></label>';}
function lens(total){const lo=S.menu.lo||'all';if(OUTLETS.length<2||lo==='all')return '';
 const off=DB.items.filter(i=>soldAt(i).includes(lo)&&i.oos[lo]).length;
 return '<div class="jr-lens"><span>Showing '+total+' of '+DB.items.length+' items sold at <b>'+esc(nm(lo))+'</b>'+(off?' · '+off+' out of stock there':'')+'</span><button class="u-link" onclick="S.menu.lo=\'all\';render()">Show all outlets</button></div>';}
const vis=ids=>ids.filter(x=>OUTLETS.some(o=>o.id===x));
function varPrice(i){const g=i.pg[0];if(!g||!g.p.some(has))return '<td class="c-var" colspan="2"><span class="muted">No price yet</span></td>';
 const multi=i.v.length>1;
 const vc=multi?i.v.map(v=>'<div class="vl" title="'+esc(v.n)+'">'+esc(v.n)+'</div>').join(''):'<div class="vl"><span class="muted">'+esc((i.v[0]||{}).n||'Regular')+'</span></div>';
 const pc=g.p.map(p=>'<div class="vl">'+(has(p)?'$'+(+p).toFixed(2):'<span class="muted">—</span>')+'</div>').join('')+(i.pg.length>1?'<div class="xs muted pgn">'+i.pg.length+' price groups</div>':'');
 return '<td class="c-var">'+vc+'</td><td class="c-prc">'+pc+'</td>';}
function statusCell(i){const lo=S.menu.lo||'all',pill=(c,t)=>'<span class="stk '+c+'">'+t+'</span>',sold=vis(soldAt(i));
 if(lo!=='all'){if(!soldAt(i).includes(lo))return pill('na','Not sold here');return i.oos[lo]?pill('out','Out of stock'):pill('ok','Available');}
 const out=sold.filter(o=>i.oos[o]);if(out.length)return pill('out','Out at '+(out.length===1?esc(nm(out[0])):out.length+' outlets'));
 if(sold.length&&sold.length<OUTLETS.length)return pill('part','At '+sold.length+' of '+OUTLETS.length+' outlets');
 if(!sold.length)return pill('na','Not sold');return pill('ok','Available');}
function menuStatus(pool,ready,draft,F){if(draft)return '';
 const c=f=>pool.filter(f).length,bad=pool.length-ready,pct=pool.length?Math.round(ready/pool.length*100):0;
 const chips=[[c(i=>i.type==='none'),'need veg / non-veg','notype'],[c(i=>!i.desc),'have no description','nodesc'],[c(i=>!soldAt(i).length),'have no price','noprice'],[c(i=>!!i.chk),'need a check','check']].filter(x=>x[0]);
 const main='<div class="mst-main"><div class="mst-pct"><b>'+pct+'%</b><span>ready for phone orders</span></div><div class="mst-bar" role="img" aria-label="'+ready+' of '+pool.length+' items ready"><i style="width:'+pct+'%"></i></div><span class="mst-n">'+ready+' of '+pool.length+' items</span></div>';
 if(!bad)return '<section class="mst" aria-label="Phone readiness">'+main+'<div class="mst-ok">Every item has what the agent needs.</div></section>';
 return '<section class="mst" aria-label="Phone readiness">'+main+'<div class="mst-chips">'+chips.map(x=>'<button class="mst-chip '+(F===x[2]?'on':'')+'" aria-pressed="'+(F===x[2])+'" onclick="S.menu.f=\''+(F===x[2]?'all':x[2])+'\';render()"><b>'+x[0]+'</b> '+x[1]+'</button>').join('')+'</div><button class="btn btn-line btn-sm" onclick="S.menu.f=\'info\';render()">Fix '+bad+'</button></section>';}

/* ───── H6: Ordering settings as numbered steps, each edited in place ───── */
const IC_CK='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
const IC_CH='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const OS_STEPS=()=>{const l=[['menu','Menu'],['svc','Pickup & delivery']];if(hasDel())l.push(['area','Delivery area']);l.push(['tax','Taxes'],['pay','Payments']);return l;};
const osDone=k=>k==='menu'?menuDone():k==='svc'?svcDone():k==='area'?needArea().length===0:k==='tax'?taxDone():payDone();
const osNext=()=>{const l=OS_STEPS().filter(x=>!osDone(x[0]));return l.length?l[0][0]:null;};
const osOpen=()=>{if(S.osOpen!==undefined)return S.osOpen;const l=OS_STEPS().filter(x=>x[0]!=='menu'&&!osDone(x[0]));return l.length?l[0][0]:null;};
const osv=()=>S.osv||(S.osv={});
const osg=(id,d)=>osv()[id]!==undefined?osv()[id]:d;
function osKeep(){document.querySelectorAll('#sdlg [id^=os-]').forEach(e=>{osv()[e.id.slice(3)]=e.value;});}
function osToggle(k){if(k==='menu'){go('menu');return;}S.osOpen=(osOpen()===k)?null:k;S.osv=null;render();}
function osTog(id){osKeep();osv()[id]=osv()[id]==='1'?'0':'1';render();}
function osSet(id,v){osKeep();osv()[id]=v;render();}
function osPickO(id){osKeep();const p=osv().picks||[];osv().picks=p.includes(id)?p.filter(x=>x!==id):p.concat(id);render();}
const isOne=()=>S.outlet!=='all'&&!SO();
const osNote=(k)=>'<div class="os-note"><div><b>This is set up once, for all outlets.</b><span>Go to All outlets to set it up. Every outlet then inherits it.</span></div><button class="ts-btn sm" onclick="JR.osToAll(\''+k+'\')">Go to All outlets</button></div>';
function osToAll(k){if(H7()){S.xfer={k};render();return;}S.outlet='all';S.osOpen=k;S.osv=null;render();}
const osSwDel=on=>'<button class="tog '+(on?'on':'')+'" role="switch" aria-checked="'+on+'" aria-label="del" onclick="JR.osTogDel()"></button>';
function osTogDel(){osKeep();const cur=osg('del',osSvcDef().del?'1':'0')==='1';if(!cur&&!deliveryPayable()){toast('Delivery needs online payments or a cash rule first.');osv().del='1';render();return;}osv().del=cur?'0':'1';render();}
function osToPay(){osKeep();S.set='ord-pay';S.sdlg=true;S.osv=null;render();}
const osSvcDef=()=>{const dd=H8()&&S.outlet==='all'&&jr(TS.get().d).def;if(dd)return {pick:dd.pick!==false,prep:dd.prep||20,del:!!dd.del,mi:dd.mi||3,fee:dd.fee==null?3:dd.fee,min:dd.min==null?15:dd.min};const d=TS.get().d.svc||{},c=ids().filter(svcSet)[0],v=c?DB.svc[c]:null;return {pick:v?!!v.pick:d.pick!==false,prep:v&&v.prep?v.prep:d.prep||20,del:v?!!v.del:!!d.del,mi:v&&v.rad?v.rad.mi:(d.mi||3),fee:v&&v.rad?v.rad.fee:(d.fee==null?3:d.fee),min:v&&v.rad?v.rad.min:(d.min==null?15:d.min)};};
function osField(l,n,c){return '<div class="os-r"><div><b>'+l+'</b>'+(n?'<span>'+n+'</span>':'')+'</div><div class="os-c">'+c+'</div></div>';}
const osSw=(id,on)=>'<button class="tog '+(on?'on':'')+'" role="switch" aria-checked="'+on+'" aria-label="'+id+'" onclick="JR.osTog(\''+id+'\')"></button>';
const osNum=(id,v,u,st,pre)=>'<span class="os-num">'+(pre?'<em>'+pre+'</em>':'')+'<input id="os-'+id+'" type="number" min="0" step="'+(st||1)+'" value="'+osg(id,v)+'" aria-label="'+id+'">'+(u?'<em>'+u+'</em>':'')+'</span>';
function osSvcBody(page,saveLabel,extra){if(!H8()&&isOne()&&!svcDone())return osNote('svc');
 const d=osSvcDef(),pick=osg('pick',d.pick?'1':'0')==='1',del=osg('del',d.del?'1':'0')==='1';
 let h=osField('Pickup','Customers can order for pickup.',osSw('pick',pick))+(pick?osField('Ready in','Callers hear this time once the order is accepted.',osNum('prep',d.prep,'min',5)):'')+
  osField('Delivery','Customers can order for delivery.',H10()?osSwDel(del):osSw('del',del))+(H10()&&del&&!deliveryPayable()?'<div class="os-warn"><div><b>Delivery can\u2019t be paid for yet.</b><span>Connect payments or allow cash first.</span></div><button class="btn btn-line btn-sm" onclick="JR.osToPay()">Go to Payments</button></div>':'');

 if(H10()){/* delivery fee, minimum order and time are set on each delivery zone, in the single outlet view */}
 else if(del&&H10()&&S.outlet==='all'&&OUTLETS.length>1)h+=osDelTable(d);
 else if(del&&H10()&&isOne()&&DB.deliveryMode[S.outlet]==='zones'&&(DB.zones[S.outlet]||[]).length)h+='<p class="os-hint">This outlet delivers by zones. Delivery fee, minimum and time are set for each zone in the delivery area below.</p>';
 else if(del)h+='<div class="os-r '+(H10()&&isOne()?'os-r4':'os-r3')+'"><label>Distance'+osNum('mi',d.mi,'mi',.5)+'</label><label>Delivery fee'+osNum('fee',d.fee,'',.5,'$')+'</label><label>Minimum order'+osNum('min',d.min,'',1,'$')+'</label>'+(H10()&&isOne()?'<label>Delivery time'+osNum('eta',((DB.svc[S.outlet]||{}).rad||{}).eta||35,'min',5)+'</label>':'')+'</div>';
 if(OUTLETS.length>1&&S.outlet==='all'){const sc=osg('scope','all'),pk=osv().picks||[];
  h+='<div class="os-r os-scope"><div><b>Apply to</b></div><div class="os-c"><div class="os-seg"><button class="'+(sc==='all'?'on':'')+'" onclick="JR.osSet(\'scope\',\'all\')">All '+OUTLETS.length+' outlets</button><button class="'+(sc==='pick'?'on':'')+'" onclick="JR.osSet(\'scope\',\'pick\')">Only some</button></div></div></div>'+(sc==='pick'?'<div class="os-chips">'+OUTLETS.map(o=>'<button class="ch-chip '+(pk.includes(o.id)?'on':'')+'" onclick="JR.osPickO(\''+o.id+'\')">'+esc(o.short)+'</button>').join('')+'</div>':'');}
 else if(isOne()&&!page)h+='<p class="os-hint">Changes here apply to <b>'+esc(nm(S.outlet))+'</b> only.</p>';
 return h+(extra||'')+'<div class="os-f"><button class="ts-btn" onclick="JR.osSaveSvc()">'+(saveLabel||'Save')+'</button>'+(page?'':'<button class="ts-link" onclick="JR.osToggle(\'svc\')">Cancel</button>')+'</div>';}
function osSaveSvc(){osKeep();const d=osSvcDef(),g=(id,x)=>osg(id,x),pick=g('pick',d.pick?'1':'0')==='1',del=g('del',d.del?'1':'0')==='1';
 if(!pick&&!del){toast('Turn on pickup or delivery');return;}
 if(H10()&&del&&!deliveryPayable()){toast('Delivery needs online payments or a cash rule first.');return;}
 const t=isOne()||SO()?ids():(osg('scope','all')==='all'?OUTLETS.map(o=>o.id):(osv().picks||[]));if(!t.length){toast('Choose at least one outlet');return;}
 const own=H8()&&isOne()&&OUTLETS.length>1,kept=[];
 if(H8()&&!isOne()){const v=jr(TS.get().d);v.def={pick,del,prep:pick?Math.max(5,+g('prep',d.prep)||20):null,mi:+g('mi',d.mi)||3,fee:+g('fee',d.fee)||0,min:+g('min',d.min)||0};}
 if(H10()&&OUTLETS.length===1){jr(TS.get().d);const v=jr(TS.get().d);v.def={pick,del,prep:pick?Math.max(5,+g('prep',d.prep)||20):null,mi:+g('mi',d.mi)||3,fee:+g('fee',d.fee)||0,min:+g('min',d.min)||0};}
 const prevR={};t.forEach(i=>{prevR[i]=DB.svc[i].rad?Object.assign({},DB.svc[i].rad):null;});
 t.forEach(i=>{const s=DB.svc[i];if(H8()&&!own&&s.own&&s.set){kept.push(i);return;}s.own=own;s.set=true;s.pick=pick;s.prep=pick?Math.max(5,+g('prep',d.prep)||20):null;s.del=del;s.rad=del?{mi:+g('mi',d.mi)||3,fee:+g('fee',d.fee)||0,min:+g('min',d.min)||0}:null;if(del&&!DB.deliveryMode[i])DB.deliveryMode[i]='radius';});
 if(H10())t.forEach(i=>{const s=DB.svc[i];if(!s||!s.set)return;if(!s.del){s.rad=null;return;}s.rad=prevR[i]||{mi:null,fee:null,min:null};if(!prevR[i])DB.deliveryMode[i]='zones';});
 toast(isOne()&&OUTLETS.length>1?'Saved for '+nm(S.outlet)+' only.':kept.length?'Saved. '+kept.map(nm).join(', ')+(kept.length>1?' keep their own settings.':' keeps its own settings.'):'Pickup and delivery saved.');S.osOpen=undefined;S.osv=null;if(H7())afterShared('svc');else render();if(H10()&&isOne()&&del&&!(O(S.outlet)||{}).area)setTimeout(()=>area(S.outlet),250);}
const TAXSUG={n:'Chicago restaurant tax',v:10.25};
function osTaxBody(){const list=isOne()?DB.taxes.filter(t=>t.outs.includes(S.outlet)):(H10()&&OUTLETS.length>1?DB.taxes.filter(t=>t.outs.length!==1):DB.taxes);
 if(!H8()&&isOne()&&!taxDone()&&!list.length)return osNote('tax');
 const row=t=>'<div class="os-r"><div><b>'+esc(t.n)+'</b><span>'+(H10()&&OUTLETS.length>1?(t.outs.length===1?'<span class="stk part">Own tax</span> ':(isOne()?'<span class="stk ok">Same as all outlets</span> ':'')):'')+(t.vt==='%'?t.v+'%':money(t.v))+' · '+esc(t.type)+' · '+(t.outs.length>=OUTLETS.length&&OUTLETS.length>1?'All outlets':t.outs.length>1?t.outs.length+' outlets':OUTLETS.length>1?esc(nm(t.outs[0]||S.outlet)):'This outlet')+'</span></div><div class="os-c"><button class="btn btn-line btn-sm" onclick="'+(H8()&&isOne()&&t.outs.length>1?'JR.osTaxOverride(\''+t.id+'\')':'openTax(\''+t.id+'\')')+'">'+(H8()&&isOne()&&t.outs.length>1?'Change for '+esc(nm(S.outlet))+' only':'Edit')+'</button></div></div>';
 if(!list.length)return '<div class="os-r" style="border:0"><div><b>No tax added yet</b><span>Add the tax you charge. The agent reads the total, including tax, back to callers.</span></div></div><div class="os-f"><button class="ts-btn" onclick="openTax()">+ Add tax</button><button class="ts-link" onclick="JR.osNoTax()">We charge no tax</button></div>';
 return list.map(row).join('')+'<div class="os-f"><button class="ts-btn" onclick="JR.osTaxOk()">Taxes look right</button><button class="btn btn-line" onclick="openTax()">+ Add tax</button></div>'+(isOne()?'<p class="os-hint">A tax you add here applies to <b>'+esc(nm(S.outlet))+'</b> only.</p>':'');}
function osTaxOverride(id){const t=DB.taxes.find(x=>x.id===id);if(!t)return;const c=JSON.parse(JSON.stringify(t));c.id='t'+Date.now();c.outs=[S.outlet];t.outs=t.outs.filter(x=>x!==S.outlet);DB.taxes.push(c);openTax(c.id);}
function osTaxUse(){DB.taxes.push({id:'t'+Date.now(),type:'Tax',n:TAXSUG.n,on:'Item',base:'Subtotal − discount',calc:'Additive',vt:'%',v:TAXSUG.v,ch:'both',delfee:false,outs:OIDS()});DB.taxOk=true;toast('Tax added.');S.osOpen=undefined;S.osv=null;if(H7())afterShared('tax');else render();}
function osNoTax(){DB.taxOk=true;toast('No tax will be added.');S.osOpen=undefined;S.osv=null;if(H7())afterShared('tax');else render();}
function osTaxOk(){DB.taxOk=true;toast('Taxes confirmed.');S.osOpen=undefined;S.osv=null;if(H7())afterShared('tax');else render();}
function osPayBody(){if(!H8()&&isOne()&&!payDone())return osNote('pay');
 const pk=DB.payPick,ov=H8()&&isOne()&&OUTLETS.length>1&&DB.payOv[S.outlet],cur=ov?ov.pick:(pk.call&&pk.store?'both':pk.call?'online':'store'),mode=osg('mode',payDone()?cur:'both'),conn=DB.stripe==='active';
 const seg='<div class="os-seg">'+[['online','Card link by text'],['store','Cash'],['both','Both']].map(x=>'<button class="'+(mode===x[0]?'on':'')+'" onclick="JR.osSet(\'mode\',\''+x[0]+'\')">'+x[1]+'</button>').join('')+'</div>';
 let h=osField('How customers pay','Card payments are sent as a text link after the call.',seg);
 if(mode!=='store')h+=osField('Card payments',conn?'Your Stripe account is connected.':'Connect Stripe to take cards.',conn?'<span class="stk ok">Connected</span>':'<button class="btn btn-line btn-sm" onclick="JR.osConnect()">Connect Stripe</button>');
 if(mode!=='online')h+=osField('Cash limit','Cash is allowed for orders up to this amount.',osNum('cap',(ov?ov.cod.cap:DB.cod.cap)||30,'',1,'$'));
 return h+'<div class="os-f"><button class="ts-btn" onclick="JR.osSavePay()">Save</button><button class="ts-link" onclick="chOpen(\'payx\')">More payment rules</button></div>'+(H8()?'':(isOne()?'<p class="os-hint">Payments are the same for every outlet. Use More payment rules for different cash rules at '+esc(nm(S.outlet))+'.</p>':''));}
function osConnect(){osKeep();DB.stripe='active';toast('Stripe connected (prototype).');render();}
function osSavePay(){osKeep();const pk=DB.payPick,cur=pk.call&&pk.store?'both':pk.call?'online':'store',mode=osg('mode',DB.payOk?cur:'both');
 if(mode!=='store'&&DB.stripe!=='active'){toast('Connect Stripe to take card payments.');return;}
 if(H8()&&isOne()&&OUTLETS.length>1){DB.payOv[S.outlet]={pick:mode,cod:{capOn:mode!=='online',cap:+osg('cap',DB.cod.cap||30)||0,repeatOn:DB.cod.repeatOn,repeatN:DB.cod.repeatN}};DB.payOk=true;toast('Saved for '+nm(S.outlet)+' only.');S.osOpen=undefined;S.osv=null;afterShared('pay');return;}
 DB.payPick={call:mode!=='store',store:mode!=='online'};if(mode!=='online'){DB.cod.cap=+osg('cap',DB.cod.cap||30)||0;DB.cod.capOn=true;}DB.payOk=true;
 toast('Payments saved.');S.osOpen=undefined;S.osv=null;if(H7())afterShared('pay');else render();}
function osAreaBody(){const dl=ids().filter(delOn);
 return '<p class="os-hint" style="margin:0 0 10px">Draw how far each outlet delivers. Callers outside the area are offered pickup.</p><div class="jr-chips">'+dl.map(id=>'<button class="jr-oc '+(O(id).area?'d':'')+'" onclick="JR.area(\''+id+'\')"><b>'+esc(nm(id))+'</b><span>'+(O(id).area?'Drawn. Change':'Draw area')+'</span></button>').join('')+'</div>';}
function osSum(k){
 if(k==='menu'){const f=S.menu&&S.menu.flow==='extracting',ms=DB.menuState;return f?'Importing from '+esc(S.menu.src)+'. We will tell you when it is ready.':ms==='draft'?'Imported. Review it, then publish.':ms==='live'?'Published. One menu for all outlets.':'Import it once. Every outlet shares it.';}
 if(k==='svc'){const set=ids().filter(svcSet);if(!set.length)return 'Choose how customers get their order.';const v=DB.svc[set[0]],same=new Set(set.map(i=>JSON.stringify(DB.svc[i]))).size===1;
  return (v.pick?'Pickup ready in '+v.prep+' min':'Pickup off')+' · '+(v.del?'Delivery within '+v.rad.mi+' mi, '+money(v.rad.fee)+' fee, '+money(v.rad.min)+' minimum':'Delivery off')+(same?'':' · differs by outlet');}
 if(k==='area'){const dl=ids().filter(delOn);return dl.filter(i=>O(i).area).length+' of '+dl.length+' drawn';}
 if(k==='tax'){const l=isOne()?DB.taxes.filter(t=>t.outs.includes(S.outlet)):DB.taxes;return l.length?l.map(t=>esc(t.n)+' '+(t.vt==='%'?t.v+'%':money(t.v))).join(' · '):(taxDone()?'No tax is added to orders.':'Add the tax your restaurant charges.');}
 const pk=DB.payPick;return payDone()?(pk.call&&pk.store?'Card link or cash':pk.call?'Card link by text':'Cash')+(DB.stripe==='active'?' · Stripe connected':''):'Choose how customers pay.';}
function osCard(i,k,title){const d=osDone(k),open=osOpen()===k&&k!=='menu',nxt=osNext()===k;
 const body=open?(k==='svc'?osSvcBody():k==='tax'?osTaxBody():k==='pay'?osPayBody():k==='area'?osAreaBody():''):'';
 const btn=k==='menu'?'<span class="os-act">'+(menuDone()?'Open menu':(S.menu&&S.menu.flow==='extracting')?'See progress':DB.menuState==='draft'?'Review menu':'Add menu')+'</span>':'';
 return '<section class="os'+(open?' open':'')+(d?' done':'')+(nxt&&!d?' next':'')+'"><div class="os-h" role="button" tabindex="0" aria-expanded="'+open+'" onclick="JR.osToggle(\''+k+'\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();JR.osToggle(\''+k+'\')}"><span class="os-n">'+(d?IC_CK:i)+'</span><div class="os-t"><b>'+title+'</b><span>'+osSum(k)+'</span></div>'+(nxt&&!d?'<span class="os-tag">Next</span>':'')+btn+(k==='menu'?'':'<span class="os-ch">'+IC_CH+'</span>')+'</div>'+(open?'<div class="os-b">'+body+'</div>':'')+'</section>';}
function page6(){const one=isOne(),st=OS_STEPS(),done=st.filter(x=>osDone(x[0])).length,nx=osNext(),nxl=nx?(st.find(x=>x[0]===nx)||[])[1]:null;
 const aaOn=one||SO()?!!DB.autoAccept[S.outlet==='all'?OUTLETS[0].id:S.outlet]:DB.aaDefault;
 const optRow=(t,d,btn,on)=>'<div class="sr"><div class="sr-t"><b>'+t+'</b><span>'+d+'</span></div><button class="btn btn-soft sr-b" onclick="'+on+'">'+btn+'</button></div>';
 const A=S.outlet==='all'&&!SO();
 return sH('Ordering',one?'Shared steps are set once in All outlets. Here you see them for '+esc(nm(S.outlet))+'.':(['Two','Three','Four','Five','Six'][st.length-2]||st.length)+' steps to start taking orders. Every outlet inherits them.',one?'':'all')+
  '<div class="os-prog"><div class="os-bars" role="img" aria-label="'+done+' of '+st.length+' steps done">'+st.map(x=>'<i class="'+(osDone(x[0])?'on':'')+'"></i>').join('')+'</div><span><b>'+done+' of '+st.length+' done</b>'+(nxl?' · Next: '+nxl:' · Ready to start taking orders')+'</span></div>'+
  '<div class="os-list">'+st.map((x,i)=>osCard(i+1,x[0],x[1])).join('')+'</div>'+
  '<div class="jr-g">More settings</div><div class="scard sr-c">'+
  optRow('Accepting orders',A?'Choose if orders are accepted automatically at your outlets.':(aaOn?'Orders are accepted automatically.':'You accept each order yourself.'),'Change',"chOpen('accx')")+
  optRow('Pre-orders',A?'Choose if customers can order for later at your outlets.':((DB.pre[S.outlet]||{}).on?'Customers can order for later.':'Pre-orders are off.'),'Change',"chOpen('pre')")+
  (one&&svcSet(S.outlet)?optRow('Large orders and menu link','Hand big orders to your team, and share a link to your menu.','Change',"chOpen('lgx')"):'')+'</div>';}


/* ───── H7: Ordering pages under Settings. Created and changed in All outlets; one outlet can only change it ───── */
const H7=()=>/^[56789]$/.test(window.TS_JOURNEY);
const H8=()=>/^[6789]$/.test(window.TS_JOURNEY);
const H9=()=>window.TS_JOURNEY==='7';
const H10=()=>/^[89]$/.test(window.TS_JOURNEY),H11=()=>window.TS_JOURNEY==='9';
const SHARED=['svc','tax','pay'];
function afterShared(k){const nx=SHARED.find(x=>x!==k&&!osDone(x));S.osv=null;
 if(nx){S.set='ord-'+nx;render();return;}
 S.sdlg=false;S.ch=null;S.route='orders';render();}
function xferGo(){const k=S.xfer&&S.xfer.k;S.xfer=null;if(S.outlet!=='all'){S.origin=S.outlet;S.outlet='all';}
 S.osv=null;if(k==='area'||!k){render();return;}S.set='ord-'+k;S.sdlg=true;S.ch=null;S.nav=false;render();}
function xferNo(){S.xfer=null;render();}
function renderXfer(){let el=document.getElementById('jrxfer');if(!S.xfer){if(el)el.remove();return;}
 if(!el){el=document.createElement('div');el.id='jrxfer';el.style.cssText='position:relative;z-index:160';document.body.appendChild(el);}
 const row=(t,d)=>'<li class="'+(d?'d':'')+'"><i>'+(d?IC_CK:'')+'</i>'+t+'</li>';
 const h='<div class="ch-bk" onmousedown="if(event.target===this)JR.xferNo()"><div class="ch jr" role="dialog" aria-modal="true" aria-label="Set up for all outlets"><div class="ch-h"><div><h3>Ordering is set up once, for all outlets</h3></div><button class="sd-x2" aria-label="Close" onclick="JR.xferNo()">✕</button></div><div class="ch-b"><p class="xf-p">These are shared by every outlet, so you set them in <b>All outlets</b>. Then each outlet only needs its delivery area.</p><ul class="xf-l">'+row('Menu',menuDone())+row('Pickup & delivery',svcDone())+row('Taxes',taxDone())+row('Payments',payDone())+'</ul></div><div class="ch-ft"><button class="btn btn-line" onclick="JR.xferNo()">Not now</button><button class="btn btn-dark" onclick="JR.xferGo()">Continue to All outlets</button></div></div></div>';
 if(el.dataset.h!==h){el.innerHTML=h;el.dataset.h=h;}}
function navBadge(k){if(!H7())return null;const tag='<span class="b">Set up</span>';
 if(k==='ord-svc')return svcDone()?' ':tag;if(k==='ord-tax')return taxDone()?' ':tag;if(k==='ord-pay')return payDone()?' ':tag;if(k==='ord')return ' ';return null;}
const diffSvc=()=>{if(OUTLETS.length<2||!svcSet(S.outlet))return false;const m={};OUTLETS.filter(o=>svcSet(o.id)).forEach(o=>{m[sig(o.id)]=(m[sig(o.id)]||0)+1;});const top=Object.keys(m).sort((a,b)=>m[b]-m[a])[0];return sig(S.outlet)!==top;};
function svcPage(){const all=S.outlet==='all';
 const head=sH('Pickup & delivery',all?'How customers get their order. Set once; every outlet inherits it.':'How customers get their order at '+esc(nm(S.outlet))+'.',all?'all':'');
 if(!all&&!svcDone())return head+'<div class="scard">'+osNote('svc')+'</div>';
 const nx=SHARED.find(x=>x!=='svc'&&!osDone(x));
 let h=head+'<div class="scard os-form">'+(!all?'<div class="os-state">'+(diffSvc()?'<span class="stk part">Different from all outlets</span><span>Changes here apply to '+esc(nm(S.outlet))+' only.</span>':'<span class="stk ok">Same as all outlets</span><span>Changes here apply to '+esc(nm(S.outlet))+' only.</span>')+'</div>':'')+osSvcBody(true,nx?'Save and continue':'Save')+'</div>';
 if(!all&&delOn(S.outlet))h+='<div class="scard" id="os-area"><div class="os-r" style="border:0;padding:0"><div><b>Delivery area</b><span>'+(O(S.outlet).area?'Drawn. Callers outside it are offered pickup.':'Draw how far '+esc(nm(S.outlet))+' delivers. Callers outside it are offered pickup.')+'</span></div><div class="os-c">'+(O(S.outlet).area?'<span class="stk ok">Drawn</span>':'<span class="stk na">To do</span>')+'<button class="'+(O(S.outlet).area?'btn btn-line':'ts-btn')+'" onclick="JR.area(\''+S.outlet+'\')">'+(O(S.outlet).area?'Change area':'Draw area')+'</button></div></div></div>';
 return h;}
function taxPage(){const all=S.outlet==='all';
 const head=sH('Taxes',all?'What is added to an order. Set once; every outlet inherits it.':'What is added to an order at '+esc(nm(S.outlet))+'.',all?'all':'');
 if(!all){const list=DB.taxes.filter(t=>t.outs.includes(S.outlet));
  if(!taxDone()&&!list.length)return head+'<div class="scard">'+osNote('tax')+'</div>';
  return head+'<div class="scard">'+(list.length?list.map(t=>'<div class="os-r"><div><b>'+esc(t.n)+'</b><span>'+(t.vt==='%'?t.v+'%':money(t.v))+' · '+esc(t.type)+'</span></div></div>').join(''):'<div class="os-r"><div><b>No tax is added</b></div></div>')+'<div class="os-hint">Taxes are created and changed in All outlets.</div><div class="os-f"><button class="btn btn-line" onclick="JR.xferOpen(\'tax\')">Manage in All outlets</button></div></div>';}
 return head+'<div class="scard">'+osTaxBody()+'</div>';}
function payPage(){const all=S.outlet==='all';
 const head=sH('Payments',all?'How customers pay. Set once; every outlet inherits it.':'How customers pay at '+esc(nm(S.outlet))+'.',all?'all':'');
 if(!all){if(!payDone())return head+'<div class="scard">'+osNote('pay')+'</div>';
  const pk=DB.payPick;return head+'<div class="scard">'+osField('How customers pay','Set in All outlets.','<b>'+(pk.call&&pk.store?'Card link or cash':pk.call?'Card link by text':'Cash')+'</b>')+osField('Stripe',DB.stripe==='active'?'Your Stripe account is connected.':'Not connected.',DB.stripe==='active'?'<span class="stk ok">Connected</span>':'<span class="stk na">Not connected</span>')+'<div class="os-f"><button class="btn btn-line" onclick="chOpen(\'payx\')">Change for '+esc(nm(S.outlet))+' only</button></div></div>';}
 return head+'<div class="scard">'+osPayBody()+'</div>';}
function morePage(){const A=S.outlet==='all';
 const aaOn=A?DB.aaDefault:!!DB.autoAccept[S.outlet];
 const optRow=(t,d,btn,on)=>'<div class="sr"><div class="sr-t"><b>'+t+'</b><span>'+d+'</span></div><button class="btn btn-soft sr-b" onclick="'+on+'">'+btn+'</button></div>';
 return sH('Advanced settings','Accepting orders, pre-orders and large orders.',A?'all':'')+'<div class="scard sr-c">'+
  optRow('Accepting orders',A?'Choose if orders are accepted automatically at your outlets.':(aaOn?'Orders are accepted automatically.':'You accept each order yourself.'),'Change',"chOpen('accx')")+
  optRow('Pre-orders',A?'Choose if customers can order for later at your outlets.':((DB.pre[S.outlet]||{}).on?'Customers can order for later.':'Pre-orders are off.'),'Change',"chOpen('pre')")+
  (!A&&svcSet(S.outlet)?optRow('Large orders and menu link','Hand big orders to your team, and share a link to your menu.','Change',"chOpen('lgx')"):'')+'</div>';}
function xferOpen(k){S.xfer={k};render();}


/* ───── H8: created and changed from one outlet; All outlets sets the default; one outlet overrides ───── */
function osResetSvc(id){const v=jr(TS.get().d).def;if(!v){toast('Set it in All outlets first.');return;}const s=DB.svc[id];s.own=false;s.set=true;s.pick=v.pick;s.prep=v.prep;s.del=v.del;s.rad=v.del?{mi:v.mi,fee:v.fee,min:v.min}:null;toast(nm(id)+' now follows all outlets.');render();}
function areaInner(id){const m=DB.deliveryMode[id],z=DB.zones[id]||[],r=(DB.svc[id]||{}).rad||{};return (m==='zones'?z.map(q=>zoneLine(q.c,q.n,zoneMi(q),q.fee,q.min,q.eta)).join(''):zoneLine('#6dd5d5','Within '+(r.mi||'—')+' mi',null,r.fee||0,r.min||0,r.eta));}
function areaDetail(id){return '<div class="scard zd">'+areaInner(id)+'</div>';}
function areaBlock(id,show){if(show===false||(show===undefined&&!delOn(id)&&!(DB.svc[id]||{}).del))return '';const saved=svcSet(id),drawn=!!O(id).area,src=OUTLETS.filter(x=>x.id!==id&&O(x.id).area&&delOn(x.id));
 const act=!saved?'<span class="stk na">Save first</span>':drawn?'<span class="stk ok">Drawn</span><button class="btn btn-line" onclick="JR.area(\''+id+'\')">Change area</button>':'<span class="stk na">To do</span><button class="ts-btn" onclick="JR.area(\''+id+'\')">Draw area</button>';
 return '<div class="ab"><div class="ab-h"><div><b>Delivery area</b><span>'+(saved?(drawn?'Callers outside it are offered pickup.':'Draw how far '+esc(nm(id))+' delivers. Callers outside it are offered pickup.'):'Save the settings above, then draw the area on the map.')+'</span></div><div class="os-c">'+act+'</div></div>'+(saved&&!drawn&&src.length?'<div class="ab-c"><span>Same area as another outlet?</span>'+src.map(x=>'<button class="btn btn-line btn-sm" onclick="JR.copyArea(\''+x.id+'\',\''+id+'\')">Copy from '+esc(x.short)+'</button>').join('')+'</div>':'')+(drawn?'<div class="zd zsum">'+areaInner(id)+'</div>':'')+'</div>';}
function copyArea(from,to){DB.deliveryMode[to]=DB.deliveryMode[from];DB.zones[to]=JSON.parse(JSON.stringify(DB.zones[from]||[]));if(DB.svc[from]&&DB.svc[from].rad&&DB.svc[to])DB.svc[to].rad=Object.assign({},DB.svc[to].rad||{},DB.svc[from].rad);mut(j=>{ensure(j,to).area=true;});toast('Delivery area copied from '+nm(from)+'. Change it any time.');render();}
function areaList(){const rows=OUTLETS.filter(o=>(DB.svc[o.id]||{}).del).map(o=>{const d=!!O(o.id).area,s=svcSet(o.id);return '<div class="al-r"><b>'+esc(o.short)+'</b><span class="al-s">'+(DB.deliveryMode[o.id]==='zones'?zoneSum(o.id):d?'Drawn':'')+'</span>'+(s?(d?'<span class="stk ok">Drawn</span>':'<span class="stk na">To do</span>'):'<span class="stk na">Not set up</span>')+(s?'<button class="btn btn-line btn-sm" onclick="JR.areaGo(\''+o.id+'\')">'+(d?'Change area':'Draw area')+'</button>':'<span></span>')+'</div>';}).join('');
 return rows?'<div class="scard"><div class="ab-h" style="border:0;padding:0 0 4px"><div><b>Delivery area by outlet</b><span>Each outlet draws its own area on the map. Open an outlet to draw it, or copy from another outlet there.</span></div></div>'+rows+'</div>':'';}
function areaGo(id){S.outlet=id;area(id);}
function svcPage10(){const all=S.outlet==='all',multi=OUTLETS.length>1,id=S.outlet,own=!all&&multi&&DB.svc[id]&&DB.svc[id].own,hasDef=!!jr(TS.get().d).def,waiting=LOCKED.length;
 const head=sH('Pickup & delivery',all?'Set once for the whole brand. Every outlet uses it unless it has its own.':(multi?'How customers get their order at '+esc(nm(id))+'.':'How customers get their order.'),all?'all':'');
 let inh='';
 if(all&&multi)inh='<div class="inh"><b>Shared by all '+OUTLETS.length+' outlets.</b><span>New outlets copy these settings'+(waiting?', and the '+waiting+' not set up yet will start with them':'')+'. An outlet can override them from its own view.</span></div>';
 else if(!all&&multi&&svcSet(id))inh='<div class="inh">'+(own?'<span class="stk part">Own setting</span><span>Different from all outlets. It stays when you change all outlets.</span>':'<span class="stk ok">Same as all outlets</span><span>Saving here makes it this outlet\'s own setting.</span>')+'</div>';
 else if(!multi)inh='<div class="inh"><b>Set once.</b><span>Other outlets copy these settings when you set them up'+(waiting?' ('+waiting+' waiting)':'')+', and you can change them for any outlet later.</span></div>';
 const nx=SHARED.find(x=>x!=='svc'&&!osDone(x));
 let h=head+inh+'<div class="scard os-form">'+osSvcBody(true,nx?'Save and continue':'Save',all?'':areaBlock(id,osg('del',osSvcDef().del?'1':'0')==='1'))+'</div>';
 if(all&&multi){const ow=OUTLETS.filter(o=>DB.svc[o.id]&&DB.svc[o.id].own&&DB.svc[o.id].set);
  if(ow.length)h+='<div class="scard"><div class="os-r" style="border:0;padding:0 0 6px"><div><b>Outlets with their own settings</b><span>They keep these when you save above.</span></div></div>'+ow.map(o=>{const v=DB.svc[o.id];return '<div class="os-r"><div><b>'+esc(o.short)+'</b><span>'+(v.pick?'Pickup ready in '+v.prep+' min':'Pickup off')+' · '+(v.del?'Delivery on':'Delivery off')+'</span></div><div class="os-c"><button class="btn btn-line btn-sm" onclick="JR.osResetSvc(\''+o.id+'\')">Use all outlets</button></div></div>';}).join('')+'</div>';}
 return h;}
function svcPage8(){const all=S.outlet==='all',multi=OUTLETS.length>1,own=!all&&multi&&DB.svc[S.outlet]&&DB.svc[S.outlet].own,hasDef=!!jr(TS.get().d).def;
 const head=sH('Pickup & delivery',all?'How customers get their order. Applies to every outlet that has not set its own.':(multi?'How customers get their order at '+esc(nm(S.outlet))+'. Changes here apply to '+esc(nm(S.outlet))+' only.':'How customers get their order.'),all?'all':'');
 const nx=SHARED.find(x=>x!=='svc'&&!osDone(x));
 const chip=(!all&&multi&&svcSet(S.outlet))?'<div class="os-state">'+(own?'<span class="stk part">Own setting</span><span>Different from all outlets. It stays when you change all outlets.</span>':hasDef?'<span class="stk ok">Same as all outlets</span><span>Saving here makes it this outlet\'s own setting.</span>':'')+'</div>':'';
 let h=head+'<div class="scard os-form">'+chip+osSvcBody(true,nx?'Save and continue':'Save')+'</div>';
 if(all&&multi){const ow=OUTLETS.filter(o=>DB.svc[o.id]&&DB.svc[o.id].own&&DB.svc[o.id].set);
  if(ow.length)h+='<div class="scard"><div class="os-r" style="border:0;padding:0 0 6px"><div><b>Outlets with their own settings</b><span>They keep these when you save above.</span></div></div>'+ow.map(o=>{const v=DB.svc[o.id];return '<div class="os-r"><div><b>'+esc(o.short)+'</b><span>'+(v.pick?'Pickup ready in '+v.prep+' min':'Pickup off')+' · '+(v.del?'Delivery on':'Delivery off')+'</span></div><div class="os-c"><button class="btn btn-line btn-sm" onclick="JR.osResetSvc(\''+o.id+'\')">Use all outlets</button></div></div>';}).join('')+'</div>';}
 if(!all&&delOn(S.outlet))h+='<div class="scard" id="os-area"><div class="os-r" style="border:0;padding:0"><div><b>Delivery area</b><span>'+(O(S.outlet).area?'Drawn. Callers outside it are offered pickup.':'Draw how far '+esc(nm(S.outlet))+' delivers. Callers outside it are offered pickup.')+'</span></div><div class="os-c">'+(O(S.outlet).area?'<span class="stk ok">Drawn</span>':'<span class="stk na">To do</span>')+'<button class="'+(O(S.outlet).area?'btn btn-line':'ts-btn')+'" onclick="JR.area(\''+S.outlet+'\')">'+(O(S.outlet).area?'Change area':'Draw area')+'</button></div></div></div>';
 if(H10()&&!all&&delOn(S.outlet)&&O(S.outlet).area)h+=areaDetail(S.outlet);
 return h;}
function osTaxReset(id){const own=DB.taxes.filter(t=>t.outs.length===1&&t.outs[0]===id);DB.taxes=DB.taxes.filter(t=>!own.includes(t));DB.taxes.forEach(t=>{if(t.outs.length>1&&!t.outs.includes(id))t.outs.push(id);});toast(nm(id)+' now follows all outlets.');render();}
function taxPage10(){const all=S.outlet==='all',multi=OUTLETS.length>1,id=S.outlet,waiting=LOCKED.length;
 const head=sH('Taxes',all?'Set once for the whole brand. Every outlet uses them unless it has its own.':(multi?'What is added to an order at '+esc(nm(id))+'.':'What is added to an order.'),all?'all':'');
 let inh='';
 if(all&&multi)inh='<div class="inh"><b>Shared by all '+OUTLETS.length+' outlets.</b><span>New outlets copy these taxes'+(waiting?', and the '+waiting+' not set up yet will start with them':'')+'. An outlet can have its own from its view.</span></div>';
 else if(!all&&multi)inh='<div class="inh"><span>Taxes you add here apply to <b style="margin:0">'+esc(nm(id))+'</b> only. The shared taxes below follow all outlets.</span></div>';
 else if(!multi)inh='<div class="inh"><b>Set once.</b><span>Other outlets copy these taxes when you set them up'+(waiting?' ('+waiting+' waiting)':'')+', and you can change them for any outlet later.</span></div>';
 let h=head+inh+'<div class="scard os-form">'+osTaxBody10()+'</div>';
 if(all&&multi){const ow=OUTLETS.filter(o=>DB.taxes.some(t=>t.outs.length===1&&t.outs[0]===o.id));
  if(ow.length)h+='<div class="scard"><div class="os-r" style="border:0;padding:0 0 6px"><div><b>Outlets with their own taxes</b><span>They keep these when you change the shared taxes.</span></div></div>'+ow.map(o=>{const own=DB.taxes.filter(t=>t.outs.length===1&&t.outs[0]===o.id);return '<div class="os-r"><div><b>'+esc(o.short)+'</b><span>'+own.map(t=>esc(t.n)+' '+(t.vt==='%'?t.v+'%':money(t.v))).join(' · ')+'</span></div><div class="os-c"><button class="btn btn-line btn-sm" onclick="JR.osTaxReset(\''+o.id+'\')">Use all outlets</button></div></div>';}).join('')+'</div>';}
 return h;}
function taxPage8(){const all=S.outlet==='all',multi=OUTLETS.length>1;
 return sH('Taxes',all?'What is added to an order. Applies to the outlets you choose.':(multi?'What is added to an order at '+esc(nm(S.outlet))+'.':'What is added to an order.'),all?'all':'')+'<div class="scard">'+osTaxBody()+'</div>';}
function osResetPay(id){delete DB.payOv[id];toast(nm(id)+' now follows all outlets.');render();}
function payPage8(){const all=S.outlet==='all',multi=OUTLETS.length>1;
 const ow=all&&multi?OUTLETS.filter(o=>DB.payOv[o.id]):[];
 const list=ow.length?'<div class="scard"><div class="os-r" style="border:0;padding:0 0 6px"><div><b>Outlets with their own payment settings</b><span>They keep these when you save above.</span></div></div>'+ow.map(o=>{const v=DB.payOv[o.id];return '<div class="os-r"><div><b>'+esc(o.short)+'</b><span>'+(v.pick==='both'?'Card link or cash':v.pick==='online'?'Card link by text':'Cash')+(v.cod&&v.cod.capOn?' · cash up to '+money(v.cod.cap):'')+'</span></div><div class="os-c"><button class="btn btn-line btn-sm" onclick="JR.osResetPay(\''+o.id+'\')">Use all outlets</button></div></div>';}).join('')+'</div>':'';
 return sH('Payments',all?'How customers pay. Applies to every outlet that has not set its own.':(multi?'How customers pay at '+esc(nm(S.outlet))+'. Changes here apply to '+esc(nm(S.outlet))+' only.':'How customers pay.'),all?'all':'')+'<div class="scard">'+osPayBody()+'</div>'+list;}


/* ───── H10: all brand outlets are added locked; delivery numbers live on each outlet; import checks; menu list and grid ───── */
const IC_LK='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const LOCKED_SEED=[{id:'wp',name:'ROSSA Wicker Park',short:'Wicker Park',region:'Chicago'},{id:'nv',name:'ROSSA Naperville',short:'Naperville',region:'Suburbs'},{id:'ev',name:'Rossa Trattoria South Congress',short:'South Congress',region:'Austin'},{id:'op',name:'Rossa Pizza & Pasta Park Slope',short:'Park Slope',region:'Brooklyn'}];
let LOCKED=[];

/* ───── Outlets: locked until billing, invites, copy-or-import menu; shared progress and setup panel ───── */
function progress(done,total,label){const p=total?Math.round(done/total*100):0;return '<div class="prg" role="progressbar" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+done+'" aria-label="'+esc(label||'Setup progress')+'"><span class="prg-t"><b>'+done+' of '+total+'</b> '+esc(label||'steps done')+'</span><span class="prg-b"><i style="width:'+p+'%"></i></span></div>';}
function billingOn(){DB.billing=true;S.bill=false;toast('Billing is on. Your outlets are unlocked.');render();}
function outletStatus(o){if(OUTLETS.some(x=>x.id===o.id))return O(o.id).live?['ok','Taking orders']:['part','Setup in progress'];const inv=(DB.invites||{})[o.id];return inv?['part','Manager invited']:['na','Locked'];}
function inviteSend(id){const e=document.getElementById('inv-'+id);const v=e?e.value.trim():'';if(!/^\S+@\S+\.\S+$/.test(v)){toast('Enter the manager’s email.');return;}(DB.invites=DB.invites||{})[id]={email:v};toast('Invite sent to '+v+'.');render();}
function outletsOpen(){S.outlets=true;render();}
function outletsClose(){S.outlets=false;render();}
function renderOutlets(){let el=document.getElementById('jroutlets');if(!S.outlets){if(el)el.remove();return;}
 if(!el){el=document.createElement('div');el.id='jroutlets';el.style.cssText='position:relative;z-index:160';document.body.appendChild(el);}
 const all=OUTLETS.map(o=>({id:o.id,name:o.name,short:o.short,on:true})).concat(LOCKED.map(l=>({id:l.id,name:l.name,short:l.short,on:false}))),done=OUTLETS.filter(o=>O(o.id).live).length;
 const rows=all.map(o=>{const st=outletStatus(o),inv=(DB.invites||{})[o.id];return '<div class="ot-r"><div class="ot-n"><b>'+esc(o.short||o.name)+'</b><span class="stk '+st[0]+'">'+st[1]+'</span></div><div class="ot-m">'+(o.on?'<span class="muted">Owner</span>':inv?'<span>'+esc(inv.email)+'</span><button class="ts-link" onclick="JR.inviteSend(\''+o.id+'\')">Resend</button>':'<input id="inv-'+o.id+'" class="inp sm" type="email" placeholder="manager@email.com" aria-label="Manager email for '+esc(o.short||o.name)+'"><button class="btn btn-line btn-sm" onclick="JR.inviteSend(\''+o.id+'\')">Invite manager</button>')+'</div></div>';}).join('');
 const h='<div class="ch-bk" onmousedown="if(event.target===this)JR.outletsClose()"><div class="ch jr ot" role="dialog" aria-modal="true" aria-label="Outlets"><div class="ch-h"><div><h3>Outlets</h3></div><button class="sd-x2" aria-label="Close" onclick="JR.outletsClose()">✕</button></div><div class="ch-b">'+progress(done,all.length,'outlets set up')+(DB.billing?'':'<div class="os-warn"><div><b>Billing is off.</b><span>Your other outlets stay locked until you turn billing on.</span></div><button class="ts-btn sm" onclick="JR.billingOn()">Turn on billing</button></div>')+'<p class="xf-p">Set up each outlet yourself, or invite its manager to do it. Managers only see their own outlet.</p><div class="ot-l">'+rows+'</div></div><div class="ch-ft"><button class="btn btn-line" onclick="JR.outletsClose()">Close</button></div></div></div>';
 if(el.dataset.h!==h){el.innerHTML=h;el.dataset.h=h;}}
function lockedList(){if(!LOCKED.length)return '';return '<div class="odd-reg">Added, not set up yet</div>'+(DB.billing?'':'<div class="odl-note">Locked until billing is on. <button class="ts-link" onclick="event.stopPropagation();JR.billingOn()">Turn on billing</button></div>')+LOCKED.map(l=>'<div class="odi odi-lock"><span class="lk">'+IC_LK+'</span><span class="odl-n">'+esc(l.short||l.name)+'</span>'+(((DB.invites||{})[l.id])?'<span class="stk part">Invited</span>':'')+'<button class="odl-b" '+(DB.billing?'':'disabled title="Turn on billing to set up this outlet"')+' onclick="event.stopPropagation();JR.unlockAsk(\''+l.id+'\')">Set up</button></div>').join('')+'<button class="odl-m" onclick="event.stopPropagation();S.dd=false;JR.outletsOpen()">Manage outlets and managers</button>';}
function unlockAsk(id){if(!DB.billing){S.dd=false;S.outlets=true;render();return;}S.dd=false;S.unlock={id:id,menu:'use'};render();}
function unlockMenu(v){S.unlock.menu=v;render();}
function unlockGo(){const id=S.unlock&&S.unlock.id,l=LOCKED.find(x=>x.id===id),nm_=S.unlock&&S.unlock.menu;S.unlock=null;if(!l){render();return;}LOCKED=LOCKED.filter(x=>x.id!==id);makeOutlet(l.name,l.short,id);if(nm_==='new'){S.route='menu';toast('Import a new menu for '+l.short+'. The brand menu stays until it is published.');render();}}
function renderUnlock(){let el=document.getElementById('jrunlock');if(!S.unlock){if(el)el.remove();return;}
 const l=LOCKED.find(x=>x.id===S.unlock.id);if(!l){S.unlock=null;return;}
 if(!el){el=document.createElement('div');el.id='jrunlock';el.style.cssText='position:relative;z-index:160';document.body.appendChild(el);}
 const mu=S.unlock.menu||'use',pv=DB.items.slice(0,6).map(i=>'<span>'+esc(i.n)+'</span>').join('');
 const h='<div class="ch-bk" onmousedown="if(event.target===this)JR.unlockNo()"><div class="ch jr ul" role="dialog" aria-modal="true" aria-label="Set up '+esc(l.name)+'"><div class="ch-h"><div><h3>Set up '+esc(l.name)+'</h3></div><button class="sd-x2" aria-label="Close" onclick="JR.unlockNo()">✕</button></div><div class="ch-b">'+
  '<div class="ul-s"><b>1 Connect the agent</b><p>Emma, your agent, will answer calls here. <span class="stk ok">Connected</span></p></div>'+
  '<div class="ul-s"><b>2 Menu</b><label class="ul-o '+(mu==='use'?'on':'')+'"><input type="radio" name="um" '+(mu==='use'?'checked':'')+' onchange="JR.unlockMenu(\'use\')"><span><b>Use the brand menu</b><i>'+DB.items.length+' items in '+DB.cats.length+' categories. You can change what this outlet sells afterwards.</i></span></label>'+(mu==='use'?'<div class="ul-pv">'+pv+'<span>and more</span></div>':'')+'<label class="ul-o '+(mu==='new'?'on':'')+'"><input type="radio" name="um" '+(mu==='new'?'checked':'')+' onchange="JR.unlockMenu(\'new\')"><span><b>Import a new menu</b><i>For an outlet with a different menu.</i></span></label></div>'+
  '<div class="ul-cp"><div><b>Copied from the brand</b><ul><li>Menu items, categories and choices</li><li>Pickup and delivery settings</li><li>Taxes and payment rules</li></ul></div><div><b>Stays per outlet</b><ul><li>Availability and out of stock</li><li>Delivery area</li><li>Opening hours</li><li class="ul-ph">Prices per outlet: to be decided</li></ul></div></div></div>'+
  '<div class="ch-ft"><button class="btn btn-line" onclick="JR.unlockNo()">Keep locked</button><button class="btn btn-dark" onclick="JR.unlockGo()">Set up outlet</button></div></div></div>';
 if(el.dataset.h!==h){el.innerHTML=h;el.dataset.h=h;}}
function whatNext(){return '<div class="wn"><div><b>What next</b><span>Ordering is set up. A few things worth doing now.</span></div><ul><li><button onclick="toast(\'Call your Tringg number to hear Emma take an order.\')">Place a test call</button></li><li><button onclick="S.route=\'menu\';render()">Check the menu once more</button></li><li><button onclick="JR.outletsOpen()">Set up your other outlets</button></li></ul></div>';}
function setupPanel(o){const n=o.steps.filter(s=>s[0]==='done').length,t=o.steps.length;
 return withArt('<section class="osp" aria-label="Ordering setup"><div class="osp-h"><div><h1 class="osp-t">'+o.h.replace(/\*/g,'')+'</h1><p>'+o.sub+'</p></div><div class="osp-a">'+o.cta+'</div></div>'+progress(n,t,'steps done')+
  '<ol class="osp-l">'+o.steps.map((x,i)=>'<li class="'+x[0]+'"><button onclick="JR.go(\''+x[2]+'\')"><span class="osp-n">'+(x[0]==='done'?IC_CK:i+1)+'</span><span class="osp-b">'+x[1].replace(/ · .*$/,'')+'</span><span class="osp-s">'+(x[0]==='done'?'Done':x[0]==='on'?'Next':'To do')+'</span></button></li>').join('')+'</ol>'+(n===t?whatNext():'')+'</section>','ord');}
function withArt(inner,kind){return '<div class="art-row"><div class="art-main">'+inner+'</div>'+(window.TS&&TS.dhArt?TS.dhArt(kind):'')+'</div>';}
function lockedChip(){return '';if(!LOCKED.length||S.dd)return '';return '<button class="lk-chip" onclick="S.dd=true;renderRail()">'+IC_LK+'<span><b>'+LOCKED.length+' more outlets found</b><small>Locked. Set up the ones you want.</small></span></button>';}
function unlockNo(){S.unlock=null;render();}
/* delivery distance, fee and minimum belong to each outlet */
function zoneSum(id){const z=DB.zones[id]||[];if(!z.length)return '';const f=z.map(q=>q.fee),m=z.map(q=>q.min),rg=a=>Math.min(...a)===Math.max(...a)?money(a[0]):money(Math.min(...a))+' to '+money(Math.max(...a));return z.length+' zone'+(z.length>1?'s':'')+' · fee '+rg(f)+' · minimum '+rg(m);}
function osDelTable(d){const rows=OUTLETS.map(o=>{const v=DB.svc[o.id]||{},r=v.rad||{};if(DB.deliveryMode[o.id]==='zones'&&(DB.zones[o.id]||[]).length)return '<div class="os-dr"><span class="os-dn">'+esc(o.short)+'</span><span class="os-zs">'+zoneSum(o.id)+' <em>Set per zone in the outlet</em></span></div>';return '<div class="os-dr"><span class="os-dn">'+esc(o.short)+'</span>'+osNum('mi-'+o.id,r.mi||d.mi,'mi',.5)+osNum('fee-'+o.id,r.fee==null?d.fee:r.fee,'',.5,'$')+osNum('min-'+o.id,r.min==null?d.min:r.min,'',1,'$')+'</div>';}).join('');
 return '<div class="os-dt"><div class="os-dh"><span>Outlet</span><span>Distance</span><span>Delivery fee</span><span>Minimum order</span></div>'+rows+'</div><p class="os-hint">Distance, fee and minimum order are set for each outlet. Delivery areas are listed below.</p>';}
/* what we check when a menu is imported */
const CRIT={
 pos:{n:'POS',who:'Toast, Square, Clover and other POS systems',list:[
  ['P1','Every variation has its POS id, because orders are injected by that id','block'],['P2','Items with no visible size still keep their default variation id','block'],
  ['P3','Only fixed prices. Variable or open prices are skipped and listed','block'],['P4','Prices convert correctly for the currency (cents to dollars; zero-decimal currencies are held for review)','block'],
  ['P5','Archived items are not imported. Deleted or missing items are only deactivated after every page has been read','warn'],['P6','All pages are read with no gaps or duplicates. A failed sync keeps the last good menu','block'],
  ['P7','Categories come from the item’s category list. An item in two categories appears in both with one SKU','warn'],['P8','Modifier groups keep min and max. Shared groups are created once and linked to each item','warn'],
  ['P9','Outlet prices and availability follow the POS. Where none are given, every outlet gets the default','warn'],['P10','Out of stock is a separate, per-outlet sync, at most 100 items per call','warn'],
  ['P11','Items hidden from online ordering in the POS stay hidden','warn'],['P12','Each outlet reports Success, Partial success or Failed, with the POS item id for every error','warn']]},
 gbp:{n:'Google Business Profile',who:'The menu on your Google listing',list:[
  ['G1','The Google location matches this outlet','block'],['G2','The profile has menu items, not only a menu link','block'],['G3','Every item has one price. Ranges and “from” prices are flagged','block'],
  ['G4','Google has no sizes or add-ons, so items that usually come in sizes are flagged to add them','warn'],['G5','Dietary labels are read only when Google has them. Otherwise veg / non-veg is flagged','warn'],
  ['G6','Items without a description are flagged','warn'],['G7','A menu not updated on Google for 90 days is flagged as possibly out of date','warn'],['G8','Items repeated across sections are merged or flagged','warn']]},
 web:{n:'Restaurant website',who:'A menu page, PDF or photos we read',list:[
  ['W1','The page can be opened and has a menu. We report pages read against pages found','block'],['W2','Each item name and price is read with a confidence score. Low confidence is flagged to check','block'],
  ['W3','Price ranges, “from”, market price and size ladders (12”, 14”, 18”) are flagged to confirm','warn'],['W4','Near-duplicates (Garlic Knot and Garlic Knots) are flagged','warn'],
  ['W5','Categories are taken from headings. Items without a heading go to Uncategorised','warn'],['W6','Allergens and diets we infer are always flagged for you to confirm','warn'],
  ['W7','“Choice of” wording with no options listed is flagged','warn'],['W8','A page or PDF that looks old is flagged','warn']]}};
const CRIT_COMMON=[['C1','Item has a name, unique in its category','block'],['C2','At least one variant has a price above $0','block'],['C3','Item is in a category','block'],['C4','Veg / non-veg is set','warn'],['C5','Item has a description','warn'],['C6','Modifier groups have min no higher than max, and options priced $0 or more','warn']];
const srcType=()=>{const s=DB.menuSource||'';if(/Google/i.test(s))return 'gbp';if(/Website|Web page|Photos|Uploaded|PDF/i.test(s))return 'web';if(typeof POS_LIST!=='undefined'&&(POS_LIST.includes(s)||/Square|Toast|Clover|POS/i.test(s)))return 'pos';return 'web';};
function importBadge(){const k=srcType(),c=CRIT[k],flagged=DB.items.filter(i=>i.chk||!i.desc||i.type==='none').length;
 return '<div class="ib-bar"><div><b>Checked against '+c.n+' rules</b><span>'+(c.list.length+CRIT_COMMON.length)+' checks · '+flagged+' item'+(flagged===1?'':'s')+' flagged</span></div><button class="u-link" onclick="S.menu.tab=\'sources\';S.menu.ck=\''+k+'\';render()">See the checks</button></div>';}
function importChecks(){const cur=S.menu.ck||srcType(),c=CRIT[cur];
 const row=x=>'<div class="ck-r"><span class="ck-id">'+x[0]+'</span><span class="ck-t">'+x[1]+'</span><span class="stk '+(x[2]==='block'?'out':'part')+'">'+(x[2]==='block'?'Blocks selling':'Warns')+'</span></div>';
 const known=[['POS-01','Square: an item without its variation id cannot be ordered, so orders are rejected'],['POS-02','Square: deleted items do not appear in a normal sync, so they can keep selling'],['POS-03','Square: a sync without an explicit type list can change output after a version bump'],['POS-10','Rista: an out-of-stock update can fail inside LT while the partner is told it worked'],['POS-11','Burger King: the same POS item ids mapped as children caused wrong prices. Use Menu Import Exclusion']];
 return '<div class="scard ck"><div class="ck-h"><div><div class="h2">What we check on import</div><div class="fh">Each source has its own checks, then every item gets the common ones. “Blocks selling” keeps the item off the agent until fixed.</div></div></div>'+
  '<div class="jr-tabs">'+Object.keys(CRIT).map(k=>'<button class="'+(k===cur?'on':'')+'" onclick="S.menu.ck=\''+k+'\';render()">'+CRIT[k].n+'<i>'+CRIT[k].list.length+'</i></button>').join('')+'</div>'+
  '<p class="small muted" style="margin:0 0 8px">'+c.who+'</p>'+c.list.map(row).join('')+'<div class="ck-g">Common to every source</div>'+CRIT_COMMON.map(row).join('')+'</div>'+
  '<div class="scard ck"><div class="ck-h"><div><div class="h2">Known POS import issues</div><div class="fh">Documented for the team. Each one is also a check above.</div></div><a class="btn btn-line btn-sm" href="__DOCURL__" target="_blank" rel="noopener">Open the shared document</a></div>'+known.map(x=>'<div class="ck-r"><span class="ck-id">'+x[0]+'</span><span class="ck-t">'+x[1]+'</span></div>').join('')+'</div>';}
/* menu: list or grid, with quick filters */
function viewToggle(){const v=S.menu.view||(H11()?'split':'list'),b=(k,l)=>'<button class="'+(v===k?'on':'')+'" aria-pressed="'+(v===k)+'" onclick="S.menu.view=\''+k+'\';render()">'+l+'</button>';return '<div class="os-seg mv-seg" role="group" aria-label="View">'+b('list','List')+b('grid','Grid')+(H11()?b('split','By outlet'):'')+'</div>';}
function ptxt(i,o){const g=groupAt(i,o);if(!g)return '<span class="muted">Not sold</span>';return i.v.map((v,k)=>(i.v.length>1?esc(v.n)+' ':'')+(has(g.p[k])?'$'+(+g.p[k]).toFixed(2):'—')).join(' · ');}
function menuSplit(list,brand,o,sel){const cur=list.find(i=>i.id===S.menu.si)||list[0];if(!cur)return '<div class="scard"><div class="empty-t">No items match</div></div>';S.menu.si=cur.id;
 const cats=DB.cats.filter(c=>list.some(i=>i.cat===c.id)),rng=i=>{const ps=[].concat.apply([],i.pg.map(g=>g.p.filter(has)));if(!ps.length)return '—';const a=Math.min.apply(null,ps),b=Math.max.apply(null,ps);return '$'+a.toFixed(2)+(a!==b?' – $'+b.toFixed(2):'');};
 const left=cats.map(c=>'<div class="sp-cat">'+esc(c.n)+'<i>'+list.filter(i=>i.cat===c.id).length+'</i></div>'+list.filter(i=>i.cat===c.id).map(i=>{const s=soldAt(i).filter(x=>OUTLETS.some(z=>z.id===x)),out=s.filter(x=>i.oos[x]).length,diff=new Set(s.map(x=>ptxt(i,x))).size>1;return '<button class="sp-i'+(i.id===cur.id?' on':'')+'" onclick="S.menu.si=\''+i.id+'\';render()"><span class="osp-n">'+esc(i.n)+'</span><span class="sp-p">'+rng(i)+'</span>'+(out?'<span class="stk out">Out '+out+'</span>':'')+(diff?'<span class="stk part">Prices differ</span>':'')+(s.length<OUTLETS.length?'<span class="stk na">'+s.length+' of '+OUTLETS.length+'</span>':'')+'</button>';}).join('')).join('');
 const rows=(brand?OUTLETS:OUTLETS.filter(x=>x.id===o)).map(x=>{const sold=soldAt(cur).includes(x.id),out=!!cur.oos[x.id];return '<div class="sp-o"><div class="sp-on"><b>'+esc(x.short)+'</b><span>'+ptxt(cur,x.id)+'</span></div><div class="sp-os">'+(sold?(out?'<span class="stk out">Out of stock</span>':'<span class="stk ok">Selling</span>'):'<span class="stk na">Not sold here</span>')+(sold?'<button class="tog '+(out?'':'on')+'" aria-label="In stock at '+esc(x.short)+'" onclick="stockHere(\''+cur.id+'\',\''+x.id+'\')"></button>':'')+'</div></div>';}).join('');
 const nd=new Set(soldAt(cur).map(x=>ptxt(cur,x))).size>1;
 return '<div class="sp"><div class="osp-l">'+left+'</div><div class="sp-r"><div class="osp-h"><div class="osp-t">'+thumb(cur)+'<div><div class="h2">'+esc(cur.n)+'</div><div class="fh">'+esc(catName(cur.cat))+(cur.groups.length?' · '+cur.groups.length+' choice'+(cur.groups.length>1?'s':''):'')+'</div></div></div><button class="btn btn-line btn-sm" onclick="openItem(\''+cur.id+'\')">Edit item</button></div>'+(cur.desc?'<p class="sp-d">'+esc(cur.desc)+'</p>':'')+'<div class="osp-s">'+(brand?'Price and availability at each outlet':'At '+esc(nm(o)))+(nd?'<span class="stk part">Prices differ by outlet</span>':'')+'</div>'+rows+'</div></div>';}

/* ───── Review step, availability and "Add more" (reviewer feedback, Dec 2026) ───── */
function reviewHeader(){const n=DB.items.length,c=DB.cats.length,g=DB.groups.length,chk=DB.items.filter(i=>i.chk).length,agg=/\(uploaded\)/.test(DB.menuSource||''),cut=S.menu.cut;
 return '<section class="rv" aria-label="Menu review"><div class="rv-h"><div><div class="rv-t">Review your menu</div><p>Check what we imported from '+esc(DB.menuSource||'your source')+'. Nothing is sold by phone until you publish.</p></div><div class="rv-a"><span class="pill p-amber">Draft, not live</span><button class="btn btn-dark" onclick="tryPublishDraft()">Publish menu</button></div></div>'+
 progress(1,2,'Review, then publish')+
 '<div class="rv-c"><button class="rv-k" onclick="S.menu.tab=\'items\';S.menu.f=\'all\';render()"><b>'+n+'</b><span>items</span></button><button class="rv-k" onclick="S.menu.tab=\'items\';render()"><b>'+c+'</b><span>categories</span></button><button class="rv-k" onclick="S.menu.tab=\'mods\';render()"><b>'+g+'</b><span>modifier groups (sizes, crust, toppings)</span></button><button class="rv-k '+(chk?'warn':'')+'" onclick="S.menu.tab=\'items\';S.menu.f=\'check\';render()"><b>'+chk+'</b><span>need a check</span></button></div>'+
 (agg?'<div class="rv-p"><b>Phone prices.</b> Delivery-app prices usually include a markup. <span class="os-seg">'+[0,10,15,20].map(x=>'<button class="'+(cut===x?'on':'')+'" onclick="applyCut('+x+')">'+(x?'−'+x+'%':'Keep')+'</button>').join('')+'</span></div>':'')+'</section>';}
function reviewEnd(){const chk=DB.items.filter(i=>i.chk).length;return '<section class="rv-e"><div><b>End of review</b><span>'+(chk?chk+' item'+(chk>1?'s':'')+' still need a check. They stay hidden from the agent until you confirm them.':'Everything looks ready.')+'</span></div><div class="rv-a"><button class="btn btn-line" onclick="DB.menuState=\'none\';DB.items=[];render()">Discard draft</button><button class="btn btn-dark" onclick="tryPublishDraft()">Publish menu</button></div></section>';}

function availItemRow(i,o){const off=!!i.oos[o],ch=(groupAt(i,o)||{}).ch||'both';
 return '<div class="av-r'+(off?' off':'')+'"><div class="av-n">'+tdot(i.type)+'<b>'+esc(i.n)+'</b></div><div class="av-c" title="Channels this item is sold on. Switching a single channel off is not designed yet.">'+(ch==='both'?'<span class="av-pl">Delivery</span><span class="av-pl">Takeaway</span>':'<span class="av-pl">'+(ch==='d'?'Delivery':'Takeaway')+'</span>')+'</div>'+
 (off?'<div class="av-b" role="group" aria-label="Back on">'+['Back at opening tomorrow','Back in 2 hours','Until I turn it on'].map(x=>'<button class="av-pl pick'+((i.oos[o]===x||(i.oos[o]==='x'&&x==='Until I turn it on'))?' on':'')+'" onclick="itById(\''+i.id+'\').oos[\''+o+'\']=\''+x+'\';render()">'+x+'</button>').join('')+'</div>':'<div class="av-b"></div>')+
 '<button class="sw" role="switch" aria-checked="'+(!off)+'" aria-label="'+esc(i.n)+' available" onclick="stockHere(\''+i.id+'\',\''+o+'\')"><i></i><span>'+(off?'Off':'Available')+'</span></button></div>';}
function mAvail(){const o=isBrand()?S.menu.ao:S.outlet,q=(S.menu.aq||'').toLowerCase(),F=S.menu.af||'all',ol=S.menu.avOpen||(S.menu.avOpen={});
 const rows=DB.items.filter(i=>soldAt(i).includes(o)&&(!q||i.n.toLowerCase().includes(q))&&(F==='all'||(F==='off'?i.oos[o]:!i.oos[o])));
 const off=DB.items.filter(i=>soldAt(i).includes(o)&&i.oos[o]).length;
 const cats=DB.cats.filter(c=>rows.some(i=>i.cat===c.id));
 const mods=DB.groups.map(g=>({g,os:g.opts.filter(x=>soldAt(x).includes(o)&&(!q||x.n.toLowerCase().includes(q))&&(F==='all'||(F==='off'?x.oos[o]:!x.oos[o])))})).filter(x=>x.os.length);
 const sec=(id,title,count,body)=>'<details class="av-g" '+(ol[id]===false?'':'open')+' ontoggle="S.menu.avOpen[\''+id+'\']=this.open"><summary><span>'+esc(title)+'</span><i>'+count+'</i></summary>'+body+'</details>';
 const outlet=isBrand()?opBtn([o],"openOP({title:'Show stock for…',mode:'single',sel:['"+o+"'],apply:s=>{S.menu.ao=s[0];S.menu.sel=[]}})",true):'<b>'+esc(ON(o).name)+'</b>';
 return '<div class="avl"><div class="av-h"><div><div class="h1">Availability</div><p class="desc">Turn an item off when an outlet runs out. The agent stops offering it there and suggests something similar.</p></div></div>'+
  '<div class="av-bar"><span class="fl">Outlet</span>'+outlet+'<span class="small muted">'+rows.length+' items here'+(off?' · <b style="color:var(--coral-700)">'+off+' off</b>':'')+'</span><span class="av-sp"></span>'+
  '<div class="mv-chips" role="group" aria-label="Show">'+[['all','All'],['on','Available'],['off','Off']].map(x=>'<button class="'+(F===x[0]?'on':'')+'" onclick="S.menu.af=\''+x[0]+'\';render()">'+x[1]+'</button>').join('')+'</div>'+
  '<label class="lsearch av-s">'+I.search+'<input type="search" placeholder="Search an item" value="'+esc(S.menu.aq||'')+'" oninput="S.menu.aq=this.value;clearTimeout(S.menu.qt);S.menu.qt=setTimeout(render,250)"></label></div>'+
  '<div class="av-sec"><div class="av-st">Items</div>'+(cats.length?cats.map(c=>{const rs=rows.filter(i=>i.cat===c.id);return sec('c'+c.id,c.n,rs.length+(rs.some(i=>i.oos[o])?' · '+rs.filter(i=>i.oos[o]).length+' off':''),rs.map(i=>availItemRow(i,o)).join(''));}).join(''):'<div class="soft-empty">No items match.</div>')+'</div>'+
  '<div class="av-sec"><div class="av-st">Modifiers</div>'+(mods.length?mods.map(m=>sec('g'+m.g.id,m.g.n,m.os.length,m.os.map(x=>'<div class="av-r'+(x.oos[o]?' off':'')+'"><div class="av-n">'+tdot(x.type)+'<b>'+esc(x.n)+'</b></div><div class="av-c"></div><div class="av-b"></div><button class="sw" role="switch" aria-checked="'+(!x.oos[o])+'" aria-label="'+esc(x.n)+' available" onclick="optStockHere(\''+x.id+'\',\''+o+'\')"><i></i><span>'+(x.oos[o]?'Off':'Available')+'</span></button></div>').join(''))).join(''):'<div class="soft-empty">No modifiers match.</div>')+'</div></div>';}

/* Add more: pick many items for Popular, Out of stock or Suggested in one panel */
const AMN={pop:'Popular',oos:'Out of stock',sug:'Suggested'};
function addMoreOpen(k){S.menu.am={k:k,q:''};render();}
function addMoreClose(){S.menu.am=null;render();}
function addMoreHas(i,k,o){return k==='pop'?!!i.pop:k==='sug'?!!i.sug:(o?!!i.oos[o]:soldAt(i).some(x=>i.oos[x]));}
function addMorePick(id){const am=S.menu.am,i=itById(id),o=S.outlet==='all'?null:S.outlet;if(!i||!am)return;
 if(am.k==='pop')i.pop=true;else if(am.k==='sug')i.sug=true;else soldAt(i).filter(x=>!o||x===o).forEach(x=>{i.oos[x]='Back at opening tomorrow';});
 toast(i.n+' added to '+AMN[am.k]);render();}
function addMorePanel(){const am=S.menu.am;if(!am)return '';const o=S.outlet==='all'?null:S.outlet,q=(am.q||'').toLowerCase();
 const pool=DB.items.filter(i=>(!o||soldAt(i).includes(o))&&!addMoreHas(i,am.k,o)&&(!q||i.n.toLowerCase().includes(q)));
 const cats=DB.cats.filter(c=>pool.some(i=>i.cat===c.id));
 return '<section class="am" aria-label="Add more to '+AMN[am.k]+'"><div class="am-h"><b>Add to '+AMN[am.k]+'</b><span>'+(am.k==='oos'?(o?'Marks the item out of stock at '+esc(nm(o))+'.':'Marks the item out of stock at every outlet that sells it.'):'Click an item to add it.')+'</span><button class="btn btn-line btn-sm" onclick="JR.addMoreClose()">Done</button></div>'+
  '<label class="lsearch am-s">'+I.search+'<input type="search" placeholder="Search items" value="'+esc(am.q||'')+'" oninput="S.menu.am.q=this.value;render();var e=document.querySelector(\'.am-s input\');if(e){e.focus();e.setSelectionRange(e.value.length,e.value.length);}"></label>'+
  '<div class="am-l">'+(cats.length?cats.map(c=>'<div class="am-c">'+esc(c.n)+'</div><div class="am-i">'+pool.filter(i=>i.cat===c.id).map(i=>'<button onclick="JR.addMorePick(\''+i.id+'\')">'+esc(i.n)+'<i>+</i></button>').join('')+'</div>').join(''):'<div class="soft-empty">Nothing left to add.</div>')+'</div></section>';}

/* ───── Settings without a modal on top of a modal (reviewer feedback, Dec 2026) ───── */
function zoneMi(z){let m=0;(z.pts||[]).forEach(p=>{m=Math.max(m,Math.hypot(p[0]-300,p[1]-190)/40);});return m;}
function zoneLine(c,n,mi,fee,min,eta){return '<div class="zl"><span class="zl-s" style="background:'+c+'"></span><b>'+esc(n)+'</b><span>'+(mi?'up to '+mi.toFixed(1)+' mi · ':'')+(fee?money(fee)+' fee':'free')+' · '+(min?money(min)+' minimum':'no minimum')+(eta?' · '+eta+' min':'')+'</span></div>';}
/* Taxes: add and edit open inline, in the same page */
function taxOpen(id){S.taxEdit=S.taxEdit===id?null:id;S.osv=null;render();}
function taxField(id){const e=document.querySelector('#sdlg #tx-'+id)||document.getElementById('tx-'+id);return e?e.value:'';}
function taxSave(id){const n=taxField('n').trim(),v=+taxField('v');if(!n){toast('Name the tax');return;}if(!(v>=0)||taxField('v')===''){toast('Add a rate. 0 is fine.');return;}
 const o={n:n,v:v,vt:taxField('vt')||'%',ch:taxField('ch')||'both',delfee:(document.querySelector('#sdlg #tx-df')||{}).checked||false};
 if(id==='new')DB.taxes.push(Object.assign({id:'t'+Date.now(),type:'Tax',on:'Item',base:'Subtotal − discount',calc:'Additive',outs:isOne()?[S.outlet]:OIDS()},o));
 else{const t=DB.taxes.find(x=>x.id===id);if(t)Object.assign(t,o);}
 S.taxEdit=null;DB.taxOk=false;toast('Tax saved.');render();}
function taxRemove(id){DB.taxes=DB.taxes.filter(t=>t.id!==id);S.taxEdit=null;toast('Tax removed.');render();}
function taxForm(id){const t=id==='new'?{n:'',v:'',vt:'%',ch:'both',delfee:false}:DB.taxes.find(x=>x.id===id)||{};
 return '<div class="tx-f"><div class="tx-g"><label>Name<input id="tx-n" class="inp" value="'+esc(t.n||'')+'" placeholder="City tax"></label><label>Rate<input id="tx-v" class="inp" type="number" min="0" step="0.01" value="'+(t.v===''||t.v==null?'':t.v)+'"></label><label>Type<select id="tx-vt" class="inp"><option value="%" '+(t.vt==='%'?'selected':'')+'>Percent</option><option value="$" '+(t.vt==='$'?'selected':'')+'>Fixed amount</option></select></label><label>Applies to<select id="tx-ch" class="inp">'+Object.entries(CH).map(([k,l])=>'<option value="'+k+'" '+(t.ch===k?'selected':'')+'>'+l+'</option>').join('')+'</select></label></div><label class="tx-c"><input id="tx-df" type="checkbox" '+(t.delfee?'checked':'')+'> Also add it to the delivery fee</label><div class="os-f"><button class="ts-btn" onclick="JR.taxSave(\''+id+'\')">Save tax</button><button class="btn btn-line" onclick="JR.taxOpen(\''+id+'\')">Cancel</button>'+(id!=='new'?'<button class="ts-link" onclick="JR.taxRemove(\''+id+'\')">Remove</button>':'')+'</div></div>';}
function osTaxBody10(){const list=isOne()?DB.taxes.filter(t=>t.outs.includes(S.outlet)):(OUTLETS.length>1?DB.taxes.filter(t=>t.outs.length!==1):DB.taxes),multi=OUTLETS.length>1;
 const row=t=>{const own=multi&&t.outs.length===1,open=S.taxEdit===t.id;return '<details class="tx-r" '+(open?'open':'')+'><summary onclick="event.preventDefault();JR.taxOpen(\''+t.id+'\')"><div><b>'+esc(t.n)+'</b><span>'+(multi?(own?'<span class="stk part">Own tax</span> ':(isOne()?'<span class="stk ok">Same as all outlets</span> ':'')):'')+(t.vt==='%'?t.v+'%':money(t.v))+' · '+CH[t.ch]+(t.delfee?' · on delivery fee':'')+'</span></div><i>'+(open?'Close':'Edit')+'</i></summary>'+(open?taxForm(t.id):'')+(multi&&isOne()&&t.outs.length>1&&!open?'<div class="tx-o"><button class="ts-link" onclick="JR.osTaxOverride(\''+t.id+'\')">Change for '+esc(nm(S.outlet))+' only</button></div>':'')+'</details>';};
 const add=S.taxEdit==='new';
 return (list.length?list.map(row).join(''):'<div class="os-r" style="border:0"><div><b>No tax added yet</b><span>Add the tax you charge. The agent reads the total, including tax, back to callers.</span></div></div>')+
  '<details class="tx-r tx-new" '+(add?'open':'')+'><summary onclick="event.preventDefault();JR.taxOpen(\'new\')"><div><b>+ Add tax</b></div><i>'+(add?'Close':'')+'</i></summary>'+(add?taxForm('new'):'')+'</details>'+
  '<div class="os-f">'+(list.length&&!DB.taxOk?'<button class="ts-btn" onclick="JR.osTaxOk()">Taxes look right</button>':'')+(!list.length&&!DB.taxOk?'<button class="ts-link" onclick="JR.osNoTax()">We charge no tax</button>':'')+'</div>'+(isOne()&&multi?'<p class="os-hint">A tax you add here applies to <b>'+esc(nm(S.outlet))+'</b> only.</p>':'');}
/* Payments: grouped, with the rules in plain sight */
function payEff(){const o=S.outlet,ov=o!=='all'&&OUTLETS.length>1&&DB.payOv[o];const pk=DB.payPick,mode=ov?ov.pick:(pk.call&&pk.store?'both':pk.call?'online':'store');return {mode:mode,cod:ov?ov.cod:DB.cod,ov:!!ov};}
function payEnsure(){const o=S.outlet;if(o!=='all'&&OUTLETS.length>1&&!DB.payOv[o]){const e=payEff();DB.payOv[o]={pick:e.mode,cod:Object.assign({},DB.cod)};}}
function paySet(k,v){payEnsure();const o=S.outlet,ov=o!=='all'&&OUTLETS.length>1&&DB.payOv[o];
 if(k==='mode'){if(ov)ov.pick=v;else DB.payPick={call:v!=='store',store:v!=='online'};}
 else if(k==='pk'||k==='dl'){DB.payFall[k]=!!v;}
 else{const c=ov?ov.cod:DB.cod;c[k]=v;}
 render();}
function payOk(){DB.payOk=true;toast('Payments confirmed.');render();}
function payPage10(){const all=S.outlet==='all',multi=OUTLETS.length>1,e=payEff(),c=e.cod,conn=DB.stripe==='active';
 const head=sH('Payments',all?'Set once for the whole brand. Every outlet uses them unless it has its own.':(multi?'How customers pay at '+esc(nm(S.outlet))+'.':'How customers pay.'),all?'all':'');
 const inh=!all&&multi?'<div class="inh">'+(e.ov?'<span class="stk part">Own setting</span><span>Different from all outlets.</span><button class="ts-link" onclick="JR.osResetPay(\''+S.outlet+'\')">Use all outlets</button>':'<span class="stk ok">Same as all outlets</span><span>Changing anything here makes it this outlet\'s own setting.</span>')+'</div>':(all&&multi?'<div class="inh"><b>Shared by all '+OUTLETS.length+' outlets.</b><span>New outlets copy these. An outlet can have its own from its view.</span></div>':'');
 const seg=(k,cur,items)=>'<div class="os-seg">'+items.map(x=>'<button class="'+(cur===x[0]?'on':'')+'" onclick="JR.paySet(\''+k+'\',\''+x[0]+'\')">'+x[1]+'</button>').join('')+'</div>';
 const sw=(on,fn,dis,l)=>'<button class="sw" role="switch" aria-checked="'+on+'" aria-label="'+l+'" '+(dis?'disabled':'')+' onclick="'+fn+'"><i></i><span>'+(on?'On':'Off')+'</span></button>';
 const cash=c.capOn||c.repeatOn,rs=!cash?'Delivery is paid online only.':c.capOn&&c.repeatOn?'Cash on delivery only for repeat customers or new customers under '+money(c.cap)+'. Everyone else pays online.':c.capOn?'Cash on delivery for orders up to '+money(c.cap)+'. Others pay online.':'Cash on delivery for repeat customers. New customers pay online.';
 const grp=(t,d,body)=>'<section class="pg-g"><div class="pg-gh"><b>'+t+'</b><span>'+d+'</span></div>'+body+'</section>';
 const row=(t,d,ctl)=>'<div class="pg-r"><div><b>'+t+'</b>'+(d?'<span>'+d+'</span>':'')+'</div><div class="pg-c">'+ctl+'</div></div>';
 return head+inh+'<div class="scard pg-s">'+
  grp('Payment methods','How callers pay for an order.',row('Pickup','Card link by text, cash at pickup, or both.',seg('mode',e.mode,[['online','Card link'],['store','At pickup'],['both','Both']]))+row('Delivery','Paid online by default. Cash only under the fraud rules below.',''))+
  grp('Payment provider','Card payments go to your own account.',row('Card payments',conn?'Your payment account is connected.':'Connect an account to take cards.',conn?'<span class="stk ok">Connected</span>':'<button class="ts-btn sm" onclick="JR.osConnect()">Connect payments</button>'))+
  grp('Fraud rules','Cash on delivery, for new and repeat customers.',row('Cash up to a total','Cash is allowed for orders up to this amount.','<span class="os-num"><em>$</em><input type="number" min="1" value="'+c.cap+'" '+(c.capOn?'':'disabled')+' aria-label="Cash limit" onchange="JR.paySet(\'cap\',+this.value||0)"></span>'+sw(!!c.capOn,"JR.paySet('capOn',"+!c.capOn+")",false,'Cash limit'))+row('Repeat customers','Cash is allowed once they have completed this many orders here.','<span class="os-num"><input type="number" min="1" value="'+c.repeatN+'" '+(c.repeatOn?'':'disabled')+' aria-label="Orders needed" onchange="JR.paySet(\'repeatN\',Math.max(1,+this.value||1))"><em>orders</em></span>'+sw(!!c.repeatOn,"JR.paySet('repeatOn',"+!c.repeatOn+")",false,'Repeat customers'))+'<p class="pg-n"><b>Result:</b> '+rs+'</p>')+
  grp('Unpaid orders','What happens when the pay link expires after 15 minutes.',row('Unpaid pickup','Switch to pay at pickup. Otherwise the order is cancelled.',sw(DB.payFall.pk&&e.mode==='both',"JR.paySet('pk',"+!DB.payFall.pk+")",e.mode!=='both','Unpaid pickup'))+row('Unpaid delivery','Switch to cash, only for orders that already meet the cash rules. Others are cancelled.',sw(DB.payFall.dl&&cash,"JR.paySet('dl',"+!DB.payFall.dl+")",!cash,'Unpaid delivery')))+
  (DB.payOk?'':'<div class="os-f"><button class="ts-btn" onclick="JR.payOk()">Payments look right</button></div>')+'</div>';}
/* Advanced settings: each setting opens in place */
function advOpen(k){S.advOpen=S.advOpen===k?null:k;render();}
function morePage10(){const A=S.outlet==='all',o=A?null:S.outlet,aaOn=A?DB.aaDefault:!!DB.autoAccept[S.outlet],pr=DB.pre[o]||{};
 const row=(k,t,d,body)=>'<details class="adv" '+(S.advOpen===k?'open':'')+'><summary onclick="event.preventDefault();JR.advOpen(\''+k+'\')"><div><b>'+t+'</b><span>'+d+'</span></div><i>'+(S.advOpen===k?'Close':'Change')+'</i></summary>'+(S.advOpen===k?'<div class="adv-b">'+body+'</div>':'')+'</details>';
 const preBody=A?'<p class="small muted">Pre-orders are set for each outlet. Pick an outlet to change them.</p>':'<div class="pg-r"><div><b>Allow pre-orders</b><span>Customers can order for later today.</span></div><div class="pg-c"><button class="sw" role="switch" aria-checked="'+!!pr.on+'" onclick="(DB.pre[\''+o+'\']=DB.pre[\''+o+'\']||{on:false,lead:60,days:3,pk:true,dl:true}).on=!DB.pre[\''+o+'\'].on;render()"><i></i><span>'+(pr.on?'On':'Off')+'</span></button></div></div>'+(pr.on?'<div class="pg-r"><div><b>Shortest lead time</b></div><div class="pg-c"><select class="inp sm" onchange="DB.pre[\''+o+'\'].lead=+this.value">'+[30,60,90,120].map(x=>'<option value="'+x+'" '+((pr.lead||60)===x?'selected':'')+'>'+x+' min</option>').join('')+'</select></div></div>':'');
 const sec=k=>{try{return CHP.secHtml(k);}catch(e){return "";}};
 return sH('Advanced settings','Accepting orders, pre-orders and large orders.',A?'all':'')+'<div class="scard adv-c">'+row('acc','Accepting orders',A?'Choose if orders are accepted automatically.':(aaOn?'Orders are accepted automatically.':'You accept each order yourself.'),sec('accx'))+row('pre','Pre-orders',A?'Set for each outlet.':(pr.on?'Customers can order for later.':'Pre-orders are off.'),preBody)+(!A&&svcSet(S.outlet)?row('lg','Large orders and menu link','Hand big orders to your team, and share a link to your menu.',sec('lgx')):'')+'</div>';}
function menuChips(pool,F,fl,draft){const c=k=>pool.filter(fl[k]).length,items=[['all','All items',pool.length],['info','Missing info',c('info')],['oos','Out of stock',c('oos')],['pop','Popular',c('pop')],['sug','Suggested',pool.filter(i=>i.sug).length]];if(draft||c('check'))items.splice(1,0,['check','Needs a check',c('check')]);
 const HELP={info:'These items are missing a description, a price or a veg / non-veg tag. The agent needs all three to sell and describe them.',check:'Imported items that need a quick look before they go live.',oos:'Items marked out of stock at one or more outlets. The agent will not offer them there.',pop:'Items marked popular. The agent suggests these first.',sug:'Items the agent offers as an add-on, for example a side with a pizza.',notype:'Items without a veg / non-veg tag.'};
 const can=!draft&&(F==='pop'||F==='oos'||F==='sug');
 return '<div class="mv-f"><span class="mv-fl" id="mv-fl">Show</span><div class="mv-chips" role="group" aria-labelledby="mv-fl">'+items.map(x=>'<button class="'+(F===x[0]?'on':'')+'" aria-pressed="'+(F===x[0])+'" onclick="S.menu.f=\''+x[0]+'\';S.menu.am=null;render()">'+x[1]+'<i>'+x[2]+'</i></button>').join('')+'</div>'+(F!=='all'?'<button class="mv-clear" onclick="S.menu.f=\'all\';S.menu.am=null;render()">Clear filter</button>':'')+(can?'<button class="btn btn-line btn-sm mv-add" onclick="JR.addMoreOpen(\''+F+'\')">Add more</button>':'')+'</div>'+(F!=='all'&&HELP[F]?'<div class="mv-help">'+HELP[F]+'</div>':'')+(can&&S.menu.am&&S.menu.am.k===F?addMorePanel():'');}
function menuGrid(list,brand,o,sel){const price=i=>{const g=i.pg[0];const ps=g?g.p.filter(has):[];if(!ps.length)return '<span class="muted">No price</span>';const a=Math.min.apply(null,ps),b=Math.max.apply(null,ps);return '$'+a.toFixed(2)+(a!==b?' – $'+b.toFixed(2):'');};
 return '<div class="mg-c">'+list.map(i=>{const sold=soldAt(i);return '<div class="mg-i'+(sel.includes(i.id)?' sel':'')+'"><div class="mg-t">'+thumb(i)+'<div class="mg-n"><button class="iname" onclick="openItem(\''+i.id+'\')">'+esc(i.n)+'</button><div class="xs muted">'+(i.v.length>1?i.v.length+' sizes':esc((i.v[0]||{}).n||'Regular'))+(i.groups.length?' · '+i.groups.length+' choice'+(i.groups.length>1?'s':''):'')+'</div></div>'+tdot(i.type)+'</div><div class="mg-p">'+price(i)+(i.pop?' <span class="pill p-mint">Popular</span>':'')+'</div><div class="mg-f">'+(DB.menuState==='draft'?'':brand?statusCell(i):(sold.includes(o)?'<button class="tog '+(i.oos[o]?'':'on')+'" aria-label="In stock" onclick="stockHere(\''+i.id+'\',\''+o+'\')"></button><span class="xs muted">In stock</span>':'<span class="stk na">Not sold here</span>'))+'<button class="ib" aria-label="Edit '+esc(i.n)+'" onclick="openItem(\''+i.id+'\')">'+icoS('pen',15)+'</button></div></div>';}).join('')+'</div>';}

function init(){
 if(window.TS_ORDER_ONLY){NAV.splice(0,NAV.length,['orders','Orders','bag'],['menu','Menu','menu']);S.route='orders';
  const ORD=[['ord-svc','Pickup & delivery'],['ord-tax','Taxes'],['ord-pay','Payments'],['ord','Advanced settings']];
  SETNAV_ALL.splice(0,SETNAV_ALL.length,['ORDERING',ORD.slice()]);SETNAV_ONE.splice(0,SETNAV_ONE.length,['OUTLET',[['info','Basic info'],['hours','Outlet hours']]],['ORDERING',ORD.slice()]);
  OUTLETS_ALL.forEach(o=>{o.pos=null;});
  const _go=window.go;window.go=function(r){return _go.call(this,['orders','menu','settings','profile'].includes(r)?r:'orders');};
  const _ro=window.renderOrders;window.renderOrders=function(){if(!document.getElementById('o-tabs'))return;return _ro.apply(this,arguments);};
  const _rn=window.render;window.render=function(){if(!['orders','menu','settings','profile'].includes(S.route))S.route='orders';return _rn.apply(this,arguments);};}
 if(H10()){const _ro=window.renderOrders;window.renderOrders=function(){if(!document.getElementById('o-tabs'))return;return _ro.apply(this,arguments);};
  const _lr=window.loadReady;if(_lr)window.loadReady=function(){_lr.apply(this,arguments);mut(j=>{j.started=true;OUTLETS.forEach(o=>{const e=ensure(j,o.id);e.live=true;e.area=true;});});S.route='orders';S.outlet=OUTLETS.length>1?'all':OUTLETS[0].id;render();const f=DB.orders.find(o=>o.state==='PLACED');if(f){S.orders.sel=f.id;render();}};
 window.draftBanner=reviewHeader;window.mAvail=mAvail;setTimeout(()=>{DB.items.forEach(i=>{if(['Garlic Knots','Garlic Knot','Tiramisu','San Pellegrino','Cannoli','Lemonade'].includes(i.n)&&i.sug===undefined)i.sug=true;});},0);S.set='ord-svc';const _mf=window.menuFlow;window.menuFlow=function(){return (!S.menu.flow)?menuAdd():_mf.apply(this,arguments);};document.body.classList.add('h10');document.documentElement.lang='en';
  const tt=document.getElementById('toast');if(tt){tt.setAttribute('role','status');tt.setAttribute('aria-live','polite');}
  const a11y=()=>{document.querySelectorAll('table th:not([scope])').forEach(th=>th.setAttribute('scope','col'));
   document.querySelectorAll('table.mtbl:not([aria-label])').forEach(e=>e.setAttribute('aria-label','Menu items'));
   document.querySelectorAll('.row-h .h1,.spage-h .h1-lg').forEach(e=>{e.setAttribute('role','heading');e.setAttribute('aria-level','1');});
   document.querySelectorAll('.lhead .h3,.scard .h2').forEach(e=>{if(!e.getAttribute('role')){e.setAttribute('role','heading');e.setAttribute('aria-level','2');}});
   const sc=document.querySelector('#view .scroll');if(sc&&!sc.getAttribute('role'))sc.setAttribute('role','main');
   const vw=document.getElementById('view');if(vw){vw.dataset.screen=S.route+(S.route==='menu'?'.'+(DB.menuState==='draft'?'review':S.menu.tab):S.route==='settings'?'.'+S.set:'');}
   if(!document.getElementById('agent-slot')){const s=document.createElement('div');s.id='agent-slot';s.setAttribute('data-slot','voice-guide');s.setAttribute('aria-hidden','true');document.body.appendChild(s);}};
  const _r=window.render;window.render=function(){const ae=document.activeElement,k=ae&&ae.tagName==='INPUT'&&ae.type==='search'?'input[type=search]':null,pos=k?ae.selectionStart:0;const r=_r.apply(this,arguments);if(k){const e=document.querySelector('.lsearch '+k)||document.querySelector(k);if(e){e.focus();try{e.setSelectionRange(pos,pos);}catch(x){}}}a11y();return r;};
 }
 if(H6()){TS.on(()=>{const x=TS.get(),v=x.d.svc,jj=jr(x.d);if(v&&v.ob&&!jj.onbDone&&TS.sel('ord')){jj.onbDone=true;OUTLETS.forEach(o=>{DB.svc[o.id]={set:true,pick:v.pick!==false,prep:v.pick!==false?v.prep:null,del:!!v.del,rad:v.del?{mi:v.mi,fee:v.fee,min:v.min}:null};if(v.del)DB.deliveryMode[o.id]='radius';});render();}});const sc=window.sdClose;window.sdClose=function(){S.osOpen=undefined;S.osv=null;sc();};SET['res-set']=()=>resPage();SET.faq=()=>faqPage();window.ordRows=()=>page6();document.addEventListener('click',e=>{if(S.rsOpen&&!e.target.closest('.rs')){S.rsOpen=false;renderRail();}});}
 TS.beforeOutlet=()=>{};
 if(H4()&&!SO()||(H5()&&!H7()))S.outlet='all';
 Object.keys(DB.svc).forEach(k=>{DB.svc[k]={set:false,del:false,pick:false,prep:null,rad:null};DB.deliveryMode[k]=null;});DB.taxes=[];DB.taxOk=false;DB.payOk=false;
 if(H10()){
  const wrapArt=(k,kind)=>{const f=VIEWS[k];VIEWS[k]=function(){const h=f.apply(this,arguments);if(typeof h!=='string'||!/<div class="page"/.test(h)||(k==='calls'&&!/Go live to see|Subscribe to make/.test(h)))return h;const j=h.lastIndexOf('</div></div>');return h.slice(0,j).replace(/<div class="page"[^>]*>/,'<div class="page" style="max-width:1320px"><div class="art-row"><div class="art-main">')+'</div>'+TS.dhArt(kind)+'</div></div></div>'+h.slice(j+12);};};
  wrapArt('agents','agent');wrapArt('calls','calls');}
 const o0=H10()?(()=>vOrders()):VIEWS.orders;VIEWS.orders=()=>DB.mods.ord?ordersPage(o0):o0();
 if(!H6())window.ordRows=()=>page();
 if(H10()){LOCKED=LOCKED_SEED.map(l=>{const e=OUTLETS_ALL.find(o=>o.id===l.id);if(e)Object.assign(e,{name:l.name,short:l.short,region:l.region});return l;}).filter(l=>!OUTLETS.some(o=>o.id===l.id));}
 if(H9())window.addEventListener('message',e=>{const m=e.data;if(m&&m.tringg==='enter'&&m.newOutlet)makeOutlet(m.newOutlet.name,m.newOutlet.short);});
 if(H7()){SET['ord-svc']=()=>H10()?svcPage10():H8()?svcPage8():svcPage();SET['ord-tax']=()=>H10()?taxPage10():H8()?taxPage8():taxPage();SET['ord-pay']=()=>H10()?payPage10():H8()?payPage8():payPage();window.ordRows=()=>H10()?morePage10():morePage();}
 const bd=window.buildDraft;window.buildDraft=function(src){bd(src);toast('Your menu is ready to review.');};
 const ot=window.openTax;window.openTax=function(id){ot(id);if(!id&&S.outlet!=='all'&&!SO()&&S.menu.tw)S.menu.tw.outs=[S.outlet];};
 const st=window.saveTaxW;window.saveTaxW=function(){const was=S.menu.drawer;st();if(was==='tax'&&S.menu.drawer!=='tax'&&S.sdlg&&!H6()){S.set='ord';chOpen('tax');}};
 const zs=window.zedSave;window.zedSave=function(){const o=S.zed&&S.zed.o;zs();if(o&&!S.zed){mut(j=>{ensure(j,o).area=true;});S.set=H8()?'ord-svc':'ord';S.sdlg=true;render();toast('Delivery area saved for '+nm(o)+'.');}};
 const zc=window.zedCancel;window.zedCancel=function(){zc();S.set=H8()?'ord-svc':'ord';S.sdlg=true;render();};}
return {withArt,init,sync,progress,billingOn,inviteSend,outletsOpen,outletsClose,unlockMenu,setupPanel,whatNext,taxOpen,taxSave,taxRemove,paySet,payOk,advOpen,reviewHeader,reviewEnd,addMoreOpen,addMoreClose,addMorePick,osTaxReset,menuAdd,copyArea,areaGo,saveResPage,resReset,resOf,osTogDel,osToPay,osResetSvc,osResetPay,osTaxOverride,osToggle,osTog,osSet,osPickO,osToAll,osSaveSvc,osTaxUse,osNoTax,osTaxOk,osConnect,osSavePay,menuStatus,lensSel,varPrice,statusCell,nextStep,menuNote,menuAll,lens,catSel,railSetup,resume,goSvc,faqOk,faqEdit,resEdit,dlg,saveRes,saveFaq,faqDel,canAdd,addOutlet,addClose,addCreate,anyLiveAny:()=>OUTLETS.some(o=>O(o.id).live),ordersPage,page,go,start,area,open,badge,confirmTax,confirmPay,bar:()=>{const e=document.getElementById('jrbar');if(e)e.remove();renderXfer();renderUnlock();renderOutlets();},lockedList,lockedChip,unlockAsk,unlockNo,unlockGo,importBadge,importChecks,viewToggle,menuChips,menuGrid,menuSplit,xferGo,xferNo,xferOpen,navBadge};})();
