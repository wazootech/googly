import { expect, test } from "bun:test";
import { History } from "../../src/history.ts";

test("undo and redo step through recorded values", () => {
  const history = new History({ n: 1 });
  expect(history.canUndo).toBe(false);
  expect(history.undo()).toEqual({ n: 1 });
  expect(history.redo()).toEqual({ n: 1 });
  expect(history.canRedo).toBe(false);
  history.record({ n: 1 });
  expect(history.canUndo).toBe(false);
  history.record({ n: 2 });
  history.record({ n: 3 });
  expect(history.canUndo).toBe(true);
  expect(history.undo()).toEqual({ n: 2 });
  expect(history.canRedo).toBe(true);
  expect(history.redo()).toEqual({ n: 3 });
  expect(history.canRedo).toBe(false);
  history.undo();
  history.record({ n: 4 });
  expect(history.canRedo).toBe(false);
  expect(history.undo()).toEqual({ n: 2 });
});
