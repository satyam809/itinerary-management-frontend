import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { listUsers, updateUserStatus } from "@/features/users/services/users"
import { queryKeys } from "@/lib/queryKeys"

export function useUsers(params, options = {}) {
  return useQuery({
    queryKey: queryKeys.users.list(params),
    queryFn: () => listUsers(params),
    ...options,
  })
}

export function useUpdateUserStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, isActive }) => updateUserStatus(id, isActive),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
  })
}
