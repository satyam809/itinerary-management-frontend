"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { apiFetch } from "@/services/api"
import ItineraryTable from "@/components/itinerary/ItineraryTable"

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
    <main className="itinerary-page p-3 p-md-4">
      <div className="itinerary-page-heading">
        <div>
          <p className="itinerary-page-kicker">Your trips</p>
          <h1>Itinerary List</h1>
        </div>
        <Link href="/itinerary/create" className="btn btn-primary itinerary-create-button">
          Create itinerary
        </Link>
      </div>

      {loading ? <p className="text-muted mb-0">Loading...</p> : null}
      {error ? <div className="alert alert-danger">{error}</div> : null}

      {!loading && !error && itineraries.length === 0 ? (
        <p className="text-muted mb-0">No itineraries yet.</p>
      ) : null}

      {!loading && !error && itineraries.length > 0 ? (
        <ItineraryTable
          itineraries={itineraries}
          deletingId={deletingId}
          sharingId={sharingId}
          sharesByItinerary={sharesByItinerary}
          sharesLoading={sharesLoading}
          shareAction={shareAction}
          shareEmail={shareEmail}
          shareRole={shareRole}
          shareError={shareError}
          shareMessage={shareMessage}
          onToggleSharing={toggleSharing}
          onShareSubmit={handleShareSubmit}
          onShareEmailChange={setShareEmail}
          onShareRoleChange={setShareRole}
          onPermissionChange={handleRoleChange}
          onRevoke={handleRevoke}
          onDelete={handleDelete}
        />
      ) : null}
    </main>
  )
}
