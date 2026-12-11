/* Memory Match — a flip-card pairs game for little ones.
   Plain JavaScript, no build step. Everything stays on the device. */
'use strict';

const APP_VERSION = '1.0.0';
const LANGS = ['en', 'zh', 'ja'];
const FLAGS = { en: '🇺🇸', zh: '🇹🇼', ja: '🇯🇵' };
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');

// ============================================================
// Little helpers
// ============================================================
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
function h(tag, props, ...kids) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (props != null && (Array.isArray(props) || props instanceof Node || typeof props !== 'object')) { kids.unshift(props); props = null; }
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [sk, sv] of Object.entries(v)) sk.startsWith('--') ? el.style.setProperty(sk, sv) : (el.style[sk] = sv);
    } else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const uid = (p = 'id') => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const tr = (obj, lang, fallback = '') => (obj && (obj[lang] ?? obj.en ?? Object.values(obj)[0])) || fallback;

// Timers that belong to the current screen are cleared when the screen changes,
// so nothing from an old board can fire on a new one.
const timers = new Set();
function later(fn, ms) {
  const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
  timers.add(t);
  return t;
}
function clearTimers() { timers.forEach(clearTimeout); timers.clear(); }

// ============================================================
// Saved data (localStorage only)
// ============================================================
const store = {
  get(key, dflt) { try { const v = localStorage.getItem('mm.' + key); return v == null ? dflt : JSON.parse(v); } catch { return dflt; } },
  set(key, val) { try { localStorage.setItem('mm.' + key, JSON.stringify(val)); } catch (e) { console.warn('save failed', e); } },
};
const DEFAULT_SETTINGS = { sound: true, voice: true, rate: 0.85, peekBig: false, help: false, menuLang: 'en' };
const settings = Object.assign({}, DEFAULT_SETTINGS, store.get('settings', {}));
const saveSettings = () => store.set('settings', settings);

const DEFAULT_PLAYERS = [
  { id: 'p1', name: 'Ethan', avatar: 'sunny', adult: false },
  { id: 'p2', name: 'Buddy', avatar: 'berry', adult: false },
  { id: 'grown', name: '', avatar: 'grownup', adult: true },
];
const players = store.get('players', null) || structuredClone(DEFAULT_PLAYERS);
const savePlayers = () => store.set('players', players);
const AVATARS = ['sunny', 'berry', 'mint', 'cocoa', 'plum', 'peach', 'grownup'];

const session = Object.assign({ mode: 'one', ids: ['p1'] }, store.get('session', {}));
const saveSession = () => store.set('session', session);
const playerById = (id) => players.find((p) => p.id === id) || players[0];
const activePlayers = () => session.ids.map(playerById);
function playerName(p, lang) {
  if (p.name && p.name.trim()) return p.name.trim();
  return p.adult ? tr(T.grownup, lang) : '';
}

const progress = store.get('progress', {});
const saveProgress = () => store.set('progress', progress);
function prog(pid) {
  progress[pid] ||= { stickers: [], packs: {} };
  return progress[pid];
}
function packProg(pid, packId) {
  const p = prog(pid);
  p.packs[packId] ||= { size: null, lang: null, boards: 0, moves: 0, levels: {} };
  return p.packs[packId];
}

// ============================================================
// Words that are spoken (all three languages)
// ============================================================
const T = {
  grownup: { en: 'Grown-up', zh: '大人', ja: 'おとな' },
  turn: { en: (n) => `${n}'s turn!`, zh: (n) => `輪到${n}了！`, ja: (n) => `${n}の ばんだよ！` },
  found: { en: (n, k) => `${n}, you found ${k}!`, zh: (n, k) => `${n}，你找到${k}對！`, ja: (n, k) => `${n}、${k}つ みつけたね！` },
  foundYou: { en: (k) => `You found ${k}!`, zh: (k) => `你找到${k}對！`, ja: (k) => `${k}つ みつけたね！` },
  hooray: { en: 'Hooray! You did it!', zh: '耶！你好棒！', ja: 'やったね！すごい！' },
  hoorayTwo: { en: 'Hooray! Great teamwork!', zh: '耶！你們好棒！', ja: 'やったね！ふたりとも すごい！' },
  sticker: { en: 'You got a sticker!', zh: '你得到一張貼紙！', ja: 'シールを もらったよ！' },
  peek: { en: 'Peek!', zh: '偷看一下！', ja: 'ちょっと みてみよう！' },
  bye: { en: 'See you soon!', zh: '下次見！', ja: 'またね！' },
  hello: { en: "Hi! I'm Xiao Li!", zh: '嗨！我是小栗！', ja: 'こんにちは！シャオリーだよ！' },
  langName: { en: 'English', zh: '中文', ja: 'にほんご' },
  size: {
    tiny: { en: 'Tiny!', zh: '小小的！', ja: 'ちいさい！' },
    small: { en: 'Small!', zh: '中等的！', ja: 'ふつう！' },
    big: { en: 'Big!', zh: '大大的！', ja: 'おおきい！' },
  },
  pickBuddy: { en: 'Pick your buddy!', zh: '選一個好朋友！', ja: 'おともだちを えらんでね！' },
  twoPlayers: { en: 'Pick two players!', zh: '選兩個人一起玩！', ja: 'ふたり えらんでね！' },
  stickers: { en: 'My stickers!', zh: '我的貼紙！', ja: 'わたしの シール！' },
  letsPlay: { en: "Let's play!", zh: '開始玩囉！', ja: 'あそぼう！' },
  welcome: { en: "Let's play Memory Match!", zh: '一起來玩記憶翻翻牌！', ja: 'メモリーマッチで あそぼう！' },
};
const say = (key, lang, ...args) => { const v = T[key][lang] ?? T[key].en; return typeof v === 'function' ? v(...args) : v; };

// ============================================================
// Voice (speechSynthesis)
// ============================================================
const VOICE_PREFS = {
  en: { code: 'en-US', prefer: ['Samantha', 'Karen', 'Moira'] },
  zh: { code: 'zh-TW', prefer: ['Meijia', 'Mei-Jia', 'Meijia (Enhanced)'] },
  ja: { code: 'ja-JP', prefer: ['Kyoko', 'O-ren'] },
};
const synth = window.speechSynthesis;
let voices = [];
function loadVoices() { voices = synth ? synth.getVoices() : []; }
if (synth) { loadVoices(); synth.addEventListener?.('voiceschanged', loadVoices); }
function pickVoice(lang) {
  const pref = VOICE_PREFS[lang];
  if (!pref || !voices.length) return null;
  const norm = (v) => v.lang.replace('_', '-').toLowerCase();
  const code = pref.code.toLowerCase();
  const exact = voices.filter((v) => norm(v) === code);
  const family = voices.filter((v) => norm(v).startsWith(code.slice(0, 2)));
  const pool = exact.length ? exact : lang === 'zh' ? family.filter((v) => /tw|hant|hk/.test(norm(v))).concat(family) : family;
  for (const name of pref.prefer) { const v = pool.find((x) => x.name.includes(name)); if (v) return v; }
  return pool[0] || null;
}
// A language is offered if a voice exists for it. If the device reports no voices
// at all we cannot tell, so everything is offered.
const voiceAvailable = (lang) => !voices.length || !!pickVoice(lang);

let speakToken = 0;
function speak(text, lang = 'en', onend) {
  const token = ++speakToken;
  let finished = false;
  const done = () => { if (finished || token !== speakToken) return; finished = true; onend && onend(); };
  if (!synth || !settings.voice || !text) { if (onend) setTimeout(done, text ? 500 : 0); return; }
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = VOICE_PREFS[lang]?.code || 'en-US';
  const v = pickVoice(lang);
  if (v) u.voice = v;
  u.rate = settings.rate;
  u.pitch = 1.1;
  u.onend = done;
  u.onerror = done;
  synth.speak(u);
  // iOS sometimes forgets to fire onend: keep things moving anyway.
  if (onend) setTimeout(done, 1500 + [...text].length * (lang === 'en' ? 90 : 260) / settings.rate);
}
let seqId = 0;
function stopSpeaking() { speakToken++; seqId++; if (synth) synth.cancel(); }
// Speak several lines one after another; each line may run a callback as it starts.
// Any other speech (or leaving the screen) ends the sequence.
function speakSeq(lines, onDone) {
  const me = ++seqId;
  let i = 0;
  const next = () => {
    if (me !== seqId) return;
    if (i >= lines.length) { onDone && onDone(); return; }
    const line = lines[i++];
    line.start && line.start();
    speak(line.text, line.lang, () => setTimeout(next, line.pause ?? 250));
  };
  next();
}

// ============================================================
// Sound effects (Web Audio, synthesized: no audio files)
// ============================================================
let actx = null, master = null;
function audio() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    actx = new AC();
    master = actx.createGain();
    master.gain.value = 0.55;
    master.connect(actx.destination);
  }
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function note(freq, start, dur, { type = 'sine', vol = 0.2, attack = 0.005 } = {}) {
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + start;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}
const sfx = {
  // soft wooden xylophone tick
  flip() {
    if (!settings.sound) return;
    const f = [784, 880, 988, 1047, 1175][Math.floor(Math.random() * 5)];
    note(f, 0, 0.28, { type: 'triangle', vol: 0.16 });
    note(f * 3.98, 0, 0.06, { vol: 0.03 });
  },
  // wind chime
  chime() {
    if (!settings.sound) return;
    [1568, 2093, 2637, 3136, 2349].forEach((f, i) => {
      note(f, i * 0.07, 1.4, { vol: 0.07 });
      note(f * 2.01, i * 0.07, 0.5, { vol: 0.015 });
    });
  },
  // music-box celebration
  jingle() {
    if (!settings.sound) return;
    const tune = [[1047, 0], [1319, 0.16], [1568, 0.32], [2093, 0.48], [1568, 0.72], [1760, 0.88], [2093, 1.04], [2637, 1.3]];
    tune.forEach(([f, t]) => { note(f, t, 0.9, { vol: 0.1 }); note(f * 2, t, 0.25, { vol: 0.02 }); });
  },
  tap() { if (settings.sound) note(660, 0, 0.12, { type: 'triangle', vol: 0.08 }); },
  pop() { if (settings.sound) { note(523, 0, 0.15, { type: 'triangle', vol: 0.12 }); note(1047, 0.06, 0.3, { vol: 0.08 }); } },
};
// Unlock audio on the first touch (iOS needs a gesture).
addEventListener('pointerdown', () => audio(), { once: true, capture: true });

// ============================================================
// Packs
// ============================================================
const SIZES = {
  tiny: { emoji: '🐣', min: 2, max: 2, preview: 3000, peek: true, grid: [2, 2] },
  small: { emoji: '🐥', min: 3, max: 6, peek: true, grid: [3, 2] },
  big: { emoji: '🦊', min: 8, max: 10, peek: false, grid: [4, 4] },
};
let packs = [];
let overrides = { mascot: null, avatars: {} };
const avatarSrc = (id) => overrides.avatars?.[id] || `./art/avatars/${id}.svg`;
const mascotSrc = () => overrides.mascot || './art/mascot/xiaoli.svg';

async function fetchJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}
function validatePack(pack) {
  const missing = [];
  for (const it of pack.items) {
    const langs = (it.langs || pack.langs).filter((l) => pack.langs.includes(l));
    for (const l of langs) {
      if (!it.say || !it.say[l]) missing.push(`${it.id}: say.${l}`);
      for (const side of ['a', 'b']) {
        const f = it[side];
        if (!f) { missing.push(`${it.id}: missing card ${side}`); continue; }
        if (f.type === 'word' && !(f.text && f.text[l])) missing.push(`${it.id}.${side}: word text.${l}`);
        if (f.say && !f.say[l]) missing.push(`${it.id}.${side}: say.${l}`);
      }
    }
  }
  if (missing.length) console.warn(`[Memory Match] pack "${pack.id}" is missing translations:\n  ` + missing.join('\n  '));
  return pack;
}
async function loadPacks() {
  try { overrides = Object.assign(overrides, await fetchJSON('./art/overrides.json')); } catch { /* optional */ }
  const index = await fetchJSON('./packs/index.json');
  const loaded = await Promise.all(index.packs.map(async (file) => {
    try { return validatePack(await fetchJSON('./packs/' + file)); } catch (e) { console.warn('Could not load pack', file, e); return null; }
  }));
  packs = loaded.filter(Boolean);
  try { packs.push(...(await MyCards.asPacks())); } catch (e) { console.warn('My Cards unavailable', e); }
}
const packById = (id) => packs.find((p) => p.id === id);
function packLangs(pack) {
  if (pack.silent) return [];
  const ok = pack.langs.filter(voiceAvailable);
  return ok.length ? ok : pack.langs;
}
function itemsFor(pack, lang) { return pack.items.filter((it) => !it.langs || it.langs.includes(lang)); }
function uniqueCount(items) { return new Set(items.map((it) => it.group || it.id)).size; }
function sizeFits(pack, size, lang) { return uniqueCount(itemsFor(pack, lang)) >= SIZES[size].min; }

// Pick items by level: easy ones first, the next level mixed in as boards grow.
function chooseItems(pack, lang, size, pairs) {
  const pool = itemsFor(pack, lang);
  const cfg = SIZES[size];
  const growth = cfg.max > cfg.min ? (pairs - cfg.min) / (cfg.max - cfg.min) : 0;
  const maxLevel = size === 'tiny' ? 1 : size === 'small' ? (growth >= 0.6 ? 2 : 1) : (growth >= 0.99 ? 3 : 2);
  const lvl = (it) => it.level || 1;
  const top = shuffle(pool.filter((it) => lvl(it) === maxLevel));
  const lower = shuffle(pool.filter((it) => lvl(it) < maxLevel));
  const higher = shuffle(pool.filter((it) => lvl(it) > maxLevel));
  const nTop = maxLevel > 1 ? Math.max(1, Math.round(pairs * 0.4)) : 0;
  const ordered = [...top.slice(0, nTop), ...lower, ...top.slice(nTop), ...higher];
  const seen = new Set(), out = [];
  for (const it of ordered) {
    const g = it.group || it.id;
    if (seen.has(g)) continue;
    seen.add(g); out.push(it);
    if (out.length === pairs) break;
  }
  return out;
}

// ============================================================
// My Cards — family photo packs kept in IndexedDB on this device only
// ============================================================
const MyCards = (() => {
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open('memory-match', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        d.createObjectStore('packs', { keyPath: 'id' });
        d.createObjectStore('photos', { keyPath: 'id' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(stores, mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(stores, mode);
      let out;
      Promise.resolve(fn(...[stores].flat().map((s) => t.objectStore(s)))).then((v) => (out = v));
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  }
  const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const listPacks = () => tx('packs', 'readonly', (s) => req(s.getAll())).then((l) => (l || []).sort((a, b) => a.created - b.created));
  const getPhoto = (id) => tx('photos', 'readonly', (s) => req(s.get(id))).then((r) => r && r.data);
  const savePack = (p) => tx('packs', 'readwrite', (s) => { s.put(p); });
  const savePhoto = (id, data) => tx('photos', 'readwrite', (s) => { s.put({ id, data }); });
  const deletePhoto = (id) => tx('photos', 'readwrite', (s) => { s.delete(id); });
  async function deletePack(p) {
    await tx(['packs', 'photos'], 'readwrite', (ps, ph) => { ps.delete(p.id); p.cards.forEach((c) => ph.delete(c.photo)); });
  }
  async function asPacks() {
    const list = await listPacks();
    const out = [];
    for (const p of list) {
      if (p.cards.length < 2) continue;
      const cards = await Promise.all(p.cards.map(async (c) => ({ ...c, src: await getPhoto(c.photo) })));
      const usable = cards.filter((c) => c.src);
      if (usable.length < 2) continue;
      const langs = LANGS.filter((l) => usable.every((c) => c.name?.[l]?.trim()));
      out.push({
        id: p.id, custom: true, title: p.title, icon: p.icon || '⭐', color: p.color || '#FFC94A', motif: 'stars',
        langs: langs.length ? langs : ['en'], silent: !langs.length,
        items: usable.map((c) => {
          const s = {}; LANGS.forEach((l) => { if (c.name?.[l]?.trim()) s[l] = c.name[l].trim() + (l === 'en' ? '!' : '！'); });
          return { id: c.id, a: { type: 'photo', src: c.src }, b: { type: 'photo', src: c.src }, say: s, level: 1 };
        }),
      });
    }
    return out;
  }
  async function exportAll() {
    const list = await listPacks();
    const outPacks = [];
    for (const p of list) {
      outPacks.push({ ...p, cards: await Promise.all(p.cards.map(async (c) => ({ ...c, photoData: await getPhoto(c.photo) }))) });
    }
    return { type: 'memory-match-mycards', version: 1, exported: new Date().toISOString(), packs: outPacks };
  }
  async function importAll(data) {
    if (!data || data.type !== 'memory-match-mycards' || !Array.isArray(data.packs)) throw new Error('Not a Memory Match My Cards file');
    let n = 0;
    for (const p of data.packs) {
      const cards = [];
      for (const c of p.cards || []) {
        if (!c.photoData || !/^data:image\//.test(c.photoData)) continue;
        const photo = c.photo || uid('photo');
        await savePhoto(photo, c.photoData);
        cards.push({ id: c.id || uid('card'), name: c.name || {}, photo });
      }
      await savePack({ id: p.id || uid('my'), title: p.title || { en: 'My Cards' }, icon: p.icon || '⭐', color: p.color || '#FFC94A', created: p.created || Date.now(), cards });
      n++;
    }
    return n;
  }
  return { listPacks, getPhoto, savePack, savePhoto, deletePhoto, deletePack, asPacks, exportAll, importAll };
})();

// ============================================================
// Screens and shared UI pieces
// ============================================================
const app = $('#app');
const fx = $('#fx');
let current = { name: null, cleanup: null };

function show(name, params = {}) {
  clearTimers();
  stopSpeaking();
  current.cleanup && current.cleanup();
  current = { name, cleanup: null };
  document.body.dataset.screen = name;
  fx.replaceChildren();
  mascot.set(name === 'menu' ? 'wave' : 'idle');
  setScene(params.pack || null);
  const el = SCREENS[name](params);
  app.replaceChildren(el);
  app.scrollTop = 0;
}
function onCleanup(fn) { const prev = current.cleanup; current.cleanup = () => { prev && prev(); fn(); }; }

// Hold-to-confirm buttons: a ring fills while the finger stays down.
function holdable(el, ms, onDone) {
  el.classList.add('holdable');
  const ring = h('span.hold-ring', { html: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18"/></svg>' });
  el.append(ring);
  el.style.setProperty('--hold-ms', ms + 'ms');
  let t = null;
  const cancel = () => { clearTimeout(t); t = null; el.classList.remove('holding'); };
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    cancel();
    el.classList.add('holding');
    t = setTimeout(() => { cancel(); onDone(); }, ms);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => el.addEventListener(ev, cancel));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  return el;
}
function roundBtn(icon, label, onClick, cls = '') {
  return h('button.round-btn' + (cls ? '.' + cls : ''), { 'aria-label': label, onclick: (e) => { sfx.tap(); onClick && onClick(e); } }, icon);
}
function avatarImg(p, cls = '') {
  return h('img.avatar' + (cls ? '.' + cls : ''), { src: avatarSrc(p.avatar), alt: playerName(p, 'en') || 'player', draggable: 'false' });
}
function starCount() { return activePlayers().reduce((n, p) => n + prog(p.id).stickers.length, 0); }

function topBar({ title = '', onAvatar = null, glowIndex = -1, home = true } = {}) {
  const ps = activePlayers();
  const left = h('div.tb-left',
    ps.map((p, i) => h('button.tb-avatar' + (i === glowIndex ? '.glow' : ''), {
      'aria-label': 'player', 'data-pid': p.id,
      onclick: () => { if (onAvatar) { sfx.tap(); onAvatar(); } },
    }, avatarImg(p))));
  const exit = holdable(h('button.round-btn.exit-btn', { 'aria-label': 'Exit (hold)' }, '✖'), 1000, () => show('bye'));
  return h('header.topbar', {},
    left,
    h('div.tb-title', {}, title),
    h('div.tb-right', {},
      h('div.star-pill', { 'aria-label': 'stickers' }, '⭐ ', h('b', {}, String(starCount()))),
      home ? roundBtn('🏠', 'Home', () => show('menu')) : null,
      exit));
}

// A horizontally swipeable row whose centered item is bigger and lifted.
function carousel(items, { start = 0, onCenter, onPick, cls = '' } = {}) {
  const track = h('div.carousel' + (cls ? '.' + cls : ''));
  const els = items.map((node, i) => {
    const slot = h('div.c-item', {}, node);
    slot.addEventListener('click', () => {
      if (i === centerIndex) { onPick && onPick(i); }
      else scrollTo(i, true);
    });
    track.append(slot);
    return slot;
  });
  let centerIndex = -1, raf = 0;
  function update() {
    raf = 0;
    const r = track.getBoundingClientRect();
    const mid = r.left + r.width / 2;
    let best = 0, bestD = Infinity;
    els.forEach((el, i) => {
      const er = el.getBoundingClientRect();
      const d = Math.abs(er.left + er.width / 2 - mid);
      const k = Math.min(d / (er.width * 1.6), 1);
      el.style.setProperty('--k', k.toFixed(3));
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best !== centerIndex) {
      els.forEach((el, i) => el.classList.toggle('is-center', i === best));
      const first = centerIndex === -1;
      centerIndex = best;
      onCenter && onCenter(best, first);
    }
  }
  function scrollTo(i, smooth) {
    const el = els[i]; if (!el) return;
    const left = el.offsetLeft + el.offsetWidth / 2 - track.clientWidth / 2;
    track.scrollTo({ left, behavior: smooth && !REDUCED.matches ? 'smooth' : 'auto' });
  }
  track.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  requestAnimationFrame(() => { scrollTo(start, false); update(); });
  const ro = new ResizeObserver(() => { scrollTo(centerIndex < 0 ? start : centerIndex, false); update(); });
  ro.observe(track);
  onCleanup(() => ro.disconnect());
  track.center = () => centerIndex;
  return track;
}

// ============================================================
// Background world: scene per pack + mascot
// ============================================================
function setScene(packId) {
  const img = $('#scene');
  const pack = packId && packById(packId);
  if (pack && pack.scene) { img.src = pack.scene; img.hidden = false; }
  else { img.hidden = true; img.removeAttribute('src'); }
}
const mascot = (() => {
  const el = $('#mascot');
  const img = $('#mascot img');
  el.addEventListener('click', () => {
    el.classList.remove('jump'); void el.offsetWidth; el.classList.add('jump');
    speak(say('hello', settings.menuLang), settings.menuLang);
  });
  return {
    set(mode) { el.dataset.mode = mode; },
    peek() { el.classList.add('peeking'); later(() => el.classList.remove('peeking'), 2200); },
    spin() { el.classList.remove('spin'); void el.offsetWidth; el.classList.add('spin'); },
    init() { img.src = mascotSrc(); },
  };
})();

// ============================================================
// Card faces
// ============================================================
const STICKERS = ['🌟', '🌈', '🦄', '🐳', '🍓', '🍉', '🚀', '🎈', '🌻', '🦋', '🐞', '🍩', '🧁', '🍭', '🎀', '🐙', '🦊', '🐼', '🐨', '🐯', '🐸', '🐢', '🦖', '🐬', '🌙', '⛅', '🍀', '🌷', '🍒', '🍰', '🎠', '🚂', '⛵', '🏰', '🎨', '🎵', '🪁', '🧸', '🐝', '🦉', '🐧', '🐥', '🍦', '🍑', '🐠', '🦕', '🐿️', '🌵'];

function dotsSVG(n) {
  // Dice layouts for 1–6, two rows of five (ten-frame) for 7–10.
  const dice = {
    1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]],
    5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
  };
  let pts;
  if (n <= 6) pts = dice[n].map(([x, y]) => [25 + x * 25, 25 + y * 25, 10]);
  else pts = Array.from({ length: n }, (_, i) => [14 + (i % 5) * 18, i < 5 ? 38 : 62, 7.5]);
  const peb = pts.map(([x, y, r], i) => `<g><ellipse cx="${x}" cy="${y + r * 0.35}" rx="${r}" ry="${r * 0.55}" fill="#3A3350" opacity=".12"/>
    <ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.92}" fill="url(#peb)" transform="rotate(${(i * 37) % 30 - 15} ${x} ${y})"/>
    <ellipse cx="${x - r * 0.3}" cy="${y - r * 0.35}" rx="${r * 0.32}" ry="${r * 0.2}" fill="#fff" opacity=".7"/></g>`).join('');
  return `<svg class="face-dots" viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="peb" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#8E7FD0"/><stop offset="1" stop-color="#4B3F7A"/></radialGradient></defs>${n > 6 ? '<rect x="4" y="26" width="92" height="48" rx="10" fill="#fff" opacity=".55"/>' : ''}${peb}</svg>`;
}
function renderFace(face, lang) {
  switch (face.type) {
    case 'emoji': {
      const span = h('span.face-emoji', {}, face.value);
      if (face.image) {
        const img = h('img.face-img', { src: face.image, alt: '', draggable: 'false' });
        img.onerror = () => img.replaceWith(span);
        return img;
      }
      return span;
    }
    case 'image': return h('img.face-img', { src: face.src, alt: '', draggable: 'false' });
    case 'photo': return h('img.face-photo', { src: face.src, alt: '', draggable: 'false' });
    case 'numeral': {
      const text = face.show?.[lang] || face.value;
      return h('span.face-num' + (/^\d+$/.test(text) ? '' : '.cjk'), { lang }, text);
    }
    case 'dots': return h('span.face-dotwrap', { html: dotsSVG(face.value) });
    case 'letter': return h('span.face-letter', {}, face.value);
    case 'word': {
      const text = tr(face.text, lang);
      const len = [...text].length;
      return h('span.face-word', { lang, style: { '--len': len } }, text);
    }
    default: return h('span.face-emoji', {}, '❓');
  }
}
const faceSay = (item, side, lang) => tr(item[side].say, lang, '') || tr(item.say, lang, '').replace(/[!！]$/, '');

// ============================================================
// SCREENS
// ============================================================
const ui = { menuIndex: store.get('menuIndex', 0) };

const SCREENS = {
  // ---------- Main menu ----------
  menu() {
    const lang = settings.menuLang;
    const tiles = packs.map((p) => {
      const cover = p.items.find((it) => it.a.type === 'image' || it.a.type === 'photo');
      return h('div.pack-tile', { style: { '--accent': p.color } },
        cover && p.custom ? h('img.tile-cover.photo', { src: cover.a.src, alt: '' })
          : cover ? h('img.tile-cover', { src: cover.a.src, alt: '' })
            : h('span.tile-icon', {}, p.icon),
        h('span.tile-badge', {}, p.icon),
        h('div.tile-title', {}, h('span', { lang: 'zh' }, tr(p.title, 'zh')), h('small', {}, tr(p.title, 'en'))));
    });
    const go = () => {
      const p = packs[track.center()];
      if (p) show('setup', { pack: p.id });
    };
    const track = carousel(tiles, {
      start: clamp(ui.menuIndex, 0, packs.length - 1),
      cls: 'packs',
      onCenter: (i, first) => {
        ui.menuIndex = i; store.set('menuIndex', i);
        setScene(packs[i]?.id);
        if (!first) { sfx.tap(); speak(tr(packs[i].title, lang), lang); }
      },
      onPick: () => go(),
    });
    const gear = holdable(h('button.gear-btn', { 'aria-label': 'Parent settings (hold 2 seconds)' }, '⚙️'), 2000, () => show('settings'));
    const el = h('section.screen.menu', {},
      topBar({ title: 'Memory Match', onAvatar: () => show('buddy') }),
      h('h1.headline', {}, h('span', { lang: 'zh' }, '一起來玩記憶翻翻牌！'), h('span.en', {}, "Let's play Memory Match!")),
      track,
      h('div.menu-actions', {},
        roundBtn('👥', 'Two players', () => show('two'), 'big-round soft'),
        h('button.play-btn', { 'aria-label': 'Play', onclick: () => { sfx.tap(); go(); } }, '▶'),
        roundBtn('📒', 'Sticker book', () => show('stickers'), 'big-round soft')),
      gear);
    if (!ui.welcomed) { ui.welcomed = true; later(() => speak(say('welcome', lang), lang), 400); }
    return el;
  },

  // ---------- Pick your buddy (single player) ----------
  buddy() {
    const lang = settings.menuLang;
    const start = Math.max(0, players.findIndex((p) => p.id === session.ids[0]));
    const nameEls = [];
    const cards = players.map((p) => {
      const nm = h('div.buddy-name', {}, playerName(p, lang) || '…');
      nameEls.push(nm);
      return h('div.buddy-card', {}, h('div.pedestal', {}, avatarImg(p)), nm);
    });
    const choose = (i) => {
      session.mode = 'one'; session.ids = [players[i].id]; saveSession();
      sfx.pop(); show('menu');
    };
    const track = carousel(cards, {
      start, cls: 'buddies',
      onCenter: (i, first) => { if (!first) sfx.tap(); speak(playerName(players[i], lang) || say('pickBuddy', lang), lang); },
      onPick: choose,
    });
    const restyle = () => {
      const i = track.center(); const p = players[i];
      p.avatar = AVATARS[(AVATARS.indexOf(p.avatar) + 1) % AVATARS.length]; savePlayers();
      $$('.c-item', track)[i].querySelector('img.avatar').src = avatarSrc(p.avatar);
      sfx.pop();
    };
    later(() => speak(say('pickBuddy', lang), lang), 300);
    return h('section.screen.buddy', {},
      topBar({ title: '👤' }),
      h('h2.headline.small', {}, '👤 ', h('span', { lang }, say('pickBuddy', lang))),
      track,
      h('div.menu-actions', {},
        roundBtn('🎨', 'Change look', restyle, 'big-round soft'),
        h('button.play-btn.ok', { 'aria-label': 'Choose', onclick: () => choose(track.center()) }, '✔')));
  },

  // ---------- Two players ----------
  two() {
    const lang = settings.menuLang;
    let picked = session.mode === 'two' ? session.ids.slice() : [];
    const grid = h('div.two-grid');
    const okBtn = h('button.play-btn.ok', { 'aria-label': 'Start', onclick: () => {
      if (picked.length !== 2) return;
      session.mode = 'two'; session.ids = picked.slice(); saveSession(); sfx.pop(); show('menu');
    } }, '✔');
    const helpToggle = h('button.pill-toggle', { onclick: () => { settings.help = !settings.help; saveSettings(); draw(); } });
    function draw() {
      grid.replaceChildren(...players.map((p) => {
        const n = picked.indexOf(p.id);
        return h('button.two-pick' + (n >= 0 ? '.on' : ''), {
          onclick: () => {
            sfx.tap();
            if (n >= 0) picked.splice(n, 1);
            else { if (picked.length === 2) picked.shift(); picked.push(p.id); speak(playerName(p, lang), lang); }
            draw();
          },
        }, avatarImg(p), h('span.two-name', {}, playerName(p, lang)), n >= 0 ? h('span.two-num', {}, String(n + 1)) : null);
      }));
      okBtn.disabled = picked.length !== 2;
      const hasAdult = picked.some((id) => playerById(id).adult);
      helpToggle.hidden = !hasAdult;
      helpToggle.replaceChildren('🪄 ', settings.help ? 'Help mode: on' : 'Help mode: off');
      helpToggle.classList.toggle('on', settings.help);
    }
    draw();
    later(() => speak(say('twoPlayers', lang), lang), 300);
    return h('section.screen.two', {},
      topBar({ title: '👥' }),
      h('h2.headline.small', {}, '👥 ', h('span', { lang }, say('twoPlayers', lang))),
      grid,
      h('div.menu-actions', {},
        roundBtn('👤', 'One player', () => show('buddy'), 'big-round soft'),
        okBtn),
      helpToggle);
  },

  // ---------- Size + language picker ----------
  setup({ pack: packId }) {
    const pack = packById(packId);
    if (!pack) return SCREENS.menu();
    const p1 = activePlayers()[0];
    const pp = packProg(p1.id, pack.id);
    const langs = packLangs(pack);
    let lang = langs.includes(pp.lang) ? pp.lang : (langs.includes(settings.menuLang) ? settings.menuLang : langs[0] || 'en');
    if (!langs.length) lang = 'en';
    let size = pp.size || (p1.adult ? 'small' : 'small');

    const sizeRow = h('div.size-row');
    const flagRow = h('div.flag-row');
    function drawSizes() {
      if (!sizeFits(pack, size, lang)) size = ['big', 'small', 'tiny'].find((s) => sizeFits(pack, s, lang)) || 'tiny';
      sizeRow.replaceChildren(...Object.entries(SIZES).map(([key, cfg]) => {
        const fits = sizeFits(pack, key, lang);
        const [c, r] = cfg.grid;
        const mini = h('span.mini-grid', { style: { '--c': c } }, Array.from({ length: c * r }, () => h('i')));
        return h('button.size-btn' + (key === size ? '.on' : ''), {
          disabled: !fits, 'aria-label': key,
          style: { '--accent': pack.color },
          onclick: () => { size = key; sfx.tap(); speak(tr(T.size[key], lang), lang); drawSizes(); },
        }, h('span.size-emoji', {}, cfg.emoji), mini);
      }));
    }
    function drawFlags() {
      flagRow.replaceChildren(...langs.map((l) => h('button.flag-btn' + (l === lang ? '.on' : ''), {
        'aria-label': T.langName[l],
        onclick: () => { lang = l; sfx.tap(); speak(tr(pack.title, l), l); drawFlags(); drawSizes(); },
      }, h('span.flag', {}, FLAGS[l]), h('small', { lang: l }, T.langName[l]))));
      flagRow.hidden = langs.length < 2;
    }
    drawSizes(); drawFlags();
    const start = () => {
      pp.size = size; pp.lang = lang; saveProgress();
      show('game', { pack: pack.id, size, lang });
    };
    later(() => speak(tr(pack.title, lang), lang), 300);
    return h('section.screen.setup', { style: { '--accent': pack.color } },
      topBar({ title: h('span', {}, pack.icon, ' ', h('span', { lang }, tr(pack.title, lang))) }),
      h('div.setup-panel.panel', {},
        sizeRow,
        flagRow,
        h('button.play-btn', { 'aria-label': 'Play', onclick: () => { sfx.tap(); start(); } }, '▶')));
  },

  // ---------- Game board ----------
  game({ pack: packId, size, lang }) {
    const pack = packById(packId);
    if (!pack) return SCREENS.menu();
    return Game.start(pack, size, lang);
  },

  // ---------- Sticker book ----------
  stickers() {
    const lang = settings.menuLang;
    const ps = activePlayers();
    let who = 0;
    const book = h('div.sticker-book');
    const tabs = h('div.sticker-tabs');
    function draw() {
      tabs.replaceChildren(...(ps.length > 1 ? ps.map((p, i) => h('button.tab' + (i === who ? '.on' : ''), { onclick: () => { who = i; sfx.tap(); draw(); } }, avatarImg(p))) : []));
      const list = prog(ps[who].id).stickers;
      book.replaceChildren(...(list.length ? list.map((s, i) => h('button.sticker', {
        style: { '--rot': ((i * 47) % 24 - 12) + 'deg', '--accent': packById(s.pack)?.color || '#FFC94A' },
        onclick: (e) => { const b = e.currentTarget; b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle'); sfx.pop(); },
      }, s.e)) : [h('div.sticker-empty', {}, '⭐ ❔')]));
    }
    draw();
    later(() => speak(say('stickers', lang), lang), 300);
    return h('section.screen.stickers', {},
      topBar({ title: '📒' }),
      tabs,
      h('div.panel.sticker-panel', {}, book));
  },

  // ---------- Exit / rest screen ----------
  bye() {
    const lang = settings.menuLang;
    later(() => speak(say('bye', lang), lang), 200);
    mascot.set('sleep');
    return h('section.screen.bye', {},
      h('div.bye-moon', {}, '🌙'),
      h('img.bye-mascot', { src: mascotSrc(), alt: '' }),
      h('div.bye-zz', {}, 'z z z'),
      h('button.play-btn', { 'aria-label': 'Play again', onclick: () => { sfx.tap(); show('menu'); } }, '▶'));
  },

  settings() { return Parent.render(); },
  mycards(params) { return Parent.renderPack(params); },
  cardedit(params) { return Parent.renderCard(params); },
};

// ============================================================
// Game engine
// ============================================================
const Game = (() => {
  let G = null;

  function boardLayout(n, W, H) {
    // Try every column count; keep the one that gives the biggest square card,
    // preferring full rectangles (4 × 4, 5 × 4) over a ragged last row.
    let best = { cols: n, rows: 1, size: 0, score: 0 };
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      if (cols * rows - n >= cols) continue;
      const gap = Math.min(W, H) * 0.025 + 6;
      const size = Math.min((W - gap * (cols - 1)) / cols, (H - gap * (rows - 1)) / rows);
      const score = size * (cols * rows === n ? 1 : 0.82);
      if (score > best.score + 0.5) best = { cols, rows, size, gap, score };
    }
    best.size = Math.floor(Math.min(best.size, 260));
    return best;
  }

  function start(pack, size, lang) {
    const ps = activePlayers();
    const p1 = ps[0];
    const pp = packProg(p1.id, pack.id);
    const cfg = SIZES[size];
    const avail = uniqueCount(itemsFor(pack, lang));
    const lv = (pp.levels[size] ||= { pairs: cfg.min, streak: 0 });
    const pairs = clamp(lv.pairs, cfg.min, Math.min(cfg.max, avail));
    const items = chooseItems(pack, lang, size, pairs);
    const peekOn = size === 'big' ? settings.peekBig : cfg.peek;

    G = {
      pack, size, lang, players: ps, two: ps.length === 2, turn: 0,
      cards: [], open: [], lock: true, moves: 0, matched: 0, total: items.length,
      found: ps.map(() => []), peekLeft: peekOn ? 1 : 0, done: false,
    };

    const deck = shuffle(items.flatMap((item) => ['a', 'b'].map((side) => ({ item, side }))));
    const board = h('div.board', { style: { '--accent': pack.color } });
    for (const c of deck) {
      const btn = h('button.card', { 'aria-label': 'card', 'data-pair': c.item.id },
        h('div.card-inner', {},
          h('div.card-back' + (pack.motif ? '.m-' + pack.motif : ''), {}, h('span.back-icon', {}, pack.icon)),
          h('div.card-face', {}, renderFace(c.item[c.side], lang))));
      c.el = btn; c.state = 'down';
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(c); });
      board.append(btn);
      G.cards.push(c);
    }
    const boardWrap = h('div.board-wrap', {}, board);
    const fit = () => {
      const W = boardWrap.clientWidth - 16, H = boardWrap.clientHeight - 16; // minus padding
      if (!W || !H) return;
      const L = boardLayout(deck.length, W, H);
      board.style.setProperty('--cols', L.cols);
      board.style.setProperty('--cs', L.size + 'px');
      board.style.setProperty('--gap', Math.round(L.gap) + 'px');
    };
    const ro = new ResizeObserver(fit);
    ro.observe(boardWrap);
    onCleanup(() => { ro.disconnect(); G = null; });

    const trays = G.players.map((p, i) => h('div.tray' + (G.two ? '.two' : ''), { 'data-i': i },
      G.two ? avatarImg(p, 'tray-avatar') : null,
      h('div.tray-slots', {}, Array.from({ length: G.two ? 0 : G.total }, () => h('span.slot')))));
    G.trays = trays;

    const peekBtn = G.peekLeft ? h('button.round-btn.peek-btn', { 'aria-label': 'Peek', onclick: peek }, '👀') : null;
    G.peekBtn = peekBtn;

    const el = h('section.screen.game' + (G.two ? '.is-two' : ''), { style: { '--accent': pack.color } },
      topBar({ title: h('span.tb-pack', {}, pack.icon), glowIndex: G.two ? 0 : -1 }),
      boardWrap,
      h('footer.tray-row', {}, trays, peekBtn));
    G.screen = el;
    requestAnimationFrame(fit);

    // Opening: Tiny shows every card face up for 3 s first.
    const begin = () => {
      G.lock = false;
      if (G.two) announceTurn();
      else maybeHelper();
    };
    if (cfg.preview) {
      later(() => { G.cards.forEach((c) => c.el.classList.add('flipped')); sfx.flip(); }, 400);
      later(() => { G.cards.forEach((c) => c.el.classList.remove('flipped')); sfx.flip(); }, 400 + cfg.preview);
      later(begin, 400 + cfg.preview + 400);
    } else later(begin, 300);
    return el;
  }

  function currentPlayer() { return G.players[G.turn]; }
  function helperTurn() { return G.two && settings.help && currentPlayer().adult; }

  function announceTurn() {
    $$('.tb-avatar', G.screen).forEach((b, i) => b.classList.toggle('glow', i === G.turn));
    G.trays.forEach((t, i) => t.classList.toggle('active', i === G.turn));
    const name = playerName(currentPlayer(), G.lang);
    if (name) speak(say('turn', G.lang, name), G.lang);
    maybeHelper();
  }

  // "Help mode": the grown-up's turn picks cards by itself.
  function maybeHelper() {
    if (!helperTurn() || G.done) return;
    // The child's taps are ignored during this turn (see tap()).
    const pick = () => {
      if (!G || G.done || !helperTurn()) return;
      const down = G.cards.filter((c) => c.state === 'down');
      if (!down.length) return;
      tap(down[Math.floor(Math.random() * down.length)], true);
    };
    later(pick, 1300);
    later(pick, 2300);
  }

  function tap(c, auto = false) {
    if (!G || G.lock || G.done || c.state !== 'down' || G.open.length >= 2) return;
    if (helperTurn() && !auto) return;
    c.state = 'up';
    c.el.classList.add('flipped');
    sfx.flip();
    G.open.push(c);
    if (G.open.length === 1) {
      speak(faceSay(c.item, c.side, G.lang), G.lang);
      return;
    }
    // Two cards are up: ignore every other tap until they are resolved.
    G.lock = true;
    G.moves++;
    const [x, y] = G.open;
    if (x.item === y.item) {
      speak(faceSay(c.item, c.side, G.lang), G.lang);
      later(() => matchPair(x, y), 450);
    } else {
      speak(faceSay(c.item, c.side, G.lang), G.lang);
      later(() => {
        x.el.classList.remove('flipped'); y.el.classList.remove('flipped');
        x.state = y.state = 'down';
        G.open = [];
        later(() => {
          G.lock = false;
          if (G.two) { G.turn = (G.turn + 1) % 2; announceTurn(); }
        }, 320);
      }, 1500);
    }
  }

  function matchPair(x, y) {
    x.state = y.state = 'matched';
    x.el.classList.add('matched'); y.el.classList.add('matched');
    sparkle(x.el); sparkle(y.el);
    sfx.chime();
    speak(tr(x.item.say, G.lang), G.lang);
    G.found[G.turn].push(x.item);
    G.matched++;
    const who = G.turn;
    later(() => {
      x.el.classList.add('gone'); y.el.classList.add('gone');
      addToTray(x.item, who);
    }, 1000);
    later(() => {
      G.open = [];
      if (G.matched === G.total) { G.done = true; later(celebrate, 600); return; }
      G.lock = false;
      maybeHelper(); // same player goes again
    }, 1150);
  }

  function addToTray(item, who) {
    const tray = G.trays[who];
    const chip = h('span.chip', {}, renderFace(item.a, G.lang));
    const slots = $('.tray-slots', tray);
    const empty = $('.slot:not(.filled)', slots);
    if (empty) { empty.classList.add('filled'); empty.append(chip); }
    else slots.append(h('span.slot.filled', {}, chip));
  }

  function sparkle(el) {
    if (REDUCED.matches) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
      const d = r.width * (0.45 + Math.random() * 0.35);
      const p = h('span.spark' + (i % 3 === 0 ? '.star' : ''), { style: {
        left: cx + 'px', top: cy + 'px', '--dx': Math.cos(a) * d + 'px', '--dy': Math.sin(a) * d + 'px',
        '--s': (0.6 + Math.random() * 0.8).toFixed(2), '--hue': ['#FFC94A', '#FFFFFF', '#FF9BA8', '#7FD9C4', '#B79CF2'][i % 5],
      } });
      fx.append(p);
      setTimeout(() => p.remove(), 1100);
    }
  }

  function peek() {
    if (!G || G.lock || G.peekLeft < 1 || G.open.length || G.done) return;
    G.peekLeft = 0; G.lock = true;
    G.peekBtn.disabled = true;
    sfx.flip();
    speak(say('peek', G.lang), G.lang);
    mascot.peek();
    const down = G.cards.filter((c) => c.state === 'down');
    down.forEach((c) => c.el.classList.add('flipped'));
    later(() => {
      down.forEach((c) => c.el.classList.remove('flipped'));
      later(() => { G.lock = false; maybeHelper(); }, 350);
    }, 2000);
  }

  function updateLevel() {
    if (G.two || G.size === 'tiny') return;
    const p1 = G.players[0];
    const cfg = SIZES[G.size];
    const lv = packProg(p1.id, G.pack.id).levels[G.size];
    const misses = G.moves - G.total;
    if (misses <= Math.ceil(G.total * 0.75)) {
      lv.streak++;
      if (lv.streak >= 2) { lv.pairs = Math.min(cfg.max, lv.pairs + 1); lv.streak = 0; }
    } else if (misses >= G.total * 2) {
      lv.pairs = Math.max(cfg.min, lv.pairs - 1); lv.streak = 0;
    } else lv.streak = 0;
  }

  function celebrate() {
    const lang = G.lang;
    updateLevel();
    const earned = G.players.map((p) => {
      const pr = prog(p.id);
      const have = new Set(pr.stickers.map((s) => s.e));
      const fresh = STICKERS.filter((e) => !have.has(e));
      const e = (fresh.length ? fresh : STICKERS)[Math.floor(Math.random() * (fresh.length || STICKERS.length))];
      pr.stickers.push({ e, pack: G.pack.id, at: Date.now() });
      const pp = packProg(p.id, G.pack.id);
      pp.boards++; pp.moves += G.moves;
      return e;
    });
    saveProgress();
    $('.star-pill b', G.screen).textContent = String(starCount());

    sfx.jingle();
    mascot.spin();
    fallingStars();

    const allFound = G.found.flat();
    const pairsRow = h('div.cele-pairs', {}, allFound.map((it) => h('span.cele-pair', {},
      h('span.chip', {}, renderFace(it.a, lang)), h('span.chip', {}, renderFace(it.b, lang)))));
    const pairEls = $$('.cele-pair', pairsRow);
    const stickerRow = h('div.cele-stickers', {}, G.players.map((p, i) => h('div.cele-sticker', {},
      G.two ? avatarImg(p, 'small') : null,
      h('span.sticker.big', { style: { '--accent': G.pack.color } }, earned[i]),
      G.two ? h('span.count-badge', {}, '× ' + G.found[i].length) : null)));
    const sheet = h('div.sheet', {},
      h('div.cele-title', {}, '🎉'),
      pairsRow,
      stickerRow,
      h('div.menu-actions', {},
        h('button.play-btn.again', { 'aria-label': 'Play again', onclick: () => { sfx.tap(); show('game', { pack: G.pack.id, size: G.size, lang }); } }, '🔁'),
        h('button.play-btn.home', { 'aria-label': 'Home', onclick: () => { sfx.tap(); show('menu'); } }, '🏠')));
    G.screen.append(h('div.sheet-backdrop'), sheet);

    const lines = [{ text: say(G.two ? 'hoorayTwo' : 'hooray', lang), lang, pause: 400 }];
    allFound.forEach((it, i) => lines.push({
      text: tr(it.cheer, lang) || tr(it.say, lang), lang,
      start: () => { pairEls.forEach((e) => e.classList.remove('lit')); pairEls[i]?.classList.add('lit'); pairEls[i]?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' }); },
    }));
    lines.push({ text: say('sticker', lang), lang, start: () => { pairEls.forEach((e) => e.classList.remove('lit')); stickerRow.classList.add('pop'); sfx.pop(); } });
    if (G.two) G.players.forEach((p, i) => lines.push({ text: say('found', lang, playerName(p, lang), G.found[i].length), lang }));
    later(() => speakSeq(lines), 700);
  }

  function fallingStars() {
    if (REDUCED.matches) return;
    const colors = ['#FFC94A', '#FF9BA8', '#FFFFFF', '#B79CF2', '#7FD9C4', '#FFB38A'];
    for (let i = 0; i < 34; i++) {
      const petal = i % 3 === 0;
      const p = h('span.fall' + (petal ? '.petal' : '.paperstar'), { style: {
        left: Math.random() * 100 + 'vw', '--c': colors[i % colors.length],
        '--dur': (3.5 + Math.random() * 3).toFixed(2) + 's', '--delay': (Math.random() * 1.6).toFixed(2) + 's',
        '--sway': (Math.random() * 80 - 40).toFixed(0) + 'px', '--rot': (Math.random() * 720 - 360).toFixed(0) + 'deg',
        '--s': (0.7 + Math.random() * 0.8).toFixed(2),
      } });
      fx.append(p);
      setTimeout(() => p.remove(), 8000);
    }
  }

  return { start, boardLayout };
})();

// ============================================================
// Parent area: settings, players, stats, My Cards
// ============================================================
const Parent = (() => {
  const field = (label, input) => h('label.field', {}, h('span', {}, label), input);
  const toggle = (label, key) => h('label.switch-row', {}, h('span', {}, label),
    h('input', { type: 'checkbox', checked: !!settings[key], onchange: (e) => { settings[key] = e.target.checked; saveSettings(); } }));
  const COLORS = ['#FFB38A', '#FF7A6B', '#FF9A3C', '#FFC94A', '#E86AA6', '#B79CF2', '#7FD9C4', '#7DBE6A', '#4A86E8'];
  const ICONS = ['⭐', '🧸', '🚂', '📚', '🦖', '🎈', '🏠', '🐶', '🍓', '🎨', '🚗', '🌈'];

  function render() {
    const s = h('section.screen.parent', {},
      topBar({ title: '⚙️ Grown-ups' }),
      h('div.parent-scroll', {},
        h('div.panel.p-card', {}, h('h3', {}, '🔊 Sound & voice'),
          toggle('Sound effects', 'sound'),
          toggle('Voice', 'voice'),
          field('Voice speed', h('input', { type: 'range', min: '0.5', max: '1.2', step: '0.05', value: String(settings.rate),
            onchange: (e) => { settings.rate = +e.target.value; saveSettings(); speak(say('hello', settings.menuLang), settings.menuLang); } })),
          field('Menu voice language', h('select', { onchange: (e) => { settings.menuLang = e.target.value; saveSettings(); } },
            LANGS.map((l) => h('option', { value: l, selected: settings.menuLang === l }, T.langName[l])))),
          h('p.hint', {}, 'Voices found on this device: ', LANGS.map((l) => `${FLAGS[l]} ${pickVoice(l)?.name || (voices.length ? 'none (flag hidden)' : 'unknown')}`).join(' · '))),
        h('div.panel.p-card', {}, h('h3', {}, '🎮 Game'),
          toggle('👀 Peek button in Big boards', 'peekBig'),
          toggle('🪄 Help mode (grown-up turn picks cards by itself)', 'help')),
        h('div.panel.p-card', {}, h('h3', {}, '👤 Players'),
          players.map((p) => h('div.player-row', {},
            h('button.avatar-cycle', { onclick: (e) => {
              p.avatar = AVATARS[(AVATARS.indexOf(p.avatar) + 1) % AVATARS.length]; savePlayers();
              e.currentTarget.firstChild.src = avatarSrc(p.avatar);
            } }, avatarImg(p)),
            h('input', { type: 'text', value: p.name, placeholder: p.adult ? 'Grown-up' : 'Name', maxlength: '20',
              onchange: (e) => { p.name = e.target.value; savePlayers(); } })))),
        h('div.panel.p-card', {}, h('h3', {}, '⭐ 我的卡片 My Cards'),
          h('p.hint', {}, 'Photo packs stay on this iPad only. They are never uploaded.'),
          h('div.mc-list', {}, h('span.hint', {}, 'Loading…')),
          h('div.btn-row', {},
            h('button.pbtn', { onclick: () => show('mycards', { id: null }) }, '➕ New pack'),
            h('button.pbtn', { onclick: exportCards }, '💾 Export'),
            h('label.pbtn', {}, '📂 Import', h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: importCards })))),
        h('div.panel.p-card', {}, h('h3', {}, '📊 Stats'), statsTable(),
          h('div.btn-row', {}, holdable(h('button.pbtn.danger', {}, 'Reset progress (hold 2 s)'), 2000, () => {
            for (const k of Object.keys(progress)) delete progress[k];
            saveProgress(); store.set('menuIndex', 0); show('settings');
          }))),
        h('p.hint.center', {}, `Memory Match v${APP_VERSION} · everything stays on this device`)));
    MyCards.listPacks().then((list) => {
      const box = $('.mc-list', s);
      if (!box) return;
      box.replaceChildren(...(list.length ? list.map((p) => h('button.mc-item', { style: { '--accent': p.color }, onclick: () => show('mycards', { id: p.id }) },
        h('span.mc-icon', {}, p.icon), h('span', {}, tr(p.title, 'en') || tr(p.title, 'zh') || '…'), h('small', {}, `${p.cards.length} cards${p.cards.length < 2 ? ' (needs 2)' : ''}`))) : [h('span.hint', {}, 'No packs yet.')]));
    }).catch(() => { const box = $('.mc-list', s); box && box.replaceChildren(h('span.hint', {}, 'Storage is not available in this browser.')); });
    return s;
  }

  function statsTable() {
    const rows = [];
    for (const p of players) {
      const pr = prog(p.id);
      for (const [pid, pp] of Object.entries(pr.packs)) {
        if (!pp.boards) continue;
        const pack = packById(pid);
        rows.push(h('tr', {}, h('td', {}, playerName(p, 'en') || '—'), h('td', {}, pack ? `${pack.icon} ${tr(pack.title, 'en')}` : pid),
          h('td', {}, String(pp.boards)), h('td', {}, (pp.moves / pp.boards).toFixed(1))));
      }
    }
    if (!rows.length) return h('p.hint', {}, 'No boards finished yet.');
    return h('table.stats', {}, h('tr', {}, h('th', {}, 'Player'), h('th', {}, 'Pack'), h('th', {}, 'Boards'), h('th', {}, 'Avg moves')), rows);
  }

  async function exportCards() {
    try {
      const data = await MyCards.exportAll();
      if (!data.packs.length) { alert('There are no My Cards packs to export yet.'); return; }
      const name = `memory-match-${new Date().toISOString().slice(0, 10)}.mycards.json`;
      const file = new File([JSON.stringify(data)], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Memory Match — My Cards' });
      } else {
        const a = h('a', { href: URL.createObjectURL(file), download: name });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
    } catch (e) { if (e.name !== 'AbortError') alert('Export failed: ' + e.message); }
  }
  async function importCards(e) {
    const f = e.target.files[0]; if (!f) return;
    try {
      const n = await MyCards.importAll(JSON.parse(await f.text()));
      await reloadCustomPacks();
      alert(`Imported ${n} pack${n === 1 ? '' : 's'}.`);
      show('settings');
    } catch (err) { alert('Import failed: ' + err.message); }
  }

  // ----- one My Cards pack -----
  function renderPack({ id }) {
    const s = h('section.screen.parent', {}, topBar({ title: '⭐ My Cards' }));
    const body = h('div.parent-scroll');
    s.append(body);
    (async () => {
      const list = await MyCards.listPacks();
      const pack = list.find((p) => p.id === id) || { id: uid('my'), title: { en: '', zh: '', ja: '' }, icon: '⭐', color: '#FFC94A', cards: [], created: Date.now(), isNew: true };
      const save = async () => { const { isNew, ...rest } = pack; await MyCards.savePack(rest); delete pack.isNew; await reloadCustomPacks(); };
      const names = h('div.name-grid', {}, LANGS.map((l) => field(`${FLAGS[l]} Pack name`, h('input', { type: 'text', value: pack.title[l] || '', lang: l, maxlength: '30',
        oninput: (e) => { pack.title[l] = e.target.value; } }))));
      const icons = h('div.choice-row', {}, ICONS.map((ic) => h('button.choice' + (pack.icon === ic ? '.on' : ''), { onclick: (e) => {
        pack.icon = ic; $$('.choice', icons).forEach((b) => b.classList.toggle('on', b === e.currentTarget)); } }, ic)));
      const colors = h('div.choice-row', {}, COLORS.map((c) => h('button.swatch' + (pack.color === c ? '.on' : ''), { style: { background: c }, 'aria-label': c, onclick: (e) => {
        pack.color = c; $$('.swatch', colors).forEach((b) => b.classList.toggle('on', b === e.currentTarget)); } })));
      const cardsBox = h('div.mc-cards');
      async function drawCards() {
        cardsBox.replaceChildren(...await Promise.all(pack.cards.map(async (c, i) => h('div.mc-card', {},
          h('img', { src: (await MyCards.getPhoto(c.photo)) || null, alt: '' }),
          h('span.mc-names', {}, LANGS.map((l) => c.name?.[l]).filter(Boolean).join(' · ') || '—'),
          h('div.mc-tools', {},
            h('button.mini', { disabled: i === 0, onclick: async () => { [pack.cards[i - 1], pack.cards[i]] = [pack.cards[i], pack.cards[i - 1]]; await save(); drawCards(); } }, '▲'),
            h('button.mini', { disabled: i === pack.cards.length - 1, onclick: async () => { [pack.cards[i + 1], pack.cards[i]] = [pack.cards[i], pack.cards[i + 1]]; await save(); drawCards(); } }, '▼'),
            h('button.mini', { onclick: async () => { await save(); show('cardedit', { packId: pack.id, cardId: c.id }); } }, '✏️'),
            holdable(h('button.mini.danger', { 'aria-label': 'Delete card (hold)' }, '🗑'), 1000, async () => {
              pack.cards.splice(i, 1); await MyCards.deletePhoto(c.photo); await save(); drawCards();
            }))))));
        if (!pack.cards.length) cardsBox.append(h('p.hint', {}, 'No cards yet. Add at least 2 to play.'));
      }
      drawCards();
      body.append(
        h('div.panel.p-card', {}, h('h3', {}, 'Pack'), names,
          h('h4', {}, 'Icon'), icons, h('h4', {}, 'Card-back color'), colors,
          h('div.btn-row', {}, h('button.pbtn', { onclick: async () => { await save(); show('settings'); } }, '💾 Save'))),
        h('div.panel.p-card', {}, h('h3', {}, 'Cards'), cardsBox,
          h('div.btn-row', {}, h('button.pbtn', { onclick: async () => { await save(); show('cardedit', { packId: pack.id, cardId: null }); } }, '➕ Add card'))),
        pack.isNew ? null : h('div.panel.p-card', {}, h('div.btn-row', {}, holdable(h('button.pbtn.danger', {}, '🗑 Delete this pack (hold 2 s)'), 2000, async () => {
          await MyCards.deletePack(pack); await reloadCustomPacks(); show('settings');
        }))));
    })();
    return s;
  }

  // ----- add / edit one photo card, with a square crop -----
  function renderCard({ packId, cardId }) {
    const s = h('section.screen.parent', {}, topBar({ title: '📷 Card' }));
    const body = h('div.parent-scroll');
    s.append(body);
    (async () => {
      const list = await MyCards.listPacks();
      const pack = list.find((p) => p.id === packId);
      if (!pack) { show('settings'); return; }
      const card = pack.cards.find((c) => c.id === cardId) || { id: uid('card'), name: { en: '', zh: '', ja: '' }, photo: null };
      const crop = Cropper();
      if (card.photo) { const d = await MyCards.getPhoto(card.photo); if (d) crop.load(d); }
      const pick = (capture) => h('label.pbtn', {}, capture ? '📷 Camera' : '🖼 Photos',
        h('input', { type: 'file', accept: 'image/*', capture: capture ? 'environment' : null, hidden: true,
          onchange: (e) => { const f = e.target.files[0]; if (f) crop.load(URL.createObjectURL(f)); } }));
      const names = h('div.name-grid', {}, LANGS.map((l) => field(`${FLAGS[l]} Name (leave blank to skip)`, h('input', { type: 'text', value: card.name[l] || '', lang: l, maxlength: '30',
        oninput: (e) => { card.name[l] = e.target.value; } }))));
      body.append(h('div.panel.p-card', {},
        h('div.btn-row', {}, pick(true), pick(false)),
        crop.el,
        h('p.hint', {}, 'Drag to move, use the slider to zoom. The square is what the card shows.'),
        names,
        h('div.btn-row', {},
          h('button.pbtn', { onclick: () => show('mycards', { id: pack.id }) }, 'Cancel'),
          h('button.pbtn.primary', { onclick: async () => {
            const data = crop.output();
            if (!data && !card.photo) { alert('Please take or pick a photo first.'); return; }
            if (data) { card.photo ||= uid('photo'); await MyCards.savePhoto(card.photo, data); }
            const i = pack.cards.findIndex((c) => c.id === card.id);
            if (i >= 0) pack.cards[i] = card; else pack.cards.push(card);
            await MyCards.savePack(pack);
            await reloadCustomPacks();
            show('mycards', { id: pack.id });
          } }, '💾 Save card'))));
    })();
    return s;
  }

  // Simple square cropper: drag to pan, slider to zoom, output 512×512 JPEG.
  function Cropper() {
    const VIEW = 300;
    const img = new Image();
    const canvas = h('canvas.crop-canvas', { width: VIEW * 2, height: VIEW * 2 });
    const ctx = canvas.getContext('2d');
    const zoom = h('input', { type: 'range', min: '1', max: '4', step: '0.01', value: '1' });
    let st = { x: 0, y: 0, z: 1, base: 1, loaded: false, changed: false };
    function draw() {
      ctx.fillStyle = '#FFF9EE'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (!st.loaded) { ctx.fillStyle = '#B9B5CF'; ctx.font = '48px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('📷', canvas.width / 2, canvas.height / 2 + 16); return; }
      const s = st.base * st.z * 2;
      ctx.drawImage(img, canvas.width / 2 - (img.width * s) / 2 + st.x * 2, canvas.height / 2 - (img.height * s) / 2 + st.y * 2, img.width * s, img.height * s);
    }
    function limit() {
      const s = st.base * st.z;
      const mx = Math.max(0, (img.width * s - VIEW) / 2), my = Math.max(0, (img.height * s - VIEW) / 2);
      st.x = clamp(st.x, -mx, mx); st.y = clamp(st.y, -my, my);
    }
    img.onload = () => { st = { x: 0, y: 0, z: 1, base: VIEW / Math.min(img.width, img.height), loaded: true, changed: true }; zoom.value = '1'; draw(); };
    zoom.addEventListener('input', () => { st.z = +zoom.value; st.changed = true; limit(); draw(); });
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, ox: st.x, oy: st.y }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const k = VIEW / canvas.getBoundingClientRect().width;
      st.x = drag.ox + (e.clientX - drag.x) * k; st.y = drag.oy + (e.clientY - drag.y) * k; st.changed = true; limit(); draw();
    });
    ['pointerup', 'pointercancel'].forEach((ev) => canvas.addEventListener(ev, () => (drag = null)));
    draw();
    return {
      el: h('div.cropper', {}, canvas, field('🔍 Zoom', zoom)),
      load(src) { img.src = src; },
      output() {
        if (!st.loaded || !st.changed) return null;
        const out = h('canvas', { width: 512, height: 512 });
        const c = out.getContext('2d');
        const s = st.base * st.z * (512 / VIEW);
        c.fillStyle = '#FFF9EE'; c.fillRect(0, 0, 512, 512);
        c.drawImage(img, 256 - (img.width * s) / 2 + st.x * (512 / VIEW), 256 - (img.height * s) / 2 + st.y * (512 / VIEW), img.width * s, img.height * s);
        return out.toDataURL('image/jpeg', 0.85);
      },
    };
  }

  async function reloadCustomPacks() {
    packs = packs.filter((p) => !p.custom);
    try { packs.push(...(await MyCards.asPacks())); } catch (e) { console.warn(e); }
  }

  return { render, renderPack, renderCard };
})();

// ============================================================
// Boot
// ============================================================
async function boot() {
  // Stop iOS pinch-zoom and long-press menus inside the game.
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input, textarea')) e.preventDefault(); });
  mascot.init();
  try {
    await loadPacks();
  } catch (e) {
    console.error(e);
    app.replaceChildren(h('div.panel.load-error', {}, '😿 Could not load the card packs.'));
    return;
  }
  if (!activePlayers().length) { session.mode = 'one'; session.ids = ['p1']; }
  session.ids = session.ids.filter((id) => players.some((p) => p.id === id));
  if (!session.ids.length) session.ids = ['p1'];
  show('menu');
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Service worker not registered', e));
  }
}
boot();
