"use client"

import { useAuth } from "@/features/auth/components/AuthProvider"
import { useDashboardStats } from "@/features/dashboard/hooks/useDashboardStats"

const numberFormatter = new Intl.NumberFormat()

const adminStats = [
  { key: "totalItineraries", label: "Total itineraries", detail: "Created across the system", icon: "itineraries" },
  { key: "totalShares", label: "Total shares", detail: "Active itinerary access grants", icon: "shares" },
  { key: "totalUsers", label: "Total users", detail: "Registered accounts", icon: "users" },
  { key: "itinerariesToday", label: "Itineraries today", detail: "Created across the system today", icon: "today" },
  { key: "sharesToday", label: "Shares today", detail: "Access grants made today", icon: "shares" },
]

const userStats = [
  { key: "totalItineraries", label: "Itineraries available", detail: "Created by you or shared with you", icon: "itineraries" },
  { key: "totalShares", label: "Shares involving you", detail: "Shared by you or with you", icon: "shares" },
  { key: "totalUsers", label: "Collaborators", detail: "People in your sharing network", icon: "users" },
  { key: "itinerariesToday", label: "Created by you today", detail: "Itineraries you created today", icon: "today" },
  { key: "sharesToday", label: "Shares today", detail: "Shares involving your itineraries or access", icon: "shares" },
]

function StatIcon({ name }) {
  const paths = {
    itineraries: <><path d="M5 3.75h9l5 5v11.5H5z" /><path d="M14 3.75v5h5M8.5 13h7M8.5 16.5h7" /></>,
    shares: <><circle cx="7" cy="12" r="2.5" /><circle cx="17" cy="6" r="2.5" /><circle cx="17" cy="18" r="2.5" /><path d="m9.2 10.8 5.6-3.6m-5.6 6 5.6 3.6" /></>,
    users: <><circle cx="10" cy="8" r="3" /><path d="M4.5 19v-1.5a5.5 5.5 0 0 1 11 0V19zM16 5.5a3 3 0 0 1 0 5.8m2 3a4.5 4.5 0 0 1 2 3.7V19h-2" /></>,
    today: <><rect x="4" y="5.5" width="16" height="15" rx="2" /><path d="M8 3.5v4m8-4v4M4 10h16m-11 4 2 2 4-4" /></>,
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  )
}

export default function DashboardPage() {
  const { user, isLoading: isAuthLoading } = useAuth()
  const isSuperAdmin = user?.role === "super_admin"
  const statsQuery = useDashboardStats({
    enabled: !isAuthLoading && Boolean(user),
  })
  const stats = isSuperAdmin ? adminStats : userStats
  const errorMessage = statsQuery.error instanceof Error
    ? statsQuery.error.message
    : statsQuery.error ? "Could not load dashboard statistics." : null

  return (
    <main className="itinerary-page dashboard-page p-3 p-md-4">
      <div className="itinerary-page-heading dashboard-page-heading">
        <div>
          <p className="itinerary-page-kicker">{isSuperAdmin ? "System overview" : "Your overview"}</p>
          <h1>Dashboard</h1>
          <p className="dashboard-page-description">
            {isSuperAdmin
              ? "A snapshot of itinerary and sharing activity across the system."
              : "A snapshot of itineraries and sharing activity connected to your account."}
          </p>
        </div>
      </div>

      {errorMessage ? (
        <div className="alert alert-danger dashboard-error" role="alert">
          <span>{errorMessage}</span>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => statsQuery.refetch()}>
            Try again
          </button>
        </div>
      ) : null}

      <section className="dashboard-stats-grid" aria-label="Dashboard statistics" aria-busy={statsQuery.isPending}>
        {stats.map((stat) => (
          <article className="dashboard-stat-card" key={stat.key}>
            <div className={`dashboard-stat-icon dashboard-stat-icon-${stat.icon}`}>
              <StatIcon name={stat.icon} />
            </div>
            <p className="dashboard-stat-label">{stat.label}</p>
            <p className="dashboard-stat-value" aria-live="polite">
              {statsQuery.isPending
                ? <span className="dashboard-stat-loading" aria-label="Loading">—</span>
                : statsQuery.error
                  ? "—"
                  : numberFormatter.format(Number(statsQuery.data?.[stat.key]) || 0)}
            </p>
            <p className="dashboard-stat-detail">{stat.detail}</p>
          </article>
        ))}
      </section>
    </main>
  )
}
