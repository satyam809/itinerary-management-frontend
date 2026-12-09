"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { Suspense } from "react"

function BreadcrumbTrail() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const itineraryId = searchParams.get("id")
  const mode = searchParams.get("mode")

  let items
  if (pathname === "/dashboard") {
    items = [{ label: "Dashboard" }]
  } else if (pathname === "/itinerary/list") {
    items = [{ label: "Dashboard", href: "/dashboard" }, { label: "Itineraries" }]
  } else if (pathname === "/itinerary/create") {
    let label = "Create Itinerary"
    if (itineraryId) {
      label = mode === "edit" ? "Edit Itinerary" : "View Itinerary"
    }
    items = [
      { label: "Dashboard", href: "/dashboard" },
      { label: "Itineraries", href: "/itinerary/list" },
      { label },
    ]
  } else if (pathname === "/settings") {
    items = [{ label: "Dashboard", href: "/dashboard" }, { label: "Settings" }]
  } else if (pathname === "/users") {
    items = [{ label: "Dashboard", href: "/dashboard" }, { label: "Users" }]
  } else {
    items = [{ label: "Dashboard", href: "/dashboard" }, { label: "Page" }]
  }

  return (
    <nav className="px-3 px-md-4 py-2 border-bottom bg-light" aria-label="Breadcrumb">
      <ol className="breadcrumb mb-0 small">
        {items.map((item, index) => {
          const current = index === items.length - 1
          return (
            <li
              key={item.label}
              className={`breadcrumb-item${current ? " active" : ""}`}
              aria-current={current ? "page" : undefined}
            >
              {item.href && !current ? <Link href={item.href}>{item.label}</Link> : item.label}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export default function Breadcrumbs() {
  return (
    <Suspense fallback={null}>
      <BreadcrumbTrail />
    </Suspense>
  )
}
