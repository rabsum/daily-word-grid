(function () {
  "use strict";
  const WORDS = [
    "APPLE","BRAVE","CLOUD","DANCE","EAGLE","FLAME","GRAPE","HOUSE","INDEX","JOKER",
    "KNIFE","LIGHT","MAGIC","NIGHT","OCEAN","PLANE","QUICK","RIVER","STONE","TIGER",
    "UNITY","VOICE","WORLD","YOUTH","ZEBRA","ALERT","BLEND","CRAFT","DRIVE","EARTH",
    "FRESH","GIANT","HEART","INPUT","JOINT","LOGIC","MODEL","NOBLE","ORBIT","PRIZE",
    "QUERY","ROUTE","SMART","TRACK","VALUE","WATCH","PLANT","SPACE","SPARK","THINK"
  ];
  const KB_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
  const STORE_KEY = "daily-word-grid-stats";

  let mode = "daily";
  let secret = pickDailyWord();
  let guesses = [];
  let current = "";
  let done = false;
  let keyStates = {};

  function pickDailyWord() {
    const day = Math.floor(Date.now() / 86400000);
    return WORDS[day % WORDS.length];
  }
  function pickRandomWord() {
    return WORDS[Math.floor(Math.random() * WORDS.length)];
  }
  function loadStats() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || { played: 0, won: 0, streak: 0 }; }
    catch { return { played: 0, won: 0, streak: 0 }; }
  }
  function saveStats(s) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch {}
    document.getElementById("st-played").textContent = String(s.played);
    document.getElementById("st-won").textContent = String(s.won);
    document.getElementById("st-streak").textContent = String(s.streak);
  }
  function toast(msg) {
    document.getElementById("toast").textContent = msg;
  }
  function evalGuess(guess, target) {
    const res = Array(5).fill("miss");
    const left = target.split("");
    for (let i = 0; i < 5; i++) {
      if (guess[i] === left[i]) { res[i] = "ok"; left[i] = null; }
    }
    for (let i = 0; i < 5; i++) {
      if (res[i] === "ok") continue;
      const idx = left.indexOf(guess[i]);
      if (idx !== -1) { res[i] = "warn"; left[idx] = null; }
    }
    return res;
  }
  function renderBoard() {
    const board = document.getElementById("board");
    board.innerHTML = "";
    for (let r = 0; r < 6; r++) {
      const row = document.createElement("div");
      row.className = "row";
      const g = guesses[r];
      const states = g ? evalGuess(g, secret) : null;
      for (let c = 0; c < 5; c++) {
        const tile = document.createElement("div");
        tile.className = "tile";
        const ch = g ? g[c] : (r === guesses.length ? current[c] || "" : "");
        tile.textContent = ch;
        if (g) tile.classList.add(states[c]);
        else if (ch) tile.classList.add("filled");
        row.appendChild(tile);
      }
      board.appendChild(row);
    }
  }
  function renderKeyboard() {
    const kb = document.getElementById("keyboard");
    kb.innerHTML = "";
    KB_ROWS.forEach((letters, idx) => {
      const row = document.createElement("div");
      row.className = "kb-row";
      if (idx === 2) row.appendChild(makeKey("ENTER", true));
      for (const ch of letters) row.appendChild(makeKey(ch, false));
      if (idx === 2) row.appendChild(makeKey("DEL", true));
      kb.appendChild(row);
    });
  }
  function makeKey(label, wide) {
    const btn = document.createElement("button");
    btn.className = "key" + (wide ? " wide" : "") + (keyStates[label] ? " " + keyStates[label] : "");
    btn.textContent = label;
    btn.type = "button";
    btn.addEventListener("click", () => handleKey(label));
    return btn;
  }
  function handleKey(k) {
    if (done) return;
    if (k === "ENTER") {
      if (current.length < 5) return toast("Need 5 letters");
      const states = evalGuess(current, secret);
      for (let i = 0; i < 5; i++) {
        const ch = current[i];
        const prev = keyStates[ch];
        if (states[i] === "ok" || (states[i] === "warn" && prev !== "ok") || !prev) keyStates[ch] = states[i];
      }
      guesses.push(current);
      if (current === secret) {
        done = true;
        const s = loadStats(); s.played++; s.won++; s.streak++; saveStats(s);
        toast("Solved in " + guesses.length + "/6!");
        document.getElementById("btn-new").classList.remove("hidden");
      } else if (guesses.length === 6) {
        done = true;
        const s = loadStats(); s.played++; s.streak = 0; saveStats(s);
        toast("Word was " + secret);
        document.getElementById("btn-new").classList.remove("hidden");
      } else {
        toast("");
      }
      current = "";
      renderBoard();
      renderKeyboard();
      return;
    }
    if (k === "DEL" || k === "BACKSPACE") {
      current = current.slice(0, -1);
      renderBoard();
      return;
    }
    if (/^[A-Z]$/.test(k) && current.length < 5) {
      current += k;
      renderBoard();
    }
  }
  function resetGame(newMode) {
    if (newMode) mode = newMode;
    secret = mode === "daily" ? pickDailyWord() : pickRandomWord();
    guesses = [];
    current = "";
    done = false;
    keyStates = {};
    document.getElementById("mode-pill").textContent = mode === "daily" ? "Daily" : "Practice";
    document.getElementById("btn-mode").textContent = mode === "daily" ? "Practice" : "Daily";
    document.getElementById("btn-new").classList.add("hidden");
    toast("");
    renderBoard();
    renderKeyboard();
  }

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    handleKey(e.key.toUpperCase());
  });
  document.getElementById("btn-cb").addEventListener("click", () => document.body.classList.toggle("cb"));
  document.getElementById("btn-mode").addEventListener("click", () => resetGame(mode === "daily" ? "practice" : "daily"));
  document.getElementById("btn-new").addEventListener("click", () => resetGame("practice"));
  document.getElementById("btn-share").addEventListener("click", () => {
    const map = { ok: "🟩", warn: "🟨", miss: "⬛" };
    const lines = guesses.map((g) => evalGuess(g, secret).map((s) => map[s]).join(""));
    const txt = `Daily Word Grid (${guesses.length}/6)\n` + lines.join("\n");
    navigator.clipboard?.writeText(txt).then(() => toast("Copied share grid!")).catch(() => toast("Share ready"));
  });

  saveStats(loadStats());
  renderBoard();
  renderKeyboard();
})();
