"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Receipt,
  Package,
  Bell,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavTab {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const tabs: NavTab[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/dashboard/expenses", label: "Expenses", icon: Receipt },
  { href: "/dashboard/inventory", label: "Inventory", icon: Package },
  { href: "/dashboard/notifications", label: "Alerts", icon: Bell },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <>
      {/* Spacer so content isn't hidden behind nav */}
      <div className="h-20 lg:hidden" aria-hidden />

      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t bg-background/95 backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="relative flex h-16 items-stretch">
          {tabs.slice(0, 2).map((tab) => (
            <TabButton key={tab.href} tab={tab} pathname={pathname} />
          ))}

          {/* Floating Add button */}
          <div className="relative flex-1 flex items-end justify-center">
            <Link
              href="/dashboard/inventory/new"
              className="absolute -top-6 inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/30 transition-all duration-200 hover:scale-105 active:scale-95"
              aria-label="Add inventory item"
            >
              <Plus className="h-6 w-6" />
            </Link>
            <span className="pb-2 text-[10px] font-medium text-muted-foreground">Add Item</span>
          </div>

          {tabs.slice(2).map((tab) => (
            <TabButton key={tab.href} tab={tab} pathname={pathname} />
          ))}
        </div>
      </nav>
    </>
  );
}

function TabButton({ tab, pathname }: { tab: NavTab; pathname: string }) {
  const Icon = tab.icon;
  const isActive =
    pathname === tab.href || (tab.href !== "/dashboard" && pathname.startsWith(tab.href));

  return (
    <Link
      href={tab.href}
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors",
        isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
      )}
    >
      <div
        className={cn(
          "relative flex h-9 w-9 items-center justify-center rounded-xl transition-all",
          isActive && "bg-primary/10"
        )}
      >
        <Icon className="h-5 w-5" />
        {isActive && (
          <span className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-primary" />
        )}
      </div>
      <span>{tab.label}</span>
    </Link>
  );
}
