import { useCallback, useEffect, useRef, useState } from "react";
import { useUi } from "../hooks/useStore";
import { store } from "../state/store";
import { storage } from "../utils/storage";
import { createSnake, stepSnake, turn, type Dir, type SnakeState } from "../utils/snake";

const CELL = 15;
const SIZE = 240;
const COLS = SIZE / CELL;
const colors = { bg: "#0d100e", snake: "#74d9a1", body: "rgba(116, 217, 161, 0.6)", food: "#f2ad52", text: "#d3e6da" };

/** Kenta's little game (Snake), carried over from version 2. */
export function SnakeGame() {
  const open = useUi((s) => s.snakeOpen);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const game = useRef<SnakeState>(createSnake(COLS, Math.random));
  const loop = useRef<number | undefined>(undefined);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [phase, setPhase] = useState<"idle" | "running" | "paused" | "over">("idle");

  useEffect(() => setBest(Number(storage.get("snake-best") || 0)), []);

  const draw = useCallback((message?: string) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const g = game.current;
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = colors.food;
    ctx.fillRect(g.food.x * CELL + 3, g.food.y * CELL + 3, CELL - 6, CELL - 6);
    g.snake.forEach((seg, i) => {
      ctx.fillStyle = i === 0 ? colors.snake : colors.body;
      ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2);
    });
    if (message) {
      ctx.fillStyle = "rgba(13, 16, 14, 0.86)";
      ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = colors.text;
      ctx.font = "14px ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.fillText(message, SIZE / 2, SIZE / 2);
    }
  }, []);

  const stop = () => {
    clearInterval(loop.current);
    loop.current = undefined;
  };

  const tick = useCallback(() => {
    const g = stepSnake(game.current, COLS, Math.random);
    game.current = g;
    setScore(g.score);
    if (g.over) {
      stop();
      setPhase("over");
      setBest((b) => {
        const nb = Math.max(b, g.score);
        if (nb > b) storage.set("snake-best", String(nb));
        return nb;
      });
      draw(`Game over · ${g.score} points`);
      return;
    }
    draw();
  }, [draw]);

  const start = () => {
    game.current = createSnake(COLS, Math.random);
    setScore(0);
    setPhase("running");
    stop();
    draw();
    loop.current = window.setInterval(tick, 120);
  };

  const togglePause = () => {
    if (phase === "running") {
      stop();
      setPhase("paused");
      draw("Paused · press Space");
    } else if (phase === "paused") {
      setPhase("running");
      draw();
      loop.current = window.setInterval(tick, 120);
    }
  };

  const setDir = (d: Dir) => {
    if (phase !== "running") return;
    game.current = turn(game.current, d);
  };

  useEffect(() => {
    if (open) {
      game.current = createSnake(COLS, Math.random);
      setScore(0);
      setPhase("idle");
      draw("Press Start to play");
      startRef.current?.focus();
    } else {
      stop();
    }
  }, [open, draw]);

  useEffect(() => {
    if (!open) return;
    const keys: Record<string, Dir> = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        return;
      }
      if (phase !== "running" && phase !== "paused") return;
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.key === " ") {
        e.preventDefault();
        togglePause();
        return;
      }
      const d = keys[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (d) {
        e.preventDefault();
        setDir(d);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  useEffect(() => stop, []);

  const close = () => {
    store.set({ snakeOpen: false });
    toggleRef.current?.focus();
  };

  return (
    <div className="game-widget js-only">
      <div id="game-panel" className="game-panel" role="dialog" aria-labelledby="game-title" hidden={!open}>
        <div className="game-panel-header">
          <span id="game-title">Kenta’s little game</span>
          <button className="game-close-btn" type="button" aria-label="Close game" onClick={close}>
            ×
          </button>
        </div>
        <div className="game-stats">
          <span>
            Score: <strong>{score}</strong>
          </span>
          <span>
            Best: <strong>{best}</strong>
          </span>
        </div>
        <canvas ref={canvasRef} width={SIZE} height={SIZE} aria-label="Snake game board" />
        <div className="game-controls">
          <button ref={startRef} className="btn btn--small" type="button" onClick={start}>
            {phase === "idle" ? "Start game" : phase === "over" ? "Play again" : "Restart"}
          </button>
          <p className="game-hint">Arrow keys or WASD · Space to pause</p>
        </div>
        <div className="game-touch-controls">
          <button className="game-btn" type="button" aria-label="Up" onClick={() => setDir("up")}>
            ↑
          </button>
          <div className="game-btn-row">
            <button className="game-btn" type="button" aria-label="Left" onClick={() => setDir("left")}>
              ←
            </button>
            <button className="game-btn" type="button" aria-label="Down" onClick={() => setDir("down")}>
              ↓
            </button>
            <button className="game-btn" type="button" aria-label="Right" onClick={() => setDir("right")}>
              →
            </button>
          </div>
        </div>
      </div>
      <button
        ref={toggleRef}
        className="game-toggle-btn"
        type="button"
        aria-expanded={open}
        aria-controls="game-panel"
        aria-label="Kenta’s little game: play Snake"
        onClick={() => (open ? close() : store.set({ snakeOpen: true }))}
      >
        <span className="game-toggle-icon" aria-hidden="true">
          ▚
        </span>
        <span>Kenta’s little game</span>
      </button>
    </div>
  );
}
