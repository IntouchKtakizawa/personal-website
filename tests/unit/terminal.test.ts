// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { runCommand } from "../../src/components/Terminal";
import { store } from "../../src/state/store";

describe("terminal", () => {
  it("lists help", () => {
    expect(runCommand("help").length).toBeGreaterThan(5);
  });
  it("opens projects through the store", () => {
    const out = runCommand("open stagewrite");
    expect(out[0].kind).toBe("out");
    expect(store.get().focusedProject).toBe("stagewrite");
  });
  it("switches theme and mode", () => {
    runCommand("theme light");
    expect(store.get().theme).toBe("light");
    runCommand("mode brief");
    expect(store.get().mode).toBe("brief");
  });
  it("reports unknown commands and sections", () => {
    expect(runCommand("rm -rf /")[0].kind).toBe("err");
    expect(runCommand("cd nowhere")[0].kind).toBe("err");
  });
  it("opens the snake game", () => {
    runCommand("snake");
    expect(store.get().snakeOpen).toBe(true);
  });
});
