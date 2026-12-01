import { createTestStore } from "@/test-utils/testStore";
import { getAuthToken, setAuthToken } from "../getAuthToken";
import { saveAuthTokenAndResetSync } from "../saveAuthToken";

jest.mock("../getAuthToken", () => {
  const actual = jest.requireActual("../getAuthToken");
  return { ...actual, setAuthToken: jest.fn(actual.setAuthToken) };
});

const mockSetAuthToken = setAuthToken as jest.MockedFunction<
  typeof setAuthToken
>;

beforeEach(() => {
  jest.clearAllMocks();
});

test("saving a new API key persists it AND resets syncToken to '' so the next sync is a full sync", async () => {
  const { store } = createTestStore();
  // A Sync Token from the previous account — meaningless after a key change.
  store.setValue("syncToken", "old-account-token");

  await saveAuthTokenAndResetSync(store, "new-api-key");

  expect(await getAuthToken()).toBe("new-api-key");
  expect(store.getValue("syncToken")).toBe("");
});

test("a failed key write leaves the stored syncToken untouched (reset only on success)", async () => {
  const { store } = createTestStore();
  store.setValue("syncToken", "existing-token");
  mockSetAuthToken.mockRejectedValueOnce(new Error("secure-store failure"));

  await expect(
    saveAuthTokenAndResetSync(store, "new-api-key"),
  ).rejects.toThrow("secure-store failure");

  expect(store.getValue("syncToken")).toBe("existing-token");
});
