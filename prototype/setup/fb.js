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

function chipTxt(i){const g=i.groups.map(x=>(gById(x)||{}).n).filter(Boolean);return g.length?'Choices: '+g.map(esc).join(', '):'';}
function row(i,ctx){const bl=ctx.draft?itBlockers(i):[],bad=bl.length,sel=S.menu.sel.includes(i.id),tp=ctx.draft?tips(i):[];
  const status=ctx.draft?(bad?`<div class="fx-iss">${bl.map(b=>`<span>${icoS('warn',13)} ${esc(b.t)}</span>`).join('')}</div>`:`<span class="stk ok">Ready</span>${tp.length?`<div class="xs muted fx-tip">${tp.join(' · ')} (optional)</div>`:''}`)
    :(ctx.brand?`<div class="fx-st">${statusCell(i)}${svcChips(i)}</div>`:`<div class="fx-st">${soldAt(i).includes(ctx.o)?(i.oos[ctx.o]?'<span class="stk out">Out of stock</span>':'<span class="stk ok">In stock</span>')+svcChips(i,ctx.o):'<span class="stk na">Not sold here</span>'}</div>`);
  const confirm=bl.some(b=>b.k==='confirm')&&!bl.some(b=>b.k==='price');
  return `<tr class="${bad?'bad':''} ${sel?'sel':''}">
   <td class="fx-tc">${ctx.brand&&ctx.edit?`<input type="checkbox" aria-label="Select ${esc(i.n)}" ${sel?'checked':''} onchange="toggleSel('${i.id}')">`:''}</td>
   <td class="fx-tn"><div>${tdot(i.type)}<button class="iname" onclick="openItem('${i.id}')">${esc(i.n)}</button> ${i.pop?pill('p-mint','Popular'):''}</div><div class="xs muted">${i.aka.length&&!ctx.draft?'Also: '+i.aka.map(esc).join(', '):esc(i.desc)||''}</div><div class="xs muted fx-inl">${chipTxt(i)}</div></td>
   <td class="fx-tp">${priceCell(i,ctx.draft)}</td>
   <td class="fx-tg">${grpChips(i)}</td>
   <td class="fx-ts">${status}<div class="fx-ta">${confirm?`<button class="btn btn-sm btn-soft" onclick="fxOk('${i.id}')">Looks right</button>`:''}${ctx.edit?`<button class="btn btn-sm btn-line" onclick="openItem('${i.id}')">${bad&&!confirm?'Fix':'Edit'}</button>`:`<button class="btn btn-sm btn-soft" onclick="openItem('${i.id}')">View</button>`}${ctx.edit&&ctx.brand?`<button class="ib" aria-label="Delete ${esc(i.n)}" onclick="S.modal={t:'mdel',kind:'item',id:'${i.id}'};renderOverlay()">${I.x}</button>`:''}</div></td></tr>`;}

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
    <div class="fx-tw"><table class="fx-t"><colgroup><col class="c-c"><col class="c-n"><col class="c-p"><col class="c-g"><col class="c-s"></colgroup><thead><tr><th class="fx-tc"></th><th>Item</th><th>Sizes & prices</th><th class="fx-tg">Choices</th><th>${draft?'Status':'Status here'}</th></tr></thead><tbody>
    ${list.map(i=>row(i,{draft,brand,o,edit})).join('')}</tbody></table>${list.length?'':`<div class="soft-empty">${F==='fix'?'Nothing left to fix here.':'Nothing matches.'}</div>`}</div></div></div>`;};

/* modifiers: groups on the left, options as list rows. Missing add-on prices are typed in place. */
window.mMods=function(){const draft=DB.menuState==='draft',edit=editable();const g=gById(S.menu.gsel)||DB.groups[0];if(g)S.menu.gsel=g.id;
  const used=g?DB.items.filter(i=>i.groups.includes(g.id)):[],def=g&&g.opts.find(o=>o.id===g.def);
  const rail=DB.groups.map(x=>{const b=draft?x.opts.filter(optNoPrice).length+((x.min>0&&!x.opts.length)?1:0):0;return `<button class="fx-cat ${g&&x.id===g.id?'on':''}" onclick="S.menu.gsel='${x.id}';render()"><span>${esc(x.n)}<small>${ruleTxt(x)}</small></span>${b?`<i class="fx-pill">${b}</i>`:`<em>${x.opts.length}</em>`}</button>`;}).join('');
  return `<div class="fx-grid"><nav class="card fx-cats" aria-label="Modifier groups">${rail}${edit&&!draft?`<button class="btn btn-ghost btn-sm" style="width:100%;margin-top:6px" onclick="openGroup()">${I.plus} New group</button>`:''}</nav>
  ${g?`<div class="card fx-list"><div class="fx-lh" style="align-items:flex-start"><div><div class="h2">${esc(g.n)}</div><div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">${pill(g.min?'p-dust':'p-grey',ruleTxt(g))}${def?pill('p-mint','Default: '+def.n):''}</div></div><div class="fx-a">${edit?`<button class="btn btn-sm btn-line" onclick="openGroup('${g.id}')">Edit group</button>`:`<span class="tag">${icoS('lock',12)} From ${esc(DB.menuSource)}</span>`}</div></div>
   <p class="small muted" style="margin:6px 0 10px">The agent says: “${esc(askText(g))}” Used by ${used.length} item${used.length===1?'':'s'}.</p>
   ${draft&&g.min>0&&!g.opts.length?`<div class="banner b-amber" style="margin-bottom:10px">${I.warn}<div><b>No options yet.</b> This choice is required, so the agent would ask a question the caller cannot answer. Add at least one option.</div></div>`:''}
   <div class="fx-tw"><table class="fx-t fx-tm"><colgroup><col class="m-n"><col class="m-p"><col class="m-g"><col class="m-s"></colgroup><thead><tr><th>Option</th><th>Extra price</th><th class="fx-tg">Allergens</th><th>Status</th></tr></thead><tbody>
   ${g.opts.map(x=>{const np=optNoPrice(x)&&draft;return `<tr class="${np?'bad':''}"><td class="fx-tn">${tdot(x.type)}<button class="iname" onclick="openOpt('${g.id}','${x.id}')">${esc(x.n)}</button></td>
    <td class="fx-tp">${np?`<input class="fx-pin" inputmode="decimal" placeholder="$ 0.00" aria-label="Extra price for ${esc(x.n)}" onchange="fxSetOpt('${x.id}',this.value)">`:`<b>${optPrice(x)}</b>`}</td><td class="fx-tg small">${x.all.join(', ')||'<span class="muted">—</span>'}</td><td class="fx-ts">${draft?(np?`<div class="fx-iss"><span>${icoS('warn',13)} No price</span></div>`:'<span class="stk ok">Ready</span>'):stockTxt(x)}
    <div class="fx-ta">${edit?`<button class="btn btn-sm btn-line" onclick="openOpt('${g.id}','${x.id}')">Edit</button><button class="ib" aria-label="Delete ${esc(x.n)}" onclick="S.modal={t:'mdel',kind:'opt',id:'${x.id}'};renderOverlay()">${I.x}</button>`:''}</div></td></tr>`;}).join('')}</tbody></table></div></div>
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
  <div class="card fx-list"><div class="fx-tw"><table class="fx-t fx-ta2"><colgroup><col class="a-c"><col class="a-n"><col class="a-s"><col class="a-d"><col class="a-d"></colgroup><thead><tr><th class="fx-tc"></th><th>Item</th><th>Stock at ${esc(O.short)}</th><th>Delivery</th><th>Takeaway</th></tr></thead><tbody>
  ${rows.map(i=>{const out=!!i.oos[o];return `<tr class="${out?'off':''}"><td class="fx-tc">${ro?'':`<input type="checkbox" aria-label="Select ${esc(i.n)}" ${sel.includes(i.id)?'checked':''} onchange="toggleSel('${i.id}')">`}</td>
   <td class="fx-tn">${tdot(i.type)}<b>${esc(i.n)}</b><div class="xs muted">${esc(catName(i.cat))}</div></td>
   <td class="fx-tsv"><div class="fx-sw"><button class="tog ${out?'':'on'}" ${ro?'disabled':''} role="switch" aria-checked="${!out}" aria-label="${esc(i.n)} in stock" onclick="stockHere('${i.id}','${o}')"></button><span class="fx-sl">${out?'Out of stock':'In stock'}</span></div>${out&&!ro?`<select class="inp" style="height:32px;max-width:190px;margin-top:6px" aria-label="Back on" onchange="itById('${i.id}').oos['${o}']=this.value"><option>Back at opening tomorrow</option><option>Back in 2 hours</option><option>Until I turn it on</option></select>`:''}</td>
   ${['d','p'].map(s=>`<td class="fx-tsv" data-l="${s==='d'?'Delivery':'Takeaway'}"><div class="fx-sw"><button class="tog ${svOn(i,o,s)&&!out?'on':''}" ${ro||out?'disabled':''} role="switch" aria-checked="${svOn(i,o,s)&&!out}" aria-label="${esc(i.n)} ${s==='d'?'delivery':'takeaway'}" onclick="fxSvTog('${i.id}','${o}','${s}')"></button></div></td>`).join('')}</tr>`;}).join('')}</tbody></table>${rows.length?'':'<div class="soft-empty">Nothing matches.</div>'}</div></div></div>`;};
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

/* ═══════════ Settings: taxes (full page, reuse), payments (Stripe first, advanced rules), ordering cutoff vs real pre-orders ═══════════ */
(function(){
const sn=id=>{try{return ON(id).short||ON(id).name}catch(e){return id}};
const outletName=()=>S.outlet==='all'?'All outlets':sn(S.outlet);
const money=v=>'$'+(+v).toFixed(2).replace(/\.00$/,'');
const seg=(items,cur,fn)=>`<div class="os-seg">${items.map(x=>`<button class="${cur===x[0]?'on':''}" onclick="${fn}('${x[0]}')">${x[1]}</button>`).join('')}</div>`;
const field=(l,h,c)=>`<div class="pg-r"><div><b>${l}</b>${h?`<span>${h}</span>`:''}</div><div class="pg-c">${c}</div></div>`;
const back=(label,fn)=>`<button class="u-link fx-back" onclick="${fn}">‹ ${label}</button>`;

/* ── Taxes ── */
const TXD=()=>({id:'new',type:'Tax',n:'',on:'Item',base:'Subtotal − discount',calc:'Additive',vt:'%',v:'',ch:'both',delfee:false,outs:S.outlet==='all'?OIDS():[S.outlet]});
window.fxTaxEdit=function(id){S.fxTax=id==='new'?TXD():Object.assign({},DB.taxes.find(t=>t.id===id),{outs:DB.taxes.find(t=>t.id===id).outs.slice()});render();};
window.fxTaxSet=function(k,v){S.fxTax[k]=v;render();};
window.fxTaxIn=function(k,v){S.fxTax[k]=v;};
window.fxTaxOut=function(o){const a=S.fxTax.outs,i=a.indexOf(o);i<0?a.push(o):a.splice(i,1);render();};
window.fxTaxCancel=function(){S.fxTax=null;render();};
window.fxTaxSave=function(){const t=S.fxTax;if(!String(t.n).trim()){toast('Name the tax');return;}if(t.v===''||isNaN(+t.v)||+t.v<0){toast('Add a value. 0 is fine.');return;}if(!t.outs.length){toast('Pick at least one outlet');return;}
  const o=Object.assign({},t,{v:+t.v});const k=DB.taxes.findIndex(x=>x.id===t.id);if(t.id==='new'){o.id='t'+Date.now();DB.taxes.push(o);}else DB.taxes[k]=o;
  DB.taxOk=true;S.fxTax=null;toast('Tax saved.');render();};
window.fxTaxDel=function(id){DB.taxes=DB.taxes.filter(t=>t.id!==id);S.fxTax=null;toast('Tax removed.');render();};
window.fxTaxReuse=function(){const o=S.outlet;DB.taxes.forEach(t=>{if(!t.outs.includes(o))t.outs.push(o);});DB.taxReuse=DB.taxReuse||{};DB.taxReuse[o]=true;DB.taxOk=true;toast('Using the brand’s taxes at '+sn(o)+'.');render();};
function taxForm(){const t=S.fxTax,isNew=t.id==='new',one=S.outlet!=='all';
  const sec=(n,h,b)=>`<section class="fx-fs"><div class="fx-fh"><i>${n}</i><div><b>${h[0]}</b><span>${h[1]}</span></div></div>${b}</section>`;
  return back('Taxes','fxTaxCancel()')+sH(isNew?'Add tax':'Edit '+esc(t.n||'tax'),'Taxes are created for the brand. The agent reads the total back to callers, including these.',S.outlet==='all'?'all':'')+
  `<div class="scard fx-form">`+
  sec(1,['What is it','A tax is what the guest owes the government. A charge is something you add.'],`<div class="fx-fg"><div class="fx-tg"><span class="fx-lb">Type</span>${seg([['Tax','Tax'],['Charge','Charge']],t.type,'fxTaxSet.bind(null,\'type\')')}</div></div><div class="fx-two one"><label>Name<input class="inp" value="${esc(t.n)}" placeholder="e.g. Chicago restaurant tax" oninput="fxTaxIn('n',this.value)"></label></div>`)+
  sec(2,['How much','Delivery fees are not added here. They are set per zone.'],`<div class="fx-fg"><div class="fx-tg"><span class="fx-lb">Value type</span>${seg([['%','Percentage'],['flat','Flat amount']],t.vt,'fxTaxSet.bind(null,\'vt\')')}</div><div class="fx-tg"><span class="fx-lb">Applied on</span>${seg([['Item','Each item'],['Order','Whole order']],t.on,'fxTaxSet.bind(null,\'on\')')}</div><div class="fx-tg"><span class="fx-lb">Calculation</span>${seg([['Additive','On top'],['Inclusive','Included']],t.calc,'fxTaxSet.bind(null,\'calc\')')}</div></div>
   <div class="fx-two"><label>${t.vt==='%'?'Percent':'Amount ($)'}<input class="inp" inputmode="decimal" value="${t.v}" oninput="fxTaxIn('v',this.value)"></label><label>Calculated on<select class="inp" onchange="fxTaxIn('base',this.value)">${['Subtotal','Subtotal − discount'].map(x=>`<option ${t.base===x?'selected':''}>${x}</option>`).join('')}</select></label></div>
   <label class="fx-chk"><input type="checkbox" ${t.delfee?'checked':''} onchange="fxTaxIn('delfee',this.checked)"> Also charge it on the delivery fee</label>`)+
  sec(3,['Where it applies','Channel and outlets.'],`<div class="fx-two"><label>Channel<select class="inp" onchange="fxTaxIn('ch',this.value)">${Object.entries(CH).map(([v,x])=>`<option value="${v}" ${t.ch===v?'selected':''}>${x}</option>`).join('')}</select></label>
   <div><span class="fx-lb">Outlets</span>${one?`<div class="tag">${esc(sn(S.outlet))} only</div>`:`<div class="dchips">${OUTLETS.map(o=>`<button class="${t.outs.includes(o.id)?'on':''}" onclick="fxTaxOut('${o.id}')">${esc(o.short)}</button>`).join('')}</div>`}</div></div>`)+
  `<div class="os-f"><button class="ts-btn" onclick="fxTaxSave()">${isNew?'Add tax':'Save tax'}</button><button class="btn btn-line" onclick="fxTaxCancel()">Cancel</button>${isNew?'':`<button class="ts-link" style="margin-left:auto" onclick="fxTaxDel('${t.id}')">Remove tax</button>`}</div></div>`;}
window.fxTaxPage=function(){if(S.fxTax)return taxForm();
  const all=S.outlet==='all',multi=OUTLETS.length>1,id=S.outlet,list=all?DB.taxes:DB.taxes.filter(t=>t.outs.includes(id));
  const reuse=!all&&multi&&DB.taxes.length&&!(DB.taxReuse||{})[id]&&!list.length;
  const chS=t=>({'Delivery + Pickup':'Delivery & pickup','Delivery':'Delivery only','Pickup':'Pickup only'})[CH[t.ch]]||CH[t.ch];
  const scope=t=>!(all&&multi)?'':(t.outs.length===OUTLETS.length?'<em class="tx-sc" title="Applies to every outlet">All outlets</em>':'<em class="tx-sc" title="'+esc(t.outs.map(sn).join(', '))+'">'+(t.outs.length<=2?esc(t.outs.map(sn).join(', ')):t.outs.length+' outlets')+'</em>');
  const row=t=>`<div class="pg-r tx-row"><div><b>${esc(t.n)}</b><span>${t.calc==='Additive'?'Added on top':'Included in price'} · ${chS(t)}</span></div><div class="pg-c tx-c"><strong class="tx-v">${t.vt==='%'?t.v+'%':money(t.v)}</strong>${scope(t)}<button class="btn btn-line btn-sm" onclick="fxTaxEdit('${t.id}')">Edit</button></div></div>`;
  let h=sH('Taxes',all?'Set once for the brand. New outlets start with these.':'What is added to an order at '+esc(sn(id))+'.',all?'all':'');
  if(reuse)h+=`<div class="scard fx-reuse"><div class="fx-fh"><i>↻</i><div><b>These taxes already exist for your brand</b><span>They were set up with your first outlet. Reuse them at ${esc(sn(id))}, or add different ones here.</span></div></div>${DB.taxes.map(row).join('').replace(/<div class="pg-c">.*?<\/div>/gs,'<div class="pg-c"></div>')}<div class="os-f"><button class="ts-btn" onclick="fxTaxReuse()">Reuse these taxes</button><button class="btn btn-line" onclick="fxTaxEdit('new')">Add a different tax</button></div></div>`;
  else h+=`<div class="scard">${list.length?list.map(row).join(''):`<div class="pg-r"><div><b>No tax added yet</b><span>Add the tax you charge. The agent reads the total, including tax, back to callers.</span></div></div>`}
   <div class="os-f"><button class="${list.length?'btn btn-line':'ts-btn'}" onclick="fxTaxEdit('new')">+ Add tax</button>${list.length&&!DB.taxOk?'<button class="ts-btn" onclick="JR.osTaxOk()">Taxes look right</button>':''}${!list.length&&!DB.taxOk?'<button class="ts-link" onclick="JR.osNoTax()">We charge no tax</button>':''}</div>${!all&&multi&&(DB.taxReuse||{})[id]?`<p class="os-hint"><span class="stk ok">Reusing brand taxes</span> Change them in All outlets to update every outlet.</p>`:''}</div>
   <p class="os-hint">Taxes will later come from your POS. Until then they are created here.</p>`;
  return h;};

/* ── Payments ── */
window.fxStripeGo=function(){S.fxStripe=true;render();};
window.fxStripeBack=function(){S.fxStripe=false;render();};
window.fxStripeSend=function(){DB.stripe='pending';S.fxStripe=false;toast('Details sent to Stripe for verification');render();};
window.fxStripeOk=function(){DB.stripe='active';toast('Stripe verified (prototype)');render();};
window.fxPayAdv=function(){S.fxPayAdv=!S.fxPayAdv;render();};
window.fxPayLook=function(){const e=pe();if(e.mode!=='store'&&DB.stripe!=='active'){toast('Connect Stripe first, or switch to cash only');return;}JR.payOk();};
function pe(){const o=S.outlet,ov=o!=='all'&&OUTLETS.length>1&&DB.payOv[o],pk=DB.payPick;return {mode:ov?ov.pick:(pk.call&&pk.store?'both':pk.call?'online':'store'),cod:ov?ov.cod:DB.cod,ov:!!ov};}
function stripePage(){const steps=[['Business details','Legal name, address and EIN.'],['Identity check','Owner ID. Stripe does this check, we never see it.'],['Bank account','Where card payouts go.']];
  return back('Payments','fxStripeBack()')+sH('Connect Stripe','Card payments go straight to your own Stripe account. Tringg never holds your money.','')+
  `<div class="scard"><div class="fx-st">${steps.map((s,i)=>`<div class="fx-fh"><i>${i+1}</i><div><b>${s[0]}</b><span>${s[1]}</span></div></div>`).join('')}</div><p class="small muted">Takes about 10 minutes. Verification takes 1 to 3 business days. You can keep setting up meanwhile, but callers can’t pay by card until Stripe approves.</p><div class="os-f"><button class="ts-btn" onclick="fxStripeSend()">Continue to Stripe</button><button class="btn btn-line" onclick="fxStripeBack()">Not now</button></div></div>`;}
window.fxPayPage=function(){if(S.fxStripe)return stripePage();
  const all=S.outlet==='all',multi=OUTLETS.length>1,e=pe(),c=e.cod,st=DB.stripe||'none',cardOn=e.mode!=='store';
  const inh=!all&&multi?'<div class="inh">'+(e.ov?'<span class="stk part">Own setting</span><span>Different from all outlets.</span><button class="ts-link" onclick="JR.osResetPay(\''+S.outlet+'\')">Use all outlets</button>':'<span class="stk ok">Same as all outlets</span><span>Changing anything here makes it this outlet’s own setting.</span>')+'</div>':'';
  const sw=(on,fn,dis,l)=>`<button class="sw" role="switch" aria-checked="${on}" aria-label="${l}" ${dis?'disabled':''} onclick="${fn}"><i></i><span>${on?'On':'Off'}</span></button>`;
  const grp=(t,d,b)=>`<section class="pg-g"><div class="pg-gh"><b>${t}</b><span>${d}</span></div>${b}</section>`;
  const stripe=st==='active'?`${field('Stripe','Your Stripe account is connected. Payouts go to your bank.','<span class="stk ok">Connected</span>')}`
   :st==='pending'?`${field('Stripe','Stripe is verifying your details. This takes 1 to 3 business days.','<span class="stk part">Verifying</span><button class="btn btn-line btn-sm" onclick="fxStripeOk()">Simulate approval</button>')}`
   :`${field('Stripe','Needed to take cards. Without it callers can only pay cash.','<button class="ts-btn sm" onclick="fxStripeGo()">Connect Stripe</button>')}`;
  const warn=cardOn&&st!=='active'?`<div class="banner b-amber" style="margin:10px 0">${I.warn}<div><b>Card payments are not live yet.</b> ${st==='pending'?'Waiting for Stripe to verify you.':'Connect Stripe so callers can pay by link.'} Orders can’t be taken by card until then.</div></div>`:'';
  const cash=c.capOn||c.repeatOn,rs=!cash?'Delivery is paid online only.':c.capOn&&c.repeatOn?'Cash on delivery only for repeat customers or new customers under '+money(c.cap)+'. Everyone else pays online.':c.capOn?'Cash on delivery for orders up to '+money(c.cap)+'. Others pay online.':'Cash on delivery for repeat customers. New customers pay online.';
  const adv=`<section class="pg-g"><button class="fx-advh" aria-expanded="${!!S.fxPayAdv}" onclick="fxPayAdv()"><div><b>Advanced</b><span>Cash limits for delivery and what happens to unpaid orders</span></div><i>${S.fxPayAdv?'Hide':'Show'}</i></button>${S.fxPayAdv?`<div class="fx-advb">
    ${field('Cash up to a total','Delivery cash is allowed for orders up to this amount.','<span class="os-num"><em>$</em><input type="number" min="1" value="'+c.cap+'" '+(c.capOn?'':'disabled')+' aria-label="Cash limit" onchange="JR.paySet(\'cap\',+this.value||0)"></span>'+sw(!!c.capOn,"JR.paySet('capOn',"+!c.capOn+")",false,'Cash limit'))}
    ${field('Repeat customers','Cash on delivery is allowed once they have completed this many orders here.','<span class="os-num"><input type="number" min="1" value="'+c.repeatN+'" '+(c.repeatOn?'':'disabled')+' aria-label="Orders needed" onchange="JR.paySet(\'repeatN\',Math.max(1,+this.value||1))"><em>orders</em></span>'+sw(!!c.repeatOn,"JR.paySet('repeatOn',"+!c.repeatOn+")",false,'Repeat customers'))}
    <p class="pg-n"><b>Result:</b> ${rs}</p>
    ${field('Unpaid delivery','When the pay link expires: switch to cash, only if the order meets the cash rules. Otherwise it is cancelled.',sw(DB.payFall.dl&&cash,"JR.paySet('dl',"+!DB.payFall.dl+")",!cash,'Unpaid delivery'))}
    ${field('Unpaid pickup: accept anyway','Keep the order and let the customer pay at pickup when the link is not paid. <b>Not built in the agent yet.</b>','<span class="stk na">Planned</span>')}</div>`:''}</section>`;
  return sH('Payments',all?'Set once for the whole brand. Every outlet uses them unless it has its own.':(multi?'How customers pay at '+esc(sn(S.outlet))+'.':'How customers pay.'),all?'all':'')+inh+
   `<div class="scard pg-s">`+grp('Card payments','Stripe is required to take cards.',stripe+warn)+
   grp('Payment options','Pickup and delivery are set separately.',field('Pickup','Card link by text, cash at pickup, or both.',seg([['online','Card link'],['store','At pickup'],['both','Both']],e.mode,'JR.paySet.bind(null,\'mode\')'))+field('Delivery','Paid online by default. Cash only under the advanced rules.',cash?'<span class="stk part">Cash allowed in some cases</span>':'<span class="stk ok">Online only</span>'))+
   adv+(DB.payOk?'':`<div class="os-f"><button class="ts-btn" ${cardOn&&st!=='active'?'aria-disabled="true" style="opacity:.5"':''} onclick="fxPayLook()">Payments look right</button></div>`)+`</div>`;};

/* ── Pickup & delivery: one card per service (variation B) ── */
window.fxSvcCards=function(P,saveLabel,extra){
 const d=P.osSvcDef(),pick=P.osg('pick',d.pick?'1':'0')==='1',del=P.osg('del',d.del?'1':'0')==='1',many=OUTLETS.length>1,all=S.outlet==='all'&&many,prep=P.osg('prep',d.prep);
 const hd=(t,ds,sw)=>`<div class="fx-sh"><div><b>${t}</b><span>${ds}</span></div>${sw}</div>`;
 const hear=t=>`<div class="fx-hear"><b>Callers hear</b>“${t}”</div>`;
 const pk=`<div class="scard fx-svc ${pick?'':'off'}">${hd('Pickup','Customers collect at the counter.',P.osSw('pick',pick))}${pick?`<label class="fx-lb">Ready in${P.osNum('prep',d.prep,'min',5)}</label>${hear('Your order will be ready in about '+(+prep||20)+' minutes.')}`:'<p class="fx-offn">Pickup is off. The agent will not offer it.</p>'}</div>`;
 const warn=del&&!P.deliveryPayable()?'<div class="os-warn"><div><b>Delivery can’t be paid for yet.</b><span>Connect payments or allow cash first.</span></div><button class="btn btn-line btn-sm" onclick="JR.osToPay()">Go to Payments</button></div>':'';
 const dl=`<div class="scard fx-svc ${del?'':'off'}">${hd('Delivery','A driver brings it to the door.',P.osSwDel(del))}${del?warn+`<p class="fx-hint">${all?'Fee, minimum order and time are set per zone, in each outlet’s own view.':'Fee, minimum order and delivery time are set for each zone in the delivery area below.'}</p>${hear('Delivery depends on your address. I will tell you the fee and the time.')}`:'<p class="fx-offn">Delivery is off. Callers are offered pickup.</p>'}</div>`;
 let sc='';
 if(all){const k=P.osg('scope','all'),pks=P.osv().picks||[];
  sc='<div class="scard fx-scope"><div class="os-r os-scope"><div><b>Apply to</b></div><div class="os-c"><div class="os-seg"><button class="'+(k==='all'?'on':'')+'" onclick="JR.osSet(\'scope\',\'all\')">All '+OUTLETS.length+' outlets</button><button class="'+(k==='pick'?'on':'')+'" onclick="JR.osSet(\'scope\',\'pick\')">Only some</button></div></div></div>'+(k==='pick'?'<div class="os-chips">'+OUTLETS.map(o=>'<button class="ch-chip '+(pks.includes(o.id)?'on':'')+'" onclick="JR.osPickO(\''+o.id+'\')">'+esc(o.short)+'</button>').join('')+'</div>':'')+'</div>';}
 else if(many)sc='<p class="os-hint">Changes here apply to <b>'+esc(sn(S.outlet))+'</b> only.</p>';
 return '<div class="fx-svcg">'+pk+dl+'</div>'+sc+(extra||'')+'<div class="os-f"><button class="ts-btn" onclick="JR.osSaveSvc()">'+(saveLabel||'Save')+'</button></div>';};
/* ── Delivery zones: map first (variation C) ── */
window.fxZoneSel=function(id,i){S.fxZsel=S.fxZsel||{};S.fxZsel[id]=i;render();};
window.fxZones=function(id,P){
 const m=DB.deliveryMode[id],z=DB.zones[id]||[],r=(DB.svc[id]||{}).rad||{};
 const L=m==='zones'&&z.length?z.map(q=>({c:q.c||'#4FC2B4',n:q.n,mi:P.zoneMi(q)||0,fee:q.fee,min:q.min,eta:q.eta})):[{c:'#4FC2B4',n:'Within '+(r.mi||'—')+' mi',mi:+r.mi||0,fee:r.fee||0,min:r.min||0,eta:r.eta}];
 const sel=Math.min(((S.fxZsel||{})[id])||0,L.length-1),mx=Math.max(1,...L.map(x=>x.mi||0));
 const rings=L.map((x,i)=>({x,i,r:x.mi?36+104*x.mi/mx:60+i*30})).sort((a,b)=>b.r-a.r);
 const svg='<svg viewBox="0 0 300 300" role="img" aria-label="Delivery zones around the outlet">'+rings.map(o=>`<circle cx="150" cy="150" r="${o.r.toFixed(1)}" fill="${o.x.c}" fill-opacity="${o.i===sel?.34:.16}" stroke="${o.x.c}" stroke-width="${o.i===sel?3:1.5}" onclick="fxZoneSel('${id}',${o.i})" style="cursor:pointer"><title>${esc(o.x.n)}</title></circle>`).join('')+'<circle cx="150" cy="150" r="6" fill="#111"/><text x="150" y="172" text-anchor="middle" font-size="11" font-family="Poppins,sans-serif" fill="#111">'+esc((()=>{try{return ON(id).short}catch(e){return id}})())+'</text></svg>';
 const f=(k,v)=>`<div><span>${k}</span><b>${v}</b></div>`;
 const list=L.map((x,i)=>i===sel?`<div class="fx-zi on"><div class="fx-zn"><span class="zl-s" style="background:${x.c}"></span><b>${esc(x.n)}</b></div><div class="fx-zg">${x.mi?f('Reaches','up to '+x.mi.toFixed(1)+' mi'):''}${f('Delivery fee',x.fee?money(x.fee):'Free')}${f('Minimum',x.min?money(x.min):'None')}${x.eta?f('Time',x.eta+' min'):''}</div></div>`:`<button class="fx-zi" onclick="fxZoneSel('${id}',${i})"><div class="fx-zn"><span class="zl-s" style="background:${x.c}"></span><b>${esc(x.n)}</b></div><span class="muted">${x.fee?money(x.fee):'Free'} fee · ${x.min?money(x.min)+' min':'no minimum'}${x.eta?' · '+x.eta+' min':''}</span></button>`).join('');
 return `<div class="fx-zmap"><div class="fx-map">${svg}</div><div class="fx-zl">${list}</div></div>`;};
/* ── Advanced settings: accepting orders, ordering cutoff, real pre-orders, large orders ── */
window.fxPre=function(o,k,v){const p=DB.pre[o]=DB.pre[o]||{on:false};if(k==='on')p.on=!p.on;else if(k==='svc'){p[v]=p[v]===false?true:false;}else p[k]=v;render();};
window.fxWin=function(o,i,k,v){const p=DB.pre[o];if(k==='add')p.wins.push({a:'17:00',b:'21:00'});else if(k==='del')p.wins.splice(i,1);else p.wins[i][k]=v;render();};
window.fxCut=function(o,v){if(o==='all')DB.cutAll=v;else DB.oh[o].cut=v;render();};
window.fxMorePage=function(){const A=S.outlet==='all',o=A?null:S.outlet,aaOn=A?DB.aaDefault:!!DB.autoAccept[o];
  const pr=o?(DB.pre[o]=Object.assign({on:false,days:3,lead:60,pk:true,dl:true,slot:30,wins:[{a:'11:00',b:'15:00'},{a:'17:00',b:'22:00'}]},DB.pre[o]||{})):{};
  const cut=A?(DB.cutAll||15):((DB.oh[o]||{}).cut||15);
  const sec=k=>{try{return CHP.secHtml(k);}catch(e){return '';}};
  const cutBody=`<p class="small muted" style="margin:0 0 10px">Stops new orders shortly before the outlet closes, so the kitchen isn’t handed an order it can’t make. This is not a pre-order.</p>`+field('Stop taking orders','before closing time',`<select class="inp sm" onchange="fxCut('${A?'all':o}',+this.value)">${[0,15,30,45,60].map(x=>`<option value="${x}" ${cut===x?'selected':''}>${x?x+' min':'At closing'}</option>`).join('')}</select>`);
  const t=(k,v)=>`onchange="fxPre('${o}','${k}',${typeof v==='string'?'this.value':'+this.value'})"`;
  const preBody=A?'<p class="small muted">Pre-orders are set for each outlet. Pick an outlet to change them.</p>':
   `<p class="small muted" style="margin:0 0 10px">A pre-order is an order for a future day and time, for example delivery or pickup at exactly 6:30 PM on Saturday. The agent asks “for which day and time?” and the order lands in Orders marked with that time.</p>`+
   field('Allow pre-orders','Customers can order for a future day and time.',`<button class="sw" role="switch" aria-checked="${!!pr.on}" onclick="fxPre('${o}','on')"><i></i><span>${pr.on?'On':'Off'}</span></button>`)+
   (pr.on?field('For','Which services take pre-orders.',`<div class="dchips">${[['pk','Pickup'],['dl','Delivery']].map(x=>`<button class="${pr[x[0]]!==false?'on':''}" onclick="fxPre('${o}','svc','${x[0]}')">${x[1]}</button>`).join('')}</div>`)+
   field('How far ahead','The furthest day a customer can order for.',`<select class="inp sm" ${t('days',1)}>${[1,2,3,5,7,14].map(x=>`<option value="${x}" ${pr.days===x?'selected':''}>${x} day${x>1?'s':''}</option>`).join('')}</select>`)+
   field('Earliest time','Shortest notice you need before a pre-order.',`<select class="inp sm" ${t('lead',1)}>${[[30,'30 min'],[60,'1 hour'],[120,'2 hours'],[240,'4 hours'],[1440,'1 day']].map(x=>`<option value="${x[0]}" ${pr.lead===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select>`)+
   field('Time slots','Customers pick an exact time, in steps of:',`<select class="inp sm" ${t('slot',1)}>${[15,30,60].map(x=>`<option value="${x}" ${pr.slot===x?'selected':''}>${x} min</option>`).join('')}</select>`)+
   `<div class="pg-r"><div><b>Pre-order windows</b><span>Times of day customers can book. Outside them, slots are not offered.</span></div></div>`+pr.wins.map((w,i)=>`<div class="fx-win"><input type="time" class="inp sm" value="${w.a}" onchange="fxWin('${o}',${i},'a',this.value)" aria-label="From"><span>to</span><input type="time" class="inp sm" value="${w.b}" onchange="fxWin('${o}',${i},'b',this.value)" aria-label="To"><button class="ib" aria-label="Remove window" onclick="fxWin('${o}',${i},'del')">${I.x}</button></div>`).join('')+`<button class="btn btn-line btn-sm" onclick="fxWin('${o}',0,'add')">+ Add window</button>`:'');
  const set=!A&&(DB.svc[o]||{}).set===true;
  const sum=A?'Set for each outlet.':(pr.on?`Up to ${pr.days} day${pr.days>1?'s':''} ahead · ${pr.slot} min slots`:'Pre-orders are off.');
  const leadT={30:'30 min',60:'1 hour',120:'2 hours',240:'4 hours',1440:'1 day'};
  const card=(k,label,head,sub,body,extra,full)=>`<div class="scard fx-ac ${full?'full':''}"><div class="lbl">${label}</div><b class="fx-big">${head}</b><span class="muted">${sub}</span>${extra||''}<div><button class="btn btn-line btn-sm" aria-expanded="${S.advOpen===k}" onclick="JR.advOpen('${k}')">${S.advOpen===k?'Close':'Edit'}</button></div>${S.advOpen===k?'<div class="adv-b">'+body+'</div>':''}</div>`;
  const chips=pr.on&&!A?`<div class="chips">${pr.pk!==false?'<span class="fx-c on">Pickup</span>':''}${pr.dl!==false?'<span class="fx-c on">Delivery</span>':''}${(pr.wins||[]).map(w=>`<span class="fx-c">${w.a} – ${w.b}</span>`).join('')}</div>`:'';
  return sH('Advanced settings','Accepting orders, ordering cutoff, pre-orders and large orders.',A?'all':'')+'<div class="fx-agrid">'+
   card('acc','Accepting orders',A?'Set how orders are accepted':(aaOn?'Auto-accept is on':'You accept each order'),A?'Outlets without their own setting follow this.':(aaOn?'Orders go straight to the kitchen.':'The kitchen confirms every order.'),sec('accx'))+
   card('cut','Ordering cutoff',cut?cut+' min before closing':'At closing time','Stops late orders. This is not a pre-order.',cutBody)+
   card('pre','Pre-orders',A?'Set for each outlet':(pr.on?`Up to ${pr.days} day${pr.days>1?'s':''} ahead, ${leadT[pr.lead]||pr.lead+' min'} notice`:'Off'),A?'Pick an outlet to change them.':(pr.on?`Customers pick an exact time in ${pr.slot} min slots.`:'Customers can only order for right now.'),preBody,chips,1)+
   (set?card('lg','Large orders','Handed to your team','Plus a link to share your menu.',sec('lgx')):'')+'</div>';};
})();

/* ═══════════ Settings are never a dialog: every old "open settings dialog" call lands on the full Settings page ═══════════
   Entry point: profile menu (bottom of the primary nav) → Settings. The secondary nav lists every settings page. */
(function(){const _r=window.render;
  window.render=function(){if(S.sdlg||S.ch){S.sdlg=false;S.ch=null;S.xfer=null;S.route='settings';}return _r.apply(this,arguments);};
  window.sdClose=function(){S.sdlg=false;S.ch=null;S.route='overview';render();};
})();

/* ── copy from another outlet + "applied to all outlets" feedback ── */
(function(){
 const KEY={'ord-svc':'svc','ord-tax':'tax','ord-pay':'pay','ord':'adv'};
 const cl=x=>JSON.parse(JSON.stringify(x));
 const nm=id=>{try{return ON(id).name}catch(e){return id}};
 const hasSet=(k,o)=>k==='svc'?!!(DB.svc[o]&&DB.svc[o].set):k==='tax'?DB.taxes.some(t=>t.outs.includes(o)):true;
 const NOUN={svc:'settings',tax:'taxes',pay:'settings',adv:'settings'};
 const WHAT={svc:'Pickup & delivery',tax:'Taxes',pay:'Payments',adv:'Advanced settings'};
 const peOf=o=>{const ov=DB.payOv[o],pk=DB.payPick;return {pick:ov?ov.pick:(pk.call&&pk.store?'both':pk.call?'online':'store'),cod:cl(ov?ov.cod:DB.cod)};};
 window.fxCopyPick=function(k,v){S.fxCp=S.fxCp||{};S.fxCp[k+':'+S.outlet]=v;render();};
 window.fxCopy=function(k){const to=S.outlet,from=(S.fxCp||{})[k+':'+to];if(!from||from===to)return;
  if(k==='svc'){const f=DB.svc[from];DB.svc[to]=Object.assign(cl(f),{own:true});DB.deliveryMode[to]=DB.deliveryMode[from];DB.zones[to]=cl(DB.zones[from]||[]);}
  else if(k==='tax'){DB.taxes=DB.taxes.filter(t=>!(t.outs.length===1&&t.outs[0]===to));DB.taxes.forEach(t=>{if(t.outs.includes(from)&&!t.outs.includes(to))t.outs.push(to);});DB.taxReuse=DB.taxReuse||{};DB.taxReuse[to]=true;DB.taxOk=true;}
  else if(k==='pay'){DB.payOv[to]=peOf(from);}
  else if(k==='adv'){DB.autoAccept[to]=DB.autoAccept[from];DB.pre[to]=cl(DB.pre[from]||{on:false});if(DB.oh[to])DB.oh[to].cut=(DB.oh[from]||{}).cut;}
  const msg='Copied the '+NOUN[k]+' from '+nm(from)+' to '+nm(to)+'. '+(k==='svc'?'This outlet now has its own '+WHAT[k]+' settings.':k==='tax'?'These taxes now apply here too.':'It is now this outlet’s own setting.');
  S.fxCp[k+':'+to]='';S.fxApplied={set:S.set,outlet:to,msg,ok:1};render();toast(msg);};
 function copyCard(k){
  const others=OUTLETS.filter(o=>o.id!==S.outlet&&hasSet(k,o.id));if(!others.length)return '';
  const cur=(S.fxCp||{})[k+':'+S.outlet]||'',noun=NOUN[k];
  return `<div class="scard fx-copy"><div class="fx-cp-h"><b>Copy from another outlet</b><span>Start from an outlet that is already set up instead of filling this in again.</span></div><div class="fx-cp-r"><select class="inp" aria-label="Outlet to copy from" onchange="fxCopyPick('${k}',this.value)"><option value="">Select an outlet</option>${others.map(o=>`<option value="${o.id}" ${cur===o.id?'selected':''}>${esc(o.name)}</option>`).join('')}</select>${cur?`<button class="ts-btn" onclick="fxCopy('${k}')">Copy the ${noun} from this outlet</button>`:''}</div>${cur?`<p class="fx-cp-n">This replaces the ${WHAT[k].toLowerCase()} ${k==='tax'?'taxes ':''}at <b>${esc(nm(S.outlet))}</b> with the ones at <b>${esc(nm(cur))}</b>. ${k==='tax'?'The taxes stay shared with that outlet.':'Changes you make afterwards stay on this outlet only.'}</p>`:''}</div>`;}
 const subDone=()=>!(S.fxTax||S.fxStripe);
 function inject(){
  if(S.route!=='settings')return;const pg=document.querySelector('.spage');if(!pg||pg.querySelector('.fx-copy,.fx-applied'))return;
  const k=KEY[S.set],after=pg.querySelector('.inh')||pg.querySelector('.spage-h');if(!after)return;
  let h='';const A=S.fxApplied;
  if(A&&A.set===S.set&&A.outlet===S.outlet)h+=`<div class="fx-applied ${A.ok?'ok':''}" role="status"><i>✓</i><span>${A.msg}</span></div>`;
  if(k&&S.outlet!=='all'&&OUTLETS.length>1&&subDone())h+=copyCard(k);
  if(h)after.insertAdjacentHTML('afterend',h);}
 const _r2=window.render;window.render=function(){const r=_r2.apply(this,arguments);try{inject();}catch(e){console.error(e);}return r;};
 /* all-outlets view: say it out loud when a change is applied everywhere */
 const snap=()=>JSON.stringify(Object.keys(DB).filter(k=>!/^(items|cats|groups|wins|menuState|pending)$/.test(k)).map(k=>DB[k]));
 let before='',bSet='';
 const pre=()=>{if(S.route==='settings'&&S.outlet==='all'){before=snap();bSet=S.set;}else before='';};
 const post=()=>{if(!before)return;setTimeout(()=>{if(S.route!=='settings'||S.outlet!=='all')return;if(snap()===before)return;before='';
   const n=OUTLETS.length,ss=bSet,own=OUTLETS.filter(o=>(DB.svc[o.id]&&DB.svc[o.id].own&&ss==='ord-svc')||(DB.payOv[o.id]&&ss==='ord-pay')).length;
   const msg=(WHAT[KEY[ss]]||'This setting')+' applied to all '+n+' outlets.'+(own?' '+own+' outlet'+(own>1?'s':'')+' with their own setting keep'+(own>1?'':'s')+' it.':'');
   S.fxApplied={set:ss,outlet:'all',msg};render();toast(msg);},0);};
 document.addEventListener('click',pre,true);document.addEventListener('change',pre,true);
 document.addEventListener('click',post,false);document.addEventListener('change',post,false);
})();
