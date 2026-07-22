export type AnalyticsTimeRange = "7d" | "30d" | "90d" | "thisMonth" | "allTime";

export interface TimeRangeOption {
  value: AnalyticsTimeRange;
  label: string;
}

export const TIME_RANGE_OPTIONS: TimeRangeOption[] = [
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "thisMonth", label: "This Month" },
  { value: "allTime", label: "All Time" },
];

export function getStartOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getEndOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function getHourlyLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function getDayOfWeekLabel(dayIndex: number): string {
  const labels = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return labels[dayIndex] || "";
}

export function getMonthLabel(monthIndex: number): string {
  const labels = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  return labels[monthIndex] || "";
}
