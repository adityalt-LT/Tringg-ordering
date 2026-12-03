/* Orders module only: Orders screen, sample data, no POS, no setup. */
(function(){
 document.body.classList.add('h10');{const st=document.createElement('style');st.textContent='.rail-nav .bdg.new,.odd-new,.proto,.proto-tog{display:none}.work{overflow:hidden;gap:14px;padding:18px 28px 20px}.tiles{gap:12px}.tile{padding:12px 16px!important;min-height:0!important}.tile .v{font-size:24px!important;line-height:1.1}.tile .l{font-size:12.5px}.split{overflow:hidden}.lcard,.dcard{display:flex;flex-direction:column;min-height:0;overflow:hidden}.lcard .lst{flex:1;min-height:0;overflow-y:auto}.dcard{overflow-y:auto}';document.head.appendChild(st);}document.documentElement.lang='en';
 NAV.splice(0,NAV.length,['orders','Orders','bag']);
 OUTLETS_ALL.forEach(o=>{o.pos=null;});
 window.mixBanner=()=>'';window.heldStrip=()=>'';
 FULL=true;ROLE_OUT.owner=[...new Set(mkOrders().map(o=>o.outlet))];setScen('live');S.outlet=OUTLETS.length>1?'all':OUTLETS[0].id;DB.orderingOn=true;DB.subscribed=true;DB.mods.ord=true;
 S.route='orders';
 const _go=window.go;window.go=function(r){return _go.call(this,r==='orders'?'orders':'orders');};
 VIEWS.orders=()=>vOrders();
 const _r=window.render;window.render=function(){const r=_r.apply(this,arguments);try{if(S.route==='orders'&&document.getElementById('o-tabs'))renderOrders();document.querySelectorAll('#view button').forEach(b=>{if(/Settings/i.test(b.textContent))b.remove();});document.querySelectorAll('.work > .banner,.work > .aa-s').forEach(e=>e.remove());}catch(e){}return r;};
 render();
 {const f=DB.orders.find(o=>o.state==='PLACED');if(f){S.orders.sel=f.id;render();}}
 const tt=document.getElementById('toast');if(tt){tt.classList.remove('show');setTimeout(()=>tt.classList.remove('show'),50);}
})();
