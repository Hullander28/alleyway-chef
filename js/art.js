/* Alleyway Chef — sprite renderer for the locked 3D art pack */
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
    g.addColorStop(0, "rgba(255,255,255,0.28)");
    g.addColorStop(0.4, "rgba(255,255,255,0.04)");
    g.addColorStop(1, "rgba(0,0,0,0.18)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  function image(path) {
    return AC.assets && AC.assets.ready(path) ? AC.assets.get(path) : null;
  }

  function drawCover(ctx, path, w, h) {
    const img = image(path);
    if (!img) {
      ctx.fillStyle = "#1a1220";
      ctx.fillRect(0, 0, w, h);
      return;
    }
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  function drawSprite(ctx, path, x, y, w, h, opts) {
    const o = opts || {};
    const img = image(path);
    ctx.save();
    ctx.translate(x, y);
    if (o.rotate) ctx.rotate(o.rotate);
    if (o.scaleX || o.scaleY) ctx.scale(o.scaleX || 1, o.scaleY || 1);
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    if (o.filter) ctx.filter = o.filter;
    if (img) {
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      fillRound(ctx, -w / 2, -h / 2, w, h, 12, "rgba(40,24,18,0.7)");
    }
    ctx.restore();
  }

  function drawBackdrop(ctx, w, h, region) {
    drawCover(ctx, region && region.bg ? region.bg : AC.PROPS.title, w, h);
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, "rgba(8,6,14,0.28)");
    shade.addColorStop(0.45, "rgba(8,6,14,0.08)");
    shade.addColorStop(1, "rgba(8,6,14,0.42)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
  }

  function drawTitleScene(ctx, w, h, t) {
    drawCover(ctx, AC.PROPS.title, w, h);
    const bob = Math.sin(t * 2.4) * 4;
    drawSprite(ctx, AC.PROPS.chef, 148, 318 + bob, 210, 238, {
      scaleX: 1 + Math.sin(t * 2.4) * 0.02,
      scaleY: 1 - Math.sin(t * 2.4) * 0.02,
    });
    drawSprite(ctx, AC.PROPS.cat, 278, 392 + Math.sin(t * 2.8 + 1) * 5, 150, 176);
  }

  function customerSprite(type) {
    return AC.CUSTOMER_SPRITES[type] || AC.CUSTOMER_SPRITES.office;
  }

  function drawCustomer(ctx, customer, x, y, t) {
    const age = customer.age || 0;
    const enter = clamp(age / 0.28, 0, 1);
    const bounce = enter < 1 ? 0.72 + enter * 0.38 : 1;
    const squash = customer.mood === "happy" ? 1.08 : customer.mood === "impatient" ? 0.96 : 1;
    const idle = Math.sin(t * 3 + x) * 3;
    const jump = customer.mood === "happy" ? Math.abs(Math.sin(t * 10)) * 10 : 0;
    const wobble = customer.mood === "impatient" ? Math.sin(t * 16) * 0.06 : 0;
    const h = 148;
    const w = 118;
    ctx.save();
    ctx.translate(x, y + idle - jump);
    ctx.rotate(wobble);
    ctx.scale(bounce * squash, bounce / squash);
    ctx.globalAlpha = customer.leave > 0 ? clamp(customer.leave / 0.45, 0, 1) : 1;
    drawSprite(ctx, customerSprite(customer.type), 0, 0, w, h);
    ctx.restore();

    if (customer.mood === "impatient" && customer.leave <= 0) {
      drawSteamPuff(ctx, x + 42, y - 58, t);
    }

    if (typeof customer.patience === "number" && customer.leave <= 0) {
      const ratio = customer.patience / customer.patienceMax;
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      roundRect(ctx, x - 28, y + 78, 56, 7, 3);
      ctx.fill();
      fillRound(
        ctx,
        x - 28,
        y + 78,
        56 * clamp(ratio, 0, 1),
        7,
        3,
        ratio > 0.45 ? "#6ee7a8" : ratio > 0.22 ? "#ffd166" : "#ff5d5d"
      );
    }
  }

  function drawSteamPuff(ctx, x, y, t) {
    ctx.save();
    ctx.fillStyle = "rgba(235,235,245,0.82)";
    const rise = (t * 18) % 10;
    ctx.beginPath();
    ctx.ellipse(x, y - rise, 8, 6, 0.2, 0, Math.PI * 2);
    ctx.ellipse(x + 10, y - 8 - rise, 6, 5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawOrderBubble(ctx, x, y, order, vip, chili) {
    const icons = order.needed;
    const w = 28 + icons.length * 36;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = vip ? "#ffe7a3" : "#fffaf2";
    ctx.strokeStyle = vip ? "#d4a017" : "rgba(80,50,30,0.22)";
    ctx.lineWidth = 3;
    roundRect(ctx, -w / 2, -28, w, 48, 18);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, 18);
    ctx.lineTo(0, 30);
    ctx.lineTo(8, 18);
    ctx.closePath();
    ctx.fill();
    icons.forEach(function (item, i) {
      const ix = -((icons.length - 1) * 36) / 2 + i * 36;
      drawSprite(ctx, item.food.sprite, ix, -4, 32, 32, { alpha: item.done ? 0.28 : 1 });
    });
    if (vip) drawSprite(ctx, AC.PROPS.star, w / 2 - 8, -20, 18, 18);
    if (chili) drawSprite(ctx, AC.PROPS.chili, -w / 2 + 8, -20, 18, 18);
    ctx.restore();
  }

  function drawCounter(ctx) {
    const wood = ctx.createLinearGradient(0, 292, 0, 352);
    wood.addColorStop(0, "#c9843a");
    wood.addColorStop(0.45, "#8a4e22");
    wood.addColorStop(1, "#5a3014");
    fillRound(ctx, 8, 292, 374, 62, 16, wood);
    gloss(ctx, 8, 292, 374, 62, 16);
    ctx.fillStyle = "rgba(255, 220, 150, 0.28)";
    ctx.fillRect(8, 308, 374, 6);
    ctx.strokeStyle = "rgba(60, 28, 10, 0.35)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(24 + i * 52, 318);
      ctx.lineTo(40 + i * 52, 346);
      ctx.stroke();
    }
  }

  function drawStation(ctx, station, x, y, w, h, t) {
    ctx.save();
    const body = ctx.createLinearGradient(x, y, x, y + h);
    if (station.kind === "fryer") {
      body.addColorStop(0, "#dfe6f0");
      body.addColorStop(1, "#7d8796");
    } else if (station.kind === "blender" || station.kind === "blender2") {
      body.addColorStop(0, "#f4fbff");
      body.addColorStop(1, "#8eb8d4");
    } else if (station.kind === "oven") {
      body.addColorStop(0, "#c46a3a");
      body.addColorStop(1, "#5a2814");
    } else if (station.kind === "pot") {
      body.addColorStop(0, "#6d7684");
      body.addColorStop(1, "#2c333c");
    } else if (station.kind === "bowl" || station.kind === "prep") {
      body.addColorStop(0, "#e8c98a");
      body.addColorStop(1, "#a07840");
    } else {
      body.addColorStop(0, "#4a4038");
      body.addColorStop(1, "#1e1a18");
    }
    fillRound(ctx, x, y, w, h, 16, body);
    gloss(ctx, x, y, w, h, 16);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "bold 12px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(station.name, x + w / 2, y + 16);

    const busy = station.slots.some(function (s) {
      return s.item && s.item.state !== "burnt";
    });
    if ((station.kind === "grill" || station.kind === "oven") && busy) {
      ctx.fillStyle = "rgba(255, 120, 40, 0.35)";
      roundRect(ctx, x + 10, y + 26, w - 20, 18, 8);
      ctx.fill();
      for (let i = 0; i < 7; i++) {
        const sx = x + 16 + ((t * 50 + i * 16) % (w - 32));
        const sy = y + h - 22 - ((t * 36 + i * 9) % 18);
        ctx.fillStyle = i % 2 ? "#ffd166" : "#ff6b4a";
        ctx.fillRect(sx, sy, 2.5, 2.5);
      }
    }
    if (station.kind === "fryer") {
      ctx.fillStyle = "#e0b040";
      roundRect(ctx, x + 10, y + 28, w - 20, h - 42, 10);
      ctx.fill();
    }

    station.slots.forEach(function (slot, i) {
      const sx = x + w * ((i + 0.5) / station.slots.length);
      drawSlot(ctx, slot, sx, y + h * 0.62, t);
    });
    ctx.restore();
  }

  function foodFilter(state) {
    if (state === "cooking") return "saturate(0.75) brightness(0.9)";
    if (state === "burnt") return "grayscale(0.7) brightness(0.42)";
    if (state === "warning") return "saturate(1.2) brightness(1.05)";
    return "none";
  }

  function drawSlot(ctx, slot, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    if (!slot.item) {
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const item = slot.item;
    const ready = item.state === "ready";
    const burnt = item.state === "burnt";
    if (ready) {
      ctx.shadowColor = "rgba(255, 214, 90, 0.95)";
      ctx.shadowBlur = 16;
    }
    const bounce = ready ? 1 + Math.sin(t * 8) * 0.05 : 1;
    drawSprite(ctx, item.food.sprite, 0, 0, 46 * bounce, 46 * bounce, {
      filter: foodFilter(item.state),
    });
    ctx.shadowBlur = 0;

    const prog = clamp(item.progress, 0, 1);
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = burnt ? "#444" : item.state === "warning" ? "#ff9f1c" : ready ? "#7CFFB2" : "#ffe08a";
    ctx.beginPath();
    ctx.arc(0, 0, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (burnt ? 1 : Math.min(1, prog)));
    ctx.stroke();

    ctx.font = "bold 9px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff6e8";
    if (ready) ctx.fillText("READY!", 0, 38);
    else if (item.state === "warning") ctx.fillText("HOT!", 0, 38);
    else if (burnt) ctx.fillText("BURNT", 0, 38);

    if (burnt) drawSteamPuff(ctx, 10, -18, t);
    else if (item.state !== "cooking" || item.progress > 0.4) drawSteamPuff(ctx, 0, -24, t * 0.7);
    ctx.restore();
  }

  function drawFoodSprite(ctx, food, x, y, size, state) {
    drawSprite(ctx, food.sprite, x, y, size, size, { filter: foodFilter(state || "ready") });
  }

  function drawPlate(ctx, plate, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#f4efe6";
    ctx.beginPath();
    ctx.ellipse(0, 12, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (plate) drawFoodSprite(ctx, plate.food, 0, 0, 40, plate.burnt ? "burnt" : "ready");
    ctx.restore();
  }

  function drawTrash(ctx, x, y, hot) {
    ctx.save();
    ctx.translate(x, y);
    fillRound(ctx, -20, -10, 40, 36, 8, hot ? "#8a3030" : "#3a3f4a");
    ctx.fillStyle = "#cfd6e0";
    ctx.fillRect(-16, -16, 32, 7);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 10px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TRASH", 0, 12);
    ctx.restore();
  }

  function drawCat(ctx, x, y, t, combo) {
    const react = combo >= 2 ? 1.08 + Math.sin(t * 12) * 0.06 : 1;
    const bob = Math.sin(t * 2.6) * 3 - (combo >= 2 ? Math.abs(Math.sin(t * 10)) * 8 : 0);
    drawSprite(ctx, AC.PROPS.cat, x, y + bob, 64 * react, 76 * react);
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

  function drawToppingBadge(ctx, topping, x, y, r) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = topping.color || "#f2c14e";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(40,20,10,0.45)";
    ctx.stroke();
    ctx.fillStyle = topping.color === "#f4efe6" || topping.color === "#fff6e8" ? "#3a2410" : "#fff";
    ctx.font = "bold " + Math.max(7, r - 1) + "px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(topping.name.slice(0, 2), x, y + 0.5);
    ctx.restore();
  }

  function cookStage(item) {
    if (!item) return "empty";
    if (item.state === "burnt") return "burnt";
    if (item.state === "ready" || item.state === "warning") return "ready";
    if ((item.progress || 0) < 0.38) return "raw";
    return "mid";
  }

  function drawGrillBed(ctx, x, y, w, h, active, t) {
    ctx.save();
    const glow = ctx.createRadialGradient(x + w / 2, y + h * 0.62, 8, x + w / 2, y + h * 0.62, w * 0.48);
    glow.addColorStop(0, active ? "rgba(255,120,40,0.85)" : "rgba(180,60,20,0.35)");
    glow.addColorStop(1, "rgba(40,10,4,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x, y, w, h);

    const iron = ctx.createLinearGradient(x, y, x, y + h);
    iron.addColorStop(0, "#6a6e76");
    iron.addColorStop(0.45, "#2c2f36");
    iron.addColorStop(1, "#14161a");
    fillRound(ctx, x, y, w, h, 14, iron);
    ctx.strokeStyle = "#9aa0aa";
    ctx.lineWidth = 3;
    roundRect(ctx, x + 1.5, y + 1.5, w - 3, h - 3, 13);
    ctx.stroke();

    ctx.fillStyle = active ? "#ff6a2a" : "#8a3018";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(x + 18 + i * ((w - 36) / 4), y + h - 12, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = "#1a1c20";
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const gy = y + 16 + i * ((h - 28) / 5);
      ctx.beginPath();
      ctx.moveTo(x + 10, gy);
      ctx.lineTo(x + w - 10, gy);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(220,226,234,0.35)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      const gy = y + 15 + i * ((h - 28) / 5);
      ctx.beginPath();
      ctx.moveTo(x + 10, gy);
      ctx.lineTo(x + w - 10, gy);
      ctx.stroke();
    }

    if (active) {
      ctx.fillStyle = "rgba(255,220,140,0.18)";
      ctx.fillRect(x + 8, y + 10 + Math.sin(t * 8) * 2, w - 16, 8);
      for (let i = 0; i < 6; i++) {
        const sx = x + 16 + ((t * 46 + i * 17) % (w - 32));
        const sy = y + h - 18 - ((t * 30 + i * 9) % 16);
        ctx.fillStyle = i % 2 ? "#ffd166" : "#ff6b4a";
        ctx.fillRect(sx, sy, 2.4, 2.4);
      }
    }
    ctx.restore();
  }

  function drawPatty(ctx, stage, t) {
    const colors = {
      raw: ["#e9897a", "#c45b52"],
      mid: ["#c47848", "#8a4a2c"],
      ready: ["#8a4e2c", "#5a3018"],
      burnt: ["#2a2420", "#12100e"],
    };
    const pair = colors[stage] || colors.raw;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 8, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 16);
    g.addColorStop(0, pair[0]);
    g.addColorStop(1, pair[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    if (stage === "mid" || stage === "ready") {
      ctx.strokeStyle = "rgba(40,18,8,0.7)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-10, -2);
      ctx.lineTo(10, 1);
      ctx.moveTo(-9, 3);
      ctx.lineTo(9, 5);
      ctx.stroke();
    }
    if (stage !== "burnt") {
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.ellipse(-5, -4, 4, 2, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === "mid" || stage === "ready") {
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.moveTo(-4, -12);
      ctx.quadraticCurveTo(-1, -16 - Math.sin(t * 6) * 2, 2, -12);
      ctx.stroke();
    }
    if (stage === "burnt") {
      ctx.fillStyle = "rgba(80,80,80,0.45)";
      ctx.beginPath();
      ctx.ellipse(4, -12, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFrank(ctx, stage, t) {
    const colors = {
      raw: "#f0b0a4",
      mid: "#d47862",
      ready: "#b5523c",
      burnt: "#2a221c",
    };
    ctx.save();
    ctx.rotate(-0.35);
    ctx.fillStyle = colors[stage] || colors.raw;
    roundRect(ctx, -18, -6, 36, 12, 6);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    roundRect(ctx, -12, -4, 16, 3, 2);
    ctx.fill();
    if (stage === "mid" || stage === "ready") {
      ctx.strokeStyle = "rgba(50,20,10,0.65)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-10, -1);
      ctx.lineTo(10, 1);
      ctx.moveTo(-8, 3);
      ctx.lineTo(8, 4);
      ctx.stroke();
    }
    if (stage === "mid") {
      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(3, -14 - Math.sin(t * 5), 1, -10);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLooseFries(ctx, burnt) {
    ctx.save();
    ctx.strokeStyle = burnt ? "#3a2a18" : "#f0c14a";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    [[-8, 4, -6, -8], [-2, 6, 0, -10], [5, 5, 8, -7], [10, 3, 12, -4]].forEach(function (p) {
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(p[2], p[3]);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawLooseRings(ctx, burnt) {
    ctx.save();
    ctx.strokeStyle = burnt ? "#3a2818" : "#e0a040";
    ctx.lineWidth = 3;
    [[-6, 0], [5, -2], [0, 5]].forEach(function (p) {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 5, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawCookPiece(ctx, item, t) {
    if (!item) return;
    const stage = cookStage(item);
    const id = item.food && item.food.id;
    if (id === "burger") drawPatty(ctx, stage, t);
    else if (id === "hotdog") drawFrank(ctx, stage, t);
    else if (id === "fries") drawLooseFries(ctx, stage === "burnt");
    else if (id === "rings") drawLooseRings(ctx, stage === "burnt");
    else if (id === "taco" || id === "quesadilla") {
      ctx.fillStyle = stage === "raw" ? "#f0d7a0" : stage === "burnt" ? "#2a2218" : "#d4a24a";
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === "yakitori" || id === "skewer") {
      ctx.strokeStyle = "#c8a060";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, 8);
      ctx.lineTo(16, -8);
      ctx.stroke();
      drawPatty(ctx, stage, t);
    } else if (id === "pizza") {
      ctx.fillStyle = stage === "raw" ? "#f3e0b0" : stage === "burnt" ? "#2a2018" : "#e0b060";
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(14, 12);
      ctx.lineTo(-14, 12);
      ctx.closePath();
      ctx.fill();
    } else if (id === "ribs" || id === "slider") {
      drawPatty(ctx, stage, t);
    } else if (item.food && item.food.kind === "drink") {
      drawSprite(ctx, item.food.sprite, 0, 0, 28, 28);
    } else {
      const food = item.food;
      if (food) {
        ctx.save();
        if (stage === "raw") ctx.filter = "saturate(0.55) brightness(1.15) hue-rotate(-12deg)";
        else if (stage === "mid") ctx.filter = "saturate(0.9) brightness(0.95)";
        else if (stage === "burnt") ctx.filter = "grayscale(0.8) brightness(0.4)";
        drawSprite(ctx, food.sprite, 0, 0, 30, 30);
        ctx.restore();
      }
    }
  }

  function drawGrillSlot(ctx, slot, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    if (slot.item) {
      const stage = cookStage(slot.item);
      if (stage === "ready") {
        ctx.shadowColor = "rgba(255, 214, 90, 0.9)";
        ctx.shadowBlur = 12;
      }
      drawCookPiece(ctx, slot.item, t);
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = stage === "burnt" ? "#444" : stage === "ready" ? "#7CFFB2" : slot.item.state === "warning" ? "#ff9f1c" : "#ffe08a";
      ctx.beginPath();
      ctx.arc(0, 0, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (slot.item.state === "cooking" ? slot.item.progress : 1));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFryerVat(ctx, slot, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    const steel = ctx.createLinearGradient(-28, -22, 28, 24);
    steel.addColorStop(0, "#f2f5f8");
    steel.addColorStop(0.5, "#9aa3ae");
    steel.addColorStop(1, "#5c6570");
    fillRound(ctx, -30, -24, 60, 52, 10, steel);
    ctx.fillStyle = "#e0b040";
    roundRect(ctx, -24, -8, 48, 30, 8);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 230, 140, 0.45)";
    ctx.beginPath();
    ctx.ellipse(-8, 0, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    const cooking = slot.item && slot.item.state === "cooking";
    const ready = slot.item && (slot.item.state === "ready" || slot.item.state === "warning");
    const burnt = slot.item && slot.item.state === "burnt";
    const lift = ready ? -10 : burnt ? -4 : cooking ? 4 : 8;
    if (cooking) {
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      for (let i = 0; i < 5; i++) {
        const bx = -14 + ((i * 9 + t * 20) % 30);
        const by = 8 - ((t * 18 + i * 7) % 16);
        ctx.beginPath();
        ctx.arc(bx, by, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.save();
    ctx.translate(0, lift);
    ctx.strokeStyle = "#d8dee6";
    ctx.lineWidth = 2;
    ctx.strokeRect(-16, -10, 32, 22);
    ctx.beginPath();
    ctx.moveTo(16, -10);
    ctx.lineTo(26, -22);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-14, -6 + i * 6);
      ctx.lineTo(14, -6 + i * 6);
      ctx.stroke();
    }
    if (slot.item) {
      ctx.save();
      ctx.scale(1.15, 1.15);
      drawCookPiece(ctx, slot.item, t);
      ctx.restore();
    }
    ctx.restore();

    if (slot.item) {
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = burnt ? "#444" : ready ? "#7CFFB2" : "#ffe08a";
      ctx.beginPath();
      ctx.arc(0, 0, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (slot.item.state === "cooking" ? slot.item.progress : 1));
      ctx.stroke();
    }
    if (burnt) {
      ctx.fillStyle = "rgba(60,60,60,0.5)";
      ctx.beginPath();
      ctx.ellipse(6, -20, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBunHalf(ctx, y, top) {
    ctx.fillStyle = top ? "#e0a24a" : "#d4923e";
    ctx.beginPath();
    ctx.ellipse(0, y, 20, top ? 10 : 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.ellipse(-4, y - 2, 5, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawAssembledPlate(ctx, plate, x, y, selected, region, canServe, t) {
    ctx.save();
    ctx.translate(x, y);
    if (canServe) {
      const pulse = 0.55 + Math.sin((t || 0) * 6) * 0.35;
      ctx.strokeStyle = "rgba(124, 255, 178, " + pulse + ")";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 4, 32, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#d9ffe8";
      ctx.font = "bold 8px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TAP TO SERVE", 0, -28);
    }
    if (selected) {
      ctx.strokeStyle = "#ffe08a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 16, 30, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#f7f1e6";
    ctx.beginPath();
    ctx.ellipse(0, 16, 28, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#e2d3b8";
    ctx.stroke();
    if (!plate || (!plate.base && !plate.dishId && !plate.sideId)) {
      ctx.restore();
      return;
    }

    const tops = plate.toppings || [];
    if (plate.dishId === "burger" && tops.indexOf("cheese") !== -1) {
      drawSprite(ctx, "assets/foods/cheeseburger.webp", 0, -4, 42, 42);
    } else if (plate.dishId === "hotdog" && tops.indexOf("chili") !== -1) {
      drawSprite(ctx, "assets/foods/chilidog.webp", 0, -4, 42, 42);
    } else if (plate.dishId === "burger") {
      drawBunHalf(ctx, 8, false);
      if (plate.ready) {
        ctx.save();
        ctx.translate(0, -1);
        ctx.scale(1.15, 1.15);
        drawPatty(ctx, "ready", 0);
        ctx.restore();
      }
    } else if (plate.dishId === "hotdog") {
      drawBunHalf(ctx, 8, false);
      if (plate.ready) drawFrank(ctx, "ready", 0);
    } else if (plate.base && !plate.ready) {
      if (plate.base === "burgerbun" || plate.base === "dogbun" || plate.base === "sliderbun" || plate.base === "subbun") {
        drawBunHalf(ctx, 4, false);
      } else if (plate.food) {
        drawSprite(ctx, plate.food.sprite, 0, -2, 28, 28, { alpha: 0.9 });
      } else {
        ctx.fillStyle = "#f0d7a0";
        ctx.beginPath();
        ctx.ellipse(0, 2, 14, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (plate.food) {
      drawFoodSprite(ctx, plate.food, 0, -2, 40, plate.burnt ? "burnt" : "ready");
    }

    tops.forEach(function (id, i) {
      const top = AC.toppingById(region, id);
      if (!top) return;
      drawToppingBadge(ctx, top, -16 + i * 14, 10, 6);
    });
    ctx.restore();
  }

  AC.art = {
    drawToppingBadge: drawToppingBadge,
    drawAssembledPlate: drawAssembledPlate,
    drawGrillBed: drawGrillBed,
    drawGrillSlot: drawGrillSlot,
    drawFryerVat: drawFryerVat,
    drawPatty: drawPatty,
    drawFrank: drawFrank,
    cookStage: cookStage,
    clamp: clamp,
    roundRect: roundRect,
    fillRound: fillRound,
    gloss: gloss,
    drawCover: drawCover,
    drawSprite: drawSprite,
    drawBackdrop: drawBackdrop,
    drawTitleScene: drawTitleScene,
    drawCustomer: drawCustomer,
    drawOrderBubble: drawOrderBubble,
    drawCounter: drawCounter,
    drawStation: drawStation,
    drawFoodSprite: drawFoodSprite,
    drawPlate: drawPlate,
    drawTrash: drawTrash,
    drawCat: drawCat,
    drawPopup: drawPopup,
    drawParticle: drawParticle,
  };
})(window);
