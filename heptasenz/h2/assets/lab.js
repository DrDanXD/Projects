/* HeptaSenz LAB: touch and hover infographics for every page. Plain JS, no libraries.
   Spotlight + tilt cards, tap ripples, and page modules that switch on when their container exists. */
(function(){
  var SPRITE = "assets/icons.svg#";
  function ic(id, cls){ return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="' + SPRITE + id + '"/></svg>'; }
  function $(s, r){ return (r || document).querySelector(s); }
  function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, html){ var e = document.createElement(tag); if(cls) e.className = cls; if(html != null) e.innerHTML = html; return e; }
  var NS = "http://www.w3.org/2000/svg";
  var fine = window.matchMedia && window.matchMedia("(pointer:fine)").matches;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. every card answers your finger: spotlight, tilt, ripple ---------- */
  var CARD = ".prog,.cond,.voice,.pillar,.block,.person,.fact,.fstep,.quiz,.season-list .sp,.ms button,.fastbox,.qa";
  function wire(c){
    if(c.__lab) return; c.__lab = 1; c.classList.add("lab-card");
    var spot = el("span", "lab-spot"); spot.setAttribute("aria-hidden", "true"); c.appendChild(spot);
    var fx = el("span", "lab-fx"); fx.setAttribute("aria-hidden", "true"); c.appendChild(fx);
    c.addEventListener("pointermove", function(e){
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left)/r.width, y = (e.clientY - r.top)/r.height;
      c.style.setProperty("--mx", (x*100).toFixed(1) + "%"); c.style.setProperty("--my", (y*100).toFixed(1) + "%");
      if(fine && !reduce && !c.matches(".quiz,.qa,.block")){ c.style.setProperty("--rx", ((0.5 - y)*7).toFixed(2) + "deg"); c.style.setProperty("--ry", ((x - 0.5)*9).toFixed(2) + "deg"); }
    });
    c.addEventListener("pointerleave", function(){ c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    c.addEventListener("pointerdown", function(e){
      if(reduce) return;
      var r = c.getBoundingClientRect(), rp = el("span", "lab-ripple");
      rp.style.left = (e.clientX - r.left) + "px"; rp.style.top = (e.clientY - r.top) + "px";
      fx.appendChild(rp); setTimeout(function(){ rp.remove(); }, 900);
      if(c.matches(".prog")) c.classList.add("touched");
    });
  }
  function wireAll(){ $$(CARD).forEach(wire); }
  wireAll();
  /* cards that site.js re-renders (conditions, seasons) */
  ["#cgrid", "#seasonList", "#milestones"].forEach(function(s){ var n = $(s); if(n && "MutationObserver" in window) new MutationObserver(wireAll).observe(n, {childList:true}); });

  /* ---------- 2. programs: what's inside each program, drawn on hover ---------- */
  $$(".prog[data-mix]").forEach(function(card){
    var parts = card.dataset.mix.split("|").map(function(p){ var a = p.split(":"); return {icon:a[0], label:a[1]}; });
    var R = 34, C = 2*Math.PI*R, seg = C/parts.length, gap = 5;
    var svg = '<svg viewBox="0 0 90 90" aria-hidden="true"><circle cx="45" cy="45" r="' + R + '" class="track"/>';
    parts.forEach(function(p, i){ svg += '<circle cx="45" cy="45" r="' + R + '" class="seg s' + i + '" style="--len:' + (seg - gap).toFixed(1) + ';--off:' + (-(seg*i)).toFixed(1) + ';--d:' + (i*120) + 'ms"/>'; });
    svg += '</svg>';
    var labels = parts.map(function(p, i){ return '<span class="mixl l' + i + '">' + ic(p.icon) + p.label + '</span>'; }).join("");
    card.appendChild(el("div", "mix", '<div class="mixring">' + svg + '<span class="mixc">' + ic(parts[0].icon) + '</span></div><div class="mixlabels">' + labels + '</div>'));
    var ls = $$(".mixl", card), center = $(".mixc", card);
    ls.forEach(function(l, i){ l.addEventListener("pointerenter", function(){ center.innerHTML = ic(parts[i].icon); card.dataset.on = i; }); });
  });

  /* ---------- 3. programs: the habit curve (Lally et al. 2010) ---------- */
  var habit = $("[data-lab=habit]");
  if(habit){
    var W = 1000, H = 330, L = 60, Rr = 30, Tt = 28, Bb = 54;
    function X(d){ return L + (W - L - Rr) * Math.log(1 + d) / Math.log(366); }
    function Y(a){ return Tt + (H - Tt - Bb) * (1 - a); }
    function A(d){ return 1 - Math.exp(-d/22); }  /* illustrative: 95% of the plateau at day 66 */
    var path = "", area = "";
    for(var d = 0; d <= 365; d += (d < 30 ? 0.5 : 2)){ path += (d ? "L" : "M") + X(d).toFixed(1) + "," + Y(A(d)).toFixed(1); }
    area = path + "L" + X(365).toFixed(1) + "," + Y(0) + "L" + X(0) + "," + Y(0) + "Z";
    var ticks = [1, 7, 21, 66, 150, 365].map(function(t){ return '<line x1="' + X(t) + '" x2="' + X(t) + '" y1="' + Y(0) + '" y2="' + (Y(0) + 6) + '" class="ax"/><text x="' + X(t) + '" y="' + (Y(0) + 22) + '" class="axt">' + t + 'd</text>'; }).join("");
    var marks = [
      {d:21, t:"21 days to start", s:"First small habits. Healthy Ageing challenges."},
      {d:150, t:"150 days to change", s:"Happy 150 rebuilds food, sleep and stress."},
      {d:365, t:"365 days to master", s:"RMBR aims for a role model blood report."}
    ];
    var markSvg = marks.map(function(m, i){ return '<g class="hm" data-i="' + i + '" tabindex="0"><line x1="' + X(m.d) + '" x2="' + X(m.d) + '" y1="' + Y(A(m.d)) + '" y2="' + Y(0) + '" class="hml"/><circle cx="' + X(m.d) + '" cy="' + Y(A(m.d)) + '" r="9" class="hmc"/><circle cx="' + X(m.d) + '" cy="' + Y(A(m.d)) + '" r="18" class="hmr"/></g>'; }).join("");
    habit.innerHTML =
      '<div class="habit-head"><span class="hlabel">' + ic("i-flask") + 'The science of a habit</span><b class="habit-read" aria-live="polite">Day 66 · the median habit</b></div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" class="habit-svg" role="img" aria-label="Habit strength rises fast then levels off. In one study habits took 18 to 254 days, median 66.">' +
      '<defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>' +
      '<rect x="' + X(18) + '" y="' + Tt + '" width="' + (X(254) - X(18)) + '" height="' + (Y(0) - Tt) + '" class="band"/>' +
      '<text x="' + ((X(18) + X(254))/2) + '" y="' + (Y(0) - 12) + '" class="bandt">Where habits formed in the study · 18 to 254 days</text>' +
      '<line x1="' + X(66) + '" x2="' + X(66) + '" y1="' + Tt + '" y2="' + Y(0) + '" class="median"/>' +
      '<path d="' + area + '" fill="url(#hg)" class="harea"/><path d="' + path + '" class="hline"/>' +
      '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" class="ax"/>' + ticks +
      '<text x="' + (L - 10) + '" y="' + (Y(1) + 4) + '" class="axt end">Auto</text><text x="' + (L - 10) + '" y="' + (Y(0) + 4) + '" class="axt end">0</text>' +
      markSvg + '<g class="cross"><line class="cx" y1="' + Tt + '" y2="' + Y(0) + '"/><circle class="cd" r="5"/></g></svg>' +
      '<div class="habit-cards">' + marks.map(function(m, i){ return '<button class="hcard" data-i="' + i + '"><b>' + m.t + '</b><span>' + m.s + '</span></button>'; }).join("") + '</div>' +
      '<p class="habit-src">Curve shape is illustrative. Range and median from Lally et al., <i>How are habits formed</i>, European Journal of Social Psychology, 2010.</p>';
    var svgEl = $("svg", habit), read = $(".habit-read", habit), cross = $(".cross", habit), cx = $(".cx", habit), cd = $(".cd", habit);
    function at(d){ d = Math.max(0, Math.min(365, d)); var x = X(d), y = Y(A(d)); cx.setAttribute("x1", x); cx.setAttribute("x2", x); cd.setAttribute("cx", x); cd.setAttribute("cy", y); cross.style.opacity = 1;
      read.textContent = "Day " + Math.round(d) + " · " + (A(d) > 0.97 ? "at the plateau, it runs itself" : Math.round(A(d)*100) + "% of the way to automatic"); }
    svgEl.addEventListener("pointermove", function(e){
      var r = svgEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W;
      var t = (x - L) / (W - L - Rr); at(Math.exp(t * Math.log(366)) - 1);
    });
    svgEl.addEventListener("pointerleave", function(){ cross.style.opacity = 0; read.textContent = "Day 66 · the median habit"; });
    var hp = $$(".pillars .pillar", habit.parentNode);
    function pick(i){ $$(".hm", habit).forEach(function(g){ g.classList.toggle("on", +g.dataset.i === i); }); $$(".hcard", habit).forEach(function(b){ b.classList.toggle("on", +b.dataset.i === i); }); hp.forEach(function(p, j){ p.classList.toggle("lit", j === i); }); at(marks[i].d); }
    hp.forEach(function(p, j){ p.addEventListener("pointerenter", function(){ pick(j); }); p.addEventListener("click", function(){ pick(j); }); });
    $$(".hm,.hcard", habit).forEach(function(n){ n.addEventListener("pointerenter", function(){ pick(+n.dataset.i); }); n.addEventListener("click", function(){ pick(+n.dataset.i); }); n.addEventListener("focus", function(){ pick(+n.dataset.i); }); });
    pick(1);
  }

  /* ---------- 4. conditions: body map that filters and lights up ---------- */
  var cmap = $("[data-lab=bodymap]");
  if(cmap){
    var CATS = [
      {k:"Mind", icon:"i-neuro", n:5, ax:50, ay:8.5, x:17, y:18},
      {k:"Hormones", icon:"i-butterfly", n:6, ax:50, ay:18.6, x:83, y:22},
      {k:"Body", icon:"i-pulse", n:9, ax:53, ay:27, x:85, y:62},
      {k:"Gut", icon:"i-gut", n:6, ax:49, ay:41, x:15, y:62}
    ];
    cmap.innerHTML = '<div class="bm-stage"><div class="bm-fig"><img src="../assets/twin/bodymap.webp" alt="" width="495" height="1199" loading="lazy">' +
      CATS.map(function(c){ return '<i class="bm-a b-' + c.k + '" data-k="' + c.k + '" style="left:' + c.ax + '%;top:' + c.ay + '%"></i>'; }).join("") + '</div>' +
      '<svg class="bm-lines" aria-hidden="true"></svg>' +
      CATS.map(function(c){ return '<button class="bm-hex" data-k="' + c.k + '" style="left:' + c.x + '%;top:' + c.y + '%"><span class="hexi lg"><svg class="frame" viewBox="0 0 24 24" preserveAspectRatio="none"><path d="M12 1.2l9.6 5.4v10.8L12 22.8l-9.6-5.4V6.6z"/></svg>' + ic(c.icon) + '</span><b>' + c.k + '</b><small>' + c.n + ' conditions</small></button>'; }).join("") +
      '<div class="bm-total"><b>26</b><span>conditions · 4 systems</span></div><span class="bm-hint">' + ic("i-cursor") + 'Tap a system</span></div>';
    var stg = $(".bm-stage", cmap), lsvg = $(".bm-lines", cmap);
    function draw(){
      var r = stg.getBoundingClientRect(); lsvg.setAttribute("viewBox", "0 0 " + r.width + " " + r.height);
      lsvg.innerHTML = CATS.map(function(c){
        var a = $('.bm-a[data-k="' + c.k + '"]', cmap).getBoundingClientRect(), h = $('.bm-hex[data-k="' + c.k + '"] .hexi', cmap).getBoundingClientRect();
        var x1 = a.left + a.width/2 - r.left, y1 = a.top + a.height/2 - r.top, x2 = h.left + h.width/2 - r.left, y2 = h.top + h.height/2 - r.top;
        var mx = (x1 + x2)/2;
        return '<path d="M' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' C' + mx.toFixed(1) + ' ' + y2.toFixed(1) + ' ' + mx.toFixed(1) + ' ' + y1.toFixed(1) + ' ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '" class="bl b-' + c.k + '"/>';
      }).join("");
    }
    var img = $("img", cmap); if(img.complete) draw(); img.addEventListener("load", draw); window.addEventListener("resize", draw); setTimeout(draw, 300);
    function light(k){ cmap.dataset.on = k || ""; }
    $$(".bm-hex", cmap).forEach(function(b){
      b.addEventListener("pointerenter", function(){ light(b.dataset.k); });
      b.addEventListener("click", function(){ var chip = $('.fchip[data-f="' + b.dataset.k + '"]'); if(chip) chip.click(); $$(".bm-hex", cmap).forEach(function(x){ x.classList.toggle("sel", x === b); }); light(b.dataset.k); });
    });
    cmap.addEventListener("pointerleave", function(){ var s = $(".bm-hex.sel", cmap); light(s ? s.dataset.k : ""); });
    var CI = {mind:"i-neuro", hormones:"i-butterfly", gut:"i-gut", body:"i-pulse"};
    function tagConds(){
      $$("#cgrid .cond").forEach(function(c){
        if(c.__tag) return; c.__tag = 1;
        var m = $(".mono", c), k = m ? m.textContent.replace("Of the ", "").trim() : "";
        if(CI[k]) c.insertAdjacentHTML("afterbegin", '<span class="cond-ic">' + ic(CI[k]) + '</span>');
        var K = k.charAt(0).toUpperCase() + k.slice(1);
        c.addEventListener("pointerenter", function(){ light(K); });
        c.addEventListener("pointerleave", function(){ var s = $(".bm-hex.sel", cmap); light(s ? s.dataset.k : ""); });
      });
    }
    tagConds(); if("MutationObserver" in window) new MutationObserver(tagConds).observe($("#cgrid"), {childList:true});
    $$(".fchip").forEach(function(f){ f.addEventListener("click", function(){ $$(".bm-hex", cmap).forEach(function(x){ x.classList.toggle("sel", x.dataset.k === f.dataset.f); }); light(f.dataset.f === "All" ? "" : f.dataset.f); }); });
  }

  /* ---------- 5. fasting: a 72 hour track that follows the live timer ---------- */
  var ft = $("[data-lab=fasttrack]");
  if(ft){
    var KN = [[0,0],[12,20],[16,36],[24,54],[48,78],[72,100]];
    function pos(hh){ for(var q = 1; q < KN.length; q++){ if(hh <= KN[q][0]){ var a = KN[q-1], b = KN[q]; return a[1] + (b[1]-a[1])*(hh-a[0])/(b[0]-a[0]); } } return 100; }
    var MS = [{h:0, i:"i-plate", t:"Last meal"}, {h:12, i:"i-moon", t:"Digestion rests"}, {h:16, i:"i-flame", t:"Fuel starts to switch"}, {h:24, i:"i-flag", t:"One full day"}, {h:48, i:"i-shield", t:"Guided fasters only"}, {h:72, i:"i-spark", t:"Shashti complete"}];
    ft.innerHTML = '<div class="ft-head"><span class="hlabel">' + ic("i-timer") + '72 hour map</span><b class="ft-now">Hour 0</b></div><div class="ft-bar"><i class="ft-fill"></i><i class="ft-first"></i>' +
      MS.map(function(m, k){ return '<button class="ft-node" data-k="' + k + '" style="left:' + pos(m.h) + '%"><span class="hexi">' + '<svg class="frame" viewBox="0 0 24 24" preserveAspectRatio="none"><path d="M12 1.2l9.6 5.4v10.8L12 22.8l-9.6-5.4V6.6z"/></svg>' + ic(m.i) + '</span><b>' + m.h + 'h</b><em>' + m.t + '</em></button>'; }).join("") +
      '<span class="ft-cursor"></span></div><div class="ft-legend"><span><i class="lg1"></i>First timers stop by 24h</span><span><i class="lg2"></i>48 to 72h only with guidance</span></div>';
    var clock = $("#fClock"), fill = $(".ft-fill", ft), cur = $(".ft-cursor", ft), now = $(".ft-now", ft);
    function upd(){
      var p = clock ? clock.textContent.split(":").map(Number) : [0, 0, 0], hrs = (p[0] || 0) + (p[1] || 0)/60, f = Math.min(1, hrs/72);
      fill.style.width = pos(f*72) + "%"; cur.style.left = pos(f*72) + "%"; now.textContent = "Hour " + Math.floor(hrs) + " of 72";
      $$(".ft-node", ft).forEach(function(n){ n.classList.toggle("reached", hrs >= MS[+n.dataset.k].h && hrs > 0); });
    }
    upd(); setInterval(upd, 1000);
    $$(".ft-node", ft).forEach(function(n){
      n.addEventListener("click", function(){ var k = +n.dataset.k, b = $$("#milestones button")[k - 1]; if(b){ b.click(); b.scrollIntoView({behavior: reduce ? "auto" : "smooth", block:"nearest"}); } $$(".ft-node", ft).forEach(function(x){ x.classList.toggle("sel", x === n); }); });
    });
  }
  var TICK = {prep:["i-plate", "i-drop", "i-moon", "i-users"], brk:["i-drop", "i-leaf", "i-ban", "i-chat"]};
  $$("[data-ticks]").forEach(function(ul){ var set = TICK[ul.dataset.ticks] || []; $$("li", ul).forEach(function(li, k){ if(set[k]){ li.classList.add("ili"); li.insertAdjacentHTML("afterbegin", '<span class="hexi">' + '<svg class="frame" viewBox="0 0 24 24" preserveAspectRatio="none"><path d="M12 1.2l9.6 5.4v10.8L12 22.8l-9.6-5.4V6.6z"/></svg>' + ic(set[k]) + '</span>'); } }); });

  /* ---------- 6. stories: scatter of kg vs days, linked to the cards ---------- */
  var sc = $("[data-lab=scatter]");
  if(sc){
    var PTS = [{d:120, kg:9, i:1}, {d:120, kg:19, i:3}, {d:88, kg:12, i:4}, {d:19, kg:7, i:5}, {d:38, kg:5.2, i:6}];
    var w = 520, h = 260, l = 44, r = 16, t = 16, b = 36;
    function SX(d){ return l + (w - l - r) * d/130; } function SY(k){ return t + (h - t - b) * (1 - k/20); }
    var grid = [0, 5, 10, 15, 20].map(function(k){ return '<line x1="' + l + '" x2="' + (w - r) + '" y1="' + SY(k) + '" y2="' + SY(k) + '" class="g"/><text x="' + (l - 8) + '" y="' + (SY(k) + 4) + '" class="axt end">' + k + '</text>'; }).join("") +
      [0, 30, 60, 90, 120].map(function(d){ return '<text x="' + SX(d) + '" y="' + (h - 12) + '" class="axt">' + d + 'd</text>'; }).join("");
    sc.innerHTML = '<div class="sc-total"><span class="hlabel">' + ic("i-chart") + 'Shared in these stories</span><b data-to="80.2" data-dec="1">80.2</b><span class="u">kg lighter, across 7 weight stories</span>' +
      '<div class="sc-mini"><span>' + ic("i-meter") + 'HbA1c 11.7 to 6.2</span><span>' + ic("i-heart") + 'Cholesterol back to normal</span></div></div>' +
      '<div class="sc-plot"><svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Kilograms lost against days in the program, five stories">' + grid +
      PTS.map(function(p, k){ return '<g class="dot" data-i="' + p.i + '" tabindex="0"><circle cx="' + SX(p.d) + '" cy="' + SY(p.kg) + '" r="16" class="halo"/><circle cx="' + SX(p.d) + '" cy="' + SY(p.kg) + '" r="6" class="core"/><text x="' + (SX(p.d) + 12) + '" y="' + (SY(p.kg) - 10) + '" class="dl">−' + p.kg + '</text></g>'; }).join("") +
      '<text x="' + (w - r) + '" y="' + (t + 4) + '" class="axt end">kg lost</text></svg><span class="sc-hint">' + ic("i-cursor") + 'Touch a dot</span></div>';
    var cards = $$(".voices .voice");
    function hl(i){ cards.forEach(function(c, k){ c.classList.toggle("lit", k === i); }); $$(".dot", sc).forEach(function(d){ d.classList.toggle("on", +d.dataset.i === i); }); }
    $$(".dot", sc).forEach(function(d){ d.addEventListener("pointerenter", function(){ hl(+d.dataset.i); }); d.addEventListener("click", function(){ hl(+d.dataset.i); cards[+d.dataset.i].scrollIntoView({behavior: reduce ? "auto" : "smooth", block:"center"}); }); });
    sc.addEventListener("pointerleave", function(){ hl(-1); });
    cards.forEach(function(c, k){ c.addEventListener("pointerenter", function(){ $$(".dot", sc).forEach(function(d){ d.classList.toggle("on", +d.dataset.i === k); }); }); });
  }
  /* kg dials on story cards: one scale, 0 to 20 kg */
  $$("[data-kg]").forEach(function(c){
    var kg = +c.dataset.kg, R = 30, Cc = Math.PI*R, f = Math.min(1, kg/20);
    c.insertAdjacentHTML("afterbegin", '<div class="dial"><svg viewBox="0 0 80 46" aria-hidden="true"><path d="M10 40 A30 30 0 0 1 70 40" class="dt"/><path d="M10 40 A30 30 0 0 1 70 40" class="dv" style="--c:' + Cc.toFixed(1) + ';--v:' + (Cc*f).toFixed(1) + '"/></svg><span>0 · 20 kg</span></div>');
  });

  /* ---------- 7. about: the method as a molecule ---------- */
  var mol = $("[data-lab=molecule]");
  if(mol){
    var pillars = $$(".pillars .pillar");
    var AT = [{x:18, y:58, i:"i-tube", t:"Blood report"}, {x:50, y:26, i:"i-leaf", t:"Food"}, {x:82, y:58, i:"i-brain", t:"Mind"}];
    mol.innerHTML = '<svg class="mol-bonds" viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true"><line x1="18" y1="58" x2="50" y2="26"/><line x1="50" y1="26" x2="82" y2="58"/><line x1="18" y1="58" x2="82" y2="58" class="dash"/>' +
      '<circle class="e e1" r="1.1"/><circle class="e e2" r="1.1"/><circle class="e e3" r="1.1"/></svg>' +
      AT.map(function(a, k){ return '<button class="atom" data-k="' + k + '" style="left:' + a.x + '%;top:' + (a.y/80*100) + '%"><span class="hexi xl"><svg class="frame" viewBox="0 0 24 24" preserveAspectRatio="none"><path d="M12 1.2l9.6 5.4v10.8L12 22.8l-9.6-5.4V6.6z"/></svg>' + ic(a.i) + '</span><b>' + a.t + '</b></button>'; }).join("") +
      '<span class="mol-core">' + ic("i-atom") + '</span>';
    function on(k){ $$(".atom", mol).forEach(function(a){ a.classList.toggle("on", +a.dataset.k === k); }); pillars.forEach(function(p, j){ p.classList.toggle("lit", j === k); }); }
    $$(".atom", mol).forEach(function(a){ a.addEventListener("pointerenter", function(){ on(+a.dataset.k); }); a.addEventListener("click", function(){ on(+a.dataset.k); }); });
    pillars.forEach(function(p, j){ p.addEventListener("pointerenter", function(){ on(j); }); });
    on(0);
  }
  /* fact rings */
  $$(".facts .fact").forEach(function(f, k){
    var icons = ["i-users", "i-globe", "i-spark", "i-clock"];
    f.insertAdjacentHTML("afterbegin", '<div class="fring2"><svg viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="26" class="bg"/><g class="spin"><circle cx="29" cy="29" r="21" class="tk"/><circle cx="29" cy="29" r="26" class="arc"/></g></svg>' + ic(icons[k] || "i-spark") + '</div>');
  });

  /* ---------- 8. contact: live IST clock, are we open right now? ---------- */
  var ist = $("[data-lab=istclock]");
  if(ist){
    var R2 = 70, OPEN = [9, 19];
    function pt(h, r){ var a = (h/24)*2*Math.PI - Math.PI/2; return [100 + r*Math.cos(a), 100 + r*Math.sin(a)]; }
    var p0 = pt(OPEN[0], R2), p1 = pt(OPEN[1], R2);
    var hrs = [0, 6, 12, 18].map(function(h){ var q = pt(h, 88); return '<text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 3).toFixed(1) + '" class="axt">' + (h < 10 ? "0" + h : h) + '</text>'; }).join("");
    ist.innerHTML = '<div class="ist-ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="' + R2 + '" class="bg"/>' +
      '<path d="M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A' + R2 + ' ' + R2 + ' 0 0 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + '" class="open"/>' + hrs +
      '<line x1="100" y1="100" x2="100" y2="38" class="needle"/><circle cx="100" cy="100" r="4" class="hub"/></svg>' +
      '<div class="ist-c"><b class="ist-t">--:--</b><span>IST now</span></div></div>' +
      '<div class="ist-info"><span class="ist-badge"><i></i><b class="ist-s">Checking</b></span><p class="ist-l"></p></div>';
    var needle = $(".needle", ist), tEl = $(".ist-t", ist), sEl = $(".ist-s", ist), lEl = $(".ist-l", ist);
    function tick(){
      var nowD = new Date(), parts = new Intl.DateTimeFormat("en-GB", {timeZone:"Asia/Kolkata", hour:"2-digit", minute:"2-digit", weekday:"short", hour12:false}).formatToParts(nowD);
      var g = {}; parts.forEach(function(p){ g[p.type] = p.value; });
      var h = +g.hour % 24, m = +g.minute, dec = h + m/60, sun = g.weekday === "Sun";
      tEl.textContent = (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
      needle.setAttribute("transform", "rotate(" + (dec/24*360).toFixed(1) + " 100 100)");
      var open = !sun && dec >= OPEN[0] && dec < OPEN[1];
      ist.classList.toggle("is-open", open); sEl.textContent = open ? "Open now" : "Closed now";
      /* 9:00 IST in the visitor's own time */
      var base = new Date(Date.UTC(nowD.getUTCFullYear(), nowD.getUTCMonth(), nowD.getUTCDate(), 3, 30));
      var local = base.toLocaleTimeString([], {hour:"numeric", minute:"2-digit"});
      lEl.innerHTML = open ? "We usually reply within the day." : "Replies start at 9:00 IST, that is <b>" + local + "</b> your time. Mon to Sat.";
    }
    tick(); setInterval(tick, 20000);
  }
  var CH = {WhatsApp:"i-chat", Phone:"i-phone", Email:"i-mail", Hours:"i-clock"};
  $$(".clist > div").forEach(function(d){ var m = $(".mono", d), k = m && m.textContent.trim(); if(CH[k]){ d.classList.add("crow"); d.insertAdjacentHTML("afterbegin", '<span class="hexi lg' + (k === "WhatsApp" ? ' pulse' : '') + '"><svg class="frame" viewBox="0 0 24 24" preserveAspectRatio="none"><path d="M12 1.2l9.6 5.4v10.8L12 22.8l-9.6-5.4V6.6z"/></svg>' + ic(CH[k]) + '</span>'); } });

  /* ---------- number tickers anywhere ---------- */
  if(!reduce && "IntersectionObserver" in window){
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(!e.isIntersecting) return; io.unobserve(e.target);
      var b = e.target, to = +b.dataset.to, dec = +(b.dataset.dec || 0), t0 = null;
      (function step(t){ if(!t0) t0 = t; var p = Math.min(1, (t - t0)/1400); p = 1 - Math.pow(1 - p, 3); b.textContent = (to*p).toFixed(dec); if(p < 1) requestAnimationFrame(step); })(performance.now());
    }); }, {threshold:.4});
    $$("[data-lab] [data-to]").forEach(function(b){ io.observe(b); });
  }
})();
