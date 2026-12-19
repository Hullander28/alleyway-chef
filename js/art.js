/* Alleyway Chef — chunky glossy canvas art */
(function (global) {
  "use strict";

  const AC = global.AC;

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function fillRound(ctx, x, y, w, h, r, fill) {
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function gloss(ctx, x, y, w, h, r) {
    ctx.save();
    roundRect(ctx, x, y, w, h, r);
    ctx.clip();
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, "rgba(255,255,255,0.42)");
    g.addColorStop(0.38, "rgba(255,255,255,0.08)");
    g.addColorStop(1, "rgba(0,0,0,0.16)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  function shadowBlob(ctx, x, y, rx, ry, a) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0," + (a || 0.28) + ")";
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBackdrop(ctx, w, h, region, t) {
    const p = region.palette;
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.5);
    sky.addColorStop(0, p.skyTop);
    sky.addColorStop(1, p.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = p.wallDark;
    ctx.fillRect(0, h * 0.16, w, h * 0.48);

    ctx.save();
    ctx.globalAlpha = 0.42;
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 8; col++) {
        const bx = col * 56 + (row % 2) * 26 - 12;
        const by = h * 0.17 + row * 20;
        ctx.fillStyle = row % 2 ? p.brick : p.wall;
        roundRect(ctx, bx, by, 50, 16, 3);
        ctx.fill();
      }
    }
    ctx.restore();

    drawLantern(ctx, 34, 92, p.lantern, t, 0);
    drawLantern(ctx, w - 34, 98, p.lantern, t, 1.4);
    drawLantern(ctx, w * 0.5, 78, p.neon, t, 0.7);

    const glow = ctx.createRadialGradient(w * 0.5, h * 0.38, 10, w * 0.5, h * 0.38, 180);
    glow.addColorStop(0, p.glow);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h * 0.6);

    const floor = ctx.createLinearGradient(0, h * 0.58, 0, h);
    floor.addColorStop(0, p.floor);
    floor.addColorStop(1, "#0c0908");
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.58, w, h * 0.42);
  }

  function drawLantern(ctx, x, y, color, t, phase) {
    const sway = Math.sin(t * 1.4 + phase) * 3;
    ctx.save();
    ctx.translate(x + sway, y);
    ctx.strokeStyle = "rgba(255,230,180,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(0, -12);
    ctx.stroke();
    const g = ctx.createRadialGradient(-4, -2, 2, 0, 0, 18);
    g.addColorStop(0, "#fff6d0");
    g.addColorStop(0.45, color);
    g.addColorStop(1, "rgba(80,20,10,0.9)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.38)";
    ctx.beginPath();
    ctx.ellipse(-4, -6, 4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEyes(ctx, x, y, mood, blink, scale) {
    const s = scale || 1;
    const open = blink ? 0.12 : 1;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(x - 8 * s, y, 6.2 * s, 7.2 * s * open, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 8 * s, y, 6.2 * s, 7.2 * s * open, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!blink) {
      ctx.fillStyle = "#1a1220";
      const look = mood === "impatient" ? 1.6 : 0;
      ctx.beginPath();
      ctx.arc(x - 7 * s + look, y + 0.8, 3 * s, 0, Math.PI * 2);
      ctx.arc(x + 9 * s + look, y + 0.8, 3 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(x - 8.2 * s, y - 1.8 * s, 1.3 * s, 0, Math.PI * 2);
      ctx.arc(x + 7.8 * s, y - 1.8 * s, 1.3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    if (mood === "impatient") {
      ctx.strokeStyle = "#3a2030";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 14 * s, y - 10 * s);
      ctx.lineTo(x - 3 * s, y - 7 * s);
      ctx.moveTo(x + 14 * s, y - 10 * s);
      ctx.lineTo(x + 3 * s, y - 7 * s);
      ctx.stroke();
    }
  }

  function drawMouth(ctx, x, y, mood) {
    ctx.strokeStyle = "#3a2030";
    ctx.lineWidth = 2.1;
    ctx.lineCap = "round";
    if (mood === "happy") {
      ctx.beginPath();
      ctx.arc(x, y, 7, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else if (mood === "impatient") {
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 2);
      ctx.quadraticCurveTo(x, y - 3, x + 6, y + 2);
      ctx.stroke();
    } else if (mood === "sleepy") {
      ctx.beginPath();
      ctx.arc(x, y + 1, 3.4, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y - 1, 5.5, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }

  function drawChef(ctx, x, y, s, t, bounce) {
    const bob = Math.sin(t * 3.2) * 3 * (bounce || 1);
    const squash = 1 + Math.sin(t * 3.2) * 0.03 * (bounce || 1);
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(s * squash, s / squash);
    shadowBlob(ctx, 0, 58, 34, 9, 0.32);

    ctx.fillStyle = "#2f2422";
    roundRect(ctx, -18, 34, 14, 22, 5);
    ctx.fill();
    roundRect(ctx, 4, 34, 14, 22, 5);
    ctx.fill();
    ctx.fillStyle = "#6a4228";
    roundRect(ctx, -22, 50, 20, 10, 4);
    ctx.fill();
    roundRect(ctx, 2, 50, 20, 10, 4);
    ctx.fill();

    ctx.fillStyle = "#c43b32";
    roundRect(ctx, -26, -4, 52, 42, 14);
    ctx.fill();
    gloss(ctx, -26, -4, 52, 42, 14);

    ctx.fillStyle = "#f3e2c0";
    roundRect(ctx, -18, 6, 36, 36, 9);
    ctx.fill();
    ctx.strokeStyle = "#e0c48a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, 40);
    ctx.stroke();
    ctx.fillStyle = "#e8c98a";
    ctx.beginPath();
    ctx.arc(0, 22, 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f0c2a0";
    ctx.beginPath();
    ctx.ellipse(-24, 10, 8, 10, 0.3, 0, Math.PI * 2);
    ctx.ellipse(24, 10, 8, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f0c2a0";
    ctx.beginPath();
    ctx.ellipse(0, -20, 22, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a2418";
    ctx.beginPath();
    ctx.ellipse(-12, -28, 10, 7, -0.4, 0, Math.PI * 2);
    ctx.ellipse(12, -28, 10, 7, 0.4, 0, Math.PI * 2);
    ctx.ellipse(0, -34, 14, 8, 0, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = "#d1322c";
    ctx.beginPath();
    ctx.ellipse(0, -36, 24, 12, 0, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -48, 18, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4efe6";
    ctx.beginPath();
    ctx.ellipse(0, -34, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    gloss(ctx, -18, -60, 36, 24, 12);

    drawEyes(ctx, 0, -20, "happy", Math.sin(t * 0.7) > 0.97, 1.15);
    drawMouth(ctx, 0, -10, "happy");
    ctx.fillStyle = "rgba(230,90,90,0.38)";
    ctx.beginPath();
    ctx.ellipse(-14, -12, 5, 2.8, 0, 0, Math.PI * 2);
    ctx.ellipse(14, -12, 5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTabby(ctx, x, y, s, t, mood) {
    const bob = Math.sin(t * 2.6 + 1) * 2;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(s, s);
    shadowBlob(ctx, 0, 34, 24, 7, 0.3);

    ctx.fillStyle = "#c9843a";
    ctx.beginPath();
    ctx.ellipse(0, 12, 20, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f0d2a0";
    ctx.beginPath();
    ctx.ellipse(0, 16, 10, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#8a5420";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.quadraticCurveTo(-2, 12, -10, 20);
    ctx.moveTo(8, 3);
    ctx.quadraticCurveTo(14, 12, 8, 21);
    ctx.stroke();

    ctx.fillStyle = "#d49248";
    ctx.beginPath();
    ctx.ellipse(0, -10, 18, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -16);
    ctx.lineTo(-20, -34);
    ctx.lineTo(-4, -22);
    ctx.closePath();
    ctx.moveTo(14, -16);
    ctx.lineTo(20, -34);
    ctx.lineTo(4, -22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f0b0a0";
    ctx.beginPath();
    ctx.moveTo(-13, -18);
    ctx.lineTo(-17, -28);
    ctx.lineTo(-7, -21);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(13, -18);
    ctx.lineTo(17, -28);
    ctx.lineTo(7, -21);
    ctx.fill();

    ctx.fillStyle = "#f3d2a0";
    ctx.beginPath();
    ctx.ellipse(0, -2, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    drawEyes(ctx, 0, -12, mood || "happy", Math.sin(t * 0.9) > 0.975, 1.05);
    ctx.fillStyle = "#e07070";
    ctx.beginPath();
    ctx.ellipse(0, -3, 2.6, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5a3a28";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(-24, -5);
    ctx.moveTo(-12, 1);
    ctx.lineTo(-24, 3);
    ctx.moveTo(12, -2);
    ctx.lineTo(24, -5);
    ctx.moveTo(12, 1);
    ctx.lineTo(24, 3);
    ctx.stroke();

    ctx.strokeStyle = "#c9843a";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(16, 14);
    ctx.quadraticCurveTo(32, 4 + Math.sin(t * 4) * 5, 26, -8);
    ctx.stroke();

    ctx.fillStyle = "#d4a017";
    ctx.beginPath();
    ctx.arc(0, 10, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCustomer(ctx, type, x, y, s, t, mood, patience) {
    const bob = Math.sin(t * 2.4 + x) * 2.2;
    const squash = mood === "happy" ? 1.08 : mood === "impatient" ? 0.94 : 1;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(s * squash, s / squash);
    shadowBlob(ctx, 0, 62, 28, 8, 0.32);

    if (type === "office") drawOffice(ctx, t, mood);
    else if (type === "biker") drawBiker(ctx, t, mood);
    else if (type === "medic") drawMedic(ctx, t, mood);
    else if (type === "bear") drawBear(ctx, t, mood);
    else if (type === "panda") drawPanda(ctx, t, mood);
    else if (type === "calico") drawCalico(ctx, t, mood);
    else drawTabby(ctx, 0, 10, 1.25, t, mood);

    if (mood === "impatient") {
      ctx.fillStyle = "rgba(230,230,240,0.85)";
      ctx.beginPath();
      ctx.ellipse(22, -34, 8, 6, 0.3, 0, Math.PI * 2);
      ctx.ellipse(32, -42, 6, 4.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (typeof patience === "number") {
      ctx.save();
      ctx.translate(x, y + 70 * s);
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      roundRect(ctx, -26, 0, 52, 7, 3);
      ctx.fill();
      const col = patience > 0.45 ? "#6ee7a8" : patience > 0.22 ? "#ffd166" : "#ff5d5d";
      fillRound(ctx, -26, 0, 52 * clamp(patience, 0, 1), 7, 3, col);
      ctx.restore();
    }
  }

  function drawOffice(ctx, t, mood) {
    ctx.fillStyle = "#243656";
    roundRect(ctx, -20, 22, 40, 36, 10);
    ctx.fill();
    ctx.fillStyle = "#f4f0ea";
    roundRect(ctx, -16, 8, 32, 34, 8);
    ctx.fill();
    ctx.fillStyle = "#2a4a8a";
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(4, 10);
    ctx.lineTo(6, 34);
    ctx.lineTo(0, 40);
    ctx.lineTo(-6, 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e8c2a4";
    ctx.beginPath();
    ctx.ellipse(0, -12, 19, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a2a28";
    ctx.beginPath();
    ctx.ellipse(0, -24, 19, 10, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#2a2420";
    ctx.fillRect(-16, -16, 32, 3);
    drawEyes(ctx, 0, -12, mood === "wait" ? "sleepy" : mood, Math.sin(t) > 0.96, 1.05);
    drawMouth(ctx, 0, -2, mood === "happy" ? "happy" : "sleepy");
    ctx.fillStyle = "#6b4a32";
    roundRect(ctx, 16, 18, 12, 14, 3);
    ctx.fill();
    ctx.fillStyle = "#3a2418";
    ctx.fillRect(18, 15, 8, 4);
  }

  function drawBiker(ctx, t, mood) {
    ctx.fillStyle = "#2a2a32";
    roundRect(ctx, -24, 10, 48, 44, 12);
    ctx.fill();
    gloss(ctx, -24, 10, 48, 44, 12);
    ctx.fillStyle = "#3a6ea5";
    roundRect(ctx, -16, 26, 32, 26, 7);
    ctx.fill();
    ctx.fillStyle = "#e0b090";
    ctx.beginPath();
    ctx.ellipse(0, -12, 20, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4a3020";
    ctx.beginPath();
    ctx.ellipse(0, -24, 20, 12, 0, Math.PI, 0.1);
    ctx.fill();
    ctx.fillStyle = "#6a4030";
    ctx.beginPath();
    ctx.ellipse(0, 2, 14, 10, 0, 0, Math.PI);
    ctx.fill();
    drawEyes(ctx, 0, -14, mood, Math.sin(t * 0.8) > 0.97, 1.1);
    drawMouth(ctx, 0, -3, mood === "impatient" ? "impatient" : "happy");
  }

  function drawMedic(ctx, t, mood) {
    ctx.fillStyle = "#1f4f8a";
    roundRect(ctx, -22, 12, 44, 42, 12);
    ctx.fill();
    ctx.fillStyle = "#dfe8f5";
    ctx.fillRect(-22, 28, 44, 6);
    ctx.fillStyle = "#e8eef8";
    roundRect(ctx, -10, 16, 20, 12, 3);
    ctx.fill();
    ctx.fillStyle = "#d32f2f";
    ctx.fillRect(-2, 17, 4, 10);
    ctx.fillRect(-7, 20, 14, 4);
    ctx.fillStyle = "#f0c8a8";
    ctx.beginPath();
    ctx.ellipse(0, -12, 19, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a2420";
    ctx.beginPath();
    ctx.ellipse(0, -24, 19, 11, 0, Math.PI, 0);
    ctx.fill();
    drawEyes(ctx, 0, -12, mood, Math.sin(t * 1.1) > 0.97, 1.08);
    drawMouth(ctx, 0, -2, "happy");
  }

  function drawBear(ctx, t, mood) {
    ctx.fillStyle = "#c44536";
    roundRect(ctx, -24, 10, 48, 44, 16);
    ctx.fill();
    gloss(ctx, -24, 10, 48, 44, 16);
    ctx.fillStyle = "#8a5a32";
    ctx.beginPath();
    ctx.ellipse(0, -8, 22, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-16, -24, 8, 0, Math.PI * 2);
    ctx.arc(16, -24, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c48a58";
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    drawEyes(ctx, 0, -12, mood, Math.sin(t) > 0.97, 1.1);
    ctx.fillStyle = "#3a2418";
    ctx.beginPath();
    ctx.ellipse(0, -2, 3.4, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawMouth(ctx, 0, 5, mood === "impatient" ? "impatient" : "happy");
  }

  function drawPanda(ctx, t, mood) {
    ctx.fillStyle = "#2f9e6b";
    ctx.beginPath();
    ctx.ellipse(0, 20, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4f1ea";
    ctx.beginPath();
    ctx.ellipse(0, 14, 22, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -10, 20, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a1a1e";
    ctx.beginPath();
    ctx.arc(-15, -24, 8, 0, Math.PI * 2);
    ctx.arc(15, -24, 8, 0, Math.PI * 2);
    ctx.ellipse(-9, -10, 7, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(9, -10, 7, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    drawEyes(ctx, 0, -10, mood, Math.sin(t * 0.9) > 0.97, 1.05);
    ctx.fillStyle = "#1a1a1e";
    ctx.beginPath();
    ctx.ellipse(0, -1, 3.4, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    drawMouth(ctx, 0, 5, "happy");
  }

  function drawCalico(ctx, t, mood) {
    ctx.fillStyle = "#f0a04a";
    roundRect(ctx, -10, -36, 20, 12, 5);
    ctx.fill();
    ctx.fillStyle = "#3d8b6e";
    ctx.fillRect(-12, -26, 24, 6);
    ctx.fillStyle = "#f2e6d0";
    ctx.beginPath();
    ctx.ellipse(0, 14, 19, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -10, 18, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e08a3a";
    ctx.beginPath();
    ctx.ellipse(-9, -12, 7, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a3a40";
    ctx.beginPath();
    ctx.ellipse(9, -8, 6, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f2e6d0";
    ctx.beginPath();
    ctx.moveTo(-14, -16);
    ctx.lineTo(-20, -32);
    ctx.lineTo(-4, -20);
    ctx.moveTo(14, -16);
    ctx.lineTo(20, -32);
    ctx.lineTo(4, -20);
    ctx.fill();
    drawEyes(ctx, 0, -10, mood, Math.sin(t * 1.2) > 0.97, 1.05);
    ctx.fillStyle = "#e07070";
    ctx.beginPath();
    ctx.ellipse(0, -2, 2.3, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
    drawMouth(ctx, 0, 4, mood === "impatient" ? "impatient" : "happy");
  }

  function drawOrderBubble(ctx, x, y, order, vip, chili) {
    const icons = order.needed;
    const w = 22 + icons.length * 28;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = vip ? "#ffe08a" : chili ? "#ffd0c4" : "#fffaf2";
    ctx.strokeStyle = vip ? "#d4a017" : chili ? "#e85d4c" : "rgba(80,50,30,0.28)";
    ctx.lineWidth = 2.4;
    roundRect(ctx, -w / 2, -24, w, 40, 16);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, 16);
    ctx.lineTo(0, 26);
    ctx.lineTo(7, 16);
    ctx.closePath();
    ctx.fill();
    ctx.font = "20px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    icons.forEach(function (item, i) {
      const ix = -((icons.length - 1) * 28) / 2 + i * 28;
      ctx.globalAlpha = item.done ? 0.28 : 1;
      ctx.fillText(item.icon, ix, -4);
    });
    ctx.globalAlpha = 1;
    if (vip) {
      ctx.font = "13px sans-serif";
      ctx.fillText("⭐", w / 2 - 10, -16);
    }
    if (chili) {
      ctx.font = "13px sans-serif";
      ctx.fillText("🌶️", -w / 2 + 10, -16);
    }
    ctx.restore();
  }

  function drawStation(ctx, station, x, y, w, h, t) {
    ctx.save();
    shadowBlob(ctx, x + w / 2, y + h - 2, w * 0.42, 8, 0.28);
    const body = ctx.createLinearGradient(x, y, x, y + h);
    if (station.kind === "fryer") {
      body.addColorStop(0, "#e4e9f2");
      body.addColorStop(1, "#8b93a3");
    } else if (station.kind === "blender" || station.kind === "blender2") {
      body.addColorStop(0, "#f7fbff");
      body.addColorStop(1, "#9ec4e0");
    } else if (station.kind === "oven") {
      body.addColorStop(0, "#d4784a");
      body.addColorStop(1, "#6a3018");
    } else if (station.kind === "pot") {
      body.addColorStop(0, "#7a8494");
      body.addColorStop(1, "#2f3640");
    } else if (station.kind === "bowl" || station.kind === "prep") {
      body.addColorStop(0, "#f3e2c0");
      body.addColorStop(1, "#c4a06a");
    } else {
      body.addColorStop(0, "#5a5e68");
      body.addColorStop(1, "#23262e");
    }
    fillRound(ctx, x, y, w, h, 16, body);
    gloss(ctx, x, y, w, h, 16);

    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "bold 12px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(station.name, x + w / 2, y + 16);

    if (station.kind === "grill" || station.kind === "oven") {
      ctx.strokeStyle = "rgba(255,160,60,0.6)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 30 + i * 8);
        ctx.lineTo(x + w - 12, y + 30 + i * 8);
        ctx.stroke();
      }
      if (station.slots.some(function (s) { return s.item; })) {
        for (let i = 0; i < 6; i++) {
          const sx = x + 16 + ((t * 46 + i * 18) % (w - 32));
          const sy = y + h - 20 - ((t * 34 + i * 11) % 18);
          ctx.fillStyle = i % 2 ? "#ffd166" : "#ff6b4a";
          ctx.fillRect(sx, sy, 2.4, 2.4);
        }
      }
    }

    if (station.kind === "fryer") {
      ctx.fillStyle = "#e0b040";
      roundRect(ctx, x + 10, y + 28, w - 20, h - 42, 10);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      for (let i = 0; i < 7; i++) {
        const bx = x + 18 + ((i * 17 + t * 22) % (w - 36));
        const by = y + 40 + ((i * 13 + t * 28) % (h - 60));
        ctx.beginPath();
        ctx.arc(bx, by, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (station.kind === "blender" || station.kind === "blender2") {
      ctx.fillStyle = "rgba(120, 210, 255, 0.4)";
      roundRect(ctx, x + w * 0.28, y + 26, w * 0.44, h - 44, 8);
      ctx.fill();
      if (station.slots.some(function (s) { return s.item && s.item.state === "cooking"; })) {
        ctx.strokeStyle = "rgba(255,255,255,0.7)";
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h * 0.55, 10, t * 10, t * 10 + 4);
        ctx.stroke();
      }
    }

    if (station.kind === "pot") {
      ctx.fillStyle = "#3a4048";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h * 0.58, w * 0.32, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    station.slots.forEach(function (slot, i) {
      const sx = x + w * ((i + 0.5) / station.slots.length);
      const sy = y + h * 0.62;
      drawSlot(ctx, slot, sx, sy, t);
    });
    ctx.restore();
  }

  function drawSlot(ctx, slot, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(0, 18, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!slot.item) {
      ctx.strokeStyle = "rgba(255,255,255,0.32)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const item = slot.item;
    const ready = item.state === "ready";
    const burnt = item.state === "burnt";
    const warn = item.state === "warning";
    const bounce = ready ? 1 + Math.sin(t * 8) * 0.06 : 1;
    ctx.scale(bounce, bounce);
    drawFoodIcon(ctx, item.food, 0, 0, 1.15, burnt, t);

    const prog = clamp(item.progress, 0, 1);
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = burnt ? "#444" : warn ? "#ff9f1c" : ready ? "#7CFFB2" : "#ffe08a";
    ctx.beginPath();
    ctx.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (burnt ? 1 : Math.min(1, prog)));
    ctx.stroke();

    ctx.font = "bold 9px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    if (ready) {
      ctx.fillStyle = "#d8ffe8";
      ctx.fillText("READY!", 0, 34);
    } else if (warn) {
      ctx.fillStyle = "#ffd7a0";
      ctx.fillText("HOT!", 0, 34);
    } else if (burnt) {
      ctx.fillStyle = "#ddd";
      ctx.fillText("BURNT", 0, 34);
    }
    ctx.restore();
  }

  function drawFoodIcon(ctx, foodItem, x, y, s, burnt, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (!burnt) {
      ctx.shadowColor = "rgba(255, 200, 80, 0.5)";
      ctx.shadowBlur = 12;
    }
    ctx.font = "30px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.globalAlpha = burnt ? 0.55 : 1;
    ctx.fillText(foodItem.icon, 0, 1);
    ctx.shadowBlur = 0;
    if (burnt) {
      ctx.fillStyle = "rgba(20,16,12,0.55)";
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath();
      ctx.ellipse(-7, -9, 4.5, 2.6, -0.5, 0, Math.PI * 2);
      ctx.fill();
      if (foodItem.station !== "blender" && foodItem.station !== "blender2") {
        drawSteam(ctx, 0, -18, t);
      }
    }
    ctx.restore();
  }

  function drawSteam(ctx, x, y, t) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1.7;
    for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * 5;
      const oy = -((t * 18 + i * 7) % 12);
      ctx.beginPath();
      ctx.moveTo(x + ox, y + oy);
      ctx.quadraticCurveTo(x + ox + 3, y + oy - 5, x + ox, y + oy - 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlate(ctx, plate, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#f4efe6";
    ctx.beginPath();
    ctx.ellipse(0, 10, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d8c8a8";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.ellipse(-6, 7, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    if (plate) drawFoodIcon(ctx, plate.food, 0, -2, 1.05, plate.burnt, t);
    ctx.restore();
  }

  function drawTrash(ctx, x, y, hot) {
    ctx.save();
    ctx.translate(x, y);
    fillRound(ctx, -20, -10, 40, 36, 8, hot ? "#8a3030" : "#3a3f4a");
    gloss(ctx, -20, -10, 40, 36, 8);
    ctx.fillStyle = "#cfd6e0";
    ctx.fillRect(-16, -16, 32, 7);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 10px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TRASH", 0, 12);
    ctx.restore();
  }

  function drawPopup(ctx, pop) {
    ctx.save();
    ctx.globalAlpha = clamp(pop.life, 0, 1);
    ctx.font = "bold " + (pop.big ? 20 : 15) + "px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(40,20,10,0.55)";
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color || "#ffe08a";
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  function drawParticle(ctx, p) {
    ctx.save();
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  AC.art = {
    clamp: clamp,
    roundRect: roundRect,
    fillRound: fillRound,
    gloss: gloss,
    drawBackdrop: drawBackdrop,
    drawChef: drawChef,
    drawTabby: drawTabby,
    drawCustomer: drawCustomer,
    drawOrderBubble: drawOrderBubble,
    drawStation: drawStation,
    drawFoodIcon: drawFoodIcon,
    drawPlate: drawPlate,
    drawTrash: drawTrash,
    drawPopup: drawPopup,
    drawParticle: drawParticle,
    drawSteam: drawSteam,
  };
})(window);
