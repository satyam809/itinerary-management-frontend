"use client"

import { useSearchParams } from "next/navigation"
import { Suspense } from "react"
import ItineraryForm from "@/features/itinerary/components/ItineraryForm"
import { useItinerary } from "@/features/itinerary/hooks/useItineraries"

function CreateItinerary() {
  const params = useSearchParams()
  const rawId = params.get("id")
  const id = rawId ? Number(rawId) : NaN
  const requestedView = Number.isInteger(id) && id > 0
  const mode = params.get("mode") === "edit" ? "edit" : requestedView ? "view" : "create"
  const itineraryQuery = useItinerary(id, { enabled: requestedView })
  const data = itineraryQuery.data
  const canEdit = data?.accessRole === "owner" || data?.accessRole === "edit"
  const view = data ? {
    destination: data.destination,
    days: data.days,
    destinationType: data.destinationType,
    travelStyle: data.travelStyle,
    budget: data.budget,
    startingLocation: data.startingLocation,
    content: data.content,
  } : null
  const loading = requestedView && itineraryQuery.isLoading
  const missing = requestedView && itineraryQuery.isError

  const editMode = mode === "edit" && canEdit

  return (
    <main className="p-3 p-md-4">
      {loading ? <p className="text-muted">Loading...</p> : null}
      {missing ? (
        <div className="alert alert-warning" role="alert">
          {itineraryQuery.error instanceof Error && itineraryQuery.error.message !== "Request failed"
            ? itineraryQuery.error.message
            : "Itinerary not found."}
        </div>
      ) : null}
      {!loading && !missing ? (
        <ItineraryForm
          view={view && !editMode ? view : null}
          itinerary={editMode ? view : null}
          itineraryId={editMode ? id : null}
        />
      ) : null}
    </main>
  )
}

export default function CreateItineraryPage() {
  return (
    <Suspense fallback={<main className="p-4">Loading...</main>}>
      <CreateItinerary />
    </Suspense>
  )
}
