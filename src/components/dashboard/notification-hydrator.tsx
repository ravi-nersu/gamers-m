"use client";

import { useEffect } from "react";
import { useNotificationStore } from "@/stores/notification.store";

interface NotificationHydratorProps {
  unreadCount: number;
}

export function NotificationHydrator({ unreadCount }: NotificationHydratorProps) {
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);

  useEffect(() => {
    setUnreadCount(unreadCount);
  }, [unreadCount, setUnreadCount]);

  return null;
}
