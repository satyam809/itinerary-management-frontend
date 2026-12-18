"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { apiFetch } from "@/services/api"
import ItineraryTable from "@/components/itinerary/ItineraryTable"
import { useToast } from "@/components/common/ToastProvider"
import { useConfirmation } from "@/components/common/ConfirmationProvider"

export default function ListItineraryPage() {
  const { showToast } = useToast()
  const { confirm } = useConfirmation()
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
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [sortBy, setSortBy] = useState("createdAt")
  const [sortDirection, setSortDirection] = useState("desc")
  const [refreshToken, setRefreshToken] = useState(0)

  async function toggleSharing(itineraryId) {
    if (sharingId === itineraryId) {
      setSharingId(null)
      return
    }

    setSharingId(itineraryId)
    setShareError(null)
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
      showToast("Itinerary shared successfully.")
    } catch (err) {
      setShareError(err instanceof Error ? err.message : "Could not share itinerary")
    } finally {
      setShareAction(null)
    }
  }

  async function handleRoleChange(itineraryId, share, role) {
    setShareAction(share.userId)
    setShareError(null)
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
      showToast("Collaborator permission updated.")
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
    try {
      await apiFetch(
        `/itineraries/${itineraryId}/shares/${encodeURIComponent(share.userId)}`,
        { method: "DELETE" },
      )
      setSharesByItinerary((current) => ({
        ...current,
        [itineraryId]: (current[itineraryId] ?? []).filter((item) => item.userId !== share.userId),
      }))
      showToast("Collaborator access revoked.")
    } catch (err) {
      setShareError(err instanceof Error ? err.message : "Could not revoke access")
    } finally {
      setShareAction(null)
    }
  }

  async function handleDelete(itinerary) {
    const confirmed = await confirm({
      title: "Delete itinerary?",
      message: `The itinerary for ${itinerary.destination} will be permanently deleted. This action cannot be undone.`,
      confirmLabel: "Delete itinerary",
      tone: "danger",
    })
    if (!confirmed) return

    setDeletingId(itinerary.id)
    setError(null)
    setLoading(true)
    try {
      await apiFetch(`/itineraries/${itinerary.id}`, { method: "DELETE" })
      showToast("Itinerary deleted successfully.")
      setRefreshToken((current) => current + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete itinerary")
    } finally {
      setDeletingId(null)
    }
  }

  useEffect(() => {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      sortBy,
      sortDirection,
    })
    apiFetch(`/itineraries?${query.toString()}`)
      .then((data) => {
        if (Array.isArray(data)) {
          setItineraries(data)
          setTotal(data.length)
          setTotalPages(1)
        } else {
          setItineraries(Array.isArray(data?.items) ? data.items : [])
          setTotal(Number(data?.total) || 0)
          setPage(Math.max(1, Number(data?.page) || 1))
          setTotalPages(Math.max(1, Number(data?.totalPages) || 1))
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load itineraries"))
      .finally(() => setLoading(false))
  }, [page, limit, sortBy, sortDirection, refreshToken])

  function handleSort(field) {
    setLoading(true)
    setError(null)
    if (sortBy === field) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"))
    } else {
      setSortBy(field)
      setSortDirection("asc")
    }
    setPage(1)
  }

  function handlePageChange(nextPage) {
    setLoading(true)
    setError(null)
    setPage(Math.min(totalPages, Math.max(1, nextPage)))
  }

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
          sortBy={sortBy}
          sortDirection={sortDirection}
          onSort={handleSort}
          deletingId={deletingId}
          sharingId={sharingId}
          sharesByItinerary={sharesByItinerary}
          sharesLoading={sharesLoading}
          shareAction={shareAction}
          shareEmail={shareEmail}
          shareRole={shareRole}
          shareError={shareError}
          onToggleSharing={toggleSharing}
          onShareSubmit={handleShareSubmit}
          onShareEmailChange={setShareEmail}
          onShareRoleChange={setShareRole}
          onPermissionChange={handleRoleChange}
          onRevoke={handleRevoke}
          onDelete={handleDelete}
        />
      ) : null}

      {!loading && !error && total > 0 ? (
        <div className="itinerary-pagination">
          <div className="itinerary-pagination-summary">
            Showing {((page - 1) * limit) + 1}-{Math.min(page * limit, total)} of {total}
          </div>
          <div className="itinerary-pagination-controls">
            <label htmlFor="itinerary-page-size">Rows</label>
            <select
              id="itinerary-page-size"
              className="form-select form-select-sm"
              value={limit}
              onChange={(event) => {
                setLoading(true)
                setError(null)
                setLimit(Number(event.target.value))
                setPage(1)
              }}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <button
              type="button"
              className="itinerary-page-button"
              disabled={page <= 1}
              onClick={() => handlePageChange(page - 1)}
              aria-label="Previous page"
            >
              ‹
            </button>
            <span className="itinerary-page-position">Page {page} of {totalPages}</span>
            <button
              type="button"
              className="itinerary-page-button"
              disabled={page >= totalPages}
              onClick={() => handlePageChange(page + 1)}
              aria-label="Next page"
            >
              ›
            </button>
          </div>
        </div>
      ) : null}
    </main>
  )
}
