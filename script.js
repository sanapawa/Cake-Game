/* ═══════════════════════════════════════════════════════════
   COMFY CAKES — script.js
   Full game logic: data, state, render, timer, interactions
═══════════════════════════════════════════════════════════ */

/* ─────────────────────────────────────────────────────────
   GAME DATA
───────────────────────────────────────────────────────── */
const DATA = {
  bases: [
    { id: 'vanilla',    label: 'Vanilla',   color: '#fef3c7', border: '#fcd34d', emoji: '🍦' },
    { id: 'chocolate',  label: 'Choco',     color: '#4a2505', border: '#92400e', emoji: '🍫' },
    { id: 'strawberry', label: 'Berry',     color: '#fce7f3', border: '#f9a8d4', emoji: '🍓' },
    { id: 'lemon',      label: 'Lemon',     color: '#fefce8', border: '#fde047', emoji: '🍋' },
    { id: 'carrot',     label: 'Carrot',    color: '#fff7ed', border: '#fb923c', emoji: '🥕' },
    { id: 'blueberry',  label: 'Blueberry', color: '#ede9fe', border: '#a78bfa', emoji: '🫐' },
  ],
  layers: [
    { id: 'sponge',  label: 'Sponge',  color: '#fef3c7', border: '#fbbf24', emoji: '🟨' },
    { id: 'cream',   label: 'Cream',   color: '#ffffff', border: '#e5e7eb', emoji: '🤍' },
    { id: 'jelly',   label: 'Jelly',   color: '#fce7f3', border: '#f472b6', emoji: '🩷' },
    { id: 'choco',   label: 'Choco',   color: '#3b1600', border: '#92400e', emoji: '🍫' },
    { id: 'custard', label: 'Custard', color: '#fef9c3', border: '#fde047', emoji: '💛' },
  ],
  frostings: [
    { id: 'white',  label: 'White',  color: '#ffffff', border: '#d1d5db' },
    { id: 'pink',   label: 'Pink',   color: '#f9a8d4', border: '#ec4899' },
    { id: 'blue',   label: 'Blue',   color: '#93c5fd', border: '#3b82f6' },
    { id: 'green',  label: 'Green',  color: '#86efac', border: '#22c55e' },
    { id: 'yellow', label: 'Yellow', color: '#fde047', border: '#eab308' },
    { id: 'purple', label: 'Purple', color: '#d8b4fe', border: '#9333ea' },
    { id: 'orange', label: 'Orange', color: '#fdba74', border: '#f97316' },
    { id: 'choco',  label: 'Choco',  color: '#713f12', border: '#92400e' },
  ],
  decorations: [
    { id: 'sprinkles', label: 'Sprinkles', emoji: '🎊' },
    { id: 'cherry',    label: 'Cherry',    emoji: '🍒' },
    { id: 'stars',     label: 'Stars',     emoji: '⭐' },
    { id: 'hearts',    label: 'Hearts',    emoji: '💖' },
    { id: 'flowers',   label: 'Flowers',   emoji: '🌸' },
    { id: 'rainbow',   label: 'Rainbow',   emoji: '🌈' },
    { id: 'gem',       label: 'Gems',      emoji: '💎' },
    { id: 'candy',     label: 'Candy',     emoji: '🍬' },
  ],
  candles: [
    { id: '1', label: '1', count: 1, color: '#f97316' },
    { id: '2', label: '2', count: 2, color: '#ec4899' },
    { id: '3', label: '3', count: 3, color: '#8b5cf6' },
    { id: '4', label: '4', count: 4, color: '#06b6d4' },
    { id: '5', label: '5', count: 5, color: '#22c55e' },
  ],
};

// Which steps exist and their display names
const STEP_ORDER = ['bases', 'layers', 'frostings', 'decorations', 'candles'];
const STEP_LABEL = {
  bases: 'Base', layers: 'Layer',
  frostings: 'Frost', decorations: 'Deco', candles: 'Candles',
};

// Left panel owns these tabs; right panel owns the rest
const LEFT_TABS  = ['bases', 'frostings', 'candles'];
const RIGHT_TABS = ['layers', 'decorations'];

/* ─────────────────────────────────────────────────────────
   GAME STATE
───────────────────────────────────────────────────────── */
let S = {
  order:      null,                 // the target recipe for this round
  built:      {                     // what the player has placed so far
    base: null, layers: [],
    frosting: null, decoration: null, candles: null,
  },
  score:      0,
  level:      1,
  streak:     0,
  activeTab:  'bases',              // currently visible ingredient tab
  numLayers:  1,                    // how many layers this round requires
  timerSecs:  40,
  timerMax:   40,
  timerIv:    null,
  alive:      false,                // false while result popup is open
};

/* ─────────────────────────────────────────────────────────
   LAYOUT SIZING  — keeps the game in a 16:9 box
───────────────────────────────────────────────────────── */
function sizeRoot() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const RATIO = 16 / 9;
  let w, h;
  if (vw / vh >= RATIO) { h = vh; w = h * RATIO; }
  else                  { w = vw; h = w / RATIO; }

  const root = document.getElementById('root');
  root.style.width  = w + 'px';
  root.style.height = h + 'px';
  root.style.left   = ((vw - w) / 2) + 'px';
  root.style.top    = ((vh - h) / 2) + 'px';

  // Scale panel width relative to total game width
  const pw = Math.round(w * 0.21);
  document.getElementById('layout').style.setProperty('--panel-w', pw + 'px');
}

function checkOrientation() {
  const prompt = document.getElementById('rotate-prompt');
  // Show rotate nudge only when clearly portrait
  prompt.style.display = (window.innerHeight > window.innerWidth * 1.1) ? 'flex' : 'none';
  sizeRoot();
}

window.addEventListener('resize', checkOrientation);
window.addEventListener('orientationchange', () => setTimeout(checkOrientation, 120));

/* ─────────────────────────────────────────────────────────
   INIT
───────────────────────────────────────────────────────── */
function init() {
  checkOrientation();
  buildConveyorRollers();
  newRound();
}

function buildConveyorRollers() {
  const conv = document.getElementById('conveyor');
  [8, 22, 38, 54, 70, 86].forEach(pct => {
    const r = document.createElement('div');
    r.className = 'roller';
    r.style.left = pct + '%';
    conv.appendChild(r);
  });
}

/* ─────────────────────────────────────────────────────────
   NEW ROUND
───────────────────────────────────────────────────────── */
function newRound() {
  clearInterval(S.timerIv);
  S.alive      = true;
  S.numLayers  = Math.min(1 + Math.floor(S.level / 2), 3);
  S.order      = generateOrder();
  S.built      = { base: null, layers: [], frosting: null, decoration: null, candles: null };
  S.activeTab  = 'bases';

  updateBadges();
  renderOrderStrip();
  buildPanels();
  renderCake();
  startTimer();
  purbleIdle();

  const greetings = [
    'What will we bake? 🎂',
    'Follow the order! 📋',
    'Make it perfect! ✨',
    "Let's go! 🍰",
  ];
  showBubble(greetings[0 | Math.random() * greetings.length], 2400);
}

function generateOrder() {
  const rnd = arr => arr[0 | Math.random() * arr.length];
  return {
    base:       rnd(DATA.bases).id,
    layers:     Array.from({ length: S.numLayers }, () => rnd(DATA.layers).id),
    frosting:   rnd(DATA.frostings).id,
    decoration: rnd(DATA.decorations).id,
    candles:    rnd(DATA.candles).id,
  };
}

/* ─────────────────────────────────────────────────────────
   SIDE PANELS — tab strips + ingredient buttons
───────────────────────────────────────────────────────── */
function buildPanels() {
  renderTabStrip('left-tabs',  LEFT_TABS);
  renderTabStrip('right-tabs', RIGHT_TABS);
  renderActiveTabBtns();
}

function renderTabStrip(containerId, tabs) {
  const el = document.getElementById(containerId);
  el.innerHTML = '';
  tabs.forEach(tab => {
    const d = document.createElement('div');
    const done = isStepDone(tab);
    d.className = 'tab-pill'
      + (tab === S.activeTab  ? ' active'   : '')
      + (done && tab !== S.activeTab ? ' done-tab' : '');
    d.textContent = (done ? '✓ ' : '') + STEP_LABEL[tab];
    d.onclick = () => { S.activeTab = tab; buildPanels(); };
    el.appendChild(d);
  });
}

function renderActiveTabBtns() {
  // Clear both panels' button zones
  document.getElementById('left-btns').innerHTML  = '';
  document.getElementById('right-btns').innerHTML = '';

  const inLeft   = LEFT_TABS.includes(S.activeTab);
  const targetId = inLeft ? 'left-btns' : 'right-btns';
  const container = document.getElementById(targetId);

  container.style.cssText = 'display:flex;flex-direction:column;gap:5px;width:100%;align-items:center;';

  DATA[S.activeTab].forEach(item => {
    container.appendChild(buildIngredientBtn(item, S.activeTab));
  });
}

function buildIngredientBtn(item, step) {
  const btn = document.createElement('button');
  btn.className = 'sp-btn';
  btn.dataset.id   = item.id;
  btn.dataset.step = step;

  // Gradient background from item colour
  const bg    = item.color  || '#7c3aed';
  const bgLt  = lighten(bg, 18);
  const bgDk  = darken(bg, 14);
  btn.style.background  = `linear-gradient(155deg, ${bgLt} 0%, ${bg} 55%, ${bgDk} 100%)`;
  btn.style.borderColor = item.border || 'rgba(255,255,255,0.3)';

  // Inner content varies by step type
  let inner = '';
  if (step === 'frostings') {
    inner = `<div class="sp-swatch" style="background:${item.color};border-color:${item.border};"></div>`;
  } else if (step === 'candles') {
    const pips = Array.from({ length: Math.min(item.count, 5) }, () =>
      `<div class="sp-candle-pip" style="background:${item.color};"></div>`
    ).join('');
    inner = `<div class="sp-candles">${pips}</div>`;
  } else {
    inner = `<span class="sp-emoji">${item.emoji}</span>`;
  }
  inner += `<span class="sp-label">${item.label}</span>`;
  btn.innerHTML = inner;

  // Grey-out if already used this round
  if (isItemUsed(step)) btn.classList.add('used');

  btn.onclick = () => handlePick(step, item.id, btn);
  return btn;
}

function isItemUsed(step) {
  if (step === 'bases')       return !!S.built.base;
  if (step === 'layers')      return S.built.layers.length >= S.numLayers;
  if (step === 'frostings')   return !!S.built.frosting;
  if (step === 'decorations') return !!S.built.decoration;
  if (step === 'candles')     return !!S.built.candles;
  return false;
}

/* ─────────────────────────────────────────────────────────
   PICK HANDLER
───────────────────────────────────────────────────────── */
function handlePick(step, id, btn) {
  if (!S.alive) return;

  // Enforce step order — must match the current expected step
  const expected = currentStep();
  if (step !== expected) {
    animateBtn(btn, 'shake-anim');
    purbleWrong();
    const msgs = ['Not yet! 😅', 'Follow the order!', 'Wrong step!'];
    showBubble(msgs[0 | Math.random() * msgs.length], 1400);
    return;
  }

  // Apply the pick and check correctness
  const correct = applyPick(step, id);

  animateBtn(btn, 'squash');
  renderCake();
  renderOrderStrip();
  buildPanels();

  if (correct) {
    purbleHappy();
    const praise = ['Nice! ✨', 'Looking good! 😍', 'Keep it up! 🌟', 'Perfect! 🎉'];
    showBubble(praise[0 | Math.random() * praise.length], 1200);
    spawnFloatText('+✓', '#4ade80');
  } else {
    purbleWrong();
    const oops = ['Oops! 😬', 'Check the order!', 'Wrong choice!'];
    showBubble(oops[0 | Math.random() * oops.length], 1400);
  }

  // Auto-deliver once the cake is fully built
  if (currentStep() === 'done') {
    setTimeout(deliverCake, 500);
  }
}

function applyPick(step, id) {
  if (step === 'bases')       { const ok = id === S.order.base;      S.built.base = id; return ok; }
  if (step === 'layers')      { const i = S.built.layers.length; const ok = id === S.order.layers[i]; S.built.layers.push(id); return ok; }
  if (step === 'frostings')   { const ok = id === S.order.frosting;  S.built.frosting = id;   return ok; }
  if (step === 'decorations') { const ok = id === S.order.decoration;S.built.decoration = id; return ok; }
  if (step === 'candles')     { const ok = id === S.order.candles;   S.built.candles = id;    return ok; }
  return false;
}

/* Returns which step the player should be on right now */
function currentStep() {
  if (!S.built.base)                             return 'bases';
  if (S.built.layers.length < S.numLayers)       return 'layers';
  if (!S.built.frosting)                         return 'frostings';
  if (!S.built.decoration)                       return 'decorations';
  if (!S.built.candles)                          return 'candles';
  return 'done';
}

function isStepDone(step) {
  if (step === 'bases')       return !!S.built.base;
  if (step === 'layers')      return S.built.layers.length >= S.numLayers;
  if (step === 'frostings')   return !!S.built.frosting;
  if (step === 'decorations') return !!S.built.decoration;
  if (step === 'candles')     return !!S.built.candles;
  return false;
}

/* ─────────────────────────────────────────────────────────
   DELIVER
───────────────────────────────────────────────────────── */
function deliverCake() {
  if (!S.alive) return;
  clearInterval(S.timerIv);
  S.alive = false;

  // Count correct ingredients
  let correct = 0, total = 0;
  total++; if (S.built.base === S.order.base) correct++;
  total += S.numLayers;
  S.built.layers.forEach((l, i) => { if (l === S.order.layers[i]) correct++; });
  total++; if (S.built.frosting   === S.order.frosting)   correct++;
  total++; if (S.built.decoration === S.order.decoration) correct++;
  total++; if (S.built.candles    === S.order.candles)    correct++;

  const perfect  = correct === total;
  const pct      = correct / total;
  const timeBonus = Math.floor(S.timerSecs / 5);
  const pts      = perfect ? 20 + timeBonus + S.streak * 4 : Math.floor(pct * 12);

  if (perfect) S.streak++; else S.streak = 0;
  S.score += pts;
  S.level++;

  setTimeout(() => showResult(perfect, pts, pct), 300);
}

/* ─────────────────────────────────────────────────────────
   TIMER
───────────────────────────────────────────────────────── */
function startTimer() {
  clearInterval(S.timerIv);
  S.timerMax  = Math.max(22, 44 - (S.level - 1) * 2);
  S.timerSecs = S.timerMax;
  tickTimer();
  S.timerIv = setInterval(tickTimer, 1000);
}

function tickTimer() {
  if (!S.alive) return;
  const pct  = S.timerSecs / S.timerMax * 100;
  const fill = document.getElementById('timer-fill');
  fill.style.width = pct + '%';
  fill.classList.remove('warn', 'danger');
  if      (pct <= 20) fill.classList.add('danger');
  else if (pct <= 45) fill.classList.add('warn');
  document.getElementById('timer-num').textContent = S.timerSecs + 's';
  if (S.timerSecs <= 0) { clearInterval(S.timerIv); timeUp(); return; }
  S.timerSecs--;
}

function timeUp() {
  S.alive  = false;
  S.streak = 0;
  purbleSad();
  showBubble('⏰ Too slow!', 2000);
  showResult(false, 0, 0, true);
}

/* ─────────────────────────────────────────────────────────
   RESULT POPUP
───────────────────────────────────────────────────────── */
function showResult(perfect, pts, pct, timeout = false) {
  // Emoji
  document.getElementById('re').textContent =
    timeout ? '⏰' : perfect ? '🎉' : pct >= 0.75 ? '😊' : pct >= 0.5 ? '😐' : '😢';

  // Title
  const rt = document.getElementById('rt');
  rt.textContent =
    timeout ? 'Time Up!' : perfect ? 'PERFECT!' :
    pct >= 0.75 ? 'Almost!'  : pct >= 0.5 ? 'Not Bad!' : 'Try Again!';
  rt.className = 'rt ' + ((!timeout && (perfect || pct >= 0.5)) ? 'w' : 'l');

  // Stars
  document.getElementById('rstar').textContent =
    perfect ? '⭐⭐⭐' : pct >= 0.75 ? '⭐⭐' : pct >= 0.5 ? '⭐' : '';

  // Message
  const msgs = perfect
    ? ['The customer LOVES it! 🥰', 'Purble is thrilled! 🎂', 'Outstanding work! 🏆']
    : timeout
    ? ['You ran out of time! ⏰', 'Be faster next time!']
    : pct >= 0.75 ? ['One thing was off…', 'Almost perfect!']
    : ['Check the order carefully 👀', 'Study the recipe! 📋'];
  document.getElementById('rmsg').textContent = msgs[0 | Math.random() * msgs.length];

  // Stats
  document.getElementById('rpts').textContent    = '+' + pts;
  document.getElementById('rtotal').textContent  = S.score;
  document.getElementById('rstreak').textContent = S.streak + '🔥';

  if (perfect) { spawnConfetti(); purbleHappy(); }
  else purbleSad();

  document.getElementById('result-overlay').classList.add('show');
}

/* Called by the "Next Order" button */
function nextRound() {
  document.getElementById('result-overlay').classList.remove('show');
  updateBadges();
  newRound();
}

/* ─────────────────────────────────────────────────────────
   RENDER CAKE
───────────────────────────────────────────────────────── */
function renderCake() {
  const stack = document.getElementById('cake-stack');
  stack.innerHTML = '';

  // Collect all layer data (base first, then extra layers)
  const allLayers = [];
  if (S.built.base) {
    const bd = DATA.bases.find(b => b.id === S.built.base);
    allLayers.push({ color: bd.color, border: bd.border });
  }
  S.built.layers.forEach(lid => {
    const ld = DATA.layers.find(l => l.id === lid);
    allLayers.push({ color: ld.color, border: ld.border });
  });

  // Candle row sits above the cake
  if (S.built.candles) {
    const cd  = DATA.candles.find(c => c.id === S.built.candles);
    const row = document.createElement('div');
    row.className = 'candle-row';
    for (let i = 0; i < cd.count; i++) {
      const ci = document.createElement('div');
      ci.className = 'cndl';
      ci.innerHTML =
        `<div class="cndl-flame">🔥</div>` +
        `<div class="cndl-body" style="background:linear-gradient(180deg,${lighten(cd.color,20)},${cd.color});border-color:${darken(cd.color,15)};"></div>`;
      row.appendChild(ci);
    }
    stack.appendChild(row);
  }

  // Render each layer div (stacked bottom-up via flex-direction:column-reverse)
  const total = allLayers.length;
  allLayers.forEach((layer, i) => {
    const sIdx = Math.min(i, 3);
    const div  = document.createElement('div');
    div.className = `clayer cl${sIdx}`;
    div.style.background =
      `linear-gradient(180deg, ${lighten(layer.color,22)} 0%, ${layer.color} 55%, ${darken(layer.color,10)} 100%)`;
    div.style.borderColor = layer.border;

    const isTop = (i === total - 1);

    // Frosting on the topmost layer
    if (isTop && S.built.frosting) {
      const fd = DATA.frostings.find(f => f.id === S.built.frosting);
      div.style.borderTop = `5px solid ${fd.color}`;
      const cap = document.createElement('div');
      cap.className  = 'frost-cap';
      cap.style.background = `linear-gradient(180deg, ${fd.color}, ${fd.color}99)`;
      // Drip bumps
      [12, 30, 50, 68].forEach(pos => {
        const bump = document.createElement('div');
        bump.className  = 'frost-drip';
        bump.style.left = pos + '%';
        bump.style.background = fd.color;
        cap.appendChild(bump);
      });
      div.appendChild(cap);
    }

    // Decoration on the topmost layer
    if (isTop && S.built.decoration) {
      const dd   = DATA.decorations.find(d => d.id === S.built.decoration);
      const deco = document.createElement('div');
      deco.className   = 'cake-deco';
      deco.textContent = dd.emoji.repeat(3);
      div.appendChild(deco);
    }

    stack.appendChild(div);
  });
}

/* ─────────────────────────────────────────────────────────
   ORDER STRIP
───────────────────────────────────────────────────────── */
function renderOrderStrip() {
  const strip = document.getElementById('order-strip');
  strip.innerHTML = '<div class="os-lbl">📋 Order:</div>';

  const cur = currentStep();

  // Base chip
  const bd = DATA.bases.find(b => b.id === S.order.base);
  strip.appendChild(makeOrderChip(
    !!S.built.base, cur === 'bases',
    `<span class="ost-icon">${bd.emoji}</span><div class="ost-swatch" style="background:${bd.color};border-color:${bd.border};"></div>`,
    bd.label
  ));

  // Layer chips (one per required layer)
  S.order.layers.forEach((lid, i) => {
    const ld     = DATA.layers.find(l => l.id === lid);
    const done   = S.built.layers.length > i;
    const active = cur === 'layers' && S.built.layers.length === i;
    strip.appendChild(makeOrderChip(
      done, active,
      `<div class="ost-swatch" style="background:${ld.color};border-color:${ld.border};"></div>`,
      ld.label
    ));
  });

  // Frosting chip
  const fd = DATA.frostings.find(f => f.id === S.order.frosting);
  strip.appendChild(makeOrderChip(
    !!S.built.frosting, cur === 'frostings',
    `<div class="ost-swatch" style="background:${fd.color};border-color:${fd.border};width:22px;height:13px;"></div>`,
    fd.label
  ));

  // Decoration chip
  const dd = DATA.decorations.find(d => d.id === S.order.decoration);
  strip.appendChild(makeOrderChip(
    !!S.built.decoration, cur === 'decorations',
    `<span class="ost-icon">${dd.emoji}</span>`,
    dd.label
  ));

  // Candles chip
  const cd = DATA.candles.find(c => c.id === S.order.candles);
  strip.appendChild(makeOrderChip(
    !!S.built.candles, cur === 'candles',
    `<span class="ost-icon">🕯️</span>`,
    cd.label + '🕯️'
  ));

  // Scroll the active chip into view
  setTimeout(() => {
    const active = strip.querySelector('.active');
    if (active) active.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, 80);
}

function makeOrderChip(done, active, iconHTML, label) {
  const d = document.createElement('div');
  d.className = 'ost' + (done ? ' done' : active ? ' active' : '');
  d.innerHTML = iconHTML + `<span class="ost-name">${label}</span>`;
  return d;
}

/* ─────────────────────────────────────────────────────────
   BADGES
───────────────────────────────────────────────────────── */
function updateBadges() {
  document.getElementById('b-score').textContent  = S.score + ' pts';
  document.getElementById('b-streak').textContent = '🔥' + S.streak;
  document.getElementById('b-level').textContent  = 'Lv ' + S.level;
}

/* ─────────────────────────────────────────────────────────
   PURBLE CHARACTER REACTIONS
───────────────────────────────────────────────────────── */
let purbleTm = null;

function purbleAnim(cls) {
  const p = document.getElementById('purble');
  p.classList.remove('happy', 'sad', 'wrong');
  void p.offsetWidth; // force reflow so animation restarts
  p.classList.add(cls);
  clearTimeout(purbleTm);
  purbleTm = setTimeout(purbleIdle, 700);
}

function purbleHappy() { purbleAnim('happy'); setMouth('happy'); setEyes('happy'); }
function purbleSad()   { purbleAnim('sad');   setMouth('sad');   setEyes('normal'); }
function purbleWrong() { purbleAnim('wrong'); setMouth('sad');   setEyes('normal'); }

function purbleIdle() {
  const p = document.getElementById('purble');
  p.classList.remove('happy', 'sad', 'wrong');
  setMouth('neutral');
  setEyes('normal');
}

function setMouth(state) {
  const m = document.getElementById('purble-mouth');
  if (!m) return;
  if      (state === 'happy')   m.setAttribute('d', 'M20 32 Q28 39 36 32');
  else if (state === 'sad')     m.setAttribute('d', 'M20 37 Q28 31 36 37');
  else                          m.setAttribute('d', 'M21 34 Q28 37 35 34');
}

function setEyes(state) {
  const el = document.getElementById('purble-eye-l');
  const er = document.getElementById('purble-eye-r');
  if (!el || !er) return;
  if (state === 'happy') {
    el.setAttribute('d', 'M18 22 Q21 19 24 22');
    er.setAttribute('d', 'M32 22 Q35 19 38 22');
  } else {
    el.setAttribute('d', '');
    er.setAttribute('d', '');
  }
}

/* ─────────────────────────────────────────────────────────
   SPEECH BUBBLE
───────────────────────────────────────────────────────── */
let bubbleTm = null;

function showBubble(text, duration = 1800) {
  const b = document.getElementById('bubble');
  b.textContent = text;
  b.classList.add('show');
  clearTimeout(bubbleTm);
  bubbleTm = setTimeout(() => b.classList.remove('show'), duration);
}

/* ─────────────────────────────────────────────────────────
   CONFETTI
───────────────────────────────────────────────────────── */
function spawnConfetti() {
  const cols = ['#f472b6','#a78bfa','#fbbf24','#4ade80','#60a5fa','#f97316','#fff','#e879f9'];
  for (let i = 0; i < 65; i++) {
    const el  = document.createElement('div');
    el.className = 'cnf';
    const sz  = 7 + Math.random() * 9;
    el.style.cssText =
      `left:${Math.random()*100}vw;` +
      `width:${sz}px;height:${sz}px;` +
      `background:${cols[0|Math.random()*cols.length]};` +
      `border-radius:${Math.random()>.5?'50%':'2px'};` +
      `--dur:${1.8+Math.random()*1.3}s;` +
      `--del:${Math.random()*.9}s;` +
      `--spin:${360 + (0|Math.random()*600)};`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }
}

/* ─────────────────────────────────────────────────────────
   FLOATING +✓ TEXT
───────────────────────────────────────────────────────── */
function spawnFloatText(text, color) {
  const kitchen = document.getElementById('kitchen');
  const el = document.createElement('div');
  el.className    = 'flt';
  el.textContent  = text;
  el.style.color  = color;
  el.style.left   = (25 + Math.random() * 50) + '%';
  el.style.bottom = '70px';
  kitchen.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

/* ─────────────────────────────────────────────────────────
   BUTTON ANIMATION HELPER
───────────────────────────────────────────────────────── */
function animateBtn(btn, cls) {
  btn.classList.remove(cls);
  void btn.offsetWidth;
  btn.classList.add(cls);
  setTimeout(() => btn.classList.remove(cls), 420);
}

/* ─────────────────────────────────────────────────────────
   COLOUR HELPERS (lighten / darken hex colours)
───────────────────────────────────────────────────────── */
function hexToRgb(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  const n = parseInt(hex, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(r, g, b) {
  return '#' + [r, g, b]
    .map(v => Math.min(255, Math.max(0, Math.round(v))).toString(16).padStart(2, '0'))
    .join('');
}
function lighten(hex, pct) {
  try {
    const [r, g, b] = hexToRgb(hex), f = pct / 100;
    return rgbToHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f);
  } catch { return hex; }
}
function darken(hex, pct) {
  try {
    const [r, g, b] = hexToRgb(hex), f = 1 - pct / 100;
    return rgbToHex(r * f, g * f, b * f);
  } catch { return hex; }
}

/* ─────────────────────────────────────────────────────────
   BOOT
───────────────────────────────────────────────────────── */
window.addEventListener('DOMContentLoaded', init);
