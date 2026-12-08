/* ═══════════ Feedback round, Dec 2026: menu review, publish blockers, list view, stock vs availability ═══════════ */
(function(){
const has=v=>v!=null&&v!=='';
const editable=()=>!fromPOS();            // with a POS, the POS owns the menu; Tringg only displays it
const money2=v=>'$'+(+v).toFixed(2);
const optNoPrice=x=>!x.pg||!x.pg.some(g=>g.p.some(has));

/* ── What blocks publishing. Only information we need to take the order. Everything else is a quiet suggestion. ── */
const BLOCK=[
 ['B1','An item has no price','The agent cannot quote or charge it.'],
 ['B2','A size has no price','The agent would offer a size it cannot price.'],
 ['B3','An add-on or choice option has no price','Blank is a gap. $0.00 is fine, it means free.'],
 ['B4','A required choice has no options','The agent would ask a question the caller cannot answer.'],
 ['B5','A size or price we suggested is not confirmed','Google gave one price. We guessed the rest, so you confirm it.']];
const TIPS=['Description','Veg / non-veg','Allergens','Possible duplicate','Alcohol rules'];
window.FX_BLOCK=BLOCK;

function sizesMissing(it){const out=[];if(!it.pg.length||!it.pg.some(g=>g.p.some(has)))return null;
  it.v.forEach((v,k)=>{if(!it.pg.some(g=>has(g.p[k])))out.push(k);});return out;}
function itBlockers(it){const r=[],m=sizesMissing(it);
  if(m===null)r.push({k:'price',t:'No price'});else if(m.length)r.push({k:'price',t:'No price for '+m.map(k=>it.v[k].n).join(', ')});
  if(it.chk)r.push({k:'confirm',t:it.chk});return r;}
function grpBlockers(g){const r=[];if(g.min>0&&!g.opts.length)r.push({k:'empty',t:'Required, but no options yet'});
  const n=g.opts.filter(optNoPrice).length;if(n)r.push({k:'price',t:n+' option'+(n>1?'s':'')+' without a price'});return r;}
function tips(it){const r=[];if(!it.desc)r.push('No description');if(it.type==='none')r.push('Veg / non-veg not set');return r;}
function counts(){const bi=DB.items.filter(i=>itBlockers(i).length).length;
  let bo=0,bg=0;DB.groups.forEach(g=>{const n=g.opts.filter(optNoPrice).length+((g.min>0&&!g.opts.length)?1:0);bo+=n;if(n)bg++;});
  return {items:bi,mods:bo,groups:bg,total:bi+bo};}
window.fxCounts=counts;

/* ── seed a realistic draft: Google has items and one price, but no add-on prices, sizes or sauces ── */
const _bd=window.buildDraft;
window.buildDraft=function(src){_bd(src);
  DB.items.forEach(i=>{i.chk=null;});
  if(!POS_LIST.includes(src)){
    const g=itById('p3');if(g)g.pg.forEach(x=>{x.p[0]=null;});            // price unreadable
    const a3=itById('a3');if(a3)a3.pg.forEach(x=>x.p=[null]);               // “$19 to $23” range
    const q2=itById('q2');if(q2)q2.pg.forEach(x=>{x.p[1]=null;});          // 1 lb price missing
    if(src==='Google Business Profile')DB.items.forEach(i=>{if(i.cat==='pz')i.chk='Suggested 14" and 18" prices (Google had one). Confirm or edit.';});
    ['g3','g5','g8'].forEach(id=>{const gr=gById(id);if(gr)gr.opts.forEach(x=>{if(x.pg[0]&&x.pg[0].p[0]>0)x.pg.forEach(y=>y.p=y.p.map(()=>null));});});
    const w=gById('g4');if(w)w.opts=[];                                      // “choice of sauce”, none listed
  }
  S.menu.f='fix';S.menu.tab='items';S.menu.q='';S.menu.rv0=counts().total;S.menu.sel=[];};

/* ── actions ── */
window.fxSetPrice=function(id,k,v){const i=itById(id);v=String(v).replace(/[^0-9.]/g,'');if(v===''||isNaN(+v))return;
  i.pg.forEach(g=>{if(!has(g.p[k]))g.p[k]=+v;});if(S.menu.rv0==null)S.menu.rv0=counts().total;render();};
window.fxSetOpt=function(oid,v){const [g,x]=optById(oid);v=String(v).replace(/[^0-9.]/g,'');if(v===''||isNaN(+v))return;x.pg.forEach(y=>y.p=y.p.map(()=>+v));render();};
window.fxOk=function(id){itById(id).chk=null;render();};
window.fxOkAll=function(){S.menu.sel.forEach(id=>{const i=itById(id);if(i)i.chk=null;});S.menu.sel=[];render();};
window.tryPublishDraft=function(){const c=counts();if(c.total){toast('Fix '+c.total+' issue'+(c.total>1?'s':'')+' first. The agent cannot sell an item it cannot price.');fxNext();return;}publishDraft();};
window.fxNext=function(){const i=DB.items.find(x=>itBlockers(x).length);
  if(i){S.menu.tab='items';S.menu.f='fix';S.menu.q='';S.menu.cat=i.cat;render();setTimeout(()=>{const e=document.querySelector('.fx-r.bad');if(e)e.scrollIntoView({block:'center',behavior:'smooth'});},60);return;}
  const g=DB.groups.find(x=>grpBlockers(x).length);if(g){S.menu.tab='mods';S.menu.gsel=g.id;render();}};
window.fxDiscard=function(){S.modal={t:'fxdisc'};renderOverlay();};
window.fxChangeSrc=function(){S.modal={t:'fxsrc'};renderOverlay();};
window.fxReset=function(){S.modal=null;DB.menuState='none';DB.items=[];DB.cats=[];DB.groups=[];DB.menuSource=null;DB.pending=0;S.menu.flow=null;S.menu.tab='items';S.menu.sel=[];S.menu.rv0=null;renderOverlay();render();};
window.fxHelp=function(){S.modal={t:'fxhelp'};renderOverlay();};

/* ── pieces ── */
window.fxSrcLine=function(){const pos=fromPOS(),src=DB.menuSource||'Built in Tringg';
  return `<span class="small muted fx-src">${pos?'Managed in '+esc(src)+' · synced 4 min ago · read only here':'Source: '+esc(src)}</span>`+
   (/^Built/.test(src)?'':`<button class="btn btn-line btn-sm" onclick="fxChangeSrc()">Change source</button>`)+
   (pos?`<button class="btn btn-line btn-sm" ${S.menu.syncing?'disabled':''} onclick="syncMenu()">${I.sync} ${S.menu.syncing?'Syncing…':'Sync now'}</button>`:'');};

function priceCell(i,draft){const m=sizesMissing(i);
  if(m===null)return `<div class="fx-pr"><label class="fx-pl"><span>${i.v.length>1?'':'Price'}</span><input class="fx-pin" inputmode="decimal" placeholder="$ 0.00" aria-label="Price for ${esc(i.n)}" onchange="fxSetPrice('${i.id}',0,this.value)"></label></div>`;
  const g=i.pg[0];
  return `<div class="fx-pr">${i.v.map((v,k)=>{const have=i.pg.some(x=>has(x.p[k])),val=have?(i.pg.find(x=>has(x.p[k]))).p[k]:null;
    return `<span class="fx-pl">${i.v.length>1?`<span class="fx-vn">${esc(v.n)}</span>`:''}${have?`<b>${money2(val)}</b>`:`<input class="fx-pin" inputmode="decimal" placeholder="$ 0.00" aria-label="Price for ${esc(i.n)} ${esc(v.n)}" onchange="fxSetPrice('${i.id}',${k},this.value)">`}</span>`;}).join('')}${i.pg.length>1?`<span class="xs muted">${i.pg.length} price groups</span>`:''}</div>`;}

function svcChips(i,o){const sold=soldAt(i);if(!sold.length)return '<span class="stk na">Not sold</span>';
  const outs=o?[o]:sold.filter(x=>OUTLETS.some(z=>z.id===x));const off=(s)=>outs.length&&outs.every(x=>!svOn(i,x,s));
  return `<span class="fx-sv ${off('d')?'off':''}">Delivery ${off('d')?'off':'on'}</span><span class="fx-sv ${off('p')?'off':''}">Takeaway ${off('p')?'off':'on'}</span>`;}
window.svOn=(i,o,s)=>!((i.svoff||{})[o]||[]).includes(s);

function row(i,ctx){const bl=ctx.draft?itBlockers(i):[],bad=bl.length,sel=S.menu.sel.includes(i.id),tp=ctx.draft?tips(i):[];
  const status=ctx.draft?(bad?`<div class="fx-iss">${bl.map(b=>`<span>${icoS('warn',13)} ${esc(b.t)}</span>`).join('')}</div>`:`<span class="stk ok">Ready</span>${tp.length?`<span class="xs muted fx-tip">${tp.join(' · ')} (optional)</span>`:''}`)
    :(ctx.brand?`<div class="fx-st">${statusCell(i)}${svcChips(i)}</div>`:`<div class="fx-st">${soldAt(i).includes(ctx.o)?(i.oos[ctx.o]?'<span class="stk out">Out of stock</span>':'<span class="stk ok">In stock</span>')+svcChips(i,ctx.o):'<span class="stk na">Not sold here</span>'}</div>`);
  const confirm=bl.some(b=>b.k==='confirm')&&!bl.some(b=>b.k==='price');
  return `<div class="fx-r ${bad?'bad':''} ${sel?'sel':''}">
   <div class="fx-c">${ctx.brand&&ctx.edit?`<input type="checkbox" aria-label="Select ${esc(i.n)}" ${sel?'checked':''} onchange="toggleSel('${i.id}')">`:''}</div>
   <div class="fx-n">${tdot(i.type)}<button class="iname" onclick="openItem('${i.id}')">${esc(i.n)}</button> ${i.pop?pill('p-mint','Popular'):''}<div class="xs muted">${i.aka.length&&!ctx.draft?'Also: '+i.aka.map(esc).join(', '):esc(i.desc)||''}</div></div>
   <div class="fx-p">${priceCell(i,ctx.draft)}</div>
   <div class="fx-g">${grpChips(i)}</div>
   <div class="fx-s">${status}</div>
   <div class="fx-a">${confirm?`<button class="btn btn-sm btn-soft" onclick="fxOk('${i.id}')">Looks right</button>`:''}${ctx.edit?`<button class="btn btn-sm btn-line" onclick="openItem('${i.id}')">${bad&&!confirm?'Fix':'Edit'}</button>`:`<button class="btn btn-sm btn-soft" onclick="openItem('${i.id}')">View</button>`}${ctx.edit&&ctx.brand?`<button class="ib" aria-label="Delete ${esc(i.n)}" onclick="S.modal={t:'mdel',kind:'item',id:'${i.id}'};renderOverlay()">${I.x}</button>`:''}</div></div>`;}

window.mItems=function(){
  const draft=DB.menuState==='draft',brand=isBrand(),o=S.outlet,edit=editable();
  if(!DB.items.length&&!DB.cats.length)return `<div class="card"><div class="empty"><div class="empty-i">${I.menu}</div><div class="empty-t">Your menu is empty</div><div class="empty-s">Pick a source to bring your menu in.</div></div></div>`;
  if(!DB.cats.some(c=>c.id===S.menu.cat))S.menu.cat=(DB.cats[0]||{}).id;
  const q=(S.menu.q||'').trim().toLowerCase();let F=S.menu.f;
  const FL={all:['All',()=>true],fix:['Needs fixing',i=>itBlockers(i).length],tip:['Suggestions',i=>tips(i).length],oos:['Out of stock',i=>soldAt(i).some(x=>i.oos[x])],pop:['Popular',i=>i.pop]};
  if(!FL[F]||(!draft&&(F==='fix'||F==='tip')))F='all';
  const pool=DB.items.filter(i=>brand?(S.menu.lo==null||S.menu.lo==='all'||soldAt(i).includes(S.menu.lo)):soldAt(i).includes(o));
  const searching=!!q||F!=='all',list=pool.filter(i=>(searching||i.cat===S.menu.cat)&&FL[F][1](i)&&(!q||i.n.toLowerCase().includes(q)||i.aka.some(a=>a.includes(q))));
  const sel=S.menu.sel.filter(id=>list.some(i=>i.id===id));
  const chips=Object.keys(FL).filter(k=>draft?['all','fix','tip'].includes(k):['all','oos','pop'].includes(k)).map(k=>{const n=pool.filter(FL[k][1]).length;return `<button class="${F===k?'on':''} ${k==='fix'&&n?'warn':''}" aria-pressed="${F===k}" onclick="S.menu.f='${k}';render()">${FL[k][0]}<i>${n}</i></button>`;}).join('');
  const bulk=sel.length&&brand&&edit?`<div class="bulk">${sel.length} selected ${draft?`<button class="btn btn-sm btn-soft" onclick="fxOkAll()">Looks right</button>`:`<button class="btn btn-sm btn-line" onclick="openBulk()">Prices & outlets…</button>`}<select class="inp" style="height:34px;max-width:150px" onchange="bulkMove(this.value)" aria-label="Move to category"><option value="">Move to…</option>${DB.cats.map(c=>`<option value="${c.id}">${esc(c.n)}</option>`).join('')}</select><button class="btn btn-sm btn-red" onclick="S.modal={t:'mdel',kind:'bulk'};renderOverlay()">Delete</button></div>`:'';
  const cats=catTree().map(c=>{const ps=pool.filter(i=>i.cat===c.id),n=ps.length,bad=draft?ps.filter(i=>itBlockers(i).length).length:0;
    return `<button class="fx-cat ${!searching&&c.id===S.menu.cat?'on':''}" onclick="S.menu.cat='${c.id}';S.menu.f='all';S.menu.q='';render()"><span>${tdot(c.type)} ${esc(c.n)}</span>${bad?`<i class="fx-pill">${bad}</i>`:`<em>${n}</em>`}</button>`;}).join('');
  return `<div class="fx-grid"><nav class="card fx-cats" aria-label="Categories">${cats}${edit&&!draft?`<button class="btn btn-ghost btn-sm" style="width:100%;margin-top:6px" onclick="openCat()">${I.plus} Add category</button>`:''}</nav>
   <div class="card fx-list"><div class="fx-lh"><label class="lsearch fx-search"><span style="display:flex">${I.search}</span><input type="search" placeholder="Search all items or spoken names…" value="${esc(S.menu.q||'')}" oninput="S.menu.q=this.value;clearTimeout(S.menu.qt);S.menu.qt=setTimeout(render,250)"></label>${edit&&!draft&&brand?`<button class="btn btn-dark btn-sm" onclick="openItem(null,'${S.menu.cat}')">${I.plus} Add item</button>`:''}</div>
    <div class="mv-chips fx-chips" role="group" aria-label="Filter">${chips}</div>
    <div class="fx-title">${searching?list.length+' matching item'+(list.length===1?'':'s'):esc(catName(S.menu.cat))}${bulk}</div>
    <div class="fx-rows" role="list"><div class="fx-r fx-hd" aria-hidden="true"><div class="fx-c"></div><div class="fx-n">Item</div><div class="fx-p">Sizes & prices</div><div class="fx-g">Choices</div><div class="fx-s">${draft?'Status':'Status here'}</div><div class="fx-a"></div></div>
    ${list.map(i=>row(i,{draft,brand,o,edit})).join('')||`<div class="soft-empty">${F==='fix'?'Nothing left to fix here. 🎉':'Nothing matches.'}</div>`}</div></div></div>`;};

/* modifiers: groups on the left, options as list rows. Missing add-on prices are typed in place. */
window.mMods=function(){const draft=DB.menuState==='draft',edit=editable();const g=gById(S.menu.gsel)||DB.groups[0];if(g)S.menu.gsel=g.id;
  const used=g?DB.items.filter(i=>i.groups.includes(g.id)):[],def=g&&g.opts.find(o=>o.id===g.def);
  const rail=DB.groups.map(x=>{const b=draft?x.opts.filter(optNoPrice).length+((x.min>0&&!x.opts.length)?1:0):0;return `<button class="fx-cat ${g&&x.id===g.id?'on':''}" onclick="S.menu.gsel='${x.id}';render()"><span>${esc(x.n)}<small>${ruleTxt(x)}</small></span>${b?`<i class="fx-pill">${b}</i>`:`<em>${x.opts.length}</em>`}</button>`;}).join('');
  return `<div class="fx-grid"><nav class="card fx-cats" aria-label="Modifier groups">${rail}${edit&&!draft?`<button class="btn btn-ghost btn-sm" style="width:100%;margin-top:6px" onclick="openGroup()">${I.plus} New group</button>`:''}</nav>
  ${g?`<div class="card fx-list"><div class="fx-lh" style="align-items:flex-start"><div><div class="h2">${esc(g.n)}</div><div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">${pill(g.min?'p-dust':'p-grey',ruleTxt(g))}${def?pill('p-mint','Default: '+def.n):''}</div></div><div class="fx-a">${edit?`<button class="btn btn-sm btn-line" onclick="openGroup('${g.id}')">Edit group</button>`:`<span class="tag">${icoS('lock',12)} From ${esc(DB.menuSource)}</span>`}</div></div>
   <p class="small muted" style="margin:6px 0 10px">The agent says: “${esc(askText(g))}” Used by ${used.length} item${used.length===1?'':'s'}.</p>
   ${draft&&g.min>0&&!g.opts.length?`<div class="banner b-amber" style="margin-bottom:10px">${I.warn}<div><b>No options yet.</b> This choice is required, so the agent would ask a question the caller cannot answer. Add at least one option.</div></div>`:''}
   <div class="fx-rows" role="list"><div class="fx-r fx-hd fx-o" aria-hidden="true"><div class="fx-n">Option</div><div class="fx-p">Extra price</div><div class="fx-g">Allergens</div><div class="fx-s">Stock</div><div class="fx-a"></div></div>
   ${g.opts.map(x=>{const np=optNoPrice(x)&&draft;return `<div class="fx-r fx-o ${np?'bad':''}"><div class="fx-n">${tdot(x.type)}<button class="iname" onclick="openOpt('${g.id}','${x.id}')">${esc(x.n)}</button></div>
    <div class="fx-p">${np?`<input class="fx-pin" inputmode="decimal" placeholder="$ 0.00" aria-label="Extra price for ${esc(x.n)}" onchange="fxSetOpt('${x.id}',this.value)">`:`<b>${optPrice(x)}</b>`}</div><div class="fx-g small">${x.all.join(', ')||'<span class="muted">—</span>'}</div><div class="fx-s">${draft?(np?`<div class="fx-iss"><span>${icoS('warn',13)} No price</span></div>`:'<span class="stk ok">Ready</span>'):stockTxt(x)}</div>
    <div class="fx-a">${edit?`<button class="btn btn-sm btn-line" onclick="openOpt('${g.id}','${x.id}')">Edit</button><button class="ib" aria-label="Delete ${esc(x.n)}" onclick="S.modal={t:'mdel',kind:'opt',id:'${x.id}'};renderOverlay()">${I.x}</button>`:''}</div></div>`;}).join('')}</div>
   ${edit?`<button class="btn btn-soft btn-sm" style="align-self:flex-start;margin-top:10px" onclick="openOpt('${g.id}')">${I.plus} Add option</button>`:''}</div>`:`<div class="card"><div class="empty"><div class="empty-t">No choice groups</div></div></div>`}</div>`;};

/* ── the review screen ── */
function review(){const c=counts(),n=DB.items.length,nc=DB.cats.length,ng=DB.groups.length,agg=/\(uploaded\)/.test(DB.menuSource||''),cut=S.menu.cut;
  const tab=['items','mods'].includes(S.menu.tab)?S.menu.tab:'items';S.menu.tab=tab;
  const tabs=[['items','Items',c.items],['mods','Modifiers',c.mods]];
  const body=tab==='items'?mItems():mMods();
  return `<div class="scroll"><div class="page fx-page" style="padding-bottom:120px">
   <div class="fx-head"><div><h1 class="fx-h1">Review imported menu</h1><p class="fx-sub">From ${esc(DB.menuSource)} · <b>${n}</b> items · <b>${nc}</b> categories · <b>${ng}</b> modifier groups. Nothing is sold by phone until you publish.</p></div>
    <div class="fx-act"><button class="btn btn-ghost" onclick="fxDiscard()">Discard import</button><button class="btn btn-dark ${c.total?'fx-dis':''}" ${c.total?'aria-disabled="true"':''} onclick="tryPublishDraft()" title="${c.total?'Fix the '+c.total+' remaining issues first':'Publish the menu'}">Publish menu</button></div></div>
   ${agg?`<div class="scard fx-cut"><span class="fl">Phone prices</span><span class="fh">Delivery-app prices usually include a markup. Lower them for phone orders in one step.</span><div class="segp sm">${[0,10,15,20].map(x=>`<button class="${cut===x?'on':''}" onclick="applyCut(${x})">${x?'−'+x+'% on all items':'Keep app prices'}</button>`).join('')}</div></div>`:''}
   <div class="fx-tabs" role="tablist">${tabs.map(t=>`<button role="tab" aria-selected="${tab===t[0]}" class="${tab===t[0]?'on':''}" onclick="S.menu.tab='${t[0]}';S.menu.sel=[];render()">${t[1]}${t[2]?`<i class="fx-pill">${t[2]}</i>`:'<i class="fx-pill ok">✓</i>'}</button>`).join('')}<button class="u-link fx-why" onclick="fxHelp()">What blocks publishing?</button></div>
   ${body}</div></div>${progress_()}`;}
function progress_(){const c=counts(),tot=Math.max(S.menu.rv0==null?c.total:S.menu.rv0,c.total),fixed=tot-c.total,pct=tot?Math.round(fixed/tot*100):100;
  return `<div class="fx-prog" role="status" aria-live="polite"><div class="fx-pt">${c.total?`<b>${tot} issues flagged</b> · ${fixed} fixed · <b>${c.total} left</b>`:`<b>All ${tot||''} issues fixed</b> · ready to publish`}</div><div class="fx-pb"><i style="width:${pct}%"></i></div>${c.total?`<button class="btn btn-sm btn-line" onclick="fxNext()">Next issue</button>`:`<button class="btn btn-sm btn-dark" onclick="tryPublishDraft()">Publish menu</button>`}</div>`;}

const _vm=window.vMenu;
VIEWS.menu=function(){if(DB.menuState==='draft'&&!S.menu.flow)return review();return _vm.apply(this,arguments);};

/* ── availability: stock is the main control, delivery / takeaway is the service-level switch ── */
window.mAvail=function(){const o=isBrand()?S.menu.ao:S.outlet,q=(S.menu.aq||'').toLowerCase(),F=S.menu.af,ro=!editable(),O=ON(o);
  const base=DB.items.filter(i=>soldAt(i).includes(o));
  const rows=base.filter(i=>(!q||i.n.toLowerCase().includes(q))&&(F==='all'||(F==='off'?i.oos[o]:F==='svc'?(!svOn(i,o,'d')||!svOn(i,o,'p')):!i.oos[o])));
  const off=base.filter(i=>i.oos[o]).length,sv=base.filter(i=>!svOn(i,o,'d')||!svOn(i,o,'p')).length,sel=S.menu.sel.filter(id=>rows.some(i=>i.id===id));
  return `<div class="row-h"><div><div class="h1">Stock & availability</div><p class="desc" style="margin-top:4px"><b>Out of stock</b> takes an item off at this outlet, on every service, until it is back. <b>Delivery / takeaway</b> turns an item off for one service only, for example on for takeaway and off for delivery.</p></div></div>
  ${ro?`<div class="banner b-grey">${icoS('lock',16)}<div><b>Managed in ${esc(DB.menuSource)}.</b> Stock and availability come from your POS. Tringg shows them here and uses them on calls. Change them in the POS.</div></div>`:''}
  <div class="scard" style="flex-direction:row;align-items:center;gap:14px;flex-wrap:wrap;padding:16px 20px"><span class="fl">Outlet</span>${isBrand()?opBtn([o],`openOP({title:'Show stock for…',mode:'single',sel:['${o}'],apply:s=>{S.menu.ao=s[0];S.menu.sel=[]}})`,true):`<b>${esc(O.name)}</b>`}
   <span class="small muted" style="flex:1">${base.length} items sold here${off?` · <b style="color:var(--coral-700)">${off} out of stock</b>`:''}${sv?` · ${sv} limited to one service`:''}</span></div>
  <div class="fchips">${[['all','All'],['on','In stock'],['off','Out of stock'],['svc','One service off']].map(x=>`<button class="fchip ${F===x[0]?'on':''}" onclick="S.menu.af='${x[0]}';render()">${x[1]}</button>`).join('')}<label class="lsearch" style="margin:0;height:34px;flex:1;min-width:160px;max-width:300px;border-radius:999px">${I.search}<input type="search" placeholder="Search…" value="${esc(S.menu.aq||'')}" oninput="S.menu.aq=this.value;clearTimeout(S.menu.qt);S.menu.qt=setTimeout(render,250)"></label></div>
  ${sel.length&&!ro?`<div class="bulk fx-bulk"><b>${sel.length} selected</b><button class="btn btn-sm btn-dark" onclick="fxAvOpen('svc')">Delivery / takeaway on or off…</button><button class="btn btn-sm btn-line" onclick="fxAvOpen('oos')">Out of stock…</button><button class="btn btn-sm btn-soft" onclick="fxAvOpen('back')">Back in stock…</button></div>`:''}
  <div class="card fx-list"><div class="fx-rows" role="list"><div class="fx-r fx-hd fx-av" aria-hidden="true"><div class="fx-c"></div><div class="fx-n">Item</div><div class="fx-s">Stock at ${esc(O.short)}</div><div class="fx-sv2">Delivery</div><div class="fx-sv2">Takeaway</div></div>
  ${rows.map(i=>{const out=!!i.oos[o];return `<div class="fx-r fx-av ${out?'off':''}"><div class="fx-c">${ro?'':`<input type="checkbox" aria-label="Select ${esc(i.n)}" ${sel.includes(i.id)?'checked':''} onchange="toggleSel('${i.id}')">`}</div>
   <div class="fx-n">${tdot(i.type)}<b>${esc(i.n)}</b><div class="xs muted">${esc(catName(i.cat))}</div></div>
   <div class="fx-s"><button class="tog ${out?'':'on'}" ${ro?'disabled':''} role="switch" aria-checked="${!out}" aria-label="${esc(i.n)} in stock" onclick="stockHere('${i.id}','${o}')"></button><span class="fx-sl">${out?'Out of stock':'In stock'}</span>${out&&!ro?`<select class="inp" style="height:32px;max-width:190px" aria-label="Back on" onchange="itById('${i.id}').oos['${o}']=this.value"><option>Back at opening tomorrow</option><option>Back in 2 hours</option><option>Until I turn it on</option></select>`:''}</div>
   ${['d','p'].map(s=>`<div class="fx-sv2"><button class="tog ${svOn(i,o,s)&&!out?'on':''}" ${ro||out?'disabled':''} role="switch" aria-checked="${svOn(i,o,s)&&!out}" aria-label="${esc(i.n)} ${s==='d'?'delivery':'takeaway'}" onclick="fxSvTog('${i.id}','${o}','${s}')"></button><span class="fx-sl mob">${s==='d'?'Delivery':'Takeaway'}</span></div>`).join('')}</div>`;}).join('')||'<div class="soft-empty">Nothing matches.</div>'}</div></div>`;};
window.fxSvTog=function(id,o,s){const i=itById(id);i.svoff=i.svoff||{};const a=i.svoff[o]=i.svoff[o]||[];const k=a.indexOf(s);k<0?a.push(s):a.splice(k,1);render();};
window.fxAvOpen=function(act){S.modal={t:'fxav',act,ids:S.menu.sel.slice(),outs:[isBrand()?S.menu.ao:S.outlet],svc:'d',on:false};renderOverlay();};
window.fxAvApply=function(){const m=S.modal;
  m.ids.forEach(id=>{const i=itById(id);if(!i)return;m.outs.forEach(o=>{
    if(m.act==='oos'&&soldAt(i).includes(o))i.oos[o]='Back at opening tomorrow';
    if(m.act==='back')delete i.oos[o];
    if(m.act==='svc'){i.svoff=i.svoff||{};const a=i.svoff[o]=i.svoff[o]||[];(m.svc==='both'?['d','p']:[m.svc]).forEach(s=>{const k=a.indexOf(s);if(m.on&&k>=0)a.splice(k,1);if(!m.on&&k<0)a.push(s);});}});});
  const L=m.act==='oos'?'out of stock':m.act==='back'?'back in stock':(m.svc==='both'?'Delivery and takeaway':m.svc==='d'?'Delivery':'Takeaway')+' '+(m.on?'on':'off');
  S.modal=null;S.menu.sel=[];renderOverlay();render();toast(m.ids.length+' item'+(m.ids.length>1?'s':'')+': '+L+' at '+opLabel(m.outs));};

/* ── modals ── */
const _mo=window.menuOverlay;
window.menuOverlay=function(){let h=_mo.apply(this,arguments);const m=S.modal;if(!m)return h;
  const ov=inner=>`<div class="modal-ov" onclick="if(event.target===this){S.modal=null;renderOverlay()}"><div class="modal" role="dialog" aria-modal="true">${inner}</div></div>`;
  const cancel='<button class="btn btn-ghost" onclick="S.modal=null;renderOverlay()">Cancel</button>';
  if(m.t==='fxdisc')h+=ov(`<div class="t">Discard this import?</div><div class="b">The ${DB.items.length} imported items are removed and you go back to choose a menu source. Nothing was published, so nothing changes for callers.</div><div class="f">${cancel}<button class="btn btn-red" onclick="fxReset()">Discard and choose a source</button></div>`);
  if(m.t==='fxsrc')h+=ov(`<div class="t">Change menu source?</div><div class="b">The menu is a copy of <b>${esc(DB.menuSource)}</b>, so the source can’t be switched in place. Changing it discards this menu and takes you back to the sources screen. ${fromPOS()?'':'Importing from a POS later replaces this menu with the POS menu.'}<br><br>Until you publish a new menu, the agent can’t take orders.</div><div class="f">${cancel}<button class="btn btn-red" onclick="fxReset()">Discard and choose a source</button></div>`);
  if(m.t==='fxhelp')h+=ov(`<div class="t">What blocks publishing</div><div class="b">An incomplete menu is no use to the agent, and it may guess. So we only flag what the agent needs to take an order. Everything else is yours to decide.</div>
   <div class="fx-bl">${BLOCK.map(b=>`<div><span class="ck-id">${b[0]}</span><div><b>${b[1]}</b><span>${b[2]}</span></div></div>`).join('')}</div>
   <div class="b" style="margin-top:12px"><b>Never blocks:</b> descriptions, veg / non-veg, allergens, possible duplicates, alcohol rules and photos. They show as optional suggestions.</div><div class="f"><button class="btn btn-dark" onclick="S.modal=null;renderOverlay()">Got it</button></div>`);
  if(m.t==='fxav'){const title=m.act==='svc'?'Delivery / takeaway on or off':m.act==='oos'?'Mark out of stock':'Mark back in stock';
   h+=ov(`<div class="t">${title}</div><div class="b" style="margin-top:-8px">${m.ids.length} item${m.ids.length>1?'s':''}: ${m.ids.map(id=>esc((itById(id)||{}).n)).slice(0,4).join(', ')}${m.ids.length>4?' and '+(m.ids.length-4)+' more':''}</div>
   ${m.act==='svc'?`<div class="field"><span class="fl">Service</span><div class="segp sm">${[['d','Delivery'],['p','Takeaway'],['both','Both']].map(x=>`<button class="${m.svc===x[0]?'on':''}" onclick="S.modal.svc='${x[0]}';renderOverlay()">${x[1]}</button>`).join('')}</div></div>
    <div class="field"><span class="fl">Set to</span><div class="segp sm"><button class="${m.on?'on':''}" onclick="S.modal.on=true;renderOverlay()">On</button><button class="${!m.on?'on':''}" onclick="S.modal.on=false;renderOverlay()">Off</button></div></div>`:`<div class="b">Out of stock takes the item off every service at the outlets below until it is back.</div>`}
   <div class="field"><span class="fl">At which outlets</span>${opBtn(m.outs,`openOP({title:'Apply at which outlets?',sel:S.modal.outs,apply:s=>{S.modal.outs=s}})`)}</div>
   <div class="f">${cancel}<button class="btn btn-dark" onclick="fxAvApply()">Apply</button></div>`);}
  return h;};
})();
