// CALDERA CATCH — heads-up display: status pills, spot tabs, quest and
// market chips, power/tension meters, bite and counter prompts, the
// caught card, title screen and the cinematic cover treatment. Numbers
// are big and high-contrast so they survive a contact-sheet thumbnail.

import {
  VIEW, PHASE_LABEL, WEATHER_LABEL, SPOTS, RARITY, QUESTS,
  isPrismHour, marketMult, specialBaitById, clamp,
} from "./config.js";
import { spotOf } from "./world.js";

export const SPOT_TABS = SPOTS.map((spot, i) => ({
  spot, x: 24 + i * 172, y: 16, w: 160, h: 44,
}));

const SWEET = { lo: 66, hi: 84 };

function pill(ctx, x, y, w, h, fill = "rgba(4,52,78,0.78)") {
  ctx.fillStyle = fill;
  ctx.strokeStyle = "rgba(160,240,255,0.55)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, { size = 17, weight = 700, color = "#ffffff", align = "left" } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, world) {
  if (world.cinematic) {
    drawCinematic(ctx, world);
    return;
  }
  if (world.mode === "title") return;

  // Spot tabs (clickable, keys 1-3).
  for (const tab of SPOT_TABS) {
    const active = SPOTS[world.spotIndex].id === tab.spot.id;
    pill(ctx, tab.x, tab.y, tab.w, tab.h, active ? "rgba(255,107,74,0.92)" : "rgba(4,52,78,0.78)");
    text(ctx, `${tab.spot.key} ${tab.spot.short}`, tab.x + tab.w / 2, tab.y + tab.h / 2 + 1,
      { size: 17.5, weight: 800, align: "center" });
  }

  // Right status cluster: coins, phase/weather, market.
  const rx = VIEW.width - 24;
  pill(ctx, rx - 196, 16, 196, 44, "rgba(90,62,4,0.85)");
  text(ctx, `◉ ${world.coins} coins`, rx - 98, 39, { size: 20, weight: 800, color: "#ffe14d", align: "center" });
  pill(ctx, rx - 452, 16, 244, 44);
  text(ctx, `Day ${world.day} · ${PHASE_LABEL[world.phase]}`, rx - 330, 39,
    { size: 17.5, weight: 800, align: "center" });
  pill(ctx, rx - 452, 68, 244, 38);
  const mult = marketMult(world);
  text(ctx, `${WEATHER_LABEL[world.weather]} · Market x${mult.toFixed(2)}`, rx - 330, 88,
    { size: 15.5, weight: 700, color: mult >= 1.4 ? "#ffe14d" : "#dff6ff", align: "center" });
  if (world.activeBait) {
    const bait = specialBaitById(world.activeBait);
    pill(ctx, rx - 196, 68, 196, 38, "rgba(122,32,92,0.85)");
    text(ctx, `${bait.name} x${world.baitStock[bait.id]}`, rx - 98, 88,
      { size: 15.5, weight: 800, color: "#ffd9ec", align: "center" });
  }

  // Quest chip under the spot tabs (hidden while a panel is open so it
  // never bleeds through the panel backing).
  if (!world.panel) {
    const quest = QUESTS[world.quest.idx];
    pill(ctx, 24, 68, 516, 38, world.quest.done ? "rgba(18,110,70,0.88)" : "rgba(4,52,78,0.78)");
    text(ctx, world.quest.done
      ? `✓ Quest done — ${quest.text}`
      : `Quest: ${quest.text}  ${world.quest.progress}/${quest.goal}  (+${quest.reward})`,
    42, 88, { size: 16, weight: 700 });
  }

  // Event banners: Prism Hour and the vent state.
  let bannerY = 118;
  if (!world.panel && isPrismHour(world)) {
    pill(ctx, VIEW.width / 2 - 252, bannerY, 504, 42, "rgba(122,32,92,0.88)");
    text(ctx, "🌈 PRISM HOUR — catches pay x1.5, rare fish bold!", VIEW.width / 2, bannerY + 22,
      { size: 18, weight: 800, color: "#ffe9f8", align: "center" });
    bannerY += 50;
  }
  if (!world.panel && world.vent.state === "erupting") {
    pill(ctx, VIEW.width / 2 - 252, bannerY, 504, 42, "rgba(190,52,20,0.92)");
    text(ctx, "♨ VENT RUSH — cast into the bubbles!", VIEW.width / 2, bannerY + 22,
      { size: 19, weight: 800, align: "center" });
  } else if (!world.panel && world.vent.state === "rumbling") {
    pill(ctx, VIEW.width / 2 - 212, bannerY, 424, 38, "rgba(120,90,4,0.88)");
    text(ctx, "♨ The vent is rumbling…", VIEW.width / 2, bannerY + 20,
      { size: 17, weight: 800, color: "#fff3b0", align: "center" });
  }

  if (world.mode === "charge") drawPowerMeter(ctx, world);
  if (world.mode === "bite") drawBitePrompt(ctx, world);
  if (world.mode === "fight" && world.fight) drawFightMeters(ctx, world);
  if (world.mode === "caught" && world.caughtCard) drawCaughtCard(ctx, world);
  if (world.mode === "wait") {
    text(ctx, "…watch the bobber…", VIEW.width / 2, 196,
      { size: 19, weight: 700, color: "rgba(255,255,255,0.92)", align: "center" });
  }
  if (world.mode === "aim" && !world.panel) {
    text(ctx, spotOf(world).blurb, 24, 132, { size: 16, weight: 600, color: "rgba(255,255,255,0.95)" });
  }

  // Centre message and toast.
  if (world.message && world.time < world.message.until) {
    const msg = world.message;
    ctx.save();
    ctx.shadowColor = "rgba(0,40,60,0.65)";
    ctx.shadowBlur = 10;
    text(ctx, msg.text, VIEW.width / 2, 238, { size: 44, weight: 900, color: msg.color, align: "center" });
    if (msg.sub) {
      text(ctx, msg.sub, VIEW.width / 2, 278, { size: 20, weight: 700, align: "center" });
    }
    ctx.restore();
  }
  if (world.toastMsg && world.time < world.toastMsg.until && !world.panel) {
    pill(ctx, VIEW.width / 2 - 330, VIEW.height - 92, 660, 40, "rgba(4,52,78,0.88)");
    text(ctx, world.toastMsg.text, VIEW.width / 2, VIEW.height - 71,
      { size: 16.5, weight: 700, align: "center" });
  }

  // Bottom controls hint (kept clear of the fight/charge meters).
  if (!world.panel && ["aim", "cast", "wait", "bite"].includes(world.mode)) {
    pill(ctx, VIEW.width / 2 - 430, VIEW.height - 44, 860, 34, "rgba(4,42,64,0.72)");
    text(ctx, "Hold SPACE / mouse: charge cast · release in the green sweet spot · SPACE on the ! · hold to reel, A/D counters",
      VIEW.width / 2, VIEW.height - 26, { size: 14.5, weight: 600, color: "#dff6ff", align: "center" });
    text(ctx, "L logbook · B shop · Q bait · 1-3 spot · P pause · M mute",
      VIEW.width / 2, VIEW.height - 62, { size: 13.5, weight: 600, color: "rgba(230,250,255,0.85)", align: "center" });
  }

  if (world.paused) {
    ctx.fillStyle = "rgba(3,32,50,0.62)";
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, "PAUSED", VIEW.width / 2, 320, { size: 58, weight: 900, align: "center" });
    text(ctx, "P or ESC to keep fishing", VIEW.width / 2, 372, { size: 20, weight: 700, align: "center" });
  }
}

function drawPowerMeter(ctx, world) {
  const w = 560;
  const x = VIEW.width / 2 - w / 2;
  const y = VIEW.height - 168;
  pill(ctx, x - 18, y - 44, w + 36, 104, "rgba(4,42,64,0.85)");
  text(ctx, "CAST POWER — release in the green sweet spot!", VIEW.width / 2, y - 20,
    { size: 18, weight: 800, align: "center" });
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, 30, 15);
  ctx.fill();
  // Sweet-spot zone.
  ctx.fillStyle = "#5ff2b0";
  ctx.beginPath();
  ctx.roundRect(x + (SWEET.lo / 100) * w, y, ((SWEET.hi - SWEET.lo) / 100) * w, 30, 8);
  ctx.fill();
  text(ctx, "SWEET", x + ((SWEET.lo + SWEET.hi) / 200) * w, y + 16,
    { size: 13, weight: 900, color: "#06402a", align: "center" });
  // Fill up to current power.
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#2fe8dc");
  grad.addColorStop(0.66, "#ffe14d");
  grad.addColorStop(1, "#ff5a3c");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(16, (world.power / 100) * w), 30, 15);
  ctx.fill();
  text(ctx, `${Math.round(world.power)}%`, VIEW.width / 2, y + 52,
    { size: 20, weight: 900, align: "center" });
}

function drawBitePrompt(ctx, world) {
  const bx = world.bobber.x;
  const bounce = Math.abs(Math.sin(world.time * 10)) * 12;
  ctx.save();
  ctx.fillStyle = "#ffe14d";
  ctx.strokeStyle = "#8a5a00";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(bx, 268 - bounce, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  text(ctx, "!", bx, 270 - bounce, { size: 42, weight: 900, color: "#5c3a00", align: "center" });
  pill(ctx, VIEW.width / 2 - 190, 150, 380, 46, "rgba(190,52,20,0.92)");
  text(ctx, "BITE! Press SPACE!", VIEW.width / 2, 174, { size: 24, weight: 900, align: "center" });
  ctx.restore();
}

function drawFightMeters(ctx, world) {
  const fight = world.fight;
  const w = 620;
  const x = VIEW.width / 2 - w / 2;
  const y = VIEW.height - 176;
  pill(ctx, x - 20, y - 52, w + 40, 128, "rgba(4,42,64,0.88)");
  text(ctx, `${fight.species.name} — ${fight.specimen.weight.toFixed(1)} kg`,
    VIEW.width / 2, y - 28, { size: 21, weight: 900, color: RARITY[fight.species.rarity].color, align: "center" });

  // Tension bar with danger zone.
  const cap = fight.tensionCap;
  const frac = clamp(fight.tension / cap, 0, 1);
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, 28, 14);
  ctx.fill();
  ctx.fillStyle = "rgba(255,60,60,0.55)";
  ctx.beginPath();
  ctx.roundRect(x + w * 0.78, y, w * 0.22, 28, 10);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#2fe8dc");
  grad.addColorStop(0.6, "#ffe14d");
  grad.addColorStop(1, "#ff3c3c");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(18, frac * w), 28, 14);
  ctx.fill();
  text(ctx, frac > 0.78 ? "⚠ EASE OFF — LINE ABOUT TO SNAP!" : "LINE TENSION — hold SPACE to reel, release to cool",
    VIEW.width / 2, y + 15, { size: 15.5, weight: 900, color: frac > 0.78 ? "#ffffff" : "#06303e", align: "center" });

  // Fish stamina bar.
  const sy = y + 40;
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.beginPath();
  ctx.roundRect(x, sy, w, 20, 10);
  ctx.fill();
  ctx.fillStyle = "#5ff2b0";
  ctx.beginPath();
  ctx.roundRect(x, sy, Math.max(12, (fight.stamina / 100) * w), 20, 10);
  ctx.fill();
  text(ctx, `FISH STAMINA ${Math.ceil(fight.stamina)}%`, VIEW.width / 2, sy + 11,
    { size: 13.5, weight: 900, color: "#06402a", align: "center" });

  // Counter-surge prompt.
  if (fight.surgeDir) {
    const key = fight.surgeDir < 0 ? "A" : "D";
    const arrow = fight.surgeDir < 0 ? "◀" : "▶";
    const pulse = 1 + Math.sin(world.time * 14) * 0.06;
    ctx.save();
    ctx.translate(VIEW.width / 2, 196);
    ctx.scale(pulse, pulse);
    pill(ctx, -230, -30, 460, 60, "rgba(190,52,20,0.94)");
    text(ctx, `${arrow} SURGE! Press ${key} ${arrow}`, 0, 2, { size: 30, weight: 900, align: "center" });
    ctx.restore();
  }
}

function drawCaughtCard(ctx, world) {
  const card = world.caughtCard;
  const species = card.species;
  const x = 756;
  const y = 196;
  const w = 452;
  const h = 300;
  ctx.save();
  ctx.fillStyle = "rgba(4,52,78,0.92)";
  ctx.strokeStyle = RARITY[species.rarity].color;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 20);
  ctx.fill();
  ctx.stroke();
  text(ctx, card.hook === "PERFECT" ? "PERFECT HOOK!" : "CAUGHT!", x + w / 2, y + 36,
    { size: 30, weight: 900, color: card.hook === "PERFECT" ? "#ffe14d" : "#ffffff", align: "center" });
  text(ctx, species.name, x + w / 2, y + 82,
    { size: 36, weight: 900, color: RARITY[species.rarity].color, align: "center" });
  text(ctx, `${"★".repeat(species.rarity + 1)} ${RARITY[species.rarity].label}`,
    x + w / 2, y + 116, { size: 19, weight: 800, color: RARITY[species.rarity].color, align: "center" });
  text(ctx, `${card.specimen.weight.toFixed(1)} kg · ${card.specimen.lengthCm} cm`,
    x + w / 2, y + 152, { size: 27, weight: 900, align: "center" });
  const tags = [];
  if (card.prism) tags.push("Prism Hour x1.5");
  if (card.vent) tags.push("Vent Rush");
  if (card.isRecord) tags.push("NEW RECORD!");
  if (card.isNew) tags.push("New species!");
  text(ctx, tags.length ? tags.join(" · ") : species.blurb, x + w / 2, y + 188,
    { size: 16.5, weight: 700, color: "#a8ecff", align: "center" });
  text(ctx, `Worth ${card.value} coins at the Rim Shop`, x + w / 2, y + 226,
    { size: 20, weight: 800, color: "#ffe14d", align: "center" });
  text(ctx, "SPACE to cast again · L logbook · B shop", x + w / 2, y + 264,
    { size: 15.5, weight: 600, color: "#dff6ff", align: "center" });
  ctx.restore();
}

// Cover treatment: huge title, one nameplate, nothing else. The fish is
// the subject; the HUD gets out of the way.
function drawCinematic(ctx, world) {
  ctx.save();
  ctx.shadowColor = "rgba(0,50,80,0.55)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  text(ctx, "CALDERA CATCH", VIEW.width / 2, 74,
    { size: 92, weight: 900, color: "#ffffff", align: "center" });
  ctx.shadowBlur = 8;
  text(ctx, "Fishing the turquoise crater lake", VIEW.width / 2, 132,
    { size: 27, weight: 800, color: "#e8fbff", align: "center" });
  ctx.restore();

  if (world.coverFish) {
    const species = world.coverFish;
    pill(ctx, VIEW.width / 2 - 330, VIEW.height - 104, 660, 76, "rgba(4,52,78,0.88)");
    text(ctx, `★ LEGENDARY ★  ${species.name}`, VIEW.width / 2, VIEW.height - 78,
      { size: 31, weight: 900, color: "#ffe14d", align: "center" });
    text(ctx, "Vent Rush + Prism Hour — the Crownfish breaches!",
      VIEW.width / 2, VIEW.height - 44, { size: 18, weight: 700, color: "#dff6ff", align: "center" });
  }
}

export function drawTitle(ctx, world) {
  if (world.mode !== "title" || world.cinematic) return;
  ctx.save();
  ctx.fillStyle = "rgba(3,42,66,0.34)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.shadowColor = "rgba(0,50,80,0.6)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  text(ctx, "CALDERA CATCH", VIEW.width / 2, 150,
    { size: 104, weight: 900, color: "#ffffff", align: "center" });
  ctx.shadowBlur = 8;
  text(ctx, "Fishing the turquoise crater lake — vent rushes, prism hours, legendary crowns",
    VIEW.width / 2, 218, { size: 23, weight: 800, color: "#e8fbff", align: "center" });
  ctx.restore();

  pill(ctx, VIEW.width / 2 - 400, 268, 800, 196, "rgba(4,52,78,0.9)");
  const lines = [
    "Hold SPACE to charge, release in the green sweet spot to cast.",
    "Press SPACE the instant the ! pops — fast hands hook PERFECT.",
    "Hold to reel, ease off before the line snaps, A/D counters surges.",
    "Cast into an erupting VENT for a rush of rare fish.",
    "Sell the haul when the Mineral Market peaks (Coral Afternoon x1.45).",
    "14 species · 3 spots · logbook, Rim Shop, quests, legendaries.",
  ];
  lines.forEach((line, i) => {
    text(ctx, line, VIEW.width / 2, 300 + i * 29,
      { size: 18.5, weight: 650, color: i === 3 ? "#ffb59d" : "#ffffff", align: "center" });
  });
  const pulse = 1 + Math.sin(world.time * 4) * 0.04;
  ctx.save();
  ctx.translate(VIEW.width / 2, 528);
  ctx.scale(pulse, pulse);
  pill(ctx, -240, -32, 480, 64, "rgba(255,107,74,0.95)");
  text(ctx, "▶  PRESS SPACE TO FISH", 0, 2, { size: 27, weight: 900, align: "center" });
  ctx.restore();
}
