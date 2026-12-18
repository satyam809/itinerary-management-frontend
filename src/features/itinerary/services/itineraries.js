import { apiFetch } from "@/services/api"

export async function listItineraries({ page, limit, sortBy, sortDirection }) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
    sortDirection,
  })
  return apiFetch(`/itineraries?${query.toString()}`)
}

export function getItinerary(id) {
  return apiFetch(`/itineraries/${encodeURIComponent(id)}`)
}

export function listItineraryShares(id) {
  return apiFetch(`/itineraries/${encodeURIComponent(id)}/shares`)
}

export function createItineraryShare({ itineraryId, email, role }) {
  return apiFetch(`/itineraries/${encodeURIComponent(itineraryId)}/shares`, {
    method: "POST",
    body: JSON.stringify({ email, role }),
  })
}

export function updateItineraryShare({ itineraryId, userId, role }) {
  return apiFetch(
    `/itineraries/${encodeURIComponent(itineraryId)}/shares/${encodeURIComponent(userId)}`,
    { method: "PUT", body: JSON.stringify({ role }) },
  )
}

export function deleteItineraryShare({ itineraryId, userId }) {
  return apiFetch(
    `/itineraries/${encodeURIComponent(itineraryId)}/shares/${encodeURIComponent(userId)}`,
    { method: "DELETE" },
  )
}

export function deleteItinerary(id) {
  return apiFetch(`/itineraries/${encodeURIComponent(id)}`, { method: "DELETE" })
}

export function updateItinerary({ id, ...values }) {
  return apiFetch(`/itineraries/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(values),
  })
}

export function generateItinerary(values) {
  return apiFetch("/itineraries/generate", {
    method: "POST",
    body: JSON.stringify(values),
  })
}

export function searchPlaces(query) {
  return apiFetch(`/places/search?q=${encodeURIComponent(query)}`)
}

export function searchPhotos(query) {
  return apiFetch(`/photos/search?query=${encodeURIComponent(query)}`)
}
