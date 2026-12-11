export function isTaskScheduleInvalid({ startDate, startTime, deadline, deadlineTime }: {
  startDate: string; startTime: string; deadline: string; deadlineTime: string;
}): boolean {
  if (!startDate || !deadline) return false;
  if (deadline !== startDate) return deadline < startDate;
  return Boolean(startTime && deadlineTime && deadlineTime < startTime);
}
