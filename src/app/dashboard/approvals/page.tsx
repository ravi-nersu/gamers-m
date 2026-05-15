import { auth } from "@/lib/auth";
import { getApprovalsAction } from "@/server/actions/approval.actions";
import { ApprovalsClient } from "./approvals-client";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Approvals" };

export default async function ApprovalsPage() {
  const session = await auth();
  const isAdmin = session?.user?.role === "ADMIN";
  const approvals = await getApprovalsAction();
  return <ApprovalsClient approvals={approvals} isAdmin={isAdmin} />;
}
