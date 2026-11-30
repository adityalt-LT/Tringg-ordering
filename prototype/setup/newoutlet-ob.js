/* Adding another outlet runs the same onboarding again: find it, pick the location, verify, choose services. */
(function(){
 var ORIG=STEPS.slice(),SNAP=null;
 window.ordCopied=function(){return '<div class="sec" style="margin-top:28px"><div class="cap" style="margin-bottom:10px">Copied from your other outlets</div><div class="card pad" style="padding:8px 24px"><div class="full">'+
  '<div class="tg" style="border-top:0"><div><b>Menu</b><span>Already created. Every outlet shares it.</span></div></div>'+
  '<div class="tg"><div><b>Pickup &amp; delivery</b><span>Same as your other outlets.</span></div></div>'+
  '<div class="tg"><div><b>Taxes and payments</b><span>Same as your other outlets.</span></div></div></div>'+
  '<p class="hint" style="margin:10px 0 6px">You can change any of these for this outlet later, in Settings.</p></div></div>';};
 function start(){var d=TS.get().d;SNAP=JSON.parse(JSON.stringify({outlet:d.outlet||null,faqs:d.faqs,svc:d.svc}));
  window.NEWO=true;var i=STEPS.indexOf('agent');if(i>=0)STEPS.splice(i,1);
  S.q='';S.o=null;S.rs=0;S.edit={};S.fresh=true;S.i=0;render();}
 window.addEventListener('message',function(e){if(e.data&&e.data.tringg==='newoutlet')start();});
 var _loc=VIEWS.locate;
 VIEWS.locate=function(){var v=_loc();if(window.NEWO&&v&&v.body){v.body=v.body.replace(/<button class="lc[^>]*pickLoc\('rossa'\)[^>]*>[\s\S]*?<\/button>/,function(m){return m.replace(/onclick="pickLoc\('rossa'\)"/,'disabled aria-disabled="true" style="opacity:.55;cursor:not-allowed"').replace('Review outlet →','Already set up');});}return v;};
 var _done=VIEWS.done;
 VIEWS.done=function(){if(!window.NEWO)return _done();var o=S.o||{},nm=((o.short||'Your outlet').split(' ')[0]+' '+(o.area||'').split(',')[0]).trim();
  return {body:'<div class="body fade rdy"><div class="rdy-top"><span>'+esc(nm)+'</span></div><h1 class="rdy-h">Your new outlet is ready.</h1><ol class="rdy-l">'+
   '<li class="d"><span class="n">'+ic('check',22)+'</span><p>'+esc(nm)+' is created and uses your agent.</p></li>'+
   '<li class="d"><span class="n">'+ic('check',22)+'</span><p>Menu, pickup and delivery, taxes and payments are copied from your other outlets.</p></li>'+
   '<li class="now"><span class="n">1</span><p>Add its delivery area in the dashboard, then start taking orders.</p></li></ol>'+
   '<div style="margin-top:28px"><button class="btn" onclick="openDash()">Open dashboard '+ic('chev',16)+'</button></div></div>'};};
 var _od=window.openDash;
 window.openDash=function(){if(!window.NEWO)return _od();var o=S.o||{},area=(o.area||'').split(',')[0],brand=(o.short||'').split(' ')[0];
  var payload={name:(brand+' '+area).trim(),short:area,area:o.area||'',addr:o.addr||''};
  if(SNAP)TS.set(function(x){x.d.outlet=SNAP.outlet;x.d.faqs=SNAP.faqs;});
  window.NEWO=false;STEPS.splice(0,STEPS.length);ORIG.forEach(function(s){STEPS.push(s);});S.i=0;S.o=null;
  parent.postMessage({tringg:'handoff',newOutlet:payload},'*');};
})();
