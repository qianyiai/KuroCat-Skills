(() => {
  "use strict";

  const hands = {
    rock: { label: "石头", beats: "scissors" },
    scissors: { label: "剪刀", beats: "paper" },
    paper: { label: "布", beats: "rock" },
  };
  const handKeys = Object.keys(hands);
  const setup = document.getElementById("setup");
  const roundLimitInput = document.getElementById("round-limit");
  const winTargetInput = document.getElementById("win-target");
  const setupError = document.getElementById("setup-error");
  const start = document.getElementById("start");
  const matchView = document.getElementById("match");
  const rules = document.getElementById("match-rules");
  const progress = document.getElementById("round-progress");
  const playerScore = document.getElementById("player-score");
  const catScore = document.getElementById("cat-score");
  const playerHandView = document.getElementById("player-hand");
  const catHandView = document.getElementById("cat-hand");
  const status = document.getElementById("match-status");
  const choices = document.getElementById("choices");
  const handButtons = [...choices.querySelectorAll("button[data-hand]")];
  const replay = document.getElementById("replay");
  const settings = document.getElementById("settings");
  let match = null;

  function validateSettings() {
    const roundLimit = roundLimitInput.valueAsNumber;
    const winTarget = winTargetInput.valueAsNumber;
    const validRoundLimit = Number.isSafeInteger(roundLimit) && roundLimit > 0;
    const validWinTarget = Number.isSafeInteger(winTarget) && winTarget > 0;
    // Ties do not count, so at most 2 × winTarget − 1 rounds can be decided before a winner.
    const maxWins = Math.ceil(roundLimit / 2);
    const targetTooHigh = validRoundLimit && validWinTarget && winTarget > maxWins;
    let message = "";
    if (!validRoundLimit || !validWinTarget) {
      message = "请输入正整数的局数和胜局数。";
    } else if (targetTooHigh) {
      message = `最多 ${roundLimit} 局时，目标胜局最多设为 ${maxWins}。`;
    }

    roundLimitInput.setAttribute("aria-invalid", String(!validRoundLimit));
    winTargetInput.setAttribute("aria-invalid", String(!validWinTarget || targetTooHigh));
    setupError.textContent = message;
    setupError.hidden = !message;
    start.disabled = Boolean(message);
    return message ? null : { roundLimit, winTarget };
  }

  function updateScoreboard() {
    playerScore.textContent = match.playerWins;
    catScore.textContent = match.catWins;
    progress.textContent = `有效局数 ${match.playerWins + match.catWins} / ${match.roundLimit}`;
  }

  function startMatch({ roundLimit, winTarget }) {
    match = { roundLimit, winTarget, playerWins: 0, catWins: 0 };
    rules.textContent = `${roundLimit} 局 ${winTarget} 胜`;
    updateScoreboard();
    playerHandView.textContent = "待出拳";
    catHandView.textContent = "待出拳";
    status.classList.remove("is-celebrating");
    status.textContent = "选一个手势出拳。";
    choices.hidden = false;
    replay.hidden = true;
    setup.hidden = true;
    matchView.hidden = false;
    handButtons[0].focus();
  }

  function playRound(playerHand) {
    if (!match || choices.hidden) return;

    const catHand = handKeys[Math.floor(Math.random() * handKeys.length)];
    playerHandView.textContent = hands[playerHand].label;
    catHandView.textContent = hands[catHand].label;

    if (playerHand === catHand) {
      status.textContent = "本局平局，重打当前局。";
      return;
    }

    const playerWon = hands[playerHand].beats === catHand;
    const winnerScore = playerWon ? "playerWins" : "catWins";
    const winner = playerWon ? "你" : "猫猫";
    match[winnerScore] += 1;
    updateScoreboard();

    if (match[winnerScore] === match.winTarget) {
      status.textContent = `${winner}赢下了整场！`;
      status.classList.toggle("is-celebrating", playerWon);
      choices.hidden = true;
      replay.hidden = false;
      replay.focus();
    } else {
      status.textContent = `${winner}赢了第 ${match.playerWins + match.catWins} 局。`;
    }
  }

  setup.addEventListener("input", validateSettings);
  start.addEventListener("click", () => {
    const selectedRules = validateSettings();
    if (selectedRules) startMatch(selectedRules);
  });
  for (const button of handButtons) {
    button.addEventListener("click", () => playRound(button.dataset.hand));
  }
  replay.addEventListener("click", () => startMatch(match));
  settings.addEventListener("click", () => {
    match = null;
    matchView.hidden = true;
    setup.hidden = false;
    validateSettings();
    roundLimitInput.focus();
  });

  validateSettings();
})();
