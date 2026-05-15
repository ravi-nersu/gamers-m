import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getMembersAction } from "@/server/actions/member.actions";
import { MembersClient } from "./members-client";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Members" };

export default async function MembersPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/dashboard");
  const members = await getMembersAction();
  return <MembersClient members={members} />;
}
