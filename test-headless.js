// Headless checks for Dyno Theft Auto (V4 — Four Districts).
// Boots the REAL embedded three.js + game source from index.html in a
// Node vm with DOM/WebGL/audio stubs, starts a run, and verifies:
//   - the game loads and runs 600+ frames with zero errors
//   - the V4 city is an organic street graph: 57 intersections, 100
//     curved streets, four districts, CITY_LIM 338, 140+ buildings;
//     the player clamps at the new edge
//   - 12 AI traffic cars spawn and actually route along the graph
//   - tier gates lock districts, CHAOS/deliveries open them, and the
//     tier persists; deliveries only spawn in open districts
//   - human civilians scatter from chaos, patrol cops cuff rogue
//     NPC dynos, and foot-cop aggro turns on past the CHAOS line
//   - the delivery loop works end to end: offer → pickup → dropoff →
//     CHAOS reward, and a second job can expire on the clock
//   - Space JUMPS (physics: leaves the ground, comes back, lands) and
//     no longer bites; F is the bite key now and really eats a ped
//   - ROAR panics a nearby traffic car: it flees the player, pays
//     CHAOS, and the roar respects its cooldown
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
check('credit line pitches FOUR DISTRICTS', html.includes('V4 — FOUR DISTRICTS'));
check('no "FREE ROAM" pitch anywhere', !html.includes('FREE ROAM'));
check('overlay explains deliveries', html.includes('📦 Deliveries'));
check('overlay documents SPACE as jump', html.includes('<b>SPACE</b> — jump'));
check('overlay documents F as chomp', html.includes('<b>F</b> — CHOMP'));
check('overlay documents R as roar', html.includes('<b>R</b> — ROAR'));
check('touch JUMP button exists', html.includes('id="btnJump"'));
check('touch ROAR button exists', html.includes('id="btnRoar"'));
check('overlay explains tiers and districts', html.includes('Tiers &amp; districts') && html.includes('Saltmarsh Shores'));
check('overlay explains city life / patrol cops', html.includes('City life') && html.includes('250 CHAOS'));
check('minimap canvas exists', html.includes('id="minimap"'));
check('tier HUD line exists', html.includes('id="tierVal"'));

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
check('12 traffic cars on the graph', D.traffic.length === 12, 'got ' + D.traffic.length);
check('the city is the organic one (57 nodes, 100 streets, limit 338)',
  Object.keys(D.nodes).length === 57 && D.edges.length === 100 && D.cityLim === 338,
  'nodes=' + Object.keys(D.nodes).length + ' edges=' + D.edges.length + ' lim=' + D.cityLim);
check('a skyline of 140+ buildings', D.buildingCount >= 140, 'count=' + D.buildingCount);
check('starts at tier 1 with all 4 gates locked',
  D.tier === 1 && D.gates.length === 4 && D.gates.every(g => g.locked),
  'tier=' + D.tier + ' gates=' + D.gates.map(g => g.tier + ':' + g.locked).join(','));
frames(300); // ~5 s of cruising
const moved = D.traffic.filter((t, i) => Math.hypot(t.x - t0[i].x, t.z - t0[i].z) > 3);
check('traffic actually moves (≥8 of 12 moved >3 units in 5s)', moved.length >= 8, 'moved=' + moved.length);
check('traffic stays in the city', D.traffic.every(t => Math.abs(t.x) <= D.cityLim + 16 && Math.abs(t.z) <= D.cityLim + 16));
check('traffic meshes track their positions', D.traffic.every(t =>
  Math.abs(t.mesh.position.x - t.x) < 0.01 && Math.abs(t.mesh.position.z - t.z) < 0.01));

/* ---------- delivery loop ---------- */
D.teleport(D.cars[0].x, D.cars[0].z);   // the Fossil Park car
frames(3);
D.toggleCar();
check('player got in a car', D.player.mode === 'drive');
frames(6);
check('a delivery is offered once you are driving', !!D.delivery && D.delivery.phase === 'pickup',
  D.delivery ? 'phase=' + D.delivery.phase : 'no delivery');
check('tier-1 deliveries only spawn in Fossil Flats', D.delivery.district === 'flats',
  'district=' + D.delivery.district);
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

/* ---------- map bounds at the new size ---------- */
D.teleport(500, 500);              // way past the edge, car and all
frames(3);
check('player clamps at the new city limit', Math.abs(D.player.x) <= D.cityLim && Math.abs(D.player.z) <= D.cityLim,
  'at ' + D.player.x.toFixed(1) + ',' + D.player.z.toFixed(1));
D.teleport(-500, 0);
frames(3);
check('the west edge clamps too', D.player.x >= -D.cityLim, 'x=' + D.player.x.toFixed(1));

/* ---------- keyboard dispatch helper ---------- */
function press(code) {
  const ev = { code: code, repeat: false, preventDefault() {} };
  (sandbox._wl['keydown'] || []).forEach(fn => fn(ev));
  (sandbox._wl['keyup'] || []).forEach(fn => fn({ code: code }));
}

/* ---------- jump physics (and Space is not bite any more) ---------- */
D.toggleCar();                     // step out of the car
check('player is on foot for the jump tests', D.player.mode === 'foot');
press('Space');
check('Space leaves the ground', D.player.grounded === false && D.player.vy > 0,
  'vy=' + D.player.vy);
frames(10);                        // ~0.17 s into the arc
check('the jump actually rises (>0.4 up)', D.player.jumpY > 0.4, 'jumpY=' + D.player.jumpY.toFixed(2));
frames(55);                        // the whole arc is ~0.73 s
check('the jump lands cleanly', D.player.grounded === true && D.player.jumpY === 0,
  'jumpY=' + D.player.jumpY);

/* ---------- bite moved to F ---------- */
function walkingPed() { return D.peds.find(p => p.state === 'walk' || p.state === 'flee'); }
function placePedInFront(p) {
  p.state = 'walk';
  p.x = D.player.x + Math.sin(D.player.heading) * 2;
  p.z = D.player.z + Math.cos(D.player.heading) * 2;
}
let bp = walkingPed();
check('a walking ped exists for the bite tests', !!bp);
if (bp) {
  placePedInFront(bp);
  press('Space');                  // Space must NOT bite now — it jumps
  check('Space no longer bites', bp.state === 'walk', 'state=' + bp.state);
  frames(55);                      // land again
  placePedInFront(bp);
  const chaosB4 = D.chaos;
  press('KeyF');
  check('F bites: the ped gets eaten', bp.state === 'eaten', 'state=' + bp.state);
  check('F bites: CHAOS pays out (+40)', D.chaos - chaosB4 >= 40, 'delta=' + (D.chaos - chaosB4));
}

/* ---------- roar scares traffic ---------- */
D.teleport(-96, 196);              // Fossil Park lawn
D.cars.forEach(c => { c.x = -300; c.z = 300; });   // the parked fleet is not in this scene
D.traffic.forEach((t, i) => {
  if (i === 0) return;
  t.x = -290; t.z = -290 + i * 8; t.speed = 0; t.panicT = 0;
});
const rt = D.traffic[0];
rt.x = D.player.x + 2.6; rt.z = D.player.z + 12; rt.heading = 0; rt.speed = 4; rt.panicT = 0;
const roarD0 = Math.hypot(rt.x - D.player.x, rt.z - D.player.z);
const chaosR0 = D.chaos;
D.roar();
check('roar panics the nearby driver', rt.panicT > 0, 'panicT=' + rt.panicT);
check('roar pays CHAOS (+10 per scared driver)', D.chaos - chaosR0 >= 10, 'delta=' + (D.chaos - chaosR0));
frames(36);                        // ~0.6 s of fleeing
const roarD1 = Math.hypot(rt.x - D.player.x, rt.z - D.player.z);
check('the scared driver flees the player', roarD1 > roarD0 + 2.5,
  'dist ' + roarD0.toFixed(1) + ' -> ' + roarD1.toFixed(1));
const chaosR1 = D.chaos;
const panicBefore = rt.panicT;
D.roar();                          // still inside the 1.6 s cooldown
check('roar respects its cooldown', D.chaos === chaosR1 && rt.panicT === panicBefore,
  'chaos ' + chaosR1 + ' -> ' + D.chaos + ', panicT ' + panicBefore.toFixed(2) + ' -> ' + rt.panicT.toFixed(2));


/* ---------- V4 street graph sanity ---------- */
const nodeList = Object.values(D.nodes);
check('every intersection has degree ≥2', nodeList.every(n => n.edges.length >= 2));
check('all four districts have streets',
  ['flats', 'shores', 'downtown', 'cinder'].every(d => nodeList.some(n => n.d === d)));
check('gate tiers are 2,3,4,4', D.gates.map(g => g.tier).sort().join(',') === '2,3,4,4',
  D.gates.map(g => g.tier).join(','));
check('non-gate streets stay inside one district',
  D.edges.filter(e => !e.gate).every(e => D.nodes[e.a].d === D.nodes[e.b].d));
(function () {
  const seen = new Set(); const stack = ['F7'];
  while (stack.length) {
    const id = stack.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    for (const e of D.nodes[id].edges) stack.push(e.a === id ? e.b : e.a);
  }
  check('whole graph is connected (ignoring locks)', seen.size === nodeList.length,
    'reached ' + seen.size + '/' + nodeList.length);
})();
check('districtOf reads the four districts',
  D.districtOf(-150, 120) === 'flats' && D.districtOf(180, 170) === 'shores' &&
  D.districtOf(175, -150) === 'downtown' && D.districtOf(-180, -170) === 'cinder');
check('raised ground: lookout terraces and bridge crown',
  D.groundHeight(-192, -196) > 3 && D.groundHeight(D.gates[0].x, D.gates[0].z) > 0 &&
  D.groundHeight(-96, 176) === 0,
  'lookout=' + D.groundHeight(-192, -196) + ' bridge=' + D.groundHeight(D.gates[0].x, D.gates[0].z));

/* ---------- building collision (angled boxes) ---------- */
(function () {
  const b = D.buildingBoxes.find(x => x.hw > 6 && x.hd > 6);
  D.teleport(b.x, b.z);
  frames(3);
  const dx = D.player.x - b.x, dz = D.player.z - b.z;
  const lx = dx * b.cos - dz * b.sin, lz = dx * b.sin + dz * b.cos;
  check('player is pushed out of an angled building', Math.abs(lx) >= b.hw || Math.abs(lz) >= b.hd,
    'local ' + lx.toFixed(1) + ',' + lz.toFixed(1) + ' half ' + b.hw.toFixed(1) + ',' + b.hd.toFixed(1));
})();

/* ---------- locked gate blocks, open gate passes ---------- */
(function () {
  const gate = D.gates.find(g => g.tier === 2);
  D.teleport(gate.x, gate.z);
  frames(3);
  const blockedDist = Math.hypot(D.player.x - gate.x, D.player.z - gate.z);
  check('locked tier-2 gate barricade blocks the bridge', blockedDist > 1.2,
    'pushed to ' + blockedDist.toFixed(2) + ' from gate center');
})();

/* ---------- human civilians scatter ---------- */
(function () {
  D.teleport(-96, 196);
  const h = D.humans[0];
  h.state = 'walk'; h.x = D.player.x + 5; h.z = D.player.z + 3;
  const d0 = Math.hypot(h.x - D.player.x, h.z - D.player.z);
  const n = D.scatterHumans(D.player.x, D.player.z, 20);
  check('scatterHumans triggers civilian flee', n >= 1 && h.state === 'flee', 'n=' + n + ' state=' + h.state);
  frames(40);
  const d1 = Math.hypot(h.x - D.player.x, h.z - D.player.z);
  check('fleeing civilian actually runs away', d1 > d0 + 2, 'dist ' + d0.toFixed(1) + ' -> ' + d1.toFixed(1));
})();

/* ---------- patrol cop arrests a rogue dino ---------- */
(function () {
  const rogue = D.rogues.find(r => r.homeDistrict === 'flats');
  D.teleport(rogue.x + 26, rogue.z + 10);
  D.forceRogueTrouble(rogue);
  check('rogue dino starts a rampage', rogue.state === 'rampage', 'state=' + rogue.state);
  const cop = D.footCops.find(c => c.homeDistrict === 'flats');
  cop.state = 'patrol'; cop.target = null;
  cop.x = rogue.x + 7; cop.z = rogue.z + 3;
  let sawCuffed = false;
  for (let i = 0; i < 420 && !sawCuffed; i++) {
    frames(1);
    if (rogue.state === 'arrested' || rogue.state === 'gone') sawCuffed = true;
  }
  check('patrol cop cuffs the rogue dino', sawCuffed, 'rogue=' + rogue.state + ' cop=' + cop.state);
  check('cuffs are shown on the arrested rogue', rogue.cuffs.visible === true || rogue.state === 'gone');
})();

/* ---------- foot-cop aggro threshold vs player CHAOS ---------- */
(function () {
  D.footCops.forEach(c => { if (c.state === 'pursuePlayer') c.state = 'patrol'; });
  D.teleport(-96, 196);
  const cop = D.footCops.find(c => c.homeDistrict === 'flats');
  cop.state = 'patrol'; cop.target = null;
  cop.x = D.player.x + 20; cop.z = D.player.z;
  check('below the CHAOS line, patrol ignores the player',
    D.chaos < 250 && D.footCopAggroOnPlayer(cop) === false, 'chaos=' + D.chaos);
  frames(12);
  check('patrol keeps patrolling below the line', cop.state !== 'pursuePlayer', 'state=' + cop.state);
  cop.x = D.player.x + 20; cop.z = D.player.z;   // patrol snaps to its route; re-place
  D.addChaos(300, 'TEST');
  check('past 250 CHAOS the aggro check flips', D.footCopAggroOnPlayer(cop) === true, 'chaos=' + D.chaos);
  frames(20);
  check('foot cop pursues the player past the threshold', cop.state === 'pursuePlayer', 'state=' + cop.state);
  D.footCops.forEach(c => { if (c.state === 'pursuePlayer') { c.state = 'patrol'; c.grabT = 0; } });
  D.teleport(-96, 196);
})();

/* ---------- tier unlocks: CHAOS path, delivery path, persistence ---------- */
check('crossing 300 CHAOS opened tier 2 (Saltmarsh Shores)',
  D.tier >= 2 && D.gates.find(g => g.tier === 2).locked === false, 'tier=' + D.tier);
(function () {
  const gate = D.gates.find(g => g.tier === 2);
  D.teleport(gate.x, gate.z);
  frames(3);
  check('opened gate lets the player stand on the bridge',
    Math.hypot(D.player.x - gate.x, D.player.z - gate.z) < 1.2);
  D.teleport(-96, 196);
})();
D.setDeliveriesDone(5);
D.checkTierUnlocks();
check('5 deliveries opened tier 3 (Glassjaw Downtown)',
  D.tier >= 3 && D.gates.find(g => g.tier === 3).locked === false, 'tier=' + D.tier);
D.setDeliveriesDone(9);
D.checkTierUnlocks();
check('9 deliveries opened tier 4 (Cinder Heights), all gates open',
  D.tier === 4 && D.gates.every(g => !g.locked), 'tier=' + D.tier);
(function () {
  const saved = JSON.parse(sandbox.localStorage.getItem('sensicode99_game_stats') || '{}');
  check('tier persists in saved stats', saved['dyno-theft-auto'] && saved['dyno-theft-auto'].dynoTier === 4,
    JSON.stringify(saved['dyno-theft-auto'] || {}).slice(0, 120));
})();

/* ---------- soak ---------- */
frames(240);
check('600+ frames executed', framesRun >= 600, 'frames=' + framesRun);
check('zero runtime errors across the whole run', errors.length === 0, errors.slice(0, 3).join(' | '));

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
