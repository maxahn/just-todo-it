import { authenticatedPost } from "../authenticatedPost";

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
