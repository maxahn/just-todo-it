export function getNextTaskId(
  taskIds: string[],
  offset: number,
): string | undefined {
  return taskIds[offset];
}
