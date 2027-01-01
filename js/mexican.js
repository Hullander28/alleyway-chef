/* Alleyway Chef — readable dishes, ingredients, and orders for every kitchen */
(function (global) {
  "use strict";
  const AC = global.AC;
  const F = function (name) { return "assets/foods/" + name + ".webp"; };
  const CHEESE = F("topping_cheese");
  const CHILI = F("topping_chili");

  // Per-kitchen readability tables. Visual only: recipes, prices, and timing are unchanged.
  const KITCHENS = {
    american: {
      dishes: {
        burger: { label: "Hamburger", color: "#ffc27a", light: "#fff0dc", dark: "#8a4b10", parts: ["burgerbun", "patty"], station: "Grill" },
        hotdog: { label: "Hot Dog", color: "#f2a38f", light: "#ffe7e0", dark: "#8c2f1c", parts: ["dogbun", "dog"], station: "Grill" },
        fries:  { label: "Fries", color: "#ffe27a", light: "#fff8d6", dark: "#7a5c00", parts: ["fries"], station: "Fryer" },
        rings:  { label: "Onion Rings", color: "#e6c48a", light: "#fbf0dc", dark: "#6e4a16", parts: ["rings"], station: "Fryer" },
        shake:  { label: "Milkshake", color: "#f7a8d8", light: "#ffe6f5", dark: "#8a2f68", parts: [], station: "Drink machine" }
      },
      buttons: {
        burgerbun: { sprite: F("bun_burger"), label: "Burger Bun", step: "1 · PLATE" },
        dogbun:    { sprite: F("bun_hotdog"), label: "Hot Dog Bun", step: "1 · PLATE" },
        patty:     { sprite: F("patty_raw"), label: "Patty", step: "2 · COOK" },
        dog:       { sprite: F("frank_raw"), label: "Hot Dog", step: "2 · COOK" },
        fries:     { sprite: F("fries"), label: "Fries", step: "FRY" },
        rings:     { sprite: F("onion_rings"), label: "Onion Rings", step: "FRY" },
        cheese:    { sprite: CHEESE, label: "Cheese", step: "TOPPING" },
        chili:     { sprite: CHILI, label: "Chili", step: "TOPPING" }
      }
    },
    mexican: {
      dishes: {
        taco:       { label: "Taco",         color: "#8ce99a", light: "#e5f8e5", dark: "#236b32", parts: ["tortilla", "tacoFill"], station: "Plancha" },
        quesadilla: { label: "Quesadilla",   color: "#ffbd73", light: "#ffeed8", dark: "#8c4b10", parts: ["shell", "quesaFill"], station: "Plancha" },
        elote:      { label: "Elote",        color: "#ffe96e", light: "#fff8ce", dark: "#705b00", parts: ["corn"], station: "Plancha" },
        churro:     { label: "Churro",       color: "#d8bcff", light: "#f0e7ff", dark: "#603d8c", parts: [], station: "Fryer" },
        nachos:     { label: "Loaded Fries", color: "#ff9f96", light: "#ffe6e2", dark: "#992f28", parts: [], station: "Fryer" },
        horchata:   { label: "Horchata",     color: "#8ed3ff", light: "#e0f3ff", dark: "#1c5e87", parts: [], station: "Drink machine" }
      },
      buttons: {
        tortilla:  { sprite: F("mex_tortilla"),    label: "Tortilla",      step: "1 · PLATE" },
        shell:     { sprite: F("mex_quesa_shell"), label: "Flour Tortilla", step: "1 · PLATE" },
        tacoFill:  { sprite: F("mex_taco_fill"),   label: "Taco Meat",     step: "2 · COOK" },
        quesaFill: { sprite: F("mex_quesa_fill"),  label: "Quesa Filling", step: "2 · COOK" },
        corn:      { sprite: F("mex_corn"),        label: "Fresh Corn",    step: "COOK" },
        churro:    { sprite: F("mex_churro"),      label: "Churro",        step: "FRY" },
        nachos:    { sprite: F("mex_fries"),       label: "Loaded Fries",  step: "FRY" },
        cheese:    { sprite: CHEESE,               label: "Cheese",        step: "TOPPING" },
        salsa:     { sprite: F("mex_salsa"),       label: "Salsa",         step: "TOPPING" }
      }
    },
    smoothie: {
      dishes: {
        berry:    { label: "Berry Blast", color: "#f28fc0", light: "#ffe4f1", dark: "#8c2a5c", parts: ["cup", "berryBase"], station: "Blender" },
        mango:    { label: "Mango-Pineapple", color: "#ffc15e", light: "#fff0d6", dark: "#8a4f00", parts: ["cup", "mangoBase"], station: "Blender" },
        detox:    { label: "Green Detox", color: "#9be08a", light: "#e8f9e2", dark: "#2c6e22", parts: ["cup", "greenBase"], station: "Blender" },
        pbbanana: { label: "PB-Banana", color: "#dcb27a", light: "#f8ecd9", dark: "#6e4a1c", parts: ["cup", "pbBase"], station: "Blender" },
        acai:     { label: "Acai Bowl", color: "#c3a0f0", light: "#f0e7ff", dark: "#56338c", parts: ["acai"], station: "Bowl Bar" },
        juice:    { label: "Juice", color: "#ffe27a", light: "#fff8d6", dark: "#7a5c00", parts: [], station: "Drink machine" }
      },
      buttons: {
        cup:       { sprite: F("sm_cup"), label: "Cup", step: "1 · PLATE" },
        bowlcup:   { sprite: F("sm_bowl"), label: "Empty Bowl", step: "BOWL" },
        berryBase: { sprite: F("sm_berry"), label: "Berry Base", step: "2 · BLEND" },
        mangoBase: { sprite: F("sm_mango"), label: "Mango Base", step: "2 · BLEND" },
        greenBase: { sprite: F("sm_green"), label: "Green Base", step: "2 · BLEND" },
        pbBase:    { sprite: F("sm_pb"), label: "PB Base", step: "2 · BLEND" },
        acai:      { sprite: F("acai_bowl"), label: "Acai Bowl", step: "BOWL BAR" },
        whip:      { sprite: F("sm_whip"), label: "Whip", step: "TOPPING" },
        granola:   { sprite: F("sm_granola"), label: "Granola", step: "TOPPING" }
      }
    },
    veggie: {
      dishes: {
        falafel: { label: "Falafel Wrap", color: "#d9b27a", light: "#f8ecd9", dark: "#6e4a1c", parts: ["wrap", "falafelRaw"], station: "Grill" },
        skewer:  { label: "Veggie Skewer", color: "#9be08a", light: "#e8f9e2", dark: "#2c6e22", parts: ["skewerRaw"], station: "Grill" },
        pita:    { label: "Loaded Pita", color: "#ffc27a", light: "#fff0dc", dark: "#8a4b10", parts: ["pitaBase", "pitaRaw"], station: "Grill" },
        cauli:   { label: "Cauli Bites", color: "#f3e6b8", light: "#fdf8e6", dark: "#6e5e1c", parts: ["cauli"], station: "Fryer" },
        cooler:  { label: "Cooler", color: "#8ed3ff", light: "#e0f3ff", dark: "#1c5e87", parts: [], station: "Drink machine" }
      },
      buttons: {
        wrap:       { sprite: F("vg_wrap"), label: "Wrap Bread", step: "1 · PLATE" },
        pitaBase:   { sprite: F("vg_pita"), label: "Pita Bread", step: "1 · PLATE" },
        falafelRaw: { sprite: F("vg_falafel"), label: "Falafel", step: "2 · COOK" },
        skewerRaw:  { sprite: F("veggie_skewer"), label: "Skewer", step: "COOK" },
        pitaRaw:    { sprite: F("vg_pita_fill"), label: "Pita Fill", step: "2 · COOK" },
        cauli:      { sprite: F("cauliflower_bites"), label: "Cauli Bites", step: "FRY" },
        hummus:     { sprite: F("vg_hummus"), label: "Hummus", step: "TOPPING" },
        sauce:      { sprite: F("vg_sauce"), label: "Sauce", step: "TOPPING" }
      }
    },
    tokyo: {
      dishes: {
        yakitori: { label: "Yakitori", color: "#f2a38f", light: "#ffe7e0", dark: "#8c2f1c", parts: ["skewerStick", "yakitoriRaw"], station: "Grill" },
        ramen:    { label: "Ramen Bowl", color: "#ffe27a", light: "#fff8d6", dark: "#7a5c00", parts: ["ramenBowl", "ramenRaw"], station: "Pot" },
        gyoza:    { label: "Gyoza", color: "#f3e6b8", light: "#fdf8e6", dark: "#6e5e1c", parts: ["gyozaRaw"], station: "Pot" },
        taiyaki:  { label: "Taiyaki", color: "#ffc27a", light: "#fff0dc", dark: "#8a4b10", parts: ["taiyakiRaw"], station: "Grill" },
        tea:      { label: "Tea", color: "#9be08a", light: "#e8f9e2", dark: "#2c6e22", parts: [], station: "Drink machine" }
      },
      buttons: {
        ramenBowl:   { sprite: F("tk_bowl"), label: "Empty Bowl", step: "1 · PLATE" },
        skewerStick: { sprite: F("tk_stick"), label: "Skewer Stick", step: "1 · PLATE" },
        yakitoriRaw: { sprite: F("tk_yakitori"), label: "Raw Yakitori", step: "2 · COOK" },
        ramenRaw:    { sprite: F("tk_noodles"), label: "Ramen Noodles", step: "2 · POT" },
        gyozaRaw:    { sprite: F("tk_gyoza"), label: "Gyoza", step: "POT" },
        gyoza:       { sprite: F("tk_gyoza"), label: "Gyoza", step: "POT" },
        taiyakiRaw:  { sprite: F("tk_taiyaki"), label: "Taiyaki", step: "COOK" },
        egg:         { sprite: F("tk_egg"), label: "Egg", step: "TOPPING" },
        glaze:       { sprite: F("tk_glaze"), label: "Glaze", step: "TOPPING" }
      }
    },
    italian: {
      dishes: {
        pizza:    { label: "Pizza Slice", color: "#ffc27a", light: "#fff0dc", dark: "#8a4b10", parts: ["dough", "pizzaRaw"], station: "Oven" },
        meatball: { label: "Meatball Sub", color: "#f2a38f", light: "#ffe7e0", dark: "#8c2f1c", parts: ["subbun", "meatRaw"], station: "Flat Top" },
        knots:    { label: "Garlic Knots", color: "#f3e6b8", light: "#fdf8e6", dark: "#6e5e1c", parts: ["knotRaw"], station: "Oven" },
        cannoli:  { label: "Cannoli", color: "#d8bcff", light: "#f0e7ff", dark: "#603d8c", parts: ["cannoli"], station: "Flat Top" },
        soda:     { label: "Soda", color: "#8ed3ff", light: "#e0f3ff", dark: "#1c5e87", parts: [], station: "Drink machine" }
      },
      buttons: {
        dough:    { sprite: F("it_dough"), label: "Pizza Dough", step: "1 · PLATE" },
        subbun:   { sprite: F("it_sub"), label: "Sub Bun", step: "1 · PLATE" },
        pizzaRaw: { sprite: F("pizza_slice"), label: "Pizza", step: "2 · OVEN" },
        meatRaw:  { sprite: F("it_meat"), label: "Meatballs", step: "2 · FLAT TOP" },
        knotRaw:  { sprite: F("it_knots"), label: "Knot Dough", step: "OVEN" },
        cannoli:  { sprite: F("cannoli"), label: "Cannoli", step: "FLAT TOP" },
        cheese:   { sprite: CHEESE, label: "Cheese", step: "TOPPING" },
        marinara: { sprite: F("it_marinara"), label: "Marinara", step: "TOPPING" }
      }
    },
    bbq: {
      dishes: {
        slider:    { label: "Pork Slider", color: "#ffc27a", light: "#fff0dc", dark: "#8a4b10", parts: ["sliderbun", "pork"], station: "Smoker" },
        ribs:      { label: "Ribs", color: "#f2a38f", light: "#ffe7e0", dark: "#8c2f1c", parts: ["ribsRaw"], station: "Smoker" },
        mac:       { label: "Mac & Cheese", color: "#ffe27a", light: "#fff8d6", dark: "#7a5c00", parts: ["macRaw"], station: "Skillet" },
        cornbread: { label: "Cornbread", color: "#f3e6b8", light: "#fdf8e6", dark: "#6e5e1c", parts: ["breadRaw"], station: "Skillet" },
        sweetTea:  { label: "Sweet Tea", color: "#e0b070", light: "#f8ecd9", dark: "#6e4a1c", parts: [], station: "Drink machine" }
      },
      buttons: {
        sliderbun: { sprite: F("bb_bun"), label: "Slider Bun", step: "1 · PLATE" },
        pork:      { sprite: F("bb_pork"), label: "Pulled Pork", step: "2 · SMOKE" },
        ribsRaw:   { sprite: F("bbq_ribs"), label: "Ribs", step: "SMOKE" },
        macRaw:    { sprite: F("mac_cheese"), label: "Mac & Cheese", step: "SKILLET" },
        breadRaw:  { sprite: F("cornbread"), label: "Cornbread", step: "SKILLET" },
        bbq:       { sprite: F("bb_sauce"), label: "BBQ Sauce", step: "TOPPING" },
        slaw:      { sprite: F("bb_slaw"), label: "Slaw", step: "TOPPING" }
      }
    }
  };

  const TOPPINGS = {
    cheese:  { sprite: CHEESE, label: "Cheese", bg: "#ffe58a", ring: "#b58a13" },
    chili:   { sprite: CHILI, label: "Chili", bg: "#ffc9b0", ring: "#a33a1c" },
    salsa:   { sprite: F("mex_salsa"), label: "Salsa", bg: "#ffd0c8", ring: "#c7352b" },
    whip:    { sprite: F("sm_whip"), label: "Whip", bg: "#ffffff", ring: "#9a8f86" },
    granola: { sprite: F("sm_granola"), label: "Granola", bg: "#f3dcb0", ring: "#9a6a2a" },
    hummus:  { sprite: F("vg_hummus"), label: "Hummus", bg: "#f8e6b8", ring: "#a8843a" },
    sauce:   { sprite: F("vg_sauce"), label: "Sauce", bg: "#ffc8bd", ring: "#c7352b" },
    egg:     { sprite: F("tk_egg"), label: "Egg", bg: "#fff4c8", ring: "#c9a12a" },
    glaze:   { sprite: F("tk_glaze"), label: "Glaze", bg: "#e2c4a8", ring: "#5a2e14" },
    marinara:{ sprite: F("it_marinara"), label: "Marinara", bg: "#ffc8bd", ring: "#c7352b" },
    bbq:     { sprite: F("bb_sauce"), label: "BBQ Sauce", bg: "#e6bfa4", ring: "#6a2412" },
    slaw:    { sprite: F("bb_slaw"), label: "Slaw", bg: "#eef3cf", ring: "#7d8a3a" }
  };

  let RID = "mexican";
  let DISHES = KITCHENS.mexican.dishes;
  let BUTTONS = KITCHENS.mexican.buttons;

  function use(region) {
    const id = region && region.id ? region.id : region;
    if (id && KITCHENS[id]) {
      RID = id;
      DISHES = KITCHENS[id].dishes;
      BUTTONS = KITCHENS[id].buttons;
    }
    return !!(id && KITCHENS[id]);
  }

  function active(region) {
    const id = region && region.id ? region.id : region;
    return !!(id && KITCHENS[id]);
  }

  function toppingSprite(id) {
    return TOPPINGS[id] ? TOPPINGS[id].sprite : null;
  }

  function recipe(item) {
    const d = DISHES[item.id];
    if (!d) return [];
    const out = d.parts.map(function (id) {
      return { sprite: BUTTONS[id].sprite, label: BUTTONS[id].label, kind: "ingredient" };
    });
    (item.toppings || []).forEach(function (id) {
      const t = TOPPINGS[id];
      if (t) out.push({ sprite: t.sprite, label: t.label, kind: "topping", id: id });
    });
    return out;
  }

  function topBg(id) { return TOPPINGS[id] ? TOPPINGS[id].bg : "#ffe58a"; }
  function topRing(id) { return TOPPINGS[id] ? TOPPINGS[id].ring : "#b58a13"; }
  function topLabel(id) { return TOPPINGS[id] ? TOPPINGS[id].label : id; }

  function font(ctx, size) {
    ctx.font = "bold " + size + "px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
  }

  function text(ctx, value, x, y, size, maxW, color) {
    let s = size;
    font(ctx, s);
    while (s > 7 && ctx.measureText(value).width > maxW) {
      s -= 0.5;
      font(ctx, s);
    }
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, maxW);
  }

  function tag(ctx, value, x, y, color, size, maxW) {
    const A = AC.art;
    ctx.save();
    font(ctx, size || 10);
    const w = Math.min(maxW || 100, ctx.measureText(value).width + 10);
    const h = (size || 10) + 5;
    A.fillRound(ctx, x - w / 2, y - h / 2, w, h, 5, "rgba(24,16,25,0.94)");
    text(ctx, value, x, y + 0.5, size || 10, w - 6, color || "#fff6e8");
    ctx.restore();
  }

  function drawRecipe(ctx, item, x, y, width, size) {
    const A = AC.art;
    const parts = recipe(item);
    const d = DISHES[item.id];
    ctx.save();
    if (item.done) ctx.globalAlpha *= 0.35;
    if (!parts.length) {
      text(ctx, d.station, x, y, 10.5, width, "#665548");
      ctx.restore();
      return;
    }
    const gap = parts.length === 1 ? 0 : 9;
    if (parts.length === 1 && d.parts.length === 1) {
      // Fresh corn is grilled on its own.
      const s = size;
      font(ctx, 10.5);
      const label = d.station;
      const lw = ctx.measureText(label).width;
      const total = Math.min(width, s + 4 + lw);
      const left = x - total / 2;
      A.drawSprite(ctx, parts[0].sprite, left + s / 2, y, s, s);
      text(ctx, label, left + s + 4 + (total - s - 4) / 2, y, 10.5, Math.max(8, total - s - 3), d.dark);
    } else {
      const s = Math.min(size, (width - gap * (parts.length - 1)) / parts.length);
      const total = s * parts.length + gap * (parts.length - 1);
      parts.forEach(function (p, i) {
        const px = x - total / 2 + s / 2 + i * (s + gap);
        if (p.kind === "topping") {
          ctx.save();
          ctx.beginPath();
          ctx.arc(px, y, s / 2 + 1.5, 0, Math.PI * 2);
          ctx.fillStyle = topBg(p.id);
          ctx.fill();
          ctx.strokeStyle = topRing(p.id);
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        }
        A.drawSprite(ctx, p.sprite, px, y, s, s);
        if (i < parts.length - 1) text(ctx, "+", px + s / 2 + gap / 2, y, 11, gap, "#5b493d");
      });
    }
    ctx.restore();
  }

  function drawParts(ctx, item, cx, cy, width, size) {
    const A = AC.art;
    const d = DISHES[item.id];
    const parts = recipe(item);
    ctx.save();
    if (item.done) ctx.globalAlpha *= 0.35;
    if (!parts.length) {
      text(ctx, d.station, cx, cy, 10.5, width, d.dark);
    } else if (parts.length === 1 && d.parts.length === 1) {
      const sz = size;
      const label = d.station;
      font(ctx, 10.5);
      const lw = Math.min(ctx.measureText(label).width, width - sz - 3);
      const left = cx - (sz + 3 + lw) / 2;
      A.drawSprite(ctx, parts[0].sprite, left + sz / 2, cy, sz, sz);
      text(ctx, label, left + sz + 3 + lw / 2, cy, 10.5, lw + 1, d.dark);
    } else {
      const gap = parts.length > 1 ? (parts.length === 3 ? 5 : 8) : 0;
      const sz = Math.min(size, (width - gap * (parts.length - 1)) / parts.length);
      const total = sz * parts.length + gap * (parts.length - 1);
      parts.forEach(function (part, i) {
        const px = cx - total / 2 + sz / 2 + i * (sz + gap);
        if (part.kind === "topping") {
          A.fillRound(ctx, px - sz / 2 - 1, cy - sz / 2 - 1, sz + 2, sz + 2, 5,
            topBg(part.id));
        }
        A.drawSprite(ctx, part.sprite, px, cy, sz, sz);
        if (i < parts.length - 1) text(ctx, "+", px + sz / 2 + gap / 2, cy, 10, gap + 1, "#5b493d");
      });
    }
    ctx.restore();
  }

  function drawOrder(ctx, x, y, customer, game) {
    if (game) use(game.region);
    const A = AC.art;
    const items = customer.needed;
    const n = items.length;
    const w = 122;
    const h = n === 1 ? 79 : n === 2 ? 91 : 114;
    let absoluteTop = 73;
    if (game && game.ui && game.ui.missionStrip && !game.landscape) {
      const now = performance.now();
      if (!game._mexHud || now - game._mexHud.time > 250 || game._mexHud.scale !== game.scale || game._mexHud.oy !== game.oy) {
        const hud = game.ui.missionStrip.getBoundingClientRect();
        const canvas = game.canvas.getBoundingClientRect();
        game._mexHud = {
          time: now, scale: game.scale, oy: game.oy,
          bottom: hud.height && game.scale ? (hud.bottom - canvas.top - game.oy) / game.scale : 0
        };
      }
      absoluteTop = Math.max(absoluteTop, Math.min(90, game._mexHud.bottom + 4));
    }
    const top = absoluteTop - y;

    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = customer.vip ? "#ffe7a3" : "#fffaf2";
    ctx.shadowColor = customer.vip ? "rgba(255,196,64,0.95)" : "rgba(20,10,15,0.4)";
    ctx.shadowBlur = customer.vip ? 12 : 5;
    A.roundRect(ctx, -w / 2, top, w, h, 12);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = customer.vip ? "#dca92e" : n === 1 && DISHES[items[0].id] ? DISHES[items[0].id].dark : "#6b5140";
    ctx.lineWidth = customer.vip ? 3 : 2;
    A.roundRect(ctx, -w / 2, top, w, h, 12);
    ctx.stroke();

    function finished(item, cx, cy, size) {
      const d = DISHES[item.id];
      ctx.save();
      if (item.done) ctx.globalAlpha = 0.3;
      if (d) {
        ctx.fillStyle = customer.vip ? "#fff3cc" : d.light;
        ctx.beginPath();
        ctx.arc(cx, cy, size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      A.drawSprite(ctx, item.sprite, cx, cy, size, size);
      ctx.restore();
      if (item.done) {
        ctx.save();
        ctx.fillStyle = "#1f9d55";
        ctx.beginPath();
        ctx.arc(cx + size * 0.3, cy + size * 0.28, 7, 0, Math.PI * 2);
        ctx.fill();
        text(ctx, "✓", cx + size * 0.3, cy + size * 0.28, 11, 14, "#fff");
        ctx.restore();
      }
    }

    if (n === 1) {
      const item = items[0];
      const d = DISHES[item.id];
      const parts = recipe(item);
      finished(item, -32, top + 29, 48);
      if (d) {
        const right = 25;
        if (parts.length === 3 || (d.parts.length === 1 && parts.length === 2)) {
          // Main ingredients on the first line, requested topping beneath.
          const base = { id: item.id, toppings: [], done: item.done };
          drawParts(ctx, base, right, top + 16, 64, 26);
          parts.filter(function (part) { return part.kind === "topping"; }).forEach(function (part) {
            A.fillRound(ctx, right - 32, top + 31, 64, 23, 7, topBg(part.id));
            A.drawSprite(ctx, part.sprite, right - 20, top + 42.5, 21, 21, { alpha: item.done ? 0.3 : 1 });
            text(ctx, "+ " + part.label, right + 11, top + 42.5, part.label.length > 7 ? 9 : 11, 42, "#39271e");
          });
        } else if (d.parts.length === 1) {
          A.drawSprite(ctx, parts[0].sprite, right, top + 21, 31, 31, { alpha: item.done ? 0.3 : 1 });
          text(ctx, d.station, right, top + 44, 11.5, 64, d.dark);
        } else {
          drawParts(ctx, item, right, top + 29, 64, 28);
        }
        A.fillRound(ctx, -w / 2 + 4, top + h - 21, w - 8, 17, 6, d.color);
        text(ctx, d.label, 0, top + h - 12, 14, w - 14, "#291d20");
      }
    } else {
      const rowH = (h - 8 - (n - 1) * 2) / n;
      items.forEach(function (item, i) {
        const d = DISHES[item.id];
        const ry = top + 4 + i * (rowH + 2);
        const cy = ry + rowH / 2;
        if (!d) {
          finished(item, 0, cy, rowH);
          return;
        }
        A.fillRound(ctx, -w / 2 + 3, ry, w - 6, rowH, 7, customer.vip ? "#fff3cc" : d.light);
        const size = n === 2 ? 38 : 33;
        finished(item, -56 + size / 2, cy, size);
        const left = -56 + size + 2;
        const right = 57;
        const cx = (left + right) / 2;
        const width = right - left;
        A.fillRound(ctx, left, ry + 1, width, n === 2 ? 16 : 15, 5, d.color);
        text(ctx, d.label, cx, ry + (n === 2 ? 9 : 8.5), n === 2 ? 13 : 12, width - 3, "#291d20");
        const restTop = ry + (n === 2 ? 17 : 16);
        const restH = ry + rowH - restTop;
        drawParts(ctx, item, cx, restTop + restH / 2, width, restH - 1);
      });
    }

    if (customer.vip) A.drawSprite(ctx, AC.PROPS.star, w / 2 - 5, top + 3, 16, 16);
    if (customer.chili) A.drawSprite(ctx, AC.PROPS.chili, -w / 2 + 5, top + 3, 16, 16);
    ctx.restore();
  }

  function trayColor(b) {
    if (b.kind === "top") {
      if (RID === "mexican") return b.item.id === "salsa" ? "#ff9f96" : "#ffe96e";
      const t = TOPPINGS[b.item.id];
      return t ? t.ring : "#ffe96e";
    }
    const d = DISHES[b.item.dish];
    return d ? d.color : "#fff6e8";
  }

  function drawTrayButton(game, ctx, b, y) {
    if (!use(game.region)) return false;
    const A = AC.art;
    const info = BUTTONS[b.item.id];
    if (!info) return false;
    const color = trayColor(b);
    const cx = b.x + b.w / 2;
    ctx.save();
    A.fillRound(ctx, b.x + 1, y + 1, b.w - 2, b.h - 2, 10, "rgba(20,23,30,0.82)");
    A.roundRect(ctx, b.x + 1, y + 1, b.w - 2, b.h - 2, 10);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.globalAlpha = 1;

    const compact = b.h < 64;
    const textH = compact ? 25 : 30;
    const size = Math.max(20, Math.min(b.w - 12, b.h - textH - 5, 62));
    const iconY = y + 3 + (b.h - textH - 3) / 2;
    A.drawSprite(ctx, info.sprite, cx, iconY, size, size);

    const labelY = y + b.h - (compact ? 19 : 22);
    text(ctx, info.label, cx, labelY, 12.5, b.w - 8, "#fffaf2");
    text(ctx, info.step, cx, y + b.h - (compact ? 8 : 9), 9.5, b.w - 8, color);
    ctx.restore();
    return true;
  }

  function decorateLandButton(game, btn, b) {
    if (!use(game.region)) return;
    const info = BUTTONS[b.item.id];
    if (!info) return;
    btn.classList.add("mex-land-btn");
    btn.style.setProperty("--mex-color", trayColor(b));
    const label = document.createElement("span");
    label.className = "mex-land-label";
    label.textContent = info.label;
    const step = document.createElement("small");
    step.className = "mex-land-step";
    step.textContent = info.step;
    btn.appendChild(label);
    btn.appendChild(step);
    btn.setAttribute("aria-label", info.label + ", " + info.step);
  }

  function stationLabel(ctx, item, x, y, maxW, region) {
    if (region) use(region);
    if (!item || !item.food) return;
    const d = DISHES[item.food.id];
    if (!d) return;
    let value = d.label;
    let color = d.color;
    if (item.state === "burnt") { value = "BURNT"; color = "#ff9f96"; }
    else if (item.state === "warning") { value = d.label + " · HOT"; color = "#ffad66"; }
    else if (item.state === "ready") { color = "#9dffc4"; }
    tag(ctx, value, x, y, color, 10.5, maxW || 84);
  }

  function cookingSprite(item, region) {
    if (region) use(region);
    if (!item) return null;
    const id = item.source && item.source.id;
    if (RID !== "american" && id && BUTTONS[id]) return BUTTONS[id].sprite;
    return item.food ? item.food.sprite : null;
  }

  function drinkLabel(ctx, region, x, y, size) {
    if (!use(region)) return;
    const drink = region.foods.find(function (f) { return f.kind === "drink"; });
    const d = drink && DISHES[drink.id];
    if (!d) return;
    tag(ctx, d.label, x, y, d.color, size >= 92 ? 12 : 11, 110);
  }

  function plateBaseSprite(base, region) {
    if (!use(region) || RID === "american") return null;
    return BUTTONS[base] ? BUTTONS[base].sprite : null;
  }

  function trayColorFor(b, region) {
    use(region);
    return trayColor(b);
  }

  function element(tagName, cls, content) {
    const el = document.createElement(tagName);
    if (cls) el.className = cls;
    if (content != null) el.textContent = content;
    return el;
  }

  function img(src, alt, cls) {
    const el = document.createElement("img");
    el.src = src;
    el.alt = alt || "";
    el.className = cls || "";
    return el;
  }

  function syncLandscape(game) {
    let root = game._mexLand;
    const stage = game.ui.stage;
    const sideW = game.ox || 0;
    const show = game.landscape && game.mode === "playing" && game.round && !game.paused &&
      game.region && active(game.region) && sideW >= 205;
    document.body.classList.toggle("mex-landscape", !!(game.landscape && game.mode === "playing" && game.region && active(game.region)));
    if (!show) {
      if (root) root.classList.add("hidden");
      return;
    }
    if (!root) {
      root = element("div", "mex-land");
      root.id = "mexLandscapeOrders";
      stage.appendChild(root);
      game._mexLand = root;
      root.addEventListener("click", function (ev) {
        const card = ev.target.closest("[data-customer]");
        if (!card || game.mode !== "playing" || game.paused || !game.round) return;
        ev.preventDefault();
        ev.stopPropagation();
        const i = Number(card.dataset.customer);
        const c = game.round.customers[i];
        if (!c || c.leave > 0) return;
        if (!game.ui.tutorial.classList.contains("hidden")) {
          game.ui.tutorial.classList.add("hidden");
          game.save.tutorialSeen = true;
          AC.save.persist(game.save);
        }
        if (AC.audio && AC.audio.tap) AC.audio.tap();
        game.tapCustomer(i);
      });
    }
    root.classList.remove("hidden");
    const r = game.round;
    const unlocked = game.unlockedFoods().map(function (f) { return f.id; });
    const key = JSON.stringify([
      game.region.id, Math.round(sideW), Math.round(game.ox + 390 * game.scale), stage.clientWidth,
      unlocked,
      r.customers.map(function (c) {
        return c && c.leave <= 0 ? c.needed.map(function (n) { return [n.id, n.toppings || [], !!n.done, n.sprite]; }) : null;
      })
    ]);
    if (root.dataset.key === key) return;
    root.dataset.key = key;
    root.innerHTML = "";
    use(game.region);

    const left = element("div", "mex-land-panel mex-land-left");
    const right = element("div", "mex-land-panel mex-land-right");
    left.style.width = Math.min(350, sideW - 24) + "px";
    right.style.width = Math.min(350, sideW - 24) + "px";
    right.style.left = Math.round(game.ox + 390 * game.scale + 12) + "px";
    left.appendChild(element("div", "mex-land-title", "Current orders"));

    ["Left customer", "Middle customer", "Right customer"].forEach(function (position, i) {
      const c = r.customers[i];
      const active = c && c.leave <= 0;
      const card = element(active ? "button" : "div", "mex-order-card" + (active ? "" : " empty"));
      if (active) {
        card.type = "button";
        card.dataset.customer = String(i);
        card.setAttribute("aria-label", position + ": " + c.needed.map(function (n) {
          return (DISHES[n.id] || {}).label || n.id;
        }).join(", "));
      }
      card.appendChild(element("div", "mex-order-who", position.replace(" customer", "")));
      const row = element("div", "mex-order-items");
      if (!active) row.appendChild(element("span", "mex-order-wait", "Waiting for a customer"));
      else c.needed.forEach(function (item) {
        const d = DISHES[item.id];
        const cell = element("div", "mex-order-item" + (item.done ? " done" : ""));
        if (d) {
          cell.style.setProperty("--mex-color", d.color);
          cell.style.setProperty("--mex-light", d.light);
        }
        const name = element("div", "mex-order-name", (item.done ? "✓ " : "") + (d ? d.label : item.id));
        cell.appendChild(img(item.sprite, d ? d.label : item.id, "mex-order-dish"));
        const details = element("div", "mex-order-details");
        details.appendChild(name);
        const parts = recipe(item);
        const rec = element("div", "mex-order-recipe");
        if (!parts.length) rec.appendChild(element("span", "", d ? d.station : ""));
        parts.forEach(function (p, j) {
          if (j) rec.appendChild(element("span", "mex-plus", "+"));
          rec.appendChild(img(p.sprite, p.label, p.kind === "topping" ? "mex-top" : ""));

        });
        details.appendChild(rec);
        (item.toppings || []).forEach(function (id) {
          details.appendChild(element("div", "mex-order-topping", "+ " + topLabel(id)));
        });

        cell.appendChild(details);
        row.appendChild(cell);
      });
      card.appendChild(row);
      if (i === 2) {
        card.classList.add("mex-order-card-right");
        right.appendChild(card);
      } else {
        left.appendChild(card);
      }
    });

    right.style.marginLeft = "0";
    right.classList.add("mex-guide");
    right.appendChild(element("div", "mex-land-title", "How to prepare"));
    const guide = element("div", "mex-guide-list");
    unlocked.forEach(function (id) {
      const d = DISHES[id];
      const food = AC.foodById(game.region, id);
      if (!d || !food) return;
      const row = element("div", "mex-guide-row");
      row.style.setProperty("--mex-color", d.color);
      row.appendChild(img(food.sprite, d.label, "mex-guide-dish"));
      const copy = element("div", "mex-guide-copy");
      copy.appendChild(element("strong", "mex-guide-name", d.label));
      row.appendChild(copy);
      const steps = element("div", "mex-guide-steps");
      if (d.parts.length) {
        d.parts.forEach(function (p, j) {
          if (j) steps.appendChild(element("span", "mex-plus", "+"));
          const part = element("span", "mex-guide-part");
          part.appendChild(img(BUTTONS[p].sprite, "", ""));
          part.appendChild(element("span", "", p === "shell" ? "Flour tortilla" : BUTTONS[p].label));
          steps.appendChild(part);
        });
      } else {
        steps.appendChild(element("span", "mex-guide-simple", d.station));
      }
      copy.appendChild(steps);
      guide.appendChild(row);
    });
    right.appendChild(guide);
    root.appendChild(left);
    root.appendChild(right);
  }

  const ALL = [];
  Object.keys(KITCHENS).forEach(function (k) {
    const b = KITCHENS[k].buttons;
    Object.keys(b).forEach(function (id) { if (ALL.indexOf(b[id].sprite) === -1) ALL.push(b[id].sprite); });
  });
  Object.keys(TOPPINGS).forEach(function (id) { if (ALL.indexOf(TOPPINGS[id].sprite) === -1) ALL.push(TOPPINGS[id].sprite); });

  AC.mex = {
    ingredients: ALL,
    kitchens: KITCHENS,
    active: active,
    use: use,
    drinkLabel: drinkLabel,
    plateBaseSprite: plateBaseSprite,
    buttonSprite: function (item, region) {
      if (!use(region)) return null;
      return BUTTONS[item.id] ? BUTTONS[item.id].sprite : null;
    },
    toppingInfo: function (id) { return TOPPINGS[id] || null; },
    buttons: BUTTONS,
    dishes: DISHES,
    toppingSprite: toppingSprite,
    drawOrder: drawOrder,
    drawTrayButton: drawTrayButton,
    decorateLandButton: decorateLandButton,
    stationLabel: stationLabel,
    cookingSprite: cookingSprite,
    syncLandscape: syncLandscape,
    tag: tag
  };
})(window);
