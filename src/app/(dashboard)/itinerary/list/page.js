"use client"

import Link from "next/link"
import { useState } from "react"
import {
  useCreateItineraryShare,
  useDeleteItinerary,
  useDeleteItineraryShare,
  useItineraries,
  useItineraryShares,
  useUpdateItineraryShare,
} from "@/features/itinerary/hooks/useItineraries"
import ItineraryTable from "@/components/itinerary/ItineraryTable"
import { useToast } from "@/components/common/ToastProvider"
import { useConfirmation } from "@/components/common/ConfirmationProvider"
import TablePagination from "@/components/common/TablePagination"

export default function ListItineraryPage() {
  const { showToast } = useToast()
  const { confirm } = useConfirmation()
  const [sharingId, setSharingId] = useState(null)
  const [shareEmail, setShareEmail] = useState("")
  const [shareRole, setShareRole] = useState("view")
  const [shareError, setShareError] = useState(null)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [sortBy, setSortBy] = useState("createdAt")
  const [sortDirection, setSortDirection] = useState("desc")
  const itineraryParams = { page, limit, sortBy, sortDirection }
  const itinerariesQuery = useItineraries(itineraryParams)
  const sharesQuery = useItineraryShares(sharingId)
  const deleteMutation = useDeleteItinerary()
  const createShareMutation = useCreateItineraryShare()
  const updateShareMutation = useUpdateItineraryShare()
  const deleteShareMutation = useDeleteItineraryShare()
  const itineraries = Array.isArray(itinerariesQuery.data)
    ? itinerariesQuery.data
    : Array.isArray(itinerariesQuery.data?.items) ? itinerariesQuery.data.items : []
  const total = Array.isArray(itinerariesQuery.data)
    ? itinerariesQuery.data.length
    : Number(itinerariesQuery.data?.total) || 0
  const totalPages = Array.isArray(itinerariesQuery.data)
    ? 1
    : Math.max(1, Number(itinerariesQuery.data?.totalPages) || 1)
  const currentPage = Array.isArray(itinerariesQuery.data)
    ? page
    : Math.max(1, Number(itinerariesQuery.data?.page) || page)
  const loading = itinerariesQuery.isLoading
  const error = itinerariesQuery.error instanceof Error
    ? itinerariesQuery.error.message
    : itinerariesQuery.error ? "Could not load itineraries"
    : deleteMutation.error instanceof Error ? deleteMutation.error.message
    : deleteMutation.error ? "Could not delete itinerary" : null
  const deletingId = deleteMutation.isPending ? deleteMutation.variables : null
  const sharesByItinerary = sharingId
    ? { [sharingId]: Array.isArray(sharesQuery.data) ? sharesQuery.data : [] }
    : {}
  const sharesLoading = sharesQuery.isLoading
  const shareAction = createShareMutation.isPending
    ? "adding"
    : updateShareMutation.isPending
      ? updateShareMutation.variables?.userId
      : deleteShareMutation.isPending ? deleteShareMutation.variables?.userId : null
  const mutationError = createShareMutation.error || updateShareMutation.error || deleteShareMutation.error
  const visibleShareError = shareError || (mutationError instanceof Error
    ? mutationError.message
    : mutationError ? "Could not update collaborators" : null)

  function toggleSharing(itineraryId) {
    if (sharingId === itineraryId) {
      setSharingId(null)
      return
    }

    setSharingId(itineraryId)
    setShareError(null)
  }

  async function handleShareSubmit(event, itineraryId) {
    event.preventDefault()
    setShareError(null)
    try {
      await createShareMutation.mutateAsync({
        itineraryId,
        email: shareEmail,
        role: shareRole,
      })
      setShareEmail("")
      showToast("Itinerary shared successfully.")
    } catch (err) {
      setShareError(err instanceof Error ? err.message : "Could not share itinerary")
    }
  }

  async function handleRoleChange(itineraryId, share, role) {
    setShareError(null)
    try {
      await updateShareMutation.mutateAsync({
        itineraryId,
        userId: share.userId,
        role,
      })
      showToast("Collaborator permission updated.")
    } catch (err) {
      setShareError(err instanceof Error ? err.message : "Could not update permission")
    }
  }

  async function handleRevoke(itineraryId, share) {
    if (!window.confirm(`Revoke access for ${share.email}?`)) return
    setShareError(null)
    try {
      await deleteShareMutation.mutateAsync({ itineraryId, userId: share.userId })
      showToast("Collaborator access revoked.")
    } catch (err) {
      setShareError(err instanceof Error ? err.message : "Could not revoke access")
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

    deleteMutation.mutate(itinerary.id, {
      onSuccess: () => showToast("Itinerary deleted successfully."),
    })
  }

  function handleSort(field) {
    if (sortBy === field) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"))
    } else {
      setSortBy(field)
      setSortDirection("asc")
    }
    setPage(1)
  }

  function handlePageChange(nextPage) {
    setPage(Math.min(totalPages, Math.max(1, nextPage)))
  }

  function handlePageSizeChange(nextLimit) {
    setLimit(nextLimit)
    setPage(1)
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
      {error ? (
        <div className="alert alert-danger" role="alert">
          <p className="mb-2">{error}</p>
          {itinerariesQuery.isError ? (
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => itinerariesQuery.refetch()}>
              Try again
            </button>
          ) : null}
        </div>
      ) : null}
      {sharesQuery.error ? (
        <div className="alert alert-danger" role="alert">
          {sharesQuery.error instanceof Error ? sharesQuery.error.message : "Could not load collaborators"}
          <button type="button" className="btn btn-sm btn-outline-danger ms-2" onClick={() => sharesQuery.refetch()}>
            Try again
          </button>
        </div>
      ) : null}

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
          shareError={visibleShareError}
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
        <TablePagination
          idPrefix="itinerary"
          page={currentPage}
          limit={limit}
          total={total}
          totalPages={totalPages}
          itemLabel="itineraries"
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      ) : null}
    </main>
  )
}
