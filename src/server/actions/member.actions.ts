"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/server/db/prisma";
import { auth } from "@/lib/auth";
import { inviteMemberSchema } from "@/lib/validations/auth.schema";
import type { ActionResult } from "@/lib/errors";
import { createSuccessResult, createErrorResult } from "@/lib/errors";

async function getAdminOrThrow() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") throw new Error("Admin access required");
  return session.user;
}

export async function getMembersAction() {
  try {
    const user = await getAdminOrThrow();
    return prisma.user.findMany({
      where: { familyId: user.familyId },
      select: { id: true, name: true, email: true, role: true, status: true, avatarUrl: true, phone: true, lastLoginAt: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });
  } catch { return []; }
}

export async function addMemberAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const admin = await getAdminOrThrow();
    const raw = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      role: formData.get("role") as "EARNING_MEMBER" | "FAMILY_MEMBER",
      phone: (formData.get("phone") as string) || undefined,
    };

    const parsed = inviteMemberSchema.safeParse(raw);
    if (!parsed.success) return createErrorResult(parsed.error.issues[0]?.message ?? "Validation failed");

    const existing = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    if (existing) return createErrorResult("Email already registered");

    const tempPassword = await bcrypt.hash("Welcome@123", 12);

    const member = await prisma.$transaction(async (tx) => {
      const m = await tx.user.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email.toLowerCase(),
          passwordHash: tempPassword,
          role: parsed.data.role,
          phone: parsed.data.phone,
          familyId: admin.familyId,
          status: "ACTIVE",
        },
      });
      await tx.notification.create({
        data: { userId: m.id, type: "MEMBER_ADDED", title: "Welcome!", message: `You've been added to the family. Default password: Welcome@123`, data: {} },
      });
      await tx.auditLog.create({
        data: { action: "MEMBER_ADDED", entityType: "User", entityId: m.id, userId: admin.id, newData: { name: parsed.data.name, email: parsed.data.email, role: parsed.data.role } },
      });
      return m;
    });

    return createSuccessResult({ id: member.id });
  } catch (error) {
    console.error("Add member error:", error);
    return createErrorResult("Failed to add member");
  }
}

export async function toggleMemberStatusAction(memberId: string): Promise<ActionResult<void>> {
  try {
    const admin = await getAdminOrThrow();
    const member = await prisma.user.findUnique({ where: { id: memberId }, select: { familyId: true, status: true, role: true } });
    if (!member) return createErrorResult("Member not found");
    if (member.familyId !== admin.familyId) return createErrorResult("Unauthorized");
    if (member.role === "ADMIN") return createErrorResult("Cannot suspend admin");

    const newStatus = member.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    await prisma.user.update({ where: { id: memberId }, data: { status: newStatus } });
    return createSuccessResult(undefined);
  } catch (error) {
    console.error("Toggle member error:", error);
    return createErrorResult("Failed to update member");
  }
}
