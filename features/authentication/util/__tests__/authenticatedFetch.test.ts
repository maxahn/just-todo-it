import { authenticatedFetch } from "../authenticatedFetch";
import * as SecureStore from "expo-secure-store";

const mockFetch = global.fetch as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

function mockJsonResponse(body: unknown, status = 200) {
  mockFetch.mockResolvedValueOnce(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

function mockErrorResponse(status: number, statusText: string) {
  mockFetch.mockResolvedValueOnce({
    ok: false,
    status,
    statusText,
    headers: new Headers(),
  });
}

test("successful JSON response", async () => {
  mockJsonResponse({ data: 42 });

  const result = await authenticatedFetch("/tasks", undefined, "my-token");

  expect(result).toEqual({ data: 42 });
  expect(mockFetch).toHaveBeenCalledWith(
    "https://api.todoist.com/rest/v2/tasks",
    expect.objectContaining({
      headers: expect.objectContaining({
        Authorization: "Bearer my-token",
      }),
    }),
  );
});

test("fetches token from SecureStore when not passed", async () => {
  await SecureStore.setItemAsync("TODOIST_TOKEN", "stored-token");
  mockJsonResponse({ ok: true });

  await authenticatedFetch("/tasks");

  expect(mockFetch).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({
      headers: expect.objectContaining({
        Authorization: "Bearer stored-token",
      }),
    }),
  );
});

test("throws when no token available", async () => {
  await expect(authenticatedFetch("/tasks")).rejects.toThrow(
    "Auth token not provided.",
  );
  expect(mockFetch).not.toHaveBeenCalled();
});

test("throws on non-ok response with statusText", async () => {
  mockErrorResponse(403, "Forbidden");

  await expect(
    authenticatedFetch("/tasks", undefined, "token"),
  ).rejects.toThrow("Forbidden");
});

test("throws generic message on non-ok response without statusText", async () => {
  mockErrorResponse(500, "");

  await expect(
    authenticatedFetch("/tasks", undefined, "token"),
  ).rejects.toThrow("Network response was not ok");
});

test.each([204, 205])("status %i returns undefined (no body)", async (status) => {
  mockFetch.mockResolvedValueOnce(
    new Response(null, { status }),
  );

  const result = await authenticatedFetch("/tasks", undefined, "token");
  expect(result).toBeUndefined();
});

// BUG #08: 304 has ok=false, so the ok-check throws before reaching the status switch.
// See .scratch/bugs/issues/08-unreachable-304-branch-in-authenticated-fetch.md
test("status 304 returns undefined (bug #08: unreachable — ok check throws first)", async () => {
  mockFetch.mockResolvedValueOnce(
    new Response(null, { status: 304 }),
  );

  const result = await authenticatedFetch("/tasks", undefined, "token");
  expect(result).toBeUndefined();
});

test("custom init headers are merged", async () => {
  mockJsonResponse({});

  await authenticatedFetch(
    "/tasks",
    { headers: { "X-Custom": "value" } },
    "token",
  );

  const calledInit = mockFetch.mock.calls[0][1];
  expect(calledInit.headers).toEqual(
    expect.objectContaining({
      Authorization: "Bearer token",
      "X-Custom": "value",
    }),
  );
});
