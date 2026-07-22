import { api } from "./client";
import { Notification } from "@/types/api";

export async function fetchNotifications(): Promise<Notification[]> {
  const res = await api.get<Notification[]>("/notifications");
  return res.data;
}
