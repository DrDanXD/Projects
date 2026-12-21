/* LIVE layer: real photos (Unsplash License) + sourced organ data cards */
(function(){
  var U = "https://images.unsplash.com/";
  function img(id, w){ return U + id + "?auto=format&fit=crop&w=" + (w||900) + "&q=70"; }
  var PH = {
    "program-happy-150.html": {id:"photo-1787024231387-edccb8c44700", cap:"Idli, dosa, vada. Nothing banned.", pos:"center"},
    "program-menopause.html": {id:"photo-1544264796-acfb69e05b37", cap:"Midlife, with energy to spare.", pos:"center 30%"},
    "program-d-diet.html":    {id:"photo-1682342287771-ba352ea7e315", cap:"Steady sugar, starting at the plate.", pos:"center"},
    "program-counselling.html": {id:"photo-1573497620053-ea5300f94f21", cap:"Someone who listens first.", pos:"center 35%"}
  };
  var PLATE = [
    ["photo-1589301760014-d929f3979dbc", "Idli", "center"],
    ["photo-1668236543090-82eba5ee5976", "Dosa", "center"],
    ["photo-1716550781939-beb7d7247aae", "Biryani", "center"],
    ["photo-1546630392-db5b1f04874a", "Fruit", "center"]
  ];

  /* 1. Program cards wear their photo */
  document.querySelectorAll("a.prog[href]").forEach(function(a){
    var p = PH[a.getAttribute("href")]; if(!p) return;
    var s = document.createElement("span"); s.className = "ph"; s.setAttribute("aria-hidden","true");
    s.style.backgroundImage = "url(" + img(p.id, 700) + ")"; s.style.backgroundPosition = p.pos;
    a.insertBefore(s, a.firstChild); a.classList.add("has-ph");
  });

  /* 2. Program pages open with a real moment */
  var file = location.pathname.split("/").pop();
  var hdr = document.querySelector("header.ptrack, header.phero");
  if(PH[file] && hdr){
    var sec = document.createElement("section"); sec.className = "tight photo-moment";
    sec.innerHTML = '<div class="wrap"><figure class="pm rv in"><img loading="lazy" alt="" style="object-position:' + PH[file].pos + '" src="' + img(PH[file].id, 1600) + '"><figcaption><span class="mono">HeptaSenz</span><b>' + PH[file].cap + '</b></figcaption></figure></div>';
    hdr.parentNode.insertBefore(sec, hdr.nextSibling);
  }

  /* 3. Ring with the number on it (arc length = value) */
  function ring(n, v, sz){
    var r = 25, c = 2*Math.PI*r, arc = v == null ? "" :
      '<circle class="a" cx="30" cy="30" r="' + r + '" style="--c:' + c.toFixed(1) + ';--v:' + (c*v/100).toFixed(1) + '"/>';
    var ticks = ""; for(var i=0;i<40;i++){ var t=i/40*2*Math.PI; ticks += '<line x1="' + (30+20*Math.sin(t)).toFixed(2) + '" y1="' + (30-20*Math.cos(t)).toFixed(2) + '" x2="' + (30+(i%5?18.6:17.4)*Math.sin(t)).toFixed(2) + '" y2="' + (30-(i%5?18.6:17.4)*Math.cos(t)).toFixed(2) + '"/>'; }
    return '<span class="dring' + (sz ? " " + sz : "") + '"><svg viewBox="0 0 60 60" aria-hidden="true"><circle class="b" cx="30" cy="30" r="' + r + '"/>' + arc + '<g class="tk">' + ticks + '</g></svg><b' + (n.length > 4 ? ' class="sm"' : '') + '>' + n + '</b></span>';
  }

  /* 4. Hero organ cards: one sourced number each */
  var ORG = {
    gut:      {n:"38T", v:null, t:"bacteria live in you, mostly in the gut", s:"Sender et al. · PLoS Biol 2016", u:"https://doi.org/10.1371/journal.pbio.1002533"},
    stomach:  {n:"12%", v:12, t:"less eaten when each bite is chewed 40 times, not 15", s:"Li et al. · AJCN 2011", u:"https://pubmed.ncbi.nlm.nih.gov/21775556/"},
    liver:    {n:"90%", v:90, t:"saw liver inflammation clear after losing 10% of weight", s:"Vilar-Gomez · Gastroenterology 2015", u:"https://doi.org/10.1053/j.gastro.2015.04.005"},
    pancreas: {n:"58%", v:58, t:"fewer new diabetes cases with lifestyle change", s:"DPP · NEJM 2002", u:"https://doi.org/10.1056/NEJMoa012512"},
    brain:    {n:"90%", v:90, t:"of the body's serotonin is made in the gut", s:"Yano et al. · Cell 2015", u:"https://pubmed.ncbi.nlm.nih.gov/25860609/"},
    hormones: {n:"1 in 10", v:11.5, t:"women of reproductive age have PCOS", s:"WHO fact sheet · 2023", u:"https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome"}
  };
  document.querySelectorAll(".gtag[data-tag]").forEach(function(g){
    var d = ORG[g.dataset.tag], card = g.querySelector(".card"); if(!d || !card) return;
    var label = (card.querySelector("small") || {}).textContent || "";
    card.classList.add("dc");
    card.innerHTML = ring(d.n, d.v) + '<div class="dt"><small>' + label + '</small><p>' + d.t + '</p><a class="src" href="' + d.u + '" target="_blank" rel="noopener">' + d.s + ' ↗</a></div>';
  });

  /* 5. Home: a photo band where food becomes the data */
  var voices = document.getElementById("voices");
  if(voices && !document.querySelector(".foodband")){
    var B = [
      {n:"58%", v:58, t:"fewer new diabetes cases through lifestyle", s:"DPP · NEJM 2002", u:"https://doi.org/10.1056/NEJMoa012512"},
      {n:"90%", v:90, t:"saw liver inflammation clear at 10% weight loss", s:"Vilar-Gomez · Gastroenterology 2015", u:"https://doi.org/10.1053/j.gastro.2015.04.005"},
      {n:"66", v:66/254*100, t:"days, the median time for a habit to stick", s:"Lally et al. · EJSP 2010", u:"https://doi.org/10.1002/ejsp.674"}
    ];
    var sec2 = document.createElement("section"); sec2.className = "foodband";
    sec2.innerHTML = '<div class="wrap"><div class="fb rv in"><div class="fb-img">' + PLATE.map(function(t){ return '<span style="background-image:url(\'' + img(t[0], 900) + '\');background-position:' + t[2] + '"><i>' + t[1] + '</i></span>'; }).join('') + '</div><div class="fb-copy"><span class="mono">What the research says</span><h2>Food is the <em>first medicine.</em></h2><p>Change the plate. The body follows.</p></div><div class="fb-stats">' +
      B.map(function(b){ return '<a class="peb" href="' + b.u + '" target="_blank" rel="noopener">' + ring(b.n, b.v, "lg") + '<span class="pt">' + b.t + '</span><span class="src">' + b.s + ' ↗</span></a>'; }).join("") +
      '</div></div></div>';
    voices.parentNode.insertBefore(sec2, voices);
  }

  /* 6. Credit */
  var foot = document.querySelector("footer .foot");
  if(foot && !foot.querySelector(".ph-credit")){ var c = document.createElement("span"); c.className = "ph-credit"; c.innerHTML = 'Photos: <a href="https://unsplash.com/license" target="_blank" rel="noopener">Unsplash</a>'; foot.appendChild(c); }

  /* rings draw in when seen */
  if("IntersectionObserver" in window){
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("seen"); io.unobserve(e.target); } }); }, {threshold:.4});
    document.querySelectorAll(".peb .dring").forEach(function(r){ io.observe(r); });
  } else document.querySelectorAll(".dring").forEach(function(r){ r.classList.add("seen"); });
})();
