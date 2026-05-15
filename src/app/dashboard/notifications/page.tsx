import { getNotificationsAction } from "@/server/actions/notification.actions";
import { NotificationsClient } from "./notifications-client";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const notifications = await getNotificationsAction();
  return <NotificationsClient notifications={notifications} />;
}
