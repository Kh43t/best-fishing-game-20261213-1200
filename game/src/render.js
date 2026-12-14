// CALDERA CATCH — the scene painter. Everything is procedural canvas:
// bright crater sky, white mineral terraces, a turquoise cross-section
// lake with light rays and crystal spires, the vent bubble column, and
// a sun-hatted angler whose pose follows the fishing state machine.

import {
  VIEW, SURFACE_Y, PIER, PALETTES, SPOTS, isPrismHour, makeRng, clamp, lerp,
  marketMult,
} from "./config.js";
import { drawFish } from "./fishart.js";
import { SPECIES } from "./species.js";
import { spotOf } from "./world.js";

export function drawScene(ctx, world) {
  const pal = PALETTES[world.phase];
  drawSky(ctx, world, pal);
  if (isPrismHour(world)) drawRainbow(ctx, world);
  drawCraterRim(ctx, world, pal);
  drawWater(ctx, world, pal);
  drawUnderwater(ctx, world, pal);
  drawVent(ctx, world);
  drawTerraces(ctx, world, pal);
  drawLineAndBobber(ctx, world);
  drawAngler(ctx, world);
  drawWeather(ctx, world);
  drawParticles(ctx, world);
}

function drawSky(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.62, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, SURFACE_Y + 2);

  if (pal.stars > 0) {
    const rng = makeRng(777);
    ctx.fillStyle = `rgba(255,255,255,${0.85 * pal.stars})`;
    for (let i = 0; i < 110; i++) {
      const sx = rng() * VIEW.width;
      const sy = rng() * 240;
      const r = rng() * 1.7 + 0.5;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sun (or fat white moon at night) with a soft halo.
  const halo = ctx.createRadialGradient(pal.sunX, pal.sunY, 8, pal.sunX, pal.sunY, pal.sunR * 3.4);
  halo.addColorStop(0, "rgba(255,250,210,0.75)");
  halo.addColorStop(1, "rgba(255,250,210,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(pal.sunX - pal.sunR * 3.4, pal.sunY - pal.sunR * 3.4, pal.sunR * 6.8, pal.sunR * 6.8);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(pal.sunX, pal.sunY, pal.sunR, 0, Math.PI * 2);
  ctx.fill();
  if (world.phase === "night") {
    ctx.fillStyle = "rgba(160,190,205,0.5)";
    for (const [dx, dy, r] of [[-12, -6, 8], [10, 12, 6], [16, -14, 5]]) {
      ctx.beginPath();
      ctx.arc(pal.sunX + dx, pal.sunY + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Puffy clouds.
  ctx.fillStyle = pal.cloud;
  for (const cloud of world.ambient.clouds) {
    ctx.save();
    ctx.translate(cloud.x, cloud.y);
    ctx.scale(cloud.scale, cloud.scale * 0.62);
    for (const [dx, dy, r] of [[0, 0, 34], [34, 6, 26], [-34, 8, 24], [8, -14, 26]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Birds: simple flapping arcs.
  ctx.strokeStyle = world.phase === "night" ? "rgba(200,235,255,0.7)" : "rgba(20,70,90,0.75)";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  for (const bird of world.ambient.birds) {
    const flap = Math.sin(bird.phase) * 6;
    ctx.beginPath();
    ctx.moveTo(bird.x - 13, bird.y + flap);
    ctx.quadraticCurveTo(bird.x - 4, bird.y - 5, bird.x, bird.y);
    ctx.quadraticCurveTo(bird.x + 4, bird.y - 5, bird.x + 13, bird.y + flap);
    ctx.stroke();
  }
}

function drawRainbow(ctx, world) {
  const bands = ["rgba(255,90,90,0.4)", "rgba(255,170,60,0.4)", "rgba(255,230,90,0.42)",
    "rgba(90,230,150,0.4)", "rgba(80,190,255,0.42)", "rgba(170,120,255,0.4)"];
  ctx.save();
  ctx.lineWidth = 13;
  bands.forEach((color, i) => {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(880, SURFACE_Y + 30, 430 - i * 14, Math.PI * 1.08, Math.PI * 1.72);
    ctx.stroke();
  });
  ctx.restore();
  // Sparkles drifting in the spray.
  const rng = makeRng(4242);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  for (let i = 0; i < 26; i++) {
    const sx = 480 + rng() * 760;
    const sy = 120 + rng() * 200 + Math.sin(world.time * 2 + i) * 4;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The far crater rim: layered white/tan cliffs with mineral strata in
// coral and sulfur yellow, steam curling from fumarole cones.
function drawCraterRim(ctx, world, pal) {
  const spot = spotOf(world);
  const rng = makeRng(spot.seed * 31 + 7);
  const peaks = [];
  for (let i = 0; i <= 10; i++) {
    peaks.push({ x: (i / 10) * VIEW.width, y: 196 + rng() * 74 - (i === 0 || i === 10 ? 46 : 0) });
  }
  const rimPath = (lift) => {
    ctx.beginPath();
    ctx.moveTo(-10, SURFACE_Y + 4);
    for (const p of peaks) ctx.lineTo(p.x, p.y + lift);
    ctx.lineTo(VIEW.width + 10, SURFACE_Y + 4);
    ctx.closePath();
  };
  rimPath(-26);
  ctx.fillStyle = pal.cliffFar;
  ctx.fill();
  rimPath(0);
  ctx.fillStyle = pal.cliffNear;
  ctx.fill();

  // Strata stripes clipped to the near rim.
  ctx.save();
  rimPath(0);
  ctx.clip();
  const strata = ["rgba(255,122,89,0.5)", "rgba(255,210,63,0.55)", "rgba(47,232,220,0.4)", "rgba(180,160,120,0.5)"];
  strata.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    const baseY = 252 + i * 22;
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= VIEW.width; x += 80) {
      ctx.lineTo(x, baseY + Math.sin(x * 0.008 + i * 2.1) * 7);
    }
    ctx.lineTo(VIEW.width, baseY + 9);
    ctx.lineTo(0, baseY + 9);
    ctx.closePath();
    ctx.fill();
  });
  // Shaded gullies.
  ctx.fillStyle = pal.cliffShade;
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 9; i++) {
    const gx = 90 + rng() * 1120;
    ctx.beginPath();
    ctx.moveTo(gx, 226 + rng() * 40);
    ctx.lineTo(gx + 26, SURFACE_Y + 4);
    ctx.lineTo(gx + 52, SURFACE_Y + 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Steam plumes from rim fumaroles (more at the Fumarole Shore).
  const plumes = spot.prop === "vents" ? 6 : 3;
  ctx.fillStyle = world.phase === "night" ? "rgba(190,230,240,0.35)" : "rgba(255,255,255,0.65)";
  for (let i = 0; i < plumes; i++) {
    const px = 520 + i * 128 + (spot.seed % 40);
    const baseY = 258 + (i % 3) * 16;
    for (let j = 0; j < 4; j++) {
      const t = (world.time * 0.22 + j * 0.25 + i * 0.13) % 1;
      ctx.globalAlpha = 0.5 * (1 - t);
      ctx.beginPath();
      ctx.ellipse(px + Math.sin(world.time + j + i) * 8 + t * 22, baseY - t * 86,
        10 + t * 22, 7 + t * 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawWater(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW.height);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.42, pal.waterMid);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, VIEW.width, VIEW.height - SURFACE_Y);

  // Light rays slanting through the cross-section.
  ctx.save();
  ctx.globalAlpha = 0.16 * pal.rays + 0.04;
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 6; i++) {
    const rx = 470 + i * 140 + Math.sin(world.time * 0.4 + i * 1.7) * 16;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE_Y);
    ctx.lineTo(rx + 52, SURFACE_Y);
    ctx.lineTo(rx + 150, VIEW.height);
    ctx.lineTo(rx + 40, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Surface sparkle and wavelets.
  ctx.strokeStyle = pal.sparkle;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  for (let i = 0; i < 34; i++) {
    const wx = 396 + ((i * 97 + world.time * 26) % 860);
    const wy = SURFACE_Y + 4 + (i % 4) * 5 + Math.sin(world.time * 2.4 + i) * 1.6;
    const len = 14 + (i % 5) * 6;
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(world.time * 1.8 + i * 1.3));
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + len, wy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(PIER.deckEndX - 6, SURFACE_Y);
  for (let x = PIER.deckEndX; x <= VIEW.width; x += 32) {
    ctx.lineTo(x, SURFACE_Y + Math.sin(world.time * 2.6 + x * 0.045) * 2.2);
  }
  ctx.stroke();

  // Ripples.
  for (const ripple of world.ambient.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, ripple.alpha)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, SURFACE_Y + 3, ripple.r, ripple.r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawUnderwater(ctx, world, pal) {
  const spot = spotOf(world);
  const rng = makeRng(spot.seed * 57 + 3);

  // Sandy mineral floor with a slope down to the deep.
  ctx.fillStyle = pal.floor;
  ctx.beginPath();
  ctx.moveTo(360, 640);
  ctx.quadraticCurveTo(700, 676, 980, 700);
  ctx.lineTo(VIEW.width, 712);
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.lineTo(360, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,122,89,0.35)";
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.ellipse(420 + rng() * 830, 668 + rng() * 42, 12 + rng() * 26, 5 + rng() * 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crystal spires and mineral chimneys.
  const spireCount = spot.prop === "spires" ? 11 : 7;
  for (let i = 0; i < spireCount; i++) {
    const sx = 450 + rng() * 800;
    const sh = 52 + rng() * 130;
    const sw = 15 + rng() * 22;
    const baseY = 700 - (sx - 450) * 0.012;
    const crystal = rng() < 0.55;
    ctx.fillStyle = crystal ? "rgba(140,240,255,0.75)" : "rgba(247,241,222,0.9)";
    ctx.beginPath();
    ctx.moveTo(sx - sw, baseY);
    ctx.lineTo(sx - sw * 0.3, baseY - sh);
    ctx.lineTo(sx + sw * 0.24, baseY - sh * 0.82);
    ctx.lineTo(sx + sw, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = crystal ? "rgba(255,138,226,0.65)" : "rgba(255,210,63,0.7)";
    ctx.beginPath();
    ctx.moveTo(sx - sw * 0.3, baseY - sh);
    ctx.lineTo(sx + sw * 0.24, baseY - sh * 0.82);
    ctx.lineTo(sx + sw * 0.1, baseY - sh * 0.55);
    ctx.closePath();
    ctx.fill();
  }

  // Coral fans and weed tufts.
  for (let i = 0; i < 12; i++) {
    const cx = 430 + rng() * 820;
    const cy = 688 - (cx - 430) * 0.01 + rng() * 18;
    if (rng() < 0.5) {
      ctx.strokeStyle = "rgba(255,107,157,0.85)";
      ctx.lineWidth = 3.4;
      ctx.lineCap = "round";
      for (let b = -2; b <= 2; b++) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(cx + b * 9, cy - 20, cx + b * 15 + Math.sin(world.time * 1.6 + i + b) * 4, cy - 38);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = "rgba(47,220,170,0.8)";
      ctx.lineWidth = 4;
      for (let b = -1; b <= 1; b++) {
        ctx.beginPath();
        ctx.moveTo(cx + b * 7, cy);
        ctx.quadraticCurveTo(cx + b * 12 + Math.sin(world.time * 1.3 + i) * 6, cy - 26,
          cx + b * 16 + Math.sin(world.time * 1.7 + i + b) * 9, cy - 48);
        ctx.stroke();
      }
    }
  }

  // Ambient fish in three depth layers (far fry pale, near fish bold).
  for (const fish of world.ambient.fish) {
    drawFish(ctx, fish.species, fish.x, fish.y + Math.sin(fish.phase * 0.6) * 5,
      fish.size, fish.dir, fish.phase, { alpha: fish.alpha ?? 0.88 });
  }

  // Bubbles.
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 1.2;
  for (const bubble of world.ambient.bubbles) {
    ctx.beginPath();
    ctx.arc(bubble.x, bubble.y, bubble.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

// The vent: a glowing ring on the surface over a bubble column. Its
// colour tells the state — pale calm, yellow rumbling, coral erupting.
function drawVent(ctx, world) {
  const vent = world.vent;
  const colors = { calm: "rgba(200,245,255,0.5)", rumbling: "rgba(255,225,77,0.9)", erupting: "rgba(255,90,60,0.95)" };
  ctx.save();
  if (vent.state !== "calm") {
    const pulse = 1 + Math.sin(world.time * 7) * 0.1;
    ctx.strokeStyle = colors[vent.state];
    ctx.lineWidth = vent.state === "erupting" ? 5 : 3.5;
    ctx.beginPath();
    ctx.ellipse(vent.x, SURFACE_Y + 4, 64 * pulse, 13 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(vent.x, SURFACE_Y + 4, 40 * pulse, 8 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Upwelling glow column.
    const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW.height);
    grad.addColorStop(0, vent.state === "erupting" ? "rgba(255,170,90,0.34)" : "rgba(255,240,170,0.2)");
    grad.addColorStop(1, "rgba(255,170,90,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(vent.x - 44, SURFACE_Y, 88, VIEW.height - SURFACE_Y);
  } else {
    ctx.strokeStyle = colors.calm;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.ellipse(vent.x, SURFACE_Y + 4, 52, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

// Left foreground: stepped white mineral terraces with turquoise pools,
// a coral umbrella, cooler, bucket and the spot sign.
function drawTerraces(ctx, world, pal) {
  ctx.save();
  const steps = [
    { x: -10, y: PIER.deckY, w: PIER.deckEndX + 10, h: VIEW.height - PIER.deckY },
    { x: -10, y: PIER.deckY + 86, w: 300, h: 90 },
    { x: -10, y: PIER.deckY + 176, w: 228, h: 96 },
    { x: -10, y: PIER.deckY + 272, w: 160, h: 130 },
  ];
  steps.forEach((step, i) => {
    ctx.fillStyle = i % 2 ? pal.cliffFar : pal.cliffNear;
    ctx.fillRect(step.x, step.y, step.w, step.h);
    ctx.fillStyle = "rgba(255,210,63,0.65)";
    ctx.fillRect(step.x, step.y, step.w, 7);
    ctx.fillStyle = "rgba(120,150,140,0.35)";
    ctx.fillRect(step.x, step.y + 7, step.w, 5);
    // Mineral strata bands so the terrace faces are never blank beige.
    const bandColors = ["rgba(255,122,89,0.4)", "rgba(47,200,190,0.32)", "rgba(255,210,63,0.45)"];
    bandColors.forEach((color, b) => {
      ctx.fillStyle = color;
      const by = step.y + 26 + b * 24;
      if (by < step.y + step.h - 6) ctx.fillRect(step.x, by, step.w, 7);
    });
  });
  // Terrace pools.
  for (const [px, py, pr] of [[92, PIER.deckY + 52, 62], [70, PIER.deckY + 140, 48], [52, PIER.deckY + 232, 38]]) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(px, py, pr + 9, pr * 0.3 + 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.waterTop;
    ctx.beginPath();
    ctx.ellipse(px, py, pr, pr * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 0.55, pr * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawTerraceProps(ctx, world, pal);

  // Deck planks over the top step.
  ctx.fillStyle = "#b07a4a";
  ctx.fillRect(120, PIER.deckY - 8, PIER.deckEndX - 108, 10);
  ctx.fillStyle = "rgba(90,55,25,0.55)";
  for (let x = 138; x < PIER.deckEndX; x += 26) ctx.fillRect(x, PIER.deckY - 8, 3, 10);
  ctx.fillStyle = "#8a5c33";
  ctx.fillRect(PIER.deckEndX - 16, PIER.deckY, 12, 74);
  ctx.fillRect(196, PIER.deckY, 12, 58);

  // Coral umbrella, tucked left so it never hides behind the angler.
  ctx.strokeStyle = "#7a4a2a";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(96, PIER.deckY - 6);
  ctx.lineTo(106, PIER.deckY - 104);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#ff7a59" : "#ffffff";
    ctx.beginPath();
    ctx.moveTo(106, PIER.deckY - 108);
    const a0 = Math.PI + (i / 6) * Math.PI;
    const a1 = Math.PI + ((i + 1) / 6) * Math.PI;
    ctx.arc(106, PIER.deckY - 100, 66, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  // Cooler and bucket.
  ctx.fillStyle = "#12b5c9";
  ctx.beginPath();
  ctx.roundRect(160, PIER.deckY - 38, 54, 32, 6);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(160, PIER.deckY - 46, 54, 12);
  ctx.fillStyle = "#ff7a59";
  ctx.beginPath();
  ctx.moveTo(322, PIER.deckY - 34);
  ctx.lineTo(356, PIER.deckY - 34);
  ctx.lineTo(350, PIER.deckY - 4);
  ctx.lineTo(328, PIER.deckY - 4);
  ctx.closePath();
  ctx.fill();
  if (world.haul.length) {
    ctx.fillStyle = "#dff6ff";
    ctx.font = "800 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(world.haul.length), 339, PIER.deckY - 14);
  }

  // Spot sign.
  ctx.fillStyle = "#7a4a2a";
  ctx.fillRect(34, PIER.deckY - 96, 8, 92);
  ctx.fillStyle = "#fff8e6";
  ctx.strokeStyle = "#b07a4a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(6, PIER.deckY - 140, 150, 48, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#0a5a74";
  ctx.font = "800 16.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(spotOf(world).short.toUpperCase(), 81, PIER.deckY - 118);
  ctx.font = "700 12px system-ui, sans-serif";
  ctx.fillStyle = "#ff5a3c";
  ctx.fillText("CALDERA CATCH", 81, PIER.deckY - 100);
  ctx.restore();
}

// Terrace life: a little Mineral Market stall with today's live rate
// on its board, fish crates, barrels, crystal plants and a minnow
// leaping in the middle pool. The left third earns its pixels.
function drawTerraceProps(ctx, world, pal) {
  const t = world.time;
  ctx.save();
  ctx.lineCap = "round";

  // Crates and a barrel under the pier (top band, right side).
  for (const [cx, cy] of [[252, 362], [302, 362], [277, 330]]) {
    ctx.fillStyle = "#b07a4a";
    ctx.fillRect(cx, cy, 46, 34);
    ctx.strokeStyle = "rgba(90,55,25,0.7)";
    ctx.lineWidth = 2.4;
    ctx.strokeRect(cx, cy, 46, 34);
    ctx.beginPath();
    ctx.moveTo(cx, cy); ctx.lineTo(cx + 46, cy + 34);
    ctx.moveTo(cx + 46, cy); ctx.lineTo(cx, cy + 34);
    ctx.stroke();
  }
  drawFish(ctx, SPECIES[4], 275, 326, 44, 1, t * 3, {});
  ctx.fillStyle = "#0a8aa8";
  ctx.beginPath();
  ctx.roundRect(196, 356, 38, 44, 8);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillRect(196, 368, 38, 6);
  ctx.fillRect(196, 386, 38, 6);

  // Mineral Market stall on the second terrace band.
  const stallX = 138;
  const stallY = PIER.deckY + 86; // 408
  ctx.fillStyle = "#7a4a2a";
  ctx.fillRect(stallX + 6, stallY + 30, 7, 56);
  ctx.fillRect(stallX + 128, stallY + 30, 7, 56);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#ff7a59" : "#fff8e6";
    ctx.beginPath();
    ctx.moveTo(stallX - 6 + i * 26, stallY + 34);
    ctx.lineTo(stallX + 7 + i * 26, stallY + 8);
    ctx.lineTo(stallX + 20 + i * 26, stallY + 34);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#8a5c33";
  ctx.fillRect(stallX, stallY + 62, 142, 12);
  ctx.fillStyle = "#dff6ff";
  ctx.fillRect(stallX + 4, stallY + 54, 134, 10);
  drawFish(ctx, SPECIES[5], stallX + 36, stallY + 52, 52, 1, t * 2, {});
  drawFish(ctx, SPECIES[1], stallX + 92, stallY + 52, 46, -1, t * 2 + 2, {});
  // Live market rate board.
  ctx.fillStyle = "#07304f";
  ctx.beginPath();
  ctx.roundRect(stallX + 18, stallY + 74, 106, 24, 7);
  ctx.fill();
  ctx.fillStyle = "#ffe14d";
  ctx.font = "900 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`MARKET x${marketMult(world).toFixed(2)}`, stallX + 71, stallY + 87);

  // Crystal plants + leaping minnow by the middle pool (third band).
  for (const [px, py, s] of [[150, 566, 1], [186, 578, 0.7], [122, 582, 0.55]]) {
    ctx.fillStyle = "rgba(140,240,255,0.9)";
    ctx.beginPath();
    ctx.moveTo(px - 10 * s, py);
    ctx.lineTo(px, py - 44 * s);
    ctx.lineTo(px + 11 * s, py);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,138,226,0.85)";
    ctx.beginPath();
    ctx.moveTo(px, py - 44 * s);
    ctx.lineTo(px + 11 * s, py);
    ctx.lineTo(px + 2 * s, py);
    ctx.closePath();
    ctx.fill();
  }
  const leap = Math.abs(Math.sin(t * 2.2));
  drawFish(ctx, SPECIES[3], 70, PIER.deckY + 132 - leap * 30, 40, 1, t * 8,
    { angle: -0.5 + leap * 0.7 });
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(70, PIER.deckY + 140, 20 + leap * 14, 5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Bottom band: potted coral, a creel with tails up, stacked crates.
  ctx.fillStyle = "#c22e4a";
  ctx.beginPath();
  ctx.moveTo(18, 668); ctx.lineTo(62, 668); ctx.lineTo(55, 706); ctx.lineTo(25, 706);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ff6b9d";
  ctx.lineWidth = 4;
  for (let b = -2; b <= 2; b++) {
    ctx.beginPath();
    ctx.moveTo(40, 668);
    ctx.quadraticCurveTo(40 + b * 10, 640, 40 + b * 16, 618 + Math.abs(b) * 8);
    ctx.stroke();
  }
  ctx.fillStyle = "#b07a4a";
  ctx.fillRect(84, 664, 52, 40);
  ctx.strokeStyle = "rgba(90,55,25,0.7)";
  ctx.lineWidth = 2.4;
  ctx.strokeRect(84, 664, 52, 40);
  drawFish(ctx, SPECIES[0], 100, 656, 38, 1, t * 4, { angle: -0.9 });
  drawFish(ctx, SPECIES[6], 124, 652, 42, -1, t * 4 + 1, { angle: 0.9 });
  void pal;
  ctx.restore();
}

// Rod tip position by mode; also stored on the world for the HUD.
export function rodTip(world) {
  const t = world.time;
  switch (world.mode) {
    case "charge":
      return { x: 348 - world.power * 0.35, y: 158 - world.power * 0.12 };
    case "cast":
      return { x: 430, y: 150 };
    case "fight": {
      const tension = world.fight ? world.fight.tension : 40;
      return { x: 408 - tension * 0.16, y: 146 + tension * 0.1 + Math.sin(t * 9) * (tension > 72 ? 2.4 : 0.6) };
    }
    case "caught":
      return { x: 396, y: 138 };
    case "bite":
      return { x: 402, y: 160 + Math.sin(t * 22) * 3 };
    default:
      return { x: 398, y: 166 + Math.sin(t * 1.8) * 3 };
  }
}

export function fightFishPos(world) {
  const fight = world.fight;
  if (!fight) return null;
  if (fight.pos) return fight.pos;
  const landX = world.castInfo?.landX ?? 900;
  const x = lerp(486, landX, clamp(fight.distance, 0, 1));
  const depth = 96 + (fight.stamina / 100) * 130;
  const y = SURFACE_Y + depth + Math.sin(world.time * 3.1) * 16
    + (fight.surgeDir ? Math.sin(world.time * 10) * 8 : 0);
  return { x, y, angle: fight.surgeDir ? fight.surgeDir * 0.22 : Math.sin(world.time * 2.2) * 0.12, size: fight.size };
}

function drawLineAndBobber(ctx, world) {
  const tip = rodTip(world);
  world.rodTip = tip;
  ctx.save();

  // The approaching fish under the bobber while waiting.
  if ((world.mode === "wait" || world.mode === "bite") && world.approach) {
    const a = world.approach;
    drawFish(ctx, a.species, a.x, a.y, a.size, a.dir, world.time * 7,
      { alpha: 0.92, mouthOpen: world.mode === "bite" ? 1 : 0.3 });
  }

  let target = null;
  if (world.mode === "cast" || world.mode === "wait" || world.mode === "bite") {
    target = { x: world.bobber.x, y: world.bobber.y };
  } else if (world.mode === "fight" && world.fight) {
    const pos = fightFishPos(world);
    drawFish(ctx, world.fight.species, pos.x, pos.y, pos.size,
      pos.x > PIER.anglerX ? -1 : 1, world.time * 9,
      { angle: pos.angle, glow: world.fight.species.rarity >= 4, mouthOpen: 0.45 });
    target = { x: pos.x - pos.size * 0.42, y: pos.y - pos.size * 0.08 };
  } else if (world.mode === "caught" && world.caughtCard) {
    const card = world.caughtCard;
    const jump = Math.sin(clamp((world.time - card.at) * 2.2, 0, Math.PI));
    const fx = 548;
    const fy = 292 - jump * 66;
    drawFish(ctx, card.species, fx, fy, card.size, -1, world.time * 10,
      { angle: -0.42, glow: card.species.rarity >= 4, mouthOpen: 0.6 });
    target = { x: fx - card.size * 0.4, y: fy - 14 };
  } else if (world.mode === "aim" || world.mode === "title" || world.mode === "charge") {
    target = { x: 452, y: SURFACE_Y + 2 + Math.sin(world.time * 2.6) * 2.4 };
  }

  if (target) {
    const tension = world.mode === "fight" && world.fight ? world.fight.tension : 18;
    const sag = clamp(46 - tension * 0.5, 2, 46);
    ctx.strokeStyle = tension > 78 ? "rgba(255,120,90,0.95)" : "rgba(255,255,255,0.9)";
    ctx.lineWidth = tension > 78 ? 2.6 : 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + target.x) / 2, (tip.y + target.y) / 2 + sag, target.x, target.y);
    ctx.stroke();
  }

  // Bobber: coral top, white belly, prism pearl glow when equipped.
  if (world.mode === "cast" || world.mode === "wait" || world.mode === "bite"
    || world.mode === "aim" || world.mode === "title") {
    const bx = world.mode === "aim" || world.mode === "title" ? 452 : world.bobber.x;
    const by = world.mode === "aim" || world.mode === "title"
      ? SURFACE_Y + 2 + Math.sin(world.time * 2.6) * 2.4
      : world.bobber.y;
    if (world.activeBait === "prism") {
      const glow = ctx.createRadialGradient(bx, by, 2, bx, by, 30);
      glow.addColorStop(0, "rgba(255,180,240,0.8)");
      glow.addColorStop(1, "rgba(255,180,240,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(bx - 30, by - 30, 60, 60);
    }
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = world.mode === "bite" ? "#ffe14d" : "#ff5a3c";
    ctx.beginPath();
    ctx.arc(bx, by, 9, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(10,60,80,0.5)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// The angler: coral shirt, teal shorts, wide sun hat, prism visor.
// Pose follows the mode — crouch to charge, lean back in the fight,
// both arms up on a catch.
function drawAngler(ctx, world) {
  const x = PIER.anglerX;
  const feetY = PIER.deckY - 8;
  const t = world.time;
  let lean = Math.sin(t * 1.8) * 0.02;
  let crouch = 0;
  let celebrate = false;
  if (world.mode === "charge") { crouch = 10 + world.power * 0.08; lean = -0.14; }
  else if (world.mode === "fight") {
    const tension = world.fight ? world.fight.tension : 40;
    lean = -0.1 - tension * 0.0022;
    crouch = 6;
  } else if (world.mode === "caught") { celebrate = true; crouch = Math.abs(Math.sin(t * 7)) * -7; }
  else if (world.mode === "bite") { crouch = 7; lean = 0.08; }
  else if (world.mode === "cast") { lean = 0.16; }

  const hipY = feetY - 62 + crouch;
  const shoulderY = hipY - 52;
  const shoulderX = x + lean * 90;
  const headX = shoulderX + lean * 46;
  const headY = shoulderY - 30;

  // The angler is the human subject: drawn big, bigger still on the
  // cinematic cover. Scaling about the feet keeps the deck contact;
  // the rod tip is converted into local space so the blank still
  // lands exactly where the line painter expects it.
  const scale = world.cinematic ? 1.58 : 1.32;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(scale, scale);
  ctx.translate(-x, -feetY);
  ctx.fillStyle = "rgba(90,60,30,0.28)";
  ctx.beginPath();
  ctx.ellipse(x + 4, feetY + 5, 44, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Legs and shoes.
  ctx.strokeStyle = "#8a5a3b";
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(x - 4, hipY);
  ctx.lineTo(x - 20, feetY - 24);
  ctx.lineTo(x - 24, feetY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 6, hipY);
  ctx.lineTo(x + 24, feetY - 26);
  ctx.lineTo(x + 30, feetY);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  for (const sx of [x - 24, x + 30]) {
    ctx.beginPath();
    ctx.ellipse(sx + 5, feetY + 1, 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shorts.
  ctx.fillStyle = "#0a8aa8";
  ctx.beginPath();
  ctx.roundRect(x - 24, hipY - 16, 52, 34, 9);
  ctx.fill();

  // Back arm.
  const tipRaw = rodTip(world);
  const tip = {
    x: x + (tipRaw.x - x) / scale,
    y: feetY + (tipRaw.y - feetY) / scale,
  };
  const handX = shoulderX + 44;
  const handY = shoulderY + 26 - crouch * 0.4;
  ctx.strokeStyle = "#a06a42";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 4, shoulderY + 6);
  if (celebrate) ctx.lineTo(shoulderX - 34, shoulderY - 44 + Math.sin(t * 9) * 6);
  else ctx.lineTo(handX - 16, handY + 12);
  ctx.stroke();

  // Torso: coral shirt with a white stripe.
  ctx.fillStyle = "#ff6b4a";
  ctx.beginPath();
  ctx.moveTo(shoulderX - 24, shoulderY - 8);
  ctx.lineTo(shoulderX + 26, shoulderY - 4);
  ctx.lineTo(x + 24, hipY - 8);
  ctx.lineTo(x - 22, hipY - 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(shoulderX - 20, shoulderY + 20, 44, 8);

  // Front arm to the rod handle (or up in celebration).
  ctx.strokeStyle = "#b57a4e";
  ctx.lineWidth = 11.5;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 14, shoulderY + 4);
  if (celebrate) ctx.lineTo(shoulderX + 44, shoulderY - 48 + Math.cos(t * 9) * 6);
  else {
    ctx.quadraticCurveTo(shoulderX + 34, shoulderY + 22, handX, handY);
  }
  ctx.stroke();

  // Head, hair bun, sun hat, visor shades.
  ctx.fillStyle = "#b57a4e";
  ctx.beginPath();
  ctx.arc(headX, headY, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2e1c12";
  ctx.beginPath();
  ctx.arc(headX - 14, headY - 14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff3d6";
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 13, 34, 9, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(headX + 2, headY - 14, 19, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff5a3c";
  ctx.fillRect(headX - 17, headY - 19, 38, 7);
  ctx.fillStyle = "#12303e";
  ctx.beginPath();
  ctx.roundRect(headX + 2, headY - 4, 20, 9, 4);
  ctx.fill();
  ctx.fillStyle = "rgba(140,240,255,0.85)";
  ctx.fillRect(headX + 5, headY - 2.5, 6, 3);
  // Smile (bigger on a catch).
  ctx.strokeStyle = "#5c3a22";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(headX + 10, headY + 7, celebrate ? 7 : 5, 0.15, Math.PI * 0.75);
  ctx.stroke();

  // Rod: handle in hand, blank bending toward the tip.
  const buttX = handX - 26;
  const buttY = handY + 16;
  const bend = world.mode === "fight" && world.fight ? world.fight.tension * 0.35 : 12;
  ctx.strokeStyle = "#5c3a22";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.lineTo(handX + 12, handY - 6);
  ctx.stroke();
  ctx.strokeStyle = "#0a5a74";
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(handX + 8, handY - 5);
  ctx.quadraticCurveTo((handX + tip.x) / 2, (handY + tip.y) / 2 - bend, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath();
  ctx.arc(handX + 2, handY + 9, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0a5a74";
  ctx.beginPath();
  ctx.arc(handX + 2, handY + 9, 3.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawWeather(ctx, world) {
  ctx.save();
  if (world.weather === "squall") {
    ctx.strokeStyle = "rgba(220,245,255,0.55)";
    ctx.lineWidth = 2;
    const rng = makeRng(99);
    for (let i = 0; i < 90; i++) {
      const rx = (rng() * 1400 + world.time * 340) % 1400 - 60;
      const ry = (rng() * 760 + world.time * 620) % 760;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 22);
      ctx.stroke();
    }
  } else if (world.weather === "steam") {
    ctx.fillStyle = "rgba(255,255,255,0.34)";
    for (let i = 0; i < 7; i++) {
      const fx = 420 + i * 130 + Math.sin(world.time * 0.5 + i * 2) * 26;
      ctx.beginPath();
      ctx.ellipse(fx, SURFACE_Y - 16 - (i % 3) * 22, 120, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (world.weather === "breeze") {
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 260 + world.time * 210) % 1500) - 120;
      const by = 120 + i * 34 + Math.sin(world.time * 2 + i) * 8;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 34, by - 9, bx + 72, by);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  ctx.save();
  ctx.fillStyle = "rgba(240,253,255,0.92)";
  for (const p of world.ambient.particles) {
    ctx.globalAlpha = clamp(p.life * 1.8, 0, 1);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export { SPOTS };
