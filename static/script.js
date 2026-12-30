/* ============================================================
   NEW DAWN — The Boy With Nothing
   A full-color 2D pixel adventure based on the story
   "The Boy With Nothing" (Kael of Brindlewood).
   ============================================================ */
(() => {
  'use strict';

  // ==========================================================
  // 1. CONSTANTS & HELPERS
  // ==========================================================
  const VIEW_W = 960;
  const VIEW_H = 600;
  const TILE = 44;
  const SPR = 44;
  const CELL = 4;
  const T = (n) => n * TILE;
  const SAVE_KEY = 'newdawn_save_v1';
  const MUTE_KEY = 'newdawn_muted_v1';
  const TAU = Math.PI * 2;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const pad2 = (n) => String(n).padStart(2, '0');

  function hash2(x, y) {
    let h = (x | 0) * 374761393 + (y | 0) * 668265263;
    h = (h ^ (h >>> 13)) * 1274126177;
    return Math.abs((h ^ (h >>> 16)) | 0);
  }

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ==========================================================
  // 2. DOM REFERENCES
  // ==========================================================
  const $ = (id) => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const dom = {
    stage: $('stage'), hud: $('hud'), hudChapterNum: $('hudChapterNum'), hudChapterTitle: $('hudChapterTitle'),
    hudArea: $('hudArea'), hudObjective: $('hudObjective'), hudChips: $('hudChips'), areaName: $('areaName'),
    journalBtn: $('journalBtn'), soundBtn: $('soundBtn'), soundIcon: $('soundIcon'), soundLabel: $('soundLabel'),
    battleHud: $('battleHud'), gateHearts: $('gateHearts'), foeCount: $('foeCount'), battleHint: $('battleHint'),
    battleTitle: $('battleTitle'), battleLabelA: $('battleLabelA'), battleLabelB: $('battleLabelB'),
    battleFailEyebrow: $('battleFailEyebrow'), battleFailTitle: $('battleFailTitle'), battleFailText: $('battleFailText'),
    interactPrompt: $('interactPrompt'), interactText: $('interactText'), interactKey: $('interactKey'),
    toasts: $('toasts'), touchControls: $('touchControls'), touchAction: $('touchAction'),
    dialogue: $('dialogue'), dialoguePortraitWrap: $('dialoguePortraitWrap'), portrait: $('portrait'),
    dialogueName: $('dialogueName'), dialogueTag: $('dialogueTag'), dialogueText: $('dialogueText'),
    dialogueHint: $('dialogueHint'), dialogueArrow: $('dialogueArrow'),
    chapterCard: $('chapterCard'), cardEyebrow: $('cardEyebrow'), cardTitle: $('cardTitle'), cardSub: $('cardSub'),
    fade: $('fade'), fadeText: $('fadeText'),
    journal: $('journal'), journalClose: $('journalClose'), journalChapters: $('journalChapters'),
    journalQuestTitle: $('journalQuestTitle'), journalQuestText: $('journalQuestText'), restartBtn: $('restartBtn'),
    battleFail: $('battleFail'), retryBattleBtn: $('retryBattleBtn'),
    titleScreen: $('titleScreen'), startBtn: $('startBtn'), continueBtn: $('continueBtn'),
    titleLeaderboardBtn: $('titleLeaderboardBtn'), titleAccountName: $('titleAccountName'), titleLogoutBtn: $('titleLogoutBtn'),
    leaderboardBtn: $('leaderboardBtn'), logoutBtn: $('logoutBtn'),
    endingScreen: $('endingScreen'), endingStats: $('endingStats'), exploreBtn: $('exploreBtn'), replayBtn: $('replayBtn'),
    endingEyebrow: $('endingEyebrow'), endingTitle: $('endingTitle'), endingSub: $('endingSub'), endingQuote: $('endingQuote'), nextPartBtn: $('nextPartBtn'),
    endingLeaderboardBtn: $('endingLeaderboardBtn'), endingRunStatus: $('endingRunStatus'),
    leaderboard: $('leaderboard'), leaderboardClose: $('leaderboardClose'), leaderboardMe: $('leaderboardMe'), leaderboardList: $('leaderboardList'),
    authScreen: $('authScreen'), authLoginTab: $('authLoginTab'), authRegisterTab: $('authRegisterTab'), authForm: $('authForm'),
    authUsername: $('authUsername'), authPassword: $('authPassword'), authMessage: $('authMessage'), authSubmit: $('authSubmit'), authChecking: $('authChecking'),
  };
  const portraitCtx = dom.portrait.getContext('2d');

  // ==========================================================
  // 3. CHAPTERS, STATE & SAVE
  // ==========================================================
  const CHAPTERS = {
    1: { num: 1, label: 'CHAPTER 1', title: 'The Boy With Nothing', sub: 'Brindlewood · Eldoria', summary: 'A dream on a hilltop, drawn in the dirt with three sticks and a rock.' },
    2: { num: 2, label: 'CHAPTER 2', title: 'The Night Everything Burned', sub: 'Brindlewood · Under Attack', summary: 'Black banners in the dark. Find Mira and escape through the east gate.' },
    3: { num: 3, label: 'CHAPTER 3', title: 'The First Foundation', sub: 'A Clearing Beside the River', summary: 'Three children, a river, and the first stones of something that could last.' },
    4: { num: 4, label: 'CHAPTER 4', title: 'The Kingdom Begins to Rise', sub: 'New Dawn · Six Months Later', summary: 'A settlement becomes a community. A promise becomes a plan.' },
    5: { num: 5, label: 'CHAPTER 5', title: 'The Enemy Returns', sub: 'Blackspire · The Northern Empire', summary: 'A king laughs at a boy. An army marches east.' },
    6: { num: 6, label: 'CHAPTER 6', title: 'The Battle of New Dawn', sub: 'New Dawn · The Eastern Gate', summary: 'Walls, neighbors, and a line that will not break.' },
    7: { num: 7, label: 'CHAPTER 7', title: 'The Secret Beneath the Mountain', sub: 'The Eastern Peaks', summary: 'A grey traveler, an ancient map, and a door hidden behind a waterfall.' },
    8: { num: 8, label: 'CHAPTER 8', title: 'The Greatest Construction Project', sub: 'The Lost Forge · Dawnspire', summary: 'Knowledge older than kingdoms, and a castle built by everyone who believed.' },
    9: { num: 9, label: 'EPILOGUE', title: 'New Dawn', sub: 'Dawnspire · Eldoria', summary: 'The road goes on. A kingdom is only beginning.' },
    10: { num: 10, label: 'PART II · CHAPTER 1', title: 'The Battle of Blackspire', sub: 'Blackspire · The Northern Fortress', summary: 'King Maldrake brings his great army south. Storm the fortress and capture the king himself.' },
    11: { num: 11, label: 'PART II · CHAPTER 2', title: 'The Captive King', sub: 'Dawnspire · The Dungeon', summary: "Maldrake's war is over. Lock the captive king in the cells beneath Dawnspire." },
    12: { num: 12, label: 'PART II · CHAPTER 3', title: 'The Army of the Free', sub: 'New Dawn · South Field', summary: 'Word of the captive king spreads. Welcome the newcomers and forge them into an army.' },
    13: { num: 13, label: 'PART II · EPILOGUE', title: 'New Dawn Rising', sub: 'Dawnspire · Eldoria', summary: 'The Army of New Dawn gathers beneath the golden sun.' },
    14: { num: 14, label: 'PART III · CHAPTER 1', title: 'Ashes of the North', sub: 'Ashvale · The Northern Frontier', summary: 'Someone is burning northern villages under New Dawn’s colors. Find Maren and recover three Ashvale banners.' },
    15: { num: 15, label: 'PART III · CHAPTER 2', title: 'The Frost Gate', sub: 'Frostgate · The Frozen Town', summary: 'Rally three witnesses in Frostgate and confront Chancellor Vex before the town turns against you.' },
    16: { num: 16, label: 'PART III · CHAPTER 3', title: 'The Chancellor’s Lie', sub: 'Frostgate · The Town Square', summary: 'Recover three sealed orders, expose Vex’s forgeries, and win the north with the truth.' },
    17: { num: 17, label: 'PART III · CHAPTER 4', title: 'The Northern Accord', sub: 'Dawnspire · The Courtyard', summary: 'Bring the north home and sign the Northern Accord beneath the banners of New Dawn.' },
    18: { num: 18, label: 'PART IV · CHAPTER 1', title: 'The Vanished Crown', sub: 'Mirrormere · The Lakeshore', summary: 'Meet Neris at the lakeside shrine and gather three Tide Charms to open the Sunken Stair.' },
    19: { num: 19, label: 'PART IV · CHAPTER 2', title: 'The Sunken Sanctum', sub: 'Mirrormere · Beneath the Lake', summary: 'Explore the drowned hall and claim the Pearl, Coral, and Star Sigils from three shrines.' },
    20: { num: 20, label: 'PART IV · CHAPTER 3', title: 'The Keeper’s Oath', sub: 'Mirrormere · The Crown Dais', summary: 'Place the Tide Sigils, hear the Keeper’s oath, and take up the Crown of Dawn.' },
    21: { num: 21, label: 'PART IV · CHAPTER 4', title: 'The Crown We Choose', sub: 'Dawnspire · The Council', summary: 'Return with the crown and promise the people a Dawn Assembly to choose their own ruler.' },
    22: { num: 22, label: 'PART V · CHAPTER 1', title: 'The Storm Fleet', sub: 'Stormcoast · The Broken Shore', summary: 'Light the three Storm Beacons along the coast before General Vargan’s fleet lands.' },
    23: { num: 23, label: 'PART V · CHAPTER 2', title: 'The Battle of the Broken Shore', sub: 'Stormcoast · The Harbor', summary: 'Stand with Garrick and the Army of New Dawn against Vargan and his storm legion.' },
    24: { num: 24, label: 'PART V · CHAPTER 3', title: 'The Captive’s Counsel', sub: 'Dawnspire · The Dungeon', summary: 'Hear King Maldrake’s final words and witness the end of the Northern Empire.' },
    25: { num: 25, label: 'PART V · CHAPTER 4', title: 'The Army of All Eldoria', sub: 'Dawnspire · The Courtyard', summary: 'Gather the leaders of the north, the lake, the army, and New Dawn to call the Dawn Assembly.' },
    26: { num: 26, label: 'PART VI · CHAPTER 1', title: 'The Night Before', sub: 'Dawnspire · Under Lantern Light', summary: 'Speak with five friends on the eve of the Dawn Assembly, then rest at the dais until sunrise.' },
    27: { num: 27, label: 'PART VI · CHAPTER 2', title: 'The Coronation', sub: 'Dawnspire · The Dawn Assembly', summary: 'Kneel before the people who chose you, and be crowned King Kael of New Dawn.' },
    28: { num: 28, label: 'PART VI · CHAPTER 3', title: 'The King’s First Day', sub: 'Dawnspire · A New Reign', summary: 'Walk among your people as king, hear five voices of Eldoria, then address the realm.' },
    29: { num: 29, label: 'PART VI · CHAPTER 4', title: 'New Dawn', sub: 'Dawnspire · The Dawn King', summary: 'The boy with nothing is king at last—and the story belongs to everyone.' },
  };

  function freshFlags() {
    return {
      rowanHill: false, foundMira: false, escaped: false, campTalked: false,
      metDoran: false, metElin: false, metBram: false, rallyDone: false,
      warCouncil: false, prepDoran: false, prepElin: false, prepGuard: false,
      battleWon: false, metAldric: false, forgeDoorOpen: false, castleBuilt: false,
      friends: {}, picked: {}, messengerDone: false,
      part2Started: false, part2March: false, kingCaptured: false, kingImprisoned: false,
      recruits: {}, armyFormed: false,
      part3Started: false, p3_metMaren: false, p3_vexCaught: false, p3_northFreed: false,
      p3_acc_rowan: false, p3_acc_maren: false, p3_acc_garrick: false, part3Done: false,
      part4Started: false, p4_metNeris: false, p4_stairOpen: false, p4_sigilsPlaced: false,
      p4_keeperSpoken: false, crownFound: false, p4_council_rowan: false, p4_council_aldric: false,
      p4_council_mira: false, part4Done: false,
      part5Started: false, p5_ready: false, varganDefeated: false, maldrakeAbdicated: false,
      p5_council_rowan: false, p5_council_garrick: false, p5_council_maren: false,
      p5_council_neris: false, part5Done: false,
      part6Started: false, part6Done: false, kingCrowned: false,
      p6_night_rowan: false, p6_night_mira: false, p6_night_mother: false, p6_night_aldric: false,
      p6_night_garrick: false, p6_day_maren: false, p6_day_neris: false, p6_day_doran: false,
      p6_day_elin: false, p6_day_tessa: false,
      runSubmitted: false,
      dawnlights: {},
    };
  }

  function freshState() {
    return {
      started: false, chapter: 1, areaId: 'brindlewood', flags: freshFlags(),
      stats: { talks: 0, steps: 0, hits: 0, playSeconds: 0 },
    };
  }

  let state = freshState();
  let mode = 'title'; // 'title' | 'explore' | 'battle'
  let world = null;
  let areaCache = {};
  let inputLock = false;
  let journalOpen = false;
  let leaderboardOpen = false;
  let endingOpen = false;
  let authUser = null;
  let authMode = 'login';
  let authBusy = false;
  let runSubmitInFlight = false;
  let runId = 0;
  let timers = [];
  let lastFrame = 0;
  let toastCooldowns = {};

  const player = { x: T(6), y: T(12.9), dir: 'down', moving: false, animTime: 0, frame: 0, speed: 182 };
  const follower = { active: false, defId: 'mira', x: 0, y: 0, dir: 'down', history: [], frame: 0, animTime: 0 };
  const cam = { x: 0, y: 0 };
  const shake = { time: 0, mag: 0, duration: 0 };
  const keys = {};
  const touchDir = { up: false, down: false, left: false, right: false };
  let particles = [];
  let floatTexts = [];
  let interactTarget = null;

  function schedule(fn, ms) {
    const id = window.setTimeout(() => {
      timers = timers.filter((t) => t !== id);
      fn();
    }, ms);
    timers.push(id);
    return id;
  }
  function clearTimers() {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  }

  function currentSaveKey() {
    return authUser ? `${SAVE_KEY}:${String(authUser.username || '').toLowerCase()}` : SAVE_KEY;
  }

  function hasSave() {
    try {
      const raw = localStorage.getItem(currentSaveKey());
      if (!raw) return false;
      const data = JSON.parse(raw);
      return !!(data && data.v === 1 && data.chapter >= 1 && data.chapter <= 29 && data.areaId);
    } catch (err) { return false; }
  }

  function readSave() {
    try {
      const raw = localStorage.getItem(currentSaveKey());
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.v !== 1 || !data.areaId) return null;
      return data;
    } catch (err) { return null; }
  }

  function save() {
    if (!state.started) return;
    try {
      localStorage.setItem(currentSaveKey(), JSON.stringify({
        v: 1, chapter: state.chapter, areaId: state.areaId, flags: state.flags, stats: state.stats,
        x: Math.round(player.x), y: Math.round(player.y), dir: player.dir,
      }));
      dom.continueBtn.classList.remove('is-hidden');
    } catch (err) { /* storage is optional */ }
  }

  function mergeLoadedState(data) {
    const next = freshState();
    next.started = true;
    next.chapter = clamp(Number(data.chapter) || 1, 1, 29);
    next.areaId = ['brindlewood', 'newdawn', 'mountain', 'lostforge', 'blackspire', 'dungeon', 'ashvale', 'frostgate', 'lakeshore', 'sunken', 'stormcoast'].includes(data.areaId) ? data.areaId : 'brindlewood';
    next.flags = Object.assign(freshFlags(), data.flags || {});
    next.flags.friends = Object.assign({}, (data.flags && data.flags.friends) || {});
    next.flags.picked = Object.assign({}, (data.flags && data.flags.picked) || {});
    next.flags.recruits = Object.assign({}, (data.flags && data.flags.recruits) || {});
    next.flags.dawnlights = Object.assign({}, (data.flags && data.flags.dawnlights) || {});
    next.stats = Object.assign({ talks: 0, steps: 0, hits: 0, playSeconds: 0 }, data.stats || {});
    return next;
  }

  // ==========================================================
  // 4. AUDIO — SMALL WEB-AUDIO CHIPTUNE SFX
  // ==========================================================
  const Sound = (() => {
    let audio = null;
    let muted = false;
    try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (err) { /* ignore */ }

    function ensure() {
      if (!audio) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { audio = new AC(); } catch (err) { return null; }
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      return audio;
    }

    function tone(freq, dur, type, vol, delay, slideTo) {
      if (muted) return;
      const ac = ensure();
      if (!ac) return;
      const t0 = ac.currentTime + (delay || 0);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.04), t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain); gain.connect(ac.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.04);
    }

    function noise(dur, vol, delay) {
      if (muted) return;
      const ac = ensure();
      if (!ac) return;
      const t0 = ac.currentTime + (delay || 0);
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(vol || 0.05, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(gain); gain.connect(ac.destination);
      src.start(t0);
    }

    return {
      init() { if (!muted) ensure(); },
      isMuted() { return muted; },
      setMuted(v) {
        muted = !!v;
        try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (err) { /* ignore */ }
        if (!muted) ensure();
      },
      ui() { tone(660, 0.06, 'square', 0.035); tone(880, 0.07, 'square', 0.028, 0.05); },
      blip() { tone(520, 0.045, 'triangle', 0.022); },
      talk() { tone(440, 0.05, 'triangle', 0.032); tone(554, 0.06, 'triangle', 0.026, 0.045); },
      pickup() { tone(523, 0.09, 'square', 0.04); tone(659, 0.09, 'square', 0.04, 0.08); tone(880, 0.14, 'square', 0.036, 0.16); },
      door() { noise(0.25, 0.045); tone(110, 0.35, 'sawtooth', 0.04, 0.05, 55); },
      doorOpen() { tone(196, 0.3, 'sine', 0.05); tone(294, 0.4, 'sine', 0.045, 0.2); tone(392, 0.6, 'sine', 0.04, 0.42); noise(0.5, 0.045); },
      swing() { noise(0.09, 0.035); tone(320, 0.08, 'triangle', 0.028, 0, 140); },
      hit() { noise(0.09, 0.06); tone(160, 0.1, 'square', 0.05, 0, 70); },
      hurt() { tone(180, 0.2, 'sawtooth', 0.06, 0, 70); noise(0.18, 0.05); },
      boom() { noise(0.55, 0.09); tone(90, 0.5, 'sine', 0.08, 0, 36); },
      card() { tone(220, 0.35, 'sine', 0.05); tone(330, 0.45, 'sine', 0.04, 0.14); tone(440, 0.6, 'sine', 0.035, 0.28); },
      win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'square', 0.04, i * 0.13)); },
      fanfare() {
        [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.26, 'square', 0.04, i * 0.16));
        tone(262, 0.9, 'triangle', 0.035, 0.2);
      },
    };
  })();

  // ==========================================================
  // 5. CHARACTERS — 44×44 PIXEL SPRITES (11×11 GRID × 4PX)
  // ==========================================================
  const CHARMAP = { H: 'hair', h: 'hairShade', S: 'skin', s: 'skinShade', E: 'eye', M: 'mouth', C: 'cloth', c: 'clothShade', T: 'trim', t: 'trimShade', B: 'boots', A: 'accent' };

  const TEMPLATES = {
    down: [
      ['....HHH....', '...HHHHH...', '..HHHHHHH..', '.HHHHHHHHH.', '.HHSSSSSHH.', '.HSSESSESH.', '..HSSMSSH..', '..CCCTCCC..', '.SCCCTCCCS.', '..cCCCCCc..', '..BB...BB..'],
      ['....HHH....', '...HHHHH...', '..HHHHHHH..', '.HHHHHHHHH.', '.HHSSSSSHH.', '.HSSESSESH.', '..HSSMSSH..', '..CCCTCCC..', '.SCCCTCCCS.', '..cCCCCCc..', '.BB.....BB.'],
    ],
    up: [
      ['....HHH....', '...HHHHH...', '..HHHHHHH..', '.HHHHHHHHH.', '.HHHHHHHHH.', '.HHhhhhhHH.', '..HhhhhhH..', '..CCCTCCC..', '.SCCCTCCCS.', '..cCCCCCc..', '..BB...BB..'],
      ['....HHH....', '...HHHHH...', '..HHHHHHH..', '.HHHHHHHHH.', '.HHHHHHHHH.', '.HHhhhhhHH.', '..HhhhhhH..', '..CCCTCCC..', '.SCCCTCCCS.', '..cCCCCCc..', '.BB.....BB.'],
    ],
    side: [
      ['...HHHHH...', '..HHHHHHH..', '.HHHHHHHHH.', '.HHHHSSSS..', '.HHHSSESS..', '.HHSSSSSS..', '..HSSSSM...', '..CCCCCT...', '..CCCCSS...', '..cCCCCc...', '..BB..BB...'],
      ['...HHHHH...', '..HHHHHHH..', '.HHHHHHHHH.', '.HHHHSSSS..', '.HHHSSESS..', '.HHSSSSSS..', '..HSSSSM...', '..CCCCCT...', '..CCCCSS...', '..cCCCCc...', '...BB.BB...'],
    ],
  };

  const CHARS = {
    kael: { name: 'Kael', styles: ['scarf'], hair: '#70452a', hairShade: '#4b2c1a', hairHi: '#9a643d', skin: '#f2c38f', skinShade: '#cf9565', eye: '#2a1912', mouth: '#a35b48', cloth: '#2f70a4', clothShade: '#1f4f79', trim: '#f2c14e', trimShade: '#b58127', boots: '#4c3020', accent: '#d94f3d' },
    rowan: { name: 'Rowan', styles: ['scarf', 'scout'], hair: '#9a4a27', hairShade: '#6b3018', hairHi: '#c26a3a', skin: '#efbf8c', skinShade: '#cc9162', eye: '#2a1912', mouth: '#9d5545', cloth: '#3f7d4f', clothShade: '#2b5a38', trim: '#e7c36a', trimShade: '#b28c3c', boots: '#46301f', accent: '#d6a23f' },
    mira: { name: 'Mira', styles: ['longhair', 'dress'], hair: '#e3b84e', hairShade: '#b8872f', hairHi: '#f7dc86', skin: '#f7cda0', skinShade: '#d79f70', eye: '#2a1912', mouth: '#b35c5c', cloth: '#bd5b8c', clothShade: '#8c3c67', trim: '#f8e3b4', trimShade: '#c9a66e', boots: '#6d3d4d', accent: '#f3c85a' },
    mother: { name: 'Mother', styles: ['longhair', 'scarf'], hair: '#6b452e', hairShade: '#47301f', hairHi: '#8c6041', skin: '#f0c090', skinShade: '#cd9668', eye: '#2a1912', mouth: '#9e5649', cloth: '#8d5c6c', clothShade: '#673f4e', trim: '#e7cfa1', trimShade: '#b59b6b', boots: '#4a3126', accent: '#c96b48' },
    doran: { name: 'Doran', styles: ['beard', 'apron'], hair: '#a3a7ad', hairShade: '#6d727a', hairHi: '#c9ccd0', skin: '#dfaa7d', skinShade: '#b57f58', eye: '#261914', mouth: '#7e4b3c', cloth: '#6a4a32', clothShade: '#46301f', trim: '#c2c8cf', trimShade: '#7e8791', boots: '#38261c', accent: '#8c5a36' },
    elin: { name: 'Elin', styles: ['longhair'], hair: '#b8452d', hairShade: '#7e2d1e', hairHi: '#dc6b49', skin: '#f4c69a', skinShade: '#cf986b', eye: '#2a1912', mouth: '#a8564c', cloth: '#2f8b8a', clothShade: '#1f6365', trim: '#f5e2b4', trimShade: '#c5a66f', boots: '#4f3428', accent: '#f0c35a' },
    bram: { name: 'Bram', styles: ['hat'], hair: '#d8b158', hairShade: '#a67f36', hairHi: '#f0d07c', skin: '#e8b283', skinShade: '#c28a5c', eye: '#2a1912', mouth: '#96513f', cloth: '#6c7d3a', clothShade: '#4b5a28', trim: '#d6a24c', trimShade: '#a3742f', boots: '#4b3322', accent: '#a64b36' },
    aldric: { name: 'Aldric', styles: ['beard', 'longhair', 'scarf'], hair: '#b6b5b0', hairShade: '#7f7f7c', hairHi: '#dedbd2', skin: '#e9bd93', skinShade: '#c29067', eye: '#261914', mouth: '#8b5344', cloth: '#46536e', clothShade: '#2e3850', trim: '#d9c38e', trimShade: '#a68c5a', boots: '#332a2c', accent: '#8e6fb0' },
    vargan: { name: 'General Vargan', styles: ['helmet', 'pauldrons', 'scarf'], hair: '#5a6074', hairShade: '#363b4c', hairHi: '#858ba0', skin: '#c99772', skinShade: '#9f6f51', eye: '#1b1418', mouth: '#7a433a', cloth: '#2a2d3b', clothShade: '#1b1d28', trim: '#8f3038', trimShade: '#5a1c22', boots: '#171922', accent: '#d23b3b' },
    maldrake: { name: 'King Maldrake', styles: ['crown', 'scarf'], hair: '#2c2529', hairShade: '#171317', hairHi: '#4a3f45', skin: '#dcb393', skinShade: '#b48868', eye: '#1b1116', mouth: '#7d403d', cloth: '#2b1e2e', clothShade: '#19111d', trim: '#b53a45', trimShade: '#7b222e', boots: '#161018', accent: '#f2c14e' },
    soldier: { name: 'Black Banner Soldier', styles: ['helmet', 'pauldrons'], hair: '#555b6c', hairShade: '#343846', hairHi: '#7b8296', skin: '#c99a78', skinShade: '#9f7254', eye: '#161215', mouth: '#7c463d', cloth: '#2f3240', clothShade: '#1d1f2b', trim: '#9e333b', trimShade: '#671f27', boots: '#181a23', accent: '#c23737' },
    guard: { name: 'Young Guard', styles: ['helmet', 'pauldrons'], hair: '#aeb6c2', hairShade: '#727c8c', hairHi: '#dbe1e9', skin: '#efc097', skinShade: '#c8936a', eye: '#231712', mouth: '#9d5747', cloth: '#48566d', clothShade: '#303c51', trim: '#3f7fbd', trimShade: '#285686', boots: '#2c323e', accent: '#5aa9e6' },
    messenger: { name: 'Messenger', styles: ['scarf'], hair: '#4d3a2f', hairShade: '#2f231d', hairHi: '#6f5747', skin: '#e4b48b', skinShade: '#bf8c65', eye: '#241712', mouth: '#8d5042', cloth: '#6a4d8a', clothShade: '#483260', trim: '#e6c47a', trimShade: '#b08d48', boots: '#3b2a2e', accent: '#3f9c89' },
    villager_a: { name: 'Villager', styles: ['scarf'], hair: '#5a3d2c', hairShade: '#3a261b', hairHi: '#7d5941', skin: '#edbd8e', skinShade: '#c69062', eye: '#281912', mouth: '#95503f', cloth: '#b46a3c', clothShade: '#82492a', trim: '#f0d59a', trimShade: '#bea16a', boots: '#473022', accent: '#5a8f6a' },
    villager_b: { name: 'Villager', styles: ['longhair'], hair: '#3d2c25', hairShade: '#261b17', hairHi: '#60483d', skin: '#d7a67e', skinShade: '#b07f5a', eye: '#231611', mouth: '#86483e', cloth: '#4f7d8a', clothShade: '#365b67', trim: '#ead7ae', trimShade: '#b8a47a', boots: '#3b2d27', accent: '#e2a95a' },
    villager_c: { name: 'Villager', styles: [], hair: '#8a6a45', hairShade: '#5d462d', hairHi: '#b08c61', skin: '#f0c398', skinShade: '#c9966b', eye: '#281912', mouth: '#9b5647', cloth: '#7c8f4d', clothShade: '#586833', trim: '#e9c886', trimShade: '#b6995d', boots: '#4a3525', accent: '#c7654f' },
    villager_d: { name: 'Villager', styles: ['scarf'], hair: '#2f2622', hairShade: '#1b1614', hairHi: '#4e3f37', skin: '#d9a577', skinShade: '#b38055', eye: '#231612', mouth: '#89493d', cloth: '#a85a40', clothShade: '#743a29', trim: '#e9cf9c', trimShade: '#b49b6b', boots: '#3e2a20', accent: '#e6b25a' },
    villager_e: { name: 'Villager', styles: ['longhair'], hair: '#c9a45c', hairShade: '#97773c', hairHi: '#e8cd88', skin: '#f2c69b', skinShade: '#cc986d', eye: '#281912', mouth: '#a1584d', cloth: '#4a7f8a', clothShade: '#315c66', trim: '#f0e0b6', trimShade: '#bfa87a', boots: '#423328', accent: '#7bd67a' },
    garrick: { name: 'Garrick', styles: ['beard', 'pauldrons', 'scarf'], hair: '#7c7a74', hairShade: '#54534f', hairHi: '#a6a39b', skin: '#e0b088', skinShade: '#b98a66', eye: '#221815', mouth: '#8a4f42', cloth: '#3a5e86', clothShade: '#26425f', trim: '#d9b45a', trimShade: '#9a7a34', boots: '#2a2a33', accent: '#c94b4b' },
    tessa: { name: 'Tessa', styles: ['longhair', 'apron'], hair: '#7b4a32', hairShade: '#522f1f', hairHi: '#a56c4c', skin: '#f0c096', skinShade: '#c9966c', eye: '#261813', mouth: '#a25a50', cloth: '#4f7f63', clothShade: '#345a45', trim: '#efe0b6', trimShade: '#bcaa7c', boots: '#4a3529', accent: '#f2e6c8' },
    nia: { name: 'Nia', styles: ['longhair', 'scout', 'scarf'], hair: '#2f2622', hairShade: '#1b1614', hairHi: '#4d3f36', skin: '#c98f63', skinShade: '#a57048', eye: '#1c1310', mouth: '#8a4c3f', cloth: '#5d7040', clothShade: '#3f4e2b', trim: '#e8c15e', trimShade: '#a8873a', boots: '#3a2a1e', accent: '#3fa39a' },
    oren: { name: 'Oren', styles: ['beard', 'hat', 'apron'], hair: '#a9713f', hairShade: '#754a28', hairHi: '#c98f57', skin: '#d9a67c', skinShade: '#b38157', eye: '#231712', mouth: '#7f4739', cloth: '#8a5033', clothShade: '#5e3520', trim: '#d9d2c2', trimShade: '#9d978a', boots: '#38251b', accent: '#e6c27a' },
    army: { name: 'Soldier of New Dawn', styles: ['helmet', 'pauldrons'], hair: '#8f9aab', hairShade: '#5f6877', hairHi: '#c2ccd9', skin: '#e7b98d', skinShade: '#c29168', eye: '#221713', mouth: '#965246', cloth: '#2f6ba5', clothShade: '#1f4a77', trim: '#f2c14e', trimShade: '#b5832c', boots: '#262c38', accent: '#ffe08a' },
    royal_guard: { name: 'Royal Guard', styles: ['helmet', 'pauldrons', 'scarf'], hair: '#4a4654', hairShade: '#2c2934', hairHi: '#6e6a7c', skin: '#cfa07c', skinShade: '#a67a59', eye: '#171216', mouth: '#7c463d', cloth: '#2a2533', clothShade: '#18151f', trim: '#a52e38', trimShade: '#6d1c24', boots: '#14121a', accent: '#d24a4a' },
    maldrake_prisoner: { name: 'Maldrake', styles: ['beard', 'longhair'], hair: '#9a958e', hairShade: '#6a655f', hairHi: '#c4bfb6', skin: '#d3aa8b', skinShade: '#ad8466', eye: '#1b1116', mouth: '#7d403d', cloth: '#6b6670', clothShade: '#4a4650', trim: '#9b8f7c', trimShade: '#6f6556', boots: '#2c2830', accent: '#8a3036' },
    kael_king: { name: 'King Kael', styles: ['scarf', 'crown'], hair: '#70452a', hairShade: '#4b2c1a', hairHi: '#9a643d', skin: '#f2c38f', skinShade: '#cf9565', eye: '#2a1912', mouth: '#a35b48', cloth: '#2f5fa4', clothShade: '#1f3f79', trim: '#f7d36a', trimShade: '#b88a2b', boots: '#3d2a20', accent: '#e0b44a' },
    maren: { name: 'Maren', styles: ['longhair', 'scarf'], hair: '#3b2a2e', hairShade: '#24181b', hairHi: '#5c4348', skin: '#e8b58b', skinShade: '#c48f66', eye: '#221512', mouth: '#8f4f40', cloth: '#6f4a2c', clothShade: '#4c311c', trim: '#e6b95a', trimShade: '#b08736', boots: '#342419', accent: '#c94b3e' },
    vex: { name: 'Chancellor Vex', styles: ['longhair', 'scarf'], hair: '#bfc3cc', hairShade: '#858a96', hairHi: '#e2e5ea', skin: '#e3c3ab', skinShade: '#bd987f', eye: '#1b1418', mouth: '#834a45', cloth: '#4b2f5e', clothShade: '#2f1b3d', trim: '#d9b45a', trimShade: '#9c7b34', boots: '#211827', accent: '#8c2f4a' },
    torvin: { name: 'Torvin', styles: ['beard', 'apron'], hair: '#7a5a44', hairShade: '#523a2a', hairHi: '#a17e63', skin: '#dfa97e', skinShade: '#b88158', eye: '#241712', mouth: '#7e473a', cloth: '#355b7a', clothShade: '#223e56', trim: '#d7d2c4', trimShade: '#9d988b', boots: '#2e2520', accent: '#c9853f' },
    yrsa: { name: 'Yrsa', styles: ['longhair', 'apron'], hair: '#b9a27a', hairShade: '#887451', hairHi: '#dcc9a4', skin: '#f0c6a2', skinShade: '#cc9b77', eye: '#261813', mouth: '#9e564d', cloth: '#2f7f6e', clothShade: '#1e5a4e', trim: '#f1e3bf', trimShade: '#c2af85', boots: '#3d3029', accent: '#e9c46a' },
    fenn: { name: 'Captain Fenn', styles: ['helmet', 'pauldrons', 'scarf'], hair: '#8d96a8', hairShade: '#5c6578', hairHi: '#b8c1d2', skin: '#e6b88f', skinShade: '#c18f66', eye: '#221612', mouth: '#915044', cloth: '#34567b', clothShade: '#203a58', trim: '#e2b85c', trimShade: '#a17c34', boots: '#242a35', accent: '#6fb7e8' },
    neris: { name: 'Neris', styles: ['longhair', 'dress', 'scarf'], hair: '#2fa7a8', hairShade: '#1c6f78', hairHi: '#7fe3de', skin: '#efc7a4', skinShade: '#c79772', eye: '#172326', mouth: '#9b5853', cloth: '#1f7f96', clothShade: '#13576b', trim: '#ffe6a3', trimShade: '#c5a35b', boots: '#1c3d49', accent: '#ffd66b' },
    brann: { name: 'Brann', styles: ['beard', 'hat', 'scarf'], hair: '#8c6a48', hairShade: '#5d442c', hairHi: '#b8936a', skin: '#e2ad82', skinShade: '#bb855d', eye: '#221512', mouth: '#814a3c', cloth: '#2d6a86', clothShade: '#1b4860', trim: '#e6c56d', trimShade: '#aa8a3f', boots: '#2b2622', accent: '#d9584a' },
    keeper: { name: 'The Keeper', styles: ['longhair', 'scarf', 'crown'], hair: '#9fe8e6', hairShade: '#4aa6b5', hairHi: '#e8fffc', skin: '#bfe9ea', skinShade: '#7bbfc7', eye: '#0f3a4a', mouth: '#4f9aa3', cloth: '#2a6f86', clothShade: '#18495c', trim: '#ffe6a3', trimShade: '#b99a52', boots: '#173c4a', accent: '#fff0b8' },
  };

  const spriteCache = {};

  function buildSpriteCanvas(defId, dir, frame) {
    const def = CHARS[defId] || CHARS.villager_a;
    const pal = {};
    Object.keys(CHARMAP).forEach((k) => { pal[k] = def[CHARMAP[k]]; });
    const rows = TEMPLATES[dir][frame];
    const grid = rows.map((row) => row.split('').map((ch) => (ch === '.' ? null : pal[ch] || null)));
    const put = (x, y, key) => { if (x >= 0 && x < 11 && y >= 0 && y < 11) grid[y][x] = def[key]; };
    const styles = def.styles || [];
    put(4, 1, 'hairHi'); put(5, 1, 'hairHi'); put(3, 2, 'hairHi');
    if (styles.includes('longhair')) {
      if (dir === 'side') { put(1, 6, 'hair'); put(2, 6, 'hair'); put(1, 7, 'hairShade'); put(1, 8, 'hairShade'); }
      else { put(1, 7, 'hair'); put(9, 7, 'hair'); put(0, 8, 'hairShade'); put(10, 8, 'hairShade'); }
    }
    if (styles.includes('scarf')) {
      if (dir === 'down') { put(2, 7, 'accent'); put(3, 7, 'accent'); put(7, 7, 'accent'); put(8, 7, 'accent'); put(8, 8, 'accent'); }
      else if (dir === 'up') { for (let x = 2; x <= 8; x++) put(x, 7, 'accent'); put(3, 8, 'accent'); }
      else { put(2, 7, 'accent'); put(3, 7, 'accent'); put(4, 7, 'accent'); put(2, 8, 'accent'); }
    }
    if (styles.includes('scout')) { put(7, 1, 'accent'); put(8, 0, 'accent'); put(8, 1, 'trim'); }
    if (styles.includes('helmet')) {
      if (dir === 'side') { put(5, 0, 'accent'); put(6, 1, 'accent'); put(2, 3, 'trimShade'); }
      else { put(5, 0, 'accent'); put(6, 1, 'accent'); put(1, 4, 'trimShade'); put(9, 4, 'trimShade'); if (dir === 'up') { put(5, 1, 'accent'); put(4, 0, 'accent'); } }
    }
    if (styles.includes('pauldrons')) {
      if (dir === 'side') { put(1, 7, 'trim'); put(1, 8, 'trimShade'); put(2, 7, 'trimShade'); }
      else { put(1, 7, 'trim'); put(9, 7, 'trim'); put(0, 8, 'trimShade'); put(10, 8, 'trimShade'); }
    }
    if (styles.includes('hat')) {
      for (let x = 0; x <= 10; x++) put(x, 2, 'hairHi');
      put(0, 2, 'hairShade'); put(10, 2, 'hairShade'); put(5, 1, 'accent'); put(4, 2, 'hairShade'); put(6, 2, 'hairShade');
    }
    if (styles.includes('beard')) {
      if (dir === 'down') { put(3, 6, 'hairShade'); put(4, 6, 'hairShade'); put(6, 6, 'hairShade'); put(7, 6, 'hairShade'); }
      else if (dir === 'side') { put(3, 6, 'hairShade'); put(4, 6, 'hairShade'); put(5, 6, 'hairShade'); }
    }
    if (styles.includes('crown')) {
      if (dir === 'side') { put(3, 0, 'accent'); put(4, 0, 'accent'); put(5, 0, 'accent'); put(6, 0, 'accent'); put(3, 1, 'accent'); put(6, 1, 'accent'); put(5, 1, 'cloth'); }
      else { for (let x = 3; x <= 7; x++) put(x, 0, 'accent'); put(3, 1, 'accent'); put(7, 1, 'accent'); put(5, 1, 'accent'); put(4, 1, 'hair'); }
    }
    if (styles.includes('apron')) {
      if (dir === 'side') { put(3, 8, 'accent'); put(4, 8, 'accent'); put(3, 9, 'accent'); put(4, 9, 'accent'); }
      else { put(4, 8, 'accent'); put(5, 8, 'trim'); put(6, 8, 'accent'); put(4, 9, 'accent'); put(5, 9, 'accent'); put(6, 9, 'accent'); }
    }
    if (styles.includes('dress')) {
      if (dir === 'side') {
        if (frame === 0) { for (let x = 2; x <= 7; x++) put(x, 10, 'cloth'); put(3, 10, 'boots'); put(6, 10, 'boots'); }
        else { for (let x = 3; x <= 8; x++) put(x, 10, 'cloth'); put(4, 10, 'boots'); put(7, 10, 'boots'); }
      } else {
        if (frame === 0) { for (let x = 2; x <= 8; x++) put(x, 10, 'cloth'); put(3, 10, 'boots'); put(7, 10, 'boots'); }
        else { for (let x = 1; x <= 9; x++) put(x, 10, 'cloth'); put(2, 10, 'boots'); put(8, 10, 'boots'); }
        put(2, 9, 'clothShade'); put(8, 9, 'clothShade');
      }
    }
    const c = document.createElement('canvas');
    c.width = SPR; c.height = SPR;
    const g = c.getContext('2d');
    for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
      if (grid[y][x]) { g.fillStyle = grid[y][x]; g.fillRect(x * CELL, y * CELL, CELL, CELL); }
    }
    return c;
  }

  function getSprite(defId, dir, frame) {
    const realDir = dir === 'left' || dir === 'right' ? 'side' : dir;
    const key = `${defId}|${realDir}|${frame}`;
    if (!spriteCache[key]) spriteCache[key] = buildSpriteCanvas(defId, realDir, frame);
    return spriteCache[key];
  }

  function drawCharacterSprite(g, defId, dir, frame, x, y, scale, bob) {
    const src = getSprite(defId, dir, frame);
    const s = scale || 1;
    const w = SPR * s, h = SPR * s;
    const px = Math.round(x - w / 2);
    const py = Math.round(y - h - (bob || 0));
    if (dir === 'left') {
      g.save(); g.translate(px + w, py); g.scale(-1, 1); g.drawImage(src, 0, 0, w, h); g.restore();
    } else {
      g.drawImage(src, px, py, w, h);
    }
  }

  function drawCharacterShadow(g, x, y, scale) {
    const w = 26 * (scale || 1);
    g.fillStyle = 'rgba(10, 16, 22, 0.28)';
    g.fillRect(Math.round(x - w / 2 - 3), Math.round(y - 5), Math.round(w + 6), 7);
    g.fillRect(Math.round(x - w / 2), Math.round(y - 8), Math.round(w), 11);
  }

  // ==========================================================
  // 6. PIXEL PRIMITIVES
  // ==========================================================
  function pixelBlob(g, cx, cy, rx, ry, color, step) {
    const s = step || 4;
    g.fillStyle = color;
    const top = Math.round((cy - ry) / s) * s;
    const bottom = Math.round((cy + ry) / s) * s;
    for (let yy = top; yy < bottom; yy += s) {
      const dy = ((yy + s / 2) - cy) / ry;
      if (Math.abs(dy) >= 1) continue;
      const half = Math.sqrt(1 - dy * dy) * rx;
      const x0 = Math.round((cx - half) / s) * s;
      const x1 = Math.round((cx + half) / s) * s;
      if (x1 > x0) g.fillRect(x0, yy, x1 - x0, s);
    }
  }

  function drawPixelText(g, text, x, y, size, color, align, outline) {
    g.save();
    g.font = `${size || 10}px "Press Start 2P", "Courier New", monospace`;
    g.textAlign = align || 'center';
    g.textBaseline = 'middle';
    if (outline) {
      g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = outline; g.strokeText(text, x, y);
    }
    g.fillStyle = color || '#fff3d6';
    g.fillText(text, x, y);
    g.restore();
  }

  // ==========================================================
  // 7. SPEAKERS & DIALOGUE HELPERS
  // ==========================================================
  const SPEAKERS = {
    'Kael': { def: 'kael', color: '#ffd66b', tag: 'New Dawn', bg: ['#315a86', '#172c4c'] },
    'Rowan': { def: 'rowan', color: '#a9e6a4', tag: 'Scout of New Dawn', bg: ['#2f5f47', '#173328'] },
    'Mira': { def: 'mira', color: '#ffb0d0', tag: "Kael's Sister", bg: ['#6a3b64', '#33203f'] },
    'Mother': { def: 'mother', color: '#f2c7a8', tag: 'Brindlewood', bg: ['#5e3d4e', '#2e2132'] },
    'Doran': { def: 'doran', color: '#d8dde6', tag: 'Blacksmith', bg: ['#56463a', '#2a2320'] },
    'Elin': { def: 'elin', color: '#8de3df', tag: 'Builder', bg: ['#27575e', '#152e38'] },
    'Bram': { def: 'bram', color: '#e8d284', tag: 'Farmer', bg: ['#566333', '#2a3320'] },
    'Aldric': { def: 'aldric', color: '#d8cdf0', tag: 'Traveler in Grey', bg: ['#3f4763', '#20263b'] },
    'General Vargan': { def: 'vargan', color: '#ff9a8c', tag: 'Black Banner Army', bg: ['#472732', '#20131c'], dark: true },
    'King Maldrake': { def: 'maldrake', color: '#ff8f87', tag: 'Ruler of the Northern Empire', bg: ['#3c1d2a', '#180d17'], dark: true },
    'Maldrake': { def: 'maldrake_prisoner', color: '#ff9d8d', tag: 'Prisoner of New Dawn', bg: ['#3a2230', '#170f18'], dark: true },
    'Garrick': { def: 'garrick', color: '#bcd7ff', tag: 'Former Imperial Captain', bg: ['#33455e', '#1b2638'] },
    'Tessa': { def: 'tessa', color: '#c8f0b4', tag: 'Healer of the North', bg: ['#37573f', '#1d3027'] },
    'Nia': { def: 'nia', color: '#ffd9a0', tag: 'Huntress', bg: ['#4d4630', '#26231a'] },
    'Oren': { def: 'oren', color: '#f0c7a0', tag: 'Master Smith', bg: ['#5b3f33', '#2a1e1a'] },
    'Messenger': { def: 'messenger', color: '#d8c3f5', tag: 'Royal Messenger', bg: ['#463560', '#221a34'] },
    'Young Guard': { def: 'guard', color: '#a7d8ff', tag: 'Guard of New Dawn', bg: ['#2b4462', '#17273d'] },
    'Maren': { def: 'maren', color: '#ffd0a8', tag: 'Leader of the North', bg: ['#5f3f33', '#2c1f1c'] },
    'Chancellor Vex': { def: 'vex', color: '#cdb3ff', tag: 'Chancellor of the Old Empire', bg: ['#3b2a54', '#1e1630'], dark: true },
    'Torvin': { def: 'torvin', color: '#f0c9a2', tag: 'Smith of Frostgate', bg: ['#3d4c60', '#1d2635'] },
    'Yrsa': { def: 'yrsa', color: '#b8f1dc', tag: 'Healer of Frostgate', bg: ['#2f5a54', '#17302f'] },
    'Captain Fenn': { def: 'fenn', color: '#b9d7ff', tag: 'Gate Captain', bg: ['#2f4666', '#17263c'] },
    'Neris': { def: 'neris', color: '#8ff4ee', tag: 'Keeper of the Lake', bg: ['#1e5a70', '#0e2c3d'] },
    'Brann': { def: 'brann', color: '#ffd9a2', tag: 'Ferry Captain', bg: ['#2c536a', '#142b3a'] },
    'Keeper': { def: 'keeper', color: '#c8fffb', tag: 'Keeper of the Sanctum', bg: ['#1d6a80', '#0b3446'] },
    'King Kael': { def: 'kael_king', color: '#ffe08a', tag: 'King of New Dawn', bg: ['#3c5f96', '#1a2d52'] },
    'Soldier of New Dawn': { def: 'army', color: '#bcd7ff', tag: 'Army of New Dawn', bg: ['#2c4a6e', '#172a44'] },
    'Soldier': { def: 'soldier', color: '#ffb3ab', tag: 'Black Banner Army', bg: ['#3c2630', '#1c131b'], dark: true },
    'Villager': { def: 'villager_a', color: '#f0d7af', tag: 'New Dawn', bg: ['#4d4334', '#26211d'] },
    'Narrator': null,
  };

  const L = (speaker, text) => ({ speaker, text });
  const N = (text) => ({ speaker: 'Narrator', text });
  const D = (speaker, text) => ({ speaker, text, dark: true });

  // ==========================================================
  // 8. DIALOGUE SYSTEM
  // ==========================================================
  const dialogue = { active: false, lines: [], index: 0, chars: 0, full: '', timer: 0, onComplete: null };

  function drawPortrait(speaker) {
    const sp = SPEAKERS[speaker];
    const g = portraitCtx;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 88, 88);
    if (!sp) return;
    const bg = sp.bg || ['#334b78', '#1a2a49'];
    g.fillStyle = bg[1]; g.fillRect(0, 0, 88, 88);
    g.fillStyle = bg[0];
    for (let i = 0; i < 6; i++) g.fillRect(0, i * 16, 88 - i * 10, 8);
    g.fillStyle = 'rgba(255,255,255,0.07)';
    g.fillRect(0, 0, 88, 3); g.fillRect(8, 10, 3, 3); g.fillRect(72, 18, 4, 4); g.fillRect(62, 6, 3, 3); g.fillRect(18, 70, 4, 4);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(18, 78, 52, 6);
    const def = (sp.def === 'kael' && state.flags.kingCrowned) ? 'kael_king' : sp.def;
    g.drawImage(getSprite(def, 'down', 0), 0, 0, 88, 88);
  }

  function applyDialogueClasses(speaker, dark) {
    const sp = SPEAKERS[speaker];
    dom.dialogue.classList.toggle('dialogue--narrator', speaker === 'Narrator');
    dom.dialogue.classList.toggle('dialogue--dark', !!(dark || (sp && sp.dark)));
    dom.dialogueName.style.color = sp ? sp.color : '#d9c8a5';
    dom.dialogueTag.textContent = sp && sp.tag ? sp.tag : '';
    if (sp) drawPortrait(speaker); else portraitCtx.clearRect(0, 0, 88, 88);
  }

  function showDialogueLine() {
    const line = dialogue.lines[dialogue.index];
    if (!line) return;
    applyDialogueClasses(line.speaker, line.dark);
    dom.dialogueName.textContent = line.speaker;
    dialogue.full = line.text;
    dialogue.chars = 0;
    dom.dialogueText.textContent = '';
    dom.dialogueArrow.classList.add('is-typing');
    dom.dialogueHint.textContent = 'E / CLICK TO CONTINUE';
    Sound.blip();
  }

  function startDialogue(lines, onComplete) {
    if (!lines || !lines.length) { if (onComplete) onComplete(); return; }
    dialogue.active = true;
    dialogue.lines = lines;
    dialogue.index = 0;
    dialogue.onComplete = onComplete || null;
    clearMoveKeys();
    dom.dialogue.classList.remove('is-hidden');
    hideInteractPrompt();
    updateTouchActionLabel();
    showDialogueLine();
  }

  function revealDialogueLine() {
    dialogue.chars = dialogue.full.length;
    dom.dialogueText.textContent = dialogue.full;
    dom.dialogueArrow.classList.remove('is-typing');
  }

  function advanceDialogue() {
    if (!dialogue.active) return;
    if (dialogue.chars < dialogue.full.length) { revealDialogueLine(); return; }
    if (dialogue.index < dialogue.lines.length - 1) {
      dialogue.index += 1; showDialogueLine(); Sound.blip();
    } else {
      endDialogue();
    }
  }

  function endDialogue() {
    if (!dialogue.active) return;
    dialogue.active = false;
    const cb = dialogue.onComplete;
    dialogue.onComplete = null;
    dialogue.lines = [];
    dom.dialogue.classList.add('is-hidden');
    updateTouchActionLabel();
    if (cb) { try { cb(); } catch (err) { console.error(err); } }
  }

  function updateDialogueTyping(dt) {
    if (!dialogue.active || dialogue.chars >= dialogue.full.length) return;
    dialogue.timer += dt;
    const speed = 46;
    const add = Math.floor(dialogue.timer * speed);
    if (add > 0) {
      dialogue.timer -= add / speed;
      const prev = dialogue.chars;
      dialogue.chars = Math.min(dialogue.full.length, dialogue.chars + add);
      if (dialogue.chars !== prev) {
        dom.dialogueText.textContent = dialogue.full.slice(0, dialogue.chars);
        if (dialogue.chars >= dialogue.full.length) dom.dialogueArrow.classList.remove('is-typing');
      }
    }
  }

  // ==========================================================
  // 9. WORLD PROPS — TREES, HOUSES & VILLAGE LIFE
  // ==========================================================
  const TREE_PALETTES = {
    oak: { dark: '#1e5738', mid: '#2c7647', light: '#469b58', hi: '#6fc36b', trunk: '#5d3d25', trunkDark: '#3e2818', trunkHi: '#7d5534' },
    oak2: { dark: '#225c3a', mid: '#317d45', light: '#50a358', hi: '#7dcb6e', trunk: '#5a3b25', trunkDark: '#3b2616', trunkHi: '#7a5232' },
    autumn: { dark: '#8a3f22', mid: '#bb5a28', light: '#e28036', hi: '#f4b352', trunk: '#583a26', trunkDark: '#3a2618', trunkHi: '#7a5537' },
    blossom: { dark: '#9b3d63', mid: '#c65a85', light: '#e888aa', hi: '#ffc2d6', trunk: '#5b3b2c', trunkDark: '#3d261c', trunkHi: '#7c5540' },
    pine: { dark: '#143f36', mid: '#1e5a48', light: '#2d7a5b', hi: '#56a375', trunk: '#543a27', trunkDark: '#382519', trunkHi: '#74533a' },
    snowpine: { dark: '#1c4a46', mid: '#28655b', light: '#3a8272', hi: '#6fb09a', trunk: '#4f3a2f', trunkDark: '#33241e', trunkHi: '#6d5447' },
  };

  function drawPine(g, p, t, pal) {
    const x = p.x, y = p.y, s = p.size || 1;
    const sway = Math.round(Math.sin(t * 0.8 + p.x * 0.017) * 1.2 * s);
    pixelBlob(g, x + 4 * s, y - 2, 30 * s, 8 * s, 'rgba(8, 18, 18, 0.24)', 4);
    g.fillStyle = pal.trunk; g.fillRect(Math.round(x - 6 * s), Math.round(y - 36 * s), Math.round(12 * s), Math.round(36 * s));
    g.fillStyle = pal.trunkDark; g.fillRect(Math.round(x + 2 * s), Math.round(y - 34 * s), Math.round(5 * s), Math.round(34 * s));
    g.fillStyle = pal.trunkHi; g.fillRect(Math.round(x - 6 * s), Math.round(y - 34 * s), Math.round(4 * s), Math.round(26 * s));
    const tiers = [
      { base: y - 8 * s, height: 58 * s, half: 42 * s },
      { base: y - 44 * s, height: 54 * s, half: 34 * s },
      { base: y - 76 * s, height: 48 * s, half: 26 * s },
      { base: y - 104 * s, height: 40 * s, half: 18 * s },
    ];
    tiers.forEach((tier, idx) => {
      const rows = Math.round(tier.height / 4);
      for (let r = 0; r < rows; r++) {
        const frac = r / rows;
        const half = Math.round((4 + tier.half * frac) / 4) * 4;
        const yy = Math.round((tier.base - r * 4) / 4) * 4;
        const xx = Math.round((x + sway * (idx + 1) * 0.3) / 4) * 4;
        g.fillStyle = pal.mid; g.fillRect(xx - half, yy - 4, half * 2, 4);
        g.fillStyle = pal.dark;
        const sh = Math.round(half * 0.3 / 4) * 4;
        g.fillRect(xx + sh, yy - 4, Math.max(4, half - sh), 4);
        if (r % 3 === 0) { g.fillStyle = pal.light; g.fillRect(xx - half + 4, yy - 4, Math.max(4, Math.round(half * 0.7 / 4) * 4), 4); }
        if (r % 5 === 1 && r < rows - 1) { g.fillStyle = pal.hi; g.fillRect(xx - Math.round(half * 0.52 / 4) * 4, yy - 4, 8, 4); }
        if (p.variant === 'snowpine' && r > rows * 0.55 && r % 2 === 0) {
          g.fillStyle = 'rgba(240,248,255,0.9)';
          g.fillRect(xx - Math.round(half * 0.45 / 4) * 4, yy - 4, Math.max(4, Math.round(half * 0.5 / 4) * 4), 4);
        }
      }
    });
  }

  function drawTree(g, p, t) {
    const pal = TREE_PALETTES[p.variant || 'oak'] || TREE_PALETTES.oak;
    if (p.variant === 'pine' || p.variant === 'snowpine') { drawPine(g, p, t, pal); return; }
    const x = p.x, y = p.y, s = p.size || 1;
    const sway = Math.round(Math.sin(t * 0.85 + p.x * 0.013) * 1.6 * s);
    pixelBlob(g, x + 6 * s, y - 2, 32 * s, 9 * s, 'rgba(8, 18, 14, 0.26)', 4);
    g.fillStyle = pal.trunk; g.fillRect(Math.round(x - 7 * s), Math.round(y - 48 * s), Math.round(14 * s), Math.round(48 * s));
    g.fillStyle = pal.trunkDark; g.fillRect(Math.round(x + 1 * s), Math.round(y - 46 * s), Math.round(6 * s), Math.round(46 * s));
    g.fillStyle = pal.trunkHi; g.fillRect(Math.round(x - 7 * s), Math.round(y - 44 * s), Math.round(4 * s), Math.round(34 * s));
    g.fillStyle = pal.trunkDark;
    g.fillRect(Math.round(x - 14 * s), Math.round(y - 6 * s), Math.round(10 * s), Math.round(6 * s));
    g.fillRect(Math.round(x + 4 * s), Math.round(y - 6 * s), Math.round(10 * s), Math.round(6 * s));
    const dx = sway;
    const blob = (bx, by, rx, ry, col) => pixelBlob(g, Math.round(bx / 4) * 4, Math.round(by / 4) * 4, rx, ry, col, 4);
    blob(x + dx, y - 78 * s, 42 * s, 34 * s, pal.dark);
    blob(x - 22 * s + dx, y - 60 * s, 25 * s, 21 * s, pal.dark);
    blob(x + 22 * s + dx, y - 62 * s, 25 * s, 22 * s, pal.dark);
    blob(x + dx, y - 101 * s, 28 * s, 22 * s, pal.dark);
    blob(x - 4 * s + dx, y - 82 * s, 34 * s, 26 * s, pal.mid);
    blob(x - 23 * s + dx, y - 64 * s, 18 * s, 15 * s, pal.mid);
    blob(x + 19 * s + dx, y - 68 * s, 20 * s, 16 * s, pal.mid);
    blob(x + 2 * s + dx, y - 102 * s, 21 * s, 15 * s, pal.mid);
    blob(x - 10 * s + dx, y - 88 * s, 24 * s, 16 * s, pal.light);
    blob(x - 26 * s + dx, y - 69 * s, 11 * s, 9 * s, pal.light);
    blob(x + 12 * s + dx, y - 95 * s, 13 * s, 10 * s, pal.light);
    blob(x + 20 * s + dx, y - 72 * s, 9 * s, 7 * s, pal.light);
    blob(x - 14 * s + dx, y - 94 * s, 11 * s, 7 * s, pal.hi);
    blob(x - 28 * s + dx, y - 73 * s, 5 * s, 4 * s, pal.hi);
    const seed = hash2(Math.round(p.x), Math.round(p.y));
    const leafCols = [pal.light, pal.hi, pal.mid, pal.dark];
    for (let i = 0; i < 9; i++) {
      const ang = ((seed % 360) + i * 41) * (Math.PI / 180);
      const rr = 0.72 + ((i * 7 + seed) % 5) * 0.06;
      const lx = x + dx + Math.cos(ang) * 40 * s * rr;
      const ly = y - 80 * s + Math.sin(ang) * 32 * s * rr;
      g.fillStyle = leafCols[i % leafCols.length];
      g.fillRect(Math.round(lx / 4) * 4, Math.round(ly / 4) * 4, 4, 4);
    }
    if (p.variant === 'blossom') {
      g.fillStyle = '#fff0f5';
      for (let i = 0; i < 7; i++) {
        const lx = x + dx + (((seed + i * 53) % 70) - 35) * s;
        const ly = y - (68 + ((seed + i * 29) % 40)) * s;
        g.fillRect(Math.round(lx / 4) * 4, Math.round(ly / 4) * 4, 4, 4);
      }
    }
  }

  function drawRockProp(g, p) {
    const x = p.x, y = p.y, s = p.size || 1;
    pixelBlob(g, x + 3, y - 2, 24 * s, 7 * s, 'rgba(10, 14, 20, 0.24)', 4);
    pixelBlob(g, x, y - 18 * s, 24 * s, 20 * s, '#6d7480', 4);
    pixelBlob(g, x - 3 * s, y - 22 * s, 20 * s, 15 * s, '#8d95a0', 4);
    pixelBlob(g, x - 7 * s, y - 26 * s, 11 * s, 8 * s, '#b2bac3', 4);
    pixelBlob(g, x + 11 * s, y - 10 * s, 10 * s, 8 * s, '#525965', 4);
    if (p.moss) {
      pixelBlob(g, x - 6 * s, y - 32 * s, 13 * s, 5 * s, '#5d9b5c', 4);
      pixelBlob(g, x - 9 * s, y - 34 * s, 6 * s, 3 * s, '#80c273', 4);
    }
  }

  function drawFlowerBed(g, p, t) {
    const x = p.x, y = p.y, w = p.w || 86;
    g.fillStyle = 'rgba(8,14,22,0.2)'; g.fillRect(x - w / 2 + 3, y - 2, w, 7);
    g.fillStyle = '#8f897d'; g.fillRect(x - w / 2, y - 18, w, 18);
    g.fillStyle = '#c9c2b2'; g.fillRect(x - w / 2 + 3, y - 16, w - 6, 6);
    g.fillStyle = '#59412e'; g.fillRect(x - w / 2 + 6, y - 12, w - 12, 10);
    const cols = p.colors || ['#f27c8e', '#ffd45e', '#f6f2e8', '#8fb7ff', '#f29b52'];
    for (let i = 0; i < Math.floor(w / 11); i++) {
      const fx = x - w / 2 + 12 + i * 11;
      const sway = Math.round(Math.sin(t * 2 + i + x));
      g.fillStyle = '#3f8349'; g.fillRect(fx, y - 24, 3, 12);
      g.fillStyle = cols[i % cols.length]; g.fillRect(fx - 3 + sway, y - 29, 9, 6); g.fillRect(fx + sway, y - 32, 4, 10);
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(fx + 1 + sway, y - 28, 2, 2);
    }
  }

  const ROOF_PALETTES = {
    red: { base: '#b9503c', dark: '#8d362b', light: '#d97a5c', edge: '#6b2922' },
    thatch: { base: '#c9994c', dark: '#a27836', light: '#e4bc70', edge: '#7c5926' },
    moss: { base: '#628557', dark: '#466541', light: '#82a772', edge: '#314a30' },
    slate: { base: '#526785', dark: '#3a4d68', light: '#758ca9', edge: '#293852' },
    blue: { base: '#3f70a8', dark: '#2c5485', light: '#6598ce', edge: '#1f3d63' },
    brown: { base: '#8b5a3c', dark: '#653f2a', light: '#ae7852', edge: '#482c1d' },
    plum: { base: '#7a4a6a', dark: '#58334e', light: '#9d6a8c', edge: '#3e2337' },
  };
  const WALL_PALETTES = {
    plaster: { base: '#e8d2a6', light: '#f5e5c2', shade: '#cbb283', beam: '#7a4b2d', beamDark: '#5a3520', stone: '#999488', stoneLight: '#c2bcae', mortar: '#736e64' },
    wood: { base: '#bb8452', light: '#d69e68', shade: '#97673c', beam: '#6d4327', beamDark: '#4e2e1a', stone: '#938e84', stoneLight: '#bdb6a8', mortar: '#6e685f' },
    stone: { base: '#bab4a6', light: '#d9d3c4', shade: '#979184', beam: '#724a2e', beamDark: '#4e3220', stone: '#8d887d', stoneLight: '#b9b2a4', mortar: '#6f6a60' },
    forge: { base: '#a69f92', light: '#c7c0b1', shade: '#827b6f', beam: '#5f4a3c', beamDark: '#403128', stone: '#7e7a72', stoneLight: '#a9a399', mortar: '#5f5b54' },
  };

  function drawStoneStrip(g, x, y, w, h, wp) {
    g.fillStyle = wp.stone; g.fillRect(x, y, w, h);
    g.fillStyle = wp.mortar; g.fillRect(x, y, w, 2); g.fillRect(x, y + h - 2, w, 2);
    let row = 0;
    for (let by = y; by < y + h - 1; by += 12, row++) {
      const off = row % 2 ? 10 : 0;
      for (let bx = x + 2 - off; bx < x + w; bx += 22) {
        const x0 = Math.max(x + 2, bx), x1 = Math.min(x + w - 2, bx + 18);
        if (x1 - x0 > 3) {
          g.fillStyle = wp.mortar; g.fillRect(x1, by + 1, 2, 11);
          g.fillStyle = wp.stoneLight; g.fillRect(x0, by + 2, x1 - x0, 2);
        }
      }
    }
  }

  function drawWindowBox(g, wx, wy, lit) {
    g.fillStyle = '#5a3a25'; g.fillRect(wx - 4, wy - 4, 32, 32);
    g.fillStyle = '#f1e0bb'; g.fillRect(wx, wy, 24, 24);
    g.fillStyle = lit ? '#ffd166' : '#8bc7e5'; g.fillRect(wx + 3, wy + 3, 18, 18);
    g.fillStyle = lit ? '#fff0a8' : '#c8edfa'; g.fillRect(wx + 3, wy + 3, 8, 7);
    g.fillStyle = lit ? '#e79b3f' : '#5d9cc2'; g.fillRect(wx + 12, wy + 15, 9, 6);
    g.fillStyle = '#6f4a2e'; g.fillRect(wx + 11, wy + 3, 2, 18); g.fillRect(wx + 3, wy + 11, 18, 2);
    g.fillStyle = '#8b5a38'; g.fillRect(wx - 4, wy + 24, 32, 4);
    g.fillStyle = '#5b3a24'; g.fillRect(wx - 4, wy + 28, 32, 8);
    g.fillStyle = '#3f7d4a'; g.fillRect(wx - 2, wy + 26, 28, 4);
    const cols = ['#f27c8e', '#ffd45e', '#ffffff', '#f29b52'];
    for (let i = 0; i < 6; i++) {
      g.fillStyle = cols[(i + Math.round(wx)) % cols.length];
      g.fillRect(wx - 1 + i * 5, wy + 24 + (i % 2 ? 1 : 0), 4, 4);
    }
  }

  function drawRoofShape(g, x, wallTop, w, roofH, pal) {
    const topY = wallTop - roofH;
    g.save();
    g.beginPath();
    g.moveTo(x - 11, wallTop + 8); g.lineTo(x + 10, topY); g.lineTo(x + w - 10, topY); g.lineTo(x + w + 11, wallTop + 8); g.closePath();
    g.fillStyle = pal.base; g.fill(); g.clip();
    let row = 0;
    for (let ry = topY + 2; ry < wallTop + 10; ry += 10) {
      g.fillStyle = pal.dark; g.fillRect(x - 14, ry, w + 28, 3);
      g.fillStyle = pal.light;
      const off = row % 2 ? 11 : 0;
      for (let rx = x - 18 + off; rx < x + w + 18; rx += 22) g.fillRect(rx, ry + 4, 9, 4);
      row++;
    }
    g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(x + w - 26, topY, 32, roofH + 14);
    g.fillStyle = 'rgba(255,255,255,0.09)'; g.fillRect(x + 4, topY, 28, roofH + 12);
    g.restore();
    g.fillStyle = pal.light; g.fillRect(x + 10, topY - 2, w - 20, 5);
    g.fillStyle = pal.edge; g.fillRect(x + 10, topY + 3, w - 20, 2);
    g.fillStyle = pal.edge; g.fillRect(x - 11, wallTop + 5, w + 22, 5);
    g.fillStyle = 'rgba(8,12,20,0.28)'; g.fillRect(x, wallTop, w, 7);
  }

  function drawHouse(g, p, t, env) {
    const x = p.x, y = p.y, w = p.w, h = p.h, base = y + h;
    const roofH = p.roofH || 50, topY = y - roofH;
    const rp = ROOF_PALETTES[p.roof || 'red'] || ROOF_PALETTES.red;
    const wp = WALL_PALETTES[p.style || 'plaster'] || WALL_PALETTES.plaster;
    const style = p.style || 'plaster';
    const lit = (env && (env.theme === 'night' || env.theme === 'dusk')) || !!p.lit;
    g.fillStyle = 'rgba(8,14,22,0.26)'; g.fillRect(x + 4, base - 3, w - 2, 9); g.fillRect(x + 14, base + 5, w - 26, 6);
    const chimX = x + w * (p.chimneySide === 'left' ? 0.24 : 0.76), chimW = 22;
    g.fillStyle = '#8b8177'; g.fillRect(chimX, topY - 20, chimW, 48);
    g.fillStyle = '#aea498'; g.fillRect(chimX, topY - 20, chimW - 8, 40);
    g.fillStyle = '#625a52'; g.fillRect(chimX + chimW - 7, topY - 20, 7, 44);
    g.fillStyle = '#6e655d'; g.fillRect(chimX - 4, topY - 26, chimW + 8, 8);
    g.fillStyle = '#9e958a'; g.fillRect(chimX - 4, topY - 26, chimW + 4, 3);
    g.fillStyle = '#554d46'; g.fillRect(chimX + 2, topY - 20, 2, 8); g.fillRect(chimX + 12, topY - 12, 2, 8);
    g.fillStyle = wp.base; g.fillRect(x, y, w, h);
    if (style === 'plaster') {
      g.fillStyle = wp.light; g.fillRect(x + 8, y + 8, w * 0.35, 8);
      g.fillStyle = wp.shade; g.fillRect(x + w * 0.62, y + 18, w * 0.28, 6);
      g.fillStyle = wp.shade; g.fillRect(x + w - 9, y + 6, 9, h - 6);
      g.fillStyle = wp.beam; g.fillRect(x + 3, y, 7, h - 12); g.fillRect(x + w - 10, y, 7, h - 12);
      g.fillRect(x, y + 3, w, 6); g.fillRect(x, y + Math.floor((h - 14) * 0.58), w, 5);
      g.fillStyle = wp.beamDark;
      g.fillRect(x + 6, y + 8, 2, Math.floor((h - 14) * 0.58) - 8); g.fillRect(x + w - 6, y + 8, 2, Math.floor((h - 14) * 0.58) - 8);
      g.fillRect(x + 10, y + 12, 12, 4); g.fillRect(x + 18, y + 16, 8, 4);
      g.fillRect(x + w - 22, y + 12, 12, 4); g.fillRect(x + w - 26, y + 16, 8, 4);
    } else if (style === 'wood') {
      for (let py = y + 4, i = 0; py < base - 14; py += 11, i++) {
        if (i % 2 === 0) { g.fillStyle = wp.light; g.fillRect(x + 2, py, w - 4, 4); }
        else { g.fillStyle = wp.shade; g.fillRect(x + 2, py + 7, w - 4, 3); }
      }
      g.fillStyle = 'rgba(60,36,20,0.28)';
      for (let py = y + 14; py < base - 16; py += 22) g.fillRect(x, py, w, 2);
      g.fillStyle = wp.beam; g.fillRect(x + 2, y, 7, h - 12); g.fillRect(x + w - 9, y, 7, h - 12); g.fillRect(x, y + 2, w, 5);
      g.fillStyle = wp.beamDark; g.fillRect(x + w - 13, y, 4, h - 12);
    } else {
      let row = 0;
      for (let by = y + 4; by < base - 14; by += 16, row++) {
        const off = row % 2 ? 12 : 0;
        g.fillStyle = wp.shade; g.fillRect(x, by + 14, w, 2);
        for (let bx = x + off; bx < x + w; bx += 28) {
          g.fillStyle = wp.mortar; g.fillRect(bx, by, 2, 16);
          if (hash2(Math.round(bx), Math.round(by)) % 3 === 0) { g.fillStyle = wp.light; g.fillRect(bx + 2, by + 2, 14, 3); }
        }
      }
      g.fillStyle = wp.beam; g.fillRect(x, y + 2, w, 6); g.fillRect(x + 2, y, 7, h - 12); g.fillRect(x + w - 9, y, 7, h - 12);
      g.fillStyle = 'rgba(25,30,38,0.2)'; g.fillRect(x, y, w, 8);
      g.fillStyle = wp.shade; g.fillRect(x + w - 8, y + 6, 8, h - 20);
    }
    g.fillStyle = 'rgba(40,28,20,0.14)'; g.fillRect(x + w - 6, y + 6, 6, h - 20);
    drawStoneStrip(g, x, base - 14, w, 14, wp);
    const winY = y + 22;
    const winXs = p.windows || (w >= 150 ? [x + w * 0.2, x + w * 0.8] : [x + w * 0.76]);
    winXs.forEach((wx) => drawWindowBox(g, Math.round(wx - 12), winY, lit));
    const dw = 30, dh = 46;
    const dx = Math.round(x + w * (p.doorSide != null ? p.doorSide : 0.5) - dw / 2);
    const dy = base - dh - 7;
    g.fillStyle = '#55351e'; g.fillRect(dx - 4, dy - 5, dw + 8, dh + 5);
    g.fillStyle = '#8c5b36'; g.fillRect(dx - 5, dy - 7, dw + 10, 6);
    g.fillStyle = '#7a4d2a'; g.fillRect(dx, dy, dw, dh);
    g.fillStyle = '#5d3a21'; g.fillRect(dx + 10, dy, 2, dh); g.fillRect(dx + 20, dy, 2, dh);
    g.fillStyle = '#98643b'; g.fillRect(dx + 2, dy + 2, 6, dh - 4); g.fillRect(dx + 13, dy + 2, 5, dh - 4);
    g.fillStyle = '#3b3b46'; g.fillRect(dx + 2, dy + 9, 9, 3); g.fillRect(dx + 2, dy + dh - 12, 9, 3);
    g.fillStyle = '#f2c14e'; g.fillRect(dx + dw - 8, dy + dh / 2 - 1, 5, 5);
    g.fillStyle = '#989286'; g.fillRect(dx - 6, base, dw + 12, 7);
    g.fillStyle = '#c4bdae'; g.fillRect(dx - 4, base, dw + 8, 3);
    if (p.lantern !== false) {
      g.fillStyle = '#4b3322'; g.fillRect(dx + dw + 10, dy + 6, 4, 16);
      g.fillStyle = '#ffd36b'; g.fillRect(dx + dw + 7, dy + 2, 10, 10);
      g.fillStyle = '#fff1b0'; g.fillRect(dx + dw + 9, dy + 4, 4, 4);
      g.fillStyle = '#5b3a24'; g.fillRect(dx + dw + 5, dy, 14, 3);
    }
    drawRoofShape(g, x, y, w, roofH, rp);
    g.fillStyle = rp.edge; g.fillRect(x + 10, topY - 6, 6, 8); g.fillRect(x + w - 16, topY - 6, 6, 8);
    if (p.smoke !== false) {
      for (let i = 0; i < 4; i++) {
        const sy = topY - 34 - i * 11;
        const sx = chimX + 11 + Math.sin(t * 1.1 + i * 0.9 + p.x * 0.02) * 5 + i * 4;
        const alpha = Math.max(0.02, 0.3 - i * 0.06) * (0.75 + 0.25 * Math.sin(t * 2 + i + p.x));
        g.fillStyle = `rgba(232,236,240,${alpha.toFixed(3)})`;
        g.fillRect(Math.round(sx / 4) * 4, Math.round(sy / 4) * 4, 10 - i, 8 - i);
      }
    }
  }

  function drawWell(g, p) {
    const x = p.x, y = p.y;
    pixelBlob(g, x + 3, y - 3, 32, 10, 'rgba(8,14,20,0.24)', 4);
    g.fillStyle = '#5b3a22'; g.fillRect(x - 28, y - 78, 7, 78); g.fillRect(x + 21, y - 78, 7, 78);
    g.fillStyle = '#7c5434'; g.fillRect(x - 26, y - 76, 3, 70); g.fillRect(x + 22, y - 76, 3, 70);
    g.fillStyle = '#3e2a1a'; g.fillRect(x - 24, y - 62, 48, 5);
    g.fillStyle = '#b1834c'; g.fillRect(x - 2, y - 58, 4, 27);
    g.fillStyle = '#6c4728'; g.fillRect(x - 7, y - 36, 14, 12); g.fillStyle = '#c99b5e'; g.fillRect(x - 5, y - 34, 4, 8);
    pixelBlob(g, x, y - 14, 31, 17, '#6d6a68', 4);
    pixelBlob(g, x, y - 19, 31, 16, '#9f9b93', 4);
    pixelBlob(g, x, y - 22, 25, 12, '#c3bdb0', 4);
    pixelBlob(g, x, y - 22, 19, 9, '#2c6d8e', 4);
    pixelBlob(g, x - 5, y - 24, 10, 4, '#69b3cc', 4);
    const cols = ['#7d7873', '#b0aa9e', '#8e8983', '#c9c3b6'];
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * TAU + 0.3;
      g.fillStyle = cols[i % cols.length];
      g.fillRect(Math.round((x + Math.cos(ang) * 26) / 4) * 4, Math.round((y - 16 + Math.sin(ang) * 9) / 4) * 4, 8, 6);
    }
    g.save();
    g.beginPath(); g.moveTo(x - 38, y - 74); g.lineTo(x - 16, y - 98); g.lineTo(x + 16, y - 98); g.lineTo(x + 38, y - 74); g.closePath();
    g.fillStyle = '#a64a38'; g.fill(); g.clip();
    for (let ry = y - 96; ry < y - 72; ry += 8) {
      g.fillStyle = '#83372c'; g.fillRect(x - 40, ry, 80, 2);
      g.fillStyle = '#cd6a4f'; for (let rx = x - 34 + ((ry / 8) % 2 ? 8 : 0); rx < x + 38; rx += 16) g.fillRect(rx, ry + 2, 6, 3);
    }
    g.restore();
    g.fillStyle = '#6b2b23'; g.fillRect(x - 38, y - 75, 76, 4);
    g.fillStyle = '#c99b5e'; g.fillRect(x - 2, y - 104, 4, 8);
  }

  function drawLamp(g, p, t, lit) {
    const x = p.x, y = p.y;
    g.fillStyle = 'rgba(8,14,20,0.24)'; g.fillRect(x - 9, y - 4, 20, 7);
    g.fillStyle = '#3d2c1e'; g.fillRect(x - 8, y - 8, 16, 8);
    g.fillStyle = '#5f432b'; g.fillRect(x - 3, y - 64, 6, 58);
    g.fillStyle = '#86603c'; g.fillRect(x - 3, y - 62, 2, 52);
    g.fillStyle = '#4a3220'; g.fillRect(x - 10, y - 68, 20, 5);
    g.fillStyle = '#33251a'; g.fillRect(x - 8, y - 92, 16, 24);
    g.fillStyle = lit ? '#ffe08a' : '#f2c14e'; g.fillRect(x - 5, y - 89, 10, 18);
    g.fillStyle = '#fff6c9'; g.fillRect(x - 3, y - 87, 5, 8 + Math.round(Math.sin(t * 6 + x)));
    g.fillStyle = '#3a2a1d'; g.fillRect(x - 10, y - 96, 20, 5); g.fillRect(x - 4, y - 100, 8, 5);
  }

  function drawCrates(g, p) {
    const x = p.x, y = p.y;
    g.fillStyle = 'rgba(8,14,20,0.24)'; g.fillRect(x - 26, y - 3, 54, 8);
    g.fillStyle = '#5d3c22'; g.fillRect(x - 24, y - 34, 32, 34);
    g.fillStyle = '#a27041'; g.fillRect(x - 22, y - 32, 28, 30);
    g.fillStyle = '#c08b55'; g.fillRect(x - 20, y - 30, 24, 4);
    g.fillStyle = '#7a502d'; g.fillRect(x - 22, y - 18, 28, 3); g.fillRect(x - 8, y - 32, 3, 30);
    g.fillStyle = '#5d3c22'; g.fillRect(x - 18, y - 58, 24, 24);
    g.fillStyle = '#b07c49'; g.fillRect(x - 16, y - 56, 20, 20);
    g.fillStyle = '#cc9860'; g.fillRect(x - 14, y - 54, 16, 3); g.fillRect(x - 7, y - 56, 2, 20);
    g.fillStyle = '#402d1c'; g.fillRect(x + 10, y - 32, 20, 32);
    g.fillStyle = '#8f6039'; g.fillRect(x + 12, y - 30, 16, 28);
    g.fillStyle = '#b07c49'; g.fillRect(x + 14, y - 28, 4, 24);
    g.fillStyle = '#4c4e57'; g.fillRect(x + 10, y - 26, 20, 3); g.fillRect(x + 10, y - 10, 20, 3);
  }

  function drawStall(g, p) {
    const x = p.x, y = p.y, w = p.w || 112;
    g.fillStyle = 'rgba(8,14,20,0.24)'; g.fillRect(x - w / 2 + 8, y - 3, w - 4, 8);
    g.fillStyle = '#5a3a22'; g.fillRect(x - w / 2 + 4, y - 94, 7, 94); g.fillRect(x + w / 2 - 11, y - 94, 7, 94);
    g.fillStyle = '#7d5434'; g.fillRect(x - w / 2 + 6, y - 90, 3, 86); g.fillRect(x + w / 2 - 9, y - 90, 3, 86);
    g.fillStyle = '#5a3a22'; g.fillRect(x - w / 2, y - 44, w, 10);
    g.fillStyle = '#b27c4b'; g.fillRect(x - w / 2 + 4, y - 56, w - 8, 13);
    g.fillStyle = '#8a5c36'; g.fillRect(x - w / 2 + 4, y - 43, w - 8, 4);
    g.fillStyle = '#7a502d'; g.fillRect(x - w / 2 + 6, y - 30, w - 12, 30);
    g.fillStyle = '#96653c'; g.fillRect(x - w / 2 + 10, y - 26, w - 20, 22);
    const produce = p.produce || ['#d94f3d', '#f2a33c', '#7fbf4d'];
    for (let c = 0; c < 3; c++) {
      const bx = x - w / 2 + 14 + c * 32;
      g.fillStyle = '#6b4425'; g.fillRect(bx, y - 68, 26, 14);
      g.fillStyle = '#a57245'; g.fillRect(bx + 2, y - 66, 22, 10);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = produce[(c + i) % produce.length];
        g.fillRect(bx + 4 + (i % 2) * 9, y - 74 + Math.floor(i / 2) * 5, 7, 7);
        g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(bx + 5 + (i % 2) * 9, y - 73 + Math.floor(i / 2) * 5, 2, 2);
      }
    }
    const ax = x - w / 2 - 8, ay = y - 100, aw = w + 16, ah = 30;
    g.save();
    g.beginPath(); g.moveTo(ax + 8, ay); g.lineTo(ax + aw - 8, ay); g.lineTo(ax + aw, ay + ah); g.lineTo(ax, ay + ah); g.closePath();
    g.fillStyle = p.color || '#c64c3e'; g.fill(); g.clip();
    for (let sx = ax - 4, i = 0; sx < ax + aw; sx += 18, i++) if (i % 2 === 0) { g.fillStyle = '#f0deb8'; g.fillRect(sx, ay, 9, ah + 4); }
    g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(ax, ay + ah - 6, aw, 8);
    g.restore();
    for (let sx = ax + 2, i = 0; sx < ax + aw - 4; sx += 18, i++) {
      g.fillStyle = i % 2 === 0 ? '#f0deb8' : (p.color || '#c64c3e');
      g.fillRect(sx, ay + ah, 14, 5); g.fillRect(sx + 2, ay + ah + 5, 10, 3);
    }
  }

  function drawPalisade(g, p) {
    const x = p.x, top = p.y - (p.h || 260), bottom = p.y, w = 24;
    g.fillStyle = 'rgba(8,12,18,0.22)'; g.fillRect(x + 8, top + 10, 10, bottom - top);
    for (let ly = top + 12; ly < bottom; ly += 28) {
      const px = x - w / 2;
      g.fillStyle = '#4a301d'; g.fillRect(px, ly, w, 28);
      g.fillStyle = '#805633'; g.fillRect(px + 2, ly + 2, w - 8, 24);
      g.fillStyle = '#a37146'; g.fillRect(px + 4, ly + 4, 4, 20);
      g.fillStyle = '#3d2919'; g.fillRect(px + w - 7, ly, 7, 28);
      if (ly === top + 12) { g.fillStyle = '#805633'; g.fillRect(px + 4, ly - 8, 16, 8); g.fillRect(px + 8, ly - 12, 8, 4); }
    }
    g.fillStyle = '#3d2919'; g.fillRect(x - 16, top + 70, 32, 7); g.fillRect(x - 16, bottom - 80, 32, 7);
    g.fillStyle = '#8c603b'; g.fillRect(x - 15, top + 71, 30, 2); g.fillRect(x - 15, bottom - 79, 30, 2);
  }

  function drawGate(g, p) {
    const x = p.x, y = p.y, postH = 92, gap = 62;
    g.fillStyle = 'rgba(8,12,18,0.24)'; g.fillRect(x - gap / 2 - 14, y - 3, gap + 28, 8);
    [-gap / 2, gap / 2].forEach((off) => {
      const px = x + off;
      g.fillStyle = '#412b1a'; g.fillRect(px - 11, y - postH, 22, postH);
      g.fillStyle = '#805634'; g.fillRect(px - 8, y - postH + 3, 14, postH - 6);
      g.fillStyle = '#a57448'; g.fillRect(px - 6, y - postH + 6, 4, postH - 14);
      g.fillStyle = '#4d3320'; g.fillRect(px + 4, y - postH + 2, 4, postH - 4);
      g.fillStyle = '#332316'; g.fillRect(px - 13, y - 6, 26, 6);
    });
    g.fillStyle = '#3c291a'; g.fillRect(x - gap / 2 - 20, y - postH - 2, gap + 40, 14);
    g.fillStyle = '#8c603b'; g.fillRect(x - gap / 2 - 16, y - postH, gap + 32, 4);
    g.save();
    g.beginPath(); g.moveTo(x - gap / 2 - 28, y - postH + 2); g.lineTo(x - gap / 2 - 8, y - postH - 24); g.lineTo(x + gap / 2 + 8, y - postH - 24); g.lineTo(x + gap / 2 + 28, y - postH + 2); g.closePath();
    g.fillStyle = '#a64a38'; g.fill(); g.clip();
    for (let ry = y - postH - 22; ry < y - postH + 2; ry += 8) {
      g.fillStyle = '#81352b'; g.fillRect(x - 80, ry, 160, 2);
      g.fillStyle = '#cb6950'; for (let rx = x - 70 + ((ry / 8) % 2 ? 8 : 0); rx < x + 70; rx += 16) g.fillRect(rx, ry + 2, 6, 3);
    }
    g.restore();
    const sy = y - postH - 2;
    g.fillStyle = '#f2c14e'; g.fillRect(x - 27, sy - 30, 54, 26);
    g.fillStyle = '#2d5b8e'; g.fillRect(x - 24, sy - 27, 48, 20);
    g.fillStyle = '#ffd66b'; g.fillRect(x - 4, sy - 22, 8, 10); g.fillRect(x - 10, sy - 19, 20, 4);
    g.fillStyle = '#3f804b'; g.fillRect(x - gap / 2 - 9, y - postH, 8, 22); g.fillRect(x - gap / 2 - 2, y - postH + 4, 6, 14);
    g.fillStyle = '#6cbc62'; g.fillRect(x + gap / 2 - 8, y - postH + 2, 6, 7); g.fillRect(x + gap / 2 + 2, y - postH, 7, 16);
    [x - gap / 2 + 20, x + gap / 2 - 20].forEach((lx) => {
      g.fillStyle = '#3c2a1c'; g.fillRect(lx - 1, sy + 10, 2, 12);
      g.fillStyle = '#ffd36b'; g.fillRect(lx - 5, sy + 21, 10, 11); g.fillStyle = '#fff1b0'; g.fillRect(lx - 2, sy + 23, 4, 5);
      g.fillStyle = '#3c2a1c'; g.fillRect(lx - 6, sy + 19, 12, 3);
    });
    if (p.closed) {
      for (let px = x - gap / 2 + 5; px < x + gap / 2 - 2; px += 14) {
        g.fillStyle = '#4f331e'; g.fillRect(px, y - 72, 13, 72);
        g.fillStyle = '#825532'; g.fillRect(px + 2, y - 70, 8, 68);
        g.fillStyle = '#a06c42'; g.fillRect(px + 3, y - 68, 3, 62);
      }
      g.fillStyle = '#382515'; g.fillRect(x - gap / 2 + 2, y - 58, gap - 4, 8); g.fillRect(x - gap / 2 + 2, y - 22, gap - 4, 8);
      g.fillStyle = '#8b8f99'; g.fillRect(x - gap / 2 + 2, y - 55, gap - 4, 3); g.fillRect(x - gap / 2 + 2, y - 19, gap - 4, 3);
      g.fillStyle = '#4b4f5a'; for (let px = x - gap / 2 + 8; px < x + gap / 2; px += 14) { g.fillRect(px, y - 62, 4, 4); g.fillRect(px, y - 26, 4, 4); }
    }
  }

  function drawSignpost(g, p) {
    const x = p.x, y = p.y;
    g.fillStyle = 'rgba(8,14,20,0.22)'; g.fillRect(x - 8, y - 4, 20, 6);
    g.fillStyle = '#4a311e'; g.fillRect(x - 4, y - 62, 8, 62);
    g.fillStyle = '#7b5333'; g.fillRect(x - 3, y - 60, 3, 56);
    g.fillStyle = '#5c3c23'; g.fillRect(x - 20, y - 56, 48, 16);
    g.fillStyle = '#d3a66b'; g.fillRect(x - 18, y - 54, 42, 12);
    g.fillStyle = '#5c3c23'; g.fillRect(x + 24, y - 54, 8, 12);
    g.fillStyle = '#8c5f38'; g.fillRect(x - 14, y - 48, 24, 2); g.fillRect(x - 10, y - 44, 28, 2);
    g.fillStyle = '#5c3c23'; g.fillRect(x - 12, y - 36, 36, 14);
    g.fillStyle = '#c7985c'; g.fillRect(x - 10, y - 34, 32, 10);
    g.fillStyle = '#8c5f38'; g.fillRect(x - 6, y - 30, 20, 2);
    g.fillStyle = '#f2c14e'; g.fillRect(x + 14, y - 31, 4, 4);
  }

  function drawCampShelter(g, p) {
    const x = p.x, y = p.y;
    g.fillStyle = 'rgba(8,14,20,0.25)'; g.fillRect(x - 72, y - 4, 150, 9);
    g.fillStyle = '#4b321e'; g.fillRect(x - 62, y - 96, 8, 96); g.fillRect(x + 54, y - 70, 8, 70);
    g.fillStyle = '#7c5434'; g.fillRect(x - 60, y - 94, 3, 88); g.fillRect(x + 56, y - 68, 3, 64);
    g.fillStyle = '#3e5e86'; g.fillRect(x - 46, y - 22, 84, 18);
    g.fillStyle = '#5a82b4'; g.fillRect(x - 42, y - 26, 76, 10);
    g.fillStyle = '#e7c36a'; g.fillRect(x - 46, y - 10, 84, 5);
    g.fillStyle = '#d6c2a0'; g.fillRect(x - 52, y - 30, 18, 16);
    g.save();
    g.beginPath(); g.moveTo(x - 78, y - 28); g.lineTo(x - 60, y - 108); g.lineTo(x + 66, y - 74); g.lineTo(x + 76, y - 22); g.closePath();
    g.fillStyle = '#8b5c36'; g.fill(); g.clip();
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#5f3e24' : '#a06d44';
      g.fillRect(x - 86, y - 90 + i * 14, 170, 5);
    }
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x - 80, y - 50, 170, 40);
    g.restore();
    g.fillStyle = '#4f8a7d'; g.fillRect(x - 20, y - 88, 36, 26);
    g.fillStyle = '#69a79a'; g.fillRect(x - 16, y - 84, 22, 8);
    g.fillStyle = '#3a6c61'; g.fillRect(x - 20, y - 66, 36, 4);
    g.fillStyle = '#4b321e'; g.fillRect(x - 64, y - 36, 6, 36); g.fillRect(x + 56, y - 30, 6, 30);
    g.fillStyle = '#d1b070'; g.fillRect(x - 78, y - 30, 12, 3); g.fillRect(x + 70, y - 24, 12, 3);
    g.fillStyle = '#5d3c22'; g.fillRect(x + 30, y - 18, 20, 18); g.fillStyle = '#a27041'; g.fillRect(x + 32, y - 16, 16, 14);
  }

  function drawCampfireBase(g, p) {
    const x = p.x, y = p.y;
    pixelBlob(g, x, y - 3, 26, 8, 'rgba(8,12,16,0.28)', 4);
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * TAU + 0.4;
      pixelBlob(g, x + Math.cos(ang) * 24, y - 3 + Math.sin(ang) * 8, 7, 5, i % 2 ? '#8e8a82' : '#aaa59b', 4);
    }
    g.fillStyle = '#4a301d'; g.fillRect(x - 18, y - 14, 36, 7);
    g.fillStyle = '#7a5130'; g.fillRect(x - 16, y - 13, 30, 3);
    g.fillStyle = '#3e291a'; g.fillRect(x - 12, y - 18, 8, 18); g.fillRect(x + 5, y - 18, 8, 18);
    g.fillStyle = '#8a5d39'; g.fillRect(x - 10, y - 16, 3, 12); g.fillRect(x + 7, y - 16, 3, 12);
  }

  function drawPlatform(g, p, t) {
    const x = p.x, y = p.y, w = p.w || 112;
    g.fillStyle = 'rgba(8,14,20,0.26)'; g.fillRect(x - w / 2 + 4, y - 3, w, 9);
    [-w / 2 + 6, w / 2 - 12].forEach((off) => {
      g.fillStyle = '#4a311e'; g.fillRect(x + off, y - 58, 7, 58);
      g.fillStyle = '#7d5534'; g.fillRect(x + off + 1, y - 56, 3, 52);
    });
    g.fillStyle = '#4b311f'; g.fillRect(x - 3, y - 116, 6, 110);
    g.fillStyle = '#6d4a2c'; g.fillRect(x - 2, y - 114, 2, 104);
    g.fillStyle = '#f2c14e'; g.fillRect(x - 3, y - 120, 6, 6);
    const wav = Math.round(Math.sin(t * 2.4 + x) * 2);
    g.fillStyle = '#2c5b92'; g.fillRect(x + 3, y - 112, 28 + wav, 38);
    g.fillStyle = '#3f76b4'; g.fillRect(x + 6, y - 108, 18, 6);
    g.fillStyle = '#f2c14e'; g.fillRect(x + 12, y - 98, 8, 8); g.fillRect(x + 15, y - 94, 14, 4);
    g.fillStyle = '#244a7c'; g.fillRect(x + 3, y - 78, 28 + wav, 5);
    g.fillStyle = '#4a311e'; g.fillRect(x - w / 2, y - 26, w, 16);
    g.fillStyle = '#b07c48'; g.fillRect(x - w / 2 + 3, y - 24, w - 6, 11);
    for (let bx = x - w / 2 + 18; bx < x + w / 2 - 4; bx += 18) { g.fillStyle = '#8b5e36'; g.fillRect(bx, y - 24, 2, 11); }
    g.fillStyle = '#d09a62'; g.fillRect(x - w / 2 + 4, y - 23, w - 8, 2);
    g.fillStyle = '#5b3b23'; g.fillRect(x - w / 2 + 4, y - 11, w - 8, 11);
    g.fillStyle = '#7d5534'; g.fillRect(x - w / 2 + 10, y - 9, w - 20, 5);
    g.fillStyle = '#8f6a47'; g.fillRect(x - 30, y, 60, 8); g.fillStyle = '#c39a6a'; g.fillRect(x - 28, y, 56, 3);
    [-w / 2 + 2, w / 2 - 12].forEach((off) => {
      g.fillStyle = '#4a311e'; g.fillRect(x + off, y - 42, 8, 34);
      g.fillStyle = '#ffd36b'; g.fillRect(x + off - 1, y - 50, 10, 10);
      g.fillStyle = '#fff2b6'; g.fillRect(x + off + 1, y - 48, 4, 4);
      g.fillStyle = '#3d2a1a'; g.fillRect(x + off - 2, y - 53, 12, 3);
    });
  }

  function drawFence(g, p) {
    const x = p.x, y = p.y, w = p.w || 120;
    g.fillStyle = 'rgba(8,14,20,0.18)'; g.fillRect(x + 4, y - 3, w - 4, 6);
    g.fillStyle = '#6a4629'; g.fillRect(x, y - 30, w, 6); g.fillStyle = '#9a6d44'; g.fillRect(x, y - 30, w, 2);
    g.fillStyle = '#6a4629'; g.fillRect(x, y - 16, w, 6); g.fillStyle = '#9a6d44'; g.fillRect(x, y - 16, w, 2);
    for (let px = x; px <= x + w - 5; px += 34) {
      g.fillStyle = '#4b3120'; g.fillRect(px, y - 40, 10, 40);
      g.fillStyle = '#8a603c'; g.fillRect(px + 2, y - 38, 4, 36);
      g.fillStyle = '#c39260'; g.fillRect(px + 2, y - 38, 4, 3);
      g.fillStyle = '#352216'; g.fillRect(px + 7, y - 38, 3, 36);
    }
  }

  function drawScorch(g, p, t) {
    pixelBlob(g, p.x, p.y, p.w || 46, p.h || 16, 'rgba(24,20,22,0.55)', 4);
    pixelBlob(g, p.x - 8, p.y - 3, (p.w || 46) * 0.55, (p.h || 16) * 0.6, 'rgba(12,10,14,0.6)', 4);
    if (p.smoke) {
      for (let i = 0; i < 5; i++) {
        const ph = (t * 0.25 + i * 0.2) % 1;
        g.fillStyle = `rgba(70,68,74,${(0.3 * (1 - ph)).toFixed(2)})`;
        g.fillRect(Math.round((p.x + Math.sin(ph * 5 + i) * 12) / 4) * 4, Math.round((p.y - 10 - ph * 65) / 4) * 4, 10 + i * 2, 10);
      }
    }
  }

  function drawBannerPole(g, p, t) {
    const x = p.x, y = p.y, h = p.h || 120;
    g.fillStyle = 'rgba(8,14,20,0.24)'; g.fillRect(x - 10, y - 4, 22, 7);
    g.fillStyle = '#4a311f'; g.fillRect(x - 3, y - h, 6, h);
    g.fillStyle = '#7d5534'; g.fillRect(x - 2, y - h + 2, 2, h - 6);
    g.fillStyle = '#f2c14e'; g.fillRect(x - 5, y - h - 6, 10, 10);
    const wav = Math.round(Math.sin(t * 2.6 + x) * 3);
    const c1 = p.color || '#2d5f98', c2 = p.color2 || '#ffd66b';
    g.fillStyle = c1; g.fillRect(x + 3, y - h + 4, 38 + wav, 30);
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(x + 5, y - h + 7, 22 + wav, 5);
    g.fillStyle = c2; g.fillRect(x + 16, y - h + 14, 8, 8);
    g.fillStyle = c1; g.beginPath(); g.moveTo(x + 3, y - h + 34); g.lineTo(x + 41 + wav, y - h + 34); g.lineTo(x + 22 + wav, y - h + 46); g.closePath(); g.fill();
  }

  function drawBunting(g, p, t) {
    const x1 = p.x1, x2 = p.x2, y = p.y, poleH = 92;
    [x1, x2].forEach((px) => {
      g.fillStyle = 'rgba(8,14,20,0.22)'; g.fillRect(px - 8, y - 4, 18, 6);
      g.fillStyle = '#4a311f'; g.fillRect(px - 3, y - poleH, 6, poleH);
      g.fillStyle = '#f2c14e'; g.fillRect(px - 5, y - poleH - 6, 10, 8);
    });
    const span = x2 - x1;
    const cols = p.colors || ['#e25b4f', '#f2c14e', '#4f9ed8', '#7bd67a', '#f28cb0'];
    const sag = 20;
    for (let i = 0; i <= 28; i++) {
      const u = i / 28, rx = x1 + span * u, ry = y - poleH + 8 + Math.sin(u * Math.PI) * sag;
      g.fillStyle = '#d9c08a'; g.fillRect(Math.round(rx / 4) * 4, Math.round(ry / 4) * 4, 4, 4);
    }
    const count = Math.max(5, Math.floor(span / 30));
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count, rx = x1 + span * u, ry = y - poleH + 8 + Math.sin(u * Math.PI) * sag;
      const wave = Math.sin(t * 3 + i * 0.9) * 2;
      g.fillStyle = cols[i % cols.length];
      g.beginPath(); g.moveTo(rx - 9, ry + 2); g.lineTo(rx + 9, ry + 2); g.lineTo(rx + wave, ry + 22); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(rx - 6, ry + 3, 12, 3);
    }
  }

  function drawWatchtower(g, p, t) {
    const x = p.x, y = p.y, s = p.scale || 1, topY = y - 176 * s;
    g.fillStyle = 'rgba(8,14,20,0.26)'; g.fillRect(x - 42, y - 4, 88, 9);
    const legs = [[-34, -26], [26, -26], [-30, -10], [22, -10]];
    legs.forEach(([lx, rx], i) => {
      g.fillStyle = i < 2 ? '#4b321f' : '#5c3e26';
      g.beginPath(); g.moveTo(x + lx, y); g.lineTo(x + rx, y - 124 * s); g.lineTo(x + rx + 9, y - 124 * s); g.lineTo(x + lx + 9, y); g.closePath(); g.fill();
      g.fillStyle = i < 2 ? '#7a5335' : '#906540'; g.fillRect(x + lx + 2, y - 70 * s, 3, 60 * s);
    });
    g.strokeStyle = '#3f2b1b'; g.lineWidth = 6;
    [[-22, y - 8, 24, y - 112], [28, y - 8, -20, y - 112]].forEach(([x1, y1, x2, y2]) => { g.beginPath(); g.moveTo(x + x1, y1); g.lineTo(x + x2, y2); g.stroke(); });
    g.strokeStyle = '#775137'; g.lineWidth = 2;
    [[-22, y - 8, 24, y - 112], [28, y - 8, -20, y - 112]].forEach(([x1, y1, x2, y2]) => { g.beginPath(); g.moveTo(x + x1, y1); g.lineTo(x + x2, y2); g.stroke(); });
    g.fillStyle = '#5a3c24'; g.fillRect(x + 12, y - 120 * s, 4, 120 * s); g.fillRect(x + 28, y - 120 * s, 4, 120 * s);
    g.fillStyle = '#9a6d46';
    for (let ly = y - 112 * s; ly < y - 6; ly += 14) g.fillRect(x + 14, ly, 16, 3);
    g.fillStyle = '#3e2a1a'; g.fillRect(x - 48, y - 132 * s, 96, 12);
    g.fillStyle = '#8f633d'; g.fillRect(x - 45, y - 130 * s, 90, 7);
    g.fillStyle = '#b58455'; g.fillRect(x - 43, y - 130 * s, 86, 2);
    g.fillStyle = '#54381f'; g.fillRect(x - 48, y - 156 * s, 5, 26 * s); g.fillRect(x + 43, y - 156 * s, 5, 26 * s); g.fillRect(x - 1, y - 156 * s, 4, 26 * s);
    g.fillRect(x - 48, y - 152 * s, 96, 4); g.fillStyle = '#9b6d45'; g.fillRect(x - 46, y - 151 * s, 92, 2);
    g.fillStyle = '#4b321f'; g.fillRect(x - 38, y - 186 * s, 6, 58 * s); g.fillRect(x + 32, y - 186 * s, 6, 58 * s);
    g.fillStyle = '#5d3c22'; g.fillRect(x - 44, y - 184 * s, 88, 8);
    g.fillStyle = 'rgba(12,20,28,0.55)'; g.fillRect(x - 32, y - 178 * s, 64, 46 * s);
    g.fillStyle = '#2f6a67'; g.fillRect(x - 30, y - 122, 60, 30); g.fillStyle = '#3f8a84'; g.fillRect(x - 28, y - 120, 56, 5);
    g.save();
    g.beginPath(); g.moveTo(x - 56, y - 186 * s); g.lineTo(x - 26, y - 218 * s); g.lineTo(x + 26, y - 218 * s); g.lineTo(x + 56, y - 186 * s); g.closePath();
    g.fillStyle = '#a34a39'; g.fill(); g.clip();
    for (let ry = y - 214 * s; ry < y - 184 * s; ry += 8) {
      g.fillStyle = '#7f352a'; g.fillRect(x - 60, ry, 120, 3);
      g.fillStyle = '#cd6a50'; const off = (Math.floor((ry + 214 * s) / 8) % 2) ? 8 : 0;
      for (let rx = x - 52 + off; rx < x + 54; rx += 16) g.fillRect(rx, ry + 3, 6, 3);
    }
    g.restore();
    g.fillStyle = '#6f2d24'; g.fillRect(x - 56, y - 187 * s, 112, 4);
    g.fillStyle = '#4a311f'; g.fillRect(x - 2, topY - 26, 5, 36);
    const wav = Math.round(Math.sin(t * 3 + x) * 3);
    g.fillStyle = '#f2c14e'; g.fillRect(x + 3, topY - 24, 34 + wav, 20);
    g.fillStyle = '#2d5c94'; g.fillRect(x + 5, topY - 22, 28 + wav, 14);
    g.fillStyle = '#ffe38b'; g.fillRect(x + 15, topY - 19, 6, 6);
    g.fillStyle = '#f2c14e'; g.fillRect(x - 38, y - 130, 76, 4);
    g.fillStyle = '#2e5f97'; g.fillRect(x - 7, y - 128, 26, 44);
    g.fillStyle = '#427bb7'; g.fillRect(x - 4, y - 125, 20, 10);
    g.fillStyle = '#f2c14e'; g.fillRect(x - 2, y - 112, 10, 10); g.fillRect(x + 1, y - 108, 16, 4);
  }

  function drawConstruction(g, p, t) {
    const x = p.x, y = p.y, w = p.w, h = p.h, base = y + h, cx = x + w / 2;
    const S = { base: '#bcb4a4', light: '#e0d9c8', shade: '#938b7c', deep: '#6d665b', mortar: '#7f786c' };
    const stoneRect = (ax, ay, aw, ah, bw, bh) => {
      g.fillStyle = S.mortar; g.fillRect(ax, ay, aw, ah);
      let row = 0;
      for (let by = ay + 2; by < ay + ah - 2; by += bh + 2, row++) {
        const off = row % 2 ? bw / 2 : 0;
        for (let bx = ax + 2 - off; bx < ax + aw - 2; bx += bw + 2) {
          const x0 = Math.max(ax + 2, bx), x1 = Math.min(ax + aw - 2, bx + bw);
          if (x1 - x0 < 5) continue;
          const hsh = hash2(Math.round(bx + 5), Math.round(by + 9)) % 3;
          g.fillStyle = hsh === 0 ? S.base : (hsh === 1 ? '#c9c1b0' : '#d4ccba');
          g.fillRect(x0, by, x1 - x0, Math.min(bh, ay + ah - 2 - by));
          g.fillStyle = S.light; g.fillRect(x0, by, x1 - x0, 2);
          g.fillStyle = S.shade; g.fillRect(x0, Math.min(ay + ah - 2, by + bh - 2), x1 - x0, 2);
        }
      }
    };
    const woodBeam = (ax, ay, aw, ah) => {
      g.fillStyle = '#5d3f26'; g.fillRect(ax, ay, aw, ah);
      g.fillStyle = '#a37448'; g.fillRect(ax + 2, ay + 2, aw - 4, Math.max(2, ah - 8));
      g.fillStyle = '#c69461'; g.fillRect(ax + 3, ay + 2, Math.max(2, aw - 8), 2);
    };
    g.fillStyle = 'rgba(8,14,18,0.25)'; g.fillRect(x + 20, base - 4, w - 40, 12);
    pixelBlob(g, cx, base - 2, w * 0.46, 18, 'rgba(40,86,50,0.5)', 4);
    // crane
    woodBeam(x + w - 138, base - 250, 12, 242);
    woodBeam(x + w - 200, base - 240, 86, 10);
    g.fillStyle = '#3e2b1b'; g.fillRect(x + w - 128, base - 244, 2, 78);
    g.fillStyle = '#7e5a3a'; g.fillRect(x + w - 132, base - 172, 30, 24); g.fillStyle = '#b99262'; g.fillRect(x + w - 130, base - 170, 26, 4);
    woodBeam(x + w - 194, base - 232, 6, 40);
    // foundation
    stoneRect(x + 34, base - 48, w - 68, 46, 34, 18);
    g.fillStyle = S.light; g.fillRect(x + 36, base - 48, w - 72, 4);
    // central keep
    const keepW = 190, keepX = cx - keepW / 2, keepTop = y + h * 0.34;
    stoneRect(keepX, keepTop, keepW, base - 48 - keepTop + 2, 30, 17);
    const jag = [18, 42, 26, 56, 34, 22, 48, 28];
    for (let i = 0; i < jag.length; i++) {
      const jx = keepX + i * (keepW / jag.length);
      g.fillStyle = S.mortar; g.fillRect(jx, keepTop - jag[i], keepW / jag.length + 1, jag[i] + 2);
      g.fillStyle = S.base; g.fillRect(jx + 2, keepTop - jag[i] + 2, keepW / jag.length - 4, jag[i]);
      g.fillStyle = S.light; g.fillRect(jx + 2, keepTop - jag[i] + 2, keepW / jag.length - 4, 3);
    }
    g.fillStyle = '#2f3547'; g.fillRect(keepX + 44, keepTop + 42, 24, 38); g.fillRect(keepX + keepW - 68, keepTop + 42, 24, 38); g.fillRect(cx - 16, keepTop + 66, 32, 46);
    g.fillStyle = '#4c536b'; g.fillRect(keepX + 48, keepTop + 46, 8, 14); g.fillRect(keepX + keepW - 64, keepTop + 46, 8, 14);
    // left tower
    const ltW = 92, ltX = x + 52, ltTop = y + h * 0.22;
    stoneRect(ltX, ltTop, ltW, base - 48 - ltTop + 2, 26, 16);
    for (let i = 0; i < 4; i++) {
      if (i === 2) continue;
      g.fillStyle = S.mortar; g.fillRect(ltX + i * 24 - 1, ltTop - 14, 22, 16);
      g.fillStyle = S.base; g.fillRect(ltX + i * 24 + 1, ltTop - 12, 18, 14);
      g.fillStyle = S.light; g.fillRect(ltX + i * 24 + 1, ltTop - 12, 18, 3);
    }
    g.fillStyle = '#2f3547'; g.fillRect(ltX + 30, ltTop + 44, 22, 36);
    // right tower
    const rtW = 88, rtX = x + w - 138, rtTop = y + h * 0.18;
    stoneRect(rtX, rtTop, rtW, base - 48 - rtTop + 2, 26, 16);
    for (let i = 0; i < 4; i++) {
      if (i === 1) continue;
      g.fillStyle = S.mortar; g.fillRect(rtX + i * 23 - 1, rtTop - 14, 21, 16);
      g.fillStyle = S.base; g.fillRect(rtX + i * 23 + 1, rtTop - 12, 17, 14);
      g.fillStyle = S.light; g.fillRect(rtX + i * 23 + 1, rtTop - 12, 17, 3);
    }
    g.fillStyle = '#2f3547'; g.fillRect(rtX + 28, rtTop + 48, 22, 36);
    // scaffolding
    const scTop = keepTop - 34;
    [keepX - 16, keepX + 54, keepX + keepW - 54, keepX + keepW + 16].forEach((sx) => {
      woodBeam(sx, scTop, 7, base - 48 - scTop); woodBeam(sx, scTop + 66, 7, 6);
    });
    [scTop + 2, scTop + 68, scTop + 136].forEach((sy) => woodBeam(keepX - 18, sy, keepW + 36, 6));
    g.strokeStyle = '#6d4a2d'; g.lineWidth = 5;
    for (let bx = keepX - 12; bx < keepX + keepW; bx += 108) {
      g.beginPath(); g.moveTo(bx, scTop + 68); g.lineTo(bx + 64, scTop + 2); g.stroke();
    }
    // stone blocks
    [[x + 34, base - 26, 30, 18], [x + 68, base - 22, 24, 14], [x + w - 80, base - 26, 34, 18], [x + w - 122, base - 20, 26, 14], [cx - 120, base - 24, 28, 16]].forEach(([bx, by, bw, bh]) => {
      g.fillStyle = S.deep; g.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
      g.fillStyle = S.base; g.fillRect(bx, by, bw, bh);
      g.fillStyle = S.light; g.fillRect(bx, by, bw, 4); g.fillStyle = S.shade; g.fillRect(bx + bw - 5, by, 5, bh);
    });
    g.fillStyle = '#5a3c23'; g.fillRect(x + w - 92, base - 40, 40, 24);
    g.fillStyle = '#e9d8ac'; g.fillRect(x + w - 88, base - 46, 32, 10); g.fillStyle = '#7c9ac0'; g.fillRect(x + w - 85, base - 44, 10, 6);
    // banners
    const wav = Math.round(Math.sin(t * 2.2 + x) * 2);
    g.fillStyle = '#4a311f'; g.fillRect(x + 20, y - 28, 6, 128); g.fillRect(x + w - 26, y - 28, 6, 128);
    [[x + 26, y - 24, 28 + wav], [x + w - 56, y - 24, 28 - wav]].forEach(([bx, by, bw]) => {
      g.fillStyle = '#2d5d95'; g.fillRect(bx, by, bw, 42);
      g.fillStyle = '#4179b6'; g.fillRect(bx + 3, by + 3, bw - 6, 8);
      g.fillStyle = '#f2c14e'; g.fillRect(bx + bw / 2 - 5, by + 15, 10, 10); g.fillRect(bx + bw / 2 - 2, by + 19, 14, 4);
    });
    // tent
    g.fillStyle = '#43575a'; g.beginPath(); g.moveTo(cx + 110, base - 4); g.lineTo(cx + 142, base - 52); g.lineTo(cx + 174, base - 4); g.closePath(); g.fill();
    g.fillStyle = '#5d787a'; g.beginPath(); g.moveTo(cx + 118, base - 4); g.lineTo(cx + 142, base - 44); g.lineTo(cx + 148, base - 4); g.closePath(); g.fill();
  }

  function drawCastle(g, p, t) {
    const x = p.x, y = p.y, w = p.w, h = p.h, base = y + h, cx = x + w / 2;
    const S = { light: '#f1ead9', base: '#d5cebc', mid: '#bbb3a1', shade: '#9a9281', deep: '#6e685c', mortar: '#8a8375' };
    const R = { light: '#71a6de', base: '#4b7eb8', dark: '#356297', deep: '#254a76' };
    const G = { light: '#ffe7a0', base: '#f2c14e', dark: '#b8862c' };
    const Q = (v) => Math.round(v / 4) * 4;
    g.fillStyle = 'rgba(8,14,22,0.28)'; g.fillRect(x - 6, base - 4, w + 12, 12); g.fillRect(x + 24, base + 6, w - 48, 9);
    const stoneRect = (ax, ay, aw, ah, bw = 32, bh = 18) => {
      g.fillStyle = S.mortar; g.fillRect(ax, ay, aw, ah);
      let row = 0;
      for (let by = ay + 2; by < ay + ah - 2; by += bh + 2, row++) {
        const off = row % 2 ? bw / 2 : 0;
        for (let bx = ax + 2 - off; bx < ax + aw - 2; bx += bw + 2) {
          const x0 = Math.max(ax + 2, bx), x1 = Math.min(ax + aw - 2, bx + bw);
          if (x1 - x0 < 5) continue;
          const hsh = hash2(Math.round(bx + 13), Math.round(by + 7)) % 3;
          g.fillStyle = hsh === 0 ? S.base : (hsh === 1 ? S.mid : '#cac2b0');
          g.fillRect(x0, by, x1 - x0, Math.min(bh, ay + ah - 2 - by));
          g.fillStyle = S.light; g.fillRect(x0, by, x1 - x0, 2);
          g.fillStyle = S.shade; g.fillRect(x0, Math.min(ay + ah - 2, by + bh - 2), x1 - x0, 2);
        }
      }
    };
    const towerRoof = (tx, ty, tw, th, color) => {
      for (let i = 0; i < th; i += 4) {
        const frac = i / th;
        const half = Math.round(((tw / 2 + 8) * (1 - frac) + 2) / 4) * 4;
        const yy = Q(ty - i - 4);
        g.fillStyle = color.dark; g.fillRect(Q(tx) - half, yy, half * 2, 4);
        g.fillStyle = color.base; g.fillRect(Q(tx) - half + 4, yy, Math.max(4, half * 2 - 8), 4);
        if (i < th * 0.52) { g.fillStyle = color.light; g.fillRect(Q(tx) - half + 6, yy, Math.max(4, Math.round(half * 0.75 / 4) * 4), 4); }
        else { g.fillStyle = color.light; g.fillRect(Q(tx) - Math.round(half * 0.18 / 4) * 4, yy, Math.max(4, Math.round(half * 0.34 / 4) * 4), 4); }
      }
      g.fillStyle = G.dark; g.fillRect(Q(tx) - 7, Q(ty - th - 12), 14, 16);
      g.fillStyle = G.base; g.fillRect(Q(tx) - 5, Q(ty - th - 14), 10, 14);
      g.fillStyle = G.light; g.fillRect(Q(tx) - 3, Q(ty - th - 12), 4, 6);
      const wav = Math.round(Math.sin(t * 3.2 + tx * 0.05) * 2);
      g.fillStyle = '#25528a'; g.fillRect(Q(tx + 5), Q(ty - th - 28), 22, 12);
      g.fillStyle = '#3c75b5'; g.fillRect(Q(tx + 7), Q(ty - th - 26), 14, 4);
      g.fillStyle = '#f2c14e'; g.fillRect(Q(tx + 12), Q(ty - th - 24), 6, 6);
      g.fillStyle = '#1f4470'; g.fillRect(Q(tx + 27 + wav), Q(ty - th - 28), 4, 12);
    };
    const crenels = (ax, ay, aw, cw = 14, ch = 12, gap = 8) => {
      for (let bx = ax; bx <= ax + aw - cw; bx += cw + gap) {
        g.fillStyle = S.mortar; g.fillRect(bx - 1, ay - ch - 1, cw + 2, ch + 2);
        g.fillStyle = S.base; g.fillRect(bx, ay - ch, cw, ch);
        g.fillStyle = S.light; g.fillRect(bx, ay - ch, cw, 3);
        g.fillStyle = S.shade; g.fillRect(bx + cw - 3, ay - ch, 3, ch);
      }
    };
    const litWindow = (wx, wy, ww = 20, wh = 30) => {
      g.fillStyle = S.deep; g.fillRect(wx - 4, wy - 5, ww + 8, wh + 10);
      g.fillStyle = G.base; g.fillRect(wx, wy, ww, wh);
      g.fillStyle = '#fff0ae'; g.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);
      g.fillStyle = '#e29a3d'; g.fillRect(wx + 3, wy + wh - 9, ww - 6, 6);
      g.fillStyle = S.deep; g.fillRect(wx + ww / 2 - 2, wy, 4, wh); g.fillRect(wx, wy + wh / 2 - 2, ww, 4);
      g.fillStyle = S.light; g.fillRect(wx - 6, wy + wh + 4, ww + 12, 4);
    };
    const banner = (bx, by, bw = 22, bh = 46) => {
      g.fillStyle = G.dark; g.fillRect(bx - 4, by - 5, bw + 8, 5);
      g.fillStyle = '#244f85'; g.fillRect(bx, by, bw, bh - 6);
      g.fillStyle = '#3270b0'; g.fillRect(bx + 3, by + 3, bw - 6, bh - 15);
      g.fillStyle = G.base; g.fillRect(bx + bw / 2 - 5, by + bh / 2 - 10, 10, 10);
      g.fillStyle = G.light; g.fillRect(bx + bw / 2 - 2, by + bh / 2 - 7, 4, 4);
      g.fillStyle = '#1f4473'; g.beginPath(); g.moveTo(bx, by + bh - 6); g.lineTo(bx + bw / 2, by + bh + 5); g.lineTo(bx + bw, by + bh - 6); g.closePath(); g.fill();
    };
    // rear towers & keep
    const keepW = 132, keepX = cx - keepW / 2, keepTop = y, rearTW = 78;
    const rlX = x + w * 0.24, rrX = x + w * 0.76;
    stoneRect(rlX - rearTW / 2, y + 78, rearTW, h - 78 - 44, 26, 16); towerRoof(rlX, y + 78, rearTW, 44, R);
    stoneRect(rrX - rearTW / 2, y + 78, rearTW, h - 78 - 44, 26, 16); towerRoof(rrX, y + 78, rearTW, 44, R);
    litWindow(rlX - 9, y + 154, 18, 28); litWindow(rrX - 9, y + 154, 18, 28);
    stoneRect(keepX, keepTop + 64, keepW, h - 64 - 70, 28, 16);
    crenels(keepX, keepTop + 64, keepW, 16, 12, 10);
    towerRoof(cx, keepTop + 58, keepW - 28, 32, R);
    g.fillStyle = S.light; g.fillRect(keepX, keepTop + 128, keepW, 4); g.fillStyle = S.shade; g.fillRect(keepX, keepTop + 132, keepW, 3);
    g.fillStyle = S.deep; g.fillRect(cx - 28, keepTop + 90, 56, 52);
    g.fillStyle = G.base; g.fillRect(cx - 23, keepTop + 95, 46, 42);
    g.fillStyle = '#fff1b5'; g.fillRect(cx - 17, keepTop + 100, 34, 32);
    g.fillStyle = '#e2a444'; g.fillRect(cx - 17, keepTop + 116, 34, 5); g.fillRect(cx - 2, keepTop + 100, 4, 32);
    g.fillStyle = '#fff8d8'; g.fillRect(cx - 14, keepTop + 103, 10, 10);
    litWindow(cx - 70, keepTop + 144, 16, 24); litWindow(cx + 54, keepTop + 144, 16, 24);
    litWindow(cx - 68, keepTop + 184, 16, 24); litWindow(cx + 52, keepTop + 184, 16, 24);
    banner(cx - 84, keepTop + 104, 18, 38); banner(cx + 66, keepTop + 104, 18, 38);
    // front wall
    const wallTop = y + h * 0.44, fwX = x + 34, fwW = w - 68;
    stoneRect(fwX, wallTop, fwW, base - wallTop - 4, 34, 18);
    crenels(fwX, wallTop, fwW, 16, 13, 10);
    g.fillStyle = G.dark; g.fillRect(fwX, wallTop + 98, fwW, 5); g.fillStyle = G.base; g.fillRect(fwX, wallTop + 93, fwW, 5);
    for (let i = 0; i < 8; i++) {
      const sx = fwX + 46 + i * ((fwW - 92) / 7);
      if (Math.abs(sx - cx) < 92) continue;
      g.fillStyle = S.deep; g.fillRect(sx - 4, wallTop + 38, 8, 28); g.fillStyle = '#3c4258'; g.fillRect(sx - 1, wallTop + 42, 2, 20);
      litWindow(sx - 10, wallTop + 114, 20, 28);
      banner(sx - 9, wallTop + 52, 18, 34);
    }
    for (let i = 0; i < 13; i++) {
      g.fillStyle = i % 3 ? '#3d7b4c' : '#5ba666';
      g.fillRect(fwX + 18 + (i % 3) * 6 + (i > 6 ? 12 : 0), wallTop + 14 + i * 11, 8, 8);
    }
    // front towers
    const ftW = 88, flX = x + w * 0.165, frX = x + w * 0.835;
    [flX, frX].forEach((tx) => {
      const tTop = wallTop - 48;
      stoneRect(tx - ftW / 2, tTop, ftW, base - tTop - 4, 26, 18);
      crenels(tx - ftW / 2, tTop, ftW, 15, 14, 9);
      g.fillStyle = S.light; g.fillRect(tx - ftW / 2, tTop + 38, ftW, 4); g.fillStyle = S.shade; g.fillRect(tx - ftW / 2, tTop + 42, ftW, 3);
      towerRoof(tx, tTop - 2, ftW - 18, 50, R);
      litWindow(tx - 11, tTop + 84, 22, 32); litWindow(tx - 11, tTop + 154, 22, 32);
      banner(tx - 12, tTop + 214, 24, 48);
    });
    // gatehouse
    const ghW = 168, ghX = cx - ghW / 2, ghTop = wallTop - 66;
    stoneRect(ghX, ghTop, ghW, base - ghTop, 28, 18);
    crenels(ghX, ghTop, ghW, 18, 16, 11);
    g.fillStyle = S.light; g.fillRect(ghX, ghTop + 42, ghW, 4); g.fillStyle = S.shade; g.fillRect(ghX, ghTop + 46, ghW, 3);
    const gateW = 78, gateH = 102, gateX = cx - gateW / 2, gateY = base - gateH;
    g.fillStyle = S.deep; g.fillRect(gateX - 14, gateY - 18, gateW + 28, gateH + 10);
    g.fillStyle = G.dark; g.fillRect(gateX - 14, gateY - 18, gateW + 28, 5); g.fillStyle = S.shade; g.fillRect(gateX - 8, gateY - 11, gateW + 16, 6);
    g.fillStyle = '#171a27'; g.fillRect(gateX, gateY + 8, gateW, gateH - 8); g.fillRect(gateX + 8, gateY, gateW - 16, 8); g.fillRect(gateX + 18, gateY - 8, gateW - 36, 8);
    g.fillStyle = '#332b3c'; g.fillRect(gateX + 10, gateY + 26, gateW - 20, gateH - 26); g.fillStyle = '#4a3a44'; g.fillRect(gateX + 10, gateY + 26, gateW - 20, 18);
    g.fillStyle = 'rgba(255,206,112,0.24)'; g.fillRect(gateX + 16, gateY + 46, gateW - 32, gateH - 54);
    g.fillStyle = 'rgba(255,232,164,0.16)'; g.fillRect(gateX + 28, gateY + 62, 26, gateH - 70);
    g.fillStyle = '#5c4e47';
    for (let bx = gateX + 14; bx < gateX + gateW - 10; bx += 12) g.fillRect(bx, gateY - 1, 4, 32);
    g.fillRect(gateX + 10, gateY + 15, gateW - 20, 4); g.fillRect(gateX + 10, gateY + 27, gateW - 20, 4);
    g.fillStyle = '#6e4528'; g.fillRect(gateX - 5, gateY + 28, 15, gateH - 36); g.fillRect(gateX + gateW - 10, gateY + 28, 15, gateH - 36);
    g.fillStyle = '#90603a'; g.fillRect(gateX - 2, gateY + 32, 5, gateH - 46); g.fillRect(gateX + gateW - 7, gateY + 32, 5, gateH - 46);
    g.fillStyle = G.base; g.fillRect(gateX + 4, gateY + 40, 4, 24); g.fillRect(gateX + gateW - 8, gateY + 40, 4, 24);
    const emY = ghTop + 80;
    pixelBlob(g, cx, emY, 24, 24, G.dark, 4); pixelBlob(g, cx, emY, 19, 19, G.base, 4); pixelBlob(g, cx, emY, 9, 9, '#fff4c8', 4);
    g.fillStyle = G.light;
    g.fillRect(cx - 3, emY - 36, 6, 10); g.fillRect(cx - 3, emY + 26, 6, 10); g.fillRect(cx - 36, emY - 3, 10, 6); g.fillRect(cx + 26, emY - 3, 10, 6);
    g.fillStyle = G.base;
    g.fillRect(cx - 26, emY - 26, 8, 8); g.fillRect(cx + 18, emY - 26, 8, 8); g.fillRect(cx - 26, emY + 18, 8, 8); g.fillRect(cx + 18, emY + 18, 8, 8);
    banner(ghX + 16, ghTop + 60, 22, 50); banner(ghX + ghW - 38, ghTop + 60, 22, 50);
    litWindow(ghX + 28, ghTop + 138, 18, 26); litWindow(ghX + ghW - 46, ghTop + 138, 18, 26);
    // steps
    for (let i = 0; i < 3; i++) {
      const sw = 216 - i * 22, sy = base - 4 + i * 6;
      g.fillStyle = S.deep; g.fillRect(cx - sw / 2 - 2, sy, sw + 4, 8);
      g.fillStyle = i === 0 ? S.base : S.light; g.fillRect(cx - sw / 2, sy, sw, 5);
      g.fillStyle = S.mid; g.fillRect(cx - sw / 2 + 8, sy + 5, sw - 16, 2);
    }
    [[x + 20, 1], [x + w - 26, -1]].forEach(([bx, dir]) => {
      g.fillStyle = G.dark; g.fillRect(bx, base - 58, 7, 58); g.fillStyle = G.base; g.fillRect(bx + 1, base - 58, 4, 58);
      g.fillStyle = '#2c5e99'; g.fillRect(bx - 8 * dir, base - 54, 22, 30);
      g.fillStyle = '#3d78b8'; g.fillRect(bx - 6 * dir, base - 50, 16, 6);
      g.fillStyle = G.light; g.fillRect(bx + 2, base - 42, 6, 6);
    });
    g.fillStyle = 'rgba(255,255,255,0.2)';
    g.fillRect(x + 74, y + 18, 4, 4); g.fillRect(cx - 4, keepTop - 10, 4, 4); g.fillRect(x + w - 80, y + 26, 4, 4);
  }

  function drawForge(g, p, t) {
    const x = p.x, y = p.y, w = p.w, h = p.h, base = y + h, cx = x + w / 2;
    const ST = { base: '#5b6472', light: '#8b95a4', shade: '#3f4756', deep: '#29303d', mortar: '#232a36' };
    const blockRect = (ax, ay, aw, ah, bw = 34, bh = 20) => {
      g.fillStyle = ST.mortar; g.fillRect(ax, ay, aw, ah);
      let row = 0;
      for (let by = ay + 2; by < ay + ah - 2; by += bh + 2, row++) {
        const off = row % 2 ? bw / 2 : 0;
        for (let bx = ax + 2 - off; bx < ax + aw - 2; bx += bw + 2) {
          const x0 = Math.max(ax + 2, bx), x1 = Math.min(ax + aw - 2, bx + bw);
          if (x1 - x0 < 5) continue;
          const hsh = hash2(Math.round(bx), Math.round(by)) % 3;
          g.fillStyle = hsh === 0 ? ST.base : (hsh === 1 ? '#697382' : '#525c6a');
          g.fillRect(x0, by, x1 - x0, Math.min(bh, ay + ah - 2 - by));
          g.fillStyle = ST.light; g.fillRect(x0, by, x1 - x0, 2);
          g.fillStyle = ST.shade; g.fillRect(x0, Math.min(ay + ah - 2, by + bh - 2), x1 - x0, 2);
        }
      }
    };
    g.fillStyle = 'rgba(4,8,14,0.35)'; g.fillRect(x + 8, base - 4, w - 16, 12);
    // hood/chimney
    g.fillStyle = '#2b3342'; g.beginPath(); g.moveTo(cx - 60, y + 64); g.lineTo(cx - 36, y - 6); g.lineTo(cx + 36, y - 6); g.lineTo(cx + 60, y + 64); g.closePath(); g.fill();
    g.fillStyle = '#3a4457'; g.beginPath(); g.moveTo(cx - 54, y + 60); g.lineTo(cx - 34, y); g.lineTo(cx - 8, y); g.lineTo(cx - 22, y + 60); g.closePath(); g.fill();
    g.fillStyle = '#1c2330'; g.fillRect(cx - 40, y - 14, 80, 14); g.fillStyle = '#4a566b'; g.fillRect(cx - 44, y - 16, 88, 5);
    blockRect(x + 14, y + 62, w - 28, base - y - 70, 38, 22);
    blockRect(x - 2, y + 104, 28, base - y - 122, 24, 18);
    blockRect(x + w - 26, y + 104, 28, base - y - 122, 24, 18);
    const mouthX = cx - 58, mouthY = base - 108, mouthW = 116, mouthH = 86;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.1);
    g.fillStyle = '#0d1220'; g.fillRect(mouthX - 10, mouthY - 10, mouthW + 20, mouthH + 12); g.fillRect(mouthX + 8, mouthY - 20, mouthW - 16, 12);
    g.fillStyle = '#1a2233'; g.fillRect(mouthX, mouthY, mouthW, mouthH);
    g.fillStyle = '#0f5866'; g.fillRect(mouthX + 8, mouthY + 14, mouthW - 16, mouthH - 14);
    g.fillStyle = '#1a8f9e'; g.fillRect(mouthX + 14, mouthY + 30 - Math.round(pulse * 6), mouthW - 28, mouthH - 30 + Math.round(pulse * 6));
    g.fillStyle = '#45d7dc'; g.fillRect(mouthX + 26, mouthY + 44 - Math.round(pulse * 10), mouthW - 52, mouthH - 44 + Math.round(pulse * 10));
    g.fillStyle = '#c4fbf5'; g.fillRect(mouthX + 40, mouthY + 58 - Math.round(pulse * 8), mouthW - 80, mouthH - 58 + Math.round(pulse * 8));
    g.fillStyle = '#252d3c';
    for (let bx = mouthX + 14; bx < mouthX + mouthW - 8; bx += 22) g.fillRect(bx, mouthY, 5, mouthH);
    g.fillRect(mouthX, mouthY + 28, mouthW, 5); g.fillRect(mouthX, mouthY + 60, mouthW, 5);
    // rune band
    g.fillStyle = '#2a3344'; g.fillRect(cx - 96, y + 66, 192, 24);
    for (let i = 0; i < 7; i++) {
      const rx = cx - 82 + i * 27;
      const on = (i + Math.floor(t * 2)) % 3 !== 0;
      g.fillStyle = on ? '#6fe9ea' : '#2d6d78';
      g.fillRect(rx, y + 72, 4, 12); g.fillRect(rx + 6, y + 76, 8, 4); g.fillRect(rx, y + 80, 10, 4);
    }
    g.fillStyle = '#7b5d3d'; g.fillRect(x + 24, y + 78, 56, 10); g.fillRect(x + w - 80, y + 86, 56, 10);
    g.fillStyle = '#b38a5c'; g.fillRect(x + 24, y + 80, 48, 3); g.fillRect(x + w - 80, y + 88, 48, 3);
    g.fillStyle = '#4a3725'; g.fillRect(x + 70, y + 78, 12, 22); g.fillRect(x + w - 84, y + 86, 12, 22);
    // gear
    const gx = x + 20, gy = y + 150;
    g.fillStyle = '#3a2f27';
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 0.25; g.fillRect(Math.round(gx + Math.cos(a) * 27 - 5), Math.round(gy + Math.sin(a) * 27 - 5), 10, 10); }
    pixelBlob(g, gx, gy, 24, 24, '#8a6b44', 4); pixelBlob(g, gx, gy, 15, 15, '#3a2f27', 4); pixelBlob(g, gx, gy, 6, 6, '#c59a5e', 4);
    // anvil
    const ax = cx + 6, ay = base - 2;
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(ax - 34, ay - 6, 72, 8);
    g.fillStyle = '#2a2f3a'; g.fillRect(ax - 16, ay - 22, 32, 18); g.fillStyle = '#3d4452'; g.fillRect(ax - 12, ay - 20, 12, 14);
    g.fillStyle = '#333a47'; g.fillRect(ax - 36, ay - 42, 72, 16); g.fillStyle = '#596274'; g.fillRect(ax - 34, ay - 42, 68, 5);
    g.fillStyle = '#444c5c'; g.fillRect(ax - 50, ay - 40, 18, 12); g.fillRect(ax + 32, ay - 38, 12, 8);
    g.fillStyle = '#8a6038'; g.fillRect(ax + 2, ay - 58, 6, 28); g.fillStyle = '#c59a5e'; g.fillRect(ax + 3, ay - 56, 2, 22);
    g.fillStyle = '#6f7889'; g.fillRect(ax - 8, ay - 66, 26, 12); g.fillStyle = '#aab3c2'; g.fillRect(ax - 6, ay - 64, 16, 4);
    for (let i = 0; i < 6; i++) {
      const ph = (t * 0.55 + i * 0.18) % 1, ex = cx + Math.sin(i * 2.1 + t) * 38 * (0.4 + ph), ey = mouthY - ph * 80;
      g.fillStyle = i % 2 ? `rgba(111,233,234,${(1 - ph) * 0.7})` : `rgba(255,196,104,${(1 - ph) * 0.7})`;
      g.fillRect(Math.round(ex / 4) * 4, Math.round(ey / 4) * 4, 4, 4);
    }
  }

  function drawPillar(g, p, t) {
    const x = p.x, y = p.y, h = p.h || 150, w = 40;
    g.fillStyle = 'rgba(4,8,14,0.38)'; g.fillRect(x - 30, y - 5, 64, 10);
    g.fillStyle = '#262e3e'; g.fillRect(x - 29, y - 16, 58, 16);
    g.fillStyle = '#4c586c'; g.fillRect(x - 27, y - 14, 54, 8); g.fillStyle = '#6f7d94'; g.fillRect(x - 25, y - 14, 50, 3);
    g.fillStyle = '#3e495d'; g.fillRect(x - 18, y - h + 22, w - 4, h - 36);
    g.fillStyle = '#56647c'; g.fillRect(x - 15, y - h + 24, 14, h - 40);
    g.fillStyle = '#2c3546'; g.fillRect(x + 8, y - h + 22, 14, h - 36);
    g.fillStyle = '#73829a'; g.fillRect(x - 15, y - h + 26, 4, h - 46);
    g.fillStyle = 'rgba(20,26,38,0.4)'; g.fillRect(x - 6, y - h + 30, 2, h - 50); g.fillRect(x + 1, y - h + 30, 2, h - 50);
    for (let i = 0; i < 4; i++) {
      const ry = y - h + 42 + i * 26, on = Math.sin(t * 1.8 + i + x * 0.02) > -0.3;
      g.fillStyle = on ? '#63dfe2' : '#2c6b75';
      g.fillRect(x - 4, ry, 4, 12); g.fillRect(x, ry + 4, 8, 4); g.fillRect(x + 8, ry + 8, 4, 4);
    }
    g.fillStyle = '#262e3e'; g.fillRect(x - 30, y - h, 60, 24);
    g.fillStyle = '#4c586c'; g.fillRect(x - 27, y - h + 3, 54, 10); g.fillStyle = '#7a8aa2'; g.fillRect(x - 25, y - h + 3, 50, 3);
    g.fillStyle = '#63dfe2'; g.fillRect(x - 20, y - h + 16, 40, 3);
    g.fillStyle = '#3a7a55'; g.fillRect(x - 22, y - 22, 10, 8); g.fillRect(x + 12, y - h + 2, 12, 8);
  }

  function drawForgeDoor(g, p, t) {
    const x = p.x, y = p.y;
    g.fillStyle = 'rgba(6,10,18,0.35)'; g.fillRect(x - 100, y - 12, 200, 20);
    pixelBlob(g, x, y - 84, 150, 110, '#5e626b', 8);
    pixelBlob(g, x - 62, y - 106, 84, 86, '#7a7f89', 8);
    pixelBlob(g, x + 66, y - 96, 78, 88, '#6c717b', 8);
    pixelBlob(g, x - 92, y - 128, 46, 34, '#959ba4', 8);
    pixelBlob(g, x + 84, y - 140, 50, 36, '#8a909a', 8);
    pixelBlob(g, x - 94, y - 146, 38, 12, '#e9f0f5', 4);
    pixelBlob(g, x + 86, y - 162, 40, 12, '#e9f0f5', 4);
    g.fillStyle = '#3a3f4a'; g.fillRect(x - 82, y - 156, 164, 154);
    g.fillStyle = '#565d69'; g.fillRect(x - 76, y - 150, 152, 148);
    g.fillStyle = '#777f8b'; g.fillRect(x - 70, y - 146, 140, 8);
    g.fillStyle = '#2f3540'; g.fillRect(x - 74, y - 44, 148, 42);
    g.fillStyle = '#1c2430'; g.fillRect(x - 56, y - 140, 112, 138); g.fillRect(x - 66, y - 116, 132, 114); g.fillRect(x - 72, y - 84, 144, 84);
    g.fillStyle = '#394354'; g.fillRect(x - 54, y - 136, 54, 134); g.fillRect(x, y - 136, 54, 134);
    g.fillStyle = '#4a566b'; g.fillRect(x - 50, y - 132, 18, 124); g.fillRect(x + 4, y - 132, 18, 124);
    g.fillStyle = '#2d3645'; g.fillRect(x - 28, y - 132, 8, 124); g.fillRect(x + 20, y - 132, 8, 124);
    g.fillStyle = '#141b26'; g.fillRect(x - 3, y - 142, 6, 140);
    const glow = 0.55 + 0.45 * Math.sin(t * 2.2);
    for (let i = 0; i < 5; i++) {
      const ry = y - 126 + i * 22;
      g.fillStyle = `rgba(111,233,234,${(0.35 + glow * 0.6).toFixed(2)})`;
      g.fillRect(x - 40, ry, 12, 4); g.fillRect(x - 34, ry - 4, 4, 12);
      g.fillRect(x + 28, ry, 12, 4); g.fillRect(x + 30, ry - 4, 4, 12);
    }
    pixelBlob(g, x, y - 96, 26, 26, '#232c3a', 4); pixelBlob(g, x, y - 96, 20, 20, '#c59b4a', 4);
    pixelBlob(g, x, y - 96, 13, 13, '#f2d58a', 4); pixelBlob(g, x, y - 96, 6, 6, `rgba(111,233,234,${(0.7 + glow * 0.3).toFixed(2)})`, 4);
    g.fillStyle = '#444b58'; g.fillRect(x - 92, y - 140, 18, 138); g.fillRect(x + 74, y - 140, 18, 138);
    g.fillStyle = '#6a727f'; g.fillRect(x - 90, y - 136, 5, 130); g.fillRect(x + 76, y - 136, 5, 130);
    g.fillStyle = '#5d6572'; g.fillRect(x - 98, y - 150, 30, 14); g.fillRect(x + 68, y - 150, 30, 14);
    pixelBlob(g, x - 84, y - 108, 22, 9, '#4c8a5e', 4); pixelBlob(g, x + 86, y - 70, 20, 10, '#3e7650', 4);
  }

  function drawFountain(g, p, t) {
    const x = p.x, y = p.y;
    g.fillStyle = 'rgba(8,14,22,0.26)'; g.fillRect(x - 60, y - 6, 124, 12);
    pixelBlob(g, x, y - 10, 58, 22, '#77736c', 4); pixelBlob(g, x, y - 16, 58, 22, '#b3ada0', 4);
    pixelBlob(g, x, y - 20, 50, 17, '#d6cfbf', 4); pixelBlob(g, x, y - 22, 42, 13, '#3d86ad', 4);
    pixelBlob(g, x - 8, y - 25, 24, 6, '#6cc0da', 4);
    const rw = 12 + Math.sin(t * 2.2) * 4;
    g.fillStyle = 'rgba(200,244,255,0.55)'; g.fillRect(Math.round((x - rw) / 4) * 4, y - 24, Math.round(rw * 2 / 4) * 4, 4);
    g.fillStyle = '#8f897d'; g.fillRect(x - 16, y - 50, 32, 28);
    g.fillStyle = '#c8c1b2'; g.fillRect(x - 13, y - 48, 26, 8); g.fillStyle = '#6f6a60'; g.fillRect(x + 8, y - 40, 8, 18);
    g.fillStyle = '#7d9bb1'; g.fillRect(x - 5, y - 64, 10, 16);
    g.fillStyle = '#b8862c'; g.fillRect(x - 2, y - 78, 4, 18);
    pixelBlob(g, x, y - 96, 19, 19, '#b8862c', 4); pixelBlob(g, x, y - 96, 15, 15, '#f2c14e', 4); pixelBlob(g, x, y - 96, 7, 7, '#fff3c4', 4);
    g.fillStyle = '#ffe38b';
    g.fillRect(x - 2, y - 124, 4, 8); g.fillRect(x - 2, y - 76, 4, 4); g.fillRect(x - 28, y - 98, 8, 4); g.fillRect(x + 20, y - 98, 8, 4);
    const sp = (Math.sin(t * 3) + 1) / 2;
    g.fillStyle = `rgba(255,246,200,${(0.4 + sp * 0.6).toFixed(2)})`;
    g.fillRect(x - 30, y - 116, 4, 4); g.fillRect(x + 26, y - 86, 4, 4); g.fillRect(x + 14, y - 122 - Math.round(sp * 6), 4, 4);
  }

  function drawBlackspireKeep(g, p, t) {
    const x = p.x, y = p.y, w = p.w, h = p.h, base = y + h, cx = x + w / 2;
    const S = { light: '#6a6076', base: '#4a4356', mid: '#3a3445', shade: '#282434', deep: '#17141f', mortar: '#221e2c' };
    const Q = (v) => Math.round(v / 4) * 4;
    g.fillStyle = 'rgba(6,8,16,0.35)'; g.fillRect(x - 8, base - 6, w + 16, 14); g.fillRect(x + 26, base + 6, w - 52, 10);
    const stoneRect = (ax, ay, aw, ah, bw = 30, bh = 17) => {
      g.fillStyle = S.mortar; g.fillRect(ax, ay, aw, ah);
      let row = 0;
      for (let by = ay + 2; by < ay + ah - 2; by += bh + 2, row++) {
        const off = row % 2 ? bw / 2 : 0;
        for (let bx = ax + 2 - off; bx < ax + aw - 2; bx += bw + 2) {
          const x0 = Math.max(ax + 2, bx), x1 = Math.min(ax + aw - 2, bx + bw);
          if (x1 - x0 < 5) continue;
          const hsh = hash2(Math.round(bx + 19), Math.round(by + 11)) % 3;
          g.fillStyle = hsh === 0 ? S.base : (hsh === 1 ? S.mid : '#544c60');
          g.fillRect(x0, by, x1 - x0, Math.min(bh, ay + ah - 2 - by));
          g.fillStyle = S.light; g.fillRect(x0, by, x1 - x0, 2);
          g.fillStyle = S.shade; g.fillRect(x0, Math.min(ay + ah - 2, by + bh - 2), x1 - x0, 2);
        }
      }
    };
    const crenels = (ax, ay, aw, cw = 14, ch = 13, gap = 8) => {
      for (let bx = ax; bx <= ax + aw - cw; bx += cw + gap) {
        g.fillStyle = S.mortar; g.fillRect(bx - 1, ay - ch - 1, cw + 2, ch + 2);
        g.fillStyle = S.base; g.fillRect(bx, ay - ch, cw, ch);
        g.fillStyle = S.light; g.fillRect(bx, ay - ch, cw, 3);
        g.fillStyle = S.shade; g.fillRect(bx + cw - 3, ay - ch, 3, ch);
      }
    };
    const spire = (tx, ty, tw, th) => {
      for (let i = 0; i < th; i += 4) {
        const frac = i / th;
        const half = Math.round(((tw / 2 + 8) * (1 - frac) + 2) / 4) * 4;
        const yy = Q(ty - i - 4);
        g.fillStyle = '#20172a'; g.fillRect(Q(tx) - half, yy, half * 2, 4);
        g.fillStyle = '#5c202b'; g.fillRect(Q(tx) - half + 4, yy, Math.max(4, half * 2 - 8), 4);
        g.fillStyle = '#8a3440'; g.fillRect(Q(tx) - half + 6, yy, Math.max(4, Math.round(half * 0.72 / 4) * 4), 4);
      }
      g.fillStyle = '#15121c'; g.fillRect(Q(tx) - 2, Q(ty - th - 20), 4, 24);
      g.fillStyle = '#c23737'; g.fillRect(Q(tx) - 4, Q(ty - th - 10), 8, 4);
    };
    const litSlit = (wx, wy, ww = 10, wh = 18) => {
      g.fillStyle = S.deep; g.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      g.fillStyle = '#7a2b2e'; g.fillRect(wx, wy, ww, wh);
      g.fillStyle = '#ff9a5c'; g.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
      g.fillStyle = '#ffe0a0'; g.fillRect(wx + 3, wy + 4, 3, wh - 9);
      g.fillStyle = S.deep; g.fillRect(wx + ww / 2 - 1, wy, 2, wh);
    };
    const darkBanner = (bx, by, bw = 20, bh = 44) => {
      const wav = Math.round(Math.sin(t * 3 + bx * 0.05) * 2);
      g.fillStyle = '#38313f'; g.fillRect(bx - 4, by - 5, bw + 8, 5);
      g.fillStyle = '#17151f'; g.fillRect(bx, by, bw + wav, bh - 6);
      g.fillStyle = '#262333'; g.fillRect(bx + 3, by + 3, Math.max(4, bw - 6 + wav), 7);
      g.fillStyle = '#c23737'; g.fillRect(bx + bw / 2 - 4, by + bh / 2 - 9, 8, 8);
      g.fillStyle = '#ff8a6a'; g.fillRect(bx + bw / 2 - 2, by + bh / 2 - 7, 4, 4);
      g.fillStyle = '#12101a';
      g.beginPath(); g.moveTo(bx, by + bh - 6); g.lineTo(bx + bw / 2 + wav, by + bh + 5); g.lineTo(bx + bw + wav, by + bh - 6); g.closePath(); g.fill();
    };
    // rear spires
    const rearW = 74;
    [[x + w * 0.2, y + 82], [x + w * 0.8, y + 82], [cx, y + 46]].forEach(([tx, ty], i) => {
      const rw = i === 2 ? 118 : rearW;
      stoneRect(tx - rw / 2, ty, rw, base - ty - 18, 24, 15);
      spire(tx, ty, rw, i === 2 ? 36 : 46);
      litSlit(tx - 5, ty + 26, 10, 16);
    });
    // main keep
    const keepW = 172, keepTop = y + 58;
    stoneRect(cx - keepW / 2, keepTop, keepW, h - 58 - 18, 28, 16);
    crenels(cx - keepW / 2, keepTop, keepW, 16, 12, 10);
    g.fillStyle = S.deep; g.fillRect(cx - 30, keepTop + 40, 60, 68);
    g.fillStyle = '#6b2228'; g.fillRect(cx - 25, keepTop + 45, 50, 58);
    g.fillStyle = '#c24b3e'; g.fillRect(cx - 19, keepTop + 51, 38, 46);
    g.fillStyle = '#ffb066'; g.fillRect(cx - 11, keepTop + 59, 22, 30);
    g.fillStyle = '#701f25'; g.fillRect(cx - 2, keepTop + 51, 4, 46); g.fillRect(cx - 19, keepTop + 72, 38, 4);
    litSlit(cx - 64, keepTop + 70, 12, 22); litSlit(cx + 52, keepTop + 70, 12, 22);
    darkBanner(cx - 84, keepTop + 38, 18, 40); darkBanner(cx + 66, keepTop + 38, 18, 40);
    // front wall
    const wallTop = y + h * 0.5, fwX = x + 26, fwW = w - 52;
    stoneRect(fwX, wallTop, fwW, base - wallTop - 2, 32, 17);
    crenels(fwX, wallTop, fwW, 16, 13, 10);
    g.fillStyle = '#a52e38'; g.fillRect(fwX, wallTop + 96, fwW, 4);
    for (let i = 0; i < 7; i++) {
      const sx = fwX + 54 + i * ((fwW - 140) / 6);
      if (Math.abs(sx - cx) < 96) continue;
      litSlit(sx - 6, wallTop + 112, 12, 22);
      darkBanner(sx - 9, wallTop + 44, 18, 36);
    }
    // front towers
    const ftW = 84, flX = x + w * 0.15, frX = x + w * 0.85;
    [flX, frX].forEach((tx) => {
      const tTop = wallTop - 52;
      stoneRect(tx - ftW / 2, tTop, ftW, base - tTop - 2, 26, 16);
      crenels(tx - ftW / 2, tTop, ftW, 15, 14, 9);
      spire(tx, tTop, ftW - 12, 52);
      litSlit(tx - 6, tTop + 88, 12, 24); litSlit(tx - 6, tTop + 158, 12, 24);
      darkBanner(tx - 12, tTop + 220, 24, 48);
    });
    // gatehouse
    const ghW = 168, ghX = cx - ghW / 2, ghTop = wallTop - 64;
    stoneRect(ghX, ghTop, ghW, base - ghTop, 28, 17);
    crenels(ghX, ghTop, ghW, 18, 15, 11);
    g.fillStyle = '#a52e38'; g.fillRect(ghX, ghTop + 40, ghW, 4);
    // gate arch
    const gateW = 80, gateH = 102, gateX = cx - gateW / 2, gateY = base - gateH;
    g.fillStyle = S.deep; g.fillRect(gateX - 14, gateY - 20, gateW + 28, gateH + 10);
    g.fillStyle = '#3d3547'; g.fillRect(gateX - 10, gateY - 14, gateW + 20, 6);
    g.fillStyle = '#0e0c16'; g.fillRect(gateX, gateY + 10, gateW, gateH - 10); g.fillRect(gateX + 10, gateY, gateW - 20, 10); g.fillRect(gateX + 20, gateY - 10, gateW - 40, 10);
    g.fillStyle = '#3a2428'; g.fillRect(gateX + 10, gateY + 30, gateW - 20, gateH - 30);
    g.fillStyle = '#7a2b2b'; g.fillRect(gateX + 10, gateY + 30, gateW - 20, 20);
    g.fillStyle = 'rgba(255,130,70,0.28)'; g.fillRect(gateX + 16, gateY + 50, gateW - 32, gateH - 58);
    g.fillStyle = '#1b1722';
    for (let bx = gateX + 14; bx < gateX + gateW - 10; bx += 12) g.fillRect(bx, gateY - 2, 4, 38);
    g.fillRect(gateX + 10, gateY + 18, gateW - 20, 4); g.fillRect(gateX + 10, gateY + 30, gateW - 20, 4);
    // red sigil above gate
    const emY = ghTop + 78;
    pixelBlob(g, cx, emY, 22, 22, S.deep, 4); pixelBlob(g, cx, emY, 17, 17, '#c23737', 4); pixelBlob(g, cx, emY, 7, 7, '#ffb066', 4);
    g.fillStyle = '#ffd08a'; g.fillRect(cx - 3, emY - 32, 6, 9); g.fillRect(cx - 20, emY - 3, 9, 6); g.fillRect(cx + 11, emY - 3, 9, 6);
    darkBanner(ghX + 16, ghTop + 62, 22, 48); darkBanner(ghX + ghW - 38, ghTop + 62, 22, 48);
    // steps
    for (let i = 0; i < 3; i++) {
      const sw = 214 - i * 22, sy = base - 4 + i * 6;
      g.fillStyle = S.deep; g.fillRect(cx - sw / 2 - 2, sy, sw + 4, 8);
      g.fillStyle = i === 0 ? S.base : S.light; g.fillRect(cx - sw / 2, sy, sw, 5);
      g.fillStyle = S.mid; g.fillRect(cx - sw / 2 + 8, sy + 5, sw - 16, 2);
    }
  }

  function drawDungeonDoor(g, p, t) {
    const x = p.x, y = p.y;
    g.fillStyle = 'rgba(6,8,14,0.32)'; g.fillRect(x - 34, y + 6, 68, 8);
    g.fillStyle = '#2a2832'; g.fillRect(x - 30, y - 64, 60, 68);
    g.fillStyle = '#8a8274'; g.fillRect(x - 26, y - 60, 52, 64);
    g.fillStyle = '#b3aa98'; g.fillRect(x - 26, y - 60, 52, 6);
    g.fillStyle = '#6d675c'; g.fillRect(x - 26, y - 12, 52, 16);
    g.fillStyle = '#100f18'; g.fillRect(x - 18, y - 50, 36, 50); g.fillRect(x - 12, y - 56, 24, 8);
    g.fillStyle = '#3d4250'; g.fillRect(x - 15, y - 46, 30, 44);
    g.fillStyle = '#565d6f'; g.fillRect(x - 13, y - 44, 12, 40);
    g.fillStyle = '#2a2e3a'; for (let i = 0; i < 7; i++) g.fillRect(x - 13 + i * 4, y - 44, 2, 40);
    g.fillStyle = '#20232d'; g.fillRect(x - 15, y - 34, 30, 4); g.fillRect(x - 15, y - 20, 30, 4);
    g.fillStyle = '#c79b4a'; g.fillRect(x + 6, y - 28, 4, 7);
    const fl = 0.6 + 0.4 * Math.sin(t * 5);
    g.fillStyle = `rgba(255,205,110,${(0.45 + 0.3 * fl).toFixed(2)})`; g.fillRect(x - 29, y - 68, 11, 13);
    g.fillStyle = '#f2c14e'; g.fillRect(x - 28, y - 74, 12, 6); g.fillStyle = '#fff2b4'; g.fillRect(x - 25, y - 72, 5, 4);
    g.fillStyle = '#5b5850'; g.fillRect(x - 32, y + 2, 64, 5); g.fillStyle = '#7c766b'; g.fillRect(x - 36, y + 7, 72, 5);
  }

  function drawDungeonCellBack(g, p, t) {
    const x = p.x, base = p.y, left = x - 96, right = x + 96, top = base - 136;
    pixelBlob(g, x, base - 4, 104, 13, 'rgba(4,6,12,0.36)', 4);
    g.fillStyle = '#1f1b28'; g.fillRect(left, top, 192, 136);
    // rough brick pattern on the back wall
    for (let row = 0; row < 9; row++) {
      const by = top + row * 15;
      const off = row % 2 ? 16 : 0;
      for (let bx = left + 12 - off; bx < left + 180; bx += 32) {
        const x0 = Math.max(left + 10, bx), x1 = Math.min(left + 182, bx + 30);
        if (x1 - x0 < 4) continue;
        const h = hash2(Math.round(bx), row + 41);
        g.fillStyle = h % 3 === 0 ? '#2a2536' : (h % 3 === 1 ? '#241f2e' : '#2f293b');
        g.fillRect(x0, by, x1 - x0, 13);
        g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(x0, by, x1 - x0, 2);
      }
    }
    // recessed dark interior
    g.fillStyle = '#151320'; g.fillRect(left + 16, top + 18, 160, 106);
    g.fillStyle = 'rgba(10,12,24,0.55)'; g.fillRect(left + 16, top + 18, 160, 20);
    // small barred window high on the back wall
    g.fillStyle = '#0c0e1c'; g.fillRect(x - 18, top + 30, 36, 18);
    g.fillStyle = '#435a86'; g.fillRect(x - 16, top + 32, 32, 14);
    g.fillStyle = '#7fa3d6'; g.fillRect(x - 12, top + 34, 10, 10);
    g.fillStyle = '#151320'; for (let bx = x - 16; bx <= x + 14; bx += 8) g.fillRect(bx, top + 30, 3, 18);
    g.fillRect(x - 18, top + 38, 36, 3);
    // tattered crimson banner of the fallen king
    g.fillStyle = '#4a1e27'; g.fillRect(x + 52, top + 26, 20, 46);
    g.fillStyle = '#7a2b34'; g.fillRect(x + 56, top + 30, 12, 34);
    g.fillStyle = '#b98a45'; g.fillRect(x + 50, top + 24, 24, 4);
    // stone bench and straw
    g.fillStyle = '#2b2636'; g.fillRect(left + 26, base - 34, 64, 8); g.fillStyle = '#443e55'; g.fillRect(left + 28, base - 38, 60, 5);
    g.fillStyle = '#7c6a3c'; g.fillRect(left + 34, base - 14, 10, 3); g.fillRect(left + 50, base - 12, 14, 3); g.fillRect(right - 74, base - 13, 12, 3);
    g.fillStyle = '#5d4f2c'; g.fillRect(left + 44, base - 11, 6, 3); g.fillRect(right - 60, base - 10, 8, 3);
  }

  function drawDungeonCellBars(g, p, t) {
    const x = p.x, base = p.y, left = x - 96, right = x + 96, top = base - 136;
    const anim = clamp(cellLockAnim, 0, 1);
    // stone frame
    g.fillStyle = '#2b2636'; g.fillRect(left - 6, top - 10, 204, 16);
    g.fillStyle = '#494358'; g.fillRect(left - 4, top - 8, 200, 4);
    g.fillStyle = '#2b2636'; g.fillRect(left - 6, top, 16, 136); g.fillRect(right - 10, top, 16, 136);
    g.fillStyle = '#494358'; g.fillRect(left - 4, top, 4, 132); g.fillRect(right - 8, top, 4, 132);
    for (let by = top + 14; by < base - 10; by += 26) {
      g.fillStyle = '#3a3547'; g.fillRect(left - 4, by, 12, 4); g.fillRect(right - 8, by, 12, 4);
    }
    g.fillStyle = '#221e2c'; g.fillRect(left - 10, base - 8, 212, 12);
    g.fillStyle = '#4d4759'; g.fillRect(left - 8, base - 10, 208, 4);
    // bars
    g.save();
    g.beginPath(); g.rect(left + 10, top, 172, 128); g.clip();
    const bar = (bx, by0, by1) => {
      g.fillStyle = '#2c2f3b'; g.fillRect(bx - 3, by0, 7, by1 - by0);
      g.fillStyle = '#5b6172'; g.fillRect(bx - 2, by0, 3, by1 - by0);
      g.fillStyle = '#8f97ab'; g.fillRect(bx - 1, by0, 1, by1 - by0);
    };
    for (let bx = left + 24; bx <= right - 24; bx += 18) {
      if (Math.abs(bx - x) <= 36) continue;
      bar(bx, top + 4, base - 8);
    }
    const drop = (1 - anim) * 150;
    for (let bx = x - 30; bx <= x + 30; bx += 15) bar(bx, top + 4 - drop, base - 8 - drop);
    g.restore();
    // iron bands and lock
    g.fillStyle = '#20232d'; g.fillRect(left + 10, top + 30, 172, 5);
    g.fillStyle = '#3d4250'; g.fillRect(left + 10, top + 30, 172, 2);
    g.fillStyle = '#20232d'; g.fillRect(left + 10, base - 32, 172, 5);
    g.fillStyle = '#3d4250'; g.fillRect(left + 10, base - 32, 172, 2);
    g.fillStyle = '#17151f'; g.fillRect(x - 40, top + 2, 80, 8);
    g.fillStyle = anim > 0.85 ? '#f2c14e' : '#6b5a3a'; g.fillRect(x + 38, base - 62, 10, 12);
    g.fillStyle = anim > 0.85 ? '#fff2b4' : '#9a8658'; g.fillRect(x + 41, base - 59, 4, 5);
  }

  function drawDungeonStairs(g, p, t) {
    const x = p.x, y = p.y;
    g.fillStyle = '#0b0a13'; g.fillRect(x - 40, y - 20, 80, 34);
    for (let i = 0; i < 4; i++) {
      const sw = 70 - i * 12;
      g.fillStyle = i % 2 ? '#3a3644' : '#2c2836'; g.fillRect(x - sw / 2, y - 16 + i * 6, sw, 6);
      g.fillStyle = '#575168'; g.fillRect(x - sw / 2, y - 16 + i * 6, sw, 2);
    }
    g.fillStyle = '#241f30'; g.fillRect(x - 44, y - 28, 8, 42); g.fillRect(x + 36, y - 28, 8, 42);
    g.fillStyle = '#4d4759'; g.fillRect(x - 44, y - 28, 8, 4); g.fillRect(x + 36, y - 28, 8, 4);
    g.fillStyle = '#f2c14e'; g.fillRect(x - 2, y - 44, 4, 12); g.fillRect(x - 6, y - 48, 12, 4);
    const gl = (Math.sin(t * 4) + 1) / 2;
    g.fillStyle = `rgba(255,225,150,${(0.3 + gl * 0.5).toFixed(2)})`; g.fillRect(x - 4, y - 40, 8, 6);
  }

  function drawWindmill(g, p, t) {
    const x = p.x, y = p.y;
    g.fillStyle = 'rgba(24,18,14,0.28)'; g.fillRect(x - 34, y - 5, 74, 10);
    // stone base
    for (let i = 0; i < 26; i++) {
      const bh = 4, by = y - i * 4 - 4, half = 26 - i * 0.34;
      const h = hash2(i + 3, 19);
      g.fillStyle = i < 4 ? '#8a806f' : (h % 3 === 0 ? '#cfc4ad' : (h % 3 === 1 ? '#b9ad95' : '#dcd2bc'));
      g.fillRect(Math.round((x - half) / 4) * 4, by, Math.round(half * 2 / 4) * 4, 4);
      if (i % 3 === 0) { g.fillStyle = 'rgba(70,60,48,0.25)'; g.fillRect(Math.round((x - half) / 4) * 4, by, Math.round(half * 2 / 4) * 4, 1); }
    }
    g.fillStyle = '#5a3c24'; g.fillRect(x - 10, y - 34, 20, 30); g.fillStyle = '#7d5534'; g.fillRect(x - 8, y - 32, 4, 26);
    g.fillStyle = '#3f2b1b'; g.fillRect(x - 30, y - 118, 60, 8); g.fillStyle = '#8a4a34'; g.fillRect(x - 24, y - 138, 48, 20);
    g.fillStyle = '#b96244'; g.fillRect(x - 24, y - 138, 48, 5); g.fillStyle = '#6f3528'; g.fillRect(x - 4, y - 138, 8, 20);
    g.fillStyle = '#2a1b14'; g.fillRect(x - 12, y - 96, 10, 12); g.fillStyle = '#ffd66b'; g.fillRect(x - 10, y - 94, 6, 8);
    // turning sails
    g.save(); g.translate(x, y - 126); g.rotate(t * 0.55);
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      g.fillStyle = '#4a311f'; g.fillRect(-2, -4, 4, 62);
      g.fillStyle = '#e9d8b0'; g.fillRect(2, -62, 16, 54);
      g.fillStyle = '#c9b58a'; g.fillRect(2, -42, 16, 3); g.fillRect(2, -20, 16, 3); g.fillRect(11, -62, 2, 54);
      g.fillStyle = '#f7ecd0'; g.fillRect(4, -60, 4, 48);
    }
    g.restore();
    g.fillStyle = '#f2c14e'; g.fillRect(x - 5, y - 131, 10, 10); g.fillStyle = '#fff2b4'; g.fillRect(x - 2, y - 128, 4, 4);
  }

  function drawBoat(g, p, t) {
    const x = p.x, y = p.y + Math.round(Math.sin(t * 1.6 + x * 0.04) * 2);
    const c = p.color || '#d9584a';
    g.fillStyle = 'rgba(8,26,40,0.25)'; g.fillRect(x - 42, y - 3, 84, 9);
    g.fillStyle = '#5a3c24'; g.fillRect(x - 40, y - 22, 80, 18);
    g.fillStyle = c; g.fillRect(x - 36, y - 19, 72, 12);
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x - 34, y - 19, 68, 3);
    g.fillStyle = '#3a281c'; g.fillRect(x - 44, y - 26, 20, 6); g.fillRect(x + 24, y - 26, 20, 6);
    g.fillStyle = '#6b4a2c'; g.fillRect(x - 2, y - 66, 4, 44);
    g.fillStyle = '#f7ecd0'; g.fillRect(x + 2, y - 62, 22, 26);
    g.fillStyle = '#e2d2a8'; g.fillRect(x + 4, y - 50, 20, 3); g.fillRect(x + 12, y - 62, 2, 26);
    g.fillStyle = '#ffd66b'; g.fillRect(x - 16, y - 27, 8, 6);
  }

  function drawShip(g, p, t) {
    const x = p.x, y = p.y + Math.round(Math.sin(t * 1.1 + (p.phase || 0)) * 3);
    const wreck = !!p.wreck;
    g.fillStyle = 'rgba(6,18,32,0.32)'; g.fillRect(x - 78, y - 5, 156, 12);
    // hull
    g.fillStyle = '#1c1a24'; g.fillRect(x - 76, y - 46, 152, 36);
    g.fillStyle = '#2c2735'; g.fillRect(x - 68, y - 40, 136, 24);
    g.fillStyle = '#3c3547'; g.fillRect(x - 68, y - 40, 136, 5);
    g.fillStyle = '#17141d'; g.fillRect(x - 82, y - 50, 24, 20); g.fillRect(x + 58, y - 50, 24, 20);
    g.fillStyle = '#a52e38'; g.fillRect(x - 64, y - 28, 128, 4);
    // masts
    const mast = wreck ? 0.55 : 1;
    g.save(); g.translate(x, y - 44); g.rotate(wreck ? 0.16 : 0);
    g.fillStyle = '#4a3322'; g.fillRect(-3, -138 * mast, 6, 138 * mast);
    g.fillStyle = '#7a5634'; g.fillRect(-2, -136 * mast, 2, 132 * mast);
    g.fillStyle = '#231d2b'; g.fillRect(-50, -132 * mast, 100, 6);
    // tattered black sail with red sun
    g.fillStyle = '#2b2333'; g.fillRect(-42, -124 * mast, 84, 70 * mast);
    g.fillStyle = '#3a3046'; g.fillRect(-42, -124 * mast, 84, 8);
    g.fillStyle = '#7a2530'; g.fillRect(-8, -104 * mast, 16, 22); g.fillStyle = '#c23737'; g.fillRect(-4, -98 * mast, 8, 10);
    if (wreck) {
      g.fillStyle = '#1b2838'; g.fillRect(-42, -80 * mast, 52, 26);
      g.fillStyle = '#22394e'; g.fillRect(-42, -54 * mast, 84, 8);
    } else {
      g.fillStyle = '#1b2838'; g.fillRect(-42, -74 * mast, 84, 8);
    }
    g.restore();
    // lantern at stern
    g.fillStyle = '#5a3c24'; g.fillRect(x + 46, y - 72, 4, 28);
    const fl = 0.6 + 0.4 * Math.sin(t * 5 + x);
    g.fillStyle = '#ffd66b'; g.fillRect(x + 43, y - 82, 10, 12);
    g.fillStyle = `rgba(255,220,130,${(0.55 + fl * 0.35).toFixed(2)})`; g.fillRect(x + 45, y - 80, 6, 8);
    g.fillStyle = '#8c3b54'; g.fillRect(x - 74, y - 64, 4, 22); g.fillStyle = '#c94b48'; g.fillRect(x - 84, y - 64, 20, 12);
  }

  function drawTideShrine(g, p, t) {
    const x = p.x, y = p.y;
    g.fillStyle = 'rgba(12,46,58,0.3)'; g.fillRect(x - 42, y - 5, 84, 10);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i === 0 ? '#8a9a9e' : (i === 1 ? '#b8c6c2' : '#d9e2d8');
      g.fillRect(x - 38 + i * 5, y - 10 - i * 6, 76 - i * 10, 8);
    }
    g.fillStyle = '#6a7e84'; g.fillRect(x - 26, y - 70, 16, 52); g.fillRect(x + 10, y - 70, 16, 52);
    g.fillStyle = '#a9bcbc'; g.fillRect(x - 24, y - 68, 5, 48); g.fillRect(x + 12, y - 68, 5, 48);
    g.fillStyle = '#5a7078'; g.fillRect(x - 32, y - 82, 64, 14);
    g.fillStyle = '#cfe2dc'; g.fillRect(x - 30, y - 80, 60, 5);
    const pulse = 0.55 + 0.45 * Math.sin(t * 2.6);
    pixelBlob(g, x, y - 94, 16, 16, `rgba(120,240,240,${(0.22 + pulse * 0.25).toFixed(2)})`, 4);
    pixelBlob(g, x, y - 94, 10, 10, '#5fd7df', 4);
    pixelBlob(g, x, y - 94, 6, 6, '#d9fffb', 4);
    g.fillStyle = '#f2c14e'; g.fillRect(x - 2, y - 112, 4, 10); g.fillRect(x - 8, y - 106, 16, 3);
  }

  function drawCoral(g, p, t) {
    const x = p.x, y = p.y, s = p.size || 1;
    const col = p.color || '#ff8fa3';
    const sway = Math.round(Math.sin(t * 1.3 + x * 0.02) * 2);
    pixelBlob(g, x, y - 4, 18 * s, 6 * s, 'rgba(4,22,38,0.35)', 4);
    g.fillStyle = col; g.fillRect(x - 5 * s, y - 34 * s, 10 * s, 32 * s);
    g.fillRect(x - 19 * s + sway, y - 28 * s, 10 * s, 22 * s); g.fillRect(x + 9 * s + sway, y - 32 * s, 10 * s, 26 * s);
    g.fillRect(x - 25 * s + sway, y - 40 * s, 8 * s, 16 * s); g.fillRect(x + 13 * s + sway, y - 44 * s, 8 * s, 16 * s);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - 3 * s, y - 30 * s, 4 * s, 18 * s); g.fillRect(x + 11 * s + sway, y - 28 * s, 3 * s, 10 * s);
    g.fillStyle = '#ffe6a3'; g.fillRect(x - 22 * s + sway, y - 38 * s, 4, 4); g.fillRect(x + 15 * s + sway, y - 42 * s, 4, 4);
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.5 + i * 0.33 + x * 0.01) % 1;
      g.fillStyle = `rgba(200,255,250,${((1 - ph) * 0.6).toFixed(2)})`;
      g.fillRect(Math.round((x + Math.sin(ph * 6 + i) * 12 * s) / 4) * 4, Math.round((y - 38 * s - ph * 42 * s) / 4) * 4, 4, 4);
    }
  }

  function drawStormBeacon(g, p, t) {
    const x = p.x, y = p.y;
    const lit = !!(state.flags.picked && state.flags.picked[p.key]);
    g.fillStyle = 'rgba(6,14,24,0.4)'; g.fillRect(x - 26, y - 5, 52, 10);
    // stone plinth
    g.fillStyle = '#39434e'; g.fillRect(x - 24, y - 18, 48, 18);
    g.fillStyle = '#5a6774'; g.fillRect(x - 21, y - 16, 42, 5);
    g.fillStyle = '#2b333c'; g.fillRect(x - 18, y - 10, 36, 3);
    // wooden tower
    [-16, 12].forEach((ox) => { g.fillStyle = '#4a3424'; g.fillRect(x + ox, y - 76, 6, 60); g.fillStyle = '#80603e'; g.fillRect(x + ox + 1, y - 74, 2, 54); });
    g.fillStyle = '#5a3d27'; g.fillRect(x - 20, y - 58, 40, 5); g.fillRect(x - 22, y - 42, 44, 5);
    g.fillStyle = '#8a603c'; g.fillRect(x - 20, y - 58, 40, 2); g.fillRect(x - 22, y - 42, 44, 2);
    // brazier bowl
    g.fillStyle = '#2a2228'; g.fillRect(x - 26, y - 84, 52, 10);
    g.fillStyle = '#6b5a4e'; g.fillRect(x - 28, y - 88, 56, 6);
    g.fillStyle = '#9a8478'; g.fillRect(x - 24, y - 88, 48, 2);
    if (lit) {
      drawFlameAt(g, x, y - 84, 0.86, t, p.phase || 0.5);
    } else {
      g.fillStyle = '#1a171e'; g.fillRect(x - 18, y - 86, 36, 4);
      g.fillStyle = '#3a2f2c'; g.fillRect(x - 12, y - 86, 8, 3); g.fillRect(x + 4, y - 86, 10, 3);
    }
    // red warning cloth
    const wav = Math.round(Math.sin(t * 3 + x) * 2);
    g.fillStyle = '#7a2530'; g.fillRect(x + 18, y - 78, 18 + wav, 8);
  }

  function drawCrownDais(g, p, t) {
    const x = p.x, y = p.y;
    const taken = !!state.flags.crownFound;
    g.fillStyle = 'rgba(4,20,36,0.4)'; g.fillRect(x - 52, y - 5, 104, 11);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i === 0 ? '#2a6f7c' : (i === 1 ? '#3a8b92' : '#59aeb0');
      g.fillRect(x - 46 + i * 7, y - 12 - i * 7, 92 - i * 14, 8);
      g.fillStyle = '#bfeee8'; g.fillRect(x - 42 + i * 7, y - 12 - i * 7, 84 - i * 14, 2);
    }
    // pedestal
    g.fillStyle = '#1d5664'; g.fillRect(x - 28, y - 62, 56, 36);
    g.fillStyle = '#2f7f8c'; g.fillRect(x - 25, y - 59, 50, 6);
    g.fillStyle = '#46a8ad'; g.fillRect(x - 25, y - 59, 50, 2);
    g.fillStyle = '#123f4c'; g.fillRect(x - 22, y - 40, 44, 3);
    g.fillStyle = '#d9b45a'; g.fillRect(x - 8, y - 38, 16, 8); g.fillRect(x - 2, y - 42, 4, 16);
    // cushion
    g.fillStyle = '#7a2338'; g.fillRect(x - 34, y - 70, 68, 10);
    g.fillStyle = '#a83248'; g.fillRect(x - 30, y - 74, 60, 6);
    g.fillStyle = '#f2c14e'; g.fillRect(x - 36, y - 72, 6, 12); g.fillRect(x + 30, y - 72, 6, 12);
    // crown / light beam
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    if (!taken) {
      g.save(); g.globalCompositeOperation = 'screen';
      const grad = g.createLinearGradient(0, y - 210, 0, y - 70);
      grad.addColorStop(0, 'rgba(150,240,240,0)');
      grad.addColorStop(0.55, `rgba(150,240,240,${(0.12 + pulse * 0.12).toFixed(2)})`);
      grad.addColorStop(1, `rgba(255,235,170,${(0.26 + pulse * 0.16).toFixed(2)})`);
      g.fillStyle = grad; g.fillRect(x - 26, y - 210, 52, 140);
      g.restore();
      const bob = Math.round(Math.sin(t * 2.2) * 2);
      g.fillStyle = '#b9862d'; g.fillRect(x - 16, y - 90 + bob, 32, 10);
      g.fillStyle = '#f7d36a'; g.fillRect(x - 14, y - 88 + bob, 28, 5);
      g.fillStyle = '#f2c14e'; g.fillRect(x - 16, y - 98 + bob, 4, 10); g.fillRect(x - 6, y - 100 + bob, 4, 12); g.fillRect(x + 2, y - 100 + bob, 4, 12); g.fillRect(x + 12, y - 98 + bob, 4, 10);
      g.fillStyle = '#fff6d0'; g.fillRect(x - 7, y - 92 + bob, 4, 4); g.fillRect(x + 3, y - 92 + bob, 4, 4);
      g.fillStyle = '#8ff2ee'; g.fillRect(x - 2, y - 86 + bob, 4, 4);
    } else {
      g.fillStyle = 'rgba(255,235,170,0.25)'; g.fillRect(x - 22, y - 78, 44, 4);
    }
    // little rune pillars
    [-42, 42].forEach((ox) => {
      g.fillStyle = '#1d5664'; g.fillRect(x + ox - 5, y - 54, 10, 36);
      g.fillStyle = '#5fb8ba'; g.fillRect(x + ox - 3, y - 52, 3, 30);
      g.fillStyle = (pulse > 0.5) ? '#c8fffb' : '#6fd7da'; g.fillRect(x + ox - 2, y - 48, 4, 6);
    });
  }

  function drawCoronationDais(g, p, t) {
    const x = p.x, y = p.y;
    g.fillStyle = 'rgba(12,18,28,0.34)'; g.fillRect(x - 96, y - 6, 192, 13);
    // steps
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i === 0 ? '#8d8371' : (i === 1 ? '#b3a58c' : '#d6c7a8');
      g.fillRect(x - 86 + i * 10, y - 10 - i * 8, 172 - i * 20, 8);
      g.fillStyle = i === 0 ? '#b9a27a' : '#f0dfb8'; g.fillRect(x - 84 + i * 10, y - 10 - i * 8, 168 - i * 20, 2);
    }
    g.fillStyle = '#7d1c2b'; g.fillRect(x - 16, y - 28, 32, 26);
    g.fillStyle = '#c23a4e'; g.fillRect(x - 12, y - 28, 24, 4); g.fillRect(x - 12, y - 28, 4, 26); g.fillRect(x + 8, y - 28, 4, 26);
    g.fillStyle = '#f7d36a'; g.fillRect(x - 2, y - 22, 4, 14); g.fillRect(x - 6, y - 18, 12, 4);
    // platform
    g.fillStyle = '#4c3b2f'; g.fillRect(x - 78, y - 42, 156, 18);
    g.fillStyle = '#8f6c46'; g.fillRect(x - 76, y - 40, 152, 8);
    g.fillStyle = '#c69a62'; g.fillRect(x - 74, y - 40, 148, 2);
    // columns
    [-70, 54].forEach((ox) => {
      g.fillStyle = '#e4d8be'; g.fillRect(x + ox, y - 142, 16, 104);
      g.fillStyle = '#fff3d6'; g.fillRect(x + ox + 2, y - 140, 5, 98);
      g.fillStyle = '#a99a7e'; g.fillRect(x + ox + 11, y - 140, 5, 98);
      g.fillStyle = '#d9b45a'; g.fillRect(x + ox - 4, y - 48, 24, 8); g.fillRect(x + ox - 4, y - 148, 24, 10);
      g.fillStyle = '#fff0b8'; g.fillRect(x + ox, y - 146, 16, 3);
    });
    // arch and curtains
    g.fillStyle = '#2d5f98'; g.fillRect(x - 78, y - 160, 156, 20);
    g.fillStyle = '#4f86c2'; g.fillRect(x - 74, y - 157, 148, 5);
    g.fillStyle = '#f2c14e'; g.fillRect(x - 78, y - 140, 156, 4);
    [-70, 54].forEach((ox) => {
      g.fillStyle = '#234d83'; g.fillRect(x + ox + 14, y - 136, 22, 78);
      g.fillStyle = '#3270b0'; g.fillRect(x + ox + 16, y - 134, 8, 74);
      g.fillStyle = '#f2c14e'; g.fillRect(x + ox + 14, y - 136, 22, 5);
      g.fillStyle = '#1c3c62'; g.beginPath(); g.moveTo(x + ox + 14, y - 58); g.lineTo(x + ox + 25, y - 48); g.lineTo(x + ox + 36, y - 58); g.closePath(); g.fill();
    });
    // golden sun emblem
    const pulse = 0.55 + 0.45 * Math.sin(t * 2.2);
    pixelBlob(g, x, y - 150, 24, 24, '#b98128', 4);
    pixelBlob(g, x, y - 150, 19, 19, '#f2c14e', 4);
    pixelBlob(g, x, y - 150, 10, 10, '#fff3c4', 4);
    g.fillStyle = `rgba(255,240,180,${(0.35 + pulse * 0.3).toFixed(2)})`;
    g.fillRect(x - 34, y - 153, 8, 6); g.fillRect(x + 26, y - 153, 8, 6); g.fillRect(x - 3, y - 184, 6, 8);
    // throne
    g.fillStyle = '#2a1f2c'; g.fillRect(x - 26, y - 104, 52, 64);
    g.fillStyle = '#39293c'; g.fillRect(x - 22, y - 100, 44, 58);
    g.fillStyle = '#8c3b54'; g.fillRect(x - 18, y - 92, 36, 40);
    g.fillStyle = '#b34a68'; g.fillRect(x - 14, y - 88, 28, 12);
    g.fillStyle = '#f2c14e'; g.fillRect(x - 22, y - 104, 44, 6); g.fillRect(x - 26, y - 66, 8, 26); g.fillRect(x + 18, y - 66, 8, 26);
    g.fillStyle = '#ffe6a3'; g.fillRect(x - 6, y - 104, 12, 6);
    // side flower urns
    [-88, 84].forEach((ox) => {
      g.fillStyle = '#d9b45a'; g.fillRect(x + ox, y - 24, 16, 18);
      g.fillStyle = '#f2c14e'; g.fillRect(x + ox - 2, y - 28, 20, 6);
      g.fillStyle = '#3f8349'; g.fillRect(x + ox + 3, y - 44, 3, 18); g.fillRect(x + ox + 10, y - 40, 3, 14);
      g.fillStyle = '#ff9dbb'; g.fillRect(x + ox, y - 50, 9, 8); g.fillStyle = '#ffe07a'; g.fillRect(x + ox + 7, y - 44, 9, 8);
      g.fillStyle = '#ffffff'; g.fillRect(x + ox + 3, y - 48, 3, 3);
    });
  }

  function drawProp(g, p, t, env) {
    switch (p.type) {
      case 'tree': drawTree(g, p, t); break;
      case 'rock': drawRockProp(g, p); break;
      case 'house': drawHouse(g, p, t, env); break;
      case 'well': drawWell(g, p); break;
      case 'lamp': drawLamp(g, p, t, env && (env.theme === 'night' || env.theme === 'dusk')); break;
      case 'crates': drawCrates(g, p); break;
      case 'stall': drawStall(g, p); break;
      case 'palisade': drawPalisade(g, p); break;
      case 'gate': drawGate(g, p); break;
      case 'signpost': drawSignpost(g, p); break;
      case 'campShelter': drawCampShelter(g, p); break;
      case 'campfireBase': drawCampfireBase(g, p); break;
      case 'platform': drawPlatform(g, p, t); break;
      case 'watchtower': drawWatchtower(g, p, t); break;
      case 'construction': drawConstruction(g, p, t); break;
      case 'castle': drawCastle(g, p, t); break;
      case 'forge': drawForge(g, p, t); break;
      case 'pillar': drawPillar(g, p, t); break;
      case 'forgeDoor': drawForgeDoor(g, p, t); break;
      case 'fountain': drawFountain(g, p, t); break;
      case 'flowerbed': drawFlowerBed(g, p, t); break;
      case 'bannerPole': drawBannerPole(g, p, t); break;
      case 'bunting': drawBunting(g, p, t); break;
      case 'scorch': drawScorch(g, p, t); break;
      case 'fence': drawFence(g, p); break;
      case 'blackspireKeep': drawBlackspireKeep(g, p, t); break;
      case 'dungeonDoor': drawDungeonDoor(g, p, t); break;
      case 'dungeonCellBack': drawDungeonCellBack(g, p, t); break;
      case 'dungeonCellBars': drawDungeonCellBars(g, p, t); break;
      case 'dungeonStairs': drawDungeonStairs(g, p, t); break;
      case 'windmill': drawWindmill(g, p, t); break;
      case 'boat': drawBoat(g, p, t); break;
      case 'ship': drawShip(g, p, t); break;
      case 'tideShrine': drawTideShrine(g, p, t); break;
      case 'coral': drawCoral(g, p, t); break;
      case 'stormBeacon': drawStormBeacon(g, p, t); break;
      case 'crownDais': drawCrownDais(g, p, t); break;
      case 'coronationDais': drawCoronationDais(g, p, t); break;
      default: break;
    }
  }

  function propBaseY(p) {
    if (typeof p.baseY === 'number') return p.baseY;
    const fullHeightTypes = ['house', 'castle', 'construction', 'forge', 'blackspireKeep'];
    return p.y + (fullHeightTypes.includes(p.type) ? (p.h || 0) : 0);
  }

  // ==========================================================
  // 10. GROUND PAINTING & BIOMES
  // ==========================================================
  const BIOMES = {
    meadow: {
      grass: ['#5aa45b', '#549e57', '#60aa5e'], grassLight: '#7cc56b', grassDark: '#438a4c', tuft: '#34794a',
      flower: ['#f7d560', '#f58fa8', '#ffffff', '#f4a85a', '#b7a2f2'],
      dirt: '#c79a66', dirtLight: '#dfb782', dirtDark: '#a57b4d', dirtEdge: '#8f683f',
      water: '#3f8fb8', waterDark: '#2e739a', waterMid: '#4ba3c8', waterLight: '#9adcee', foam: '#c9f0f6', bank: '#87b86a',
    },
    bright: {
      grass: ['#63ac5c', '#5ca558', '#6ab463'], grassLight: '#8fd276', grassDark: '#478f4d', tuft: '#387f49',
      flower: ['#ffe066', '#ff9fba', '#ffffff', '#ffb35c', '#c4a6ff'],
      dirt: '#cfa26c', dirtLight: '#e8c18c', dirtDark: '#ad8150', dirtEdge: '#956d43',
      water: '#3d95be', waterDark: '#2c769f', waterMid: '#55aad0', waterLight: '#a5e2f2', foam: '#d4f4fa', bank: '#8cc275',
    },
    mountain: {
      grass: ['#6f9169', '#668a63', '#789b70'], grassLight: '#93b58a', grassDark: '#557555', tuft: '#4b6c4c',
      flower: ['#d9e6f2', '#f2d27a', '#b8c8ec'],
      dirt: '#b3a48a', dirtLight: '#cfc2a7', dirtDark: '#8e8069', dirtEdge: '#756956',
      water: '#3f83a8', waterDark: '#2f6788', waterMid: '#58a0c4', waterLight: '#b4e0ef', foam: '#e4f4fa', bank: '#7f8f8c',
    },
    forge: {
      grass: ['#2b3a52', '#263349', '#31425c'], grassLight: '#3c506d', grassDark: '#1d283b', tuft: '#445c7e',
      flower: ['#6fe9ea'],
      dirt: '#3a4154', dirtLight: '#4a5369', dirtDark: '#2a3042', dirtEdge: '#1c2232',
      water: '#123447', waterDark: '#0b2333', waterMid: '#1a4d66', waterLight: '#3c93aa', foam: '#8fe2ea', bank: '#2a3448',
    },
    autumn: {
      grass: ['#9a8a45', '#948342', '#a5934c'], grassLight: '#c6a958', grassDark: '#7b6a37', tuft: '#6f5a2e',
      flower: ['#f2a33c', '#e25b4f', '#f7d560', '#f4b352', '#d98a4a'],
      dirt: '#b98f5e', dirtLight: '#d6ae7c', dirtDark: '#967049', dirtEdge: '#7d5c3b',
      water: '#3f8fb8', waterDark: '#2e739a', waterMid: '#4ba3c8', waterLight: '#9adcee', foam: '#c9f0f6', bank: '#a39a5c',
    },
    lake: {
      grass: ['#4f9f7a', '#4a9775', '#57a881'], grassLight: '#7dc99b', grassDark: '#3b8064', tuft: '#2f6d5a',
      flower: ['#8fe3e0', '#ffe07a', '#ffb3c7', '#ffffff', '#a7c7ff'],
      dirt: '#d6bf94', dirtLight: '#edd9b2', dirtDark: '#b39d75', dirtEdge: '#917d59',
      water: '#2f9fc4', waterDark: '#1f7fa5', waterMid: '#49b7d8', waterLight: '#a2e6f2', foam: '#dff8fb', bank: '#86c3ae',
    },
    deep: {
      grass: ['#1d6f7a', '#19636d', '#227b86'], grassLight: '#3aa2a3', grassDark: '#13525d', tuft: '#2e8790',
      flower: ['#ffb36b', '#ff8fa3', '#8ff2ee', '#ffe27a', '#c7a6ff'],
      dirt: '#2a6a78', dirtLight: '#3b8794', dirtDark: '#1d4e5c', dirtEdge: '#153e4a',
      water: '#0d4c68', waterDark: '#083850', waterMid: '#17607c', waterLight: '#43a8ba', foam: '#b6f2f2', bank: '#1c5464',
    },
    storm: {
      grass: ['#3f6b5e', '#3a6458', '#457364'], grassLight: '#639482', grassDark: '#2d534c', tuft: '#2c4f49',
      flower: ['#ffe07a', '#9fd0ff', '#d7e8ff', '#f2c14e'],
      dirt: '#7d7a72', dirtLight: '#9b988c', dirtDark: '#5f5c57', dirtEdge: '#494641',
      water: '#234c74', waterDark: '#153555', waterMid: '#32648f', waterLight: '#6ca4c9', foam: '#d1e8f4', bank: '#486b67',
    },
  };
  const DIRTLIKE = new Set(['dirt', 'cobble', 'wood', 'forgeFloor']);

  function paintGrass(g, px, py, tx, ty, b) {
    const h = hash2(tx, ty);
    g.fillStyle = b.grass[(h + tx * 3 + ty * 5) % b.grass.length];
    g.fillRect(px, py, TILE, TILE);
    const r = rng(h + 17);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i === 0 ? b.grassLight : b.grassDark;
      g.fillRect(px + 4 + Math.floor(r() * 8) * 4, py + 4 + Math.floor(r() * 8) * 4, 8 + Math.floor(r() * 2) * 4, 4);
    }
    const t = h % 13;
    if (t < 3) {
      const fx = px + 8 + (h % 6) * 4, fy = py + 10 + ((h >> 3) % 6) * 4;
      g.fillStyle = b.tuft; g.fillRect(fx, fy, 4, 12); g.fillRect(fx - 4, fy + 4, 4, 8); g.fillRect(fx + 4, fy + 6, 4, 6);
      g.fillStyle = b.grassLight; g.fillRect(fx, fy, 4, 4);
    } else if (t === 4 || t === 9) {
      const fx = px + 10 + ((h >> 2) % 5) * 4, fy = py + 12 + ((h >> 5) % 5) * 4;
      const col = b.flower[h % b.flower.length];
      g.fillStyle = b.tuft; g.fillRect(fx + 2, fy + 5, 3, 9);
      g.fillStyle = col; g.fillRect(fx - 1, fy + 1, 4, 4); g.fillRect(fx + 4, fy + 2, 4, 4); g.fillRect(fx + 1, fy - 2, 4, 4); g.fillRect(fx + 2, fy + 5, 4, 3);
      g.fillStyle = '#ffe9a0'; g.fillRect(fx + 2, fy + 2, 3, 3);
    } else if (t === 11) {
      g.fillStyle = b.grassDark; g.fillRect(px + 22, py + 26, 6, 4);
      g.fillStyle = b.grassLight; g.fillRect(px + 23, py + 26, 4, 2);
    }
  }

  function paintDirt(g, px, py, tx, ty, b, grid, cols, rows) {
    const h = hash2(tx + 5, ty + 9);
    g.fillStyle = b.dirt; g.fillRect(px, py, TILE, TILE);
    const r = rng(h + 31);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i === 0 ? b.dirtLight : b.dirtDark;
      g.fillRect(px + 4 + Math.floor(r() * 8) * 4, py + 4 + Math.floor(r() * 8) * 4, 8 + Math.floor(r() * 2) * 4, 4);
    }
    if (h % 7 === 0) { g.fillStyle = b.dirtDark; g.fillRect(px + 16, py + 20, 8, 4); g.fillStyle = b.dirtLight; g.fillRect(px + 17, py + 20, 5, 2); }
    if (h % 11 === 2) { g.fillStyle = b.grassDark; g.fillRect(px + 30, py + 8, 4, 8); g.fillRect(px + 26, py + 12, 4, 8); }
    const get = (dx, dy) => {
      const nx = tx + dx, ny = ty + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) return 'out';
      return grid[ny][nx];
    };
    const edge = (dx, dy, side) => {
      const nt = get(dx, dy);
      if (nt !== 'out' && DIRTLIKE.has(nt)) return;
      const notchCol = nt === 'water' ? b.water : b.grass[(h + dx + dy + 5) % b.grass.length];
      const hh = hash2(tx * 7 + dx * 3, ty * 11 + dy * 5);
      if (side === 'top') {
        g.fillStyle = b.dirtEdge; g.fillRect(px, py, TILE, 4);
        for (let k = 0; k < 5; k++) if ((hh >> k) & 1) { g.fillStyle = notchCol; g.fillRect(px + 4 + k * 8, py, 8, 4); }
      } else if (side === 'bottom') {
        g.fillStyle = b.dirtEdge; g.fillRect(px, py + TILE - 4, TILE, 4);
        for (let k = 0; k < 5; k++) if ((hh >> k) & 1) { g.fillStyle = notchCol; g.fillRect(px + 4 + k * 8, py + TILE - 4, 8, 4); }
      } else if (side === 'left') {
        g.fillStyle = b.dirtEdge; g.fillRect(px, py, 4, TILE);
        for (let k = 0; k < 5; k++) if ((hh >> k) & 1) { g.fillStyle = notchCol; g.fillRect(px, py + 4 + k * 8, 4, 8); }
      } else {
        g.fillStyle = b.dirtEdge; g.fillRect(px + TILE - 4, py, 4, TILE);
        for (let k = 0; k < 5; k++) if ((hh >> k) & 1) { g.fillStyle = notchCol; g.fillRect(px + TILE - 4, py + 4 + k * 8, 4, 8); }
      }
    };
    edge(0, -1, 'top'); edge(0, 1, 'bottom'); edge(-1, 0, 'left'); edge(1, 0, 'right');
  }

  function paintCobble(g, px, py, tx, ty) {
    const stones = ['#b8b1a0', '#a7a091', '#c8c1b0', '#9c9588'];
    g.fillStyle = '#7c766b'; g.fillRect(px, py, TILE, TILE);
    for (let row = 0; row < 4; row++) {
      const by = py + row * 11, off = row % 2 ? 11 : 0;
      for (let bx = px - off; bx < px + TILE; bx += 22) {
        const x0 = Math.max(px, bx + 1), x1 = Math.min(px + TILE, bx + 21);
        if (x1 - x0 < 3) continue;
        const h = hash2(tx * 4 + Math.floor((bx - px + 44) / 22), ty * 4 + row);
        g.fillStyle = stones[h % stones.length]; g.fillRect(x0, by + 1, x1 - x0, 10);
        g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(x0, by + 1, x1 - x0, 2);
        g.fillStyle = 'rgba(20,20,24,0.16)'; g.fillRect(x0, by + 9, x1 - x0, 2);
      }
    }
    const h = hash2(tx + 3, ty + 8);
    if (h % 5 === 0) { g.fillStyle = '#6f9a62'; g.fillRect(px + 6 + (h % 5) * 4, py + 14 + (h % 3) * 6, 6, 4); }
  }

  function paintWood(g, px, py, tx, ty) {
    g.fillStyle = '#9b6c40'; g.fillRect(px, py, TILE, TILE);
    for (let i = 0; i < 2; i++) {
      for (let p = 0; p < 2; p++) {
        const sx = px + i * 22 + p * 11;
        const h = hash2(tx * 8 + i * 2 + p, ty);
        g.fillStyle = h % 2 ? '#a87747' : '#8f6137'; g.fillRect(sx, py, 10, TILE);
        g.fillStyle = '#6b4728'; g.fillRect(sx + 10, py, 1, TILE);
        g.fillStyle = 'rgba(240,205,150,0.35)'; g.fillRect(sx + 1, py + (h % 3) * 8, 2, 14);
        g.fillStyle = '#5b3d24'; g.fillRect(sx + 2, py + 8 + (h % 4) * 8, 2, 2); g.fillRect(sx + 6, py + 30 - (h % 3) * 8, 2, 2);
      }
    }
    g.fillStyle = '#5c3e25'; g.fillRect(px, py, TILE, 4); g.fillRect(px, py + TILE - 4, TILE, 4);
  }

  function paintWater(g, px, py, tx, ty, b) {
    const h = hash2(tx + 4, ty + 6);
    g.fillStyle = b.water; g.fillRect(px, py, TILE, TILE);
    g.fillStyle = b.waterDark; g.fillRect(px, py + 26 + (h % 3) * 4, TILE, 4);
    g.fillStyle = b.waterMid; g.fillRect(px + 8 + (h % 4) * 4, py + 8 + (h % 3) * 4, 14, 4); g.fillRect(px + 24, py + 20 + (h % 2) * 8, 10, 4);
  }

  function paintChasm(g, px, py, tx, ty) {
    const h = hash2(tx + 7, ty + 11);
    g.fillStyle = h % 3 === 0 ? '#0b1322' : (h % 3 === 1 ? '#0e1728' : '#0a1120');
    g.fillRect(px, py, TILE, TILE);
    const r = rng(h + 77);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i === 0 ? '#121b2e' : (i === 1 ? '#070c17' : '#101828');
      g.fillRect(px + 4 + Math.floor(r() * 7) * 4, py + 4 + Math.floor(r() * 7) * 4, 8 + Math.floor(r() * 3) * 4, 8);
    }
    if (h % 4 === 1) {
      const vx = px + 8 + (h % 4) * 4, vy = py + 8 + (h % 5) * 4;
      g.fillStyle = '#155c6b'; g.fillRect(vx, vy, 16, 4); g.fillRect(vx + 12, vy + 4, 4, 12); g.fillRect(vx + 8, vy + 12, 12, 4);
      g.fillStyle = '#38bfc7'; g.fillRect(vx + 2, vy + 1, 8, 2); g.fillRect(vx + 13, vy + 5, 2, 6);
      g.fillStyle = '#a6f7f2'; g.fillRect(vx + 4, vy + 1, 3, 2);
    } else if (h % 7 === 3) {
      g.fillStyle = '#8a5a2a'; g.fillRect(px + 20, py + 22, 10, 3); g.fillStyle = '#ffc76a'; g.fillRect(px + 23, py + 22, 4, 2);
    }
  }

  function paintForgeFloor(g, px, py, tx, ty) {
    const h = hash2(tx + 2, ty + 4);
    const cols = ['#323d53', '#2c364b', '#38445c', '#2a3347'];
    g.fillStyle = cols[h % cols.length]; g.fillRect(px, py, TILE, TILE);
    g.fillStyle = '#1d2535'; g.fillRect(px, py, TILE, 2); g.fillRect(px, py, 2, TILE);
    g.fillStyle = '#465672'; g.fillRect(px + 2, py + 2, TILE - 4, 2);
    g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(px + 6, py + 6, TILE - 12, TILE - 12);
    if (h % 4 === 0) {
      g.fillStyle = '#1f2839'; g.fillRect(px + 14, py + 14, 16, 16);
      g.fillStyle = '#c79b4a'; g.fillRect(px + 18, py + 18, 8, 8); g.fillStyle = '#4f4858'; g.fillRect(px + 20, py + 20, 4, 4);
    } else if (h % 6 === 1) {
      g.fillStyle = '#23616e'; g.fillRect(px + 10, py + 30, 16, 3); g.fillRect(px + 24, py + 18, 3, 14);
      g.fillStyle = '#68dde2'; g.fillRect(px + 13, py + 30, 6, 3);
    }
    if (h % 9 === 2) {
      g.fillStyle = '#1a2232'; g.fillRect(px + 8, py + 8, 12, 3); g.fillRect(px + 16, py + 11, 3, 10); g.fillRect(px + 24, py + 24, 3, 12);
    }
  }

  function paintDungeonFloor(g, px, py, tx, ty) {
    const h = hash2(tx + 6, ty + 13);
    const cols = ['#3a3642', '#332f3b', '#423d4a', '#2e2b36'];
    g.fillStyle = cols[h % cols.length]; g.fillRect(px, py, TILE, TILE);
    g.fillStyle = '#1c1924'; g.fillRect(px, py, TILE, 2); g.fillRect(px, py, 2, TILE);
    g.fillStyle = '#4c4757'; g.fillRect(px + 2, py + 2, TILE - 4, 2);
    g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(px + 6, py + 6, TILE - 12, TILE - 12);
    if (h % 5 === 0) {
      g.fillStyle = '#211d29'; g.fillRect(px + 8 + (h % 3) * 6, py + 10, 3, 16); g.fillRect(px + 12 + (h % 3) * 6, py + 22, 10, 3);
    } else if (h % 9 === 2) {
      g.fillStyle = '#8a7a4c'; g.fillRect(px + 10, py + 30, 10, 3); g.fillStyle = '#635637'; g.fillRect(px + 24, py + 26, 8, 3);
    } else if (h % 11 === 4) {
      g.fillStyle = '#4a6a4f'; g.fillRect(px + 26, py + 8, 8, 4); g.fillStyle = '#3a5840'; g.fillRect(px + 22, py + 12, 6, 4);
    }
  }

  function paintCarpet(g, px, py) {
    g.fillStyle = '#9f2638'; g.fillRect(px, py, TILE, TILE);
    g.fillStyle = '#7d1c2b'; g.fillRect(px, py, 4, TILE); g.fillRect(px + TILE - 4, py, 4, TILE);
    g.fillStyle = '#e3b04b'; g.fillRect(px + 4, py, 2, TILE); g.fillRect(px + TILE - 6, py, 2, TILE);
    g.fillStyle = '#b93348'; g.fillRect(px + 10, py, TILE - 20, TILE);
    g.fillStyle = '#f7d36a'; g.fillRect(px + 20, py + 18, 4, 8);
    g.fillStyle = '#ffe9a6'; g.fillRect(px + 18, py + 20, 8, 4);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(px + 4, py + 2, TILE - 8, 2);
  }

  function paintSunkenFloor(g, px, py, tx, ty) {
    const h = hash2(tx + 8, ty + 17);
    const cols = ['#256b7a', '#226272', '#2a7486', '#1f5b6c'];
    g.fillStyle = cols[h % cols.length]; g.fillRect(px, py, TILE, TILE);
    g.fillStyle = '#143f4e'; g.fillRect(px, py, TILE, 2); g.fillRect(px, py, 2, TILE);
    g.fillStyle = '#4a9ca8'; g.fillRect(px + 2, py + 2, TILE - 4, 2);
    g.fillStyle = 'rgba(160,245,240,0.07)'; g.fillRect(px + 7, py + 7, TILE - 14, TILE - 14);
    if (h % 5 === 0) {
      g.fillStyle = '#d9b45a'; g.fillRect(px + 16, py + 14, 12, 4); g.fillRect(px + 20, py + 10, 4, 12);
      g.fillStyle = '#ffe9a0'; g.fillRect(px + 20, py + 18, 4, 4);
    } else if (h % 7 === 1) {
      g.fillStyle = '#3fa9b0'; g.fillRect(px + 10, py + 28, 8, 3); g.fillRect(px + 24, py + 12, 3, 8);
      g.fillStyle = '#a6f7f2'; g.fillRect(px + 12, py + 28, 4, 2);
    } else if (h % 11 === 4) {
      g.fillStyle = '#1b4f60'; g.fillRect(px + 8, py + 10, 12, 3); g.fillRect(px + 14, py + 16, 3, 10);
      g.fillStyle = '#4f9ca4'; g.fillRect(px + 26, py + 26, 10, 3);
    }
  }

  function buildGround(area) {
    const cols = area.cols, rows = area.rows;
    const c = document.createElement('canvas');
    c.width = cols * TILE; c.height = rows * TILE;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const grid = Array.from({ length: rows }, () => Array(cols).fill(area.ground.baseType || 'grass'));
    for (const layer of area.ground.layers || []) {
      for (const [rx, ry, rw, rh] of layer.rects) {
        for (let ty = ry; ty < ry + rh; ty++) for (let tx = rx; tx < rx + rw; tx++) {
          if (tx >= 0 && ty >= 0 && tx < cols && ty < rows) grid[ty][tx] = layer.type;
        }
      }
    }
    const b = BIOMES[area.ground.biome] || BIOMES.meadow;
    for (let ty = 0; ty < rows; ty++) {
      for (let tx = 0; tx < cols; tx++) {
        const px = tx * TILE, py = ty * TILE;
        const type = grid[ty][tx];
        if (type === 'dirt') paintDirt(g, px, py, tx, ty, b, grid, cols, rows);
        else if (type === 'cobble') paintCobble(g, px, py, tx, ty);
        else if (type === 'wood') paintWood(g, px, py, tx, ty);
        else if (type === 'water') paintWater(g, px, py, tx, ty, b);
        else if (type === 'chasm') paintChasm(g, px, py, tx, ty);
        else if (type === 'forgeFloor') paintForgeFloor(g, px, py, tx, ty);
        else if (type === 'dungeonFloor') paintDungeonFloor(g, px, py, tx, ty);
        else if (type === 'carpet') paintCarpet(g, px, py, tx, ty);
        else if (type === 'sunkenFloor') paintSunkenFloor(g, px, py, tx, ty);
        else paintGrass(g, px, py, tx, ty, b);
      }
    }
    // water-edge foam and bank shading
    for (let ty = 0; ty < rows; ty++) {
      for (let tx = 0; tx < cols; tx++) {
        if (grid[ty][tx] !== 'water') continue;
        const px = tx * TILE, py = ty * TILE;
        const neighbors = [
          [0, -1, 'top'], [0, 1, 'bottom'], [-1, 0, 'left'], [1, 0, 'right'],
        ];
        for (const [dx, dy, side] of neighbors) {
          const nx = tx + dx, ny = ty + dy;
          const nt = (nx < 0 || ny < 0 || nx >= cols || ny >= rows) ? 'out' : grid[ny][nx];
          if (nt === 'water') continue;
          if (side === 'top') {
            g.fillStyle = b.waterDark; g.fillRect(px, py, TILE, 6);
            g.fillStyle = b.foam; g.fillRect(px + 6, py + 5, 12, 3); g.fillRect(px + 26, py + 5, 10, 3);
          } else if (side === 'bottom') {
            g.fillStyle = b.waterDark; g.fillRect(px, py + TILE - 6, TILE, 6);
            g.fillStyle = b.foam; g.fillRect(px + 12, py + TILE - 8, 12, 3); g.fillRect(px + 30, py + TILE - 8, 8, 3);
          } else if (side === 'left') {
            g.fillStyle = b.waterDark; g.fillRect(px, py, 6, TILE);
            g.fillStyle = b.foam; g.fillRect(px + 5, py + 8, 3, 12); g.fillRect(px + 5, py + 28, 3, 10);
          } else {
            g.fillStyle = b.waterDark; g.fillRect(px + TILE - 6, py, 6, TILE);
            g.fillStyle = b.foam; g.fillRect(px + TILE - 8, py + 12, 3, 12); g.fillRect(px + TILE - 8, py + 32, 3, 8);
          }
        }
      }
    }
    // forge floor rims
    if (grid.some((row) => row.includes('forgeFloor'))) {
      for (let ty = 0; ty < rows; ty++) {
        for (let tx = 0; tx < cols; tx++) {
          if (grid[ty][tx] !== 'forgeFloor') continue;
          const px = tx * TILE, py = ty * TILE;
          const sides = [[0, -1, 'top'], [0, 1, 'bottom'], [-1, 0, 'left'], [1, 0, 'right']];
          for (const [dx, dy, side] of sides) {
            const nx = tx + dx, ny = ty + dy;
            const nt = (nx < 0 || ny < 0 || nx >= cols || ny >= rows) ? 'out' : grid[ny][nx];
            if (nt === 'forgeFloor') continue;
            if (side === 'top') {
              g.fillStyle = '#131a29'; g.fillRect(px, py, TILE, 6);
              g.fillStyle = 'rgba(111,233,234,0.34)'; g.fillRect(px, py + 6, TILE, 2);
              g.fillStyle = '#c79b4a'; g.fillRect(px + 8, py + 2, TILE - 16, 2);
            } else if (side === 'bottom') {
              g.fillStyle = '#131a29'; g.fillRect(px, py + TILE - 6, TILE, 6);
              g.fillStyle = 'rgba(111,233,234,0.34)'; g.fillRect(px, py + TILE - 8, TILE, 2);
              g.fillStyle = '#c79b4a'; g.fillRect(px + 8, py + TILE - 4, TILE - 16, 2);
            } else if (side === 'left') {
              g.fillStyle = '#131a29'; g.fillRect(px, py, 6, TILE);
              g.fillStyle = 'rgba(111,233,234,0.34)'; g.fillRect(px + 6, py, 2, TILE);
              g.fillStyle = '#c79b4a'; g.fillRect(px + 2, py + 8, 2, TILE - 16);
            } else {
              g.fillStyle = '#131a29'; g.fillRect(px + TILE - 6, py, 6, TILE);
              g.fillStyle = 'rgba(111,233,234,0.34)'; g.fillRect(px + TILE - 8, py, 2, TILE);
              g.fillStyle = '#c79b4a'; g.fillRect(px + TILE - 4, py + 8, 2, TILE - 16);
            }
          }
        }
      }
    }
    if (area.ground.post) area.ground.post(g, area, grid);
    area.groundCanvas = c;
    area.grid = grid;
  }

  // ==========================================================
  // 11. AREA BUILD HELPERS
  // ==========================================================
  function makeArea(cfg) {
    const area = Object.assign({ props: [], colliders: [], lights: [], fires: [], env: { theme: 'day' }, ambient: null }, cfg);
    area.w = area.cols * TILE;
    area.h = area.rows * TILE;
    return area;
  }
  function addCollider(area, x, y, w, h) { area.colliders.push({ x, y, w, h }); }
  function addLight(area, x, y, r, color, strength, flicker) {
    area.lights.push({ x, y, r, color, strength, flicker: flicker || 0 });
  }
  function addTree(area, x, y, variant, size, opts) {
    const p = Object.assign({ type: 'tree', x, y, variant: variant || 'oak', size: size || 1 }, opts || {});
    area.props.push(p);
    if (!opts || opts.collide !== false) addCollider(area, x - 11, y - 12, 22, 14);
    return p;
  }
  function addRock(area, x, y, size, moss) {
    const s = size || 1;
    area.props.push({ type: 'rock', x, y, size: s, moss: !!moss });
    addCollider(area, x - 20 * s, y - 16 * s, 40 * s, 16 * s);
  }
  function addLamp(area, x, y) {
    area.props.push({ type: 'lamp', x, y });
    addCollider(area, x - 6, y - 8, 12, 8);
    addLight(area, x, y - 84, 116, '255,190,96', 0.34, 0.05);
  }
  function addHouse(area, cfg) {
    const p = Object.assign({ type: 'house', roof: 'red', style: 'plaster', roofH: 48, chimneySide: 'right' }, cfg);
    area.props.push(p);
    addCollider(area, p.x + 8, p.y + 2, p.w - 16, p.h - 2);
    const winXs = p.windows || (p.w >= 150 ? [p.x + p.w * 0.2, p.x + p.w * 0.8] : [p.x + p.w * 0.76]);
    winXs.forEach((wx) => addLight(area, wx, p.y + 34, 86, '255,190,96', 0.32, 0.04));
    return p;
  }
  function addBannerPole(area, x, y, h, color, color2) {
    area.props.push({ type: 'bannerPole', x, y, h: h || 120, color, color2 });
    addCollider(area, x - 5, y - 8, 10, 8);
  }

  // ==========================================================
  // 12. BRINDLEWOOD — CHAPTERS 1 & 2
  // ==========================================================
  function buildBrindlewood(night) {
    const area = makeArea({
      key: night ? 'brindlewood_night' : 'brindlewood',
      name: 'Brindlewood', cols: 30, rows: 19,
      env: { theme: night ? 'night' : 'day' },
      ambient: night ? { overlay: 'rgba(22, 29, 82, 0.57)', playerLight: { r: 215, color: '255,210,140', strength: 0.32 } } : null,
      ground: {
        biome: 'meadow', baseType: 'grass',
        layers: [
          { type: 'dirt', rects: [[2, 13, 27, 2], [12, 11, 7, 2], [16, 5, 2, 8], [16, 5, 9, 2], [4, 12, 4, 1], [11, 12, 2, 1], [22, 12, 2, 1]] },
          { type: 'water', rects: [[1, 16, 3, 3]] },
        ],
        post: (g) => {
          // Kael and Rowan's castle drawing, sketched in the dirt on the hill
          const sx = T(20.9), sy = T(6.15);
          g.fillStyle = 'rgba(74, 51, 31, 0.8)';
          g.fillRect(sx, sy + 30, 72, 4);
          g.fillRect(sx + 20, sy + 12, 28, 18);
          [20, 28, 36, 44].forEach((o) => g.fillRect(sx + o, sy + 8, 4, 4));
          g.fillRect(sx + 30, sy - 2, 8, 16); g.fillRect(sx + 28, sy - 6, 12, 4);
          g.fillRect(sx + 14, sy + 4, 6, 24); g.fillRect(sx + 12, sy, 10, 4);
          g.fillRect(sx + 48, sy + 4, 6, 24); g.fillRect(sx + 46, sy, 10, 4);
          g.fillRect(sx + 34, sy - 14, 4, 10); g.fillRect(sx + 38, sy - 14, 8, 4);
          g.fillRect(sx + 2, sy + 18, 4, 12); g.fillRect(sx - 2, sy + 20, 10, 4); g.fillRect(sx + 2, sy + 14, 4, 4);
          g.fillRect(sx + 60, sy + 21, 4, 9); g.fillRect(sx + 56, sy + 23, 12, 4); g.fillRect(sx + 60, sy + 17, 4, 4);
          g.fillStyle = 'rgba(94, 68, 42, 0.55)';
          for (let i = 0; i < 9; i++) g.fillRect(sx + 6 + i * 8, sy + 35 + (i % 2) * 2, 4, 2);
          // little wildflowers by the pond and homes
          const petals = ['#f7d560', '#f58fa8', '#ffffff'];
          [[3.8, 13.6], [2.6, 15.4], [8.3, 15.4], [9.2, 9.1], [17.4, 8.8], [25.4, 9.2]].forEach(([fx, fy], i) => {
            const px = T(fx), py = T(fy);
            g.fillStyle = '#34794a'; g.fillRect(px + 3, py + 4, 3, 8);
            g.fillStyle = petals[i % petals.length]; g.fillRect(px, py, 4, 4); g.fillRect(px + 5, py + 1, 4, 4); g.fillRect(px + 2, py - 3, 4, 4);
          });
        },
      },
      fires: night ? [
        { x: T(11.8), y: T(8.78), size: 1.12 },
        { x: T(19.6), y: T(12.55) - 56, size: 0.8 },
        { x: T(9.4), y: T(15.25), size: 0.55 },
        { x: T(25.8), y: T(15.35), size: 0.55 },
      ] : [],
    });
    // --- houses ---
    addHouse(area, { x: T(4), y: T(8.6), w: T(4), h: T(3), style: 'plaster', roof: 'red', roofH: 50, chimneySide: 'right' });
    addHouse(area, { x: T(10), y: T(8.4), w: T(3.6), h: T(3), style: 'wood', roof: 'thatch', roofH: 48, chimneySide: 'left' });
    addHouse(area, { x: T(10.4), y: T(15.6), w: T(3.6), h: T(2.8), style: 'stone', roof: 'moss', roofH: 46, chimneySide: 'right' });
    addHouse(area, { x: T(21), y: T(8.6), w: T(3.6), h: T(3), style: 'plaster', roof: 'slate', roofH: 48, chimneySide: 'left' });
    // --- village green props ---
    area.props.push({ type: 'well', x: T(15), y: T(12.15) });
    addCollider(area, T(15) - 24, T(12.15) - 30, 48, 30);
    area.props.push({ type: 'stall', x: T(19.6), y: T(12.55), w: 112, color: '#c64c3e', produce: ['#d94f3d', '#f2a33c', '#7fbf4d'] });
    addCollider(area, T(19.6) - 54, T(12.55) - 48, 108, 46);
    area.props.push({ type: 'crates', x: T(22.4), y: T(15.7) });
    addCollider(area, T(22.4) - 26, T(15.7) - 34, 54, 34);
    area.props.push({ type: 'signpost', x: T(16.25), y: T(12.95) });
    addCollider(area, T(16.25) - 6, T(12.95) - 8, 14, 8);
    // --- east gate & palisade ---
    area.props.push({ type: 'palisade', x: T(28.4), y: T(12.75), h: T(6.85) });
    area.props.push({ type: 'palisade', x: T(28.4), y: T(18.6), h: T(3.4) });
    area.props.push({ type: 'gate', x: T(28.1), y: T(14.05), closed: !night });
    addCollider(area, T(28.2), 0, 60, T(12.75));
    addCollider(area, T(28.2), T(15.25), 60, 200);
    if (!night) addCollider(area, T(27.95), T(12.75), 22, T(2.5));
    // --- lamps ---
    [4.3, 9.6, 12.8, 24.3, 26.5].forEach((lx) => addLamp(area, T(lx), T(13.02)));
    // --- trees ---
    const trees = [
      [2.0, 3.2, 'oak', 1.1], [6.5, 2.6, 'oak2', 1.15], [10.5, 3.1, 'autumn', 1.0], [14.5, 2.4, 'oak', 1.1], [20.6, 2.8, 'blossom', 0.95], [27.4, 3.0, 'oak2', 1.1],
      [1.3, 5.5, 'oak', 1.1], [1.4, 9.5, 'autumn', 1.0], [1.2, 13.0, 'oak2', 1.05],
      [29.2, 6.2, 'oak', 1.05], [29.0, 9.4, 'autumn', 1.1], [28.9, 11.8, 'oak2', 0.85], [29.2, 17.2, 'oak', 1.1], [28.9, 18.3, 'oak2', 0.9],
      [4.5, 18.5, 'oak', 0.95], [7.6, 18.6, 'oak2', 0.95], [15.2, 18.4, 'oak2', 1.05], [18.4, 18.5, 'blossom', 0.9], [22.2, 18.5, 'oak', 1.05], [25.6, 18.4, 'autumn', 1.1],
      [9.1, 10.4, 'oak', 0.8], [14.6, 8.2, 'blossom', 0.9], [20.0, 7.6, 'oak2', 0.85], [26.2, 8.2, 'oak', 0.85],
      [8.6, 16.4, 'autumn', 0.85], [16.4, 16.8, 'oak', 0.95], [25.0, 16.2, 'oak2', 0.9], [19.2, 17.3, 'blossom', 0.85],
      [26.0, 5.6, 'autumn', 1.2],
    ];
    trees.forEach(([tx, ty, v, s]) => addTree(area, T(tx), T(ty), v, s));
    addRock(area, T(19.6), T(4.9), 0.8, true);
    addRock(area, T(25.6), T(4.7), 0.9, true);
    addRock(area, T(17.8), T(4.6), 0.6, false);
    // pond boulders & lily pads
    area.props.push({ type: 'rock', x: T(1.2), y: T(16.4), size: 0.7, moss: true });
    return area;
  }

  // ==========================================================
  // 13. NEW DAWN — CAMP, VILLAGE, WAR & DAWNSPIRE
  // ==========================================================
  function buildNewDawn(variant) {
    const isCamp = variant === 'camp';
    const isCoronation = variant === 'coronation';
    const isDawn = variant === 'dawnspire' || isCoronation;
    const isWar = variant === 'war';
    const isDamaged = variant === 'damaged';
    const isBuild = variant === 'build';
    const theme = (isWar || isDamaged) ? 'dusk' : 'day';
    const area = makeArea({
      key: `newdawn_${variant}`,
      name: 'New Dawn', cols: 34, rows: 23,
      env: { theme },
      ambient: theme === 'dusk' ? { overlay: 'rgba(37, 30, 78, 0.4)', playerLight: { r: 190, color: '255,208,140', strength: 0.21 } } : null,
      ground: {
        biome: 'bright', baseType: 'grass',
        layers: (() => {
          const layers = [];
          if (isCamp) {
            layers.push({ type: 'dirt', rects: [[10, 9, 14, 8], [23, 13, 11, 2]] });
          } else {
            layers.push({ type: 'dirt', rects: [[9, 13, 20, 2], [16, 7, 2, 6], [21, 12, 2, 1], [24, 8, 2, 5], [14, 15, 2, 1], [20, 15, 2, 1], [11, 12, 2, 1], [8, 13, 1, 2]] });
            layers.push({ type: 'cobble', rects: isDawn ? [[11, 8, 12, 5], [14, 13, 5, 1]] : [[14, 10, 5, 3]] });
            if (isCoronation) layers.push({ type: 'carpet', rects: [[16, 7, 2, 5], [15, 12, 4, 1]] });
          }
          layers.push({ type: 'water', rects: [[29, 0, 5, 23]] });
          layers.push({ type: 'wood', rects: [[29, 13, 5, 2]] });
          return layers;
        })(),
        post: (g) => {
          // bridge rails
          g.fillStyle = '#5a3d24';
          for (let px = T(29) + 12; px < T(34); px += 38) {
            g.fillRect(px - 3, T(13) - 10, 6, 16);
            g.fillRect(px - 3, T(15) - 6, 6, 16);
            g.fillStyle = '#8a603c'; g.fillRect(px - 3, T(13) - 10, 3, 12); g.fillRect(px - 3, T(15) - 6, 3, 12);
            g.fillStyle = '#5a3d24';
          }
          g.fillStyle = '#75512f'; g.fillRect(T(29), T(13) - 3, 5 * TILE, 5); g.fillRect(T(29), T(15) - 2, 5 * TILE, 5);
          g.fillStyle = '#a3774a'; g.fillRect(T(29), T(13) - 3, 5 * TILE, 2); g.fillRect(T(29), T(15) - 2, 5 * TILE, 2);
          if (!isCamp) {
            // farm beds west of the village
            const x0 = T(5.48), y0 = T(11.25);
            for (let b = 0; b < 3; b++) {
              const bx = x0 + b * 55;
              g.fillStyle = '#6f4b31'; g.fillRect(bx, y0, 44, 140);
              g.fillStyle = '#8d6442'; g.fillRect(bx + 2, y0 + 2, 40, 136);
              g.fillStyle = '#5c3d28';
              for (let ry = y0 + 10; ry < y0 + 136; ry += 14) g.fillRect(bx + 5, ry, 34, 3);
              for (let ry = y0 + 14; ry < y0 + 130; ry += 18) {
                for (let cx = 0; cx < 3; cx++) {
                  const px = bx + 9 + cx * 11, py = ry;
                  if (b === 0) {
                    g.fillStyle = '#4f8f48'; g.fillRect(px, py, 4, 11);
                    g.fillStyle = '#e8c75a'; g.fillRect(px - 2, py - 4, 8, 8);
                    g.fillStyle = '#f7e08c'; g.fillRect(px, py - 4, 4, 4);
                  } else if (b === 1) {
                    pixelBlob(g, px + 1, py + 3, 7, 6, '#4f9f58', 4);
                    pixelBlob(g, px, py + 2, 4, 4, '#8bcb72', 4);
                  } else {
                    g.fillStyle = '#3f8f4c'; g.fillRect(px, py - 2, 4, 8); g.fillRect(px - 4, py - 4, 4, 6); g.fillRect(px + 4, py - 4, 4, 6);
                    g.fillStyle = '#e88a35'; g.fillRect(px - 1, py + 4, 8, 9);
                    g.fillStyle = '#f6ad56'; g.fillRect(px, py + 5, 3, 4);
                  }
                }
              }
            }
          }
          // battle scars baked into the road and grass
          if (isDamaged) {
            pixelBlob(g, T(22.8), T(15.7), 64, 20, 'rgba(24,20,24,0.45)', 4);
            pixelBlob(g, T(26.4), T(11.9), 44, 15, 'rgba(24,20,24,0.4)', 4);
            pixelBlob(g, T(18.8), T(16.9), 42, 14, 'rgba(24,20,24,0.35)', 4);
            g.fillStyle = 'rgba(16,12,15,0.45)';
            g.fillRect(T(20.6), T(13.2), 58, 10); g.fillRect(T(23.6), T(14.2), 34, 8); g.fillRect(T(15.8), T(13.5), 22, 42);
          }
          if (isDawn) {
            // golden sun mosaic on the courtyard
            const cx = T(17), cy = T(11.3);
            for (let i = 0; i < 28; i++) {
              const a = (i / 28) * TAU, r = 76;
              const px = Math.round((cx + Math.cos(a) * r) / 4) * 4, py = Math.round((cy + Math.sin(a) * r * 0.62) / 4) * 4;
              g.fillStyle = i % 2 ? '#d9a94a' : '#3f6f9f';
              g.fillRect(px - 3, py - 3, 6, 6);
            }
            for (let i = 0; i < 12; i++) {
              const a = (i / 12) * TAU + 0.2, r = 52;
              const px = Math.round((cx + Math.cos(a) * r) / 4) * 4, py = Math.round((cy + Math.sin(a) * r * 0.62) / 4) * 4;
              g.fillStyle = '#f2c14e'; g.fillRect(px - 2, py - 2, 4, 4);
            }
          }
        },
      },
      fires: isCamp ? [{ x: T(17.2), y: T(14.85) - 10, size: 0.8 }] : [],
    });

    // --- river barriers (bridge rows 13–14 stay open) ---
    addCollider(area, T(29), 0, T(5), T(13));
    addCollider(area, T(29), T(15), T(5), T(8));

    if (isCamp) {
      // --- camp ---
      area.props.push({ type: 'campShelter', x: T(13.6), y: T(11.6) });
      addCollider(area, T(13.6) - 68, T(11.6) - 30, 138, 30);
      area.props.push({ type: 'campfireBase', x: T(17.2), y: T(14.85) });
      addCollider(area, T(17.2) - 22, T(14.85) - 12, 44, 16);
      area.props.push({ type: 'crates', x: T(12.0), y: T(15.5) });
      addCollider(area, T(12.0) - 26, T(15.5) - 34, 54, 34);
      addLight(area, T(17.2), T(14.85) - 18, 90, '255,180,90', 0.25, 0.12);
      const campTrees = [
        [1.5, 2.0, 'oak', 1.05], [4.6, 2.4, 'oak2', 1.1], [7.4, 2.2, 'blossom', 0.95], [10.0, 3.0, 'oak', 1.0], [14.2, 2.2, 'oak2', 1.15], [18.4, 2.8, 'autumn', 1.0], [22.0, 2.0, 'oak', 1.05], [25.8, 2.6, 'oak2', 1.0], [28.0, 2.2, 'blossom', 0.9],
        [1.3, 5.2, 'oak', 1.05], [1.2, 8.4, 'oak2', 1.0], [1.6, 11.8, 'autumn', 0.95], [1.2, 15.0, 'oak', 1.05], [1.8, 18.2, 'oak2', 0.95], [1.4, 21.0, 'oak', 1.05], [3.8, 21.6, 'blossom', 0.9],
        [4.8, 9.0, 'oak2', 0.95], [6.8, 11.6, 'oak', 0.9], [7.2, 15.2, 'autumn', 0.9],
        [8.6, 10.4, 'oak', 1.0], [8.2, 13.6, 'oak2', 1.05], [8.7, 16.4, 'blossom', 0.9],
        [11.5, 8.2, 'oak', 1.0], [15.2, 7.6, 'oak2', 1.1], [19.4, 8.0, 'autumn', 1.0], [22.6, 8.4, 'blossom', 0.9],
        [24.8, 9.8, 'oak', 1.0], [25.8, 12.2, 'autumn', 0.9], [24.6, 15.8, 'oak2', 1.05], [27.0, 16.6, 'oak', 0.95], [27.8, 9.0, 'oak2', 0.9], [28.2, 18.8, 'oak', 1.0],
        [9.6, 18.8, 'oak', 1.0], [15.0, 18.4, 'blossom', 0.95], [17.6, 19.2, 'oak2', 1.05], [21.4, 18.6, 'autumn', 0.9],
        [5.4, 21.8, 'oak', 1.05], [8.8, 21.5, 'oak2', 1.1], [12.4, 22.0, 'blossom', 0.95], [15.6, 21.4, 'oak', 1.1], [18.8, 22.0, 'oak2', 0.95], [22.2, 21.6, 'oak', 1.05], [25.4, 21.9, 'oak', 1.0],
        [27.2, 3.8, 'oak', 0.95], [26.6, 6.2, 'blossom', 0.9],
      ];
      campTrees.forEach(([tx, ty, v, s]) => addTree(area, T(tx), T(ty), v, s));
      // wild flowers & berry bushes around the clearing
      area.ground.post = ((orig) => (g, ar, grid) => {
        orig(g, ar, grid);
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * TAU + 0.3, r = 1.04 + (i % 3) * 0.06;
          const px = Math.round((T(16.5) + Math.cos(a) * T(7.6) * T(1)) / 4) * 4;
          const py = Math.round((T(12.5) + Math.sin(a) * 4.3 * T(1)) / 4) * 4;
          g.fillStyle = i % 2 ? '#e884a6' : '#ffe066'; g.fillRect(px, py, 5, 5); g.fillStyle = '#fff3c4'; g.fillRect(px + 1, py + 1, 2, 2);
        }
      })(area.ground.post);
      return area;
    }

    // ==========================================================
    // VILLAGE / BUILD / WAR / DAMAGED / DAWNSPIRE
    // ==========================================================
    // houses
    addHouse(area, { x: T(10.5), y: T(8.8), w: T(3.6), h: T(2.8), style: 'wood', roof: isDawn ? 'blue' : 'red', roofH: 48, chimneySide: 'left' });
    addHouse(area, { x: T(20), y: T(8.8), w: T(4.2), h: T(3), style: 'forge', roof: isDawn ? 'blue' : 'slate', roofH: 48, chimneySide: 'right' });
    addHouse(area, { x: T(12.6), y: T(15.8), w: T(4.4), h: T(2.8), style: 'wood', roof: isDawn ? 'red' : 'thatch', roofH: 48, chimneySide: 'right' });
    addHouse(area, { x: T(19.8), y: T(16), w: T(3.8), h: T(2.7), style: 'plaster', roof: isDawn ? 'moss' : 'slate', roofH: 46, chimneySide: 'left' });
    // watchtower
    area.props.push({ type: 'watchtower', x: T(25.2), y: T(8.7) });
    addCollider(area, T(25.2) - 34, T(8.7) - 26, 68, 26);
    addLight(area, T(25.2), T(8.7) - 112, 96, '255,190,96', 0.3, 0.05);
    // farm fence
    area.props.push({ type: 'fence', x: T(5.32), y: T(11.05), w: T(3.6) });
    // crates south of the road
    area.props.push({ type: 'crates', x: T(24.6), y: T(15.6) });
    addCollider(area, T(24.6) - 26, T(15.6) - 34, 54, 34);

    if (isDawn) {
      area.props.push({ type: 'castle', x: T(10.6), y: T(1.0), w: T(12.8), h: T(7.2) });
      addCollider(area, T(10.8), T(2.2), T(12.4), T(5.95));
      if (isCoronation) {
        area.props.push({ type: 'coronationDais', x: T(17), y: T(11.45) });
        addCollider(area, T(17) - 84, T(11.45) - 28, 168, 28);
        addLight(area, T(17), T(10.1), 230, '255,218,130', 0.38, 0.03);
        addLight(area, T(17), T(8.2), 270, '255,200,110', 0.32, 0.03);
        addLamp(area, T(8.8), T(12.05));
        addLamp(area, T(25.2), T(12.05));
      } else {
        area.props.push({ type: 'fountain', x: T(17), y: T(11.6) });
        addCollider(area, T(17) - 44, T(11.6) - 26, 88, 26);
      }
      area.props.push({ type: 'flowerbed', x: T(12.9), y: T(12.05), w: 76, colors: ['#f27c8e', '#ffd45e', '#f6f2e8', '#8fb7ff', '#f29b52'] });
      area.props.push({ type: 'flowerbed', x: T(21.1), y: T(12.05), w: 76, colors: ['#ffd45e', '#f27c8e', '#b99bff', '#f6f2e8', '#f29b52'] });
      area.props.push({ type: 'bunting', x1: T(10.2), x2: T(23.8), y: T(12.92), colors: ['#e25b4f', '#f2c14e', '#4f9ed8', '#7bd67a', '#f28cb0'] });
      area.props.push({ type: 'bunting', x1: T(11.4), x2: T(22.6), y: T(15.12), colors: ['#4f9ed8', '#f2c14e', '#e25b4f', '#7bd67a', '#f28cb0'] });
      addBannerPole(area, T(10.5), T(13.02), 134, '#2d5f98', '#ffd66b');
      addBannerPole(area, T(23.6), T(13.02), 134, '#2d5f98', '#ffd66b');
      area.props.push({ type: 'dungeonDoor', x: T(12.6), y: T(8.55) });
      addLight(area, T(12.6), T(8.2), 70, '255,200,110', 0.22, 0.05);
      addLight(area, T(17), T(8.2), 250, '255,200,110', 0.3, 0.03);
      addLight(area, T(17), T(11.4), 120, '180,225,255', 0.22, 0.06);
      if (isCoronation) {
        area.props.push({ type: 'bunting', x1: T(11.2), x2: T(22.8), y: T(9.9), colors: ['#f2c14e', '#ffe6a3', '#4f9ed8', '#e25b4f', '#f2c14e'] });
        addBannerPole(area, T(14.2), T(11.9), 138, '#2d5f98', '#f2c14e');
        addBannerPole(area, T(19.8), T(11.9), 138, '#2d5f98', '#f2c14e');
        addBannerPole(area, T(7.8), T(12.02), 126, '#8c3b54', '#ffd66b');
        addBannerPole(area, T(26.2), T(12.02), 126, '#8c3b54', '#ffd66b');
        addLight(area, T(14.2), T(11.2), 100, '255,220,140', 0.26, 0.04);
        addLight(area, T(19.8), T(11.2), 100, '255,220,140', 0.26, 0.04);
      }
    } else {
      area.props.push({ type: 'platform', x: T(17), y: T(12.75), w: 112 });
      addCollider(area, T(17) - 54, T(12.75) - 28, 108, 28);
      addLight(area, T(17), T(12.75) - 40, 100, '255,196,104', 0.3, 0.06);
      if (isBuild || isWar || isDamaged) {
        area.props.push({ type: 'construction', x: T(10.8), y: T(1.9), w: T(11.6), h: T(5.4) });
        addCollider(area, T(10.9), T(2.2), T(11.4), T(5.1));
        addLight(area, T(16.6), T(4.2), 150, '255,200,110', 0.25, 0.08);
      }
    }

    // lamps on the north edge of the main road
    [10.9, 15.0, 19.2, 23.8, 27.0].forEach((lx) => addLamp(area, T(lx), T(13.02)));

    if (isWar) {
      addBannerPole(area, T(10.6), T(13.02), 126, '#b53a45', '#ffd66b');
      addBannerPole(area, T(25.8), T(13.02), 126, '#b53a45', '#ffd66b');
      area.props.push({ type: 'crates', x: T(14.2), y: T(12.86) });
      addCollider(area, T(14.2) - 26, T(12.86) - 34, 54, 34);
      area.props.push({ type: 'crates', x: T(20.3), y: T(15.55) });
      addCollider(area, T(20.3) - 26, T(15.55) - 34, 54, 34);
      area.props.push({ type: 'bannerPole', x: T(19.2), y: T(15.65), h: 112, color: '#b53a45', color2: '#ffd66b' });
    }
    if (isBuild) {
      addBannerPole(area, T(10.6), T(13.02), 126, '#2d5f98', '#ffd66b');
    }
    if (isDamaged) {
      area.props.push({ type: 'scorch', x: T(22.8), y: T(15.7), w: 58, h: 18, smoke: true });
      area.props.push({ type: 'scorch', x: T(26.4), y: T(11.9), w: 40, h: 14, smoke: true });
      area.props.push({ type: 'scorch', x: T(18.8), y: T(16.9), w: 36, h: 12, smoke: false });
    }

    // trees & shrubs
    const trees = [
      [1.5, 2.0, 'oak', 1.05], [4.2, 2.4, 'oak2', 1.15], [7.2, 2.0, 'blossom', 0.95], [9.4, 2.6, 'oak', 1.0], [24.8, 2.2, 'oak2', 1.05], [27.2, 2.6, 'oak', 0.95],
      [1.5, 5.2, 'oak2', 1.05], [1.2, 8.2, 'oak', 0.95], [3.4, 4.6, 'blossom', 0.9], [2.2, 11.6, 'oak', 0.85], [1.4, 16.8, 'oak', 1.05], [3.4, 18.4, 'oak2', 0.95], [3.6, 8.4, 'oak', 0.9],
      [5.4, 21.8, 'oak', 1.05], [8.8, 21.5, 'oak2', 1.1], [12.4, 22.0, 'blossom', 0.95], [15.6, 21.4, 'oak', 1.1], [18.8, 22.0, 'autumn', 0.95], [22.2, 21.6, 'oak2', 1.05], [25.4, 21.9, 'oak', 1.0],
      [27.6, 3.6, 'oak', 0.95], [28.1, 6.4, 'blossom', 0.9], [27.4, 9.4, 'oak2', 0.85], [28.0, 11.2, 'oak', 0.8], [27.5, 17.0, 'oak2', 1.0], [28.0, 19.6, 'oak', 0.95],
      [4.2, 6.6, 'oak', 1.0], [7.4, 6.2, 'blossom', 0.95], [15.2, 9.4, 'oak', 0.85], [18.4, 17.9, 'blossom', 0.9], [26.8, 16.2, 'oak', 0.85], [10.0, 12.3, 'oak', 0.8],
    ];
    trees.forEach(([tx, ty, v, s]) => addTree(area, T(tx), T(ty), v, s));
    addRock(area, T(2.4), T(19.6), 0.9, true);
    addRock(area, T(26.9), T(19.8), 0.8, true);
    return area;
  }

  // ==========================================================
  // 14. THE EASTERN PEAKS & THE LOST FORGE
  // ==========================================================
  function buildMountain() {
    const area = makeArea({
      key: 'mountain', name: 'The Eastern Peaks', cols: 30, rows: 21,
      env: { theme: 'day' }, ambient: null,
      waterfall: { x: T(25.5), top: T(3.2), bottom: T(6.0), width: 64 },
      ground: {
        biome: 'mountain', baseType: 'grass',
        layers: [
          { type: 'dirt', rects: [[2, 18, 7, 2], [8, 14, 2, 6], [8, 14, 7, 2], [13, 10, 2, 6], [13, 10, 9, 2], [20, 7, 2, 5], [20, 7, 7, 2], [23, 4, 5, 4]] },
          { type: 'water', rects: [[23, 2, 4, 2]] },
        ],
        post: (g, ar, grid) => {
          // powder snow resting on the higher alpine grass
          for (let ty = 0; ty < 10; ty++) {
            for (let tx = 0; tx < ar.cols; tx++) {
              if (grid[ty][tx] !== 'grass') continue;
              const h = hash2(tx + 11, ty + 3);
              if (h % 5 === 0) {
                const px = tx * TILE + 8 + (h % 5) * 4, py = ty * TILE + 12 + ((h >> 3) % 5) * 4;
                pixelBlob(g, px, py, 12, 5, 'rgba(238,246,250,0.72)', 4);
                pixelBlob(g, px - 3, py - 2, 6, 3, 'rgba(255,255,255,0.85)', 4);
              }
            }
          }
        },
      },
    });
    // upper cliff wall, door and sides
    addCollider(area, T(22.6), 0, T(5.8), T(3.42));
    addCollider(area, T(24.25), T(3.0), T(2.5), T(2.42));
    area.props.push({ type: 'forgeDoor', x: T(25.5), y: T(5.42) });
    area.props.push({ type: 'signpost', x: T(5.85), y: T(17.7) });
    addCollider(area, T(5.85) - 6, T(17.7) - 8, 14, 8);

    // cliff masses & boulders
    const rocks = [
      [2.9, 7.4, 2.4, true], [5.0, 8.8, 2.1, true], [2.3, 10.6, 2.0, true], [5.4, 11.3, 2.3, true], [7.2, 10.2, 1.8, true],
      [12.1, 11.8, 1.5, true], [11.0, 13.2, 1.3, true], [15.4, 9.7, 1.2, true],
      [16.8, 8.4, 2.6, true], [17.8, 8.0, 2.0, true], [17.9, 9.6, 1.7, true],
      [22.6, 17.2, 2.1, true], [25.2, 18.4, 2.3, true], [27.4, 16.0, 1.8, true], [24.2, 14.2, 1.6, true],
      [10.6, 5.2, 1.8, true],
    ];
    rocks.forEach(([tx, ty, s, m]) => addRock(area, T(tx), T(ty), s, m));

    // pines, firs and a few autumn trees
    const trees = [
      [1.4, 2.2, 'snowpine', 1.1], [4.4, 1.7, 'snowpine', 1.0], [7.0, 2.6, 'pine', 1.15], [9.8, 1.6, 'snowpine', 0.95], [13.0, 2.2, 'pine', 1.1], [16.2, 1.8, 'snowpine', 1.0], [19.2, 2.6, 'pine', 1.05], [21.8, 1.8, 'snowpine', 0.95],
      [1.3, 5.2, 'snowpine', 1.1], [1.2, 8.4, 'pine', 1.0], [1.6, 11.8, 'snowpine', 1.05], [1.2, 15.0, 'pine', 1.1], [1.4, 17.2, 'autumn', 0.95], [1.1, 20.0, 'snowpine', 1.05],
      [29.0, 3.0, 'snowpine', 1.1], [29.2, 6.2, 'pine', 1.0], [28.8, 9.8, 'snowpine', 1.1], [29.0, 13.0, 'pine', 1.0], [28.8, 16.2, 'snowpine', 1.15], [29.2, 19.4, 'pine', 1.05],
      [11.6, 20.6, 'autumn', 0.95], [15.0, 20.5, 'pine', 1.05], [18.4, 20.7, 'snowpine', 1.1], [21.8, 20.5, 'pine', 0.95], [25.2, 20.6, 'snowpine', 1.05], [28.0, 20.2, 'pine', 1.0],
      [3.2, 6.0, 'snowpine', 0.95], [6.0, 5.4, 'pine', 1.05], [4.2, 9.0, 'autumn', 0.9],
      [17.2, 6.4, 'snowpine', 0.95], [18.4, 5.2, 'pine', 1.05], [15.4, 7.4, 'snowpine', 0.9],
      [11.8, 9.4, 'pine', 0.9], [24.6, 15.2, 'autumn', 0.85], [10.4, 17.0, 'pine', 0.95],
    ];
    trees.forEach(([tx, ty, v, s]) => addTree(area, T(tx), T(ty), v, s));
    // decorative flowers
    area.ground.post = ((orig) => (g, ar, grid) => {
      orig(g, ar, grid);
      const cols = ['#e8f2fa', '#f4d77e', '#b9c9f0'];
      [[3.4, 17.0], [6.2, 19.4], [10.6, 15.9], [15.2, 13.8], [22.8, 9.2], [24.0, 5.6], [21.2, 12.2], [9.2, 11.4]].forEach(([fx, fy], i) => {
        const px = Math.round(T(fx) / 4) * 4, py = Math.round(T(fy) / 4) * 4;
        g.fillStyle = '#4b6c4c'; g.fillRect(px + 2, py + 5, 3, 8);
        g.fillStyle = cols[i % cols.length]; g.fillRect(px, py, 4, 4); g.fillRect(px + 5, py + 1, 4, 4); g.fillRect(px + 2, py - 3, 4, 4);
      });
    })(area.ground.post);
    return area;
  }

  function buildLostForge() {
    const area = makeArea({
      key: 'lostforge', name: 'The Lost Forge', cols: 28, rows: 18,
      env: { theme: 'cave' }, ambient: { overlay: 'rgba(13, 18, 48, 0.48)', playerLight: { r: 220, color: '170,238,255', strength: 0.37 } },
      ground: {
        biome: 'forge', baseType: 'chasm',
        layers: [{ type: 'forgeFloor', rects: [[6, 5, 16, 13]] }],
        post: (g) => {
          const cx = T(14), cy = T(11.5);
          for (let i = 0; i < 36; i++) {
            const a = (i / 36) * TAU, r = 70;
            const px = Math.round((cx + Math.cos(a) * r) / 4) * 4, py = Math.round((cy + Math.sin(a) * r * 0.6) / 4) * 4;
            g.fillStyle = i % 3 === 0 ? '#c79b4a' : (i % 3 === 1 ? '#2d7d8c' : '#1d4c58');
            g.fillRect(px - 3, py - 3, 6, 6);
          }
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * TAU, r = 44;
            const px = Math.round((cx + Math.cos(a) * r) / 4) * 4, py = Math.round((cy + Math.sin(a) * r * 0.6) / 4) * 4;
            g.fillStyle = i % 2 ? '#7adfe2' : '#3f8f9b'; g.fillRect(px - 2, py - 2, 4, 4);
          }
          pixelBlob(g, cx, cy, 28, 16, '#26344c', 4);
          pixelBlob(g, cx, cy, 18, 10, '#3c5d78', 4);
          pixelBlob(g, cx, cy, 8, 5, '#6fe3e0', 4);
        },
      },
    });
    // non-floor chasm blocking (the great hall floor fills the bottom of the world)
    addCollider(area, 0, 0, T(6), area.h);
    addCollider(area, T(22), 0, T(6), area.h);
    addCollider(area, T(6), 0, T(16), T(5));
    // giant forge
    area.props.push({ type: 'forge', x: T(11), y: T(5.3), w: T(6), h: T(2.8) });
    addCollider(area, T(11) + 8, T(5.65), T(6) - 16, T(2.45));
    addLight(area, T(14), T(8.1) - 100, 280, '90,225,235', 0.4, 0.08);
    addLight(area, T(14), T(8.1) - 56, 150, '255,180,90', 0.2, 0.1);
    // pillars
    [[8.2, 8.6], [8.2, 13.8], [19.8, 8.6], [19.8, 13.8], [11.4, 11.2], [16.6, 11.2]].forEach(([tx, ty]) => {
      area.props.push({ type: 'pillar', x: T(tx), y: T(ty), h: 150 });
      addCollider(area, T(tx) - 20, T(ty) - 16, 40, 16);
      addLight(area, T(tx), T(ty) - 78, 94, '111,225,236', 0.2, 0.05);
    });
    // braziers near the entrance
    [[11.4, 15.6], [16.6, 15.6]].forEach(([bx, by]) => {
      area.props.push({ type: 'campfireBase', x: T(bx), y: T(by) });
      addCollider(area, T(bx) - 22, T(by) - 12, 44, 16);
      area.fires.push({ x: T(bx), y: T(by) - 10, size: 0.68 });
      addLight(area, T(bx), T(by) - 22, 140, '255,170,90', 0.34, 0.12);
    });
    // ambient chasm glow sources
    addLight(area, T(3.2), T(10), 210, '50,170,190', 0.2, 0.06);
    addLight(area, T(24.8), T(10), 210, '50,170,190', 0.2, 0.06);
    addLight(area, T(4.2), T(14.5), 170, '50,170,190', 0.18, 0.06);
    addLight(area, T(23.8), T(14.5), 170, '50,170,190', 0.18, 0.06);
    return area;
  }

  // ==========================================================
  // 14.5 BLACKSPIRE — THE NORTHERN FORTRESS (PART II)
  // ==========================================================
  function buildBlackspire() {
    const area = makeArea({
      key: 'blackspire', name: 'Blackspire', cols: 30, rows: 16,
      env: { theme: 'dusk' },
      ambient: { overlay: 'rgba(27, 20, 58, 0.46)', playerLight: { r: 205, color: '255,205,150', strength: 0.26 } },
      ground: {
        biome: 'mountain', baseType: 'grass',
        layers: [
          { type: 'dirt', rects: [[13, 13, 4, 3], [14, 11, 2, 2], [11, 12, 2, 1], [17, 12, 2, 1], [12, 12, 3, 1], [15, 12, 3, 1]] },
          { type: 'cobble', rects: [[10, 8, 10, 4], [12, 12, 6, 1]] },
        ],
        post: (g) => {
          // battle-scarred courtyard: scorch, arrows and old shields
          pixelBlob(g, T(15), T(10.6), 140, 32, 'rgba(16, 14, 24, 0.26)', 4);
          pixelBlob(g, T(12.0), T(13.6), 44, 14, 'rgba(18, 14, 22, 0.34)', 4);
          pixelBlob(g, T(18.0), T(13.6), 50, 16, 'rgba(18, 14, 22, 0.3)', 4);
          for (const [ax, ay] of [[11.4, 10.2], [13.2, 11.3], [17.1, 9.9], [18.6, 11.4], [14.8, 9.4], [16.4, 11.8]]) {
            const px = Math.round(T(ax) / 4) * 4, py = Math.round(T(ay) / 4) * 4;
            g.fillStyle = '#3a2a22'; g.fillRect(px, py, 4, 18);
            g.fillStyle = '#d8d2c4'; g.fillRect(px, py - 4, 4, 6);
            g.fillStyle = '#b9554a'; g.fillRect(px - 2, py + 14, 8, 4);
          }
          for (const [sx, sy] of [[13.6, 10.4], [17.8, 10.8], [16.2, 9.5]]) {
            const px = Math.round(T(sx) / 4) * 4, py = Math.round(T(sy) / 4) * 4;
            g.fillStyle = '#2b2532'; g.fillRect(px - 8, py - 6, 16, 12);
            g.fillStyle = '#8a2d38'; g.fillRect(px - 5, py - 3, 10, 6);
            g.fillStyle = '#c49a4e'; g.fillRect(px - 2, py - 2, 4, 4);
          }
        },
      },
      fires: [
        { x: T(10.4), y: T(10.4) - 10, size: 0.72 },
        { x: T(19.6), y: T(10.4) - 10, size: 0.72 },
      ],
    });
    // the black fortress
    const keep = { type: 'blackspireKeep', x: T(7.2), y: T(3.1), w: T(15.6), h: T(6.2) };
    area.props.push(keep);
    addCollider(area, T(8.2), T(4.0), T(13.6), T(5.3));
    addLight(area, T(15), T(4.6), 240, '255,110,80', 0.26, 0.06);
    // gate braziers
    [[10.4, 10.4], [19.6, 10.4]].forEach(([bx, by]) => {
      area.props.push({ type: 'campfireBase', x: T(bx), y: T(by) });
      addCollider(area, T(bx) - 22, T(by) - 12, 44, 16);
      addLight(area, T(bx), T(by) - 24, 150, '255,150,80', 0.34, 0.12);
    });
    // dark banners along the approach
    addBannerPole(area, T(9.0), T(12.5), 126, '#17151f', '#c23737');
    addBannerPole(area, T(21.0), T(12.5), 126, '#17151f', '#c23737');
    addBannerPole(area, T(5.4), T(13.6), 110, '#17151f', '#c23737');
    addBannerPole(area, T(24.6), T(13.6), 110, '#17151f', '#c23737');
    // supply crates and scorched ground
    area.props.push({ type: 'crates', x: T(11.6), y: T(12.2) });
    addCollider(area, T(11.6) - 26, T(12.2) - 34, 54, 34);
    area.props.push({ type: 'crates', x: T(18.6), y: T(12.2) });
    addCollider(area, T(18.6) - 26, T(12.2) - 34, 54, 34);
    area.props.push({ type: 'scorch', x: T(12.0), y: T(14.2), w: 52, h: 16, smoke: true });
    area.props.push({ type: 'scorch', x: T(18.0), y: T(14.4), w: 46, h: 14, smoke: true });
    // pines, rocks and snow
    const trees = [
      [1.4, 2.0, 'snowpine', 1.05], [4.2, 1.8, 'pine', 1.0], [25.8, 1.9, 'snowpine', 1.05], [28.4, 2.4, 'pine', 1.0],
      [1.2, 4.8, 'pine', 1.05], [1.4, 7.8, 'snowpine', 1.0], [1.2, 10.8, 'pine', 1.0], [1.5, 13.8, 'snowpine', 1.05],
      [28.6, 5.0, 'pine', 1.0], [28.8, 8.0, 'snowpine', 1.05], [28.5, 11.0, 'pine', 1.0], [28.8, 13.8, 'snowpine', 1.05],
      [3.4, 8.0, 'autumn', 0.95], [5.4, 10.6, 'snowpine', 0.95], [7.4, 8.2, 'pine', 0.9], [8.4, 10.6, 'snowpine', 0.95],
      [22.4, 10.4, 'pine', 0.9], [23.4, 8.2, 'snowpine', 0.95], [24.6, 10.6, 'autumn', 0.95], [26.2, 8.4, 'pine', 0.9],
      [4.8, 4.6, 'autumn', 0.9], [25.0, 4.4, 'snowpine', 0.9],
      [6.6, 12.4, 'pine', 0.85], [23.4, 12.6, 'snowpine', 0.85],
      [9.6, 14.4, 'snowpine', 0.9], [20.8, 14.6, 'pine', 0.9],
      [3.0, 15.2, 'snowpine', 0.95], [26.4, 15.0, 'pine', 0.95],
      [6.4, 15.4, 'pine', 0.85], [23.6, 15.4, 'snowpine', 0.85],
    ];
    trees.forEach(([tx, ty, v, s]) => addTree(area, T(tx), T(ty), v, s));
    addRock(area, T(6.6), T(11.2), 1.3, true);
    addRock(area, T(23.4), T(11.2), 1.4, true);
    addRock(area, T(4.6), T(15.2), 0.9, false);
    addRock(area, T(25.4), T(15.2), 0.9, false);
    // light dusting of snow on the grass
    area.ground.post = ((orig) => (g, ar, grid) => {
      orig(g, ar, grid);
      for (let ty = 0; ty < ar.rows; ty++) {
        for (let tx = 0; tx < ar.cols; tx++) {
          if (grid[ty][tx] !== 'grass') continue;
          const h = hash2(tx + 21, ty + 9);
          if (h % 6 === 0) {
            const px = tx * TILE + 8 + (h % 5) * 4, py = ty * TILE + 10 + ((h >> 3) % 5) * 4;
            pixelBlob(g, px, py, 12, 5, 'rgba(232,240,246,0.5)', 4);
            pixelBlob(g, px - 2, py - 2, 6, 3, 'rgba(255,255,255,0.7)', 4);
          }
        }
      }
    })(area.ground.post);
    return area;
  }

  // ==========================================================
  // 14.6 DAWNSPIRE DUNGEON (PART II)
  // ==========================================================
  function buildDungeon() {
    const area = makeArea({
      key: 'dungeon', name: 'Dawnspire Dungeon', cols: 22, rows: 15,
      env: { theme: 'cave' },
      ambient: { overlay: 'rgba(11, 9, 24, 0.56)', playerLight: { r: 215, color: '255,205,145', strength: 0.34 } },
      ground: {
        biome: 'forge', baseType: 'chasm',
        layers: [{ type: 'dungeonFloor', rects: [[3, 3, 16, 10]] }],
        post: (g, ar, grid) => {
          // solid stone walls around the dug-out hall
          for (let ty = 0; ty < ar.rows; ty++) {
            for (let tx = 0; tx < ar.cols; tx++) {
              if (grid[ty][tx] === 'dungeonFloor') continue;
              const px = tx * TILE, py = ty * TILE;
              g.fillStyle = '#14111d'; g.fillRect(px, py, TILE, TILE);
              for (let row = 0; row < 3; row++) {
                const by = py + row * 15 + 1, off = (row + tx) % 2 ? 14 : 0;
                for (let bx = px - off + 2; bx < px + TILE; bx += 32) {
                  const x0 = Math.max(px + 1, bx), x1 = Math.min(px + TILE - 1, bx + 28);
                  if (x1 - x0 < 4) continue;
                  const h = hash2(Math.round(bx / 4) + tx * 7, row + ty * 5);
                  g.fillStyle = h % 3 === 0 ? '#252031' : (h % 3 === 1 ? '#1e1a29' : '#2a2438');
                  g.fillRect(x0, by, x1 - x0, 12);
                  g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(x0, by, x1 - x0, 2);
                  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x0, by + 10, x1 - x0, 2);
                }
              }
            }
          }
          g.fillStyle = 'rgba(4,4,10,0.36)'; g.fillRect(0, 0, T(22), T(3) + 16);
          for (let ty = 3; ty < 13; ty++) {
            for (let tx = 3; tx < 19; tx++) {
              if (grid[ty][tx] !== 'dungeonFloor') continue;
              const px = tx * TILE, py = ty * TILE;
              if (ty === 3) { g.fillStyle = 'rgba(6,6,14,0.46)'; g.fillRect(px, py, TILE, 10); g.fillStyle = 'rgba(135,124,155,0.22)'; g.fillRect(px, py + TILE - 3, TILE, 3); }
              if (tx === 3) { g.fillStyle = 'rgba(6,6,14,0.32)'; g.fillRect(px, py, 8, TILE); }
              if (tx === 18) { g.fillStyle = 'rgba(6,6,14,0.32)'; g.fillRect(px + TILE - 8, py, 8, TILE); }
              if (ty === 12) { g.fillStyle = 'rgba(6,6,14,0.24)'; g.fillRect(px, py + TILE - 6, TILE, 6); }
            }
          }
          // central drain grate
          g.fillStyle = '#1b1724'; g.fillRect(T(10.2), T(10.3), 74, 30);
          g.fillStyle = '#0d0b14'; for (let i = 0; i < 5; i++) g.fillRect(T(10.2) + 8 + i * 12, T(10.3) + 6, 6, 18);
          // chained hooks on the back wall
          for (const hx of [T(4.4), T(8.6)]) {
            g.fillStyle = '#2c2838'; g.fillRect(hx, T(3) + 18, 4, 26); g.fillStyle = '#5a5468'; g.fillRect(hx - 1, T(3) + 16, 6, 5);
          }
        },
      },
    });
    // outer wall colliders
    addCollider(area, 0, 0, T(3), area.h);
    addCollider(area, T(19), 0, T(3), area.h);
    addCollider(area, T(3), 0, T(16), T(3));
    addCollider(area, T(3), T(13), T(16), T(2));
    // the cell
    const cx = T(15.2), base = T(7.0);
    area.props.push({ type: 'dungeonCellBack', x: cx, y: base, baseY: 238 });
    area.props.push({ type: 'dungeonCellBars', x: cx, y: base, baseY: 312 });
    addCollider(area, cx - 98, 206, 196, 106);
    // braziers
    [[11.3, 8.3], [18.0, 9.6]].forEach(([bx, by]) => {
      area.props.push({ type: 'campfireBase', x: T(bx), y: T(by) });
      addCollider(area, T(bx) - 22, T(by) - 12, 44, 16);
      area.fires.push({ x: T(bx), y: T(by) - 10, size: 0.62 });
      addLight(area, T(bx), T(by) - 22, 150, '255,168,92', 0.36, 0.12);
    });
    // stone pillars
    [[5.2, 5.4], [5.2, 10.4], [8.0, 5.4], [8.0, 10.4]].forEach(([px, py]) => {
      area.props.push({ type: 'pillar', x: T(px), y: T(py), h: 140 });
      addCollider(area, T(px) - 20, T(py) - 16, 40, 16);
      addLight(area, T(px), T(py) - 74, 84, '150,170,230', 0.14, 0.04);
    });
    area.props.push({ type: 'crates', x: T(4.4), y: T(8.6) });
    addCollider(area, T(4.4) - 26, T(8.6) - 34, 54, 34);
    area.props.push({ type: 'dungeonStairs', x: T(11), y: T(12.62) });
    addLight(area, T(11), T(12.2), 86, '255,206,130', 0.22, 0.04);
    return area;
  }

  // ==========================================================
  // 14.7 PART III–VI AREAS — ASHVALE, FROSTGATE, LAKESHORE, SUNKEN, STORMCOAST
  // ==========================================================
  function buildAshvale() {
    const area = makeArea({
      key: 'ashvale', name: 'Ashvale', cols: 34, rows: 22,
      env: { theme: 'day' },
      ambient: { overlay: 'rgba(92, 42, 24, 0.16)', playerLight: { r: 190, color: '255,214,150', strength: 0.18 } },
      ground: {
        biome: 'autumn', baseType: 'grass',
        layers: [
          { type: 'dirt', rects: [[3, 12, 28, 2], [13, 9, 9, 2], [15, 11, 5, 1], [18, 10, 10, 1]] },
          { type: 'cobble', rects: [[14, 10, 7, 2]] },
          { type: 'water', rects: [[28, 17, 4, 3]] },
        ],
        post: (g, ar, grid) => {
          // autumn wildflowers and scattered ash
          const petals = ['#f2a33c', '#e25b4f', '#f7d560', '#f4b352', '#ffe6a3'];
          [[2.6, 5.8], [8.8, 11.4], [22.0, 10.4], [26.4, 14.4], [31.2, 10.6], [16.2, 15.2], [6.0, 18.6], [12.4, 19.4]].forEach(([fx, fy], i) => {
            const px = T(fx), py = T(fy);
            g.fillStyle = '#6f5a2e'; g.fillRect(px + 2, py + 4, 3, 8);
            g.fillStyle = petals[i % petals.length]; g.fillRect(px, py, 4, 4); g.fillRect(px + 5, py + 1, 4, 4); g.fillRect(px + 2, py - 3, 4, 4);
          });
          pixelBlob(g, T(22.4), T(15.8), 52, 14, 'rgba(28,22,20,0.32)', 4);
          pixelBlob(g, T(3.8), T(15.6), 38, 12, 'rgba(28,22,20,0.3)', 4);
          // little pumpkins near the south cottages
          [[14.8, 16.1], [15.3, 16.25], [21.4, 16.2]].forEach(([px, py]) => {
            const x = T(px), y = T(py);
            pixelBlob(g, x, y, 8, 6, '#e88a35', 4); pixelBlob(g, x - 2, y - 3, 4, 3, '#f6ad56', 4);
            g.fillStyle = '#3f8f4c'; g.fillRect(x, y - 9, 3, 4);
          });
        },
      },
      fires: [{ x: T(23.2), y: T(11.8) - 10, size: 0.62 }],
    });
    addHouse(area, { x: T(4.6), y: T(7.2), w: T(4.2), h: T(3.0), style: 'plaster', roof: 'red', roofH: 50, chimneySide: 'right' });
    addHouse(area, { x: T(11.4), y: T(6.9), w: T(4.6), h: T(3.0), style: 'wood', roof: 'thatch', roofH: 48, chimneySide: 'left' });
    addHouse(area, { x: T(21.6), y: T(6.9), w: T(4.8), h: T(3.0), style: 'plaster', roof: 'brown', roofH: 50, chimneySide: 'right' });
    addHouse(area, { x: T(8.2), y: T(16.2), w: T(4.2), h: T(2.9), style: 'wood', roof: 'slate', roofH: 46, chimneySide: 'left' });
    addHouse(area, { x: T(17.2), y: T(16.5), w: T(4.6), h: T(2.9), style: 'stone', roof: 'moss', roofH: 48, chimneySide: 'right' });
    addHouse(area, { x: T(23.4), y: T(16.4), w: T(4.0), h: T(2.8), style: 'plaster', roof: 'red', roofH: 46, chimneySide: 'left' });
    area.props.push({ type: 'windmill', x: T(30.0), y: T(8.3) });
    addCollider(area, T(30.0) - 30, T(8.3) - 22, 60, 22);
    addLight(area, T(30.0), T(7.2), 90, '255,196,110', 0.22, 0.04);
    area.props.push({ type: 'platform', x: T(17), y: T(11.2), w: 112 });
    addCollider(area, T(17) - 54, T(11.2) - 28, 108, 28);
    addLight(area, T(17), T(10.6), 100, '255,196,104', 0.3, 0.06);
    area.props.push({ type: 'well', x: T(12.1), y: T(11.3) });
    addCollider(area, T(12.1) - 24, T(11.3) - 30, 48, 30);
    area.props.push({ type: 'stall', x: T(20.9), y: T(11.6), w: 112, color: '#c64c3e', produce: ['#e88a35', '#d94f3d', '#f2c14e'] });
    addCollider(area, T(20.9) - 54, T(11.6) - 48, 108, 46);
    area.props.push({ type: 'crates', x: T(24.4), y: T(14.7) });
    addCollider(area, T(24.4) - 26, T(14.7) - 34, 54, 34);
    area.props.push({ type: 'signpost', x: T(9.2), y: T(12.8) });
    addCollider(area, T(9.2) - 6, T(12.8) - 8, 14, 8);
    area.props.push({ type: 'campfireBase', x: T(23.2), y: T(11.8) });
    addCollider(area, T(23.2) - 22, T(11.8) - 12, 44, 16);
    addLight(area, T(23.2), T(11.8) - 20, 130, '255,170,90', 0.36, 0.12);
    addBannerPole(area, T(14.6), T(13.02), 126, '#2d5f98', '#ffd66b');
    addBannerPole(area, T(19.6), T(13.02), 126, '#2d5f98', '#ffd66b');
    [9.4, 14.2, 25.4, 29.4].forEach((lx) => addLamp(area, T(lx), T(12.55)));
    area.props.push({ type: 'scorch', x: T(3.8), y: T(15.6), w: 46, h: 14, smoke: true });
    area.props.push({ type: 'scorch', x: T(22.4), y: T(15.8), w: 52, h: 16, smoke: true });
    area.props.push({ type: 'scorch', x: T(30.8), y: T(12.0), w: 38, h: 12, smoke: false });
    const trees = [
      [1.6, 2.4, 'autumn', 1.05], [5.8, 2.2, 'oak', 1.1], [9.6, 2.6, 'blossom', 0.95], [14.2, 2.2, 'autumn', 1.1], [18.8, 2.6, 'oak2', 1.0], [23.2, 2.2, 'autumn', 1.05], [26.4, 2.8, 'oak', 0.95], [32.2, 2.6, 'autumn', 1.0],
      [1.3, 5.8, 'oak', 1.05], [1.4, 9.0, 'autumn', 1.0], [1.2, 12.4, 'oak2', 1.0], [1.5, 18.6, 'autumn', 1.05],
      [32.4, 5.4, 'oak2', 1.0], [32.6, 12.8, 'autumn', 0.95], [32.4, 15.4, 'oak', 0.95], [32.6, 19.4, 'autumn', 1.0],
      [2.2, 20.4, 'oak', 1.0], [5.6, 20.6, 'autumn', 0.95], [9.4, 20.2, 'oak2', 1.05], [13.6, 20.4, 'blossom', 0.9], [19.0, 20.3, 'oak', 1.0], [22.6, 20.5, 'autumn', 1.05], [26.2, 20.2, 'oak2', 0.95],
      [2.4, 15.2, 'oak', 0.9], [6.2, 15.6, 'autumn', 0.9], [26.8, 15.4, 'oak2', 0.9], [31.4, 10.2, 'blossom', 0.85],
    ];
    trees.forEach(([tx, ty, v, s]) => addTree(area, T(tx), T(ty), v, s));
    addRock(area, T(2.4), T(6.6), 1.0, true);
    addRock(area, T(3.2), T(19.4), 0.85, true);
    addRock(area, T(27.6), T(5.4), 0.9, false);
    return area;
  }

  function buildFrostgate() {
    const area = makeArea({
      key: 'frostgate', name: 'Frostgate', cols: 32, rows: 21,
      env: { theme: 'dusk' },
      ambient: { overlay: 'rgba(22, 38, 76, 0.4)', playerLight: { r: 195, color: '255,215,165', strength: 0.24 } },
      ground: {
        biome: 'mountain', baseType: 'grass',
        layers: [
          { type: 'dirt', rects: [[3, 12, 25, 2], [13, 9, 8, 3], [23, 10, 2, 2]] },
          { type: 'cobble', rects: [[14, 10, 6, 2], [24, 12, 3, 2]] },
          { type: 'water', rects: [[1, 17, 4, 3]] },
        ],
        post: (g, ar, grid) => {
          for (let ty = 0; ty < ar.rows; ty++) {
            for (let tx = 0; tx < ar.cols; tx++) {
              if (grid[ty][tx] !== 'grass') continue;
              const h = hash2(tx + 31, ty + 17);
              if (h % 5 === 0) {
                const px = tx * TILE + 8 + (h % 5) * 4, py = ty * TILE + 10 + ((h >> 3) % 5) * 4;
                pixelBlob(g, px, py, 12, 5, 'rgba(232,242,250,0.55)', 4);
                pixelBlob(g, px - 2, py - 2, 6, 3, 'rgba(255,255,255,0.75)', 4);
              }
            }
          }
          g.fillStyle = 'rgba(210,235,248,0.5)';
          for (const [fx, fy] of [[12.2, 14.6], [15.6, 15.0], [20.4, 14.6], [27.2, 14.8], [6.2, 10.2]]) {
            const px = Math.round(T(fx) / 4) * 4, py = Math.round(T(fy) / 4) * 4;
            g.fillRect(px - 12, py, 24, 3); g.fillRect(px - 5, py - 4, 10, 3);
          }
        },
      },
      fires: [{ x: T(12.4), y: T(11.4) - 8, size: 0.58 }, { x: T(21.8), y: T(11.4) - 8, size: 0.58 }],
    });
    addHouse(area, { x: T(10.4), y: T(6.8), w: T(4.6), h: T(3.0), style: 'stone', roof: 'blue', roofH: 50, chimneySide: 'left' });
    addHouse(area, { x: T(20.2), y: T(6.4), w: T(5.6), h: T(3.4), style: 'stone', roof: 'plum', roofH: 56, chimneySide: 'right' });
    addHouse(area, { x: T(7.0), y: T(15.6), w: T(4.2), h: T(2.9), style: 'wood', roof: 'slate', roofH: 46, chimneySide: 'right' });
    addHouse(area, { x: T(16.4), y: T(15.7), w: T(4.4), h: T(2.9), style: 'stone', roof: 'blue', roofH: 48, chimneySide: 'left' });
    addHouse(area, { x: T(23.8), y: T(15.5), w: T(4.0), h: T(2.8), style: 'wood', roof: 'brown', roofH: 46, chimneySide: 'right' });
    area.props.push({ type: 'watchtower', x: T(28.0), y: T(9.0) });
    addCollider(area, T(28.0) - 34, T(9.0) - 26, 68, 26);
    addLight(area, T(28.0), T(9.0) - 112, 100, '255,190,96', 0.3, 0.05);
    area.props.push({ type: 'well', x: T(13.4), y: T(10.8) });
    addCollider(area, T(13.4) - 24, T(10.8) - 30, 48, 30);
    area.props.push({ type: 'bannerPole', x: T(23.6), y: T(11.1), h: 124, color: '#8c3b54', color2: '#ffd66b' });
    addCollider(area, T(23.6) - 5, T(11.1) - 8, 10, 8);
    addBannerPole(area, T(12.2), T(13.02), 126, '#2d5f98', '#ffd66b');
    addBannerPole(area, T(20.6), T(13.02), 126, '#2d5f98', '#ffd66b');
    area.props.push({ type: 'signpost', x: T(5.4), y: T(12.6) });
    addCollider(area, T(5.4) - 6, T(12.6) - 8, 14, 8);
    area.props.push({ type: 'crates', x: T(10.8), y: T(14.2) });
    addCollider(area, T(10.8) - 26, T(14.2) - 34, 54, 34);
    area.props.push({ type: 'campfireBase', x: T(12.4), y: T(11.4) });
    addCollider(area, T(12.4) - 22, T(11.4) - 12, 44, 16);
    addLight(area, T(12.4), T(11.4) - 22, 140, '255,170,90', 0.34, 0.12);
    area.props.push({ type: 'campfireBase', x: T(21.8), y: T(11.4) });
    addCollider(area, T(21.8) - 22, T(11.4) - 12, 44, 16);
    addLight(area, T(21.8), T(11.4) - 22, 140, '255,170,90', 0.34, 0.12);
    [8.2, 17.2, 26.2].forEach((lx) => addLamp(area, T(lx), T(12.12)));
    const trees = [
      [2.0, 2.2, 'snowpine', 1.05], [5.2, 2.6, 'pine', 1.05], [8.2, 2.1, 'snowpine', 1.0], [14.6, 2.4, 'pine', 1.0], [17.8, 2.1, 'snowpine', 1.05], [26.4, 2.4, 'pine', 1.0], [29.6, 2.2, 'snowpine', 1.05],
      [1.3, 6.2, 'snowpine', 1.05], [1.4, 9.4, 'pine', 1.0], [1.2, 12.8, 'snowpine', 1.0], [1.4, 15.8, 'pine', 0.95],
      [30.4, 4.4, 'snowpine', 1.0], [30.6, 7.2, 'pine', 0.95], [30.4, 13.8, 'snowpine', 1.0], [30.6, 17.6, 'pine', 0.95],
      [3.2, 20.0, 'snowpine', 0.95], [6.8, 20.2, 'pine', 1.0], [10.6, 20.0, 'snowpine', 1.05], [14.2, 20.2, 'pine', 0.95], [21.2, 20.0, 'snowpine', 1.0], [25.0, 20.2, 'pine', 0.95], [28.4, 20.0, 'snowpine', 1.05],
      [5.4, 6.8, 'snowpine', 0.9], [17.2, 5.8, 'pine', 0.95], [27.0, 14.6, 'snowpine', 0.9], [5.2, 17.2, 'pine', 0.9], [13.2, 17.4, 'snowpine', 0.9], [22.2, 17.2, 'pine', 0.9],
    ];
    trees.forEach(([tx, ty, v, s]) => addTree(area, T(tx), T(ty), v, s));
    addRock(area, T(2.8), T(5.2), 1.2, true);
    addRock(area, T(28.8), T(4.8), 1.3, true);
    addRock(area, T(4.8), T(14.6), 0.9, true);
    addRock(area, T(27.0), T(15.2), 1.0, true);
    addRock(area, T(17.4), T(19.6), 0.8, false);
    return area;
  }

  function buildLakeshore() {
    const area = makeArea({
      key: 'lakeshore', name: 'Mirrormere', cols: 34, rows: 22,
      env: { theme: 'day' }, autoBlock: ['water'],
      ambient: { overlay: 'rgba(20, 72, 92, 0.13)', playerLight: { r: 190, color: '255,236,190', strength: 0.18 } },
      ground: {
        biome: 'lake', baseType: 'grass',
        layers: [
          { type: 'dirt', rects: [[3, 12, 22, 2], [9, 14, 2, 5], [18, 8, 2, 4], [24, 0, 1, 11], [24, 13, 1, 9]] },
          { type: 'cobble', rects: [[12, 10, 7, 4]] },
          { type: 'water', rects: [[25, 0, 9, 22], [20, 19, 5, 3]] },
          { type: 'wood', rects: [[24, 11, 6, 2]] },
        ],
        post: (g) => {
          // dock posts and painted wave tiles
          for (let px = T(24) + 14; px < T(30); px += 44) {
            g.fillStyle = '#5a3d24'; g.fillRect(px - 3, T(11) - 8, 6, 16); g.fillRect(px - 3, T(13) - 8, 6, 16);
            g.fillStyle = '#9a6d44'; g.fillRect(px - 3, T(11) - 8, 3, 12); g.fillRect(px - 3, T(13) - 8, 3, 12);
          }
          g.fillStyle = '#6b4528'; g.fillRect(T(24), T(11) - 3, 6 * TILE, 4); g.fillRect(T(24), T(13) - 1, 6 * TILE, 4);
          g.fillStyle = '#b17f4e'; g.fillRect(T(24), T(11) - 3, 6 * TILE, 2); g.fillRect(T(24), T(13) - 1, 6 * TILE, 2);
          const cx = T(15.5), cy = T(11.4);
          for (let i = 0; i < 20; i++) {
            const a = (i / 20) * TAU;
            const px = Math.round((cx + Math.cos(a) * 66) / 4) * 4, py = Math.round((cy + Math.sin(a) * 44) / 4) * 4;
            g.fillStyle = i % 2 ? '#4fb7c8' : '#f2e0b0'; g.fillRect(px - 2, py - 2, 4, 4);
          }
          const petals = ['#8fe3e0', '#ffe07a', '#ffb3c7', '#ffffff'];
          [[3.4, 14.8], [8.0, 17.8], [14.8, 18.6], [21.4, 9.2], [22.8, 16.2], [17.6, 14.2]].forEach(([fx, fy], i) => {
            const px = T(fx), py = T(fy);
            g.fillStyle = '#2f6d5a'; g.fillRect(px + 2, py + 4, 3, 8);
            g.fillStyle = petals[i % petals.length]; g.fillRect(px, py, 4, 4); g.fillRect(px + 5, py + 1, 4, 4); g.fillRect(px + 2, py - 3, 4, 4);
          });
        },
      },
    });
    addHouse(area, { x: T(5.2), y: T(6.8), w: T(4.2), h: T(2.9), style: 'plaster', roof: 'blue', roofH: 48, chimneySide: 'left' });
    addHouse(area, { x: T(11.4), y: T(6.6), w: T(4.6), h: T(3.0), style: 'wood', roof: 'thatch', roofH: 48, chimneySide: 'right' });
    addHouse(area, { x: T(18.0), y: T(6.8), w: T(4.0), h: T(2.8), style: 'plaster', roof: 'plum', roofH: 46, chimneySide: 'right' });
    addHouse(area, { x: T(5.0), y: T(16.0), w: T(4.2), h: T(2.8), style: 'wood', roof: 'red', roofH: 46, chimneySide: 'left' });
    addHouse(area, { x: T(12.2), y: T(16.2), w: T(4.4), h: T(2.8), style: 'plaster', roof: 'blue', roofH: 48, chimneySide: 'right' });
    addHouse(area, { x: T(19.4), y: T(15.8), w: T(4.0), h: T(2.8), style: 'stone', roof: 'moss', roofH: 46, chimneySide: 'left' });
    area.props.push({ type: 'tideShrine', x: T(22.8), y: T(9.4) });
    addCollider(area, T(22.8) - 36, T(9.4) - 24, 72, 24);
    addLight(area, T(22.8), T(8.4), 130, '110,225,235', 0.34, 0.06);
    area.props.push({ type: 'boat', x: T(27.2), y: T(16.4), color: '#d9584a' });
    area.props.push({ type: 'boat', x: T(31.4), y: T(6.4), color: '#2f7f96' });
    area.props.push({ type: 'dungeonStairs', x: T(29.2), y: T(12.35) });
    addLight(area, T(29.2), T(11.6), 100, '120,235,240', 0.32, 0.06);
    area.props.push({ type: 'stall', x: T(14.4), y: T(11.6), w: 108, color: '#2f8b9a', produce: ['#ffb36b', '#8fe3e0', '#ffe07a'] });
    addCollider(area, T(14.4) - 52, T(11.6) - 46, 104, 44);
    area.props.push({ type: 'crates', x: T(16.0), y: T(14.8) });
    addCollider(area, T(16.0) - 26, T(14.8) - 34, 54, 34);
    area.props.push({ type: 'crates', x: T(10.4), y: T(14.6) });
    addCollider(area, T(10.4) - 26, T(14.6) - 34, 54, 34);
    area.props.push({ type: 'well', x: T(9.6), y: T(11.4) });
    addCollider(area, T(9.6) - 24, T(11.4) - 30, 48, 30);
    addBannerPole(area, T(12.6), T(13.3), 120, '#2d7f98', '#ffd66b');
    addBannerPole(area, T(20.2), T(13.3), 120, '#2d7f98', '#ffd66b');
    [8.2, 13.8, 19.4, 22.6].forEach((lx) => addLamp(area, T(lx), T(12.6)));
    const trees = [
      [1.6, 2.4, 'blossom', 1.0], [4.0, 2.2, 'oak', 1.0], [8.4, 2.6, 'oak2', 1.05], [15.6, 2.2, 'blossom', 0.95], [20.6, 2.6, 'oak', 1.0], [23.2, 2.4, 'autumn', 0.9],
      [1.3, 5.6, 'oak2', 1.05], [1.4, 9.0, 'oak', 1.0], [1.2, 12.8, 'blossom', 1.0], [1.5, 16.4, 'oak2', 1.0], [1.4, 19.8, 'oak', 1.05],
      [2.6, 20.6, 'blossom', 0.95], [6.2, 20.4, 'oak', 1.0], [9.8, 20.2, 'oak2', 1.0], [14.6, 20.4, 'blossom', 0.9], [18.4, 20.2, 'oak', 1.0],
      [2.6, 8.2, 'oak', 0.9], [8.2, 10.2, 'oak2', 0.9], [10.6, 15.2, 'blossom', 0.9], [18.4, 14.4, 'oak', 0.9], [22.8, 14.4, 'oak2', 0.9], [22.8, 18.8, 'oak', 0.9],
    ];
    trees.forEach(([tx, ty, v, s]) => addTree(area, T(tx), T(ty), v, s));
    addRock(area, T(3.0), T(10.8), 1.0, true);
    addRock(area, T(23.0), T(5.2), 1.0, true);
    addRock(area, T(3.4), T(20.2), 0.85, true);
    return area;
  }

  function buildSunken() {
    const area = makeArea({
      key: 'sunken', name: 'The Sunken Sanctum', cols: 30, rows: 20,
      env: { theme: 'cave' }, autoBlock: ['water'],
      ambient: { overlay: 'rgba(4, 30, 66, 0.48)', playerLight: { r: 230, color: '170,245,245', strength: 0.38 } },
      ground: {
        biome: 'deep', baseType: 'water',
        layers: [{
          type: 'sunkenFloor',
          rects: [
            [11, 13, 8, 4], [11, 8, 8, 5], [13, 5, 4, 3],
            [8, 9, 3, 2], [2, 6, 6, 6], [19, 9, 4, 2], [23, 6, 5, 6],
            [8, 14, 3, 2], [3, 12, 5, 6],
          ],
        }],
        post: (g, ar, grid) => {
          // glowing floor mosaic in the central hall
          const cx = T(15), cy = T(10.5);
          for (let i = 0; i < 32; i++) {
            const a = (i / 32) * TAU, r = 74;
            const px = Math.round((cx + Math.cos(a) * r) / 4) * 4, py = Math.round((cy + Math.sin(a) * r * 0.66) / 4) * 4;
            g.fillStyle = i % 4 === 0 ? '#ffe6a3' : (i % 4 === 1 ? '#4fc3c9' : (i % 4 === 2 ? '#ffb36b' : '#2f8f9f'));
            g.fillRect(px - 3, py - 3, 6, 6);
          }
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * TAU, r = 44;
            const px = Math.round((cx + Math.cos(a) * r) / 4) * 4, py = Math.round((cy + Math.sin(a) * r * 0.66) / 4) * 4;
            g.fillStyle = '#c8fffb'; g.fillRect(px - 2, py - 2, 4, 4);
          }
          // faint sunken runes near each shrine
          [[4.4, 8.6], [25.6, 8.6], [5.2, 14.8]].forEach(([rx, ry], i) => {
            const px = Math.round(T(rx) / 4) * 4, py = Math.round(T(ry) / 4) * 4;
            g.fillStyle = ['#c8fffb', '#ffc2a8', '#ffe6a3'][i];
            g.fillRect(px - 8, py, 16, 4); g.fillRect(px - 2, py - 8, 4, 20); g.fillRect(px - 10, py + 6, 20, 3);
          });
        },
      },
      fires: [
        { x: T(12.0), y: T(10.2) - 8, size: 0.56 }, { x: T(18.0), y: T(10.2) - 8, size: 0.56 },
        { x: T(11.6), y: T(14.0) - 8, size: 0.52 }, { x: T(18.4), y: T(14.0) - 8, size: 0.52 },
      ],
    });
    // crown dais
    area.props.push({ type: 'crownDais', x: T(15), y: T(6.4) });
    addCollider(area, T(15) - 46, T(6.4) - 22, 92, 22);
    addLight(area, T(15), T(5.8), 230, '120,235,240', 0.36, 0.06);
    addLight(area, T(15), T(6.2), 160, '255,220,150', 0.28, 0.05);
    // pillars
    [[12.0, 8.6], [18.0, 8.6], [12.0, 12.2], [18.0, 12.2], [2.8, 10.6], [26.8, 10.6], [3.6, 16.8]].forEach(([px, py]) => {
      area.props.push({ type: 'pillar', x: T(px), y: T(py), h: 138 });
      addCollider(area, T(px) - 20, T(py) - 16, 40, 16);
      addLight(area, T(px), T(py) - 74, 86, '130,230,235', 0.16, 0.04);
    });
    // braziers
    [[12.0, 10.2], [18.0, 10.2], [11.6, 14.0], [18.4, 14.0]].forEach(([bx, by]) => {
      area.props.push({ type: 'campfireBase', x: T(bx), y: T(by) });
      addCollider(area, T(bx) - 22, T(by) - 12, 44, 16);
      addLight(area, T(bx), T(by) - 24, 150, '255,180,100', 0.34, 0.12);
    });
    // coral gardens
    const corals = [
      [1.6, 6.6, '#ff8fa3', 1.0], [2.2, 12.0, '#ffb36b', 0.9], [8.4, 6.8, '#c7a6ff', 0.8], [12.6, 4.6, '#8ff2ee', 0.8],
      [19.8, 4.8, '#ff8fa3', 0.9], [28.2, 12.4, '#ffb36b', 1.0], [20.8, 16.6, '#8ff2ee', 0.9], [9.4, 17.6, '#ff8fa3', 0.95],
      [24.4, 17.2, '#c7a6ff', 0.9], [15.4, 18.8, '#8ff2ee', 0.85], [27.8, 16.8, '#ffb36b', 0.8], [1.4, 16.2, '#8ff2ee', 0.9],
    ];
    corals.forEach(([cx, cy, color, size]) => area.props.push({ type: 'coral', x: T(cx), y: T(cy), color, size }));
    area.props.push({ type: 'dungeonStairs', x: T(15), y: T(16.45) });
    addLight(area, T(15), T(16.0), 96, '255,210,140', 0.24, 0.04);
    return area;
  }

  function buildStormcoast() {
    const area = makeArea({
      key: 'stormcoast', name: 'Stormcoast', cols: 34, rows: 22,
      env: { theme: 'dusk' }, autoBlock: ['water'],
      ambient: { overlay: 'rgba(12, 24, 54, 0.5)', playerLight: { r: 200, color: '255,220,170', strength: 0.28 } },
      ground: {
        biome: 'storm', baseType: 'grass',
        layers: [
          { type: 'dirt', rects: [[4, 12, 19, 2], [10, 11, 12, 3], [20, 11, 4, 2], [6, 5, 2, 7], [15, 4, 2, 7], [22, 13, 3, 2], [24, 14, 2, 4]] },
          { type: 'cobble', rects: [[10, 11, 12, 3]] },
          { type: 'water', rects: [[22, 0, 12, 8], [26, 8, 8, 14]] },
          { type: 'wood', rects: [[22, 11, 4, 2], [24, 10, 8, 2]] },
        ],
        post: (g) => {
          // puddles and wet reflections
          [[3.6, 10.4], [9.2, 14.6], [14.2, 13.4], [19.2, 9.2], [5.2, 14.8], [12.6, 17.2], [17.8, 16.0], [23.2, 18.6]].forEach(([px, py]) => {
            pixelBlob(g, T(px), T(py), 28, 7, 'rgba(120,170,205,0.28)', 4);
            g.fillStyle = 'rgba(210,235,250,0.38)'; g.fillRect(Math.round(T(px) / 4) * 4 - 8, Math.round(T(py) / 4) * 4 - 2, 16, 3);
          });
          // dock posts
          for (let px = T(22) + 12; px < T(32); px += 44) {
            g.fillStyle = '#4a3526'; g.fillRect(px - 3, T(10) - 8, 6, 14); g.fillRect(px - 3, T(12) - 10, 6, 14);
            g.fillStyle = '#8a6848'; g.fillRect(px - 3, T(10) - 8, 3, 10); g.fillRect(px - 3, T(12) - 10, 3, 10);
          }
          // white foam near the shore
          g.fillStyle = 'rgba(225,242,250,0.55)';
          for (let i = 0; i < 16; i++) {
            const fx = T(22) + (i % 4) * 8 - 6, fy = T(8) + i * 9;
            g.fillRect(Math.round(fx / 4) * 4, Math.round(fy / 4) * 4, 12 + (i % 3) * 4, 4);
          }
        },
      },
      fires: [],
    });
    // beacons
    area.props.push({ type: 'stormBeacon', key: 'p5_beacon_1', x: T(6.0), y: T(4.8), phase: 0.4 });
    addCollider(area, T(6.0) - 20, T(4.8) - 14, 40, 14);
    area.props.push({ type: 'stormBeacon', key: 'p5_beacon_2', x: T(16.0), y: T(4.0), phase: 2.1 });
    addCollider(area, T(16.0) - 20, T(4.0) - 14, 40, 14);
    area.props.push({ type: 'stormBeacon', key: 'p5_beacon_3', x: T(24.6), y: T(17.0), phase: 4.2 });
    addCollider(area, T(24.6) - 20, T(17.0) - 14, 40, 14);
    // harbor ships & wreck
    area.props.push({ type: 'ship', x: T(29.6), y: T(5.2), phase: 0.3 });
    area.props.push({ type: 'ship', x: T(31.2), y: T(16.2), phase: 2.4, wreck: true });
    area.props.push({ type: 'boat', x: T(29.4), y: T(9.2), color: '#b34a3c' });
    area.props.push({ type: 'crates', x: T(12.2), y: T(11.4) });
    addCollider(area, T(12.2) - 26, T(11.4) - 34, 54, 34);
    area.props.push({ type: 'crates', x: T(19.8), y: T(13.5) });
    addCollider(area, T(19.8) - 26, T(13.5) - 34, 54, 34);
    area.props.push({ type: 'signpost', x: T(5.2), y: T(12.6) });
    addCollider(area, T(5.2) - 6, T(12.6) - 8, 14, 8);
    addBannerPole(area, T(8.4), T(13.02), 122, '#2d5f98', '#ffd66b');
    addBannerPole(area, T(17.8), T(13.02), 122, '#2d5f98', '#ffd66b');
    [10.6, 15.8, 20.8].forEach((lx) => addLamp(area, T(lx), T(12.1)));
    addLight(area, T(29.6), T(5.2) - 40, 150, '255,180,100', 0.22, 0.08);
    const trees = [
      [2.0, 1.8, 'snowpine', 1.05], [4.2, 2.2, 'pine', 1.0], [9.0, 2.0, 'snowpine', 1.0], [11.4, 2.4, 'pine', 1.05], [13.6, 1.8, 'snowpine', 0.95], [18.8, 2.0, 'pine', 1.0], [20.6, 2.8, 'snowpine', 0.95],
      [1.3, 6.2, 'pine', 1.05], [1.4, 9.4, 'snowpine', 1.0], [1.2, 12.6, 'pine', 1.0], [1.4, 15.6, 'snowpine', 0.95], [1.2, 18.8, 'pine', 1.0], [1.4, 20.8, 'snowpine', 0.95],
      [2.8, 19.4, 'pine', 0.95], [5.2, 16.2, 'snowpine', 0.95], [8.2, 17.4, 'pine', 0.95], [11.6, 16.4, 'snowpine', 0.95], [15.2, 18.4, 'pine', 0.95], [18.6, 17.2, 'snowpine', 0.95], [20.4, 19.6, 'pine', 0.95],
      [4.2, 20.4, 'snowpine', 1.0], [7.8, 20.6, 'pine', 0.95], [12.2, 20.4, 'snowpine', 1.0], [21.4, 20.6, 'pine', 0.95],
      [2.4, 14.6, 'pine', 0.9], [14.4, 6.2, 'snowpine', 0.9], [10.2, 6.8, 'pine', 0.9], [3.8, 8.2, 'snowpine', 0.9], [19.4, 8.8, 'pine', 0.9], [12.8, 8.6, 'snowpine', 0.9],
      [22.6, 15.2, 'pine', 0.9], [22.4, 18.8, 'snowpine', 0.9], [25.4, 20.0, 'pine', 0.85],
    ];
    trees.forEach(([tx, ty, v, s]) => addTree(area, T(tx), T(ty), v, s));
    addRock(area, T(2.6), T(4.6), 1.0, true);
    addRock(area, T(20.4), T(4.6), 1.2, true);
    addRock(area, T(3.4), T(19.6), 0.9, true);
    addRock(area, T(20.8), T(15.8), 0.9, true);
    return area;
  }

  // ==========================================================
  // 15. AREA CACHE & ACTIVE AREA SELECTION
  // ==========================================================
  const AREA_BUILDERS = {
    brindlewood: () => buildBrindlewood(false),
    brindlewood_night: () => buildBrindlewood(true),
    newdawn_camp: () => buildNewDawn('camp'),
    newdawn_village: () => buildNewDawn('village'),
    newdawn_build: () => buildNewDawn('build'),
    newdawn_war: () => buildNewDawn('war'),
    newdawn_damaged: () => buildNewDawn('damaged'),
    newdawn_dawnspire: () => buildNewDawn('dawnspire'),
    newdawn_coronation: () => buildNewDawn('coronation'),
    mountain: () => buildMountain(),
    lostforge: () => buildLostForge(),
    blackspire: () => buildBlackspire(),
    dungeon: () => buildDungeon(),
    ashvale: () => buildAshvale(),
    frostgate: () => buildFrostgate(),
    lakeshore: () => buildLakeshore(),
    sunken: () => buildSunken(),
    stormcoast: () => buildStormcoast(),
  };

  const DAWNLIGHT_COUNTS = { ashvale: 25, frostgate: 25, lakeshore: 20, sunken: 30, stormcoast: 50, newdawn_coronation: 50 };
  const DAWNLIGHT_SPAWNS = { ashvale: [T(6.8), T(13.0)], frostgate: [T(6.2), T(12.8)], lakeshore: [T(6.8), T(13.0)], sunken: [T(15), T(15.2)], stormcoast: [T(6.6), T(13.0)], newdawn_coronation: [T(17), T(13.55)] };
  const BLOCKED_GROUND = new Set(['water', 'chasm']);

  function addAutoBlockColliders(area) {
    if (!area.autoBlock || !area.grid) return;
    const blocked = new Set(area.autoBlock);
    for (let ty = 0; ty < area.rows; ty++) {
      let start = -1;
      for (let tx = 0; tx <= area.cols; tx++) {
        const isBlocked = tx < area.cols && blocked.has(area.grid[ty][tx]);
        if (isBlocked && start < 0) start = tx;
        if (!isBlocked && start >= 0) {
          addCollider(area, start * TILE, ty * TILE, (tx - start) * TILE, TILE);
          start = -1;
        }
      }
    }
  }

  function generateDawnlights(area) {
    const count = DAWNLIGHT_COUNTS[area.key];
    if (!count) { area.dawnlights = []; return; }
    const r = rng((hash2(area.key.length * 97 + 13, area.cols * 31 + area.rows) % 1000003) + 1337);
    const placed = [];
    let attempts = 0;
    while (placed.length < count && attempts < 80000) {
      attempts++;
      const tx = 2 + Math.floor(r() * Math.max(1, area.cols - 4));
      const ty = 2 + Math.floor(r() * Math.max(1, area.rows - 4));
      if (area.grid && BLOCKED_GROUND.has(area.grid[ty][tx])) continue;
      if (area.grid && area.key === 'sunken' && area.grid[ty][tx] !== 'sunkenFloor') continue;
      const x = tx * TILE + TILE / 2 + (Math.floor(r() * 5) - 2) * 4;
      const y = ty * TILE + TILE / 2 + (Math.floor(r() * 3) - 1) * 4;
      if (x < 70 || y < 78 || x > area.w - 70 || y > area.h - 58) continue;
      const sp = DAWNLIGHT_SPAWNS[area.key];
      if (sp && dist(x, y, sp[0], sp[1]) < 68) continue;
      let blocked = false;
      for (const c of area.colliders) {
        if (x + 16 > c.x && x - 16 < c.x + c.w && y + 14 > c.y && y - 14 < c.y + c.h) { blocked = true; break; }
      }
      if (blocked) continue;
      if (placed.some((p) => dist(x, y, p.x, p.y) < 46)) continue;
      placed.push({ key: `dl_${area.key}_${placed.length}`, x, y });
    }
    area.dawnlights = placed;
  }

  function getArea(key) {
    if (!areaCache[key]) {
      const area = AREA_BUILDERS[key]();
      buildGround(area);
      addAutoBlockColliders(area);
      generateDawnlights(area);
      areaCache[key] = area;
    }
    return areaCache[key];
  }

  function currentAreaKey() {
    if (state.areaId === 'brindlewood') return state.chapter >= 2 ? 'brindlewood_night' : 'brindlewood';
    if (state.areaId === 'newdawn') {
      if (state.flags.castleBuilt) return state.flags.part6Started ? 'newdawn_coronation' : 'newdawn_dawnspire';
      if (state.flags.battleWon) return 'newdawn_damaged';
      if (state.chapter <= 3 && !state.flags.campTalked) return 'newdawn_camp';
      if (state.chapter === 4) return 'newdawn_village';
      if (state.chapter === 5) return 'newdawn_build';
      if (state.chapter === 6) return 'newdawn_war';
      return 'newdawn_damaged';
    }
    return state.areaId;
  }

  // ==========================================================
  // 16. NPCS, RESOURCES, BLUEPRINTS & OBJECTIVES
  // ==========================================================
  const CAMP_RESOURCES = [
    { key: 'camp_wood_1', kind: 'wood', x: T(10.9), y: T(10.6) },
    { key: 'camp_wood_2', kind: 'wood', x: T(22.2), y: T(10.3) },
    { key: 'camp_wood_3', kind: 'wood', x: T(21.9), y: T(15.7) },
    { key: 'camp_stone_1', kind: 'stone', x: T(23.45), y: T(13.15) },
    { key: 'camp_stone_2', kind: 'stone', x: T(11.2), y: T(15.9) },
    { key: 'camp_stone_3', kind: 'stone', x: T(19.4), y: T(16.0) },
  ];
  const BLUEPRINTS = [
    { key: 'bp_1', x: T(7.4), y: T(11.2) },
    { key: 'bp_2', x: T(20.6), y: T(10.4) },
    { key: 'bp_3', x: T(19.4), y: T(16.1) },
  ];
  const FRIEND_IDS = ['mira', 'rowan', 'doran', 'elin', 'aldric'];
  const FRIEND_NAMES = { mira: 'Mira', rowan: 'Rowan', doran: 'Doran', elin: 'Elin', aldric: 'Aldric', bram: 'Bram', guard: 'the young guard', messenger: 'the messenger' };

  function countPicked(prefix) {
    return Object.keys(state.flags.picked).filter((k) => k.indexOf(prefix) === 0 && state.flags.picked[k]).length;
  }
  function campWood() { return Math.min(3, countPicked('camp_wood')); }
  function campStone() { return Math.min(2, countPicked('camp_stone')); }
  function blueprints() { return Math.min(3, countPicked('bp_')); }
  function friendCount() { return FRIEND_IDS.filter((id) => state.flags.friends[id]).length; }
  const RECRUIT_IDS = ['garrick', 'tessa', 'nia', 'oren'];
  const RECRUIT_INFO = {
    garrick: { name: 'Garrick', gain: '200 former imperial soldiers' },
    tessa: { name: 'Tessa', gain: 'northern villagers & healers' },
    nia: { name: 'Nia', gain: 'hunters & archers' },
    oren: { name: 'Oren', gain: 'smiths of the free' },
  };
  function recruitCount() { return RECRUIT_IDS.filter((id) => state.flags.recruits && state.flags.recruits[id]).length; }

  const ASHVALE_BANNERS = [
    { key: 'p3_banner_ash_1', x: T(4.6), y: T(10.8), variant: 'banner', color: '#e25b4f', label: 'Take the Ashvale Banner' },
    { key: 'p3_banner_ash_2', x: T(28.4), y: T(12.2), variant: 'banner', color: '#f2c14e', label: 'Take the Ashvale Banner' },
    { key: 'p3_banner_ash_3', x: T(15.8), y: T(17.6), variant: 'banner', color: '#7bd67a', label: 'Take the Ashvale Banner' },
  ];
  const FROSTGATE_ORDERS = [
    { key: 'p3_order_1', x: T(23.8), y: T(12.5), variant: 'scroll', color: '#e25b4f', label: 'Take the sealed order' },
    { key: 'p3_order_2', x: T(12.0), y: T(13.9), variant: 'scroll', color: '#e25b4f', label: 'Take the sealed order' },
    { key: 'p3_order_3', x: T(4.6), y: T(9.8), variant: 'scroll', color: '#e25b4f', label: 'Take the sealed order' },
  ];
  const LAKESHORE_CHARMS = [
    { key: 'p4_charm_pearl', x: T(6.0), y: T(14.6), variant: 'charm', color: '#d9fffb', label: 'Take the Pearl Charm' },
    { key: 'p4_charm_coral', x: T(17.4), y: T(14.6), variant: 'charm', color: '#ff9dbb', label: 'Take the Coral Charm' },
    { key: 'p4_charm_star', x: T(27.4), y: T(12.1), variant: 'charm', color: '#ffe07a', label: 'Take the Star Charm' },
  ];
  const SUNKEN_SIGILS = [
    { key: 'p4_sigil_pearl', x: T(4.2), y: T(8.2), variant: 'sigil', color: '#bff8f4', label: 'Take the Pearl Sigil' },
    { key: 'p4_sigil_coral', x: T(25.6), y: T(8.2), variant: 'sigil', color: '#ff9dbb', label: 'Take the Coral Sigil' },
    { key: 'p4_sigil_star', x: T(5.2), y: T(14.6), variant: 'sigil', color: '#ffe07a', label: 'Take the Star Sigil' },
  ];
  const STORM_BEACONS = [
    { key: 'p5_beacon_1', x: T(6.0), y: T(4.8), label: 'Light the Storm Beacon' },
    { key: 'p5_beacon_2', x: T(16.0), y: T(4.0), label: 'Light the Storm Beacon' },
    { key: 'p5_beacon_3', x: T(24.6), y: T(17.0), label: 'Light the Storm Beacon' },
  ];
  const RELIC_AREAS = { ashvale: ASHVALE_BANNERS, frostgate: FROSTGATE_ORDERS, lakeshore: LAKESHORE_CHARMS, sunken: SUNKEN_SIGILS };
  const P6_NIGHT_FRIENDS = ['rowan', 'mira', 'mother', 'aldric', 'garrick'];
  const P6_DAY_VOICES = ['maren', 'neris', 'doran', 'elin', 'tessa'];

  function countPickedPrefix(prefix) { return Object.keys(state.flags.picked).filter((k) => k.indexOf(prefix) === 0 && state.flags.picked[k]).length; }
  function dawnlightCount() { return Object.keys(state.flags.dawnlights || {}).filter((k) => state.flags.dawnlights[k]).length; }
  function p6NightCount() { return P6_NIGHT_FRIENDS.filter((id) => state.flags['p6_night_' + id]).length; }
  function p6DayCount() { return P6_DAY_VOICES.filter((id) => state.flags['p6_day_' + id]).length; }
  function p3AccordCount() { return ['rowan', 'maren', 'garrick'].filter((id) => state.flags['p3_acc_' + id]).length; }
  function p4CouncilCount() { return ['rowan', 'aldric', 'mira'].filter((id) => state.flags['p4_council_' + id]).length; }
  function p5CouncilCount() { return ['rowan', 'garrick', 'maren', 'neris'].filter((id) => state.flags['p5_council_' + id]).length; }

  function getNPCs() {
    const key = currentAreaKey();
    const f = state.flags;
    const ch = state.chapter;
    const list = [];
    const add = (id, defId, name, x, y, dir, extra) => {
      list.push(Object.assign({ id, defId, name, x, y, dir, talkable: true }, extra || {}));
    };
    if (key === 'brindlewood') {
      add('mother', 'mother', 'Mother', T(4.7), T(12.55), 'right');
      add('mira', 'mira', 'Mira', T(7.35), T(12.5), 'left');
      add('rowan', 'rowan', 'Rowan', T(23.1), T(6.25), 'left');
      add('villager_a', 'villager_a', 'Villager', T(20.9), T(13.55), 'left');
    } else if (key === 'brindlewood_night') {
      add('mother', 'mother', 'Mother', T(4.7), T(12.55), 'right');
      if (!f.foundMira) add('mira', 'mira', 'Mira', T(15.0), T(12.6), 'down');
      else if (follower.active) add('mira_follow', 'mira', 'Mira', follower.x, follower.y, follower.dir, { talkable: false, noCollide: true, follower: true });
      add('rowan', 'rowan', 'Rowan', T(26.2), T(12.72), 'right');
      add('soldier_gate', 'soldier', 'Black Banner Soldier', T(27.4), T(14.05), 'left', { talkable: false });
      add('soldier_plaza', 'soldier', 'Black Banner Soldier', T(13.4), T(12.5), 'right', { speaker: 'Soldier' });
      add('soldier_road', 'soldier', 'Black Banner Soldier', T(19.6), T(14.65), 'left', { speaker: 'Soldier' });
    } else if (key === 'newdawn_camp') {
      add('rowan', 'rowan', 'Rowan', T(18.8), T(12.6), 'left');
      add('mira', 'mira', 'Mira', T(13.3), T(13.6), 'right');
    } else if (key === 'newdawn_village') {
      add('mother', 'mother', 'Mother', T(12.4), T(15.2), 'down');
      add('rowan', 'rowan', 'Rowan', T(18.7), T(13.6), 'left');
      add('doran', 'doran', 'Doran', T(21.6), T(12.8), 'down');
      add('elin', 'elin', 'Elin', T(19.2), T(15.1), 'down');
      add('bram', 'bram', 'Bram', T(8.3), T(15.1), 'down');
      add('villager_a', 'villager_a', 'Villager', T(14.2), T(14.2), 'right');
      add('villager_b', 'villager_b', 'Villager', T(23.4), T(14.15), 'left');
    } else if (key === 'newdawn_build') {
      add('mother', 'mother', 'Mother', T(12.4), T(15.2), 'down');
      add('rowan', 'rowan', 'Rowan', T(24.6), T(9.4), 'left');
      add('doran', 'doran', 'Doran', T(21.6), T(12.8), 'down');
      add('elin', 'elin', 'Elin', T(19.2), T(15.1), 'down');
      add('bram', 'bram', 'Bram', T(8.3), T(15.1), 'down');
      add('villager_a', 'villager_a', 'Villager', T(14.2), T(14.2), 'right');
      add('villager_b', 'villager_b', 'Villager', T(23.4), T(14.15), 'left');
    } else if (key === 'newdawn_war') {
      add('mother', 'mother', 'Mother', T(12.4), T(15.2), 'down');
      add('doran', 'doran', 'Doran', T(21.6), T(12.8), 'down');
      add('elin', 'elin', 'Elin', T(19.2), T(15.1), 'down');
      add('bram', 'bram', 'Bram', T(8.3), T(15.1), 'down');
      add('guard', 'guard', 'Young Guard', T(23.1), T(12.7), 'left');
      add('rowan', 'rowan', 'Rowan', T(25.4), T(13.8), 'left');
      add('villager_a', 'villager_a', 'Villager', T(14.2), T(14.2), 'right');
      add('villager_b', 'villager_b', 'Villager', T(23.4), T(14.15), 'left');
    } else if (key === 'newdawn_damaged') {
      add('mother', 'mother', 'Mother', T(12.4), T(15.2), 'down');
      add('doran', 'doran', 'Doran', T(21.6), T(12.8), 'down');
      add('elin', 'elin', 'Elin', T(19.2), T(15.1), 'down');
      add('bram', 'bram', 'Bram', T(8.3), T(15.1), 'down');
      add('villager_a', 'villager_a', 'Villager', T(14.4), T(14.2), 'right');
      add('villager_b', 'villager_b', 'Villager', T(23.4), T(14.15), 'left');
      if (ch === 6) {
        add('rowan', 'rowan', 'Rowan', T(25.4), T(13.9), 'left');
      } else {
        add('rowan', 'rowan', 'Rowan', T(24.9), T(13.45), 'left');
        add('aldric', 'aldric', 'Aldric', T(14.85), T(12.1), 'right');
      }
    } else if (key === 'newdawn_dawnspire') {
      add('rowan', 'rowan', 'Rowan', T(19.2), T(12.0), 'left');
      add('mira', 'mira', 'Mira', T(14.4), T(11.7), 'right');
      add('doran', 'doran', 'Doran', T(21.6), T(12.8), 'down');
      add('elin', 'elin', 'Elin', T(13.9), T(15.2), 'up');
      add('aldric', 'aldric', 'Aldric', T(18.2), T(9.5), 'left');
      add('bram', 'bram', 'Bram', T(8.3), T(15.1), 'down');
      add('mother', 'mother', 'Mother', T(12.4), T(15.2), 'down');
      add('messenger', 'messenger', 'Messenger', T(26.8), T(13.7), 'left');
      add('guard', 'guard', 'Young Guard', T(23.5), T(12.65), 'left');
      add('villager_a', 'villager_a', 'Villager', T(15.4), T(13.9), 'right');
      add('villager_b', 'villager_b', 'Villager', T(22.4), T(14.5), 'left');
      add('villager_c', 'villager_c', 'Villager', T(11.0), T(12.5), 'right');
      if (ch === 17 || ch === 21 || ch === 25) add('maren', 'maren', 'Maren', T(15.7), T(12.8), 'right');
      if (ch === 21 || ch === 25) add('neris', 'neris', 'Neris', T(18.6), T(12.8), 'left');
      if (ch >= 11 && f.kingCaptured && !f.kingImprisoned) {
        add('maldrake_captive', 'maldrake_prisoner', 'King Maldrake', T(15.7), T(9.35), 'down', { noCollide: true, label: 'Speak with the captive king' });
        add('custodian_a', 'guard', 'Young Guard', T(14.7), T(9.55), 'right', { talkable: false, noCollide: true });
        add('custodian_b', 'guard', 'Young Guard', T(16.7), T(9.55), 'left', { talkable: false, noCollide: true });
      }
      if (ch >= 12) {
        if (f.armyFormed) {
          if (ch === 17 || ch === 25) add('garrick', 'garrick', 'Garrick', T(21.0), T(12.7), 'left');
          else add('garrick', 'garrick', 'Garrick', T(5.6), T(17.6), 'right');
          add('tessa', 'tessa', 'Tessa', T(11.7), T(17.6), 'left');
          add('nia', 'nia', 'Nia', T(5.6), T(19.5), 'right');
          add('oren', 'oren', 'Oren', T(11.7), T(19.5), 'left');
        } else {
          add('garrick', 'garrick', 'Garrick', T(7.6), T(16.4), 'right');
          add('tessa', 'tessa', 'Tessa', T(9.8), T(16.4), 'down');
          add('nia', 'nia', 'Nia', T(6.5), T(18.0), 'right');
          add('oren', 'oren', 'Oren', T(10.9), T(18.0), 'left');
          add('refugee_a', 'villager_d', 'Villager', T(8.8), T(17.4), 'down');
          add('refugee_b', 'villager_e', 'Villager', T(7.8), T(19.2), 'right');
          add('refugee_c', 'villager_c', 'Villager', T(9.4), T(19.4), 'left');
          add('refugee_d', 'villager_b', 'Villager', T(11.8), T(16.9), 'left');
        }
      }
    } else if (key === 'newdawn_coronation') {
      add('rowan', 'rowan', 'Rowan', T(14.2), T(12.8), 'right');
      add('mira', 'mira', 'Mira', T(19.8), T(12.8), 'left');
      add('mother', 'mother', 'Mother', T(12.9), T(14.5), 'up');
      add('doran', 'doran', 'Doran', T(21.6), T(12.8), 'down');
      add('elin', 'elin', 'Elin', T(19.2), T(15.1), 'down');
      add('bram', 'bram', 'Bram', T(8.3), T(15.1), 'down');
      add('aldric', 'aldric', 'Aldric', T(13.2), T(12.9), 'right');
      add('maren', 'maren', 'Maren', T(15.6), T(12.8), 'right');
      add('neris', 'neris', 'Neris', T(18.4), T(12.8), 'left');
      add('garrick', 'garrick', 'Garrick', T(5.6), T(17.6), 'right');
      add('tessa', 'tessa', 'Tessa', T(11.7), T(17.6), 'left');
      add('nia', 'nia', 'Nia', T(5.6), T(19.5), 'right');
      add('oren', 'oren', 'Oren', T(11.7), T(19.5), 'left');
      add('guard', 'guard', 'Young Guard', T(23.5), T(12.65), 'left');
      add('messenger', 'messenger', 'Messenger', T(26.8), T(13.7), 'left');
      add('villager_a', 'villager_a', 'Villager', T(15.4), T(13.9), 'right');
      add('villager_b', 'villager_b', 'Villager', T(22.4), T(14.5), 'left');
      add('villager_c', 'villager_c', 'Villager', T(11.0), T(12.5), 'right');
      add('villager_d', 'villager_d', 'Villager', T(18.4), T(14.5), 'left');
      add('villager_e', 'villager_e', 'Villager', T(9.2), T(14.6), 'right');
    } else if (key === 'ashvale') {
      add('maren', 'maren', 'Maren', T(17.0), T(12.35), 'down');
      add('garrick', 'garrick', 'Garrick', T(20.6), T(13.45), 'left');
      add('villager_a', 'villager_b', 'Villager', T(11.2), T(13.5), 'right');
      add('villager_b', 'villager_a', 'Villager', T(22.6), T(14.8), 'up');
      add('villager_c', 'villager_e', 'Villager', T(14.4), T(14.8), 'up');
    } else if (key === 'frostgate') {
      add('maren', 'maren', 'Maren', T(18.4), T(12.3), 'down');
      add('garrick', 'garrick', 'Garrick', T(9.2), T(12.4), 'right');
      add('torvin', 'torvin', 'Torvin', T(15.2), T(10.7), 'down');
      add('yrsa', 'yrsa', 'Yrsa', T(21.2), T(10.8), 'left');
      add('fenn', 'fenn', 'Captain Fenn', T(6.6), T(11.4), 'right');
      add('villager_a', 'villager_d', 'Villager', T(12.2), T(13.6), 'up');
      add('villager_b', 'villager_b', 'Villager', T(18.8), T(14.6), 'up');
      if (ch === 15 && !f.p3_vexCaught) {
        add('chancellor_vex', 'vex', 'Chancellor Vex', T(24.2), T(11.2), 'left');
        add('vex_guard_a', 'soldier', 'Mercenary', T(22.8), T(11.2), 'down');
        add('vex_guard_b', 'soldier', 'Mercenary', T(25.6), T(11.2), 'down');
      }
    } else if (key === 'lakeshore') {
      add('aldric', 'aldric', 'Aldric', T(10.6), T(12.6), 'right');
      add('mira', 'mira', 'Mira', T(11.8), T(13.5), 'right');
      add('brann', 'brann', 'Brann', T(16.2), T(12.7), 'left');
      add('neris', 'neris', 'Neris', T(23.4), T(11.3), 'left');
      add('villager_a', 'villager_d', 'Villager', T(20.6), T(13.6), 'left');
      add('villager_b', 'villager_e', 'Villager', T(8.6), T(11.2), 'down');
    } else if (key === 'sunken') {
      if (ch >= 20 && f.p4_sigilsPlaced) {
        add('keeper', 'keeper', 'The Keeper', T(16.0), T(7.2), 'left', { noCollide: true, label: 'Speak with the Keeper' });
      }
    } else if (key === 'stormcoast') {
      add('garrick', 'garrick', 'Garrick', T(21.6), T(11.4), 'left');
      add('rowan', 'rowan', 'Rowan', T(13.2), T(12.6), 'right');
      add('mira', 'mira', 'Mira', T(9.4), T(12.8), 'right');
      add('brann', 'brann', 'Brann', T(24.4), T(11.5), 'down');
      add('nia', 'nia', 'Nia', T(16.8), T(12.6), 'left');
      add('coast_guard_a', 'army', 'Soldier of New Dawn', T(18.6), T(12.4), 'left');
      add('coast_guard_b', 'army', 'Soldier of New Dawn', T(10.2), T(12.6), 'right');
    } else if (key === 'blackspire') {
      add('rowan', 'rowan', 'Rowan', T(16.1), T(14.2), 'left');
      add('blackspire_guard', 'guard', 'Young Guard', T(13.4), T(13.9), 'right');
      add('blackspire_soldier_a', 'soldier', 'Black Banner Soldier', T(12.4), T(9.6), 'down');
      add('blackspire_soldier_b', 'royal_guard', 'Royal Guard', T(17.6), T(9.6), 'down');
    } else if (key === 'dungeon') {
      add('rowan', 'rowan', 'Rowan', T(12.7), T(10.9), 'right');
      add('dungeon_guard', 'guard', 'Young Guard', T(9.4), T(10.9), 'left');
      add('maldrake_prisoner', 'maldrake_prisoner', 'King Maldrake', T(15.2), T(6.3), 'down', {
        noCollide: true, label: state.flags.kingImprisoned ? 'Speak with Maldrake' : 'Lock the cell', markerUp: 146,
      });
    } else if (key === 'mountain') {
      add('rowan', 'rowan', 'Rowan', T(6.4), T(18.55), 'left');
      add('aldric', 'aldric', 'Aldric', T(23.5), T(6.65), 'right');
    } else if (key === 'lostforge') {
      add('rowan', 'rowan', 'Rowan', T(15.6), T(16.8), 'left');
    }
    return list;
  }

  function getQuestNpcIds() {
    const f = state.flags, ch = state.chapter, key = currentAreaKey();
    if (key === 'ashvale') {
      if (!f.p3_metMaren) return ['maren'];
      if (countPickedPrefix('p3_banner_') < 3) return [];
      return ['maren'];
    }
    if (key === 'frostgate') {
      if (ch === 15) {
        const order = [['p3_torvin', 'torvin'], ['p3_yrsa', 'yrsa'], ['p3_fenn', 'fenn']];
        const unmet = order.find(([fl]) => !f[fl]);
        if (unmet) return [unmet[1]];
        return f.p3_vexCaught ? [] : ['chancellor_vex'];
      }
      if (ch === 16) return countPickedPrefix('p3_order_') >= 3 ? ['maren'] : [];
      return [];
    }
    if (key === 'lakeshore') {
      if (!f.p4_metNeris) return ['neris'];
      if (countPickedPrefix('p4_charm_') < 3) return [];
      return f.p4_stairOpen ? [] : ['neris'];
    }
    if (key === 'stormcoast') {
      if (ch === 22) return (countPickedPrefix('p5_beacon_') >= 3 && !f.p5_ready) ? ['garrick'] : [];
      if (ch === 23) return ['garrick'];
      return [];
    }
    if (key === 'sunken') return [];
    if (key === 'newdawn_coronation') {
      if (ch === 26) { const unmet = P6_NIGHT_FRIENDS.find((id) => !f['p6_night_' + id]); return unmet ? [unmet] : []; }
      if (ch === 28) { const unmet = P6_DAY_VOICES.find((id) => !f['p6_day_' + id]); return unmet ? [unmet] : []; }
      return [];
    }
    if (key === 'newdawn_dawnspire' && ch >= 14) {
      if (ch === 17) { const unmet = ['rowan', 'maren', 'garrick'].find((id) => !f['p3_acc_' + id]); return unmet ? [unmet] : []; }
      if (ch === 21) { const unmet = ['rowan', 'aldric', 'mira'].find((id) => !f['p4_council_' + id]); return unmet ? [unmet] : []; }
      if (ch === 24) return f.maldrakeAbdicated ? ['rowan'] : [];
      if (ch === 25) { const unmet = ['garrick', 'maren', 'neris', 'rowan'].find((id) => !f['p5_council_' + id]); return unmet ? [unmet] : []; }
      return [];
    }
    if (key === 'dungeon' && ch >= 14) return f.maldrakeAbdicated ? [] : ['maldrake_prisoner'];
    if (key === 'brindlewood') return ch === 1 ? ['rowan'] : [];
    if (key === 'brindlewood_night') return !f.foundMira ? ['mira'] : [];
    if (key === 'newdawn_camp') return (campWood() >= 3 && campStone() >= 2) ? ['rowan'] : [];
    if (key === 'newdawn_village') {
      if (!f.metDoran) return ['doran'];
      if (!f.metElin) return ['elin'];
      if (!f.metBram) return ['bram'];
      return [];
    }
    if (key === 'newdawn_build') return ['rowan'];
    if (key === 'newdawn_war') {
      if (!f.prepDoran) return ['doran'];
      if (!f.prepElin) return ['elin'];
      if (!f.prepGuard) return ['guard'];
      return ['rowan'];
    }
    if (key === 'newdawn_damaged') {
      if (ch === 6) return ['rowan'];
      return !f.metAldric ? ['aldric'] : [];
    }
    if (key === 'newdawn_dawnspire') {
      if (ch === 8) {
        const unmet = FRIEND_IDS.find((id) => !f.friends[id]);
        if (unmet) return [unmet];
        return f.messengerDone ? [] : ['messenger'];
      }
      if (ch === 9) return ['rowan'];
      if (ch === 10) return f.part2March ? [] : ['rowan'];
      if (ch === 11) return [];
      if (ch === 12) {
        const next = RECRUIT_IDS.find((id) => !f.recruits[id]);
        return next ? [next] : ['rowan'];
      }
      if (ch === 13) return ['rowan'];
      return [];
    }
    if (key === 'blackspire') return ch === 10 ? ['rowan'] : [];
    if (key === 'dungeon') return f.kingImprisoned ? [] : ['maldrake_prisoner'];
    if (key === 'mountain') return ['aldric'];
    return [];
  }

  function getDynamicObjects() {
    const key = currentAreaKey();
    const out = [];
    if (key === 'newdawn_camp') {
      CAMP_RESOURCES.forEach((r) => {
        if (!state.flags.picked[r.key]) out.push({ type: 'resource', key: r.key, kind: r.kind, x: r.x, y: r.y, baseY: r.y });
      });
    } else if (key === 'lostforge') {
      BLUEPRINTS.forEach((b) => {
        if (!state.flags.picked[b.key]) out.push({ type: 'blueprint', key: b.key, x: b.x, y: b.y, baseY: b.y });
      });
    } else if (key === 'newdawn_dawnspire') {
      if (state.chapter === 12 && !state.flags.armyFormed) {
        [[6.2, 20.2], [11.2, 20.2]].forEach(([tx, ty], i) => {
          out.push({ type: 'tent', x: T(tx), y: T(ty), baseY: T(ty), phase: i * 1.7 });
        });
      }
      if (state.flags.armyFormed) {
        const cols = [6.9, 7.8, 8.7, 9.6, 10.5];
        const rows = [17.0, 17.95, 18.9, 19.85];
        rows.forEach((ry, r) => {
          cols.forEach((cx, c) => {
            out.push({
              type: 'army', x: T(cx), y: T(ry), baseY: T(ry),
              phase: r * 1.3 + c * 0.7, spear: (r + c) % 3 !== 0,
            });
          });
        });
      }
    }
    const relics = RELIC_AREAS[key];
    if (relics) {
      relics.forEach((r, i) => {
        if (!state.flags.picked[r.key]) out.push({ type: 'relic', key: r.key, variant: r.variant, color: r.color, x: r.x, y: r.y, baseY: r.y, phase: i * 1.7 });
      });
    }
    const cached = areaCache[key];
    if (cached && cached.dawnlights && cached.dawnlights.length) {
      cached.dawnlights.forEach((d, i) => {
        if (!state.flags.dawnlights[d.key]) out.push({ type: 'dawnlight', key: d.key, x: d.x, y: d.y, baseY: d.y, phase: i * 0.9 });
      });
    }
    return out;
  }

  function nearestCampResource() {
    const f = state.flags;
    const needWood = campWood() < 3, needStone = campStone() < 2;
    const candidates = CAMP_RESOURCES.filter((r) => !f.picked[r.key] && ((r.kind === 'wood' && needWood) || (r.kind === 'stone' && needStone)));
    if (!candidates.length) return { x: T(17), y: T(13) };
    let best = candidates[0], bd = Infinity;
    candidates.forEach((r) => { const d = dist(player.x, player.y, r.x, r.y); if (d < bd) { bd = d; best = r; } });
    return { x: best.x, y: best.y - 8 };
  }

  function getObjective() {
    const f = state.flags, ch = state.chapter, key = currentAreaKey();
    const npcT = (id) => {
      const n = getNPCs().find((v) => v.id === id);
      return n ? { x: n.x, y: n.y - 8, isNpc: true } : { x: player.x, y: player.y - 8, isNpc: true };
    };
    if (ch === 1) return { text: 'Climb the hill and talk to Rowan.', target: npcT('rowan') };
    if (ch === 2) {
      if (!f.foundMira) return { text: 'Find Mira by the village well.', target: npcT('mira') };
      return { text: 'Escape through the east gate with Mira.', target: { x: T(27.8), y: T(14.02) } };
    }
    if (ch === 3) {
      const w = campWood(), s = campStone();
      if (w < 3 || s < 2) return { text: `Gather supplies for the first shelter — wood ${w}/3, stone ${s}/2.`, target: nearestCampResource() };
      return { text: 'Talk to Rowan to start building.', target: npcT('rowan') };
    }
    if (ch === 4) {
      const order = [['metDoran', 'doran', 'Doran the blacksmith'], ['metElin', 'elin', 'Elin the builder'], ['metBram', 'bram', 'Bram the farmer']];
      const unmet = order.filter(([fl]) => !f[fl]);
      if (unmet.length) return { text: `Meet the people of New Dawn — ${unmet[0][2]} (${3 - unmet.length}/3).`, target: npcT(unmet[0][1]) };
      return { text: 'Rally New Dawn at the speaking platform.', target: { x: T(17), y: T(13.2) } };
    }
    if (ch === 5) return { text: 'Talk to Rowan at the watchtower.', target: npcT('rowan') };
    if (ch === 6) {
      if (f.battleWon) return { text: 'Talk to Rowan by the gate.', target: npcT('rowan') };
      const order = [['prepDoran', 'doran', 'Doran'], ['prepElin', 'elin', 'Elin'], ['prepGuard', 'guard', 'the young guard']];
      const unmet = order.filter(([fl]) => !f[fl]);
      if (unmet.length) return { text: `Prepare the defense — rally the defenders (${3 - unmet.length}/3): ${unmet[0][2]}.`, target: npcT(unmet[0][1]) };
      return { text: 'Take your place at the gate and talk to Rowan.', target: npcT('rowan') };
    }
    if (ch === 7) {
      if (state.areaId === 'newdawn') {
        if (!f.metAldric) return { text: 'Meet the stranger in grey by the plaza.', target: npcT('aldric') };
        return { text: 'Travel east with Rowan to the mountain pass.', target: { x: T(32.35), y: T(14.0) } };
      }
      return { text: 'Find the hidden door behind the waterfall.', target: { x: T(25.5), y: T(6.35) } };
    }
    if (ch === 8) {
      if (state.areaId === 'lostforge') {
        const bp = blueprints();
        if (bp < 3) {
          const next = BLUEPRINTS.find((b) => !f.picked[b.key]);
          return { text: `Recover the ancient blueprints (${bp}/3).`, target: next ? { x: next.x, y: next.y - 20 } : { x: T(14), y: T(11) } };
        }
        return { text: 'Bring the blueprints home through the forge gate.', target: { x: T(14), y: T(17.25) } };
      }
      const unmet = FRIEND_IDS.find((id) => !f.friends[id]);
      if (unmet) return { text: `Celebrate at Dawnspire — talk to your friends (${friendCount()}/5).`, target: npcT(unmet) };
      return { text: "Hear the messenger's news at the east gate.", target: npcT('messenger') };
    }
    if (ch === 9) return { text: 'Speak with Rowan at Dawnspire to begin Part II.', target: npcT('rowan') };
    if (ch === 10) {
      if (state.areaId === 'newdawn') {
        if (!f.part2March) return { text: 'Talk to Rowan at Dawnspire.', target: npcT('rowan') };
        return { text: 'March east across the bridge to Blackspire.', target: { x: T(32.4), y: T(14.0) } };
      }
      return { text: 'Speak with Rowan, then storm Blackspire and capture King Maldrake.', target: npcT('rowan') };
    }
    if (ch === 11) {
      if (state.areaId === 'dungeon') {
        if (!f.kingImprisoned) return { text: 'Imprison King Maldrake in the cell.', target: npcT('maldrake_prisoner') };
        return { text: 'Climb back to Dawnspire and tell Rowan.', target: { x: T(11), y: T(12.15) } };
      }
      if (!f.kingImprisoned) return { text: 'Take King Maldrake to the dungeon beneath Dawnspire.', target: { x: T(12.6), y: T(8.85) } };
      return { text: 'Tell Rowan that King Maldrake is imprisoned.', target: npcT('rowan') };
    }
    if (ch === 12) {
      if (recruitCount() < 4) {
        const next = RECRUIT_IDS.find((id) => !f.recruits[id]);
        return { text: `Welcome the newcomers to New Dawn — ${RECRUIT_INFO[next].name} (${recruitCount()}/4).`, target: npcT(next) };
      }
      return { text: 'Talk to Rowan to form the Army of New Dawn.', target: npcT('rowan') };
    }
    if (ch >= 14) {
      if (ch === 14) {
        if (!f.p3_metMaren) return { text: 'Find Maren in Ashvale.', target: npcT('maren') };
        const n = countPickedPrefix('p3_banner_');
        if (n < 3) {
          const next = ASHVALE_BANNERS.find((b) => !f.picked[b.key]);
          return { text: `Recover the Ashvale Banners (${n}/3).`, target: next ? { x: next.x, y: next.y - 16 } : npcT('maren') };
        }
        return { text: 'Return to Maren at the square.', target: npcT('maren') };
      }
      if (ch === 15) {
        const order = [['p3_torvin', 'torvin', 'Torvin the smith'], ['p3_yrsa', 'yrsa', 'Yrsa the healer'], ['p3_fenn', 'fenn', 'Captain Fenn']];
        const unmet = order.filter(([fl]) => !f[fl]);
        if (unmet.length) return { text: `Rally Frostgate — speak with ${unmet[0][2]} (${3 - unmet.length}/3).`, target: npcT(unmet[0][1]) };
        return { text: 'Confront Chancellor Vex at the town hall.', target: npcT('chancellor_vex') };
      }
      if (ch === 16) {
        const n = countPickedPrefix('p3_order_');
        if (n < 3) {
          const next = FROSTGATE_ORDERS.find((b) => !f.picked[b.key]);
          return { text: `Find the sealed orders around Frostgate (${n}/3).`, target: next ? { x: next.x, y: next.y - 16 } : npcT('maren') };
        }
        return { text: 'Bring the sealed orders to Maren in the square.', target: npcT('maren') };
      }
      if (ch === 17) {
        if (f.part3Done) return { text: 'Begin Part IV at the courtyard assembly point.', target: { x: T(17), y: T(13.2) } };
        const n = p3AccordCount();
        if (n < 3) {
          const unmet = ['rowan', 'maren', 'garrick'].find((id) => !f['p3_acc_' + id]);
          const names = { rowan: 'Rowan', maren: 'Maren', garrick: 'Garrick' };
          return { text: `Gather the signers — speak with ${names[unmet]} (${n}/3).`, target: npcT(unmet) };
        }
        return { text: 'Sign the Northern Accord at the speaking platform.', target: { x: T(17), y: T(13.2) } };
      }
      if (ch === 18) {
        if (!f.p4_metNeris) return { text: 'Speak with Neris at the lakeside shrine.', target: npcT('neris') };
        const n = countPickedPrefix('p4_charm_');
        if (n < 3) {
          const next = LAKESHORE_CHARMS.find((b) => !f.picked[b.key]);
          return { text: `Recover the Tide Charms (${n}/3).`, target: next ? { x: next.x, y: next.y - 16 } : npcT('neris') };
        }
        if (!f.p4_stairOpen) return { text: 'Bring the Tide Charms to Neris at the dock.', target: npcT('neris') };
        return { text: 'Descend the Sunken Stair at the end of the dock.', target: { x: T(29.2), y: T(12.0) } };
      }
      if (ch === 19) {
        const n = countPickedPrefix('p4_sigil_');
        if (n < 3) {
          const next = SUNKEN_SIGILS.find((b) => !f.picked[b.key]);
          return { text: `Claim the Tide Sigils from the three shrines (${n}/3).`, target: next ? { x: next.x, y: next.y - 16 } : { x: T(15), y: T(6.8) } };
        }
        return { text: 'Bring the Tide Sigils to the Crown Pedestal in the north hall.', target: { x: T(15), y: T(6.9) } };
      }
      if (ch === 20) {
        if (!f.crownFound) return { text: 'Take the Crown of Dawn from the Crown Pedestal.', target: { x: T(15), y: T(6.9) } };
        return { text: 'Return to the surface with the Crown of Dawn.', target: { x: T(15), y: T(16.5) } };
      }
      if (ch === 21) {
        if (f.part4Done) return { text: 'Begin Part V at the courtyard assembly point.', target: { x: T(17), y: T(13.2) } };
        const n = p4CouncilCount();
        if (n < 3) {
          const unmet = ['rowan', 'aldric', 'mira'].find((id) => !f['p4_council_' + id]);
          const names = { rowan: 'Rowan', aldric: 'Aldric', mira: 'Mira' };
          return { text: `Speak with the council — ${names[unmet]} (${n}/3).`, target: npcT(unmet) };
        }
        return { text: 'Address the council at the speaking platform.', target: { x: T(17), y: T(13.2) } };
      }
      if (ch === 22) {
        const n = countPickedPrefix('p5_beacon_');
        if (n < 3) {
          const next = STORM_BEACONS.find((b) => !f.picked[b.key]);
          return { text: `Light the Storm Beacons along the coast (${n}/3).`, target: next ? { x: next.x, y: next.y - 18 } : npcT('garrick') };
        }
        return { text: 'Report to Garrick at the harbor.', target: npcT('garrick') };
      }
      if (ch === 23) return { text: 'Confront General Vargan at the harbor.', target: npcT('garrick') };
      if (ch === 24) {
        if (state.areaId === 'dungeon') {
          if (!f.maldrakeAbdicated) return { text: 'Hear King Maldrake’s counsel in his cell.', target: npcT('maldrake_prisoner') };
          return { text: 'Return to Dawnspire and tell Rowan.', target: { x: T(11), y: T(12.15) } };
        }
        if (!f.maldrakeAbdicated) return { text: 'Visit King Maldrake in the dungeon beneath Dawnspire.', target: { x: T(12.6), y: T(8.85) } };
        return { text: 'Tell Rowan what Maldrake decided.', target: npcT('rowan') };
      }
      if (ch === 25) {
        if (f.part5Done) return { text: 'Begin Part VI at the courtyard as the sun sets.', target: { x: T(17), y: T(13.2) } };
        const n = p5CouncilCount();
        if (n < 4) {
          const unmet = ['garrick', 'maren', 'neris', 'rowan'].find((id) => !f['p5_council_' + id]);
          const names = { garrick: 'Garrick', maren: 'Maren', neris: 'Neris', rowan: 'Rowan' };
          return { text: `Gather the realm’s leaders — ${names[unmet]} (${n}/4).`, target: npcT(unmet) };
        }
        return { text: 'Call the council at the speaking platform.', target: { x: T(17), y: T(13.2) } };
      }
      if (ch === 26) {
        const n = p6NightCount();
        if (n < 5) {
          const unmet = P6_NIGHT_FRIENDS.find((id) => !f['p6_night_' + id]);
          const names = { rowan: 'Rowan', mira: 'Mira', mother: 'Mother', aldric: 'Aldric', garrick: 'Garrick' };
          return { text: `Speak with five friends before dawn (${n}/5) — ${names[unmet]}.`, target: npcT(unmet) };
        }
        return { text: 'Rest at the dais until dawn.', target: { x: T(17), y: T(12.1) } };
      }
      if (ch === 27) return { text: 'Take your place at the dais and be crowned.', target: { x: T(17), y: T(12.1) } };
      if (ch === 28) {
        const n = p6DayCount();
        if (n < 5) {
          const unmet = P6_DAY_VOICES.find((id) => !f['p6_day_' + id]);
          const names = { maren: 'Maren', neris: 'Neris', doran: 'Doran', elin: 'Elin', tessa: 'Tessa' };
          return { text: `Hear five voices of Eldoria (${n}/5) — ${names[unmet]}.`, target: npcT(unmet) };
        }
        return { text: 'Address the realm from the dais.', target: { x: T(17), y: T(12.1) } };
      }
      if (ch === 29) return { text: 'The dawn is yours, King Kael. Explore Eldoria.', target: { x: T(17), y: T(12.1) } };
    }
    if (ch === 13) return { text: 'Speak with Rowan at Dawnspire to begin Part III.', target: npcT('rowan') };
    if (ch >= 13) return { text: 'The Army of New Dawn stands ready. Explore Dawnspire.', target: npcT('rowan') };
    return { text: 'Explore New Dawn and talk to everyone.', target: npcT('rowan') };
  }

  function getInteractables() {
    const key = currentAreaKey();
    const f = state.flags;
    const list = [];
    getNPCs().forEach((n) => {
      if (n.talkable === false) return;
      list.push({ id: 'npc_' + n.id, x: n.x, y: n.y - 6, r: 72, label: n.label || ('Talk to ' + n.name), kind: 'talk', action: () => talkTo(n) });
    });
    if (key === 'newdawn_camp') {
      CAMP_RESOURCES.forEach((r) => {
        if (!f.picked[r.key]) list.push({ id: 'res_' + r.key, x: r.x, y: r.y - 6, r: 62, label: r.kind === 'wood' ? 'Pick up wood' : 'Pick up stone', kind: 'take', action: () => pickupResource(r) });
      });
    }
    if (key === 'lostforge') {
      BLUEPRINTS.forEach((b) => {
        if (!f.picked[b.key]) list.push({ id: 'bp_' + b.key, x: b.x, y: b.y - 10, r: 64, label: 'Take ancient blueprint', kind: 'take', action: () => pickupBlueprint(b) });
      });
      list.push({ id: 'forge_gate', x: T(14), y: T(17.25), r: 72, label: blueprints() >= 3 ? 'Return to New Dawn' : 'Inspect the forge gate', kind: 'go', action: () => interactForgeGate() });
    }
    if (key === 'newdawn_village' && state.chapter === 4 && f.metDoran && f.metElin && f.metBram) {
      list.push({ id: 'platform', x: T(17), y: T(13.25), r: 86, label: 'Rally New Dawn', kind: 'rally', action: () => startRallyCutscene() });
    }
    const relics = RELIC_AREAS[key];
    if (relics) {
      relics.forEach((r) => {
        if (!f.picked[r.key]) list.push({ id: 'relic_' + r.key, x: r.x, y: r.y - 12, r: 64, label: r.label, kind: 'take', action: () => pickupRelic(r) });
      });
    }
    if (key === 'stormcoast') {
      STORM_BEACONS.forEach((b) => {
        if (!f.picked[b.key]) list.push({ id: 'beacon_' + b.key, x: b.x, y: b.y - 8, r: 86, label: b.label, kind: 'rally', action: () => lightBeacon(b) });
      });
    }
    if (key === 'lakeshore' && f.p4_stairOpen) {
      list.push({ id: 'sunken_stair', x: T(29.2), y: T(12.05), r: 84, label: state.chapter >= 19 ? 'Descend to the Sunken Sanctum' : 'Descend the Sunken Stair', kind: 'go', action: () => descendSunken() });
    }
    if (key === 'sunken') {
      const sigils = countPickedPrefix('p4_sigil_');
      let pedLabel = 'Inspect the Crown Pedestal', pedAction = () => inspectPedestal();
      if (sigils >= 3 && !f.p4_sigilsPlaced) { pedLabel = 'Place the Tide Sigils'; pedAction = () => placeSigils(); }
      else if (f.p4_sigilsPlaced && !f.crownFound) { pedLabel = 'Take the Crown of Dawn'; pedAction = () => takeCrown(); }
      else if (f.crownFound) { pedLabel = 'Remember the Keeper’s Oath'; pedAction = () => afterTalk(); }
      list.push({ id: 'crown_pedestal', x: T(15), y: T(6.9), r: 94, label: pedLabel, kind: 'go', action: pedAction });
      list.push({ id: 'sunken_exit', x: T(15), y: T(16.5), r: 86, label: 'Climb back to the surface', kind: 'go', action: () => leaveSunken() });
    }
    if (key === 'newdawn_dawnspire') {
      list.push({ id: 'inscription', x: T(17), y: T(8.95), r: 78, label: 'Read the inscription', kind: 'read', action: () => {
        state.stats.talks++;
        startDialogue([N('A KINGDOM IS NOT BUILT BY ONE PERSON, BUT BY EVERYONE WHO BELIEVES IN IT.'), L('Kael', 'We carved it above the gates so nobody would ever forget who built this place.')], afterTalk);
      } });
      if (state.chapter >= 11 && f.kingCaptured) {
        list.push({ id: 'dungeon_door', x: T(12.6), y: T(8.95), r: 82, label: f.kingImprisoned ? 'Visit the dungeon' : 'Enter the dungeon', kind: 'go', action: () => enterDungeon() });
      }
      if (state.chapter === 17) {
        if (f.part3Done) {
          list.push({ id: 'begin_part4', x: T(17), y: T(13.25), r: 88, label: 'Begin Part IV · The Vanished Crown', kind: 'rally', action: () => startPartFour() });
        } else if (p3AccordCount() >= 3) {
          list.push({ id: 'accord_platform', x: T(17), y: T(13.25), r: 88, label: 'Sign the Northern Accord', kind: 'rally', action: () => signAccord() });
        }
      }
      if (state.chapter === 21) {
        if (f.part4Done) {
          list.push({ id: 'begin_part5', x: T(17), y: T(13.25), r: 88, label: 'Begin Part V · The Storm War', kind: 'rally', action: () => startPartFive() });
        } else if (p4CouncilCount() >= 3) {
          list.push({ id: 'council_platform', x: T(17), y: T(13.25), r: 88, label: 'Address the council', kind: 'rally', action: () => addressCouncil() });
        }
      }
      if (state.chapter === 25) {
        if (f.part5Done) {
          list.push({ id: 'begin_part6', x: T(17), y: T(13.25), r: 88, label: 'Begin Part VI · The Dawn King', kind: 'rally', action: () => startPartSix() });
        } else if (p5CouncilCount() >= 4) {
          list.push({ id: 'final_council_platform', x: T(17), y: T(13.25), r: 88, label: 'Call the council', kind: 'rally', action: () => callFinalCouncil() });
        }
      }
    }
    if (key === 'newdawn_coronation') {
      let label = 'Take your place at the dais', action = () => restAtDais();
      if (state.chapter === 27) { label = 'Be crowned at the dais'; action = () => beginCoronation(); }
      else if (state.chapter === 28) { label = p6DayCount() >= 5 ? 'Address the realm' : 'Look out over the crowd'; action = () => addressRealm(); }
      else if (state.chapter === 29) { label = 'Look out over your kingdom'; action = () => addressRealm(); }
      else if (state.chapter === 26 && p6NightCount() >= 5) label = 'Rest at the dais until dawn';
      list.push({ id: 'coronation_dais', x: T(17), y: T(12.0), r: 98, label, kind: 'rally', action });
    }
    if (key === 'dungeon') {
      list.push({ id: 'dungeon_exit', x: T(11), y: T(12.15), r: 84, label: 'Climb back to Dawnspire', kind: 'go', action: () => leaveDungeon() });
    }
    return list;
  }

  function afterTalk() { save(); updateHUD(); }

  // ==========================================================
  // 17. STORY DIALOGUE
  // ==========================================================
  const OPENING_LINES = [
    N('Long ago, beyond seven enormous mountains and across a thousand miles of wild forest, there was a kingdom called Eldoria.'),
    N('Far from its mighty castles, in a tiny village called Brindlewood, lived a twelve-year-old boy named Kael.'),
    N("He wasn't a prince. He wasn't a knight. He had no magic powers, expensive armor, or a powerful family."),
    N("But Kael had something most people didn't. He had a dream. He wanted to build a kingdom of his own—a place where nobody would ever have to live in fear."),
  ];

  const CH1_ROWAN_LINES = [
    L('Rowan', "You're staring at those mountains again."),
    L('Kael', "One day, I'm going to cross them."),
    L('Rowan', 'Why?'),
    L('Kael', "Because there's a whole world out there."),
    L('Rowan', 'And what are you going to do when you get there?'),
    N('Kael picked up a stick and drew in the dirt. A castle. A wall. A village. A massive tower.'),
    L('Kael', "I'm going to build something."),
    L('Rowan', 'With what? Three sticks and a rock?'),
    L('Kael', 'Everyone starts somewhere.'),
    N('Neither boy knew that their lives were about to change forever.'),
  ];

  const NIGHT_INTRO = [
    N('Three weeks later, at midnight, a loud explosion shook the village.'),
    L('Mother', 'KAEL! Get your sister! NOW!'),
    L('Kael', 'What happened?'),
    L('Mother', 'Soldiers! The Black Banner army! Mira ran toward the well—find her! I will hold the door!'),
  ];

  const MIRA_WELL_LINES = [
    L('Mira', "Kael! I'm scared! Why are they doing this?"),
    L('Kael', "I don't know. But we're getting out. Stay close to me."),
    N('Kael grabbed Mira\'s hand. They ran toward the east gate.'),
  ];

  const GATE_CUTSCENE = [
    N('Suddenly, a soldier stepped in front of them.'),
    L('Soldier', "Where do you think you're going?"),
    L('Kael', 'Leave us alone!'),
    L('Soldier', "You're just a child."),
    N('A rock cracked against the soldier\'s helmet. Rowan burst out from behind the old oak!'),
    L('Rowan', 'RUN, YOU IDIOT!'),
    L('Kael', 'Rowan! The forest—now!'),
    N('Behind them, their village burned. That night, Kael made a promise. He would never be powerless again.'),
    N('And someday, he would build a place strong enough to protect the people he loved.'),
  ];

  const CAMP_INTRO = [
    N('After three days of walking, the children discovered a clearing beside a river. There were tall trees, fresh water, mountains in the distance, and plenty of flat ground.'),
    L('Kael', 'This is it. Our new home.'),
    L('Rowan', 'This is WHAT?'),
    L('Kael', "We'll build a village. Then walls. Then towers. Then a castle."),
    L('Rowan', 'Of course we will.'),
    L('Mira', 'I can gather berries! And carry water!'),
    L('Kael', "Then let's start with a shelter. We'll need wood and stone."),
  ];

  const CAMP_ROWAN_DONE = [
    L('Kael', "That's everything we need for the first shelter."),
    L('Rowan', "It's going to be terrible, isn't it?"),
    L('Kael', "Probably. But it's our first house."),
    L('Rowan', "That's not an excuse!"),
    N('The roof leaked. The walls leaned sideways. One morning, Rowan woke to find a squirrel sleeping on his chest. But they kept building.'),
    N('Days became weeks. Other survivors found the clearing. A blacksmith named Doran arrived with his daughter, Elin. Then a farmer named Bram. Then hunters, builders, merchants, and former soldiers.'),
    L('Kael', 'Everyone is welcome here.'),
    N('Kael named the settlement New Dawn.'),
  ];

  const CH4_INTRO = [
    N('Six months passed. New Dawn was no longer a few cabins in the forest—it had become a real settlement.'),
    L('Rowan', 'So... who exactly is in charge of all these people?'),
    L('Kael', "We all are. That's the idea."),
    N('There are people to meet and a settlement to rally. Take a look around.'),
  ];

  const RALLY_LINES = [
    N('Kael stood on the wooden platform overlooking the settlement. The villagers gathered below.'),
    L('Kael', 'Everyone! We started with almost nothing. No walls, no weapons, and no place to call home.'),
    L('Kael', 'But look around! We built this together!'),
    N('The crowd cheered.'),
    L('Kael', "But we're not finished."),
    L('Rowan', 'Here we go again.'),
    L('Kael', "That's where we're building our castle."),
    L('Doran', "A castle? That's a massive project."),
    L('Kael', "Then we'll make it massive."),
    L('Elin', 'And where are you getting the stone?'),
    L('Kael', 'There is a mountain two miles east.'),
    L('Rowan', "He's actually serious."),
    L('Kael', 'Always.'),
  ];

  const THRONE_LINES = [
    N('Far north, in the enormous fortress of Blackspire, King Maldrake received a report.'),
    L('Messenger', 'Your Majesty, we have discovered a growing settlement in the eastern forest. Several hundred people. They have walls, workshops, farms, and are constructing a stone fortress.'),
    L('King Maldrake', 'Who commands them?'),
    L('Messenger', 'A boy.'),
    N('Silence filled the throne room. Then Maldrake laughed.'),
    L('King Maldrake', 'A BOY?'),
    L('King Maldrake', 'General Vargan!'),
    L('General Vargan', 'Yes, my king?'),
    L('King Maldrake', 'Take your army east. Destroy this settlement before it becomes a problem.'),
    L('General Vargan', 'It will be done.'),
  ];

  const WAR_NEWS = [
    L('Rowan', "Kael! We've got trouble."),
    L('Kael', 'How much trouble?'),
    L('Rowan', 'An army. Hundreds of black flags on the northern road.'),
    N('Kael climbed the watchtower. Thousands of soldiers. And at their front, a familiar black-armored commander: General Vargan.'),
    N('Kael slowly climbed back down.'),
    L('Kael', 'Call the council.'),
  ];

  const CH6_INTRO = [
    N('The entire settlement prepared for war. Doran hammered armor day and night. Elin stacked arrows and counted supplies. Rowan gathered the scouts.'),
    N('Kael walked along the walls, checking every section. Then he spoke with the people who would hold it.'),
  ];

  const PREBATTLE_LINES = [
    N('The enemy army finally arrived. General Vargan rode toward the settlement gates.'),
    L('General Vargan', 'KAEL OF NEW DAWN! Your settlement belongs to King Maldrake! Open your gates and surrender!'),
    L('Kael', 'This is our home.'),
    L('General Vargan', 'Then it will become your grave!'),
    N('He raised his sword. The battle began!'),
  ];

  const POSTBATTLE_LINES = [
    N('After hours of fighting, General Vargan ordered his troops to withdraw and regroup. The defenders had survived.'),
    L('Rowan', 'We won.'),
    L('Kael', 'No.'),
    L('Rowan', 'What do you mean?'),
    L('Kael', "They'll come back."),
    L('Rowan', "Then we'll fight again."),
    L('Kael', "No. Next time, we make sure they can't destroy what we've built."),
  ];

  const DORAN_INTRO = [
    L('Doran', "You're the boy organizing all this?"),
    L('Kael', "Kael. And yes—or I'm trying to."),
    L('Doran', 'Why are you doing it?'),
    L('Kael', 'Because nobody else will.'),
    L('Doran', "Hm. Then perhaps I'll stay. My hammer is yours, Kael."),
  ];
  const ELIN_INTRO = [
    L('Elin', "Papa says you're going to build a castle. I've been drawing roads and houses—I want to help organize the builders."),
    L('Kael', "You're already doing it. Elin, right?"),
    L('Elin', "Right! We'll need stone. Lots of it."),
  ];
  const BRAM_INTRO = [
    L('Bram', 'Best soil I have seen in years! Give me a season and New Dawn will have wheat, potatoes, and more vegetables than we can eat.'),
    L('Kael', "Then we won't have to worry about food."),
    L('Bram', 'Long as nobody tramples my turnips.'),
  ];
  const PREP_DORAN = [
    L('Doran', 'I have repaired every piece of armor twice over. If they want a fight, they will find our steel is not soft.'),
    L('Kael', 'Good. Stay near the forge until the call comes.'),
  ];
  const PREP_ELIN = [
    L('Elin', 'Supplies are counted and the arrows are stacked by the gate. We are as ready as we can be, Kael.'),
    L('Kael', "Then we're ready. Thank you, Elin."),
  ];
  const PREP_GUARD = [
    L('Young Guard', 'Sir? Are we going to win?'),
    L('Kael', "I don't know."),
    L('Young Guard', 'Then what do we do?'),
    L('Kael', 'We stand together.'),
  ];

  const ALDRIC_LINES = [
    L('Aldric', "I hear you're building a kingdom."),
    L('Kael', 'Trying to.'),
    L('Aldric', 'Then perhaps I can help. My name is Aldric. I have spent my life studying what lies beneath these mountains.'),
    N('He pulled an ancient map from his bag. There was something strange marked beneath the eastern peak.'),
    L('Kael', 'What does this symbol mean?'),
    L('Aldric', 'The Lost Forge. An ancient underground city, built by the greatest stoneworkers in history. They possessed knowledge of construction that your people have never seen.'),
    L('Kael', 'Is it real?'),
    L('Aldric', 'Very real. But understand this: the mountain is dangerous, and the Lost Forge has not been opened in centuries.'),
    L('Kael', 'Can you take me there?'),
    L('Aldric', 'I will meet you at the falls. Take the eastern road—and bring someone you trust.'),
    L('Kael', 'Rowan. Get your backpack.'),
    L('Rowan', 'No. Every time you say that, something terrible happens!'),
    L('Kael', "Then I guess you're coming."),
  ];

  const DOOR_CUTSCENE = [
    L('Aldric', 'There—behind the falls. The door of the Lost Forge.'),
    L('Rowan', "It's... gigantic."),
    N('Ancient symbols were carved into the stone. Aldric traced them with a trembling finger.'),
    L('Aldric', 'It says: Only those who build for others may enter.'),
    N('Kael placed his hand against the stone. The door trembled. Then, slowly, it opened.'),
  ];

  const LOSTFORGE_INTRO = [
    L('Rowan', 'Kael... look at this place.'),
    N('Stone towers stretched toward a glowing ceiling. Ancient machines stood silent in massive workshops. And at the center stood a gigantic forge.'),
    L('Kael', 'This is going to change everything.'),
  ];

  const FORGE_MONTAGE = [
    'The people of New Dawn studied the blueprints from the Lost Forge.',
    'They expanded the quarry. They paved stone roads. They raised a workshop unlike any in Eldoria.',
    'And on the hill above the river, they built a castle called Dawnspire.',
  ];

  const DAWNSPIRE_INTRO = [
    L('Mira', "Kael! Look at it! It's real! It's really real!"),
    N('Above the gates, the workers had carved an inscription: A KINGDOM IS NOT BUILT BY ONE PERSON, BUT BY EVERYONE WHO BELIEVES IN IT.'),
    L('Kael', 'We did it. All of us.'),
  ];

  const MESSENGER_FINAL = [
    L('Messenger', 'Kael of New Dawn! I bring word from the north.'),
    N('A messenger arrived with terrible news.'),
    L('Messenger', 'King Maldrake is preparing his largest army yet. And this time, he is coming personally.'),
    L('Rowan', 'We just finished building it...'),
    L('Kael', "Then we'll defend it. Together."),
    N('A KINGDOM IS NOT BUILT BY ONE PERSON, BUT BY EVERYONE WHO BELIEVES IN IT.'),
  ];

  const ROWAN_FRIEND = [
    L('Rowan', 'I have to admit something.'),
    L('Kael', 'What?'),
    L('Rowan', 'This is actually pretty impressive.'),
    L('Kael', 'Only pretty?'),
    L('Rowan', "Fine. Very impressive. Just... don't make me climb another mountain."),
  ];
  const MIRA_FRIEND = [
    L('Mira', "I told you I'd be in your kingdom! I even helped carry the blueprints. Well... one of them. A little bit."),
    L('Kael', "You're the first person I invited, remember?"),
    L('Mira', "And don't you forget it!"),
  ];
  const DORAN_FRIEND = [
    L('Doran', 'Look at those walls. Every stone true. I never thought I would see a forge\'s secrets put to better use.'),
    L('Kael', 'You taught half of New Dawn how to shape them.'),
    L('Doran', 'Hm. Then I taught well.'),
  ];
  const ELIN_FRIEND = [
    L('Elin', 'The roads, the towers, the great hall... Papa says he has never seen anything like it. I think I might cry.'),
    L('Kael', "Go ahead. It's a good day for it."),
    L('Elin', "I'm not crying! My eyes are just... celebrating."),
  ];
  const ALDRIC_FRIEND = [
    L('Aldric', 'The stoneworkers would have called you a fool, Kael. A fool who kept his promise. That is rarer than any magic.'),
    L('Kael', 'Couldn\'t have done it without a very old map.'),
    L('Aldric', 'And a very stubborn boy.'),
  ];

  // ---------- PART II · THE KING'S WAR ----------
  const PART2_ROWAN_START = [
    L('Rowan', "The messenger wasn't exaggerating. Scouts say Maldrake's whole host is gathering at Blackspire—and this time he's leading it himself."),
    L('Kael', 'Then we don\'t wait for him to burn another village.'),
    L('Rowan', "You want to march on Blackspire? That's a fortress full of soldiers."),
    L('Kael', 'I want to end this. If we take the king, his army has nothing left to fight for.'),
    L('Rowan', 'Always a simple plan. Always terrifying.'),
    L('Kael', 'Get your backpack.'),
    N('Rowan groaned. But he was already walking toward the gate.'),
  ];

  const PART2_INTRO = [
    N('PART II · THE KING\'S WAR'),
    N("The messenger's warning came true. North of New Dawn, King Maldrake gathered the largest army Eldoria had ever seen—and this time he was leading it himself."),
    L('Kael', "He wants a battle. We'll give him one—and take his crown."),
    L('Rowan', 'I hate it when you say things like that.'),
  ];

  const PART2_MARCH_LINES = [
    L('Rowan', "The scouts are back. Maldrake's host is camped before the gates of Blackspire, waiting for us to run."),
    L('Kael', "Then we won't keep him waiting. Take the eastern road north. I'll be right behind you."),
    L('Rowan', 'Try to stay alive until I get there.'),
    N('Rowan headed east across the bridge. The road north leads to Blackspire.'),
  ];

  const BLACKSPIRE_ARRIVAL = [
    N("The road ended beneath the black towers of Blackspire. Maldrake's army filled the courtyard, their banners snapping in the cold wind."),
    L('Rowan', 'There he is. King Maldrake himself, on the walls.'),
    N('At the top of the gate, a crowned figure raised one hand. The whole army fell silent.'),
    L('King Maldrake', 'KAEL OF NEW DAWN! You brought children and farmers to my gates. Kneel, and I may let your little village live.'),
    L('Kael', "We didn't come to kneel."),
    D('King Maldrake', 'Then come and take me, boy. If you can.'),
    N('Kael lifted his blade. Behind him, Rowan and the guard raised theirs.'),
  ];

  const PART2_PREBATTLE_LINES = [
    L('Rowan', "Whatever happens, I'm right beside you."),
    L('Kael', 'Together, then. For New Dawn.'),
    N("They charged into the courtyard. Maldrake's soldiers surged forward to meet them!"),
  ];

  const CAPTURE_RETURN_LINES = [
    N('The last of the Black Banner soldiers threw down their weapons. King Maldrake, his crown cracked and his guard broken, was led forward in chains.'),
    D('King Maldrake', 'You think taking me ends a war? There will always be another king.'),
    L('Kael', "Maybe. But New Dawn doesn't need a king."),
    L('Rowan', 'Kael... we actually did it. We captured the king of the Northern Empire.'),
    L('Kael', 'Now we bring him home and answer for what he did. Take him to the dungeon.'),
  ];

  const IMPRISON_LINES = [
    D('Maldrake', 'So this is where the boy with nothing keeps his prisoners. A cell beneath a castle built by farmers.'),
    L('Kael', "You burned villages. You sent soldiers to destroy everything these people built. Now you'll answer for it."),
    D('Maldrake', 'Answer to whom? To you?'),
    L('Kael', "To them. We don't execute kings here. We don't make more of them either. You'll stay here until the people you hurt decide what happens next."),
    N('Kael stepped back and pulled the lever. The iron bars came down with a heavy clang.'),
  ];

  const PRISONER_LATER = [
    D('Maldrake', 'A king does not belong in a cage.'),
    L('Kael', 'A king who burns villages does. Your people will decide what comes next.'),
  ];

  const PART2_CH11_END = [
    L('Rowan', "Word is spreading faster than fire. The villages under Maldrake's rule are rising—they heard a boy with nothing took their king."),
    L('Kael', "They aren't alone anymore. Tell them they have a home at New Dawn."),
    N('By morning, people began arriving at the gates—farmers, hunters, smiths, and even soldiers from the Northern Empire who had laid down their swords.'),
  ];

  const NEWCOMERS_INTRO = [
    N('Refugees and freed villagers set up camp in the south field of Dawnspire. Four leaders emerged from the crowd, each offering something New Dawn has never had before.'),
    L('Rowan', "They came because of you, Kael. Or... because of what you built. Go talk to them. We'll need every one of them."),
    L('Kael', 'For the army.'),
  ];

  const GARRICK_RECRUIT = [
    L('Garrick', "You're Kael of New Dawn. I captained Maldrake's soldiers for twenty years."),
    L('Kael', 'Why would a captain of the empire come to us?'),
    L('Garrick', "Because he ordered my village burned when I refused an order. I'm done serving kings. My two hundred soldiers feel the same."),
    L('Kael', "Then you're welcome here—as soldiers of New Dawn, not of any crown."),
    L('Garrick', "Good. That's the only kind I'd serve."),
  ];

  const TESSA_RECRUIT = [
    L('Tessa', 'We came from the northern villages. When the Black Banner soldiers left, they took our grain—but they left us your story.'),
    L('Kael', 'What story?'),
    L('Tessa', "That a kingdom doesn't belong to a king. We brought food, tents, and every healer we could find."),
    L('Kael', 'Then help us build something worth protecting. Welcome to New Dawn, Tessa.'),
  ];

  const NIA_RECRUIT = [
    L('Nia', "My hunters tracked Maldrake's scouts for years. We know these hills better than any army."),
    L('Kael', 'Can you train our archers?'),
    L('Nia', "Point me at a target and give me a quiver. We'll teach them to shoot."),
    L('Kael', 'Welcome to the Army of New Dawn.'),
  ];

  const OREN_RECRUIT = [
    L('Oren', "Your walls are strong, but your army will need steel. I served the empire's forges before I walked away."),
    L('Kael', 'Can you arm and armor our soldiers?'),
    L('Oren', "Give me a forge and an honest cause, and I'll give you an army worth its banners."),
    L('Kael', "Doran's forge is yours. Welcome to New Dawn."),
  ];

  const ARMY_FOUNDED_LINES = [
    L('Rowan', "They're all here, Kael. Farmers, smiths, hunters, and two hundred soldiers who used to fight for Maldrake."),
    L('Kael', "They're not fighting for me. They're fighting for their home."),
    N("Doran's forge rang day and night. Elin raised barracks beside the south field. Garrick drilled the soldiers, Nia trained archers, Tessa tended the wounded, and Oren armed them all."),
    N('When morning came, they gathered beneath the walls of Dawnspire under the golden sun: the Army of New Dawn.'),
    L('Rowan', 'So... what do we call you now? General? King?'),
    L('Kael', 'Just Kael. A kingdom is not built by one person, but by everyone who believes in it.'),
    N('The whole field cheered. Not for a king—but for each other.'),
  ];

  const PART2_EPILOGUE_LINES = [
    N('PART II COMPLETE'),
    L('Rowan', "Look at them. A real army of New Dawn. And they're all here because of you."),
    L('Kael', 'Because of all of us.'),
    L('Mira', 'So... is this the part where we finally get a break?'),
    L('Kael', 'Maybe. After the banners are raised.'),
  ];

  // ---------- PART III · THE BROKEN BANNER ----------
  const PART3_ROWAN_START = [
    L('Rowan', "Kael! Scouts just came back from the north. Someone is burning villages under our colors—and Maldrake's old chancellor is telling everyone we did it."),
    L('Kael', "Then we go north and show them who we really are. Not as conquerors. As neighbors."),
    L('Rowan', "You're going to say 'get your backpack,' aren't you?"),
    L('Kael', 'Get your backpack.'),
    L('Rowan', "I hate that I'm always right."),
    N('They marched north the next morning, carrying banners—and shovels for rebuilding.'),
  ];

  const PART3_INTRO = [
    N('PART III · THE BROKEN BANNER'),
    N("Winter settled over the north. With Maldrake in chains, his old empire fractured into squabbling towns—and someone was making sure the south took the blame."),
    L('Rowan', "Scouts found burned farms along the northern road. The survivors say soldiers with blue banners did it. Blue banners, Kael. Our banners."),
    L('Garrick', "That's not the army I trained. Someone wants the north to hate New Dawn."),
    L('Kael', "Then we go north and show them who we really are. Not as conquerors. As neighbors."),
    N('They rode to Ashvale, a frontier town of red leaves and cold ash, where the smoke had barely cleared.'),
  ];

  const P3_MAREN_INTRO = [
    L('Maren', "So. The boy general's army finally marches north."),
    L('Kael', "I'm not a general. And we didn't come to march. We came to help."),
    L('Maren', "Chancellor Vex says New Dawn burns any village that won't kneel. He says you stole Maldrake's crown and now you want ours."),
    L('Rowan', "We didn't steal anything! We captured Maldrake after he attacked us!"),
    L('Maren', "Then why are his soldiers wearing your colors?"),
    L('Garrick', "Because Vex is a liar who needed a scapegoat. I served under him. I know his hand."),
    L('Maren', "Words are cheap. Three families here still trust nobody. Find their banners—the ones we hid when the burning started. Bring them to me, and maybe I'll believe you."),
    N("Somewhere in Ashvale, three families' banners wait to be found."),
  ];

  const P3_MAREN_BANNERS = [
    L('Maren', "All three. You went into the ashes for them."),
    L('Kael', "They aren't trophies. They're promises. We'll rebuild every roof that burned."),
    L('Maren', "Pretty words, southerner. Vex is at Frostgate with a company of mercenaries. If you want the north to trust you, come with me and prove it to the whole town."),
    L('Rowan', "Frostgate. In winter. Of course."),
    L('Garrick', "I'll ride ahead. There are men in that garrison who still owe me a favor."),
    N('They left Ashvale before the first snow fell, following the north road toward Frostgate.'),
  ];

  const P3_FROSTGATE_INTRO = [
    N('Frostgate stood where the north wind met the mountains: a walled town of blue roofs and frozen bells.'),
    L('Maren', "Vex controls the gate and the granary. The town is split. If we prove he forged those orders, Frostgate will turn."),
    L('Garrick', "Three people here have seen his sealed letters: Torvin the smith, Yrsa the healer, and Captain Fenn at the gate. Talk to them. Then we confront Vex."),
    L('Kael', "And if Vex won't listen?"),
    L('Garrick', "Then he can explain himself to the people he lied about."),
  ];

  const P3_TORVIN = [
    L('Torvin', "You're with the southerners? Hmph. Vex ordered me to shoe his horses with nails that would fail on the mountain road. Made it look like sabotage."),
    L('Kael', "That's why the supply carts kept breaking."),
    L('Torvin', "Aye. I kept the broken shoes. Proof, if you want it."),
  ];
  const P3_YRSA = [
    L('Yrsa', "Vex's men took our medicine and gave the sick soldiers' rations. Then he told everyone New Dawn poisoned the well."),
    L('Kael', "We brought healers from New Dawn. Tessa trained them herself. We'll restock your shelves."),
    L('Yrsa', "If you mean that, I'll stand beside you when you face him."),
  ];
  const P3_FENN = [
    L('Captain Fenn', "I was ordered to wave through riders wearing blue sun cloaks. They burned the eastern farms. I knew they weren't yours."),
    L('Kael', "Why didn't you stop them?"),
    L('Captain Fenn', "Because I was afraid. I'm not afraid anymore. Vex will answer for it."),
  ];
  const P3_VEX_CONFRONT = [
    D('Chancellor Vex', "Ah. The boy from the forest. You've come a long way to freeze in my square."),
    L('Kael', "Your orders burned the eastern farms. You blamed New Dawn. Why?"),
    D('Chancellor Vex', "Because a frightened north is a loyal north. Maldrake is finished, and someone must keep these people in line."),
    L('Maren', "We heard that speech before. We're done kneeling."),
    L('Garrick', "Chancellor Vex, by order of the people you lied to, you're under arrest."),
    D('Chancellor Vex', "You wouldn't dare—the empire—"),
    L('Kael', "The empire is over. The north is free."),
    N("Garrick's soldiers stepped forward. Vex dropped a ring of heavy keys into the snow—and three sealed orders fluttered from his coat across the square."),
  ];
  const P3_ORDERS_READ = [
    N('Maren climbed onto the fountain steps and read Vex\'s orders aloud. The square went silent, then roared.'),
    L('Maren', "Burned farms. Forged banners. Poisoned wells. All of it signed by Chancellor Vex—and all of it a lie."),
    L('Villager', "New Dawn didn't burn our homes! They came to help us rebuild!"),
    L('Kael', "From this day on, the north and New Dawn stand together. Not as ruler and ruled—as neighbors."),
    L('Maren', "Then let it be written. The Northern Accord. Frostgate signs."),
    N('That night, bells rang across the frozen town. One by one, the villages of the north lit their windows in answer.'),
  ];
  const P3_RETURN_INTRO = [
    N('Kael returned to Dawnspire with Maren, Garrick, and a wagon full of signed accords.'),
    L('Rowan', "You went north to prove we weren't conquerors. And you came back with allies."),
    L('Kael', "We came back with neighbors. Now let's make it official. We sign the Northern Accord together."),
  ];
  const P3_ACC_ROWAN = [
    L('Rowan', "If anyone had told me back on that hill that we'd be signing treaties, I would have asked what a treaty was."),
    L('Kael', "And now you're the one reading the small print."),
    L('Rowan', "Someone has to make sure you don't give away the castle."),
  ];
  const P3_ACC_MAREN = [
    L('Maren', "The north remembers who came when the smoke was still rising."),
    L('Kael', "And who stayed to rebuild. That's the part that matters."),
    L('Maren', "Aye. That's the part that matters."),
  ];
  const P3_ACC_GARRICK = [
    L('Garrick', "Twenty years I carried a banner for a king who never asked my name. This time, I'm signing as myself."),
    L('Kael', "Then your name goes first, Garrick."),
    L('Garrick', "Hm. The men would never let me hear the end of that."),
  ];
  const P3_ACCORD_SIGN = [
    N('Rowan unrolled the parchment across the speaking platform. Maren signed first, then Garrick, then Kael.'),
    L('Maren', "The north remembers who came when the smoke was still rising."),
    L('Rowan', "So... does this mean we're officially a kingdom now?"),
    L('Kael', "It means we're officially a family. The rest can wait."),
    L('Kael', "But there's one thing we still need. If the realm is to have a crown again, it should be a crown that belongs to everyone."),
    L('Maren', "Then you'll need the old one. The Crown of Dawn was lost in the lake at Mirrormere generations ago."),
    L('Kael', "Then we go to Mirrormere."),
    N('PART III COMPLETE'),
  ];

  // ---------- PART IV · THE SUNKEN CROWN ----------
  const PART4_INTRO = [
    N('PART IV · THE SUNKEN CROWN'),
    N("Mirrormere. A lake so still it held the whole sky, and beneath it, the oldest secret in Eldoria."),
    N('The road ended at a bright little village of blue roofs and fishing boats. The people here had heard of New Dawn—and of the crown lost beneath their waters.'),
    L('Mira', "It's beautiful. Kael, look at the water! You can see the old towers underneath!"),
    L('Aldric', "The Sunken Sanctum. The first kings were crowned there—not with gold, but with a promise to serve."),
    L('Kael', "Let's find Neris. If anyone can open the way, it's the keeper of the lake."),
  ];
  const P4_NERIS_INTRO = [
    L('Neris', "Kael of New Dawn. The lake spoke your name before your boots touched my shore."),
    L('Kael', "We're looking for the Crown of Dawn."),
    L('Neris', "The crown is not lost. It is waiting. Three Tide Charms keep the seal: pearl for memory, coral for courage, star for hope. Bring them, and the Sunken Stair will open."),
    L('Mira', "Three charms. We can do that!"),
  ];
  const P4_NERIS_OPEN = [
    N('Neris set the three charms into the stone shrine. The lake shivered, and a stair of white stone rose from the water.'),
    L('Neris', "The Sanctum will test you. It does not ask who your father was. It asks what you carry in your heart."),
    L('Kael', "Then let's find out."),
    N('The Sunken Stair waited at the end of the dock, its steps glowing beneath the water.'),
  ];
  const P4_SUNKEN_INTRO = [
    N('The water closed overhead, but Kael could still breathe. Light rippled across a drowned hall of coral and gold.'),
    L('Mira', "Kael... it's like a palace that fell asleep."),
    L('Aldric', "Three shrines keep the sanctum's heart: the Pearl in the west, the Coral in the east, the Star in the south. Claim their sigils."),
    L('Rowan', "And avoid the big glowing coral. It looks... bitey."),
  ];
  const P4_PEDESTAL_LOCKED = [
    N('Three empty sockets wait in the stone. Three Tide Sigils are still missing.'),
    L('Aldric', "The Pearl, the Coral, and the Star. The sanctum will not open until all three are here."),
  ];
  const P4_SIGILS_LINES = [
    N('Kael set the three sigils into the pedestal. Light raced through the drowned hall—pearl, coral, star—and the chamber began to sing.'),
    N('From the glow stepped a figure woven from sea-mist and old starlight: the Keeper of the Sanctum.'),
    L('Keeper', "Kael of Brindlewood. You carry three sigils, but they are not yours alone."),
    L('Kael', "They belong to everyone who came with me."),
    L('Keeper', "Good answer. A crown is a weight. Only one who shares it can carry it."),
    L('Keeper', "Take the Crown of Dawn. It was never made to make a king. It was made to remind one."),
    N('The Keeper faded into the water. On the pedestal rested a simple circlet of gold and light.'),
  ];
  const P4_CROWN_LINES = [
    N('Kael lifted the Crown of Dawn. It was lighter than he expected, warm as a hand held in friendship.'),
    L('Mira', "It's beautiful. But... it doesn't look like it belongs to one person."),
    L('Kael', "It doesn't. It belongs to every village, every field, every promise we made. We carry it home—and let the people decide who wears it."),
    L('Rowan', "Coming from anyone else, that would sound like a speech. From you, I actually believe it."),
  ];
  const P4_RETURN_LINES = [
    N('They returned to Dawnspire beneath a sky full of morning. Kael carried the Crown of Dawn in a plain wooden box.'),
    N('Rowan, Mira, Aldric, Maren, and Neris gathered in the courtyard. Everyone had an opinion about who should wear it.'),
    L('Rowan', "You're the one who started all this. It should be you."),
    L('Kael', "I didn't start a kingdom to put a crown on my own head."),
    L('Aldric', "Then let the people choose. An old crown can be given. It cannot be taken."),
    L('Mira', "A Dawn Assembly. Everyone in Eldoria gets a voice."),
    L('Kael', "Then that's what we'll do. But first—there's one more storm coming. Vargan's fleet was seen off the coast."),
  ];
  const P4_COUNCIL_ROWAN = [
    L('Rowan', "A Dawn Assembly. You really don't do anything the easy way, do you?"),
    L('Kael', "Easy would mean deciding for everyone. This way, everyone decides."),
    L('Rowan', "Fine. But I'm not counting the votes."),
  ];
  const P4_COUNCIL_ALDRIC = [
    L('Aldric', "I have read of a hundred coronations. Never one where the crown waited for permission."),
    L('Kael', "Then let's make history, not repeat it."),
    L('Aldric', "The old stoneworkers would have liked you."),
  ];
  const P4_COUNCIL_MIRA = [
    L('Mira', "When we were kids, you said I could be in your kingdom. You never said you'd be king."),
    L('Kael', "I'm not. Not yet. Maybe not ever."),
    L('Mira', "Good. I'd rather have my brother than a king."),
  ];
  const P4_COUNCIL_LINES = [
    N('Kael set the Crown of Dawn on the speaking platform. It caught the sunlight, and the whole courtyard seemed to hold its breath.'),
    L('Kael', "I didn't build this kingdom. We did. Farmers, smiths, hunters, soldiers, villages of the north, fishers of the lake. So I won't take this crown. I'll ask for it."),
    L('Kael', "When the storm passes and the last banner is safe, we will hold a Dawn Assembly. Every person in Eldoria will have a say in who leads them."),
    L('Rowan', "And if they choose you?"),
    L('Kael', "Then I'll spend every day trying to deserve it."),
    L('Aldric', "Spoken like someone who already understands what the crown is for."),
    N('The courtyard erupted in cheers. But beyond the eastern hills, dark clouds were gathering over the sea.'),
    N('PART IV COMPLETE'),
  ];

  // ---------- PART V · THE STORM WAR ----------
  const PART5_INTRO = [
    N('PART V · THE STORM WAR'),
    N("Black clouds rolled in from the sea. Vargan—Maldrake's greatest general—had returned with the remnants of the Black Banner fleet and a storm at his back."),
    L('Garrick', "He's been gathering every soldier who still believes in the old empire. He wants Maldrake freed and New Dawn in ashes."),
    L('Kael', "Then we hold the coast. Light the Storm Beacons so every captain from here to the northern cliffs knows where to stand."),
    L('Rowan', "Three beacons. One very angry general. Business as usual."),
  ];
  const P5_BATTLE_CALL = [
    N("The last beacon flared white-gold against the storm. Out on the black water, lanterns answered—New Dawn's fleet, and the free captains of the north."),
    L('Garrick', "He's landing on the Broken Shore. Vargan himself, with his storm guard."),
    L('Kael', "Then we meet him there."),
    L('Garrick', "Say the word, Kael. We're right beside you."),
  ];
  const P5_PREBATTLE_LINES = [
    D('General Vargan', "KAEL OF NEW DAWN! You took my king. You stole my empire. Now the sea itself will wash you away!"),
    L('Kael', "Your empire is gone, Vargan. These people are free."),
    D('General Vargan', "Then I will bury their freedom with them! Storm guard—attack!"),
    N('Lightning split the sky. Vargan\'s storm legion charged across the broken shore!'),
  ];
  const STORM_VICTORY_LINES = [
    N("The storm broke as the last of Vargan's guard laid down their swords. The old general stood alone in the rain—then dropped his blade."),
    D('General Vargan', "I have followed kings my whole life. I do not know how to follow anything else."),
    L('Kael', "Then start by following the truth. The war is over, Vargan. Go home."),
    N('The fleet surrendered. By nightfall, the storm had passed, and the army of New Dawn returned to Dawnspire.'),
  ];
  const P5_AFTER_BATTLE_LINES = [
    N('Dawnspire was quiet in the clean air after the storm. For the first time in years, no enemy marched on the horizon.'),
    L('Rowan', "It's really over. Vargan's fleet is gone, and the whole realm is breathing."),
    L('Young Guard', "Kael! The prisoner asked to see you. King Maldrake. He says he has something to say before the assembly."),
    L('Kael', "Then I'd better hear it."),
  ];
  const P5_MALDRAKE_ABDICATION = [
    D('Maldrake', "I ruled for forty years, and not once did anyone light a beacon for me."),
    L('Kael', "You ruled by fear. People don't build kingdoms for fear. They only endure it."),
    D('Maldrake', "I know that now. I watched your people from this cell. They came back from the north with allies, not slaves. They came back from the sea with peace, not bodies."),
    D('Maldrake', "I am done. I renounce my crown and my claim. Eldoria needs no Maldrake. It needs... whatever you are."),
    L('Kael', "I'm just Kael."),
    D('Maldrake', "Hm. That may be exactly what it needs."),
    N('Maldrake pressed his seal into the abdication papers. With that mark, the Northern Empire ended—not in fire, but in ink.'),
  ];
  const P5_ROWAN_END = [
    L('Rowan', "He actually abdicated? Just like that?"),
    L('Kael', "He said he watched us. He said maybe that's what a kingdom needs."),
    L('Rowan', "So no more emperor, no more war... what happens now?"),
    L('Kael', "Now we ask the people. Every town, every village, every camp. They choose who leads them."),
    L('Rowan', "And then we have a coronation. A real one. With bunting. I'm already regretting this."),
    L('Rowan', "First, get Garrick, Maren, and Neris together. The leaders of the north, the lake, and the army should stand with you when you call the assembly."),
  ];
  const P5_COUNCIL_GARRICK = [
    L('Garrick', "The soldiers of New Dawn will follow no king who doesn't serve them first. That's you, Kael. They want you."),
    L('Kael', "And you, Garrick? What do you want?"),
    L('Garrick', "To serve beside a leader I don't have to be ashamed of. That's all I've ever wanted."),
  ];
  const P5_COUNCIL_MAREN = [
    L('Maren', "The north doesn't kneel anymore. But we'll stand behind you. There's a difference."),
    L('Kael', "I know. That's why I'm asking."),
    L('Maren', "Then you have the north's voice."),
  ];
  const P5_COUNCIL_NERIS = [
    L('Neris', "The lake has chosen. The crown has chosen. Only the people's voice remains."),
    L('Kael', "Will you stand with me when they speak?"),
    L('Neris', "I have stood beside the crown for a hundred years. I can stand beside you for one more morning."),
  ];
  const P5_COUNCIL_ROWAN = [
    L('Rowan', "Everyone's here, Kael. Garrick, Maren, Neris, the whole army, half the realm."),
    L('Kael', "Then it's time."),
    L('Rowan', "Whatever they decide tomorrow... I'm proud of you. Don't tell anyone I said that."),
  ];
  const P5_COUNCIL_LINES = [
    N('Kael stood on the speaking platform with Garrick, Maren, Neris, and Rowan beside him. Below, the courtyard filled with people from every corner of Eldoria.'),
    L('Garrick', "The army of New Dawn speaks with one voice. We ask Kael of Brindlewood to lead us."),
    L('Maren', "The north agrees. Not because we must. Because we choose."),
    L('Neris', "The lake and the old crown agree."),
    L('Rowan', "And I've known him since he had three sticks and a rock. He's ready."),
    L('Kael', "Then let the people speak. At sunrise, we hold the Dawn Assembly. Whoever they choose, I will serve."),
    N('A thousand voices answered at once. The next morning, Dawnspire prepared for the crowning of a new kind of king.'),
    N('PART V COMPLETE'),
  ];

  // ---------- PART VI · THE DAWN KING ----------
  const PART6_INTRO = [
    N('PART VI · THE DAWN KING'),
    N('The night before the Dawn Assembly, Dawnspire glowed like a lantern against the dark.'),
    N('Banners of the north, the lake, the coast, and New Dawn hung side by side. Lanterns swayed over the courtyard. Tomorrow, the people would choose their king.'),
    L('Mira', "You should be resting."),
    L('Kael', "I keep thinking about the hill in Brindlewood. Three sticks and a rock."),
    L('Mira', "And now look. A whole castle. A whole realm. Go talk to everyone, Kael. They came a long way to be here for you."),
  ];
  const P6_NIGHT_ROWAN = [
    L('Rowan', "Tomorrow they put a crown on your head, and you're still going to be the most stubborn person I know."),
    L('Kael', "Someone has to keep me honest."),
    L('Rowan', "That's been my job since we were twelve. I'm not retiring now."),
  ];
  const P6_NIGHT_MIRA = [
    L('Mira', "You know what I wish? That we could tell our twelve-year-old selves it all worked out."),
    L('Kael', "Would they believe us?"),
    L('Mira', "Not a chance. But I would have liked to see their faces."),
  ];
  const P6_NIGHT_MOTHER = [
    L('Mother', "I always knew you'd build something. I never imagined how many people would call it home."),
    L('Kael', "You held the door that night. Everything we built started with that."),
    L('Mother', "Then I'm glad I was stubborn too."),
  ];
  const P6_NIGHT_ALDRIC = [
    L('Aldric', "I have studied old kings my whole life. Most spent their lives proving they deserved a crown. You spent yours proving no one needs one."),
    L('Kael', "And now?"),
    L('Aldric', "Now I think you understand it better than any of them. That is why they'll give it to you."),
  ];
  const P6_NIGHT_GARRICK = [
    L('Garrick', "I served a king who ordered me to burn a village. Tomorrow I'll stand beside a king who rebuilt it."),
    L('Kael', "You rebuilt it too, Garrick. You and your soldiers."),
    L('Garrick', "Aye. That's a life well spent."),
  ];
  const P6_NIGHT_END = [
    N('Kael climbed the dais steps. The noise of the courtyard softened. Above him, the last stars began to fade.'),
    L('Rowan', "Long night, huh?"),
    L('Kael', "The longest. And the best."),
    L('Rowan', "Get some sleep. Tomorrow, you're not just Kael of Brindlewood anymore."),
    L('Kael', "I'll always be Kael of Brindlewood."),
    N('The sun rose over Eldoria. Dawn had come.'),
  ];
  const CORONATION_LINES = [
    N('The bells of Dawnspire rang across the hills. In the great courtyard, every banner of Eldoria stood together beneath the golden sun.'),
    N('Kael walked to the dais. He did not wear a crown. He wore the same blue scarf he had worn the night Brindlewood burned.'),
    L('Rowan', "Kael of Brindlewood. The people of Eldoria have been asked who should lead them. They gave one answer."),
    L('Mira', "Every village. Every town. Every camp and every ship. They chose you."),
    L('Kael', "I didn't build this kingdom. We did. I will not rule alone."),
    L('Aldric', "Then kneel, Kael of New Dawn. Not before a crown—before the people who chose you."),
    N('Kael knelt. Rowan lifted the Crown of Dawn, and the whole courtyard held its breath.'),
    N('The crown touched his brow. For a moment, everything was still. Then a thousand voices rose at once.'),
    L('Aldric', "LONG LIVE KING KAEL!"),
    N('LONG LIVE KING KAEL!'),
    L('King Kael', "I will serve every village, every field, every child who dares to dream. This crown is not mine. It belongs to all of us."),
    N('And so, on the first morning of a new age, the boy with nothing became King Kael of New Dawn.'),
  ];
  const P6_KING_INTRO_LINES = [
    N('After the cheering faded, the work began. Being king, Kael discovered, was mostly listening.'),
    L('King Kael', "Let's walk. There are people I want to thank."),
  ];
  const P6_DAY_MAREN = [
    L('Maren', "The north will send stone and timber for the new roads. Not as tribute. As a gift."),
    L('King Kael', "Then we'll build them together. A road from Frostgate to Mirrormere, and another all the way to Brindlewood."),
    L('Maren', "The boy with nothing, paving the whole north. They'll write songs about you."),
  ];
  const P6_DAY_NERIS = [
    L('Neris', "The lake will keep the harbor lights burning. And I'll keep an eye on that crown for you."),
    L('King Kael', "I'd expect nothing less."),
    L('Neris', "Wear it lightly, Kael. Heavy crowns sink."),
  ];
  const P6_DAY_DORAN = [
    L('Doran', "I've forged a lot of things in my day. Yours is the first crown I didn't want to melt down."),
    L('King Kael', "High praise from a blacksmith."),
    L('Doran', "Don't let it go to your head. I still have a bigger hammer."),
  ];
  const P6_DAY_ELIN = [
    L('Elin', "I'm drawing up plans for schools in every town. Buildings where kids can learn to build. What do you think?"),
    L('King Kael', "I think we start with Brindlewood. And we name the first one after the people who believed in us."),
    L('Elin', "I'll get my best pencils!"),
  ];
  const P6_DAY_TESSA = [
    L('Tessa', "The healers of the north and New Dawn are one guild now. No one will be turned away."),
    L('King Kael', "That's the first law I'll sign, Tessa."),
    L('Tessa', "Then it's a good first day for a king."),
  ];
  const P6_FINAL_LINES = [
    N('Kael returned to the dais and looked out over the crowd: former soldiers and farmers, northerners and fishers, children who had never known a year without war.'),
    L('King Kael', "When I was a boy, I drew a kingdom in the dirt with three sticks and a rock. I thought it was a castle."),
    L('King Kael', "I was wrong. A kingdom is not walls or towers or a crown. It is a promise that no one has to face the dark alone."),
    L('King Kael', "So let this be our first law: here, everyone gets a voice. Everyone gets a place. And everyone gets a tomorrow."),
    N('The crowd answered with a roar that rolled out over the river, across the forest, and all the way to the mountains.'),
    N('In the years that followed, King Kael of New Dawn kept his promise. He built schools, healed old wounds, and never once forgot where he came from.'),
    L('Rowan', "So... what do we do now, Your Majesty?"),
    L('King Kael', "Same thing we always do. Build something. Together."),
    N('THE END — AND THE BEGINNING'),
  ];
  const P6_EPILOGUE_LINES = [
    N('From a hilltop in Brindlewood to the throne of a kingdom built by everyone, the boy with nothing had kept his promise.'),
    L('Mira', "King Kael? Mira of Brindlewood would like a word."),
    L('King Kael', "Yes, Lady Mira?"),
    L('Mira', "The kitchen says there's honey cake. And the crown waits for no one."),
    L('King Kael', "Then what are we waiting for?"),
    N('And the kingdom of New Dawn lived on—not because of one king, but because of everyone who believed in it.'),
  ];

  // ==========================================================
  // 18. TALKING TO PEOPLE & COLLECTING THINGS
  // ==========================================================
  function markFriend(id) {
    if (!state.flags.friends[id]) {
      state.flags.friends[id] = true;
      Sound.pickup();
      toast(`Friend reunited — ${FRIEND_NAMES[id]} (${friendCount()}/5)`, 'item', 'friend_' + id);
      save();
      updateHUD();
      return true;
    }
    return false;
  }

  function markRecruit(id) {
    if (!state.flags.recruits) state.flags.recruits = {};
    if (state.flags.recruits[id]) return false;
    state.flags.recruits[id] = true;
    const n = recruitCount();
    const info = RECRUIT_INFO[id];
    Sound.pickup();
    spawnPickupBurst(player.x, player.y - 24, '#9fd0ff');
    toast(`${info.name} joins New Dawn — ${info.gain} (${n}/4)`, 'item', 'recruit_' + id);
    if (n >= 4) toast('Every newcomer is ready. Talk to Rowan to form the army.', '', 'armyready', 4400);
    save();
    updateHUD();
    return true;
  }

  function talkTo(npc) {
    if (!npc || dialogue.active || inputLock) return;
    if (npc.follower) {
      startDialogue([L('Mira', "I'm right behind you, Kael!")]);
      return;
    }
    state.stats.talks += 1;
    const key = currentAreaKey();
    const f = state.flags;
    const ch = state.chapter;
    const id = npc.id;

    const ambient = (lines) => startDialogue(lines, afterTalk);

    if (key === 'newdawn_coronation') { talkCoronation(npc, ch, f); return; }
    if (key === 'ashvale' || key === 'frostgate' || key === 'lakeshore' || key === 'sunken' || key === 'stormcoast') { talkNewArea(npc, key, ch, f); return; }
    if (key === 'newdawn_dawnspire' && ch >= 13) { talkDawnspireLate(npc, ch, f); return; }
    if (key === 'dungeon' && ch >= 14) { talkDungeonLate(npc, ch, f); return; }

    switch (id) {
      case 'mother': {
        if (key === 'brindlewood') {
          ambient([
            L('Mother', "Kael, you're staring at those mountains again. Take Mira some water before you wander off—and be back before dark."),
            L('Kael', 'I will, Ma. I promise.'),
          ]);
        } else if (key === 'brindlewood_night') {
          if (!f.foundMira) ambient([L('Mother', 'Mira ran toward the well! Find her—then get out through the east gate! I will hold the door!')]);
          else ambient([L('Mother', "GO! The east gate—Rowan has an idea! I'll find another way out. I'll find you both, I promise!")]);
        } else if (key === 'newdawn_dawnspire') {
          if (ch >= 10 && ch <= 12) ambient([L('Mother', 'Come back to us, Kael. Whatever happens out there, this is still your home.'), L('Kael', 'I will. I promise.')]);
          else ambient([
            L('Mother', 'You built a place where nobody has to live in fear. I always knew you would.'),
            L('Kael', 'I had a good teacher.'),
          ]);
        } else if (ch === 4) {
          ambient([L('Mother', "Look at what you've started, Kael. A roof for every family that finds us. I'm so proud of you.")]);
        } else if (ch === 5) {
          ambient([L('Mother', 'You have grown taller than your father was. And twice as stubborn.'), L('Kael', 'I learned from you.')]);
        } else if (ch === 6) {
          ambient([L('Mother', "Whatever happens tonight, you already did what you promised. You built a place where people aren't alone.")]);
        } else {
          ambient([L('Mother', "We'll sweep up the ashes and rebuild. We always do.")]);
        }
        return;
      }
      case 'mira': {
        if (key === 'brindlewood') {
          ambient([
            L('Mira', 'Kael, are you really going to build a kingdom one day? Can I be in it?'),
            L('Kael', "You'll be the first person I invite."),
          ]);
        } else if (key === 'brindlewood_night') {
          if (!f.foundMira) {
            startDialogue(MIRA_WELL_LINES, () => {
              f.foundMira = true;
              startFollower();
              Sound.pickup();
              toast('Mira is following you. Escape through the east gate!', '', 'mirafollow', 3000);
              save();
              updateHUD();
            });
          }
        } else if (key === 'newdawn_camp') {
          ambient([L('Mira', "I found berries! And I'm not even afraid of the squirrels. Well... mostly.")]);
        } else if (key === 'newdawn_dawnspire') {
          if (ch === 8 && !f.friends.mira) {
            markFriend('mira');
            startDialogue(MIRA_FRIEND, afterTalk);
          } else if (ch >= 10 && ch <= 12) {
            ambient([L('Mira', ch === 10 ? 'Be careful out there, Kael. I mean it.' : 'I lit a lantern in the tower window. I knew you would come back.')]);
          } else {
            ambient([L('Mira', 'The castle has a library AND a garden AND a kitchen. I checked all three. Twice.')]);
          }
        } else if (ch === 4) {
          ambient([L('Mira', "I'm learning to read the builders' plans! Elin says I have a good eye for towers.")]);
        } else if (ch === 5) {
          ambient([L('Mira', 'The hill looks different with a castle growing on it. A good different.')]);
        } else if (ch === 6) {
          ambient([L('Mira', 'Kael... come back safe, okay?'), L('Kael', "I'll do my best.")]);
        } else {
          ambient([L('Mira', "You're okay! I was so scared..."), L('Kael', "I'm okay. We all are.")]);
        }
        return;
      }
      case 'rowan': {
        if (key === 'brindlewood') {
          startDialogue(CH1_ROWAN_LINES, () => { f.rowanHill = true; finishChapter1(); });
        } else if (key === 'brindlewood_night') {
          if (!f.foundMira) ambient([L('Rowan', "I'll distract the guard. Just get Mira and meet me at the east gate—I've got an idea. It involves a rock.")]);
          else ambient([L('Rowan', "Ready? Get to the east gate. I've got an idea—and it involves a rock.")]);
        } else if (key === 'newdawn_camp') {
          if (campWood() >= 3 && campStone() >= 2) {
            startDialogue(CAMP_ROWAN_DONE, () => finishCampTransition());
          } else {
            ambient([L('Rowan', 'We need wood for walls and stone to hold them together. Three good branches and two solid stones should do it.')]);
          }
        } else if (key === 'newdawn_village') {
          ambient([L('Rowan', "You're going to make a speech, aren't you? Try not to sound too much like a king."), L('Kael', 'No promises.')]);
        } else if (key === 'newdawn_build') {
          startDialogue(WAR_NEWS, () => { f.warCouncil = true; finishChapter5(); });
        } else if (key === 'newdawn_war') {
          startDialogue(PREBATTLE_LINES, () => startBattle());
        } else if (key === 'newdawn_damaged') {
          if (ch === 6) {
            startDialogue(POSTBATTLE_LINES, () => finishChapter6End());
          } else if (!f.metAldric) {
            ambient([L('Rowan', "The grey traveler is waiting by the plaza. Says he has a map of the mountain. I don't like it.")]);
          } else {
            ambient([L('Rowan', "The eastern road is waiting. I've got my backpack. Unfortunately.")]);
          }
        } else if (key === 'newdawn_dawnspire') {
          if (ch === 8 && !f.friends.rowan) {
            markFriend('rowan');
            startDialogue(ROWAN_FRIEND, afterTalk);
          } else if (ch === 9) {
            if (!f.part2Started) startDialogue(PART2_ROWAN_START, () => startPartTwo());
            else ambient([L('Rowan', 'The road to Blackspire is waiting.')]);
          } else if (ch === 10) {
            if (!f.part2March) {
              startDialogue(PART2_MARCH_LINES, () => {
                f.part2March = true;
                toast('March east across the bridge to Blackspire.', 'warn', 'marchhint', 4200);
                afterTalk();
              });
            } else ambient([L('Rowan', "The road east leads to Blackspire. Don't make me wait.")]);
          } else if (ch === 11) {
            if (f.kingImprisoned) startDialogue(PART2_CH11_END, () => finishChapter11());
            else ambient([L('Rowan', 'The dungeon is beneath the castle. Take the king down there—and make sure he stays.')]);
          } else if (ch === 12) {
            if (recruitCount() < 4) ambient([L('Rowan', `The newcomers are camped in the south field. Talk to all four leaders (${recruitCount()}/4) — then we form the army.`)]);
            else startDialogue(ARMY_FOUNDED_LINES, () => finishPartTwo());
          } else if (ch >= 13) {
            ambient([L('Rowan', "An army of farmers, smiths, hunters, and former soldiers... and they're all here because of you."), L('Kael', 'Because of all of us.')]);
          } else {
            ambient([L('Rowan', 'If you ever build a second castle... give me a heads-up first.')]);
          }
        } else if (key === 'blackspire') {
          startDialogue(PART2_PREBATTLE_LINES, () => startBattle('capture'));
        } else if (key === 'mountain') {
          ambient([L('Rowan', "I've got a bad feeling about this, Kael."), L('Kael', 'You always do.'), L('Rowan', "And I'm always right!")]);
        } else if (key === 'lostforge') {
          ambient([L('Rowan', "Ancient machines... a giant forge... I'm going to have nightmares about this. Beautiful nightmares.")]);
        }
        return;
      }
      case 'doran': {
        if (key === 'newdawn_dawnspire') {
          if (ch === 8 && !f.friends.doran) { markFriend('doran'); startDialogue(DORAN_FRIEND, afterTalk); }
          else ambient([L('Doran', "If you ever want a sword that doesn't weigh more than your arm, come find me.")]);
        } else if (ch === 4 && !f.metDoran) {
          startDialogue(DORAN_INTRO, () => { f.metDoran = true; toast('Doran the blacksmith has joined New Dawn.', 'item', 'metdoran'); afterTalk(); });
        } else if (ch === 6 && !f.battleWon && !f.prepDoran) {
          startDialogue(PREP_DORAN, () => { f.prepDoran = true; toast('Doran stands ready at the forge.', 'item', 'prepdoran'); afterTalk(); });
        } else if (ch === 4) ambient([L('Doran', "A castle, eh? I'll need a bigger hammer.")]);
        else if (ch === 5) ambient([L('Doran', "Those foundations will hold for a thousand years—if the quarry doesn't run dry.")]);
        else if (ch === 6) ambient([L('Doran', 'I have repaired every piece of armor twice over. Let them come.')]);
        else ambient([L('Doran', "I'll have the forge roaring again by nightfall. We'll rebuild.")]);
        return;
      }
      case 'elin': {
        if (key === 'newdawn_dawnspire') {
          if (ch === 8 && !f.friends.elin) { markFriend('elin'); startDialogue(ELIN_FRIEND, afterTalk); }
          else ambient([L('Elin', "I'm designing a new road already. Stone roads, straight as an arrow. People will sing about our roads!")]);
        } else if (ch === 4 && !f.metElin) {
          startDialogue(ELIN_INTRO, () => { f.metElin = true; toast('Elin has joined the builders of New Dawn.', 'item', 'metelin'); afterTalk(); });
        } else if (ch === 6 && !f.battleWon && !f.prepElin) {
          startDialogue(PREP_ELIN, () => { f.prepElin = true; toast('Elin has readied the supplies.', 'item', 'prepelin'); afterTalk(); });
        } else if (ch === 4) ambient([L('Elin', "Strong walls, straight roads. That's the Elin guarantee.")]);
        else if (ch === 5) ambient([L('Elin', 'The quarry road is holding up! Only three carts have lost a wheel this week.')]);
        else if (ch === 6) ambient([L('Elin', "Arrows here, bandages there, water by the gate. We're ready.")]);
        else ambient([L('Elin', "We'll have the scaffolding cleared by tomorrow. Then we build back better.")]);
        return;
      }
      case 'bram': {
        if (ch === 4 && !f.metBram) {
          startDialogue(BRAM_INTRO, () => { f.metBram = true; toast('Bram the farmer has joined New Dawn.', 'item', 'metbram'); afterTalk(); });
        } else if (key === 'newdawn_dawnspire') {
          ambient([L('Bram', 'A castle is nice and all, but have you seen the feast? The turnips made it. They really made it.')]);
        } else if (ch === 4) ambient([L('Bram', 'Turnips are thriving. Life is good.')]);
        else if (ch === 5) ambient([L('Bram', 'The farm is feeding half the builders. And the other half is eating my turnips.')]);
        else if (ch === 6) ambient([L('Bram', "If they break through, they'll have to get past me and my pitchfork.")]);
        else ambient([L('Bram', 'They trampled two rows of turnips. Two! We will rebuild.')]);
        return;
      }
      case 'guard': {
        if (key === 'newdawn_war' && !f.prepGuard) {
          startDialogue(PREP_GUARD, () => { f.prepGuard = true; toast('The young guard takes his place on the wall.', 'item', 'prepguard'); afterTalk(); });
        } else if (key === 'newdawn_war') {
          ambient([L('Young Guard', "We stand together. I won't forget that.")]);
        } else {
          ambient([L('Young Guard', "We held the line! Some days I just stand here and look at the walls.")]);
        }
        return;
      }
      case 'aldric': {
        if (key === 'newdawn_damaged') {
          if (!f.metAldric) {
            startDialogue(ALDRIC_LINES, () => {
              f.metAldric = true;
              toast('Travel east through the gate with Rowan.', '', 'eastroadhint', 3500);
              afterTalk();
            });
          } else {
            ambient([L('Aldric', 'The falls are east of here, beyond the old bridge. I will meet you at the mountain.')]);
          }
        } else if (key === 'mountain') {
          startForgeDoorCutscene();
        } else if (key === 'newdawn_dawnspire') {
          if (ch === 8 && !f.friends.aldric) { markFriend('aldric'); startDialogue(ALDRIC_FRIEND, afterTalk); }
          else ambient([L('Aldric', 'The mountain keeps its secrets. We simply learn to listen.')]);
        }
        return;
      }
      case 'messenger': {
        if (friendCount() >= 5 && !f.messengerDone) {
          startDialogue(MESSENGER_FINAL, () => {
            f.messengerDone = true;
            state.chapter = 9;
            save();
            updateHUD();
            showEnding('act1');
          });
        } else if (f.messengerDone) {
          ambient([L('Messenger', f.kingCaptured ? 'The roads are safer already, Kael. Word of the captive king is spreading.' : "King Maldrake's host is moving. Whatever you plan to do, do it soon.")]);
        } else {
          ambient([L('Messenger', "I carry news from the north... but I can wait until you've spoken with your friends.")]);
        }
        return;
      }
      case 'maldrake_captive': {
        if (ch === 11 && !f.kingImprisoned) {
          ambient([
            D('King Maldrake', "Walk me through your little town, boy. Enjoy the view. It won't last."),
            L('Kael', "It's not mine to keep. But it will last."),
            N('He belongs in the dungeon. The entrance is beneath the castle.'),
          ]);
        } else {
          ambient([D('King Maldrake', 'This is not over.')]);
        }
        return;
      }
      case 'maldrake_prisoner': {
        if (!f.kingImprisoned) {
          startDialogue(IMPRISON_LINES, () => {
            f.kingImprisoned = true;
            Sound.door();
            screenShake(0.5, 6);
            toast('King Maldrake is imprisoned.', 'item', 'imprisoned');
            save();
            updateHUD();
          });
        } else {
          ambient(PRISONER_LATER);
        }
        return;
      }
      case 'garrick': {
        if (ch === 12 && !f.recruits.garrick) startDialogue(GARRICK_RECRUIT, () => markRecruit('garrick'));
        else ambient([L('Garrick', 'The line is steady. They will hold, Kael.')]);
        return;
      }
      case 'tessa': {
        if (ch === 12 && !f.recruits.tessa) startDialogue(TESSA_RECRUIT, () => markRecruit('tessa'));
        else ambient([L('Tessa', 'The healers are ready and the kitchens are full.')]);
        return;
      }
      case 'nia': {
        if (ch === 12 && !f.recruits.nia) startDialogue(NIA_RECRUIT, () => markRecruit('nia'));
        else ambient([L('Nia', 'The archers are hitting the target nine times out of ten. Give us a week and it will be ten.')]);
        return;
      }
      case 'oren': {
        if (ch === 12 && !f.recruits.oren) startDialogue(OREN_RECRUIT, () => markRecruit('oren'));
        else ambient([L('Oren', 'Every soldier has a blade and every blade bears the New Dawn mark.')]);
        return;
      }
      case 'refugee_a':
      case 'refugee_b':
      case 'refugee_c':
      case 'refugee_d': {
        ambient([L('Villager', 'We heard the king was taken. Is it true? ... I knew it. I knew someone would stop him.'), L('Villager', "There's room for everyone here. That's what they told us on the road.")]);
        return;
      }
      case 'dungeon_guard': {
        ambient([L('Young Guard', "I never thought I'd see the day a king sat behind bars in New Dawn.")]);
        return;
      }
      case 'blackspire_guard': {
        ambient([L('Young Guard', 'We are ready, Kael. Say the word.')]);
        return;
      }
      case 'blackspire_soldier_a': {
        ambient([D('Soldier', 'Turn back, farmers. The king will bury you here.')]);
        return;
      }
      case 'blackspire_soldier_b': {
        ambient([D('Soldier', 'You dare stand before the royal guard?')]);
        return;
      }
      case 'soldier_gate': {
        return;
      }
      case 'soldier_plaza': {
        ambient([L('Soldier', 'This village belongs to the empire now! Anyone who resists will be punished!')]);
        return;
      }
      case 'soldier_road': {
        ambient([L('Soldier', 'Keep your head down and your mouth shut.')]);
        return;
      }
      case 'villager_a': {
        if (key === 'brindlewood') ambient([L('Villager', 'Morning, Kael! Mind the chickens—they have escaped again.')]);
        else if (ch === 4) ambient([L('Villager', 'Kael! The well has never run dry, and the fences are holding. New Dawn feels like home.')]);
        else if (ch === 5) ambient([L('Villager', 'They are building a castle up on the hill! I can hear the hammers from here.')]);
        else if (ch === 6) ambient([L('Villager', "We've got water and arrows stacked by the gate. The children are in the storehouse.")]);
        else if (ch === 7) ambient([L('Villager', "We lost a few roofs, but not a single person. That's a victory where I come from.")]);
        else ambient([L('Villager', "Try the honey cakes by the fountain. I've had four. I'm not proud of it.")]);
        return;
      }
      case 'villager_b': {
        if (ch === 4) ambient([L('Villager', "My son wants to be a scout like Rowan. He's been practicing his sneaking. We can hear him coming from a mile away.")]);
        else if (ch === 5) ambient([L('Villager', 'I hear the quarry is two miles east. My knees are grateful I am not a stonecutter.')]);
        else if (ch === 6) ambient([L('Villager', 'If they break the gate, we will be ready with whatever the smith can throw.')]);
        else if (ch === 7) ambient([L('Villager', 'I never thought a wall could make me feel so safe—even with a hole in it.')]);
        else ambient([L('Villager', 'I heard the Lost Forge had machines older than Eldoria itself! And Kael used them to build us a library.')]);
        return;
      }
      case 'villager_c': {
        ambient([L('Villager', 'Look at that banner. A golden sun on blue. I used to think flags were for kings. This one feels like it belongs to all of us.')]);
        return;
      }
      default: {
        ambient([L('Villager', 'Good day to you, Kael.')]);
      }
    }
  }

  function p3WitnessCount() {
    return ['p3_torvin', 'p3_yrsa', 'p3_fenn'].filter((k) => state.flags[k]).length;
  }

  function talkNewArea(npc, key, ch, f) {
    const ambient = (lines) => startDialogue(lines, afterTalk);
    const id = npc.id;
    if (key === 'ashvale') {
      if (id === 'maren') {
        if (!f.p3_metMaren) {
          startDialogue(P3_MAREN_INTRO, () => { f.p3_metMaren = true; toast('Find the three hidden Ashvale Banners.', 'warn', 'ashbannerhint', 4200); save(); updateHUD(); });
        } else if (countPickedPrefix('p3_banner_') >= 3) {
          startDialogue(P3_MAREN_BANNERS, () => finishChapter14());
        } else {
          ambient([L('Maren', "Three banners are still hidden in Ashvale: the baker's, the shepherds', and the old watchman's. Bring them to me."), L('Kael', "We'll find them.")]);
        }
        return;
      }
      if (id === 'garrick') {
        if (countPickedPrefix('p3_banner_') >= 3) ambient([L('Garrick', "Three banners. That's more hope than this town has seen in a year. Take them to Maren.")]);
        else ambient([L('Garrick', "Vex's forgers wore our colors to burn these farms. Find the banners the families hid. Show them New Dawn keeps its promises.")]);
        return;
      }
      ambient([L('Villager', "We hid our banners when the burning started. If you're really from New Dawn... prove it."), L('Villager', "Maren's by the platform. She doesn't trust easy. Can't blame her.")]);
      return;
    }
    if (key === 'frostgate') {
      if (id === 'maren') {
        if (ch === 16 && countPickedPrefix('p3_order_') >= 3) {
          startDialogue(P3_ORDERS_READ, () => {
            f.p3_northFreed = true;
            toast('Frostgate stands with New Dawn!', 'item', 'p3northfreed', 4200);
            finishChapter16();
          });
        } else if (ch === 16) {
          ambient([L('Maren', `Three sealed orders are scattered around the town. Find them all (${countPickedPrefix('p3_order_')}/3), and we'll read them aloud to everyone.`)]);
        } else if (!f.p3_vexCaught) {
          const n = p3WitnessCount();
          ambient([L('Maren', n >= 3 ? 'Torvin, Yrsa, and Fenn are with us. Vex is by the town hall. Time to make him answer.' : `Speak with Torvin, Yrsa, and Captain Fenn (${n}/3). Then we confront Vex together.`)]);
        } else {
          ambient([L('Maren', 'The town is with us now. Find those sealed orders.')]);
        }
        return;
      }
      if (id === 'garrick') {
        ambient([L('Garrick', "Torvin, Yrsa, and Fenn saw Vex's sealed letters. Get them to speak, and the whole town will turn."), L('Kael', 'Then we give them a reason to speak.')]);
        return;
      }
      if (id === 'torvin') {
        if (ch === 15 && !f.p3_torvin) {
          startDialogue(P3_TORVIN, () => {
            f.p3_torvin = true; Sound.pickup();
            toast(`Torvin will testify — witnesses ${p3WitnessCount()}/3`, 'item', 'p3torvin');
            save(); updateHUD();
          });
        } else ambient([L('Torvin', "I've kept my broken horseshoes and my temper. Vex can have both.")]);
        return;
      }
      if (id === 'yrsa') {
        if (ch === 15 && !f.p3_yrsa) {
          startDialogue(P3_YRSA, () => {
            f.p3_yrsa = true; Sound.pickup();
            toast(`Yrsa will testify — witnesses ${p3WitnessCount()}/3`, 'item', 'p3yrsa');
            save(); updateHUD();
          });
        } else ambient([L('Yrsa', 'The medicine from New Dawn is already helping. Tell Tessa her healers have sisters in the north.')]);
        return;
      }
      if (id === 'fenn') {
        if (ch === 15 && !f.p3_fenn) {
          startDialogue(P3_FENN, () => {
            f.p3_fenn = true; Sound.pickup();
            toast(`Captain Fenn will testify — witnesses ${p3WitnessCount()}/3`, 'item', 'p3fenn');
            save(); updateHUD();
          });
        } else ambient([L('Captain Fenn', "The gate is yours, Kael. No more soldiers in blue cloaks will pass without answer.")]);
        return;
      }
      if (id === 'chancellor_vex') {
        if (ch === 15 && !f.p3_vexCaught && p3WitnessCount() >= 3) {
          startDialogue(P3_VEX_CONFRONT, () => {
            f.p3_vexCaught = true;
            Sound.hit();
            toast('Chancellor Vex is under arrest. Find the three sealed orders!', 'item', 'p3vex', 4600);
            finishChapter15();
          });
        } else if (ch === 15 && !f.p3_vexCaught) {
          ambient([D('Chancellor Vex', "I have no business with southern children. Run along before my guards lose their patience."), L('Kael', "We'll talk again once the town knows what you've done.")]);
        } else ambient([D('Chancellor Vex', 'This is an outrage. I demand to speak with someone important.')]);
        return;
      }
      if (id === 'vex_guard_a' || id === 'vex_guard_b') {
        ambient([D('Soldier', 'Move along. The Chancellor is busy.')]);
        return;
      }
      ambient([L('Villager', "First the empire, now southerners with blue banners. I don't know who to trust anymore."), L('Villager', "Talk to Torvin at the forge and Yrsa by the plaza. They've seen things.")]);
      return;
    }
    if (key === 'lakeshore') {
      if (id === 'neris') {
        if (!f.p4_metNeris) {
          startDialogue(P4_NERIS_INTRO, () => { f.p4_metNeris = true; toast('Find the three Tide Charms around Mirrormere.', 'warn', 'charmhint', 4200); save(); updateHUD(); });
        } else if (countPickedPrefix('p4_charm_') >= 3 && !f.p4_stairOpen) {
          startDialogue(P4_NERIS_OPEN, () => {
            f.p4_stairOpen = true; Sound.pickup();
            toast('The Sunken Stair is open at the end of the dock.', 'item', 'p4stair', 4400);
            save(); updateHUD();
          });
        } else if (f.p4_stairOpen) {
          ambient([L('Neris', "The stair waits at the end of the dock. Remember: the sanctum asks what you carry in your heart.")]);
        } else {
          const n = countPickedPrefix('p4_charm_');
          ambient([L('Neris', `Three Tide Charms keep the seal: pearl for memory, coral for courage, star for hope. You have found ${n} of 3.`)]);
        }
        return;
      }
      if (id === 'aldric') {
        ambient([L('Aldric', "The first kings were not crowned with gold. They knelt at the water's edge and promised to serve. The Crown of Dawn is older than any throne."), L('Kael', "Then maybe it remembers what a crown is for.")]);
        return;
      }
      if (id === 'mira') {
        ambient([L('Mira', "I can see a tower under the water! And maybe a fish the size of a house. I'm choosing to believe it's a tower.")]);
        return;
      }
      if (id === 'brann') {
        ambient([L('Brann', "Forty years I've ferried folk across Mirrormere. Never seen the stair until today. You've got the lake's attention, lad.")]);
        return;
      }
      ambient([L('Villager', "The lake keeps what it loves. But it gave us the crown once, long ago."), L('Villager', "Neris knows the water better than anyone. She's by the shrine.")]);
      return;
    }
    if (key === 'sunken') {
      if (id === 'keeper') {
        if (f.crownFound) ambient([L('Keeper', "The crown is lighter when it is shared. Go, Kael. Let the people speak.")]);
        else ambient([L('Keeper', "Take the Crown of Dawn when you are ready. It has waited a long time for someone who did not want it.")]);
        return;
      }
      return;
    }
    if (key === 'stormcoast') {
      if (id === 'garrick') {
        if (ch === 23) {
          startDialogue(P5_PREBATTLE_LINES, () => startBattle('storm'));
        } else if (ch === 22 && countPickedPrefix('p5_beacon_') >= 3 && !f.p5_ready) {
          startDialogue(P5_BATTLE_CALL, () => {
            f.p5_ready = true;
            finishChapter22();
          });
        } else if (countPickedPrefix('p5_beacon_') < 3) {
          ambient([L('Garrick', `Light the three Storm Beacons along the coast (${countPickedPrefix('p5_beacon_')}/3). Then every captain in the north will see where to stand.`)]);
        } else {
          ambient([L('Garrick', "The beacons are lit. Say the word, Kael.")]);
        }
        return;
      }
      if (id === 'rowan') ambient([L('Rowan', "I've got a bad feeling about this storm."), L('Kael', "You always do."), L('Rowan', "And I'm always right!")]);
      else if (id === 'mira') ambient([L('Mira', "I'll keep the lanterns lit. You keep your promise to come back.")]);
      else if (id === 'nia') ambient([L('Nia', "My archers are on the ridge. When Vargan's guard lands, they'll feel the rain before they see it.")]);
      else if (id === 'brann') ambient([L('Brann', "I've got the ferry ready. If that storm fleet breaks through, I'll carry every child to safety myself.")]);
      else if (id === 'coast_guard_a' || id === 'coast_guard_b') ambient([L('Soldier of New Dawn', "We're ready, Kael. Say the word.")]);
      else ambient([L('Villager', "The beacons will show the whole coast where to stand.")]);
      return;
    }
  }

  function talkDawnspireLate(npc, ch, f) {
    const ambient = (lines) => startDialogue(lines, afterTalk);
    const id = npc.id;
    if (ch === 13) {
      if (id === 'rowan') startDialogue(PART3_ROWAN_START, () => startPartThree());
      else if (id === 'mira') ambient([L('Mira', "You're going north? Then I'm packing extra scarves. For everyone.")]);
      else if (id === 'garrick') ambient([L('Garrick', "The army is ready to march north whenever you give the word, Kael.")]);
      else if (id === 'mother') ambient([L('Mother', "Come back to us, Kael. Whatever happens out there, this is still your home.")]);
      else if (id === 'aldric') ambient([L('Aldric', "The north keeps old wounds. Bring bandages as well as banners.")]);
      else ambient([L('Villager', "The army is ready. Speak with Rowan when you're ready to march north.")]);
      return;
    }
    const councilToast = (id2, name) => {
      Sound.pickup();
      toast(`${name} stands with you — council ${p5CouncilCount()}/4`, 'item', 'p5c_' + id2);
      if (p5CouncilCount() >= 4) toast('The council is ready. Call them at the speaking platform.', '', 'p5ready', 4400);
      save(); updateHUD();
    };
    if (id === 'rowan') {
      if (ch === 17) {
        if (!f.p3_acc_rowan) {
          startDialogue(P3_ACC_ROWAN, () => {
            f.p3_acc_rowan = true; Sound.pickup();
            toast(`Rowan will sign — signers ${p3AccordCount()}/3`, 'item', 'p3acc_rowan');
            save(); updateHUD();
          });
        } else if (p3AccordCount() < 3) ambient([L('Rowan', "I'm signed. Find Maren and Garrick, then we make it official at the platform.")]);
        else ambient([L('Rowan', "The parchment is ready on the platform whenever you are.")]);
      } else if (ch === 21) {
        if (!f.p4_council_rowan) {
          startDialogue(P4_COUNCIL_ROWAN, () => {
            f.p4_council_rowan = true; Sound.pickup();
            toast(`Rowan has spoken — council ${p4CouncilCount()}/3`, 'item', 'p4c_rowan');
            save(); updateHUD();
          });
        } else if (p4CouncilCount() < 3) ambient([L('Rowan', "Go hear from Aldric and Mira. Then address us all at the platform.")]);
        else ambient([L('Rowan', "We're all listening, Kael.")]);
      } else if (ch === 24) {
        if (f.maldrakeAbdicated) startDialogue(P5_ROWAN_END, () => finishChapter24());
        else ambient([L('Rowan', "The dungeon is beneath the castle. Go hear what Maldrake has to say. I'll keep the guard ready.")]);
      } else if (ch === 25) {
        if (!f.p5_council_rowan) {
          startDialogue(P5_COUNCIL_ROWAN, () => {
            f.p5_council_rowan = true; councilToast('rowan', 'Rowan');
          });
        } else if (p5CouncilCount() < 4) ambient([L('Rowan', "Garrick, Maren, Neris—let's get everyone together, then call the council from the platform.")]);
        else ambient([L('Rowan', "Everyone's here. Call the assembly.")]);
      } else {
        ambient([L('Rowan', "If you ever build a second castle... give me a heads-up first.")]);
      }
      return;
    }
    if (id === 'maren') {
      if (ch === 17) {
        if (!f.p3_acc_maren) {
          startDialogue(P3_ACC_MAREN, () => {
            f.p3_acc_maren = true; Sound.pickup();
            toast(`Maren will sign — signers ${p3AccordCount()}/3`, 'item', 'p3acc_maren');
            save(); updateHUD();
          });
        } else if (p3AccordCount() < 3) ambient([L('Maren', "I've signed. Find Rowan and Garrick.")]);
        else ambient([L('Maren', "The north is ready to sign. Let's make it official.")]);
      } else if (ch === 21) {
        ambient([L('Maren', "The north is watching, Kael. Speak plainly. We always do.")]);
      } else if (ch === 25) {
        if (!f.p5_council_maren) {
          startDialogue(P5_COUNCIL_MAREN, () => { f.p5_council_maren = true; councilToast('maren', 'Maren'); });
        } else ambient([L('Maren', "We're all here. Call the assembly.")]);
      } else ambient([L('Maren', "The north is with you, Kael.")]);
      return;
    }
    if (id === 'neris') {
      if (ch === 25) {
        if (!f.p5_council_neris) {
          startDialogue(P5_COUNCIL_NERIS, () => { f.p5_council_neris = true; councilToast('neris', 'Neris'); });
        } else ambient([L('Neris', "The lake is listening.")]);
      } else if (ch === 21) ambient([L('Neris', "The crown is safe with you, Kael. I can feel it from here.")]);
      else ambient([L('Neris', "The water remembers every promise. Keep this one.")]);
      return;
    }
    if (id === 'aldric') {
      if (ch === 21) {
        if (!f.p4_council_aldric) {
          startDialogue(P4_COUNCIL_ALDRIC, () => {
            f.p4_council_aldric = true; Sound.pickup();
            toast(`Aldric has spoken — council ${p4CouncilCount()}/3`, 'item', 'p4c_aldric');
            save(); updateHUD();
          });
        } else if (p4CouncilCount() < 3) ambient([L('Aldric', "Rowan and Mira are waiting to hear from you as well.")]);
        else ambient([L('Aldric', "The council awaits your words.")]);
      } else if (ch === 17) ambient([L('Aldric', "The north and the lake, joined by parchment instead of fire. The old kings would be astonished.")]);
      else if (ch === 25) ambient([L('Aldric', "Tomorrow the people speak. History rarely sounds so much like a crowd.")]);
      else ambient([L('Aldric', "The mountain keeps its secrets. We simply learn to listen.")]);
      return;
    }
    if (id === 'mira') {
      if (ch === 21) {
        if (!f.p4_council_mira) {
          startDialogue(P4_COUNCIL_MIRA, () => {
            f.p4_council_mira = true; Sound.pickup();
            toast(`Mira has spoken — council ${p4CouncilCount()}/3`, 'item', 'p4c_mira');
            save(); updateHUD();
          });
        } else if (p4CouncilCount() < 3) ambient([L('Mira', "Aldric and Rowan are waiting too. Then we hear you at the platform.")]);
        else ambient([L('Mira', "We're listening, Kael.")]);
      } else if (ch === 17) ambient([L('Mira', "I lit a lantern in the tower window! I knew you'd come home with good news.")]);
      else if (ch === 24) ambient([L('Mira', "Go talk to Maldrake. I'll be right here when you get back.")]);
      else if (ch === 25) ambient([L('Mira', "A whole assembly! Do you think they'll cheer for me too?")]);
      else ambient([L('Mira', "You're home, Kael. That's what matters.")]);
      return;
    }
    if (id === 'garrick') {
      if (ch === 17) {
        if (!f.p3_acc_garrick) {
          startDialogue(P3_ACC_GARRICK, () => {
            f.p3_acc_garrick = true; Sound.pickup();
            toast(`Garrick will sign — signers ${p3AccordCount()}/3`, 'item', 'p3acc_garrick');
            save(); updateHUD();
          });
        } else if (p3AccordCount() < 3) ambient([L('Garrick', "Go find the others. I'll be here.")]);
        else ambient([L('Garrick', "Let's put our names on that parchment.")]);
      } else if (ch === 25) {
        if (!f.p5_council_garrick) {
          startDialogue(P5_COUNCIL_GARRICK, () => { f.p5_council_garrick = true; councilToast('garrick', 'Garrick'); });
        } else ambient([L('Garrick', "The army is ready to hear from you.")]);
      } else if (ch === 21) ambient([L('Garrick', "The army stands with the council. Whatever you decide.")]);
      else ambient([L('Garrick', "The line is steady. They will hold, Kael.")]);
      return;
    }
    if (id === 'tessa') { ambient([L('Tessa', "The healers are ready and the kitchens are full. You look like you haven't slept.")]); return; }
    if (id === 'nia') { ambient([L('Nia', "The archers are hitting the target nine times out of ten. Give us a week and it will be ten.")]); return; }
    if (id === 'oren') { ambient([L('Oren', "Every soldier has a blade and every blade bears the New Dawn mark.")]); return; }
    if (id === 'mother') { ambient([L('Mother', "Whatever happens next, this is still your home. And I'm still proud of you.")]); return; }
    if (id === 'doran') { ambient([L('Doran', "If you need a crown that fits properly, come find me. The old one looks a bit fancy for my taste.")]); return; }
    if (id === 'elin') { ambient([L('Elin', "I'm already drawing roads for the northern towns. Wait until you see what stone roads look like in snow!")]); return; }
    if (id === 'bram') { ambient([L('Bram', "A feast for a king! I've got three hundred turnips and no regrets.")]); return; }
    if (id === 'guard') { ambient([L('Young Guard', "Long live New Dawn! Or... long may it dawn! Sorry, I'm new to the cheering part.")]); return; }
    if (id === 'messenger') { ambient([L('Messenger', "The roads are safer already, Kael. Word of your victories is spreading to every village.")]); return; }
    if (id === 'villager_a') { ambient([L('Villager', "That crown belongs to all of us. Don't you forget it, Kael.")]); return; }
    if (id === 'villager_b') { ambient([L('Villager', "You gave us a home. Now we're going to give you a kingdom.")]); return; }
    if (id === 'villager_c') { ambient([L('Villager', "Look at that banner. A golden sun on blue. I used to think flags were for kings. This one feels like it belongs to all of us.")]); return; }
    ambient([L('Villager', 'Good day to you, Kael.')]);
  }

  function talkDungeonLate(npc, ch, f) {
    const ambient = (lines) => startDialogue(lines, afterTalk);
    const id = npc.id;
    if (id === 'maldrake_prisoner') {
      if (ch === 24 && !f.maldrakeAbdicated) {
        startDialogue(P5_MALDRAKE_ABDICATION, () => {
          f.maldrakeAbdicated = true; Sound.door();
          toast('Maldrake has abdicated. Return to Rowan at Dawnspire.', 'item', 'abdicated', 4600);
          save(); updateHUD();
        });
      } else if (f.maldrakeAbdicated) {
        ambient([D('Maldrake', "Go on, boy. Let them choose. I would like to see what you build.")]);
      } else {
        ambient([D('Maldrake', "A king does not belong in a cage."), L('Kael', "A king who burns villages does. Your people will decide what comes next.")]);
      }
      return;
    }
    if (id === 'rowan') { ambient([L('Rowan', "I'll keep watch up here. Take your time.")]); return; }
    if (id === 'dungeon_guard') { ambient([L('Young Guard', "I never thought I'd see the day a king sat behind bars in New Dawn.")]); return; }
    ambient([L('Villager', 'These cells are quiet now.')]);
  }

  function talkCoronation(npc, ch, f) {
    const ambient = (lines) => startDialogue(lines, afterTalk);
    const id = npc.id;
    const markNight = (id2, name, lines) => {
      startDialogue(lines, () => {
        f['p6_night_' + id2] = true; Sound.pickup();
        const n = p6NightCount();
        toast(`Night before — ${name} (${n}/5)`, 'item', 'p6n_' + id2 + '_' + n);
        if (n >= 5) toast('Everyone is ready. Rest at the dais until dawn.', '', 'p6nightready', 4400);
        save(); updateHUD();
      });
    };
    const markDay = (id2, name, lines) => {
      startDialogue(lines, () => {
        f['p6_day_' + id2] = true; Sound.pickup();
        const n = p6DayCount();
        toast(`Voice of Eldoria — ${name} (${n}/5)`, 'item', 'p6d_' + id2 + '_' + n);
        if (n >= 5) toast('The realm is listening. Address them from the dais.', '', 'p6dayready', 4400);
        save(); updateHUD();
      });
    };

    if (ch === 26) {
      if (id === 'rowan') {
        if (!f.p6_night_rowan) markNight('rowan', 'Rowan', P6_NIGHT_ROWAN);
        else ambient([L('Rowan', "Get some sleep after this. You've got a kingdom to run tomorrow.")]);
        return;
      }
      if (id === 'mira') {
        if (!f.p6_night_mira) markNight('mira', 'Mira', P6_NIGHT_MIRA);
        else ambient([L('Mira', "I saved you a honey cake. Don't tell Rowan.")]);
        return;
      }
      if (id === 'mother') {
        if (!f.p6_night_mother) markNight('mother', 'Mother', P6_NIGHT_MOTHER);
        else ambient([L('Mother', "I'll be in the front row, Kael. Right where I've always been.")]);
        return;
      }
      if (id === 'aldric') {
        if (!f.p6_night_aldric) markNight('aldric', 'Aldric', P6_NIGHT_ALDRIC);
        else ambient([L('Aldric', "Rest, Kael. Tomorrow you will need a steady heart more than a sharp sword.")]);
        return;
      }
      if (id === 'garrick') {
        if (!f.p6_night_garrick) markNight('garrick', 'Garrick', P6_NIGHT_GARRICK);
        else ambient([L('Garrick', "The guard is set. No one will disturb your rest.")]);
        return;
      }
    }
    if (ch === 28) {
      if (id === 'maren') {
        if (!f.p6_day_maren) markDay('maren', 'Maren', P6_DAY_MAREN);
        else ambient([L('Maren', "The north is ready to build. Send the plans when you have them.")]);
        return;
      }
      if (id === 'neris') {
        if (!f.p6_day_neris) markDay('neris', 'Neris', P6_DAY_NERIS);
        else ambient([L('Neris', "The lake will remember this day.")]);
        return;
      }
      if (id === 'doran') {
        if (!f.p6_day_doran) markDay('doran', 'Doran', P6_DAY_DORAN);
        else ambient([L('Doran', "Back to the forge. A kingdom needs more than speeches.")]);
        return;
      }
      if (id === 'elin') {
        if (!f.p6_day_elin) markDay('elin', 'Elin', P6_DAY_ELIN);
        else ambient([L('Elin', "I've already drawn three school buildings!")]);
        return;
      }
      if (id === 'tessa') {
        if (!f.p6_day_tessa) markDay('tessa', 'Tessa', P6_DAY_TESSA);
        else ambient([L('Tessa', "Every healer in the realm knows your name now.")]);
        return;
      }
    }
    // Ambient lines for every other friend and villager, by chapter.
    if (id === 'rowan') {
      if (ch === 27) ambient([L('Rowan', "Go on, Kael. They're waiting for you.")]);
      else if (ch >= 29) ambient([L('Rowan', "King Kael. I'm never going to get used to that."), L('King Kael', "You'd better. You're my royal advisor now."), L('Rowan', "I want a raise.")]);
      else ambient([L('Rowan', "Look at this place. We really did it, didn't we?")]);
      return;
    }
    if (id === 'mira') {
      if (ch === 27) ambient([L('Mira', "Don't trip on the stairs!")]);
      else if (ch >= 29) ambient([L('Mira', "The castle has a library AND a garden AND a kitchen. And now it has a king who does the dishes.")]);
      else ambient([L('Mira', "I'm so proud of you, Kael.")]);
      return;
    }
    if (id === 'mother') {
      if (ch === 27) ambient([L('Mother', "My boy. My brave, stubborn boy.")]);
      else if (ch >= 29) ambient([L('Mother', "You'll always be my son before you're a king. Remember that."), L('King Kael', "Always, Ma.")]);
      else ambient([L('Mother', "I always knew you'd do something big. I just hoped it would come with grandchildren."), L('Kael', "Ma...")]);
      return;
    }
    if (id === 'aldric') {
      if (ch === 27) ambient([L('Aldric', "Kneel before the people, Kael. Not before a crown.")]);
      else if (ch >= 29) ambient([L('Aldric', "I have lived long enough to see a good king crowned. It is rarer than any lost forge.")]);
      else ambient([L('Aldric', "The Crown of Dawn is in good hands.")]);
      return;
    }
    if (id === 'garrick') {
      if (ch === 27) ambient([L('Garrick', "The guard is at attention. Say the word, King Kael.")]);
      else if (ch >= 29) ambient([L('Garrick', "Two hundred soldiers, and not one of them has to be ashamed of their banner.")]);
      else ambient([L('Garrick', "Tomorrow, we make history.")]);
      return;
    }
    if (id === 'maren') {
      if (ch >= 29) ambient([L('Maren', "The northern roads are already underway. The stone is on its way.")]);
      else ambient([L('Maren', "The north is watching, Kael. Make us proud.")]);
      return;
    }
    if (id === 'neris') {
      if (ch >= 29) ambient([L('Neris', "The lake is calm today. That's its way of saying well done.")]);
      else ambient([L('Neris', "The old crown suits this new morning.")]);
      return;
    }
    if (id === 'doran') {
      if (ch >= 29) ambient([L('Doran', "I'm working on a new set of royal armor. Something that doesn't weigh more than your arm.")]);
      else ambient([L('Doran', "This is the finest forge I've ever had. Thank you, Kael.")]);
      return;
    }
    if (id === 'elin') {
      if (ch >= 29) ambient([L('Elin', "The first school is going up in Brindlewood! Papa is already arguing about the roof.")]);
      else ambient([L('Elin', "I'm designing a new road already. Stone roads, straight as an arrow.")]);
      return;
    }
    if (id === 'bram') {
      if (ch >= 29) ambient([L('Bram', "A feast for a king! Three hundred turnips, forty loaves, and one very proud farmer.")]);
      else ambient([L('Bram', "The feast is ready! Have you seen the turnips? They really made it.")]);
      return;
    }
    if (id === 'tessa') {
      if (ch >= 29) ambient([L('Tessa', "The healers' guild is already training new students. No one will be turned away.")]);
      else ambient([L('Tessa', "The healers are ready and the kitchens are full.")]);
      return;
    }
    if (id === 'nia') ambient([L('Nia', "The archers are on the walls. Not because they have to be—because they want to be.")]);
    else if (id === 'oren') ambient([L('Oren', "Every blade in the realm carries the New Dawn mark now. I'm running out of steel.")]);
    else if (id === 'guard') ambient([L('Young Guard', "I stood on the wall through the war. Now I get to stand here and watch a coronation. Best duty ever.")]);
    else if (id === 'messenger') ambient([L('Messenger', "I've carried news all my life. This is the first time I've carried good news this big.")]);
    else if (id === 'villager_a') ambient([L('Villager', "A king who built roads and schools before a throne. Who would have thought?")]);
    else if (id === 'villager_b') ambient([L('Villager', "I remember when New Dawn was three cabins and a stubborn boy. Look at it now.")]);
    else if (id === 'villager_c') ambient([L('Villager', "The golden sun on blue. It belongs to all of us.")]);
    else if (id === 'villager_d') ambient([L('Villager', "We came from the northern villages. Now this is home.")]);
    else if (id === 'villager_e') ambient([L('Villager', "My children will grow up in a kingdom without a war. That's enough for me.")]);
    else ambient([L('Villager', "Long live King Kael!")]);
  }

  function pickupResource(r) {
    if (inputLock || dialogue.active) return;
    const f = state.flags;
    if (f.picked[r.key]) return;
    f.picked[r.key] = true;
    Sound.pickup();
    spawnPickupBurst(r.x, r.y - 16, r.kind === 'wood' ? '#ffd884' : '#dbe8f2');
    const w = campWood(), s = campStone();
    if (r.kind === 'wood') toast(`Picked up wood — ${w}/3`, 'item', 'wood' + w);
    else toast(`Picked up stone — ${s}/2`, 'item', 'stone' + s);
    if (w >= 3 && s >= 2) toast('We have enough supplies! Talk to Rowan.', '', 'ready', 3500);
    save();
    updateHUD();
    interactTarget = null;
    hideInteractPrompt();
    updateTouchActionLabel();
  }

  function pickupBlueprint(b) {
    if (inputLock || dialogue.active) return;
    const f = state.flags;
    if (f.picked[b.key]) return;
    f.picked[b.key] = true;
    Sound.pickup();
    spawnPickupBurst(b.x, b.y - 34, '#8ff2ee');
    const n = blueprints();
    if (n >= 3) toast('All three blueprints recovered! Return to the forge gate.', 'item', 'bp3', 3500);
    else toast(`Ancient blueprint recovered — ${n}/3`, 'item', 'bp' + n);
    save();
    updateHUD();
    interactTarget = null;
    hideInteractPrompt();
    updateTouchActionLabel();
  }

  function pickupRelic(r) {
    if (inputLock || dialogue.active) return;
    const f = state.flags;
    if (f.picked[r.key]) return;
    f.picked[r.key] = true;
    Sound.pickup();
    spawnPickupBurst(r.x, r.y - 30, r.color || '#ffe27a');
    const prefix = r.key.startsWith('p3_banner_') ? 'p3_banner_' : (r.key.startsWith('p3_order_') ? 'p3_order_' : (r.key.startsWith('p4_charm_') ? 'p4_charm_' : 'p4_sigil_'));
    const n = countPickedPrefix(prefix);
    if (prefix === 'p3_banner_') {
      toast(`Ashvale Banner recovered — ${n}/3`, 'item', 'p3b' + n);
      if (n >= 3) toast('All three banners found! Return to Maren at the square.', '', 'p3bready', 3600);
    } else if (prefix === 'p3_order_') {
      toast(`Sealed order recovered — ${n}/3`, 'item', 'p3o' + n);
      if (n >= 3) toast('All three sealed orders found! Bring them to Maren.', '', 'p3oready', 3600);
    } else if (prefix === 'p4_charm_') {
      toast(`Tide Charm recovered — ${n}/3`, 'item', 'p4c' + n);
      if (n >= 3) toast('All three Tide Charms found! Bring them to Neris at the dock.', '', 'p4cready', 3600);
    } else {
      toast(`Tide Sigil claimed — ${n}/3`, 'item', 'p4s' + n);
      if (n >= 3) toast('All three Tide Sigils claimed! Go to the Crown Pedestal.', '', 'p4sready', 3800);
    }
    save();
    updateHUD();
    interactTarget = null;
    hideInteractPrompt();
    updateTouchActionLabel();
  }

  function lightBeacon(b) {
    if (inputLock || dialogue.active) return;
    const f = state.flags;
    if (f.picked[b.key]) return;
    f.picked[b.key] = true;
    Sound.pickup();
    spawnPickupBurst(b.x, b.y - 76, '#ffd66b');
    const n = countPickedPrefix('p5_beacon_');
    toast(`Storm Beacon lit — ${n}/3`, 'item', 'p5b' + n);
    if (n >= 3) toast('All three Storm Beacons blaze! Report to Garrick at the harbor.', '', 'p5bready', 4200);
    save();
    updateHUD();
    interactTarget = null;
    hideInteractPrompt();
    updateTouchActionLabel();
  }

  function pickupDawnlight(d) {
    const f = state.flags;
    if (!f.dawnlights) f.dawnlights = {};
    if (f.dawnlights[d.key]) return;
    f.dawnlights[d.key] = true;
    const n = dawnlightCount();
    Sound.pickup();
    spawnPickupBurst(d.x, d.y - 18, '#ffe27a');
    if (n >= 200) {
      toast('All 200 Dawnlights found! The dawn is complete.', 'item', 'dl200', 6000);
      Sound.fanfare();
    } else if (n === 50 || n === 100 || n === 150) {
      toast(`Dawnlights — ${n} / 200`, 'item', 'dlmile' + n, 3200);
    } else {
      toast(`Dawnlight collected — ${n} / 200`, 'item', 'dl', 900);
    }
    save();
    updateHUD();
  }

  function collectNearbyDawnlights() {
    if (!world || !world.dawnlights || !state.flags.dawnlights) return;
    for (const d of world.dawnlights) {
      if (state.flags.dawnlights[d.key]) continue;
      if (dist(player.x, player.y - 8, d.x, d.y - 16) < 34) pickupDawnlight(d);
    }
  }

  // ==========================================================
  // 19. AREA LOADING, FOLLOWERS & PLAYER STATE
  // ==========================================================
  let sceneFlags = {};
  let mountainDoorAnim = 0;
  let mountainDoorTarget = 0;
  let cellLockAnim = 0;
  let lastAreaKey = '';

  function placePlayer(x, y, dir) {
    player.x = x; player.y = y; player.dir = dir || 'down';
    player.moving = false; player.frame = 0; player.animTime = 0;
  }

  function startFollower() {
    follower.active = true;
    follower.history = [
      { x: player.x - 12, y: player.y + 4 },
      { x: player.x - 24, y: player.y + 8 },
      { x: player.x - 34, y: player.y + 10 },
    ];
    follower.x = player.x - 30;
    follower.y = player.y + 7;
    follower.dir = 'right';
    follower.frame = 0;
    follower.animTime = 0;
  }

  function resetFollowerForState() {
    if (state.chapter === 2 && state.areaId === 'brindlewood' && state.flags.foundMira && !state.flags.escaped) {
      startFollower();
      follower.history = [];
    } else {
      follower.active = false;
      follower.history = [];
    }
  }

  function loadAreaForState() {
    const key = currentAreaKey();
    world = getArea(key);
    lastAreaKey = key;
    sceneFlags = {};
    mountainDoorAnim = 0;
    mountainDoorTarget = 0;
    cellLockAnim = state.flags.kingImprisoned ? 1 : 0;
    particles = [];
    floatTexts = [];
    interactTarget = null;
    cam.x = clamp(player.x - VIEW_W / 2, 0, Math.max(0, world.w - VIEW_W));
    cam.y = clamp(player.y - VIEW_H / 2 - 18, 0, Math.max(0, world.h - VIEW_H));
    resetFollowerForState();
    hideInteractPrompt();
  }

  function fallbackSpawn() {
    if (state.areaId === 'brindlewood') return { x: T(6), y: T(12.9), dir: 'down' };
    if (state.areaId === 'mountain') return { x: T(4.2), y: T(18.5), dir: 'right' };
    if (state.areaId === 'lostforge') return { x: T(14), y: T(15.35), dir: 'up' };
    if (state.areaId === 'blackspire') return { x: T(15), y: T(14.8), dir: 'up' };
    if (state.areaId === 'dungeon') return { x: T(11), y: T(11.4), dir: 'up' };
    if (state.areaId === 'ashvale') return { x: T(6.8), y: T(13.0), dir: 'down' };
    if (state.areaId === 'frostgate') return { x: T(6.2), y: T(12.8), dir: 'right' };
    if (state.areaId === 'lakeshore') return { x: T(6.8), y: T(13.0), dir: 'down' };
    if (state.areaId === 'sunken') return { x: T(15), y: T(15.2), dir: 'up' };
    if (state.areaId === 'stormcoast') return { x: T(6.6), y: T(13.0), dir: 'right' };
    if (state.flags.part6Started) return { x: T(17), y: T(13.55), dir: 'up' };
    if (state.flags.castleBuilt) return { x: T(17), y: T(13.15), dir: 'up' };
    if (state.chapter <= 3) return { x: T(15.2), y: T(13.6), dir: 'down' };
    if (state.flags.battleWon && state.chapter === 6) return { x: T(25.2), y: T(14.25), dir: 'up' };
    return { x: T(17), y: T(14.1), dir: 'up' };
  }

  function clearMoveKeys() {
    ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].forEach((k) => { keys[k] = false; });
    touchDir.up = touchDir.down = touchDir.left = touchDir.right = false;
    document.querySelectorAll('.dpad__btn').forEach((b) => b.classList.remove('is-pressed'));
  }

  // ==========================================================
  // 20. HUD, TOASTS & PROMPTS
  // ==========================================================
  function toast(text, type, key, cooldownMs) {
    const now = performance.now();
    if (key && toastCooldowns[key] && now - toastCooldowns[key] < (cooldownMs || 2500)) return;
    if (key) toastCooldowns[key] = now;
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' toast--' + type : '');
    el.textContent = text;
    dom.toasts.appendChild(el);
    while (dom.toasts.children.length > 3) dom.toasts.removeChild(dom.toasts.firstChild);
    schedule(() => { el.classList.add('is-out'); schedule(() => el.remove(), 400); }, 2900);
  }

  function updateSoundButton() {
    const muted = Sound.isMuted();
    dom.soundIcon.textContent = muted ? '×' : '♪';
    dom.soundLabel.textContent = muted ? 'Sound Off' : 'Sound On';
  }

  function updateHUD() {
    if (!state.started) return;
    const key = currentAreaKey();
    const ch = CHAPTERS[state.chapter] || CHAPTERS[1];
    const obj = getObjective();
    dom.hudChapterNum.textContent = ch.label;
    dom.hudChapterTitle.textContent = ch.title;
    dom.hudObjective.textContent = obj.text;
    dom.hudArea.textContent = 'Eldoria';
    dom.areaName.textContent = world ? world.name : '';
    dom.journalQuestTitle.textContent = `${ch.label} · ${ch.title}`;
    dom.journalQuestText.textContent = obj.text;
    let chips = '';
    if (state.chapter === 3 && key === 'newdawn_camp') {
      chips += `<span class="chip chip--wood">WOOD <b>${campWood()}/3</b></span><span class="chip chip--stone">STONE <b>${campStone()}/2</b></span>`;
    }
    if (key === 'lostforge') chips += `<span class="chip chip--blueprint">BLUEPRINTS <b>${blueprints()}/3</b></span>`;
    if (key === 'newdawn_dawnspire' && state.chapter === 8) chips += `<span class="chip chip--friends">FRIENDS <b>${friendCount()}/5</b></span>`;
    if (state.chapter === 11 && state.flags.kingCaptured) chips += `<span class="chip chip--king">KING <b>${state.flags.kingImprisoned ? 'IMPRISONED' : 'CAPTIVE'}</b></span>`;
    if (key === 'newdawn_dawnspire' && state.chapter === 12) chips += `<span class="chip chip--army">RECRUITS <b>${recruitCount()}/4</b></span>`;
    if (key === 'newdawn_dawnspire' && state.chapter >= 13) chips += `<span class="chip chip--army">ARMY <b>READY</b></span>`;
    if (state.chapter >= 14) {
      chips += `<span class="chip chip--dawn">DAWNLIGHTS <b>${dawnlightCount()}/200</b></span>`;
      if (state.chapter === 14) chips += `<span class="chip chip--relic">BANNERS <b>${countPickedPrefix('p3_banner_')}/3</b></span>`;
      if (state.chapter === 15) chips += `<span class="chip chip--relic">WITNESSES <b>${p3WitnessCount()}/3</b></span>`;
      if (state.chapter === 16) chips += `<span class="chip chip--relic">ORDERS <b>${countPickedPrefix('p3_order_')}/3</b></span>`;
      if (state.chapter === 17) chips += `<span class="chip chip--friends">SIGNERS <b>${p3AccordCount()}/3</b></span>`;
      if (state.chapter === 18) chips += `<span class="chip chip--relic">CHARMS <b>${countPickedPrefix('p4_charm_')}/3</b></span>`;
      if (state.chapter === 19 || state.chapter === 20) chips += `<span class="chip chip--relic">SIGILS <b>${countPickedPrefix('p4_sigil_')}/3</b></span>`;
      if (state.chapter === 20 && state.flags.crownFound) chips += `<span class="chip chip--crown">CROWN <b>RECOVERED</b></span>`;
      if (state.chapter === 21) chips += `<span class="chip chip--friends">COUNCIL <b>${p4CouncilCount()}/3</b></span>`;
      if (state.chapter === 22) chips += `<span class="chip chip--storm">BEACONS <b>${countPickedPrefix('p5_beacon_')}/3</b></span>`;
      if (state.chapter === 23) chips += `<span class="chip chip--storm">STORM LEGION <b>INCOMING</b></span>`;
      if (state.chapter === 24 && state.flags.maldrakeAbdicated) chips += `<span class="chip chip--crown">MALDRAKE <b>ABDICATED</b></span>`;
      if (state.chapter === 25) chips += `<span class="chip chip--friends">LEADERS <b>${p5CouncilCount()}/4</b></span>`;
      if (state.chapter === 26) chips += `<span class="chip chip--friends">FRIENDS <b>${p6NightCount()}/5</b></span>`;
      if (state.chapter === 27) chips += `<span class="chip chip--crown">CORONATION <b>AT DAWN</b></span>`;
      if (state.chapter === 28) chips += `<span class="chip chip--friends">VOICES <b>${p6DayCount()}/5</b></span>`;
      if (state.chapter >= 27 && state.flags.kingCrowned) chips += `<span class="chip chip--crown">KING KAEL <b>OF NEW DAWN</b></span>`;
    }
    dom.hudChips.innerHTML = chips;
    updateTouchActionLabel();
  }

  function refreshAfterAreaChange() {
    if (!world) return;
    updateHUD();
    updateInteractTarget();
  }

  function hideInteractPrompt() {
    dom.interactPrompt.classList.add('is-hidden');
  }

  function updateTouchVisibility() {
    const show = state.started && mode !== 'title' && dom.titleScreen.classList.contains('is-hidden') && dom.endingScreen.classList.contains('is-hidden') && !leaderboardOpen;
    dom.touchControls.classList.toggle('is-hidden', !show);
  }

  function updateTouchActionLabel() {
    let label = 'TALK';
    if (dialogue.active) label = 'NEXT';
    else if (mode === 'battle') label = (battle && (battle.failed || battle.result)) ? 'WAIT' : 'STRIKE';
    else if (interactTarget) {
      const k = interactTarget.kind;
      if (k === 'talk') label = 'TALK';
      else if (k === 'take') label = 'TAKE';
      else if (k === 'read') label = 'READ';
      else if (k === 'rally') label = 'RALLY';
      else label = 'GO';
    } else {
      label = 'LOOK';
    }
    dom.touchAction.textContent = label;
  }

  function updateInteractTarget() {
    if (mode !== 'explore' || !world || !state.started || !canControl()) {
      interactTarget = null;
      hideInteractPrompt();
      updateTouchActionLabel();
      return;
    }
    const list = getInteractables();
    let best = null, bestScore = Infinity;
    for (const it of list) {
      const d = dist(player.x, player.y, it.x, it.y);
      if (d <= (it.r || 72) && d < bestScore) { best = it; bestScore = d; }
    }
    interactTarget = best;
    if (best) {
      dom.interactText.textContent = best.label;
      dom.interactPrompt.classList.remove('is-hidden');
    } else {
      dom.interactPrompt.classList.add('is-hidden');
    }
    updateTouchActionLabel();
  }

  function interactTargetAction() {
    if (!interactTarget || dialogue.active || inputLock) return;
    const fn = interactTarget.action;
    if (typeof fn === 'function') fn();
  }

  // ==========================================================
  // 21. TRANSITIONS, CHAPTER CARDS & MONTAGE
  // ==========================================================
  function fadeOut(cb) {
    clearMoveKeys();
    inputLock = true;
    dom.fade.classList.remove('is-montage');
    dom.fadeText.classList.remove('is-show');
    dom.fadeText.textContent = '';
    dom.fade.classList.add('is-on');
    dom.fade.setAttribute('aria-hidden', 'false');
    hideInteractPrompt();
    schedule(cb, 430);
  }

  function fadeIn() {
    dom.fade.classList.remove('is-on');
    dom.fade.setAttribute('aria-hidden', 'true');
  }

  function showChapterCard(num, cb) {
    const c = CHAPTERS[num];
    clearMoveKeys();
    inputLock = true;
    dom.cardEyebrow.textContent = c.label;
    dom.cardTitle.textContent = c.title;
    dom.cardSub.textContent = c.sub;
    dom.chapterCard.classList.add('is-on');
    dom.chapterCard.setAttribute('aria-hidden', 'false');
    hideInteractPrompt();
    Sound.card();
    schedule(() => {
      dom.chapterCard.classList.remove('is-on');
      dom.chapterCard.setAttribute('aria-hidden', 'true');
      schedule(() => { if (cb) cb(); }, 460);
    }, 2350);
  }

  function showMontage(lines, done) {
    clearMoveKeys();
    inputLock = true;
    hideInteractPrompt();
    dom.fade.classList.add('is-on');
    dom.fade.setAttribute('aria-hidden', 'false');
    dom.fadeText.classList.remove('is-show');
    dom.fadeText.textContent = '';
    const step = 1500;
    lines.forEach((text, i) => {
      schedule(() => { dom.fadeText.classList.remove('is-show'); }, 440 + i * step);
      schedule(() => { dom.fadeText.textContent = text; dom.fadeText.classList.add('is-show'); }, 800 + i * step);
    });
    schedule(() => { if (done) done(); }, 800 + lines.length * step + 450);
  }

  function screenShake(duration, mag) {
    shake.time = duration; shake.duration = duration; shake.mag = mag;
  }

  function finishChapter1() {
    showChapterCard(2, () => {
      fadeOut(() => {
        state.chapter = 2;
        state.areaId = 'brindlewood';
        placePlayer(T(6), T(12.9), 'down');
        loadAreaForState();
        refreshAfterAreaChange();
        save();
        screenShake(0.7, 10);
        Sound.boom();
        schedule(() => {
          fadeIn();
          inputLock = false;
          startDialogue(NIGHT_INTRO, () => { save(); updateHUD(); });
        }, 90);
      });
    });
  }

  function startGateCutscene() {
    if (sceneFlags.gateCutscene || dialogue.active || inputLock) return;
    sceneFlags.gateCutscene = true;
    state.stats.talks += 1;
    inputLock = false;
    startDialogue(GATE_CUTSCENE, () => finishChapter2());
  }

  function finishChapter2() {
    follower.active = false;
    showChapterCard(3, () => {
      fadeOut(() => {
        state.chapter = 3;
        state.flags.escaped = true;
        state.areaId = 'newdawn';
        placePlayer(T(15.2), T(13.6), 'down');
        loadAreaForState();
        refreshAfterAreaChange();
        save();
        schedule(() => {
          fadeIn();
          inputLock = false;
          startDialogue(CAMP_INTRO, () => { save(); updateHUD(); });
        }, 90);
      });
    });
  }

  function finishCampTransition() {
    showChapterCard(4, () => {
      fadeOut(() => {
        state.chapter = 4;
        state.flags.campTalked = true;
        state.areaId = 'newdawn';
        placePlayer(T(17), T(14.05), 'up');
        loadAreaForState();
        refreshAfterAreaChange();
        save();
        schedule(() => {
          fadeIn();
          inputLock = false;
          startDialogue(CH4_INTRO, () => { save(); updateHUD(); });
        }, 90);
      });
    });
  }

  function startRallyCutscene() {
    if (dialogue.active || inputLock) return;
    state.stats.talks += 1;
    startDialogue(RALLY_LINES, () => finishRally());
  }

  function finishRally() {
    state.flags.rallyDone = true;
    showChapterCard(5, () => {
      fadeOut(() => {
        state.chapter = 5;
        state.areaId = 'newdawn';
        placePlayer(T(17), T(14.1), 'up');
        loadAreaForState();
        refreshAfterAreaChange();
        save();
        schedule(() => {
          fadeIn();
          inputLock = false;
          startDialogue(THRONE_LINES, () => {
            save();
            updateHUD();
            toast('Find Rowan at the watchtower.', 'warn', 'towerhint', 4500);
          });
        }, 90);
      });
    });
  }

  function finishChapter5() {
    showChapterCard(6, () => {
      fadeOut(() => {
        state.chapter = 6;
        state.areaId = 'newdawn';
        placePlayer(T(17), T(14.1), 'up');
        loadAreaForState();
        refreshAfterAreaChange();
        save();
        schedule(() => {
          fadeIn();
          inputLock = false;
          startDialogue(CH6_INTRO, () => { save(); updateHUD(); });
        }, 90);
      });
    });
  }

  function finishChapter6End() {
    state.chapter = 7;
    save();
    showChapterCard(7, () => {
      inputLock = false;
      updateHUD();
      startDialogue([N('A few days later, a stranger in a grey cloak arrived at New Dawn.')], () => { save(); updateHUD(); });
    });
  }

  function enterMountain() {
    if (sceneFlags.enteringMountain) return;
    sceneFlags.enteringMountain = true;
    Sound.door();
    fadeOut(() => {
      state.areaId = 'mountain';
      placePlayer(T(4.2), T(18.5), 'right');
      loadAreaForState();
      refreshAfterAreaChange();
      save();
      schedule(() => {
        fadeIn();
        inputLock = false;
        toast('Find the hidden door behind the waterfall.', 'warn', 'fallhint', 3800);
      }, 90);
    });
  }

  function startForgeDoorCutscene() {
    if (sceneFlags.doorCutscene || dialogue.active || inputLock) return;
    sceneFlags.doorCutscene = true;
    state.stats.talks += 1;
    inputLock = false;
    startDialogue(DOOR_CUTSCENE, () => finishDoor());
  }

  function finishDoor() {
    state.flags.forgeDoorOpen = true;
    showChapterCard(8, () => {
      fadeOut(() => {
        state.chapter = 8;
        state.areaId = 'lostforge';
        placePlayer(T(14), T(15.35), 'up');
        loadAreaForState();
        refreshAfterAreaChange();
        save();
        schedule(() => {
          fadeIn();
          inputLock = false;
          startDialogue(LOSTFORGE_INTRO, () => { save(); updateHUD(); });
        }, 90);
      });
    });
  }

  function interactForgeGate() {
    if (inputLock || dialogue.active) return;
    if (blueprints() < 3) {
      state.stats.talks += 1;
      startDialogue([
        L('Rowan', 'Not yet. There are still blueprints hidden in these workshops—I can feel it.'),
        L('Kael', 'Then we keep looking.'),
      ], afterTalk);
      return;
    }
    returnFromForge();
  }

  function returnFromForge() {
    clearMoveKeys();
    inputLock = true;
    showMontage(FORGE_MONTAGE, () => {
      dom.fadeText.classList.remove('is-show');
      dom.fadeText.textContent = '';
      state.flags.castleBuilt = true;
      state.areaId = 'newdawn';
      placePlayer(T(17), T(13.15), 'up');
      loadAreaForState();
      refreshAfterAreaChange();
      save();
      schedule(() => {
        fadeIn();
        inputLock = false;
        startDialogue(DAWNSPIRE_INTRO, () => {
          markFriend('mira');
          save();
          updateHUD();
        });
      }, 180);
    });
  }

  // ==========================================================
  // 21.5 PART II — THE KING'S WAR, THE CAPTIVE KING & THE ARMY
  // ==========================================================
  function startPartTwo() {
    if (endingOpen) hideEnding();
    if (dialogue.active || inputLock) return;
    clearMoveKeys();
    state.flags.part2Started = true;
    state.chapter = 10;
    state.areaId = 'newdawn';
    showChapterCard(10, () => {
      fadeOut(() => {
        placePlayer(T(17), T(13.15), 'up');
        loadAreaForState();
        refreshAfterAreaChange();
        save();
        schedule(() => {
          fadeIn();
          inputLock = false;
          startDialogue(PART2_INTRO, () => { save(); updateHUD(); });
        }, 90);
      });
    });
  }

  function enterBlackspire() {
    if (sceneFlags.enteringBlackspire || mode !== 'explore') return;
    sceneFlags.enteringBlackspire = true;
    Sound.door();
    fadeOut(() => {
      state.areaId = 'blackspire';
      placePlayer(T(15), T(14.8), 'up');
      loadAreaForState();
      refreshAfterAreaChange();
      save();
      schedule(() => {
        fadeIn();
        inputLock = false;
        startDialogue(BLACKSPIRE_ARRIVAL, () => { save(); updateHUD(); });
      }, 90);
    });
  }

  function enterDungeon() {
    if (inputLock || dialogue.active || mode !== 'explore') return;
    Sound.door();
    fadeOut(() => {
      state.areaId = 'dungeon';
      placePlayer(T(11), T(11.4), 'up');
      loadAreaForState();
      refreshAfterAreaChange();
      save();
      schedule(() => {
        fadeIn();
        inputLock = false;
        updateHUD();
      }, 90);
    });
  }

  function leaveDungeon() {
    if (inputLock || dialogue.active || mode !== 'explore') return;
    Sound.door();
    fadeOut(() => {
      state.areaId = 'newdawn';
      placePlayer(T(17), T(12.35), 'up');
      loadAreaForState();
      refreshAfterAreaChange();
      save();
      schedule(() => {
        fadeIn();
        inputLock = false;
        if (state.chapter === 11 && state.flags.kingImprisoned) {
          toast('Tell Rowan that King Maldrake is imprisoned.', 'warn', 'tellrowan', 4000);
        } else if (state.chapter === 24 && state.flags.maldrakeAbdicated) {
          toast('Tell Rowan what Maldrake decided.', 'warn', 'tellrowan24', 4200);
        }
        updateHUD();
      }, 90);
    });
  }

  function finishChapter10() {
    state.chapter = 11;
    save();
    showChapterCard(11, () => {
      inputLock = false;
      refreshAfterAreaChange();
      updateTouchVisibility();
      updateHUD();
      toast('Take King Maldrake to the dungeon beneath Dawnspire.', 'warn', 'dungeonhint', 4400);
    });
  }

  function finishChapter11() {
    state.chapter = 12;
    save();
    showChapterCard(12, () => {
      fadeOut(() => {
        state.areaId = 'newdawn';
        placePlayer(T(17), T(13.3), 'up');
        loadAreaForState();
        refreshAfterAreaChange();
        save();
        schedule(() => {
          fadeIn();
          inputLock = false;
          startDialogue(NEWCOMERS_INTRO, () => { save(); updateHUD(); });
        }, 90);
      });
    });
  }

  function finishPartTwo() {
    state.flags.armyFormed = true;
    state.chapter = 13;
    save();
    showChapterCard(13, () => {
      inputLock = false;
      refreshAfterAreaChange();
      updateTouchVisibility();
      updateHUD();
      startDialogue(PART2_EPILOGUE_LINES, () => {
        save();
        updateHUD();
        showEnding('act2');
      });
    });
  }

  // ==========================================================
  // 21.6 PARTS III–VI — TRANSITIONS, PUZZLES & CORONATION
  // ==========================================================
  function changeLocationChapter(chapterNum, areaId, px, py, dir, introLines, onDone) {
    clearMoveKeys();
    inputLock = true;
    fadeOut(() => {
      state.chapter = chapterNum;
      state.areaId = areaId;
      placePlayer(px, py, dir);
      loadAreaForState();
      refreshAfterAreaChange();
      save();
      fadeIn();
      updateTouchVisibility();
      updateHUD();
      showChapterCard(chapterNum, () => {
        inputLock = false;
        refreshAfterAreaChange();
        updateTouchVisibility();
        updateHUD();
        if (introLines && introLines.length) startDialogue(introLines, onDone || (() => { save(); updateHUD(); }));
        else if (onDone) onDone();
      });
    });
  }

  function showStoryChapter(chapterNum, after) {
    state.chapter = chapterNum;
    save();
    showChapterCard(chapterNum, () => {
      inputLock = false;
      refreshAfterAreaChange();
      updateTouchVisibility();
      updateHUD();
      if (after) after();
    });
  }

  function startPartThree() {
    if (endingOpen) hideEnding();
    if (dialogue.active || inputLock) return;
    state.flags.castleBuilt = true;
    state.flags.armyFormed = true;
    state.flags.kingCaptured = true;
    state.flags.kingImprisoned = true;
    state.flags.part3Started = true;
    changeLocationChapter(14, 'ashvale', T(6.8), T(13.0), 'down', PART3_INTRO);
  }

  function startPartFour() {
    if (endingOpen) hideEnding();
    if (dialogue.active || inputLock) return;
    state.flags.castleBuilt = true;
    state.flags.part4Started = true;
    changeLocationChapter(18, 'lakeshore', T(6.8), T(13.0), 'down', PART4_INTRO);
  }

  function startPartFive() {
    if (endingOpen) hideEnding();
    if (dialogue.active || inputLock) return;
    state.flags.castleBuilt = true;
    state.flags.armyFormed = true;
    state.flags.kingCaptured = true;
    state.flags.kingImprisoned = true;
    state.flags.part5Started = true;
    changeLocationChapter(22, 'stormcoast', T(6.6), T(13.0), 'right', PART5_INTRO);
  }

  function startPartSix() {
    if (endingOpen) hideEnding();
    if (dialogue.active || inputLock) return;
    state.flags.castleBuilt = true;
    state.flags.part6Started = true;
    changeLocationChapter(26, 'newdawn', T(17), T(13.55), 'up', PART6_INTRO);
  }

  function finishChapter14() {
    changeLocationChapter(15, 'frostgate', T(6.2), T(12.8), 'right', P3_FROSTGATE_INTRO);
  }

  function finishChapter15() {
    showStoryChapter(16, () => {
      toast('Find the three sealed orders hidden around Frostgate.', 'warn', 'p3orderhint', 4400);
    });
  }

  function finishChapter16() {
    changeLocationChapter(17, 'newdawn', T(17), T(13.6), 'up', P3_RETURN_INTRO);
  }

  function signAccord() {
    if (inputLock || dialogue.active || state.chapter !== 17 || p3AccordCount() < 3) return;
    startDialogue(P3_ACCORD_SIGN, () => {
      state.flags.part3Done = true;
      finishPartThree();
    });
  }

  function finishPartThree() {
    state.chapter = 17;
    save();
    showEnding('part3');
  }

  function descendSunken() {
    if (inputLock || dialogue.active || mode !== 'explore' || !state.flags.p4_stairOpen) return;
    Sound.door();
    const nextCh = state.flags.p4_sigilsPlaced ? 20 : 19;
    changeLocationChapter(nextCh, 'sunken', T(15), T(15.2), 'up', nextCh === 19 ? P4_SUNKEN_INTRO : []);
  }

  function inspectPedestal() {
    if (inputLock || dialogue.active) return;
    const n = countPickedPrefix('p4_sigil_');
    if (n < 3) startDialogue(P4_PEDESTAL_LOCKED, afterTalk);
    else if (!state.flags.p4_sigilsPlaced) placeSigils();
    else if (!state.flags.crownFound) takeCrown();
    else startDialogue([N('The three sigils hum softly in their sockets. A warm light lingers on the empty cushion where the Crown of Dawn rested.')], afterTalk);
  }

  function placeSigils() {
    if (inputLock || dialogue.active) return;
    const f = state.flags;
    if (f.p4_sigilsPlaced) return;
    if (countPickedPrefix('p4_sigil_') < 3) { startDialogue(P4_PEDESTAL_LOCKED, afterTalk); return; }
    Sound.pickup();
    startDialogue(P4_SIGILS_LINES, () => {
      f.p4_sigilsPlaced = true;
      f.p4_keeperSpoken = true;
      Sound.fanfare();
      screenShake(0.35, 5);
      spawnPickupBurst(T(15), T(6.4), '#8ff2ee');
      save();
      finishChapter19();
    });
  }

  function finishChapter19() {
    showStoryChapter(20, () => {
      toast('Take the Crown of Dawn from the pedestal.', 'warn', 'crownhint', 4400);
    });
  }

  function takeCrown() {
    if (inputLock || dialogue.active) return;
    const f = state.flags;
    if (!f.p4_sigilsPlaced || f.crownFound) return;
    startDialogue(P4_CROWN_LINES, () => {
      f.crownFound = true;
      Sound.fanfare();
      spawnPickupBurst(T(15), T(6.4), '#ffe27a');
      toast('The Crown of Dawn has been recovered!', 'item', 'crownfound', 5000);
      save();
      updateHUD();
    });
  }

  function leaveSunken() {
    if (inputLock || dialogue.active || mode !== 'explore') return;
    Sound.door();
    if (state.flags.crownFound && state.chapter <= 20) {
      changeLocationChapter(21, 'newdawn', T(17), T(13.2), 'up', P4_RETURN_LINES);
      return;
    }
    clearMoveKeys();
    inputLock = true;
    fadeOut(() => {
      state.areaId = 'lakeshore';
      placePlayer(T(29.0), T(12.1), 'left');
      loadAreaForState();
      refreshAfterAreaChange();
      save();
      fadeIn();
      inputLock = false;
      updateTouchVisibility();
      updateHUD();
      schedule(() => { updateHUD(); updateTouchVisibility(); }, 80);
    });
  }

  function addressCouncil() {
    if (inputLock || dialogue.active || state.chapter !== 21 || p4CouncilCount() < 3) return;
    startDialogue(P4_COUNCIL_LINES, () => {
      state.flags.part4Done = true;
      finishPartFour();
    });
  }

  function finishPartFour() {
    state.chapter = 21;
    save();
    showEnding('part4');
  }

  function finishChapter22() {
    showStoryChapter(23, () => {
      toast('Confront General Vargan at the harbor.', 'warn', 'varganhint', 4400);
    });
  }

  function enterAfterStorm() {
    changeLocationChapter(24, 'newdawn', T(17), T(13.2), 'up', P5_AFTER_BATTLE_LINES);
  }

  function finishChapter24() {
    showStoryChapter(25, () => {
      toast('Gather Garrick, Maren, Neris, and Rowan in the courtyard.', 'warn', 'p5councilhint', 4400);
    });
  }

  function callFinalCouncil() {
    if (inputLock || dialogue.active || state.chapter !== 25 || p5CouncilCount() < 4) return;
    startDialogue(P5_COUNCIL_LINES, () => {
      state.flags.part5Done = true;
      finishPartFive();
    });
  }

  function finishPartFive() {
    state.chapter = 25;
    save();
    showEnding('part5');
  }

  function restAtDais() {
    if (inputLock || dialogue.active) return;
    if (state.chapter !== 26) return;
    if (p6NightCount() < 5) {
      startDialogue([
        L('Kael', "Not yet. There are still friends I want to thank before dawn."),
        N('Speak with five friends, then rest at the dais.'),
      ], afterTalk);
      return;
    }
    startDialogue(P6_NIGHT_END, () => finishChapter26());
  }

  function finishChapter26() {
    showStoryChapter(27, () => {
      toast('Take your place at the dais and be crowned.', 'warn', 'crownhint2', 4400);
    });
  }

  function beginCoronation() {
    if (inputLock || dialogue.active || state.chapter !== 27 || state.flags.kingCrowned) return;
    startDialogue(CORONATION_LINES, () => {
      state.flags.kingCrowned = true;
      Sound.fanfare();
      screenShake(0.35, 4);
      const burstCols = ['#ffd66b', '#ff8fa3', '#8ff2ee', '#ffffff', '#c7a6ff'];
      for (let i = 0; i < 28; i++) {
        spawnPickupBurst(player.x + (Math.random() * 420 - 210), player.y - 30 - Math.random() * 120, burstCols[i % burstCols.length]);
      }
      toast('Kael is crowned King of New Dawn!', 'item', 'crowned', 5200);
      save();
      finishChapter27();
    });
  }

  function finishChapter27() {
    showStoryChapter(28, () => {
      startDialogue(P6_KING_INTRO_LINES, () => { save(); updateHUD(); });
    });
  }

  function addressRealm() {
    if (inputLock || dialogue.active) return;
    if (state.chapter === 29) {
      startDialogue([
        L('King Kael', "This kingdom belongs to all of us. Let's keep building."),
        N('All 200 Dawnlights shine over Eldoria. Explore as long as you like, King Kael.'),
      ], afterTalk);
      return;
    }
    if (state.chapter !== 28) return;
    if (p6DayCount() < 5) {
      startDialogue([
        L('King Kael', "Not yet. There are still voices I want to hear first."),
        N('Walk among your people and speak with five voices of Eldoria, then address the realm.'),
      ], afterTalk);
      return;
    }
    startDialogue(P6_FINAL_LINES, () => {
      state.flags.part6Done = true;
      finishPartSix();
    });
  }

  function finishPartSix() {
    state.chapter = 29;
    save();
    showChapterCard(29, () => {
      inputLock = false;
      refreshAfterAreaChange();
      updateTouchVisibility();
      updateHUD();
      startDialogue(P6_EPILOGUE_LINES, () => {
        save();
        updateHUD();
        showEnding('final');
      });
    });
  }

  // ==========================================================
  // 22. ACCOUNTS, LEADERBOARD, ENDING, JOURNAL, TITLE & SAVE FLOW
  // ==========================================================
  async function apiRequest(path, options) {
    const opts = Object.assign({ method: 'GET', credentials: 'same-origin' }, options || {});
    if (opts.body !== undefined && typeof opts.body !== 'string') {
      opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
      opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch(path, opts);
    let data = {};
    try { data = await res.json(); } catch (err) { data = {}; }
    if (!res.ok) {
      const error = new Error(data.error || `Request failed (${res.status}).`);
      error.status = res.status;
      throw error;
    }
    return data;
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function formatTime(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    const totalMinutes = Math.floor(s / 60);
    const r = s % 60;
    if (totalMinutes >= 60) return `${Math.floor(totalMinutes / 60)}:${pad2(totalMinutes % 60)}:${pad2(r)}`;
    return `${totalMinutes}:${pad2(r)}`;
  }

  function setAuthMessage(text, tone) {
    dom.authMessage.textContent = text || '';
    dom.authMessage.classList.toggle('is-ok', tone === 'ok');
  }

  function setAuthMode(nextMode) {
    authMode = nextMode === 'register' ? 'register' : 'login';
    const isRegister = authMode === 'register';
    dom.authLoginTab.classList.toggle('is-active', !isRegister);
    dom.authRegisterTab.classList.toggle('is-active', isRegister);
    dom.authLoginTab.setAttribute('aria-selected', String(!isRegister));
    dom.authRegisterTab.setAttribute('aria-selected', String(isRegister));
    dom.authSubmit.textContent = isRegister ? '✦ Create Account & Play' : '▶ Log In & Play';
    dom.authPassword.setAttribute('autocomplete', isRegister ? 'new-password' : 'current-password');
    dom.authPassword.placeholder = isRegister ? 'Choose at least 4 characters' : 'Enter your password';
    setAuthMessage('', '');
  }

  function showAuthScreen() {
    dom.titleScreen.classList.add('is-hidden');
    dom.authScreen.classList.remove('is-hidden');
  }

  function syncAccountUI() {
    const name = authUser ? authUser.username : '';
    dom.titleAccountName.textContent = name || '—';
    dom.logoutBtn.title = name ? `Log out of ${name}` : 'Log out';
    dom.authChecking.textContent = authUser ? `Signed in as ${name}.` : 'Create an account to play and record your best time.';
    dom.continueBtn.classList.toggle('is-hidden', !hasSave());
  }

  function enterGameShell() {
    dom.authScreen.classList.add('is-hidden');
    dom.titleScreen.classList.remove('is-hidden', 'is-leaving');
    syncAccountUI();
  }

  async function handleAuthSubmit(e) {
    if (e) e.preventDefault();
    if (authBusy) return;
    const username = dom.authUsername.value.trim();
    const password = dom.authPassword.value;
    if (!username || !password) { setAuthMessage('Enter a username and password.', 'error'); return; }
    if (authMode === 'register') {
      if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) { setAuthMessage('Username must be 3–20 letters, numbers, or underscores.', 'error'); return; }
      if (password.length < 4) { setAuthMessage('Password must be at least 4 characters.', 'error'); return; }
    }
    authBusy = true;
    dom.authSubmit.disabled = true;
    setAuthMessage(authMode === 'register' ? 'Creating your account…' : 'Logging in…', '');
    try {
      const data = await apiRequest(authMode === 'register' ? '/api/register' : '/api/login', { method: 'POST', body: { username, password } });
      authUser = data.user || { username };
      dom.authPassword.value = '';
      setAuthMessage('', '');
      enterGameShell();
      Sound.ui();
    } catch (err) {
      setAuthMessage(err.message || 'Could not sign in.', 'error');
    } finally {
      authBusy = false;
      dom.authSubmit.disabled = false;
    }
  }

  async function initAuth() {
    dom.titleScreen.classList.add('is-hidden');
    dom.authScreen.classList.remove('is-hidden');
    setAuthMode('login');
    dom.authSubmit.disabled = true;
    try {
      const data = await apiRequest('/api/me');
      dom.authSubmit.disabled = false;
      if (data.authenticated && data.user) {
        authUser = data.user;
        enterGameShell();
      } else {
        authUser = null;
        showAuthScreen();
        dom.authChecking.textContent = 'Create an account to play and record your best time.';
      }
    } catch (err) {
      dom.authSubmit.disabled = false;
      authUser = null;
      showAuthScreen();
      dom.authChecking.textContent = 'Server offline.';
      setAuthMessage('Could not reach the Flask server. Run "python app.py" in the game folder and reload.', 'error');
    }
  }

  async function logout() {
    if (!window.confirm('Log out of your account?')) return;
    try { await apiRequest('/api/logout', { method: 'POST', body: {} }); } catch (err) { /* ignore */ }
    authUser = null;
    window.location.reload();
  }

  function updateEndingRunStatus(text, tone) {
    dom.endingRunStatus.textContent = text || '';
    dom.endingRunStatus.classList.remove('is-ok', 'is-error');
    if (tone === 'ok') dom.endingRunStatus.classList.add('is-ok');
    if (tone === 'error') dom.endingRunStatus.classList.add('is-error');
    dom.endingRunStatus.classList.toggle('is-hidden', !text);
  }

  function submitCompletionTime() {
    if (!authUser || !state.started) return;
    if (state.flags.runSubmitted || runSubmitInFlight) {
      if (state.flags.runSubmitted) updateEndingRunStatus(`Signed in as ${authUser.username}. Your best time is on the Hall of Dawn.`, 'ok');
      return;
    }
    runSubmitInFlight = true;
    updateEndingRunStatus('Saving your time to the Hall of Dawn…', '');
    apiRequest('/api/runs', {
      method: 'POST',
      body: { seconds: Math.round(state.stats.playSeconds * 100) / 100, dawnlights: dawnlightCount() },
    }).then((data) => {
      state.flags.runSubmitted = true;
      save();
      const best = data.best || data.run;
      updateEndingRunStatus(`Run saved — ${formatTime(state.stats.playSeconds)}${best && best.rank ? ` · Rank #${best.rank}` : ''}${best && best.time ? ` · Best ${best.time}` : ''}`, 'ok');
      if (leaderboardOpen) refreshLeaderboard();
    }).catch((err) => {
      if (err && err.status === 401) updateEndingRunStatus('Session expired — log in again to save your time.', 'error');
      else updateEndingRunStatus(`Could not save your time: ${(err && err.message) || 'unknown error'}`, 'error');
    }).finally(() => { runSubmitInFlight = false; });
  }

  function openLeaderboard() {
    if (!authUser || mode === 'battle' || dialogue.active || inputLock || journalOpen) return;
    leaderboardOpen = true;
    clearMoveKeys();
    hideInteractPrompt();
    dom.leaderboard.classList.remove('is-hidden');
    dom.leaderboardMe.innerHTML = '';
    dom.leaderboardList.innerHTML = '<p class="leaderboard-empty">Loading the Hall of Dawn…</p>';
    updateTouchVisibility();
    updateTouchActionLabel();
    Sound.ui();
    refreshLeaderboard();
  }

  function closeLeaderboard() {
    if (!leaderboardOpen) return;
    leaderboardOpen = false;
    dom.leaderboard.classList.add('is-hidden');
    updateTouchVisibility();
    updateHUD();
    Sound.ui();
  }

  function toggleLeaderboard() {
    if (leaderboardOpen) closeLeaderboard(); else openLeaderboard();
  }

  async function refreshLeaderboard() {
    try {
      const data = await apiRequest('/api/leaderboard');
      renderLeaderboard(data);
    } catch (err) {
      dom.leaderboardMe.innerHTML = '';
      dom.leaderboardList.innerHTML = `<p class="leaderboard-empty">${escapeHtml((err && err.message) || 'Could not load the leaderboard.')}</p>`;
    }
  }

  function renderLeaderboard(data) {
    const entries = Array.isArray(data.entries) ? data.entries : [];
    const me = data.me;
    const username = authUser ? authUser.username : (data.username || '');
    let meHtml = '';
    if (username) {
      const bestText = me
        ? `<strong>${escapeHtml(me.time)}</strong> · Dawnlights ${me.dawnlights}/200 · Rank <strong>#${me.rank}</strong>`
        : 'No finished run yet — reach the final ending to set a time.';
      const badgeText = me && (me.badge || (me.is_admin ? 'Admin 🔧' : ''));
      const badgeTag = badgeText ? ` <span class="leaderboard-badge">${escapeHtml(badgeText)}</span>` : '';
      meHtml = `Signed in as <strong>${escapeHtml(username)}</strong>${badgeTag} · Your best: ${bestText}`;
    }
    dom.leaderboardMe.innerHTML = meHtml;
    if (!entries.length) {
      dom.leaderboardList.innerHTML = '<p class="leaderboard-empty">No one has completed the journey yet. Be the first to claim the dawn!</p>';
      return;
    }
    let html = '<div class="leaderboard-row leaderboard-row--head"><span class="leaderboard-rank">#</span><span>Player</span><span class="leaderboard-time">Time</span><span class="leaderboard-dawn">Dawnlights</span></div>';
    html += entries.map((entry) => {
      const cls = 'leaderboard-row' + (entry.is_me ? ' is-me' : '');
      const badgeText = entry.badge || (entry.is_admin ? 'Admin 🔧' : '');
      const badge = badgeText ? ` <span class="leaderboard-badge">${escapeHtml(badgeText)}</span>` : '';
      return `<div class="${cls}"><span class="leaderboard-rank">${entry.rank}</span><span class="leaderboard-name">${escapeHtml(entry.username)}${badge}${entry.is_me ? ' <em>YOU</em>' : ''}</span><span class="leaderboard-time">${escapeHtml(entry.time)}</span><span class="leaderboard-dawn">${entry.dawnlights} / 200</span></div>`;
    }).join('');
    dom.leaderboardList.innerHTML = html;
  }

  let endingKind = 'act1';

  function showEnding(kind) {
    endingKind = kind;
    const time = formatTime(state.stats.playSeconds);
    const dl = `${dawnlightCount()} / 200`;
    const data = {
      act1: {
        eyebrow: 'CHAPTER VIII COMPLETE', title: 'ACT I COMPLETE', sub: 'The kingdom is only beginning.',
        quote: '“A KINGDOM IS NOT BUILT BY ONE PERSON,<br>BUT BY EVERYONE WHO BELIEVES IN IT.”',
        next: '▶ Begin Part II', explore: 'Keep Exploring',
        stats: [['8 / 8', 'Chapters'], [String(state.stats.talks), 'Conversations'], [String(Math.max(0, Math.round(state.stats.steps / 44))), 'Paces Walked'], [time, 'Journey Time']],
      },
      act2: {
        eyebrow: 'PART II COMPLETE', title: 'ACT II COMPLETE', sub: 'The Army of New Dawn stands ready.',
        quote: '“A KING MAY FALL,<br>BUT A PEOPLE WHO STAND TOGETHER RISE.”',
        next: '▶ Begin Part III', explore: 'Keep Exploring',
        stats: [['12 / 29', 'Chapters'], ['4 / 4', 'New Allies'], [String(state.stats.talks), 'Conversations'], [time, 'Journey Time']],
      },
      part3: {
        eyebrow: 'PART III COMPLETE', title: 'THE NORTHERN ACCORD', sub: 'The broken banner is mended.',
        quote: '“THE NORTH REMEMBERS WHO CAME<br>WHEN THE SMOKE WAS STILL RISING.”',
        next: '▶ Begin Part IV', explore: 'Keep Exploring',
        stats: [['17 / 29', 'Chapters'], ['3 / 3', 'Banners of the North'], [dl, 'Dawnlights'], [time, 'Journey Time']],
      },
      part4: {
        eyebrow: 'PART IV COMPLETE', title: 'THE CROWN WE CHOOSE', sub: 'The Sunken Crown returns to the light.',
        quote: '“AN OLD CROWN CAN BE GIVEN.<br>IT CANNOT BE TAKEN.”',
        next: '▶ Begin Part V', explore: 'Keep Exploring',
        stats: [['21 / 29', 'Chapters'], ['3 / 3', 'Tide Sigils'], [dl, 'Dawnlights'], [time, 'Journey Time']],
      },
      part5: {
        eyebrow: 'PART V COMPLETE', title: 'THE STORM BREAKS', sub: 'Vargan is defeated. Maldrake has abdicated.',
        quote: '“A KINGDOM IS NOT BUILT BY FEAR.<br>IT IS BUILT BY PEOPLE WHO CHOOSE IT.”',
        next: '▶ Begin Part VI', explore: 'Keep Exploring',
        stats: [['25 / 29', 'Chapters'], ['3 / 3', 'Storm Beacons'], [dl, 'Dawnlights'], [time, 'Journey Time']],
      },
      final: {
        eyebrow: 'PART VI COMPLETE', title: 'THE DAWN KING', sub: 'Kael of Brindlewood is crowned King of New Dawn.',
        quote: '“A KINGDOM IS NOT BUILT BY ONE PERSON,<br>BUT BY EVERYONE WHO BELIEVES IN IT.”',
        next: null, explore: 'Rule Eldoria',
        stats: [['29 / 29', 'Chapters'], [dl, 'Dawnlights'], [String(state.stats.talks), 'Conversations'], [time, 'Journey Time']],
      },
    }[kind] || null;
    if (!data) return;
    clearMoveKeys();
    endingOpen = true;
    hideInteractPrompt();
    dom.endingEyebrow.textContent = data.eyebrow;
    dom.endingTitle.textContent = data.title;
    dom.endingSub.textContent = data.sub;
    dom.endingQuote.innerHTML = data.quote;
    dom.nextPartBtn.classList.toggle('is-hidden', !data.next);
    if (data.next) dom.nextPartBtn.textContent = data.next;
    dom.exploreBtn.textContent = data.explore;
    dom.endingStats.innerHTML = data.stats.map(([v, l]) => `<div class="stat"><span class="stat__value">${v}</span><span class="stat__label">${l}</span></div>`).join('');
    updateEndingRunStatus('', '');
    dom.endingScreen.classList.remove('is-hidden');
    updateTouchVisibility();
    updateTouchActionLabel();
    Sound.fanfare();
    if (kind === 'final') submitCompletionTime();
  }

  function advanceToNextPart() {
    if (endingKind === 'act1') startPartTwo();
    else if (endingKind === 'act2') startPartThree();
    else if (endingKind === 'part3') startPartFour();
    else if (endingKind === 'part4') startPartFive();
    else if (endingKind === 'part5') startPartSix();
  }

  function hideEnding() {
    endingOpen = false;
    dom.endingScreen.classList.add('is-hidden');
    inputLock = false;
    updateTouchVisibility();
    updateHUD();
    Sound.ui();
    save();
  }

  function renderJournal() {
    let html = '';
    for (let n = 1; n <= 29; n++) {
      const c = CHAPTERS[n];
      let cls = 'is-locked', status = 'LOCKED';
      if (n === state.chapter) { cls = 'is-current'; status = 'CURRENT'; }
      else if (n < state.chapter) { cls = 'is-done'; status = 'COMPLETE'; }
      html += `<div class="chapter-item ${cls}">`
        + `<div class="chapter-item__num">${pad2(n)}</div>`
        + `<div><h3 class="chapter-item__title">${c.title}</h3><p class="chapter-item__summary">${c.summary}</p></div>`
        + `<span class="chapter-item__status">${status}</span></div>`;
    }
    dom.journalChapters.innerHTML = html;
  }

  function openJournal() {
    if (!state.started || mode !== 'explore' || dialogue.active || inputLock || endingOpen || leaderboardOpen) return;
    journalOpen = true;
    clearMoveKeys();
    hideInteractPrompt();
    renderJournal();
    dom.journal.classList.remove('is-hidden');
    updateTouchActionLabel();
    Sound.ui();
  }

  function closeJournal() {
    if (!journalOpen) return;
    journalOpen = false;
    dom.journal.classList.add('is-hidden');
    updateHUD();
    Sound.ui();
  }

  function toggleJournal() {
    if (journalOpen) closeJournal();
    else openJournal();
  }

  function resetTransientUI() {
    dom.dialogue.classList.add('is-hidden');
    dom.journal.classList.add('is-hidden');
    dom.leaderboard.classList.add('is-hidden');
    dom.battleFail.classList.add('is-hidden');
    dom.chapterCard.classList.remove('is-on');
    dom.chapterCard.setAttribute('aria-hidden', 'true');
    dom.fade.classList.remove('is-on', 'is-montage');
    dom.fade.setAttribute('aria-hidden', 'true');
    dom.fadeText.classList.remove('is-show');
    dom.fadeText.textContent = '';
    dom.interactPrompt.classList.add('is-hidden');
    dom.toasts.innerHTML = '';
    dom.endingScreen.classList.add('is-hidden');
    dom.battleHud.classList.add('is-hidden');
    dom.hud.classList.remove('is-hidden');
    dom.touchControls.classList.add('is-hidden');
    dom.hudObjective.textContent = '';
    dom.hudChips.innerHTML = '';
    follower.active = false;
    follower.history = [];
    particles = [];
    floatTexts = [];
    interactTarget = null;
    battle = null;
    keysForReset();
    toastCooldowns = {};
    sceneFlags = {};
    mountainDoorAnim = 0;
    mountainDoorTarget = 0;
    cellLockAnim = 0;
    journalOpen = false;
    leaderboardOpen = false;
    endingOpen = false;
    updateEndingRunStatus('', '');
    dialogue.active = false;
    dialogue.lines = [];
    dialogue.onComplete = null;
    inputLock = false;
    mode = 'explore';
    dom.journalBtn.disabled = false;
  }

  function keysForReset() {
    ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].forEach((k) => { keys[k] = false; });
    touchDir.up = touchDir.down = touchDir.left = touchDir.right = false;
  }

  function beginPlay(cardNum, afterCard) {
    dom.titleScreen.classList.add('is-leaving');
    schedule(() => dom.titleScreen.classList.add('is-hidden'), 580);
    loadAreaForState();
    refreshAfterAreaChange();
    save();
    showChapterCard(cardNum, () => {
      inputLock = false;
      updateTouchVisibility();
      updateHUD();
      if (afterCard) afterCard();
    });
  }

  function startNewGame() {
    if (!authUser) { showAuthScreen(); return; }
    Sound.init();
    Sound.ui();
    runId += 1;
    clearTimers();
    resetTransientUI();
    state = freshState();
    state.started = true;
    state.chapter = 1;
    state.areaId = 'brindlewood';
    mode = 'explore';
    placePlayer(T(6), T(12.9), 'down');
    beginPlay(1, () => {
      startDialogue(OPENING_LINES, () => { save(); updateHUD(); });
    });
  }

  function continueGame() {
    if (!authUser) { showAuthScreen(); return; }
    const data = readSave();
    if (!data) return;
    Sound.init();
    Sound.ui();
    runId += 1;
    clearTimers();
    resetTransientUI();
    state = mergeLoadedState(data);
    mode = 'explore';
    world = null;
    placePlayer(clamp(Number(data.x) || T(6), 30, 1450), clamp(Number(data.y) || T(12.9), 30, 990), data.dir || 'down');
    // Temporary world load so collision checks use the right map
    world = getArea(currentAreaKey());
    player.x = clamp(player.x, 24, world.w - 24);
    player.y = clamp(player.y, 24, world.h - 20);
    if (collides(player.x, player.y)) {
      const sp = fallbackSpawn();
      placePlayer(sp.x, sp.y, sp.dir);
    }
    dom.titleScreen.classList.add('is-leaving');
    schedule(() => dom.titleScreen.classList.add('is-hidden'), 580);
    loadAreaForState();
    refreshAfterAreaChange();
    updateTouchVisibility();
    schedule(() => { updateHUD(); updateTouchVisibility(); }, 620);
  }

  function restartGame() {
    if (!authUser) return;
    Sound.init();
    Sound.ui();
    runId += 1;
    clearTimers();
    resetTransientUI();
    state = freshState();
    state.started = true;
    state.chapter = 1;
    state.areaId = 'brindlewood';
    mode = 'explore';
    placePlayer(T(6), T(12.9), 'down');
    dom.titleScreen.classList.add('is-hidden');
    dom.titleScreen.classList.remove('is-leaving');
    loadAreaForState();
    refreshAfterAreaChange();
    save();
    showChapterCard(1, () => {
      inputLock = false;
      updateTouchVisibility();
      updateHUD();
      startDialogue(OPENING_LINES, () => { save(); updateHUD(); });
    });
  }

  // ==========================================================
  // 23. INPUT, MOVEMENT & WORLD TRIGGERS
  // ==========================================================
  const MOVE_CODES = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];

  function getMoveVector() {
    let dx = 0, dy = 0;
    if (keys.ArrowLeft || keys.KeyA || touchDir.left) dx -= 1;
    if (keys.ArrowRight || keys.KeyD || touchDir.right) dx += 1;
    if (keys.ArrowUp || keys.KeyW || touchDir.up) dy -= 1;
    if (keys.ArrowDown || keys.KeyS || touchDir.down) dy += 1;
    if (dx !== 0 && dy !== 0) { dx *= 0.70710678; dy *= 0.70710678; }
    return { dx, dy };
  }

  function canControl() {
    return mode === 'explore' && state.started && !!world && !inputLock && !dialogue.active && !journalOpen && !leaderboardOpen && !endingOpen;
  }

  function collides(x, y) {
    const l = x - 11, r = x + 11, t = y - 12, b = y + 5;
    if (l < 12 || r > world.w - 12 || t < 12 || b > world.h - 10) return true;
    for (const c of world.colliders) {
      if (r > c.x && l < c.x + c.w && b > c.y && t < c.y + c.h) return true;
    }
    for (const n of getNPCs()) {
      if (n.noCollide) continue;
      if (r > n.x - 11 && l < n.x + 11 && b > n.y - 9 && t < n.y + 6) return true;
    }
    return false;
  }

  function updateFollower(dt) {
    if (!follower.active) return;
    const last = follower.history[0];
    if (!last || dist(player.x, player.y, last.x, last.y) > 16) {
      follower.history.unshift({ x: player.x, y: player.y });
      if (follower.history.length > 20) follower.history.pop();
    }
    const idx = Math.min(2, follower.history.length - 1);
    const target = follower.history[idx];
    if (!target) return;
    const dx = target.x - follower.x, dy = target.y - follower.y;
    const d = Math.hypot(dx, dy);
    if (d > 1.4) {
      const sp = Math.min(d, Math.max(135, d * 8));
      follower.x += (dx / d) * sp * dt;
      follower.y += (dy / d) * sp * dt;
      follower.animTime += dt;
      follower.frame = Math.floor(follower.animTime * 8) % 2;
      if (Math.abs(dx) > Math.abs(dy)) follower.dir = dx < 0 ? 'left' : 'right';
      else follower.dir = dy < 0 ? 'up' : 'down';
    } else {
      follower.frame = 0;
    }
  }

  function updateCamera(dt) {
    if (!world) return;
    const tx = clamp(player.x - VIEW_W / 2, 0, Math.max(0, world.w - VIEW_W));
    const ty = clamp(player.y - VIEW_H / 2 - 18, 0, Math.max(0, world.h - VIEW_H));
    cam.x = lerp(cam.x, tx, Math.min(1, dt * 7));
    cam.y = lerp(cam.y, ty, Math.min(1, dt * 7));
  }

  function updateMountainDoor(dt, t) {
    if (world && world.key === 'mountain' && dialogue.active && dialogue.lines === DOOR_CUTSCENE && dialogue.index >= DOOR_CUTSCENE.length - 1) {
      if (mountainDoorTarget < 1) {
        mountainDoorTarget = 1;
        if (!sceneFlags.doorSound) { sceneFlags.doorSound = true; Sound.doorOpen(); }
      }
    }
    mountainDoorAnim = lerp(mountainDoorAnim, mountainDoorTarget, Math.min(1, dt * 2.1));
    if (mountainDoorAnim < 0.005) mountainDoorAnim = 0;
  }

  function updateTriggers() {
    const key = currentAreaKey();
    const f = state.flags;
    if (key === 'brindlewood_night' && state.chapter === 2 && !f.escaped) {
      const inGateLane = player.y > T(12.95) && player.y < T(15.15);
      if (inGateLane && player.x > T(26.65)) {
        if (f.foundMira && follower.active) {
          player.x = T(26.65);
          if (!sceneFlags.gateCutscene) startGateCutscene();
        } else {
          player.x = T(26.65);
          toast("I can't leave without Mira!", 'warn', 'needmira', 2600);
        }
      }
      return;
    }
    if (state.areaId === 'newdawn') {
      const onBridge = player.y > T(13.05) && player.y < T(14.95);
      if (onBridge && player.x > T(32.2)) {
        if (state.chapter === 7 && f.metAldric && !f.castleBuilt) { enterMountain(); return; }
        if (state.chapter === 10 && f.part2March) { enterBlackspire(); return; }
        player.x = T(32.2);
        if (state.chapter === 10) toast('Talk to Rowan before marching north.', 'warn', 'marchblock', 3600);
        else if (state.chapter === 9) toast('Speak with Rowan first — trouble is coming from the north.', 'warn', 'part2block', 3600);
        else if (state.chapter === 7) toast('A stranger in grey is waiting by the plaza. He has a map—and answers.', 'warn', 'eastroadhint', 3600);
        else if (state.chapter >= 11) toast('The road east is quiet now. The war is over—for today.', 'warn', 'eastroad11', 3600);
        else if (state.chapter >= 8) toast('Nothing east for now but wild road and old memories.', 'warn', 'eastroad8', 3600);
        else toast('The mountain road can wait. New Dawn needs me first.', 'warn', 'eastroad', 3600);
      }
      return;
    }
    if (key === 'mountain' && !sceneFlags.doorCutscene) {
      if (dist(player.x, player.y, T(25.5), T(6.35)) < 74) startForgeDoorCutscene();
    }
  }

  let autosaveTimer = 0;

  function updateExplore(dt, t) {
    if (!world) return;
    updateDialogueTyping(dt);
    if (shake.time > 0) shake.time = Math.max(0, shake.time - dt);
    updateMountainDoor(dt, t);
    if (world.key === 'dungeon') {
      const cellTarget = state.flags.kingImprisoned ? 1 : 0;
      cellLockAnim = lerp(cellLockAnim, cellTarget, Math.min(1, dt * 3.4));
    }

    if (endingOpen) {
      player.moving = false;
      updateAmbient(dt, t);
      return;
    }
    if (dialogue.active) {
      player.moving = false;
      updateFollower(dt);
      updateAmbient(dt, t);
      updateCamera(dt);
      return;
    }
    if (canControl()) {
      state.stats.playSeconds += dt;
      autosaveTimer += dt;
      if (autosaveTimer >= 2.2) { autosaveTimer = 0; save(); }
      const mv = getMoveVector();
      if (mv.dx !== 0 || mv.dy !== 0) {
        player.dir = Math.abs(mv.dx) > Math.abs(mv.dy) ? (mv.dx < 0 ? 'left' : 'right') : (mv.dy < 0 ? 'up' : 'down');
        const sp = player.speed;
        const ox = player.x, oy = player.y;
        if (mv.dx !== 0) {
          const nx = player.x + mv.dx * sp * dt;
          if (!collides(nx, player.y)) player.x = nx;
        }
        if (mv.dy !== 0) {
          const ny = player.y + mv.dy * sp * dt;
          if (!collides(player.x, ny)) player.y = ny;
        }
        const moved = Math.hypot(player.x - ox, player.y - oy);
        state.stats.steps += moved;
        player.moving = moved > 0.02;
        if (player.moving) {
          player.animTime += dt;
          player.frame = Math.floor(player.animTime * 8) % 2;
        } else {
          player.frame = 0;
        }
      } else {
        player.moving = false;
        player.frame = 0;
      }
      updateFollower(dt);
      updateTriggers();
      collectNearbyDawnlights();
      updateInteractTarget();
    } else {
      player.moving = false;
      player.frame = 0;
      updateFollower(dt);
      hideInteractPrompt();
      updateTouchActionLabel();
    }
    updateAmbient(dt, t);
    updateCamera(dt);
  }

  function primaryAction() {
    if (!state.started) return;
    if (journalOpen || leaderboardOpen || endingOpen) return;
    if (dialogue.active) { advanceDialogue(); return; }
    if (inputLock) return;
    if (mode === 'battle') {
      if (battle && !battle.failed && !battle.result) battleAttack();
      return;
    }
    if (mode === 'explore') interactTargetAction();
  }

  // ==========================================================
  // 24. THE BATTLE OF NEW DAWN
  // ==========================================================
  let battle = null;

  function configureBattleUi(kind) {
    if (kind === 'capture') {
      dom.battleTitle.textContent = 'STORM BLACKSPIRE';
      dom.battleLabelA.textContent = 'LINE';
      dom.battleLabelB.textContent = 'ENEMIES DEFEATED';
      dom.battleHint.innerHTML = 'Move: WASD / Arrows &nbsp;·&nbsp; Strike: SPACE / E / Click';
      dom.battleFailEyebrow.textContent = 'THE LINE IS BREAKING';
      dom.battleFailTitle.textContent = 'Hold the Line!';
      dom.battleFailText.textContent = "Maldrake's soldiers are pushing through. Rally beside your companions and turn them back before three reach the line.";
    } else if (kind === 'storm') {
      dom.battleTitle.textContent = 'THE BROKEN SHORE';
      dom.battleLabelA.textContent = 'LINE';
      dom.battleLabelB.textContent = 'STORM LEGION DEFEATED';
      dom.battleHint.innerHTML = 'Move: WASD / Arrows &nbsp;·&nbsp; Strike: SPACE / E / Click';
      dom.battleFailEyebrow.textContent = 'THE LINE IS BREAKING';
      dom.battleFailTitle.textContent = 'Hold the Shore!';
      dom.battleFailText.textContent = "Vargan's storm legion is pushing through the rain. Stand beside Garrick and turn them back before three reach the line.";
    } else {
      dom.battleTitle.textContent = 'HOLD THE LINE';
      dom.battleLabelA.textContent = 'GATE';
      dom.battleLabelB.textContent = 'SOLDIERS HELD BACK';
      dom.battleHint.innerHTML = 'Move: WASD / Arrows &nbsp;·&nbsp; Strike: SPACE / E / Click';
      dom.battleFailEyebrow.textContent = 'THE GATE IS BREAKING';
      dom.battleFailTitle.textContent = 'Hold the Line!';
      dom.battleFailText.textContent = "Vargan's soldiers are pushing through. Rally beside the gate and turn them back before three reach the wall.";
    }
  }

  function updateBattleHud() {
    if (!battle) return;
    let html = '';
    for (let i = 0; i < 3; i++) html += `<span class="heart${i < battle.defense ? '' : ' is-lost'}">♥</span>`;
    dom.gateHearts.innerHTML = html;
    dom.foeCount.textContent = `${battle.defeated} / ${battle.total}`;
  }

  function startBattle(kind) {
    const battleKind = kind === 'capture' ? 'capture' : (kind === 'storm' ? 'storm' : 'gate');
    clearMoveKeys();
    mode = 'battle';
    inputLock = false;
    hideInteractPrompt();
    dom.hud.classList.add('is-hidden');
    dom.battleHud.classList.remove('is-hidden');
    dom.battleFail.classList.add('is-hidden');
    dom.touchControls.classList.remove('is-hidden');
    configureBattleUi(battleKind);
    battle = {
      active: true, kind: battleKind, failed: false, result: null, time: 0, endTimer: 0,
      defense: 3, defeated: 0, total: battleKind === 'capture' ? 9 : (battleKind === 'storm' ? 11 : 8), spawned: 0, spawnTimer: 0.35,
      bossSpawned: false, enemies: [], particles: [], texts: [],
      player: { x: 480, y: 420, dir: 'up', attackCooldown: 0, swing: 0 },
    };
    updateBattleHud();
    updateTouchActionLabel();
    updateTouchVisibility();
    Sound.ui();
  }

  function spawnEnemy() {
    const b = battle;
    if (b.kind === 'storm') {
      b.spawned += 1;
      if (b.spawned <= 10) {
        const royal = b.spawned >= 7;
        const lane = 300 + ((b.spawned - 1) % 5) * 90 + (Math.random() * 24 - 12);
        const x = 240 + Math.random() * 480;
        b.enemies.push({
          x, y: 104 + Math.random() * 14, targetX: lane, targetY: 452 + Math.random() * 10,
          speed: (royal ? 40 : 44) + Math.random() * 14, hp: royal ? 3 : 2, maxHp: royal ? 3 : 2,
          defId: royal ? 'royal_guard' : 'soldier', scale: royal ? 1.06 : 1,
          state: 'advance', attackTimer: 0.5, hitFlash: 0, stun: 0, dead: false, phase: Math.random() * 6, frame: 0,
        });
      } else if (!b.bossSpawned) {
        b.bossSpawned = true;
        b.enemies.push({
          x: 480, y: 92, targetX: 480, targetY: 438,
          speed: 27, hp: 8, maxHp: 8, defId: 'vargan', scale: 1.34, boss: true,
          state: 'advance', attackTimer: 0.5, hitFlash: 0, stun: 0, dead: false, captured: false, phase: 0, frame: 0,
        });
        b.texts.push({ x: 480, y: 166, text: 'GENERAL VARGAN!', life: 1.5, maxLife: 1.5, color: '#9fd0ff' });
        Sound.boom();
        screenShake(0.4, 5);
      }
      return;
    }
    if (b.kind === 'capture') {
      b.spawned += 1;
      if (b.spawned <= 8) {
        const royal = b.spawned >= 7;
        const lane = 300 + ((b.spawned - 1) % 5) * 90 + (Math.random() * 24 - 12);
        const x = 240 + Math.random() * 480;
        b.enemies.push({
          x, y: 104 + Math.random() * 14, targetX: lane, targetY: 452 + Math.random() * 10,
          speed: (royal ? 38 : 40) + Math.random() * 14, hp: royal ? 3 : 2, maxHp: royal ? 3 : 2,
          defId: royal ? 'royal_guard' : 'soldier', scale: royal ? 1.06 : 1,
          state: 'advance', attackTimer: 0.5, hitFlash: 0, stun: 0, dead: false, phase: Math.random() * 6, frame: 0,
        });
      } else if (!b.bossSpawned) {
        b.bossSpawned = true;
        b.enemies.push({
          x: 480, y: 92, targetX: 480, targetY: 438,
          speed: 25, hp: 6, maxHp: 6, defId: 'maldrake', scale: 1.32, boss: true,
          state: 'advance', attackTimer: 0.5, hitFlash: 0, stun: 0, dead: false, captured: false, phase: 0, frame: 0,
        });
        b.texts.push({ x: 480, y: 166, text: 'KING MALDRAKE!', life: 1.5, maxLife: 1.5, color: '#ff9d7a' });
        Sound.boom();
        screenShake(0.4, 5);
      }
      return;
    }
    const lane = 320 + (b.spawned % 5) * 80 + (Math.random() * 24 - 12);
    const x = 220 + Math.random() * 520;
    b.spawned += 1;
    b.enemies.push({
      x, y: 104 + Math.random() * 14, targetX: lane, targetY: 452 + Math.random() * 10,
      speed: 40 + Math.random() * 14, hp: 2, maxHp: 2, defId: 'soldier', scale: 1,
      state: 'advance', attackTimer: 0.5, hitFlash: 0, stun: 0, dead: false, phase: Math.random() * 6, frame: 0,
    });
  }

  function battleGateHit() {
    const b = battle;
    Sound.hurt();
    screenShake(0.35, 8);
    for (let i = 0; i < 14; i++) {
      b.particles.push({ x: 480 + (Math.random() * 170 - 85), y: 458 + Math.random() * 20, vx: Math.random() * 160 - 80, vy: -40 - Math.random() * 120, life: 0.5 + Math.random() * 0.3, maxLife: 0.8, color: i % 2 ? '#ffd36b' : '#e25b4f', size: 4 });
    }
    b.texts.push({ x: 480, y: 430, text: b.kind === 'gate' ? 'GATE HIT!' : 'LINE HIT!', life: 0.9, maxLife: 0.9, color: '#ff9d7a' });
  }

  function failBattle() {
    const b = battle;
    if (!b) return;
    b.result = 'lost';
    b.failed = true;
    clearMoveKeys();
    dom.battleFail.classList.remove('is-hidden');
    updateTouchActionLabel();
    Sound.hurt();
    screenShake(0.5, 9);
  }

  function resetBattle() {
    if (!battle) return;
    dom.battleFail.classList.add('is-hidden');
    Object.assign(battle, {
      failed: false, result: null, time: 0, endTimer: 0, defense: 3, defeated: 0, spawned: 0,
      spawnTimer: 0.4, bossSpawned: false, enemies: [], particles: [], texts: [],
    });
    configureBattleUi(battle.kind);
    Object.assign(battle.player, { x: 480, y: 420, dir: 'up', attackCooldown: 0, swing: 0 });
    clearMoveKeys();
    inputLock = false;
    updateBattleHud();
    updateTouchActionLabel();
    Sound.ui();
  }

  function battleAttack() {
    const b = battle;
    if (!b || b.failed || b.result) return;
    const p = b.player;
    if (p.attackCooldown > 0) return;
    p.attackCooldown = 0.31;
    p.swing = 0.2;
    Sound.swing();
    let nearest = null, nd = Infinity;
    for (const e of b.enemies) {
      if (e.dead || e.captured) continue;
      const d = dist(p.x, p.y - 20, e.x, e.y - 20);
      if (d < nd) { nd = d; nearest = e; }
    }
    if (nearest) {
      p.dir = Math.abs(nearest.x - p.x) > Math.abs(nearest.y - p.y) ? (nearest.x < p.x ? 'left' : 'right') : (nearest.y < p.y ? 'up' : 'down');
    }
    let hitAny = false;
    for (const e of b.enemies) {
      if (e.dead || e.captured) continue;
      const d = dist(p.x, p.y - 20, e.x, e.y - 20);
      if (d > 86) continue;
      hitAny = true;
      e.hp -= 1;
      e.hitFlash = 0.16;
      e.stun = e.boss ? 0.12 : 0.25;
      e.state = 'advance';
      let ux = e.x - p.x, uy = e.y - (p.y - 10);
      const ul = Math.hypot(ux, uy) || 1;
      ux /= ul; uy /= ul;
      e.x = clamp(e.x + ux * (e.boss ? 6 : 16), 140, 820);
      e.y = clamp(e.y + uy * (e.boss ? 8 : 18) - (e.boss ? 2 : 6), 90, 456);
      const down = e.hp <= 0;
      if (down) {
        if (e.boss) { e.captured = true; e.state = 'captured'; e.hp = 0; }
        else e.dead = true;
        b.defeated += 1;
      }
      const label = e.boss && down ? (b.kind === 'storm' ? 'DEFEATED!' : 'CAPTURED!') : (down ? 'DOWN!' : 'CLANG!');
      b.texts.push({ x: e.x, y: e.y - (e.boss ? 74 : 44), text: label, life: down ? 0.9 : 0.6, maxLife: down ? 0.9 : 0.6, color: down ? '#fff0b4' : '#ffe27a' });
      for (let i = 0; i < (down ? 14 : 5); i++) {
        const a = Math.random() * TAU;
        b.particles.push({ x: e.x, y: e.y - 20, vx: Math.cos(a) * (60 + Math.random() * 110), vy: Math.sin(a) * (50 + Math.random() * 90) - 20, life: 0.35 + Math.random() * 0.3, maxLife: 0.65, color: i % 2 ? '#ffd36b' : '#ffffff', size: 4 });
      }
    }
    if (hitAny) {
      Sound.hit();
      state.stats.hits += 1;
      screenShake(0.12, 3);
    }
    // Victory check
    if (b.defeated >= b.total && !b.result) {
      b.result = 'won';
      b.endTimer = b.kind === 'gate' ? 1.7 : 2.0;
      Sound.win();
      screenShake(0.45, 5);
      const winText = b.kind === 'capture' ? 'THE KING IS CAPTURED!' : (b.kind === 'storm' ? 'THE STORM BREAKS!' : 'THE GATE HOLDS!');
      b.texts.push({ x: 480, y: b.kind === 'gate' ? 250 : 222, text: winText, life: b.endTimer, maxLife: b.endTimer, color: '#ffe6a3' });
    }
    updateBattleHud();
  }

  function updateBattle(dt) {
    const b = battle;
    if (!b || !b.active) return;
    b.time += dt;
    if (shake.time > 0) shake.time = Math.max(0, shake.time - dt);
    // particles & texts keep animating even on defeat
    for (const p of b.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt; }
    b.particles = b.particles.filter((p) => p.life > 0);
    for (const tx of b.texts) { tx.y -= 24 * dt; tx.life -= dt; }
    b.texts = b.texts.filter((tx) => tx.life > 0);
    if (b.failed) return;
    const p = b.player;
    // player movement
    const mv = getMoveVector();
    if (mv.dx || mv.dy) {
      p.x = clamp(p.x + mv.dx * 228 * dt, 120, 840);
      p.y = clamp(p.y + mv.dy * 228 * dt, 300, 492);
      p.dir = Math.abs(mv.dx) > Math.abs(mv.dy) ? (mv.dx < 0 ? 'left' : 'right') : (mv.dy < 0 ? 'up' : 'down');
    }
    p.attackCooldown = Math.max(0, p.attackCooldown - dt);
    p.swing = Math.max(0, p.swing - dt);
    // spawning
    if (b.spawned < b.total) {
      b.spawnTimer -= dt;
      if (b.spawnTimer <= 0) {
        spawnEnemy();
        b.spawnTimer = b.spawned < b.total ? 1.8 + Math.random() * 0.45 : 999;
      }
    }
    // enemies
    for (const e of b.enemies) {
      if (e.dead) continue;
      if (e.captured) { e.frame = 0; continue; }
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.stun > 0) { e.stun -= dt; e.frame = 0; continue; }
      if (e.state === 'advance') {
        const dx = e.targetX - e.x, dy = e.targetY - e.y;
        const d = Math.hypot(dx, dy);
        if (d > 7) {
          e.x += (dx / d) * e.speed * dt;
          e.y += (dy / d) * e.speed * dt;
          e.frame = Math.floor(b.time * (e.boss ? 4 : 7) + e.phase) % 2;
        } else {
          e.state = 'gate';
          e.attackTimer = 0.55;
          e.frame = 0;
        }
      } else if (e.state === 'gate') {
        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          b.defense -= 1;
          e.attackTimer = e.boss ? 2.1 : 1.65;
          battleGateHit();
          updateBattleHud();
          if (b.defense <= 0) { failBattle(); return; }
        }
      }
    }
    b.enemies = b.enemies.filter((e) => !e.dead);
    // victory countdown
    if (b.result === 'won') {
      b.endTimer -= dt;
      if (b.endTimer <= 0) endBattleVictory();
    }
  }

  function endBattleVictory() {
    if (mode !== 'battle') return;
    if (battle.kind === 'capture') { endCaptureBattle(); return; }
    if (battle.kind === 'storm') { endStormBattle(); return; }
    mode = 'explore';
    battle.active = false;
    clearMoveKeys();
    dom.battleHud.classList.add('is-hidden');
    dom.battleFail.classList.add('is-hidden');
    dom.hud.classList.remove('is-hidden');
    updateTouchActionLabel();
    updateTouchVisibility();
    fadeOut(() => {
      state.flags.battleWon = true;
      placePlayer(T(25.2), T(14.25), 'up');
      loadAreaForState();
      refreshAfterAreaChange();
      save();
      schedule(() => {
        fadeIn();
        inputLock = false;
        startDialogue(POSTBATTLE_LINES, () => finishChapter6End());
      }, 100);
    });
  }

  function endStormBattle() {
    if (mode !== 'battle') return;
    mode = 'explore';
    battle.active = false;
    clearMoveKeys();
    dom.battleHud.classList.add('is-hidden');
    dom.battleFail.classList.add('is-hidden');
    dom.hud.classList.remove('is-hidden');
    updateTouchActionLabel();
    updateTouchVisibility();
    state.flags.varganDefeated = true;
    state.flags.battleWon = true;
    save();
    enterAfterStorm();
  }

  function endCaptureBattle() {
    if (mode !== 'battle') return;
    mode = 'explore';
    battle.active = false;
    clearMoveKeys();
    dom.battleHud.classList.add('is-hidden');
    dom.battleFail.classList.add('is-hidden');
    dom.hud.classList.remove('is-hidden');
    updateTouchActionLabel();
    updateTouchVisibility();
    fadeOut(() => {
      state.flags.kingCaptured = true;
      state.chapter = 11;
      state.areaId = 'newdawn';
      placePlayer(T(17), T(13.3), 'up');
      loadAreaForState();
      refreshAfterAreaChange();
      save();
      schedule(() => {
        fadeIn();
        inputLock = false;
        startDialogue(CAPTURE_RETURN_LINES, () => finishChapter10());
      }, 100);
    });
  }

  // ==========================================================
  // 25. AMBIENT PARTICLES & SMALL EFFECTS
  // ==========================================================
  let ambientAcc = 0;

  function spawnPickupBurst(x, y, color) {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * TAU;
      const sp = 40 + Math.random() * 110;
      particles.push({ type: 'burst', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70, life: 0.4 + Math.random() * 0.35, maxLife: 0.75, age: 0, color: i % 3 === 0 ? '#ffffff' : color, size: i % 2 ? 4 : 6, phase: 0, sway: 0, drift: 0 });
    }
  }

  function ambientRate(key) {
    return { brindlewood: 2.4, brindlewood_night: 22, newdawn_camp: 2.8, newdawn_village: 2.8, newdawn_build: 2.8, newdawn_war: 12, newdawn_damaged: 12, newdawn_dawnspire: 15, mountain: 10, lostforge: 13, blackspire: 16, dungeon: 9, ashvale: 10, frostgate: 17, lakeshore: 8, sunken: 12, stormcoast: 34, newdawn_coronation: 24 }[key] || 2;
  }

  function addParticle(o) {
    if (particles.length >= 170) return;
    particles.push(Object.assign({ age: 0, life: 3, maxLife: 3, vx: 0, vy: 0, size: 4, color: '#ffffff', type: 'mote', phase: Math.random() * 6, sway: 2, drift: 10 }, o));
  }

  function spawnAmbientOne(key) {
    const rnd = Math.random;
    const rx = () => cam.x - 24 + rnd() * (VIEW_W + 48);
    const ry = () => cam.y - 24 + rnd() * (VIEW_H + 48);
    if (key === 'brindlewood') {
      addParticle({ type: 'petal', x: rx(), y: ry(), vx: 12 + rnd() * 18, vy: 8 + rnd() * 12, life: 4 + rnd() * 2, maxLife: 6, color: rnd() < 0.5 ? '#f6b0c5' : '#ffe27a', size: 4, sway: 1.6, drift: 12 });
      if (rnd() < 0.25) addParticle({ type: 'pollen', x: rx(), y: ry(), vx: 6 + rnd() * 10, vy: -4 - rnd() * 8, life: 3 + rnd() * 2, maxLife: 5, color: 'rgba(255,238,160,0.85)', size: 4, sway: 1.2, drift: 10 });
    } else if (key === 'brindlewood_night') {
      if (rnd() < 0.66 && world.fires.length) {
        const f = world.fires[Math.floor(rnd() * world.fires.length)];
        addParticle({ type: 'ember', x: f.x + (rnd() * 34 - 17), y: f.y - 8 - rnd() * 26, vx: (rnd() - 0.5) * 28, vy: -35 - rnd() * 42, life: 0.8 + rnd() * 0.9, maxLife: 1.7, color: rnd() < 0.5 ? '#ffb347' : '#ffe27a', size: 4, sway: 3, drift: 14 });
      } else if (rnd() < 0.45) {
        addParticle({ type: 'smoke', x: rx(), y: cam.y + rnd() * VIEW_H * 0.72, vx: 10 + rnd() * 12, vy: -16 - rnd() * 10, life: 2.2 + rnd(), maxLife: 3.2, color: '#333748', size: 8 });
      } else {
        addParticle({ type: 'ash', x: rx(), y: cam.y - 10 + rnd() * VIEW_H, vx: 8 + rnd() * 16, vy: 14 + rnd() * 18, life: 3 + rnd() * 2, maxLife: 5, color: '#8f92a2', size: 4, sway: 2, drift: 16 });
      }
    } else if (key === 'newdawn_camp' || key === 'newdawn_village' || key === 'newdawn_build') {
      if (key === 'newdawn_camp' && rnd() < 0.28 && world.fires[0]) {
        const f = world.fires[0];
        addParticle({ type: 'ember', x: f.x + (rnd() * 20 - 10), y: f.y - 12, vx: (rnd() - 0.5) * 14, vy: -26 - rnd() * 18, life: 0.7 + rnd() * 0.6, maxLife: 1.3, color: '#ffd27a', size: 4, sway: 2, drift: 10 });
        return;
      }
      addParticle({ type: 'petal', x: rx(), y: ry(), vx: 10 + rnd() * 14, vy: 8 + rnd() * 10, life: 4 + rnd() * 2, maxLife: 6, color: rnd() < 0.5 ? '#ffe27a' : '#fff7e0', size: 4, sway: 1.5, drift: 10 });
    } else if (key === 'blackspire') {
      addParticle({ type: 'ash', x: rx(), y: cam.y - 10 + rnd() * VIEW_H, vx: 12 + rnd() * 20, vy: 12 + rnd() * 18, life: 3 + rnd() * 2, maxLife: 5, color: rnd() < 0.5 ? '#8f8a9e' : '#cdb9aa', size: 4, sway: 2, drift: 16 });
      if (rnd() < 0.4 && world.fires.length) {
        const f = world.fires[Math.floor(rnd() * world.fires.length)];
        addParticle({ type: 'ember', x: f.x + (rnd() * 36 - 18), y: f.y - 8 - rnd() * 26, vx: (rnd() - 0.5) * 28, vy: -32 - rnd() * 40, life: 0.8 + rnd() * 0.9, maxLife: 1.7, color: rnd() < 0.5 ? '#ff9b52' : '#ffd27a', size: 4, sway: 3, drift: 14 });
      }
    } else if (key === 'dungeon') {
      if (rnd() < 0.32 && world.fires.length) {
        const f = world.fires[Math.floor(rnd() * world.fires.length)];
        addParticle({ type: 'ember', x: f.x + (rnd() * 18 - 9), y: f.y - 12, vx: (rnd() - 0.5) * 12, vy: -22 - rnd() * 18, life: 0.7 + rnd() * 0.6, maxLife: 1.3, color: '#ffd27a', size: 4, sway: 2, drift: 10 });
      } else {
        addParticle({ type: 'mote', x: rx(), y: ry(), vx: (rnd() - 0.5) * 10, vy: -4 - rnd() * 8, life: 4 + rnd() * 2, maxLife: 6, color: 'rgba(190,176,214,0.55)', size: 4, sway: 1.5, drift: 8 });
      }
    } else if (key === 'newdawn_war' || key === 'newdawn_damaged') {
      addParticle({ type: 'ash', x: rx(), y: cam.y - 10 + rnd() * VIEW_H, vx: 14 + rnd() * 22, vy: 12 + rnd() * 18, life: 3 + rnd() * 2, maxLife: 5, color: rnd() < 0.5 ? '#8d8794' : '#c1ad99', size: 4, sway: 2, drift: 16 });
      if (rnd() < 0.22) addParticle({ type: 'ember', x: rx(), y: cam.y + VIEW_H * 0.45 + rnd() * 240, vx: 12 + rnd() * 22, vy: -24 - rnd() * 24, life: 1 + rnd() * 0.8, maxLife: 1.8, color: '#ffb066', size: 4, sway: 3, drift: 14 });
    } else if (key === 'newdawn_dawnspire' || key === 'newdawn_coronation') {
      addParticle({ type: 'confetti', x: rx(), y: cam.y - 12 + rnd() * 70, vx: (rnd() - 0.5) * 28, vy: 36 + rnd() * 40, life: 5 + rnd() * 2, maxLife: 7, color: ['#ff6b6b', '#ffd93d', '#6bcbff', '#8ce99a', '#ff9ecb', '#c7a6ff'][Math.floor(rnd() * 6)], size: 5, sway: 2.2, drift: 24 });
      if (rnd() < 0.28) addParticle({ type: 'petal', x: rx(), y: ry(), vx: 12 + rnd() * 14, vy: 10 + rnd() * 10, life: 4 + rnd() * 2, maxLife: 6, color: '#ffc2d6', size: 4, sway: 1.6, drift: 12 });
      if (key === 'newdawn_coronation' && state.flags.kingCrowned) {
        addParticle({ type: 'mote', x: rx(), y: ry(), vx: (rnd() - 0.5) * 12, vy: -8 - rnd() * 10, life: 4 + rnd() * 2, maxLife: 6, color: 'rgba(255,228,140,0.85)', size: 4, sway: 1.8, drift: 12 });
      }
    } else if (key === 'ashvale') {
      addParticle({ type: 'leaf', x: rx(), y: cam.y - 10 + rnd() * VIEW_H * 0.45, vx: 22 + rnd() * 24, vy: 16 + rnd() * 18, life: 4 + rnd() * 2, maxLife: 6, color: rnd() < 0.5 ? '#e28036' : (rnd() < 0.5 ? '#f4b352' : '#c95a34'), size: 4, sway: 2.2, drift: 18 });
      if (rnd() < 0.3) addParticle({ type: 'mote', x: rx(), y: ry(), vx: 8 + rnd() * 10, vy: -10 - rnd() * 12, life: 3 + rnd() * 2, maxLife: 5, color: 'rgba(255,214,140,0.7)', size: 4, sway: 1.6, drift: 10 });
    } else if (key === 'frostgate') {
      addParticle({ type: 'snow', x: cam.x - 24 + rnd() * (VIEW_W + 48), y: cam.y - 10 + rnd() * VIEW_H * 0.45, vx: -16 + rnd() * 32, vy: 34 + rnd() * 36, life: 7 + rnd() * 3, maxLife: 10, color: rnd() < 0.35 ? '#d7ecf7' : '#ffffff', size: rnd() < 0.3 ? 6 : 4, sway: 1.4, drift: 14 });
    } else if (key === 'lakeshore') {
      addParticle({ type: 'petal', x: rx(), y: ry(), vx: 12 + rnd() * 16, vy: 8 + rnd() * 10, life: 4 + rnd() * 2, maxLife: 6, color: rnd() < 0.5 ? '#8fe3e0' : '#ffe9a6', size: 4, sway: 1.6, drift: 12 });
      if (rnd() < 0.35) addParticle({ type: 'mote', x: rx(), y: cam.y + VIEW_H * 0.55 + rnd() * 160, vx: 4 + rnd() * 8, vy: -8 - rnd() * 10, life: 3 + rnd() * 2, maxLife: 5, color: 'rgba(200,255,250,0.75)', size: 4, sway: 1.6, drift: 10 });
    } else if (key === 'sunken') {
      addParticle({ type: 'mote', x: rx(), y: ry(), vx: (rnd() - 0.5) * 14, vy: -14 - rnd() * 20, life: 3 + rnd() * 2, maxLife: 5, color: rnd() < 0.5 ? 'rgba(160,240,240,0.7)' : 'rgba(255,224,150,0.6)', size: rnd() < 0.25 ? 6 : 4, sway: 1.8, drift: 12 });
      if (rnd() < 0.25) addParticle({ type: 'spark', x: rx(), y: ry(), vx: (rnd() - 0.5) * 10, vy: -8 - rnd() * 10, life: 2.4 + rnd() * 1.6, maxLife: 4, color: '#8ff2ee', size: 4, sway: 2, drift: 10 });
    } else if (key === 'stormcoast') {
      addParticle({ type: 'rain', x: cam.x - 30 + rnd() * (VIEW_W + 90), y: cam.y - 30 + rnd() * (VIEW_H + 40), vx: -130 - rnd() * 70, vy: 420 + rnd() * 140, life: 1.4, maxLife: 1.4, color: 'rgba(175,215,245,0.55)', size: 4 });
      if (rnd() < 0.12) addParticle({ type: 'mote', x: rx(), y: ry(), vx: 20 + rnd() * 30, vy: 40 + rnd() * 30, life: 1.2, maxLife: 1.2, color: 'rgba(220,240,255,0.5)', size: 4, sway: 2, drift: 18 });
    } else if (key === 'mountain') {
      addParticle({ type: 'snow', x: cam.x - 24 + rnd() * (VIEW_W + 48), y: cam.y - 10 + rnd() * VIEW_H * 0.4, vx: -14 + rnd() * 28, vy: 30 + rnd() * 34, life: 7 + rnd() * 3, maxLife: 10, color: rnd() < 0.35 ? '#d7ecf7' : '#ffffff', size: rnd() < 0.3 ? 6 : 4, sway: 1.4, drift: 14 });
      if (rnd() < 0.1) addParticle({ type: 'leaf', x: rx(), y: cam.y - 10 + rnd() * VIEW_H * 0.5, vx: 18 + rnd() * 16, vy: 14 + rnd() * 14, life: 4 + rnd() * 2, maxLife: 6, color: rnd() < 0.5 ? '#e28036' : '#f4b352', size: 4, sway: 2, drift: 16 });
    } else if (key === 'lostforge') {
      addParticle({ type: 'spark', x: T(14) + (rnd() * 210 - 105), y: T(7.7) - rnd() * 54, vx: (rnd() - 0.5) * 26, vy: -26 - rnd() * 34, life: 1 + rnd() * 1.4, maxLife: 2.4, color: rnd() < 0.55 ? '#6fe9ea' : (rnd() < 0.5 ? '#ffc06a' : '#a9fff4'), size: 4, sway: 3, drift: 16 });
      if (rnd() < 0.35) addParticle({ type: 'mote', x: rx(), y: ry(), vx: 6 + rnd() * 8, vy: 4 + rnd() * 6, life: 4 + rnd() * 2, maxLife: 6, color: '#7ddfe6', size: 4, sway: 1.8, drift: 10 });
    }
  }

  function updateAmbient(dt, t) {
    if (!world) return;
    ambientAcc += dt * ambientRate(world.key);
    let guard = 0;
    while (ambientAcc >= 1 && guard < 6) { ambientAcc -= 1; guard += 1; spawnAmbientOne(world.key); }
    for (const p of particles) {
      p.age += dt;
      p.life -= dt;
      if (p.type === 'burst') {
        p.vy += 240 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      } else if (p.type === 'smoke') {
        p.x += (p.vx + Math.sin(p.age * 1.4 + p.phase) * p.drift * 0.5) * dt;
        p.y += p.vy * dt;
        p.size += dt * 3;
      } else {
        p.x += (p.vx + Math.sin(p.age * p.sway + p.phase) * p.drift) * dt;
        p.y += p.vy * dt;
      }
    }
    particles = particles.filter((p) => p.life > 0.01);
  }

  function drawWorldParticles(t) {
    for (const p of particles) {
      let alpha = 1;
      if (p.age < 0.22) alpha = p.age / 0.22;
      if (p.life < 0.7) alpha = Math.min(alpha, p.life / 0.7);
      if (p.type === 'smoke') alpha *= 0.52;
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = p.color;
      let s = p.size;
      if (p.type === 'confetti') s = Math.sin(p.age * 9 + p.phase) > 0 ? p.size : 3;
      const snap = p.type === 'burst' ? 1 : 4;
      const dx = snap === 4 ? Math.round(p.x / 4) * 4 : Math.round(p.x);
      const dy = snap === 4 ? Math.round(p.y / 4) * 4 : Math.round(p.y);
      if (p.type === 'rain') { ctx.fillRect(dx, dy, 4, 14); ctx.fillRect(dx + 4, dy + 14, 4, 6); continue; }
      ctx.fillRect(dx, dy, s, p.type === 'confetti' ? Math.max(4, p.size + 1) : s);
    }
    ctx.globalAlpha = 1;
  }

  // ==========================================================
  // 26. WORLD RENDER HELPERS
  // ==========================================================
  function drawDynamicObject(g, o, t) {
    if (o.type === 'resource') {
      pixelBlob(g, o.x + 2, o.y - 2, 18, 6, 'rgba(8,14,20,0.25)', 4);
      const bob = Math.round(Math.sin(t * 2.6 + o.x * 0.05));
      if (o.kind === 'wood') {
        g.save(); g.translate(o.x, o.y - 4 + bob); g.rotate(-0.18);
        g.fillStyle = '#5a3c24'; g.fillRect(-20, -7, 40, 10); g.fillStyle = '#8f623b'; g.fillRect(-18, -5, 34, 4); g.fillStyle = '#b98a5c'; g.fillRect(-16, -5, 14, 2); g.fillStyle = '#4a301d'; g.fillRect(14, -7, 6, 10);
        g.restore();
        g.save(); g.translate(o.x - 2, o.y - 2 + bob); g.rotate(0.24);
        g.fillStyle = '#4a301d'; g.fillRect(-16, -6, 32, 8); g.fillStyle = '#7b5433'; g.fillRect(-14, -4, 26, 3);
        g.restore();
        g.fillStyle = '#3f8a4d'; g.fillRect(o.x + 6, o.y - 22 + bob, 8, 5); g.fillRect(o.x + 12, o.y - 26 + bob, 6, 5);
        g.fillStyle = '#7cc56b'; g.fillRect(o.x + 8, o.y - 22 + bob, 4, 2);
        g.fillStyle = '#6b4428'; g.fillRect(o.x - 14, o.y - 12 + bob, 4, 4); g.fillRect(o.x + 2, o.y - 19 + bob, 4, 4);
      } else {
        pixelBlob(g, o.x - 7, o.y - 12 + bob, 12, 10, '#7c8592', 4);
        pixelBlob(g, o.x + 8, o.y - 9 + bob, 10, 8, '#69727f', 4);
        pixelBlob(g, o.x - 9, o.y - 16 + bob, 7, 5, '#b7c0ca', 4);
        pixelBlob(g, o.x + 5, o.y - 13 + bob, 6, 4, '#96a0ac', 4);
        g.fillStyle = '#d9e2ea'; g.fillRect(o.x - 10, o.y - 17 + bob, 4, 3);
      }
      const sp = (Math.sin(t * 4.2 + o.x * 0.03) + 1) / 2;
      g.fillStyle = `rgba(255,240,170,${(0.35 + sp * 0.65).toFixed(2)})`;
      const sx = Math.round((o.x + 15) / 4) * 4, sy = Math.round((o.y - 34 - sp * 6) / 4) * 4;
      g.fillRect(sx - 4, sy, 12, 4); g.fillRect(sx, sy - 4, 4, 12);
      g.fillStyle = '#fff8d8'; g.fillRect(sx, sy, 4, 4);
    } else if (o.type === 'blueprint') {
      const bob = Math.round(Math.sin(t * 2.2 + o.x * 0.04) * 2);
      pixelBlob(g, o.x, o.y - 3, 26, 8, 'rgba(4,8,14,0.35)', 4);
      const grad = g.createLinearGradient(0, o.y - 130, 0, o.y - 36);
      const pulse = 0.38 + 0.18 * Math.sin(t * 3 + o.x);
      grad.addColorStop(0, 'rgba(111,233,234,0)');
      grad.addColorStop(0.55, `rgba(111,233,234,${(pulse * 0.6).toFixed(2)})`);
      grad.addColorStop(1, `rgba(160,250,246,${pulse.toFixed(2)})`);
      g.fillStyle = grad; g.fillRect(o.x - 14, o.y - 132, 28, 94);
      g.fillStyle = '#303a4d'; g.fillRect(o.x - 22, o.y - 18, 44, 18);
      g.fillStyle = '#566579'; g.fillRect(o.x - 19, o.y - 16, 38, 6); g.fillStyle = '#8fa1b5'; g.fillRect(o.x - 17, o.y - 16, 34, 2);
      g.fillStyle = '#222a39'; g.fillRect(o.x - 14, o.y - 36, 28, 20);
      g.fillStyle = '#44536a'; g.fillRect(o.x - 12, o.y - 34, 24, 4);
      g.fillStyle = '#6fe3e0'; g.fillRect(o.x - 8, o.y - 28, 16, 3); g.fillStyle = '#c8fffb'; g.fillRect(o.x - 2, o.y - 34, 4, 12);
      const sx = o.x - 18, sy = o.y - 72 + bob;
      g.fillStyle = '#16202e'; g.fillRect(sx - 3, sy - 3, 42, 28);
      g.fillStyle = '#e9d8a8'; g.fillRect(sx, sy, 36, 22);
      g.fillStyle = '#f7ecc9'; g.fillRect(sx + 2, sy + 2, 32, 8);
      g.fillStyle = '#8b6b3c'; g.fillRect(sx - 4, sy - 4, 6, 30); g.fillRect(sx + 34, sy - 4, 6, 30);
      g.fillStyle = '#3c73a8'; g.fillRect(sx + 7, sy + 4, 20, 3); g.fillRect(sx + 7, sy + 10, 24, 2); g.fillRect(sx + 7, sy + 15, 16, 2);
      g.fillStyle = '#6fe3e0'; g.fillRect(sx + 24, sy + 11, 7, 5);
      for (let i = 0; i < 3; i++) {
        const ph = (t * 1.4 + i * 0.33 + o.x * 0.01) % 1;
        g.fillStyle = `rgba(180,255,250,${(1 - ph).toFixed(2)})`;
        g.fillRect(Math.round((o.x + Math.sin(i * 2 + t) * 22) / 4) * 4, Math.round((o.y - 46 - ph * 48) / 4) * 4, 4, 4);
      }
    } else if (o.type === 'tent') {
      const x = o.x, y = o.y;
      pixelBlob(g, x + 2, y - 2, 60, 12, 'rgba(8,14,20,0.28)', 4);
      const wav = Math.round(Math.sin(t * 2.2 + o.phase) * 2);
      g.fillStyle = '#6d5a3c'; g.fillRect(x - 60, y - 4, 14, 3); g.fillRect(x + 46, y - 4, 14, 3);
      g.fillStyle = '#1c3555';
      g.beginPath(); g.moveTo(x - 54, y); g.lineTo(x, y - 78); g.lineTo(x + 54, y); g.closePath(); g.fill();
      g.fillStyle = '#2f6ba5';
      g.beginPath(); g.moveTo(x - 45, y); g.lineTo(x, y - 71); g.lineTo(x + 7, y); g.closePath(); g.fill();
      g.fillStyle = '#4a88c4';
      g.beginPath(); g.moveTo(x - 38, y); g.lineTo(x - 2, y - 62); g.lineTo(x + 2, y); g.closePath(); g.fill();
      g.fillStyle = '#f2c14e'; g.fillRect(x - 3, y - 64, 6, 22);
      g.fillStyle = '#132840';
      g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + 9, y - 34); g.lineTo(x + 27, y - 29); g.lineTo(x + 29, y); g.closePath(); g.fill();
      g.fillStyle = '#0e1c2e'; g.fillRect(x + 6, y - 27, 16, 27);
      g.fillStyle = '#5a3c24'; g.fillRect(x - 1, y - 98, 3, 28);
      g.fillStyle = '#2f6ba5'; g.fillRect(x + 2, y - 98, 20 + wav, 11);
      g.fillStyle = '#ffe38b'; g.fillRect(x + 8, y - 95, 6, 5);
    } else if (o.type === 'army') {
      drawCharacterShadow(g, o.x, o.y, 1);
      const bob = Math.sin(t * 3.2 + o.phase) > 0.72 ? 1 : 0;
      if (o.spear) {
        const sx = o.x + 14;
        g.fillStyle = '#6b4a2c'; g.fillRect(sx - 1, o.y - 66, 3, 56);
        g.fillStyle = '#d9e2ec'; g.fillRect(sx - 3, o.y - 76, 7, 11);
        g.fillStyle = '#f7fbff'; g.fillRect(sx - 1, o.y - 74, 2, 7);
        g.fillStyle = '#f2c14e'; g.fillRect(sx - 3, o.y - 65, 7, 3);
      }
      drawCharacterSprite(g, 'army', 'down', 0, o.x, o.y, 1, bob);
    } else if (o.type === 'dawnlight') {
      const bob = Math.sin(t * 3 + o.phase) * 3;
      const x = Math.round(o.x / 4) * 4, y = Math.round((o.y - 22 + bob) / 4) * 4;
      const glowR = 22 + Math.sin(t * 4 + o.phase) * 3;
      g.save();
      g.globalCompositeOperation = 'screen';
      const gr = g.createRadialGradient(x, y, 0, x, y, glowR);
      gr.addColorStop(0, 'rgba(255,232,150,0.6)');
      gr.addColorStop(0.5, 'rgba(255,210,110,0.22)');
      gr.addColorStop(1, 'rgba(255,210,110,0)');
      g.fillStyle = gr; g.fillRect(x - glowR, y - glowR, glowR * 2, glowR * 2);
      g.restore();
      g.fillStyle = 'rgba(255,220,120,0.3)'; g.fillRect(x - 10, y - 2, 20, 4); g.fillRect(x - 2, y - 10, 4, 20);
      g.fillStyle = '#ffd66b'; g.fillRect(x - 8, y - 2, 16, 4); g.fillRect(x - 2, y - 8, 4, 16);
      g.fillStyle = '#fff3c4'; g.fillRect(x - 4, y - 4, 8, 8);
      g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 2, 4, 4);
      if (Math.sin(t * 2 + o.phase) > 0.55) { g.fillStyle = '#fff8dc'; g.fillRect(x + 10, y - 10, 4, 4); g.fillRect(x - 14, y + 6, 4, 4); }
    } else if (o.type === 'relic') {
      const x = o.x, y = o.y, col = o.color || '#ffe27a';
      const bob = Math.round(Math.sin(t * 2.3 + o.phase) * 2);
      pixelBlob(g, x, y - 3, 24, 8, 'rgba(6,12,18,0.34)', 4);
      g.save(); g.globalCompositeOperation = 'screen';
      const grad = g.createLinearGradient(0, y - 120, 0, y - 24);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.6, 'rgba(255,240,180,0.12)');
      grad.addColorStop(1, 'rgba(255,240,180,0.28)');
      g.fillStyle = grad; g.fillRect(x - 22, y - 120, 44, 100);
      g.restore();
      if (o.variant === 'banner') {
        g.fillStyle = '#3c2a1c'; g.fillRect(x - 16, y - 62, 3, 62);
        g.fillStyle = '#8a603c'; g.fillRect(x - 15, y - 60, 1, 58);
        g.fillStyle = '#f2c14e'; g.fillRect(x - 17, y - 66, 5, 5);
        g.fillStyle = col; g.fillRect(x - 13, y - 60 + bob, 32, 26);
        g.fillStyle = 'rgba(255,255,255,0.26)'; g.fillRect(x - 11, y - 57 + bob, 26, 5);
        g.fillStyle = '#fff3c4'; g.fillRect(x - 2, y - 50 + bob, 8, 8);
        g.fillStyle = '#2a1b12'; g.beginPath(); g.moveTo(x - 13, y - 34 + bob); g.lineTo(x + 19, y - 34 + bob); g.lineTo(x + 3, y - 24 + bob); g.closePath(); g.fill();
        g.fillStyle = '#e9d8b0'; g.fillRect(x - 22, y - 8, 44, 8); g.fillStyle = '#b9a27a'; g.fillRect(x - 20, y - 5, 40, 3);
      } else if (o.variant === 'charm') {
        g.fillStyle = '#49606c'; g.fillRect(x - 20, y - 14, 40, 14);
        g.fillStyle = '#7fa0a8'; g.fillRect(x - 17, y - 12, 34, 5);
        g.fillStyle = '#c8e6e2'; g.fillRect(x - 14, y - 10, 28, 2);
        const bob2 = y - 34 + bob;
        if (col === '#ff9dbb') {
          g.fillStyle = '#c75278'; g.fillRect(x - 6, y - 46 + bob, 12, 18); g.fillRect(x - 14, y - 40 + bob, 8, 12); g.fillRect(x + 6, y - 42 + bob, 8, 12);
          g.fillStyle = col; g.fillRect(x - 4, y - 44 + bob, 8, 14); g.fillRect(x - 12, y - 38 + bob, 6, 8); g.fillRect(x + 6, y - 40 + bob, 6, 8);
          g.fillStyle = '#ffe6a3'; g.fillRect(x - 2, y - 42 + bob, 4, 6);
        } else if (col === '#ffe07a') {
          g.fillStyle = '#d99a2e'; g.fillRect(x - 12, bob2, 24, 8); g.fillRect(x - 6, bob2 - 8, 12, 24);
          g.fillStyle = col; g.fillRect(x - 8, bob2 + 2, 16, 4); g.fillRect(x - 2, bob2 - 6, 4, 20);
          g.fillStyle = '#fffbe6'; g.fillRect(x - 2, bob2 - 2, 4, 6);
        } else {
          pixelBlob(g, x, y - 36 + bob, 12, 12, '#7fcfd6', 4);
          pixelBlob(g, x, y - 36 + bob, 8, 8, col, 4);
          g.fillStyle = '#ffffff'; g.fillRect(x - 3, y - 40 + bob, 4, 4);
        }
      } else if (o.variant === 'sigil') {
        g.fillStyle = '#1d5664'; g.fillRect(x - 24, y - 16, 48, 16);
        g.fillStyle = '#3f8f96'; g.fillRect(x - 20, y - 14, 40, 5);
        const sy = y - 46 + bob;
        pixelBlob(g, x, sy, 20, 20, 'rgba(180,250,250,0.18)', 4);
        pixelBlob(g, x, sy, 15, 15, col, 4);
        pixelBlob(g, x, sy, 8, 8, '#173c48', 4);
        g.fillStyle = '#fff8dc'; g.fillRect(x - 2, sy - 12, 4, 24); g.fillRect(x - 12, sy - 2, 24, 4); g.fillRect(x - 7, sy - 7, 14, 14);
        if (col === '#ff9dbb') { g.fillStyle = '#ffd0dd'; g.fillRect(x - 7, sy - 7, 4, 4); g.fillRect(x + 3, sy + 3, 4, 4); }
        else if (col === '#ffe07a') { g.fillStyle = '#fff3c4'; g.fillRect(x - 3, sy - 3, 6, 6); }
        else { g.fillStyle = '#ffffff'; g.fillRect(x - 2, sy - 2, 4, 4); }
      } else {
        // sealed order scroll
        g.fillStyle = '#d9c08a'; g.fillRect(x - 24, y - 38 + bob, 48, 26);
        g.fillStyle = '#f7ecc9'; g.fillRect(x - 21, y - 35 + bob, 42, 20);
        g.fillStyle = '#8b6b3c'; g.fillRect(x - 27, y - 42 + bob, 7, 34); g.fillRect(x + 20, y - 42 + bob, 7, 34);
        g.fillStyle = '#5c4528'; g.fillRect(x - 14, y - 30 + bob, 28, 3); g.fillRect(x - 14, y - 24 + bob, 22, 2); g.fillRect(x - 14, y - 19 + bob, 16, 2);
        g.fillStyle = '#c23737'; g.fillRect(x + 4, y - 18 + bob, 12, 12); g.fillStyle = '#ffd66b'; g.fillRect(x + 8, y - 14 + bob, 4, 4);
        g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x - 21, y - 35 + bob, 42, 3);
      }
      for (let i = 0; i < 3; i++) {
        const ph = (t * 1.1 + i * 0.33 + o.phase) % 1;
        g.fillStyle = `rgba(255,240,180,${((1 - ph) * 0.7).toFixed(2)})`;
        g.fillRect(Math.round((x + Math.sin(i * 2.2 + t * 1.3) * 18) / 4) * 4, Math.round((y - 36 - ph * 44) / 4) * 4, 4, 4);
      }
    }
  }

  function drawQuestMarker(g, x, y, t) {
    const bob = Math.round(Math.sin(t * 4) * 2);
    const bx = Math.round((x - 8) / 2) * 2, by = Math.round((y + bob) / 2) * 2;
    g.fillStyle = '#0b1220'; g.fillRect(bx + 4, by + 18, 8, 4); g.fillRect(bx + 6, by + 22, 4, 4);
    g.fillStyle = '#f2c14e'; g.fillRect(bx + 4, by + 16, 8, 4); g.fillRect(bx + 6, by + 20, 4, 4);
    g.fillStyle = '#0b1220'; g.fillRect(bx - 2, by - 2, 20, 22);
    g.fillStyle = '#f2c14e'; g.fillRect(bx, by, 16, 18);
    g.fillStyle = '#fff0b8'; g.fillRect(bx + 1, by + 1, 14, 4);
    g.fillStyle = '#2a1806'; g.fillRect(bx + 6, by + 3, 4, 8); g.fillRect(bx + 6, by + 13, 4, 3);
    const ay = by - 14 + Math.round(Math.sin(t * 5) * 2);
    g.fillStyle = '#0b1220'; g.fillRect(bx + 2, ay + 2, 12, 4); g.fillRect(bx + 4, ay + 6, 8, 4); g.fillRect(bx + 6, ay + 10, 4, 4);
    g.fillStyle = '#fff0b8'; g.fillRect(bx + 4, ay, 8, 4); g.fillRect(bx + 6, ay + 4, 4, 4);
  }

  function drawNpc(g, n, t, isQuest) {
    drawCharacterShadow(g, n.x, n.y, 1);
    const frame = n.follower ? follower.frame : 0;
    const bob = n.follower && frame === 1 ? 1 : 0;
    drawCharacterSprite(g, n.defId, n.dir, frame, n.x, n.y, 1, bob);
    if (isQuest) drawQuestMarker(g, n.x, n.y - (n.markerUp || 68), t);
  }

  function drawPlayerChar(t) {
    drawCharacterShadow(ctx, player.x, player.y, 1);
    const bob = player.moving && player.frame === 1 ? 1 : 0;
    drawCharacterSprite(ctx, state.flags.kingCrowned ? 'kael_king' : 'kael', player.dir, player.frame, player.x, player.y, 1, bob);
  }

  function drawWaterFx(g, t, area) {
    if (!area.grid) return;
    for (let ty = 0; ty < area.rows; ty++) {
      for (let tx = 0; tx < area.cols; tx++) {
        if (area.grid[ty][tx] !== 'water') continue;
        const px = tx * TILE, py = ty * TILE;
        const h = hash2(tx + 9, ty + 14);
        const ph = Math.sin(t * 1.8 + tx * 0.8 + ty * 0.5 + (h % 7));
        if (ph > 0.05) {
          g.fillStyle = `rgba(190,236,246,${(0.22 + ph * 0.34).toFixed(2)})`;
          g.fillRect(px + 8 + (h % 4) * 4, py + 8 + ((h >> 2) % 5) * 4, 12, 4);
        }
        if (h % 3 === 0) {
          const step = Math.floor(t * 2 + (h % 5)) % 3;
          g.fillStyle = 'rgba(255,255,255,0.26)';
          g.fillRect(px + 20 - (h % 5) * 4, py + 30 - step * 4, 8, 4);
        }
      }
    }
  }

  function drawWaterfall(t) {
    const wf = world.waterfall;
    if (!wf) return;
    const open = mountainDoorAnim;
    const x = wf.x, top = wf.top, bottom = wf.bottom + 10, half = wf.width / 2;
    // upper lip foam
    ctx.fillStyle = '#d4f1f7'; ctx.fillRect(x - half - 6, top - 4, wf.width + 12, 8);
    ctx.fillStyle = '#f2fbfd'; ctx.fillRect(x - half, top - 4, wf.width, 4);
    const parts = [[-1, x - half, 0], [1, x, half]];
    for (const [side, sxBase, sw] of parts) {
      const off = side * open * 42;
      const alpha = 1 - open * 0.82;
      if (alpha <= 0.03) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#4b9fc4'; ctx.fillRect(sxBase + off, top + 4, sw, bottom - top - 4);
      ctx.fillStyle = '#7cc8e2'; ctx.fillRect(sxBase + 3 + off, top + 4, sw - 10, bottom - top - 8);
      for (let i = 0; i < 4; i++) {
        const sxp = sxBase + 4 + i * 6 + off;
        const yo = ((t * 110 + i * 29) % (bottom - top - 12));
        ctx.fillStyle = i % 2 ? '#e2f8fc' : '#b6e6f2';
        ctx.fillRect(Math.round(sxp / 4) * 4, Math.round((top + 8 + yo) / 4) * 4, 4, 16);
      }
      for (let i = 0; i < 4; i++) {
        const fw = 10 + Math.round(Math.sin(t * 4 + i + side) * 2);
        ctx.fillStyle = '#e6f8fc';
        ctx.fillRect(sxBase + 2 + i * 7 + off, bottom - 2 + (i % 2) * 4, fw, 6);
      }
      ctx.globalAlpha = 1;
    }
    if (open < 0.12) {
      ctx.fillStyle = 'rgba(28,88,120,0.22)'; ctx.fillRect(x - 2, top + 4, 4, bottom - top - 8);
    }
    for (let i = 0; i < 5; i++) {
      const ph = (t * 0.6 + i * 0.2) % 1;
      ctx.fillStyle = `rgba(224,246,252,${((1 - ph) * 0.55).toFixed(2)})`;
      ctx.fillRect(Math.round((x - half + i * 14 + Math.sin(t * 1.7 + i) * 5) / 4) * 4, Math.round((bottom - 6 - ph * 14) / 4) * 4, 8, 8);
    }
  }

  function drawFlameAt(g, x, y, s, t, seed) {
    const fl = Math.sin(t * 9 + (seed || 0)) * 2 * s;
    pixelBlob(g, x, y - 6 * s, 22 * s, 9 * s, 'rgba(255,120,40,0.24)', 4);
    pixelBlob(g, x + fl * 0.4, y - 18 * s, 15 * s, 22 * s, '#e8542f', 4);
    g.fillStyle = '#e8542f';
    g.beginPath(); g.moveTo(x - 8 * s, y - 28 * s); g.lineTo(x + fl, y - 60 * s - Math.sin(t * 7 + x) * 4 * s); g.lineTo(x + 10 * s, y - 28 * s); g.closePath(); g.fill();
    pixelBlob(g, x + fl * 0.5, y - 15 * s, 10 * s, 16 * s, '#ff9f3d', 4);
    g.fillStyle = '#ff9f3d';
    g.beginPath(); g.moveTo(x - 5 * s, y - 24 * s); g.lineTo(x + fl * 0.7 + 2 * s, y - 50 * s); g.lineTo(x + 7 * s, y - 24 * s); g.closePath(); g.fill();
    pixelBlob(g, x, y - 11 * s, 6 * s, 9 * s, '#ffe27a', 4);
    for (let i = 0; i < 4; i++) {
      const ph = (t * 0.7 + i * 0.25 + (seed || 0)) % 1;
      g.fillStyle = `rgba(255,214,110,${(1 - ph).toFixed(2)})`;
      g.fillRect(Math.round((x + Math.sin(t * 3 + i * 2 + (seed || 0)) * 15 * s) / 4) * 4, Math.round((y - 30 * s - ph * 52 * s) / 4) * 4, 4, 4);
    }
  }

  function drawFlames(t) {
    if (!world) return;
    for (const f of world.fires) drawFlameAt(ctx, f.x, f.y, f.size, t, f.x * 0.013);
  }

  function drawLighting(t, camX, camY) {
    if (!world.ambient) return;
    const amb = world.ambient;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = amb.overlay;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalCompositeOperation = 'screen';
    const addGlow = (wx, wy, r, color, strength) => {
      if (r <= 0 || strength <= 0) return;
      const sx = wx - camX, sy = wy - camY;
      if (sx < -r || sx > VIEW_W + r || sy < -r || sy > VIEW_H + r) return;
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      grad.addColorStop(0, `rgba(${color},${clamp(strength, 0, 0.85).toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(${color},${clamp(strength * 0.36, 0, 0.5).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${color},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    };
    for (const L of world.lights) {
      const fl = 1 + (L.flicker ? Math.sin(t * 7 + L.x * 0.07) * L.flicker * 2 : 0);
      addGlow(L.x, L.y, L.r, L.color, L.strength * fl);
    }
    for (const f of world.fires) {
      const fl = 1 + Math.sin(t * 9 + f.x * 0.1) * 0.12;
      addGlow(f.x, f.y - 8, 150 * f.size * fl, '255,170,86', 0.4 * f.size);
    }
    if (world.key === 'lostforge') {
      for (const b of BLUEPRINTS) {
        if (!state.flags.picked[b.key]) addGlow(b.x, b.y - 56, 112, '111,233,234', 0.3 + Math.sin(t * 3 + b.x) * 0.05);
      }
    }
    const relicList = RELIC_AREAS[world.key];
    if (relicList) {
      for (const r of relicList) {
        if (!state.flags.picked[r.key]) addGlow(r.x, r.y - 38, 104, '255,235,170', 0.26 + Math.sin(t * 2.6 + r.x * 0.03) * 0.05);
      }
    }
    if (world.key === 'stormcoast') {
      for (const b of STORM_BEACONS) {
        if (state.flags.picked[b.key]) addGlow(b.x, b.y - 72, 220, '255,172,88', 0.5 + Math.sin(t * 7 + b.x * 0.07) * 0.06);
      }
    }
    if (world.dawnlights && world.dawnlights.length) {
      for (const d of world.dawnlights) {
        if (!state.flags.dawnlights[d.key]) addGlow(d.x, d.y - 20, 54, '255,228,140', 0.26 + Math.sin(t * 3.5 + d.x * 0.05) * 0.06);
      }
    }
    const pl = amb.playerLight;
    if (pl) addGlow(player.x, player.y - 22, pl.r, pl.color, pl.strength + Math.sin(t * 5) * 0.015);
    ctx.restore();
  }

  function drawBeaconScreen(obj, camX, camY, t) {
    const target = obj.target;
    if (!target) return;
    const sx = target.x - camX, sy = target.y - camY;
    const pad = 36;
    const onScreen = sx > 28 && sx < VIEW_W - 28 && sy > 60 && sy < VIEW_H - 26;
    if (target.isNpc) {
      if (onScreen) return; // the bouncing "!" marker sits above the NPC
    } else if (onScreen) {
      const bob = Math.round(Math.sin(t * 4) * 3);
      const px = Math.round(sx / 4) * 4, py = Math.round((sy - 26 - bob) / 4) * 4;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const grad = ctx.createRadialGradient(px, py, 0, px, py, 36);
      grad.addColorStop(0, 'rgba(255,225,140,0.45)'); grad.addColorStop(1, 'rgba(255,225,140,0)');
      ctx.fillStyle = grad; ctx.fillRect(px - 36, py - 36, 72, 72);
      ctx.restore();
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(px - 12, py - 4, 24, 8); ctx.fillRect(px - 8, py - 10, 16, 20); ctx.fillRect(px - 4, py - 14, 8, 28);
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(px - 8, py - 4, 16, 8); ctx.fillRect(px - 4, py - 10, 8, 20); ctx.fillRect(px, py - 14, 4, 28);
      ctx.fillStyle = '#fff6cc'; ctx.fillRect(px - 4, py - 8, 4, 8);
      ctx.fillStyle = '#fff0b8';
      ctx.fillRect(px - 6, py + 18, 12, 4); ctx.fillRect(px - 4, py + 22, 8, 4); ctx.fillRect(px - 2, py + 26, 4, 4);
      return;
    }
    // off-screen indicator arrow
    const cx = clamp(sx, pad, VIEW_W - pad), cy = clamp(sy, pad, VIEW_H - pad);
    const ang = Math.atan2(sy - cy, sx - cx);
    const pulse = 1 + Math.sin(t * 5) * 0.08;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(11,18,32,0.82)'; pixelBlob(ctx, 0, 0, 24, 24, 'rgba(11,18,32,0.52)', 4);
    ctx.fillStyle = '#0b1220'; ctx.fillRect(-6, -18, 26, 36);
    ctx.fillStyle = '#f2c14e'; ctx.fillRect(0, -13, 16, 26); ctx.fillRect(14, -8, 8, 16); ctx.fillRect(20, -4, 6, 8);
    ctx.fillStyle = '#fff3c4'; ctx.fillRect(3, -6, 9, 12);
    ctx.restore();
  }

  // ==========================================================
  // 27. RENDER — EXPLORE, BATTLE & TITLE ART
  // ==========================================================
  function renderExplore(t) {
    if (!world) return;
    const sh = shake.time > 0 ? shake.mag * clamp(shake.time / Math.max(0.01, shake.duration), 0, 1) : 0;
    const shx = sh ? Math.round((Math.random() * 2 - 1) * sh) : 0;
    const shy = sh ? Math.round((Math.random() * 2 - 1) * sh) : 0;
    const camX = Math.round(cam.x) + shx, camY = Math.round(cam.y) + shy;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#0a1120'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.save();
    ctx.translate(-camX, -camY);
    ctx.drawImage(world.groundCanvas, 0, 0);
    drawWaterFx(ctx, t, world);
    const questIds = getQuestNpcIds();
    const items = [];
    for (const p of world.props) items.push({ y: propBaseY(p), kind: 'prop', p });
    for (const n of getNPCs()) items.push({ y: n.y, kind: 'npc', n });
    for (const o of getDynamicObjects()) items.push({ y: o.baseY, kind: 'obj', o });
    items.push({ y: player.y, kind: 'player' });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      if (it.kind === 'prop') drawProp(ctx, it.p, t, world.env);
      else if (it.kind === 'npc') drawNpc(ctx, it.n, t, questIds.includes(it.n.id));
      else if (it.kind === 'obj') drawDynamicObject(ctx, it.o, t);
      else drawPlayerChar(t);
    }
    if (world.key === 'mountain') drawWaterfall(t);
    ctx.restore();
    drawLighting(t, camX, camY);
    if (world.key === 'stormcoast') {
      const flash = Math.max(0, Math.sin(t * 2.1 + 0.4) - 0.93) * 12;
      if (flash > 0.02) {
        const a = Math.min(0.32, flash * 0.11);
        ctx.fillStyle = `rgba(205,232,255,${a.toFixed(3)})`;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        ctx.fillStyle = 'rgba(235,248,255,0.9)';
        let lx = 620, ly = 0;
        for (let i = 0; i < 12; i++) {
          ctx.fillRect(Math.round(lx / 4) * 4, ly, 6, 22);
          ly += 26;
          lx += (i % 2 ? 26 : -22) + (((i * 7) % 3) - 1) * 10;
        }
      }
    }
    ctx.save();
    ctx.translate(-camX, -camY);
    drawFlames(t);
    drawWorldParticles(t);
    ctx.restore();
    if (state.started && !endingOpen && !dialogue.active) drawBeaconScreen(getObjective(), camX, camY, t);
  }

  function battleWallBricks(g, ax, ay, aw, ah, bw, bh) {
    const cols = ['#5c565a', '#6c6468', '#504b50', '#777074'];
    let row = 0;
    for (let by = ay; by < ay + ah; by += bh, row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let bx = ax - off; bx < ax + aw; bx += bw) {
        const x0 = Math.max(ax, Math.round(bx / 4) * 4), x1 = Math.min(ax + aw, Math.round((bx + bw - 2) / 4) * 4);
        if (x1 - x0 < 4) continue;
        const hsh = hash2(Math.round(bx), Math.round(by));
        g.fillStyle = cols[hsh % cols.length];
        g.fillRect(x0, by, x1 - x0, Math.min(bh - 2, ay + ah - by));
        g.fillStyle = 'rgba(255,255,255,0.11)'; g.fillRect(x0, by, x1 - x0, 2);
        g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x0, Math.min(ay + ah - 2, by + bh - 4), x1 - x0, 2);
      }
    }
  }

  function renderCaptureBattle(t) {
    const b = battle;
    if (!b) return;
    const sh = shake.time > 0 ? shake.mag * clamp(shake.time / Math.max(0.01, shake.duration), 0, 1) : 0;
    const shx = sh ? Math.round((Math.random() * 2 - 1) * sh) : 0;
    const shy = sh ? Math.round((Math.random() * 2 - 1) * sh) : 0;
    ctx.save();
    ctx.translate(shx, shy);
    ctx.clearRect(-16, -16, VIEW_W + 32, VIEW_H + 32);
    // ---- dusk sky over the northern fortress ----
    const sky = ['#0a0d2a', '#101439', '#181847', '#231b52', '#321f5c', '#472661', '#5f2d62', '#7d3860', '#9f485c', '#bd5b58'];
    for (let i = 0; i < sky.length; i++) {
      ctx.fillStyle = sky[i];
      ctx.fillRect(-12, i * 14 + Math.round(Math.sin(i * 1.3) * 4), VIEW_W + 24, 21);
    }
    for (let i = 0; i < 28; i++) {
      const sx = (i * 149 + 23) % VIEW_W, sy = (i * 41) % 86;
      const tw = 0.28 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2 + i));
      ctx.fillStyle = `rgba(255,236,205,${tw.toFixed(2)})`;
      const ss = i % 4 === 0 ? 4 : 2;
      ctx.fillRect(sx, sy, ss, ss);
    }
    pixelBlob(ctx, 492, 130, 84, 84, 'rgba(255,150,96,0.16)', 8);
    pixelBlob(ctx, 492, 130, 64, 64, '#d9774c', 8);
    pixelBlob(ctx, 492, 130, 48, 48, '#f2a55a', 8);
    pixelBlob(ctx, 492, 130, 32, 32, '#ffd27a', 8);
    // mountains
    const ridge = (pts, color) => {
      ctx.fillStyle = color; ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.lineTo(VIEW_W + 20, 200); ctx.lineTo(-20, 200); ctx.closePath(); ctx.fill();
    };
    ridge([[-20, 152], [96, 108], [206, 142], [330, 96], [458, 138], [588, 100], [716, 140], [836, 104], [980, 142]], '#211c4a');
    ridge([[-20, 172], [140, 132], [288, 164], [430, 128], [612, 166], [792, 128], [980, 160]], '#16143a');
    // ---- Blackspire fortress silhouette ----
    const B = { stone: '#12101e', stone2: '#191627', edge: '#2b2438', red: '#7a2530', redLit: '#ff7c5a', glow: '#ffb066' };
    const Q = (v) => Math.round(v / 4) * 4;
    const spireShape = (cx, topY, baseY, halfW, color, color2) => {
      const steps = Math.ceil((baseY - topY) / 4);
      for (let i = 0; i < steps; i++) {
        const y = Q(baseY - (i + 1) * 4);
        const frac = clamp((y - topY) / (baseY - topY), 0, 1);
        const half = Math.round((halfW * (0.08 + frac * 0.92)) / 4) * 4;
        ctx.fillStyle = color; ctx.fillRect(Q(cx) - half, y, half * 2, 4);
        ctx.fillStyle = color2; ctx.fillRect(Q(cx) - half + 4, y, Math.max(4, half - 4), 4);
      }
      ctx.fillStyle = B.edge; ctx.fillRect(Q(cx) - 2, Q(topY) - 16, 4, 18);
    };
    const tower = (tx, topY, w, h) => {
      ctx.fillStyle = B.stone; ctx.fillRect(Q(tx - w / 2), topY, w, h);
      ctx.fillStyle = B.edge; ctx.fillRect(Q(tx - w / 2), topY, w, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.045)'; ctx.fillRect(Q(tx - w / 2) + 4, topY + 4, Math.max(4, w / 2 - 6), h - 4);
      for (let bx = tx - w / 2; bx < tx + w / 2; bx += 16) {
        ctx.fillStyle = B.stone; ctx.fillRect(Q(bx), topY - 10, 10, 10);
        ctx.fillStyle = B.stone2; ctx.fillRect(Q(bx), topY - 10, 10, 3);
      }
      ctx.fillStyle = B.edge; ctx.fillRect(Q(tx - w / 2), topY - 10, w, 3);
    };
    spireShape(338, 64, 150, 32, B.stone2, B.stone);
    spireShape(612, 58, 150, 34, B.stone2, B.stone);
    spireShape(476, 24, 170, 48, B.stone2, B.stone);
    spireShape(248, 60, 130, 36, B.stone, B.stone2);
    tower(248, 96, 84, 92);
    spireShape(712, 68, 130, 34, B.stone, B.stone2);
    tower(712, 104, 80, 84);
    spireShape(478, 16, 120, 44, B.stone2, B.stone);
    tower(478, 84, 136, 102);
    // curtain walls
    ctx.fillStyle = B.stone; ctx.fillRect(110, 128, 740, 58);
    ctx.fillStyle = B.stone2; ctx.fillRect(110, 128, 740, 8);
    ctx.fillStyle = B.edge; ctx.fillRect(110, 178, 740, 6);
    for (let bx = 110; bx < 850; bx += 22) {
      ctx.fillStyle = B.stone; ctx.fillRect(bx, 118, 14, 12);
      ctx.fillStyle = B.stone2; ctx.fillRect(bx, 118, 14, 3);
    }
    // gatehouse
    ctx.fillStyle = B.stone2; ctx.fillRect(410, 98, 140, 92);
    ctx.fillStyle = B.edge; ctx.fillRect(410, 98, 140, 4);
    ctx.fillStyle = '#080711'; ctx.fillRect(436, 140, 88, 46); ctx.fillRect(444, 128, 72, 14); ctx.fillRect(456, 120, 48, 10);
    ctx.fillStyle = B.red; ctx.fillRect(442, 146, 76, 40);
    ctx.fillStyle = '#d2543e'; ctx.fillRect(446, 150, 68, 32);
    ctx.fillStyle = B.glow; ctx.fillRect(462, 154, 36, 26);
    ctx.fillStyle = '#18141f';
    for (let bx = 446; bx < 520; bx += 12) ctx.fillRect(bx, 140, 4, 44);
    ctx.fillRect(440, 158, 82, 4);
    // lit slits
    const slit = (wx, wy) => {
      ctx.fillStyle = '#0a0814'; ctx.fillRect(wx - 4, wy - 4, 12, 22);
      ctx.fillStyle = B.redLit; ctx.fillRect(wx - 2, wy - 2, 8, 8);
      ctx.fillStyle = '#ffd08a'; ctx.fillRect(wx, wy, 4, 4);
    };
    slit(248, 130); slit(248, 158); slit(478, 118); slit(478, 146); slit(712, 134); slit(712, 160); slit(160, 146); slit(800, 150);
    // red-black banners
    const darkBanner = (bx, by) => {
      const wav = Math.round(Math.sin(t * 3 + bx * 0.06) * 3);
      ctx.fillStyle = '#0c0a14'; ctx.fillRect(bx - 3, by - 4, 30, 5);
      ctx.fillStyle = '#15121d'; ctx.fillRect(bx, by, 24, 46);
      ctx.fillStyle = '#221d2c'; ctx.fillRect(bx + 3, by + 3, 18, 8);
      ctx.fillStyle = B.red; ctx.fillRect(bx + 9, by + 18, 6, 14);
      ctx.fillStyle = '#d2543e'; ctx.fillRect(bx + 11, by + 22, 2, 6);
      ctx.fillStyle = '#0e0c16'; ctx.beginPath(); ctx.moveTo(bx, by + 46); ctx.lineTo(bx + 12 + wav, by + 54); ctx.lineTo(bx + 24 + wav, by + 46); ctx.closePath(); ctx.fill();
    };
    darkBanner(230, 116); darkBanner(696, 124); darkBanner(380, 134); darkBanner(552, 134);
    // ---- battle-scarred courtyard ----
    ctx.fillStyle = '#252233'; ctx.fillRect(-12, 184, VIEW_W + 24, 430);
    for (let i = 0; i < 26; i++) {
      const gx = (i * 113 + 41) % VIEW_W, gy = 200 + ((i * 71) % 330);
      pixelBlob(ctx, gx, gy, 34, 10, i % 2 ? 'rgba(18,17,28,0.35)' : 'rgba(54,50,70,0.32)', 4);
    }
    for (let y = 178; y < 520; y += 8) {
      const u = clamp((y - 178) / 320, 0, 1);
      const half = 72 + u * 356;
      ctx.fillStyle = (Math.floor(y / 8) % 2) ? '#3b3648' : '#413b50';
      ctx.fillRect(Math.round((480 - half) / 4) * 4, y, Math.round(half * 2 / 4) * 4, 8);
      ctx.fillStyle = 'rgba(18,16,26,0.5)';
      ctx.fillRect(Math.round((480 - half) / 4) * 4, y, 8, 8);
      ctx.fillRect(Math.round((480 + half - 8) / 4) * 4, y, 8, 8);
    }
    for (const [ax, ay] of [[290, 386], [648, 332], [520, 286], [414, 448], [700, 438], [362, 472]]) {
      ctx.fillStyle = '#3b2a22'; ctx.fillRect(ax, ay, 4, 22); ctx.fillStyle = '#d8d2c4'; ctx.fillRect(ax, ay - 4, 4, 6);
      ctx.fillStyle = '#b9554a'; ctx.fillRect(ax - 2, ay + 18, 8, 4);
    }
    for (const [sx, sy] of [[346, 396], [664, 414], [528, 430]]) {
      ctx.fillStyle = '#241f2e'; ctx.fillRect(sx - 9, sy - 7, 18, 14);
      ctx.fillStyle = '#8a2d38'; ctx.fillRect(sx - 5, sy - 4, 10, 8);
      ctx.fillStyle = '#c49a4e'; ctx.fillRect(sx - 2, sy - 2, 4, 4);
    }
    drawTree(ctx, { x: 52, y: 462, variant: 'snowpine', size: 0.95 }, t);
    drawTree(ctx, { x: 86, y: 386, variant: 'pine', size: 0.8 }, t);
    drawTree(ctx, { x: 910, y: 464, variant: 'snowpine', size: 0.95 }, t);
    drawTree(ctx, { x: 876, y: 388, variant: 'pine', size: 0.8 }, t);
    drawRockProp(ctx, { x: 70, y: 492, size: 0.9, moss: true });
    drawRockProp(ctx, { x: 896, y: 494, size: 0.9, moss: true });
    // ---- New Dawn's battle line at the bottom ----
    ctx.fillStyle = '#1e2f3f'; ctx.fillRect(-12, 520, VIEW_W + 24, 92);
    ctx.fillStyle = '#2c4257'; ctx.fillRect(-12, 520, VIEW_W + 24, 8);
    for (let bx = 10; bx < VIEW_W; bx += 42) {
      ctx.fillStyle = '#3d2a1c'; ctx.fillRect(bx, 512, 10, 36);
      ctx.fillStyle = '#8a623f'; ctx.fillRect(bx + 2, 514, 4, 30);
      ctx.fillStyle = '#c9d4e0'; ctx.fillRect(bx + 1, 505, 8, 8);
      ctx.fillStyle = '#9aa7b6'; ctx.fillRect(bx + 4, 508, 2, 5);
    }
    ctx.fillStyle = '#182636'; ctx.fillRect(-12, 548, VIEW_W + 24, 70);
    const allyBanner = (bx, by) => {
      const wav = Math.round(Math.sin(t * 3 + bx) * 2);
      ctx.fillStyle = '#5a3c24'; ctx.fillRect(bx - 2, by - 34, 4, 74);
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(bx - 4, by - 38, 8, 5);
      ctx.fillStyle = '#234d83'; ctx.fillRect(bx + 2, by - 32, 26 + wav, 40);
      ctx.fillStyle = '#3270b0'; ctx.fillRect(bx + 5, by - 29, 20 + wav, 10);
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(bx + 10, by - 14, 8, 8);
      ctx.fillStyle = '#1c3c68'; ctx.beginPath(); ctx.moveTo(bx + 2, by + 8); ctx.lineTo(bx + 15, by + 16); ctx.lineTo(bx + 28, by + 8); ctx.closePath(); ctx.fill();
    };
    allyBanner(116, 540); allyBanner(816, 540);
    // Kael's companions holding the line at the corners
    drawCharacterShadow(ctx, 64, 566, 1); drawCharacterSprite(ctx, 'rowan', 'up', 0, 64, 566, 1, 0);
    drawCharacterShadow(ctx, 900, 568, 1); drawCharacterSprite(ctx, 'doran', 'up', 0, 900, 568, 1, 0);
    drawCharacterShadow(ctx, 852, 578, 1); drawCharacterSprite(ctx, 'guard', 'up', 0, 852, 578, 1, 0);
    drawCharacterShadow(ctx, 110, 580, 1); drawCharacterSprite(ctx, 'army', 'up', 0, 110, 580, 1, 0);
    // ---- entities ----
    const actors = b.enemies.map((e) => ({ y: e.y, e })).concat([{ y: b.player.y, p: b.player }]);
    actors.sort((a, c) => a.y - c.y);
    for (const a of actors) {
      if (a.e) {
        const e = a.e;
        const sc = e.scale || 1;
        const defId = e.defId || 'soldier';
        const bob = e.frame === 1 ? 1 : 0;
        const lunge = (e.state === 'gate' && e.stun <= 0) ? Math.round(Math.abs(Math.sin(t * 8 + e.phase)) * 4) : 0;
        drawCharacterShadow(ctx, e.x, e.y + lunge, sc);
        drawCharacterSprite(ctx, defId, 'down', e.frame, e.x, e.y + lunge, sc, bob);
        if (e.hitFlash > 0) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.65;
          drawCharacterSprite(ctx, defId, 'down', e.frame, e.x, e.y + lunge, sc, bob);
          ctx.restore();
        }
        const barW = Math.max(28, e.maxHp * 12 + 4);
        const barY = e.y - (e.boss ? 88 : 58);
        ctx.fillStyle = 'rgba(8,10,20,0.82)'; ctx.fillRect(e.x - barW / 2, barY, barW, 9);
        for (let i = 0; i < e.maxHp; i++) {
          ctx.fillStyle = i < e.hp ? (e.boss ? '#ffb066' : '#ff7a5c') : '#3a3a4e';
          ctx.fillRect(e.x - barW / 2 + 4 + i * 12, barY + 3, 10, 4);
        }
        if (e.captured) {
          drawPixelText(ctx, 'CAPTURED', e.x, e.y - 132, 8, '#ffe6a3', 'center', '#1a1320');
        } else if (e.state === 'gate' && e.stun <= 0) {
          ctx.fillStyle = '#ff9d7a'; ctx.fillRect(e.x - 2, e.y - (e.boss ? 96 : 72), 4, 8); ctx.fillRect(e.x - 2, e.y - (e.boss ? 86 : 62), 4, 3);
        }
      } else {
        const p = a.p;
        ctx.save(); ctx.strokeStyle = 'rgba(255,220,130,0.6)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(p.x, p.y - 2, 22, 9, 0, 0, TAU); ctx.stroke();
        ctx.restore();
        drawCharacterShadow(ctx, p.x, p.y, 1);
        const walk = (Math.abs(getMoveVector().dx) + Math.abs(getMoveVector().dy)) > 0;
        const bob = walk && Math.floor(t * 9) % 2 === 0 ? 1 : 0;
        drawCharacterSprite(ctx, 'kael', p.dir, walk ? Math.floor(t * 9) % 2 : 0, p.x, p.y, 1, bob);
        if (p.swing > 0) {
          const prog = 1 - p.swing / 0.2;
          const rr = 36 + prog * 44;
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.strokeStyle = `rgba(255,232,150,${(1 - prog).toFixed(2)})`;
          ctx.lineWidth = 11;
          ctx.beginPath(); ctx.arc(p.x, p.y - 20, rr, 0, TAU); ctx.stroke();
          ctx.strokeStyle = `rgba(255,255,255,${(0.9 * (1 - prog)).toFixed(2)})`;
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(p.x, p.y - 20, rr - 7, 0, TAU); ctx.stroke();
          ctx.restore();
        }
      }
    }
    // ---- warm glows & gate flames ----
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const glow = (gx, gy, r, rgb, a) => {
      const gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = gr; ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
    };
    glow(492, 126, 220, '255,140,90', 0.2);
    glow(398, 152, 110, '255,160,90', 0.28);
    glow(562, 152, 110, '255,160,90', 0.28);
    glow(480, 540, 190, '110,170,255', 0.14);
    ctx.restore();
    drawFlameAt(ctx, 398, 146, 0.66, t, 1.2);
    drawFlameAt(ctx, 562, 146, 0.66, t, 3.5);
    // ---- particles & floating battle text ----
    for (const p of b.particles) {
      const al = clamp(p.life / Math.max(0.05, p.maxLife), 0, 1);
      ctx.globalAlpha = al; ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x / 4) * 4, Math.round(p.y / 4) * 4, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const tx of b.texts) {
      const al = clamp(tx.life / Math.max(0.05, tx.maxLife), 0, 1);
      ctx.globalAlpha = al;
      drawPixelText(ctx, tx.text, tx.x, tx.y, 11, tx.color, 'center', '#1a1320');
      ctx.globalAlpha = 1;
    }
    if (!b.result && b.time < 2.6) {
      const a = clamp((2.6 - b.time) / 0.5, 0, 1) * clamp(b.time / 0.35, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(12,10,22,0.84)'; ctx.fillRect(262, 196, 436, 62);
      ctx.fillStyle = '#d96555'; ctx.fillRect(262, 196, 436, 4); ctx.fillRect(262, 254, 436, 4);
      drawPixelText(ctx, 'STORM BLACKSPIRE!', 480, 227, 19, '#ffe0a1', 'center', '#221522');
      ctx.globalAlpha = 1;
    }
    if (b.result === 'won') {
      ctx.fillStyle = 'rgba(12,10,22,0.86)'; ctx.fillRect(210, 236, 540, 92);
      ctx.fillStyle = '#e7b959'; ctx.fillRect(210, 236, 540, 5); ctx.fillRect(210, 323, 540, 5);
      drawPixelText(ctx, 'THE KING IS CAPTURED!', 480, 272, 21, '#ffe6a3', 'center', '#221522');
      drawPixelText(ctx, 'BLACKSPIRE SURRENDERS', 480, 303, 9, '#f3dfb8', 'center', '#221522');
    }
    if (b.result === 'lost') {
      ctx.fillStyle = 'rgba(30,8,12,0.5)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    ctx.restore();
  }

  function renderStormBattle(t) {
    const b = battle;
    if (!b) return;
    const sh = shake.time > 0 ? shake.mag * clamp(shake.time / Math.max(0.01, shake.duration), 0, 1) : 0;
    const shx = sh ? Math.round((Math.random() * 2 - 1) * sh) : 0;
    const shy = sh ? Math.round((Math.random() * 2 - 1) * sh) : 0;
    const Q = (v) => Math.round(v / 4) * 4;
    const flash = Math.max(0, Math.sin(t * 2.3 + 1.1) - 0.88) * 5;
    ctx.save();
    ctx.translate(shx, shy);
    ctx.clearRect(-16, -16, VIEW_W + 32, VIEW_H + 32);
    // ---- stormy sky ----
    const sky = ['#071024', '#0b1730', '#10213f', '#162b50', '#1d3760', '#264574', '#325486', '#426896'];
    for (let i = 0; i < sky.length; i++) {
      ctx.fillStyle = sky[i];
      ctx.fillRect(-12, i * 14 + Math.round(Math.sin(i * 1.2 + t * 0.25) * 4), VIEW_W + 24, 21);
    }
    // rolling clouds
    for (let i = 0; i < 14; i++) {
      const cx = ((i * 173 + t * (8 + (i % 3) * 4)) % (VIEW_W + 240)) - 120;
      const cy = 28 + (i % 5) * 26;
      pixelBlob(ctx, Q(cx), cy, 110 + (i % 3) * 30, 22, i % 2 ? 'rgba(20,36,66,0.72)' : 'rgba(38,58,92,0.58)', 8);
      pixelBlob(ctx, Q(cx) - 30, cy - 8, 60, 13, 'rgba(74,96,130,0.35)', 8);
    }
    // lightning bolt & flash
    if (flash > 0.02) {
      ctx.fillStyle = `rgba(210,235,255,${Math.min(0.34, flash * 0.09).toFixed(2)})`;
      ctx.fillRect(-12, -12, VIEW_W + 24, VIEW_H + 24);
      let lx = 590, ly = 0;
      ctx.fillStyle = 'rgba(230,246,255,0.9)';
      for (let i = 0; i < 9; i++) {
        ctx.fillRect(Q(lx), ly + i * 14, 5, 16);
        lx += (i % 2 ? 14 : -12) + ((hash2(i, 7) % 3) - 1) * 6;
      }
    }
    // slanting rain
    for (let i = 0; i < 80; i++) {
      const rx = (i * 113 + t * 150 * (1 + (i % 3) * 0.3)) % (VIEW_W + 80) - 40;
      const ry = (i * 67 + t * 430) % (VIEW_H + 40) - 20;
      ctx.fillStyle = `rgba(180,220,250,${(0.18 + (i % 4) * 0.05).toFixed(2)})`;
      ctx.fillRect(Math.round(rx), Math.round(ry), 2, 10);
      ctx.fillRect(Math.round(rx) - 2, Math.round(ry) + 10, 2, 6);
    }
    // ---- sea & storm fleet ----
    ctx.fillStyle = '#173b58'; ctx.fillRect(-12, 128, VIEW_W + 24, 58);
    ctx.fillStyle = '#1f4c6c'; ctx.fillRect(-12, 142, VIEW_W + 24, 44);
    for (let i = 0; i < 18; i++) {
      const wx = (i * 71 + Math.sin(t * 1.4 + i) * 9) % VIEW_W;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(190,235,250,0.55)' : 'rgba(120,180,210,0.35)';
      ctx.fillRect(Q(wx), 142 + (i % 4) * 8, 26, 3);
    }
    const shipSil = (sx, sy, s) => {
      ctx.fillStyle = '#0d1a2b'; ctx.fillRect(sx - 36 * s, sy - 8 * s, 72 * s, 16 * s);
      ctx.fillStyle = '#14263d'; ctx.fillRect(sx - 30 * s, sy - 16 * s, 60 * s, 8 * s);
      ctx.fillStyle = '#0b1624'; ctx.fillRect(sx - 2 * s, sy - 74 * s, 4 * s, 58 * s);
      ctx.fillStyle = '#182b42'; ctx.fillRect(sx - 24 * s, sy - 68 * s, 48 * s, 34 * s);
      ctx.fillStyle = '#7a2530'; ctx.fillRect(sx - 4 * s, sy - 56 * s, 8 * s, 12 * s);
      ctx.fillStyle = '#c23737'; ctx.fillRect(sx - 2 * s, sy - 54 * s, 4 * s, 5 * s);
      ctx.fillStyle = '#ffb066'; ctx.fillRect(sx + 22 * s, sy - 22 * s, 4, 4);
    };
    shipSil(288, 140, 1.0); shipSil(372, 150, 0.8); shipSil(650, 146, 0.9); shipSil(746, 138, 1.15);
    // distant cliffs
    const ridge = (pts, color) => {
      ctx.fillStyle = color; ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.lineTo(VIEW_W + 20, 220); ctx.lineTo(-20, 220); ctx.closePath(); ctx.fill();
    };
    ridge([[-20, 168], [64, 136], [158, 160], [232, 146], [300, 176]], '#13253c');
    ridge([[660, 176], [742, 140], [830, 160], [900, 132], [980, 162]], '#13253c');
    // ---- broken shore ground ----
    ctx.fillStyle = '#26343c'; ctx.fillRect(-12, 180, VIEW_W + 24, 438);
    for (let i = 0; i < 26; i++) {
      const gx = (i * 109 + 37) % VIEW_W, gy = 196 + ((i * 73) % 330);
      pixelBlob(ctx, gx, gy, 32, 9, i % 2 ? 'rgba(14,22,28,0.42)' : 'rgba(62,82,92,0.42)', 4);
    }
    // wet stone causeway
    for (let y = 176; y < 524; y += 8) {
      const u = clamp((y - 176) / 330, 0, 1);
      const half = 78 + u * 350;
      ctx.fillStyle = (Math.floor(y / 8) % 2) ? '#3d4a54' : '#46545e';
      ctx.fillRect(Q(480 - half), y, Q(half * 2), 8);
      ctx.fillStyle = 'rgba(16,24,30,0.55)';
      ctx.fillRect(Q(480 - half), y, 8, 8);
      ctx.fillRect(Q(480 + half - 8), y, 8, 8);
    }
    for (let i = 0; i < 22; i++) {
      const y = 226 + ((i * 59) % 280);
      const u = (y - 176) / 330;
      const half = 78 + u * 350;
      const x = 480 + (((i * 137) % 100) / 100 * 2 - 1) * (half - 30);
      ctx.fillStyle = i % 3 === 0 ? '#6d8fa2' : (i % 3 === 1 ? '#2c3d48' : '#8fb0c0');
      ctx.fillRect(Q(x), Q(y), i % 4 === 0 ? 12 : 6, 3);
    }
    // puddles reflecting lightning
    for (const [px, py, pw] of [[300, 398, 44], [640, 348, 50], [508, 286, 38], [412, 460, 46], [692, 438, 40]]) {
      pixelBlob(ctx, px, py, pw, 10, 'rgba(120,170,200,0.26)', 4);
      ctx.fillStyle = flash > 0.05 ? 'rgba(220,245,255,0.7)' : 'rgba(190,225,245,0.38)';
      ctx.fillRect(Q(px) - 14, Q(py) - 2, 28, 3);
    }
    // broken spears and shields
    for (const [ax, ay] of [[312, 386], [648, 332], [522, 280], [414, 448], [702, 438], [362, 472]]) {
      ctx.fillStyle = '#3b2a22'; ctx.fillRect(ax, ay, 4, 22); ctx.fillStyle = '#d8d2c4'; ctx.fillRect(ax, ay - 4, 4, 6);
      ctx.fillStyle = '#5ca6d8'; ctx.fillRect(ax - 2, ay + 18, 8, 4);
    }
    for (const [sx, sy] of [[346, 396], [664, 414], [528, 430]]) {
      ctx.fillStyle = '#16222e'; ctx.fillRect(sx - 9, sy - 7, 18, 14);
      ctx.fillStyle = '#2f6ba5'; ctx.fillRect(sx - 5, sy - 4, 10, 8);
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(sx - 2, sy - 2, 4, 4);
    }
    drawTree(ctx, { x: 52, y: 462, variant: 'snowpine', size: 0.95 }, t);
    drawTree(ctx, { x: 88, y: 386, variant: 'pine', size: 0.8 }, t);
    drawTree(ctx, { x: 906, y: 464, variant: 'snowpine', size: 0.95 }, t);
    drawTree(ctx, { x: 872, y: 388, variant: 'pine', size: 0.8 }, t);
    drawRockProp(ctx, { x: 70, y: 492, size: 0.9, moss: true });
    drawRockProp(ctx, { x: 896, y: 494, size: 0.9, moss: true });
    // ---- New Dawn's battle line ----
    ctx.fillStyle = '#1b2d3d'; ctx.fillRect(-12, 520, VIEW_W + 24, 92);
    ctx.fillStyle = '#2b4358'; ctx.fillRect(-12, 520, VIEW_W + 24, 8);
    for (let bx = 10; bx < VIEW_W; bx += 42) {
      ctx.fillStyle = '#3d2a1c'; ctx.fillRect(bx, 512, 10, 36);
      ctx.fillStyle = '#8a623f'; ctx.fillRect(bx + 2, 514, 4, 30);
      ctx.fillStyle = '#c9d4e0'; ctx.fillRect(bx + 1, 505, 8, 8);
      ctx.fillStyle = '#9aa7b6'; ctx.fillRect(bx + 4, 508, 2, 5);
    }
    ctx.fillStyle = '#152432'; ctx.fillRect(-12, 548, VIEW_W + 24, 70);
    const allyBanner = (bx, by) => {
      const wav = Math.round(Math.sin(t * 3.2 + bx) * 2);
      ctx.fillStyle = '#5a3c24'; ctx.fillRect(bx - 2, by - 34, 4, 74);
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(bx - 4, by - 38, 8, 5);
      ctx.fillStyle = '#234d83'; ctx.fillRect(bx + 2, by - 32, 26 + wav, 40);
      ctx.fillStyle = '#3270b0'; ctx.fillRect(bx + 5, by - 29, 20 + wav, 10);
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(bx + 10, by - 14, 8, 8);
      ctx.fillStyle = '#1c3c68'; ctx.beginPath(); ctx.moveTo(bx + 2, by + 8); ctx.lineTo(bx + 15, by + 16); ctx.lineTo(bx + 28, by + 8); ctx.closePath(); ctx.fill();
    };
    allyBanner(120, 540); allyBanner(816, 540);
    drawCharacterShadow(ctx, 64, 566, 1); drawCharacterSprite(ctx, 'rowan', 'up', 0, 64, 566, 1, 0);
    drawCharacterShadow(ctx, 900, 568, 1); drawCharacterSprite(ctx, 'garrick', 'up', 0, 900, 568, 1, 0);
    drawCharacterShadow(ctx, 852, 578, 1); drawCharacterSprite(ctx, 'guard', 'up', 0, 852, 578, 1, 0);
    drawCharacterShadow(ctx, 110, 580, 1); drawCharacterSprite(ctx, 'army', 'up', 0, 110, 580, 1, 0);
    // ---- entities ----
    const actors = b.enemies.map((e) => ({ y: e.y, e })).concat([{ y: b.player.y, p: b.player }]);
    actors.sort((a, c) => a.y - c.y);
    for (const a of actors) {
      if (a.e) {
        const e = a.e;
        const sc = e.scale || 1;
        const defId = e.defId || 'soldier';
        const bob = e.frame === 1 ? 1 : 0;
        const lunge = (e.state === 'gate' && e.stun <= 0) ? Math.round(Math.abs(Math.sin(t * 8 + e.phase)) * 4) : 0;
        drawCharacterShadow(ctx, e.x, e.y + lunge, sc);
        drawCharacterSprite(ctx, defId, 'down', e.frame, e.x, e.y + lunge, sc, bob);
        if (e.hitFlash > 0) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.65;
          drawCharacterSprite(ctx, defId, 'down', e.frame, e.x, e.y + lunge, sc, bob);
          ctx.restore();
        }
        const barW = Math.max(28, e.maxHp * 12 + 4);
        const barY = e.y - (e.boss ? 88 : 58);
        ctx.fillStyle = 'rgba(8,10,20,0.82)'; ctx.fillRect(e.x - barW / 2, barY, barW, 9);
        for (let i = 0; i < e.maxHp; i++) {
          ctx.fillStyle = i < e.hp ? (e.boss ? '#9fd0ff' : '#ff7a5c') : '#3a3a4e';
          ctx.fillRect(e.x - barW / 2 + 4 + i * 12, barY + 3, 10, 4);
        }
        if (e.captured) drawPixelText(ctx, 'DEFEATED', e.x, e.y - 132, 8, '#ffe6a3', 'center', '#1a1320');
        else if (e.state === 'gate' && e.stun <= 0) {
          ctx.fillStyle = '#ff9d7a'; ctx.fillRect(e.x - 2, e.y - (e.boss ? 96 : 72), 4, 8); ctx.fillRect(e.x - 2, e.y - (e.boss ? 86 : 62), 4, 3);
        }
      } else {
        const p = a.p;
        ctx.save(); ctx.strokeStyle = 'rgba(255,220,130,0.6)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(p.x, p.y - 2, 22, 9, 0, 0, TAU); ctx.stroke();
        ctx.restore();
        drawCharacterShadow(ctx, p.x, p.y, 1);
        const walk = (Math.abs(getMoveVector().dx) + Math.abs(getMoveVector().dy)) > 0;
        const bob = walk && Math.floor(t * 9) % 2 === 0 ? 1 : 0;
        drawCharacterSprite(ctx, 'kael', p.dir, walk ? Math.floor(t * 9) % 2 : 0, p.x, p.y, 1, bob);
        if (p.swing > 0) {
          const prog = 1 - p.swing / 0.2;
          const rr = 36 + prog * 44;
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.strokeStyle = `rgba(160,225,255,${(1 - prog).toFixed(2)})`;
          ctx.lineWidth = 11;
          ctx.beginPath(); ctx.arc(p.x, p.y - 20, rr, 0, TAU); ctx.stroke();
          ctx.strokeStyle = `rgba(255,255,255,${(0.9 * (1 - prog)).toFixed(2)})`;
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(p.x, p.y - 20, rr - 7, 0, TAU); ctx.stroke();
          ctx.restore();
        }
      }
    }
    // ---- storm glows ----
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const glow = (gx, gy, r, rgb, a) => {
      const gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = gr; ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
    };
    glow(480, 540, 190, '110,170,255', 0.16);
    glow(200, 150, 150, '140,200,255', 0.1 + flash * 0.05);
    glow(780, 150, 150, '140,200,255', 0.1 + flash * 0.05);
    ctx.restore();
    // ---- particles & floating battle text ----
    for (const p of b.particles) {
      const al = clamp(p.life / Math.max(0.05, p.maxLife), 0, 1);
      ctx.globalAlpha = al; ctx.fillStyle = p.color;
      ctx.fillRect(Q(p.x), Q(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const tx of b.texts) {
      const al = clamp(tx.life / Math.max(0.05, tx.maxLife), 0, 1);
      ctx.globalAlpha = al;
      drawPixelText(ctx, tx.text, tx.x, tx.y, 11, tx.color, 'center', '#1a1320');
      ctx.globalAlpha = 1;
    }
    if (!b.result && b.time < 2.6) {
      const a = clamp((2.6 - b.time) / 0.5, 0, 1) * clamp(b.time / 0.35, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(8,16,32,0.86)'; ctx.fillRect(246, 196, 468, 62);
      ctx.fillStyle = '#6ca4d8'; ctx.fillRect(246, 196, 468, 4); ctx.fillRect(246, 254, 468, 4);
      drawPixelText(ctx, 'HOLD THE BROKEN SHORE!', 480, 227, 17, '#e0f2ff', 'center', '#0c1628');
      ctx.globalAlpha = 1;
    }
    if (b.result === 'won') {
      ctx.fillStyle = 'rgba(8,16,32,0.86)'; ctx.fillRect(210, 236, 540, 92);
      ctx.fillStyle = '#9fd0ff'; ctx.fillRect(210, 236, 540, 5); ctx.fillRect(210, 323, 540, 5);
      drawPixelText(ctx, 'THE STORM BREAKS!', 480, 272, 21, '#e0f2ff', 'center', '#0c1628');
      drawPixelText(ctx, "VARGAN'S LEGION SURRENDERS", 480, 303, 9, '#d7e8ff', 'center', '#0c1628');
    }
    if (b.result === 'lost') {
      ctx.fillStyle = 'rgba(8,14,30,0.5)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    ctx.restore();
  }

  function renderBattle(t) {
    const b = battle;
    if (!b) return;
    if (b.kind === 'capture') { renderCaptureBattle(t); return; }
    if (b.kind === 'storm') { renderStormBattle(t); return; }
    const sh = shake.time > 0 ? shake.mag * clamp(shake.time / Math.max(0.01, shake.duration), 0, 1) : 0;
    const shx = sh ? Math.round((Math.random() * 2 - 1) * sh) : 0;
    const shy = sh ? Math.round((Math.random() * 2 - 1) * sh) : 0;
    ctx.save();
    ctx.translate(shx, shy);
    // ---- sky ----
    const sky = ['#101334', '#171a45', '#232057', '#342668', '#4d2d6f', '#74386c', '#a54a68', '#c9665c', '#e78b58', '#f4ad62'];
    for (let i = 0; i < sky.length; i++) {
      ctx.fillStyle = sky[i];
      ctx.fillRect(-12, i * 13 + Math.round(Math.sin(i * 1.4) * 4), VIEW_W + 24, 20);
    }
    for (let i = 0; i < 30; i++) {
      const sx = (i * 137 + 31) % VIEW_W, sy = (i * 53) % 88;
      const tw = 0.32 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2 + i));
      ctx.fillStyle = `rgba(255,240,200,${tw.toFixed(2)})`;
      const ss = i % 3 === 0 ? 4 : 2;
      ctx.fillRect(sx, sy, ss, ss);
    }
    pixelBlob(ctx, 700, 118, 78, 78, 'rgba(255,190,110,0.2)', 8);
    pixelBlob(ctx, 700, 118, 62, 62, '#f6b55e', 8);
    pixelBlob(ctx, 700, 118, 50, 50, '#ffd47a', 8);
    pixelBlob(ctx, 700, 118, 34, 34, '#fff0b0', 8);
    ctx.fillStyle = '#b3545e'; ctx.fillRect(610, 98, 190, 8); ctx.fillRect(660, 114, 150, 6);
    ctx.fillStyle = '#8a4566'; ctx.fillRect(580, 130, 130, 8); ctx.fillRect(690, 142, 140, 6);
    // mountains
    const ridge = (pts, color) => {
      ctx.fillStyle = color; ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.lineTo(VIEW_W + 20, 190); ctx.lineTo(-20, 190); ctx.closePath(); ctx.fill();
    };
    ridge([[-20, 152], [110, 102], [210, 138], [332, 90], [460, 132], [580, 94], [700, 136], [822, 100], [980, 140]], '#2c255c');
    ridge([[-20, 172], [150, 128], [292, 160], [432, 122], [620, 162], [790, 124], [980, 158]], '#1d1a46');
    // Blackspire silhouette
    ctx.fillStyle = '#14122b';
    ctx.fillRect(96, 132, 150, 40); ctx.fillRect(120, 84, 26, 70); ctx.fillRect(180, 98, 24, 54); ctx.fillRect(146, 64, 34, 86);
    ctx.fillRect(116, 74, 34, 12); ctx.fillRect(176, 88, 30, 10); ctx.fillRect(142, 54, 42, 12);
    ctx.fillRect(152, 30, 4, 28); ctx.fillStyle = '#7a2a34'; ctx.fillRect(156, 30, 22, 10);
    ctx.fillStyle = '#c94b48'; ctx.fillRect(136, 96, 5, 7); ctx.fillRect(160, 108, 5, 7); ctx.fillRect(188, 112, 5, 7); ctx.fillRect(185, 70, 4, 6);
    // distant camps / banners
    for (let i = 0; i < 7; i++) {
      const bx = 340 + i * 58 + (i % 2) * 8;
      ctx.fillStyle = '#4a3a5e'; ctx.fillRect(bx, 148, 3, 28); ctx.fillStyle = '#191528'; ctx.fillRect(bx + 3, 148, 18, 11);
      ctx.fillStyle = '#6a2a36'; ctx.fillRect(bx + 6, 151, 6, 5);
    }
    // ---- battlefield ground ----
    ctx.fillStyle = '#243d35'; ctx.fillRect(-12, 172, VIEW_W + 24, 340);
    for (let i = 0; i < 22; i++) {
      const gx = (i * 97 + 23) % VIEW_W, gy = 190 + ((i * 71) % 280);
      pixelBlob(ctx, gx, gy, 28, 9, i % 2 ? 'rgba(20,48,40,0.55)' : 'rgba(48,78,58,0.42)', 4);
    }
    // road
    for (let y = 166; y < 506; y += 8) {
      const u = clamp((y - 166) / 336, 0, 1);
      const half = 92 + u * 340;
      ctx.fillStyle = (Math.floor(y / 8) % 2) ? '#6b5749' : '#735f50';
      ctx.fillRect(Math.round((480 - half) / 4) * 4, y, Math.round(half * 2 / 4) * 4, 8);
      ctx.fillStyle = 'rgba(40,34,38,0.4)';
      ctx.fillRect(Math.round((480 - half) / 4) * 4, y, 8, 8);
      ctx.fillRect(Math.round((480 + half - 8) / 4) * 4, y, 8, 8);
    }
    // road wheel ruts and debris
    ctx.fillStyle = 'rgba(48,38,40,0.34)';
    for (const lx of [360, 590]) {
      for (let y = 230; y < 500; y += 12) {
        const half = 92 + clamp((y - 166) / 336, 0, 1) * 340;
        const px = 480 + (lx - 480) * (half / 432) - 6;
        ctx.fillRect(Math.round(px / 4) * 4, y, 10, 6);
      }
    }
    for (let i = 0; i < 24; i++) {
      const y = 220 + ((i * 53) % 260);
      const u = (y - 166) / 336;
      const half = 92 + u * 340;
      const x = 480 + (((i * 137) % 100) / 100 * 2 - 1) * (half - 26);
      ctx.fillStyle = i % 3 === 0 ? '#9b8873' : (i % 3 === 1 ? '#5b4a45' : '#8a7765');
      ctx.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, i % 4 === 0 ? 8 : 4, 4);
    }
    // broken arrows & shields
    for (const [ax, ay] of [[310, 388], [640, 332], [512, 280], [410, 452], [700, 440]]) {
      ctx.fillStyle = '#3b2a22'; ctx.fillRect(ax, ay, 4, 22); ctx.fillStyle = '#d8d2c4'; ctx.fillRect(ax, ay - 4, 4, 6);
      ctx.fillStyle = '#b9554a'; ctx.fillRect(ax - 2, ay + 18, 8, 4);
    }
    // side pines
    drawTree(ctx, { x: 58, y: 430, variant: 'pine', size: 0.95 }, t);
    drawTree(ctx, { x: 92, y: 356, variant: 'snowpine', size: 0.8 }, t);
    drawTree(ctx, { x: 904, y: 436, variant: 'pine', size: 0.95 }, t);
    drawTree(ctx, { x: 872, y: 360, variant: 'pine', size: 0.8 }, t);
    drawRockProp(ctx, { x: 72, y: 480, size: 0.9, moss: true });
    drawRockProp(ctx, { x: 900, y: 484, size: 0.9, moss: true });
    // Commander Vargan watching from the ridge
    pixelBlob(ctx, 480, 168, 56, 14, '#1b1838', 4);
    drawCharacterShadow(ctx, 480, 164, 1.1);
    drawCharacterSprite(ctx, 'vargan', 'down', 0, 480, 166, 1.18, 0);
    ctx.fillStyle = '#3d2e4c'; ctx.fillRect(518, 110, 4, 52);
    ctx.fillStyle = '#15122a'; ctx.fillRect(522, 110, 28, 18); ctx.fillStyle = '#8a2d38'; ctx.fillRect(526, 114, 10, 6);
    // ---- New Dawn wall & gate ----
    ctx.fillStyle = '#403b40'; ctx.fillRect(-12, 502, VIEW_W + 24, 110);
    battleWallBricks(ctx, 0, 510, VIEW_W, 90, 34, 16);
    // wall top walkway + crenellations
    ctx.fillStyle = '#2b272c'; ctx.fillRect(0, 498, VIEW_W, 12);
    ctx.fillStyle = '#847b7a'; ctx.fillRect(0, 498, VIEW_W, 4);
    for (let bx = -8; bx < VIEW_W + 16; bx += 34) {
      if (bx > 326 && bx < 626) continue;
      ctx.fillStyle = '#2b272c'; ctx.fillRect(bx - 2, 484, 24, 20);
      ctx.fillStyle = '#655d60'; ctx.fillRect(bx, 486, 20, 16);
      ctx.fillStyle = '#918887'; ctx.fillRect(bx, 486, 20, 3);
      ctx.fillStyle = '#4e474c'; ctx.fillRect(bx + 16, 489, 4, 13);
    }
    // gatehouse
    ctx.fillStyle = '#302b31'; ctx.fillRect(326, 474, 308, 130);
    battleWallBricks(ctx, 334, 482, 292, 116, 32, 16);
    for (let bx = 330; bx <= 598; bx += 34) {
      ctx.fillStyle = '#302b31'; ctx.fillRect(bx - 2, 462, 24, 20);
      ctx.fillStyle = '#6e6668'; ctx.fillRect(bx, 464, 20, 16);
      ctx.fillStyle = '#9c9290'; ctx.fillRect(bx, 464, 20, 3);
    }
    ctx.fillStyle = '#c59a45'; ctx.fillRect(326, 472, 308, 5);
    // gate arch
    ctx.fillStyle = '#1a1820'; ctx.fillRect(414, 526, 132, 78);
    ctx.fillRect(424, 514, 112, 14); ctx.fillRect(440, 504, 80, 12);
    ctx.fillStyle = '#3a2e36'; ctx.fillRect(424, 536, 112, 68);
    // wooden gate doors
    for (let px = 424; px < 536; px += 14) {
      ctx.fillStyle = '#4a3428'; ctx.fillRect(px, 530, 13, 74);
      ctx.fillStyle = '#73513a'; ctx.fillRect(px + 2, 532, 8, 70);
      ctx.fillStyle = '#8f6849'; ctx.fillRect(px + 3, 534, 3, 62);
    }
    ctx.fillStyle = '#2d2a33'; ctx.fillRect(420, 552, 120, 8); ctx.fillRect(420, 582, 120, 8);
    ctx.fillStyle = '#8d909c'; ctx.fillRect(420, 555, 120, 3); ctx.fillRect(420, 585, 120, 3);
    ctx.fillStyle = '#ffce6e'; ctx.fillRect(482, 560, 12, 14); ctx.fillStyle = '#fff2b4'; ctx.fillRect(485, 563, 5, 6);
    // golden sun emblem
    pixelBlob(ctx, 480, 496, 22, 22, '#b07f2c', 4); pixelBlob(ctx, 480, 496, 17, 17, '#f2c14e', 4); pixelBlob(ctx, 480, 496, 7, 7, '#fff4c8', 4);
    ctx.fillStyle = '#ffe38b'; ctx.fillRect(477, 464, 6, 12); ctx.fillRect(446, 493, 12, 6); ctx.fillRect(502, 493, 12, 6);
    // blue banners
    const drawBattleBanner = (bx, by) => {
      ctx.fillStyle = '#b8862c'; ctx.fillRect(bx - 4, by - 5, 32, 5);
      ctx.fillStyle = '#234d83'; ctx.fillRect(bx, by, 24, 56); ctx.fillStyle = '#3270b0'; ctx.fillRect(bx + 3, by + 3, 18, 12);
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(bx + 8, by + 22, 8, 8); ctx.fillStyle = '#1c3c68';
      ctx.beginPath(); ctx.moveTo(bx, by + 54); ctx.lineTo(bx + 12, by + 66); ctx.lineTo(bx + 24, by + 54); ctx.closePath(); ctx.fill();
    };
    drawBattleBanner(358, 522); drawBattleBanner(570, 522); drawBattleBanner(118, 512); drawBattleBanner(816, 512);
    // torch posts on wall
    const torches = [[226, 486], [734, 486], [74, 492], [886, 492]];
    torches.forEach(([tx, ty]) => {
      ctx.fillStyle = '#2e2420'; ctx.fillRect(tx - 3, ty, 6, 26); ctx.fillStyle = '#5c4633'; ctx.fillRect(tx - 8, ty - 4, 16, 6);
    });
    // ---- entities ----
    const actors = b.enemies.map((e) => ({ y: e.y, e })).concat([{ y: b.player.y, p: b.player }]);
    actors.sort((a, c) => a.y - c.y);
    for (const a of actors) {
      if (a.e) {
        const e = a.e;
        const bob = e.frame === 1 ? 1 : 0;
        const lunge = e.state === 'gate' && e.stun <= 0 ? Math.round(Math.abs(Math.sin(t * 8 + e.phase)) * 4) : 0;
        drawCharacterShadow(ctx, e.x, e.y + lunge, 1);
        drawCharacterSprite(ctx, 'soldier', 'down', e.frame, e.x, e.y + lunge, 1, bob);
        if (e.hitFlash > 0) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.65;
          drawCharacterSprite(ctx, 'soldier', 'down', e.frame, e.x, e.y + lunge, 1, bob);
          ctx.restore();
        }
        // health pips
        ctx.fillStyle = 'rgba(8,10,20,0.82)'; ctx.fillRect(e.x - 14, e.y - 58, 28, 9);
        for (let i = 0; i < e.maxHp; i++) {
          ctx.fillStyle = i < e.hp ? '#ff7a5c' : '#3a3a4e';
          ctx.fillRect(e.x - 11 + i * 13, e.y - 55, 10, 4);
        }
        if (e.state === 'gate' && e.stun <= 0) {
          ctx.fillStyle = '#ff9d7a'; ctx.fillRect(e.x - 2, e.y - 72, 4, 8); ctx.fillRect(e.x - 2, e.y - 62, 4, 3);
        }
      } else {
        const p = a.p;
        // player ground ring
        ctx.save(); ctx.strokeStyle = 'rgba(255,220,130,0.6)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(p.x, p.y - 2, 22, 9, 0, 0, TAU); ctx.stroke();
        ctx.restore();
        drawCharacterShadow(ctx, p.x, p.y, 1);
        const walk = (Math.abs(getMoveVector().dx) + Math.abs(getMoveVector().dy)) > 0;
        const bob = walk && Math.floor(t * 9) % 2 === 0 ? 1 : 0;
        drawCharacterSprite(ctx, 'kael', p.dir, walk ? Math.floor(t * 9) % 2 : 0, p.x, p.y, 1, bob);
        // sword swing ring
        if (p.swing > 0) {
          const prog = 1 - p.swing / 0.2;
          const rr = 36 + prog * 44;
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.strokeStyle = `rgba(255,232,150,${(1 - prog).toFixed(2)})`;
          ctx.lineWidth = 11;
          ctx.beginPath(); ctx.arc(p.x, p.y - 20, rr, 0, TAU); ctx.stroke();
          ctx.strokeStyle = `rgba(255,255,255,${(0.9 * (1 - prog)).toFixed(2)})`;
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(p.x, p.y - 20, rr - 7, 0, TAU); ctx.stroke();
          ctx.restore();
        }
      }
    }
    // ---- warm glows ----
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const glow = (gx, gy, r, rgb, a) => {
      const gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = gr; ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
    };
    glow(700, 120, 230, '255,180,100', 0.24);
    glow(480, 565, 170, '255,190,100', 0.22);
    torches.forEach(([tx, ty]) => glow(tx, ty - 10, 110, '255,170,90', 0.28));
    ctx.restore();
    // torch flames
    torches.forEach(([tx, ty], i) => drawFlameAt(ctx, tx, ty - 8, 0.55, t, i * 2.1));
    // ---- particles & floating battle text ----
    for (const p of b.particles) {
      const a = clamp(p.life / Math.max(0.05, p.maxLife), 0, 1);
      ctx.globalAlpha = a; ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x / 4) * 4, Math.round(p.y / 4) * 4, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const tx of b.texts) {
      const a = clamp(tx.life / Math.max(0.05, tx.maxLife), 0, 1);
      ctx.globalAlpha = a;
      drawPixelText(ctx, tx.text, tx.x, tx.y, 11, tx.color, 'center', '#1a1320');
      ctx.globalAlpha = 1;
    }
    // intro / victory banners
    if (!b.result && b.time < 2.6) {
      const a = clamp((2.6 - b.time) / 0.5, 0, 1) * clamp(b.time / 0.35, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(10,12,24,0.82)'; ctx.fillRect(270, 196, 420, 62);
      ctx.fillStyle = '#e7b959'; ctx.fillRect(270, 196, 420, 4); ctx.fillRect(270, 254, 420, 4);
      drawPixelText(ctx, 'DEFEND THE GATE!', 480, 227, 19, '#ffe6a3', 'center', '#221522');
      ctx.globalAlpha = 1;
    }
    if (b.result === 'won') {
      ctx.fillStyle = 'rgba(10,12,24,0.84)'; ctx.fillRect(248, 236, 464, 92);
      ctx.fillStyle = '#e7b959'; ctx.fillRect(248, 236, 464, 5); ctx.fillRect(248, 323, 464, 5);
      drawPixelText(ctx, 'THE GATE HOLDS!', 480, 272, 22, '#ffe6a3', 'center', '#221522');
      drawPixelText(ctx, "VARGAN'S ARMY FALLS BACK", 480, 303, 9, '#f3dfb8', 'center', '#221522');
    }
    if (b.result === 'lost') {
      ctx.fillStyle = 'rgba(30,8,12,0.5)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    ctx.restore();
  }

  function drawTitleCastle(g, x, baseY, t) {
    const c = '#1c2348', c2 = '#2a3560', light = '#ffd66b';
    g.fillStyle = c; g.fillRect(x - 72, baseY - 10, 144, 14);
    g.fillRect(x - 24, baseY - 78, 48, 70);
    for (let i = 0; i < 28; i += 4) {
      const half = Math.round((28 - i) * 1.05 / 4) * 4;
      g.fillStyle = i < 12 ? c2 : c;
      g.fillRect(Math.round(x / 4) * 4 - half, baseY - 78 - i, half * 2, 4);
    }
    g.fillStyle = c; g.fillRect(x - 64, baseY - 52, 24, 44); g.fillRect(x + 40, baseY - 52, 24, 44);
    for (let i = 0; i < 20; i += 4) {
      const half = Math.round((14 - i * 0.62) / 4) * 4;
      g.fillStyle = i < 8 ? c2 : c;
      g.fillRect(Math.round((x - 52) / 4) * 4 - half, baseY - 52 - i, half * 2, 4);
      g.fillRect(Math.round((x + 52) / 4) * 4 - half, baseY - 52 - i, half * 2, 4);
    }
    g.fillStyle = c; g.fillRect(x - 58, baseY - 26, 116, 22);
    for (let bx = x - 58; bx < x + 58; bx += 14) g.fillRect(bx, baseY - 32, 8, 6);
    g.fillStyle = light;
    [[-8, -62], [8, -62], [-8, -42], [8, -42], [0, -30], [-52, -38], [52, -38]].forEach(([ox, oy]) => { g.fillRect(x + ox - 2, baseY + oy, 4, 6); });
    g.fillStyle = '#ffb85c'; g.fillRect(x - 6, baseY - 16, 12, 14);
    const wav = Math.round(Math.sin(t * 3) * 2);
    g.fillStyle = '#3d3658'; g.fillRect(x - 2, baseY - 122, 4, 44);
    g.fillStyle = '#3c71b0'; g.fillRect(x + 2, baseY - 122, 20 + wav, 11);
    g.fillStyle = '#f2c14e'; g.fillRect(x + 6, baseY - 119, 8, 4);
    g.fillStyle = '#3d3658'; g.fillRect(x + 48, baseY - 72, 4, 30);
    g.fillStyle = '#3c71b0'; g.fillRect(x + 52, baseY - 72, 16 + wav, 9);
  }

  function renderTitle(t) {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    const bands = ['#0c0f30', '#141642', '#1e1b54', '#2e2066', '#45286f', '#632f70', '#8a3b6c', '#b44e64', '#d76b5c', '#ee935c', '#f6b869'];
    const bh = VIEW_H / bands.length;
    bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, Math.floor(i * bh), VIEW_W, Math.ceil(bh) + 1); });
    // stars
    for (let i = 0; i < 54; i++) {
      const sx = (i * 173 + 37) % VIEW_W, sy = (i * 67 + 13) % 226;
      const tw = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 0.9));
      ctx.fillStyle = `rgba(255,244,214,${tw.toFixed(2)})`;
      const ss = i % 7 === 0 ? 4 : 2;
      ctx.fillRect(sx, sy, ss, ss);
    }
    // sun
    pixelBlob(ctx, 655, 376, 164, 164, 'rgba(255,196,110,0.14)', 8);
    pixelBlob(ctx, 655, 376, 96, 96, 'rgba(255,204,116,0.36)', 8);
    pixelBlob(ctx, 655, 376, 78, 78, '#ffd373', 8);
    pixelBlob(ctx, 655, 376, 62, 62, '#ffe8a2', 8);
    pixelBlob(ctx, 655, 376, 42, 42, '#fff6d2', 8);
    ctx.fillStyle = '#c85d5c'; ctx.fillRect(575, 356, 200, 8); ctx.fillRect(615, 380, 180, 7);
    ctx.fillStyle = '#9c4668'; ctx.fillRect(530, 340, 112, 8); ctx.fillRect(700, 402, 170, 7);
    ctx.fillStyle = 'rgba(255,196,150,0.26)'; ctx.fillRect(430, 298, 140, 6); ctx.fillRect(764, 276, 160, 6); ctx.fillRect(360, 330, 90, 6);
    // mountain ranges
    const ridge = (pts, color) => {
      ctx.fillStyle = color; ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.lineTo(VIEW_W + 20, 520); ctx.lineTo(-20, 520); ctx.closePath(); ctx.fill();
    };
    ridge([[-20, 436], [90, 356], [176, 400], [286, 326], [388, 394], [474, 350], [566, 404], [686, 338], [792, 394], [886, 348], [980, 392]], '#3d2f6b');
    // snow caps
    ctx.fillStyle = 'rgba(255,214,190,0.55)';
    [[90, 356], [286, 326], [686, 338], [886, 348]].forEach(([px, py]) => { ctx.fillRect(px - 10, py + 2, 20, 6); ctx.fillRect(px - 4, py + 8, 8, 6); });
    ridge([[-20, 462], [122, 412], [232, 444], [360, 388], [502, 440], [642, 394], [764, 442], [862, 402], [980, 434]], '#2b2458');
    ridge([[-20, 500], [150, 452], [320, 470], [520, 444], [720, 464], [880, 438], [980, 456]], '#253050');
    // soft horizon light
    ctx.fillStyle = 'rgba(255,190,120,0.2)'; ctx.fillRect(0, 430, VIEW_W, 26);
    // mid hills
    pixelBlob(ctx, 540, 500, 350, 78, '#2e5e4d', 8);
    pixelBlob(ctx, 760, 470, 250, 52, '#376c56', 8);
    drawTitleCastle(ctx, 742, 388, t);
    // foreground hill
    pixelBlob(ctx, 660, 566, 440, 128, '#224a3d', 8);
    pixelBlob(ctx, 630, 582, 400, 96, '#2b5b48', 8);
    pixelBlob(ctx, 600, 598, 360, 76, '#356c51', 8);
    // path of stepping stones on the hill
    ctx.fillStyle = 'rgba(180,160,120,0.22)';
    [[560, 574], [590, 562], [622, 552], [654, 546]].forEach(([px, py]) => { ctx.fillRect(px, py, 18, 6); ctx.fillRect(px + 4, py - 4, 10, 4); });
    // Kael & Rowan, 44px sprites drawn at 2x
    drawCharacterShadow(ctx, 700, 524, 2);
    drawCharacterShadow(ctx, 772, 528, 2);
    drawCharacterSprite(ctx, 'rowan', 'right', 0, 772, 528, 2, 0);
    drawCharacterSprite(ctx, 'kael', 'right', 0, 700, 524, 2, 0);
    // foreground tree on the right
    drawTree(ctx, { x: 908, y: 602, variant: 'oak', size: 1.5 }, t);
    // grass & wildflowers in the foreground
    ctx.fillStyle = '#1a3b32';
    for (let i = 0; i < 46; i++) {
      const gx = (i * 97 + 40) % VIEW_W, gy = 560 + ((i * 53) % 38);
      ctx.fillRect(gx, gy, 4, 12); ctx.fillRect(gx + 4, gy + 4, 4, 8);
    }
    const fl = ['#ffd66b', '#ff9dbb', '#fff3d6', '#f4a85a'];
    for (let i = 0; i < 18; i++) {
      const fx = (i * 131 + 70) % VIEW_W, fy = 552 + ((i * 47) % 42);
      ctx.fillStyle = '#3f7d4a'; ctx.fillRect(fx + 2, fy + 4, 3, 8);
      ctx.fillStyle = fl[i % fl.length]; ctx.fillRect(fx, fy, 4, 4); ctx.fillRect(fx + 4, fy + 2, 4, 4);
    }
    // fireflies drifting over the hill
    for (let i = 0; i < 16; i++) {
      const fx = 560 + Math.sin(t * 0.3 + i * 1.7) * 190 + i * 12;
      const fy = 420 + Math.cos(t * 0.45 + i * 1.3) * 74 + i * 5;
      const a = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.1));
      if (i % 4 === 0) { pixelBlob(ctx, fx, fy, 10, 10, `rgba(255,224,120,${(a * 0.22).toFixed(2)})`, 4); }
      ctx.fillStyle = `rgba(255,232,140,${a.toFixed(2)})`;
      ctx.fillRect(Math.round(fx / 4) * 4, Math.round(fy / 4) * 4, 4, 4);
    }
  }

  // ==========================================================
  // 28. EVENTS, GAME LOOP & BOOT
  // ==========================================================
  function onKeyDown(e) {
    const inGame = state.started && mode !== 'title';
    if (!inGame && mode === 'title') {
      if (authUser && (e.code === 'Enter' || e.code === 'Space') && !dom.titleScreen.classList.contains('is-leaving') && !dom.titleScreen.classList.contains('is-hidden')) {
        e.preventDefault();
        startNewGame();
      }
      return;
    }
    if (MOVE_CODES.includes(e.code)) {
      if (inGame && !endingOpen && !journalOpen && !leaderboardOpen && !inputLock && !dialogue.active) {
        keys[e.code] = true;
        e.preventDefault();
      }
      return;
    }
    if (e.code === 'Escape') {
      if (journalOpen) { closeJournal(); e.preventDefault(); }
      else if (leaderboardOpen) { closeLeaderboard(); e.preventDefault(); }
      else if (endingOpen) { hideEnding(); e.preventDefault(); }
      return;
    }
    if (e.code === 'KeyL') {
      if (e.repeat) return;
      if (leaderboardOpen) { closeLeaderboard(); e.preventDefault(); }
      else if (authUser && mode !== 'battle' && !journalOpen && !dialogue.active && !inputLock) { openLeaderboard(); e.preventDefault(); }
      return;
    }
    if (e.code === 'KeyJ') {
      if (e.repeat) return;
      if (journalOpen) { closeJournal(); e.preventDefault(); }
      else if (inGame && mode === 'explore' && !dialogue.active && !inputLock && !endingOpen && !leaderboardOpen) { openJournal(); e.preventDefault(); }
      return;
    }
    if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
      if (!inGame) return;
      if (journalOpen || leaderboardOpen || endingOpen) return;
      if (e.repeat) { if (mode === 'battle') e.preventDefault(); return; }
      e.preventDefault();
      primaryAction();
    }
  }

  function onKeyUp(e) {
    if (MOVE_CODES.includes(e.code)) keys[e.code] = false;
  }

  function bindEvents() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', () => { clearMoveKeys(); });
    document.addEventListener('visibilitychange', () => {
      lastFrame = 0;
      if (document.hidden) { clearMoveKeys(); if (canControl()) save(); }
    });
    window.addEventListener('pagehide', () => { if (canControl()) save(); });

    dom.authLoginTab.addEventListener('click', () => { dom.authLoginTab.blur(); setAuthMode('login'); });
    dom.authRegisterTab.addEventListener('click', () => { dom.authRegisterTab.blur(); setAuthMode('register'); });
    dom.authForm.addEventListener('submit', handleAuthSubmit);
    dom.titleLogoutBtn.addEventListener('click', () => { dom.titleLogoutBtn.blur(); logout(); });
    dom.logoutBtn.addEventListener('click', () => { dom.logoutBtn.blur(); logout(); });
    dom.titleLeaderboardBtn.addEventListener('click', () => { dom.titleLeaderboardBtn.blur(); openLeaderboard(); });
    dom.leaderboardBtn.addEventListener('click', () => { dom.leaderboardBtn.blur(); toggleLeaderboard(); });
    dom.endingLeaderboardBtn.addEventListener('click', () => { dom.endingLeaderboardBtn.blur(); openLeaderboard(); });
    dom.leaderboardClose.addEventListener('click', () => closeLeaderboard());
    dom.leaderboard.addEventListener('click', (e) => { if (e.target === dom.leaderboard) closeLeaderboard(); });
    dom.startBtn.addEventListener('click', () => { dom.startBtn.blur(); startNewGame(); });
    dom.continueBtn.addEventListener('click', () => { dom.continueBtn.blur(); continueGame(); });
    dom.journalBtn.addEventListener('click', () => { dom.journalBtn.blur(); toggleJournal(); });
    dom.journalClose.addEventListener('click', () => closeJournal());
    dom.journal.addEventListener('click', (e) => { if (e.target === dom.journal) closeJournal(); });
    dom.soundBtn.addEventListener('click', () => {
      dom.soundBtn.blur();
      Sound.setMuted(!Sound.isMuted());
      updateSoundButton();
      if (!Sound.isMuted()) Sound.ui();
    });
    dom.retryBattleBtn.addEventListener('click', () => { dom.retryBattleBtn.blur(); resetBattle(); });
    dom.restartBtn.addEventListener('click', () => {
      if (window.confirm('Restart your journey from Chapter 1? Your saved progress will be replaced.')) {
        closeJournal();
        restartGame();
      }
    });
    dom.exploreBtn.addEventListener('click', () => { dom.exploreBtn.blur(); hideEnding(); });
    dom.replayBtn.addEventListener('click', () => { dom.replayBtn.blur(); restartGame(); });
    dom.nextPartBtn.addEventListener('click', () => { dom.nextPartBtn.blur(); advanceToNextPart(); });
    dom.dialogue.addEventListener('click', (e) => { e.preventDefault(); advanceDialogue(); });
    dom.touchAction.addEventListener('click', (e) => { e.preventDefault(); dom.touchAction.blur(); primaryAction(); });
    canvas.addEventListener('click', () => {
      if (!state.started || mode === 'title' || journalOpen || leaderboardOpen || endingOpen) return;
      if (dialogue.active) { advanceDialogue(); return; }
      if (inputLock) return;
      if (mode === 'battle') { if (battle && !battle.failed && !battle.result) battleAttack(); return; }
      if (mode === 'explore') interactTargetAction();
    });
    document.querySelectorAll('.dpad__btn').forEach((btn) => {
      const dir = btn.dataset.dir;
      const press = (e) => {
        e.preventDefault();
        touchDir[dir] = true;
        btn.classList.add('is-pressed');
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      };
      const release = () => { touchDir[dir] = false; btn.classList.remove('is-pressed'); };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    dom.touchAction.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function loop(now) {
    const dt = lastFrame ? Math.min(0.05, Math.max(0, (now - lastFrame) / 1000)) : 0.016;
    lastFrame = now;
    const t = now / 1000;
    try {
      if (mode === 'title') {
        renderTitle(t);
      } else if (mode === 'battle') {
        updateBattle(dt);
        renderBattle(t);
      } else {
        updateExplore(dt, t);
        if (world) renderExplore(t);
      }
    } catch (err) {
      console.error('Game loop error:', err);
    }
    window.requestAnimationFrame(loop);
  }

  function init() {
    updateSoundButton();
    dom.continueBtn.classList.toggle('is-hidden', !hasSave());
    bindEvents();
    initAuth();
    window.requestAnimationFrame(loop);
  }

  // Small debug / test hook (also handy for checking progress from the console)
  window.__NEW_DAWN__ = {
    get state() { return state; },
    get world() { return world; },
    get player() { return player; },
    get battle() { return battle; },
    get objective() { return getObjective(); },
    get authUser() { return authUser; },
    get leaderboardOpen() { return leaderboardOpen; },
    getAreaKey: currentAreaKey,
    getArea,
    getNPCs,
    getInteractables,
    teleport(x, y) {
      if (!world) return;
      player.x = clamp(x, 24, world.w - 24);
      player.y = clamp(y, 24, world.h - 20);
      cam.x = clamp(player.x - VIEW_W / 2, 0, Math.max(0, world.w - VIEW_W));
      cam.y = clamp(player.y - VIEW_H / 2 - 18, 0, Math.max(0, world.h - VIEW_H));
      updateInteractTarget();
    },
    talk(id) {
      const n = getNPCs().find((v) => v.id === id);
      if (n) talkTo(n);
    },
    skipDialogue() {
      let guard = 0;
      while (dialogue.active && guard < 200) {
        if (dialogue.chars < dialogue.full.length) revealDialogueLine();
        else advanceDialogue();
        guard += 1;
      }
    },
    primaryAction,
    startNewGame,
    continueGame,
    restartGame,
    hideEnding,
    startPartTwo,
    startPartThree,
    startPartFour,
    startPartFive,
    startPartSix,
    advanceToNextPart,
    dawnlightCount,
    openLeaderboard,
    closeLeaderboard,
    refreshLeaderboard,
    submitCompletionTime,
    setAuthMode,
    startBattle,
    save,
    finishBattle() {
      if (battle && mode === 'battle') {
        for (const e of battle.enemies) { if (!e.dead) { e.dead = true; battle.defeated += 1; } }
        battle.spawned = battle.total;
        battle.result = 'won';
        battle.endTimer = 0.2;
        updateBattleHud();
      }
    },
  };

  init();
})();
