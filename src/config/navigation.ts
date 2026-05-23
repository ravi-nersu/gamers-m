import type { UserRole } from "@prisma/client";

export interface NavItem {
  title: string;
  href: string;
  icon: string;
  roles: UserRole[];
}

export const navigationItems: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: "LayoutDashboard", roles: ["ADMIN", "EARNING_MEMBER", "FAMILY_MEMBER"] },
  { title: "Expenses", href: "/dashboard/expenses", icon: "Receipt", roles: ["ADMIN", "EARNING_MEMBER", "FAMILY_MEMBER"] },
  { title: "Inventory", href: "/dashboard/inventory", icon: "Package", roles: ["ADMIN", "EARNING_MEMBER", "FAMILY_MEMBER"] },
  { title: "Income", href: "/dashboard/income", icon: "Wallet", roles: ["ADMIN", "EARNING_MEMBER"] },
  { title: "Approvals", href: "/dashboard/approvals", icon: "CheckCircle", roles: ["ADMIN", "EARNING_MEMBER", "FAMILY_MEMBER"] },
  { title: "Analytics", href: "/dashboard/analytics", icon: "BarChart3", roles: ["ADMIN", "EARNING_MEMBER"] },
  { title: "Reconciliation", href: "/dashboard/reconciliation", icon: "Scale", roles: ["ADMIN"] },
  { title: "Members", href: "/dashboard/members", icon: "Users", roles: ["ADMIN"] },
  { title: "Notifications", href: "/dashboard/notifications", icon: "Bell", roles: ["ADMIN", "EARNING_MEMBER", "FAMILY_MEMBER"] },
  { title: "Audit Logs", href: "/dashboard/audit-logs", icon: "ScrollText", roles: ["ADMIN"] },
  { title: "Settings", href: "/dashboard/settings", icon: "Settings", roles: ["ADMIN"] },
];

export function getNavItemsForRole(role: UserRole): NavItem[] {
  return navigationItems.filter((item) => item.roles.includes(role));
}
