// All painting for Neon Lagoon: twilight sky, layered water, the dock and
// angler, species-shaped fish, and the neon HUD panels.
export const W = 1280;
export const H = 720;
export const SURFACE_Y = 438;

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

export function panel(ctx, x, y, w, h, accent = '#38e8ff', alpha = 0.82) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#071426';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.globalAlpha = Math.min(1, alpha + 0.1);
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, color = '#eaf9ff', align = 'left', font = 'Chakra Petch') {
  ctx.save();
  ctx.font = `700 ${size}px "${font}", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function bigText(ctx, str, x, y, size, color = '#ffffff', align = 'center') {
  ctx.save();
  ctx.font = `${size}px Bungee, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function drawBackdrop(ctx, g, t) {
  const day = g.day;
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  sky.addColorStop(0, mix('#1b2a6b', '#050818', day));
  sky.addColorStop(0.45, mix('#5b2a86', '#141038', day));
  sky.addColorStop(0.78, mix('#ff5e7a', '#3a1450', day));
  sky.addColorStop(1, mix('#ffb35c', '#6b2150', day));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, SURFACE_Y);

  // Stars fade in as the day ends.
  ctx.save();
  for (const s of g.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * s.tw + s.ph));
    ctx.globalAlpha = (0.25 + day * 0.75) * tw;
    ctx.fillStyle = '#dff6ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Sun sinks, moon rises.
  const sunX = 930 - day * 260;
  const sunY = 150 + day * 285;
  const sun = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  sun.addColorStop(0, 'rgba(255,214,120,0.95)');
  sun.addColorStop(0.35, 'rgba(255,140,90,0.55)');
  sun.addColorStop(1, 'rgba(255,110,140,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(sunX - 170, sunY - 170, 340, 340);
  ctx.save();
  ctx.fillStyle = '#ffd98a';
  ctx.shadowColor = '#ff9a5c';
  ctx.shadowBlur = 42;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const moonX = 1120;
  const moonY = 330 - day * 215;
  ctx.save();
  ctx.globalAlpha = 0.25 + day * 0.75;
  ctx.fillStyle = '#eaf9ff';
  ctx.shadowColor = '#9fe8ff';
  ctx.shadowBlur = 30;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = mix('#5b2a86', '#0a1030', day);
  ctx.beginPath();
  ctx.arc(moonX - 14, moonY - 8, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Far ridge and pine silhouettes.
  ctx.fillStyle = mix('#2a1c5e', '#0b0a2e', day);
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  const ridge = [0, 330, 150, 268, 320, 322, 470, 238, 640, 316, 800, 252, 960, 330, 1120, 272, 1280, 336];
  for (let i = 0; i < ridge.length; i += 2) ctx.lineTo(ridge[i], ridge[i + 1]);
  ctx.lineTo(W, SURFACE_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix('#170f3d', '#05041c', day);
  for (const pine of g.pines) drawPine(ctx, pine.x, SURFACE_Y + 4, pine.h);
  ctx.fillRect(0, SURFACE_Y - 16, W, 18);

  drawWater(ctx, g, t);
  drawReeds(ctx, g, t);
}

function drawPine(ctx, x, baseY, h) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x - h * 0.22, baseY - h * 0.45);
  ctx.lineTo(x - h * 0.1, baseY - h * 0.45);
  ctx.lineTo(x - h * 0.3, baseY);
  ctx.lineTo(x + h * 0.3, baseY);
  ctx.lineTo(x + h * 0.1, baseY - h * 0.45);
  ctx.lineTo(x + h * 0.22, baseY - h * 0.45);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, g, t) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, mix('#146b8a', '#0a2a5e', g.day));
  grad.addColorStop(0.35, mix('#0b4a73', '#071c46', g.day));
  grad.addColorStop(1, '#03102e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  // Sun glitter path.
  const sunX = 930 - g.day * 260;
  ctx.save();
  for (let i = 0; i < 46; i++) {
    const y = SURFACE_Y + 8 + i * 6.2;
    const spread = 26 + i * 4.4;
    const wob = Math.sin(t * 2.1 + i * 1.7) * 16;
    ctx.globalAlpha = Math.max(0, 0.5 - i * 0.01) * (1 - g.day * 0.55);
    ctx.fillStyle = i % 3 ? '#ffb35c' : '#ff7ab0';
    ctx.fillRect(sunX - spread / 2 + wob, y, spread, 2.4);
  }
  ctx.restore();

  // Rolling neon wave lines.
  for (let row = 0; row < 7; row++) {
    const y = SURFACE_Y + 14 + row * 38;
    ctx.save();
    ctx.strokeStyle = row % 2 ? 'rgba(56,232,255,0.35)' : 'rgba(255,79,216,0.28)';
    ctx.lineWidth = 2;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 7;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin(x * 0.014 + t * (1.1 + row * 0.16) + row * 2) * 4.5;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Underwater god rays and drifting motes.
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#7dffea';
  for (let i = 0; i < 5; i++) {
    const x = 520 + i * 170 + Math.sin(t * 0.4 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 54, SURFACE_Y);
    ctx.lineTo(x + 130, H);
    ctx.lineTo(x - 30, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  for (const m of g.motes) {
    const y = m.y + Math.sin(t * 0.7 + m.ph) * 9;
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t + m.ph));
    ctx.fillStyle = m.c;
    ctx.shadowColor = m.c;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(m.x, y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Surface highlight.
  ctx.save();
  ctx.strokeStyle = 'rgba(190,250,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = '#38e8ff';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = SURFACE_Y + Math.sin(x * 0.02 + t * 2.2) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawReeds(ctx, g, t) {
  ctx.save();
  for (const r of g.reeds) {
    const sway = Math.sin(t * 1.3 + r.ph) * 7;
    ctx.strokeStyle = r.c;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r.x, SURFACE_Y + 66);
    ctx.quadraticCurveTo(r.x + sway * 0.4, SURFACE_Y - r.h * 0.5, r.x + sway, SURFACE_Y - r.h);
    ctx.stroke();
    ctx.fillStyle = '#ffb35c';
    ctx.shadowColor = '#ffb35c';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(r.x + sway, SURFACE_Y - r.h - 6, 3.6, 9, sway * 0.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

export function drawDockAndAngler(ctx, g, t) {
  // Dock planks.
  ctx.save();
  ctx.fillStyle = '#2a1836';
  ctx.fillRect(0, 512, 360, 20);
  ctx.fillStyle = '#3d2350';
  for (let x = 6; x < 356; x += 44) ctx.fillRect(x, 508, 38, 12);
  ctx.fillStyle = '#1c1028';
  ctx.fillRect(38, 528, 18, 150);
  ctx.fillRect(292, 528, 18, 150);
  ctx.strokeStyle = 'rgba(255,179,92,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 509);
  ctx.lineTo(360, 509);
  ctx.stroke();
  // Lantern post.
  ctx.fillStyle = '#1c1028';
  ctx.fillRect(58, 392, 8, 118);
  ctx.fillRect(58, 392, 44, 7);
  const flick = 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05;
  const lamp = ctx.createRadialGradient(96, 420, 2, 96, 420, 92);
  lamp.addColorStop(0, `rgba(255,205,110,${0.75 * flick})`);
  lamp.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 324, 196, 196);
  ctx.fillStyle = '#ffd98a';
  ctx.shadowColor = '#ffb35c';
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.roundRect(86, 404, 20, 30, 6);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Bucket and crate.
  ctx.fillStyle = '#123a5e';
  ctx.beginPath();
  ctx.moveTo(300, 478);
  ctx.lineTo(342, 478);
  ctx.lineTo(336, 510);
  ctx.lineTo(306, 510);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#38e8ff';
  ctx.stroke();
  ctx.restore();

  drawAngler(ctx, g, t);
}

function drawAngler(ctx, g, t) {
  const baseX = 232;
  const baseY = 508;
  const lean = g.rodBend * 10 + (g.phase === 'charge' ? -g.charge * 9 : 0);
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = '#101c3a';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(-4, -72);
  ctx.lineTo(-16, -6);
  ctx.moveTo(8, -72);
  ctx.lineTo(24, -6);
  ctx.stroke();
  ctx.fillStyle = '#0a1226';
  ctx.fillRect(-30, -10, 30, 10);
  ctx.fillRect(12, -10, 32, 10);
  // Coat.
  const coat = ctx.createLinearGradient(0, -170, 0, -60);
  coat.addColorStop(0, '#ff4f7a');
  coat.addColorStop(1, '#8a1c5e');
  ctx.fillStyle = coat;
  ctx.shadowColor = 'rgba(255,79,122,0.55)';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(-24, -64);
  ctx.quadraticCurveTo(-30 + lean, -140, -8 + lean, -166);
  ctx.lineTo(22 + lean, -166);
  ctx.quadraticCurveTo(36 + lean, -120, 28, -64);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd23d';
  ctx.fillRect(-22, -86, 50, 7);
  // Head, cap, scarf.
  ctx.fillStyle = '#f2b183';
  ctx.beginPath();
  ctx.arc(8 + lean, -184, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#123a5e';
  ctx.beginPath();
  ctx.arc(8 + lean, -192, 20, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(16 + lean, -194, 30, 7);
  ctx.fillStyle = '#38e8ff';
  ctx.shadowColor = '#38e8ff';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.roundRect(-12 + lean, -168, 42, 11, 5);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#14102e';
  ctx.beginPath();
  ctx.arc(20 + lean, -184, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Arms to the rod grip.
  const grip = rodGrip(g);
  ctx.strokeStyle = '#d63d6e';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(16 + lean, -146);
  ctx.quadraticCurveTo(44, -128, grip.x - baseX, grip.y - baseY);
  ctx.stroke();
  ctx.fillStyle = '#f2b183';
  ctx.beginPath();
  ctx.arc(grip.x - baseX, grip.y - baseY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function rodGrip(g) {
  return { x: 292, y: 382 };
}

export function rodTip(g, t = 0) {
  const chargePull = g.phase === 'charge' ? g.charge * 46 : 0;
  const bend = g.rodBend * 58;
  return {
    x: 520 - chargePull - bend * 0.45 + Math.sin(t * 2.4) * 2,
    y: 238 + chargePull * 0.55 + bend,
  };
}

export function drawRod(ctx, g, t) {
  const grip = rodGrip(g);
  const tip = rodTip(g, t);
  const midX = (grip.x + tip.x) / 2 + 26;
  const midY = (grip.y + tip.y) / 2 - 34 + g.rodBend * 30;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#0e2a4a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(grip.x - 34, grip.y + 22);
  ctx.lineTo(grip.x, grip.y);
  ctx.stroke();
  ctx.strokeStyle = '#ffd23d';
  ctx.shadowColor = '#ffb35c';
  ctx.shadowBlur = 8;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Reel.
  ctx.fillStyle = '#123a5e';
  ctx.strokeStyle = '#38e8ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(grip.x + 4, grip.y + 18, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(grip.x + 4, grip.y + 18);
  const spin = g.reelSpin || 0;
  ctx.lineTo(grip.x + 4 + Math.cos(spin) * 13, grip.y + 18 + Math.sin(spin) * 13);
  ctx.stroke();
  ctx.restore();
  return tip;
}

export function drawFishShape(ctx, x, y, size, species, flip = 1, wiggle = 0, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.globalAlpha = alpha;
  const s = size;
  const tailSwing = Math.sin(wiggle) * s * 0.16;
  ctx.shadowColor = species.glow;
  ctx.shadowBlur = s * 0.35;
  // Tail.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-s * 0.72, 0);
  ctx.quadraticCurveTo(-s * 1.25, -s * 0.52 + tailSwing, -s * 1.32, -s * 0.62 + tailSwing);
  ctx.quadraticCurveTo(-s * 1.08, tailSwing * 0.6, -s * 1.32, s * 0.62 + tailSwing);
  ctx.quadraticCurveTo(-s * 1.2, s * 0.4 + tailSwing, -s * 0.72, 0);
  ctx.fill();
  // Body: eel species stretch longer and thinner.
  const len = species.eel ? 1.55 : 1;
  const thick = species.eel ? 0.3 : 0.46;
  const bodyGrad = ctx.createLinearGradient(0, -s * thick, 0, s * thick);
  bodyGrad.addColorStop(0, species.stripe);
  bodyGrad.addColorStop(0.38, species.body);
  bodyGrad.addColorStop(1, species.fin);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-s * 0.85 * len, 0);
  ctx.quadraticCurveTo(-s * 0.3, -s * thick * 1.25, s * 0.42 * len, -s * thick * 0.72);
  ctx.quadraticCurveTo(s * 0.95 * len, -s * 0.12, s * 1.02 * len, 0);
  ctx.quadraticCurveTo(s * 0.95 * len, s * 0.16, s * 0.42 * len, s * thick * 0.78);
  ctx.quadraticCurveTo(-s * 0.3, s * thick * 1.2, -s * 0.85 * len, 0);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Dorsal fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-s * 0.25, -s * thick * 0.95);
  ctx.quadraticCurveTo(s * 0.08, -s * (thick + 0.34), s * 0.38, -s * thick * 0.8);
  ctx.quadraticCurveTo(s * 0.05, -s * thick * 0.62, -s * 0.25, -s * thick * 0.95);
  ctx.fill();
  // Stripes / spots.
  ctx.save();
  ctx.globalAlpha = alpha * 0.75;
  ctx.fillStyle = species.stripe;
  for (let i = 0; i < 3; i++) {
    const sx = -s * 0.38 + i * s * 0.34;
    ctx.beginPath();
    ctx.ellipse(sx, 0, s * 0.075, s * thick * 0.82, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Pectoral fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(s * 0.28, s * 0.14);
  ctx.quadraticCurveTo(s * 0.02, s * 0.52 + Math.sin(wiggle * 1.4) * s * 0.08, -s * 0.12, s * 0.2);
  ctx.closePath();
  ctx.fill();
  // Gill and eye.
  ctx.strokeStyle = 'rgba(4,18,38,0.45)';
  ctx.lineWidth = Math.max(1.5, s * 0.045);
  ctx.beginPath();
  ctx.arc(s * 0.52 * len, 0, s * thick * 0.78, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(s * 0.72 * len, -s * 0.12, s * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#071426';
  ctx.beginPath();
  ctx.arc(s * 0.76 * len, -s * 0.12, s * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(s * 0.79 * len, -s * 0.16, s * 0.028, 0, Math.PI * 2);
  ctx.fill();
  // Lantern lure for deep species.
  if (species.spot === 'deep') {
    ctx.strokeStyle = species.glow;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(s * 0.7, -s * thick * 0.7);
    ctx.quadraticCurveTo(s * 1.05, -s * 0.85, s * 1.28, -s * 0.62);
    ctx.stroke();
    ctx.fillStyle = '#fff7c4';
    ctx.shadowColor = species.glow;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(s * 1.3, -s * 0.6, s * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

export function drawBobber(ctx, x, y, t, bite = false) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 3.1) * (bite ? 5 : 2));
  ctx.shadowColor = bite ? '#ffd23d' : '#ff4f7a';
  ctx.shadowBlur = bite ? 26 : 12;
  ctx.fillStyle = '#ff3355';
  ctx.beginPath();
  ctx.arc(0, 0, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#071426';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd23d';
  ctx.fillRect(-2, -24, 4, 14);
  ctx.beginPath();
  ctx.arc(0, -27, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
