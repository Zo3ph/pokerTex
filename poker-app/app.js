const SUITS = [
  { code: "s", symbol: "♠", name: "пики", red: false },
  { code: "h", symbol: "♥", name: "черви", red: true },
  { code: "d", symbol: "♦", name: "бубны", red: true },
  { code: "c", symbol: "♣", name: "трефы", red: false },
];
const RANKS = [
  { value: 14, label: "A", name: "туз" },
  { value: 13, label: "K", name: "король" },
  { value: 12, label: "Q", name: "дама" },
  { value: 11, label: "J", name: "валет" },
  { value: 10, label: "10", name: "десятка" },
  { value: 9, label: "9", name: "девятка" },
  { value: 8, label: "8", name: "восьмёрка" },
  { value: 7, label: "7", name: "семёрка" },
  { value: 6, label: "6", name: "шестёрка" },
  { value: 5, label: "5", name: "пятёрка" },
  { value: 4, label: "4", name: "четвёрка" },
  { value: 3, label: "3", name: "тройка" },
  { value: 2, label: "2", name: "двойка" },
];
const HANDS = [
  "Старшая карта",
  "Пара",
  "Две пары",
  "Тройка",
  "Стрит",
  "Флеш",
  "Фул-хаус",
  "Каре",
  "Стрит-флеш",
];
const BASE_SCORE = 15 ** 5;

const hand = [];
const board = [];
let target = "hand";
let result = null;
let calculating = false;

const elements = {
  deck: document.querySelector("#deck-grid"),
  handSlots: document.querySelector("#hand-slots"),
  boardSlots: document.querySelector("#board-slots"),
  handCount: document.querySelector("#hand-count"),
  boardCount: document.querySelector("#board-count"),
  handTargetCount: document.querySelector("#hand-target-count"),
  boardTargetCount: document.querySelector("#board-target-count"),
  selectionMessage: document.querySelector("#selection-message"),
  opponentCount: document.querySelector("#opponent-count"),
  simulationCount: document.querySelector("#simulation-count"),
  calculate: document.querySelector("#calculate-button"),
  clear: document.querySelector("#clear-button"),
  resultsEmpty: document.querySelector("#results-empty"),
  resultsData: document.querySelector("#results-data"),
  calculatingState: document.querySelector("#calculating-state"),
  equity: document.querySelector("#equity-value"),
  equityError: document.querySelector("#equity-error"),
  win: document.querySelector("#win-value"),
  tie: document.querySelector("#tie-value"),
  loss: document.querySelector("#loss-value"),
  winBar: document.querySelector("#win-bar"),
  tieBar: document.querySelector("#tie-bar"),
  lossBar: document.querySelector("#loss-bar"),
  probabilityList: document.querySelector("#probability-list"),
  note: document.querySelector("#simulation-note"),
  progressArea: document.querySelector("#progress-area"),
  progressText: document.querySelector("#progress-text"),
  progressPercent: document.querySelector("#progress-percent"),
  progressBar: document.querySelector("#progress-bar"),
  installButton: document.querySelector("#install-button"),
};

const deck = SUITS.flatMap((suit) =>
  RANKS.map((rank) => ({
    code: `${rank.label}${suit.code}`,
    rank: rank.value,
    rankLabel: rank.label,
    rankName: rank.name,
    suit: suit.code,
    suitSymbol: suit.symbol,
    suitName: suit.name,
    red: suit.red,
  })),
);
const cardByCode = new Map(deck.map((card) => [card.code, card]));

function formatPercent(value, digits = 1) {
  return `${(value * 100).toFixed(digits).replace(".", ",")}%`;
}

function cardAccessibleName(card) {
  return `${card.rankName} ${card.suitName}`;
}

function showSelectionMessage(message, isError = false) {
  elements.selectionMessage.textContent = message;
  elements.selectionMessage.classList.toggle("is-error", isError);
}

function renderSlots(container, cards, total, label) {
  const fragment = document.createDocumentFragment();

  cards.forEach((card, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `selected-card${card.red ? " red" : ""}`;
    button.dataset.removeCard = card.code;
    button.setAttribute("aria-label", `Убрать ${cardAccessibleName(card)} ${label} ${index + 1}`);
    button.disabled = calculating;

    const rank = document.createElement("span");
    rank.className = "card-rank";
    rank.textContent = card.rankLabel;
    const suit = document.createElement("span");
    suit.className = "card-suit";
    suit.textContent = card.suitSymbol;
    const remove = document.createElement("span");
    remove.className = "selected-card-remove";
    remove.setAttribute("aria-hidden", "true");
    remove.textContent = "×";
    button.append(rank, suit, remove);
    fragment.append(button);
  });

  for (let i = cards.length; i < total; i += 1) {
    const slot = document.createElement("span");
    slot.className = "empty-slot";
    slot.setAttribute("aria-hidden", "true");
    slot.textContent = "+";
    fragment.append(slot);
  }

  container.replaceChildren(fragment);
}

function render() {
  renderSlots(elements.handSlots, hand, 2, "в руке");
  renderSlots(elements.boardSlots, board, 5, "на столе");
  elements.handCount.textContent = `${hand.length} / 2`;
  elements.boardCount.textContent = `${board.length} / 5`;
  elements.handTargetCount.textContent = `${hand.length} / 2`;
  elements.boardTargetCount.textContent = `${board.length} / 5`;

  document.querySelectorAll(".target-button").forEach((button) => {
    const active = button.dataset.target === target;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
    button.disabled = calculating;
  });

  const selected = new Set([...hand, ...board].map((card) => card.code));
  const fragment = document.createDocumentFragment();
  deck.forEach((card) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `deck-card${card.red ? " red" : ""}${selected.has(card.code) ? " is-selected" : ""}`;
    button.dataset.card = card.code;
    button.setAttribute("aria-label", `${cardAccessibleName(card)}${selected.has(card.code) ? ", убрать" : ", выбрать"}`);
    button.setAttribute("aria-pressed", String(selected.has(card.code)));
    button.disabled = calculating;

    const rank = document.createElement("span");
    rank.className = "deck-rank";
    rank.textContent = card.rankLabel;
    const suit = document.createElement("span");
    suit.className = "deck-suit";
    suit.textContent = card.suitSymbol;
    button.append(rank, suit);
    fragment.append(button);
  });
  elements.deck.replaceChildren(fragment);

  elements.clear.disabled = calculating;
  elements.calculate.disabled = calculating || hand.length !== 2;
  elements.opponentCount.disabled = calculating;
  elements.simulationCount.disabled = calculating;
  elements.calculatingState.hidden = !calculating;

  if (result || calculating) {
    elements.resultsEmpty.hidden = true;
    elements.resultsData.hidden = false;
  } else {
    elements.resultsEmpty.hidden = false;
    elements.resultsData.hidden = true;
  }
}

function removeCard(code) {
  if (calculating) return;
  const handIndex = hand.findIndex((card) => card.code === code);
  if (handIndex !== -1) {
    hand.splice(handIndex, 1);
    target = "hand";
  } else {
    const boardIndex = board.findIndex((card) => card.code === code);
    if (boardIndex !== -1) {
      board.splice(boardIndex, 1);
      target = "board";
    }
  }
  result = null;
  showSelectionMessage(hand.length < 2 ? "Сначала выбери две карманные карты." : "Карты изменены. Рассчитай обновлённые вероятности.");
  render();
}

function selectCard(code) {
  if (calculating) return;
  const alreadySelected = hand.some((card) => card.code === code) || board.some((card) => card.code === code);
  if (alreadySelected) {
    removeCard(code);
    return;
  }

  if (target === "hand" && hand.length >= 2) {
    showSelectionMessage("В руке уже две карты. Выбери «На стол» или убери карту.", true);
    return;
  }
  if (target === "board" && board.length >= 5) {
    showSelectionMessage("На столе уже пять общих карт.", true);
    return;
  }

  const card = cardByCode.get(code);
  if (target === "hand") {
    hand.push(card);
    if (hand.length === 2) {
      target = "board";
      showSelectionMessage("Карманные карты выбраны. Добавь известные карты на стол или сразу считай.");
    } else {
      showSelectionMessage("Выбери вторую карманную карту.");
    }
  } else {
    board.push(card);
    showSelectionMessage("Карта добавлена на стол. Можно продолжить или запустить расчёт.");
  }

  result = null;
  render();
}

function makeHandScore(category, kickers) {
  let tiebreaker = 0;
  for (let i = 0; i < 5; i += 1) {
    tiebreaker = tiebreaker * 15 + (kickers[i] || 0);
  }
  return category * BASE_SCORE + tiebreaker;
}

function straightHigh(ranksPresent) {
  for (let high = 14; high >= 6; high -= 1) {
    if (
      ranksPresent[high] &&
      ranksPresent[high - 1] &&
      ranksPresent[high - 2] &&
      ranksPresent[high - 3] &&
      ranksPresent[high - 4]
    ) {
      return high;
    }
  }
  if (ranksPresent[14] && ranksPresent[5] && ranksPresent[4] && ranksPresent[3] && ranksPresent[2]) {
    return 5;
  }
  return 0;
}

function evaluateHand(cards) {
  const counts = Array(15).fill(0);
  const suitCounts = { s: 0, h: 0, d: 0, c: 0 };
  const suitRanks = { s: Array(15).fill(false), h: Array(15).fill(false), d: Array(15).fill(false), c: Array(15).fill(false) };

  cards.forEach((card) => {
    counts[card.rank] += 1;
    suitCounts[card.suit] += 1;
    suitRanks[card.suit][card.rank] = true;
  });

  for (const suit of ["s", "h", "d", "c"]) {
    if (suitCounts[suit] >= 5) {
      const high = straightHigh(suitRanks[suit]);
      if (high) return makeHandScore(8, [high]);
    }
  }

  const ranks = [];
  const trips = [];
  const pairs = [];
  const quads = [];
  for (let rank = 14; rank >= 2; rank -= 1) {
    if (counts[rank] > 0) ranks.push(rank);
    if (counts[rank] >= 4) quads.push(rank);
    if (counts[rank] >= 3) trips.push(rank);
    if (counts[rank] >= 2) pairs.push(rank);
  }

  if (quads.length) {
    const quad = quads[0];
    return makeHandScore(7, [quad, ranks.find((rank) => rank !== quad)]);
  }
  if (trips.length) {
    const pair = pairs.find((rank) => rank !== trips[0]);
    if (pair) return makeHandScore(6, [trips[0], pair]);
  }

  for (const suit of ["s", "h", "d", "c"]) {
    if (suitCounts[suit] >= 5) {
      return makeHandScore(5, suitRanks[suit].map((present, rank) => (present ? rank : 0)).filter(Boolean).sort((a, b) => b - a).slice(0, 5));
    }
  }

  const straight = straightHigh(ranks.reduce((present, rank) => {
    present[rank] = true;
    return present;
  }, Array(15).fill(false)));
  if (straight) return makeHandScore(4, [straight]);
  if (trips.length) return makeHandScore(3, [trips[0], ...ranks.filter((rank) => rank !== trips[0]).slice(0, 2)]);
  if (pairs.length >= 2) {
    return makeHandScore(2, [pairs[0], pairs[1], ranks.find((rank) => rank !== pairs[0] && rank !== pairs[1])]);
  }
  if (pairs.length === 1) {
    return makeHandScore(1, [pairs[0], ...ranks.filter((rank) => rank !== pairs[0]).slice(0, 3)]);
  }
  return makeHandScore(0, ranks.slice(0, 5));
}

function drawRandomCards(source, count) {
  const shuffled = source.slice();
  for (let i = 0; i < count; i += 1) {
    const swapIndex = i + Math.floor(Math.random() * (shuffled.length - i));
    [shuffled[i], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[i]];
  }
  return shuffled;
}

function updateProgress(completed, total) {
  const percent = Math.floor((completed / total) * 100);
  elements.progressText.textContent = `Симуляция ${completed.toLocaleString("ru-RU")} из ${total.toLocaleString("ru-RU")}`;
  elements.progressPercent.textContent = `${percent}%`;
  elements.progressBar.style.width = `${percent}%`;
}

async function calculateOdds() {
  if (calculating || hand.length !== 2) return;

  const opponents = Number(elements.opponentCount.value);
  const total = Number(elements.simulationCount.value);
  const knownCards = [...hand, ...board];
  const knownCodes = new Set(knownCards.map((card) => card.code));
  const unseen = deck.filter((card) => !knownCodes.has(card.code));
  const missingBoard = 5 - board.length;
  const drawsPerSimulation = missingBoard + opponents * 2;
  const categoryCounts = Array(HANDS.length).fill(0);
  let outrightWins = 0;
  let ties = 0;
  let losses = 0;
  let equityTotal = 0;
  let equitySquaredTotal = 0;

  calculating = true;
  elements.progressArea.hidden = false;
  elements.resultsEmpty.hidden = true;
  elements.resultsData.hidden = false;
  elements.calculate.querySelector("span").textContent = "Идёт расчёт…";
  updateProgress(0, total);
  render();

  const batchSize = 400;
  for (let start = 0; start < total; start += batchSize) {
    const end = Math.min(start + batchSize, total);
    for (let iteration = start; iteration < end; iteration += 1) {
      const drawn = drawRandomCards(unseen, drawsPerSimulation);
      const finalBoard = board.concat(drawn.slice(0, missingBoard));
      const heroScore = evaluateHand([...hand, ...finalBoard]);
      categoryCounts[Math.floor(heroScore / BASE_SCORE)] += 1;

      let bestScore = heroScore;
      let winningPlayers = 1;
      for (let player = 0; player < opponents; player += 1) {
        const offset = missingBoard + player * 2;
        const opponentScore = evaluateHand([drawn[offset], drawn[offset + 1], ...finalBoard]);
        if (opponentScore > bestScore) {
          bestScore = opponentScore;
          winningPlayers = 1;
        } else if (opponentScore === bestScore) {
          winningPlayers += 1;
        }
      }

      let share = 0;
      if (heroScore === bestScore) {
        share = 1 / winningPlayers;
        if (winningPlayers === 1) outrightWins += 1;
        else ties += 1;
      } else {
        losses += 1;
      }
      equityTotal += share;
      equitySquaredTotal += share * share;
    }

    updateProgress(end, total);
    await new Promise((resolve) => window.setTimeout(resolve, 0));
  }

  const equity = equityTotal / total;
  const variance = Math.max(0, equitySquaredTotal / total - equity * equity);
  result = {
    equity,
    error: 1.96 * Math.sqrt(variance / total),
    wins: outrightWins / total,
    ties: ties / total,
    losses: losses / total,
    categories: categoryCounts.map((count) => count / total),
    total,
    opponents,
    boardCount: board.length,
  };
  calculating = false;
  elements.calculate.querySelector("span").textContent = "Рассчитать вероятности";
  renderResult();
  render();
}

function renderResult() {
  if (!result) return;

  elements.resultsEmpty.hidden = true;
  elements.resultsData.hidden = false;
  elements.progressArea.hidden = true;
  elements.equity.textContent = formatPercent(result.equity);
  elements.equityError.textContent = `±${formatPercent(result.error)}`;
  elements.win.textContent = formatPercent(result.wins);
  elements.tie.textContent = formatPercent(result.ties);
  elements.loss.textContent = formatPercent(result.losses);
  elements.winBar.style.width = `${result.wins * 100}%`;
  elements.tieBar.style.width = `${result.ties * 100}%`;
  elements.lossBar.style.width = `${result.losses * 100}%`;

  const fragment = document.createDocumentFragment();
  HANDS.forEach((name, index) => {
    const row = document.createElement("div");
    row.className = "probability-row";
    const label = document.createElement("span");
    label.className = "probability-name";
    label.textContent = name;
    const track = document.createElement("span");
    track.className = "probability-track";
    const fill = document.createElement("span");
    fill.style.width = `${result.categories[index] * 100}%`;
    track.append(fill);
    const value = document.createElement("span");
    value.className = "probability-value";
    value.textContent = formatPercent(result.categories[index]);
    row.append(label, track, value);
    fragment.append(row);
  });
  elements.probabilityList.replaceChildren(fragment);
  elements.note.textContent = `${result.total.toLocaleString("ru-RU")} симуляций · ${result.opponents} ${result.opponents === 1 ? "соперник" : result.opponents < 5 ? "соперника" : "соперников"} · ${result.boardCount === 5 ? "ривер открыт" : `общих карт: ${result.boardCount}`}. Погрешность эквити указана приблизительно для 95% доверительного интервала.`;
}

elements.deck.addEventListener("click", (event) => {
  const button = event.target.closest("[data-card]");
  if (button) selectCard(button.dataset.card);
});

document.querySelectorAll(".target-button").forEach((button) => {
  button.addEventListener("click", () => {
    if (calculating) return;
    target = button.dataset.target;
    showSelectionMessage(target === "hand" ? "Добавляй карманные карты." : "Добавляй общие карты на стол.");
    render();
  });
});

elements.handSlots.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-card]");
  if (button) removeCard(button.dataset.removeCard);
});
elements.boardSlots.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-card]");
  if (button) removeCard(button.dataset.removeCard);
});
elements.calculate.addEventListener("click", calculateOdds);
elements.clear.addEventListener("click", () => {
  if (calculating) return;
  hand.length = 0;
  board.length = 0;
  target = "hand";
  result = null;
  elements.progressArea.hidden = true;
  showSelectionMessage("Сначала выбери две карманные карты.");
  render();
});

let installPrompt = null;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  elements.installButton.hidden = false;
});

elements.installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  installPrompt = null;
  elements.installButton.hidden = true;
});

window.addEventListener("appinstalled", () => {
  installPrompt = null;
  elements.installButton.hidden = true;
});

if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("./service-worker.js").catch((error) => {
    console.error("Не удалось включить офлайн-режим приложения:", error);
  });
}

render();
