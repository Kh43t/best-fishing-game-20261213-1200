// CALDERA CATCH — logbook and Rim Shop panels. Both float over the live
// lake so the water and vent stay visible behind them. Buying, selling
// and bait cycling live here because the shop panel is their only home.

import {
  UPGRADES, SPECIAL_BAITS, RARITY, BAIT_NAMES, marketMult, specialBaitById,
} from "./config.js";
import { SPECIES } from "./species.js";
import { drawFish } from "./fishart.js";
import { haulValue, haulWeight, saveGame, toast } from "./world.js";
import { sfx } from "./audio.js";

export const PANEL = { x: 226, y: 80, w: 828, h: 580 };

function panelShell(ctx, title, subtitle) {
  const { x, y, w, h } = PANEL;
  ctx.save();
  ctx.fillStyle = "rgba(4,42,64,0.94)";
  ctx.strokeStyle = "rgba(140,240,255,0.75)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 34px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(title, x + 30, y + 42);
  ctx.fillStyle = "#a8ecff";
  ctx.font = "600 17px system-ui, sans-serif";
  ctx.fillText(subtitle, x + 30, y + 74);
  ctx.fillStyle = "#dff6ff";
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("ESC / L / B to close", x + w - 26, y + 42);
  ctx.restore();
}

export function drawPanel(ctx, world) {
  if (world.panel === "log") drawLog(ctx, world);
  else if (world.panel === "shop") drawShop(ctx, world);
}

function drawLog(ctx, world) {
  const recorded = SPECIES.filter((s) => world.log[s.id]?.count > 0).length;
  panelShell(ctx, "Crater Logbook",
    `Species recorded ${recorded}/${SPECIES.length} · Today's haul: ${world.haul.length} fish, ${haulWeight(world).toFixed(1)} kg, ${haulValue(world)} coins`);
  const { x, y, w } = PANEL;
  const colW = (w - 72) / 2;
  SPECIES.forEach((species, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const rx = x + 24 + col * (colW + 24);
    const ry = y + 100 + row * 60;
    const entry = world.log[species.id];
    ctx.save();
    ctx.fillStyle = entry?.count ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.04)";
    ctx.beginPath();
    ctx.roundRect(rx, ry, colW, 52, 12);
    ctx.fill();
    if (entry?.count) {
      drawFish(ctx, species, rx + 52, ry + 27, 58, 1, world.time * 5 + i, {});
    } else {
      ctx.fillStyle = "rgba(220,245,255,0.35)";
      ctx.font = "800 26px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("?", rx + 52, ry + 27);
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = entry?.count ? "#ffffff" : "rgba(220,245,255,0.55)";
    ctx.font = "800 18px system-ui, sans-serif";
    ctx.fillText(entry?.count ? species.name : "Undiscovered", rx + 104, ry + 17);
    ctx.fillStyle = RARITY[species.rarity].color;
    ctx.font = "700 14px system-ui, sans-serif";
    const stars = "★".repeat(species.rarity + 1);
    const record = entry?.count
      ? `${stars} ${RARITY[species.rarity].label} · x${entry.count} · best ${entry.bestKg.toFixed(1)} kg / ${entry.bestCm} cm`
      : `${stars} ${RARITY[species.rarity].label} · not yet caught`;
    ctx.fillText(record, rx + 104, ry + 38);
    ctx.restore();
  });
  ctx.save();
  ctx.fillStyle = "#a8ecff";
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Lifetime: ${world.totalCaught} fish · heaviest ${world.bestKg.toFixed(1)} kg · Day ${world.day}`,
    PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h - 22);
  ctx.restore();
}

// Row geometry shared by the painter and the click handler.
export function shopRows() {
  const { x, y, w } = PANEL;
  const rows = [];
  UPGRADES.forEach((upgrade, i) => {
    rows.push({ kind: "upgrade", id: upgrade.id, key: String(i + 1), x: x + 24, y: y + 98 + i * 56, w: w - 48, h: 48 });
  });
  SPECIAL_BAITS.forEach((bait, i) => {
    rows.push({ kind: "bait", id: bait.id, key: String(i + 6), x: x + 24, y: y + 98 + (5 + i) * 56, w: w - 48, h: 48 });
  });
  rows.push({ kind: "sell", id: "sell", key: "Enter", x: x + 24, y: y + 98 + 7 * 56, w: w - 48, h: 48 });
  return rows;
}

function drawShop(ctx, world) {
  const mult = marketMult(world);
  panelShell(ctx, "Rim Shop",
    `Coins ${world.coins} · Mineral Market x${mult.toFixed(2)} · bait on hook: ${BAIT_NAMES[world.upgrades.bait]}`);
  const rows = shopRows();
  for (const row of rows) {
    ctx.save();
    const isSell = row.kind === "sell";
    ctx.fillStyle = isSell ? "rgba(255,209,102,0.2)" : "rgba(255,255,255,0.09)";
    ctx.strokeStyle = isSell ? "rgba(255,209,102,0.8)" : "rgba(160,230,255,0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(row.x, row.y, row.w, row.h, 12);
    ctx.fill();
    ctx.stroke();
    // Key chip.
    ctx.fillStyle = "#0a5a74";
    ctx.beginPath();
    ctx.roundRect(row.x + 10, row.y + 9, row.key.length > 1 ? 58 : 30, 30, 8);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 16px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(row.key, row.x + 10 + (row.key.length > 1 ? 29 : 15), row.y + 25);
    ctx.textAlign = "left";

    if (row.kind === "upgrade") {
      const upgrade = UPGRADES.find((u) => u.id === row.id);
      const level = world.upgrades[upgrade.id];
      drawIcon(ctx, upgrade.icon, row.x + 92, row.y + 24);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 20px system-ui, sans-serif";
      ctx.fillText(upgrade.name, row.x + 122, row.y + 16);
      ctx.fillStyle = "#a8ecff";
      ctx.font = "600 14.5px system-ui, sans-serif";
      ctx.fillText(upgrade.effect, row.x + 122, row.y + 36);
      // Level pips.
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < level ? "#5ff2b0" : "rgba(255,255,255,0.25)";
        ctx.beginPath();
        ctx.arc(row.x + row.w - 196 + i * 22, row.y + 24, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.textAlign = "right";
      ctx.font = "800 21px system-ui, sans-serif";
      if (level >= 3) {
        ctx.fillStyle = "#5ff2b0";
        ctx.fillText("MAX", row.x + row.w - 20, row.y + 25);
      } else {
        const price = upgrade.prices[level];
        ctx.fillStyle = world.coins >= price ? "#ffe14d" : "#ff8a8a";
        ctx.fillText(`${price} coins`, row.x + row.w - 20, row.y + 25);
      }
    } else if (row.kind === "bait") {
      const bait = specialBaitById(row.id);
      const stock = world.baitStock[bait.id];
      const equipped = world.activeBait === bait.id;
      drawIcon(ctx, bait.icon, row.x + 92, row.y + 24);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 20px system-ui, sans-serif";
      ctx.fillText(`${bait.name}${equipped ? " — ON HOOK" : ""}`, row.x + 122, row.y + 16);
      ctx.fillStyle = "#ffd9ec";
      ctx.font = "600 14.5px system-ui, sans-serif";
      ctx.fillText(bait.effect, row.x + 122, row.y + 36);
      ctx.textAlign = "right";
      ctx.font = "800 19px system-ui, sans-serif";
      ctx.fillStyle = "#dff6ff";
      ctx.fillText(`x${stock} casts`, row.x + row.w - 150, row.y + 25);
      ctx.fillStyle = world.coins >= bait.price ? "#ffe14d" : "#ff8a8a";
      ctx.font = "800 21px system-ui, sans-serif";
      ctx.fillText(`${bait.price} coins`, row.x + row.w - 20, row.y + 25);
    } else {
      const base = haulValue(world);
      const payout = Math.round(base * mult);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 21px system-ui, sans-serif";
      ctx.fillText(`Sell haul — ${world.haul.length} fish, ${haulWeight(world).toFixed(1)} kg`, row.x + 84, row.y + 16);
      ctx.fillStyle = "#ffe9a8";
      ctx.font = "600 14.5px system-ui, sans-serif";
      ctx.fillText(mult >= 1.4
        ? "Market is hot — buyers are fighting over crater fish!"
        : mult < 1
          ? "Market is cold. Waiting for a better phase pays more."
          : "Fair price. Coral Afternoon pays x1.45.", row.x + 84, row.y + 36);
      ctx.textAlign = "right";
      ctx.font = "800 24px system-ui, sans-serif";
      ctx.fillStyle = "#ffe14d";
      ctx.fillText(base > 0 ? `+${payout} coins` : "empty", row.x + row.w - 20, row.y + 25);
    }
    ctx.restore();
  }
  ctx.save();
  ctx.fillStyle = "#a8ecff";
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Q cycles the special bait on your hook · legendaries need their bait, or their weather + a Vent Rush",
    PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h - 20);
  ctx.restore();
}

function drawIcon(ctx, icon, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "#a8ecff";
  ctx.fillStyle = "#a8ecff";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  if (icon === "rod") {
    ctx.beginPath(); ctx.moveTo(-12, 12); ctx.quadraticCurveTo(4, -4, 14, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(14, 2); ctx.stroke();
    ctx.fillStyle = "#ff7a59";
    ctx.beginPath(); ctx.arc(14, 6, 4, 0, Math.PI * 2); ctx.fill();
  } else if (icon === "reel") {
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, -8); ctx.lineTo(15, -15); ctx.stroke();
  } else if (icon === "line") {
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.bezierCurveTo(-4, 8, 4, -14, 14, 4);
    ctx.stroke();
  } else if (icon === "bait") {
    ctx.beginPath(); ctx.ellipse(0, 2, 12, 7, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0a5a74";
    ctx.beginPath(); ctx.arc(6, -1, 2.4, 0, Math.PI * 2); ctx.fill();
  } else if (icon === "visor") {
    ctx.beginPath(); ctx.arc(0, 2, 13, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.fillStyle = "#ff8ae2";
    ctx.beginPath(); ctx.roundRect(-13, -2, 26, 8, 4); ctx.fill();
  } else if (icon === "pearl") {
    const grad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 13);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.55, "#ffd9ec");
    grad.addColorStop(1, "#7b5cff");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
  } else if (icon === "jar") {
    ctx.strokeRect(-9, -12, 18, 24);
    ctx.fillStyle = "#ffe14d";
    ctx.beginPath(); ctx.ellipse(-3, 0, 5, 3, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4, 5, 5, 3, -0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function buyUpgrade(world, id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  const level = world.upgrades[id];
  if (level >= 3) {
    toast(world, `${upgrade.name} is already maxed.`);
    sfx.denied();
    return;
  }
  const price = upgrade.prices[level];
  if (world.coins < price) {
    toast(world, `Need ${price} coins for ${upgrade.name} — sell the haul first.`);
    sfx.denied();
    return;
  }
  world.coins -= price;
  world.upgrades[id] += 1;
  toast(world, `${upgrade.name} upgraded to level ${level + 1}!`);
  sfx.buy();
  saveGame(world);
}

export function buySpecialBait(world, id) {
  const bait = specialBaitById(id);
  if (world.coins < bait.price) {
    toast(world, `Need ${bait.price} coins for ${bait.name}.`);
    sfx.denied();
    return;
  }
  world.coins -= bait.price;
  world.baitStock[id] += bait.charges;
  world.activeBait = id;
  toast(world, `${bait.name} on the hook — ${world.baitStock[id]} casts ready.`);
  sfx.buy();
  saveGame(world);
}

export function cycleActiveBait(world) {
  const options = [null, ...SPECIAL_BAITS.filter((b) => world.baitStock[b.id] > 0).map((b) => b.id)];
  const idx = options.indexOf(world.activeBait);
  world.activeBait = options[(idx + 1) % options.length];
  toast(world, world.activeBait
    ? `${specialBaitById(world.activeBait).name} on the hook (${world.baitStock[world.activeBait]} casts).`
    : "Plain bait on the hook.");
  sfx.buy();
}

export function sellHaul(world) {
  if (!world.haul.length) {
    toast(world, "The creel is empty — catch something first.");
    sfx.denied();
    return;
  }
  const mult = marketMult(world);
  const payout = Math.round(haulValue(world) * mult);
  const count = world.haul.length;
  world.haul = [];
  world.coins += payout;
  toast(world, `Sold ${count} fish at market x${mult.toFixed(2)} for ${payout} coins!`);
  sfx.coin();
  saveGame(world);
}

export function handlePanelClick(world, mx, my) {
  if (world.panel !== "shop") return false;
  for (const row of shopRows()) {
    if (mx >= row.x && mx <= row.x + row.w && my >= row.y && my <= row.y + row.h) {
      if (row.kind === "upgrade") buyUpgrade(world, row.id);
      else if (row.kind === "bait") buySpecialBait(world, row.id);
      else sellHaul(world);
      return true;
    }
  }
  return false;
}
