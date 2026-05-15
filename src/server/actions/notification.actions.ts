"use server";

import { prisma } from "@/server/db/prisma";
import { auth } from "@/lib/auth";

async function getSessionOrThrow() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  return session.user;
}

export async function getNotificationsAction() {
  const user = await getSessionOrThrow();
  return prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function markNotificationReadAction(id: string) {
  const user = await getSessionOrThrow();
  await prisma.notification.updateMany({
    where: { id, userId: user.id },
    data: { isRead: true, readAt: new Date() },
  });
}

export async function markAllNotificationsReadAction() {
  const user = await getSessionOrThrow();
  await prisma.notification.updateMany({
    where: { userId: user.id, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
}

export async function getUnreadCountAction(): Promise<number> {
  const user = await getSessionOrThrow();
  return prisma.notification.count({ where: { userId: user.id, isRead: false } });
}
