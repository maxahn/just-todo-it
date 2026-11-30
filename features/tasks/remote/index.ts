import { TodoistRemoteSource } from "./TodoistRemoteSource";
import type { TaskRemoteSource } from "./TaskRemoteSource";

export type { TaskRemoteSource } from "./TaskRemoteSource";
export type { TaskChange, TaskChangeSet } from "./types";
export { TodoistRemoteSource } from "./TodoistRemoteSource";

/** The Remote Source the app uses today. Hooks depend on this, not on Todoist. */
export const remoteSource: TaskRemoteSource = TodoistRemoteSource;
