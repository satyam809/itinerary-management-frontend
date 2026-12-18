import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  createItineraryShare,
  deleteItinerary,
  deleteItineraryShare,
  generateItinerary,
  getItinerary,
  listItineraries,
  listItineraryShares,
  updateItinerary,
  updateItineraryShare,
} from "@/features/itinerary/services/itineraries"
import { queryKeys } from "@/lib/queryKeys"

function invalidateDashboardStats(queryClient) {
  return queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats })
}

export function useItineraries(params) {
  return useQuery({
    queryKey: queryKeys.itineraries.list(params),
    queryFn: () => listItineraries(params),
  })
}

export function useItinerary(id, options = {}) {
  return useQuery({
    queryKey: queryKeys.itineraries.detail(id),
    queryFn: () => getItinerary(id),
    enabled: Number.isInteger(id) && id > 0,
    ...options,
  })
}

export function useItineraryShares(id, options = {}) {
  return useQuery({
    queryKey: queryKeys.itineraries.shares(id),
    queryFn: () => listItineraryShares(id),
    enabled: Boolean(id),
    staleTime: 60_000,
    ...options,
  })
}

export function useDeleteItinerary() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteItinerary,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.itineraries.detail(id) })
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.itineraries.lists() }),
        invalidateDashboardStats(queryClient),
      ])
    },
  })
}

export function useSaveItinerary() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateItinerary,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.itineraries.detail(variables.id) })
      return queryClient.invalidateQueries({ queryKey: queryKeys.itineraries.lists() })
    },
  })
}

export function useGenerateItinerary() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: generateItinerary,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.itineraries.lists() }),
        invalidateDashboardStats(queryClient),
      ]),
  })
}

function useShareMutation(mutationFn) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (_data, variables) => {
      return Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.itineraries.shares(variables.itineraryId),
        }),
        invalidateDashboardStats(queryClient),
      ])
    },
  })
}

export function useCreateItineraryShare() {
  return useShareMutation(createItineraryShare)
}

export function useUpdateItineraryShare() {
  return useShareMutation(updateItineraryShare)
}

export function useDeleteItineraryShare() {
  return useShareMutation(deleteItineraryShare)
}
