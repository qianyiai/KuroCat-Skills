(() => {
  const api = window.KuroSkill;
  const key = 'garden-v1';
  const pressesPerWater = 500;
  const stages = [
    { name: '小树苗', at: 0, sprite: 'seedling', height: 81 },
    { name: '小松树', at: 1, sprite: 'young', height: 114 },
    { name: '小圣诞树', at: 5, sprite: 'small', height: 165 },
    { name: '圣诞树', at: 15, sprite: 'mature', height: 213 },
    { name: '完整的圣诞树', at: 25, sprite: 'mature', height: 213 },
  ];
  const maxWatered = stages[stages.length - 1].at;
  const homePrice = 5;
  const furnishings = {
    flower: { name: '花盆', price: 2, limit: 2, unit: '盆' },
    bench: { name: '长椅', price: 5, limit: 1, unit: '张' },
    lamp: { name: '路灯', price: 3, limit: 2, unit: '盏' },
    pond: { name: '池塘', price: 15, limit: 1, unit: '个', fixture: true },
    house: { name: '房子', price: 20, limit: 1, unit: '间', fixture: true },
  };
  const lawnSpots = [
    [19, 60], [29, 65], [36, 73], [35, 56], [45, 47], [54, 55],
    [64, 64], [68, 82], [54, 84], [81, 54], [44, 67],
  ];
  const ornaments = {
    bell: { name: '小铃铛' },
    red: { name: '红彩球' },
    blue: { name: '蓝彩球' },
    bow: { name: '蝴蝶结' },
    star: { name: '树顶星星', fixed: 'star' },
    lights: { name: '灯串', fixed: 'lights' },
  };
  const spriteSources = window.saplingSpriteSources;
  const sprites = {};
  const canvas = document.querySelector('#tree');
  const panel = document.querySelector('.garden');
  const scene = document.querySelector('.scene');
  const closeButton = document.querySelector('#close-garden');
  const ctx = canvas.getContext('2d');
  const branchLayer = document.querySelector('#branches');
  const waterButton = document.querySelector('#water');
  const boxButton = document.querySelector('#box');
  const tray = document.querySelector('#tray');
  const trayItems = document.querySelector('#tray-items');
  const trayPages = document.querySelector('#tray-pages');
  const trayPrev = document.querySelector('#tray-prev');
  const trayNext = document.querySelector('#tray-next');
  const ornamentsPerPage = 5;
  const message = document.querySelector('#message');
  const redeemTree = document.querySelector('#redeem-tree');
  const openHome = document.querySelector('#open-home');
  const treeView = document.querySelector('#tree-view');
  const homeView = document.querySelector('#home-view');
  const yard = document.querySelector('#yard');
  const yardTree = document.querySelector('#yard-tree');
  const yardFixtures = document.querySelector('#yard-fixtures');
  const yardItems = document.querySelector('#yard-items');
  const yardControls = document.querySelector('#yard-controls');
  const yardInventory = document.querySelector('#yard-inventory');
  const arrangeYard = document.querySelector('#arrange-yard');
  const exchangeList = document.querySelector('#exchange-list');
  const unlockHome = document.querySelector('#unlock-home');
  const homeMessage = document.querySelector('#home-message');
  const homeArt = window.saplingHomeArt;
  let state;
  let selected;
  let editing;
  let trayPage = 0;
  let pouring = false;
  let pourTimer;
  let wateringHold;
  let skipWaterClick = false;
  let pending = Promise.resolve();
  let dockSignature;
  let view = 'tree';
  let furnishingId;

  const stageIndex = () => stages.reduce((index, stage, current) => state.watered >= stage.at ? current : index, 0);
  const isMature = () => state.watered >= maxWatered;
  const extraBranches = () => isMature() ? 1 : 0;
  const earnedBranches = watered => Math.max(0, Math.floor((watered - 15) / 10));
  const bestWatered = () => Math.max(state.bestWatered ?? 0, state.watered);
  const spentWater = () => state.waterSpent ?? state.watered;
  const giftCredits = () => state.giftCredits ?? Math.max(earnedBranches(state.watered), state.gifts.length);
  const waterCount = () => Math.max(0, Math.floor(state.presses / pressesPerWater) + (state.waterGranted ?? 0) - spentWater());
  const availableGifts = () => giftCredits() - state.gifts.length;
  const coinCount = () => state.coins ?? 0;
  const say = text => { message.textContent = text; };

  function queue(action) {
    pending = pending.then(action).catch(() => {
      if (view === 'tree') say('暂时无法更新小树，稍后再试。');
      else homeMessage.textContent = '暂时无法保存家园，稍后再试。';
    });
  }

  function inventory() {
    return [
      ...(bestWatered() >= 1 ? [['first-bell', 'bell']] : []),
      ...(bestWatered() >= 5 ? [['first-red', 'red'], ['first-blue', 'blue']] : []),
      ...(bestWatered() >= 15 ? [['first-star', 'star'], ['first-lights', 'lights']] : []),
      ...state.gifts.map((kind, index) => [`gift-${index}`, kind]),
    ].map(([id, kind]) => ({ id, kind, ...ornaments[kind] }));
  }

  function layout() {
    const stage = stageIndex();
    const places = stage === 0 ? [] : [{ id: 'front', x: 309, y: 184 }];
    if (stage >= 2) places.push({ id: 'left', x: 263, y: 190 }, { id: 'right', x: 353, y: 184 });
    if (stage >= 3) places.push(
      { id: 'middle-left', x: 280, y: 140 }, { id: 'middle-right', x: 337, y: 142 },
      { id: 'star', x: 308, y: 25 }, { id: 'lights', x: 309, y: 157 },
    );
    // Keep previously attached ornaments visible when an older save has several extra branches.
    const branchCount = Math.max(extraBranches(), earnedBranches(state.watered));
    const branches = Array.from({ length: branchCount }, (_, index) => {
      const side = index % 2 === 0 ? -1 : 1;
      const row = Math.floor(index / 2);
      const spacing = Math.min(26, 117 / Math.ceil(branchCount / 2));
      const y = 215 - spacing * row;
      return { id: `branch-${index}`, x: 308 + side * (103 - (215 - y) * 0.32), y, side };
    });
    return { stage: stages[stage], branches, places: [...places, ...branches] };
  }

  async function loadSprites() {
    await Promise.all(Object.entries(spriteSources).map(async ([name, source]) => {
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        image.src = source;
      });
      sprites[name] = image;
    }));
  }

  function drawSprite(name, center, bottom, height) {
    const image = sprites[name];
    const width = height * image.naturalWidth / image.naturalHeight;
    ctx.drawImage(image, center - width / 2, bottom - height, width, height);
  }

  function paint({ stage, branches, places }, items = inventory()) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.save();
    ctx.scale(canvas.width / 480, canvas.height / 304);
    drawSprite('pot', 308, 276, 61);
    const bough = sprites.seedling;
    const foliageHeight = bough.naturalHeight * 0.76;
    for (const { x, y, side } of branches) {
      ctx.save();
      ctx.translate(x - side * 2, y);
      ctx.rotate(side * Math.PI / 3.5);
      ctx.drawImage(bough, 0, 0, bough.naturalWidth, foliageHeight, -18, -20, 36, 38);
      ctx.restore();
    }
    drawSprite(stage.sprite, 308, 235, stage.height);
    if (state.placed['first-lights']) drawSprite('lights', 308, 176, 45);
    for (const spot of places) {
      const item = items.find(each => state.placed[each.id] === spot.id);
      if (!item || item.kind === 'lights') continue;
      const height = item.kind === 'star' ? 31 : 25;
      drawSprite(item.kind, spot.x, spot.y + height / 2, height);
    }
    drawSprite(pouring ? 'cat-pour' : 'cat-idle', pouring ? 177 : 165, 269, 125);
    if (pouring) {
      ctx.beginPath();
      ctx.moveTo(242, 212);
      ctx.quadraticCurveTo(267, 209, 285, 231);
      ctx.setLineDash([3, 6]);
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#8cc7eb';
      ctx.stroke();
    }
    ctx.restore();
  }

  function button(text, label, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = text;
    el.setAttribute('aria-label', label);
    el.addEventListener('click', action);
    return el;
  }

  function addOrnamentImage(el, kind) {
    const image = document.createElement('img');
    image.src = spriteSources[kind];
    image.alt = '';
    el.append(image);
  }

  function render() {
    const index = stageIndex();
    const stage = stages[index];
    document.querySelector('#stage').textContent = stage.name;
    document.querySelector('#growth').textContent = isMature()
      ? `Lv. ${index + 1} · 已长成 · 兑换后重种`
      : `Lv. ${index + 1} · 再浇 ${stages[index + 1].at - state.watered} 次升级`;
    document.querySelector('#tree-balance').textContent = `${coinCount()} 喵喵币`;
    const water = waterCount();
    const remainder = pressesPerWater - state.presses % pressesPerWater;
    waterButton.textContent = water ? `浇水 · ${water}` : `再敲 ${remainder} 下攒一份水`;
    waterButton.hidden = isMature();
    waterButton.disabled = !water || isMature();
    redeemTree.hidden = !isMature();
    openHome.textContent = state.home ? '家园' : '家园 · 5 币开通';
    openHome.disabled = false;
    boxButton.textContent = availableGifts() ? `装饰盒 · ${availableGifts()} 件待选` : '装饰盒';
    boxButton.setAttribute('aria-expanded', String(!tray.hidden));

    const garden = layout();
    const items = inventory();
    const active = items.find(item => item.id === selected);
    paint(garden, items);
    if (view !== 'tree') renderHome();
    branchLayer.replaceChildren();
    for (const spot of garden.places) {
      const hung = items.find(item => state.placed[item.id] === spot.id);
      if (!hung && (!active || active.fixed || spot.id === 'star' || spot.id === 'lights')) continue;
      const el = button('', hung ? `调整${hung.name}` : '挂在这根枝上', () => {
        if (!hung) return place(active.id, spot.id);
        tray.hidden = false;
        trayPage = 0;
        selected = undefined;
        editing = hung.id;
        render();
      });
      el.className = `branch${hung ? ' occupied' : ''}${spot.id === 'lights' ? ' light-string' : ''}`;
      el.style.left = `${100 * spot.x / 480}%`;
      el.style.top = `${100 * spot.y / 304}%`;
      if (hung) el.setAttribute('aria-pressed', String(editing === hung.id));
      branchLayer.append(el);
    }

    if (tray.hidden) return;
    const controls = [];
    const held = items.find(item => item.id === editing);
    if (held) {
      if (!held.fixed) controls.push(button('挪位置', `挪动${held.name}`, () => {
        selected = held.id;
        editing = undefined;
        say('点一根空枝，把它挪过去。');
        render();
      }));
      controls.push(button('取下', `取下${held.name}`, () => place(held.id)));
    }
    for (const item of items.filter(item => !state.placed[item.id])) {
      const el = button('', item.name, () => {
        if (item.fixed) return place(item.id, item.fixed);
        editing = undefined;
        selected = selected === item.id ? undefined : item.id;
        say(selected ? '点一根空枝，把装饰挂上。' : '');
        render();
      });
      el.className = 'ornament';
      addOrnamentImage(el, item.kind);
      el.title = item.name;
      el.disabled = item.fixed
        ? !garden.places.some(spot => spot.id === item.fixed)
        : !garden.places.some(spot => spot.id !== 'star' && spot.id !== 'lights');
      el.setAttribute('aria-pressed', String(selected === item.id));
      controls.push(el);
    }
    if (availableGifts() > 0) {
      for (const kind of ['bell', 'red', 'bow']) {
        const item = ornaments[kind];
        const el = button('领取', `领取${item.name}`, () => queue(async () => {
          if (!availableGifts()) return;
          await save({ ...state, gifts: [...state.gifts, kind] });
          say(`${item.name}放进装饰盒了。`);
        }));
        el.className = 'ornament';
        addOrnamentImage(el, kind);
        controls.push(el);
      }
    }
    const lastPage = Math.max(0, Math.ceil(controls.length / ornamentsPerPage) - 1);
    trayPage = Math.max(0, Math.min(trayPage, lastPage));
    const start = trayPage * ornamentsPerPage;
    trayItems.replaceChildren(...(controls.length
      ? controls.slice(start, start + ornamentsPerPage)
      : [document.createTextNode('浇水长出新枝，就会收到装饰。')]));
    trayPages.hidden = lastPage === 0;
    trayPrev.disabled = trayPage === 0;
    trayNext.disabled = trayPage === lastPage;
    document.querySelector('#tray-page-number').textContent = `${trayPage + 1} / ${lastPage + 1}`;
  }

  function place(id, spot) {
    queue(async () => {
      const placed = { ...state.placed };
      if (spot && !layout().places.some(place => place.id === spot)) return;
      if (spot && Object.values(placed).includes(spot)) return;
      if (spot) placed[id] = spot;
      else delete placed[id];
      selected = undefined;
      editing = undefined;
      await save({ ...state, placed });
      say(spot ? '挂好了。' : '已放回装饰盒。');
    });
  }

  function showView(nextView) {
    stopWatering();
    view = nextView;
    furnishingId = undefined;
    treeView.hidden = view !== 'tree';
    homeView.hidden = view === 'tree';
    homeMessage.textContent = '';
    if (view !== 'tree') renderHome();
  }

  function furnishingImage(kind) {
    const image = document.createElement('img');
    image.src = homeArt[kind];
    image.alt = '';
    return image;
  }

  function buyFurnishing(kind) {
    queue(async () => {
      if (!state.home) return;
      const item = furnishings[kind];
      const owned = state.home.items.filter(entry => entry.kind === kind).length;
      if (owned >= item.limit || coinCount() < item.price) return;
      const items = [...state.home.items, { id: `${kind}-${owned + 1}`, kind }];
      await save({ ...state, coins: coinCount() - item.price, home: { items } });
      homeMessage.textContent = item.fixture ? `${item.name}已经放进庭院。` : `已兑换${item.name}，可以回庭院布置。`;
    });
  }

  function selectFurnishing(item) {
    furnishingId = furnishingId === item.id ? undefined : item.id;
    homeMessage.textContent = furnishingId ? `选一个空位摆放${furnishings[item.kind].name}。` : '';
    renderHome();
  }

  function placeFurnishing(id, spot) {
    queue(async () => {
      if (view !== 'yard' || furnishingId !== id || !state.home || !lawnSpots[spot]) return;
      if (state.home.items.some(item => item.spot === spot)) return;
      const items = state.home.items.map(item => item.id === id ? { ...item, spot } : item);
      furnishingId = undefined;
      await save({ ...state, home: { items } });
      homeMessage.textContent = '摆好啦。';
    });
  }

  function renderYard(items) {
    const context = yardTree.getContext('2d');
    context.clearRect(0, 0, yardTree.width, yardTree.height);
    context.drawImage(canvas, 136, 12, 760, 550, 0, 0, 320, 232);
    yardFixtures.replaceChildren();
    for (const item of items.filter(item => furnishings[item.kind].fixture)) {
      const image = furnishingImage(item.kind);
      image.className = `yard-fixture ${item.kind}`;
      yardFixtures.append(image);
      if (item.kind === 'house') {
        const door = button('', '房门', () => { homeMessage.textContent = '小屋室内还没开放。'; });
        door.className = 'house-door';
        door.title = '房门';
        yardFixtures.append(door);
      }
    }

    const movable = items.filter(item => !furnishings[item.kind].fixture);
    const selectedItem = movable.find(item => item.id === furnishingId);
    arrangeYard.textContent = selectedItem ? '取消' : '布置';
    arrangeYard.disabled = !movable.length;
    const availableSpots = selectedItem ? lawnSpots.map((_, index) => index) : [];
    yardItems.replaceChildren();
    for (const spot of availableSpots) {
      if (movable.some(item => item.spot === spot)) continue;
      const target = button('', `摆在空位 ${spot + 1}`, () => placeFurnishing(selectedItem.id, spot));
      target.className = 'yard-spot';
      target.append(furnishingImage(selectedItem.kind));
      setLawnPosition(target, spot);
      yardItems.append(target);
    }
    for (const item of movable.filter(item => lawnSpots[item.spot])) {
      const el = button('', `移动${furnishings[item.kind].name}`, () => selectFurnishing(item));
      el.className = `yard-prop ${item.kind}`;
      el.setAttribute('aria-pressed', String(item.id === furnishingId));
      el.append(furnishingImage(item.kind));
      setLawnPosition(el, item.spot);
      yardItems.append(el);
    }
    yardInventory.replaceChildren();
    for (const item of movable.slice().sort((a, b) => a.kind.localeCompare(b.kind))) {
      const action = lawnSpots[item.spot] ? '移动' : '摆放';
      const name = furnishings[item.kind].name;
      const el = button('', action + name, () => selectFurnishing(item));
      el.title = action + name;
      el.setAttribute('aria-pressed', String(item.id === furnishingId));
      el.append(furnishingImage(item.kind));
      yardInventory.append(el);
    }
  }

  function setLawnPosition(element, spot) {
    const [x, y] = lawnSpots[spot];
    element.style.left = `${x}%`;
    element.style.top = `${y}%`;
    element.style.zIndex = String(y);
  }

  function renderHome() {
    const locked = !state.home;
    const inYard = !locked && view === 'yard';
    const inStore = !locked && view === 'exchange';
    document.querySelector('#home-title').textContent = inStore ? '家园兑换' : '我的家园';
    document.querySelector('#back-home').textContent = inStore ? '返回庭院' : '返回小树';
    document.querySelector('#home-balance').textContent = `${coinCount()} 喵喵币`;
    yard.hidden = !inYard;
    yardControls.hidden = !inYard;
    document.querySelector('#home-unlock').hidden = !locked;
    document.querySelector('#home-store').hidden = !inStore;
    unlockHome.disabled = coinCount() < homePrice;
    if (locked) {
      const missing = homePrice - coinCount();
      homeMessage.textContent = missing > 0 ? `还差 ${missing} 枚喵喵币。` : '';
    } else if (inYard) {
      renderYard(state.home.items);
    } else if (inStore) {
      exchangeList.replaceChildren();
      for (const [kind, item] of Object.entries(furnishings)) {
        const owned = state.home.items.filter(entry => entry.kind === kind).length;
        const row = document.createElement('div');
        row.className = 'exchange-row';
        const label = document.createElement('div');
        const name = document.createElement('strong');
        name.textContent = item.name;
        const limit = document.createElement('small');
        limit.textContent = `已换 ${owned} / ${item.limit} ${item.unit}`;
        label.append(name, limit);
        const reachedLimit = owned >= item.limit;
        const purchase = button(reachedLimit ? '已换满' : `${item.price} 币`, `兑换${item.name}，${item.price} 币`, () => buyFurnishing(kind));
        purchase.disabled = reachedLimit || coinCount() < item.price;
        row.append(furnishingImage(kind), label, purchase);
        exchangeList.append(row);
      }
    }
  }

  async function save(next) {
    await api.storage.set(key, next);
    state = next;
    render();
    const value = stageIndex() ? '🌲 喵喵树' : '🪴 喵喵树';
    const badge = isMature() ? 'Lv. 5' : waterCount() ? `💧 ${waterCount()}` : '';
    const signature = `${value}/${badge}`;
    if (signature !== dockSignature) {
      await api.dock.set({ value, badge, accent: 'lime', tooltip: '打开喵喵树和家园' });
      dockSignature = signature;
    }
  }

  async function withCurrentPresses(saved, today) {
    if (!saved) return { day: today.date, lastTotal: today.totalKeys, presses: 0, watered: 0, gifts: [], placed: {} };
    if (today.date < saved.day || (today.date === saved.day && today.totalKeys === saved.lastTotal)) return saved;
    let gained = Math.max(0, today.totalKeys - saved.lastTotal);
    if (today.date > saved.day) {
      const history = await api.activity.getHistory(120);
      gained = today.totalKeys;
      for (const day of history) {
        if (day.date === saved.day) gained += Math.max(0, day.totalKeys - saved.lastTotal);
        else if (day.date > saved.day && day.date < today.date) gained += day.totalKeys;
      }
    }
    return { ...saved, day: today.date, lastTotal: today.totalKeys, presses: saved.presses + gained };
  }

  async function syncPresses() {
    const next = await withCurrentPresses(state, await api.activity.getDay());
    if (next !== state || dockSignature === undefined) await save(next);
  }

  function stopWatering() {
    if (!wateringHold) return;
    clearTimeout(wateringHold.timer);
    wateringHold = undefined;
  }

  async function redeemCompletedTree(completed) {
    stopWatering();
    clearTimeout(pourTimer);
    pouring = false;
    selected = undefined;
    editing = undefined;
    await save({
      ...completed,
      coins: coinCount() + 1,
      watered: 0,
      placed: {},
    });
    say('已兑换 1 枚喵喵币，新树苗种好啦。');
  }

  async function waterOnce() {
    if (view !== 'tree' || isMature() || !waterCount()) {
      stopWatering();
      return;
    }
    const previousStage = stageIndex();
    const watered = state.watered + 1;
    const next = {
      ...state,
      watered,
      waterSpent: spentWater() + 1,
      bestWatered: Math.max(bestWatered(), watered),
      giftCredits: giftCredits() + earnedBranches(watered) - earnedBranches(state.watered),
    };
    if (watered === maxWatered) {
      await redeemCompletedTree(next);
      return;
    }

    clearTimeout(pourTimer);
    pouring = true;
    try {
      await save(next);
    } finally {
      pourTimer = setTimeout(() => { pouring = false; render(); }, 400);
    }
    if (!waterCount()) stopWatering();
    if (stageIndex() !== previousStage) {
      say('长出新枝了！打开装饰盒看看。');
      boxButton.animate?.([{ background: '#f9e9a7' }, { background: '#fffdf6' }], 900);
    } else {
      say('浇好啦。');
    }
  }

  function scheduleWatering(hold, delay) {
    hold.timer = setTimeout(() => {
      if (wateringHold !== hold) return;
      skipWaterClick = true;
      queue(async () => {
        if (wateringHold !== hold) return;
        await waterOnce();
        if (wateringHold === hold) scheduleWatering(hold, 180);
      });
    }, delay);
  }

  waterButton.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || waterButton.disabled) return;
    skipWaterClick = false;
    stopWatering();
    waterButton.setPointerCapture?.(event.pointerId);
    wateringHold = { pointerId: event.pointerId, timer: undefined };
    scheduleWatering(wateringHold, 380);
  });
  for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    waterButton.addEventListener(eventName, event => {
      if (wateringHold?.pointerId === event.pointerId) stopWatering();
    });
  }
  window.addEventListener('blur', stopWatering);
  waterButton.addEventListener('click', event => {
    if (skipWaterClick && event.detail > 0) {
      skipWaterClick = false;
      return;
    }
    queue(waterOnce);
  });

  boxButton.addEventListener('click', () => {
    if (!state) return;
    tray.hidden = !tray.hidden;
    trayPage = 0;
    if (tray.hidden) {
      selected = undefined;
      editing = undefined;
    }
    render();
  });

  trayPrev.addEventListener('click', () => {
    trayPage--;
    render();
  });
  trayNext.addEventListener('click', () => {
    trayPage++;
    render();
  });

  redeemTree.addEventListener('click', () => queue(async () => {
    if (!isMature()) return;
    await redeemCompletedTree({
      ...state,
      waterSpent: spentWater(),
      bestWatered: bestWatered(),
      giftCredits: giftCredits(),
    });
  }));

  openHome.addEventListener('click', () => showView('yard'));
  document.querySelector('#back-home').addEventListener('click', () => showView(view === 'exchange' ? 'yard' : 'tree'));
  document.querySelector('#open-exchange').addEventListener('click', () => showView('exchange'));
  arrangeYard.addEventListener('click', () => {
    const movable = state.home.items.filter(item => !furnishings[item.kind].fixture);
    const item = movable.find(item => item.id === furnishingId) ?? movable.find(item => item.spot === undefined) ?? movable[0];
    if (item) selectFurnishing(item);
  });
  unlockHome.addEventListener('click', () => queue(async () => {
    if (state.home || coinCount() < homePrice) return;
    await save({ ...state, coins: coinCount() - homePrice, home: { items: [] } });
    homeMessage.textContent = '家园开通了。';
  }));

  queue(async () => {
    const host = await api.ready();
    if (host?.mode === 'sapling-dock') {
      await api.window.close();
      return;
    }
    document.documentElement.style.setProperty('--paper-grain', `url("${homeArt.paper}")`);
    openHome.style.setProperty('--home-icon', `url("${homeArt.house}")`);
    if (homeArt.grass) scene.style.setProperty('--scene-grass', `url("${homeArt.grass}")`);
    yard.style.backgroundImage = `url("${homeArt.yard}")`;
    if (host?.mode === 'sapling-panel') {
      closeButton.hidden = false;
      closeButton.addEventListener('click', () => queue(() => api.window.close()));
    }
    const [saved] = await Promise.all([api.storage.get(key), loadSprites()]);
    state = saved;
    panel.hidden = false;
    if (state) render();
    await syncPresses();
    setInterval(() => queue(syncPresses), 4500);
  });
})();
