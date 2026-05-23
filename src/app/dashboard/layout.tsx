import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/server/db/prisma";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { NotificationHydrator } from "@/components/dashboard/notification-hydrator";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  // Fetch unread notification count and hydrate client store
  const unreadCount = await prisma.notification.count({
    where: {
      userId: session.user.id,
      isRead: false,
    },
  });

  return (
    <div className="flex h-screen overflow-hidden">
      <NotificationHydrator unreadCount={unreadCount} />
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <div className="container mx-auto p-4 md:p-6 lg:p-8 max-w-7xl">
            {children}
          </div>
        </main>
        <MobileBottomNav />
      </div>
    </div>
  );
}
