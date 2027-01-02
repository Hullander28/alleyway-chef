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

  function drawTitleScene(ctx, w, h) {
    ctx.fillStyle = "#0a070c";
    ctx.fillRect(0, 0, w, h);
    const img = image(AC.PROPS.title);
    if (img) {
      // Fit the full-body hero to the portrait width, then shift the crop up
      // so boots and the cat crate sit above the title dock.
      const scale = w / img.naturalWidth;
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const ox = (w - dw) / 2;
      const oy = -Math.round(h * 0.057);
      ctx.drawImage(img, ox, oy, dw, dh);
    }
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, "rgba(8,6,12,0.18)");
    shade.addColorStop(0.12, "rgba(8,6,12,0.02)");
    shade.addColorStop(0.5, "rgba(8,6,12,0)");
    shade.addColorStop(0.66, "rgba(8,5,10,0.22)");
    shade.addColorStop(0.8, "rgba(6,4,8,0.78)");
    shade.addColorStop(1, "rgba(6,4,8,0.96)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
  }

  function customerSprite(type) {
    return AC.CUSTOMER_SPRITES[type] || AC.CUSTOMER_SPRITES.office;
  }

  function drawCustomer(ctx, customer, x, y, t) {
    const age = customer.age || 0;
    const enter = clamp(age / 0.42, 0, 1);
    const leaving = customer.leave > 0;
    const side = (customer.slot || 0) === 2 ? 1 : -1;
    const walk = (1 - enter) * 70 * side + (leaving ? (1 - clamp(customer.leave / 0.45, 0, 1)) * 54 * side : 0);
    const stride = enter < 1 || leaving ? Math.sin(age * 16) * 5 : Math.sin(t * 2.6 + x) * 2;
    const bounce = enter < 1 ? 0.86 + enter * 0.14 : 1;
    const squash = customer.mood === "happy" ? 1.06 : customer.mood === "impatient" ? 0.97 : 1;
    const jump = customer.mood === "happy" ? Math.abs(Math.sin(t * 10)) * 8 : 0;
    const wobble = customer.mood === "impatient" ? Math.sin(t * 16) * 0.05 : 0;
    const h = 168;
    const w = 128;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 70, 390, 186);
    ctx.clip();
    ctx.translate(x + walk, y + stride - jump);
    ctx.rotate(wobble);
    ctx.scale(bounce * squash, bounce / squash);
    ctx.globalAlpha = leaving ? clamp(customer.leave / 0.45, 0, 1) : 1;
    drawSprite(ctx, customerSprite(customer.type), 0, 10, 118, 154);
    ctx.restore();

    if (customer.mood === "impatient" && customer.leave <= 0) {
      drawSteamPuff(ctx, x + 42, y - 62, t);
    }
  }

  function drawPatience(ctx, customer, x) {
    if (!customer || typeof customer.patience !== "number" || customer.leave > 0) return;
    const ratio = customer.patience / customer.patienceMax;
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    roundRect(ctx, x - 28, 258, 56, 7, 3);
    ctx.fill();
    fillRound(
      ctx,
      x - 28,
      258,
      56 * clamp(ratio, 0, 1),
      7,
      3,
      ratio > 0.45 ? "#6ee7a8" : ratio > 0.22 ? "#ffd166" : "#ff5d5d"
    );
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

  function kitchenPalette(regionId) {
    const palettes = {
      american: { bar0: "#e0b06a", bar1: "#8a5428", trim: "#d5dde6", tile: "#8e99a6", steel0: "#e7edf2", steel1: "#8b97a4" },
      mexican: { bar0: "#e2a45c", bar1: "#8d451c", trim: "#e07a3a", tile: "#c46238", steel0: "#f0e2d2", steel1: "#a78468" },
      smoothie: { bar0: "#f0c27a", bar1: "#b56a38", trim: "#f4d7a8", tile: "#e7b56a", steel0: "#fff6ea", steel1: "#d7b48a" },
      veggie: { bar0: "#d7b06a", bar1: "#6d7a38", trim: "#c5d6a0", tile: "#8aa86a", steel0: "#eef3e4", steel1: "#9aaa84" },
      tokyo: { bar0: "#d8a066", bar1: "#6a3a28", trim: "#e8c98a", tile: "#c4a06a", steel0: "#f3ebe2", steel1: "#8d7a6c" },
      italian: { bar0: "#d9a066", bar1: "#7a3a28", trim: "#c46a4a", tile: "#a24a38", steel0: "#f2ebe4", steel1: "#9a8478" },
      bbq: { bar0: "#c99258", bar1: "#6a3c22", trim: "#c4b49a", tile: "#8a6a4a", steel0: "#ece4da", steel1: "#8a7a6c" },
    };
    return palettes[regionId] || palettes.american;
  }

  function drawKitchen(ctx, region, layout, t, themeId) {
    const theme = themeId && themeId !== "classic" && AC.themeById ? AC.themeById(themeId) : null;
    const pal = (theme && theme.palette) ? theme.palette : kitchenPalette(region && region.id);
    ctx.save();

    const steel = ctx.createLinearGradient(0, 268, 0, 844);
    steel.addColorStop(0, pal.steel0);
    steel.addColorStop(0.18, pal.steel1);
    steel.addColorStop(1, "#2a3038");
    ctx.fillStyle = steel;
    ctx.fillRect(0, 268, 390, 576);

    ctx.fillStyle = pal.tile;
    ctx.fillRect(0, 276, 390, 22);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    for (let i = 0; i < 13; i++) ctx.fillRect(8 + i * 30, 280, 22, 12);
    ctx.fillStyle = pal.trim;
    ctx.fillRect(0, 274, 390, 3);

    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(0, 268, 390, 10);
    const bar = ctx.createLinearGradient(0, 232, 0, 272);
    bar.addColorStop(0, pal.bar0);
    bar.addColorStop(1, pal.bar1);
    ctx.fillStyle = bar;
    ctx.fillRect(0, 232, 390, 40);
    ctx.fillStyle = "rgba(255, 236, 190, 0.38)";
    ctx.fillRect(0, 234, 390, 5);
    ctx.fillStyle = "rgba(40, 18, 8, 0.28)";
    ctx.fillRect(0, 266, 390, 6);

    if (theme && theme.id === "neon") {
      const pulse = 0.72 + 0.28 * Math.sin((t || 0) * 4.5);
      ctx.save();
      ctx.shadowColor = "#00f0ff";
      ctx.shadowBlur = 10 * pulse;
      ctx.fillStyle = "#00f0ff";
      ctx.fillRect(0, 232, 390, 3);
      ctx.shadowColor = "#ff2e93";
      ctx.fillStyle = "#ff2e93";
      ctx.fillRect(0, 270, 390, 2.5);
      ctx.restore();
    } else if (theme && theme.id === "gold") {
      ctx.save();
      ctx.fillStyle = "#a8182e";
      ctx.fillRect(0, 232, 390, 5);
      for (let i = 0; i < 16; i++) {
        const bx = 12 + i * 24;
        const glow = 0.65 + 0.35 * Math.sin((t || 0) * 4 + i * 0.7);
        ctx.fillStyle = "rgba(255, 240, 175, " + glow.toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(bx, 235, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (theme && theme.id === "sakura") {
      ctx.save();
      ctx.fillStyle = "rgba(255, 200, 218, 0.85)";
      ctx.fillRect(0, 232, 390, 3.5);
      for (let i = 0; i < 7; i++) {
        const px = (i * 58 + ((t || 0) * 14)) % 390;
        const py = 242 + Math.sin((t || 0) * 2.4 + i) * 9;
        ctx.fillStyle = "rgba(255, 218, 232, 0.85)";
        ctx.beginPath();
        ctx.ellipse(px, py, 4.5, 2.5, (t || 0) + i, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.fillStyle = "rgba(255,255,255,0.16)";
    roundRect(ctx, 10, 286, 300, 48, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 2;
    roundRect(ctx, 10, 286, 300, 48, 12);
    ctx.stroke();

    const stacked = layout && layout.cook && layout.cook.length > 2;
    const grillH = stacked ? 186 : 118;
    if (region && region.id === "smoothie") {
      // Cold prep counter: metal frame like the side stations, with a clean wooden top.
      fillRound(ctx, 8, 326, 228, grillH, 16, "#9aa4b0");
      fillRound(ctx, 14, 332, 216, grillH - 14, 12, "#e8eef2");
      const wood = ctx.createLinearGradient(0, 338, 0, 326 + grillH - 14);
      wood.addColorStop(0, "#f6dfb5");
      wood.addColorStop(1, "#dcb77e");
      fillRound(ctx, 20, 338, 204, grillH - 28, 8, wood);
      ctx.save();
      roundRect(ctx, 20, 338, 204, grillH - 28, 8);
      ctx.clip();
      ctx.strokeStyle = "rgba(133, 91, 43, 0.16)";
      ctx.lineWidth = 1;
      for (let i = 0; i < grillH; i += 24) {
        ctx.beginPath();
        ctx.moveTo(20, 362 + i);
        ctx.lineTo(224, 362 + i);
        ctx.stroke();
      }
      ctx.restore();
      fillRound(ctx, 13, 328, 62, 17, 7, "#7d4d36");
    } else {
      fillRound(ctx, 8, 326, 228, grillH, 16, "#5d6772");
      ctx.fillStyle = "#241c18";
      roundRect(ctx, 14, 332, 216, grillH - 14, 12);
      ctx.fill();
      drawSprite(ctx, "assets/foods/grill_wide.webp", 122, 326 + grillH / 2, 208, grillH - 18);
    }

    const oilBox = fryerOilBox(layout);
    const fryerY = oilBox.y - 16;
    const fryerW = Math.max(150, oilBox.w + 28);
    const fryerX = 122 - fryerW / 2;
    fillRound(ctx, fryerX, fryerY, fryerW, oilBox.h + 36, 16, "#9aa4b0");
    ctx.fillStyle = "#d5dde4";
    roundRect(ctx, fryerX + 6, fryerY + 6, fryerW - 12, oilBox.h + 24, 12);
    ctx.fill();
    ctx.fillStyle = "#6d7884";
    roundRect(ctx, fryerX + 12, fryerY + 12, fryerW - 24, oilBox.h + 14, 10);
    ctx.fill();
    const oil = ctx.createLinearGradient(0, oilBox.y, 0, oilBox.y + oilBox.h);
    oil.addColorStop(0, "#f6c453");
    oil.addColorStop(1, "#c47a16");
    ctx.fillStyle = oil;
    roundRect(ctx, oilBox.x, oilBox.y, oilBox.w, oilBox.h, 8);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(oilBox.x + 8, oilBox.y + 6, Math.min(54, oilBox.w - 16), 4);

    drawDrinkMachine(ctx);

    const trayY = layout && layout.trayY != null ? layout.trayY : (layout && layout.buttons && layout.buttons[0] ? layout.buttons[0].y - 48 : 628);
    fillRound(ctx, 8, trayY, 374, 204, 18, "rgba(18, 24, 30, 0.62)");
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(16, trayY + 4, 358, 4);
    ctx.restore();
  }

  function drawCounter(ctx) {
    drawKitchen(ctx, { id: "american" }, null, 0);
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

  function drawDrinkMachine(ctx) {
    ctx.save();
    ctx.fillStyle = "rgba(20, 16, 18, 0.28)";
    roundRect(ctx, 246, 334, 144, 286, 18);
    ctx.fill();
    const body = ctx.createLinearGradient(240, 326, 384, 616);
    body.addColorStop(0, "#f4f7fa");
    body.addColorStop(0.18, "#c5d0da");
    body.addColorStop(0.55, "#8e9aa6");
    body.addColorStop(1, "#5d6874");
    fillRound(ctx, 240, 326, 144, 290, 18, "#9aa6b2");
    ctx.fillStyle = body;
    roundRect(ctx, 240, 326, 144, 290, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;
    roundRect(ctx, 244, 330, 136, 282, 16);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    roundRect(ctx, 252, 336, 18, 250, 8);
    ctx.fill();

    const head = ctx.createLinearGradient(262, 338, 362, 392);
    head.addColorStop(0, "#ffffff");
    head.addColorStop(0.45, "#d5dee6");
    head.addColorStop(1, "#7d8996");
    ctx.fillStyle = head;
    roundRect(ctx, 262, 338, 100, 46, 12);
    ctx.fill();
    ctx.fillStyle = "#c4452d";
    roundRect(ctx, 274, 346, 76, 10, 5);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fillRect(278, 348, 28, 3);

    ctx.fillStyle = "#6d7884";
    roundRect(ctx, 304, 382, 16, 28, 4);
    ctx.fill();
    ctx.fillStyle = "#eef3f7";
    ctx.beginPath();
    ctx.moveTo(300, 408);
    ctx.lineTo(324, 408);
    ctx.lineTo(318, 422);
    ctx.lineTo(306, 422);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(308, 386, 4, 22);

    const tray = ctx.createLinearGradient(254, 572, 254, 604);
    tray.addColorStop(0, "#4d5864");
    tray.addColorStop(1, "#2c343c");
    ctx.fillStyle = tray;
    roundRect(ctx, 254, 574, 116, 28, 8);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1.5;
    roundRect(ctx, 258, 578, 108, 18, 6);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    for (let i = 0; i < 5; i++) ctx.fillRect(266 + i * 20, 584, 12, 3);
    ctx.restore();
  }

  function drawTrash(ctx, x, y, hot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(16, 12, 14, 0.28)";
    ctx.beginPath();
    ctx.ellipse(1, 18, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createLinearGradient(-20, -8, 20, 22);
    body.addColorStop(0, hot ? "#e7eef4" : "#d5dee6");
    body.addColorStop(0.45, "#9aa6b2");
    body.addColorStop(1, "#5c6772");
    ctx.fillStyle = body;
    roundRect(ctx, -20, -8, 40, 30, 7);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1.5;
    roundRect(ctx, -18, -6, 36, 26, 6);
    ctx.stroke();
    const lid = ctx.createLinearGradient(-22, -22, 22, -8);
    lid.addColorStop(0, "#f7fbff");
    lid.addColorStop(1, "#8b97a3");
    ctx.fillStyle = lid;
    roundRect(ctx, -22, -20, 44, 14, 6);
    ctx.fill();
    ctx.fillStyle = "#6d7884";
    roundRect(ctx, -8, -24, 16, 6, 3);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fillRect(-16, -17, 14, 3);
    ctx.fillStyle = "#2a3138";
    roundRect(ctx, -12, -4, 24, 16, 4);
    ctx.fill();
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
    ctx.arc(x, y, r + 1.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fffaf2";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(80, 50, 30, 0.35)";
    ctx.stroke();
    const sprite = topping.id === "cheese" ? "assets/foods/topping_cheese.webp"
      : topping.id === "chili" ? "assets/foods/topping_chili.webp"
      : AC.mex && AC.mex.toppingSprite ? AC.mex.toppingSprite(topping.id) : null;
    if (sprite && image(sprite)) {
      drawSprite(ctx, sprite, x, y, r * 2.1, r * 2.1);
    } else {
      drawToppingIcon(ctx, topping, x, y, r);
    }
    ctx.restore();
  }

  function drawToppingIcon(ctx, topping, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    const id = topping.id;
    if (id === "egg") {
      ctx.fillStyle = "#fff6e8";
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.85, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f2c14e";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === "whip") {
      ctx.fillStyle = "#fffaf2";
      ctx.beginPath();
      ctx.arc(-r * 0.25, r * 0.1, r * 0.42, 0, Math.PI * 2);
      ctx.arc(r * 0.22, r * 0.05, r * 0.38, 0, Math.PI * 2);
      ctx.arc(0, -r * 0.28, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === "granola" || id === "slaw") {
      ctx.fillStyle = topping.color || "#c9843a";
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(-r * 0.55 + (i % 2) * r * 0.45, -r * 0.4 + Math.floor(i / 2) * r * 0.45, r * 0.38, r * 0.28);
      }
    } else {
      ctx.fillStyle = topping.color || "#d7263d";
      ctx.beginPath();
      ctx.ellipse(0, r * 0.08, r * 0.7, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.ellipse(-r * 0.18, -r * 0.12, r * 0.22, r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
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
    if (!active) return;
    ctx.save();
    const glow = ctx.createRadialGradient(x + w / 2, y + h * 0.7, 6, x + w / 2, y + h * 0.7, w * 0.42);
    glow.addColorStop(0, "rgba(255,120,40,0.28)");
    glow.addColorStop(1, "rgba(40,10,4,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x, y, w, h);
    for (let i = 0; i < 5; i++) {
      const sx = x + 18 + ((t * 46 + i * 17) % (w - 32));
      const sy = y + h - 10 - ((t * 30 + i * 9) % 16);
      ctx.fillStyle = i % 2 ? "#ffd166" : "#ff6b4a";
      ctx.fillRect(sx, sy, 2.2, 2.2);
    }
    ctx.restore();
  }

  function cookBlend(item) {
    if (!item || item.state === "burnt") return 1;
    if (item.state === "ready" || item.state === "warning") return 1;
    return Math.max(0, Math.min(1, item.progress || 0));
  }

  function drawPatty(ctx, stage, t, item) {
    const size = 34;
    if ((item && item.state === "burnt") || stage === "burnt") {
      drawSprite(ctx, "assets/foods/patty_burnt.webp", 0, 0, size, size);
      return;
    }
    const blend = item ? cookBlend(item) : stage === "ready" ? 1 : stage === "mid" ? 0.55 : 0;
    if (blend < 1) drawSprite(ctx, "assets/foods/patty_raw.webp", 0, 0, size, size, { alpha: 1 - blend });
    if (blend > 0) drawSprite(ctx, "assets/foods/patty_cooked.webp", 0, 0, size, size, { alpha: blend });
  }

  function drawFrank(ctx, stage, t, item) {
    const size = 36;
    if ((item && item.state === "burnt") || stage === "burnt") {
      drawSprite(ctx, "assets/foods/frank_burnt.webp", 0, 0, size, size * 0.72);
      return;
    }
    const blend = item ? cookBlend(item) : stage === "ready" ? 1 : stage === "mid" ? 0.55 : 0;
    if (blend < 1) drawSprite(ctx, "assets/foods/frank_raw.webp", 0, 0, size, size * 0.72, { alpha: 1 - blend });
    if (blend > 0) drawSprite(ctx, "assets/foods/frank_cooked.webp", 0, 0, size, size * 0.72, { alpha: blend });
  }

  function cookFilter(item) {
    const stage = cookStage(item);
    if (stage === "burnt") return "grayscale(0.75) brightness(0.42)";
    if (stage === "raw") return "saturate(0.62) brightness(1.12)";
    if (stage === "mid") return "saturate(0.88) brightness(0.96)";
    return "none";
  }

  function drawCookPiece(ctx, item, t) {
    if (!item) return;
    const stage = cookStage(item);
    const id = item.food && item.food.id;
    if (id === "burger") drawPatty(ctx, stage, t, item);
    else if (id === "hotdog") drawFrank(ctx, stage, t, item);
    else if (id === "fries") drawSprite(ctx, "assets/foods/basket_fries.webp", 0, 0, 40, 40, { filter: stage === "burnt" ? "grayscale(0.7) brightness(0.45)" : "none" });
    else if (id === "rings") drawSprite(ctx, "assets/foods/basket_rings.webp", 0, 0, 40, 40, { filter: stage === "burnt" ? "grayscale(0.7) brightness(0.45)" : "none" });
    else if (item.food) {
      drawSprite(ctx, item.food.sprite, 0, 0, 32, 32, { filter: cookFilter(item) });
    }
  }

  function usesSkillet(region) {
    const name = region && region.cookName;
    return name === "Grill" || name === "Plancha" || name === "Smoker" || name === "Skillet";
  }

  function usesBasket(region) {
    return region && region.sideName === "Fryer";
  }

  function drawBlender(ctx, slot) {
    ctx.save();
    ctx.fillStyle = "rgba(75, 45, 20, 0.24)";
    ctx.beginPath();
    ctx.ellipse(1, 26, 29, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Handle
    ctx.strokeStyle = "#46515d";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(21, -25);
    ctx.lineTo(31, -23);
    ctx.lineTo(29, 0);
    ctx.lineTo(16, 5);
    ctx.stroke();

    // Glass jug
    ctx.beginPath();
    ctx.moveTo(-24, -30);
    ctx.lineTo(24, -30);
    ctx.lineTo(17, 9);
    ctx.lineTo(-17, 9);
    ctx.closePath();
    const glass = ctx.createLinearGradient(-24, 0, 24, 0);
    glass.addColorStop(0, "rgba(221,243,250,0.92)");
    glass.addColorStop(0.3, "rgba(255,255,255,0.80)");
    glass.addColorStop(1, "rgba(157,201,216,0.88)");
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.strokeStyle = "#6f8996";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.strokeStyle = "rgba(75,120,137,0.55)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-18 + i * 0.6, -20 + i * 8);
      ctx.lineTo(-12 + i * 0.6, -20 + i * 8);
      ctx.stroke();
    }
    fillRound(ctx, -26, -35, 52, 7, 3, "#455563");
    fillRound(ctx, -7, -38, 14, 4, 2, "#34424e");

    // Motor base
    ctx.beginPath();
    ctx.moveTo(-17, 9);
    ctx.lineTo(17, 9);
    ctx.lineTo(26, 26);
    ctx.quadraticCurveTo(26, 29, 21, 29);
    ctx.lineTo(-21, 29);
    ctx.quadraticCurveTo(-26, 29, -26, 26);
    ctx.closePath();
    const motor = ctx.createLinearGradient(-24, 0, 24, 0);
    motor.addColorStop(0, "#f4f7fa");
    motor.addColorStop(0.5, "#c5d0da");
    motor.addColorStop(1, "#8493a1");
    ctx.fillStyle = motor;
    ctx.fill();
    ctx.strokeStyle = "#5d6874";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    fillRound(ctx, -18, 11, 36, 4, 2, "#5d6874");
    ctx.fillStyle = slot.item && slot.item.state === "cooking" ? "#55b96d" : "#e46f73";
    ctx.beginPath();
    ctx.arc(0, 21, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGrillSlot(ctx, slot, x, y, t, size, region) {
    const s = size || 52;
    ctx.save();
    ctx.translate(x, y);
    const busy = slot.item && slot.item.state !== "burnt";
    if (usesSkillet(region)) {
      ctx.fillStyle = "rgba(8, 4, 2, 0.62)";
      ctx.beginPath();
      ctx.ellipse(1, s * 0.28, s * 0.52, s * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      if (busy) {
        ctx.shadowColor = "rgba(255, 120, 40, 0.7)";
        ctx.shadowBlur = 8;
      }
      drawSprite(ctx, "assets/foods/skillet.webp", 0, 2, s * 1.18, s * 0.84);
      ctx.shadowBlur = 0;
    }
    if (slot.item) {
      const stage = cookStage(slot.item);
      if (slot.item.state === "warning") {
        const pulse = 0.45 + Math.sin(t * 10) * 0.35;
        ctx.shadowColor = "rgba(255, 64, 40, " + pulse + ")";
        ctx.shadowBlur = 18;
      } else if (stage === "ready") {
        ctx.shadowColor = "rgba(255, 214, 90, 0.9)";
        ctx.shadowBlur = 10;
      }
      ctx.save();
      ctx.translate(usesSkillet(region) ? -s * 0.06 : 0, usesSkillet(region) ? -1 : 0);
      if (region && AC.mex && AC.mex.active(region)) {
        drawSprite(ctx, AC.mex.cookingSprite(slot.item, region), 0, -2, 44, 44, { filter: region.id === "smoothie" && stage !== "burnt" ? "none" : cookFilter(slot.item) });
      } else {
        const foodScale = Math.max(0.58, s / 86);
        ctx.scale(foodScale, foodScale);
        drawCookPiece(ctx, slot.item, t);
      }
      ctx.restore();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3;
      ctx.strokeStyle = stage === "burnt" ? "#444" : slot.item.state === "warning" ? "#ff4d3a" : stage === "ready" ? "#7CFFB2" : "#ffe08a";
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (slot.item.state === "cooking" ? slot.item.progress : 1));
      ctx.stroke();
      if (region && AC.mex && AC.mex.active(region)) AC.mex.stationLabel(ctx, slot.item, 0, s * 0.43, 84, region);
    }
    ctx.restore();
  }

  function drawFryerVat(ctx, slot, x, y, t, size, region) {
    const s = size || 48;
    ctx.save();
    ctx.translate(x, y);

    const cooking = slot.item && slot.item.state === "cooking";
    const ready = slot.item && (slot.item.state === "ready" || slot.item.state === "warning");
    const burnt = slot.item && slot.item.state === "burnt";
    const lift = ready ? -4 : burnt ? -1 : cooking ? 1 : 0;
    const basket = usesBasket(region);
    if (basket && !slot.item) {
      drawSprite(ctx, "assets/foods/basket_empty.webp", 0, 8 + lift, s * 1.22, s * 1.28);
    }
    if (cooking || (slot.item && slot.item.state === "warning")) {
      ctx.fillStyle = slot.item && slot.item.state === "warning" ? "rgba(255, 120, 70, 0.9)" : "rgba(255, 248, 220, 0.9)";
      for (let i = 0; i < 9; i++) {
        const bx = -s * 0.32 + ((i * 8 + t * 26) % (s * 0.64));
        const by = s * 0.22 - ((t * 20 + i * 7) % 16);
        ctx.beginPath();
        ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (slot.item && slot.item.state === "warning") {
      const pulse = 0.4 + Math.sin(t * 10) * 0.35;
      ctx.strokeStyle = "rgba(255, 64, 40, " + pulse + ")";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 2, s * 0.52, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (slot.item) {
      ctx.save();
      ctx.translate(0, 4 + lift);
      if (ready) {
        ctx.shadowColor = "rgba(255, 214, 90, 0.95)";
        ctx.shadowBlur = 12;
      }
      const id = slot.item.food && slot.item.food.id;
      if (basket && (id === "fries" || id === "rings")) {
        const stage = cookStage(slot.item);
        drawSprite(ctx, id === "rings" ? "assets/foods/basket_rings.webp" : "assets/foods/basket_fries.webp", 0, 0, s * 1.22, s * 1.22, {
          filter: stage === "burnt" ? "grayscale(0.7) brightness(0.45)" : "none",
        });
      } else if (region && AC.mex && AC.mex.active(region)) {
        const size = Math.min(58, s * 0.68);
        drawSprite(ctx, slot.item.food.sprite, 0, -2, size, size, { filter: cookFilter(slot.item) });
      } else {
        const foodScale = Math.max(0.7, s / 64);
        ctx.scale(foodScale, foodScale);
        drawCookPiece(ctx, slot.item, t);
      }
      ctx.restore();
      ctx.lineWidth = 3;
      ctx.strokeStyle = burnt ? "#444" : ready ? "#7CFFB2" : "#ffe08a";
      ctx.beginPath();
      ctx.arc(0, 2, s * 0.4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (slot.item.state === "cooking" ? slot.item.progress : 1));
      ctx.stroke();
      if (region && AC.mex && AC.mex.active(region)) AC.mex.stationLabel(ctx, slot.item, 0, s * 0.43, s * 1.2, region);
    }
    ctx.restore();
  }

  function fryerOilBox(layout) {
    const sides = layout && layout.side && layout.side.length ? layout.side : [{ size: 118, x: 122, y: 528 }];
    const s = sides[0].size || 118;
    const bw = s * 1.22;
    const bh = s * 1.28;
    if (sides.length === 1) {
      const oilW = Math.min(224, bw + 12);
      const oilH = bh * 1.02;
      return { x: 122 - oilW / 2, y: (sides[0].y || 528) - oilH * 0.42, w: oilW, h: oilH };
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    sides.forEach(function (slot) {
      minX = Math.min(minX, slot.x - bw * 0.5);
      maxX = Math.max(maxX, slot.x + bw * 0.5);
      minY = Math.min(minY, slot.y + 8 - bh * 0.32);
      maxY = Math.max(maxY, slot.y + 8 + bh * 0.32);
    });
    const margin = 4;
    return {
      x: minX - margin,
      y: minY - margin,
      w: maxX - minX + margin * 2,
      h: maxY - minY + margin * 2,
    };
  }

  function drawFryerFront(ctx, frying, t, layout) {
    const oilBox = fryerOilBox(layout);
    const oilX = oilBox.x;
    const oilY = oilBox.y;
    const oilW = oilBox.w;
    const oilH = oilBox.h;
    const lipY = oilY + oilH - 22;
    ctx.save();
    roundRect(ctx, oilX, lipY, oilW, 22, 7);
    ctx.clip();
    const oil = ctx.createLinearGradient(0, lipY, 0, oilY + oilH);
    oil.addColorStop(0, "rgba(246, 196, 83, 0.34)");
    oil.addColorStop(1, "rgba(176, 104, 16, 0.9)");
    ctx.fillStyle = oil;
    ctx.fillRect(oilX, lipY, oilW, 22);
    ctx.fillStyle = frying ? "rgba(255, 248, 220, 0.9)" : "rgba(255, 236, 180, 0.45)";
    const bubbles = frying ? 10 : 5;
    for (let i = 0; i < bubbles; i++) {
      const bx = oilX + 8 + ((i * 16 + (t || 0) * 16) % Math.max(20, oilW - 16));
      const by = lipY + 4 + (((t || 0) * 12 + i * 5) % 14);
      ctx.beginPath();
      ctx.arc(bx, by, frying ? 2.2 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = "#e7eef4";
    ctx.lineWidth = 3;
    roundRect(ctx, oilX - 6, oilY - 8, oilW + 12, oilH + 16, 10);
    ctx.stroke();
  }

  function bunSprite(base) {
    if (base === "dogbun") return "assets/foods/bun_hotdog.webp";
    if (base === "burgerbun" || base === "sliderbun" || base === "subbun") return "assets/foods/bun_burger.webp";
    return null;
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
      ctx.fillText("TAP TO SERVE", 0, -30);
    }
    if (selected) {
      ctx.strokeStyle = "#ffe08a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 10, 30, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawSprite(ctx, "assets/foods/plate_empty.webp", 0, 8, 58, 40);
    if (!plate || (!plate.base && !plate.dishId && !plate.sideId)) {
      ctx.restore();
      return;
    }

    const tops = plate.toppings || [];
    if (plate.dishId === "burger" && tops.indexOf("cheese") !== -1) {
      drawSprite(ctx, "assets/foods/cheeseburger.webp", 0, -6, 44, 44);
    } else if (plate.dishId === "hotdog" && tops.indexOf("chili") !== -1) {
      drawSprite(ctx, "assets/foods/chilidog.webp", 0, -6, 44, 44);
    } else if (plate.dishId === "burger") {
      drawSprite(ctx, "assets/foods/burger.webp", 0, -6, 44, 44);
    } else if (plate.dishId === "hotdog") {
      drawSprite(ctx, "assets/foods/hotdog.webp", 0, -6, 44, 44);
    } else if (plate.base && !plate.ready && region && AC.mex && AC.mex.plateBaseSprite(plate.base, region)) {
      drawSprite(ctx, AC.mex.plateBaseSprite(plate.base, region), 0, -2, 46, 46);
    } else if (plate.base && !plate.ready) {
      const bun = bunSprite(plate.base);
      if (bun) drawSprite(ctx, bun, 0, -2, 40, 32);
      else {
        const baseFood = region && region.bases && region.bases.find(function (b) { return b.id === plate.base; });
        const food = baseFood && AC.foodById(region, baseFood.dish);
        if (food) drawSprite(ctx, food.sprite, 0, -2, 30, 30, { alpha: 0.92 });
      }
    } else if (plate.food) {
      drawFoodSprite(ctx, plate.food, 0, -4, region && AC.mex && AC.mex.active(region) ? 48 : 42, plate.burnt ? "burnt" : "ready");
    }

    tops.forEach(function (id, i) {
      if (id === "cheese") drawSprite(ctx, "assets/foods/topping_cheese.webp", 16, 8, 16, 16);
      else if (id === "chili") drawSprite(ctx, "assets/foods/topping_chili.webp", 16, 8, 16, 16);
      else if (AC.mex && AC.mex.toppingSprite(id)) drawSprite(ctx, AC.mex.toppingSprite(id), 16, 7, 24, 24);
    });
    ctx.restore();
  }


  function drawChefCharacter(ctx, skin, t, combo) {
    const s = skin || (AC.skinById ? AC.skinById("classic") : {
      id: "classic", hat: "#fff7ea", hatBand: "#d94e2a", coat: "#2c2a35", scarf: "#e85d3a", accent: "#f7c96b", spark: "#ffd76e"
    });
    const bob = Math.sin((t || 0) * (combo >= 2 ? 7.5 : 3.2)) * (combo >= 2 ? 2.2 : 1.0);
    ctx.save();
    ctx.translate(0, bob);

    // Subtle skin aura for premium skins or combos
    if (s.id !== "classic" || (combo || 0) >= 3) {
      const grd = ctx.createRadialGradient(0, -4, 4, 0, -4, 24);
      grd.addColorStop(0, s.spark + "66");
      grd.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(0, -4, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shoulders / chef coat
    ctx.fillStyle = s.coat;
    ctx.beginPath();
    ctx.roundRect(-16, 4, 32, 18, [10, 10, 4, 4]);
    ctx.fill();
    ctx.strokeStyle = s.accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Double-breasted buttons or happi collar
    if (s.id === "sushi") {
      ctx.strokeStyle = "#fff6e8";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-6, 5);
      ctx.lineTo(2, 18);
      ctx.moveTo(6, 5);
      ctx.lineTo(-1, 14);
      ctx.stroke();
    } else {
      ctx.fillStyle = s.accent;
      ctx.beginPath();
      ctx.arc(-4, 11, 1.5, 0, Math.PI * 2);
      ctx.arc(4, 11, 1.5, 0, Math.PI * 2);
      ctx.arc(-4, 16, 1.5, 0, Math.PI * 2);
      ctx.arc(4, 16, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Neckerchief / scarf
    ctx.fillStyle = s.scarf;
    ctx.beginPath();
    ctx.moveTo(-9, 5);
    ctx.quadraticCurveTo(0, 12, 9, 5);
    ctx.lineTo(5, 11);
    ctx.lineTo(0, 14);
    ctx.lineTo(-5, 11);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = "#f7cfa6";
    ctx.beginPath();
    ctx.arc(0, -3, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(40,20,10,0.35)";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Rosy cheeks + eyes + smile
    ctx.fillStyle = "rgba(235, 110, 100, 0.35)";
    ctx.beginPath();
    ctx.ellipse(-6.5, -1, 2.3, 1.5, 0, 0, Math.PI * 2);
    ctx.ellipse(6.5, -1, 2.3, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#22181c";
    ctx.beginPath();
    ctx.arc(-4.2, -3.5, 1.6, 0, Math.PI * 2);
    ctx.arc(4.2, -3.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3a1e18";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -1.2, 3.6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Hat per skin
    if (s.id === "neon") {
      // Cyber visor cap
      ctx.fillStyle = s.hat;
      ctx.beginPath();
      ctx.arc(0, -9, 12, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = s.hatBand;
      ctx.beginPath();
      ctx.roundRect(-13, -11, 26, 4.5, 2.5);
      ctx.fill();
      // Glowing visor lens
      ctx.fillStyle = "rgba(0, 240, 255, 0.45)";
      ctx.beginPath();
      ctx.roundRect(-9.5, -6.2, 19, 4.2, 2);
      ctx.fill();
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (s.id === "sushi") {
      // Hair + traditional hachimaki headband
      ctx.fillStyle = "#1c1824";
      ctx.beginPath();
      ctx.arc(0, -9, 11.5, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = s.hat;
      ctx.beginPath();
      ctx.roundRect(-12, -13, 24, 5.5, 2.5);
      ctx.fill();
      // Rising-sun emblem on headband
      ctx.fillStyle = s.hatBand;
      ctx.beginPath();
      ctx.arc(0, -10.2, 2.4, 0, Math.PI * 2);
      ctx.fill();
      // Knot tails
      ctx.strokeStyle = s.hat;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(11, -10);
      ctx.lineTo(16, -6);
      ctx.moveTo(11, -10);
      ctx.lineTo(15, -13);
      ctx.stroke();
    } else {
      // Chef toque (Classic or Golden)
      ctx.fillStyle = s.hat;
      ctx.beginPath();
      ctx.arc(-6, -18, 6.2, 0, Math.PI * 2);
      ctx.arc(0, -21, 7.2, 0, Math.PI * 2);
      ctx.arc(6, -18, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-10.5, -17, 21, 7, 2);
      ctx.fill();
      ctx.fillStyle = s.hatBand;
      ctx.fillRect(-10.5, -12.5, 21, 3.2);
      if (s.id === "gold") {
        // Crown star emblem
        ctx.fillStyle = "#ffd54f";
        ctx.beginPath();
        ctx.arc(0, -11, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Animated combo / skin sparkles
    if (s.id !== "classic" || (combo || 0) >= 2) {
      const ang = (t || 0) * 3.2;
      for (let i = 0; i < 3; i++) {
        const a = ang + i * 2.1;
        const sx = Math.cos(a) * 19;
        const sy = -6 + Math.sin(a * 1.3) * 12;
        ctx.fillStyle = s.spark;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawChefBadge(ctx, x, y, t, combo, skinId) {
    const skin = AC.skinById ? AC.skinById(skinId || "classic") : null;
    ctx.save();
    ctx.translate(x, y);
    // Warm circular badge frame on counter
    ctx.fillStyle = "rgba(16, 12, 22, 0.72)";
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = skin ? skin.accent : "#f7c96b";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(0, 4);
    ctx.scale(0.84, 0.84);
    drawChefCharacter(ctx, skin, t, combo);
    ctx.restore();
    ctx.restore();
  }

  function renderSkinPreview(canvas, skinId) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const skin = AC.skinById ? AC.skinById(skinId) : null;
    const bg = ctx.createRadialGradient(w / 2, h * 0.4, 4, w / 2, h / 2, w * 0.65);
    bg.addColorStop(0, skin ? skin.coat : "#2c2a35");
    bg.addColorStop(1, "#120d18");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h * 0.6);
    const sc = Math.min(w, h) / 56;
    ctx.scale(sc, sc);
    drawChefCharacter(ctx, skin, 1.2, 3);
    ctx.restore();
  }

  function renderThemePreview(canvas, themeId) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const theme = AC.themeById ? AC.themeById(themeId) : null;
    const pal = (theme && theme.palette) ? theme.palette : kitchenPalette("american");

    // Backdrop sky
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#141022");
    sky.addColorStop(1, pal.steel1);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Steel body
    ctx.fillStyle = pal.steel0;
    ctx.fillRect(0, h * 0.52, w, h * 0.48);

    // Tile backsplash
    ctx.fillStyle = pal.tile;
    ctx.fillRect(0, h * 0.52, w, h * 0.22);
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    for (let x = 4; x < w; x += 14) {
      ctx.fillRect(x, h * 0.55, 10, 7);
    }

    // Counter bar
    const bar = ctx.createLinearGradient(0, h * 0.34, 0, h * 0.54);
    bar.addColorStop(0, pal.bar0);
    bar.addColorStop(1, pal.bar1);
    ctx.fillStyle = bar;
    ctx.fillRect(0, h * 0.34, w, h * 0.2);

    // Theme trim accent
    ctx.fillStyle = pal.trim;
    ctx.fillRect(0, h * 0.33, w, 3.5);
    if (themeId === "neon") {
      ctx.fillStyle = "#ff2e93";
      ctx.fillRect(0, h * 0.53, w, 3);
    } else if (themeId === "gold") {
      for (let x = 8; x < w; x += 12) {
        ctx.fillStyle = "#fff1b0";
        ctx.beginPath();
        ctx.arc(x, h * 0.36, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (themeId === "sakura") {
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = "#ffd6e6";
        ctx.beginPath();
        ctx.ellipse(12 + i * 16, h * 0.2 + (i % 2) * 8, 4, 2.2, 0.5 + i, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  AC.art = {
    drawToppingBadge: drawToppingBadge,
    drawAssembledPlate: drawAssembledPlate,
    drawGrillBed: drawGrillBed,
    drawGrillSlot: drawGrillSlot,
    drawBlenderSlot: function (ctx, slot, x, y, compact) {
      ctx.save();
      ctx.translate(x, y);
      if (compact) {
        ctx.translate(0, -4);
        ctx.scale(1, 0.76);
      }
      drawBlender(ctx, slot);
      ctx.restore();
    },
    drawFryerVat: drawFryerVat,
    drawFryerFront: drawFryerFront,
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
    drawPatience: drawPatience,
    drawOrderBubble: drawOrderBubble,
    drawKitchen: drawKitchen,
    drawCounter: drawCounter,
    drawStation: drawStation,
    drawFoodSprite: drawFoodSprite,
    drawPlate: drawPlate,
    drawTrash: drawTrash,
    drawCat: drawCat,
    drawPopup: drawPopup,
    drawParticle: drawParticle,
    drawChefBadge: drawChefBadge,
    renderSkinPreview: renderSkinPreview,
    renderThemePreview: renderThemePreview,
  };
})(window);
