// Snake rules as pure functions (unit-tested); the component only draws.
export type Dir = "up" | "down" | "left" | "right";
export interface Cell {
  x: number;
  y: number;
}
export interface SnakeState {
  snake: Cell[];
  dir: Cell;
  next: Cell;
  food: Cell;
  score: number;
  over: boolean;
}

const vec: Record<Dir, Cell> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

export function placeFood(snake: Cell[], size: number, rand: () => number): Cell {
  for (;;) {
    const c = { x: Math.floor(rand() * size), y: Math.floor(rand() * size) };
    if (!snake.some((s) => s.x === c.x && s.y === c.y)) return c;
  }
}

export function createSnake(size: number, rand: () => number): SnakeState {
  const snake = [
    { x: 8, y: 9 },
    { x: 7, y: 9 },
    { x: 6, y: 9 },
  ];
  return { snake, dir: vec.right, next: vec.right, food: placeFood(snake, size, rand), score: 0, over: false };
}

export function turn(s: SnakeState, d: Dir): SnakeState {
  const v = vec[d];
  if (v.x === -s.dir.x && v.y === -s.dir.y) return s; // no reversing into yourself
  return { ...s, next: v };
}

export function stepSnake(s: SnakeState, size: number, rand: () => number): SnakeState {
  if (s.over) return s;
  const dir = s.next;
  const head = { x: s.snake[0].x + dir.x, y: s.snake[0].y + dir.y };
  const wall = head.x < 0 || head.x >= size || head.y < 0 || head.y >= size;
  const self = s.snake.some((c) => c.x === head.x && c.y === head.y);
  if (wall || self) return { ...s, dir, over: true };
  const ate = head.x === s.food.x && head.y === s.food.y;
  const snake = [head, ...s.snake];
  if (!ate) snake.pop();
  return { ...s, snake, dir, food: ate ? placeFood(snake, size, rand) : s.food, score: s.score + (ate ? 10 : 0) };
}
