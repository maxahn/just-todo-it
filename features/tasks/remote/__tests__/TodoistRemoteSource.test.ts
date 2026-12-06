import { TodoistRemoteSource } from "../TodoistRemoteSource";
import { authenticatedPost } from "@/features/authentication/util/authenticatedPost";
import { HttpError } from "@/features/authentication/util/authenticatedFetch";
import type { SyncItem } from "@/features/tasks/types";

jest.mock("@/features/authentication/util/authenticatedPost");
const mockPost = authenticatedPost as jest.MockedFunction<
  typeof authenticatedPost
>;

beforeEach(() => {
  jest.clearAllMocks();
});

const SYNC_ITEM: SyncItem = {
  id: "item1",
  content: "A task",
  description: "",
  checked: false,
  completed_at: null,
  is_deleted: false,
  added_at: "2025-01-01T00:00:00.000Z",
  child_order: 1,
  due: null,
  deadline: null,
  priority: 1,
  project_id: "proj1",
  section_id: null,
  parent_id: null,
};

function syncResponse(
  overrides: Partial<{
    sync_token: string;
    full_sync: boolean;
    items: SyncItem[];
  }> = {},
) {
  return {
    sync_token: "next-token",
    full_sync: false,
    items: [SYNC_ITEM],
    ...overrides,
  };
}

/** Grab the parsed form body sent on the Nth (0-based) authenticatedPost call. */
function formBodyOf(callIndex: number): URLSearchParams {
  const init = mockPost.mock.calls[callIndex][1];
  return new URLSearchParams(init?.body as string);
}

test("sends sync_token='*' when the token is null", async () => {
  mockPost.mockResolvedValueOnce(syncResponse());

  await TodoistRemoteSource.pullChanges(null);

  expect(mockPost).toHaveBeenCalledWith("/sync", expect.anything());
  expect(formBodyOf(0).get("sync_token")).toBe("*");
});

test("sends sync_token='*' when the token is an empty string", async () => {
  mockPost.mockResolvedValueOnce(syncResponse());

  await TodoistRemoteSource.pullChanges("");

  expect(formBodyOf(0).get("sync_token")).toBe("*");
});

test("passes a stored token through unchanged", async () => {
  mockPost.mockResolvedValueOnce(syncResponse());

  await TodoistRemoteSource.pullChanges("abc");

  expect(formBodyOf(0).get("sync_token")).toBe("abc");
});

test("sends a form-urlencoded body with resource_types as a JSON-array string", async () => {
  mockPost.mockResolvedValueOnce(syncResponse());

  await TodoistRemoteSource.pullChanges("abc");

  const init = mockPost.mock.calls[0][1];
  expect((init?.headers as Record<string, string>)["Content-Type"]).toBe(
    "application/x-www-form-urlencoded",
  );
  expect(formBodyOf(0).get("resource_types")).toBe('["items"]');
});

test("maps items to upsert changes and returns the next token", async () => {
  mockPost.mockResolvedValueOnce(
    syncResponse({ sync_token: "tok-2", full_sync: false }),
  );

  const result = await TodoistRemoteSource.pullChanges("abc");

  expect(result.nextToken).toBe("tok-2");
  expect(result.isFullSync).toBe(false);
  expect(result.changes).toEqual([
    {
      task: expect.objectContaining({ id: "item1" }),
      isDeleted: false,
      estimatedDurationMinutes: null,
    },
  ]);
});

test("maps a deleted item to a change with isDeleted true", async () => {
  mockPost.mockResolvedValueOnce(
    syncResponse({
      items: [{ ...SYNC_ITEM, id: "gone", is_deleted: true }],
    }),
  );

  const result = await TodoistRemoteSource.pullChanges("abc");

  expect(result.changes).toEqual([
    {
      task: expect.objectContaining({ id: "gone" }),
      isDeleted: true,
      estimatedDurationMinutes: null,
    },
  ]);
});

test("maps a minute duration to estimatedDurationMinutes", async () => {
  mockPost.mockResolvedValueOnce(
    syncResponse({
      items: [{ ...SYNC_ITEM, duration: { amount: 15, unit: "minute" } }],
    }),
  );

  const result = await TodoistRemoteSource.pullChanges("abc");

  expect(result.changes[0].estimatedDurationMinutes).toBe(15);
});

test("expands a day duration to estimatedDurationMinutes", async () => {
  mockPost.mockResolvedValueOnce(
    syncResponse({
      items: [{ ...SYNC_ITEM, duration: { amount: 1, unit: "day" } }],
    }),
  );

  const result = await TodoistRemoteSource.pullChanges("abc");

  expect(result.changes[0].estimatedDurationMinutes).toBe(1440);
});

test("reports isFullSync true when the server returns full_sync", async () => {
  mockPost.mockResolvedValueOnce(syncResponse({ full_sync: true }));

  const result = await TodoistRemoteSource.pullChanges(null);

  expect(result.isFullSync).toBe(true);
});

test("retries once with '*' and returns isFullSync true when the token is rejected", async () => {
  mockPost
    .mockRejectedValueOnce(new HttpError(400, "Bad Request"))
    .mockResolvedValueOnce(
      syncResponse({ sync_token: "fresh", full_sync: true, items: [] }),
    );

  const result = await TodoistRemoteSource.pullChanges("stale-token");

  expect(mockPost).toHaveBeenCalledTimes(2);
  expect(formBodyOf(0).get("sync_token")).toBe("stale-token");
  expect(formBodyOf(1).get("sync_token")).toBe("*");
  expect(result.nextToken).toBe("fresh");
  expect(result.isFullSync).toBe(true);
});

test("propagates a network failure without retrying", async () => {
  mockPost.mockRejectedValueOnce(new TypeError("Network request failed"));

  await expect(TodoistRemoteSource.pullChanges("abc")).rejects.toThrow(
    "Network request failed",
  );
  expect(mockPost).toHaveBeenCalledTimes(1);
});

// A 5xx is a server outage, NOT a rejected token. It must propagate (so the
// caller keeps its last-good state) and must never trigger the "*" recovery —
// a bogus full sync here would reconcile-by-absence and wipe local tasks.
test("propagates a 5xx server error without retrying (not a token rejection)", async () => {
  mockPost.mockRejectedValueOnce(new HttpError(500, "Internal Server Error"));

  await expect(TodoistRemoteSource.pullChanges("abc")).rejects.toMatchObject({
    status: 500,
  });
  expect(mockPost).toHaveBeenCalledTimes(1);
});

// Token-rejection recovery retries exactly once. If the "*" recovery is itself
// rejected, the error propagates after two calls — no retry loop.
test("does not loop when the '*' recovery after a token rejection also fails", async () => {
  mockPost
    .mockRejectedValueOnce(new HttpError(400, "Bad Request"))
    .mockRejectedValueOnce(new HttpError(400, "Bad Request"));

  await expect(TodoistRemoteSource.pullChanges("stale-token")).rejects.toMatchObject({
    status: 400,
  });
  expect(mockPost).toHaveBeenCalledTimes(2);
});

test("closeTask posts to the task's close endpoint", async () => {
  mockPost.mockResolvedValueOnce(undefined);

  await TodoistRemoteSource.closeTask("task-42");

  expect(mockPost).toHaveBeenCalledWith("/tasks/task-42/close");
});

test("reopenTask posts to the task's reopen endpoint", async () => {
  mockPost.mockResolvedValueOnce(undefined);

  await TodoistRemoteSource.reopenTask("task-42");

  expect(mockPost).toHaveBeenCalledWith("/tasks/task-42/reopen");
});

test("updateTaskDuration posts the duration in minutes to the task endpoint", async () => {
  mockPost.mockResolvedValueOnce(undefined);

  await TodoistRemoteSource.updateTaskDuration("task-42", 30);

  expect(mockPost).toHaveBeenCalledWith("/tasks/task-42", {
    body: JSON.stringify({ duration: { amount: 30, unit: "minute" } }),
  });
});

test("updateTaskDuration posts a null duration to clear the estimate", async () => {
  mockPost.mockResolvedValueOnce(undefined);

  await TodoistRemoteSource.updateTaskDuration("task-42", null);

  expect(mockPost).toHaveBeenCalledWith("/tasks/task-42", {
    body: JSON.stringify({ duration: null }),
  });
});
