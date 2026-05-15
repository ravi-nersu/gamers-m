"use server";

import { prisma } from "@/server/db/prisma";
import { auth } from "@/lib/auth";
import { createIncomeSchema, type IncomeFilterInput } from "@/lib/validations/income.schema";
import type { ActionResult } from "@/lib/errors";
import { createSuccessResult, createErrorResult } from "@/lib/errors";
import { Prisma } from "@prisma/client";

async function getSessionOrThrow() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  return session.user;
}

export async function createIncomeAction(
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await getSessionOrThrow();

    if (user.role === "FAMILY_MEMBER") {
      return createErrorResult("Family members cannot add income");
    }

    const raw = {
      amount: Number(formData.get("amount")),
      source: formData.get("source") as string,
      description: (formData.get("description") as string) || undefined,
      date: formData.get("date") as string,
      isRecurring: formData.get("isRecurring") === "true",
    };

    const parsed = createIncomeSchema.safeParse(raw);
    if (!parsed.success) {
      return createErrorResult(parsed.error.issues[0]?.message ?? "Validation failed");
    }

    const income = await prisma.$transaction(async (tx) => {
      const inc = await tx.income.create({
        data: {
          amount: new Prisma.Decimal(parsed.data.amount),
          source: parsed.data.source,
          description: parsed.data.description,
          date: new Date(parsed.data.date),
          isRecurring: parsed.data.isRecurring,
          userId: user.id,
        },
      });

      await tx.auditLog.create({
        data: {
          action: "INCOME_CREATED",
          entityType: "Income",
          entityId: inc.id,
          newData: { amount: parsed.data.amount, source: parsed.data.source },
          userId: user.id,
        },
      });

      return inc;
    });

    return createSuccessResult({ id: income.id });
  } catch (error) {
    console.error("Create income error:", error);
    return createErrorResult("Failed to create income");
  }
}

export async function getIncomesAction(filters: IncomeFilterInput) {
  try {
    const user = await getSessionOrThrow();

    const where: Prisma.IncomeWhereInput = {
      user: { familyId: user.familyId },
    };

    if (user.role !== "ADMIN") {
      where.userId = user.id;
    } else if (filters.userId) {
      where.userId = filters.userId;
    }

    if (filters.search) {
      where.source = { contains: filters.search, mode: "insensitive" };
    }
    if (filters.startDate || filters.endDate) {
      where.date = {};
      if (filters.startDate) where.date.gte = filters.startDate;
      if (filters.endDate) where.date.lte = filters.endDate;
    }

    const [incomes, total] = await Promise.all([
      prisma.income.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
        },
        orderBy: { [filters.sortBy]: filters.sortOrder },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      prisma.income.count({ where }),
    ]);

    return {
      data: incomes.map((i) => ({ ...i, amount: i.amount.toString() })),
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
    console.error("Get incomes error:", error);
    return { data: [], pagination: { page: 1, pageSize: 10, total: 0, totalPages: 0, hasNext: false, hasPrev: false } };
  }
}
