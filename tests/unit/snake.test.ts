import { describe, expect, it } from "vitest";
import { createSnake, stepSnake, turn } from "../../src/utils/snake";

const rand = () => 0.1;

describe("snake rules", () => {
  it("moves one cell per step", () => {
    const s = stepSnake(createSnake(18, rand), 18, rand);
    expect(s.snake[0]).toEqual({ x: 9, y: 9 });
    expect(s.snake).toHaveLength(3);
  });
  it("refuses to reverse into itself", () => {
    const s = createSnake(18, rand);
    expect(turn(s, "left")).toBe(s);
    expect(turn(s, "up").next).toEqual({ x: 0, y: -1 });
  });
  it("grows and scores when it eats", () => {
    const s = { ...createSnake(18, rand), food: { x: 9, y: 9 } };
    const n = stepSnake(s, 18, rand);
    expect(n.snake).toHaveLength(4);
    expect(n.score).toBe(10);
    expect(n.snake.some((c) => c.x === n.food.x && c.y === n.food.y)).toBe(false);
  });
  it("ends at the wall", () => {
    let s = createSnake(18, rand);
    for (let i = 0; i < 20; i++) s = stepSnake(s, 18, rand);
    expect(s.over).toBe(true);
  });
});
