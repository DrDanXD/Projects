/* HUD layer: icons on the generated controls, and the journey phase chain. Runs after site.js. */
(function(){
  var SPRITE = "assets/icons.svg#";
  function ic(id){ return '<svg class="ic" aria-hidden="true"><use href="' + SPRITE + id + '"/></svg>'; }
  function $(s, r){ return (r || document).querySelector(s); }
  function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  var CHOICE = { weight:"i-scale", gut:"i-gut", sugar:"i-drop", meno:"i-venus", pcos:"i-balance", sleep:"i-moon", stress:"i-brain", blood:"i-tube" };
  $$("#choices .choice").forEach(function(b){ var id = CHOICE[b.dataset.k]; if(id) b.insertAdjacentHTML("afterbegin", ic(id)); });

  var SEASON = { "Childhood":"i-sprout", "Teens":"i-bolt", "Marriage":"i-rings", "Pregnancy":"i-cradle", "Midlife":"i-balance", "Later life":"i-cane", "Any age":"i-infinity" };
  $$("#seasonTabs button").forEach(function(b){ var id = SEASON[b.textContent.trim()]; if(id) b.insertAdjacentHTML("afterbegin", ic(id)); });

  /* journey: the chain follows the day slider, and a node click jumps the slider */
  var range = $("#dayRange"), nodes = $$(".chain .node");
  if(range && nodes.length){
    var ends = [7, 30, 90, 149, 150], starts = [1, 8, 31, 91, 150];
    function sync(){
      var v = +range.value, i = 0; while(v > ends[i]) i++;
      nodes.forEach(function(n, j){ n.classList.toggle("on", j === i); n.classList.toggle("done", j < i); });
    }
    range.addEventListener("input", sync); sync();
    nodes.forEach(function(n, j){
      n.addEventListener("click", function(){ range.value = starts[j]; range.dispatchEvent(new Event("input", {bubbles:true})); });
    });
  }
})();
