"use server";

import { prisma } from "@/server/db/prisma";
import { auth } from "@/lib/auth";
import { familySettingsSchema } from "@/lib/validations/settings.schema";
import type { ActionResult } from "@/lib/errors";
import { createSuccessResult, createErrorResult } from "@/lib/errors";
import { Prisma } from "@prisma/client";

export async function updateSettingsAction(
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return createErrorResult("Unauthorized");
    }

    const raw = {
      approvalThreshold: Number(formData.get("approvalThreshold")),
      majorPurchaseThreshold: Number(formData.get("majorPurchaseThreshold")),
      currency: formData.get("currency") as string,
      timezone: formData.get("timezone") as string,
      notificationsEnabled: formData.get("notificationsEnabled") === "true",
      emailNotifications: formData.get("emailNotifications") === "true",
      dailyReconciliation: formData.get("dailyReconciliation") === "true",
    };

    const parsed = familySettingsSchema.safeParse(raw);
    if (!parsed.success) {
      return createErrorResult(
        parsed.error.issues[0]?.message ?? "Validation failed"
      );
    }

    const {
      approvalThreshold,
      majorPurchaseThreshold,
      currency,
      timezone,
      notificationsEnabled,
      emailNotifications,
      dailyReconciliation,
    } = parsed.data;

    await prisma.$transaction(async (tx) => {
      await tx.familySettings.update({
        where: { familyId: session.user.familyId },
        data: {
          approvalThreshold: new Prisma.Decimal(approvalThreshold),
          majorPurchaseThreshold: new Prisma.Decimal(majorPurchaseThreshold),
          currency,
          timezone,
          notificationsEnabled,
          emailNotifications,
          dailyReconciliation,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "SETTINGS_UPDATED",
          entityType: "FamilySettings",
          entityId: session.user.familyId,
          newData: parsed.data,
          userId: session.user.id,
        },
      });
    });

    return createSuccessResult(undefined);
  } catch (error) {
    console.error("Update settings error:", error);
    return createErrorResult("Failed to update settings");
  }
}

export async function updateFamilyNameAction(
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return createErrorResult("Unauthorized");
    }

    const name = formData.get("familyName") as string;
    if (!name || name.length < 2) {
      return createErrorResult("Family name must be at least 2 characters");
    }

    await prisma.$transaction(async (tx) => {
      await tx.family.update({
        where: { id: session.user.familyId },
        data: { name },
      });

      await tx.auditLog.create({
        data: {
          action: "FAMILY_NAME_UPDATED",
          entityType: "Family",
          entityId: session.user.familyId,
          newData: { name },
          userId: session.user.id,
        },
      });
    });

    return createSuccessResult(undefined);
  } catch (error) {
    console.error("Update family name error:", error);
    return createErrorResult("Failed to update family name");
  }
}
