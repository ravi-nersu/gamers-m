import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { SettingsClient } from "./settings-client";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/dashboard");

  const [family, settings] = await Promise.all([
    prisma.family.findUnique({
      where: { id: session.user.familyId },
      select: { id: true, name: true },
    }),
    prisma.familySettings.findUnique({
      where: { familyId: session.user.familyId },
    }),
  ]);

  if (!family || !settings) redirect("/dashboard");

  return (
    <SettingsClient
      family={family}
      settings={{
        approvalThreshold: settings.approvalThreshold.toString(),
        majorPurchaseThreshold: settings.majorPurchaseThreshold.toString(),
        currency: settings.currency,
        timezone: settings.timezone,
        notificationsEnabled: settings.notificationsEnabled,
        emailNotifications: settings.emailNotifications,
        dailyReconciliation: settings.dailyReconciliation,
      }}
    />
  );
}
