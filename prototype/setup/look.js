(function(){var D=document,KEY={g1:'look-g1',g2:'look-g2'};
function set(v){D.documentElement.setAttribute('data-look',v);
 var a=D.getElementById('look-g1'),b=D.getElementById('look-g2');
 if(a)a.disabled=(v==='orig');if(b)b.disabled=(v!=='g2');
 if(D.body)D.body.classList.toggle('look-orig',v==='orig');}
var v='g1';try{v=parent.__LOOK||'g1';}catch(e){}
window.__setLook=set;set(v);
addEventListener('DOMContentLoaded',function(){set(D.documentElement.getAttribute('data-look')||v);});
addEventListener('message',function(e){if(e.data&&e.data.tringg==='look')set(e.data.v);});})();
