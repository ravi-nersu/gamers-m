"use server";

import { prisma } from "@/server/db/prisma";
import { auth } from "@/lib/auth";
import type { DashboardStats, CategoryBreakdown, MonthlyTrend, MemberSpending } from "@/types";

async function getSessionOrThrow() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  return session.user;
}

export async function getDashboardStatsAction(): Promise<DashboardStats> {
  const user = await getSessionOrThrow();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0);

  const familyFilter = user.role === "ADMIN"
    ? { user: { familyId: user.familyId } }
    : { userId: user.id };

  const [
    totalIncomeAgg, totalExpenseAgg, monthlyExpenseAgg,
    prevMonthIncomeAgg, prevMonthExpenseAgg,
    pendingApprovals, memberCount,
  ] = await Promise.all([
    prisma.income.aggregate({ where: { ...familyFilter, date: { gte: startOfMonth } }, _sum: { amount: true } }),
    prisma.expense.aggregate({ where: { ...familyFilter, status: "APPROVED", date: { gte: startOfMonth } }, _sum: { amount: true } }),
    prisma.expense.aggregate({ where: { ...familyFilter, status: "APPROVED", date: { gte: startOfMonth } }, _sum: { amount: true } }),
    prisma.income.aggregate({ where: { ...familyFilter, date: { gte: startOfPrevMonth, lte: endOfPrevMonth } }, _sum: { amount: true } }),
    prisma.expense.aggregate({ where: { ...familyFilter, status: "APPROVED", date: { gte: startOfPrevMonth, lte: endOfPrevMonth } }, _sum: { amount: true } }),
    prisma.expenseApproval.count({ where: { requester: { familyId: user.familyId }, status: "PENDING" } }),
    prisma.user.count({ where: { familyId: user.familyId, status: "ACTIVE" } }),
  ]);

  const totalIncome = Number(totalIncomeAgg._sum.amount ?? 0);
  const totalExpenses = Number(totalExpenseAgg._sum.amount ?? 0);
  const monthlySpend = Number(monthlyExpenseAgg._sum.amount ?? 0);
  const totalSavings = totalIncome - totalExpenses;
  const savingsRatio = totalIncome > 0 ? (totalSavings / totalIncome) * 100 : 0;
  const prevIncome = Number(prevMonthIncomeAgg._sum.amount ?? 0);
  const prevExpense = Number(prevMonthExpenseAgg._sum.amount ?? 0);

  const healthScore = Math.min(100, Math.max(0,
    (savingsRatio > 20 ? 40 : savingsRatio * 2) +
    (totalExpenses < totalIncome ? 30 : 10) +
    (pendingApprovals === 0 ? 15 : 5) +
    15
  ));

  return {
    totalIncome, totalExpenses, totalSavings, savingsRatio: Math.round(savingsRatio),
    monthlySpend, pendingApprovals, memberCount, healthScore: Math.round(healthScore),
    monthlyComparison: {
      incomeChange: prevIncome > 0 ? Math.round(((totalIncome - prevIncome) / prevIncome) * 100) : 0,
      expenseChange: prevExpense > 0 ? Math.round(((totalExpenses - prevExpense) / prevExpense) * 100) : 0,
      savingsChange: 0,
    },
  };
}

export async function getCategoryBreakdownAction(): Promise<CategoryBreakdown[]> {
  const user = await getSessionOrThrow();
  const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  const expenses = await prisma.expense.groupBy({
    by: ["categoryId"],
    where: {
      user: { familyId: user.familyId },
      status: "APPROVED",
      date: { gte: startOfMonth },
    },
    _sum: { amount: true },
    _count: true,
  });

  const categories = await prisma.expenseCategory.findMany();
  const total = expenses.reduce((sum, e) => sum + Number(e._sum.amount ?? 0), 0);

  return expenses.map((e) => {
    const cat = categories.find((c) => c.id === e.categoryId);
    const amount = Number(e._sum.amount ?? 0);
    return {
      categoryId: e.categoryId,
      categoryName: cat?.name ?? "Unknown",
      categoryColor: cat?.color ?? "#6b7280",
      total: amount,
      count: e._count,
      percentage: total > 0 ? Math.round((amount / total) * 100) : 0,
    };
  }).sort((a, b) => b.total - a.total);
}

export async function getMonthlyTrendsAction(): Promise<MonthlyTrend[]> {
  const user = await getSessionOrThrow();
  const trends: MonthlyTrend[] = [];
  const now = new Date();

  for (let i = 5; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
    const monthName = start.toLocaleDateString("en-IN", { month: "short" });

    const [incAgg, expAgg] = await Promise.all([
      prisma.income.aggregate({ where: { user: { familyId: user.familyId }, date: { gte: start, lte: end } }, _sum: { amount: true } }),
      prisma.expense.aggregate({ where: { user: { familyId: user.familyId }, status: "APPROVED", date: { gte: start, lte: end } }, _sum: { amount: true } }),
    ]);

    const income = Number(incAgg._sum.amount ?? 0);
    const expenses = Number(expAgg._sum.amount ?? 0);
    trends.push({ month: monthName, year: start.getFullYear(), income, expenses, savings: income - expenses });
  }

  return trends;
}

export async function getMemberSpendingAction(): Promise<MemberSpending[]> {
  const user = await getSessionOrThrow();
  if (user.role !== "ADMIN") return [];

  const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  const members = await prisma.user.findMany({
    where: { familyId: user.familyId, status: "ACTIVE" },
    select: {
      id: true, name: true, avatarUrl: true,
      expenses: {
        where: { status: "APPROVED", date: { gte: startOfMonth } },
        select: { amount: true, category: { select: { name: true } } },
      },
    },
  });

  return members.map((m) => {
    const totalSpent = m.expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const categoryCounts: Record<string, number> = {};
    m.expenses.forEach((e) => {
      categoryCounts[e.category.name] = (categoryCounts[e.category.name] || 0) + Number(e.amount);
    });
    const topCategory = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "None";

    return {
      userId: m.id, userName: m.name, avatarUrl: m.avatarUrl,
      totalSpent, expenseCount: m.expenses.length, topCategory,
    };
  });
}
