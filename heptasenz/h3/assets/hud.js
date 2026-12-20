/* HUD layer: icons on the generated controls, and the journey phase chain. Runs after site.js. */
(function(){
  var SPRITE = "assets/icons.svg#";
  function ic(id){ return '<svg class="ic" aria-hidden="true"><use href="' + SPRITE + id + '"/></svg>'; }
  function $(s, r){ return (r || document).querySelector(s); }
  function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  var CHOICE = { weight:"i-scale", gut:"i-gut", sugar:"i-meter", meno:"i-venus", pcos:"i-pcos", sleep:"i-moon", stress:"i-brain", blood:"i-tube" };
  $$("#choices .choice").forEach(function(b){ var id = CHOICE[b.dataset.k]; if(id) b.insertAdjacentHTML("afterbegin", ic(id)); });

  var SEASON = { "Childhood":"i-kid", "Teens":"i-teen", "Marriage":"i-rings", "Pregnancy":"i-cradle", "Midlife":"i-balance", "Later life":"i-cane", "Any age":"i-infinity" };
  $$("#seasonTabs button").forEach(function(b){ var id = SEASON[b.textContent.trim()]; if(id) b.insertAdjacentHTML("afterbegin", ic(id)); });

  /* organ pills carry their organ */
  var ORGAN = { gut:"i-gut", stomach:"i-stomach", liver:"i-liver", pancreas:"i-pancreas", brain:"i-neuro", mind:"i-neuro", hormones:"i-butterfly" };
  $$("[data-organ-pill]").forEach(function(b){ var id = ORGAN[b.dataset.organPill]; if(id){ var d = b.querySelector(".dot, i"); if(d) d.remove(); b.insertAdjacentHTML("afterbegin", ic(id)); } });

  /* border beam layer */
  $$(".beam").forEach(function(el){ var l = document.createElement("span"); l.className = "beamline"; l.setAttribute("aria-hidden","true"); el.appendChild(l); });

  /* number ticker: counts once when the hero shows */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(!reduce){
    $$("[data-to]").forEach(function(b, k){
      var to = +b.dataset.to, from = +(b.dataset.from || 0), suf = b.dataset.suffix || "", t0 = null, dur = 1400 + k*250;
      b.textContent = from + suf;
      function step(t){ if(!t0) t0 = t; var p = Math.min(1, (t - t0)/dur); p = 1 - Math.pow(1 - p, 3);
        b.textContent = Math.round(from + (to - from)*p) + suf; if(p < 1) requestAnimationFrame(step); }
      setTimeout(function(){ requestAnimationFrame(step); }, 600);
    });
  }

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
