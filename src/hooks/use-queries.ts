"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

// Generic hook for polling notifications count
export function useNotificationCount(initialCount: number) {
  return useQuery({
    queryKey: ["notification-count"],
    queryFn: async () => {
      const res = await fetch("/api/notifications/count");
      if (!res.ok) return initialCount;
      const data = await res.json();
      return data.count as number;
    },
    initialData: initialCount,
    refetchInterval: 30000, // Poll every 30s
    staleTime: 15000,
  });
}

// Hook for invalidating and refreshing queries
export function useRefreshData() {
  const queryClient = useQueryClient();

  const refreshAll = useCallback(() => {
    queryClient.invalidateQueries();
  }, [queryClient]);

  const refreshKey = useCallback(
    (key: string) => {
      queryClient.invalidateQueries({ queryKey: [key] });
    },
    [queryClient]
  );

  return { refreshAll, refreshKey };
}

// Hook for expense list with TanStack Query
export function useExpenses(filters: {
  page: number;
  pageSize: number;
  search?: string;
  categoryId?: string;
  status?: string;
}) {
  return useQuery({
    queryKey: ["expenses", filters],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(filters.page),
        pageSize: String(filters.pageSize),
      });
      if (filters.search) params.set("search", filters.search);
      if (filters.categoryId) params.set("categoryId", filters.categoryId);
      if (filters.status) params.set("status", filters.status);

      const res = await fetch(`/api/expenses?${params}`);
      if (!res.ok) throw new Error("Failed to fetch expenses");
      return res.json();
    },
    staleTime: 10000,
  });
}

// Hook for dashboard stats
export function useDashboardStats() {
  return useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard/stats");
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
    staleTime: 30000,
  });
}
