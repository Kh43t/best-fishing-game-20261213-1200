// Lantern Tide — logbook and shop panels. Both float over the live bay
// with translucent backing so the water, line and fish stay visible
// behind them. Buying and selling live here too, since the shop panel
// is their only caller besides the keyboard shortcuts in game.js.

import { VIEW, UPGRADES, RARITY, SPECIAL_BAITS } from "./config.js";
import { SPECIES, speciesById } from "./species.js";
import { drawFish } from "./fishart.js";
import { toast, saveGame } from "./world.js";
import { sfx } from "./audio.js";

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function text(ctx, str, x, y, size, color = "#ffffff", align = "left", weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function panelBox(ctx, x, y, w, h, title, subtitle) {
  ctx.fillStyle = "rgba(8,24,42,0.88)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,138,0.65)";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  text(ctx, title, x + 34, y + 42, 36, "#ffd98a", "left", 900);
  if (subtitle) text(ctx, subtitle, x + w - 34, y + 42, 19, "#cfe4f5", "right", 600);
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 30, y + 72); ctx.lineTo(x + w - 30, y + 72); ctx.stroke();
}

export function drawPanel(ctx, world) {
  if (world.panel === "log") drawLogbook(ctx, world);
  if (world.panel === "shop") drawShop(ctx, world);
}

// --- logbook -----------------------------------------------------------------

function todayBySpecies(world) {
  const rows = new Map();
  for (const caught of world.today) {
    if (!rows.has(caught.speciesId)) {
      rows.set(caught.speciesId, { species: speciesById(caught.speciesId), count: 0, weight: 0, value: 0, best: 0 });
    }
    const row = rows.get(caught.speciesId);
    row.count += 1;
    row.weight += caught.weight;
    row.value += caught.value;
    row.best = Math.max(row.best, caught.weight);
  }
  return [...rows.values()].sort((a, b) => b.value - a.value);
}

function drawLogbook(ctx, world) {
  const x = 300;
  const y = 92;
  const w = 800;
  const h = 548;
  panelBox(ctx, x, y, w, h, "Logbook", `Day ${world.day} · press L to close`);

  const rows = todayBySpecies(world);
  const totalWeight = world.today.reduce((s, c) => s + c.weight, 0);
  const totalValue = world.today.reduce((s, c) => s + c.value, 0);

  if (rows.length === 0) {
    text(ctx, "Nothing caught yet today.", x + w / 2, y + 210, 26, "#cfe4f5", "center");
    text(ctx, "The bay is full of opinions. Go and collect a few.",
      x + w / 2, y + 250, 19, "rgba(207,228,245,0.8)", "center", 600);
  }

  rows.slice(0, 8).forEach((row, i) => {
    const ry = y + 104 + i * 44;
    if (i % 2 === 0) {
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.beginPath(); ctx.roundRect(x + 24, ry - 21, w - 48, 42, 10); ctx.fill();
    }
    if (row.species.rarity >= 4) {
      ctx.strokeStyle = "rgba(255,209,102,0.75)";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(x + 24, ry - 21, w - 48, 42, 10); ctx.stroke();
    }
    drawFish(ctx, row.species, x + 102, ry, 44, 1, world.time * 5 + i);
    text(ctx, row.species.name, x + 140, ry - 9, 20, "#ffffff");
    const stars = "★".repeat(row.species.rarity + 1);
    const record = world.records[row.species.id];
    const recordTag = record ? `  ·  ♛ record ${record.toFixed(1)} kg` : "";
    text(ctx, `${stars} ${RARITY[row.species.rarity].label}${recordTag}`, x + 140, ry + 13, 14.5,
      RARITY[row.species.rarity].color, "left", 600);
    text(ctx, `x${row.count}`, x + 438, ry, 20, "#dff2ff", "center");
    text(ctx, `${row.weight.toFixed(1)} kg`, x + 522, ry, 20, "#dff2ff", "center");
    text(ctx, `best ${row.best.toFixed(1)} kg`, x + 624, ry, 16,
      "rgba(207,228,245,0.85)", "center", 600);
    text(ctx, `${row.value}¢`, x + w - 44, ry, 21, "#ffd166", "right");
  });

  const footY = y + h - 84;
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath(); ctx.moveTo(x + 30, footY - 26); ctx.lineTo(x + w - 30, footY - 26); ctx.stroke();
  text(ctx,
    `Today's haul: ${world.today.length} fish · ${totalWeight.toFixed(1)} kg · ${totalValue} coins`,
    x + w / 2, footY + 4, 25, "#ffe9c4", "center", 900);

  const seen = SPECIES.filter((s) => world.records[s.id]).length;
  text(ctx, `Species recorded: ${seen} / ${SPECIES.length}   ·   Lifetime catches: ${world.lifetimeCaught}   ·   Best combo: x${world.bestCombo}`,
    x + w / 2, footY + 40, 16.5, "rgba(207,228,245,0.9)", "center", 600);
}

// --- shop ----------------------------------------------------------------------

const SHOP = { x: 300, y: 84, w: 800, h: 580, rowH: 56, firstRowY: 166, baitRowH: 52 };

function baitHeaderY() { return SHOP.y + 354; }
function baitRowY(i) { return SHOP.y + 384 + i * SHOP.baitRowH; }

function drawBaitIcon(ctx, icon, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = "round";
  if (icon === "lure") {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 26);
    glow.addColorStop(0, "rgba(255,209,102,0.65)");
    glow.addColorStop(1, "rgba(255,209,102,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.ellipse(-2, 0, 15, 8, -0.35, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c9932b";
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(10, -5); ctx.quadraticCurveTo(20, 2, 13, 12); ctx.stroke();
    ctx.fillStyle = "#3a2408";
    ctx.beginPath(); ctx.arc(-10, -3, 2.6, 0, Math.PI * 2); ctx.fill();
  } else {
    // A glass jar with two pale moths fluttering inside.
    ctx.strokeStyle = "rgba(190,230,255,0.9)";
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.roundRect(-13, -16, 26, 34, 6); ctx.stroke();
    ctx.fillStyle = "#8a6238";
    ctx.fillRect(-14, -21, 28, 7);
    ctx.fillStyle = "rgba(240,248,255,0.95)";
    for (const [mx, my] of [[-5, -4], [6, 7]]) {
      ctx.beginPath(); ctx.ellipse(mx - 5, my, 6, 3.4, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(mx + 5, my, 6, 3.4, 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(mx, my + 2, 2.2, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawShop(ctx, world) {
  const { x, y, w, h } = SHOP;
  const haul = world.today.reduce((s, c) => s + (c.sold ? 0 : c.value), 0);
  const haulKg = world.today.reduce((s, c) => s + (c.sold ? 0 : c.weight), 0);
  panelBox(ctx, x, y, w, h, "Dock Shop", `You have ${world.coins} coins · B to close`);

  UPGRADES.forEach((upgrade, i) => {
    const ry = y + SHOP.firstRowY - 74 + i * SHOP.rowH;
    const level = world.upgrades[upgrade.id];
    const maxed = level >= 3;
    const price = maxed ? null : upgrade.prices[level];
    const afford = !maxed && world.coins >= price;
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath(); ctx.roundRect(x + 24, ry - 26, w - 48, 52, 12); ctx.fill();

    drawUpgradeIcon(ctx, upgrade.icon, x + 70, ry, level);
    text(ctx, `${i + 1}  ${upgrade.name}`, x + 112, ry - 12, 22, "#ffffff");
    text(ctx, upgrade.effect, x + 112, ry + 13, 15.5, "rgba(207,228,245,0.9)", "left", 600);

    // Level pips.
    for (let pip = 0; pip < 3; pip++) {
      ctx.fillStyle = pip < level ? "#ffd166" : "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.roundRect(x + 470 + pip * 34, ry - 9, 26, 18, 5);
      ctx.fill();
    }
    text(ctx, `Lv ${level}`, x + 586, ry, 17, "#cfe4f5", "left", 600);

    // Price button.
    const bx = x + w - 168;
    ctx.fillStyle = maxed ? "rgba(110,230,150,0.25)" : afford ? "#ffb35c" : "rgba(255,255,255,0.14)";
    ctx.beginPath(); ctx.roundRect(bx, ry - 21, 132, 42, 12); ctx.fill();
    text(ctx, maxed ? "MAXED" : `${price} coins`, bx + 66, ry + 1, 20,
      maxed ? "#a8f0c0" : afford ? "#3a2408" : "rgba(230,240,250,0.65)", "center", 900);
  });

  // Special baits: consumable charges. The equipped one glows; buying
  // adds charges and equips it, Q cycles what is on the hook.
  text(ctx, "SPECIAL BAITS — one charge per cast, Q to equip", x + 36, baitHeaderY(), 15,
    "#ffd98a", "left", 900);
  SPECIAL_BAITS.forEach((bait, i) => {
    const ry = baitRowY(i);
    const charges = world.specialBaits[bait.id] ?? 0;
    const equipped = world.activeBait === bait.id;
    const afford = world.coins >= bait.price;
    ctx.fillStyle = equipped ? "rgba(255,209,102,0.16)" : "rgba(255,255,255,0.05)";
    ctx.beginPath(); ctx.roundRect(x + 24, ry - 24, w - 48, 48, 12); ctx.fill();
    if (equipped) {
      ctx.strokeStyle = "rgba(255,209,102,0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x + 24, ry - 24, w - 48, 48, 12); ctx.stroke();
    }
    drawBaitIcon(ctx, bait.icon, x + 70, ry);
    text(ctx, `${i + 6}  ${bait.name}${equipped ? "  ◆ ON HOOK" : ""}`, x + 112, ry - 11, 21,
      equipped ? "#ffd166" : "#ffffff");
    text(ctx, bait.effect, x + 112, ry + 13, 15, "rgba(207,228,245,0.9)", "left", 600);
    text(ctx, charges > 0 ? `x${charges} casts` : "none owned", x + w - 182, ry, 17,
      charges > 0 ? "#a8f0c0" : "rgba(207,228,245,0.6)", "right", 700);
    const bx = x + w - 168;
    ctx.fillStyle = afford ? "#ffd166" : "rgba(255,255,255,0.14)";
    ctx.beginPath(); ctx.roundRect(bx, ry - 20, 132, 40, 12); ctx.fill();
    text(ctx, `${bait.price} coins`, bx + 66, ry + 1, 19,
      afford ? "#3a2408" : "rgba(230,240,250,0.65)", "center", 900);
  });

  // Sell row + day summary.
  const sy = y + h - 66;
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath(); ctx.moveTo(x + 30, sy - 34); ctx.lineTo(x + w - 30, sy - 34); ctx.stroke();
  text(ctx, `Today: ${world.today.length} fish · ${haulKg.toFixed(1)} kg in the bucket`,
    x + 36, sy + 2, 19, "#dff2ff");
  const sellW = 300;
  ctx.fillStyle = haul > 0 ? "#6fe096" : "rgba(255,255,255,0.14)";
  ctx.beginPath(); ctx.roundRect(x + w - sellW - 36, sy - 26, sellW, 54, 14); ctx.fill();
  text(ctx, haul > 0 ? `Sell haul  +${haul} coins` : "Bucket is empty",
    x + w - sellW / 2 - 36, sy + 2, 22, haul > 0 ? "#0d3319" : "rgba(230,240,250,0.65)",
    "center", 900);
  text(ctx, "Keys 1-5 upgrades · 6-7 special baits · Q equips · R sells the haul",
    x + w / 2, y + h - 20, 15.5, "rgba(207,228,245,0.8)", "center", 600);
}

function drawUpgradeIcon(ctx, icon, x, y, level) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#ffd98a";
  ctx.fillStyle = "#ffd98a";
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  if (icon === "rod") {
    ctx.beginPath();
    ctx.moveTo(-18, 16);
    ctx.quadraticCurveTo(2, -8, 20, -20);
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, -20); ctx.lineTo(20, -2); ctx.stroke();
    ctx.fillStyle = "#e2483a";
    ctx.beginPath(); ctx.arc(20, 2, 4, 0, Math.PI * 2); ctx.fill();
  } else if (icon === "reel") {
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -10); ctx.lineTo(19, -19); ctx.stroke();
    ctx.beginPath(); ctx.arc(20, -20, 4, 0, Math.PI * 2); ctx.fill();
  } else if (icon === "line") {
    ctx.beginPath();
    ctx.moveTo(-18, -14);
    ctx.bezierCurveTo(-4, 10, 6, -16, 18, 8);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(18, 12, 4, 0, Math.PI * 2); ctx.fill();
  } else if (icon === "bait") {
    ctx.beginPath();
    ctx.ellipse(0, 2, 17, 10, -0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, -2); ctx.lineTo(23, -12); ctx.lineTo(23, 8); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#0a1c30";
    ctx.beginPath(); ctx.arc(-9, -1, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (icon === "lantern") {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 30 + level * 6);
    glow.addColorStop(0, "rgba(255,205,110,0.55)");
    glow.addColorStop(1, "rgba(255,205,110,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 30 + level * 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd98a";
    ctx.fillRect(-8, -13, 16, 26);
    ctx.strokeRect(-8, -13, 16, 26);
    ctx.beginPath();
    ctx.moveTo(-11, -13); ctx.lineTo(0, -21); ctx.lineTo(11, -13);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// --- transactions ---------------------------------------------------------------

export function buyUpgrade(world, id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  const level = world.upgrades[id];
  if (level >= 3) {
    toast(world, `${upgrade.name} is already maxed`, 1.8);
    sfx.denied();
    return;
  }
  const price = upgrade.prices[level];
  if (world.coins < price) {
    toast(world, `Need ${price} coins for ${upgrade.name} — sell your haul first`, 2.4);
    sfx.denied();
    return;
  }
  world.coins -= price;
  world.upgrades[id] = level + 1;
  toast(world, `${upgrade.name} upgraded to Lv ${level + 1}`, 2.4);
  sfx.buy();
  saveGame(world);
}

export function buySpecialBait(world, id) {
  const bait = SPECIAL_BAITS.find((b) => b.id === id);
  if (!bait) return;
  if (world.coins < bait.price) {
    toast(world, `Need ${bait.price} coins for ${bait.name} — sell your haul first`, 2.4);
    sfx.denied();
    return;
  }
  world.coins -= bait.price;
  world.specialBaits[id] = (world.specialBaits[id] ?? 0) + bait.charges;
  world.activeBait = id;
  toast(world, `${bait.name} on the hook (${world.specialBaits[id]} casts)`, 2.6);
  sfx.buy();
  saveGame(world);
}

// Q cycles: none -> golden (if owned) -> moon (if owned) -> none.
export function cycleActiveBait(world) {
  const order = [null, "golden", "moon"].filter(
    (id) => id === null || (world.specialBaits[id] ?? 0) > 0,
  );
  const next = order[(order.indexOf(world.activeBait) + 1) % order.length];
  world.activeBait = next;
  const bait = SPECIAL_BAITS.find((b) => b.id === next);
  toast(world, bait
    ? `${bait.name} equipped — ${world.specialBaits[next]} casts left`
    : "Plain bait on the hook", 2.2);
  sfx.ripple();
  saveGame(world);
}

export function sellHaul(world) {
  const haul = world.today.reduce((s, c) => s + (c.sold ? 0 : c.value), 0);
  if (haul <= 0) {
    toast(world, "The bucket is empty — catch something first", 2);
    sfx.denied();
    return;
  }
  world.coins += haul;
  // Sold fish leave the bucket but stay in the logbook totals for the
  // day, so mark them rather than deleting the record.
  for (const caught of world.today) caught.sold = true;
  toast(world, `Sold the haul for ${haul} coins`, 2.6);
  sfx.coin();
  saveGame(world);
}

export function handlePanelClick(world, mx, my) {
  if (world.panel !== "shop") return;
  const { x, y, w, h } = SHOP;
  UPGRADES.forEach((upgrade, i) => {
    const ry = y + SHOP.firstRowY - 74 + i * SHOP.rowH;
    if (mx >= x + w - 168 && mx <= x + w - 36 && my >= ry - 24 && my <= ry + 24) {
      buyUpgrade(world, upgrade.id);
    }
  });
  SPECIAL_BAITS.forEach((bait, i) => {
    const ry = baitRowY(i);
    if (my < ry - 24 || my > ry + 24) return;
    if (mx >= x + w - 168 && mx <= x + w - 36) {
      buySpecialBait(world, bait.id);
    } else if (mx >= x + 24 && mx < x + w - 168
      && (world.specialBaits[bait.id] ?? 0) > 0) {
      world.activeBait = world.activeBait === bait.id ? null : bait.id;
      toast(world, world.activeBait ? `${bait.name} on the hook` : "Plain bait on the hook", 2);
      sfx.ripple();
      saveGame(world);
    }
  });
  const sy = y + h - 66;
  if (mx >= x + w - 336 && mx <= x + w - 36 && my >= sy - 26 && my <= sy + 28) {
    sellHaul(world);
  }
  void VIEW;
}
