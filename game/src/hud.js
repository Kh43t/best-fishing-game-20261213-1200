// Lantern Tide — heads-up display and overlays: the top status bar,
// spot tabs, quest line, power and tension meters, bite and counter
// prompts, the caught card, title screen and pause veil. Text is kept
// large and high-contrast so the game reads in a small thumbnail.

import {
  VIEW, SURFACE_Y, SPOTS, PHASE_LABEL, WEATHER_LABEL, BAIT_NAMES,
  RARITY, clamp, isGoldenHour, specialBaitById,
} from "./config.js";
import { drawFish } from "./fishart.js";

// Clickable spot tabs, shared with game.js input handling.
export const SPOT_TABS = SPOTS.map((spot, i) => ({
  x: 864 + i * 132, y: 54, w: 128, h: 30, spot,
}));

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function pill(ctx, x, y, w, h, fill = "rgba(8,24,40,0.72)") {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = "#ffffff", align = "left", weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillText(str, x + 1.6, y + 1.6);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, world) {
  if (world.mode === "title") return;
  drawTopBar(ctx, world);
  drawQuestLine(ctx, world);
  drawFloatLabel(ctx, world);
  drawHints(ctx, world);
  if (world.mode === "charge") drawPowerMeter(ctx, world);
  if (world.mode === "bite") drawBitePrompt(ctx, world);
  if (world.mode === "fight") drawFightMeters(ctx, world);
  if (world.mode === "caught" && world.caughtCard) drawCaughtCard(ctx, world);
  drawMessage(ctx, world);
  drawToast(ctx, world);
  if (world.paused) drawPaused(ctx);
}

function drawTopBar(ctx, world) {
  // Coins.
  pill(ctx, 16, 14, 150, 40);
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(40, 34, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#c9932b";
  ctx.beginPath(); ctx.arc(40, 34, 7.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, "¢", 40, 35, 13, "#7a5410", "center");
  text(ctx, `${world.coins}`, 60, 35, 22);

  // Caught today.
  pill(ctx, 178, 14, 196, 40);
  text(ctx, `Caught today: ${world.today.length}`, 276, 35, 19, "#dff2ff", "center");

  // Day, phase, weather.
  pill(ctx, 386, 14, 300, 40);
  text(ctx, `Day ${world.day} · ${PHASE_LABEL[world.phase]} · ${WEATHER_LABEL[world.weather]}`,
    536, 35, 19, "#ffe9c4", "center");

  // Bait equipped — a special bait on the hook outshines the plain one.
  const special = specialBaitById(world.activeBait);
  if (special && (world.specialBaits[special.id] ?? 0) > 0) {
    pill(ctx, 698, 14, 162, 40, "rgba(120,80,10,0.88)");
    text(ctx, `◆ ${special.name} x${world.specialBaits[special.id]}`,
      779, 35, 15.5, "#ffd166", "center");
  } else {
    pill(ctx, 698, 14, 162, 40);
    text(ctx, `Bait: ${BAIT_NAMES[world.upgrades.bait]}`, 779, 35, 17, "#c8f0d8", "center");
  }

  // Golden hour banner under the quest line, clear of the angler,
  // the meters and the crab patrolling the sand below.
  if (isGoldenHour(world)) {
    const glow = 0.8 + Math.sin(world.time * 3.4) * 0.13;
    pill(ctx, 16, 142, 252, 30, `rgba(150,92,12,${glow})`);
    text(ctx, "☀ GOLDEN HOUR · pay x1.5", 142, 158, 15, "#fff3d0", "center", 900);
  }

  // Combo flame.
  if (world.combo >= 2) {
    pill(ctx, 16, 62, 170, 34, "rgba(90,40,10,0.78)");
    text(ctx, `Combo x${world.combo}`, 101, 80, 18, "#ffb35c", "center");
  }

  // Spot tabs (also clickable).
  for (let i = 0; i < SPOT_TABS.length; i++) {
    const tab = SPOT_TABS[i];
    const active = i === world.spotIndex;
    pill(ctx, tab.x, tab.y, tab.w, tab.h,
      active ? "rgba(255,179,92,0.92)" : "rgba(8,24,40,0.66)");
    text(ctx, `${tab.spot.key} ${tab.spot.short}`, tab.x + tab.w / 2, tab.y + 16,
      13.5, active ? "#3a2408" : "#cfe4f5", "center");
  }
  text(ctx, "LANTERN TIDE", 1064, 30, 21, "#ffd98a", "center");
}

// The legendary banner: a gold-rimmed nameplate floating over the fish
// while it breaches, so the moment reads even in a thumbnail.
function drawFloatLabel(ctx, world) {
  const label = world.floatLabel;
  if (!label || world.time > label.until) return;
  const remain = label.until - world.time;
  const bob = Math.sin(world.time * 2.6) * 4;
  ctx.save();
  ctx.globalAlpha = clamp(remain / 0.5, 0, 1);
  const w = 300;
  const x = clamp(label.x - w / 2, 360, VIEW.width - w - 12);
  const y = label.y + bob;
  pill(ctx, x, y - 30, w, 58, "rgba(46,30,6,0.88)");
  ctx.strokeStyle = "rgba(255,209,102,0.95)";
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x, y - 30, w, 58, 29); ctx.stroke();
  text(ctx, label.text, x + w / 2, y - 11, 21, "#ffd166", "center", 900);
  text(ctx, label.sub, x + w / 2, y + 14, 19, "#fff6e0", "center", 800);
  ctx.restore();
}

function drawQuestLine(ctx, world) {
  if (!world.quest) return;
  const label = world.questDone
    ? `Quest done: ${world.quest.text} ✓`
    : `Quest: ${world.quest.text}  (${world.quest.progress}/${world.quest.goal})  ·  +${world.quest.reward}¢`;
  ctx.font = `700 15px ${FONT}`;
  const w = ctx.measureText(label).width + 28;
  pill(ctx, 16, 104, w, 32, "rgba(8,24,40,0.62)");
  text(ctx, label, 30, 121, 15, world.questDone ? "#a8f0c0" : "#ffe9c4");
}

function drawHints(ctx, world) {
  if (world.panel) return;
  const hints = {
    aim: "Mouse aim · hold SPACE to charge · Q special bait · L logbook · B shop",
    charge: "Release in the green sweet spot!",
    cast: "…",
    wait: "Wait for the bite — striking early scares the fish",
    bite: "NOW! Press SPACE / click!",
    fight: "Hold SPACE to reel · release to ease tension · A/D counter the darts",
    caught: "SPACE / click to cast again",
  };
  const label = hints[world.mode] || "";
  if (!label) return;
  ctx.font = `700 17px ${FONT}`;
  const w = ctx.measureText(label).width + 36;
  pill(ctx, (VIEW.width - w) / 2, VIEW.height - 40, w, 32, "rgba(8,24,40,0.62)");
  text(ctx, label, VIEW.width / 2, VIEW.height - 23, 17, "#eaf4ff", "center");
  text(ctx, world.muted ? "M sound: off" : "M sound: on", VIEW.width - 16, VIEW.height - 23,
    14, "rgba(220,238,255,0.85)", "right", 600);
}

function drawPowerMeter(ctx, world) {
  const x = 440;
  const y = 118;
  const w = 400;
  const h = 30;
  pill(ctx, x - 14, y - 34, w + 28, 84, "rgba(8,24,40,0.78)");
  text(ctx, "CAST POWER", x + w / 2, y - 16, 17, "#ffe9c4", "center");
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
  // Sweet spot.
  ctx.fillStyle = "rgba(110,230,150,0.75)";
  ctx.fillRect(x + w * 0.6, y, w * 0.26, h);
  // Power fill.
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#6fc3ff");
  grad.addColorStop(0.6, "#ffd166");
  grad.addColorStop(1, "#ff7a5c");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(10, w * world.power), h, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.stroke();
}

function drawBitePrompt(ctx, world) {
  const b = world.bobber;
  if (!b) return;
  const bounce = Math.abs(Math.sin(world.time * 14)) * 10;
  ctx.fillStyle = "#ffd166";
  ctx.strokeStyle = "#7a5410";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(b.x, SURFACE_Y - 74 - bounce, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  text(ctx, "!", b.x, SURFACE_Y - 72 - bounce, 40, "#5c3d08", "center", 900);
  text(ctx, "BITE!", b.x, SURFACE_Y - 118 - bounce, 30, "#ffd166", "center", 900);
}

function meter(ctx, x, y, w, h, frac, zones, label, valueText) {
  pill(ctx, x - 12, y - 30, w + 24, h + 48, "rgba(8,24,40,0.8)");
  text(ctx, label, x, y - 14, 17, "#ffe9c4");
  if (valueText) text(ctx, valueText, x + w, y - 14, 16, "#dff2ff", "right");
  ctx.fillStyle = "rgba(255,255,255,0.13)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.fill();
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + w * from, y, w * (to - from), h);
  }
  const nx = x + w * clamp(frac, 0, 1);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 2;
  ctx.fillRect(nx - 2, y - 3, 4, h + 6);
  ctx.beginPath();
  ctx.moveTo(nx, y + h + 4);
  ctx.lineTo(nx - 8, y + h + 15);
  ctx.lineTo(nx + 8, y + h + 15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.stroke();
}

function drawFightMeters(ctx, world) {
  const f = world.fight;
  meter(ctx, 330, 108, 470, 26, f.tension / 100, [
    [0, 0.08, "rgba(111,195,255,0.55)"],       // slack danger
    [0.08, 0.45, "rgba(110,230,150,0.65)"],    // safe
    [0.45, 0.78, "rgba(255,209,102,0.8)"],     // working hard
    [0.78, 1, "rgba(255,90,70,0.9)"],          // snap zone
  ], "TENSION", f.tension > 82 ? "EASE OFF!" : f.tension < 12 ? "TOO SLACK!" : `${Math.round(f.tension)}%`);

  meter(ctx, 365, 178, 400, 18, f.stamina, [
    [0, 1, "rgba(111,195,255,0.55)"],
  ], `${f.species.name} stamina`, `${f.distance.toFixed(1)} m out`);

  // Counter prompt: a big arrow the player must match with A or D.
  if (f.counter) {
    const dir = f.counter.dir;
    const pulse = 1 + Math.sin(world.time * 16) * 0.07;
    ctx.save();
    ctx.translate(VIEW.width / 2, 262);
    ctx.scale(pulse, pulse);
    pill(ctx, -168, -30, 336, 60, "rgba(120,50,10,0.88)");
    text(ctx, dir < 0 ? "◀◀  PRESS A" : "PRESS D  ▶▶", 0, 1, 32, "#ffe9c4", "center", 900);
    ctx.restore();
  } else if (f.surge?.kind === "dive") {
    pill(ctx, VIEW.width / 2 - 190, 232, 380, 52, "rgba(10,50,80,0.88)");
    text(ctx, "IT DIVES — RELEASE!", VIEW.width / 2, 259, 26, "#bfe6ff", "center", 900);
  } else if (f.surge?.kind === "pull") {
    pill(ctx, VIEW.width / 2 - 170, 232, 340, 52, "rgba(90,30,20,0.85)");
    text(ctx, "IT SURGES!", VIEW.width / 2, 259, 26, "#ffd9c9", "center", 900);
  }
}

function drawCaughtCard(ctx, world) {
  const card = world.caughtCard;
  const species = card.species;
  const w = 470;
  const h = 332;
  const x = (VIEW.width - w) / 2 + 190;
  const y = 138;
  ctx.fillStyle = "rgba(10,28,46,0.92)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = RARITY[species.rarity].color;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  text(ctx, card.hook === "PERFECT" ? "PERFECT CATCH!" : "CAUGHT!", x + w / 2, y + 34,
    30, "#ffd166", "center", 900);
  if (card.isRecord) {
    // A ribbon across the card corner: this one beat your best ever.
    ctx.save();
    ctx.translate(x + w - 86, y + 30);
    ctx.rotate(0.32);
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.roundRect(-92, -16, 184, 32, 8); ctx.fill();
    text(ctx, "♛ NEW RECORD!", 0, 1, 19, "#5c3d08", "center", 900);
    ctx.restore();
  }
  drawFish(ctx, species, x + w / 2, y + 104, 150, 1, world.time * 6, { mouthOpen: 0.4 });
  text(ctx, species.name, x + w / 2, y + 168, 30, "#ffffff", "center", 900);
  const stars = "★".repeat(species.rarity + 1) + "☆".repeat(4 - species.rarity);
  text(ctx, `${stars}  ${RARITY[species.rarity].label}`,
    x + w / 2, y + 198, 20, RARITY[species.rarity].color, "center", 900);
  text(ctx, `${card.weight.toFixed(1)} kg · ${card.lengthCm} cm · ${card.zone} water`,
    x + w / 2, y + 226, 19, "#dff2ff", "center");
  const extras = [];
  if (card.combo > 1) extras.push(`combo x${card.combo}`);
  if (card.hookMult > 1) extras.push("perfect x1.5");
  if (card.goldenMult > 1) extras.push("golden hour x1.5");
  if (card.bait) extras.push(specialBaitById(card.bait)?.name ?? "special bait");
  text(ctx, `Worth ${card.value} coins${extras.length ? "  (" + extras.join(" · ") + ")" : ""}`,
    x + w / 2, y + 256, 19, "#ffe9c4", "center");
  text(ctx, `"${species.blurb}"`, x + w / 2, y + 288, 16, "rgba(210,230,248,0.9)", "center", 600);
  if (species.rarity >= 4) {
    text(ctx, "★ A legend of the bay, in your bucket ★", x + w / 2, y + 312,
      16, "#ffd166", "center", 800);
  }
}

function drawMessage(ctx, world) {
  if (!world.message || world.time > world.message.until) return;
  const remain = world.message.until - world.time;
  ctx.globalAlpha = clamp(remain / 0.4, 0, 1);
  text(ctx, world.message.text, VIEW.width / 2 + 120, 96, 44, world.message.color, "center", 900);
  if (world.message.sub) {
    text(ctx, world.message.sub, VIEW.width / 2 + 120, 132, 20, "#eaf4ff", "center", 600);
  }
  ctx.globalAlpha = 1;
}

function drawToast(ctx, world) {
  if (!world.toast || world.time > world.toast.until) return;
  const remain = world.toast.until - world.time;
  ctx.globalAlpha = clamp(remain / 0.4, 0, 1);
  ctx.font = `700 18px ${FONT}`;
  const w = ctx.measureText(world.toast.text).width + 40;
  pill(ctx, (VIEW.width - w) / 2, 56, w, 38, "rgba(8,24,40,0.82)");
  text(ctx, world.toast.text, VIEW.width / 2, 76, 18, "#ffe9c4", "center");
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = "rgba(6,16,30,0.55)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, "PAUSED", VIEW.width / 2, VIEW.height / 2 - 20, 56, "#ffffff", "center", 900);
  text(ctx, "Press P to keep fishing", VIEW.width / 2, VIEW.height / 2 + 30, 22, "#cfe4f5", "center", 600);
}

export function drawTitle(ctx, world) {
  if (world.mode !== "title") return;
  // Warm vignette so the title sits on the dusk scene, not over a void.
  const grad = ctx.createRadialGradient(640, 330, 120, 640, 360, 760);
  grad.addColorStop(0, "rgba(10,20,40,0.05)");
  grad.addColorStop(1, "rgba(6,14,30,0.55)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  text(ctx, "LANTERN TIDE", 760, 168, 92, "#ffd98a", "center", 900);
  text(ctx, "a dusk fishing game", 760, 226, 28, "#ffe9c4", "center", 600);
  const pulse = 0.75 + Math.sin(world.time * 3.2) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, "Press Enter / Click to cast", 760, 306, 32, "#ffffff", "center", 900);
  ctx.globalAlpha = 1;

  const lines = [
    "Aim with the mouse · hold SPACE to charge, release in the green",
    "Strike on the BITE! · hold to reel, ease off in the red",
    "A / D counters the darts · L logbook · B shop · 1/2/3 spots",
  ];
  pill(ctx, 760 - 330, 348, 660, 108, "rgba(8,24,40,0.66)");
  lines.forEach((line, i) => {
    text(ctx, line, 760, 376 + i * 32, 19, "#dff2ff", "center", 600);
  });
}
