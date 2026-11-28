import { parseISO } from "date-fns";
import type { SubSession } from "../types";
import { Table } from "tinybase/store";

/**
 * @param table - TinyBase Table where each row is a SubSession with `start` and `end` ISO date strings.
 * @returns Total duration across all sessions in seconds (floored). Uses current time if `end` is missing.
 */
export function sumSessionsDurationTable(table: Table): number {
  let totalDuration = 0;
  for (const rowId in table) {
    const session = table[rowId] as SubSession;
    const { start, end } = session;
    const workingEnd = end || new Date().toISOString();
    const msDuration =
      parseISO(workingEnd).getTime() - parseISO(start).getTime();
    totalDuration += msDuration;
  }
  return Math.floor(totalDuration / 1000);
}

/**
 * @param sessions - Array of SubSessions with `start` and `end` ISO date strings.
 * @returns Total duration across all sessions in seconds (floored). Uses current time if `end` is missing.
 */
export function sumSessionsDuration(sessions: SubSession[]): number {
  return Math.floor(
    sessions.reduce((acc, session) => {
      const { start, end } = session;
      const workingEnd = end || new Date().toISOString();
      const msDuration =
        parseISO(workingEnd).getTime() - parseISO(start).getTime();
      return acc + msDuration;
    }, 0) / 1000
  );
}
