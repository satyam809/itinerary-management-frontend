import { useQuery } from "@tanstack/react-query"
import { searchPlaces, searchPhotos } from "@/features/itinerary/services/itineraries"
import { queryKeys } from "@/lib/queryKeys"

export function usePlaceSearch(query, enabled = true) {
  return useQuery({
    queryKey: queryKeys.places.search(query),
    queryFn: () => searchPlaces(query),
    enabled: enabled && query.trim().length > 0,
    staleTime: 5 * 60_000,
    retry: false,
  })
}

export function useItineraryPhotos(destination, blocks, enabled = true) {
  const blockTitles = blocks.map((block) => block.title)

  return useQuery({
    queryKey: queryKeys.photos.search(destination ?? "", blockTitles),
    queryFn: () =>
      Promise.all(
        blocks.map(async (block) => {
          const query = `${destination ? `${destination} ` : ""}${block.title}`
          try {
            const photo = await searchPhotos(query)
            return photo?.url ?? null
          } catch {
            return null
          }
        }),
      ),
    enabled: enabled && blocks.length > 0,
    staleTime: 30 * 60_000,
    retry: false,
  })
}
