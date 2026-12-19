(function(){
  var WA_NUM = "918431513225";
  function wa(text){ return "https://wa.me/" + WA_NUM + "?text=" + encodeURIComponent(text || "hi"); }
  function $(s, r){ return (r || document).querySelector(s); }
  function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- nav ---------- */
  var nav = $("nav.top");
  if(nav) window.addEventListener("scroll", function(){ nav.classList.toggle("scrolled", window.scrollY > 40); }, {passive:true});
  var mb = $(".menu-btn"), dr = $(".drawer");
  if(mb && dr) mb.addEventListener("click", function(){ var o = dr.classList.toggle("open"); mb.setAttribute("aria-expanded", o); });
  var page = (location.pathname.split("/").pop() || "index.html");
  $$(".links a").forEach(function(a){ if(a.getAttribute("href") === page) a.classList.add("cur"); });

  /* ---------- reveal + counters ---------- */
  function countUp(el){
    if(el.dataset.done) return; el.dataset.done = 1;
    var target = +el.dataset.count, suf = el.dataset.suffix || "", t0 = null;
    if(reduce){ el.textContent = target + suf; return; }
    function step(ts){ if(!t0) t0 = ts; var p = Math.min((ts - t0) / 1000, 1), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(target * e) + suf; if(p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  if("IntersectionObserver" in window){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if(!e.isIntersecting) return; e.target.classList.add("in"); $$("[data-count]", e.target).forEach(countUp); io.unobserve(e.target); });
    }, {threshold:.12});
    $$(".rv").forEach(function(el, i){ el.style.transitionDelay = (i % 4) * 70 + "ms"; io.observe(el); });
  } else { $$(".rv").forEach(function(el){ el.classList.add("in"); }); }

  /* ---------- program data ---------- */
  var PROGS = {
    weight:{q:"Weight that won't move", n:"HEPTA Happy 150", d:"150", u:"DAYS", why:"Personal nutrition, daily rituals and counseling. Built around foods you enjoy.", href:"program-happy-150.html"},
    gut:{q:"Gut trouble", n:"HEPTA Happy 150", d:"150", u:"DAYS", why:"We remove a few foods, add them back slowly, and listen to your body.", href:"program-happy-150.html"},
    sugar:{q:"Blood sugar", n:"D-Diet Diabetes", d:"6", u:"MONTHS", why:"Steadier sugar through food and habits. Any medicine change stays with your doctor.", href:"program-d-diet.html"},
    meno:{q:"Menopause", n:"Menopause Program", d:"4", u:"MONTHS", why:"Support for sleep, hot flushes and mood. Bone and heart health too.", href:"program-menopause.html"},
    pcos:{q:"PCOS", n:"Reverse PCOS with Hepta", d:"5", u:"MONTHS", why:"Food, movement and stress care for hormone balance.", href:"programs.html"},
    sleep:{q:"Sleep", n:"Nemuru Sleep Program", d:"4", u:"MONTHS", why:"Evening rituals and food timing that help sleep come back.", href:"programs.html"},
    stress:{q:"Stress and mood", n:"Stress into Strength", d:"6", u:"SESSIONS", why:"Counseling sessions that turn pressure into steady energy.", href:"program-counselling.html"},
    blood:{q:"A better blood report", n:"RMBR Role Model Blood Report", d:"1", u:"YEAR", why:"A year of food, habits and counseling aimed at a clean blood report.", href:"programs.html"}
  };

  /* ---------- quiz ---------- */
  var ch = $("#choices"), res = $("#result");
  function pick(k){
    if(!ch) return;
    var p = PROGS[k];
    $$(".choice", ch).forEach(function(b){ b.classList.toggle("on", b.dataset.k === k); });
    res.classList.remove("show");
    setTimeout(function(){
      $("#rDur").firstChild.nodeValue = p.d;
      $("#rUnit").textContent = p.u;
      $("#rName").textContent = p.n;
      $("#rWhy").textContent = p.why;
      $("#rCta").href = wa("Hi, I'd like to know about the " + p.n + ".");
      $("#rMore").href = p.href;
      res.classList.add("show");
    }, 140);
  }
  if(ch){
    Object.keys(PROGS).forEach(function(k){
      var b = document.createElement("button"); b.className = "choice"; b.textContent = PROGS[k].q; b.dataset.k = k;
      b.addEventListener("click", function(){ pick(k); }); ch.appendChild(b);
    });
  }

  /* ---------- body map ---------- */
  var zones = {
    gut:{label:"Of the gut", title:"When food feels like <em>a fight.</em>", tags:["IBS","Acid reflux","Food intolerance","Bloating"], prog:"gut"},
    mind:{label:"Of the mind", title:"A calmer mind, <em>fed well.</em>", tags:["Stress","Anxiety","Low mood","Sleep"], prog:"stress"},
    hormones:{label:"Of hormones", title:"Hormones, back in <em>balance.</em>", tags:["Thyroid","PCOS","Menopause","Low energy"], prog:"meno"},
    body:{label:"Of the body", title:"Numbers that <em>settle down.</em>", tags:["Blood sugar","Cholesterol","Blood pressure","Fatty liver"], prog:"sugar"}
  };
  var nodes = $$(".node"), card = $("#mapCard");
  function setZone(z){
    nodes.forEach(function(n){ n.classList.toggle("on", n.dataset.zone === z); });
    card.classList.add("swap");
    setTimeout(function(){
      var d = zones[z];
      $("#mcLabel").textContent = d.label; $("#mcTitle").innerHTML = d.title;
      $("#mcTags").innerHTML = d.tags.map(function(t){ return '<span class="tag">' + t + '</span>'; }).join("");
      $("#mcGo").onclick = function(){ if(ch) pick(d.prog); };
      card.classList.remove("swap");
    }, 160);
  }
  if(card){
    nodes.forEach(function(n){
      n.addEventListener("click", function(){ setZone(n.dataset.zone); });
      n.addEventListener("mouseenter", function(){ setZone(n.dataset.zone); });
      n.addEventListener("keydown", function(e){ if(e.key === "Enter" || e.key === " "){ e.preventDefault(); setZone(n.dataset.zone); } });
    });
    setZone("gut");
  }
  var mbtn = $("#motionBtn");
  if(mbtn){
    var paused = false;
    mbtn.addEventListener("click", function(){
      paused = !paused; document.body.classList.toggle("paused", paused);
      mbtn.setAttribute("aria-label", paused ? "Play motion" : "Pause motion");
      mbtn.innerHTML = paused ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>' : '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
    });
  }

  /* ---------- journey ---------- */
  var range = $("#dayRange");
  if(range){
    var stages = [
      {to:7, phase:"Week 1", title:"Your <em>whole story.</em>", text:"We start with your body, routine, tastes and goals. Your blood report too.", chip:"One-on-one assessment"},
      {to:30, phase:"Month 1", title:"Small <em>swaps.</em>", text:"Food becomes medicine, tuned to what you already enjoy eating.", chip:"Personal nutrition plan"},
      {to:90, phase:"Months 2 and 3", title:"Rituals that <em>stick.</em>", text:"Daily habits plus counseling for the mind behind them. A small task each week.", chip:"Weekly group sessions"},
      {to:149, phase:"Months 4 and 5", title:"Your new <em>normal.</em>", text:"Fewer check-ins. More confidence. The habits run on their own.", chip:"Maintenance diet"},
      {to:150, phase:"Day 150", title:"Look <em>back.</em>", text:"We compare where you started with where you are now.", chip:"Progress review"}
    ], cur = -1;
    function setDay(v){
      v = +v; var pct = (v - 1) / 149 * 100;
      $("#dayN").textContent = v; $("#fill").style.width = pct + "%"; $("#dot").style.left = pct + "%";
      var i = 0; while(v > stages[i].to) i++;
      if(i === cur) return; cur = i;
      var body = $("#stageBody"), s = stages[i];
      body.classList.add("out");
      setTimeout(function(){ $("#sPhase").textContent = s.phase; $("#sTitle").innerHTML = s.title; $("#sText").textContent = s.text; $("#sChip").textContent = s.chip; body.classList.remove("out"); }, 150);
    }
    range.addEventListener("input", function(){ setDay(range.value); });
    setDay(1);
  }

  /* ---------- seasons ---------- */
  var SEASONS = {
    "Childhood":[["Pre Teen Nutrition","7 sessions","Healthy food habits that start young."],["Puberty","3 months","Food and body changes, explained gently."]],
    "Teens":[["Teen Diet","7 sessions","Smart choices in the years of temptation."],["Youth Nutrition","Sessions","Nutrition basics for young adults."]],
    "Marriage":[["Pre Marital","90 days","Health and emotions before the big day."],["Post Marital","90 days","Settling into a new life together."]],
    "Pregnancy":[["Pregnancy Care","5 months","Nutrition and calm for mother and baby."]],
    "Midlife":[["Menopause Program","4 months","Sleep, mood and energy through the change."],["Reverse PCOS","5 months","Food, movement and stress care for hormones."],["D-Diet Diabetes","6 months","Steadier blood sugar through daily habits."],["RMBR Role Model Blood Report","1 year","A year aimed at a clean blood report."],["H-Drive","3 months","A focused reset for energy and drive."]],
    "Later life":[["E-Guardian Elderly Care","4 months","What to eat, and what to skip, after 60."],["Healthy Ageing","21-day challenge","Three weeks of habits for a longer healthspan."]],
    "Any age":[["HEPTA Happy 150","150 days","Nutrition, rituals and counseling for lasting change."],["Nemuru Sleep","4 months","Rebuild your sleep cycle with new understanding."],["Stress into Strength","6 sessions","Turn pressure into steady energy."],["Counseling","Personal","A private space for stress, family and growth."]]
  };
  var tabs = $("#seasonTabs"), list = $("#seasonList");
  if(tabs){
    function showSeason(name){
      $$("button", tabs).forEach(function(b){ var on = b.textContent === name; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
      list.innerHTML = SEASONS[name].map(function(p, i){
        return '<a class="sp" style="animation-delay:' + (i * 60) + 'ms" target="_blank" rel="noopener" href="' + wa("Hi, I'd like to know about " + p[0] + ".") + '"><span class="t"><b>' + p[0] + '</b><span class="d">' + p[1] + '</span></span><small>' + p[2] + '</small></a>';
      }).join("");
    }
    Object.keys(SEASONS).forEach(function(n){
      var b = document.createElement("button"); b.textContent = n; b.setAttribute("role", "tab");
      b.addEventListener("click", function(){ showSeason(n); }); tabs.appendChild(b);
    });
    showSeason(tabs.dataset.start || "Any age");
  }

  /* ---------- fasting ---------- */
  var arc = $("#ringArc");
  if(arc){
    var TOTAL = 72 * 3600 * 1000, C = 2 * Math.PI * 94;
    var ms = [
      {h:12, t:"Digestion rests", d:"Your last meal is behind you. Sip water through the day."},
      {h:16, t:"Fuel starts to switch", d:"The body leans on stored energy. Keep moving gently."},
      {h:24, t:"One full day", d:"A good place to pause for first-timers. Re-feed softly."},
      {h:48, t:"Guided fasters only", d:"Go past here only if you have fasted before with guidance."},
      {h:72, t:"Shashti complete", d:"Break the fast slowly with light, warm food."}
    ];
    var msBox = $("#milestones"), ticks = $("#ringTicks");
    ms.forEach(function(m, i){
      var b = document.createElement("button");
      b.innerHTML = '<span class="h">' + m.h + ' HRS</span><span><b style="font-weight:500">' + m.t + '</b><br><span style="font-size:14px;color:var(--muted)">' + m.d + '</span></span>';
      b.addEventListener("click", function(){ $$("button", msBox).forEach(function(x){ x.classList.remove("sel"); }); b.classList.add("sel"); });
      msBox.appendChild(b);
      var a = m.h / 72 * 2 * Math.PI, x = 110 + 94 * Math.cos(a), y = 110 + 94 * Math.sin(a);
      ticks.insertAdjacentHTML("beforeend", '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4" fill="#fff" stroke="#4760D8" stroke-width="1.5"/>');
    });
    var start = null;
    try { var s0 = localStorage.getItem("hepta_fast_start"); if(s0) start = +s0; } catch(e){}
    function pad(n){ return (n < 10 ? "0" : "") + n; }
    function tick(){
      var el = start ? Math.min(Date.now() - start, TOTAL) : 0;
      var sec = Math.floor(el / 1000), h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s2 = sec % 60;
      $("#fClock").textContent = pad(h) + ":" + pad(m) + ":" + pad(s2);
      arc.style.strokeDashoffset = C * (1 - el / TOTAL);
      $("#fState").textContent = start ? (el >= TOTAL ? "Complete" : "Fasting") : "Timer ready";
      var hrs = el / 3600000;
      $$("button", msBox).forEach(function(b, i){ b.classList.toggle("reached", hrs >= ms[i].h); });
      $$("circle", ticks).forEach(function(c, i){ c.setAttribute("fill", hrs >= ms[i].h ? "#4760D8" : "#fff"); });
    }
    $("#fStart").addEventListener("click", function(){
      if(start) return;
      var ok = $("#fSafe");
      if(ok && !ok.checked){ ok.parentElement.style.color = "#B3261E"; ok.focus(); return; }
      start = Date.now(); try { localStorage.setItem("hepta_fast_start", start); } catch(e){} tick();
    });
    $("#fEnd").addEventListener("click", function(){ start = null; try { localStorage.removeItem("hepta_fast_start"); } catch(e){} tick(); });
    var share = $("#fShare");
    if(share) share.addEventListener("click", function(){
      var el = start ? Math.floor((Date.now() - start) / 3600000) : 0;
      window.open("https://wa.me/?text=" + encodeURIComponent("I'm on hour " + el + " of my Shashti Vridam fast with HeptaSenz."), "_blank", "noopener");
    });
    tick(); setInterval(tick, 1000);
  }

  /* ---------- conditions ---------- */
  var cgrid = $("#cgrid");
  if(cgrid){
    var P150 = ["HEPTA Happy 150","program-happy-150.html"], PD = ["D-Diet Diabetes","program-d-diet.html"], PM = ["Menopause Program","program-menopause.html"], PC = ["Counseling","program-counselling.html"], PA = ["All programs","programs.html"];
    var CONDS = [
      ["Mind","Anxiety and panic","Calming food rhythms, breath and counseling alongside your doctor.",PC],
      ["Mind","Low mood","Nutrition for the brain plus a space to talk. Not a replacement for therapy or medicine.",PC],
      ["Mind","Stress","Turn daily pressure into steady energy.",PC],
      ["Mind","Poor sleep","Evening rituals and food timing for deeper sleep.",PA],
      ["Mind","Stress that shows in the body","When worry lives in the stomach, head or skin.",PC],
      ["Body","Diabetes","Steadier sugar through food and habits. Medicines stay with your doctor.",PD],
      ["Body","Insulin resistance","Meals and movement that help insulin work better.",PD],
      ["Body","Weight that won't move","Gentle, personal plans. No crash diets.",P150],
      ["Body","High blood pressure","Less salt stress, more movement, calmer days.",P150],
      ["Body","High cholesterol","Fibre, good fats and fewer processed foods.",P150],
      ["Body","Fatty liver","Lighter meals and less sugar to give the liver a rest.",P150],
      ["Body","Chronic tiredness","Find the food, sleep and stress patterns behind low energy.",P150],
      ["Body","Migraine","Spot triggers in food, sleep and screen habits.",P150],
      ["Body","Acne and skin flare-ups","Food and stress patterns that show on the skin.",P150],
      ["Gut","IBS","Remove a few foods, add them back slowly, and listen.",P150],
      ["Gut","Bloating","Eat slower, chew more, and find your trigger foods.",P150],
      ["Gut","Acid reflux","Meal timing and portions that calm the burn.",P150],
      ["Gut","Food intolerance","Find what your gut handles well, one food at a time.",P150],
      ["Gut","Lactose intolerance","Dairy swaps that keep calcium and protein up.",P150],
      ["Gut","Low stomach acid","Gentle digestion support through food habits.",P150],
      ["Hormones","Thyroid","Food and lifestyle support next to your thyroid treatment.",P150],
      ["Hormones","PCOS","Food, movement and stress care for hormone balance.",PA],
      ["Hormones","Menopause","Sleep, mood and energy through the change.",PM],
      ["Hormones","Low testosterone","Sleep, strength and nutrition for energy and drive.",PA],
      ["Hormones","Cortisol imbalance","Rhythms for waking, eating and resting.",PC],
      ["Hormones","Autoimmune conditions","Anti-inflammatory eating alongside your medical care.",P150]
    ];
    var cur = "All", q = "";
    function render(){
      var rows = CONDS.filter(function(c){ return (cur === "All" || c[0] === cur) && (c[1] + " " + c[2]).toLowerCase().indexOf(q) > -1; });
      cgrid.innerHTML = rows.map(function(c, i){
        return '<div class="cond" style="animation-delay:' + Math.min(i * 30, 300) + 'ms"><span class="mono">Of the ' + c[0].toLowerCase() + '</span><h3>' + c[1] + '</h3><p>' + c[2] + '</p><a href="' + c[3][1] + '">Usually starts with ' + c[3][0] + ' →</a></div>';
      }).join("");
      $("#empty").style.display = rows.length ? "none" : "block";
    }
    $$(".fchip").forEach(function(b){ b.addEventListener("click", function(){ cur = b.dataset.f; $$(".fchip").forEach(function(x){ x.classList.toggle("on", x === b); }); render(); }); });
    $("#csearch").addEventListener("input", function(e){ q = e.target.value.toLowerCase().trim(); render(); });
    render();
  }

  /* ---------- faq ---------- */
  $$(".qa button").forEach(function(btn){
    btn.addEventListener("click", function(){ var d = btn.parentElement, o = d.classList.toggle("open"); btn.setAttribute("aria-expanded", o); });
  });

  /* ---------- contact form -> WhatsApp ---------- */
  var form = $("#waForm");
  if(form) form.addEventListener("submit", function(e){
    e.preventDefault();
    var t = "Hi, I'm " + (form.name.value || "") + (form.place.value ? " from " + form.place.value : "") + ". I'm interested in " + form.prog.value + "." + (form.msg.value ? " " + form.msg.value : "");
    window.open(wa(t), "_blank", "noopener");
  });
})();
