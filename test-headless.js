// Headless checks for Dyno Theft Auto (V2 remaster).
// Boots the REAL embedded three.js + game source from index.html in a
// Node vm with DOM/WebGL/audio stubs, starts a run, and verifies:
//   - the game loads and runs 600+ frames with zero errors
//   - 7 AI traffic cars spawn and actually move around the grid
//   - the delivery loop works end to end: offer → pickup → dropoff →
//     CHAOS reward, and a second job can expire on the clock
//   - the start-screen copy no longer pitches "FREE ROAM"
// Run: node test-headless.js
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const htmlPath = process.argv[2] || path.join(__dirname, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  ok  ' + name); }
  else { failed++; console.log('  FAIL ' + name + (extra ? ' — ' + extra : '')); }
}

/* ---------- static copy checks (audit finding: footer pitch) ---------- */
check('credit line pitches DELIVERY DASH', html.includes('V2 — DELIVERY DASH'));
check('no "FREE ROAM" pitch anywhere', !html.includes('FREE ROAM'));
check('overlay explains deliveries', html.includes('📦 Deliveries'));

/* ---------- extract the embedded sources ---------- */
function extract(id) {
  const m = html.match(new RegExp('<script type="text/plain" id="' + id + '">([\\s\\S]*?)</script>'));
  if (!m) throw new Error('missing script block ' + id);
  return m[1];
}
let threeSrc = extract('threeSrc');
const gameSrc = extract('gameSrc');
// three.js is an ES module build: turn its export list into a global.
threeSrc = threeSrc.replace(/export\s*\{([\s\S]*?)\};?\s*$/, (whole, list) => {
  const pairs = list.split(',').map(s => s.trim()).filter(Boolean).map(item => {
    const as = item.match(/^(.+?)\s+as\s+(.+)$/);
    return as ? as[2].trim() + ': ' + as[1].trim() : item + ': ' + item;
  });
  return 'window.__THREE = { ' + pairs.join(', ') + ' };';
});
check('three.js export block transformed', threeSrc.includes('window.__THREE'));

/* ---------- DOM / GL / audio stubs (audit-harness pattern) ---------- */
const errors = [];
function recordError(where, e) {
  errors.push(where + ': ' + String(e && e.message || e).slice(0, 300));
}
function make2d(canvas) {
  const grad = { addColorStop() {} };
  const base = {
    canvas,
    measureText: () => ({ width: 42 }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(4, w * h * 4)), width: w, height: h }),
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    createPattern: () => ({}),
    getLineDash: () => [],
  };
  return new Proxy(base, {
    get(t, k) {
      if (k in t) return t[k];
      if (typeof k === 'string') {
        t[k] = /^(fill|stroke|draw|clear|begin|close|move|line|arc|rect|save|restore|translate|rotate|scale|transform|set|quadratic|bezier|ellipse|clip|fillText|strokeText|setLineDash|putImageData|drawImage)/.test(k) ? function () {} : undefined;
        return t[k];
      }
      return undefined;
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}
class WebGL2RenderingContext {}
function makeGL(canvas) {
  // three r160 checks `gl instanceof WebGL2RenderingContext` to pick the
  // WebGL2 path — give the stub that prototype chain.
  const store = Object.create(WebGL2RenderingContext.prototype);
  store.canvas = canvas; store.drawingBufferWidth = 1280; store.drawingBufferHeight = 800;
  const fns = {};
  const enumByValue = {};
  let enumSeq = 1000;
  const specials = {
    getParameter: (p) => {
      const name = enumByValue[p];
      if (name === 'VERSION') return 'WebGL 2.0 (headless stub)';
      if (name === 'SHADING_LANGUAGE_VERSION') return 'WebGL GLSL ES 3.00 (headless stub)';
      if (name === 'VENDOR' || name === 'RENDERER') return 'headless stub';
      return 4096;
    },
    getExtension: () => ({}),
    getSupportedExtensions: () => [],
    getShaderPrecisionFormat: () => ({ rangeMin: 127, rangeMax: 127, precision: 23 }),
    getProgramParameter: (prog, p) => {
      const name = enumByValue[p];
      if (name === 'ACTIVE_UNIFORMS' || name === 'ACTIVE_ATTRIBUTES') return 0;
      return true;
    },
    getShaderParameter: () => true,
    getProgramInfoLog: () => '',
    getShaderInfoLog: () => '',
    checkFramebufferStatus: () => 36053,
    getError: () => 0,
    getUniformLocation: () => ({}),
    getAttribLocation: () => 0,
    getContextAttributes: () => ({}),
    getActiveAttrib: () => ({ name: '', type: 35665, size: 1 }),
    getActiveUniform: () => ({ name: '', type: 35665, size: 1 }),
  };
  return new Proxy(store, {
    get(t, k) {
      if (k in t) return t[k];
      if (typeof k !== 'string') return undefined;
      if (specials[k]) return specials[k];
      if (/^[A-Z][A-Z0-9_]*$/.test(k)) { t[k] = ++enumSeq; enumByValue[t[k]] = k; return t[k]; }
      if (!fns[k]) fns[k] = function () { return undefined; };
      return fns[k];
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}
let elSeq = 0;
class El {
  constructor(tag) {
    this.tagName = (tag || 'div').toUpperCase();
    this.id = ''; this.children = []; this.style = {}; this.dataset = {};
    this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
    this._listeners = {};
    this.width = 300; this.height = 150; this.clientWidth = 1280; this.clientHeight = 800;
    this.textContent = ''; this.innerHTML = ''; this.value = '';
    this._ctx2d = null; this._gl = null; this._uid = ++elSeq;
  }
  getContext(kind) {
    if (kind === '2d') { if (!this._ctx2d) this._ctx2d = make2d(this); return this._ctx2d; }
    if (!this._gl) this._gl = makeGL(this);
    return this._gl;
  }
  addEventListener(t, fn) { (this._listeners[t] = this._listeners[t] || []).push(fn); }
  removeEventListener() {}
  appendChild(c) { this.children.push(c); return c; }
  removeChild(c) { return c; }
  insertBefore(c) { return c; }
  setAttribute() {} getAttribute() { return null; } removeAttribute() {}
  getBoundingClientRect() { return { x: 0, y: 0, top: 0, left: 0, right: this.width, bottom: this.height, width: this.width, height: this.height }; }
  querySelector() { return new El('div'); }
  querySelectorAll() { return []; }
  getElementsByTagName() { return []; }
  focus() {} blur() {} click() { this.dispatch('click', { preventDefault() {}, target: this }); }
  dispatch(t, ev) { (this._listeners[t] || []).slice().forEach(fn => { try { fn(ev); } catch (e) { recordError('listener:' + t, e); } }); }
  setPointerCapture() {} releasePointerCapture() {}
  play() { return Promise.resolve(); } pause() {} load() {}
  requestFullscreen() { return Promise.resolve(); }
}
const byId = {};
const docListeners = {};
const documentStub = {
  getElementById(id) { if (!byId[id]) { byId[id] = new El(id === 'scene' ? 'canvas' : 'div'); byId[id].id = id; } return byId[id]; },
  querySelector() { return new El('div'); },
  querySelectorAll() { return []; },
  createElement(tag) { return new El(tag); },
  createElementNS(ns, tag) { return new El(tag); },
  addEventListener(t, fn) { (docListeners[t] = docListeners[t] || []).push(fn); },
  removeEventListener() {},
  body: new El('body'), documentElement: new El('html'), head: new El('head'),
  hidden: false, visibilityState: 'visible', readyState: 'complete',
  getElementsByTagName() { return []; },
  getElementsByClassName() { return []; },
};
class FakeAudioContext {
  constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 44100; this.destination = {}; }
  createOscillator() { return { type: '', frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {}, start() {}, stop() {}, disconnect() {} }; }
  createGain() { return { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} }, connect() {}, disconnect() {} }; }
  createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
  createBufferSource() { return { buffer: null, loop: false, connect() {}, start() {}, stop() {}, playbackRate: { value: 1 } }; }
  createBiquadFilter() { return { type: '', frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, Q: { value: 0 }, connect() {}, disconnect() {} }; }
  createDynamicsCompressor() {
    const p = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {} });
    return { threshold: p(), knee: p(), ratio: p(), attack: p(), release: p(), connect() {}, disconnect() {} };
  }
  createStereoPanner() { return { pan: { value: 0, setValueAtTime() {}, setTargetAtTime() {} }, connect() {}, disconnect() {} }; }
  resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } close() { return Promise.resolve(); }
}
let rafQueue = [];
let timers = [];
let nowMs = 0;
let timerSeq = 0;
const lsStore = {};
const sandbox = {
  console,
  document: documentStub,
  localStorage: { getItem: k => (k in lsStore ? lsStore[k] : null), setItem: (k, v) => { lsStore[k] = String(v); }, removeItem: k => { delete lsStore[k]; }, clear() {} },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {}, clear() {} },
  navigator: { userAgent: 'Mozilla/5.0 (dyno-test)', maxTouchPoints: 0, language: 'en-US', onLine: true, vibrate() {} },
  location: { href: 'https://games.sensicode99.com/dyno-theft-auto/play.html', reload() {}, assign() {}, search: '', hash: '', pathname: '/dyno-theft-auto/play.html' },
  performance: { now: () => nowMs },
  requestAnimationFrame(fn) { rafQueue.push(fn); return rafQueue.length; },
  cancelAnimationFrame() {},
  setTimeout(fn, ms) { const id = ++timerSeq; timers.push({ id, fn, at: nowMs + (ms || 0), interval: 0 }); return id; },
  setInterval(fn, ms) { const id = ++timerSeq; timers.push({ id, fn, at: nowMs + (ms || 16), interval: ms || 16 }); return id; },
  clearTimeout(id) { timers = timers.filter(t => t.id !== id); },
  clearInterval(id) { timers = timers.filter(t => t.id !== id); },
  AudioContext: FakeAudioContext, webkitAudioContext: FakeAudioContext,
  WebGL2RenderingContext: WebGL2RenderingContext, WebGLRenderingContext: class {},
  Image: class { constructor() { this.width = 0; this.height = 0; } },
  Audio: class { constructor() { this.volume = 1; } play() { return Promise.resolve(); } pause() {} load() {} addEventListener() {} },
  fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve({}), text: () => Promise.resolve(''), blob: () => Promise.resolve({}) }),
  devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800, outerWidth: 1280, outerHeight: 800,
  addEventListener(t, fn) { (sandbox._wl = sandbox._wl || {}); (sandbox._wl[t] = sandbox._wl[t] || []).push(fn); },
  removeEventListener() {},
  dispatchEvent() { return true; },
  getComputedStyle: () => ({ getPropertyValue: () => '' }),
  matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
  URL: URL, Blob: class { constructor(parts, opts) { this.parts = parts; this.type = (opts || {}).type || ''; } },
  Event: class { constructor(t, o) { this.type = t; Object.assign(this, o || {}); } },
  KeyboardEvent: class { constructor(t, o) { this.type = t; Object.assign(this, o || {}); } },
  MouseEvent: class { constructor(t, o) { this.type = t; Object.assign(this, o || {}); } },
  CustomEvent: class { constructor(t, o) { this.type = t; Object.assign(this, o || {}); } },
  alert() {}, confirm: () => true, prompt: () => '',
  btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary'),
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
sandbox.document.defaultView = sandbox;

const ctx = vm.createContext(sandbox);
// In the browser the two sources run as separate ES modules (separate
// scopes — both declare top-level helpers like `clamp`). Give each its
// own function scope here so the same is true in the harness.
try { vm.runInContext('(function(){\n' + threeSrc + '\n})();', ctx, { filename: 'three.js' }); }
catch (e) { recordError('load:three', e); }
check('three.js boots in the harness', !!sandbox.__THREE, errors[0] || '');
try { vm.runInContext('(function(){\n' + gameSrc + '\n})();', ctx, { filename: 'game.js' }); }
catch (e) { recordError('load:game', e); }
const D = sandbox.__DTA;
check('game boots and exposes __DTA', !!D && sandbox.__dtaReady === true, errors[0] || '');

let framesRun = 0;
function frames(n) {
  for (let f = 0; f < n; f++) {
    nowMs += 16.667;
    const due = timers.filter(t => t.at <= nowMs);
    timers = timers.filter(t => t.at > nowMs);
    due.forEach(t => { try { t.fn(); } catch (e) { recordError('timer', e); } if (t.interval) { t.at = nowMs + t.interval; timers.push(t); } });
    const q = rafQueue; rafQueue = [];
    q.forEach(fn => { try { fn(nowMs); framesRun++; } catch (e) { recordError('raf', e); } });
  }
}

/* ---------- menu idle ---------- */
frames(30);
check('menu idle runs clean', errors.length === 0, errors[0] || '');

/* ---------- start + traffic ---------- */
D.start();
check('run started', D.started === true);
const t0 = D.traffic.map(t => ({ x: t.x, z: t.z }));
check('7 traffic cars on the grid', D.traffic.length === 7, 'got ' + D.traffic.length);
frames(300); // ~5 s of cruising
const moved = D.traffic.filter((t, i) => Math.hypot(t.x - t0[i].x, t.z - t0[i].z) > 3);
check('traffic actually moves (≥5 of 7 moved >3 units in 5s)', moved.length >= 5, 'moved=' + moved.length);
check('traffic stays in the city', D.traffic.every(t => Math.abs(t.x) <= 170 && Math.abs(t.z) <= 170));
check('traffic meshes track their positions', D.traffic.every(t =>
  Math.abs(t.mesh.position.x - t.x) < 0.01 && Math.abs(t.mesh.position.z - t.z) < 0.01));

/* ---------- delivery loop ---------- */
D.teleport(-10, -44.5);           // carSpots[0]
frames(3);
D.toggleCar();
check('player got in a car', D.player.mode === 'drive');
frames(6);
check('a delivery is offered once you are driving', !!D.delivery && D.delivery.phase === 'pickup',
  D.delivery ? 'phase=' + D.delivery.phase : 'no delivery');
const pk = { x: D.delivery.x, z: D.delivery.z };
D.teleport(pk.x, pk.z);
D.player.car.speed = 0;
frames(6);
check('driving onto the gold beam picks up the package', !!D.delivery && D.delivery.phase === 'dropoff',
  D.delivery ? 'phase=' + D.delivery.phase : 'delivery gone');
check('dropoff has a live clock', D.delivery.timeLeft > 0 && D.delivery.timeTotal >= 20, 'timeLeft=' + D.delivery.timeLeft);
const chaosBefore = D.chaos;
const drop = { x: D.delivery.x, z: D.delivery.z };
D.teleport(drop.x, drop.z);
D.player.car.speed = 0;
frames(6);
check('delivery completes at the green beam', D.deliveriesDone === 1 && D.delivery === null,
  'done=' + D.deliveriesDone + ' delivery=' + (D.delivery && D.delivery.phase));
check('delivery pays CHAOS (≥35)', D.chaos - chaosBefore >= 35, 'delta=' + (D.chaos - chaosBefore));

/* ---------- a job can expire ---------- */
const d2 = D.startDelivery();
check('a second job can be offered', !!d2 && d2.phase === 'pickup');
D.teleport(d2.x, d2.z);
D.player.car.speed = 0;
frames(6);
check('second pickup works', !!D.delivery && D.delivery.phase === 'dropoff');
D.delivery.timeLeft = 0.05;       // run the clock out
frames(12);
check('an expired job drops without a payout', D.delivery === null && D.deliveriesDone === 1,
  'done=' + D.deliveriesDone);

/* ---------- soak ---------- */
frames(240);
check('600+ frames executed', framesRun >= 600, 'frames=' + framesRun);
check('zero runtime errors across the whole run', errors.length === 0, errors.slice(0, 3).join(' | '));

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
