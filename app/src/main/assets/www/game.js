(() => {
  'use strict';

  // ---------------------------------------------------------------- elements
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const goalEl = document.getElementById('goal');
  const homeEl = document.getElementById('home');
  const settingsEl = document.getElementById('settings');
  const demoRuleEl = document.getElementById('demoRule');
  const optsBtn = document.getElementById('optsBtn');
  const backBtn = document.getElementById('backBtn');
  const howtoEl = document.getElementById('howto');
  const howtoBtn = document.getElementById('howtoBtn');
  const howtoBack = document.getElementById('howtoBack');
  const menuBtn = document.getElementById('menuBtn');
  const phaseListEl = document.getElementById('phaseList');
  const heartsEl = document.getElementById('hearts');
  const ruleNameEl = document.getElementById('ruleName');
  const ruleHintEl = document.getElementById('ruleHint');
  const ruleBarEl = document.getElementById('ruleBar');
  const bannerEl = document.getElementById('banner');
  const overlay = document.getElementById('overlay');
  const oTitle = document.getElementById('oTitle');
  const oSub = document.getElementById('oSub');
  const oStats = document.getElementById('oStats');
  const oKeys = document.getElementById('oKeys');
  const startBtn = document.getElementById('startBtn');
  const nextRuleEl = document.getElementById('nextRule');
  const coachEl = document.getElementById('coach');
  const endlessBtn = document.getElementById('endlessBtn');
  const dailyBtn = document.getElementById('dailyBtn');
  const shipsBtn = document.getElementById('shipsBtn');
  const shipsEl = document.getElementById('ships');

  // ---------------------------------------------------------------- helpers
  const TAU = Math.PI * 2;
  // rng is Math.random, or a seeded generator in the daily challenge (same run for everyone that day)
  let rng = Math.random;
  const rand = (a, b) => a + rng() * (b - a);
  function seeded(seed) {
    let t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function fmtTime(sec) {
    const s = Math.floor(sec);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);

  const RULE_TIME = 18;
  // a phase always lasts long enough for one rule change
  const MIN_PHASE_TIME = RULE_TIME + 1;

  const SENS = {
    baixa: { range: 82, speed: 0.92 },
    media: { range: 57, speed: 1 },
    alta: { range: 38, speed: 1.12 }
  };

  const config = { control: 'stick', sens: 'media', vib: true, ship: 'ring', trail: 'rule' };

  try {
    const raw = localStorage.getItem('regras.config');
    if (raw) Object.assign(config, JSON.parse(raw));
  } catch (err) { /* ignore */ }
  if (config.control !== 'stick' && config.control !== 'follow') config.control = 'stick';
  if (!SENS[config.sens]) config.sens = 'media';

  function saveConfig() {
    try { localStorage.setItem('regras.config', JSON.stringify(config)); } catch (err) { /* ignore */ }
  }

  const PHASES = [
    { name: T('PRIMEIROS PASSOS'), goal: 'orbs', target: 10, enemies: 1, rules: ['cole', 'inverso'] },
    { name: T('SOBREVIVA'), goal: 'time', target: 26, enemies: 2, rules: ['cole', 'gravidade', 'inverso'] },
    { name: T('COLETA RÁPIDA'), goal: 'orbs', target: 12, enemies: 2, rules: ['cole', 'rapido', 'escuro'] },
    { name: T('ARENA ESCURA'), goal: 'time', target: 30, enemies: 3, rules: ['rapido', 'escuro', 'gravidade', 'napare'] },
    { name: T('PROVA FINAL'), goal: 'orbs', target: 16, enemies: 4, rules: ['cole', 'inverso', 'escuro', 'gravidade', 'rapido', 'napare'] }
  ];

  const RULES = [
    { id: 'cole', name: T('COLETE'), hint: T('Pegue os orbes. Desvie dos losangos.'), color: '#6ff2d6', mult: 1 },
    { id: 'inverso', name: T('INVERSO'), hint: T('Os controles estão trocados.'), color: '#ff8ad8', mult: 1 },
    { id: 'escuro', name: T('ESCURO'), hint: T('Só existe luz perto de você.'), color: '#a99bff', mult: 1 },
    { id: 'gravidade', name: T('GRAVIDADE'), hint: T('Sem atrito: a nave desliza sem parar.'), color: '#ffcf70', mult: 1 },
    { id: 'rapido', name: T('RÁPIDO'), hint: T('Tudo acelera. Pontos em dobro.'), color: '#ff8f6b', mult: 2 },
    { id: 'napare', name: T('NÃO PARE'), hint: T('Parado por 1,5 s custa uma vida.'), color: '#9dff8a', mult: 1 }
  ];

  let W = 0;
  let H = 0;
  let DPR = 1;
  let dust = [];
  let bgGrad = null;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    bgGrad = null;

    const n = Math.round((W * H) / 16000);
    dust = Array.from({ length: n }, () => ({
      x: rand(0, W),
      y: rand(0, H),
      r: rand(0.4, 1.4),
      p: rand(0, TAU)
    }));
  }
  window.addEventListener('resize', resize);

  // ---------------------------------------------------------------- audio
  let ac = null;
  let muted = false;

  try {
    muted = localStorage.getItem('regras.muted') === '1';
  } catch (err) {
    muted = false;
  }

  function ensureAudio() {
    if (!ac) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) ac = new Ctx();
    }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  }

  function tone(f1, f2, dur, type, gain) {
    if (muted) return;
    const a = ensureAudio();
    if (!a) return;
    const t = a.currentTime;
    const osc = a.createOscillator();
    const amp = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(a.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  const sfx = {
    pick: () => tone(760, 1180, 0.09, 'sine', 0.05),
    hurt: () => tone(200, 45, 0.42, 'sawtooth', 0.09),
    rule: () => {
      tone(420, 560, 0.16, 'triangle', 0.06);
      setTimeout(() => tone(620, 900, 0.22, 'triangle', 0.05), 130);
    },
    over: () => {
      tone(300, 120, 0.6, 'triangle', 0.08);
      setTimeout(() => tone(180, 60, 0.8, 'sine', 0.07), 220);
    },
    clear: () => {
      tone(520, 780, 0.16, 'triangle', 0.06);
      setTimeout(() => tone(780, 1040, 0.22, 'triangle', 0.05), 140);
    },
    win: () => {
      tone(520, 780, 0.18, 'triangle', 0.07);
      setTimeout(() => tone(660, 990, 0.2, 'triangle', 0.06), 150);
      setTimeout(() => tone(880, 1320, 0.4, 'triangle', 0.06), 330);
    }
  };

  // ---------------------------------------------------------------- state
  const state = {
    mode: 'title',      // title | playing | paused | phaseclear | over | win
    score: 0,
    best: 0,
    hearts: 3,
    rule: 0,
    ruleLeft: RULE_TIME,
    invuln: 0,
    shake: 0,
    still: 0,
    time: 0,
    rulesSurvived: 0,
    phase: 0,
    phaseT: 0,
    elapsed: 0,
    progress: 0,
    pool: [0],
    pendingClear: false,
    clearIn: 0,
    lastGoal: '',
    run: 'campaign',     // campaign | endless | daily
    ruleDur: RULE_TIME,
    warned: false,
    next: -1,
    tut: 0,
    tutT: 0,
    tutMove: 0
  };

  try {
    state.best = Number(localStorage.getItem('regras.best') || 0) || 0;
  } catch (err) {
    state.best = 0;
  }

  const player = { x: 0, y: 0, vx: 0, vy: 0, r: 12, trail: [] };
  let orbs = [];
  let enemies = [];
  let bits = [];

  const pointer = {
    active: false,
    x: 0,
    y: 0,
    type: 'mouse',
    mode: 'follow',   // follow = mouse, stick = touch joystick
    ox: 0,
    oy: 0,
    dx: 0,
    dy: 0
  };
  const keys = new Set();

  function accent(color) {
    document.documentElement.style.setProperty('--accent', color);
  }

  function currentRule() {
    return RULES[state.rule];
  }

  // ---------------------------------------------------------------- setup
  function placeOrb(o) {
    let x, y, tone = 0;
    do {
      x = rand(30, W - 30);
      y = rand(90, H - 40);
      tone++;
    } while (tone < 40 && d2(x, y, player.x, player.y) < 120 * 120);
    o.x = x;
    o.y = y;
    o.phase = rand(0, TAU);
  }

  function makeOrbs(n) {
    orbs = [];
    for (let i = 0; i < n; i++) {
      const o = { x: 0, y: 0, r: 7, phase: rand(0, TAU) };
      placeOrb(o);
      orbs.push(o);
    }
  }

  function spawnEnemy() {
    let x, y, tries = 0;
    do {
      if (rng() < 0.5) {
        x = rng() < 0.5 ? -30 : W + 30;
        y = rand(60, H - 20);
      } else {
        x = rand(20, W - 20);
        y = rng() < 0.5 ? -30 : H + 30;
      }
      tries++;
    } while (tries < 30 && d2(x, y, player.x, player.y) < 320 * 320);

    enemies.push({
      x,
      y,
      r: 13,
      rot: rand(0, TAU),
      spin: rand(-1.6, 1.6),
      speed: 60,
      phase: rand(0, TAU)
    });
  }

  function resetWorld() {
    state.phase = 0;
    state.phaseT = 0;
    state.elapsed = 0;
    state.progress = 0;
    state.pendingClear = false;
    state.clearIn = 0;
    player.x = W / 2;
    player.y = H / 2;
    player.vx = 0;
    player.vy = 0;
    player.trail = [];
    bits = [];
    enemies = [];
    state.score = 0;
    state.hearts = 3;
    state.time = 0;
    state.invuln = 0;
    state.shake = 0;
    state.still = 0;
    state.rulesSurvived = 0;
    makeOrbs(5);
    spawnEnemy();
    updateHUD();
  }

  // the open modes speed the rule changes up as you survive
  function ruleTime() {
    if (state.run === 'campaign' || state.mode === 'title') return RULE_TIME;
    return Math.max(8, RULE_TIME - state.rulesSurvived * 0.8);
  }

  function applyRule(index, announce) {
    state.rule = index;
    state.ruleDur = ruleTime();
    state.ruleLeft = state.ruleDur;
    state.warned = false;
    state.next = -1;
    nextRuleEl.hidden = true;
    state.still = 0;

    const r = RULES[index];
    accent(r.color);
    ruleNameEl.textContent = r.name;
    ruleHintEl.textContent = r.hint;
    ruleBarEl.style.width = '100%';

    if (announce) {
      bannerEl.classList.remove('msg');
      bannerEl.textContent = r.name;
      bannerEl.classList.add('show');
      clearTimeout(bannerEl.timer);
      bannerEl.timer = setTimeout(() => bannerEl.classList.remove('show'), 1900);
      sfx.rule();
    }
  }

  function pickNext() {
    const pool = state.pool.length ? state.pool : RULES.map((r, i) => i);
    let n = pool[Math.floor(rand(0, pool.length))];
    if (n === state.rule && pool.length > 1) {
      n = pool[(pool.indexOf(n) + 1) % pool.length];
    }
    return n;
  }

  function nextRule() {
    const n = state.next >= 0 ? state.next : pickNext();
    state.rulesSurvived++;
    if (state.run !== 'campaign' && state.rulesSurvived % 4 === 0 && state.hearts < 3) {
      state.hearts++;
      updateHUD();
    }
    applyRule(n, true);
    vibe(25);
  }

  // two seconds before the change, show what comes next
  function warnNext() {
    state.warned = true;
    state.next = pickNext();
    const r = RULES[state.next];
    nextRuleEl.textContent = T('PRÓXIMA: ') + r.name;
    nextRuleEl.style.setProperty('--next', r.color);
    nextRuleEl.hidden = false;
    tone(880, 880, 0.08, 'square', 0.025);
    vibe(15);
  }

  function vibe(pattern) {
    if (!config.vib) return;
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (err) { /* ignore */ }
  }

  // ---------------------------------------------------------------- phases
  const OPEN_PHASE = { name: '', goal: 'open', target: 0, enemies: 2, rules: RULES.map((r) => r.id) };
  function curPhase() {
    return state.run === 'campaign' ? PHASES[state.phase] : OPEN_PHASE;
  }

  function goalText() {
    if (state.run !== 'campaign') {
      return (state.run === 'daily' ? T('DESAFIO DO DIA') : T('INFINITO')) + ' · ' + fmtTime(state.elapsed);
    }
    if (state.pendingClear) return T('META CUMPRIDA · AGUARDE');
    const ph = PHASES[state.phase];
    const value = ph.goal === 'time' ? Math.floor(state.phaseT) : state.progress;
    const shown = Math.min(value, ph.target);
    const unit = ph.goal === 'time' ? ' S' : T(' ORBES');
    return T('FASE ') + (state.phase + 1) + '/5 · ' + shown + '/' + ph.target + unit;
  }

  function updateGoal(force) {
    const text = goalText();
    if (force || text !== state.lastGoal) {
      goalEl.textContent = text;
      state.lastGoal = text;
    }
  }

  function startPhase(index) {
    state.phase = index;
    state.phaseT = 0;
    state.elapsed = 0;
    state.progress = 0;
    state.pendingClear = false;
    state.clearIn = 0;
    state.still = 0;
    state.lastGoal = '';

    const ph = PHASES[index];
    state.pool = ph.rules
      .map((id) => RULES.findIndex((r) => r.id === id))
      .filter((n) => n >= 0);

    player.x = W / 2;
    player.y = H / 2;
    player.vx = 0;
    player.vy = 0;
    player.invuln = 2.2;
    player.trail = [];

    bits = [];
    enemies = [];
    makeOrbs(5);

    const count = Math.min(6, ph.enemies != null ? ph.enemies : 1 + index);
    for (let i = 0; i < count; i++) spawnEnemy();

    if (index > 0) {
      state.hearts = Math.min(3, state.hearts + 1);
      updateHUD();
    }

    state.mode = 'playing';
    applyRule(state.pool[0] !== undefined ? state.pool[0] : 0, false);
    updateGoal(true);
    updateHUD();

    bannerEl.classList.remove('msg');

    bannerEl.textContent = T('FASE ') + (index + 1);
    bannerEl.classList.add('show');
    clearTimeout(bannerEl.timer);
    bannerEl.timer = setTimeout(() => bannerEl.classList.remove('show'), 1500);
    sfx.rule();
  }

  function completePhase() {
    if (state.mode !== 'playing') return;
    state.mode = 'phaseclear';
    state.clearIn = 1.8;

    bannerEl.classList.remove('msg');

    bannerEl.textContent = T('FASE CONCLUÍDA');
    bannerEl.classList.add('show');
    clearTimeout(bannerEl.timer);
    bannerEl.timer = setTimeout(() => bannerEl.classList.remove('show'), 1700);

    burst(player.x, player.y, currentRule().color, 36, 320, 0.9);
    sfx.clear();
  }

  function winGame() {
    state.mode = 'win';
    store('regras.won', 1);
    finishRun(true);
  }

  function updateHUD() {
    scoreEl.textContent = String(state.score);
    heartsEl.textContent = state.hearts > 0 ? '♥ '.repeat(state.hearts).trim() : '—';
  }

  // ---------------------------------------------------------------- title demo
  let demoRuleAt = 0;

  function startDemo() {
    state.mode = 'title';
    state.pool = RULES.map((r, i) => i);
    document.body.classList.add('intro');

    player.x = W / 2;
    player.y = H / 2;
    player.vx = 0;
    player.vy = 0;
    player.trail = [];

    bits = [];
    enemies = [];
    makeOrbs(4);
    for (let i = 0; i < 2; i++) spawnEnemy();
    for (const e of enemies) {
      e.x = rand(40, W - 40);
      e.y = rand(150, H - 60);
    }

    const first = Math.floor(rand(0, RULES.length));
    applyRule(first, false);
    demoRuleEl.textContent = T('AGORA NO JOGO: ') + RULES[first].name;
    demoRuleAt = performance.now();
  }

  function updateDemo(dt) {
    const now = performance.now();
    if (now - demoRuleAt > 4600) {
      demoRuleAt = now;
      let n = Math.floor(rand(0, RULES.length));
      if (n === state.rule) n = (n + 1) % RULES.length;
      applyRule(n, false);
      demoRuleEl.textContent = T('AGORA NO JOGO: ') + RULES[n].name;
    }

    // autopilot: go to the nearest orb, run from enemies
    let tx = player.x;
    let ty = player.y;
    let bd = Infinity;
    for (const o of orbs) {
      const d = d2(o.x, o.y, player.x, player.y);
      if (d < bd) { bd = d; tx = o.x; ty = o.y; }
    }

    let ax = tx - player.x;
    let ay = ty - player.y;
    const len = Math.hypot(ax, ay) || 1;
    ax /= len;
    ay /= len;

    for (const e of enemies) {
      const ex = player.x - e.x;
      const ey = player.y - e.y;
      const ed = Math.hypot(ex, ey) || 1;
      if (ed < 150) {
        ax += (ex / ed) * 1.8;
        ay += (ey / ed) * 1.8;
      }
    }

    const al = Math.hypot(ax, ay) || 1;
    player.vx += (ax / al) * 620 * dt;
    player.vy += (ay / al) * 620 * dt;
    const drag = Math.pow(0.03, dt);
    player.vx *= drag;
    player.vy *= drag;

    const max = 300;
    const sp = Math.hypot(player.vx, player.vy);
    if (sp > max) {
      player.vx = (player.vx / sp) * max;
      player.vy = (player.vy / sp) * max;
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    const pad = player.r + 6;
    player.x = clamp(player.x, pad, W - pad);
    player.y = clamp(player.y, 90, H - pad);

    player.trail.push({ x: player.x, y: player.y });
    if (player.trail.length > (currentRule().id === 'gravidade' ? 48 : 16)) player.trail.shift();

    for (const o of orbs) {
      o.phase += dt * 2;
      if (d2(o.x, o.y, player.x, player.y) < (player.r + o.r + 8) ** 2) {
        burst(o.x, o.y, currentRule().color, 12, 160, 0.55);
        placeOrb(o);
      }
    }

    for (const e of enemies) {
      e.rot += e.spin * dt;
      const ang = Math.atan2(player.y - e.y, player.x - e.x);
      e.x += Math.cos(ang) * 24 * dt;
      e.y += Math.sin(ang) * 24 * dt;
    }
  }

  function beginRun(kind) {
    ensureAudio();
    usedContinue = false;
    credited = 0;
    counted = false;
    interDue = false;
    adDemand(false, false);
    canAuto = !noAds && stored('regras.runs') >= INTER_FREE_RUNS &&
        stored('regras.interN') >= INTER_EVERY - 1;
    doubled = false;
    adContBtn.hidden = true;
    adDblBtn.hidden = true;
    nextRuleEl.hidden = true;
    document.body.classList.remove('intro');
    menuBtn.hidden = true;
    state.run = kind;
    rng = kind === 'daily' ? seeded(Number(todayKey().replace(/-/g, ''))) : Math.random;
    showHome();
    resetWorld();
  }

  function startGame() {
    beginRun('campaign');
    startPhase(0);
    overlay.classList.add('hidden');
    updateHUD();
    if (!stored('regras.tutDone')) startTutorial();

    // ?rule=gravidade starts on a chosen rule (useful to test one rule)
    const wanted = new URLSearchParams(location.search).get('rule');
    const idx = RULES.findIndex((r) => r.id === wanted);
    if (idx >= 0) {
      state.pool = RULES.map((r, i) => i);
      applyRule(idx, true);
    }
  }

  // endless mode and daily challenge: no stages, every rule, the changes get faster
  function startOpen(kind) {
    beginRun(kind);
    state.pool = RULES.map((r, i) => i);
    state.mode = 'playing';
    state.lastGoal = '';
    enemies = [];
    spawnEnemy();
    spawnEnemy();
    overlay.classList.add('hidden');
    applyRule(state.pool[Math.floor(rand(0, state.pool.length))], false);
    updateGoal(true);
    updateHUD();
    bannerEl.classList.remove('msg');
    bannerEl.textContent = kind === 'daily' ? T('DESAFIO DO DIA') : T('MODO INFINITO');
    bannerEl.classList.add('show');
    clearTimeout(bannerEl.timer);
    bannerEl.timer = setTimeout(() => bannerEl.classList.remove('show'), 1500);
    sfx.rule();
  }

  function restartSame() {
    if (state.run === 'campaign') startGame();
    else startOpen(state.run);
  }

  function bestKey() {
    if (state.run === 'endless') return 'regras.bestEndless';
    if (state.run === 'daily') return 'regras.daily.' + todayKey();
    return 'regras.best';
  }

  // result screen for every mode; called again after the "double points" video
  function showResult(won) {
    const best = stored(bestKey());
    if (won) {
      oTitle.innerHTML = T('VITÓRIA');
      oSub.textContent = T('Você completou as cinco fases.') + ' ' + T('O Modo Infinito está liberado.');
    } else {
      oTitle.innerHTML = T('FIM');
      if (state.run === 'campaign') oSub.textContent = T('Você parou na fase ') + (state.phase + 1) + T(' de 5.');
      else if (state.run === 'daily') oSub.textContent = T('Desafio do dia: você sobreviveu ') + fmtTime(state.elapsed) + '.';
      else oSub.textContent = T('Você sobreviveu ') + fmtTime(state.elapsed) + '.';
    }
    const third = state.run === 'campaign'
      ? '<div>' + T(won ? 'FASES' : 'FASE') + '<b>' + (won ? 5 : state.phase + 1) + '/5</b></div>'
      : '<div>' + T('TEMPO') + '<b>' + fmtTime(state.elapsed) + '</b></div>';
    oStats.hidden = false;
    oStats.innerHTML =
      '<div>' + T('PONTOS') + '<b>' + state.score + '</b></div>' +
      '<div>' + T('RECORDE') + '<b>' + best + '</b></div>' + third;
    oKeys.hidden = true;
    startBtn.textContent = T('JOGAR DE NOVO');
    menuBtn.hidden = false;
    adContBtn.hidden = won || !(NATIVE && !usedContinue);
    adDblBtn.hidden = !(NATIVE && !doubled && state.score >= 20);
    syncHomeButtons();
  }

  function saveBest() {
    if (state.score > stored(bestKey())) store(bestKey(), state.score);
    if (state.run === 'campaign') state.best = Math.max(state.best, state.score);
  }

  // The same run may finish twice if the player chooses to continue.
  function creditScore() {
    const extra = state.score - credited;
    if (extra <= 0) return;
    store('regras.total', stored('regras.total') + extra);
    credited = state.score;
  }

  function finishRun(won) {
    saveBest();
    creditScore();
    nextRuleEl.hidden = true;
    hideCoach();
    showHome();
    showResult(won);
    overlay.classList.remove('hidden');
    countRun();
    adDemand(!adContBtn.hidden || !adDblBtn.hidden, interDue);
    if (won) { sfx.win(); vibe([30, 40, 30]); } else { sfx.over(); vibe(120); }
  }

  function endGame() {
    state.mode = 'over';
    finishRun(false);
  }

  // ---------------------------------------------------------------- effects
  function burst(x, y, color, count, speed, life) {
    for (let i = 0; i < count; i++) {
      const ang = rand(0, TAU);
      const v = rand(speed * 0.25, speed);
      bits.push({
        x,
        y,
        vx: Math.cos(ang) * v,
        vy: Math.sin(ang) * v,
        life: rand(life * 0.55, life),
        max: life,
        r: rand(0.8, 2.6),
        color
      });
    }
  }

  function damage() {
    if (state.invuln > 0 || state.mode !== 'playing') return;
    state.hearts = Math.max(0, state.hearts - 1);
    state.invuln = 2.2;
    state.shake = 1;
    burst(player.x, player.y, '#ff6b8a', 26, 260, 0.8);
    sfx.hurt();
    vibe(70);
    updateHUD();

    for (const e of enemies) {
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const d = Math.hypot(dx, dy) || 1;
      e.x += (dx / d) * 150;
      e.y += (dy / d) * 150;
      e.x = clamp(e.x, 24, W - 24);
      e.y = clamp(e.y, 70, H - 24);
      e.speed = 0;
    }

    if (state.hearts <= 0) endGame();
  }

  // ---------------------------------------------------------------- update
  function update(dt) {
    state.time += dt;
    state.shake = Math.max(0, state.shake - dt * 3);

    for (const b of bits) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const drag = Math.pow(0.1, dt);
      b.vx *= drag;
      b.vy *= drag;
      b.life -= dt;
    }
    bits = bits.filter((b) => b.life > 0);

    if (state.mode === 'title') {
      updateDemo(dt);
      return;
    }

    if (state.mode === 'phaseclear') {
      state.clearIn -= dt;
      if (state.clearIn <= 0) {
        if (state.phase >= PHASES.length - 1) winGame();
        else startPhase(state.phase + 1);
      }
      return;
    }

    if (state.mode !== 'playing') return;

    if (!document.hidden && !state.tut) {
      playedMs += dt * 1000;
      adDemand((!usedContinue && state.hearts < 3) || (!doubled && state.score >= 20),
          canAuto && !noAds && playedMs - Math.max(lastRewardAt, lastInterAt) >= GAP_MS - 15000);
    }

    // rule clock (stopped while the first-run tutorial is on)
    if (state.tut) updateTutorial(dt);
    else {
      state.ruleLeft -= dt;
      if (!state.warned && state.ruleLeft <= 2) warnNext();
      if (state.ruleLeft <= 0) nextRule();
    }
    ruleBarEl.style.width = clamp((state.ruleLeft / state.ruleDur) * 100, 0, 100).toFixed(1) + '%';

    const steps = Math.min(6, Math.max(1, Math.ceil(dt / (1 / 60))));
    const sdt = dt / steps;
    for (let i = 0; i < steps; i++) stepWorld(sdt);

    updateGoal(false);

    if (state.pendingClear && state.elapsed >= MIN_PHASE_TIME) {
      state.pendingClear = false;
      completePhase();
    }
  }

  function stepWorld(dt) {
    state.elapsed += dt;
    const rule = currentRule();
    const slipping = rule.id === 'gravidade';
    const fast = rule.id === 'rapido';
    const phase = curPhase();

    if (phase.goal === 'time') {
      state.phaseT += dt;
      if (state.phaseT >= phase.target) state.pendingClear = true;
    }

    // ---------------- movement
    let steerX = 0;
    let steerY = 0;
    let steering = false;
    let stickStrength = 0;

    if (pointer.active) {
      let sx = 0;
      let sy = 0;
      let strength = 0;

      if (pointer.mode === 'stick') {
        const len = Math.hypot(pointer.dx, pointer.dy);
        const dead = 7;
        const range = (SENS[config.sens] || SENS.media).range;
        if (len > dead) {
          const t = clamp((len - dead) / range, 0, 1);
          sx = pointer.dx / len;
          sy = pointer.dy / len;
          strength = t * t * (3 - 2 * t);
          stickStrength = strength;
          steering = true;
        }
        if (rule.id === 'inverso') { sx = -sx; sy = -sy; }
      } else {
        let tx = pointer.x;
        let ty = pointer.y;
        if (rule.id === 'inverso') {
          tx = W - tx;
          ty = H - ty;
        }
        const dx = tx - player.x;
        const dy = ty - player.y;
        const len = Math.hypot(dx, dy);
        if (len > 8) {
          sx = dx / len;
          sy = dy / len;
          strength = Math.min(1, len / 90);
          steering = true;
        }
      }

      steerX = sx * strength;
      steerY = sy * strength;
    } else {
      let ix = 0;
      let iy = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) ix -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) ix += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) iy -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) iy += 1;
      if (rule.id === 'inverso') { ix = -ix; iy = -iy; }
      const len = Math.hypot(ix, iy);
      if (len > 0) {
        steerX = ix / len;
        steerY = iy / len;
        steering = true;
      }
    }

    if (steering) {
      const accel = (slipping ? 900 : 1600) * (fast ? 1.15 : 1);
      player.vx += steerX * accel * dt;
      player.vy += steerY * accel * dt;
    }

    const drag = Math.pow(slipping ? 0.62 : 0.02, dt);
    player.vx *= drag;
    player.vy *= drag;

    let maxSpeed = (slipping ? 560 : 380) * (fast ? 1.12 : 1);
    if (pointer.active && pointer.mode === 'stick' && stickStrength > 0 && !slipping) {
      maxSpeed *= (0.16 + 0.84 * stickStrength) * (SENS[config.sens] || SENS.media).speed;
    }
    const sp = Math.hypot(player.vx, player.vy);
    if (sp > maxSpeed) {
      player.vx = (player.vx / sp) * maxSpeed;
      player.vy = (player.vy / sp) * maxSpeed;
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    const pad = player.r + 4;
    if (player.x < pad) { player.x = pad; player.vx = Math.abs(player.vx) * 0.4; }
    if (player.x > W - pad) { player.x = W - pad; player.vx = -Math.abs(player.vx) * 0.4; }
    if (player.y < 78) { player.y = 78; player.vy = Math.abs(player.vy) * 0.4; }
    if (player.y > H - pad) { player.y = H - pad; player.vy = -Math.abs(player.vy) * 0.4; }

    player.trail.push({ x: player.x, y: player.y });
    if (player.trail.length > (rule.id === 'gravidade' ? 64 : 16)) player.trail.shift();

    state.invuln = Math.max(0, state.invuln - dt);

    // ---------------- orbs
    for (const o of orbs) {
      o.phase += dt * 2;
      if (d2(o.x, o.y, player.x, player.y) < (player.r + o.r + 3) ** 2) {
        state.score += 10 * rule.mult;
        state.progress++;
        burst(o.x, o.y, rule.color, 14, 180, 0.6);
        sfx.pick();
        placeOrb(o);
        updateHUD();
        if (phase.goal === 'orbs' && state.progress >= phase.target) state.pendingClear = true;
      }
    }

    // ---------------- enemies
    const want = Math.min(6, 1 + Math.floor(state.score / 200));
    if (enemies.length < want && !state.tut) spawnEnemy();
    if (state.tut === 1) state.tutMove += sp * dt;

    const targetSpeed = state.tut && state.tut < 3 ? 0 : Math.min(170, 58 + state.score * 0.06) * (fast ? 1.35 : 1);

    for (const e of enemies) {
      e.rot += e.spin * dt;
      e.speed += (targetSpeed - e.speed) * Math.min(1, dt * 2);

      const ang = Math.atan2(player.y - e.y, player.x - e.x) + Math.sin(state.time * 1.8 + e.phase) * 0.32;
      e.x += Math.cos(ang) * e.speed * dt;
      e.y += Math.sin(ang) * e.speed * dt;
      e.x = clamp(e.x, 18, W - 18);
      e.y = clamp(e.y, 74, H - 18);

      if (state.invuln <= 0 && !(state.tut && state.tut < 3) && d2(e.x, e.y, player.x, player.y) < (player.r + e.r - 2) ** 2) {
        damage();
      }
    }

    // ---------------- "não pare"
    if (rule.id === 'napare') {
      if (sp < 26) {
        state.still += dt;
        if (state.still > 1.5) {
          state.still = 0;
          state.invuln = 0;
          damage();
        }
      } else {
        state.still = 0;
      }
    }
  }

  // ---------------------------------------------------------------- drawing
  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    if (!bgGrad) {
      bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.45, Math.max(W, H) * 0.8);
      bgGrad.addColorStop(0, '#071120');
      bgGrad.addColorStop(1, '#03060d');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    for (const s of dust) {
      const a = 0.2 + 0.18 * Math.sin(state.time * 0.8 + s.p);
      ctx.fillStyle = 'rgba(175, 210, 240,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }

    ctx.save();
    if (state.shake > 0) {
      const s = state.shake * 8;
      ctx.translate(rand(-s, s), rand(-s, s));
    }

    const rule = currentRule();

    drawBits();
    drawOrbs(rule);
    drawEnemies(rule);
    drawTrail(rule);

    ctx.restore();

    // darkness rule
    if ((state.mode === 'playing' || state.mode === 'paused' || state.mode === 'phaseclear') && rule.id === 'escuro') {
      const g = ctx.createRadialGradient(player.x, player.y, 36, player.x, player.y, 168);
      g.addColorStop(0, 'rgba(3, 6, 13, 0)');
      g.addColorStop(0.72, 'rgba(3, 6, 13, 0.9)');
      g.addColorStop(1, 'rgba(3, 6, 13, 0.995)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    if (rule.id === 'gravidade' && (state.mode === 'playing' || state.mode === 'paused' || state.mode === 'phaseclear' || state.mode === 'title')) {
      drawGravityBorder();
    }

    drawStick(rule);
    drawPlayer(rule);
  }

  // amber frame and edge glow while the ship slides
  function drawGravityBorder() {
    const pulse = 0.5 + 0.28 * Math.sin(state.time * 3);
    ctx.save();

    const edge = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.74);
    edge.addColorStop(0, 'rgba(255, 207, 112, 0)');
    edge.addColorStop(1, 'rgba(255, 207, 112, 0.15)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(255, 207, 112, ' + (pulse * 0.32).toFixed(3) + ')';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, W - 18, H - 18);

    ctx.strokeStyle = 'rgba(255, 207, 112, ' + pulse.toFixed(3) + ')';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, W - 3, H - 3);

    ctx.restore();
  }

  function drawStick(rule) {
    if (!pointer.active || pointer.mode !== 'stick') return;
    const len = Math.hypot(pointer.dx, pointer.dy);
    const k = Math.min(len, 52) / (len || 1);
    const kx = pointer.dx * k;
    const ky = pointer.dy * k;

    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = rule.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pointer.ox, pointer.oy, 56, 0, TAU);
    ctx.stroke();

    ctx.globalAlpha = 0.55;
    ctx.fillStyle = rule.color;
    ctx.beginPath();
    ctx.arc(pointer.ox + kx, pointer.oy + ky, 15, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawBits() {
    for (const b of bits) {
      const a = clamp(b.life / b.max, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * (0.4 + a), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawOrbs(rule) {
    for (const o of orbs) {
      const pulse = 1 + Math.sin(o.phase) * 0.14;
      ctx.save();
      ctx.strokeStyle = rule.color;
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * pulse, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * pulse, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = rule.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(o.x, o.y, 2.1, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawEnemies(rule) {
    for (const e of enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(e.rot);
      ctx.strokeStyle = '#ff6b8a';
      ctx.globalAlpha = 0.2;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, -e.r);
      ctx.lineTo(e.r, 0);
      ctx.lineTo(0, e.r);
      ctx.lineTo(-e.r, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(60, 8, 22, 0.75)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawTrail(rule) {
    const n = player.trail.length;

    // gravity leaves a long amber streak: one smooth tapering shape
    if (rule.id === 'gravidade') {
      if (n < 2) return;
      const last = n - 1;
      const left = [];
      const right = [];
      for (let i = 0; i < n; i++) {
        const k = i / last;
        const w = 1.5 + player.r * 1.6 * k;
        const a = player.trail[Math.max(0, i - 1)];
        const b = player.trail[Math.min(last, i + 1)];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        dx /= len;
        dy /= len;
        left.push({ x: player.trail[i].x - dy * w * 0.5, y: player.trail[i].y + dx * w * 0.5 });
        right.push({ x: player.trail[i].x + dy * w * 0.5, y: player.trail[i].y - dx * w * 0.5 });
      }

      const h = (config.trail === 'rule' ? rule.color : STREAK[config.trail]).replace('#', '');
      const rr = parseInt(h.slice(0, 2), 16);
      const gg = parseInt(h.slice(2, 4), 16);
      const bb = parseInt(h.slice(4, 6), 16);
      const grad = ctx.createLinearGradient(player.trail[0].x, player.trail[0].y, player.trail[last].x, player.trail[last].y);
      grad.addColorStop(0, 'rgba(' + rr + ',' + gg + ',' + bb + ',0)');
      grad.addColorStop(0.45, 'rgba(' + rr + ',' + gg + ',' + bb + ',0.2)');
      grad.addColorStop(1, 'rgba(' + rr + ',' + gg + ',' + bb + ',0.62)');

      ctx.save();
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(left[0].x, left[0].y);
      for (let i = 1; i < n; i++) ctx.lineTo(left[i].x, left[i].y);
      for (let i = last; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    for (let i = 0; i < n; i++) {
      const t = player.trail[i];
      const a = (i / n) * 0.25;
      ctx.globalAlpha = config.trail === 'rule' ? a : Math.min(1, a * 2.2);
      ctx.fillStyle = trailColor(rule, i, n);
      ctx.beginPath();
      ctx.arc(t.x, t.y, player.r * (0.3 + a), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer(rule) {
    if (state.mode !== 'playing' && state.mode !== 'paused' && state.mode !== 'phaseclear' && state.mode !== 'title') return;

    const blink = state.invuln > 0 && Math.floor(state.time * 16) % 2 === 0;
    if (blink) return;

    const p = player;
    ctx.save();
    ctx.shadowColor = rule.color;
    ctx.shadowBlur = 22;
    ctx.strokeStyle = rule.color;
    ctx.lineWidth = 2.4;
    const heading = Math.hypot(p.vx, p.vy) > 20 ? Math.atan2(p.vy, p.vx) : -Math.PI / 2;
    shipPath(ctx, config.ship, p.x, p.y, p.r, config.ship === 'tri' ? heading : state.time * 0.8);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.4, 0, TAU);
    ctx.fill();
    ctx.restore();

    // "não pare" pressure ring
    if (state.mode === 'playing' && rule.id === 'napare' && state.still > 0.25) {
      const k = clamp(state.still / 1.5, 0, 1);
      ctx.strokeStyle = '#ff6b8a';
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 12 + (1 - k) * 8, -Math.PI / 2, -Math.PI / 2 + k * TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------- input
  const blocking = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

  function toLocal(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    ensureAudio();
    pointer.type = e.pointerType || 'mouse';
    pointer.active = true;
    toLocal(e);

    if (pointer.type === 'mouse' || config.control === 'follow') {
      pointer.mode = 'follow';
    } else {
      pointer.mode = 'stick';
      pointer.ox = pointer.x;
      pointer.oy = pointer.y;
      pointer.dx = 0;
      pointer.dy = 0;
    }

    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      pointer.type = 'mouse';
      pointer.mode = 'follow';
      pointer.active = true;
      toLocal(e);
      return;
    }
    if (!pointer.active) return;
    toLocal(e);
    if (pointer.mode === 'stick') {
      pointer.dx = pointer.x - pointer.ox;
      pointer.dy = pointer.y - pointer.oy;
    }
  });

  const release = () => {
    pointer.active = false;
    pointer.dx = 0;
    pointer.dy = 0;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', release);
  window.addEventListener('blur', () => {
    pointer.active = false;
    keys.clear();
  });

  window.addEventListener('keydown', (e) => {
    if (blocking.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    ensureAudio();

    // a key press switches control back to the keyboard
    if (e.code.startsWith('Arrow') || e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD') {
      pointer.active = false;
    }

    if (e.code === 'KeyM') {
      toggleMute();
      return;
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      togglePause();
      return;
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      if (state.mode === 'paused') resumeGame();
      else if (state.mode === 'over' || state.mode === 'win') afterResult(restartSame);
      else if (state.mode === 'title') startGame();
    }
  });

  window.addEventListener('keyup', (e) => keys.delete(e.code));

  startBtn.addEventListener('click', () => {
    if (state.mode === 'paused') resumeGame();
    else if (state.mode === 'over' || state.mode === 'win') afterResult(restartSame);
    else if (state.mode === 'title') startGame();
  });


  // ---------------------------------------------------------------- ads (AdMob, only inside the Android app)
  // A video to continue the run (the player chooses), a full-screen ad now and then between runs,
  // and a one-time purchase that removes the full-screen ads.
  const NATIVE = !!(window.Native && typeof window.Native.send === 'function');
  const adContBtn = document.getElementById('adContBtn');
  const noAdsBtn = document.getElementById('noAdsBtn');
  const adDblBtn = document.getElementById('adDblBtn');
  const privacyBtn = document.getElementById('adPrivacyBtn');
  let doubled = false;
  let credited = 0;
  let counted = false;
  let buying = false;
  const GAP_MS = 90000;
  let lastInterAt = 0;
  const INTER_EVERY = 3;
  const INTER_FREE_RUNS = 2;
  let noAds = false;
  let adPrice = '';
  let usedContinue = false;
  let lastRewardAt = -Infinity;
  let playedMs = 0, canAuto = false, demand = "";
  let rewardWait = null;
  let interWait = null;
  let interDue = false;
  let adBusy = false;

  function nativeCall(cmd) {
    try {
      if (!NATIVE) return false;
      window.Native.send(cmd);
      return true;
    } catch (err) { return false; }
  }
  function store(k, v) { try { localStorage.setItem(k, String(v)); } catch (err) { /* ignore */ } }
  function stored(k) { try { return Number(localStorage.getItem(k) || 0) || 0; } catch (err) { return 0; } }

  function flash(text) {
    bannerEl.textContent = text;
    bannerEl.classList.add('msg');
    bannerEl.classList.add('show');
    clearTimeout(bannerEl.timer);
    bannerEl.timer = setTimeout(() => bannerEl.classList.remove('show'), 2200);
  }

  function syncNoAdsBtn() {
    if (!noAdsBtn) return;
    noAdsBtn.hidden = !NATIVE || noAds || !adPrice;
    noAdsBtn.textContent = T('REMOVER ANÚNCIOS ENTRE PARTIDAS · ') + adPrice;
  }

  window.onNative = function (msg) {
    const i = String(msg).indexOf(':');
    const key = i < 0 ? msg : msg.slice(0, i);
    const val = i < 0 ? '' : msg.slice(i + 1);
    if (key === 'noads') {
      noAds = val === '1';
      if (noAds) { canAuto = interDue = false; store('regras.interN', 0); }
      syncNoAdsBtn();
    }
    else if (key === 'privacy') { privacyBtn.hidden = val !== '1' || !NATIVE; }
    else if (key === 'privacyError') flash(T('Não foi possível abrir as opções de privacidade.'));
    else if (key === 'price') { adPrice = val; syncNoAdsBtn(); }
    else if (key === 'rewarded') { const w = rewardWait; rewardWait = null; if (w) w(val); }
    else if (key === 'inter') { const w = interWait; interWait = null; if (w) w(val); }
    else if (key === 'buy') {
      buying = false;
      noAdsBtn.disabled = false;
      if (val === 'ok') flash(T('Anúncios entre partidas removidos. Vídeos de recompensa continuam opcionais.'));
      else if (val === 'pending') flash(T('Compra pendente. Aguarde a confirmação da loja.'));
      else if (val === 'fail') flash(T('Compra não concluída.'));
    }
  };

  function adDemand(wantReward, wantAuto) {
    if (!NATIVE) return;
    const next = (wantReward ? 'R' : '') + (wantAuto ? 'I' : '');
    if (demand === next) return;
    demand = next;
    nativeCall('idleAds');
    if (wantReward) nativeCall('prepR');
    if (wantAuto) nativeCall('prepI');
  }

  function showRewarded() {
    return new Promise((resolve) => {
      if (!NATIVE || rewardWait || interWait) { resolve('na'); return; }
      // A failed or declined voluntary offer never becomes an automatic ad.
      interDue = canAuto = false;
      adDemand(true, false);
      rewardWait = (status) => {
        if (status === 'ok' || status === 'no') {
          // Never follow a voluntary video immediately with a forced ad.
          lastRewardAt = playedMs;
          interDue = false;
          store('regras.interN', 0);
        }
        resolve(status);
      };
      if (!nativeCall('rewarded')) { rewardWait = null; resolve('na'); }
    });
  }

  function showInterstitial() {
    return new Promise((resolve) => {
      if (!NATIVE || rewardWait || interWait || noAds) { resolve('skip'); return; }
      interWait = resolve;
      if (!nativeCall('inter')) { interWait = null; resolve('skip'); }
    });
  }

  // One run, even after a continue. Retain a due impression on no fill.
  function countRun() {
    if (counted) return;
    counted = true;
    const runs = stored('regras.runs') + 1;
    store('regras.runs', runs);
    if (!NATIVE || noAds || runs <= INTER_FREE_RUNS) return;
    if (playedMs - lastRewardAt < GAP_MS) { store('regras.interN', 0); return; }
    const n = Math.min(INTER_EVERY, stored('regras.interN') + 1);
    store('regras.interN', n);
    interDue = n === INTER_EVERY && playedMs - lastInterAt >= GAP_MS;
  }

  async function afterResult(next) {
    if (adBusy || buying) return;
    if (interDue && !buying && !noAds && playedMs - lastRewardAt >= GAP_MS) {
      interDue = false;
      adBusy = true;
      try {
        if (await showInterstitial() === 'done') {
          lastInterAt = playedMs;
          store('regras.interN', 0);
        }
      } finally { adBusy = false; }
    }
    next();
  }

  function continueRun() {
    usedContinue = true;
    adDemand(false, false);
    lastRewardAt = playedMs;
    interDue = false;
    adContBtn.hidden = true;
    adDblBtn.hidden = true;
    menuBtn.hidden = true;
    document.body.classList.remove('intro');
    showHome();
    overlay.classList.add('hidden');
    if (state.run === 'campaign') {
      startPhase(state.phase);
    } else {
      // keep the run going: clear the arena around the ship
      enemies = [];
      spawnEnemy();
      spawnEnemy();
      state.mode = 'playing';
      applyRule(pickNext(), true);
    }
    state.hearts = 3;
    state.invuln = 2.5;
    updateHUD();
  }

  // the video doubles this run's points (once per run)
  if (adDblBtn) {
    adDblBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      if (adBusy || buying || (state.mode !== 'over' && state.mode !== 'win') ||
          doubled || state.score < 20 || adDblBtn.hidden) return;
      adBusy = true;
      adDblBtn.disabled = true;
      const r = await showRewarded();
      adBusy = false;
      adDblBtn.disabled = false;
      if (r === 'ok') {
        doubled = true;
        lastRewardAt = playedMs;
        interDue = false;
        state.score *= 2;
        creditScore();
        adDemand(false, false);
        if (!usedContinue && state.mode === 'over') adDemand(true, false);
        saveBest();
        updateHUD();
        showResult(state.mode === 'win');
        flash(T('Pontos dobrados!'));
      } else if (r === 'na') flash(T('Nenhum vídeo disponível agora. Tente de novo.'));
    });
  }

  if (adContBtn) {
    adContBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      if (adBusy || buying || state.mode !== 'over' || usedContinue || adContBtn.hidden) return;
      adBusy = true;
      adContBtn.disabled = true;
      const r = await showRewarded();
      adBusy = false;
      adContBtn.disabled = false;
      if (r === 'ok') continueRun();
      else if (r === 'na') flash(T('Nenhum vídeo disponível agora. Tente de novo.'));
    });
  }
  if (noAdsBtn) {
    noAdsBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (buying || adBusy || noAds || !adPrice || !NATIVE) return;
      buying = true;
      noAdsBtn.disabled = true;
      if (!nativeCall('buy')) {
        buying = false;
        noAdsBtn.disabled = false;
        flash(T('Compra não concluída.'));
      }
    });
  }
  privacyBtn.addEventListener('click', (e) => {
    e.preventDefault();
    if (!privacyBtn.hidden && !adBusy && !buying) nativeCall('privacyOptions');
  });
  nativeCall('hello');
  // Exit button (Android app only): two taps so nobody closes the game by accident.
  const exitBtn = document.getElementById('exitBtn');
  if (exitBtn && NATIVE && typeof window.Native.exit === 'function') {
    let armed = 0;
    exitBtn.hidden = false;
    exitBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (Date.now() - armed < 3000) { try { window.Native.exit(); } catch (err) { /* ignore */ } return; }
      armed = Date.now();
      exitBtn.textContent = T('TOQUE DE NOVO PARA SAIR');
      setTimeout(() => { exitBtn.textContent = T('SAIR DO JOGO'); }, 3000);
    });
  }


  // ---------------------------------------------------------------- first-run tutorial
  const TUT = [
    null,
    { touch: 'Arraste o dedo em qualquer lugar para mover a nave.', keys: 'Use as setas ou WASD para mover a nave.' },
    { touch: 'Pegue um orbe brilhante.' },
    { touch: 'Desvie dos losangos vermelhos. Eles tiram vida.' },
    { touch: 'A cor mostra a regra atual. Antes de ela trocar, a próxima aparece no topo.' }
  ];

  function startTutorial() {
    state.tut = 1;
    state.tutT = 0;
    state.tutMove = 0;
    showCoach();
  }

  function showCoach() {
    const step = TUT[state.tut];
    coachEl.textContent = T(isTouch || !step.keys ? step.touch : step.keys);
    coachEl.hidden = false;
  }

  function hideCoach() {
    state.tut = 0;
    coachEl.hidden = true;
  }

  function updateTutorial(dt) {
    state.tutT += dt;
    let done = false;
    if (state.tut === 1) done = state.tutMove > 160;
    else if (state.tut === 2) done = state.progress >= 1;
    else if (state.tut === 3) done = state.tutT > 4;
    else if (state.tut === 4) done = state.tutT > 5;
    if (!done) return;
    state.tut++;
    state.tutT = 0;
    if (state.tut >= TUT.length) {
      hideCoach();
      store('regras.tutDone', 1);
      state.ruleLeft = state.ruleDur;
      return;
    }
    showCoach();
  }

  // ---------------------------------------------------------------- ships and trails
  const SHIPS = [
    { id: 'ring', name: 'Anel', cost: 0 },
    { id: 'tri', name: 'Flecha', cost: 300 },
    { id: 'dia', name: 'Cristal', cost: 900 },
    { id: 'hex', name: 'Colmeia', cost: 1800 },
    { id: 'star', name: 'Estrela', cost: 3500 }
  ];
  const TRAILS = [
    { id: 'rule', name: 'Da regra', cost: 0 },
    { id: 'white', name: 'Neve', cost: 500 },
    { id: 'gold', name: 'Ouro', cost: 1500 },
    { id: 'rainbow', name: 'Arco-íris', cost: 2500 },
    { id: 'fire', name: 'Fogo', cost: 5000 }
  ];
  if (!SHIPS.some((x) => x.id === config.ship)) config.ship = 'ring';
  if (!TRAILS.some((x) => x.id === config.trail)) config.trail = 'rule';

  function shipPath(c, id, x, y, r, ang) {
    c.beginPath();
    if (id === 'ring') { c.arc(x, y, r, 0, TAU); return; }
    const pts = id === 'tri' ? 3 : id === 'dia' ? 4 : id === 'hex' ? 6 : 10;
    for (let i = 0; i < pts; i++) {
      const a = ang + (i / pts) * TAU;
      const rr = id === 'star' ? (i % 2 ? r * 0.5 : r * 1.15) : id === 'tri' && i === 0 ? r * 1.3 : r * 1.08;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.closePath();
  }

  function trailColor(rule, i, n) {
    switch (config.trail) {
      case 'white': return '#f4f8ff';
      case 'gold': return '#ffcf4a';
      case 'rainbow': return 'hsl(' + ((state.time * 140 + i * 14) % 360).toFixed(0) + ',95%,65%)';
      case 'fire': return 'hsl(' + (8 + (i / Math.max(1, n)) * 42).toFixed(0) + ',100%,58%)';
      default: return rule.color;
    }
  }
  const STREAK = { white: '#f4f8ff', gold: '#ffcf4a', rainbow: '#b48cff', fire: '#ff7a3a' };

  function drawPreview(cv, kind, id) {
    const c = cv.getContext('2d');
    const d = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = 44 * d;
    cv.height = 44 * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    const col = currentRule().color;
    if (kind === 'trail') {
      for (let i = 0; i < 9; i++) {
        c.globalAlpha = 0.25 + i * 0.08;
        c.fillStyle = id === 'rule' ? col : (id === 'rainbow' ? 'hsl(' + i * 40 + ',95%,65%)' : id === 'fire' ? 'hsl(' + (8 + i * 5) + ',100%,58%)' : STREAK[id]);
        c.beginPath();
        c.arc(6 + i * 4, 30 - i * 2, 2 + i * 0.4, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
      return;
    }
    c.strokeStyle = col;
    c.lineWidth = 2.4;
    shipPath(c, id, 22, 22, 11, -Math.PI / 2);
    c.stroke();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(22, 22, 3, 0, TAU);
    c.fill();
  }

  function renderShips() {
    const total = stored('regras.total');
    document.getElementById('shipsTip').textContent =
      T('Seus pontos de todas as partidas liberam naves e rastros.') + ' ' + T('Total: ') + total;
    const fill = (el, list, kind) => {
      el.innerHTML = list.map((it) => {
        const open = total >= it.cost;
        const on = (kind === 'ship' ? config.ship : config.trail) === it.id;
        return '<button type="button" data-kind="' + kind + '" data-id="' + it.id + '" aria-pressed="' + on + '"' +
          (open ? '' : ' disabled') + '><canvas></canvas>' + T(it.name) +
          '<small>' + (open ? (on ? T('Em uso') : T('Usar')) : it.cost + ' ' + T('pts')) + '</small></button>';
      }).join('');
      el.querySelectorAll('button').forEach((b) => drawPreview(b.querySelector('canvas'), kind, b.dataset.id));
    };
    fill(document.getElementById('shipGrid'), SHIPS, 'ship');
    fill(document.getElementById('trailGrid'), TRAILS, 'trail');
  }

  shipsEl.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-kind]');
    if (!b || b.disabled) return;
    e.preventDefault();
    if (b.dataset.kind === 'ship') config.ship = b.dataset.id;
    else config.trail = b.dataset.id;
    saveConfig();
    sfx.pick();
    renderShips();
  });

  // ---------------------------------------------------------------- mode buttons
  endlessBtn.addEventListener('click', (e) => {
    e.preventDefault();
    ensureAudio();
    if (!stored('regras.won')) { flash(T('Vença as 5 fases para liberar o Modo Infinito.')); return; }
    if (state.mode === 'over' || state.mode === 'win') afterResult(() => startOpen('endless'));
    else startOpen('endless');
  });
  dailyBtn.addEventListener('click', (e) => {
    e.preventDefault();
    ensureAudio();
    if (state.mode === 'over' || state.mode === 'win') afterResult(() => startOpen('daily'));
    else startOpen('daily');
  });
  shipsBtn.addEventListener('click', (e) => {
    e.preventDefault();
    ensureAudio();
    homeEl.hidden = true;
    settingsEl.hidden = true;
    howtoEl.hidden = true;
    shipsEl.hidden = false;
    renderShips();
  });
  document.getElementById('shipsBack').addEventListener('click', (e) => {
    e.preventDefault();
    showHome();
  });

  // ---------------------------------------------------------------- pause & sound
  const pauseBtn = document.getElementById('pauseBtn');
  const soundBtn = document.getElementById('soundBtn');
  const isTouch = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

  if (isTouch) document.body.classList.add('touch');

  function updateHints() {
    if (!isTouch) return;
    oKeys.innerHTML = config.control === 'stick'
      ? T('<li><b>Arraste</b> em qualquer lugar: o dedo vira um joystick</li>') +
        T('<li>Pegue orbes. Evite os losangos vermelhos.</li>')
      : T('<li><b>Arraste</b>: o dedo aponta o destino da nave</li>') +
        T('<li>Pegue orbes. Evite os losangos vermelhos.</li>');
  }

  function showHome() {
    settingsEl.hidden = true;
    howtoEl.hidden = true;
    shipsEl.hidden = true;
    homeEl.hidden = false;
    syncHomeButtons();
  }

  // mode buttons only where a new run can start (not on the pause screen)
  function syncHomeButtons() {
    const free = state.mode === 'title' || state.mode === 'over' || state.mode === 'win';
    const won = stored('regras.won') > 0;
    endlessBtn.hidden = !free;
    dailyBtn.hidden = !free;
    shipsBtn.hidden = !free;
    endlessBtn.textContent = T('MODO INFINITO') + (won ? '' : ' · ' + T('BLOQUEADO'));
    endlessBtn.classList.toggle('locked', !won);
    const dBest = stored('regras.daily.' + todayKey());
    dailyBtn.textContent = T('DESAFIO DO DIA') + (dBest ? ' · ' + dBest : '');
  }

  const TITLE_HTML = T('REGRAS<br>QUE MUDAM');
  const TITLE_SUB = T('Cinco fases, cada uma com uma meta. A regra troca a cada 18 segundos. Adapte-se ou perca.');

  function showTitle() {
    adDemand(false, false);
    adDblBtn.hidden = true;
    oTitle.innerHTML = TITLE_HTML;
    oSub.textContent = TITLE_SUB;
    oStats.hidden = true;
    oStats.innerHTML = '';
    oKeys.hidden = false;
    startBtn.textContent = T('JOGAR');
    menuBtn.hidden = true;
    adContBtn.hidden = true;
    overlay.classList.remove('hidden');
    showHome();
    updateHints();
    resetWorld();
    startDemo();
    updateHUD();
  }

  menuBtn.addEventListener('click', (e) => {
    e.preventDefault();
    ensureAudio();
    if (adBusy || buying) return;
    interDue = false;
    showTitle();
  });

  function showHowto() {
    homeEl.hidden = true;
    shipsEl.hidden = true;
    settingsEl.hidden = true;
    howtoEl.hidden = false;
  }

  function showSettings() {
    homeEl.hidden = true;
    shipsEl.hidden = true;
    howtoEl.hidden = true;
    settingsEl.hidden = false;
    syncOptions();
  }

  function syncOptions() {
    document.querySelectorAll('#settings .seg').forEach((seg) => {
      seg.querySelectorAll('button').forEach((b) => {
        const v = b.dataset.value;
        let on;
        if (seg.dataset.opt === 'control') on = config.control === v;
        else if (seg.dataset.opt === 'sens') on = config.sens === v;
        else if (seg.dataset.opt === 'vib') on = (v === 'on') === config.vib;
        else on = (v === 'off') === muted;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    });
  }

  document.querySelectorAll('#settings .seg').forEach((seg) => {
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.preventDefault();
      ensureAudio();
      const v = b.dataset.value;
      if (seg.dataset.opt === 'control') config.control = v;
      else if (seg.dataset.opt === 'sens') config.sens = v;
      else if (seg.dataset.opt === 'vib') { config.vib = v === 'on'; if (config.vib) vibe(40); }
      else if ((v === 'off') !== muted) toggleMute();
      saveConfig();
      syncOptions();
      updateHints();
    });
  });

  optsBtn.addEventListener('click', (e) => {
    e.preventDefault();
    ensureAudio();
    showSettings();
  });

  backBtn.addEventListener('click', (e) => {
    e.preventDefault();
    showHome();
  });

  howtoBtn.addEventListener('click', (e) => {
    e.preventDefault();
    ensureAudio();
    showHowto();
  });

  howtoBack.addEventListener('click', (e) => {
    e.preventDefault();
    showHome();
  });

  function showPause() {
    if (state.mode !== 'playing') return;
    state.mode = 'paused';
    adDemand(false, false);
    adDblBtn.hidden = true;
    oTitle.innerHTML = T('PAUSA');
    oSub.textContent = T('A arena espera. Volte quando quiser.');
    oStats.hidden = true;
    oKeys.hidden = false;
    startBtn.textContent = T('CONTINUAR');
    adContBtn.hidden = true;
    showHome();
    overlay.classList.remove('hidden');
  }

  function resumeGame() {
    if (state.mode !== 'paused') return;
    state.mode = 'playing';
    showHome();
    overlay.classList.add('hidden');
  }

  function togglePause() {
    if (state.mode === 'paused') resumeGame();
    else showPause();
  }

  function syncSoundBtn() {
    soundBtn.classList.toggle('muted', muted);
    soundBtn.setAttribute('aria-label', muted ? T('Ligar som') : T('Desligar som'));
  }

  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem('regras.muted', muted ? '1' : '0'); } catch (err) { /* ignore */ }
    syncSoundBtn();
  }

  syncSoundBtn();

  pauseBtn.addEventListener('click', (e) => {
    e.preventDefault();
    ensureAudio();
    togglePause();
  });

  soundBtn.addEventListener('click', (e) => {
    e.preventDefault();
    ensureAudio();
    toggleMute();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.mode === 'playing') showPause();
  });

  // ---------------------------------------------------------------- loop
  if (phaseListEl) {
    phaseListEl.innerHTML = PHASES.map((ph, i) =>
      '<li><b>F' + (i + 1) + '</b><span>' + (ph.goal === 'orbs' ? ph.target + T(' ORBES') : ph.target + T(' SEGUNDOS')) + '</span></li>'
    ).join('');
  }

  resize();
  resetWorld();
  startDemo();
  updateHUD();
  syncOptions();
  updateHints();
  syncHomeButtons();

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
