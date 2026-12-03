/* Orders module only: Orders screen, sample data, no POS, no setup. */
(function(){
 document.body.classList.add('h10');{const st=document.createElement('style');st.textContent='.rail-nav .bdg.new,.odd-new{display:none}';document.head.appendChild(st);}document.documentElement.lang='en';
 NAV.splice(0,NAV.length,['orders','Orders','bag']);
 OUTLETS_ALL.forEach(o=>{o.pos=null;});
 FULL=true;ROLE_OUT.owner=OUTLETS_ALL.map(o=>o.id);setScen('live');S.outlet=OUTLETS.length>1?'all':OUTLETS[0].id;DB.orderingOn=true;DB.subscribed=true;DB.mods.ord=true;
 S.route='orders';
 const _go=window.go;window.go=function(r){return _go.call(this,r==='orders'?'orders':'orders');};
 VIEWS.orders=()=>vOrders();
 const _r=window.render;window.render=function(){const r=_r.apply(this,arguments);try{if(S.route==='orders'&&document.getElementById('o-tabs'))renderOrders();document.querySelectorAll('#view button').forEach(b=>{if(/Settings/i.test(b.textContent))b.remove();});}catch(e){}return r;};
 render();
})();
