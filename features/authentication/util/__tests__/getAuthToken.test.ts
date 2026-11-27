import * as SecureStore from "expo-secure-store";
import { getAuthToken, setAuthToken } from "../getAuthToken";

beforeEach(() => {
  jest.clearAllMocks();
});

test("getAuthToken reads TODOIST_TOKEN from SecureStore", async () => {
  await getAuthToken();
  expect(SecureStore.getItemAsync).toHaveBeenCalledWith("TODOIST_TOKEN");
});

test("getAuthToken with explicit todoist type", async () => {
  await getAuthToken("todoist");
  expect(SecureStore.getItemAsync).toHaveBeenCalledWith("TODOIST_TOKEN");
});

test("setAuthToken writes to SecureStore", async () => {
  await setAuthToken("my-token");
  expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
    "TODOIST_TOKEN",
    "my-token",
  );
});

test("round-trip: set then get returns the token", async () => {
  await setAuthToken("test-token-123");
  const result = await getAuthToken();
  expect(result).toBe("test-token-123");
});

test("getAuthToken returns null when no token stored", async () => {
  const result = await getAuthToken();
  expect(result).toBeNull();
});
