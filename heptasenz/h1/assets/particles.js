/* Round 4 · holographic particle organs for HeptaSenz.
   Particle sources: assets/particles/<organ>.js -> window.ORGAN_DATA[organ] = {n, pos (int16 base64, /10000), nrm (int8 base64, /127)}.
   Replace any one file (same organ name) to swap that organ's particles.
   body[data-pmode]: h1 dark orbit · h2 light lab paper · h3 gut-brain axis · h4 microbiome cloud. */
(function(){
  var T = window.THREE, D = window.ORGAN_DATA || {};
  var stage = document.getElementById("pstage");
  if(!stage || !T) return;
  var mode = document.body.dataset.pmode || "h1";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var light = false; // twin language: all four stay on the near-black twin ground
  function paused(){ return document.body.classList.contains("paused"); }

  function decode(o){
    function b64(s){ var b = atob(s), a = new Uint8Array(b.length); for(var i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return a; }
    var p = new Int16Array(b64(o.pos).buffer), n = new Int8Array(b64(o.nrm).buffer);
    var P = new Float32Array(o.n*3), N = new Float32Array(o.n*3);
    for(var i=0;i<o.n*3;i++){ P[i] = p[i]/10000; N[i] = n[i]/127; }
    return {P:P, N:N, n:o.n};
  }
  var ORG = {}; Object.keys(D).forEach(function(k){ ORG[k] = decode(D[k]); });
  if(!ORG.gut){ stage.classList.add("nowebgl"); return; }

  var renderer;
  try{ renderer = new T.WebGLRenderer({antialias:false, alpha:true, powerPreference:"high-performance"}); }
  catch(e){ stage.classList.add("nowebgl"); return; }
  var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(dpr);
  stage.appendChild(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden","true");
  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(32, 1, 0.1, 100);

  var VERT = [
  "attribute vec3 aNormal; attribute float aSeed; attribute float aHi; attribute vec3 aFrom; attribute float aKind;",
  "uniform float uTime; uniform float uSize; uniform float uDpr; uniform float uForm;",
  "varying float vA; varying float vHi; varying float vKind; varying float vSeed;",
  "float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }",
  "void main(){",
  "  vec3 p = position;",
  "  float f = smoothstep(0.0, 1.0, uForm);",
  "  p = mix(aFrom, p, f);",
  "  vec4 mv = modelViewMatrix * vec4(p,1.0);",
  "  vec3 vn = normalize(normalMatrix * aNormal);",
  "  float nz = abs(vn.z);",
  "  float fres = 0.15 + 0.85*(1.0-nz)*(1.0-nz);",
  "  if(aKind > 0.5){",
  "    vec3 L = normalize(vec3(-0.55,0.45,0.7));",
  "    float lam = max(abs(dot(vn,L)), 0.62*nz);",
  "    fres = 0.06 + 0.25*(1.0-nz)*(1.0-nz) + 0.9*pow(lam,2.5);",
  "    if(aKind > 1.5) fres *= 0.42;",
  "  }",
  "  float h = hash(position);",
  "  float spark = 1.0 + step(0.985, fract(h*7.31))*3.5;",
  "  float tw = 0.85 + 0.15*sin(uTime*2.2 + h*6.2832);",
  "  vA = (0.25+fres)*spark*tw; vHi = aHi; vKind = aKind; vSeed = aSeed;",
  "  gl_Position = projectionMatrix * mv;",
  "  gl_PointSize = clamp(uSize * uDpr * (3.4 / -mv.z), 1.0*uDpr, 3.6*uDpr);",
  "}"].join("\n");
  var FRAG = [
  "precision mediump float;",
  "uniform vec3 uBase; uniform vec3 uHiCol; uniform vec3 uShell; uniform float uOpacity; uniform float uDim; uniform float uGain;",
  "varying float vA; varying float vHi; varying float vKind; varying float vSeed;",
  "void main(){",
  "  vec2 c = gl_PointCoord - 0.5; float d = dot(c,c)*4.0;",
  "  float a = (1.0-d); a = a*a;",
  "  if(a<=0.0) discard;",
  "  vec3 col; float al;",
  "  if(vKind > 0.5){ col = uShell; al = vA * uDim; }",
  "  else {",
  "    col = mix(uBase, uHiCol, vHi);",
  "    col = mix(col, vec3(1.0), vHi*0.18);",
  "    al = vA * mix(uDim, 1.0, vHi) * uGain;",
  "  }",
  "  gl_FragColor = vec4(col*al, a*uOpacity);",
  "}"].join("\n");
  var PAL = { h1:{base:"#8A72FF", hi:"#CFC4FF", shell:"#E6EBEC"}, h2:{base:"#62D68E", hi:"#BFF5D2", shell:"#E6EBEC"}, h3:{base:"#8A72FF", hi:"#CFC4FF", shell:"#E6EBEC"}, h4:{base:"#8A72FF", hi:"#D9D2FF", shell:"#E6EBEC"} };
  var PL = PAL[mode] || PAL.h1;
  var BASE = PL.base, HIC = PL.hi;

  // parts: [{organ, offset:[x,y,z], scale}]
  function makeCloud(parts, opts){
    opts = opts || {};
    var total = 0; parts.forEach(function(p){ total += ORG[p.organ] ? ORG[p.organ].n : 0; });
    var pos = new Float32Array(total*3), nrm = new Float32Array(total*3), from = new Float32Array(total*3);
    var seed = new Float32Array(total), hi = new Float32Array(total), kind = new Float32Array(total);
    var owner = [], o = 0, ranges = {};
    parts.forEach(function(pt){
      var O = ORG[pt.organ]; if(!O) return;
      var off = pt.offset || [0,0,0], sc = pt.scale || 1;
      ranges[pt.organ] = [o, O.n];
      for(var i=0;i<O.n;i++){
        var j = (o+i)*3;
        pos[j] = O.P[i*3]*sc+off[0]; pos[j+1] = O.P[i*3+1]*sc+off[1]; pos[j+2] = O.P[i*3+2]*sc+off[2];
        nrm[j] = O.N[i*3]; nrm[j+1] = O.N[i*3+1]; nrm[j+2] = O.N[i*3+2];
        seed[o+i] = Math.random(); kind[o+i] = pt.organ === "body" ? (O.P[i*3+1] > 0.60 ? 2 : 1) : 0;
        owner.push(pt.organ);
        if(opts.cloud){
          var a = Math.random()*6.2831, b = Math.acos(2*Math.random()-1), r = 0.9 + Math.random()*1.3;
          from[j] = Math.sin(b)*Math.cos(a)*r*1.15; from[j+1] = Math.cos(b)*r*1.25; from[j+2] = Math.sin(b)*Math.sin(a)*r*0.9;
        } else { from[j]=pos[j]; from[j+1]=pos[j+1]; from[j+2]=pos[j+2]; }
      }
      o += O.n;
    });
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos,3));
    g.setAttribute("aNormal", new T.BufferAttribute(nrm,3));
    g.setAttribute("aSeed", new T.BufferAttribute(seed,1));
    g.setAttribute("aHi", new T.BufferAttribute(hi,1));
    g.setAttribute("aFrom", new T.BufferAttribute(from,3));
    g.setAttribute("aKind", new T.BufferAttribute(kind,1));
    var m = new T.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent:true, depthWrite:false,
      blending: T.AdditiveBlending,
      uniforms:{ uTime:{value:0}, uSize:{value: 1.55}, uDpr:{value:dpr}, uForm:{value: opts.cloud?0:1},
        uOpacity:{value:1}, uDim:{value: 0.42}, uGain:{value: 0.95}, uShell:{value:new T.Color(PL.shell)},
        uBase:{value:new T.Color(BASE)}, uHiCol:{value:new T.Color(HIC)} }
    });
    var pts = new T.Points(g, m);
    pts.userData = {owner:owner, hi:hi, hiCur:new Float32Array(total), ranges:ranges, from:from, pos:pos, n:total};
    return pts;
  }

  function hexTarget(cloud, k){
    // H4: points of organ k morph toward a hexagon outline (heptagon-logo hexagon) in XY
    var R = cloud.userData.ranges[k]; if(!R) return null;
    var out = new Float32Array(R[1]*3);
    for(var i=0;i<R[1];i++){
      var u = i / R[1] * 6, e = Math.floor(u), f = u - e;
      var a0 = Math.PI/6 + e*Math.PI/3, a1 = a0 + Math.PI/3, rad = 1.35;
      var x0 = Math.cos(a0)*rad, y0 = Math.sin(a0)*rad, x1 = Math.cos(a1)*rad, y1 = Math.sin(a1)*rad;
      var ring = (i % 5) / 5; var inset = 1 - ring*0.06;
      out[i*3] = (x0 + (x1-x0)*f)*inset; out[i*3+1] = (y0 + (y1-y0)*f)*inset; out[i*3+2] = (Math.random()-.5)*0.04;
    }
    return {start:R[0], n:R[1], pos:out};
  }

  var root = new T.Group(); scene.add(root);
  var clouds = {}, offsets = {};
  var ORGK = ["gut","stomach","liver","pancreas","brain","thyroid","adrenals"].filter(function(k){ return ORG[k]; });
  var parts = ORGK.map(function(k){ return {organ:k}; });
  if(ORG.body) parts.push({organ:"body"});
  clouds.abd = makeCloud(parts, {cloud: mode === "h4"});
  root.add(clouds.abd);

  function centroid(organ, cloud){
    var O = ORG[organ]; var c = new T.Vector3();
    for(var i=0;i<O.n;i++){ c.x += O.P[i*3]; c.y += O.P[i*3+1]; c.z += O.P[i*3+2]; }
    return c.divideScalar(O.n);
  }
  var anchors = {};
  ["gut","stomach","liver","pancreas","brain","thyroid","adrenals"].forEach(function(k){ if(ORG[k]) anchors[k] = centroid(k); });
  if(anchors.thyroid) anchors.hormones = anchors.thyroid.clone();
  anchors.mind = anchors.brain;

  // thread for H3
  var thread = null, TN = 3000;
  if(mode === "h3"){
    var tp = new Float32Array(TN*3), ts = new Float32Array(TN);
    for(var q=0;q<TN;q++) ts[q] = Math.random();
    var tg = new T.BufferGeometry(); tg.setAttribute("position", new T.BufferAttribute(tp,3));
    thread = new T.Points(tg, new T.PointsMaterial({color:0xD8D1FF, size:0.012, transparent:true, opacity:0.8, depthWrite:false, blending:T.AdditiveBlending}));
    root.add(thread);
  }
  // H4: microbiome colony swirling around the organs
  var colony = null, CN = 5200, cBase = null, cSeed = null;
  if(mode === "h4"){
    var cp = new Float32Array(CN*3); cBase = new Float32Array(CN*4);
    for(var ci=0;ci<CN;ci++){
      var rr = 0.36 + Math.pow(Math.random(),0.8)*0.34, aa = Math.random()*6.2831, yy = (Math.random()-0.5)*1.75;
      cBase[ci*4] = rr; cBase[ci*4+1] = aa; cBase[ci*4+2] = yy; cBase[ci*4+3] = 0.35 + Math.random()*0.8;
    }
    var cg = new T.BufferGeometry(); cg.setAttribute("position", new T.BufferAttribute(cp,3));
    colony = new T.Points(cg, new T.PointsMaterial({color:0xB7AEFF, size:0.007, transparent:true, opacity:0.55, depthWrite:false, blending:T.AdditiveBlending}));
    root.add(colony);
  }
  // dust
  (function(){
    var n = 700, pos = new Float32Array(n*3);
    for(var i=0;i<n;i++){ pos[i*3]=(Math.random()-.5)*10; pos[i*3+1]=(Math.random()-.5)*9; pos[i*3+2]=(Math.random()-.5)*5-1.5; }
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos,3));
    scene.add(new T.Points(g, new T.PointsMaterial({color: 0xB9A8FF, size:0.008, transparent:true, opacity: 0.22, depthWrite:false})));
  })();

  var steps = [].slice.call(document.querySelectorAll("[data-organ-step]"));
  var pills = [].slice.call(document.querySelectorAll("[data-organ-pill]"));
  var tags = [].slice.call(document.querySelectorAll("[data-tag]"));
  var seq = (stage.dataset.seq || "gut,stomach,liver,pancreas").split(",");
  var labels = stage.dataset.labels ? JSON.parse(stage.dataset.labels) : {};
  var cur = 0, manual = -1, target = seq[0];
  var mx = 0, my = 0, px = 0, py = 0, W = 1, H = 1, mobile = false;

  function resize(){
    W = stage.clientWidth; H = stage.clientHeight; mobile = window.innerWidth < 981;
    renderer.setSize(W, H, false); camera.aspect = W/H; camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize); resize();

  function setActive(i){
    cur = i; target = seq[i]; stage.dataset.active = target;
    pills.forEach(function(p){ var on = p.dataset.organPill === target; p.classList.toggle("on", on); p.setAttribute("aria-pressed", on ? "true" : "false"); });
    steps.forEach(function(s, j){ s.classList.toggle("on", j === i); });
    var lab = document.querySelector("[data-organ-label]"); if(lab) lab.textContent = labels[target] || target;
    var idx = document.querySelector("[data-organ-index]"); if(idx) idx.textContent = ("0"+(i+1)) + " / 0" + seq.length;
  }
  setActive(0);
  pills.forEach(function(p){
    p.addEventListener("click", function(){
      var i = seq.indexOf(p.dataset.organPill); if(i < 0) return;
      manual = i; setActive(i);
      if(steps.length > 1 && steps[i]) steps[i].scrollIntoView({behavior: reduce ? "auto" : "smooth", block:"center"});
    });
  });

  var track = document.querySelector("[data-track]") || stage;
  function scrollState(){
    var r = track.getBoundingClientRect(); var total = r.height - window.innerHeight;
    return total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
  }
  function onScroll(){
    if(steps.length < 2) return;
    var p = scrollState();
    var i = Math.min(steps.length-1, Math.floor(p * steps.length));
    if(manual >= 0){ if(i === manual) manual = -1; else return; }
    if(i !== cur) setActive(i);
  }
  window.addEventListener("scroll", onScroll, {passive:true}); onScroll();
  if(window.matchMedia("(pointer:fine)").matches){
    window.addEventListener("pointermove", function(e){ mx = (e.clientX/window.innerWidth - .5)*2; my = (e.clientY/window.innerHeight - .5)*2; }, {passive:true});
  }
  var visible = true;
  if("IntersectionObserver" in window) new IntersectionObserver(function(es){ visible = es[0].isIntersecting; }, {threshold:0}).observe(stage);

  var clock = new T.Clock(), t0 = 0, form = 0, brainMix = 0;
  var v3 = new T.Vector3();
  function placeTags(){
    tags.forEach(function(t){
      var k = t.dataset.anchor || t.dataset.tag, a = anchors[k]; if(!a) return;
      v3.copy(a);
      var showBrain = brainMix > 0.5;
      root.localToWorld(v3); v3.project(camera);
      var x = (v3.x*.5+.5)*W, y = (-v3.y*.5+.5)*H;
      if(mobile){ x = Math.min(x, W - 285); x = Math.max(x, 60); }
      t.style.left = x.toFixed(1)+"px"; t.style.top = y.toFixed(1)+"px";
      var card = t.querySelector(".card");
      if(card && !mobile){
        var cw = card.offsetWidth || 200, dx = parseFloat(getComputedStyle(t).getPropertyValue("--dx")) || 0;
        var flip = t.dataset.flip;
        if(flip === undefined){ flip = (dx >= 0 && x + dx + cw > W - 20) ? "1" : "0"; if(dx < 0 && x + dx < 20) flip = "r"; t.dataset.flip = flip; }
        if(flip === "1"){ card.style.left = (-(dx) - cw) + "px"; }
        if(flip === "r"){ card.style.left = Math.abs(dx) + "px"; }
        var ld = t.querySelector(".lead");
        if(ld && flip !== "0"){ var dy = parseFloat(getComputedStyle(t).getPropertyValue("--dy")) || 0; var ex = flip === "1" ? -(dx) : Math.abs(dx); var L = Math.hypot(ex, dy + 20); ld.style.width = L.toFixed(0) + "px"; ld.style.transform = "rotate(" + (Math.atan2(dy + 20, ex) * 57.2958).toFixed(1) + "deg)"; }
      }
      var on = (t.dataset.tag === target);
      t.classList.toggle("on", on);
    });
  }

  function updateHi(cloud, dt, keyFn){
    var ud = cloud.userData, attr = cloud.geometry.attributes.aHi, arr = attr.array, changed = false;
    var k = reduce ? 1 : Math.min(1, dt*4.5);
    for(var i=0;i<ud.n;i++){
      var want = keyFn(ud.owner[i]);
      var c = arr[i] + (want - arr[i]) * k;
      if(Math.abs(c - arr[i]) > 0.0005) changed = true;
      arr[i] = c;
    }
    if(changed) attr.needsUpdate = true;
  }

  function frame(){
    requestAnimationFrame(frame);
    var dt = Math.min(clock.getDelta(), 0.05);
    if(!visible) return;
    var run = !reduce && !paused();
    if(run) t0 += dt;
    var p = scrollState();
    px += (mx - px)*0.04; py += (my - py)*0.04;
    Object.keys(clouds).forEach(function(c){ clouds[c].material.uniforms.uTime.value = t0; });

    {
      var aspect = W/H;
      var yawIdle = reduce ? 0.18 : 0.18 + 0.55*Math.sin(t0*2*Math.PI/22);
      var dist = mobile ? 3.9 : (aspect < 1.3 ? 3.7 : 3.25);
      var lookY = mobile ? -0.30 : -0.02;
      var pp = Math.min(1, p*1.05);
      if(mode === "h3"){
        lookY = (mobile ? -0.10 : -0.02) + (0.62 - pp*0.66);
        dist = mobile ? 3.3 : 1.95;
        if(mobile) lookY -= 0.42;
      }
      var yy = yawIdle + px*0.12;
      camera.position.set(Math.sin(yy) * dist, lookY + 0.04 - py*0.08, Math.cos(yy) * dist);
      camera.lookAt(0, lookY, 0);
      root.rotation.y = p * 0.9 + (mode === "h3" ? -0.25 : 0);
      root.rotation.x = 0;
      var sc = mobile ? 1.12 : (mode === "h2" ? 1.02 : 1.22);
      sc = mobile ? 0.70 : (mode === "h2" ? 0.80 : 0.84);
      if(mode !== "h3"){ dist = mobile ? 3.6 : 3.25; camera.position.setLength(dist); }
      root.scale.setScalar(sc);
      root.position.x = mobile ? 0.0 : (mode === "h2" ? 0.0 : (mode === "h3" ? 0.52 : 0.78));
      root.position.y = mobile ? -0.40 : 0.0;

      updateHi(clouds.abd, dt, function(o){
        if(o === "body") return 0;
        if(target === "hormones") return (o === "thyroid" || o === "adrenals") ? 1 : 0.12;
        if(target === "gut") return (o === "gut") ? 1 : (o === "stomach" ? 0.45 : 0.18);
        if(target === "mind" || target === "brain") return o === "brain" ? 1 : 0.12;
        return o === target ? 1 : 0.16;
      });
      if(thread){
        var arr = thread.geometry.attributes.position.array;
        var rev = Math.min(1, Math.max(0.03, pp*1.25));
        var top = 0.74, bot = 0.20;
        for(var i=0;i<TN;i++){
          var s = (i/TN) * rev, strand = i % 3;
          var f = 1 - s;
          var jit = ((i*0.618034) % 1 - 0.5)*0.010;
          arr[i*3] = 0.0 + Math.sin(s*3.14159)*0.05 + Math.sin(s*9.0 + t0*0.5 + strand*2.1)*0.012 + jit + (strand-1)*0.012;
          arr[i*3+1] = top + (bot - top) * s;
          arr[i*3+2] = 0.075 - s*0.0 + Math.cos(s*6.28 + strand*2.1)*0.012 + jit;
        }
        thread.geometry.attributes.position.needsUpdate = true;
      }
      if(mode === "h4"){
        if(reduce) form = 1; else form = Math.min(1, form + dt*0.32);
        clouds.abd.material.uniforms.uForm.value = form;
      }
    }
    if(colony){
      var ca = colony.geometry.attributes.position.array;
      var spread = 1 + (1-form)*0.9;
      for(var cj=0;cj<CN;cj++){
        var r0 = cBase[cj*4]*(1 + (1-form)*0.5), a0 = cBase[cj*4+1] + t0*0.10*cBase[cj*4+3] + cBase[cj*4+2]*0.9;
        ca[cj*3] = Math.cos(a0)*r0*1.05; ca[cj*3+1] = cBase[cj*4+2] + Math.sin(t0*0.4 + cBase[cj*4+1]*3)*0.05; ca[cj*3+2] = Math.sin(a0)*r0*0.8;
      }
      colony.geometry.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
    placeTags();
  }
  frame();
  stage.classList.add("ready");
  window.__pstage = {clouds:clouds, camera:camera, root:root};
})();
