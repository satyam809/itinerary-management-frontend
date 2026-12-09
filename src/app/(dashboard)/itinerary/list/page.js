"use client"

import Link from "next/link"
import { Fragment, useEffect, useState } from "react"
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

function ShareIcon() {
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
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" />
    </svg>
  )
}

export default function ListItineraryPage() {
  const [itineraries, setItineraries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [sharingId, setSharingId] = useState(null)
  const [sharesByItinerary, setSharesByItinerary] = useState({})
  const [sharesLoading, setSharesLoading] = useState(false)
  const [shareAction, setShareAction] = useState(null)
  const [shareEmail, setShareEmail] = useState("")
  const [shareRole, setShareRole] = useState("view")
  const [shareError, setShareError] = useState(null)
  const [shareMessage, setShareMessage] = useState(null)

  async function toggleSharing(itineraryId) {
    if (sharingId === itineraryId) {
      setSharingId(null)
      return
    }

    setSharingId(itineraryId)
    setShareError(null)
    setShareMessage(null)
    setSharesLoading(true)
    try {
      const shares = await apiFetch(`/itineraries/${itineraryId}/shares`)
      setSharesByItinerary((current) => ({ ...current, [itineraryId]: shares }))
    } catch (err) {
      setShareError(err instanceof Error ? err.message : "Could not load collaborators")
    } finally {
      setSharesLoading(false)
    }
  }

  async function handleShareSubmit(event, itineraryId) {
    event.preventDefault()
    setShareAction("adding")
    setShareError(null)
    setShareMessage(null)
    try {
      const share = await apiFetch(`/itineraries/${itineraryId}/shares`, {
        method: "POST",
        body: JSON.stringify({ email: shareEmail, role: shareRole }),
      })
      setSharesByItinerary((current) => {
        const existing = current[itineraryId] ?? []
        return {
          ...current,
          [itineraryId]: [...existing.filter((item) => item.userId !== share.userId), share],
        }
      })
      setShareEmail("")
      setShareMessage("Access granted.")
    } catch (err) {
      setShareError(err instanceof Error ? err.message : "Could not share itinerary")
    } finally {
      setShareAction(null)
    }
  }

  async function handleRoleChange(itineraryId, share, role) {
    setShareAction(share.userId)
    setShareError(null)
    setShareMessage(null)
    try {
      const updated = await apiFetch(
        `/itineraries/${itineraryId}/shares/${encodeURIComponent(share.userId)}`,
        { method: "PUT", body: JSON.stringify({ role }) },
      )
      setSharesByItinerary((current) => ({
        ...current,
        [itineraryId]: (current[itineraryId] ?? []).map((item) =>
          item.userId === updated.userId ? updated : item,
        ),
      }))
      setShareMessage("Permission updated.")
    } catch (err) {
      setShareError(err instanceof Error ? err.message : "Could not update permission")
    } finally {
      setShareAction(null)
    }
  }

  async function handleRevoke(itineraryId, share) {
    if (!window.confirm(`Revoke access for ${share.email}?`)) return
    setShareAction(share.userId)
    setShareError(null)
    setShareMessage(null)
    try {
      await apiFetch(
        `/itineraries/${itineraryId}/shares/${encodeURIComponent(share.userId)}`,
        { method: "DELETE" },
      )
      setSharesByItinerary((current) => ({
        ...current,
        [itineraryId]: (current[itineraryId] ?? []).filter((item) => item.userId !== share.userId),
      }))
      setShareMessage("Access revoked.")
    } catch (err) {
      setShareError(err instanceof Error ? err.message : "Could not revoke access")
    } finally {
      setShareAction(null)
    }
  }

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
                <th scope="col">#</th>
                <th scope="col">Destination</th>
                <th scope="col">Days</th>
                <th scope="col">Destination Type</th>
                <th scope="col">Travel Style</th>
                <th scope="col">Budget</th>
                <th scope="col">Starting Location</th>
                <th scope="col">Created</th>
                <th scope="col">Created By</th>
                <th scope="col" className="text-end">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {itineraries.map((itinerary, index) => (
                <Fragment key={itinerary.id}>
                <tr>
                  <td>{index + 1}</td>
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
                  <td>
                    <span>{itinerary.createdBy?.name || itinerary.createdBy?.email || "Unknown user"}</span>
                    {itinerary.createdBy?.name && itinerary.createdBy?.email ? (
                      <small className="d-block text-muted">{itinerary.createdBy.email}</small>
                    ) : null}
                  </td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-2">
                      {itinerary.accessRole === "owner" || itinerary.accessRole === "edit" ? (
                        <Link
                          href={`/itinerary/create?id=${itinerary.id}&mode=edit`}
                          className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center justify-content-center"
                          aria-label={`Edit ${itinerary.destination}`}
                          title="Edit"
                        >
                          <EditIcon />
                        </Link>
                      ) : null}
                      <Link
                        href={`/itinerary/create?id=${itinerary.id}`}
                        className="btn btn-outline-primary btn-sm d-inline-flex align-items-center justify-content-center"
                        aria-label={`View ${itinerary.destination}`}
                        title="View"
                      >
                        <ViewIcon />
                      </Link>
                      {itinerary.accessRole === "owner" ? (
                        <>
                          <button
                            type="button"
                            className={`btn btn-sm d-inline-flex align-items-center justify-content-center ${sharingId === itinerary.id ? "btn-primary" : "btn-outline-secondary"}`}
                            aria-label={`Share ${itinerary.destination}`}
                            title="Share"
                            onClick={() => toggleSharing(itinerary.id)}
                          >
                            <ShareIcon />
                          </button>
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
                        </>
                      ) : (
                        <span className="badge text-bg-light align-self-center">
                          {itinerary.accessRole === "edit" ? "Shared · Can edit" : "View only"}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
                {sharingId === itinerary.id ? (
                  <tr>
                    <td colSpan={10}>
                      <section className="p-3 border rounded" aria-label={`Sharing settings for ${itinerary.destination}`}>
                        <h2 className="h6">Share “{itinerary.destination}”</h2>
                        <p className="text-muted small mb-3">Recipients must already have an account. Share by their account email.</p>
                        <form className="row g-2 align-items-end mb-3" onSubmit={(event) => handleShareSubmit(event, itinerary.id)}>
                          <div className="col-12 col-md-6">
                            <label className="form-label" htmlFor={`share-email-${itinerary.id}`}>Email address</label>
                            <input
                              id={`share-email-${itinerary.id}`}
                              type="email"
                              className="form-control"
                              value={shareEmail}
                              onChange={(event) => setShareEmail(event.target.value)}
                              required
                              maxLength={255}
                            />
                          </div>
                          <div className="col-8 col-md-3">
                            <label className="form-label" htmlFor={`share-role-${itinerary.id}`}>Permission</label>
                            <select
                              id={`share-role-${itinerary.id}`}
                              className="form-select"
                              value={shareRole}
                              onChange={(event) => setShareRole(event.target.value)}
                            >
                              <option value="view">View</option>
                              <option value="edit">Edit</option>
                            </select>
                          </div>
                          <div className="col-4 col-md-3">
                            <button type="submit" className="btn btn-primary w-100" disabled={shareAction === "adding"}>
                              {shareAction === "adding" ? "Saving..." : "Share"}
                            </button>
                          </div>
                        </form>

                        {shareError ? <div className="alert alert-danger py-2" role="alert">{shareError}</div> : null}
                        {shareMessage ? <div className="alert alert-success py-2" role="status">{shareMessage}</div> : null}
                        {sharesLoading ? <p className="text-muted mb-0">Loading collaborators...</p> : null}
                        {!sharesLoading && (sharesByItinerary[itinerary.id] ?? []).length === 0 ? (
                          <p className="text-muted mb-0">No collaborators yet.</p>
                        ) : null}
                        {!sharesLoading && (sharesByItinerary[itinerary.id] ?? []).length > 0 ? (
                          <ul className="list-group">
                            {sharesByItinerary[itinerary.id].map((share) => (
                              <li key={share.userId} className="list-group-item d-flex flex-wrap gap-2 align-items-center justify-content-between">
                                <span>
                                  {share.name ? `${share.name} · ` : ""}{share.email}
                                </span>
                                <div className="d-flex gap-2">
                                  <select
                                    className="form-select form-select-sm"
                                    aria-label={`Permission for ${share.email}`}
                                    value={share.role}
                                    disabled={shareAction === share.userId}
                                    onChange={(event) => handleRoleChange(itinerary.id, share, event.target.value)}
                                  >
                                    <option value="view">View</option>
                                    <option value="edit">Edit</option>
                                  </select>
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger btn-sm"
                                    disabled={shareAction === share.userId}
                                    onClick={() => handleRevoke(itinerary.id, share)}
                                  >
                                    Revoke
                                  </button>
                                </div>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </section>
                    </td>
                  </tr>
                ) : null}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </main>
  )
}
