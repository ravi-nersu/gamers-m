"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/server/db/prisma";
import { registerSchema } from "@/lib/validations/auth.schema";
import { signIn } from "@/lib/auth";
import type { ActionResult } from "@/lib/errors";
import { createSuccessResult, createErrorResult } from "@/lib/errors";
import { EXPENSE_CATEGORIES } from "@/lib/constants";

export async function registerAction(
  formData: FormData
): Promise<ActionResult<{ userId: string }>> {
  try {
    const raw = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      password: formData.get("password") as string,
      confirmPassword: formData.get("confirmPassword") as string,
      familyName: formData.get("familyName") as string,
    };

    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message ?? "Validation failed";
      return createErrorResult(firstError);
    }

    const { name, email, password, familyName } = parsed.data;

    const existing = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existing) {
      return createErrorResult("An account with this email already exists");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await prisma.$transaction(async (tx) => {
      // Create family
      const family = await tx.family.create({
        data: { name: familyName || `${name}'s Family` },
      });

      // Create admin user
      const user = await tx.user.create({
        data: {
          name,
          email: email.toLowerCase(),
          passwordHash,
          role: "ADMIN",
          familyId: family.id,
        },
      });

      // Create default family settings
      await tx.familySettings.create({
        data: {
          familyId: family.id,
          approvalThreshold: 1000,
          majorPurchaseThreshold: 6000,
        },
      });

      // Seed expense categories if not exist
      const existingCategories = await tx.expenseCategory.count();
      if (existingCategories === 0) {
        await tx.expenseCategory.createMany({
          data: EXPENSE_CATEGORIES.map((cat, idx) => ({
            name: cat.name,
            slug: cat.slug,
            icon: cat.icon,
            color: cat.color,
            isSystem: true,
            sortOrder: idx,
          })),
        });
      }

      // Create audit log
      await tx.auditLog.create({
        data: {
          action: "USER_REGISTERED",
          entityType: "User",
          entityId: user.id,
          newData: { name, email: email.toLowerCase(), role: "ADMIN" },
          userId: user.id,
        },
      });

      return user;
    });

    return createSuccessResult({ userId: result.id });
  } catch (error) {
    console.error("Registration error:", error);
    return createErrorResult("Registration failed. Please try again.");
  }
}

export async function loginAction(
  _prevState: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    return createSuccessResult(undefined);
  } catch (error) {
    console.error("Login error:", error);
    return createErrorResult("Invalid email or password");
  }
}
