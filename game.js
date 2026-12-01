/*
 * FATIA PERFEITA — Jogo Educacional de Frações
 * Autoria: Luiza (Turma 9C)
 * Lógica do jogo + contrato de comunicação com o portal Jogos VR.
 */
(function () {
  "use strict";

  // 1. Configurações principais do jogo
  var CONFIG = {
    slug: "fatia-perfeita",
    title: "Fatia Perfeita",
    maxLives: 3,
    pointsPerRound: 100,
    // As 5 rodadas aumentam de dificuldade aos poucos:
    // primeiro denominadores iguais, depois frações equivalentes e mistas.
    rounds: [
      {
        level: "Pedido 1 • Nível Básico",
        prompt: "Monte 1 pizza inteira usando metades!",
        hint: "Duas metades (1/2 + 1/2) formam 2/2 = 1 pizza inteira.",
        slices: [
          { id: "r1-1", num: 1, den: 2, flavor: "Mussarela" },
          { id: "r1-2", num: 1, den: 2, flavor: "Calabresa" },
          { id: "r1-3", num: 1, den: 4, flavor: "Milho" },
          { id: "r1-4", num: 1, den: 2, flavor: "Portuguesa" },
        ],
      },
      {
        level: "Pedido 2 • Nível Fácil",
        prompt: "Complete 1 pizza inteira usando quartos (1/4)!",
        hint: "Quatro fatias de 1/4 somam 4/4, que é igual a 1 inteiro.",
        slices: [
          { id: "r2-1", num: 1, den: 4, flavor: "Mussarela" },
          { id: "r2-2", num: 1, den: 4, flavor: "Calabresa" },
          { id: "r2-3", num: 1, den: 4, flavor: "Marguerita" },
          { id: "r2-4", num: 1, den: 4, flavor: "Frango" },
          { id: "r2-5", num: 1, den: 2, flavor: "Chocolate" },
        ],
      },
      {
        level: "Pedido 3 • Misturando Metade e Quartos",
        prompt: "Combine fatias diferentes para formar 1 pizza inteira!",
        hint: "1/2 é equivalente a 2/4. Então 1/2 + 1/4 + 1/4 = 4/4 = 1 inteiro.",
        slices: [
          { id: "r3-1", num: 1, den: 2, flavor: "Mussarela" },
          { id: "r3-2", num: 1, den: 4, flavor: "Calabresa" },
          { id: "r3-3", num: 1, den: 4, flavor: "Milho" },
          { id: "r3-4", num: 1, den: 3, flavor: "Brócolis" },
          { id: "r3-5", num: 1, den: 2, flavor: "Napolitana" },
        ],
      },
      {
        level: "Pedido 4 • Terços e Sextos",
        prompt: "Atenção aos tamanhos! Complete exatamente 1 pizza inteira.",
        hint: "1/3 equivale a 2/6. Você pode juntar 1/3 + 1/3 + 2/6 = 6/6 = 1 inteiro!",
        slices: [
          { id: "r4-1", num: 1, den: 3, flavor: "Mussarela" },
          { id: "r4-2", num: 1, den: 3, flavor: "Calabresa" },
          { id: "r4-3", num: 2, den: 6, flavor: "Quatro Queijos" },
          { id: "r4-4", num: 1, den: 6, flavor: "Rúcula" },
          { id: "r4-5", num: 1, den: 2, flavor: "Banana" },
        ],
      },
      {
        level: "Pedido 5 • Desafio do Pizzaiolo",
        prompt: "Último pedido! Use equivalência de frações para fechar 1 inteiro.",
        hint: "1/2 = 4/8 e 1/4 = 2/8. Juntando 1/2 + 1/4 + 1/8 + 1/8 = 8/8 = 1 inteiro!",
        slices: [
          { id: "r5-1", num: 1, den: 2, flavor: "Mussarela" },
          { id: "r5-2", num: 1, den: 4, flavor: "Calabresa" },
          { id: "r5-3", num: 1, den: 8, flavor: "Marguerita" },
          { id: "r5-4", num: 1, den: 8, flavor: "Frango" },
          { id: "r5-5", num: 1, den: 3, flavor: "Palmito" },
          { id: "r5-6", num: 1, den: 4, flavor: "Brigadeiro" },
        ],
      },
    ],
  };

  // Estado atual da partida
  var state = {
    roundIndex: 0,
    score: 0,
    lives: CONFIG.maxLives,
    selectedIds: [],
    roundLocked: false,
    startedAt: null,
    finished: false,
    timerId: null,
  };

  // Referências aos elementos da tela
  var els = {
    round: document.getElementById("round"),
    total: document.getElementById("total"),
    score: document.getElementById("score"),
    lives: document.getElementById("lives"),
    timer: document.getElementById("timer"),
    levelLabel: document.getElementById("level-label"),
    orderPrompt: document.getElementById("order-prompt"),
    pizzaSvg: document.getElementById("pizza-svg"),
    currentSum: document.getElementById("current-sum"),
    slicesGrid: document.getElementById("slices-grid"),
    clearPan: document.getElementById("clear-pan"),
    servePizza: document.getElementById("serve-pizza"),
    feedback: document.getElementById("feedback"),
    feedbackText: document.getElementById("feedback-text"),
    nextRound: document.getElementById("next-round"),
    restart: document.getElementById("restart"),
    themeToggle: document.getElementById("theme-toggle"),
    result: document.getElementById("result"),
    resultIcon: document.getElementById("result-icon"),
    resultTitle: document.getElementById("result-title"),
    resultText: document.getElementById("result-text"),
    playAgain: document.getElementById("play-again"),
  };

  // 2. Contrato com o portal: avisa que o jogo carregou.
  window.parent.postMessage({ type: "vrgame:ready" }, "*");

  // Funções matemáticas auxiliares para somar frações exatas
  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      var temp = b;
      b = a % b;
      a = temp;
    }
    return a || 1;
  }

  function lcm(a, b) {
    return (a * b) / gcd(a, b);
  }

  // Soma todas as frações selecionadas na forma e simplifica
  function calculateSelectedFraction() {
    var currentRound = CONFIG.rounds[state.roundIndex];
    var chosenSlices = currentRound.slices.filter(function (slice) {
      return state.selectedIds.indexOf(slice.id) !== -1;
    });

    if (chosenSlices.length === 0) {
      return { num: 0, den: 1, value: 0, slices: [] };
    }

    var commonDen = 1;
    for (var i = 0; i < chosenSlices.length; i++) {
      commonDen = lcm(commonDen, chosenSlices[i].den);
    }

    var totalNum = 0;
    for (var j = 0; j < chosenSlices.length; j++) {
      totalNum += chosenSlices[j].num * (commonDen / chosenSlices[j].den);
    }

    var divisor = gcd(totalNum, commonDen);
    var simpleNum = totalNum / divisor;
    var simpleDen = commonDen / divisor;

    return {
      num: simpleNum,
      den: simpleDen,
      rawNum: totalNum,
      rawDen: commonDen,
      value: simpleNum / simpleDen,
      slices: chosenSlices,
    };
  }

  function formatTime(ms) {
    return (ms / 1000).toFixed(1).replace(".", ",") + "s";
  }

  function startTimer() {
    if (state.startedAt) return;
    state.startedAt = Date.now();
    state.timerId = window.setInterval(function () {
      els.timer.textContent = formatTime(Date.now() - state.startedAt);
    }, 100);
  }

  function stopTimer() {
    if (state.timerId) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function updateHud() {
    els.round.textContent = String(state.roundIndex + 1);
    els.total.textContent = String(CONFIG.rounds.length);
    els.score.textContent = String(state.score);

    var hearts = "";
    for (var i = 0; i < CONFIG.maxLives; i++) {
      hearts += i < state.lives ? "❤️" : "🖤";
    }
    els.lives.textContent = hearts;
  }

  // Desenha a forma de pizza e as fatias escolhidas usando SVG
  function renderPizzaPan() {
    var svgNS = "http://www.w3.org/2000/svg";
    els.pizzaSvg.innerHTML = "";

    var cx = 120;
    var cy = 120;
    var panRadius = 106;
    var pizzaRadius = 92;

    // Forma metálica de fundo
    var panOuter = document.createElementNS(svgNS, "circle");
    panOuter.setAttribute("cx", cx);
    panOuter.setAttribute("cy", cy);
    panOuter.setAttribute("r", panRadius);
    panOuter.setAttribute("fill", "var(--pan-bg)");
    panOuter.setAttribute("stroke", "var(--pan-ring)");
    panOuter.setAttribute("stroke-width", "6");
    els.pizzaSvg.appendChild(panOuter);

    // Linhas guia tracejadas da forma (dividida em 8 partes suaves para referência)
    for (var g = 0; g < 8; g++) {
      var guideAngle = (g * Math.PI) / 4 - Math.PI / 2;
      var line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", cx);
      line.setAttribute("y1", cy);
      line.setAttribute("x2", cx + pizzaRadius * Math.cos(guideAngle));
      line.setAttribute("y2", cy + pizzaRadius * Math.sin(guideAngle));
      line.setAttribute("stroke", "var(--pan-ring)");
      line.setAttribute("stroke-width", "1");
      line.setAttribute("stroke-dasharray", "4 4");
      line.setAttribute("opacity", "0.45");
      els.pizzaSvg.appendChild(line);
    }

    var sumInfo = calculateSelectedFraction();
    var startAngle = -Math.PI / 2;

    // Desenha cada fatia selecionada como uma cunha proporcional à sua fração
    for (var i = 0; i < sumInfo.slices.length; i++) {
      var slice = sumInfo.slices[i];
      var fractionValue = slice.num / slice.den;
      var sweepAngle = fractionValue * Math.PI * 2;
      var endAngle = startAngle + sweepAngle;

      // Evita erro de arco SVG se uma única peça for 1 inteiro completo
      var safeEndAngle = sweepAngle >= Math.PI * 1.999 ? startAngle + Math.PI * 1.999 : endAngle;
      var largeArc = sweepAngle > Math.PI ? 1 : 0;

      var x1 = cx + pizzaRadius * Math.cos(startAngle);
      var y1 = cy + pizzaRadius * Math.sin(startAngle);
      var x2 = cx + pizzaRadius * Math.cos(safeEndAngle);
      var y2 = cy + pizzaRadius * Math.sin(safeEndAngle);

      var pathData = [
        "M", cx, cy,
        "L", x1.toFixed(2), y1.toFixed(2),
        "A", pizzaRadius, pizzaRadius, 0, largeArc, 1, x2.toFixed(2), y2.toFixed(2),
        "Z",
      ].join(" ");

      // Se passar de 1 inteiro, pinta em tom de alerta
      var isOverflow = sumInfo.value > 1.0001;

      var wedge = document.createElementNS(svgNS, "path");
      wedge.setAttribute("d", pathData);
      wedge.setAttribute("fill", isOverflow ? "#fca5a5" : "var(--cheese)");
      wedge.setAttribute("stroke", isOverflow ? "#b91c1c" : "var(--crust)");
      wedge.setAttribute("stroke-width", "4");
      wedge.setAttribute("stroke-linejoin", "round");
      els.pizzaSvg.appendChild(wedge);

      // Rótulo da fração dentro da fatia
      var midAngle = startAngle + sweepAngle / 2;
      var labelRadius = pizzaRadius * 0.56;
      var lx = cx + labelRadius * Math.cos(midAngle);
      var ly = cy + labelRadius * Math.sin(midAngle);

      var text = document.createElementNS(svgNS, "text");
      text.setAttribute("x", lx.toFixed(1));
      text.setAttribute("y", ly.toFixed(1));
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("dominant-baseline", "central");
      text.setAttribute("fill", "#291d14");
      text.setAttribute("font-size", "14");
      text.setAttribute("font-weight", "800");
      text.textContent = slice.num + "/" + slice.den;
      els.pizzaSvg.appendChild(text);

      startAngle = endAngle;
    }

    // Atualiza o medidor textual abaixo da forma
    els.currentSum.classList.remove("is-exact", "is-over");
    if (sumInfo.slices.length === 0) {
      els.currentSum.textContent = "0 (forma vazia)";
    } else if (sumInfo.num === sumInfo.den) {
      els.currentSum.textContent = sumInfo.rawNum + "/" + sumInfo.rawDen + " = 1 pizza inteira!";
      els.currentSum.classList.add("is-exact");
    } else if (sumInfo.value > 1) {
      els.currentSum.textContent = sumInfo.num + "/" + sumInfo.den + " (passou de 1!)";
      els.currentSum.classList.add("is-over");
    } else {
      els.currentSum.textContent = sumInfo.num + "/" + sumInfo.den + " de pizza";
    }
  }

  function renderSlicesTray() {
    var currentRound = CONFIG.rounds[state.roundIndex];
    els.slicesGrid.innerHTML = "";

    for (var i = 0; i < currentRound.slices.length; i++) {
      (function (slice) {
        var isSelected = state.selectedIds.indexOf(slice.id) !== -1;

        var button = document.createElement("button");
        button.type = "button";
        button.className = "slice-btn" + (isSelected ? " selected" : "");
        button.setAttribute("aria-pressed", isSelected ? "true" : "false");
        button.disabled = state.roundLocked;

        var fracSpan = document.createElement("span");
        fracSpan.className = "slice-fraction";
        fracSpan.textContent = slice.num + "/" + slice.den;

        var flavorSpan = document.createElement("span");
        flavorSpan.className = "slice-tag";
        flavorSpan.textContent = slice.flavor;

        button.appendChild(fracSpan);
        button.appendChild(flavorSpan);

        button.addEventListener("click", function () {
          toggleSlice(slice.id);
        });

        els.slicesGrid.appendChild(button);
      })(currentRound.slices[i]);
    }
  }

  function toggleSlice(sliceId) {
    if (state.roundLocked || state.finished) return;
    startTimer();

    var idx = state.selectedIds.indexOf(sliceId);
    if (idx === -1) {
      state.selectedIds.push(sliceId);
    } else {
      state.selectedIds.splice(idx, 1);
    }

    // Esconde aviso anterior enquanto o jogador ajusta as fatias
    if (!state.roundLocked) {
      els.feedback.hidden = true;
    }

    renderSlicesTray();
    renderPizzaPan();
  }

  function clearPan() {
    if (state.roundLocked || state.finished) return;
    state.selectedIds = [];
    els.feedback.hidden = true;
    renderSlicesTray();
    renderPizzaPan();
  }

  // Monta texto explicando a soma das frações escolhidas
  function explainEquation(sumInfo) {
    var parts = sumInfo.slices.map(function (s) {
      return s.num + "/" + s.den;
    });
    var leftSide = parts.join(" + ");
    if (sumInfo.rawDen !== sumInfo.den) {
      return leftSide + " = " + sumInfo.rawNum + "/" + sumInfo.rawDen + " (" + sumInfo.num + "/" + sumInfo.den + ")";
    }
    return leftSide + " = " + sumInfo.num + "/" + sumInfo.den;
  }

  function checkPizza() {
    if (state.roundLocked || state.finished) return;
    startTimer();

    var currentRound = CONFIG.rounds[state.roundIndex];
    var sumInfo = calculateSelectedFraction();

    if (sumInfo.slices.length === 0) {
      showFeedback(
        false,
        "A forma está vazia! Toque nas fatias da bancada para montar 1 pizza inteira antes de servir.",
        false
      );
      return;
    }

    // Acertou: a soma das frações é exatamente igual a 1 inteiro
    if (sumInfo.num === sumInfo.den) {
      state.roundLocked = true;
      state.score += CONFIG.pointsPerRound;
      updateHud();
      renderSlicesTray();
      els.clearPan.disabled = true;
      els.servePizza.disabled = true;

      var equation = explainEquation(sumInfo);
      showFeedback(
        true,
        "Perfeito! " + equation + " = 1 pizza inteira. " + currentRound.hint,
        true
      );
      return;
    }

    // Errou: perde 1 vida e recebe explicação curta
    state.lives -= 1;
    updateHud();

    var wrongEquation = explainEquation(sumInfo);
    var reason =
      sumInfo.value > 1
        ? "Passou de 1 pizza inteira! " + wrongEquation + " é maior que 1. Tire alguma fatia e tente de novo."
        : "Ainda falta pizza na forma! " + wrongEquation + " é menor que 1 inteiro. Adicione mais fatias.";

    if (state.lives <= 0) {
      state.roundLocked = true;
      els.clearPan.disabled = true;
      els.servePizza.disabled = true;
      renderSlicesTray();
      showFeedback(false, "Acabaram as vidas! " + wrongEquation + " não formou 1 inteiro.", false);
      window.setTimeout(function () {
        finishGame(false);
      }, 1500);
      return;
    }

    showFeedback(false, reason, false);
  }

  function showFeedback(isCorrect, message, showNextButton) {
    els.feedback.hidden = false;
    els.feedback.classList.remove("is-correct", "is-wrong");
    els.feedback.classList.add(isCorrect ? "is-correct" : "is-wrong");
    els.feedbackText.textContent = message;

    if (showNextButton) {
      var isLastRound = state.roundIndex >= CONFIG.rounds.length - 1;
      els.nextRound.textContent = isLastRound ? "Ver resultado final →" : "Próximo pedido →";
      els.nextRound.hidden = false;
    } else {
      els.nextRound.hidden = true;
    }

    reportHeight();
  }

  function goToNextRound() {
    if (state.roundIndex >= CONFIG.rounds.length - 1) {
      finishGame(true);
      return;
    }

    state.roundIndex += 1;
    loadCurrentRound();
  }

  function loadCurrentRound() {
    var currentRound = CONFIG.rounds[state.roundIndex];
    state.selectedIds = [];
    state.roundLocked = false;

    els.levelLabel.textContent = currentRound.level;
    els.orderPrompt.textContent = currentRound.prompt;
    els.feedback.hidden = true;
    els.nextRound.hidden = true;
    els.clearPan.disabled = false;
    els.servePizza.disabled = false;

    updateHud();
    renderSlicesTray();
    renderPizzaPan();
    reportHeight();
  }

  function finishGame(wonAllRounds) {
    state.finished = true;
    stopTimer();

    var timeMs = state.startedAt ? Date.now() - state.startedAt : 0;
    var maxScore = CONFIG.rounds.length * CONFIG.pointsPerRound;

    els.result.hidden = false;
    if (wonAllRounds) {
      els.resultIcon.textContent = "🍕🏆";
      els.resultTitle.textContent = "Mestre da Pizzaria!";
      els.resultText.textContent =
        "Você completou todas as " +
        CONFIG.rounds.length +
        " pizzas inteiras e fez " +
        state.score +
        " pontos em " +
        formatTime(timeMs) +
        "!";
    } else {
      els.resultIcon.textContent = "🍕🔥";
      els.resultTitle.textContent = "Fim de expediente!";
      els.resultText.textContent =
        "As 3 vidas acabaram, mas você marcou " +
        state.score +
        " de " +
        maxScore +
        " pontos em " +
        formatTime(timeMs) +
        ". Tente novamente!";
    }

    // 3. Contrato com o portal: envia pontuação e tempo ao terminar.
    window.parent.postMessage(
      {
        type: "vrgame:finish",
        score: state.score,
        maxScore: maxScore,
        timeMs: timeMs,
        detail: { jogo: CONFIG.slug },
      },
      "*"
    );

    reportHeight();
  }

  function resetGame() {
    stopTimer();
    state.roundIndex = 0;
    state.score = 0;
    state.lives = CONFIG.maxLives;
    state.selectedIds = [];
    state.roundLocked = false;
    state.startedAt = null;
    state.finished = false;

    els.timer.textContent = "0,0s";
    els.result.hidden = true;
    loadCurrentRound();
  }

  // 4. Tema claro e escuro (portal + botão local + preferência do sistema)
  function applyTheme(theme) {
    if (theme === "dark" || theme === "light") {
      document.documentElement.dataset.theme = theme;
    }
  }

  function preferredTheme() {
    try {
      var fromQuery = new URLSearchParams(window.location.search).get("theme");
      if (fromQuery === "dark" || fromQuery === "light") return fromQuery;
    } catch (error) {
      // ignora se URLSearchParams não estiver disponível
    }

    try {
      var saved = window.localStorage.getItem("theme");
      if (saved === "dark" || saved === "light") return saved;
    } catch (error) {
      // ignora se o armazenamento estiver bloqueado
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function toggleLocalTheme() {
    var current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    var next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      window.localStorage.setItem("theme", next);
    } catch (error) {
      // ignora se bloqueado
    }
  }

  // Envia altura do jogo ao portal quando a tela muda
  var lastHeight = 0;

  function reportHeight() {
    var height = Math.ceil(document.body.getBoundingClientRect().height);
    if (Math.abs(height - lastHeight) < 4) return;
    lastHeight = height;
    window.parent.postMessage({ type: "vrgame:resize", height: height }, "*");
  }

  // Escuta mensagens enviadas pelo portal
  window.addEventListener("message", function (event) {
    if (!event.data) return;

    if (event.data.type === "vrgame:theme") {
      applyTheme(event.data.theme);
    }

    if (event.data.type === "vrgame:fullscreen") {
      document.documentElement.classList.toggle(
        "is-fullscreen",
        Boolean(event.data.fullscreen)
      );
      reportHeight();
    }
  });

  // Eventos dos botões
  els.clearPan.addEventListener("click", clearPan);
  els.servePizza.addEventListener("click", checkPizza);
  els.nextRound.addEventListener("click", goToNextRound);
  els.restart.addEventListener("click", resetGame);
  els.playAgain.addEventListener("click", resetGame);
  els.themeToggle.addEventListener("click", toggleLocalTheme);

  applyTheme(preferredTheme());

  if (window.self === window.top) {
    document.documentElement.classList.add("is-standalone");
  }

  window.addEventListener("storage", function (event) {
    if (event.key === "theme") applyTheme(event.newValue);
  });

  window.addEventListener("resize", reportHeight);
  if ("ResizeObserver" in window) {
    new ResizeObserver(reportHeight).observe(document.body);
  }
  window.requestAnimationFrame(reportHeight);

  // Inicia a primeira rodada
  loadCurrentRound();
})();