import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { ReconciliationClient } from "./reconciliation-client";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Reconciliation" };

export default async function ReconciliationPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/dashboard");

  // Get today's expenses grouped by user
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todaysExpenses = await prisma.expense.findMany({
    where: {
      user: { familyId: session.user.familyId },
      date: { gte: today, lt: tomorrow },
    },
    include: {
      user: { select: { id: true, name: true, avatarUrl: true } },
      category: { select: { name: true, color: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const members = await prisma.user.findMany({
    where: { familyId: session.user.familyId, status: "ACTIVE" },
    select: { id: true, name: true, avatarUrl: true },
  });

  return (
    <ReconciliationClient
      todaysExpenses={todaysExpenses.map((e) => ({
        ...e,
        amount: e.amount.toString(),
      }))}
      members={members}
    />
  );
}
