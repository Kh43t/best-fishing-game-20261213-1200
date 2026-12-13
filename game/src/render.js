// Lantern Tide — the scene painter. Everything is procedural canvas:
// gradient sky, sun or moon, layered hills, a cross-section sea with
// light rays, seaweed, coral and drifting fish, and the lantern dock
// with its angler. Palettes come from config.js per phase of day.

import {
  VIEW, SURFACE_Y, DOCK, PALETTES, SPOTS, makeRng, clamp, lerp,
} from "./config.js";
import { drawFish } from "./fishart.js";
import { fishSizeFor } from "./game.js";

export function drawScene(ctx, world) {
  const pal = PALETTES[world.phase];
  drawSky(ctx, world, pal);
  drawHills(ctx, world, pal);
  drawWater(ctx, world, pal);
  drawUnderwater(ctx, world, pal);
  drawSurface(ctx, world, pal);
  drawDock(ctx, world, pal);
  drawLineAndBobber(ctx, world, pal);
  drawFightFish(ctx, world);
  drawLeap(ctx, world);
  drawParticles(ctx, world);
  if (world.weather === "rain") drawRain(ctx, world);
}

// --- sky -------------------------------------------------------------------

function drawSky(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, SURFACE_Y + 2);

  if (pal.stars > 0) {
    const rng = makeRng(4242);
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 130; i++) {
      const x = rng() * VIEW.width;
      const y = rng() * (SURFACE_Y - 60);
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(world.time * 1.4 + i));
      ctx.globalAlpha = pal.stars * twinkle * (1 - y / SURFACE_Y);
      ctx.fillRect(x, y, rng() < 0.12 ? 2.4 : 1.4, rng() < 0.12 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // Sun (or moon at night) with a soft halo.
  const sunX = world.phase === "dawn" ? 1010 : world.phase === "noon" ? 880
    : world.phase === "dusk" ? 940 : 1020;
  const halo = ctx.createRadialGradient(sunX, pal.sunY, 0, sunX, pal.sunY, pal.sunR * 4.2);
  halo.addColorStop(0, world.phase === "night" ? "rgba(220,232,255,0.35)" : "rgba(255,214,140,0.55)");
  halo.addColorStop(1, "rgba(255,214,140,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - pal.sunR * 4.2, pal.sunY - pal.sunR * 4.2, pal.sunR * 8.4, pal.sunR * 8.4);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, pal.sunY, pal.sunR, 0, Math.PI * 2); ctx.fill();
  if (world.phase === "night") {
    ctx.fillStyle = "rgba(180,190,210,0.5)";
    for (const [dx, dy, r] of [[-9, -4, 6], [8, 7, 4.5], [3, -12, 3.5]]) {
      ctx.beginPath(); ctx.arc(sunX + dx, pal.sunY + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  world.sunX = sunX;

  // Clouds: overlapping ellipses drifting with the weather.
  ctx.fillStyle = pal.cloud;
  for (const cloud of world.clouds) {
    const s = cloud.scale;
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, 62 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x - 38 * s, cloud.y + 6 * s, 40 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x + 42 * s, cloud.y + 5 * s, 44 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x + 4 * s, cloud.y - 12 * s, 38 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Birds: simple two-stroke wings, only while there is light to see them.
  if (world.phase !== "night") {
    ctx.strokeStyle = "rgba(30,40,60,0.75)";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    for (const bird of world.birds) {
      const flap = Math.sin(bird.phase) * 6;
      ctx.beginPath();
      ctx.moveTo(bird.x - 11, bird.y + flap);
      ctx.quadraticCurveTo(bird.x - 4, bird.y - 3, bird.x, bird.y);
      ctx.quadraticCurveTo(bird.x + 4, bird.y - 3, bird.x + 11, bird.y + flap);
      ctx.stroke();
    }
  }
}

function drawHills(ctx, world, pal) {
  const spot = SPOTS[world.spotIndex];
  for (const [color, baseY, amp, seedOff] of [
    [pal.hillFar, SURFACE_Y - 46, 66, 0],
    [pal.hillNear, SURFACE_Y - 8, 42, 500],
  ]) {
    const rng = makeRng(spot.hillSeed + seedOff);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, SURFACE_Y + 2);
    let x = -40;
    ctx.lineTo(x, baseY + rng() * amp * 0.4);
    while (x < VIEW.width + 80) {
      const w = 130 + rng() * 190;
      const peakY = baseY - rng() * amp;
      ctx.quadraticCurveTo(x + w / 2, peakY, x + w, baseY + rng() * amp * 0.35);
      x += w;
    }
    ctx.lineTo(VIEW.width, SURFACE_Y + 2);
    ctx.closePath();
    ctx.fill();
  }
  // A tiny lighthouse on the far headland, lit from dusk onward.
  const lx = 1188;
  ctx.fillStyle = pal.hillNear;
  ctx.fillRect(lx - 5, SURFACE_Y - 96, 10, 62);
  ctx.fillStyle = "#e8e2d4";
  ctx.fillRect(lx - 5, SURFACE_Y - 96, 10, 12);
  ctx.fillRect(lx - 5, SURFACE_Y - 72, 10, 12);
  if (pal.lantern > 0.4) {
    const beam = ctx.createRadialGradient(lx, SURFACE_Y - 100, 0, lx, SURFACE_Y - 100, 60);
    beam.addColorStop(0, "rgba(255,230,160,0.85)");
    beam.addColorStop(1, "rgba(255,230,160,0)");
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.arc(lx, SURFACE_Y - 100, 60, 0, Math.PI * 2); ctx.fill();
  }
}

// --- water -----------------------------------------------------------------

function drawWater(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW.height);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.45, pal.waterMid);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, VIEW.width, VIEW.height - SURFACE_Y);
}

function drawUnderwater(ctx, world, pal) {
  const spot = SPOTS[world.spotIndex];
  const rng = makeRng(spot.hillSeed * 7 + 13);

  // Sun rays slanting through the shallows.
  if (world.phase !== "night") {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) {
      const x = 430 + i * 145 + Math.sin(world.time * 0.4 + i * 1.7) * 22;
      const grad = ctx.createLinearGradient(x, SURFACE_Y, x - 90, VIEW.height);
      grad.addColorStop(0, world.phase === "noon" ? "rgba(255,255,220,0.09)" : "rgba(255,205,140,0.075)");
      grad.addColorStop(1, "rgba(255,205,140,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x, SURFACE_Y);
      ctx.lineTo(x + 52, SURFACE_Y);
      ctx.lineTo(x - 30, VIEW.height);
      ctx.lineTo(x - 110, VIEW.height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Sandy floor, rising toward the dock.
  ctx.fillStyle = pal.sand;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  ctx.lineTo(0, 640);
  ctx.quadraticCurveTo(420, 668, 820, 692);
  ctx.quadraticCurveTo(1080, 706, VIEW.width, 700);
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.13)";
  ctx.fillRect(0, 700, VIEW.width, 20);

  // Rocks and coral heads (denser at the reef spot).
  const coralCount = spot.prop === "coral" ? 9 : 5;
  for (let i = 0; i < coralCount; i++) {
    const x = 440 + rng() * 800;
    const y = 668 + rng() * 34;
    drawCoral(ctx, x, y, 0.7 + rng() * 0.9, rng, world.phase === "night");
  }
  for (let i = 0; i < 7; i++) {
    const x = 400 + rng() * 850;
    const y = 686 + rng() * 26;
    ctx.fillStyle = "rgba(38,64,84,0.85)";
    ctx.beginPath();
    ctx.ellipse(x, y, 22 + rng() * 30, 10 + rng() * 9, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Seaweed strands swaying in the current.
  for (let i = 0; i < 16; i++) {
    const x = 396 + rng() * 860;
    const h = 60 + rng() * 120;
    const sway = Math.sin(world.time * 1.1 + i * 1.9) * 12;
    ctx.strokeStyle = i % 3 === 0 ? "rgba(46,160,110,0.8)" : "rgba(30,130,96,0.75)";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, 712);
    ctx.quadraticCurveTo(x + sway * 0.4, 712 - h * 0.55, x + sway, 712 - h);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 7, 712);
    ctx.quadraticCurveTo(x + 7 - sway * 0.3, 712 - h * 0.4, x + 7 - sway * 0.7, 712 - h * 0.72);
    ctx.stroke();
  }

  // Mangrove roots reaching into the water at the third spot.
  if (spot.prop === "mangrove") {
    ctx.strokeStyle = "rgba(46,36,28,0.9)";
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const x = 1080 + i * 38;
      ctx.lineWidth = 7 - i * 0.6;
      ctx.beginPath();
      ctx.moveTo(x + 60, SURFACE_Y - 130);
      ctx.quadraticCurveTo(x + 8, SURFACE_Y + 40, x - 26, 640);
      ctx.stroke();
    }
    ctx.fillStyle = world.phase === "night" ? "#0e2418" : "#1e4d33";
    for (let i = 0; i < 7; i++) {
      const x = 1060 + rng() * 230;
      const y = 96 + rng() * 90;
      ctx.beginPath();
      ctx.ellipse(x, y, 74, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ambient fish, dimmer with depth so the hooked fish always pops.
  for (const fish of world.ambientFish) {
    const bobY = fish.y + Math.sin(world.time * 0.9 + fish.phase) * 7;
    drawFish(ctx, fish.species, fish.x, bobY, fish.size, fish.dir,
      fish.phase * 3, { alpha: 0.34 + fish.depth * 0.5 });
  }

  // Bubbles.
  ctx.strokeStyle = "rgba(220,245,255,0.55)";
  ctx.lineWidth = 1.2;
  for (const bubble of world.bubbles) {
    ctx.beginPath();
    ctx.arc(bubble.x, bubble.y, bubble.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawCoral(ctx, x, y, scale, rng, night) {
  const colors = night
    ? ["#7a4a72", "#5e6fa8", "#8a5a4a"]
    : ["#ff8a7a", "#ffb35c", "#e86ab0", "#7ad0c2"];
  const color = colors[Math.floor(rng() * colors.length)];
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  const branches = 4 + Math.floor(rng() * 3);
  for (let i = 0; i < branches; i++) {
    const angle = -Math.PI / 2 + (i / (branches - 1) - 0.5) * 1.5;
    const len = (26 + rng() * 30) * scale;
    ctx.lineWidth = 6 * scale;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(angle) * len * 0.5, y + Math.sin(angle) * len * 0.6,
      x + Math.cos(angle) * len, y + Math.sin(angle) * len,
    );
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * len, y + Math.sin(angle) * len, 4.4 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSurface(ctx, world, pal) {
  // Sun/moon glitter path.
  const sunX = world.sunX ?? 940;
  ctx.fillStyle = pal.sparkle;
  const rng = makeRng(777);
  for (let i = 0; i < 46; i++) {
    const y = SURFACE_Y + 4 + rng() * 90;
    const spread = 26 + (y - SURFACE_Y) * 1.15;
    const x = sunX + (rng() - 0.5) * spread * 2
      + Math.sin(world.time * 2.2 + i * 2.4) * 7;
    const w = 12 + rng() * 30 * (1 - (y - SURFACE_Y) / 130);
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(world.time * 1.8 + i * 1.3));
    ctx.fillRect(x - w / 2, y, w, 2.4);
  }
  ctx.globalAlpha = 1;

  // Rolling wave line.
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.028 + world.time * 2.1) * 2.4
      + Math.sin(x * 0.011 - world.time * 1.3) * 1.8;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Ripples from bobber, rain and splashes.
  for (const ripple of world.ripples) {
    const age = (world.time - ripple.born) / ripple.life;
    const rx = (14 + age * 74) * ripple.strength;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - age)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, SURFACE_Y + 3, rx, rx * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// --- dock, angler, rod -------------------------------------------------------

function drawDock(ctx, world, pal) {
  const deckY = DOCK.deckY;
  const endX = DOCK.deckEndX;

  // Support posts disappearing into the water.
  ctx.fillStyle = "#4a3524";
  for (const x of [36, 128, 220, 312]) {
    ctx.fillRect(x, deckY, 15, 300);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(x, deckY + 30, 15, 90);
    ctx.fillStyle = "#4a3524";
  }
  // Cross braces.
  ctx.strokeStyle = "#3d2c1e";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(44, deckY + 90); ctx.lineTo(220, deckY + 190);
  ctx.moveTo(228, deckY + 90); ctx.lineTo(320, deckY + 180);
  ctx.moveTo(44, deckY + 190); ctx.lineTo(220, deckY + 90);
  ctx.moveTo(128, deckY + 250); ctx.lineTo(320, deckY + 270);
  ctx.stroke();

  // Deck planks with warm top light.
  for (let x = -6; x < endX; x += 42) {
    ctx.fillStyle = (x / 42) % 2 === 0 ? "#8a6238" : "#7d5831";
    ctx.fillRect(x, deckY, 40, 16);
    ctx.fillStyle = "rgba(255,220,170,0.35)";
    ctx.fillRect(x, deckY, 40, 3);
  }
  ctx.fillStyle = "#5d4023";
  ctx.fillRect(-6, deckY + 16, endX + 6, 9);

  // Crates, bucket and coiled rope: the working clutter of a dock.
  ctx.fillStyle = "#a5763f";
  ctx.fillRect(58, deckY - 40, 42, 40);
  ctx.strokeStyle = "#7d5831";
  ctx.lineWidth = 3;
  ctx.strokeRect(58, deckY - 40, 42, 40);
  ctx.beginPath();
  ctx.moveTo(58, deckY - 40); ctx.lineTo(100, deckY);
  ctx.moveTo(100, deckY - 40); ctx.lineTo(58, deckY);
  ctx.stroke();
  ctx.fillStyle = "#b8574a";
  ctx.beginPath();
  ctx.moveTo(122, deckY - 26); ctx.lineTo(150, deckY - 26);
  ctx.lineTo(145, deckY); ctx.lineTo(127, deckY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#d9c08a";
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(196, deckY - 4 - i * 5, 20 - i * 3, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawLanternPost(ctx, world, pal, 96, deckY, 1);
  drawLanternPost(ctx, world, pal, 332, deckY, 0.85);
  drawAngler(ctx, world, pal);
}

function drawLanternPost(ctx, world, pal, x, deckY, scale) {
  const topY = deckY - 118 * scale;
  ctx.fillStyle = "#3d2c1e";
  ctx.fillRect(x - 4, topY, 8, deckY - topY);
  ctx.fillRect(x - 4, topY, 30 * scale, 6);
  const lx = x + 24 * scale;
  const ly = topY + 20 * scale;
  const flicker = 0.9 + Math.sin(world.time * 9 + x) * 0.06 + Math.sin(world.time * 23 + x) * 0.04;
  const strength = pal.lantern * flicker * (0.75 + world.upgrades.lantern * 0.22);
  if (strength > 0.05) {
    const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, 128 * scale);
    glow.addColorStop(0, `rgba(255,214,130,${0.66 * strength})`);
    glow.addColorStop(0.4, `rgba(255,184,92,${0.28 * strength})`);
    glow.addColorStop(1, "rgba(255,180,90,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, 128 * scale, 0, Math.PI * 2); ctx.fill();
    // Light pooling on the water below.
    ctx.fillStyle = `rgba(255,200,110,${0.13 * strength})`;
    ctx.beginPath();
    ctx.ellipse(lx + 8, SURFACE_Y + 26, 56 * scale, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Lantern cage.
  ctx.strokeStyle = "#2c2015";
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(lx, topY + 6); ctx.lineTo(lx, ly - 13 * scale); ctx.stroke();
  ctx.fillStyle = strength > 0.2 ? "#ffd98a" : "#cbb98f";
  ctx.fillRect(lx - 8 * scale, ly - 12 * scale, 16 * scale, 24 * scale);
  ctx.strokeRect(lx - 8 * scale, ly - 12 * scale, 16 * scale, 24 * scale);
  ctx.beginPath();
  ctx.moveTo(lx - 11 * scale, ly - 12 * scale);
  ctx.lineTo(lx, ly - 20 * scale);
  ctx.lineTo(lx + 11 * scale, ly - 12 * scale);
  ctx.closePath();
  ctx.fillStyle = "#2c2015";
  ctx.fill();
}

function rodTipPoint(world) {
  // The rod bends toward the water as bend grows; the tip is where the
  // line leaves, so line and rod always agree.
  const bend = world.rodBend;
  const baseAngle = world.mode === "aim" || world.mode === "charge"
    ? world.aimAngle : -0.62;
  const length = 168;
  const handX = DOCK.anglerX + 26;
  const handY = DOCK.deckY - 74;
  const tipAngle = baseAngle + bend * 0.34;
  return {
    handX, handY,
    tipX: handX + Math.cos(tipAngle) * length,
    tipY: handY + Math.sin(tipAngle) * length,
    midX: handX + Math.cos(baseAngle + bend * 0.1) * length * 0.55,
    midY: handY + Math.sin(baseAngle + bend * 0.1) * length * 0.55,
  };
}

function drawAngler(ctx, world, pal) {
  const x = DOCK.anglerX;
  const feetY = DOCK.deckY;
  const breathe = Math.sin(world.time * 1.8) * 1.6;
  const lean = world.mode === "fight" ? -4 - world.fight.tension * 0.05
    : world.mode === "charge" ? -world.power * 6 : 0;
  const hipY = feetY - 52 + breathe * 0.4;
  const shoulderX = x + 6 + lean;
  const shoulderY = feetY - 96 + breathe;

  // Soft shadow on the planks.
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(x + 8, feetY + 3, 34, 6, 0, 0, Math.PI * 2); ctx.fill();

  // Legs and boots.
  ctx.strokeStyle = "#33506b";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 2, hipY); ctx.lineTo(x - 14, feetY - 6);
  ctx.moveTo(x + 8, hipY); ctx.lineTo(x + 22, feetY - 6);
  ctx.stroke();
  ctx.fillStyle = "#2c2015";
  ctx.fillRect(x - 26, feetY - 8, 24, 8);
  ctx.fillRect(x + 12, feetY - 8, 26, 8);

  // Coat: a warm rust jacket, readable against every sky.
  ctx.fillStyle = "#c65a3a";
  ctx.beginPath();
  ctx.moveTo(shoulderX - 15, shoulderY);
  ctx.quadraticCurveTo(shoulderX + 17, shoulderY - 4, shoulderX + 15, shoulderY + 26);
  ctx.lineTo(x + 16, hipY + 12);
  ctx.quadraticCurveTo(x + 2, hipY + 18, x - 14, hipY + 12);
  ctx.lineTo(shoulderX - 15, shoulderY + 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,220,180,0.35)";
  ctx.fillRect(shoulderX + 9, shoulderY + 2, 5, 44);

  // Head, hair and a wide-brimmed fishing hat.
  const headX = shoulderX + 5;
  const headY = shoulderY - 17;
  ctx.fillStyle = "#e8b08a";
  ctx.beginPath(); ctx.arc(headX, headY, 13.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#4a3220";
  ctx.beginPath(); ctx.arc(headX - 3, headY - 4, 12, Math.PI * 0.9, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = "#e0b45c";
  ctx.beginPath(); ctx.ellipse(headX + 2, headY - 9, 24, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(headX, headY - 13, 13, 8, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#b8574a";
  ctx.fillRect(headX - 13, headY - 13, 26, 4);
  // Eye, fixed on the water.
  ctx.fillStyle = "#20303c";
  ctx.beginPath(); ctx.arc(headX + 8, headY + 1, 2, 0, Math.PI * 2); ctx.fill();

  // Arms reaching to the rod grip; they shake a little under load.
  const rod = rodTipPoint(world);
  const shake = world.mode === "fight" && world.fight.tension > 75
    ? Math.sin(world.time * 40) * 1.6 : 0;
  ctx.strokeStyle = "#c65a3a";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 8, shoulderY + 10);
  ctx.quadraticCurveTo(shoulderX + 26, shoulderY + 26, rod.handX + shake, rod.handY + 4);
  ctx.stroke();
  ctx.strokeStyle = "#a84c30";
  ctx.beginPath();
  ctx.moveTo(shoulderX + 4, shoulderY + 14);
  ctx.quadraticCurveTo(shoulderX + 20, shoulderY + 34, rod.handX - 12 + shake, rod.handY + 12);
  ctx.stroke();
  ctx.fillStyle = "#e8b08a";
  ctx.beginPath(); ctx.arc(rod.handX + shake, rod.handY + 4, 6, 0, Math.PI * 2); ctx.fill();

  // The rod itself: tapered curve, guides, and a spinning reel.
  ctx.strokeStyle = "#5d4023";
  ctx.lineCap = "round";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(rod.handX - 16, rod.handY + 12);
  ctx.quadraticCurveTo(rod.midX, rod.midY, rod.tipX, rod.tipY);
  ctx.stroke();
  ctx.strokeStyle = "#8a6238";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(rod.handX - 16, rod.handY + 12);
  ctx.quadraticCurveTo(rod.midX, rod.midY - 1.5, rod.tipX, rod.tipY);
  ctx.stroke();
  ctx.fillStyle = "#d9c08a";
  for (const t of [0.35, 0.58, 0.8, 1]) {
    const gx = lerp(rod.handX, rod.tipX, t) + Math.sin(t * 2.4) * world.rodBend * 4;
    const gy = lerp(rod.handY, rod.tipY, t) + t * t * world.rodBend * 10;
    ctx.beginPath(); ctx.arc(gx, gy, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#9fb6c4";
  ctx.beginPath(); ctx.arc(rod.handX - 4, rod.handY + 15, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5d7686";
  ctx.beginPath(); ctx.arc(rod.handX - 4, rod.handY + 15, 3.4, 0, Math.PI * 2); ctx.fill();
  world.rodTip = { x: rod.tipX, y: rod.tipY };
  void pal;
}

// --- line, bobber, fish -------------------------------------------------------

function lineTarget(world) {
  if (world.mode === "fight" && world.fight) {
    return { x: world.fight.fishX, y: world.fight.fishY };
  }
  if (world.bobber) return { x: world.bobber.x, y: world.bobber.y };
  return null;
}

function drawLineAndBobber(ctx, world, pal) {
  const target = lineTarget(world);
  if (!target || !world.rodTip) return;
  const tip = world.rodTip;
  const tension = world.mode === "fight" ? world.fight.tension : 18;
  const sag = clamp(64 - tension * 0.62, 2, 64);
  ctx.strokeStyle = tension > 82 ? "rgba(255,240,220,0.95)" : "rgba(240,248,255,0.8)";
  ctx.lineWidth = tension > 82 ? 2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();

  if (world.bobber && world.mode !== "fight") {
    const b = world.bobber;
    // Red-and-white bobber with a little flag stem.
    ctx.fillStyle = "#f4f1e8";
    ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e2483a";
    ctx.beginPath(); ctx.arc(b.x, b.y, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(20,40,55,0.5)";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#e2483a";
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(b.x, b.y - 7); ctx.lineTo(b.x, b.y - 17); ctx.stroke();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.arc(b.x, b.y - 18, 3, 0, Math.PI * 2); ctx.fill();
    void pal;
  }

  // The approaching shadow fish, visible through the surface.
  if ((world.mode === "wait" || world.mode === "bite") && world.approachFish) {
    const fish = world.approachFish;
    drawFish(ctx, fish.species, fish.x, fish.y, fish.size, fish.dir,
      fish.wiggle, { alpha: 0.82, mouthOpen: world.mode === "bite" ? 1 : 0.25 });
  }
}

function drawFightFish(ctx, world) {
  if (world.mode !== "fight" || !world.fight) return;
  const f = world.fight;
  // Wake and foam where the line cuts the surface.
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(f.fishX, SURFACE_Y + 3, 30 + Math.sin(world.time * 9) * 6, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  drawFish(ctx, f.species, f.fishX, f.fishY, fishSizeFor(f), f.fishDir,
    f.wiggle, { mouthOpen: 0.7 });
}

function drawLeap(ctx, world) {
  if (!world.leap) return;
  const leap = world.leap;
  const t = leap.t;
  const x = lerp(leap.fromX, leap.toX, t);
  const peak = leap.fight ? 118 : 175;
  const y = SURFACE_Y - Math.sin(t * Math.PI) * peak + 10;
  const dir = leap.toX >= leap.fromX ? 1 : -1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dir * (t - 0.5) * 1.5);
  ctx.translate(-x, -y);
  drawFish(ctx, leap.species, x, y, leap.size, dir, world.time * 18, { mouthOpen: 0.8 });
  ctx.restore();
  // Droplets trailing the arc.
  ctx.fillStyle = "rgba(230,248,255,0.85)";
  const rng = makeRng(Math.floor(t * 40) + 9);
  for (let i = 0; i < 10; i++) {
    ctx.beginPath();
    ctx.arc(x + (rng() - 0.5) * 70, y + 16 + rng() * 46, 1.6 + rng() * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, world) {
  ctx.fillStyle = "rgba(235,250,255,0.92)";
  for (const p of world.particles) {
    const age = (world.time - p.born) / p.life;
    ctx.globalAlpha = 1 - age;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRain(ctx, world) {
  ctx.strokeStyle = "rgba(190,220,245,0.5)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const drop of world.rainDrops) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 4, drop.y + 15);
  }
  ctx.stroke();
}
