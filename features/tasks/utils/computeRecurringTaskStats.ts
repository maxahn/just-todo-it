export interface RecurringTaskStats {
  avgMinutes: number;
  beatCount: number;
  totalCount: number;
}

export function computeRecurringTaskStats(
  completionTimesSeconds: number[],
  currentEstimateMinutes: number,
): RecurringTaskStats | null {
  if (completionTimesSeconds.length === 0) {
    return null;
  }

  const totalCount = completionTimesSeconds.length;
  const sumSeconds = completionTimesSeconds.reduce((sum, t) => sum + t, 0);
  const avgMinutes = Math.round(sumSeconds / totalCount / 60);
  const estimateSeconds = currentEstimateMinutes * 60;
  const beatCount = completionTimesSeconds.filter(
    (t) => t <= estimateSeconds,
  ).length;

  return { avgMinutes, beatCount, totalCount };
}
