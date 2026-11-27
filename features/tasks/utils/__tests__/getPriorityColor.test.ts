import { getPriorityColor } from "../getPriorityColor";

test("priority 1 returns transparent", () => {
  expect(getPriorityColor(1)).toBe("transparent");
});

test("priority 2 returns blue-500", () => {
  expect(getPriorityColor(2)).toBe("blue-500");
});

test("priority 3 returns orange-500", () => {
  expect(getPriorityColor(3)).toBe("orange-500");
});

test("priority 4 returns error-500", () => {
  expect(getPriorityColor(4)).toBe("error-500");
});

test("out-of-range priority returns white", () => {
  expect(getPriorityColor(0 as never)).toBe("white");
  expect(getPriorityColor(5 as never)).toBe("white");
});

// BUG #07: Returns color fragments ("blue-500") instead of complete Tailwind classes
// ("border-blue-500"). Dynamic interpolation `border-${color}` is not tree-shakeable.
// See .scratch/bugs/issues/07-dynamic-tailwind-class.md
test("bug #07: priority 2 returns complete border class", () => {
  expect(getPriorityColor(2)).toBe("border-blue-500");
});

test("bug #07: priority 3 returns complete border class", () => {
  expect(getPriorityColor(3)).toBe("border-orange-500");
});

test("bug #07: priority 4 returns complete border class", () => {
  expect(getPriorityColor(4)).toBe("border-error-500");
});
