/* Payment link page only: what the caller sees after an order. */
(function(){
 document.body.classList.add('h10');
 const st=document.createElement('style');st.textContent='.rail,.rail-nav,.sidebar,.topbar,.top,#top,.proto,.proto-tog,.toast,#toast{display:none!important}.app,.shell{display:block!important}body{background:#f2f2f2}.work,#view{margin:0!important;padding:0!important;max-width:none!important;width:100%!important}';document.head.appendChild(st);
 loadReady();S.outlet='all';DB.subscribed=true;DB.mods.ord=true;S.route='settings';S.set='ord-plink';
 const _r=window.render;
 window.render=function(){S.route='settings';S.set='ord-plink';_r.apply(this,arguments);const v=document.getElementById('view');if(v){const sn=v.querySelector('.snav');if(sn)sn.remove();const ss=v.querySelector('.sset');if(ss)ss.style.display='block';const sc=v.querySelector('.scope');if(sc)sc.remove();}};
 render();
})();
