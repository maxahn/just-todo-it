import { getPriorityBorderClass } from "../getPriorityColor";

test("priority 1 returns border-transparent", () => {
  expect(getPriorityBorderClass(1)).toBe("border-transparent");
});

test("priority 2 returns border-info-500", () => {
  expect(getPriorityBorderClass(2)).toBe("border-info-500");
});

test("priority 3 returns border-warning-500", () => {
  expect(getPriorityBorderClass(3)).toBe("border-warning-500");
});

test("priority 4 returns border-error-500", () => {
  expect(getPriorityBorderClass(4)).toBe("border-error-500");
});

test("out-of-range priority returns border-transparent", () => {
  expect(getPriorityBorderClass(0 as never)).toBe("border-transparent");
  expect(getPriorityBorderClass(5 as never)).toBe("border-transparent");
});
