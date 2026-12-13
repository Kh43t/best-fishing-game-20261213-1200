// Lantern Tide — procedural fish. One painter, twelve silhouettes: the
// species table supplies length/height/tail proportions, palette and
// pattern, and this module turns them into a swimming fish with a
// wagging tail, fins, eye, gill and (for two species) whiskers or a
// glowing lure. `size` is the body length in pixels; `dir` is +1 when
// the fish faces right, -1 when it faces left.

export function drawFish(ctx, species, x, y, size, dir = 1, wiggle = 0, opts = {}) {
  const { alpha = 1, silhouette = false, mouthOpen = 0 } = opts;
  const s = species.shape;
  const len = size * s.length;
  const hgt = size * s.height;
  const wag = Math.sin(wiggle) * hgt * 0.16;
  const body = silhouette ? "rgba(8,30,48,0.55)" : species.body;
  const belly = silhouette ? "rgba(8,30,48,0.4)" : species.belly;
  const fin = silhouette ? "rgba(8,30,48,0.5)" : species.fin;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;

  // Tail fin — a forked fan behind the body, swinging with the wag.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * (0.42 + s.tail * 0.7), -hgt * 0.62 + wag,
    -len * (0.42 + s.tail), -hgt * 0.78 + wag * 1.4);
  ctx.quadraticCurveTo(-len * (0.42 + s.tail * 0.55), wag * 0.9,
    -len * (0.42 + s.tail), hgt * 0.78 + wag * 1.4);
  ctx.quadraticCurveTo(-len * (0.42 + s.tail * 0.7), hgt * 0.62 + wag,
    -len * 0.42, 0);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin along the back — a tall sail for the Aurora Sailfin,
  // ribbed and translucent so it glows against the sunset.
  if (species.sail && !silhouette) {
    const sailGrad = ctx.createLinearGradient(0, -hgt * 1.25, 0, -hgt * 0.3);
    sailGrad.addColorStop(0, "rgba(255,158,94,0.92)");
    sailGrad.addColorStop(0.55, "rgba(215,120,210,0.82)");
    sailGrad.addColorStop(1, "rgba(127,232,201,0.75)");
    ctx.fillStyle = sailGrad;
    ctx.beginPath();
    ctx.moveTo(-len * 0.34, -hgt * 0.36);
    ctx.quadraticCurveTo(-len * 0.05, -hgt * 1.28, len * 0.26, -hgt * 0.95);
    ctx.quadraticCurveTo(len * 0.3, -hgt * 0.55, len * 0.24, -hgt * 0.38);
    ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.28, -len * 0.34, -hgt * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,240,220,0.55)";
    ctx.lineWidth = Math.max(1.2, size * 0.014);
    for (let rib = 0; rib < 5; rib++) {
      const rx = len * (-0.24 + rib * 0.12);
      ctx.beginPath();
      ctx.moveTo(rx, -hgt * 0.36);
      ctx.quadraticCurveTo(rx + len * 0.04, -hgt * 0.8, rx + len * 0.1, -hgt * (1.02 - rib * 0.05));
      ctx.stroke();
    }
    ctx.fillStyle = fin;
  } else {
    ctx.beginPath();
    ctx.moveTo(-len * 0.28, -hgt * 0.42);
    ctx.quadraticCurveTo(len * 0.02, -hgt * (0.72 + s.round * 0.18), len * 0.24, -hgt * 0.4);
    ctx.quadraticCurveTo(len * 0.0, -hgt * 0.3, -len * 0.28, -hgt * 0.42);
    ctx.closePath();
    ctx.fill();
  }

  // Body — a plump teardrop, nose at +x.
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.52, 0);
  ctx.bezierCurveTo(len * 0.34, -hgt * (0.34 + s.round * 0.22),
    -len * 0.1, -hgt * 0.52, -len * 0.44, -hgt * 0.14 + wag * 0.4);
  ctx.quadraticCurveTo(-len * 0.5, wag * 0.5, -len * 0.44, hgt * 0.14 + wag * 0.4);
  ctx.bezierCurveTo(-len * 0.1, hgt * 0.52, len * 0.34, hgt * (0.34 + s.round * 0.22),
    len * 0.52, 0);
  ctx.closePath();
  ctx.fill();

  if (!silhouette) drawPattern(ctx, species, len, hgt, wag);

  // Pectoral fin, flapping gently.
  const flap = Math.sin(wiggle * 1.7) * 0.35;
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(len * 0.16, hgt * 0.14);
  ctx.rotate(0.7 + flap);
  ctx.beginPath();
  ctx.ellipse(-len * 0.1, 0, len * 0.13, hgt * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gill curve.
  ctx.strokeStyle = silhouette ? "rgba(0,0,0,0.25)" : "rgba(0,0,0,0.22)";
  ctx.lineWidth = Math.max(1.4, size * 0.02);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, hgt * 0.34, -1.1, 1.1);
  ctx.stroke();

  // Eye — big and readable even in a thumbnail.
  const eyeR = Math.max(2.2, hgt * 0.085);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.12, eyeR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#10222e";
  ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.12, eyeR * 0.58, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(len * 0.4, -hgt * 0.16, eyeR * 0.24, 0, Math.PI * 2); ctx.fill();

  // Mouth.
  ctx.strokeStyle = "rgba(10,30,40,0.55)";
  ctx.lineWidth = Math.max(1.4, size * 0.018);
  ctx.beginPath();
  if (mouthOpen > 0.1) {
    ctx.ellipse(len * 0.47, hgt * 0.06, len * 0.045, hgt * 0.1 * mouthOpen, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(60,20,30,0.8)";
    ctx.fill();
  } else {
    ctx.arc(len * 0.44, hgt * 0.08, len * 0.05, -0.5, 1.2);
    ctx.stroke();
  }

  if (species.whiskers && !silhouette) {
    ctx.strokeStyle = species.stripe;
    ctx.lineWidth = Math.max(1.2, size * 0.014);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, hgt * 0.05);
      ctx.quadraticCurveTo(len * 0.62, hgt * (0.05 + side * 0.16),
        len * 0.7, hgt * (0.02 + side * 0.3) + Math.sin(wiggle * 2 + side) * 2);
      ctx.stroke();
    }
  }

  if (species.lantern) {
    // The Leviathan's namesake: a glowing lure on a stalk.
    const lx = len * 0.72;
    const ly = -hgt * 0.55 + Math.sin(wiggle * 1.3) * hgt * 0.06;
    ctx.strokeStyle = silhouette ? body : species.fin;
    ctx.lineWidth = Math.max(1.6, size * 0.02);
    ctx.beginPath();
    ctx.moveTo(len * 0.34, -hgt * 0.4);
    ctx.quadraticCurveTo(len * 0.58, -hgt * 0.72, lx, ly);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, hgt * 0.55);
    glow.addColorStop(0, "rgba(255,225,150,0.95)");
    glow.addColorStop(0.35, "rgba(255,190,90,0.45)");
    glow.addColorStop(1, "rgba(255,190,90,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, hgt * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(2.5, hgt * 0.09), 0, Math.PI * 2); ctx.fill();
  }

  ctx.restore();
}

function drawPattern(ctx, species, len, hgt, wag) {
  ctx.save();
  // Clip to the body silhouette so stripes never spill into the water.
  ctx.beginPath();
  ctx.moveTo(len * 0.52, 0);
  ctx.bezierCurveTo(len * 0.34, -hgt * 0.56, -len * 0.1, -hgt * 0.52,
    -len * 0.44, -hgt * 0.14 + wag * 0.4);
  ctx.quadraticCurveTo(-len * 0.5, wag * 0.5, -len * 0.44, hgt * 0.14 + wag * 0.4);
  ctx.bezierCurveTo(-len * 0.1, hgt * 0.52, len * 0.34, hgt * 0.56, len * 0.52, 0);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = species.stripe;
  ctx.globalAlpha *= 0.75;

  switch (species.pattern) {
    case "stripe":
      ctx.fillRect(-len * 0.5, -hgt * 0.09, len, hgt * 0.18);
      break;
    case "bars":
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate(len * (0.22 - i * 0.19), 0);
        ctx.rotate(0.18);
        ctx.fillRect(-len * 0.035, -hgt * 0.55, len * 0.07, hgt * 1.1);
        ctx.restore();
      }
      break;
    case "spots": {
      const spots = [[0.18, -0.18], [0.02, 0.1], [-0.16, -0.12], [-0.3, 0.08], [0.3, 0.14], [-0.05, -0.3]];
      for (const [sx, sy] of spots) {
        ctx.beginPath();
        ctx.arc(len * sx, hgt * sy, hgt * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "blotch": {
      const blotches = [[0.1, -0.1, 0.2], [-0.2, 0.12, 0.24], [-0.34, -0.14, 0.16], [0.28, 0.16, 0.14]];
      for (const [sx, sy, r] of blotches) {
        ctx.beginPath();
        ctx.ellipse(len * sx, hgt * sy, hgt * r, hgt * r * 0.7, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "rings":
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = species.stripe;
        ctx.lineWidth = hgt * 0.07;
        ctx.beginPath();
        ctx.arc(len * (0.16 - i * 0.22), 0, hgt * 0.34, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    case "glow": {
      ctx.shadowColor = species.stripe;
      ctx.shadowBlur = 12;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(len * (0.3 - i * 0.14), Math.sin(i * 1.4) * hgt * 0.12,
          Math.max(1.6, hgt * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    default:
      break; // "plain" — the belly gradient is decoration enough
  }
  ctx.restore();
}
