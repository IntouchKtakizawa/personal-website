// Progressive enhancement only: every piece of content is in the HTML and
// readable without this file.

const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

document.getElementById("year").textContent = String(new Date().getFullYear());

/* ------------------------------------------------------------ theme */

(() => {
  const button = document.querySelector(".theme-toggle");
  if (!button) return;
  const systemLight = window.matchMedia("(prefers-color-scheme: light)");
  const current = () => root.dataset.theme || (systemLight.matches ? "light" : "dark");

  const sync = () => {
    const next = current() === "dark" ? "light" : "dark";
    button.setAttribute("aria-label", `Switch to ${next} theme`);
  };

  button.addEventListener("click", () => {
    const next = current() === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch (e) {
      /* private mode: theme still switches for this visit */
    }
    sync();
  });
  systemLight.addEventListener("change", sync);
  sync();
})();

/* ------------------------------------------------------------ mobile nav */

(() => {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.getElementById("nav-links");
  if (!toggle || !links) return;

  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    links.classList.toggle("is-open", open);
  };

  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
  links.addEventListener("click", (e) => {
    if (e.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".site-nav")) setOpen(false);
  });
})();

/* ------------------------------------------------------------ active section in nav */

(() => {
  const navLinks = [...document.querySelectorAll(".nav-links a")];
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);
  if (!("IntersectionObserver" in window) || !sections.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const id = `#${entry.target.id}`;
        navLinks.forEach((a) => {
          if (a.getAttribute("href") === id) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      }
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  sections.forEach((s) => observer.observe(s));
})();

/* ------------------------------------------------------------ terminal typing (restored) */

(() => {
  const el = document.getElementById("typed");
  const data = document.getElementById("roles-data");
  if (!el || !data) return;
  const roles = JSON.parse(data.textContent);
  if (reduceMotion.matches || roles.length < 2) return;

  let role = 0;
  let chars = roles[0].length;
  let deleting = true;

  const tick = () => {
    const text = roles[role];
    if (deleting) {
      chars -= 1;
      if (chars <= 0) {
        deleting = false;
        role = (role + 1) % roles.length;
      }
    } else {
      chars += 1;
      if (chars >= roles[role].length) {
        deleting = true;
        el.textContent = roles[role];
        setTimeout(tick, 1800);
        return;
      }
    }
    el.textContent = (deleting ? text : roles[role]).slice(0, Math.max(chars, 0));
    setTimeout(tick, deleting ? 32 : 62);
  };

  setTimeout(tick, 2200);
})();

/* ------------------------------------------------------------ story toggles (restored) */

document.querySelectorAll(".story-toggle").forEach((button) => {
  const content = document.getElementById(button.getAttribute("aria-controls"));
  if (!content) return;
  button.addEventListener("click", () => {
    const open = content.classList.toggle("is-open");
    button.setAttribute("aria-expanded", String(open));
  });
});

/* ------------------------------------------------------------ project filters */

(() => {
  const buttons = [...document.querySelectorAll(".filter")];
  const projects = [...document.querySelectorAll(".project[data-categories]")];
  const status = document.getElementById("filter-status");
  const empty = document.getElementById("filter-empty");
  const moreHeading = document.getElementById("more-projects");
  if (!buttons.length || !projects.length) return;

  const apply = (filter, announce = true) => {
    let shown = 0;
    for (const card of projects) {
      const match = filter === "all" || card.dataset.categories.split(" ").includes(filter);
      card.hidden = !match;
      if (match) shown += 1;
    }
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));

    const compactShown = projects.some((p) => !p.hidden && p.classList.contains("project--compact"));
    if (moreHeading) moreHeading.hidden = !compactShown;
    if (empty) empty.hidden = shown > 0;

    if (!announce) return;
    const label = buttons.find((b) => b.dataset.filter === filter)?.textContent ?? "";
    status.textContent =
      filter === "all"
        ? `Showing all ${shown} projects`
        : `Showing ${shown} ${shown === 1 ? "project" : "projects"} in ${label}`;
  };

  buttons.forEach((b) => b.addEventListener("click", () => apply(b.dataset.filter)));
  document.querySelectorAll("[data-filter]:not(.filter)").forEach((b) =>
    b.addEventListener("click", () => {
      apply("all");
      buttons[0].focus();
    }),
  );
  apply("all", false);
})();

/* ------------------------------------------------------------ Kenta's little game (restored) */

(() => {
  const canvas = document.getElementById("snake-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const cell = 15;
  const cols = canvas.width / cell;
  const rows = canvas.height / cell;
  const scoreEl = document.getElementById("snake-score");
  const bestEl = document.getElementById("snake-best");
  const startBtn = document.getElementById("snake-start");
  const toggleBtn = document.getElementById("game-toggle");
  const panel = document.getElementById("game-panel");
  const closeBtn = document.getElementById("game-close");

  const colors = { bg: "#0d100e", grid: "#141a16", snake: "#74d9a1", body: "rgba(116, 217, 161, 0.6)", food: "#f2ad52", text: "#d3e6da" };

  let snake = [];
  let dir = { x: 1, y: 0 };
  let nextDir = dir;
  let food = { x: 0, y: 0 };
  let score = 0;
  let best = 0;
  let loopId = null;
  let running = false;
  let paused = false;

  try {
    best = Number(localStorage.getItem("snake-best") || 0);
  } catch (e) {
    best = 0;
  }
  bestEl.textContent = String(best);

  function placeFood() {
    let pos;
    do {
      pos = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) };
    } while (snake.some((s) => s.x === pos.x && s.y === pos.y));
    food = pos;
  }

  function resetState() {
    snake = [
      { x: 8, y: 9 },
      { x: 7, y: 9 },
      { x: 6, y: 9 },
    ];
    dir = { x: 1, y: 0 };
    nextDir = dir;
    score = 0;
    scoreEl.textContent = "0";
    placeFood();
  }

  function draw() {
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = colors.food;
    ctx.fillRect(food.x * cell + 3, food.y * cell + 3, cell - 6, cell - 6);
    snake.forEach((seg, i) => {
      ctx.fillStyle = i === 0 ? colors.snake : colors.body;
      ctx.fillRect(seg.x * cell + 1, seg.y * cell + 1, cell - 2, cell - 2);
    });
  }

  function showMessage(text) {
    ctx.fillStyle = "rgba(13, 16, 14, 0.86)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = colors.text;
    ctx.font = "14px ui-monospace, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  }

  function stop() {
    running = false;
    paused = false;
    clearInterval(loopId);
  }

  function gameOver() {
    stop();
    if (score > best) {
      best = score;
      bestEl.textContent = String(best);
      try {
        localStorage.setItem("snake-best", String(best));
      } catch (e) {
        /* ignore */
      }
    }
    showMessage(`Game over · ${score} points`);
    startBtn.textContent = "Play again";
  }

  function step() {
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    const hitsWall = head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows;
    const hitsSelf = snake.some((s) => s.x === head.x && s.y === head.y);
    if (hitsWall || hitsSelf) {
      gameOver();
      return;
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score += 10;
      scoreEl.textContent = String(score);
      placeFood();
    } else {
      snake.pop();
    }
    draw();
  }

  function startGame() {
    resetState();
    draw();
    running = true;
    paused = false;
    startBtn.textContent = "Restart";
    clearInterval(loopId);
    loopId = setInterval(step, 120);
  }

  function togglePause() {
    if (!running) return;
    paused = !paused;
    if (paused) {
      clearInterval(loopId);
      showMessage("Paused · press Space");
    } else {
      draw();
      loopId = setInterval(step, 120);
    }
  }

  function setDirection(x, y) {
    if (!running || paused) return;
    if (x === -dir.x && y === -dir.y) return;
    nextDir = { x, y };
  }

  const keyMap = {
    ArrowUp: [0, -1],
    w: [0, -1],
    ArrowDown: [0, 1],
    s: [0, 1],
    ArrowLeft: [-1, 0],
    a: [-1, 0],
    ArrowRight: [1, 0],
    d: [1, 0],
  };

  document.addEventListener("keydown", (e) => {
    if (panel.hidden) return;
    if (e.key === "Escape") {
      closePanel();
      return;
    }
    if (!running) return;
    if (e.key === " ") {
      e.preventDefault();
      togglePause();
      return;
    }
    const mapped = keyMap[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (mapped) {
      e.preventDefault();
      setDirection(mapped[0], mapped[1]);
    }
  });

  const dirMap = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  document.querySelectorAll(".game-btn").forEach((btn) => {
    btn.addEventListener("click", () => setDirection(...dirMap[btn.dataset.dir]));
  });

  startBtn.addEventListener("click", startGame);

  function openPanel() {
    panel.hidden = false;
    toggleBtn.setAttribute("aria-expanded", "true");
    resetState();
    draw();
    showMessage("Press Start to play");
    startBtn.textContent = "Start game";
    startBtn.focus();
  }

  function closePanel() {
    panel.hidden = true;
    toggleBtn.setAttribute("aria-expanded", "false");
    stop();
    toggleBtn.focus();
  }

  toggleBtn.addEventListener("click", () => (panel.hidden ? openPanel() : closePanel()));
  closeBtn.addEventListener("click", closePanel);
})();
