"use server";

import { prisma } from "@/server/db/prisma";
import { auth } from "@/lib/auth";
import { createExpenseSchema, type ExpenseFilterInput } from "@/lib/validations/expense.schema";
import { majorPurchaseJustificationSchema } from "@/lib/validations/expense.schema";
import type { ActionResult } from "@/lib/errors";
import { createSuccessResult, createErrorResult } from "@/lib/errors";
import { Prisma } from "@prisma/client";

async function getSessionOrThrow() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  return session.user;
}

export async function createExpenseAction(
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await getSessionOrThrow();

    const raw = {
      amount: Number(formData.get("amount")),
      description: formData.get("description") as string,
      notes: (formData.get("notes") as string) || undefined,
      date: formData.get("date") as string,
      categoryId: formData.get("categoryId") as string,
      isFamilyExpense: formData.get("isFamilyExpense") === "true",
      isRecurring: formData.get("isRecurring") === "true",
    };

    const parsed = createExpenseSchema.safeParse(raw);
    if (!parsed.success) {
      return createErrorResult(parsed.error.issues[0]?.message ?? "Validation failed");
    }

    const { amount, description, notes, date, categoryId, isFamilyExpense, isRecurring } = parsed.data;

    // Get family settings for thresholds
    const settings = await prisma.familySettings.findUnique({
      where: { familyId: user.familyId },
    });

    const approvalThreshold = settings ? Number(settings.approvalThreshold) : 1000;
    const majorThreshold = settings ? Number(settings.majorPurchaseThreshold) : 6000;
    const needsApproval = amount >= approvalThreshold || isFamilyExpense;
    const isMajorPurchase = amount >= majorThreshold;

    // If major purchase, require justification
    if (isMajorPurchase) {
      const justificationRaw = {
        whyNeeded: formData.get("whyNeeded") as string,
        advantages: formData.get("advantages") as string,
        disadvantages: formData.get("disadvantages") as string,
        alternativesConsidered: formData.get("alternativesConsidered") as string,
      };

      const justParsed = majorPurchaseJustificationSchema.safeParse(justificationRaw);
      if (!justParsed.success) {
        return createErrorResult(justParsed.error.issues[0]?.message ?? "Justification required for major purchases");
      }
    }

    const expense = await prisma.$transaction(async (tx) => {
      const exp = await tx.expense.create({
        data: {
          amount: new Prisma.Decimal(amount),
          description,
          notes,
          date: new Date(date),
          categoryId,
          isFamilyExpense,
          isRecurring,
          userId: user.id,
          status: needsApproval && user.role !== "ADMIN" ? "PENDING_APPROVAL" : "APPROVED",
        },
      });

      // Create approval request if needed
      if (needsApproval && user.role !== "ADMIN") {
        await tx.expenseApproval.create({
          data: {
            expenseId: exp.id,
            requesterId: user.id,
            reason: `Expense of ₹${amount} requires approval`,
          },
        });
      }

      // Create major purchase justification
      if (isMajorPurchase) {
        await tx.majorPurchaseJustification.create({
          data: {
            expenseId: exp.id,
            whyNeeded: formData.get("whyNeeded") as string,
            advantages: formData.get("advantages") as string,
            disadvantages: formData.get("disadvantages") as string,
            alternativesConsidered: formData.get("alternativesConsidered") as string,
          },
        });

        // Notify all family members about major purchase
        const familyMembers = await tx.user.findMany({
          where: { familyId: user.familyId, id: { not: user.id } },
          select: { id: true },
        });

        await tx.notification.createMany({
          data: familyMembers.map((m) => ({
            userId: m.id,
            type: "MAJOR_PURCHASE" as const,
            title: "Major Purchase Request",
            message: `${user.name} is requesting ₹${amount} for: ${description}`,
            data: { expenseId: exp.id, amount },
          })),
        });
      } else if (needsApproval && user.role !== "ADMIN") {
        // Notify admin about pending approval
        const admins = await tx.user.findMany({
          where: { familyId: user.familyId, role: "ADMIN" },
          select: { id: true },
        });

        await tx.notification.createMany({
          data: admins.map((a) => ({
            userId: a.id,
            type: "APPROVAL_REQUIRED" as const,
            title: "Approval Required",
            message: `${user.name} submitted ₹${amount} for "${description}"`,
            data: { expenseId: exp.id, amount },
          })),
        });
      }

      // Audit log
      await tx.auditLog.create({
        data: {
          action: "EXPENSE_CREATED",
          entityType: "Expense",
          entityId: exp.id,
          newData: { amount, description, categoryId },
          userId: user.id,
        },
      });

      return exp;
    });

    return createSuccessResult({ id: expense.id });
  } catch (error) {
    console.error("Create expense error:", error);
    return createErrorResult("Failed to create expense");
  }
}

export async function getExpensesAction(filters: ExpenseFilterInput) {
  try {
    const user = await getSessionOrThrow();

    const where: Prisma.ExpenseWhereInput = {
      user: { familyId: user.familyId },
    };

    // Non-admin users can only see their own expenses
    if (user.role !== "ADMIN") {
      where.userId = user.id;
    } else if (filters.userId) {
      where.userId = filters.userId;
    }

    if (filters.categoryId) where.categoryId = filters.categoryId;
    if (filters.status) where.status = filters.status;
    if (filters.search) {
      where.description = { contains: filters.search, mode: "insensitive" };
    }
    if (filters.startDate || filters.endDate) {
      where.date = {};
      if (filters.startDate) where.date.gte = filters.startDate;
      if (filters.endDate) where.date.lte = filters.endDate;
    }

    const [expenses, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
          category: { select: { id: true, name: true, slug: true, icon: true, color: true } },
          approval: {
            select: {
              id: true, status: true, reason: true, rejectionNotes: true,
              decidedAt: true, decider: { select: { name: true } },
            },
          },
          attachments: { select: { id: true, fileName: true, fileUrl: true, fileType: true } },
          justification: {
            select: { whyNeeded: true, advantages: true, disadvantages: true, alternativesConsidered: true },
          },
        },
        orderBy: { [filters.sortBy]: filters.sortOrder },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      prisma.expense.count({ where }),
    ]);

    return {
      data: expenses.map((e) => ({
        ...e,
        amount: e.amount.toString(),
      })),
      pagination: {
        page: filters.page,
        pageSize: filters.pageSize,
        total,
        totalPages: Math.ceil(total / filters.pageSize),
        hasNext: filters.page * filters.pageSize < total,
        hasPrev: filters.page > 1,
      },
    };
  } catch (error) {
    console.error("Get expenses error:", error);
    return { data: [], pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false } };
  }
}

export async function deleteExpenseAction(id: string): Promise<ActionResult<void>> {
  try {
    const user = await getSessionOrThrow();

    const expense = await prisma.expense.findUnique({
      where: { id },
      select: { userId: true, user: { select: { familyId: true } } },
    });

    if (!expense) return createErrorResult("Expense not found");
    if (expense.user.familyId !== user.familyId) return createErrorResult("Unauthorized");
    if (expense.userId !== user.id && user.role !== "ADMIN") return createErrorResult("Unauthorized");

    await prisma.$transaction(async (tx) => {
      await tx.expense.delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          action: "EXPENSE_DELETED",
          entityType: "Expense",
          entityId: id,
          userId: user.id,
        },
      });
    });

    return createSuccessResult(undefined);
  } catch (error) {
    console.error("Delete expense error:", error);
    return createErrorResult("Failed to delete expense");
  }
}
