// CALDERA CATCH — procedural fish painter. One parametric body plan,
// bent by each species' shape numbers, then dressed with its pattern,
// fins and signature extras (crown crest, sail, whiskers, spikes).

// Draw a fish centred at (x, y). `size` is body length in pixels before
// the species' own length multiplier; dir = 1 faces right, -1 left.
// wiggle is a phase in radians that bends the tail and body.
export function drawFish(ctx, species, x, y, size, dir = 1, wiggle = 0, opts = {}) {
  const shape = species.shape;
  const len = size * shape.length;
  const hgt = size * shape.height;
  const bend = Math.sin(wiggle) * hgt * 0.16;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate((opts.angle ?? 0) * dir);
  ctx.globalAlpha = opts.alpha ?? 1;

  if (opts.glow) {
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.78);
    halo.addColorStop(0, "rgba(255,242,170,0.55)");
    halo.addColorStop(1, "rgba(255,242,170,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(0, 0, len * 0.78, hgt * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const noseX = len * 0.5;
  const tailBaseX = -len * 0.38;
  const tailLen = len * shape.tail;
  const tailSwing = Math.sin(wiggle - 0.7) * hgt * 0.42;

  // Tail fin: two lobes fanning from the peduncle.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(tailBaseX, bend * 0.4);
  ctx.quadraticCurveTo(tailBaseX - tailLen * 0.7, -hgt * 0.52 + tailSwing,
    tailBaseX - tailLen, -hgt * 0.6 + tailSwing);
  ctx.quadraticCurveTo(tailBaseX - tailLen * 0.52, tailSwing * 0.7,
    tailBaseX - tailLen, hgt * 0.6 + tailSwing);
  ctx.quadraticCurveTo(tailBaseX - tailLen * 0.7, hgt * 0.52 + tailSwing,
    tailBaseX, bend * 0.4);
  ctx.fill();

  // Sail / crown crest along the back, drawn behind the body so the
  // spikes read as silhouette.
  if (species.sail || species.crown) {
    ctx.fillStyle = species.fin;
    const spikes = species.crown ? 6 : 5;
    ctx.beginPath();
    for (let i = 0; i <= spikes; i++) {
      const t = i / spikes;
      const px = -len * 0.34 + t * len * 0.72;
      const backY = -hgt * (0.34 + 0.2 * Math.sin(t * Math.PI)) + bend * (1 - t);
      const tipY = backY - hgt * (species.crown ? 0.52 : 0.4)
        * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.62);
      if (i === 0) ctx.moveTo(px, backY);
      else ctx.lineTo(px - len * 0.05, backY);
      ctx.lineTo(px, tipY);
    }
    ctx.lineTo(len * 0.4, -hgt * 0.18);
    ctx.closePath();
    ctx.fill();
    if (species.crown) {
      ctx.fillStyle = species.stripe;
      for (let i = 0; i < spikes; i++) {
        const t = (i + 0.5) / spikes;
        const px = -len * 0.34 + t * len * 0.72;
        const py = -hgt * (0.74 + 0.18 * Math.sin(t * Math.PI)) + bend * (1 - t);
        ctx.beginPath();
        ctx.arc(px, py, Math.max(2, size * 0.03), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Body: a plump teardrop, roundness pushing the belly down.
  const bellyDrop = hgt * (0.42 + shape.round * 0.22);
  const backRise = hgt * (0.4 + shape.round * 0.14);
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(noseX, bend * 0.15);
    ctx.bezierCurveTo(len * 0.3, -backRise, -len * 0.08, -backRise * 1.04 + bend,
      tailBaseX, bend * 0.5);
    ctx.bezierCurveTo(-len * 0.1, bellyDrop + bend, len * 0.28, bellyDrop * 0.92,
      noseX, bend * 0.15);
    ctx.closePath();
  };
  const grad = ctx.createLinearGradient(0, -backRise, 0, bellyDrop);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  bodyPath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Pattern and gill curve, clipped to the body.
  ctx.save();
  bodyPath();
  ctx.clip();
  paintPattern(ctx, species, len, hgt, bend, size);
  ctx.strokeStyle = "rgba(10,40,60,0.35)";
  ctx.lineWidth = Math.max(1.5, size * 0.02);
  ctx.beginPath();
  ctx.arc(len * 0.24, bend * 0.2, hgt * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.restore();

  // Pectoral fin, flapping with the wiggle.
  ctx.fillStyle = species.fin;
  ctx.save();
  ctx.translate(len * 0.12, hgt * 0.16);
  ctx.rotate(0.5 + Math.sin(wiggle * 1.4) * 0.35);
  ctx.beginPath();
  ctx.ellipse(-len * 0.09, hgt * 0.1, len * 0.13, hgt * 0.16, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Puffer spikes.
  if (species.spikes) {
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(1.5, size * 0.018);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2;
      const rx = Math.cos(a) * len * 0.42;
      const ry = Math.sin(a) * hgt * 0.54 + bend * 0.4;
      ctx.beginPath();
      ctx.moveTo(rx * 0.86, ry * 0.86);
      ctx.lineTo(rx * 1.08, ry * 1.14);
      ctx.stroke();
    }
  }

  // Catfish whiskers sweeping back from the mouth.
  if (species.whiskers) {
    ctx.strokeStyle = species.stripe;
    ctx.lineWidth = Math.max(1.5, size * 0.02);
    ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(noseX * 0.92, s * hgt * 0.1);
      ctx.quadraticCurveTo(noseX * 0.55, s * hgt * 0.62,
        len * 0.05, s * hgt * 0.5 + Math.sin(wiggle + s) * hgt * 0.08);
      ctx.stroke();
    }
  }

  // Eye and mouth. mouthOpen 0..1 drops the jaw for the bite moment.
  const eyeX = len * 0.34;
  const eyeY = -hgt * 0.14 + bend * 0.15;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, Math.max(2.5, size * 0.046), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#10222e";
  ctx.beginPath();
  ctx.arc(eyeX + size * 0.014, eyeY, Math.max(1.4, size * 0.027), 0, Math.PI * 2);
  ctx.fill();

  const open = opts.mouthOpen ?? 0.15;
  ctx.strokeStyle = "rgba(10,40,60,0.55)";
  ctx.lineWidth = Math.max(1.5, size * 0.018);
  ctx.beginPath();
  ctx.arc(noseX * 0.94, hgt * 0.08, hgt * (0.1 + open * 0.16), -0.4, 1.5);
  ctx.stroke();
  if (open > 0.4) {
    ctx.fillStyle = "rgba(120,30,50,0.85)";
    ctx.beginPath();
    ctx.ellipse(noseX * 0.95, hgt * 0.12, hgt * 0.09, hgt * 0.13 * open, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function paintPattern(ctx, species, len, hgt, bend, size) {
  ctx.fillStyle = species.stripe;
  ctx.strokeStyle = species.stripe;
  if (species.pattern === "stripe") {
    ctx.globalAlpha *= 0.85;
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, bend * 0.5);
    ctx.quadraticCurveTo(0, -hgt * 0.06 + bend * 0.5, len * 0.48, -hgt * 0.02);
    ctx.lineTo(len * 0.48, hgt * 0.14);
    ctx.quadraticCurveTo(0, hgt * 0.12 + bend * 0.5, -len * 0.42, bend * 0.5 + hgt * 0.16);
    ctx.closePath();
    ctx.fill();
  } else if (species.pattern === "bars") {
    ctx.globalAlpha *= 0.5;
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(-len * 0.3 + i * len * 0.2, -hgt * 0.7, len * 0.07, hgt * 1.5);
    }
  } else if (species.pattern === "spots") {
    ctx.globalAlpha *= 0.8;
    const spots = [[-0.28, -0.18], [-0.1, 0.14], [0.08, -0.24], [0.2, 0.08], [-0.2, 0.28], [0.3, -0.3]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(fx * len, fy * hgt + bend * 0.4, size * 0.056, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "rings") {
    ctx.globalAlpha *= 0.75;
    ctx.lineWidth = Math.max(2, size * 0.036);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.05, bend * 0.3, hgt * (0.24 + i * 0.2), 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (species.pattern === "chevron") {
    ctx.globalAlpha *= 0.85;
    ctx.lineWidth = Math.max(2, size * 0.042);
    ctx.lineJoin = "round";
    for (let i = 0; i < 3; i++) {
      const cx = -len * 0.24 + i * len * 0.22;
      ctx.beginPath();
      ctx.moveTo(cx - len * 0.07, -hgt * 0.4);
      ctx.lineTo(cx + len * 0.05, bend * 0.4);
      ctx.lineTo(cx - len * 0.07, hgt * 0.44);
      ctx.stroke();
    }
  } else if (species.pattern === "blotch") {
    ctx.globalAlpha *= 0.45;
    const blobs = [[-0.24, 0.05, 0.16], [0.02, -0.2, 0.13], [0.18, 0.18, 0.11]];
    for (const [fx, fy, fr] of blobs) {
      ctx.beginPath();
      ctx.ellipse(fx * len, fy * hgt, fr * len, fr * hgt * 1.4, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "glow") {
    // A dotted light-line down the flank.
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const gx = -len * 0.36 + t * len * 0.78;
      const gy = Math.sin(t * Math.PI) * -hgt * 0.1 + bend * (1 - t) * 0.6;
      ctx.beginPath();
      ctx.arc(gx, gy, Math.max(1.8, size * 0.031), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
