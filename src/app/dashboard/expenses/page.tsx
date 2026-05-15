import { auth } from "@/lib/auth";
import { getExpensesAction } from "@/server/actions/expense.actions";
import { prisma } from "@/server/db/prisma";
import { ExpensesClient } from "./expenses-client";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Expenses" };

export default async function ExpensesPage() {
  const session = await auth();
  const isAdmin = session?.user?.role === "ADMIN";

  const [expenses, categories] = await Promise.all([
    getExpensesAction({ page: 1, pageSize: 25, sortBy: "date", sortOrder: "desc" }),
    prisma.expenseCategory.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true, color: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  return <ExpensesClient initialData={expenses} categories={categories} isAdmin={isAdmin} />;
}
