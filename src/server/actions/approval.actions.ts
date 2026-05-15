"use server";

import { prisma } from "@/server/db/prisma";
import { auth } from "@/lib/auth";
import { approvalDecisionSchema } from "@/lib/validations/approval.schema";
import type { ActionResult } from "@/lib/errors";
import { createSuccessResult, createErrorResult } from "@/lib/errors";

async function getSessionOrThrow() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  return session.user;
}

export async function getApprovalsAction(status?: "PENDING" | "APPROVED" | "REJECTED") {
  try {
    const user = await getSessionOrThrow();
    const isAdmin = user.role === "ADMIN";

    const approvals = await prisma.expenseApproval.findMany({
      where: {
        ...(isAdmin
          ? { requester: { familyId: user.familyId } }
          : { requesterId: user.id }),
        ...(status && { status }),
      },
      include: {
        expense: {
          include: {
            category: { select: { name: true, icon: true, color: true } },
            justification: true,
          },
        },
        requester: { select: { name: true, avatarUrl: true } },
        decider: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return approvals.map((a) => ({
      ...a,
      expense: { ...a.expense, amount: a.expense.amount.toString() },
    }));
  } catch (error) {
    console.error("Get approvals error:", error);
    return [];
  }
}

export async function approvalDecisionAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    const user = await getSessionOrThrow();
    if (user.role !== "ADMIN") return createErrorResult("Only admins can approve or reject");

    const raw = {
      approvalId: formData.get("approvalId") as string,
      status: formData.get("status") as "APPROVED" | "REJECTED",
      rejectionNotes: (formData.get("rejectionNotes") as string) || undefined,
    };

    const parsed = approvalDecisionSchema.safeParse(raw);
    if (!parsed.success) return createErrorResult(parsed.error.issues[0]?.message ?? "Validation failed");

    const approval = await prisma.expenseApproval.findUnique({
      where: { id: parsed.data.approvalId },
      include: { expense: true, requester: { select: { id: true, familyId: true } } },
    });

    if (!approval) return createErrorResult("Not found");
    if (approval.requester.familyId !== user.familyId) return createErrorResult("Unauthorized");
    if (approval.status !== "PENDING") return createErrorResult("Already decided");

    await prisma.$transaction(async (tx) => {
      await tx.expenseApproval.update({
        where: { id: parsed.data.approvalId },
        data: { status: parsed.data.status, rejectionNotes: parsed.data.rejectionNotes, deciderId: user.id, decidedAt: new Date() },
      });
      await tx.expense.update({
        where: { id: approval.expenseId },
        data: { status: parsed.data.status === "APPROVED" ? "APPROVED" : "REJECTED" },
      });
      await tx.notification.create({
        data: {
          userId: approval.requesterId,
          type: parsed.data.status === "APPROVED" ? "APPROVAL_GRANTED" : "APPROVAL_REJECTED",
          title: parsed.data.status === "APPROVED" ? "Expense Approved" : "Expense Rejected",
          message: `Your expense of ₹${approval.expense.amount} was ${parsed.data.status.toLowerCase()}`,
          data: { expenseId: approval.expenseId },
        },
      });
      await tx.auditLog.create({
        data: { action: `EXPENSE_${parsed.data.status}`, entityType: "ExpenseApproval", entityId: parsed.data.approvalId, userId: user.id },
      });
    });

    return createSuccessResult(undefined);
  } catch (error) {
    console.error("Approval error:", error);
    return createErrorResult("Failed to process");
  }
}
