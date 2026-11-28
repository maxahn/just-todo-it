import { authenticatedPost } from "../authenticatedPost";
import { setAuthToken } from "../getAuthToken";

const mockFetch = global.fetch as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

test("sends POST with JSON content-type", async () => {
  mockFetch.mockResolvedValueOnce(
    new Response(JSON.stringify({ id: "1" }), { status: 200 }),
  );

  await authenticatedPost("/tasks/1/close", undefined, "token");

  const calledInit = mockFetch.mock.calls[0][1];
  expect(calledInit.method).toBe("POST");
  expect(calledInit.headers).toEqual(
    expect.objectContaining({
      "Content-Type": "application/json",
      Authorization: "Bearer token",
    }),
  );
});

test("passes body through init", async () => {
  mockFetch.mockResolvedValueOnce(
    new Response(JSON.stringify({}), { status: 200 }),
  );

  await authenticatedPost(
    "/tasks",
    { body: JSON.stringify({ content: "Test" }) },
    "token",
  );

  const calledInit = mockFetch.mock.calls[0][1];
  expect(calledInit.body).toBe(JSON.stringify({ content: "Test" }));
});

test("sends no body when none is given and resolves undefined on 204 No Content", async () => {
  mockFetch.mockResolvedValueOnce(new Response(null, { status: 204 }));

  const result = await authenticatedPost("/tasks/1/close", undefined, "token");

  const calledInit = mockFetch.mock.calls[0][1];
  expect(calledInit.body).toBeUndefined();
  expect(result).toBeUndefined();
});

test("merges Content-Type, Authorization from the stored token, and caller headers", async () => {
  await setAuthToken("stored-token");
  mockFetch.mockResolvedValueOnce(
    new Response(JSON.stringify({}), { status: 200 }),
  );

  await authenticatedPost("/tasks", {
    body: JSON.stringify({ content: "Test" }),
    headers: { "X-Request-Id": "req-1" },
  });

  const [calledUrl, calledInit] = mockFetch.mock.calls[0];
  expect(calledUrl).toBe("https://api.todoist.com/api/v1/tasks");
  expect(calledInit.method).toBe("POST");
  expect(calledInit.headers).toEqual({
    "Content-Type": "application/json",
    Authorization: "Bearer stored-token",
    "X-Request-Id": "req-1",
  });
});

test("rejects without calling the API when no token is given or stored", async () => {
  await expect(authenticatedPost("/tasks/1/close")).rejects.toThrow(
    "Auth token not provided.",
  );
  expect(mockFetch).not.toHaveBeenCalled();
});

test("rejects with the response status text when the API returns an error", async () => {
  mockFetch.mockResolvedValueOnce(
    new Response(null, { status: 403, statusText: "Forbidden" }),
  );

  await expect(
    authenticatedPost("/tasks/1/close", undefined, "token"),
  ).rejects.toThrow("Forbidden");
});

test("rejects with a generic message when an error response has no status text", async () => {
  mockFetch.mockResolvedValueOnce(new Response(null, { status: 500 }));

  await expect(
    authenticatedPost("/tasks/1/close", undefined, "token"),
  ).rejects.toThrow("Network response was not ok");
});
