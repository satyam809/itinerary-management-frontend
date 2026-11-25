"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { BUDGETS, DESTINATION_TYPES, optionLabel, TRAVEL_STYLES } from "@/features/itinerary/options"
import { apiFetch } from "@/services/api"
import { formatDate } from "@/utils/formatters"

function EditIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

function ViewIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function DeleteIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v5" />
      <path d="M14 11v5" />
    </svg>
  )
}

export default function ListItineraryPage() {
  const [itineraries, setItineraries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  async function handleDelete(itinerary) {
    if (!window.confirm(`Delete itinerary for ${itinerary.destination}? This cannot be undone.`)) {
      return
    }

    setDeletingId(itinerary.id)
    setError(null)
    try {
      await apiFetch(`/itineraries/${itinerary.id}`, { method: "DELETE" })
      setItineraries((current) => current.filter((item) => item.id !== itinerary.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete itinerary")
    } finally {
      setDeletingId(null)
    }
  }

  useEffect(() => {
    apiFetch("/itineraries")
      .then((data) => setItineraries(Array.isArray(data) ? data : []))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load itineraries"))
      .finally(() => setLoading(false))
  }, [])

  return (
    <main className="p-3 p-md-4">
      <h1 className="h3 mb-4">Itinerary List</h1>

      {loading ? <p className="text-muted mb-0">Loading...</p> : null}
      {error ? <div className="alert alert-danger">{error}</div> : null}

      {!loading && !error && itineraries.length === 0 ? (
        <p className="text-muted mb-0">No itineraries yet.</p>
      ) : null}

      {!loading && !error && itineraries.length > 0 ? (
        <div className="table-responsive">
          <table className="table table-striped table-hover align-middle mb-0">
            <thead>
              <tr>
                <th scope="col">Destination</th>
                <th scope="col">Days</th>
                <th scope="col">Destination Type</th>
                <th scope="col">Travel Style</th>
                <th scope="col">Budget</th>
                <th scope="col">Starting Location</th>
                <th scope="col">Created</th>
                <th scope="col" className="text-end">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {itineraries.map((itinerary) => (
                <tr key={itinerary.id}>
                  <td>{itinerary.destination}</td>
                  <td>
                    {itinerary.days} {itinerary.days === 1 ? "day" : "days"}
                  </td>
                  <td>{optionLabel(DESTINATION_TYPES, itinerary.destinationType)}</td>
                  <td>{optionLabel(TRAVEL_STYLES, itinerary.travelStyle)}</td>
                  <td>{optionLabel(BUDGETS, itinerary.budget)}</td>
                  <td className="text-truncate" style={{ maxWidth: 220 }} title={itinerary.startingLocation}>
                    {itinerary.startingLocation}
                  </td>
                  <td>{formatDate(itinerary.createdAt)}</td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-2">
                      <Link
                        href={`/itinerary/create?id=${itinerary.id}&mode=edit`}
                        className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center justify-content-center"
                        aria-label={`Edit ${itinerary.destination}`}
                        title="Edit"
                      >
                        <EditIcon />
                      </Link>
                      <Link
                        href={`/itinerary/create?id=${itinerary.id}`}
                        className="btn btn-outline-primary btn-sm d-inline-flex align-items-center justify-content-center"
                        aria-label={`View ${itinerary.destination}`}
                        title="View"
                      >
                        <ViewIcon />
                      </Link>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm d-inline-flex align-items-center justify-content-center"
                        aria-label={`Delete ${itinerary.destination}`}
                        title="Delete"
                        disabled={deletingId === itinerary.id}
                        onClick={() => handleDelete(itinerary)}
                      >
                        {deletingId === itinerary.id ? (
                          <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                        ) : (
                          <DeleteIcon />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </main>
  )
}
