import type { UserRole, UserStatus, ExpenseStatus, ApprovalStatus, NotificationType, ReconciliationStatus } from "@prisma/client";

export type { UserRole, UserStatus, ExpenseStatus, ApprovalStatus, NotificationType, ReconciliationStatus };

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface DashboardStats {
  totalIncome: number;
  totalExpenses: number;
  totalSavings: number;
  savingsRatio: number;
  monthlySpend: number;
  pendingApprovals: number;
  memberCount: number;
  healthScore: number;
  monthlyComparison: {
    incomeChange: number;
    expenseChange: number;
    savingsChange: number;
  };
}

export interface MemberSpending {
  userId: string;
  userName: string;
  avatarUrl: string | null;
  totalSpent: number;
  expenseCount: number;
  topCategory: string;
}

export interface CategoryBreakdown {
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  total: number;
  count: number;
  percentage: number;
}

export interface MonthlyTrend {
  month: string;
  year: number;
  income: number;
  expenses: number;
  savings: number;
}

export interface ExpenseWithRelations {
  id: string;
  amount: string;
  description: string;
  notes: string | null;
  date: Date;
  status: ExpenseStatus;
  isFamilyExpense: boolean;
  isRecurring: boolean;
  createdAt: Date;
  user: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
  category: {
    id: string;
    name: string;
    slug: string;
    icon: string | null;
    color: string | null;
  };
  approval: {
    id: string;
    status: ApprovalStatus;
    reason: string | null;
    rejectionNotes: string | null;
    decidedAt: Date | null;
    decider: {
      name: string;
    } | null;
  } | null;
  attachments: {
    id: string;
    fileName: string;
    fileUrl: string;
    fileType: string;
  }[];
  justification: {
    whyNeeded: string;
    advantages: string;
    disadvantages: string;
    alternativesConsidered: string;
  } | null;
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: Date;
}

export interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  oldData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: Date;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export interface NavigationItem {
  title: string;
  href: string;
  icon: string;
  roles: UserRole[];
  badge?: number;
}
