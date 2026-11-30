import { getAuthToken } from "./getAuthToken";

/**
 * Error thrown when the remote API responds with a non-OK HTTP status. Carries
 * the `status` so callers can distinguish a server rejection (e.g. an invalid
 * Sync Token → 4xx) from a network failure (a `fetch` rejection, which is not
 * an `HttpError`). See `pullChanges` token-rejection recovery, ADR 0003.
 */
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export async function authenticatedFetch<T>(
  path: string,
  init?: Parameters<typeof fetch>[1],
  token?: string,
) {
  const authToken = !token ? await getAuthToken() : token;
  if (!authToken) throw new Error("Auth token not provided.");
  const response = await fetch(`https://api.todoist.com/api/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${authToken}`,
      ...init?.headers,
    },
  });
  console.log({ response: JSON.stringify(response, null, 2) });

  if (!response.ok) {
    throw new HttpError(
      response.status,
      response.statusText || "Network response was not ok",
    );
  }

  const status = response.status;
  if (status === 204 || status === 205) {
    return;
  }
  return response.json() as Promise<T>;
}
