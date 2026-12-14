// Neon Lagoon — a twilight fishing game. Cast into three spots, read the
// nibbles, hook on the bite, then reel against a fish that runs left and
// right while you mind the line tension. Sell the day's catch, upgrade gear.
import { SPOTS, SPECIES, GEAR, QUESTS, RARITY_COLORS, speciesForSpot, rollWeight, fishValue } from './fish-catalog.js';
import { LagoonAudio } from './lagoon-audio.js';
import {
  W, H, SURFACE_Y, panel, text, bigText, drawBackdrop, drawDockAndAngler,
  drawRod, rodTip, drawFishShape, drawBobber,
} from './lagoon-render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = new LagoonAudio();
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = Number(params.get('seed') || 7) >>> 0;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

const g = {
  phase: 'title', t: 0, day: 0.12, castsLeft: 14, spot: 1,
  coins: 40, earned: 0, catches: 0, rare: 0, combo: 0, bestCombo: 0,
  log: [], gear: { rod: 0, line: 0, lure: 0 }, questIdx: 0,
  charge: 0, chargeDir: 1, perfectCast: false,
  bobber: { x: 760, y: SURFACE_Y, vx: 0, vy: 0 },
  waitTimer: 0, nibbleTimer: 0, biteTimer: 0, nibbles: 0,
  hooked: null, progress: 0, tension: 0, stamina: 1, runDir: 0, runTimer: 0,
  fishX: 820, fishY: 560, leap: 0, reelSpin: 0, rodBend: 0,
  shopOpen: false, paused: false, banner: '', bannerTimer: 0,
  lastCatch: null, message: '', messageTimer: 0, shake: 0,
  particles: [], ripples: [], popups: [], buttons: [],
  stars: [], pines: [], reeds: [], motes: [], ambient: [],
  keys: {}, pointerDown: false, clickQueued: null,
};

function scatterDecor() {
  g.stars = Array.from({ length: 110 }, () => ({
    x: rand() * W, y: rand() * 300, r: 0.8 + rand() * 1.7, tw: 0.6 + rand() * 2, ph: rand() * 9,
  }));
  g.pines = Array.from({ length: 26 }, (_, i) => ({ x: i * 52 + rand() * 26, h: 52 + rand() * 86 }));
  g.reeds = [
    ...Array.from({ length: 9 }, (_, i) => ({ x: 368 + i * 17 + rand() * 8, h: 74 + rand() * 66, ph: rand() * 9, c: '#0e9f7a' })),
    ...Array.from({ length: 7 }, (_, i) => ({ x: 1160 + i * 18 + rand() * 8, h: 66 + rand() * 74, ph: rand() * 9, c: '#128a6e' })),
  ];
  g.motes = Array.from({ length: 42 }, () => ({
    x: 380 + rand() * 880, y: SURFACE_Y + 30 + rand() * 230, r: 1.4 + rand() * 2.6,
    ph: rand() * 9, c: ['#38e8ff', '#ff4fd8', '#ffd23d', '#2fe6a7'][Math.floor(rand() * 4)],
  }));
  g.ambient = Array.from({ length: 7 }, (_, i) => ({
    species: SPECIES[Math.floor(rand() * SPECIES.length)],
    x: 460 + rand() * 760, y: 500 + rand() * 170, dir: rand() > 0.5 ? 1 : -1,
    speed: 22 + rand() * 38, size: 20 + rand() * 22, ph: rand() * 9, lane: i,
  }));
}
scatterDecor();

function say(msg) {
  g.message = msg;
  g.messageTimer = 3.2;
  statusEl.textContent = msg;
}
function banner(msg) {
  g.banner = msg;
  g.bannerTimer = 2.2;
}
function popup(x, y, str, color = '#ffd23d', size = 30) {
  g.popups.push({ x, y, str, color, size, life: 1.6 });
}
function splash(x, y, n = 26, color = '#bffcff', power = 1) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.7;
    const sp = (90 + rand() * 240) * power;
    g.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.55 + rand() * 0.6, r: 1.6 + rand() * 3.4, color, grav: 620,
    });
  }
  g.ripples.push({ x, y: SURFACE_Y + 4, r: 8, life: 1.1, color });
}
function sparkle(x, y, n = 22, color = '#ffd23d') {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const sp = 40 + rand() * 170;
    g.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50,
      life: 0.6 + rand() * 0.7, r: 1.8 + rand() * 3, color, grav: 130,
    });
  }
}

function currentSpot() { return SPOTS[g.spot]; }
function gearCost(item) {
  const lvl = g.gear[item.id];
  return lvl >= item.max ? null : Math.round(item.base * Math.pow(1.75, lvl));
}

function startDay() {
  g.phase = 'aim';
  g.day = 0.1;
  g.castsLeft = 14;
  g.coins = 40;
  g.earned = 0;
  g.catches = 0;
  g.rare = 0;
  g.combo = 0;
  g.bestCombo = 0;
  g.log = [];
  g.gear = { rod: 0, line: 0, lure: 0 };
  g.questIdx = 0;
  g.shopOpen = false;
  g.hooked = null;
  say('Pick a spot with 1-3, hold SPACE or mouse to charge your cast.');
}

function beginCharge() {
  if (g.phase !== 'aim' || g.shopOpen) return;
  g.phase = 'charge';
  g.charge = 0;
  g.chargeDir = 1;
}
function releaseCast() {
  if (g.phase !== 'charge') return;
  const tip = rodTip(g, g.t);
  g.perfectCast = g.charge >= 0.6 && g.charge <= 0.84;
  const targetX = 590 + g.charge * 420;
  g.bobber = { x: tip.x, y: tip.y, vx: (targetX - tip.x) / 0.78, vy: -330 - g.charge * 130 };
  g.phase = 'cast';
  g.castsLeft--;
  audio.cast();
  if (g.perfectCast) popup(targetX, 300, 'PERFECT CAST ZONE!', '#7dffea', 26);
}
function landBobber() {
  g.bobber.y = SURFACE_Y;
  g.phase = 'wait';
  const [lo, hi] = currentSpot().biteWait;
  g.waitTimer = lerp(lo, hi, rand()) * (g.perfectCast ? 0.72 : 1);
  g.nibbleTimer = 0.55;
  g.nibbles = 0;
  splash(g.bobber.x, SURFACE_Y, 20);
  audio.splash();
  say(`Cast into ${currentSpot().name}. Watch the bobber...`);
}
function startBite() {
  g.phase = 'bite';
  g.biteTimer = 0.9;
  splash(g.bobber.x, SURFACE_Y, 16, '#ffd23d');
  audio.bite();
  banner('BITE! HOOK IT!');
}
function hookFish() {
  const lureBoost = g.gear.lure + (g.perfectCast ? 1 : 0);
  const species = speciesForSpot(currentSpot().id, lureBoost, rand);
  const kg = rollWeight(species, rand);
  g.hooked = { species, kg };
  g.phase = 'reel';
  g.progress = 0.16;
  g.tension = 34;
  g.stamina = 1;
  g.runDir = rand() > 0.5 ? 1 : -1;
  g.runTimer = 1.1;
  g.fishX = clamp(g.bobber.x, 560, 1040);
  g.fishY = 545 + rand() * 70;
  g.leap = 0;
  g.shake = 7;
  splash(g.fishX, SURFACE_Y, 34, species.glow, 1.25);
  audio.hook();
  banner(`${species.rarity} ON THE LINE!`);
  say(`A ${species.name} (${kg.toFixed(1)} kg)! Hold to reel, counter its runs with A / D.`);
}
function missBite(reason) {
  g.combo = 0;
  g.phase = 'aim';
  g.hooked = null;
  g.rodBend = 0;
  say(reason);
  checkDayEnd();
}
function landCatch() {
  const { species, kg } = g.hooked;
  const perfect = g.tension < 72 && g.stamina <= 0.05;
  const value = fishValue(species, kg, perfect);
  g.coins += value;
  g.earned += value;
  g.catches++;
  if (species.rarity !== 'COMMON') g.rare++;
  g.combo++;
  g.bestCombo = Math.max(g.bestCombo, g.combo);
  const entry = { species, kg, value, spot: currentSpot().name };
  g.log.unshift(entry);
  g.lastCatch = { ...entry, perfect };
  g.phase = 'caught';
  g.rodBend = 0.25;
  sparkle(430, 330, 34, species.glow);
  splash(430, SURFACE_Y, 30, species.glow, 1.2);
  popup(430, 210, `+${value} COINS`, '#ffd23d', 40);
  if (g.combo >= 2) popup(430, 258, `COMBO x${g.combo}`, '#ff4fd8', 28);
  audio.catchFanfare(species.rarity !== 'COMMON');
  checkQuest();
  say(`Caught a ${species.name}! Press SPACE to cast again, B for the shop.`);
}
function snapLine() {
  g.combo = 0;
  g.phase = 'aim';
  g.hooked = null;
  g.rodBend = 0;
  g.shake = 10;
  audio.snap();
  banner('LINE SNAPPED!');
  say('Too much tension — the fish took your lure. Ease off while it runs.');
  checkDayEnd();
}
function checkQuest() {
  const q = QUESTS[g.questIdx];
  if (!q) return;
  const value = q.metric === 'catches' ? g.catches : q.metric === 'earned' ? g.earned : g.rare;
  if (value >= q.goal) {
    g.coins += q.reward;
    popup(640, 150, `QUEST DONE +${q.reward}`, '#7dffea', 32);
    audio.questDone();
    g.questIdx++;
  }
}
function checkDayEnd() {
  g.day = clamp(0.1 + (14 - g.castsLeft) / 14 * 0.9, 0.1, 1);
  if (g.castsLeft <= 0 && g.phase === 'aim') {
    g.phase = 'over';
    say(`Night falls. The day was worth ${g.earned} coins from ${g.catches} fish.`);
  }
}
function buyGear(item) {
  const cost = gearCost(item);
  if (cost === null) { audio.denied(); return; }
  if (g.coins < cost) {
    audio.denied();
    say(`Not enough coins for ${item.name} (${cost}). Catch more fish!`);
    return;
  }
  g.coins -= cost;
  g.gear[item.id]++;
  audio.buy();
  popup(640, 190, `${item.name} LV ${g.gear[item.id]}`, '#7dffea', 34);
  say(`${item.name} upgraded to level ${g.gear[item.id]}.`);
}

function update(dt) {
  g.t += dt;
  if (g.bannerTimer > 0) g.bannerTimer -= dt;
  if (g.messageTimer > 0) g.messageTimer -= dt;
  g.shake = Math.max(0, g.shake - dt * 26);
  for (const p of g.particles) {
    p.life -= dt;
    p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  g.particles = g.particles.filter((p) => p.life > 0);
  for (const r of g.ripples) { r.r += dt * 95; r.life -= dt; }
  g.ripples = g.ripples.filter((r) => r.life > 0);
  for (const p of g.popups) { p.life -= dt; p.y -= dt * 42; }
  g.popups = g.popups.filter((p) => p.life > 0);
  for (const f of g.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1230) f.dir = -1;
    if (f.x < 410) f.dir = 1;
    if (g.phase === 'wait' || g.phase === 'bite') {
      const dx = g.bobber.x - f.x;
      if (Math.abs(dx) < 300) f.x += Math.sign(dx) * dt * 26;
    }
  }
  if (g.paused || g.shopOpen) return;

  if (g.phase === 'charge') {
    g.charge += g.chargeDir * dt * 0.85;
    if (g.charge >= 1) { g.charge = 1; g.chargeDir = -1; }
    if (g.charge <= 0) { g.charge = 0; g.chargeDir = 1; }
    g.rodBend = lerp(g.rodBend, g.charge * 0.35, dt * 8);
  } else if (g.phase === 'cast') {
    g.bobber.vy += 780 * dt;
    g.bobber.x += g.bobber.vx * dt;
    g.bobber.y += g.bobber.vy * dt;
    g.rodBend = lerp(g.rodBend, 0.05, dt * 6);
    if (g.bobber.y >= SURFACE_Y && g.bobber.vy > 0) landBobber();
  } else if (g.phase === 'wait') {
    g.waitTimer -= dt;
    g.nibbleTimer -= dt;
    g.rodBend = lerp(g.rodBend, 0.08, dt * 5);
    if (g.nibbleTimer <= 0 && g.waitTimer > 0.25) {
      g.nibbles++;
      g.nibbleTimer = 0.5 + rand() * 0.7;
      g.ripples.push({ x: g.bobber.x, y: SURFACE_Y + 4, r: 6, life: 0.9, color: '#ffd23d' });
      audio.nibble();
      if (g.nibbles === 2) say('Nibbles... wait for the real bite, then hook fast!');
    }
    if (g.waitTimer <= 0) startBite();
  } else if (g.phase === 'bite') {
    g.biteTimer -= dt;
    g.rodBend = 0.32 + Math.sin(g.t * 30) * 0.05;
    if (g.biteTimer <= 0) missBite('Too slow — it spat the hook. Cast again!');
  } else if (g.phase === 'reel') {
    updateReel(dt);
  } else {
    g.rodBend = lerp(g.rodBend, g.phase === 'caught' ? 0.22 : 0.04, dt * 4);
  }
  g.day = clamp(0.1 + (14 - g.castsLeft) / 14 * 0.9, 0.1, 1);
}

function updateReel(dt) {
  const { species, kg } = g.hooked;
  const fight = species.fight * currentSpot().power * (0.75 + kg / 14);
  const reeling = g.pointerDown || g.keys[' '];
  const counter = (g.keys.a ? -1 : 0) + (g.keys.d ? 1 : 0);
  g.runTimer -= dt;
  if (g.runTimer <= 0) {
    g.runDir = rand() > 0.5 ? 1 : -1;
    g.runTimer = 0.9 + rand() * 1.1;
    if (rand() < 0.3 && g.leap <= 0) {
      g.leap = 0.85;
      splash(g.fishX, SURFACE_Y, 30, species.glow, 1.3);
      audio.splash(true);
    }
  }
  const countering = counter === -g.runDir;
  const wrongWay = counter === g.runDir && counter !== 0;
  if (reeling) {
    const rodPower = 0.085 + g.gear.rod * 0.02;
    g.progress += dt * rodPower * (countering ? 1.35 : 1) * (1.15 - g.stamina * 0.45);
    g.tension += dt * (34 * fight - g.gear.rod * 2.5);
    g.reelSpin += dt * 17;
    if (Math.floor(g.t * 14) !== Math.floor((g.t - dt) * 14)) audio.reelClick();
  } else {
    g.tension -= dt * 34;
    g.progress -= dt * 0.012 * fight;
  }
  if (countering) g.tension -= dt * 22;
  if (wrongWay) g.tension += dt * 24;
  const sweetLo = 38;
  const sweetHi = 74 + g.gear.line * 5;
  if (g.tension >= sweetLo && g.tension <= sweetHi) {
    g.stamina = Math.max(0, g.stamina - dt * (0.16 + g.gear.rod * 0.025) / fight);
  }
  g.tension = clamp(g.tension, 0, 112);
  g.progress = clamp(g.progress, 0, 1.02);
  const targetX = lerp(1010, 430, g.progress) + g.runDir * 46;
  g.fishX = lerp(g.fishX, targetX, dt * 2.6);
  if (g.leap > 0) {
    g.leap -= dt;
    const p = 1 - Math.max(0, g.leap) / 0.85;
    g.fishY = SURFACE_Y - Math.sin(p * Math.PI) * 150;
  } else {
    g.fishY = lerp(g.fishY, 540 + Math.sin(g.t * 2.2) * 42, dt * 3);
  }
  g.rodBend = clamp(0.25 + g.tension / 130, 0.25, 1);
  if (rand() < dt * 7) splash(g.fishX, SURFACE_Y, 5, species.glow, 0.55);
  if (g.tension >= 100) { snapLine(); return; }
  if (g.progress >= 1) landCatch();
}

function drawLine(tip) {
  let end = null;
  if (g.phase === 'cast' || g.phase === 'wait' || g.phase === 'bite') end = g.bobber;
  if (g.phase === 'reel' && g.hooked) end = { x: g.fishX + 30, y: g.fishY - 6 };
  if (g.phase === 'caught' && g.lastCatch) end = { x: 478, y: 318 };
  if (!end) return;
  const sag = g.phase === 'reel' ? 6 : 58;
  ctx.save();
  ctx.strokeStyle = g.phase === 'reel' && g.tension > 82 ? '#ff3355' : 'rgba(220,250,255,0.92)';
  ctx.lineWidth = g.phase === 'reel' ? 3 : 2;
  ctx.shadowColor = ctx.strokeStyle;
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();
  ctx.restore();
}

function drawAmbientFish() {
  for (const f of g.ambient) {
    const y = f.y + Math.sin(g.t * 1.6 + f.ph) * 10;
    drawFishShape(ctx, f.x, y, f.size, f.species, f.dir, g.t * 7 + f.ph, 0.34);
  }
}

function drawHookedFish() {
  if (g.phase !== 'reel' || !g.hooked) return;
  const { species, kg } = g.hooked;
  const size = Math.min(102, 42 + kg * 5);
  ctx.save();
  if (g.leap > 0) {
    ctx.translate(g.fishX, g.fishY);
    ctx.rotate(-0.5 + (0.85 - g.leap) * 0.9);
    ctx.translate(-g.fishX, -g.fishY);
  }
  drawFishShape(ctx, g.fishX, g.fishY, size, species, g.runDir > 0 ? 1 : -1, g.t * 13, 1);
  ctx.restore();
  // Name tag over the fish.
  const label = `${species.name.toUpperCase()} · ${kg.toFixed(1)} KG`;
  ctx.save();
  ctx.font = '700 17px "Chakra Petch", sans-serif';
  const w = ctx.measureText(label).width + 30;
  const tagY = g.leap > 0 ? g.fishY + size + 18 : g.fishY - size - 58;
  panel(ctx, g.fishX - w / 2, tagY, w, 34, RARITY_COLORS[species.rarity], 0.88);
  text(ctx, label, g.fishX, tagY + 18, 17, RARITY_COLORS[species.rarity], 'center');
  ctx.restore();
}

function drawParticlesAndRipples() {
  ctx.save();
  for (const r of g.ripples) {
    ctx.globalAlpha = clamp(r.life, 0, 1) * 0.75;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of g.particles) {
    ctx.globalAlpha = clamp(p.life * 1.6, 0, 1);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTopBar() {
  panel(ctx, 16, 14, 1248, 62, '#38e8ff', 0.78);
  bigText(ctx, 'NEON LAGOON', 34, 46, 27, '#7dffea', 'left');
  text(ctx, 'TWILIGHT ANGLER', 36, 68, 12, '#9fe8ff');
  const stats = [
    ['COINS', String(g.coins), '#ffd23d'],
    ['CAUGHT', String(g.catches), '#2fe6a7'],
    ['COMBO', `x${g.combo}`, '#ff4fd8'],
    ['CASTS LEFT', String(Math.max(0, g.castsLeft)), '#38b6ff'],
    ['DAY WORTH', `${g.earned}c`, '#ffb35c'],
  ];
  stats.forEach(([label, value, color], i) => {
    const x = 330 + i * 138;
    text(ctx, label, x, 32, 13, '#9fe8ff', 'center');
    bigText(ctx, value, x, 58, 25, color, 'center');
  });
  // Day progress: sun to moon.
  const dx = 1010;
  text(ctx, 'SUNSET', dx, 32, 12, '#9fe8ff', 'center');
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(dx - 82, 48, 164, 13, 7);
  ctx.fill();
  const grad = ctx.createLinearGradient(dx - 82, 0, dx + 82, 0);
  grad.addColorStop(0, '#ffd23d');
  grad.addColorStop(0.55, '#ff5e7a');
  grad.addColorStop(1, '#9b5cff');
  ctx.fillStyle = grad;
  ctx.shadowColor = '#ff5e7a';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.roundRect(dx - 82, 48, 164 * clamp((g.day - 0.1) / 0.9, 0.04, 1), 13, 7);
  ctx.fill();
  ctx.restore();
  const q = QUESTS[g.questIdx];
  text(ctx, q ? `QUEST: ${q.text} (+${q.reward})` : 'QUEST: ALL DONE', 1252, 68, 12, '#7dffea', 'right');
}

function drawLogPanel() {
  panel(ctx, 1006, 92, 258, 286, '#ffb35c', 0.8);
  bigText(ctx, 'CATCH LOG', 1135, 118, 22, '#ffd23d', 'center');
  text(ctx, `TODAY'S HAUL · ${g.catches} FISH · ${g.earned} COINS`, 1135, 142, 12.5, '#9fe8ff', 'center');
  if (!g.log.length) {
    text(ctx, 'No fish yet.', 1135, 190, 16, '#cfefff', 'center');
    text(ctx, 'Your first catch', 1135, 216, 14, '#9fe8ff', 'center');
    text(ctx, 'will shine here.', 1135, 238, 14, '#9fe8ff', 'center');
  }
  g.log.slice(0, 5).forEach((entry, i) => {
    const y = 172 + i * 38;
    drawFishShape(ctx, 1046, y, 17, entry.species, 1, g.t * 6 + i, 1);
    text(ctx, entry.species.name.toUpperCase(), 1078, y - 8, 13.5, RARITY_COLORS[entry.species.rarity]);
    text(ctx, `${entry.kg.toFixed(1)} kg · ${entry.value} coins`, 1078, y + 10, 12.5, '#cfefff');
  });
  ctx.save();
  ctx.strokeStyle = 'rgba(255,179,92,0.55)';
  ctx.beginPath();
  ctx.moveTo(1024, 338);
  ctx.lineTo(1246, 338);
  ctx.stroke();
  ctx.restore();
  text(ctx, 'B — TACKLE SHOP', 1135, 358, 14, '#7dffea', 'center');
}

function drawSpotTabs() {
  SPOTS.forEach((spot, i) => {
    const x = 392 + i * 196;
    const active = g.spot === i;
    panel(ctx, x, 622, 184, 62, active ? spot.tint : '#2a4a73', active ? 0.92 : 0.66);
    text(ctx, `${spot.key} · ${spot.name}`, x + 92, 642, 15, active ? spot.tint : '#9fc6e8', 'center');
    text(ctx, `DEPTH ${spot.depth}`, x + 92, 664, 12.5, '#cfefff', 'center');
    g.buttons.push({ x, y: 622, w: 184, h: 62, action: () => pickSpot(i) });
  });
}

function pickSpot(i) {
  if (g.phase !== 'aim' && g.phase !== 'title') {
    say('Finish this cast before moving spots.');
    return;
  }
  g.spot = i;
  audio.nibble();
  say(`${SPOTS[i].name}: ${SPOTS[i].blurb}`);
}

function drawMeter(x, y, w, label, value, zones, markerColor = '#ffffff') {
  text(ctx, label, x, y - 16, 14, '#cfefff');
  ctx.save();
  ctx.fillStyle = 'rgba(4,16,38,0.85)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 20, 10);
  ctx.fill();
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.roundRect(x + w * from, y + 3, w * (to - from), 14, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const mx = x + w * clamp(value, 0, 1);
  ctx.fillStyle = markerColor;
  ctx.shadowColor = markerColor;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.roundRect(mx - 4, y - 5, 8, 30, 4);
  ctx.fill();
  ctx.restore();
}

function drawBottomHud() {
  drawSpotTabs();
  panel(ctx, 16, 622, 360, 62, '#ff4fd8', 0.72);
  const hints = {
    title: 'ENTER / CLICK — START THE DAY',
    aim: 'HOLD SPACE / MOUSE — CHARGE CAST',
    charge: 'RELEASE IN THE GLOW ZONE!',
    cast: '...',
    wait: 'WAIT FOR THE BITE...',
    bite: 'SPACE / CLICK — HOOK NOW!',
    reel: 'HOLD = REEL · A/D COUNTER THE RUN',
    caught: 'SPACE — CAST AGAIN · B — SHOP',
    over: 'R / ENTER — NEW DAY',
  };
  text(ctx, hints[g.phase] || '', 196, 644, 15.5, '#ffd7f4', 'center');
  text(ctx, 'M MUTE · P PAUSE · B SHOP', 196, 666, 12.5, '#9fe8ff', 'center');

  if (g.phase === 'charge') {
    drawMeter(430, 566, 420, 'CAST POWER — RELEASE IN THE GLOW', g.charge,
      [[0, 0.6, '#2b7fff'], [0.6, 0.84, '#2fe6a7'], [0.84, 1, '#ff3355']], '#ffd23d');
  }
  if (g.phase === 'reel' && g.hooked) {
    const sweetHi = (74 + g.gear.line * 5) / 100;
    drawMeter(390, 540, 500, `LINE TENSION ${Math.round(g.tension)}% — KEEP IT IN THE GREEN`,
      g.tension / 100, [[0, 0.38, '#2b7fff'], [0.38, sweetHi, '#2fe6a7'], [sweetHi, 1, '#ff3355']],
      g.tension > 82 ? '#ff3355' : '#ffffff');
    drawMeter(390, 592, 500, 'REEL PROGRESS', g.progress, [[0, 1, '#ffb35c']], '#ffd23d');
    const arrow = g.runDir > 0 ? 'FISH RUNS RIGHT → HOLD A' : '← FISH RUNS LEFT · HOLD D';
    bigText(ctx, arrow, 640, 500, 24, '#ff8ac2', 'center');
  }
  if (g.phase === 'wait') {
    bigText(ctx, g.nibbles ? 'NIBBLE... NIBBLE...' : 'WATCH THE BOBBER', 700, 500, 24, '#9fe8ff', 'center');
  }
  if (g.phase === 'bite') {
    const scale = 1 + Math.sin(g.t * 22) * 0.08;
    ctx.save();
    ctx.translate(700, 330);
    ctx.scale(scale, scale);
    bigText(ctx, '!', 0, 0, 92, '#ffd23d', 'center');
    ctx.restore();
  }
}

function drawBannerAndPopups() {
  if (g.bannerTimer > 0 && g.banner) {
    ctx.save();
    ctx.globalAlpha = clamp(g.bannerTimer, 0, 1);
    bigText(ctx, g.banner, 640, 152, 40, '#ffd23d', 'center');
    ctx.restore();
  }
  for (const p of g.popups) {
    ctx.save();
    ctx.globalAlpha = clamp(p.life, 0, 1);
    bigText(ctx, p.str, p.x, p.y, p.size, p.color, 'center');
    ctx.restore();
  }
  if (g.messageTimer > 0 && g.message && g.phase !== 'title') {
    panel(ctx, 330, 86, 620, 36, '#38e8ff', 0.66);
    text(ctx, g.message, 640, 104, 15, '#eaf9ff', 'center');
  }
}

function drawTitle() {
  ctx.save();
  ctx.fillStyle = 'rgba(3,8,26,0.42)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  bigText(ctx, 'NEON LAGOON', 640, 168, 86, '#7dffea', 'center');
  bigText(ctx, 'TWILIGHT ANGLER', 640, 238, 40, '#ff4fd8', 'center');
  panel(ctx, 340, 282, 600, 218, '#38e8ff', 0.86);
  const lines = [
    'One twilight, 14 casts, three glowing spots.',
    'HOLD to charge · release in the glow zone to cast.',
    'Wait through the nibbles — hook on the BITE!',
    'HOLD to reel, counter each run with A / D,',
    'and keep line tension in the green or it snaps.',
    'Sell your haul, upgrade rod, line and lure.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 316 + i * 30, 18, '#eaf9ff', 'center'));
  const pulse = 1 + Math.sin(g.t * 4) * 0.04;
  ctx.save();
  ctx.translate(640, 556);
  ctx.scale(pulse, pulse);
  panel(ctx, -170, -32, 340, 64, '#ffd23d', 0.95);
  bigText(ctx, 'CAST OFF', 0, 2, 34, '#ffd23d', 'center');
  ctx.restore();
  g.buttons.push({ x: 470, y: 524, w: 340, h: 64, action: () => { audio.wake(); startDay(); } });
}

function drawCaughtCard() {
  if (!g.lastCatch) return;
  const { species, kg, value, perfect } = g.lastCatch;
  const size = Math.min(108, 58 + kg * 4);
  drawFishShape(ctx, 430, 322, size, species, 1, g.t * 10, 1);
  panel(ctx, 540, 218, 400, 216, RARITY_COLORS[species.rarity], 0.9);
  text(ctx, perfect ? 'PERFECT CATCH!' : 'CAUGHT!', 740, 248, 17, '#ffd23d', 'center');
  bigText(ctx, species.name.toUpperCase(), 740, 288, species.name.length > 15 ? 27 : 34,
    RARITY_COLORS[species.rarity], 'center');
  text(ctx, `${species.rarity} · ${kg.toFixed(1)} KG · ${g.lastCatch.spot}`, 740, 326, 16, '#cfefff', 'center');
  bigText(ctx, `+${value} COINS`, 740, 368, 38, '#ffd23d', 'center');
  text(ctx, `HAUL: ${g.catches} FISH · DAY WORTH ${g.earned} COINS`, 740, 406, 15, '#7dffea', 'center');
}

function drawShop() {
  ctx.save();
  ctx.fillStyle = 'rgba(3,8,26,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  panel(ctx, 290, 120, 700, 470, '#ffd23d', 0.94);
  bigText(ctx, 'TACKLE SHOP', 640, 162, 42, '#ffd23d', 'center');
  text(ctx, `YOU HAVE ${g.coins} COINS · DAY WORTH ${g.earned} COINS FROM ${g.catches} FISH`,
    640, 198, 16, '#9fe8ff', 'center');
  GEAR.forEach((item, i) => {
    const y = 232 + i * 104;
    const lvl = g.gear[item.id];
    const cost = gearCost(item);
    panel(ctx, 330, y, 620, 88, '#38e8ff', 0.8);
    bigText(ctx, item.icon, 392, y + 44, 24, '#7dffea', 'center');
    text(ctx, item.name, 452, y + 28, 20, '#ffffff');
    text(ctx, item.blurb, 452, y + 56, 14.5, '#cfefff');
    for (let p = 0; p < item.max; p++) {
      ctx.save();
      ctx.fillStyle = p < lvl ? '#2fe6a7' : 'rgba(255,255,255,0.18)';
      ctx.shadowColor = '#2fe6a7';
      ctx.shadowBlur = p < lvl ? 10 : 0;
      ctx.beginPath();
      ctx.roundRect(452 + p * 34, y + 68, 26, 9, 4);
      ctx.fill();
      ctx.restore();
    }
    const afford = cost !== null && g.coins >= cost;
    panel(ctx, 796, y + 16, 128, 56, cost === null ? '#5a6b8a' : afford ? '#2fe6a7' : '#ff3355', 0.92);
    text(ctx, cost === null ? 'MAX LV' : `BUY ${cost}c`, 860, y + 44, 18,
      cost === null ? '#9fc6e8' : afford ? '#2fe6a7' : '#ff8aa5', 'center');
    g.buttons.push({ x: 796, y: y + 16, w: 128, h: 56, action: () => buyGear(item) });
  });
  text(ctx, 'CLICK BUY · B OR ESC TO CLOSE · UPGRADES LAST ALL DAY', 640, 562, 15, '#9fe8ff', 'center');
}

function drawOver() {
  ctx.save();
  ctx.fillStyle = 'rgba(3,8,26,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  bigText(ctx, 'NIGHT ON THE LAGOON', 640, 170, 52, '#9b5cff', 'center');
  panel(ctx, 390, 224, 500, 260, '#ffb35c', 0.92);
  text(ctx, 'THE DAY WAS WORTH', 640, 262, 17, '#9fe8ff', 'center');
  bigText(ctx, `${g.earned} COINS`, 640, 312, 56, '#ffd23d', 'center');
  text(ctx, `${g.catches} FISH CAUGHT · BEST COMBO x${g.bestCombo}`, 640, 362, 18, '#eaf9ff', 'center');
  const best = g.log.slice().sort((a, b) => b.value - a.value)[0];
  if (best) {
    drawFishShape(ctx, 640, 414, 34, best.species, 1, g.t * 8, 1);
    text(ctx, `BEST: ${best.species.name.toUpperCase()} ${best.kg.toFixed(1)} KG · ${best.value} COINS`,
      640, 456, 15, RARITY_COLORS[best.species.rarity], 'center');
  }
  bigText(ctx, 'PRESS R FOR A NEW DAY', 640, 548, 28, '#7dffea', 'center');
}

function draw() {
  g.buttons = [];
  ctx.save();
  if (g.shake > 0) ctx.translate((rand() - 0.5) * g.shake, (rand() - 0.5) * g.shake);
  drawBackdrop(ctx, g, g.t);
  drawAmbientFish();
  drawDockAndAngler(ctx, g, g.t);
  const tip = drawRod(ctx, g, g.t);
  drawLine(tip);
  if (g.phase === 'cast' || g.phase === 'wait' || g.phase === 'bite') {
    drawBobber(ctx, g.bobber.x, g.bobber.y, g.t, g.phase === 'bite');
  }
  drawHookedFish();
  drawParticlesAndRipples();
  ctx.restore();
  drawTopBar();
  drawLogPanel();
  drawBottomHud();
  drawBannerAndPopups();
  if (g.phase === 'caught') drawCaughtCard();
  if (g.phase === 'title') drawTitle();
  if (g.phase === 'over') drawOver();
  if (g.shopOpen) drawShop();
  if (g.paused) {
    ctx.save();
    ctx.fillStyle = 'rgba(3,8,26,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    bigText(ctx, 'PAUSED', 640, 340, 56, '#ffffff', 'center');
    text(ctx, 'P TO RESUME', 640, 392, 18, '#9fe8ff', 'center');
  }
}

function pressAction() {
  audio.wake();
  if (g.shopOpen) return;
  if (g.phase === 'title') { startDay(); return; }
  if (g.phase === 'over') { startDay(); return; }
  if (g.phase === 'aim') beginCharge();
  else if (g.phase === 'wait') {
    if (rand() < 0.45) missBite('You yanked at a nibble and scared it off. Wait for the BITE!');
    else say('Just a nibble... hold your nerve.');
  } else if (g.phase === 'bite') hookFish();
  else if (g.phase === 'caught') {
    g.phase = 'aim';
    g.hooked = null;
    checkDayEnd();
    if (g.phase === 'aim') say('Cast again — or press B to spend those coins.');
  }
}
function releaseAction() {
  if (g.phase === 'charge') releaseCast();
}

function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) / rect.width * W,
    y: (evt.clientY - rect.top) / rect.height * H,
  };
}
canvas.addEventListener('pointerdown', (evt) => {
  const p = canvasPos(evt);
  const hit = [...g.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  g.pointerDown = true;
  audio.wake();
  if (hit) { hit.action(); return; }
  pressAction();
});
window.addEventListener('pointerup', () => {
  g.pointerDown = false;
  releaseAction();
});
window.addEventListener('keydown', (evt) => {
  const key = evt.key.toLowerCase();
  if (key === ' ') evt.preventDefault();
  if (evt.repeat) return;
  g.keys[key] = true;
  audio.wake();
  if (key === 'm') { say(audio.toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
  if (key === 'p') { g.paused = !g.paused; return; }
  if (key === 'b') {
    if (g.phase === 'aim' || g.phase === 'caught' || g.phase === 'title') g.shopOpen = !g.shopOpen;
    return;
  }
  if (key === 'escape') { g.shopOpen = false; return; }
  if (key === 'r' && (g.phase === 'over' || g.phase === 'aim')) { startDay(); return; }
  if (['1', '2', '3'].includes(key)) { pickSpot(Number(key) - 1); return; }
  if (key === ' ' || key === 'enter') pressAction();
});
window.addEventListener('keyup', (evt) => {
  const key = evt.key.toLowerCase();
  g.keys[key] = false;
  if (key === ' ') releaseAction();
});

function stageShot(name) {
  // Real game states, staged deterministically for the entry screenshots.
  startDay();
  g.coins = 486;
  g.earned = 612;
  g.catches = 7;
  g.combo = 3;
  g.bestCombo = 4;
  g.castsLeft = 6;
  g.day = 0.62;
  g.spot = 2;
  g.questIdx = 2;
  g.gear = { rod: 2, line: 2, lure: 1 };
  const byId = (id) => SPECIES.find((s) => s.id === id);
  g.log = [
    { species: byId('magma'), kg: 7.4, value: 318, spot: 'DEEP GLOW' },
    { species: byId('velvet'), kg: 3.9, value: 171, spot: 'MOON CHANNEL' },
    { species: byId('copper'), kg: 3.1, value: 104, spot: 'MOON CHANNEL' },
    { species: byId('lantern'), kg: 1.6, value: 68, spot: 'REED SHALLOWS' },
    { species: byId('moon'), kg: 2.2, value: 57, spot: 'MOON CHANNEL' },
  ];
  if (name === 'cover' || name === 'reel') {
    g.hooked = { species: byId('aurora'), kg: 13.8 };
    g.phase = 'reel';
    g.progress = name === 'cover' ? 0.58 : 0.34;
    g.tension = name === 'cover' ? 66 : 78;
    g.stamina = 0.42;
    g.runDir = 1;
    g.fishX = name === 'cover' ? 800 : 860;
    g.leap = name === 'cover' ? 0.45 : 0;
    g.fishY = name === 'cover' ? SURFACE_Y - 148 : 552;
    g.rodBend = 0.82;
    banner('LEGENDARY ON THE LINE!');
    splash(g.fishX, SURFACE_Y, 46, '#7dffea', 1.5);
    sparkle(g.fishX, g.fishY, 26, '#ff4fd8');
    say('Hold to reel, counter its runs with A / D.');
  } else if (name === 'shop') {
    g.phase = 'aim';
    g.shopOpen = true;
    say('Spend the haul on better tackle.');
  } else if (name === 'caught') {
    g.phase = 'caught';
    g.lastCatch = { species: byId('aurora'), kg: 12.6, value: 780, spot: 'DEEP GLOW', perfect: true };
    g.catches = 8;
    g.earned = 1392;
    g.coins = 1266;
    g.log.unshift({ species: byId('aurora'), kg: 12.6, value: 780, spot: 'DEEP GLOW' });
    sparkle(430, 322, 40, '#7dffea');
    popup(430, 200, '+780 COINS', '#ffd23d', 42);
    say('Caught an Aurora Leviathan! Press SPACE to cast again, B for the shop.');
  }
  g.t = 12.5;
  for (let i = 0; i < 26; i++) update(1 / 60);
  if (name === 'cover') { g.leap = 0.45; g.fishY = SURFACE_Y - 148; g.fishX = 800; }
}

if (SHOT) stageShot(SHOT);

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!SHOT) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__neonLagoon = g;
