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

  function drawGrillSlot(ctx, slot, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    const busy = slot.item && slot.item.state !== "burnt";
    if (busy) {
      ctx.shadowColor = "rgba(255, 120, 40, 0.8)";
      ctx.shadowBlur = 12;
    }
    drawSprite(ctx, "assets/foods/station_grill.webp", 0, 6, 70, 52);
    ctx.shadowBlur = 0;
    if (slot.item) {
      const stage = cookStage(slot.item);
      if (stage === "ready") {
        ctx.shadowColor = "rgba(255, 214, 90, 0.9)";
        ctx.shadowBlur = 10;
      }
      ctx.save();
      ctx.translate(0, -2);
      drawCookPiece(ctx, slot.item, t);
      ctx.restore();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = stage === "burnt" ? "#444" : stage === "ready" ? "#7CFFB2" : slot.item.state === "warning" ? "#ff9f1c" : "#ffe08a";
      ctx.beginPath();
      ctx.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (slot.item.state === "cooking" ? slot.item.progress : 1));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFryerVat(ctx, slot, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    drawSprite(ctx, "assets/foods/station_fryer.webp", 0, 4, 68, 54);

    const cooking = slot.item && slot.item.state === "cooking";
    const ready = slot.item && (slot.item.state === "ready" || slot.item.state === "warning");
    const burnt = slot.item && slot.item.state === "burnt";
    const lift = ready ? -12 : burnt ? -4 : cooking ? 3 : 0;
    if (cooking) {
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      for (let i = 0; i < 5; i++) {
        const bx = -12 + ((i * 8 + t * 20) % 26);
        const by = 6 - ((t * 18 + i * 7) % 14);
        ctx.beginPath();
        ctx.arc(bx, by, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (slot.item) {
      ctx.save();
      ctx.translate(0, lift);
      if (ready) {
        ctx.shadowColor = "rgba(255, 214, 90, 0.95)";
        ctx.shadowBlur = 12;
      }
      drawCookPiece(ctx, slot.item, t);
      ctx.restore();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = burnt ? "#444" : ready ? "#7CFFB2" : "#ffe08a";
      ctx.beginPath();
      ctx.arc(0, 0, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (slot.item.state === "cooking" ? slot.item.progress : 1));
      ctx.stroke();
    }
    ctx.restore();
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
    } else if (plate.base && !plate.ready) {
      const bun = bunSprite(plate.base);
      if (bun) drawSprite(ctx, bun, 0, -2, 40, 32);
      else {
        const baseFood = region && region.bases && region.bases.find(function (b) { return b.id === plate.base; });
        const food = baseFood && AC.foodById(region, baseFood.dish);
        if (food) drawSprite(ctx, food.sprite, 0, -2, 30, 30, { alpha: 0.92 });
      }
    } else if (plate.food) {
      drawFoodSprite(ctx, plate.food, 0, -4, 42, plate.burnt ? "burnt" : "ready");
    }

    tops.forEach(function (id, i) {
      if (id === "cheese") drawSprite(ctx, "assets/foods/topping_cheese.webp", 16, 8, 16, 16);
      else if (id === "chili") drawSprite(ctx, "assets/foods/topping_chili.webp", 16, 8, 16, 16);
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
