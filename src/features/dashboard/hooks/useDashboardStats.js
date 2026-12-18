import { useQuery } from "@tanstack/react-query"
import { getDashboardStats } from "@/features/dashboard/services/dashboard"
import { queryKeys } from "@/lib/queryKeys"

export function useDashboardStats(options = {}) {
  return useQuery({
    queryKey: queryKeys.dashboard.stats,
    queryFn: getDashboardStats,
    staleTime: 30_000,
    ...options,
  })
}
