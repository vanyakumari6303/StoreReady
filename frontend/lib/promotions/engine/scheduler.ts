import { PromotionSchedule, PromotionStatus } from "../types";

export function isScheduledNow(schedule: PromotionSchedule, evaluationDateStr: string): boolean {
  const evalDate = new Date(evaluationDateStr);
  const start = new Date(schedule.startDate);
  const end = new Date(schedule.endDate);

  // Normalize date boundaries
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  if (evalDate < start || evalDate > end) {
    return false;
  }

  // Weekdays / Weekends checks
  const day = evalDate.getDay(); // 0 is Sunday, 6 is Saturday
  const isWeekend = day === 0 || day === 6;

  if (schedule.weekdaysOnly && isWeekend) {
    return false;
  }
  if (schedule.weekendsOnly && !isWeekend) {
    return false;
  }

  // Happy Hour constraints
  if (schedule.happyHour && schedule.startTime && schedule.endTime) {
    const timeStr = evalDate.toTimeString().split(" ")[0].substring(0, 5); // HH:MM
    if (timeStr < schedule.startTime || timeStr > schedule.endTime) {
      return false;
    }
  }

  return true;
}

export function evaluateStatus(schedule: PromotionSchedule, currentStatus: PromotionStatus, evaluationDateStr: string): PromotionStatus {
  if (currentStatus === "draft" || currentStatus === "paused" || currentStatus === "archived") {
    return currentStatus;
  }

  const evalDate = new Date(evaluationDateStr);
  const start = new Date(schedule.startDate);
  const end = new Date(schedule.endDate);
  
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  if (evalDate > end) {
    return "expired";
  }

  if (evalDate < start) {
    return "scheduled";
  }

  return "running";
}
