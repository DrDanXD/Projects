/* HeptaSenz · particle organs rendered the way the twin app renders them.
   Data: ../assets/twin/organs.bin (TWN1: JSON header, then uint16 positions + oct normals per group).
   Same shader language as the twin: lit skin and head scan over a depth shell, fresnel organs,
   breathing and heartbeat, head-first assembly, unfocused organs dissolve to dust, bloom and filmic tone.
   body[data-pmode]: h1 violet orbit · h2 mint · h3 gut-brain axis · h4 microbiome cloud. */
(function(){
  var T = window.THREE;
  var stage = document.getElementById("pstage");
  if(!stage || !T) return;
  var mode = document.body.dataset.pmode || "h1";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function paused(){ return document.body.classList.contains("paused"); }
  var BIN = stage.dataset.bin || "../assets/twin/organs.bin";

  /* ---------- palette (twin colours) ---------- */
  var WHITE=[0.90,0.93,0.94], VIOLET=[0.66,0.52,1.0], MINT=[0.45,0.92,0.62];
  var ORGAN_A = mode === "h2" ? MINT : VIOLET, ORGAN_B = mode === "h2" ? VIOLET : MINT;
  var COLORS = { skin:WHITE, head:WHITE, bone:WHITE, lungs:ORGAN_B, kidneys:ORGAN_B, brain:ORGAN_B,
    heart:ORGAN_A, liver:ORGAN_A, gut:ORGAN_A, stomach:ORGAN_A, pancreas:ORGAN_A, spleen:ORGAN_A, adrenals:ORGAN_A, thyroid:ORGAN_A };
  var FOCUS_COL = ORGAN_A;
  /* points in the full twin body / points kept here, so a thinned cloud keeps the twin's brightness */
  var FULL = { skin:309558, head:253157, bone:90000, lungs:70000, heart:64193, kidneys:45000, brain:80000, spleen:18000 };

  /* ---------- views: structure stays, the focus lights up, everything else turns to dust ---------- */
  var STRUCT = { skin:0.20, head:0.075, bone:0.05 };
  var FOCUS = {
    gut:      { gut:0.42, stomach:0.14 },
    stomach:  { stomach:0.62, gut:0.05 },
    liver:    { liver:0.36, gut:0.05 },
    pancreas: { pancreas:0.75, stomach:0.07, gut:0.05 },
    brain:    { brain:0.16 },
    mind:     { brain:0.16 },
    hormones: { thyroid:0.75, adrenals:0.6 }
  };
  var DIM = 0.045;

  /* ---------- shaders (ported from the twin renderer) ---------- */
  var PRELUDE = [
  "precision highp float;",
  "attribute vec2 oct;",
  "uniform vec3 uMin, uScale, uCenter;",
  "uniform float uTime, uGain, uScatter, uBreath, uBeat, uSize, uDpr, uNear, uIntro, uShell;",
  "uniform int uKind; uniform float uLit; uniform vec3 uEyeL; uniform vec3 uEyeR;",
  "varying float vIn; varying float vA; varying float vHash;",
  "vec3 decodeOct(vec2 e){ e = e*2.0-1.0; vec3 n = vec3(e, 1.0-abs(e.x)-abs(e.y));",
  "  float t = max(-n.z,0.0); n.x += n.x>=0.0?-t:t; n.y += n.y>=0.0?-t:t; return normalize(n); }",
  "float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }",
  "void deform(inout vec3 p, inout vec3 c, vec3 n, float h){",
  "  if(uKind==4){",
  "    float sm = smoothstep(0.78,1.0,uIntro)*(0.85+0.15*sin(uTime*0.5));",
  "    float mx = p.x + 0.004; float sx = sign(mx+0.0001); float sxs = clamp(mx/0.014,-1.0,1.0);",
  "    float keep = smoothstep(1.500,1.535,p.y);",
  "    vec3 corner = vec3(sx*0.027-0.004,1.546,0.071); float dc = distance(p,corner); float wc = exp(-dc*dc/(2.0*0.019*0.019))*keep;",
  "    p += vec3(sxs*0.006,0.0095,-0.004)*wc*sm;",
  "    vec3 cheek = vec3(sx*0.047-0.004,1.575,0.052); float dk = distance(p,cheek); float wk = exp(-dk*dk/(2.0*0.028*0.028));",
  "    p += vec3(sxs*0.0015,0.0035,0.0035)*wk*sm;",
  "    vec3 lid = vec3(sx*0.031-0.004,1.610,0.080); float dl = distance(p,lid); float wl = exp(-dl*dl/(2.0*0.012*0.012));",
  "    p.y += 0.0015*wl*sm;",
  "  }",
  "  if(uKind==1){ p = c + (p-c)*(1.0+0.028*uBreath); }",
  "  if(uKind==2){ p = c + (p-c)*(1.0+0.035*uBeat); }",
  "  if(uKind==3){ p.z += 0.004*uBreath*smoothstep(0.95,1.35,p.y)*smoothstep(1.55,1.35,p.y); }",
  "  float t = uTime;",
  "  float shoulder = smoothstep(1.15,1.45,p.y)*smoothstep(1.62,1.48,p.y);",
  "  p.y += 0.004*uBreath*shoulder; c.y += 0.004*uBreath*shoulder;",
  "  float headW = smoothstep(1.40,1.52,p.y);",
  "  float ha = 0.06*sin(t*0.37)*headW; float ca = cos(ha), sa = sin(ha);",
  "  vec2 hz = vec2(p.x, p.z+0.02); p.x = hz.x*ca - hz.y*sa; p.z = hz.x*sa + hz.y*ca - 0.02;",
  "  float nod = 0.025*sin(t*0.23)*headW; p.z += nod*(p.y-1.45); p.y -= nod*(p.z+0.02)*0.5;",
  "  float armW = smoothstep(0.15,0.24,abs(p.x))*(1.0-smoothstep(1.25,1.45,p.y));",
  "  float reach = clamp((1.45-p.y)/0.75,0.0,1.0);",
  "  p.z += 0.010*sin(t*0.6 + sign(p.x)*1.3)*armW*reach;",
  "  p.x += 0.006*sin(t*0.45 + sign(p.x)*0.7)*armW*reach*sign(p.x);",
  "  float handW = armW*(1.0-smoothstep(0.78,0.86,p.y));",
  "  p += vec3(sin(t*2.3+h*6.28), cos(t*1.9+h*4.1), sin(t*2.7+h*2.2))*0.0012*handW;",
  "  float sw = 0.012*sin(t*0.45); float cs = cos(sw), ss = sin(sw);",
  "  p.xz = vec2(p.x*cs - p.z*ss, p.x*ss + p.z*cs);",
  "  p.z += 0.004*sin(t*0.31);",
  "  float local = clamp((uIntro*1.3 - (1.75-p.y)/1.75)*3.0, 0.0, 1.0);",
  "  local = local*local*(3.0-2.0*local); vIn = local; float un = 1.0-local;",
  "  if(un>0.001){ p += n*un*(0.05+0.18*h) + vec3(sin(h*20.0+t*0.8), 0.6+0.8*h, cos(h*13.0+t*0.6))*un*un*0.10; }",
  "  if(uScatter>0.001){ float s = uScatter*uScatter;",
  "    vec3 drift = vec3(sin(uTime*0.7+h*31.0), cos(uTime*0.5+h*17.0), sin(uTime*0.9+h*7.0))*0.012;",
  "    p += n*s*(0.015+0.06*h) + drift*s; }",
  "}"].join("\n");

  var VERT = PRELUDE + "\n" + [
  "void main(){",
  "  vec3 p = uMin + position*uScale; vec3 n = decodeOct(oct);",
  "  float h = hash(p); vHash = h; vec3 c = uCenter;",
  "  deform(p, c, n, h);",
  "  vec4 mv = modelViewMatrix*vec4(p,1.0);",
  "  vec3 vn = normalize(normalMatrix*n); float nz = abs(vn.z);",
  "  float fres = 0.15 + 0.85*(1.0-nz)*(1.0-nz);",
  "  if(uLit>0.5){",
  "    vec3 L = normalize(vec3(-0.55,0.45,0.7)); float lam = max(abs(dot(vn,L)), 0.62*nz); float edge = 0.25;",
  "    if(uKind==4){ float eL = distance(p,uEyeL), eR = distance(p,uEyeR); float eye = 1.0 - smoothstep(0.012,0.03,min(eL,eR));",
  "      edge = mix(0.12,0.0,eye); fres = 0.10 + edge*(1.0-nz)*(1.0-nz) + 1.1*pow(lam,1.8); }",
  "    else { fres = 0.06 + edge*(1.0-nz)*(1.0-nz) + 0.9*pow(lam,2.5); }",
  "  }",
  "  vec4 cmv = modelViewMatrix*vec4(uCenter,1.0);",
  "  float front = clamp(((mv.z-cmv.z)+0.12)/0.24, 0.0, 1.0);",
  "  float spark = 1.0 + step(0.985, fract(h*7.31))*3.5;",
  "  float tw = 0.85 + 0.15*sin(uTime*2.2 + h*6.2832);",
  "  vA = uGain*(0.25+fres)*(0.5+0.5*front)*spark*tw*(1.0-0.55*uScatter)*(0.12+0.88*vIn);",
  "  if(uKind==4){ vA *= mix(0.42, 1.0, smoothstep(1.45, 1.57, p.y)); }",
  "  gl_Position = projectionMatrix*mv;",
  "  float d = -mv.z; gl_PointSize = clamp(uSize*uDpr*(uNear/d), 1.0*uDpr, 3.4*uDpr);",
  "}"].join("\n");

  var VERT_DEPTH = PRELUDE + "\n" + [
  "void main(){",
  "  vec3 p = uMin + position*uScale; vec3 n = decodeOct(oct);",
  "  float h = hash(p); vHash = h; vec3 c = uCenter;",
  "  deform(p, c, n, h);",
  "  vec4 mv = modelViewMatrix*vec4(p,1.0); mv.z -= 0.014;",
  "  if(vIn<0.95) mv = vec4(0.0,0.0,-1000.0,1.0);",
  "  float band = (uKind==3 || uKind==4) ? (1.0 - smoothstep(0.0,0.05,abs(p.y-1.465))) : 0.0;",
  "  mv.z -= 0.012*band; vA = 1.0;",
  "  gl_Position = projectionMatrix*mv;",
  "  float d = -mv.z;",
  "  gl_PointSize = clamp(uSize*uDpr*3.2*uShell*(uNear/d), 2.0*uDpr, 9.0*uShell*uDpr)*(1.0-(uKind==3?0.7:0.35)*band);",
  "}"].join("\n");
  var FRAG_DEPTH = "precision highp float; void main(){ vec2 c = gl_PointCoord-0.5; if(dot(c,c)>0.25) discard; gl_FragColor = vec4(0.0); }";
  var FRAG = [
  "precision highp float; uniform vec3 uColor; varying float vA; varying float vHash;",
  "void main(){ vec2 c = gl_PointCoord-0.5; float d = dot(c,c)*4.0; float a = (1.0-d); a = a*a;",
  "  if(a<=0.0) discard; gl_FragColor = vec4(uColor*vA*a, 1.0); }"].join("\n");

  /* ---------- post: bloom + the twin's tone curve, written with alpha so the page glow shows through ---------- */
  var QV = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  var Q_BRIGHT = "precision highp float; uniform sampler2D tSrc; uniform float uTh; varying vec2 vUv;" +
    "void main(){ vec3 c = texture2D(tSrc, vUv).rgb; float l = dot(c, vec3(0.2126,0.7152,0.0722));" +
    " float k = smoothstep(uTh, uTh+0.35, l); gl_FragColor = vec4(c*k, 1.0); }";
  var Q_BLUR = "precision highp float; uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;" +
    "void main(){ vec3 s = texture2D(tSrc, vUv).rgb*0.227027;" +
    " s += texture2D(tSrc, vUv+uDir*1.3846).rgb*0.316216; s += texture2D(tSrc, vUv-uDir*1.3846).rgb*0.316216;" +
    " s += texture2D(tSrc, vUv+uDir*3.2308).rgb*0.070270; s += texture2D(tSrc, vUv-uDir*3.2308).rgb*0.070270;" +
    " gl_FragColor = vec4(s, 1.0); }";
  var Q_FINAL = "precision highp float; uniform sampler2D tScene, tB1, tB2; uniform float uStr, uExp; varying vec2 vUv;" +
    "void main(){ vec3 c = texture2D(tScene, vUv).rgb + uStr*(0.55*texture2D(tB1, vUv).rgb + 0.85*texture2D(tB2, vUv).rgb);" +
    " vec3 r = 1.0 - exp(-c*uExp); float m = clamp(max(r.r, max(r.g, r.b)), 0.0, 1.0);" +
    " gl_FragColor = vec4(r, m); }";

  /* ---------- load ---------- */
  function load(url, onProgress){
    return fetch(url).then(function(res){
      if(!res.ok) throw new Error("twin data " + res.status);
      var total = +(res.headers.get("content-length") || 0) || 3800000;
      if(!res.body || !res.body.getReader) return res.arrayBuffer();
      var reader = res.body.getReader(), chunks = [], got = 0;
      function pump(){
        return reader.read().then(function(r){
          if(r.done){ var out = new Uint8Array(got), o = 0; chunks.forEach(function(c){ out.set(c, o); o += c.length; }); return out.buffer; }
          chunks.push(r.value); got += r.value.length; onProgress(Math.min(0.99, got/total)); return pump();
        });
      }
      return pump();
    }).then(function(ab){
      var buf = new Uint8Array(ab), dv = new DataView(ab);
      if(String.fromCharCode(buf[0],buf[1],buf[2],buf[3]) !== "TWN1") throw new Error("bad twin file");
      var hl = dv.getUint32(4, true);
      var meta = JSON.parse(new TextDecoder().decode(buf.subarray(8, 8+hl)));
      var base = 8 + hl, groups = {};
      meta.groups.forEach(function(g){
        var s = base + g.offset;
        groups[g.name] = { count:g.count, pos:new Uint16Array(ab.slice(s, s + g.count*6)),
          oct:new Uint8Array(ab.slice(s + g.count*6, s + g.count*8)), center:meta.centers[g.name] };
      });
      return { meta:meta, groups:groups };
    });
  }

  var renderer;
  try{ renderer = new T.WebGLRenderer({antialias:false, alpha:true, premultipliedAlpha:true, powerPreference:"high-performance"}); }
  catch(e){ stage.classList.add("nowebgl"); return; }
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(1);
  stage.appendChild(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden","true");

  var tint = mode === "h2" ? "#73EB9E" : "#A89BFF";
  var loader = document.createElement("div");
  loader.setAttribute("aria-hidden", "true");
  var lx = window.innerWidth < 981 ? "50%" : (mode === "h2" ? "52%" : (mode === "h3" ? "64%" : "71%"));
  loader.style.cssText = "position:absolute;z-index:3;left:" + lx + ";top:50%;transform:translate(-50%,-50%);display:grid;justify-items:center;gap:14px;pointer-events:none;transition:opacity .8s;font:10.5px/1 Mono,ui-monospace,monospace;letter-spacing:.16em;text-transform:uppercase;color:rgba(233,237,238,.6)";
  loader.innerHTML = '<svg width="64" height="72" viewBox="0 0 24 24" fill="none" stroke="' + tint + '" stroke-width=".7" style="filter:drop-shadow(0 0 8px ' + tint + ')"><path d="M12 1.2l9.6 5.4v10.8L12 22.8l-9.6-5.4V6.6z" opacity=".35"/><path class="tl-arc" d="M12 1.2l9.6 5.4v10.8L12 22.8l-9.6-5.4V6.6z" stroke-dasharray="0 66" stroke-width="1.1"/></svg><span>Assembling twin <b class="tl-n" style="color:' + tint + ';font-weight:400">0%</b></span>';
  stage.appendChild(loader);
  var tlArc = loader.querySelector(".tl-arc"), tlN = loader.querySelector(".tl-n");
  function progress(f){ tlArc.setAttribute("stroke-dasharray", (f*66).toFixed(1) + " 66"); tlN.textContent = Math.round(f*100) + "%"; }
  function hideLoader(){ progress(1); loader.style.opacity = "0"; setTimeout(function(){ loader.remove(); }, 900); }

  load(new URL(BIN, document.baseURI).href, progress).then(start).catch(function(err){
    if(window.console) console.warn("HeptaSenz twin:", err);
    loader.remove();
    stage.classList.add("nowebgl");
  });

  function start(data){
    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(32, 1, 0.05, 40);
    var root = new T.Group(); scene.add(root);
    var body = new T.Group(); body.position.y = -0.86; root.add(body); // twin feet at y=0; the page frame is centred on the body

    var meta = data.meta;
    var vMin = new T.Vector3().fromArray(meta.min), vScale = new T.Vector3().fromArray(meta.scale).multiplyScalar(65535);
    var eyes = meta.eyes || [[-0.0337,1.6109,0.0787],[0.0254,1.6108,0.0766]];
    var KIND = { lungs:1, heart:2, skin:3, head:4 }, SOLID = { skin:1, head:1 };
    var clouds = {};
    Object.keys(data.groups).forEach(function(name){
      var g = data.groups[name];
      var geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.BufferAttribute(g.pos, 3, true));
      geo.setAttribute("oct", new T.BufferAttribute(g.oct, 2, true));
      geo.boundingSphere = new T.Sphere(new T.Vector3().fromArray(g.center), 2);
      var col = (COLORS[name] || WHITE).slice();
      var mat = new T.ShaderMaterial({
        vertexShader:VERT, fragmentShader:FRAG, transparent:true, depthWrite:false, depthTest:false, blending:T.AdditiveBlending,
        uniforms:{
          uMin:{value:vMin}, uScale:{value:vScale}, uCenter:{value:new T.Vector3().fromArray(g.center)},
          uTime:{value:0}, uGain:{value:0}, uScatter:{value:0}, uBreath:{value:0}, uBeat:{value:0},
          uSize:{value:1.7}, uDpr:{value:dpr}, uNear:{value:1.6}, uIntro:{value:0}, uShell:{value: name === "head" ? 1 : 0.65},
          uKind:{value: KIND[name] || 0}, uLit:{value: SOLID[name] ? 1 : 0},
          uEyeL:{value:new T.Vector3().fromArray(eyes[0])}, uEyeR:{value:new T.Vector3().fromArray(eyes[1])},
          uColor:{value:new T.Vector3().fromArray(col)}
        }
      });
      var pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 1; body.add(pts);
      var c = clouds[name] = { pts:pts, mat:mat, gain:0, scatter:1, tGain:0, tScatter:1, base:col, col:col.slice(), tCol:col,
        density: (meta.full && meta.full[name]) ? meta.full[name]/g.count : (FULL[name] ? FULL[name]/g.count : 1) };
      if(SOLID[name]){
        mat.depthTest = true;
        var dm = new T.ShaderMaterial({ vertexShader:VERT_DEPTH, fragmentShader:FRAG_DEPTH, uniforms:mat.uniforms, colorWrite:false, depthWrite:true, depthTest:true, transparent:false });
        var dp = new T.Points(geo, dm); dp.frustumCulled = false; dp.renderOrder = 0; body.add(dp); c.depth = dp;
      }
    });

    /* anchors for the glass tags, in body space */
    var anchors = {};
    Object.keys(data.groups).forEach(function(k){ anchors[k] = new T.Vector3().fromArray(data.groups[k].center); });
    if(anchors.thyroid) anchors.hormones = anchors.thyroid.clone();
    if(anchors.brain){ anchors.mind = anchors.brain.clone(); }

    /* H3: the gut-brain thread (vagus), drawn in the page frame */
    var thread = null, TN = 3000;
    if(mode === "h3"){
      var tp = new Float32Array(TN*3);
      var tg = new T.BufferGeometry(); tg.setAttribute("position", new T.BufferAttribute(tp,3));
      thread = new T.Points(tg, new T.PointsMaterial({color:0xD8D1FF, size:0.006, transparent:true, opacity:0.5, depthWrite:false, depthTest:false, blending:T.AdditiveBlending}));
      root.add(thread);
    }
    /* H4: a microbiome colony swirling round the organs */
    var colony = null, CN = 5200, cBase = null;
    if(mode === "h4"){
      var cp = new Float32Array(CN*3); cBase = new Float32Array(CN*4);
      for(var ci=0;ci<CN;ci++){
        cBase[ci*4] = 0.36 + Math.pow(Math.random(),0.8)*0.34; cBase[ci*4+1] = Math.random()*6.2831;
        cBase[ci*4+2] = (Math.random()-0.5)*1.75; cBase[ci*4+3] = 0.35 + Math.random()*0.8;
      }
      var cg = new T.BufferGeometry(); cg.setAttribute("position", new T.BufferAttribute(cp,3));
      colony = new T.Points(cg, new T.PointsMaterial({color:0xB7AEFF, size:0.006, transparent:true, opacity:0.45, depthWrite:false, depthTest:false, blending:T.AdditiveBlending}));
      root.add(colony);
    }

    /* post chain */
    var HT = T.HalfFloatType;
    function rt(){ return new T.WebGLRenderTarget(2, 2, {type:HT, depthBuffer:false}); }
    var rtScene = new T.WebGLRenderTarget(2, 2, {type:HT, depthBuffer:true});
    var rA = rt(), rB = rt(), rC = rt(), rD = rt();
    var qCam = new T.OrthographicCamera(-1,1,1,-1,0,1), qScene = new T.Scene();
    var quad = new T.Mesh(new T.PlaneGeometry(2,2)); quad.frustumCulled = false; qScene.add(quad);
    function qmat(fs, u){ return new T.ShaderMaterial({vertexShader:QV, fragmentShader:fs, uniforms:u, depthTest:false, depthWrite:false}); }
    var mBright = qmat(Q_BRIGHT, {tSrc:{value:null}, uTh:{value:0.42}});
    var mBlur = qmat(Q_BLUR, {tSrc:{value:null}, uDir:{value:new T.Vector2()}});
    var mFinal = qmat(Q_FINAL, {tScene:{value:rtScene.texture}, tB1:{value:rA.texture}, tB2:{value:rC.texture}, uStr:{value:0.85}, uExp:{value:1.6}});
    function pass(m, target){ quad.material = m; renderer.setRenderTarget(target); renderer.render(qScene, qCam); }
    function blur(src, tmp, w, h, k){
      mBlur.uniforms.tSrc.value = src.texture; mBlur.uniforms.uDir.value.set(k/w, 0); pass(mBlur, tmp);
      mBlur.uniforms.tSrc.value = tmp.texture; mBlur.uniforms.uDir.value.set(0, k/h); pass(mBlur, src);
    }

    var steps = [].slice.call(document.querySelectorAll("[data-organ-step]"));
    var pills = [].slice.call(document.querySelectorAll("[data-organ-pill]"));
    var tags = [].slice.call(document.querySelectorAll("[data-tag]"));
    var seq = (stage.dataset.seq || "gut,stomach,liver,pancreas").split(",");
    var labels = stage.dataset.labels ? JSON.parse(stage.dataset.labels) : {};
    var cur = 0, manual = -1, target = seq[0];
    var mx = 0, my = 0, px = 0, py = 0, W = 1, H = 1, mobile = false;

    function resize(){
      W = stage.clientWidth; H = stage.clientHeight; mobile = window.innerWidth < 981;
      var bw = Math.round(W*dpr), bh = Math.round(H*dpr);
      renderer.setSize(bw, bh, false); renderer.domElement.style.width = "100%"; renderer.domElement.style.height = "100%";
      rtScene.setSize(bw, bh);
      var hw = Math.max(2, bw>>1), hh = Math.max(2, bh>>1), qw = Math.max(2, bw>>2), qh = Math.max(2, bh>>2);
      rA.setSize(hw, hh); rB.setSize(hw, hh); rC.setSize(qw, qh); rD.setSize(qw, qh);
      camera.aspect = W/H; camera.updateProjectionMatrix();
    }
    var fitBox = {ok:false, top:0, bot:0};
    function measureFit(){
      var sr = stage.getBoundingClientRect(), nav = document.querySelector("nav.top"), pills = document.querySelector(".p-pills");
      var top = nav ? nav.getBoundingClientRect().bottom - sr.top + 40 : 140;
      var bot = pills ? pills.getBoundingClientRect().top - sr.top - 14 : H - 120;
      if(mobile){ top = Math.max(top, H*0.18); bot = Math.min(bot, H - 150); }
      fitBox.ok = bot - top > 160; fitBox.top = Math.max(top, 0); fitBox.bot = Math.min(bot, H);
    }
    window.addEventListener("resize", function(){ setTimeout(measureFit, 50); });
    window.addEventListener("resize", resize); resize(); measureFit(); setTimeout(measureFit, 600);

    function applyView(k){
      var f = FOCUS[k] || FOCUS.gut;
      Object.keys(clouds).forEach(function(n){
        var c = clouds[n];
        if(f[n] !== undefined){ c.tGain = f[n]; c.tScatter = 0; c.tCol = FOCUS_COL; }
        else if(STRUCT[n] !== undefined){ c.tGain = STRUCT[n]; c.tScatter = 0; c.tCol = c.base; }
        else { c.tGain = n === "brain" ? 0.012 : DIM; c.tScatter = 1; c.tCol = c.base; }
      });
    }
    function setActive(i){
      cur = i; target = seq[i]; stage.dataset.active = target;
      pills.forEach(function(p){ var on = p.dataset.organPill === target; p.classList.toggle("on", on); p.setAttribute("aria-pressed", on ? "true" : "false"); });
      steps.forEach(function(s, j){ s.classList.toggle("on", j === i); });
      var lab = document.querySelector("[data-organ-label]"); if(lab) lab.textContent = labels[target] || target;
      var idx = document.querySelector("[data-organ-index]"); if(idx) idx.textContent = ("0"+(i+1)) + " / 0" + seq.length;
      applyView(target);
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

    var v3 = new T.Vector3();
    function placeTags(){
      tags.forEach(function(t){
        var k = t.dataset.anchor || t.dataset.tag, a = anchors[k]; if(!a) return;
        v3.copy(a); body.localToWorld(v3); v3.project(camera);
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
        t.classList.toggle("on", t.dataset.tag === target);
      });
    }

    var clock = new T.Clock(), t0 = reduce ? 8 : 0, intro = reduce ? 1 : 0, first = true;
    var introSpeed = mode === "h4" ? 1/5.5 : 1/3.4;
    function frame(){
      requestAnimationFrame(frame);
      var dt = Math.min(clock.getDelta(), 0.05);
      if(!visible) return;
      var run = !reduce && !paused();
      if(run) t0 += dt;
      intro = Math.min(1, intro + (reduce ? 1 : dt*introSpeed));
      var p = scrollState();
      px += (mx - px)*0.04; py += (my - py)*0.04;

      /* physiology clocks (twin: 62 bpm, 4.8 s breath) */
      var ph = (t0 * 62 / 60) % 1;
      var beat = Math.exp(-ph*ph/0.004) + 0.45*Math.exp(-(ph-0.28)*(ph-0.28)/0.004);
      var breath = Math.sin(t0 * 2 * Math.PI / 4.8);
      if(!run){ beat = 0; }

      /* camera and placement (page layout) */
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
      if(mode !== "h3"){ dist = mobile ? 3.6 : 3.25; camera.position.setLength(dist); }
      camera.lookAt(0, lookY, 0);
      root.rotation.y = p * 0.9 + (mode === "h3" ? -0.25 : 0);
      var sc = mobile ? 0.70 : (mode === "h2" ? 0.80 : 0.84), ty = mobile ? -0.40 : 0.0;
      /* keep the whole body between the menu and the organ buttons: solve scale and lift from the camera */
      if(mode !== "h3" && !mobile && fitBox.ok){
        var f = H / (2*Math.tan(camera.fov*Math.PI/360)), T = fitBox.top, B = fitBox.bot;
        var sFit = (B - T) * dist / (1.86 * f);
        sc = Math.min(sc, sFit);
        ty = lookY + (H/2 - T) * dist / f - 0.95*sc;
      }
      root.scale.setScalar(sc);
      root.position.x = mobile ? 0.0 : (mode === "h2" ? 0.0 : (mode === "h3" ? 0.52 : 0.78));
      root.position.y = ty;

      /* per-cloud smoothing, as the twin does */
      var s = first ? 1 : 1 - Math.exp(-dt*3.2); first = false;
      var near = Math.max(0.9, dist*sc*0.62);
      Object.keys(clouds).forEach(function(n){
        var c = clouds[n], u = c.mat.uniforms;
        c.gain += (c.tGain - c.gain)*s; c.scatter += (c.tScatter - c.scatter)*s;
        for(var j=0;j<3;j++) c.col[j] += (c.tCol[j] - c.col[j])*s;
        u.uColor.value.set(c.col[0], c.col[1], c.col[2]);
        u.uTime.value = t0; u.uGain.value = c.gain*c.density; u.uScatter.value = c.scatter;
        u.uBreath.value = run ? breath : 0; u.uBeat.value = beat; u.uIntro.value = intro; u.uNear.value = near;
        c.pts.visible = c.gain > 0.002; if(c.depth) c.depth.visible = c.pts.visible;
      });
      if(clouds.heart) clouds.heart.mat.uniforms.uGain.value *= 1 + 0.35*beat;

      if(thread){
        var arr = thread.geometry.attributes.position.array;
        var rev = Math.min(1, Math.max(0.03, pp*1.25)), top = 0.66, bot = 0.20;
        thread.geometry.setDrawRange(0, Math.floor(rev*TN));
        for(var i=0;i<TN;i++){
          var q = i/TN, strand = i % 3, jit = ((i*0.618034) % 1 - 0.5)*0.010;
          arr[i*3] = Math.sin(q*3.14159)*0.05 + Math.sin(q*9.0 + t0*0.5 + strand*2.1)*0.012 + jit + (strand-1)*0.012;
          arr[i*3+1] = top + (bot - top)*q;
          arr[i*3+2] = 0.075 + Math.cos(q*6.28 + strand*2.1)*0.012 + jit;
        }
        thread.geometry.attributes.position.needsUpdate = true;
      }
      if(colony){
        var ca = colony.geometry.attributes.position.array, form = intro;
        for(var cj=0;cj<CN;cj++){
          var r0 = cBase[cj*4]*(1 + (1-form)*0.5), a0 = cBase[cj*4+1] + t0*0.10*cBase[cj*4+3] + cBase[cj*4+2]*0.9;
          ca[cj*3] = Math.cos(a0)*r0*1.05; ca[cj*3+1] = cBase[cj*4+2] + Math.sin(t0*0.4 + cBase[cj*4+1]*3)*0.05; ca[cj*3+2] = Math.sin(a0)*r0*0.8;
        }
        colony.geometry.attributes.position.needsUpdate = true;
      }

      /* render: scene -> bloom -> tone */
      renderer.setRenderTarget(rtScene); renderer.setClearColor(0x000000, 1); renderer.clear(true, true, false);
      renderer.render(scene, camera);
      mBright.uniforms.tSrc.value = rtScene.texture; pass(mBright, rA);
      blur(rA, rB, rA.width, rA.height, 1.0);
      mBlur.uniforms.tSrc.value = rA.texture; mBlur.uniforms.uDir.value.set(0.5/rA.width, 0.5/rA.height); pass(mBlur, rC);
      blur(rC, rD, rC.width, rC.height, 1.6);
      renderer.setClearColor(0x000000, 0);
      pass(mFinal, null);
      placeTags();
    }
    var compileScene = new T.Scene();
    [mBright, mBlur, mFinal].forEach(function(m){ var q = new T.Mesh(quad.geometry, m); q.frustumCulled = false; compileScene.add(q); });
    var go = function(){ hideLoader(); frame(); stage.classList.add("ready"); };
    if(renderer.compileAsync){
      tlN.textContent = "99%";
      Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(compileScene, qCam)]).then(go, go);
    } else go();
    window.__pstage = {clouds:clouds, camera:camera, root:root, body:body};
  }
})();
