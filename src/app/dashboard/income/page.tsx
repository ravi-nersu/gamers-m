import { auth } from "@/lib/auth";
import { getIncomesAction } from "@/server/actions/income.actions";
import { IncomeClient } from "./income-client";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Income" };

export default async function IncomePage() {
  const session = await auth();
  const isAdmin = session?.user?.role === "ADMIN";
  const result = await getIncomesAction({ page: 1, pageSize: 50, sortBy: "date", sortOrder: "desc" });
  return <IncomeClient initialData={result.data} isAdmin={isAdmin} />;
}
