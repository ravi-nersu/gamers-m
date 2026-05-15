export const APP_NAME = "FamilyFinance";
export const APP_DESCRIPTION = "Family Financial Governance System";

export const DEFAULT_CURRENCY = "INR";
export const DEFAULT_TIMEZONE = "Asia/Kolkata";

export const EXPENSE_CATEGORIES = [
  { name: "Groceries", slug: "groceries", icon: "ShoppingCart", color: "#22c55e" },
  { name: "Medical", slug: "medical", icon: "Heart", color: "#ef4444" },
  { name: "Fuel", slug: "fuel", icon: "Fuel", color: "#f97316" },
  { name: "Shopping", slug: "shopping", icon: "ShoppingBag", color: "#a855f7" },
  { name: "Land/Legal", slug: "land-legal", icon: "Landmark", color: "#6366f1" },
  { name: "Investments", slug: "investments", icon: "TrendingUp", color: "#14b8a6" },
  { name: "Education", slug: "education", icon: "GraduationCap", color: "#3b82f6" },
  { name: "Emergency", slug: "emergency", icon: "AlertTriangle", color: "#dc2626" },
  { name: "Miscellaneous", slug: "miscellaneous", icon: "MoreHorizontal", color: "#78716c" },
  { name: "Utilities", slug: "utilities", icon: "Zap", color: "#eab308" },
  { name: "Transport", slug: "transport", icon: "Car", color: "#06b6d4" },
  { name: "Food & Dining", slug: "food-dining", icon: "UtensilsCrossed", color: "#f43f5e" },
] as const;

export const ROLES = {
  ADMIN: "ADMIN",
  EARNING_MEMBER: "EARNING_MEMBER",
  FAMILY_MEMBER: "FAMILY_MEMBER",
} as const;

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  EARNING_MEMBER: "Earning Member",
  FAMILY_MEMBER: "Family Member",
};

export const APPROVAL_THRESHOLD_DEFAULT = 1000;
export const MAJOR_PURCHASE_THRESHOLD_DEFAULT = 6000;

export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
} as const;

export const FILE_UPLOAD = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ACCEPTED_TYPES: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
  ],
} as const;
