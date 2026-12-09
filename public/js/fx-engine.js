// Optical Observatory FX Engine for POSTSHOR:
// WebAudio harmonic synthesizer (QSFX), liquid obsidian-platinum WebGL silk field (#qfield),
// WebGL copperplate depth-relief shader (upgradeLivingPlate), hero motes, kinetic scroll drift,
// Escape-closable calibration preloader, and back-to-top orbital progress ring.

export const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const QSFX = {
  on: false,
  ctx: null,
  master: null,
  clickNoise: null,
  lastTick: 0,
  init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    const c = (this.ctx = new AC());
    const m = (this.master = c.createGain());
    m.gain.value = 0;
    m.connect(c.destination);

    // Subtle observatory room air
    const nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
    const d = nb.getChannelData(0);
    let b = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      b = (b + 0.02 * w) / 1.02;
      d[i] = w * 0.28 + b * 2.0;
    }
    const air = c.createBufferSource();
    air.buffer = nb;
    air.loop = true;
    const af = c.createBiquadFilter();
    af.type = 'lowpass';
    af.frequency.value = 260;
    const ag = c.createGain();
    ag.gain.value = 0.024;
    air.connect(af).connect(ag).connect(m);
    air.start();

    // Short micro-impulse buffer for machined Leica-aperture click detent
    const cb = c.createBuffer(1, Math.floor(c.sampleRate * 0.028), c.sampleRate);
    const cd = cb.getChannelData(0);
    for (let i = 0; i < cd.length; i++) {
      const env = Math.pow(1 - i / cd.length, 3.2);
      cd[i] = (Math.random() * 2 - 1) * env;
    }
    this.clickNoise = cb;

    // Warm, whisper-quiet observatory harmonic bed
    const dg = c.createGain();
    dg.gain.value = 0.032;
    dg.connect(m);
    [[55, 0], [82.41, -2.5], [110, 2]].forEach(([f, dt], i) => {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      o.detune.value = dt;
      const g = c.createGain();
      g.gain.value = i === 0 ? 0.65 : i === 1 ? 0.3 : 0.12;
      o.connect(g).connect(dg);
      o.start();
    });
    return true;
  },
  toggle() {
    if (!this.ctx && !this.init()) return false;
    this.on = !this.on;
    const t = this.ctx.currentTime;
    if (this.on) this.ctx.resume();
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(this.on ? 0.72 : 0, t, 0.32);
    if (this.on) this.chime(587.33);
    return this.on;
  },
  // Refined mechanical optical-aperture detent click (no synthetic beep)
  tick() {
    if (!this.on || !this.ctx || !this.clickNoise) return;
    const nowMs = performance.now();
    if (nowMs - this.lastTick < 45) return;
    this.lastTick = nowMs;

    const c = this.ctx;
    const t = c.currentTime;

    // Crisp band-passed transient (machined metal detent)
    const ns = c.createBufferSource();
    ns.buffer = this.clickNoise;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2350, t);
    bp.Q.setValueAtTime(2.8, t);
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.055, t);
    ng.gain.exponentialRampToValueAtTime(0.0006, t + 0.022);
    ns.connect(bp).connect(ng).connect(this.master);
    ns.start(t);

    // Soft warm mechanical body resonance
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(195, t);
    o.frequency.exponentialRampToValueAtTime(132, t + 0.024);
    const og = c.createGain();
    og.gain.setValueAtTime(0.032, t);
    og.gain.exponentialRampToValueAtTime(0.0005, t + 0.026);
    o.connect(og).connect(this.master);
    o.start(t);
    o.stop(t + 0.03);
  },
  // Pure quartz tuning-fork harmonic bell (steady pitch, natural overtones, zero cheesy sweep)
  chime(freq = 587.33, delaySec = 0) {
    if (!this.on || !this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime + delaySec;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, t);
    lp.connect(this.master);

    const partials = [
      [1, 0.046, 0.44],
      [2, 0.015, 0.24],
      [2.996, 0.006, 0.16],
    ];
    for (const [mult, amp, dur] of partials) {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq * mult, t);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0004, t + dur);
      o.connect(g).connect(lp);
      o.start(t);
      o.stop(t + dur + 0.02);
    }
  },
  // Ceremonial staggered crystal fifth interval on language switch
  langChime(index = 0) {
    const intervals = [
      [587.33, 880.0],
      [659.25, 987.77],
      [739.99, 1108.73],
      [880.0, 1318.51],
    ];
    const [a, b] = intervals[index % intervals.length];
    this.tick();
    this.chime(a, 0.01);
    this.chime(b, 0.075);
  },
};

// Full-viewport obsidian-platinum liquid silk WebGL shader
export function initQuantumField(canvas) {
  if (!canvas || reduceMotion()) return { setMode() {}, setPaused() {} };
  let gl = null;
  try {
    gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  } catch {}
  if (!gl) return { setMode() {}, setPaused() {} };

  const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const fs = `precision mediump float;
  uniform vec2 r;
  uniform float t;
  uniform vec2 m;
  uniform float s;
  uniform float ret;
  float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.02+vec2(1.4,7.3);a*=.5;}return v;}
  float wave(vec2 p){
    vec2 q=vec2(fb(p+vec2(0.,t*.045)),fb(p+vec2(4.1,1.9)-t*.038));
    float d1=length(p-vec2(-.45,.15)+q*.35);
    float d2=length(p-vec2(.45,-.12)-q*.35);
    float dm=length(p-m);
    float slits=sin(d1*14.-t*.95)+sin(d2*14.-t*.95);
    float periodic=abs(slits)*.38+fb(p+1.8*q)*.70;
    float aperiodic=fb(p*2.1+q*.85)*.72;
    return mix(periodic,aperiodic,ret)+.30*exp(-dm*dm*2.1)*sin(dm*13.-t*2.2);
  }
  void main(){
    vec2 uv=(gl_FragCoord.xy-.5*r)/r.y;
    vec2 p=uv*1.32;
    float e=.0045;
    float f=wave(p),fx=wave(p+vec2(e,0.)),fy=wave(p+vec2(0.,e));
    vec3 N=normalize(vec3((f-fx)/e*.075,(f-fy)/e*.075,1.));
    float spec=pow(.5+.5*sin(N.x*6.4+N.y*4.2+t*.12),7.);
    float rim=pow(1.-N.z,1.35);
    float lum=(spec*.62+rim*1.45)*smoothstep(.26,.92,f);
    vec3 base=vec3(.020,.023,.031);
    vec3 brass=vec3(.83,.70,.46);
    vec3 sage=vec3(.42,.79,.62);
    vec3 tint=mix(brass,sage,ret);
    vec3 col=base+mix(vec3(.86,.87,.90),tint,.24)*lum*.34*s;
    col*=smoothstep(1.52,.18,length(uv*vec2(.72,1.)));
    gl_FragColor=vec4(col,1.);
  }`;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };
  const v = compile(gl.VERTEX_SHADER, vs);
  const f = compile(gl.FRAGMENT_SHADER, fs);
  if (!v || !f) return { setMode() {}, setPaused() {} };

  const pr = gl.createProgram();
  gl.attachShader(pr, v);
  gl.attachShader(pr, f);
  gl.linkProgram(pr);
  gl.useProgram(pr);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const al = gl.getAttribLocation(pr, 'a');
  gl.enableVertexAttribArray(al);
  gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);

  const U = {
    r: gl.getUniformLocation(pr, 'r'),
    t: gl.getUniformLocation(pr, 't'),
    m: gl.getUniformLocation(pr, 'm'),
    s: gl.getUniformLocation(pr, 's'),
    ret: gl.getUniformLocation(pr, 'ret'),
  };

  let W = 0, H = 0;
  const scale = window.innerWidth < 700 ? 0.34 : 0.46;
  const resize = () => {
    W = Math.max(1, Math.round(window.innerWidth * scale));
    H = Math.max(1, Math.round(window.innerHeight * scale));
    canvas.width = W;
    canvas.height = H;
    gl.viewport(0, 0, W, H);
  };
  resize();
  window.addEventListener('resize', resize);

  let mx = 0, my = 0, tx = 0, ty = 0;
  let str = 1, targetStr = 1;
  let ret = 0, targetRet = 0;
  let paused = false;
  let rafId = 0;
  const t0 = performance.now();

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    tx = ((e.clientX - window.innerWidth / 2) / window.innerHeight) * 1.32;
    ty = -((e.clientY - window.innerHeight / 2) / window.innerHeight) * 1.32;
  }, { passive: true });

  function render() {
    rafId = 0;
    if (paused || document.hidden) return;
    const vh = window.innerHeight;
    const y = window.scrollY;
    targetStr = y < vh ? 1 - (y / vh) * 0.42 : 0.58;
    str += (targetStr - str) * 0.05;
    ret += (targetRet - ret) * 0.05;
    mx += (tx - mx) * 0.06;
    my += (ty - my) * 0.06;

    gl.uniform2f(U.r, W, H);
    gl.uniform1f(U.t, (performance.now() - t0) / 1000);
    gl.uniform2f(U.m, mx, my);
    gl.uniform1f(U.s, str);
    gl.uniform1f(U.ret, ret);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    rafId = requestAnimationFrame(render);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !paused && !rafId) rafId = requestAnimationFrame(render);
  });

  canvas.classList.add('on');
  rafId = requestAnimationFrame(render);

  return {
    setMode(m) { targetRet = m === 'retired' ? 1 : 0; },
    setPaused(p) {
      paused = !!p;
      if (paused && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      else if (!paused && !rafId) rafId = requestAnimationFrame(render);
    },
  };
}

// Copperplate depth-relief WebGL shader with warm museum silver-platinum lighting
export function upgradeLivingPlate(imgEl, focal = [0.5, 0.36]) {
  if (!imgEl || reduceMotion()) return { setPaused() {} };
  let paused = false;
  let resumeFn = null;
  const boot = () => {
    try {
      const cv = document.createElement('canvas');
      const gl = cv.getContext('webgl', { alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
      if (!gl) return;
      const W = Math.min(imgEl.naturalWidth || 900, 960);
      const H = Math.round((W * (imgEl.naturalHeight || 1200)) / (imgEl.naturalWidth || 900));
      cv.width = W;
      cv.height = H;
      cv.className = (imgEl.className ? imgEl.className + ' ' : '') + 'living-plate-cv';
      cv.setAttribute('role', 'img');
      cv.setAttribute('aria-label', imgEl.alt || '');

      const dc = document.createElement('canvas');
      dc.width = 360;
      dc.height = Math.round((360 * H) / W);
      const dx = dc.getContext('2d');
      dx.filter = 'blur(14px)';
      dx.drawImage(imgEl, 0, 0, dc.width, dc.height);

      const vs = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
      const fs = `precision mediump float;
      varying vec2 v;
      uniform sampler2D T,D;
      uniform vec2 par,lp,foc;
      uniform float t;
      float dep(vec2 u){vec3 d=texture2D(D,u).rgb;return dot(d,vec3(.299,.587,.114));}
      void main(){
        float d0=dep(v);
        vec2 u=v-par*d0*.016;
        vec2 c=vec2(.5,.5);
        u=c+(u-c)*(1.-sin(t*1.05)*d0*.008);
        vec4 col=texture2D(T,clamp(u,0.002,0.998));
        float lum=dot(col.rgb,vec3(.299,.587,.114));
        vec3 mono=mix(vec3(lum),col.rgb,.22);
        float e=.004;
        float gx=dep(u+vec2(e,0.))-dep(u-vec2(e,0.));
        float gy=dep(u+vec2(0.,e))-dep(u-vec2(0.,e));
        vec3 n=normalize(vec3(-gx*6.4,-gy*6.4,1.));
        vec3 L=normalize(vec3(lp-u,.68));
        float diff=max(dot(n,L),0.);
        float rim=pow(1.-n.z,1.5);
        float ringDist=abs(length(v-foc)-(.16+.13*sin(t*.45)));
        float ring=exp(-ringDist*ringDist*340.)*.22;
        vec3 lit=mono*(.78+.44*diff)+vec3(.83,.71,.48)*(rim*.28+ring);
        gl_FragColor=vec4(lit,col.a);
      }`;

      const mkSh = (ty, src) => {
        const s = gl.createShader(ty);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader');
        return s;
      };
      const pr = gl.createProgram();
      gl.attachShader(pr, mkSh(gl.VERTEX_SHADER, vs));
      gl.attachShader(pr, mkSh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(pr);
      gl.useProgram(pr);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const al = gl.getAttribLocation(pr, 'a');
      gl.enableVertexAttribArray(al);
      gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);

      const bindTex = (src, unit) => {
        const tx = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tx);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      };
      bindTex(imgEl, 0);
      bindTex(dc, 1);

      const U = (k) => gl.getUniformLocation(pr, k);
      gl.uniform1i(U('T'), 0);
      gl.uniform1i(U('D'), 1);
      gl.uniform2f(U('foc'), focal[0], focal[1]);
      const uPar = U('par'), uLp = U('lp'), uT = U('t');
      gl.viewport(0, 0, W, H);

      imgEl.replaceWith(cv);

      let px = 0, py = 0, tx = 0, ty = 0, vis = false, raf = 0;
      const t0 = performance.now();
      cv.addEventListener('pointermove', (e) => {
        const r = cv.getBoundingClientRect();
        tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      }, { passive: true });
      cv.addEventListener('pointerleave', () => { tx = 0; ty = 0; });

      const drawOne = (tSec) => {
        gl.uniform2f(uPar, px, py);
        gl.uniform2f(uLp, 0.5 + px * 0.42 + Math.sin(tSec * 0.35) * 0.14, 0.42 + py * 0.32);
        gl.uniform1f(uT, tSec);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      // Render initial visible frame immediately so full-page captures never see an empty canvas
      drawOne(0.4);

      const loop = () => {
        raf = 0;
        if (!vis || paused || document.hidden || document.body.classList.contains('motion-paused')) return;
        px += (tx - px) * 0.08;
        py += (ty - py) * 0.08;
        drawOne((performance.now() - t0) / 1000);
        raf = requestAnimationFrame(loop);
      };
      resumeFn = () => {
        if (vis && !paused && !raf && !document.hidden) raf = requestAnimationFrame(loop);
      };

      new IntersectionObserver(([e]) => {
        vis = e.isIntersecting;
        if (vis && !paused && !raf) raf = requestAnimationFrame(loop);
        else if (!vis && raf) { cancelAnimationFrame(raf); raf = 0; }
      }, { threshold: 0.05 }).observe(cv);
    } catch {}
  };
  if (imgEl.complete && imgEl.naturalWidth > 0) boot();
  else imgEl.addEventListener('load', boot, { once: true });
  return {
    setPaused(p) {
      paused = !!p;
      if (!paused && resumeFn) resumeFn();
    },
  };
}

// Rising ambient gold dust motes in the hero light
export function initPhotonMotes(canvas) {
  if (!canvas || reduceMotion()) return { setPaused() {} };
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setPaused() {} };
  const count = window.innerWidth < 640 ? 18 : 42;
  const motes = Array.from({ length: count }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.75 + Math.random() * 1.45,
    vy: 0.00016 + Math.random() * 0.00038,
    vx: (Math.random() - 0.5) * 0.00014,
    a: 0.16 + Math.random() * 0.36,
    phase: Math.random() * Math.PI * 2,
    gold: i % 5 !== 0,
  }));

  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
  };
  resize();
  new ResizeObserver(resize).observe(canvas);

  let ptrDriftX = 0;
  const heroEl = canvas.closest('#abstract');
  if (heroEl && window.matchMedia('(any-pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = heroEl.getBoundingClientRect();
      if (e.clientY >= r.top && e.clientY <= r.bottom && e.clientX >= r.left && e.clientX <= r.right) {
        ptrDriftX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 0.00055;
      } else {
        ptrDriftX = 0;
      }
    }, { passive: true });
    document.addEventListener('pointerleave', () => { ptrDriftX = 0; });
  }

  let vis = true;
  let paused = false;
  let raf = 0;
  function tick(now = 0) {
    raf = 0;
    if (!vis || paused || document.hidden || document.body.classList.contains('motion-paused')) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const tSec = now / 1000;
    for (const m of motes) {
      m.y -= m.vy;
      m.x += m.vx + ptrDriftX;
      if (m.y < -0.04) { m.y = 1.04; m.x = Math.random(); }
      if (m.x < -0.04) m.x = 1.04;
      if (m.x > 1.04) m.x = -0.04;
      const shimmer = 0.72 + 0.28 * Math.sin(tSec * 1.4 + m.phase);
      const alpha = m.a * shimmer;
      const px = m.x * w;
      const py = m.y * h;
      const rad = m.r * (w > 900 ? 1.25 : 1);
      if (m.gold && rad > 1.35) {
        ctx.beginPath();
        ctx.arc(px, py, rad * 2.7, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(212,180,118,${(alpha * 0.22).toFixed(3)})`;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fillStyle = m.gold
        ? `rgba(226,194,132,${alpha.toFixed(3)})`
        : `rgba(244,234,210,${(alpha * 0.75).toFixed(3)})`;
      ctx.fill();
    }
    raf = requestAnimationFrame(tick);
  }
  new IntersectionObserver(([e]) => {
    vis = e.isIntersecting;
    if (vis && !paused && !raf) raf = requestAnimationFrame(tick);
    else if (!vis && raf) { cancelAnimationFrame(raf); raf = 0; }
  }, { threshold: 0.02 }).observe(canvas);
  raf = requestAnimationFrame(tick);
  return {
    setPaused(p) {
      paused = !!p;
      if (paused && raf) { cancelAnimationFrame(raf); raf = 0; }
      else if (!paused && vis && !raf) raf = requestAnimationFrame(tick);
    },
  };
}

// Full Scroll Choreography Engine:
// Lenis smooth inertia, Hero parallax exit, velocity-skewed kinetic typography,
// scroll-scrubbed Peter Shor & Quantum Frieze interludes (zero dead-air),
// sticky 3D depth-stacking Solidity plates, spring glyphs, self-drawing SVG phase rules,
// mathematical cipher-decode headings, 3D micro-tilt + spotlight, and rising monumental footer.
export function initObservatoryCursor() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { setPaused() {}, setHeroTelemetry() {} };
  }
  if (window.__postshorCursorCtrl) return window.__postshorCursorCtrl;

  const mqRed = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine = window.matchMedia('(any-pointer: fine)');
  const mqCoarseOnly = window.matchMedia('(hover: none) and (pointer: coarse)');

  let paused = document.body?.classList.contains('motion-paused') || false;
  let active = false;
  let hasPos = false;
  let pinX = 0;
  let pinY = 0;
  let ringX = 0;
  let ringY = 0;
  let rafId = 0;
  let lastTickMs = 0;
  let scrollRaf = 0;
  let heroInfo = null;
  let lastEl = null;
  let currentState = 'default';

  let layer = document.getElementById('obsCursorLayer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'obsCursorLayer';
    layer.className = 'obs-cursor-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.dataset.surface = 'dark';
    layer.dataset.state = 'default';
    layer.innerHTML = `
      <div class="obs-cursor-ring" id="obsCursorRing">
        <svg class="obs-ring-svg" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
          <g class="reticle-outer">
            <circle class="ring-main" cx="32" cy="32" r="26"/>
            <path class="ring-pointer" d="M 59 32 L 54 29.5 L 54 34.5 Z"/>
            <line class="ring-tick" x1="32" y1="2" x2="32" y2="9"/>
            <line class="ring-tick" x1="32" y1="55" x2="32" y2="62"/>
            <line class="ring-tick" x1="2" y1="32" x2="9" y2="32"/>
          </g>
          <g class="reticle-inner">
            <circle class="ring-inner-arc" cx="32" cy="32" r="16" fill="none" stroke-dasharray="3 4.5"/>
            <line class="ring-inner-tick" x1="32" y1="20" x2="32" y2="24"/>
            <line class="ring-inner-tick" x1="32" y1="40" x2="32" y2="44"/>
            <line class="ring-inner-tick" x1="20" y1="32" x2="24" y2="32"/>
            <line class="ring-inner-tick" x1="40" y1="32" x2="44" y2="32"/>
          </g>
        </svg>
        <span class="obs-cursor-tag" id="obsCursorTag"></span>
      </div>
      <div class="obs-cursor-pin" id="obsCursorPin">
        <svg class="obs-pin-svg" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <line class="pin-tick" x1="12" y1="2" x2="12" y2="6.5"/>
          <line class="pin-tick" x1="12" y1="17.5" x2="12" y2="22"/>
          <line class="pin-tick" x1="2" y1="12" x2="6.5" y2="12"/>
          <line class="pin-tick" x1="17.5" y1="12" x2="22" y2="12"/>
          <circle class="pin-core" cx="12" cy="12" r="2.2"/>
          <line class="pin-slash" x1="5" y1="19" x2="19" y2="5"/>
        </svg>
        <svg class="obs-ibeam-svg" id="obsCursorIbeam" viewBox="0 0 20 30" width="20" height="30" aria-hidden="true">
          <line class="ibeam-serif" x1="6" y1="4" x2="14" y2="4"/>
          <line class="ibeam-serif" x1="6" y1="26" x2="14" y2="26"/>
          <line class="ibeam-shaft" x1="10" y1="4" x2="10" y2="26"/>
          <line class="ibeam-bar" x1="6.5" y1="15" x2="13.5" y2="15"/>
          <circle class="ibeam-dot" cx="10" cy="4" r="1.2"/>
          <circle class="ibeam-dot" cx="10" cy="26" r="1.2"/>
        </svg>
      </div>
    `;
    document.body.appendChild(layer);
  }

  const ringEl = document.getElementById('obsCursorRing');
  const pinEl = document.getElementById('obsCursorPin');
  const tagEl = document.getElementById('obsCursorTag');
  const reticleOuter = layer.querySelector('.reticle-outer');
  const reticleInner = layer.querySelector('.reticle-inner');

  const canActivate = () => (
    !mqRed.matches &&
    !paused &&
    !document.body.classList.contains('motion-paused') &&
    window.innerWidth > 900 &&
    mqFine.matches &&
    !mqCoarseOnly.matches
  );

  const deactivate = (resetPos = false) => {
    active = false;
    document.documentElement.classList.remove('obs-cursor-on');
    layer.classList.remove('active', 'is-pressed');
    if (resetPos) hasPos = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const detectSurface = (el) => {
    if (!el || !el.closest) return 'dark';
    if (el.closest('.band-parchment .btn.primary, .band-parchment .plate-frame')) return 'dark';
    if (el.closest('.band-parchment')) return 'parchment';
    if (el.closest('.btn.primary')) return 'platinum';
    return 'dark';
  };

  const sectionLabel = (el) => {
    if (!el || !el.closest) return '';
    if (el.closest('header.topbar, .ca-dock')) return 'INDEX';
    if (el.closest('.site-footer')) return 'COLOPHON';
    const sec = el.closest('section[id]');
    if (!sec) return '';
    const map = {
      'how-it-works': '§0 · OVERVIEW',
      shorInterlude: '1994 · SHOR',
      paper: '§2 · FOLIO',
      reductions: '§3 · MIGRATE',
      panoramaInterlude: 'PLATE IV',
      doors: 'VERIFY',
      canary: '§4 · CANARY',
      oracle: 'ψ · ORACLE',
      compare: 'TRADE-OFFS',
      bounds: '§5 · BOUNDS',
    };
    if (map[sec.id]) return map[sec.id];
    if (location.pathname.startsWith('/docs')) return 'DOCS';
    if (location.pathname.startsWith('/proof')) return 'PROOF';
    if (location.pathname.startsWith('/contracts')) return 'CONTRACTS';
    if (location.pathname.startsWith('/cert')) return 'CERT';
    return '';
  };

  const hoverVerb = (el) => {
    if (!el) return 'CLICK';
    if (el.classList.contains('calib-intro')) return 'ENTER';
    if (el.matches('input[type="range"]')) return 'ADJUST';
    if (el.matches('a[href^="#"]')) return 'JUMP';
    if (el.matches('a[href]')) return 'OPEN';
    if (el.matches('summary')) return 'TOGGLE';
    if (el.matches('[role="tab"], input[type="checkbox"], select')) return 'SELECT';
    const id = (el.id || '').toLowerCase();
    const txt = (el.textContent || '').toLowerCase();
    if (id === 'scanbtn') return 'SCAN';
    if (id === 'simspecimenbtn') return 'SIMULATE';
    if (id === 'heroaibtn' || id === 'chamberaibtn') return 'QUERY';
    if (id.includes('copy') || txt.includes('copy')) return 'COPY';
    if (id.includes('pause') || id.includes('snd')) return 'TOGGLE';
    return 'CLICK';
  };

  const detectStateAndLabel = (el) => {
    if (el && el.closest) {
      const disabledEl = el.closest('button:disabled, input:disabled, [aria-disabled="true"]');
      if (disabledEl) return { state: 'disabled', label: 'LOCKED' };
      const textEl = el.closest('input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]');
      if (textEl) return { state: 'text', label: textEl.id === 'scanInput' ? 'INPUT · 0x' : 'INPUT' };
      const hoverEl = el.closest('a[href], button:not(:disabled), summary, select, label[for], input[type="range"], input[type="checkbox"], [role="button"], [role="tab"], .calib-intro:not(.gone)');
      if (hoverEl) return { state: 'hover', label: hoverVerb(hoverEl) };
    }
    return {
      state: 'default',
      label: (heroInfo && heroInfo.inHero) ? heroInfo.readout : sectionLabel(el),
    };
  };

  const applyContext = (el) => {
    lastEl = el || lastEl;
    const target = el || document.elementFromPoint(pinX, pinY);
    const surface = detectSurface(target);
    const { state, label } = detectStateAndLabel(target);
    currentState = state;
    layer.dataset.surface = surface;
    layer.dataset.state = state;
    if (tagEl) {
      tagEl.textContent = label || '';
      tagEl.classList.toggle('flip-left', pinX > window.innerWidth - 165);
      tagEl.classList.toggle('flip-up', pinY > window.innerHeight - 44);
    }
    if (reticleOuter && reticleInner) {
      if (heroInfo && heroInfo.inHero && state === 'default') {
        reticleOuter.style.transform = `rotate(${heroInfo.outerDeg.toFixed(1)}deg)`;
        reticleInner.style.transform = `rotate(${heroInfo.innerDeg.toFixed(1)}deg)`;
      } else if (state === 'default') {
        const ang = ((pinX + pinY) * 0.14) % 360;
        reticleOuter.style.transform = `rotate(${ang.toFixed(1)}deg)`;
        reticleInner.style.transform = `rotate(${(-ang * 0.7).toFixed(1)}deg)`;
      }
    }
  };

  const tickRing = (now = performance.now()) => {
    rafId = 0;
    if (!active) return;
    const dt = lastTickMs ? Math.min(0.12, Math.max(0.008, (now - lastTickMs) / 1000)) : 0.016;
    lastTickMs = now;
    const dx = pinX - ringX;
    const dy = pinY - ringY;
    if (Math.hypot(dx, dy) < 0.35 || currentState === 'text') {
      ringX = pinX;
      ringY = pinY;
      lastTickMs = 0;
      if (ringEl) ringEl.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;
      return;
    }
    const rate = currentState === 'hover' ? 42 : 28;
    const alpha = 1 - Math.exp(-rate * dt);
    ringX += dx * alpha;
    ringY += dy * alpha;
    if (ringEl) ringEl.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;
    rafId = requestAnimationFrame(tickRing);
  };

  const onPointerMoveOrOver = (e) => {
    if (e.pointerType === 'touch') {
      deactivate(true);
      return;
    }
    if (!canActivate()) {
      deactivate(false);
      return;
    }
    if (getComputedStyle(layer).display === 'none') {
      deactivate(false);
      return;
    }

    pinX = e.clientX;
    pinY = e.clientY;
    if (pinEl) pinEl.style.transform = `translate3d(${pinX.toFixed(1)}px, ${pinY.toFixed(1)}px, 0)`;

    const hitEl = (e.target && e.target.nodeType === 1 ? e.target : null) || document.elementFromPoint(pinX, pinY);
    applyContext(hitEl);

    if (!hasPos || currentState === 'text') {
      ringX = pinX;
      ringY = pinY;
      lastTickMs = 0;
      if (ringEl) ringEl.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;
      hasPos = true;
    } else if (!rafId) {
      lastTickMs = performance.now();
      rafId = requestAnimationFrame(tickRing);
    }

    active = true;
    document.documentElement.classList.add('obs-cursor-on');
    layer.classList.add('active');
    if (getComputedStyle(layer).display === 'none') {
      deactivate(false);
    }
  };

  window.addEventListener('pointermove', onPointerMoveOrOver, { passive: true });
  document.addEventListener('pointerover', onPointerMoveOrOver, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') {
      deactivate(true);
      return;
    }
    onPointerMoveOrOver(e);
    if (active) layer.classList.add('is-pressed');
  }, { passive: true });

  const releasePress = () => layer.classList.remove('is-pressed');
  window.addEventListener('pointerup', releasePress, { passive: true });
  window.addEventListener('pointercancel', releasePress, { passive: true });
  window.addEventListener('blur', () => {
    releasePress();
    deactivate(true);
  });
  document.addEventListener('pointerleave', () => deactivate(true));

  window.addEventListener('scroll', () => {
    if (!active || !hasPos || scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      if (!active || !hasPos) return;
      const elUnder = document.elementFromPoint(pinX, pinY);
      if (elUnder) applyContext(elUnder);
    });
  }, { passive: true });

  const checkEligibility = () => {
    if (!canActivate() || getComputedStyle(layer).display === 'none') {
      deactivate(false);
    }
  };
  window.addEventListener('resize', checkEligibility, { passive: true });
  if (mqRed.addEventListener) mqRed.addEventListener('change', checkEligibility);
  if (mqFine.addEventListener) mqFine.addEventListener('change', checkEligibility);

  const ctrl = {
    setPaused(p) {
      paused = !!p;
      if (paused) deactivate(true);
    },
    setHeroTelemetry(info) {
      heroInfo = info;
      if (active && currentState === 'default' && tagEl) {
        tagEl.textContent = (info && info.inHero) ? info.readout : sectionLabel(lastEl);
        if (reticleOuter && reticleInner && info && info.inHero) {
          reticleOuter.style.transform = `rotate(${info.outerDeg.toFixed(1)}deg)`;
          reticleInner.style.transform = `rotate(${info.innerDeg.toFixed(1)}deg)`;
        }
      }
    },
  };
  window.__postshorCursorCtrl = ctrl;
  return ctrl;
}

export function initScrollAndTilt() {
  const red = reduceMotion();
  const primaryFinePtr = window.matchMedia('(pointer: fine)').matches;
  const finePtr = window.matchMedia('(any-pointer: fine)').matches;
  const cursorCtrl = initObservatoryCursor();

  let globalPaused = false;
  let forceRevealAll = null;
  let scheduleRefresh = null;

  // 1. Self-hosted Lenis smooth inertia wheel scroll (primary fine-pointer desktop only)
  let lenis = null;
  let lenisRafId = 0;
  const startLenisRaf = () => {
    if (!lenis || lenisRafId || document.hidden) return;
    const step = (time) => {
      if (!lenis || document.hidden) { lenisRafId = 0; return; }
      lenis.raf(time);
      lenisRafId = requestAnimationFrame(step);
    };
    lenisRafId = requestAnimationFrame(step);
  };
  if (!red && primaryFinePtr && window.Lenis) {
    try {
      lenis = new window.Lenis({ lerp: 0.082, smoothWheel: true });
      window.__lenis = lenis;
      lenis.on('scroll', () => {
        if (window.ScrollTrigger) window.ScrollTrigger.update();
        if (typeof window.__postshorSweepReveals === 'function') window.__postshorSweepReveals(false);
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && lenisRafId) { cancelAnimationFrame(lenisRafId); lenisRafId = 0; }
        else if (!document.hidden && lenis && !lenisRafId) startLenisRaf();
      });
      startLenisRaf();
    } catch {
      lenis = null;
    }
  }

  const prog = document.getElementById('scrollProg');
  const topBtn = document.getElementById('toTopBtn');
  const topRing = document.getElementById('topRing');

  // Hero backdrop parallax element (foreground console & astrolabe stay in normal flow)
  const heroMoon = document.querySelector('.hero-moon');

  // Kinetic equation drift
  const kinBand = document.getElementById('kinBand');
  const kinRows = [...document.querySelectorAll('.kin-row')];

  // Scroll-scrubbed Interlude A: Living Peter Shor Stage
  const shorSec = document.getElementById('shorInterlude');
  const shorFig = shorSec ? shorSec.querySelector('.shor-stage-figure') : null;
  const shorGhost = shorSec ? shorSec.querySelector('.shor-ghost') : null;
  const shorBig = shorSec ? shorSec.querySelector('.interlude-big') : null;
  const shorCopy = shorSec ? shorSec.querySelector('.shor-stage-copy') : null;
  const shorPaths = shorSec ? [...shorSec.querySelectorAll('.phase-stream path')] : [];
  shorPaths.forEach((p) => {
    const L = p.getTotalLength ? p.getTotalLength() : 1600;
    p.style.strokeDasharray = `${L} ${L}`;
    p.dataset.len = String(L);
  });

  // Ambient sparks inside Shor interlude
  const shorFx = shorSec ? shorSec.querySelector('.interlude-fx') : null;
  let shorCtx = null;
  const shorSparks = [];
  if (shorFx && !red) {
    shorCtx = shorFx.getContext('2d');
    const rs = () => {
      const d = Math.min(1.5, window.devicePixelRatio || 1);
      shorFx.width = Math.max(1, Math.round(shorFx.clientWidth * d));
      shorFx.height = Math.max(1, Math.round(shorFx.clientHeight * d));
      if (shorCtx) shorCtx.setTransform(d, 0, 0, d, 0, 0);
    };
    rs();
    new ResizeObserver(rs).observe(shorFx);
    for (let i = 0; i < 28; i++) {
      shorSparks.push({ x: Math.random(), y: Math.random(), vy: 0.00045 + Math.random() * 0.0007, r: 0.9 + Math.random() * 1.4, a: 0.16 + Math.random() * 0.3 });
    }
  }

  // Sticky 3D depth-stacking Solidity cards (#reductions only, never #how-it-works, never darkened)
  const stackCards = [...document.querySelectorAll('#reductions .parts-list .part-plate')];

  // Scroll-scrubbed Interlude B: Borderless Cinema Optical Blur -> Uncropped Sharp Centerpiece -> Blur Exit
  const panoSec = document.getElementById('panoramaInterlude');
  const panoFrame = document.getElementById('panoPlateFrame');
  const panoAura = document.getElementById('panoAura');
  const panoWatermark = document.getElementById('panoWatermark');
  const panoCaption = document.getElementById('panoCaption');
  const friezeTrack = document.getElementById('friezeTrack');
  const friezeEcho = document.getElementById('friezeEcho');
  const panoFill = document.getElementById('panoProgFill');
  const panoStages = panoSec ? [...panoSec.querySelectorAll('.pano-stages span')] : [];
  const panoHist = [];

  // Atmospheric brass dust particles inside Plate IV (scroll-driven intensity)
  const panoFx = document.getElementById('panoFxCanvas');
  let panoCtx = null;
  const panoDust = [];
  if (panoFx && !red) {
    panoCtx = panoFx.getContext('2d');
    const rsP = () => {
      const d = Math.min(1.5, window.devicePixelRatio || 1);
      panoFx.width = Math.max(1, Math.round(panoFx.clientWidth * d));
      panoFx.height = Math.max(1, Math.round(panoFx.clientHeight * d));
      if (panoCtx) panoCtx.setTransform(d, 0, 0, d, 0, 0);
    };
    rsP();
    new ResizeObserver(rsP).observe(panoFx);
    for (let i = 0; i < (window.innerWidth < 700 ? 14 : 26); i++) {
      panoDust.push({
        x: Math.random(),
        y: 0.14 + Math.random() * 0.72,
        vx: 0.00035 + Math.random() * 0.00055,
        r: 0.9 + Math.random() * 1.5,
        a: 0.14 + Math.random() * 0.28,
      });
    }
  }

  // Subtle global mechanical optical detent on interactive clicks when sound is enabled
  document.addEventListener('pointerdown', (e) => {
    if (QSFX.on && e.target.closest('button:not(:disabled), a[href], summary, [role="tab"]')) {
      QSFX.tick();
    }
  }, { passive: true });

  let lastY = window.scrollY;
  let vel = 0;
  let shorP = 0;
  let panoP = 0;

  function scrollLoop() {
    if (!document.hidden) {
      const y = window.scrollY;
      const vh = Math.max(1, window.innerHeight);
      const docMax = Math.max(1, document.documentElement.scrollHeight - vh);
      const ratio = clamp(y / docMax, 0, 1);

      vel += ((y - lastY) - vel) * 0.18;
      lastY = y;

      if (prog) prog.style.transform = `scaleX(${ratio.toFixed(4)})`;
      if (topBtn) topBtn.classList.toggle('on', y > 520);
      if (topRing) topRing.style.strokeDashoffset = String(Math.round(138 * (1 - ratio)));

      if (!red && !globalPaused) {
        // Hero backdrop moon parallax only (never shift or fade interactive hero console/buttons)
        if (y < vh * 1.25 && heroMoon) {
          heroMoon.style.transform = `translate3d(0, ${(y * 0.24).toFixed(1)}px, 0)`;
        }

        // Velocity-skewed kinetic typography
        if (kinBand && kinRows.length) {
          const r = kinBand.getBoundingClientRect();
          if (r.bottom > -80 && r.top < vh + 80) {
            const p = (vh - r.top) / (vh + r.height);
            const skew = Math.max(-6.5, Math.min(6.5, vel * 0.18));
            kinRows.forEach((row) => {
              const dir = Number(row.dataset.dir || 1);
              row.style.transform = `translate3d(${((p - 0.5) * 26 * dir).toFixed(2)}vw, 0, 0) skewX(${(-skew).toFixed(2)}deg)`;
            });
          }
        }

        // Scroll-scrubbed Living Peter Shor Stage (desktop sticky)
        if (shorSec && window.innerWidth > 1040) {
          const r = shorSec.getBoundingClientRect();
          if (r.bottom > 0 && r.top < vh) {
            const denom = Math.max(1, r.height - vh);
            const target = clamp(-r.top / denom, 0, 1);
            shorP += (target - shorP) * 0.09;
            const sc = 0.94 + shorP * 0.11;
            const tx = -12 + shorP * 18;
            if (shorFig) shorFig.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0) scale(${sc.toFixed(3)})`;
            if (shorGhost) {
              shorGhost.style.transform = `translate3d(${(-18 + shorP * 30).toFixed(1)}px, ${(6 - shorP * 10).toFixed(1)}px, 0) scale(${(sc * 1.03).toFixed(3)})`;
              shorGhost.style.opacity = (0.14 + Math.sin(shorP * Math.PI) * 0.16).toFixed(3);
            }
            if (shorCopy) shorCopy.style.transform = `translate3d(0, ${(12 - shorP * 20).toFixed(1)}px, 0)`;
            if (shorBig) shorBig.style.transform = `translate3d(${(8 - shorP * 16).toFixed(2)}vw, 0, 0) scale(${(0.96 + shorP * 0.14).toFixed(3)})`;
            shorPaths.forEach((p, idx) => {
              const L = Number(p.dataset.len || 1600);
              const draw = clamp(0.22 + shorP * 0.95 - idx * 0.08, 0.15, 1);
              p.style.strokeDashoffset = (L * (1 - draw)).toFixed(1);
            });
            if (shorCtx && shorFx) {
              const w = shorFx.clientWidth;
              const h = shorFx.clientHeight;
              shorCtx.clearRect(0, 0, w, h);
              const boost = 0.65 + Math.sin(shorP * Math.PI) * 0.85;
              for (const sp of shorSparks) {
                sp.y -= sp.vy * boost;
                if (sp.y < -0.04) { sp.y = 1.04; sp.x = Math.random(); }
                shorCtx.beginPath();
                shorCtx.arc(sp.x * w, sp.y * h, sp.r, 0, Math.PI * 2);
                shorCtx.fillStyle = `rgba(212,180,118,${(sp.a * boost * 0.7).toFixed(3)})`;
                shorCtx.fill();
              }
            }
          }
        }

        // Sticky 3D depth-stacking 6-Part Solidity cards (desktop only, scale cue only — never darken text)
        if (stackCards.length > 1 && window.innerWidth > 1040) {
          stackCards.forEach((card, i) => {
            const next = stackCards[i + 1];
            if (!next) { card.style.transform = ''; card.style.filter = ''; return; }
            const d = next.getBoundingClientRect().top - card.getBoundingClientRect().top;
            const p = clamp(1 - (d - 16) / 260, 0, 1);
            card.style.transform = `scale(${(1 - p * 0.025).toFixed(3)})`;
            card.style.filter = '';
          });
        } else if (stackCards.length) {
          stackCards.forEach((c) => { c.style.transform = ''; c.style.filter = ''; });
        }

        // Scroll-scrubbed Plate IV: borderless shikigami-style optical blur-in from right -> uncropped sharp centerpiece -> blur-out to left
        if (panoSec && friezeTrack && panoFrame) {
          const r = panoSec.getBoundingClientRect();
          if (r.bottom > -80 && r.top < vh + 80) {
            const isDesk = window.innerWidth > 1040;
            const denom = Math.max(1, r.height - vh);
            const target = isDesk ? clamp(-r.top / denom, 0, 1) : clamp((vh - r.top) / (vh + r.height), 0, 1);
            panoP += (target - panoP) * 0.08;
            const sm = (a, b, x) => {
              const t = clamp((x - a) / Math.max(0.0001, b - a), 0, 1);
              return t * t * (3 - 2 * t);
            };

            // 1. Optical depth-of-field blur: enters blurred from right -> razor sharp during center focus pause -> softly blurs out left
            const inBlur = clamp(1 - panoP / (isDesk ? 0.28 : 0.26), 0, 1) * (isDesk ? 16 : 9);
            const outBlur = clamp((panoP - (isDesk ? 0.72 : 0.74)) / (isDesk ? 0.28 : 0.26), 0, 1) * (isDesk ? 16 : 9);
            const blurPx = inBlur + outBlur;

            // 2. S-curve right-to-left sweep with calm center focus pause (zero clipping, true RGBA floating sculptures)
            const inOp = 0.24 + 0.76 * sm(0, 0.24, panoP);
            const outOp = 1 - 0.76 * sm(0.76, 1.0, panoP);
            const plateOp = inOp * outOp;

            const driftIn = (1 - sm(0, 0.30, panoP)) * (isDesk ? 56 : 24);  // sweeps smoothly in from right (+56vw -> 0)
            const driftMid = (0.5 - panoP) * (isDesk ? 4.4 : 1.8);           // calm center focus hold so all 4 sculptures read intact
            const driftOut = sm(0.70, 1.0, panoP) * (isDesk ? -56 : -24);    // sweeps smoothly out to left (0 -> -56vw)
            const txVw = driftIn + driftMid + driftOut;
            const tyVh = (1 - sm(0, 0.30, panoP)) * 2.4 - sm(0.72, 1.0, panoP) * 2.4;
            const sc = 0.88 + 0.12 * sm(0, 0.30, panoP) + 0.03 * sm(0.30, 0.70, panoP) + 0.09 * sm(0.70, 1.0, panoP);

            panoFrame.style.filter = blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
            panoFrame.style.opacity = plateOp.toFixed(3);
            panoFrame.style.transform = `translate3d(${txVw.toFixed(2)}vw, ${tyVh.toFixed(2)}vh, 0) scale(${sc.toFixed(4)})`;

            // 3. Trailing quantum superposition echo (trails cleanly behind the right-to-left sweep, merges when still)
            if (friezeEcho) {
              panoHist.unshift(txVw);
              if (panoHist.length > 6) panoHist.length = 6;
              const lagVw = panoHist[panoHist.length - 1] ?? txVw;
              const delta = Math.abs(txVw - lagVw);
              const echoOp = clamp(delta / 2.2, 0, 0.32) * plateOp;
              friezeEcho.style.transform = `translate3d(${((lagVw - txVw) * 1.15).toFixed(2)}vw, 0, 0) scale(1.015)`;
              friezeEcho.style.opacity = echoOp.toFixed(3);
            }

            // 4. Radial gallery aura, opposite-parallax watermark & staggered caption (fades in AFTER focus locks)
            const peak = Math.sin(panoP * Math.PI);
            if (panoAura) {
              panoAura.style.opacity = (0.28 + peak * 0.72).toFixed(3);
              panoAura.style.transform = `translate(-50%, -50%) scale(${(0.92 + peak * 0.14).toFixed(3)})`;
            }
            if (panoWatermark) {
              panoWatermark.style.transform = `translate3d(${(-9 + panoP * 18).toFixed(2)}vw, 0, 0) scale(${(0.96 + panoP * 0.1).toFixed(3)})`;
              panoWatermark.style.opacity = (0.30 + peak * 0.70).toFixed(3);
            }
            if (panoCaption) {
              const capOp = sm(0.18, 0.32, panoP) * (1 - 0.80 * sm(0.74, 0.94, panoP));
              panoCaption.style.opacity = capOp.toFixed(3);
              panoCaption.style.transform = `translate3d(0, ${((1 - capOp) * 18).toFixed(1)}px, 0)`;
            }

            if (panoFill) panoFill.style.width = `${(panoP * 100).toFixed(1)}%`;
            const activeIdx = Math.min(3, Math.floor(panoP * 4));
            panoStages.forEach((s, j) => s.classList.toggle('lit', j <= activeIdx));

            // 5. Subtle atmospheric brass dust drift when active in focus
            if (panoCtx && panoFx && !document.body.classList.contains('motion-paused')) {
              const w = panoFx.clientWidth;
              const h = panoFx.clientHeight;
              panoCtx.clearRect(0, 0, w, h);
              if (peak > 0.05) {
                for (const d of panoDust) {
                  d.x -= d.vx * (0.4 + Math.min(2.5, Math.abs(vel) * 0.08));
                  if (d.x < -0.04) { d.x = 1.04; d.y = 0.14 + Math.random() * 0.72; }
                  panoCtx.beginPath();
                  panoCtx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2);
                  panoCtx.fillStyle = `rgba(212,180,118,${(d.a * peak).toFixed(3)})`;
                  panoCtx.fill();
                }
              }
            }
          }
        }
      }
    }
    requestAnimationFrame(scrollLoop);
  }
  requestAnimationFrame(scrollLoop);

  if (topBtn) {
    topBtn.addEventListener('click', () => {
      QSFX.chime(587);
      if (lenis) lenis.scrollTo(0, { duration: 1.35 });
      else window.scrollTo({ top: 0, behavior: red ? 'auto' : 'smooth' });
    });
  }

  // 2. Spring-scaled section glyphs and self-drawing SVG phase-wave underlines (never scramble headings)
  document.querySelectorAll('.head-row, .sec-head').forEach((el) => {
    const h2 = el.querySelector('h2');
    if (h2 && !el.querySelector('.phase-wave-rule')) {
      h2.insertAdjacentHTML(
        'afterend',
        '<svg class="phase-wave-rule" viewBox="0 0 260 14" aria-hidden="true"><path d="M2 8 C 44 2, 86 13, 130 7 S 216 2, 258 8"/></svg>'
      );
    }
    if (el.classList.contains('head-row')) el.classList.add('will-pop');
    const r = el.getBoundingClientRect();
    if (r.top <= window.innerHeight * 0.96) el.classList.add('in-view');
  });

  const revealIo = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('in-view');
      revealIo.unobserve(el);
    });
  }, { rootMargin: '80px 0px 80px 0px', threshold: 0.05 });

  document.querySelectorAll('.head-row, .sec-head').forEach((el) => {
    if (!el.classList.contains('in-view')) revealIo.observe(el);
  });
  const footWrap = document.getElementById('footerMonumentWrap') || document.querySelector('.footer-monument-wrap');
  let resetWordmarkSheen = () => {};
  if (footWrap) {
    const fr = footWrap.getBoundingClientRect();
    if (fr.top < window.innerHeight + 80 && fr.bottom > -80) {
      footWrap.classList.add('in-view', 'monument-visible');
    }
    const footIo = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) footWrap.classList.add('in-view');
        footWrap.classList.toggle('monument-visible', e.isIntersecting);
        if (!e.isIntersecting) resetWordmarkSheen();
      });
    }, { rootMargin: '80px 0px 80px 0px', threshold: 0.02 });
    footIo.observe(footWrap);
  }

  // Nav scroll-spy across primary homepage sections
  const spyLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  const spySections = spyLinks
    .map((a) => ({ link: a, sec: document.querySelector(a.getAttribute('href')) }))
    .filter((x) => x.sec);
  if (spySections.length) {
    const setSpyCurrent = (activeId) => {
      spyLinks.forEach((a) => {
        if (a.getAttribute('href') === activeId) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    };
    const spyIo = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setSpyCurrent('#' + visible.target.id);
    }, { rootMargin: '-28% 0px -54% 0px', threshold: [0.05, 0.25, 0.5] });
    spySections.forEach(({ sec }) => spyIo.observe(sec));
  }

  // 3. Clean, non-blocking anchor jumps (clears fixed topbar + sticky CA dock; never covers screen)
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      if (id !== '#main' && history.replaceState) {
        try { history.replaceState(null, '', id); } catch {}
      }
      const targetTop = target.getBoundingClientRect().top + window.scrollY;
      const destY = Math.max(0, targetTop - 132);
      const longJump = Math.abs(destY - window.scrollY) > 1400;
      if (lenis) {
        lenis.scrollTo(target, { offset: -132, duration: (red || longJump) ? 0 : 0.65, immediate: red || longJump });
      } else {
        window.scrollTo({ top: destY, behavior: (red || longJump) ? 'instant' : 'smooth' });
      }
      if (typeof window.__postshorSweepReveals === 'function') window.__postshorSweepReveals(false);
      setTimeout(() => {
        if (scheduleRefresh) scheduleRefresh();
        if (!lenis && (red || longJump)) {
          const driftY = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 132);
          if (Math.abs(window.scrollY - driftY) > 24) {
            window.scrollTo({ top: driftY, behavior: 'instant' });
          }
        }
        if (typeof window.__postshorSweepReveals === 'function') window.__postshorSweepReveals(false);
      }, 280);
    });
  });

  // 4. Fail-safe dual-engine reveal system (ScrollTrigger + IntersectionObserver + scroll/layout sweep)
  const REVEAL_SELECTORS = [
    '.monograph-sheet',
    '.folio-left',
    '.canary-art',
    '.canary-panel',
    '.ai-chamber',
    '.est-box',
    '.lab-panel',
    '.limit-card',
    '.migrate-sign-card',
    '.hiw-step',
    '.role-card',
  ];
  const revealEls = [...document.querySelectorAll(REVEAL_SELECTORS.join(', '))];
  const gsapAvailable = !red && Boolean(window.gsap);

  const revealEl = (el, instant = false) => {
    if (!el || el.dataset.revealed === '1') return;
    el.dataset.revealed = '1';
    if (window.gsap) window.gsap.killTweensOf(el);
    if (instant || red || globalPaused || !gsapAvailable) {
      el.style.opacity = '';
      el.style.transform = '';
      return;
    }
    window.gsap.to(el, {
      opacity: 1,
      y: 0,
      duration: 0.52,
      ease: 'power3.out',
      overwrite: 'auto',
      clearProps: 'transform,opacity',
    });
  };

  const sweepInView = (instant = false) => {
    const vh = Math.max(1, window.innerHeight);
    revealEls.forEach((el) => {
      if (el.dataset.revealed === '1') return;
      const r = el.getBoundingClientRect();
      if (r.top <= vh + 60) revealEl(el, instant);
    });
    document.querySelectorAll('.head-row, .sec-head').forEach((el) => {
      if (el.classList.contains('in-view')) return;
      const r = el.getBoundingClientRect();
      if (r.top <= vh + 40) el.classList.add('in-view');
    });
  };
  window.__postshorSweepReveals = sweepInView;

  forceRevealAll = (instant = true) => {
    revealEls.forEach((el) => {
      el.dataset.revealed = '1';
      if (window.gsap) window.gsap.killTweensOf(el);
      if (instant || red || globalPaused || !gsapAvailable) {
        el.style.opacity = '';
        el.style.transform = '';
      } else {
        window.gsap.to(el, { opacity: 1, y: 0, duration: 0.35, overwrite: 'auto', clearProps: 'transform,opacity' });
      }
    });
  };

  if (gsapAvailable) {
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);
    const vh = Math.max(1, window.innerHeight);
    const primedEls = [];
    revealEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top > vh * 0.95) {
        window.gsap.set(el, { opacity: 0.28, y: 14 });
        primedEls.push(el);
      } else {
        el.dataset.revealed = '1';
      }
    });

    if (window.ScrollTrigger) {
      primedEls.forEach((el) => {
        window.ScrollTrigger.create({
          trigger: el,
          start: 'top 95%',
          once: true,
          onEnter: () => revealEl(el, false),
          onEnterBack: () => revealEl(el, false),
        });
      });
    }

    const cardSafetyIo = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        revealEl(entry.target, false);
        cardSafetyIo.unobserve(entry.target);
      });
    }, { rootMargin: '100px 0px 100px 0px', threshold: 0.01 });
    primedEls.forEach((el) => cardSafetyIo.observe(el));

    let sweepRaf = 0;
    window.addEventListener('scroll', () => {
      if (sweepRaf) return;
      sweepRaf = requestAnimationFrame(() => {
        sweepRaf = 0;
        sweepInView(false);
      });
    }, { passive: true });
  } else {
    forceRevealAll(true);
  }

  let refreshTimer = 0;
  scheduleRefresh = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      sweepInView(false);
    }, 120);
  };
  window.__postshorRefreshReveals = scheduleRefresh;

  window.addEventListener('load', scheduleRefresh);
  window.addEventListener('resize', scheduleRefresh);
  window.addEventListener('hashchange', scheduleRefresh);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleRefresh).catch(() => {});
  }
  if (window.ResizeObserver && document.body) {
    let lastH = document.body.scrollHeight;
    new ResizeObserver(() => {
      const nh = document.body.scrollHeight;
      if (Math.abs(nh - lastH) > 24) {
        lastH = nh;
        scheduleRefresh();
      }
    }).observe(document.body);
  }

  // 5. Museum track-light specular spotlight + 3D perspective micro-tilt + unified optical bench cursor
  let resetCursorParallax = () => {};
  if (!red && finePtr) {
    document.querySelectorAll('.part-plate, .hiw-step, .step-detail, .door-btn, .ai-chamber, .canary-panel, .limit-card, .vault-card, .est-box, .lab-panel, .obs-receipt').forEach((card) => {
      card.classList.add('spec-light');
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / Math.max(1, r.width);
        const y = (e.clientY - r.top) / Math.max(1, r.height);
        const amp = r.width > 560 ? 1.4 : 2.8;
        card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`);
        card.style.setProperty('--ry', `${((x - 0.5) * amp).toFixed(2)}deg`);
        card.style.setProperty('--rx', `${(-(y - 0.5) * amp).toFixed(2)}deg`);
      }, { passive: true });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });

    document.querySelectorAll('.btn.primary').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const r = btn.getBoundingClientRect();
        const dx = ((e.clientX - r.left) / r.width - 0.5) * 6;
        const dy = ((e.clientY - r.top) / r.height - 0.5) * 4;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      }, { passive: true });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });

    if (window.gsap) {
      window.gsap.from('.hero-dateline, .hero h1, .hero-subline, .hero-console', {
        y: 12,
        opacity: 0.65,
        duration: 0.55,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      // Unified brass-instrument optical bench sightline, global vernier reticle, halo & multi-depth astrolabe parallax
      const heroSec = document.getElementById('abstract');
      const cursorField = document.getElementById('heroCursorField');
      const cursorHalo = document.getElementById('heroCursorHalo');
      const sightLine = document.getElementById('heroSightLine');
      const sightSubLine = document.getElementById('heroSightSubLine');
      const orbitLock = document.getElementById('heroOrbitLock');
      const obsCircle = document.querySelector('.obs-circle');
      const orbitSvg = document.querySelector('.orbit-svg');
      const obsHalo = document.querySelector('.obs-halo');
      const slipLeft = document.querySelector('.margin-slip.left');
      const slipRight = document.querySelector('.margin-slip.right');
      const obsReceipt = document.querySelector('.obs-receipt');

      if (heroSec && obsCircle) {
        const sens = (v) => Math.sign(v) * Math.pow(Math.min(1, Math.abs(v)), 0.80);
        const qCircleX = window.gsap.quickTo(obsCircle, 'x', { duration: 0.42, ease: 'power3.out' });
        const qCircleY = window.gsap.quickTo(obsCircle, 'y', { duration: 0.42, ease: 'power3.out' });
        const qOrbitX = orbitSvg ? window.gsap.quickTo(orbitSvg, 'x', { duration: 0.50, ease: 'power3.out' }) : null;
        const qOrbitY = orbitSvg ? window.gsap.quickTo(orbitSvg, 'y', { duration: 0.50, ease: 'power3.out' }) : null;
        const qOrbitRot = orbitSvg ? window.gsap.quickTo(orbitSvg, 'rotation', { duration: 0.55, ease: 'power3.out' }) : null;
        const qHaloX = obsHalo ? window.gsap.quickTo(obsHalo, 'x', { duration: 0.54, ease: 'power2.out' }) : null;
        const qHaloY = obsHalo ? window.gsap.quickTo(obsHalo, 'y', { duration: 0.54, ease: 'power2.out' }) : null;
        const qHaloS = obsHalo ? window.gsap.quickTo(obsHalo, 'scale', { duration: 0.54, ease: 'power2.out' }) : null;
        const qSlipLX = slipLeft ? window.gsap.quickTo(slipLeft, 'x', { duration: 0.48, ease: 'power3.out' }) : null;
        const qSlipLY = slipLeft ? window.gsap.quickTo(slipLeft, 'y', { duration: 0.48, ease: 'power3.out' }) : null;
        const qSlipRX = slipRight ? window.gsap.quickTo(slipRight, 'x', { duration: 0.48, ease: 'power3.out' }) : null;
        const qSlipRY = slipRight ? window.gsap.quickTo(slipRight, 'y', { duration: 0.48, ease: 'power3.out' }) : null;
        const qRecX = obsReceipt ? window.gsap.quickTo(obsReceipt, 'x', { duration: 0.52, ease: 'power3.out' }) : null;
        const qRecY = obsReceipt ? window.gsap.quickTo(obsReceipt, 'y', { duration: 0.52, ease: 'power3.out' }) : null;
        const qCHaloX = cursorHalo ? window.gsap.quickTo(cursorHalo, 'x', { duration: 0.36, ease: 'power3.out' }) : null;
        const qCHaloY = cursorHalo ? window.gsap.quickTo(cursorHalo, 'y', { duration: 0.36, ease: 'power3.out' }) : null;

        resetCursorParallax = () => {
          if (cursorField) cursorField.classList.remove('active', 'locked', 'over-astrolabe');
          cursorCtrl.setHeroTelemetry(null);
          qCircleX(0); qCircleY(0);
          if (qOrbitX && qOrbitY) { qOrbitX(0); qOrbitY(0); }
          if (qOrbitRot) qOrbitRot(0);
          if (qHaloX && qHaloY) { qHaloX(0); qHaloY(0); }
          if (qHaloS) qHaloS(1);
          if (qSlipLX && qSlipLY) { qSlipLX(0); qSlipLY(0); }
          if (qSlipRX && qSlipRY) { qSlipRX(0); qSlipRY(0); }
          if (qRecX && qRecY) { qRecX(0); qRecY(0); }
          if (orbitLock) orbitLock.style.opacity = '0';
        };

        window.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'touch' || globalPaused || window.innerWidth <= 900) {
            resetCursorParallax();
            return;
          }
          const r = heroSec.getBoundingClientRect();
          const insideHero = e.clientY >= r.top && e.clientY <= r.bottom && e.clientX >= r.left && e.clientX <= r.right;
          if (!insideHero) {
            resetCursorParallax();
            return;
          }
          const lx = e.clientX - r.left;
          const ly = e.clientY - r.top;
          const dx = lx / Math.max(1, r.width) - 0.5;
          const dy = ly / Math.max(1, r.height) - 0.5;
          const sx = sens(dx * 2) * 0.5;
          const sy = sens(dy * 2) * 0.5;

          const cr = obsCircle.getBoundingClientRect();
          const ax = (cr.left - r.left) + cr.width * 0.5;
          const ay = (cr.top - r.top) + cr.height * 0.5;
          const orbR = cr.width * 0.44;
          const vx = lx - ax;
          const vy = ly - ay;
          const dist = Math.hypot(vx, vy);
          const theta = Math.atan2(vy, vx);
          const thetaDeg = theta * (180 / Math.PI);
          const rNorm = Math.min(9.99, dist / Math.max(1, orbR));
          const prox = clamp(1 - dist / Math.max(1, r.width * 0.55), 0, 1);
          const overTextInput = Boolean(e.target && e.target.closest && e.target.closest('input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea'));

          if (cursorField) {
            cursorField.classList.add('active');
            cursorField.classList.toggle('locked', Boolean(e.target && e.target.closest('button, a, input, [role="tab"]')));
            cursorField.classList.toggle('over-astrolabe', dist < orbR * 1.15);
          }
          if (qCHaloX && qCHaloY) { qCHaloX(lx); qCHaloY(ly); }

          const cos = Math.cos(theta);
          const sin = Math.sin(theta);
          const rimX = ax + cos * orbR;
          const rimY = ay + sin * orbR;
          if (sightLine) {
            if (!overTextInput && dist >= orbR + 34) {
              sightLine.setAttribute('x1', (lx - cos * 24).toFixed(1));
              sightLine.setAttribute('y1', (ly - sin * 24).toFixed(1));
              sightLine.setAttribute('x2', rimX.toFixed(1));
              sightLine.setAttribute('y2', rimY.toFixed(1));
              sightLine.style.opacity = '1';
            } else {
              sightLine.style.opacity = '0';
            }
          }
          if (sightSubLine) {
            sightSubLine.setAttribute('x1', (ax - cos * orbR * 0.35).toFixed(1));
            sightSubLine.setAttribute('y1', (ay - sin * orbR * 0.35).toFixed(1));
            sightSubLine.setAttribute('x2', rimX.toFixed(1));
            sightSubLine.setAttribute('y2', rimY.toFixed(1));
          }
          if (orbitLock) {
            orbitLock.setAttribute('transform', `translate(${rimX.toFixed(1)}, ${rimY.toFixed(1)}) rotate(${thetaDeg.toFixed(1)})`);
            orbitLock.style.opacity = '1';
          }
          const degDisplay = String(((Math.round(thetaDeg) % 360) + 360) % 360).padStart(3, '0');
          cursorCtrl.setHeroTelemetry({
            inHero: true,
            readout: `θ ${degDisplay}° · r ${rNorm.toFixed(2)}`,
            outerDeg: thetaDeg + 180,
            innerDeg: -((lx + ly) * 0.16),
          });

          qCircleX(sx * 32);
          qCircleY(sy * 24);
          if (qOrbitX && qOrbitY) { qOrbitX(sx * 56); qOrbitY(sy * 42); }
          if (qOrbitRot) qOrbitRot(sx * 14);
          if (qHaloX && qHaloY) { qHaloX(-sx * 52); qHaloY(-sy * 40); }
          if (qHaloS) qHaloS(1 + prox * 0.14);
          if (qSlipLX && qSlipLY) { qSlipLX(-sx * 26); qSlipLY(-sy * 18); }
          if (qSlipRX && qSlipRY) { qSlipRX(sx * 28); qSlipRY(sy * 18); }
          if (qRecX && qRecY) { qRecX(-sx * 9); qRecY(-sy * 6); }
        }, { passive: true });
        document.addEventListener('pointerleave', resetCursorParallax);
      }
    }
  }

  // 6. Living footer wordmark: pointer-reactive brass specular sheen + subtle optical-plate tilt
  {
    const monument = footWrap ? (document.getElementById('footerMonument') || footWrap.querySelector('.footer-monument')) : null;
    const glint = footWrap ? (document.getElementById('footerMonumentGlint') || footWrap.querySelector('.footer-monument-glint')) : null;
    if (footWrap && monument) {
      const mqRedWm = window.matchMedia('(prefers-reduced-motion: reduce)');
      const mqFineWm = window.matchMedia('(any-pointer: fine)');
      const mqCoarseWm = window.matchMedia('(hover: none) and (pointer: coarse)');
      const canSheen = () => (
        !mqRedWm.matches &&
        !globalPaused &&
        !document.body.classList.contains('motion-paused') &&
        window.innerWidth > 900 &&
        mqFineWm.matches &&
        !mqCoarseWm.matches &&
        footWrap.classList.contains('monument-visible')
      );

      let targetX = 0;
      let targetY = 0;
      let curX = 0;
      let curY = 0;
      let targetOp = 0;
      let curOp = 0;
      let targetRx = 0;
      let curRx = 0;
      let targetRy = 0;
      let curRy = 0;
      let targetTx = 0;
      let curTx = 0;
      let targetTy = 0;
      let curTy = 0;
      let glintTargetX = 0;
      let glintCurX = 0;
      let inZone = false;
      let sheenRaf = 0;
      let lastMs = 0;

      const clearSheenStyles = () => {
        footWrap.classList.remove('sheen-active');
        monument.style.setProperty('--wm-op', '0');
        monument.style.transform = '';
        if (glint) glint.style.opacity = '0';
      };

      resetWordmarkSheen = () => {
        if (sheenRaf) {
          cancelAnimationFrame(sheenRaf);
          sheenRaf = 0;
        }
        inZone = false;
        targetOp = 0; curOp = 0;
        targetRx = 0; curRx = 0;
        targetRy = 0; curRy = 0;
        targetTx = 0; curTx = 0;
        targetTy = 0; curTy = 0;
        lastMs = 0;
        clearSheenStyles();
      };

      const tickSheen = (now = performance.now()) => {
        sheenRaf = 0;
        if (!canSheen() && inZone) {
          resetWordmarkSheen();
          return;
        }
        const dt = lastMs ? Math.min(0.1, Math.max(0.008, (now - lastMs) / 1000)) : 0.016;
        lastMs = now;
        const alpha = 1 - Math.exp(-11 * dt);

        curX += (targetX - curX) * alpha;
        curY += (targetY - curY) * alpha;
        curOp += (targetOp - curOp) * alpha;
        curRx += (targetRx - curRx) * alpha;
        curRy += (targetRy - curRy) * alpha;
        curTx += (targetTx - curTx) * alpha;
        curTy += (targetTy - curTy) * alpha;
        glintCurX += (glintTargetX - glintCurX) * alpha;

        monument.style.setProperty('--wm-px', `${(curX - 220).toFixed(1)}px`);
        monument.style.setProperty('--wm-py', `${(curY - 130).toFixed(1)}px`);
        monument.style.setProperty('--wm-op', curOp.toFixed(3));
        monument.style.transform = `perspective(1200px) translate3d(${curTx.toFixed(2)}px, ${curTy.toFixed(2)}px, 0) rotateX(${curRx.toFixed(2)}deg) rotateY(${curRy.toFixed(2)}deg)`;
        if (glint) {
          glint.style.transform = `translate3d(${glintCurX.toFixed(1)}px, 0, 0)`;
          glint.style.opacity = (curOp * 0.85).toFixed(3);
        }

        const settled = !inZone &&
          curOp < 0.005 &&
          Math.abs(curTx) < 0.05 &&
          Math.abs(curTy) < 0.05 &&
          Math.abs(curRx) < 0.02 &&
          Math.abs(curRy) < 0.02;
        if (settled) {
          lastMs = 0;
          clearSheenStyles();
          return;
        }
        sheenRaf = requestAnimationFrame(tickSheen);
      };

      const startSheenRaf = () => {
        if (!sheenRaf) {
          lastMs = performance.now();
          sheenRaf = requestAnimationFrame(tickSheen);
        }
      };

      window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') {
          resetWordmarkSheen();
          return;
        }
        if (!canSheen()) {
          if (inZone || sheenRaf) resetWordmarkSheen();
          return;
        }
        const r = monument.getBoundingClientRect();
        const pad = 140;
        const near = (
          e.clientX >= r.left - pad &&
          e.clientX <= r.right + pad &&
          e.clientY >= r.top - pad &&
          e.clientY <= r.bottom + pad
        );
        if (near) {
          const lx = clamp(e.clientX - r.left, 0, r.width);
          const ly = clamp(e.clientY - r.top, 0, r.height);
          const dxOut = e.clientX < r.left ? r.left - e.clientX : (e.clientX > r.right ? e.clientX - r.right : 0);
          const dyOut = e.clientY < r.top ? r.top - e.clientY : (e.clientY > r.bottom ? e.clientY - r.bottom : 0);
          const distOut = Math.hypot(dxOut, dyOut);
          const prox = clamp(1 - distOut / pad, 0, 1);

          targetX = lx;
          targetY = ly;
          targetOp = 0.25 + 0.75 * prox;

          const nx = (lx / Math.max(1, r.width)) - 0.5;
          const ny = (ly / Math.max(1, r.height)) - 0.5;
          targetTx = nx * 7.5 * prox;
          targetTy = ny * 4.5 * prox;
          targetRy = nx * 4.2 * prox;
          targetRx = -ny * 3.0 * prox;
          glintTargetX = clamp(lx - 110, 0, Math.max(0, r.width - 220));

          if (!inZone) {
            curX = targetX;
            curY = targetY;
            glintCurX = glintTargetX;
          }
          inZone = true;
          footWrap.classList.add('sheen-active');
          startSheenRaf();
        } else if (inZone) {
          inZone = false;
          targetOp = 0;
          targetRx = 0;
          targetRy = 0;
          targetTx = 0;
          targetTy = 0;
          startSheenRaf();
        }
      }, { passive: true });

      const easeOutZone = () => {
        if (!inZone) return;
        inZone = false;
        targetOp = 0;
        targetRx = 0;
        targetRy = 0;
        targetTx = 0;
        targetTy = 0;
        startSheenRaf();
      };

      document.addEventListener('pointerleave', easeOutZone);
      window.addEventListener('blur', resetWordmarkSheen);
      window.addEventListener('resize', () => {
        if (!canSheen()) resetWordmarkSheen();
      }, { passive: true });
      if (mqRedWm.addEventListener) {
        mqRedWm.addEventListener('change', () => {
          if (mqRedWm.matches) resetWordmarkSheen();
        });
      }
    }
  }

  return {
    setPaused(p) {
      globalPaused = !!p;
      cursorCtrl.setPaused(globalPaused);
      if (globalPaused) {
        resetCursorParallax();
        resetWordmarkSheen();
        if (forceRevealAll) forceRevealAll(true);
      }
    },
    refreshReveals() {
      if (scheduleRefresh) scheduleRefresh();
    },
  };
}

export function refreshScrollReveals() {
  if (typeof window.__postshorRefreshReveals === 'function') window.__postshorRefreshReveals();
}

// Fast optical calibration preloader (skippable via click or Escape; skipped on repeat visits or reduced motion)
export function runCalibrationIntro() {
  const el = document.getElementById('calibIntro');
  if (!el) return;
  const counter = document.getElementById('calibCount');
  let done = false;

  const dismiss = () => {
    if (done) return;
    done = true;
    el.classList.add('gone');
    try { sessionStorage.setItem('postshor_calib_done', '1'); } catch {}
    document.removeEventListener('keydown', onKey);
    if (typeof window.__postshorRefreshReveals === 'function') window.__postshorRefreshReveals();
  };
  const onKey = (e) => { if (e.key === 'Escape') dismiss(); };

  if (reduceMotion() || (() => { try { return sessionStorage.getItem('postshor_calib_done') === '1'; } catch { return false; } })()) {
    dismiss();
    return;
  }

  el.addEventListener('click', dismiss, { once: true });
  document.addEventListener('keydown', onKey);

  const start = performance.now();
  const dur = 860;
  function step(now) {
    if (done) return;
    const p = clamp((now - start) / dur, 0, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    if (counter) counter.textContent = String(Math.round(eased * 1994)).padStart(4, '0');
    if (p < 1) requestAnimationFrame(step);
    else setTimeout(dismiss, 160);
  }
  requestAnimationFrame(step);
}
