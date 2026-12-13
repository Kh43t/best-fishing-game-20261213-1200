// Lantern Tide — the scene painter. Everything is procedural canvas:
// gradient sky, sun or moon, layered hills, a cross-section sea with
// light rays, seaweed, coral and drifting fish, and the lantern dock
// with its angler. Palettes come from config.js per phase of day.

import {
  VIEW, SURFACE_Y, DOCK, PALETTES, SPOTS, makeRng, clamp, lerp, isGoldenHour,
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

  // Sun rays slanting through the shallows: wide, feathered shafts
  // built from stacked translucent gradients so their edges dissolve
  // into the water instead of reading as hard stripes. Golden hour
  // pours extra honey into them.
  if (world.phase !== "night") {
    const golden = isGoldenHour(world);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 5; i++) {
      const sway = Math.sin(world.time * 0.32 + i * 1.9) * 30;
      const topX = 470 + i * 175 + sway;
      const breathe = 0.75 + 0.25 * Math.sin(world.time * 0.55 + i * 2.3);
      const baseAlpha = (world.phase === "noon" ? 0.075 : 0.06)
        * breathe * (golden ? 1.45 : 1);
      for (let layer = 0; layer < 3; layer++) {
        const spread = 46 + layer * 52;
        const grad = ctx.createLinearGradient(topX, SURFACE_Y, topX - 130, VIEW.height);
        const warm = golden ? "255,196,96" : world.phase === "noon" ? "255,255,220" : "255,205,140";
        grad.addColorStop(0, `rgba(${warm},${baseAlpha / (layer + 1)})`);
        grad.addColorStop(0.55, `rgba(${warm},${baseAlpha / (layer + 1) * 0.45})`);
        grad.addColorStop(1, `rgba(${warm},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(topX - spread * 0.4, SURFACE_Y);
        ctx.lineTo(topX + spread * 0.6, SURFACE_Y);
        ctx.lineTo(topX - 130 + spread * 0.9, VIEW.height);
        ctx.lineTo(topX - 130 - spread * 0.7, VIEW.height);
        ctx.closePath();
        ctx.fill();
      }
    }
    // A soft caustic shimmer where the light pools on the sand.
    for (let i = 0; i < 9; i++) {
      const cx = 460 + i * 96 + Math.sin(world.time * 0.8 + i * 1.6) * 18;
      const pool = ctx.createRadialGradient(cx, 688, 0, cx, 688, 62);
      pool.addColorStop(0, `rgba(255,226,160,${golden ? 0.16 : 0.09})`);
      pool.addColorStop(1, "rgba(255,226,160,0)");
      ctx.fillStyle = pool;
      ctx.beginPath(); ctx.ellipse(cx, 688, 62, 13, 0, 0, Math.PI * 2); ctx.fill();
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

  // Ambient fish in three parallax layers: far silhouettes first,
  // then mid fish, then near fish in full colour. A blue haze veil
  // between layers sells the depth; the hooked fish always pops.
  const layerAlpha = [0.3, 0.55, 0.85];
  for (let layer = 0; layer < 3; layer++) {
    for (const fish of world.ambientFish) {
      if ((fish.layer ?? 1) !== layer) continue;
      const bobY = fish.y + Math.sin(world.time * 0.9 + fish.phase) * 7;
      drawFish(ctx, fish.species, fish.x, bobY, fish.size, fish.dir,
        fish.phase * 3 + world.time * (1.2 + layer * 0.7), {
          alpha: layerAlpha[layer],
          silhouette: layer === 0,
        });
    }
    if (layer < 2) {
      ctx.fillStyle = `rgba(18,84,118,${0.13 - layer * 0.04})`;
      ctx.fillRect(0, SURFACE_Y, VIEW.width, VIEW.height - SURFACE_Y);
    }
  }

  // Plankton motes drifting through the light, warm ones catching
  // the lantern glow, cool ones shining faintly on their own.
  for (const mote of world.plankton ?? []) {
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(world.time * 1.3 + mote.phase));
    ctx.fillStyle = mote.warm
      ? `rgba(255,214,140,${0.5 * twinkle})`
      : `rgba(170,240,230,${0.42 * twinkle})`;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y + Math.sin(world.time + mote.phase) * 3, mote.r, 0, Math.PI * 2);
    ctx.fill();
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

  // Lantern reflections: broken columns of warm dashes under each dock
  // lamp, wobbling sideways as the wave line passes through them.
  if (pal.lantern > 0.1) {
    for (const lampX of [120, 356]) {
      for (let row = 0; row < 9; row++) {
        const ry = SURFACE_Y + 8 + row * 13;
        const wobble = Math.sin(world.time * 2.6 + row * 1.15 + lampX) * (4 + row * 1.6);
        const w = 34 - row * 2.2 + Math.sin(world.time * 3.7 + row * 2.1) * 7;
        const fade = (1 - row / 10) * pal.lantern;
        ctx.fillStyle = `rgba(255,196,106,${0.34 * fade})`;
        ctx.beginPath();
        ctx.ellipse(lampX + wobble, ry, Math.max(6, w / 2), 2.1, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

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

  drawUnderDockLife(ctx, world);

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

// The shaded world under the dock: barnacle-crusted posts, weed
// hanging from the deck edge, shells and starfish on the sand, and a
// small crab patrolling its patch with waving claws.
function drawUnderDockLife(ctx, world) {
  const deckY = DOCK.deckY;
  // Cool shadow pooling beneath the deck.
  const shade = ctx.createLinearGradient(0, deckY, 0, deckY + 240);
  shade.addColorStop(0, "rgba(6,34,54,0.42)");
  shade.addColorStop(1, "rgba(6,34,54,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, deckY + 14, DOCK.deckEndX + 26, 240);

  // Barnacle clusters gripping the posts at the waterline.
  const rng = makeRng(9182);
  for (const postX of [36, 128, 220, 312]) {
    for (let i = 0; i < 6; i++) {
      const bx = postX + 2 + rng() * 12;
      const by = SURFACE_Y + 6 + rng() * 62;
      ctx.fillStyle = i % 3 === 0 ? "rgba(216,207,192,0.8)" : "rgba(185,172,152,0.75)";
      ctx.beginPath(); ctx.arc(bx, by, 1.6 + rng() * 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(60,50,40,0.7)";
      ctx.beginPath(); ctx.arc(bx, by, 0.9, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Weed fronds hanging off the deck edge, swaying in the wash.
  ctx.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const hx = 26 + i * 44;
    const len = 34 + (i % 3) * 16;
    const sway = Math.sin(world.time * 1.4 + i * 1.8) * 7;
    ctx.strokeStyle = i % 2 ? "rgba(38,140,96,0.85)" : "rgba(52,168,110,0.8)";
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(hx, deckY + 18);
    ctx.quadraticCurveTo(hx + sway * 0.4, deckY + 18 + len * 0.6, hx + sway, deckY + 18 + len);
    ctx.stroke();
  }

  // Shells and starfish scattered on the sand under the dock.
  for (const [sx, sy, tone] of [[64, 662, "#f2d7c9"], [168, 676, "#eec9b8"], [286, 668, "#f6e3cf"]]) {
    ctx.fillStyle = tone;
    ctx.beginPath(); ctx.ellipse(sx, sy, 11, 7, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(160,110,90,0.65)";
    ctx.lineWidth = 1.4;
    for (let rib = -2; rib <= 2; rib++) {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + rib * 4.6, sy - 6.4 + Math.abs(rib) * 1.4);
      ctx.stroke();
    }
  }
  for (const [sx, sy, tone] of [[118, 684, "#ff9e6e"], [238, 690, "#e86ab0"]]) {
    ctx.fillStyle = tone;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(sx) * 0.5);
    ctx.beginPath();
    for (let arm = 0; arm < 5; arm++) {
      const a = (arm / 5) * Math.PI * 2 - Math.PI / 2;
      const a2 = a + Math.PI / 5;
      ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 8.5);
      ctx.lineTo(Math.cos(a2) * 5.4, Math.sin(a2) * 3.8);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // The crab: sidesteps back and forth, claws up, unbothered.
  const patrol = Math.sin(world.time * 0.24) * 92;
  const crabX = 176 + patrol;
  const crabY = 656 + Math.abs(Math.sin(world.time * 7)) * 1.6;
  const facing = Math.cos(world.time * 0.24) >= 0 ? 1 : -1;
  ctx.strokeStyle = "#c44b32";
  ctx.lineWidth = 3;
  for (let leg = 0; leg < 3; leg++) {
    const wiggle = Math.sin(world.time * 11 + leg * 2) * 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(crabX + side * 10, crabY + 2);
      ctx.quadraticCurveTo(crabX + side * (20 + leg * 3), crabY - 3 + wiggle,
        crabX + side * (26 + leg * 4), crabY + 8);
      ctx.stroke();
    }
  }
  ctx.fillStyle = "#e05a38";
  ctx.beginPath(); ctx.ellipse(crabX, crabY, 17, 10.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f07a52";
  ctx.beginPath(); ctx.ellipse(crabX, crabY - 3, 13, 7, 0, 0, Math.PI * 2); ctx.fill();
  for (const side of [-1, 1]) {
    const wave = Math.sin(world.time * 4.2 + side) * 4;
    ctx.strokeStyle = "#c44b32";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(crabX + side * 13, crabY - 3);
    ctx.quadraticCurveTo(crabX + side * 22, crabY - 12, crabX + side * 24, crabY - 18 + wave);
    ctx.stroke();
    ctx.fillStyle = "#e05a38";
    ctx.beginPath(); ctx.arc(crabX + side * 25, crabY - 20 + wave, 6.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff3e0";
    ctx.beginPath(); ctx.arc(crabX + side * 28, crabY - 24 + wave, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#2c1a12";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(crabX + facing * 4 + side * 5, crabY - 9, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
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

// One pose solver for the whole angler: body lean, crouch, jump and
// rod angle all derive from the game mode, so cast, fight and
// celebration read as acting rather than a statue holding a stick.
function anglerPose(world) {
  const t = world.time;
  const celebrating = world.mode === "caught"
    || (world.celebrateUntil ?? 0) > t;
  const pose = {
    lean: 0, crouch: 0, jump: 0, rodAngle: -0.62, armUp: false,
    celebrate: celebrating,
  };
  if (world.mode === "aim" || world.mode === "title") {
    pose.lean = Math.sin(t * 1.8) * 1.4;
    pose.rodAngle = world.aimAngle ?? -0.72;
  } else if (world.mode === "charge") {
    // Wind-up: weight rocks back, rod cocks behind the shoulder.
    pose.lean = -6 - world.power * 11;
    pose.crouch = world.power * 6;
    pose.rodAngle = (world.aimAngle ?? -0.72) - world.power * 0.55;
  } else if (world.mode === "cast") {
    // The swing: body whips forward as castAnim decays.
    const swing = world.castAnim ?? 0;
    pose.lean = 13 * swing - 2;
    pose.crouch = -3 * swing;
    pose.rodAngle = -0.62 + swing * 0.5;
  } else if (world.mode === "fight" && world.fight) {
    // Hauling against the fish: the harder the tension, the deeper
    // the backward lean and knee bend.
    const load = world.fight.tension / 100;
    pose.lean = -5 - load * 15 + Math.sin(t * 5.2) * load * 1.6;
    pose.crouch = 3 + load * 8;
    pose.rodAngle = -0.78 + load * 0.22;
  } else if (celebrating) {
    pose.jump = Math.abs(Math.sin(t * 6.4)) * 13;
    pose.lean = 3;
    pose.rodAngle = -1.12;
    pose.armUp = true;
  } else if (world.mode === "wait" || world.mode === "bite") {
    pose.lean = 4 + Math.sin(t * 1.8) * 1.2;
    pose.crouch = world.mode === "bite" ? 5 : 1.5;
    pose.rodAngle = -0.58;
  }
  return pose;
}

function rodTipPoint(world) {
  // The rod bends toward the water as bend grows; the tip is where the
  // line leaves, so line and rod always agree.
  const pose = anglerPose(world);
  const bend = world.rodBend;
  const length = 176;
  const handX = DOCK.anglerX + 28 + pose.lean * 0.7;
  const handY = DOCK.deckY - 78 + pose.crouch - pose.jump;
  const tipAngle = pose.rodAngle + bend * 0.38;
  return {
    handX, handY, pose,
    tipX: handX + Math.cos(tipAngle) * length,
    tipY: handY + Math.sin(tipAngle) * length,
    midX: handX + Math.cos(pose.rodAngle + bend * 0.12) * length * 0.55,
    midY: handY + Math.sin(pose.rodAngle + bend * 0.12) * length * 0.55,
  };
}

function drawAngler(ctx, world, pal) {
  const x = DOCK.anglerX;
  const feetY = DOCK.deckY;
  const rod = rodTipPoint(world);
  const pose = rod.pose;
  const breathe = Math.sin(world.time * 1.8) * 1.6;
  const hipY = feetY - 54 + breathe * 0.4 + pose.crouch - pose.jump;
  const shoulderX = x + 7 + pose.lean;
  const shoulderY = feetY - 100 + breathe + pose.crouch - pose.jump;

  // Soft shadow on the planks.
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(x + 8, feetY + 3, 34, 6, 0, 0, Math.PI * 2); ctx.fill();

  // Legs and boots — braced wide under load, knees bent, one foot
  // planted forward like every dock angler who means it.
  const brace = world.mode === "fight" ? 9 : world.mode === "charge" ? 6 : 2;
  const bootLift = pose.jump * 0.85;
  ctx.strokeStyle = "#33506b";
  ctx.lineWidth = 13.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 2, hipY);
  ctx.quadraticCurveTo(x - 14 - brace * 0.4, (hipY + feetY) / 2, x - 16 - brace, feetY - 7 - bootLift);
  ctx.moveTo(x + 9, hipY);
  ctx.quadraticCurveTo(x + 20 + brace * 0.5, (hipY + feetY) / 2 + pose.crouch * 0.5,
    x + 25 + brace, feetY - 7 - bootLift);
  ctx.stroke();
  // Rolled cuffs above the boots.
  ctx.strokeStyle = "#4a6d8c";
  ctx.lineWidth = 14.5;
  ctx.beginPath();
  ctx.moveTo(x - 15 - brace, feetY - 17 - bootLift); ctx.lineTo(x - 16 - brace, feetY - 11 - bootLift);
  ctx.moveTo(x + 24 + brace, feetY - 17 - bootLift); ctx.lineTo(x + 25 + brace, feetY - 11 - bootLift);
  ctx.stroke();
  ctx.fillStyle = "#2c2015";
  ctx.beginPath(); ctx.roundRect(x - 29 - brace, feetY - 9 - bootLift, 26, 9, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(x + 14 + brace, feetY - 9 - bootLift, 28, 9, 3); ctx.fill();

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
  // Jacket dressing: collar, zipper line, pocket flap and belt.
  ctx.fillStyle = "#a84c30";
  ctx.beginPath();
  ctx.moveTo(shoulderX - 8, shoulderY - 3);
  ctx.lineTo(shoulderX + 13, shoulderY - 5);
  ctx.lineTo(shoulderX + 10, shoulderY + 8);
  ctx.lineTo(shoulderX - 6, shoulderY + 9);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(70,30,18,0.65)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 7, shoulderY + 7);
  ctx.quadraticCurveTo(shoulderX + 9, shoulderY + 28, x + 9, hipY + 10);
  ctx.stroke();
  ctx.fillStyle = "#b0502f";
  ctx.beginPath(); ctx.roundRect(shoulderX - 11, shoulderY + 30, 15, 11, 3); ctx.fill();
  ctx.fillStyle = "#5d4023";
  ctx.fillRect(x - 13, hipY + 7, 30, 6);
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(x + 3, hipY + 8.4, 7, 3.4);
  // A little storm lantern swinging from the belt.
  const swing = Math.sin(world.time * 2.3) * (3 + Math.abs(pose.lean) * 0.22);
  const beltLampX = x - 19 + swing;
  const beltLampY = hipY + 26;
  if (pal.lantern > 0.15) {
    const lampGlow = ctx.createRadialGradient(beltLampX, beltLampY, 0, beltLampX, beltLampY, 44);
    lampGlow.addColorStop(0, `rgba(255,214,130,${0.5 * pal.lantern})`);
    lampGlow.addColorStop(1, "rgba(255,190,100,0)");
    ctx.fillStyle = lampGlow;
    ctx.beginPath(); ctx.arc(beltLampX, beltLampY, 44, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = "#3d2c1e";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 13, hipY + 11); ctx.lineTo(beltLampX, beltLampY - 9); ctx.stroke();
  ctx.fillStyle = pal.lantern > 0.2 ? "#ffd98a" : "#cbb98f";
  ctx.fillRect(beltLampX - 5.5, beltLampY - 8, 11, 16);
  ctx.strokeRect(beltLampX - 5.5, beltLampY - 8, 11, 16);
  // The scarf: two teal tails streaming behind, rippling with the
  // breeze and whipping harder mid-cast or mid-fight.
  const whip = 1 + Math.abs(pose.lean) * 0.05 + (world.weather === "breezy" ? 0.7 : 0);
  for (let tail = 0; tail < 2; tail++) {
    const baseY = shoulderY + 3 + tail * 6;
    const wave = (n) => Math.sin(world.time * (4.6 + tail) + n * 1.7 + tail * 2) * 4 * whip;
    ctx.fillStyle = tail ? "#1f7d8c" : "#27a3b4";
    ctx.beginPath();
    ctx.moveTo(shoulderX - 4, baseY - 3);
    ctx.quadraticCurveTo(shoulderX - 26, baseY - 6 + wave(1), shoulderX - 48, baseY - 2 + wave(2));
    ctx.lineTo(shoulderX - 55, baseY + 3 + wave(2));
    ctx.quadraticCurveTo(shoulderX - 28, baseY + 6 + wave(1), shoulderX - 4, baseY + 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#1f7d8c";
  ctx.beginPath(); ctx.ellipse(shoulderX + 1, shoulderY + 4, 13, 7, 0.12, 0, Math.PI * 2); ctx.fill();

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
  // A lucky feather tucked into the hat band, nodding as he moves.
  const featherSway = Math.sin(world.time * 3.1) * 0.14 - pose.lean * 0.008;
  ctx.save();
  ctx.translate(headX - 11, headY - 12);
  ctx.rotate(-0.7 + featherSway);
  ctx.fillStyle = "#27a3b4";
  ctx.beginPath(); ctx.ellipse(0, -11, 3.6, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#17616e";
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(0, -22); ctx.stroke();
  ctx.restore();
  // Beard, sun-warmed cheek, and an expression that follows the game:
  // gritted in a hard fight, grinning when a legend is in the bucket.
  ctx.fillStyle = "#5a4030";
  ctx.beginPath(); ctx.arc(headX + 3, headY + 8, 8.5, 0.15, Math.PI * 0.92); ctx.fill();
  ctx.fillStyle = "rgba(240,140,110,0.55)";
  ctx.beginPath(); ctx.arc(headX + 6, headY + 5, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#7a4a30";
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (pose.celebrate) ctx.arc(headX + 7, headY + 6, 4.4, 0.1, Math.PI * 0.75);
  else if (world.mode === "fight" && world.fight.tension > 72) {
    ctx.moveTo(headX + 4, headY + 10); ctx.lineTo(headX + 11, headY + 9);
  } else ctx.arc(headX + 7, headY + 7, 3.6, 0.25, Math.PI * 0.6);
  ctx.stroke();
  // Eye, fixed on the water.
  ctx.fillStyle = "#20303c";
  ctx.beginPath(); ctx.arc(headX + 8, headY + 1, 2, 0, Math.PI * 2); ctx.fill();

  // Arms reaching to the rod grip; they shake a little under load.
  // Celebrating, the free arm punches the sky instead.
  const shake = world.mode === "fight" && world.fight.tension > 75
    ? Math.sin(world.time * 40) * 1.6 : 0;
  ctx.strokeStyle = "#c65a3a";
  ctx.lineWidth = 10.5;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 8, shoulderY + 10);
  ctx.quadraticCurveTo(shoulderX + 27, shoulderY + 27, rod.handX + shake, rod.handY + 4);
  ctx.stroke();
  ctx.strokeStyle = "#a84c30";
  ctx.beginPath();
  if (pose.armUp) {
    const fistX = shoulderX - 16 + Math.sin(world.time * 6.4) * 4;
    const fistY = shoulderY - 46 - Math.abs(Math.sin(world.time * 6.4)) * 8;
    ctx.moveTo(shoulderX + 2, shoulderY + 12);
    ctx.quadraticCurveTo(shoulderX - 18, shoulderY - 14, fistX, fistY);
    ctx.stroke();
    ctx.fillStyle = "#e8b08a";
    ctx.beginPath(); ctx.arc(fistX, fistY, 6.4, 0, Math.PI * 2); ctx.fill();
    // Sparkle burst around the raised fist.
    ctx.fillStyle = "rgba(255,224,150,0.95)";
    for (let spark = 0; spark < 6; spark++) {
      const a = (spark / 6) * Math.PI * 2 + world.time * 3;
      ctx.beginPath();
      ctx.arc(fistX + Math.cos(a) * 17, fistY + Math.sin(a) * 17, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.moveTo(shoulderX + 4, shoulderY + 14);
    ctx.quadraticCurveTo(shoulderX + 20, shoulderY + 35, rod.handX - 12 + shake, rod.handY + 12);
    ctx.stroke();
  }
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
  // Breaching fish arc nose-down toward the water, droplets sheeting
  // off the flank; submerged fish swim level.
  const breach = clamp((SURFACE_Y - f.fishY) / 110, 0, 1);
  if (breach > 0.04) {
    ctx.save();
    ctx.translate(f.fishX, f.fishY);
    ctx.rotate(f.fishDir * breach * 0.27);
    ctx.translate(-f.fishX, -f.fishY);
    drawFish(ctx, f.species, f.fishX, f.fishY, fishSizeFor(f), f.fishDir,
      f.wiggle, { mouthOpen: 0.85 });
    ctx.restore();
    ctx.fillStyle = "rgba(235,250,255,0.9)";
    const dripRng = makeRng(7331);
    for (let i = 0; i < 16; i++) {
      const dx = (dripRng() - 0.5) * fishSizeFor(f) * 1.5;
      const dy = 14 + dripRng() * (SURFACE_Y - f.fishY) * 0.8;
      ctx.beginPath();
      ctx.arc(f.fishX + dx, f.fishY + dy, 1.5 + dripRng() * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    drawFish(ctx, f.species, f.fishX, f.fishY, fishSizeFor(f), f.fishDir,
      f.wiggle, { mouthOpen: 0.7 });
  }
}

function drawLeap(ctx, world) {
  if (!world.leap) return;
  const leap = world.leap;
  const t = leap.t;
  const x = lerp(leap.fromX, leap.toX, t);
  const peak = leap.grand ? 205 : leap.fight ? 118 : 175;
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
