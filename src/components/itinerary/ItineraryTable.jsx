"use client"

import Link from "next/link"
import { Fragment } from "react"
import { BUDGETS, DESTINATION_TYPES, optionLabel, TRAVEL_STYLES } from "@/features/itinerary/options"
import { formatDate } from "@/utils/formatters"

function EditIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

function ViewIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function DeleteIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />
    </svg>
  )
}

function ShareIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" />
    </svg>
  )
}

function AccessBadge({ role }) {
  const labels = {
    owner: "Owner",
    edit: "Can edit",
    view: "View only",
  }

  return (
    <span className={`itinerary-access-badge itinerary-access-badge-${role || "view"}`}>
      {labels[role] || "View only"}
    </span>
  )
}

function SortButton({ field, children, sortBy, sortDirection, onSort }) {
  const active = sortBy === field
  return (
    <button
      type="button"
      className={`itinerary-sort-button ${active ? "active" : ""}`}
      onClick={() => onSort(field)}
      aria-label={`Sort by ${children}${active ? `, currently ${sortDirection === "asc" ? "ascending" : "descending"}` : ""}`}
    >
      <span>{children}</span>
      <span className="itinerary-sort-indicator" aria-hidden="true">
        {active ? (sortDirection === "asc" ? "▲" : "▼") : "↕"}
      </span>
    </button>
  )
}

export default function ItineraryTable({
  itineraries,
  sortBy,
  sortDirection,
  onSort,
  deletingId,
  sharingId,
  sharesByItinerary,
  sharesLoading,
  shareAction,
  shareEmail,
  shareRole,
  shareError,
  shareMessage,
  onToggleSharing,
  onShareSubmit,
  onShareEmailChange,
  onShareRoleChange,
  onPermissionChange,
  onRevoke,
  onDelete,
}) {
  return (
    <div className="itinerary-table-card">
      <div className="itinerary-table-scroll">
        <table className="table itinerary-table align-middle mb-0">
          <thead>
            <tr>
              <th scope="col" className="itinerary-number-column">#</th>
              <th scope="col"><SortButton field="destination" sortBy={sortBy} sortDirection={sortDirection} onSort={onSort}>Destination</SortButton></th>
              <th scope="col"><SortButton field="days" sortBy={sortBy} sortDirection={sortDirection} onSort={onSort}>Duration</SortButton></th>
              <th scope="col"><SortButton field="destinationType" sortBy={sortBy} sortDirection={sortDirection} onSort={onSort}>Type</SortButton></th>
              <th scope="col"><SortButton field="travelStyle" sortBy={sortBy} sortDirection={sortDirection} onSort={onSort}>Travel style</SortButton></th>
              <th scope="col"><SortButton field="budget" sortBy={sortBy} sortDirection={sortDirection} onSort={onSort}>Budget</SortButton></th>
              <th scope="col"><SortButton field="startingLocation" sortBy={sortBy} sortDirection={sortDirection} onSort={onSort}>Starting location</SortButton></th>
              <th scope="col"><SortButton field="createdAt" sortBy={sortBy} sortDirection={sortDirection} onSort={onSort}>Created</SortButton></th>
              <th scope="col"><SortButton field="createdBy" sortBy={sortBy} sortDirection={sortDirection} onSort={onSort}>Created by</SortButton></th>
              <th scope="col" className="text-end itinerary-actions-column">Actions</th>
            </tr>
          </thead>
          <tbody>
            {itineraries.map((itinerary, index) => (
              <Fragment key={itinerary.id}>
                <tr>
                  <td className="itinerary-number-column">
                    <span className="itinerary-row-number">{index + 1}</span>
                  </td>
                  <td>
                    <div className="itinerary-destination">
                      <span className="itinerary-destination-mark" aria-hidden="true">
                        {itinerary.destination?.charAt(0)?.toUpperCase() || "I"}
                      </span>
                      <div>
                        <strong>{itinerary.destination}</strong>
                        <AccessBadge role={itinerary.accessRole} />
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="itinerary-duration">{itinerary.days} {itinerary.days === 1 ? "day" : "days"}</span>
                  </td>
                  <td>{optionLabel(DESTINATION_TYPES, itinerary.destinationType)}</td>
                  <td>{optionLabel(TRAVEL_STYLES, itinerary.travelStyle)}</td>
                  <td>{optionLabel(BUDGETS, itinerary.budget)}</td>
                  <td>
                    <span className="itinerary-location" title={itinerary.startingLocation}>
                      {itinerary.startingLocation || "Not specified"}
                    </span>
                  </td>
                  <td>
                    <span className="itinerary-date">{formatDate(itinerary.createdAt)}</span>
                  </td>
                  <td>
                    <div className="itinerary-user">
                      <strong>{itinerary.createdBy?.name || itinerary.createdBy?.email || "Unknown user"}</strong>
                      {itinerary.createdBy?.name && itinerary.createdBy?.email ? (
                        <small>{itinerary.createdBy.email}</small>
                      ) : null}
                    </div>
                  </td>
                  <td className="text-end itinerary-actions-column">
                    <div className="itinerary-actions">
                      {(itinerary.accessRole === "owner" || itinerary.accessRole === "edit") ? (
                        <Link
                          href={`/itinerary/create?id=${itinerary.id}&mode=edit`}
                          className="itinerary-action-button itinerary-action-edit"
                          aria-label={`Edit ${itinerary.destination}`}
                          title="Edit"
                        >
                          <EditIcon />
                        </Link>
                      ) : null}
                      <Link
                        href={`/itinerary/create?id=${itinerary.id}`}
                        className="itinerary-action-button itinerary-action-view"
                        aria-label={`View ${itinerary.destination}`}
                        title="View"
                      >
                        <ViewIcon />
                      </Link>
                      {itinerary.accessRole === "owner" ? (
                        <>
                          <button
                            type="button"
                            className={`itinerary-action-button ${sharingId === itinerary.id ? "itinerary-action-share-active" : "itinerary-action-share"}`}
                            aria-label={`${sharingId === itinerary.id ? "Close" : "Share"} ${itinerary.destination}`}
                            aria-expanded={sharingId === itinerary.id}
                            title="Share"
                            onClick={() => onToggleSharing(itinerary.id)}
                          >
                            <ShareIcon />
                          </button>
                          <button
                            type="button"
                            className="itinerary-action-button itinerary-action-delete"
                            aria-label={`Delete ${itinerary.destination}`}
                            title="Delete"
                            disabled={deletingId === itinerary.id}
                            onClick={() => onDelete(itinerary)}
                          >
                            {deletingId === itinerary.id ? (
                              <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                            ) : (
                              <DeleteIcon />
                            )}
                          </button>
                        </>
                      ) : null}
                    </div>
                  </td>
                </tr>

                {sharingId === itinerary.id ? (
                  <tr className="itinerary-share-row">
                    <td colSpan={10}>
                      <section className="itinerary-share-panel" aria-label={`Sharing settings for ${itinerary.destination}`}>
                        <div className="itinerary-share-heading">
                          <div>
                            <h2>Share “{itinerary.destination}”</h2>
                            <p>Recipients must already have an account.</p>
                          </div>
                          <button type="button" className="itinerary-share-close" onClick={() => onToggleSharing(itinerary.id)} aria-label="Close sharing panel">
                            ×
                          </button>
                        </div>

                        <form className="itinerary-share-form" onSubmit={(event) => onShareSubmit(event, itinerary.id)}>
                          <div className="itinerary-share-email">
                            <label htmlFor={`share-email-${itinerary.id}`}>Email address</label>
                            <input
                              id={`share-email-${itinerary.id}`}
                              type="email"
                              className="form-control"
                              value={shareEmail}
                              onChange={(event) => onShareEmailChange(event.target.value)}
                              required
                              maxLength={255}
                              placeholder="name@example.com"
                            />
                          </div>
                          <div className="itinerary-share-role">
                            <label htmlFor={`share-role-${itinerary.id}`}>Permission</label>
                            <select
                              id={`share-role-${itinerary.id}`}
                              className="form-select"
                              value={shareRole}
                              onChange={(event) => onShareRoleChange(event.target.value)}
                            >
                              <option value="view">View</option>
                              <option value="edit">Edit</option>
                            </select>
                          </div>
                          <button type="submit" className="btn btn-primary itinerary-share-submit" disabled={shareAction === "adding"}>
                            {shareAction === "adding" ? "Saving..." : "Share"}
                          </button>
                        </form>

                        {shareError ? <div className="alert alert-danger py-2 mb-3" role="alert">{shareError}</div> : null}
                        {shareMessage ? <div className="alert alert-success py-2 mb-3" role="status">{shareMessage}</div> : null}
                        {sharesLoading ? <p className="text-muted mb-0">Loading collaborators...</p> : null}
                        {!sharesLoading && (sharesByItinerary[itinerary.id] ?? []).length === 0 ? (
                          <p className="text-muted mb-0">No collaborators yet.</p>
                        ) : null}
                        {!sharesLoading && (sharesByItinerary[itinerary.id] ?? []).length > 0 ? (
                          <ul className="itinerary-collaborators">
                            {sharesByItinerary[itinerary.id].map((share) => (
                              <li key={share.userId}>
                                <span className="itinerary-collaborator-name">
                                  {share.name ? `${share.name} · ` : ""}{share.email}
                                </span>
                                <div className="itinerary-collaborator-actions">
                                  <select
                                    className="form-select form-select-sm"
                                    aria-label={`Permission for ${share.email}`}
                                    value={share.role}
                                    disabled={shareAction === share.userId}
                                    onChange={(event) => onPermissionChange(itinerary.id, share, event.target.value)}
                                  >
                                    <option value="view">View</option>
                                    <option value="edit">Edit</option>
                                  </select>
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger btn-sm"
                                    disabled={shareAction === share.userId}
                                    onClick={() => onRevoke(itinerary.id, share)}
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
    </div>
  )
}
