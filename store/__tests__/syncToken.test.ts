import { store } from "../index";

test("syncToken value defaults to an empty string (no token yet -> full sync)", () => {
  expect(store.getValue("syncToken")).toBe("");
});
