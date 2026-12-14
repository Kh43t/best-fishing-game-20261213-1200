// CALDERA CATCH — heads-up display: status pills, spot tabs, quest and
// market chips, power/tension meters, bite and counter prompts, the
// caught card, title screen and the cinematic cover treatment. Numbers
// are big and high-contrast so they survive a contact-sheet thumbnail.

import {
  VIEW, PHASE_LABEL, WEATHER_LABEL, SPOTS, RARITY, QUESTS,
  isPrismHour, marketMult, specialBaitById, clamp, craterForecast,
} from "./config.js";
import { spotOf, haulWeight } from "./world.js";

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
  // An open panel owns the screen: no HUD pills bleeding out from
  // behind the logbook/shop backing. Panel subtitles carry the
  // numbers (coins, haul, market) instead.
  if (world.panel && !world.paused) return;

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

  drawForecast(ctx, world);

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
    pill(ctx, 368, bannerY, 464, 42, "rgba(122,32,92,0.88)");
    text(ctx, "🌈 PRISM HOUR — catches pay x1.5, rare fish bold!", 600, bannerY + 22,
      { size: 17.5, weight: 800, color: "#ffe9f8", align: "center" });
    bannerY += 50;
  }
  if (!world.panel && world.vent.state === "erupting") {
    pill(ctx, 368, bannerY, 464, 42, "rgba(190,52,20,0.92)");
    text(ctx, "♨ VENT RUSH — cast into the bubbles!", 600, bannerY + 22,
      { size: 19, weight: 800, align: "center" });
  } else if (!world.panel && world.vent.state === "rumbling") {
    pill(ctx, 388, bannerY, 424, 38, "rgba(120,90,4,0.88)");
    text(ctx, "♨ The vent is rumbling…", 600, bannerY + 20,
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
    text(ctx, "Hold SPACE / mouse: charge cast · release in the green sweet spot · SPACE on the ! · A/D or click-hold a side counters surges",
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

// Crater Forecast almanac: the next three phases exactly as the world
// will play them (weather, Mineral Market rate, vent temper, Prism
// Hour). Plan the sell, the special bait and the legendary hunt here.
const PHASE_SHORT = { morning: "First Light", noon: "High Noon", afternoon: "Coral Aft.", night: "Night" };
const WEATHER_SHORT = { clear: "☀ Clear", breeze: "≋ Breeze", steam: "♨ Steam", squall: "🌧 Squall" };
function drawForecast(ctx, world) {
  const x = 884;
  const y = 114;
  const w = 372;
  const h = 98;
  ctx.save();
  ctx.fillStyle = "rgba(4,42,64,0.82)";
  ctx.strokeStyle = "rgba(160,240,255,0.55)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
  text(ctx, "🔭 CRATER FORECAST", x + 16, y + 19,
    { size: 15.5, weight: 900, color: "#a8ecff" });
  text(ctx, "next 3 phases", x + w - 16, y + 19,
    { size: 13, weight: 700, color: "rgba(220,245,255,0.75)", align: "right" });
  craterForecast(world, 3).forEach((fc, i) => {
    const cx = x + 12 + i * 120;
    if (i > 0) {
      ctx.strokeStyle = "rgba(160,240,255,0.3)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - 6, y + 34);
      ctx.lineTo(cx - 6, y + h - 10);
      ctx.stroke();
    }
    text(ctx, `${PHASE_SHORT[fc.phase]}${fc.day > world.day ? " +1d" : ""}${fc.prism ? " 🌈" : ""}`,
      cx + 54, y + 45, { size: 14.5, weight: 900, align: "center" });
    text(ctx, WEATHER_SHORT[fc.weather], cx + 54, y + 65,
      { size: 13.5, weight: 700, color: "#dff6ff", align: "center" });
    text(ctx, `x${fc.market.toFixed(2)}  ${"♨".repeat(fc.ventLevel + 1)}`,
      cx + 54, y + 84,
      { size: 14.5, weight: 900, color: fc.market >= 1.4 ? "#ffe14d" : "#5ff2b0", align: "center" });
  });
  ctx.restore();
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
  const w = 680;
  const x = VIEW.width / 2 - w / 2;
  const y = VIEW.height - 168;
  pill(ctx, x - 22, y - 56, w + 44, 136, "rgba(4,42,64,0.9)");
  text(ctx, `${fight.species.name} — ${fight.specimen.weight.toFixed(1)} kg`,
    VIEW.width / 2, y - 30, { size: 23, weight: 900, color: RARITY[fight.species.rarity].color, align: "center" });

  // Tension bar with danger zone — thick enough to read at a glance.
  const cap = fight.tensionCap;
  const frac = clamp(fight.tension / cap, 0, 1);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, 36, 18);
  ctx.fill();
  ctx.fillStyle = "rgba(255,60,60,0.6)";
  ctx.beginPath();
  ctx.roundRect(x + w * 0.78, y, w * 0.22, 36, 12);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#2fe8dc");
  grad.addColorStop(0.6, "#ffe14d");
  grad.addColorStop(1, "#ff3c3c");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(20, frac * w), 36, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 36, 18);
  ctx.stroke();
  text(ctx, frac > 0.78 ? "⚠ EASE OFF — LINE ABOUT TO SNAP!" : "LINE TENSION — hold SPACE / mouse to reel, release to cool",
    VIEW.width / 2, y + 19, { size: 16.5, weight: 900, color: frac > 0.78 ? "#ffffff" : "#06303e", align: "center" });

  // Fish stamina bar.
  const sy = y + 48;
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.roundRect(x, sy, w, 24, 12);
  ctx.fill();
  ctx.fillStyle = "#5ff2b0";
  ctx.beginPath();
  ctx.roundRect(x, sy, Math.max(14, (fight.stamina / 100) * w), 24, 12);
  ctx.fill();
  text(ctx, `FISH STAMINA ${Math.ceil(fight.stamina)}%`, VIEW.width / 2, sy + 13,
    { size: 14.5, weight: 900, color: "#06402a", align: "center" });

  // Counter-surge prompt: keyboard AND mouse, side named in words.
  if (fight.surgeDir) {
    const left = fight.surgeDir < 0;
    const pulse = 1 + Math.sin(world.time * 14) * 0.05;
    ctx.save();
    ctx.translate(600, 252);
    ctx.scale(pulse, pulse);
    pill(ctx, -272, -34, 544, 68, "rgba(190,52,20,0.95)");
    text(ctx, left ? "◀ SURGE!  A  /  click-hold LEFT ◀" : "▶ SURGE!  D  /  click-hold RIGHT ▶",
      0, 2, { size: 29, weight: 900, align: "center" });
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

// Cover treatment: huge title, the systems named under it, a
// legendary nameplate with today's catch counter, and one forecast
// chip. The fish and the angler are the subjects; every word sells a
// system that is really in the game.
function drawCinematic(ctx, world) {
  ctx.save();
  ctx.shadowColor = "rgba(0,50,80,0.6)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  text(ctx, "CALDERA CATCH", 668, 66,
    { size: 88, weight: 900, color: "#ffffff", align: "center" });
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(4,52,78,0.58)";
  ctx.beginPath();
  ctx.roundRect(340, 98, 656, 76, 22);
  ctx.fill();
  ctx.shadowBlur = 9;
  text(ctx, "18 species · 3 waters · Vent Rush · Prism Hour", 668, 122,
    { size: 27, weight: 900, color: "#e8fbff", align: "center" });
  text(ctx, "living Mineral Market · Crater Forecast almanac", 668, 154,
    { size: 21, weight: 800, color: "#ffe9a8", align: "center" });
  ctx.restore();

  // Mini forecast chip over the lower terraces.
  const next = craterForecast(world, 1)[0];
  pill(ctx, 18, VIEW.height - 100, 238, 76, "rgba(4,42,64,0.88)");
  text(ctx, "🔭 CRATER FORECAST", 137, VIEW.height - 78,
    { size: 15, weight: 900, color: "#a8ecff", align: "center" });
  text(ctx, `${PHASE_SHORT[next.phase]} · x${next.market.toFixed(2)} ${"♨".repeat(next.ventLevel + 1)}`,
    137, VIEW.height - 50, { size: 16, weight: 800, color: "#ffe14d", align: "center" });

  if (world.coverFish) {
    const species = world.coverFish;
    pill(ctx, 272, VIEW.height - 108, 768, 88, "rgba(4,52,78,0.9)");
    text(ctx, `★ LEGENDARY ★  ${species.name} — 9.8 kg`, 656, VIEW.height - 80,
      { size: 33, weight: 900, color: "#ffe14d", align: "center" });
    text(ctx, `Caught today: ${world.catchesToday} · ${haulWeight(world).toFixed(1)} kg · Market x${marketMult(world).toFixed(2)} · Vent Rush + Prism Hour!`,
      656, VIEW.height - 42, { size: 19, weight: 800, color: "#dff6ff", align: "center" });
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
  text(ctx, "18 species · 3 waters · Vent Rush · Prism Hour · living market · forecast almanac",
    VIEW.width / 2, 218, { size: 23, weight: 800, color: "#e8fbff", align: "center" });
  ctx.restore();

  pill(ctx, VIEW.width / 2 - 400, 268, 800, 196, "rgba(4,52,78,0.9)");
  const lines = [
    "Hold SPACE to charge, release in the green sweet spot to cast.",
    "Press SPACE the instant the ! pops — fast hands hook PERFECT.",
    "Hold to reel, ease off before the line snaps; A/D or click-hold a side counters surges.",
    "Cast into an erupting VENT for a rush of rare fish.",
    "Read the Crater Forecast: sell when the Mineral Market peaks (Coral Afternoon x1.45).",
    "18 species · 3 waters · logbook, Rim Shop, quests, 2 gated legendaries.",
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
