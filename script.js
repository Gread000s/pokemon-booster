
// POKEMON BOOSTER COLLECTOR — script.js



// 1. БАЗА КАРТОК


const ALL_CARDS = [
  // Common
  { id: "bulbasaur",  name: "Bulbasaur",  rarity: "common",    price: 20,   emoji: "🌿" },
  { id: "caterpie",   name: "Caterpie",   rarity: "common",    price: 15,   emoji: "🐛" },
  { id: "pidgey",     name: "Pidgey",     rarity: "common",    price: 18,   emoji: "🐦" },
  { id: "rattata",    name: "Rattata",    rarity: "common",    price: 12,   emoji: "🐭" },
  { id: "geodude",    name: "Geodude",    rarity: "common",    price: 20,   emoji: "⛰️" },
  { id: "magikarp",   name: "Magikarp",   rarity: "common",    price: 10,   emoji: "🐟" },

  // Rare
  { id: "charmander", name: "Charmander", rarity: "rare",      price: 80,   emoji: "🔥" },
  { id: "squirtle",   name: "Squirtle",   rarity: "rare",      price: 80,   emoji: "💧" },
  { id: "eevee",      name: "Eevee",      rarity: "rare",      price: 100,  emoji: "🦊" },
  { id: "jigglypuff", name: "Jigglypuff", rarity: "rare",      price: 75,   emoji: "🎵" },
  { id: "gengar",     name: "Gengar",     rarity: "rare",      price: 120,  emoji: "👻" },

  // Epic
  { id: "charizard",  name: "Charizard",  rarity: "epic",      price: 350,  emoji: "🐉" },
  { id: "blastoise",  name: "Blastoise",  rarity: "epic",      price: 320,  emoji: "🌊" },
  { id: "venusaur",   name: "Venusaur",   rarity: "epic",      price: 300,  emoji: "🌺" },
  { id: "lapras",     name: "Lapras",     rarity: "epic",      price: 280,  emoji: "🦕" },

  // Legendary
  { id: "mewtwo",     name: "Mewtwo",     rarity: "legendary", price: 1000, emoji: "🧬" },
  { id: "mew",        name: "Mew",        rarity: "legendary", price: 900,  emoji: "✨" },
  { id: "lugia",      name: "Lugia",      rarity: "legendary", price: 950,  emoji: "🌟" }
];


// 2. БУСТЕРИ

const BOOSTERS = {
  basic: {
    key: "basic",
    name: "Basic Booster",
    price: 100,
    chances: { common: 70, rare: 20, epic: 9.5, legendary: 0.5 }
  },
  rare: {
    key: "rare",
    name: "Rare Booster",
    price: 300,
    chances: { common: 40, rare: 40, epic: 15, legendary: 5 }
  },
  epic: {
    key: "epic",
    name: "Epic Booster",
    price: 700,
    chances: { common: 0, rare: 30, epic: 50, legendary: 20 }
  }
};

const RARITY_ORDER = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4
};


// 3. СТАН


const DEFAULT_STATE = {
  balance: 1000,
  inventory: [],
  lastOpenedCardId: null,
  lastOpenedBooster: null,
  stats: {
    boostersOpened: 0,
    cardsReceived: 0,
    cardsSold: 0
  }
};

let state = loadState();

let isOpeningAnimationRunning = false;

// 4. LOCAL STORAGE


function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeNumber(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.floor(value));
}

function normalizeState(rawState) {
  const safe = deepClone(DEFAULT_STATE);

  if (rawState && typeof rawState === "object") {
    if (typeof rawState.balance === "number") {
      safe.balance = Math.max(0, Math.floor(rawState.balance));
    }

    if (Array.isArray(rawState.inventory)) {
      safe.inventory = rawState.inventory.filter(id => ALL_CARDS.some(card => card.id === id));
    }

    if (typeof rawState.lastOpenedCardId === "string" || rawState.lastOpenedCardId === null) {
      safe.lastOpenedCardId = rawState.lastOpenedCardId;
    }

    if (typeof rawState.lastOpenedBooster === "string" || rawState.lastOpenedBooster === null) {
      safe.lastOpenedBooster = rawState.lastOpenedBooster;
    }

    if (rawState.stats && typeof rawState.stats === "object") {
      safe.stats.boostersOpened = normalizeNumber(rawState.stats.boostersOpened);
      safe.stats.cardsReceived = normalizeNumber(rawState.stats.cardsReceived);
      safe.stats.cardsSold = normalizeNumber(rawState.stats.cardsSold);
    }
  }

  return safe;
}

function loadState() {
  try {
    const saved = localStorage.getItem("pokemonBoosterCollectorState");
    if (!saved) return deepClone(DEFAULT_STATE);
    return normalizeState(JSON.parse(saved));
  } catch (error) {
    console.error("Помилка loadState:", error);
    return deepClone(DEFAULT_STATE);
  }
}

function saveState() {
  localStorage.setItem("pokemonBoosterCollectorState", JSON.stringify(state));
}


// 5. ДОПОМІЖНІ


function getCardById(cardId) {
  return ALL_CARDS.find(card => card.id === cardId) || null;
}

function rarityLabel(rarity) {
  const labels = {
    common: "Common",
    rare: "Rare",
    epic: "Epic",
    legendary: "Legendary ✨"
  };
  return labels[rarity] || rarity;
}

function formatChanceText(chances) {
  const parts = [];

  for (const rarity of Object.keys(RARITY_ORDER)) {
    const value = chances[rarity] || 0;
    if (value > 0) {
      parts.push(`${rarityLabel(rarity)} — ${value}%`);
    }
  }

  return parts.join(" · ");
}

function getAvailableCardsForBooster(boosterType) {
  const booster = BOOSTERS[boosterType];
  if (!booster) return [];

  return ALL_CARDS
    .filter(card => (booster.chances[card.rarity] || 0) > 0)
    .sort((a, b) => {
      if (RARITY_ORDER[a.rarity] !== RARITY_ORDER[b.rarity]) {
        return RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity];
      }
      return a.name.localeCompare(b.name);
    });
}

function countInventoryCards() {
  const counts = {};

  for (const cardId of state.inventory) {
    counts[cardId] = (counts[cardId] || 0) + 1;
  }

  return counts;
}

function pickRarity(chances) {
  const roll = Math.random() * 100;
  let cumulative = 0;

  for (const rarity of Object.keys(RARITY_ORDER)) {
    cumulative += chances[rarity] || 0;
    if (roll < cumulative) {
      return rarity;
    }
  }

  return "common";
}

function getRandomCardByRarity(rarity) {
  const pool = ALL_CARDS.filter(card => card.rarity === rarity);

  if (pool.length === 0) {
    return ALL_CARDS[0];
  }

  const index = Math.floor(Math.random() * pool.length);
  return pool[index];
}


// 6. ВКЛАДКИ


function setupTabs() {
  const tabButtons = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".tab-panel");

  tabButtons.forEach(button => {
    button.addEventListener("click", () => {
      const targetId = button.dataset.tab;

      tabButtons.forEach(btn => btn.classList.remove("active"));
      panels.forEach(panel => panel.classList.remove("active"));

      button.classList.add("active");

      const targetPanel = document.getElementById(targetId);
      if (targetPanel) {
        targetPanel.classList.add("active");
      }
    });
  });
}


// 7. БУСТЕРИ


function openBooster(boosterType) {
  const booster = BOOSTERS[boosterType];

  if (!booster || isOpeningAnimationRunning) {
    return;
  }

  if (state.balance < booster.price) {
    alert("❌ Недостатньо монет для відкриття цього бустера.");
    return;
  }

  state.balance -= booster.price;

  const rarity = pickRarity(booster.chances);
  const card = getRandomCardByRarity(rarity);

  state.inventory.push(card.id);
  state.lastOpenedCardId = card.id;
  state.lastOpenedBooster = boosterType;
  state.stats.boostersOpened += 1;
  state.stats.cardsReceived += 1;

  saveState();

  // оновлюємо все, крім фінальної анімації картки
  renderBalance();
  renderInventory();
  renderStats();
  updateBoosterButtons();

  startRouletteAnimation(card);
}

function previewBooster(boosterType) {
  const booster = BOOSTERS[boosterType];
  if (!booster) return;

  const modal = document.getElementById("preview-modal");
  const title = document.getElementById("preview-title");
  const chances = document.getElementById("preview-chances");
  const grid = document.getElementById("preview-grid");

  const cards = getAvailableCardsForBooster(boosterType);

  title.textContent = `${booster.name} — можливі картки`;
  chances.innerHTML = `
    <strong>Ціна:</strong> ${booster.price} монет<br>
    <strong>Шанси випадіння:</strong> ${formatChanceText(booster.chances)}
  `;

  grid.innerHTML = "";

  cards.forEach(card => {
    const item = document.createElement("div");
    item.className = `preview-card ${card.rarity}`;
    item.innerHTML = `
      <div class="preview-emoji">${card.emoji}</div>
      <div class="preview-name">${card.name}</div>
      <span class="inv-badge rarity-${card.rarity}">${rarityLabel(card.rarity)}</span>
      <div class="preview-price">💰 ${card.price} монет</div>
    `;
    grid.appendChild(item);
  });

  modal.classList.remove("hidden");
}

function closePreview() {
  document.getElementById("preview-modal").classList.add("hidden");
}


// 8. ПРОДАЖ


function sellCard(cardId) {
  const card = getCardById(cardId);
  if (!card) return;

  const index = state.inventory.indexOf(cardId);
  if (index === -1) return;

  state.inventory.splice(index, 1);
  state.balance += card.price;
  state.stats.cardsSold += 1;

  saveState();
  updateUI();
}


// 9. RESET


function resetProgress() {
  const ok = confirm("Скинути весь прогрес? Баланс, інвентар і статистика будуть видалені.");
  if (!ok) return;

  state = deepClone(DEFAULT_STATE);

  const track = document.getElementById("roulette-track");
  if (track) {
    track.innerHTML = "";
    track.style.transition = "none";
    track.style.transform = "translateX(0)";
  }

  isOpeningAnimationRunning = false;

  saveState();
  closePreview();
  updateUI();
}


// 10. РЕНДЕР БАЛАНСУ

function startRouletteAnimation(winningCard) {
  const track = document.getElementById("roulette-track");
  const windowEl = document.querySelector(".roulette-window");

  if (!track || !windowEl) {
    animateOpenedCard(winningCard);
    renderOpeningZone();
    return;
  }

  isOpeningAnimationRunning = true;

  const cardWidth = window.innerWidth <= 720 ? 122 : 142; 
  const totalCards = 18;
  const winnerIndex = 14;

  const availableCards = ALL_CARDS.slice();
  const spinCards = [];

  for (let i = 0; i < totalCards; i++) {
    if (i === winnerIndex) {
      spinCards.push(winningCard);
    } else {
      const randomIndex = Math.floor(Math.random() * availableCards.length);
      spinCards.push(availableCards[randomIndex]);
    }
  }

  track.style.transition = "none";
  track.style.transform = "translateX(0)";
  track.innerHTML = spinCards.map(card => `
    <div class="roulette-card ${card.rarity}">
      <div class="roulette-emoji">${card.emoji}</div>
      <div class="roulette-name">${card.name}</div>
      <span class="inv-badge rarity-${card.rarity}">${rarityLabel(card.rarity)}</span>
    </div>
  `).join("");

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const windowWidth = windowEl.clientWidth;
      const targetX = (winnerIndex * cardWidth) - (windowWidth / 2) + (cardWidth / 2);

      track.style.transition = "transform 2.4s cubic-bezier(0.12, 0.8, 0.18, 1)";
      track.style.transform = `translateX(-${targetX}px)`;
    });
  });

  const onTransitionEnd = () => {
    track.removeEventListener("transitionend", onTransitionEnd);

    setTimeout(() => {
      animateOpenedCard(winningCard);
      isOpeningAnimationRunning = false;
    }, 250);
  };

  track.addEventListener("transitionend", onTransitionEnd, { once: true });
}

function renderBalance() {
  document.getElementById("balance-display").textContent = state.balance;
}


// 11. РЕНДЕР ВІДКРИТТЯ


function renderOpeningZone() {
  const cardInner = document.getElementById("card-inner");
  const cardFace = document.getElementById("card-face");
  const resultInfo = document.getElementById("open-result-info");

  const lastCard = state.lastOpenedCardId ? getCardById(state.lastOpenedCardId) : null;
  const lastBooster = state.lastOpenedBooster ? BOOSTERS[state.lastOpenedBooster] : null;

  cardInner.classList.remove("flipped");

  if (!lastCard) {
    cardFace.className = "card-back";
    cardFace.innerHTML = `
      <div class="placeholder-card">
        <div class="placeholder-icon">🎴</div>
        <p>Відкрий бустер, щоб побачити картку</p>
      </div>
    `;

    resultInfo.innerHTML = `<p>Остання картка ще не відкрита.</p>`;
    return;
  }

  cardFace.className = `card-back ${lastCard.rarity}`;
  cardFace.innerHTML = `
    <div class="card-emoji">${lastCard.emoji}</div>
    <div class="card-name">${lastCard.name}</div>
    <span class="card-rarity rarity-${lastCard.rarity}">${rarityLabel(lastCard.rarity)}</span>
    <div class="card-price">💰 ${lastCard.price} монет</div>
  `;

  resultInfo.innerHTML = `
    <p><strong>Останній бустер:</strong> ${lastBooster ? lastBooster.name : "-"}</p>
    <p><strong>Отримана картка:</strong> ${lastCard.name}</p>
    <p><strong>Рідкість:</strong> ${rarityLabel(lastCard.rarity)}</p>
    <p><strong>Цінність:</strong> ${lastCard.price} монет</p>
  `;

  requestAnimationFrame(() => {
    cardInner.classList.add("flipped");
  });
}

function animateOpenedCard(card) {
  const cardInner = document.getElementById("card-inner");
  const cardFace = document.getElementById("card-face");
  const resultInfo = document.getElementById("open-result-info");

  cardInner.classList.remove("flipped");

  cardFace.className = `card-back ${card.rarity}`;
  cardFace.innerHTML = `
    <div class="card-emoji">${card.emoji}</div>
    <div class="card-name">${card.name}</div>
    <span class="card-rarity rarity-${card.rarity}">${rarityLabel(card.rarity)}</span>
    <div class="card-price">💰 ${card.price} монет</div>
  `;

  resultInfo.innerHTML = `
    <p><strong>Бустер відкрито успішно!</strong></p>
    <p>Тобі випала картка <strong>${card.name}</strong>.</p>
    <p>Рідкість: <strong>${rarityLabel(card.rarity)}</strong></p>
    <p>Цінність картки: <strong>${card.price} монет</strong></p>
  `;

  setTimeout(() => {
    cardInner.classList.add("flipped");
  }, 180);
}


// 12. РЕНДЕР ІНВЕНТАРЯ


function renderInventory() {
  const inventoryGrid = document.getElementById("inventory-grid");
  const uniqueCount = document.getElementById("unique-count");
  const totalCount = document.getElementById("total-count");

  const counts = countInventoryCards();

  const entries = Object.keys(counts)
    .map(cardId => ({
      card: getCardById(cardId),
      quantity: counts[cardId]
    }))
    .filter(entry => entry.card !== null)
    .sort((a, b) => {
      if (RARITY_ORDER[a.card.rarity] !== RARITY_ORDER[b.card.rarity]) {
        return RARITY_ORDER[b.card.rarity] - RARITY_ORDER[a.card.rarity];
      }
      return a.card.name.localeCompare(b.card.name);
    });

  uniqueCount.textContent = entries.length;
  totalCount.textContent = state.inventory.length;

  if (entries.length === 0) {
    inventoryGrid.innerHTML = `
      <p class="empty-msg">Відкрий бустер, щоб отримати картки!</p>
    `;
    return;
  }

  inventoryGrid.innerHTML = entries.map(entry => {
    const card = entry.card;
    const quantity = entry.quantity;

    return `
      <div class="inv-card ${card.rarity}">
        <span class="inv-count">x${quantity}</span>
        <span class="inv-emoji">${card.emoji}</span>
        <div class="inv-name">${card.name}</div>
        <span class="inv-badge rarity-${card.rarity}">${rarityLabel(card.rarity)}</span>
        <div class="inv-price">Продаж однієї картки: 💰 ${card.price}</div>
        <div class="inv-actions">
          <button class="btn-sell" onclick="sellCard('${card.id}')">Продати 1 шт.</button>
        </div>
      </div>
    `;
  }).join("");
}


// 13. РЕНДЕР СТАТИСТИКИ


function renderStats() {
  document.getElementById("stat-boosters").textContent = state.stats.boostersOpened;
  document.getElementById("stat-cards").textContent = state.stats.cardsReceived;
  document.getElementById("stat-sold").textContent = state.stats.cardsSold;
}

// 14. КНОПКИ БУСТЕРІВ

function updateBoosterButtons() {
  Object.entries(BOOSTERS).forEach(([type, booster]) => {
    const button = document.querySelector(`[data-booster="${type}"] .btn-buy`);
    if (!button) return;
    button.disabled = state.balance < booster.price;
  });
}


// 15. ПОВНЕ ОНОВЛЕННЯ UI


function updateUI() {
  renderBalance();
  renderOpeningZone();
  renderInventory();
  renderStats();
  updateBoosterButtons();
}


// 16. ІНІЦІАЛІЗАЦІЯ

function initApp() {
  setupTabs();
  updateUI();
}

initApp();

// 17. GLOBAL ДЛЯ onclick

window.openBooster = openBooster;
window.previewBooster = previewBooster;
window.closePreview = closePreview;
window.sellCard = sellCard;
window.resetProgress = resetProgress;