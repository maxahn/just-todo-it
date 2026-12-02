export interface RecurringTaskStats {
  avgMinutes: number;
  beatCount: number | null;
  totalCount: number;
}

export function computeRecurringTaskStats(
  completionTimesSeconds: number[],
  currentEstimateMinutes?: number,
): RecurringTaskStats | null {
  if (completionTimesSeconds.length === 0) {
    return null;
  }

  const totalCount = completionTimesSeconds.length;
  const sumSeconds = completionTimesSeconds.reduce((sum, t) => sum + t, 0);
  const avgMinutes = Math.round(sumSeconds / totalCount / 60);

  // With no estimate there is nothing to beat; omit the beat rate.
  if (currentEstimateMinutes == null) {
    return { avgMinutes, beatCount: null, totalCount };
  }

  const estimateSeconds = currentEstimateMinutes * 60;
  const beatCount = completionTimesSeconds.filter(
    (t) => t <= estimateSeconds,
  ).length;

  return { avgMinutes, beatCount, totalCount };
}
