/* Keeps the switcher pills pointed at the same page in each concept. */
(function(){
  var bar=document.querySelector('.hs-switch'); if(!bar) return;
  var parts=location.pathname.split('/');
  var page=parts[parts.length-1];
  if(!page || page.indexOf('.')===-1) page='index.html';
  var here=parts[parts.length-2];
  var pills=bar.querySelectorAll('.hs-pill');
  for(var i=0;i<pills.length;i++){
    var v=pills[i].getAttribute('data-v');
    pills[i].setAttribute('href','../'+v+'/'+page);
    if(v===here){pills[i].classList.add('on');pills[i].setAttribute('aria-current','page');}
  }
  var on=bar.querySelector('.hs-pill.on');
  if(on && bar.scrollWidth>bar.clientWidth){ bar.scrollLeft=Math.max(0,on.offsetLeft-bar.clientWidth/2+on.offsetWidth/2); }
})();
