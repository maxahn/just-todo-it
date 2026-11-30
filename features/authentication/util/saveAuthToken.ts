import type { Store } from "tinybase/store";
import { setAuthToken } from "./getAuthToken";

/**
 * Persist a new API key AND invalidate the persisted Sync Token (ticket 04 /
 * ADR 0003). A changed API key means a different Todoist account, so the stored
 * Sync Token no longer describes the local data; resetting it to `""` makes the
 * next `sync()` send `"*"` and perform a full sync (which then reconciles by
 * absence). Only resets after a SUCCESSFUL write — if `setAuthToken` throws, the
 * token is left untouched.
 *
 * This lives apart from {@link setAuthToken} on purpose: that util is a pure,
 * store-agnostic secure-store wrapper with its own tests, and must not depend on
 * TinyBase. This is the seam where the key write and the store reset are joined.
 */
export async function saveAuthTokenAndResetSync(
  store: Store | undefined,
  value: string,
) {
  await setAuthToken(value);
  store?.setValue("syncToken", "");
}
